import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createBentoModel,
  createBowlModel,
  createBurgerModel,
  createCoffeeModel,
  createIntelligenceCore,
} from './foodObjects';

interface Props {
  scrollProgressRef: React.MutableRefObject<number>;
  className?: string;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0, 0);
const _color = new THREE.Color();

export function CampusNetworkScene({ scrollProgressRef, className }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobile = window.innerWidth < 768;

    // Detect software WebGL via GPU renderer string (never UA)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x14171d, 1);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14171d);
    scene.fog = new THREE.FogExp2(0x14171d, 0.055);

    // Procedural studio reflection environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(1.6, 0.65, 8.2);

    // Balanced 3-point lighting rig (warm key, cool hemisphere fill, orange rim)
    const hemiLight = new THREE.HemisphereLight(0xd7e4f8, 0x2b241d, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
    keyLight.position.set(5, 7, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf36b24, 1.4);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    const coreGlowLight = new THREE.PointLight(0xf36b24, 3.2, 12);
    coreGlowLight.position.set(0, 0, 0);
    scene.add(coreGlowLight);

    // Root ecosystem group (shifted right slightly on desktop so hero copy stays crisp)
    const ecosystem = new THREE.Group();
    scene.add(ecosystem);

    // 1. Central Food Intelligence Core
    const { group: coreGroup, innerCore, ringA, ringB } = createIntelligenceCore();
    ecosystem.add(coreGroup);

    // 2. Orbiting Culinary Composite Models
    const bowl = createBowlModel();
    const burger = createBurgerModel();
    const coffee = createCoffeeModel();
    const bento = createBentoModel();
    const foodVessels = [
      { obj: bowl, radius: 2.95, angle: 0.4, yOffset: 0.55, scale: 0.85, speed: 0.28 },
      { obj: burger, radius: 3.15, angle: 2.0, yOffset: -0.65, scale: 0.78, speed: 0.24 },
      { obj: coffee, radius: 2.8, angle: 3.65, yOffset: 0.85, scale: 0.8, speed: 0.31 },
      { obj: bento, radius: 3.25, angle: 5.1, yOffset: -0.45, scale: 0.76, speed: 0.22 },
    ];
    for (const v of foodVessels) {
      v.obj.scale.setScalar(v.scale);
      ecosystem.add(v.obj);
    }

    // 3. Instanced Demand Nodes (student demand ecosystem)
    const nodeCount = isMobile ? 18 : 28;
    const nodeGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.25,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    nodesMesh.frustumCulled = false;

    const nodeSeeds: {
      basePos: THREE.Vector3;
      phase: number;
      isValidated: boolean;
      scale: number;
    }[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 3.2 + (i % 3) * 0.72;
      const basePos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.72,
        r * Math.sin(phi) * Math.sin(theta)
      );
      const isValidated = i % 4 === 0;
      const isOrange = i % 3 === 0;
      nodeSeeds.push({
        basePos,
        phase: i * 0.65,
        isValidated,
        scale: isValidated ? 1.25 : 0.78 + (i % 3) * 0.16,
      });

      _color.setHex(isValidated ? 0x1ea370 : isOrange ? 0xf36b24 : 0xe5e9f0);
      nodesMesh.setColorAt(i, _color);
    }
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    ecosystem.add(nodesMesh);

    // 4. Connection Lines (dynamic visibility linked to scroll)
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const pairs: [number, number, boolean][] = []; // [nodeIdx, targetIdx (-1 = core), isValidated]

    for (let i = 0; i < nodeCount; i++) {
      // Connect node -> central core
      pairs.push([i, -1, nodeSeeds[i].isValidated]);
      // Connect nearby nodes into a web
      const next = (i + 1) % nodeCount;
      pairs.push([i, next, nodeSeeds[i].isValidated && nodeSeeds[next].isValidated]);
      if (i % 2 === 0) {
        const across = (i + 5) % nodeCount;
        pairs.push([i, across, false]);
      }
    }

    const pairCount = pairs.length;
    for (let i = 0; i < pairCount * 2 * 3; i++) {
      linePositions.push(0);
      lineColors.push(0.95);
    }
    const lineGeo = new THREE.BufferGeometry();
    const linePosAttr = new THREE.Float32BufferAttribute(linePositions, 3);
    const lineColAttr = new THREE.Float32BufferAttribute(lineColors, 3);
    lineGeo.setAttribute('position', linePosAttr);
    lineGeo.setAttribute('color', lineColAttr);

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const connectionLines = new THREE.LineSegments(lineGeo, lineMat);
    ecosystem.add(connectionLines);

    // 5. Travelling Data Particles along connections
    const particleCount = isMobile ? 48 : 96;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleMeta = Array.from({ length: particleCount }, (_, i) => ({
      nodeIdx: i % nodeCount,
      speed: 0.22 + (i % 5) * 0.06,
      offset: (i * 0.37) % 1,
    }));
    const particleGeo = new THREE.BufferGeometry();
    const particlePosAttr = new THREE.BufferAttribute(particlePositions, 3);
    particleGeo.setAttribute('position', particlePosAttr);

    const particleMat = new THREE.PointsMaterial({
      color: 0xff8b47,
      size: isMobile ? 0.095 : 0.075,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    ecosystem.add(particles);

    // Pre-compile shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax target
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      mouse.targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      mouse.targetY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Track damped scroll progress
    let smoothProgress = scrollProgressRef.current;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    const currentNodePositions = nodeSeeds.map((n) => n.basePos.clone());

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function updateScene(dt: number) {
      const targetProgress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
      smoothProgress = THREE.MathUtils.damp(smoothProgress, targetProgress, 5.2, dt);

      mouse.x = THREE.MathUtils.damp(mouse.x, mouse.targetX, 3.5, dt);
      mouse.y = THREE.MathUtils.damp(mouse.y, mouse.targetY, 3.5, dt);

      const motionFactor = prefersReducedMotion ? 0.08 : 1;
      elapsed += dt * motionFactor;

      // Scroll-stage weights (0→1 across the landing page)
      // Stage 1 (0.00–0.18): Hero core focal right
      // Stage 2 (0.18–0.38): Demand nodes emerge outward
      // Stage 3 (0.38–0.56): Network connections glow brightly
      // Stage 4 (0.56–0.76): Camera approaches culinary vessels (experiments)
      // Stage 5 (0.76–0.90): Validation wave glows emerald + orange
      // Stage 6 (0.90–1.00): Pull back to reveal full ecosystem
      const emerge = THREE.MathUtils.smoothstep(smoothProgress, 0.06, 0.34);
      const netReveal = THREE.MathUtils.smoothstep(smoothProgress, 0.22, 0.52);
      const expZoom = Math.sin(THREE.MathUtils.smoothstep(smoothProgress, 0.45, 0.85) * Math.PI);
      const validationPhase = THREE.MathUtils.smoothstep(smoothProgress, 0.62, 0.92);

      // Core rotation & gentle pulse
      coreGroup.rotation.y = elapsed * 0.22 + smoothProgress * Math.PI * 1.4;
      coreGroup.rotation.x = Math.sin(elapsed * 0.18) * 0.12 + smoothProgress * 0.25;
      ringA.rotation.z = elapsed * 0.32;
      ringB.rotation.y = -elapsed * 0.27;
      const coreScale = 0.95 + Math.sin(elapsed * 1.6) * 0.03 + expZoom * 0.08;
      innerCore.scale.setScalar(coreScale);

      // Shift ecosystem right on hero desktop, then center as user scrolls
      const desktopShift =
        (mountRef.current?.clientWidth || 0) >= 1024
          ? 1.85 * (1 - THREE.MathUtils.smoothstep(smoothProgress, 0.0, 0.24))
          : 0;
      ecosystem.position.x = THREE.MathUtils.damp(ecosystem.position.x, desktopShift, 4, dt);
      ecosystem.position.y = Math.sin(elapsed * 0.3) * 0.1;

      // Update orbiting food vessels
      const vesselTighten = 1 - expZoom * 0.28;
      for (let i = 0; i < foodVessels.length; i++) {
        const v = foodVessels[i];
        const a = v.angle + elapsed * v.speed + smoothProgress * 2.2;
        const r = v.radius * vesselTighten * (0.72 + emerge * 0.28);
        v.obj.position.set(
          Math.cos(a) * r,
          v.yOffset + Math.sin(elapsed * 0.9 + i * 1.4) * 0.24,
          Math.sin(a) * r
        );
        v.obj.rotation.y = -a * 0.55 + elapsed * 0.25;
        v.obj.rotation.x = Math.sin(elapsed * 0.5 + i) * 0.18;
      }

      // Update instanced demand nodes
      const nodeSpread = 0.52 + emerge * 0.55;
      for (let i = 0; i < nodeCount; i++) {
        const n = nodeSeeds[i];
        const floatY = Math.sin(elapsed * 0.8 + n.phase) * 0.14;
        const cur = currentNodePositions[i];
        cur.set(
          n.basePos.x * nodeSpread,
          n.basePos.y * nodeSpread + floatY,
          n.basePos.z * nodeSpread
        );
        _dummy.position.copy(cur);
        const s = n.scale * (0.45 + emerge * 0.65);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        nodesMesh.setMatrixAt(i, _dummy.matrix);
      }
      nodesMesh.instanceMatrix.needsUpdate = true;

      // Update glowing connection lines
      const posArr = linePosAttr.array as Float32Array;
      const colArr = lineColAttr.array as Float32Array;
      for (let i = 0; i < pairCount; i++) {
        const [aIdx, bIdx, isVal] = pairs[i];
        const a = currentNodePositions[aIdx];
        const b = bIdx === -1 ? _currentLook.set(0, 0, 0) : currentNodePositions[bIdx];
        const base = i * 6;
        posArr[base] = a.x;
        posArr[base + 1] = a.y;
        posArr[base + 2] = a.z;
        posArr[base + 3] = b.x;
        posArr[base + 4] = b.y;
        posArr[base + 5] = b.z;

        // Blend warm orange -> validated emerald on later scroll stages
        const isGreenEdge = isVal && validationPhase > 0.25;
        const cr = isGreenEdge ? 0.12 : 0.95;
        const cg = isGreenEdge ? 0.72 : 0.48;
        const cb = isGreenEdge ? 0.48 : 0.24;
        const fade = bIdx === -1 ? 0.45 + netReveal * 0.55 : netReveal * 0.78;
        colArr[base] = cr * fade;
        colArr[base + 1] = cg * fade;
        colArr[base + 2] = cb * fade;
        colArr[base + 3] = cr * fade * 0.55;
        colArr[base + 4] = cg * fade * 0.55;
        colArr[base + 5] = cb * fade * 0.55;
      }
      linePosAttr.needsUpdate = true;
      lineColAttr.needsUpdate = true;
      lineMat.opacity = 0.22 + netReveal * 0.52;

      // Update travelling data particles moving between nodes and intelligence core
      const pArr = particlePosAttr.array as Float32Array;
      const pSpeedBoost = 1 + netReveal * 0.9;
      for (let i = 0; i < particleCount; i++) {
        const pm = particleMeta[i];
        const t = (elapsed * pm.speed * pSpeedBoost + pm.offset) % 1;
        const src = currentNodePositions[pm.nodeIdx];
        pArr[i * 3] = src.x * (1 - t);
        pArr[i * 3 + 1] = src.y * (1 - t);
        pArr[i * 3 + 2] = src.z * (1 - t);
      }
      particlePosAttr.needsUpdate = true;
      particleMat.opacity = 0.35 + netReveal * 0.6;

      // Camera choreography across scroll progress
      const camZ = 8.4 - expZoom * 2.4 + THREE.MathUtils.smoothstep(smoothProgress, 0.85, 1.0) * 1.9;
      const camY = 0.65 + Math.sin(smoothProgress * Math.PI) * 1.35 - mouse.y * 0.55;
      const camX = Math.sin(smoothProgress * Math.PI * 1.1) * 1.85 + mouse.x * 0.75;

      _targetCam.set(camX, camY, camZ);
      camera.position.lerp(_targetCam, Math.min(1, dt * 3.8));
      _targetLook.set(ecosystem.position.x * 0.42, 0, 0);
      camera.lookAt(_targetLook);
    }

    function tick(now: number) {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      updateScene(dt);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      envTarget.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  if (webglFailed) {
    return (
      <div
        className={`relative w-full h-full bg-[#14171D] flex items-center justify-center ${className || ''}`}
        aria-label="Stylized network visualization fallback"
      >
        <div className="w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(243,107,36,0.28)_0%,rgba(20,23,29,0)_72%)] border border-white/10" />
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full ${className || ''}`} />;
}
