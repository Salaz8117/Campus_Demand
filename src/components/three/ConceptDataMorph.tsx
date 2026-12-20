import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Interactive 3D transformation scene for Chapter 03 (Concept):
 * Morphs scattered raw student cravings ("problem") into structured demand clusters ("concept").
 */
export function ConceptDataMorph({ mode }: { mode: 'scattered' | 'structured' }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef(mode);
  const [fallback, setFallback] = useState(false);

  modeRef.current = mode;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const w = container.clientWidth || 420;
    const h = container.clientHeight || 340;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 30);
    camera.position.set(0, 1.4, 5.2);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xf5f1e8, 0x2a241d, 0.85));
    const key = new THREE.DirectionalLight(0xffe1bc, 2.0);
    key.position.set(4, 5, 4);
    scene.add(key);

    const count = 36;
    const nodeGeo = new THREE.IcosahedronGeometry(0.11, 1);
    const nodeMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 });
    const inst = new THREE.InstancedMesh(nodeGeo, nodeMat, count);
    inst.frustumCulled = false;
    scene.add(inst);

    const ringGeo = new THREE.TorusGeometry(1.55, 0.015, 10, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xc9a468,
      roughness: 0.28,
      metalness: 0.9,
      transparent: true,
      opacity: 0.15,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    scene.add(ring);

    const coreGeo = new THREE.CylinderGeometry(0.55, 0.42, 0.14, 32);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1b1915,
      roughness: 0.55,
      metalness: 0.15,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    const scattered: THREE.Vector3[] = [];
    const structured: THREE.Vector3[] = [];
    const current: THREE.Vector3[] = [];
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const sAngle = i * 2.39996;
      const sr = 0.7 + ((i * 7) % 13) * 0.13;
      const sy = (((i * 11) % 9) - 4) * 0.28;
      scattered.push(new THREE.Vector3(Math.cos(sAngle) * sr, sy, Math.sin(sAngle) * sr));

      // Cluster into 3 clean concentric demand rings
      const cluster = i % 3;
      const idxInCluster = Math.floor(i / 3);
      const cAngle = (idxInCluster / 12) * Math.PI * 2 + cluster * 0.25;
      const cr = cluster === 0 ? 0.95 : cluster === 1 ? 1.55 : 2.1;
      const cy = cluster === 0 ? 0.35 : cluster === 1 ? 0.0 : -0.3;
      structured.push(new THREE.Vector3(Math.cos(cAngle) * cr, cy, Math.sin(cAngle) * cr));

      current.push(scattered[i].clone());
      color.setHex(cluster === 0 ? 0xd95f24 : cluster === 1 ? 0xc9a468 : 0xf5f1e8);
      inst.setColorAt(i, color);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    const dummy = new THREE.Object3D();
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let activeInView = false;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              activeInView = entries[0]?.isIntersecting ?? false;
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(container);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const nw = container.clientWidth || 420;
            const nh = container.clientHeight || 340;
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh);
          })
        : null;
    ro?.observe(container);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (activeInView || elapsed < 0.1) {
        elapsed += dt;
        const isStruct = modeRef.current === 'structured';
        const targetArr = isStruct ? structured : scattered;

        for (let i = 0; i < count; i++) {
          current[i].x = THREE.MathUtils.damp(current[i].x, targetArr[i].x, 4.2, dt);
          current[i].y = THREE.MathUtils.damp(current[i].y, targetArr[i].y, 4.2, dt);
          current[i].z = THREE.MathUtils.damp(current[i].z, targetArr[i].z, 4.2, dt);
          dummy.position.copy(current[i]);
          if (!reducedMotion) {
            dummy.position.y += Math.sin(elapsed * 1.4 + i) * 0.04;
          }
          const sc = isStruct ? (i % 3 === 0 ? 1.15 : 0.85) : 0.72;
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, isStruct ? 0.75 : 0.12, 4, dt);
        scene.rotation.y = reducedMotion ? 0.3 : elapsed * 0.16;
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      io?.disconnect();
      ro?.disconnect();
      nodeGeo.dispose();
      nodeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="flex h-full w-full items-center justify-center border border-[#F5F1E8]/15 bg-[#1B1915] p-6 text-center text-sm text-[#C9C1B4]">
        {mode === 'structured'
          ? 'Structured view: 3 concentric demand clusters organized by budget and meal period.'
          : 'Raw view: scattered individual campus cravings before clustering.'}
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full" aria-label="3D demand clustering transformation" />;
}
