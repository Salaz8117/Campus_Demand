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

function createWalnutTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d2219';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const shade = 26 + Math.sin(i * 0.45) * 9 + (i % 5) * 1.4;
    ctx.strokeStyle = `rgba(${shade + 22}, ${shade + 8}, ${shade - 4}, 0.55)`;
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      170,
      y + Math.sin(i * 0.25) * 10,
      340,
      y - Math.cos(i * 0.3) * 10,
      512,
      y
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMenuCardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#F5F1E8';
  ctx.fillRect(0, 0, 512, 680);

  // Subtle border frame
  ctx.strokeStyle = 'rgba(17,16,14,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 456, 624);

  // Header
  ctx.fillStyle = '#D95F24';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('CAMPUS MENU LAB', 58, 92);

  ctx.fillStyle = '#11100E';
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillText('Pilot Brief', 58, 152);

  ctx.strokeStyle = 'rgba(17,16,14,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(58, 182);
  ctx.lineTo(454, 182);
  ctx.stroke();

  const rows = [
    ['Demand Signal', 'Bowl · Late Night'],
    ['Budget Band', '₹120 – ₹170'],
    ['Zone Focus', 'Hostel Zone A'],
    ['Menu Status', 'Gap Candidate'],
    ['Data Mode', 'Synthetic Demo'],
  ];

  rows.forEach(([label, val], idx) => {
    const y = 248 + idx * 72;
    ctx.fillStyle = '#6C6458';
    ctx.font = '500 17px sans-serif';
    ctx.fillText(label, 58, y);

    ctx.fillStyle = '#11100E';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText(val, 58, y + 30);
  });

  // Mini bars
  ctx.fillStyle = '#D95F24';
  const bars = [0.65, 0.88, 0.54, 0.76, 0.92];
  bars.forEach((h, i) => {
    const bx = 342 + i * 22;
    const bh = h * 76;
    ctx.fillRect(bx, 608 - bh, 12, bh);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * Composite 12+ part Studio PBR Floating Dining Tray & Demand Data Composition
 * for the Campus Menu Lab hero section.
 */
export function HeroTrayScene({ paused = false }: { paused?: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const [fallback, setFallback] = useState(false);

  pausedRef.current = paused;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isSoftwareGl = detectSoftwareGl();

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
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0.25, 3.15, 6.25);
    camera.lookAt(0, 0.25, 0);

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xc9d7e8, 0x3b2c1e, 0.65);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe8c8, 2.35);
    key.position.set(4.5, 6.8, 4.2);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -3.8;
      key.shadow.camera.right = 3.8;
      key.shadow.camera.top = 3.8;
      key.shadow.camera.bottom = -3.8;
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf3a36d, 1.05);
    rim.position.set(-5.0, 2.8, -3.5);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const walnutTex = createWalnutTexture(maxAniso);
    const cardTex = createMenuCardTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Track disposable resources
    const disposables: { dispose: () => void }[] = [walnutTex, cardTex, shadowTex, envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Materials with deliberate roughness/metalness contrast
    const walnutMat = track(
      new THREE.MeshStandardMaterial({
        map: walnutTex,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.06,
      })
    );
    const brassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xc9a468,
        roughness: 0.24,
        metalness: 0.94,
        clearcoat: 0.25,
      })
    );
    const ceramicDarkMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x201d19,
        roughness: 0.62,
        metalness: 0.08,
      })
    );
    const ceramicIvoryMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xebe4d6,
        roughness: 0.44,
        metalness: 0.04,
      })
    );
    const saffronMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd95f24,
        roughness: 0.34,
        metalness: 0.14,
        emissive: 0xd95f24,
        emissiveIntensity: 0.22,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdde5e8,
        roughness: 0.08,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.85,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 1.0,
        ior: 1.5,
        thickness: 0.35,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );

    // Root floating composition group
    const trayGroup = new THREE.Group();
    trayGroup.position.set(0, 0.25, 0);
    scene.add(trayGroup);

    // 1. Beveled Walnut Serving Tray Base (ExtrudeGeometry)
    const trayW = 3.8;
    const trayD = 2.45;
    const r = 0.22;
    const shape = new THREE.Shape();
    shape.moveTo(-trayW / 2 + r, -trayD / 2);
    shape.lineTo(trayW / 2 - r, -trayD / 2);
    shape.quadraticCurveTo(trayW / 2, -trayD / 2, trayW / 2, -trayD / 2 + r);
    shape.lineTo(trayW / 2, trayD / 2 - r);
    shape.quadraticCurveTo(trayW / 2, trayD / 2, trayW / 2 - r, trayD / 2);
    shape.lineTo(-trayW / 2 + r, trayD / 2);
    shape.quadraticCurveTo(-trayW / 2, trayD / 2, -trayW / 2, trayD / 2 - r);
    shape.lineTo(-trayW / 2, -trayD / 2 + r);
    shape.quadraticCurveTo(-trayW / 2, -trayD / 2, -trayW / 2 + r, -trayD / 2);

    const trayGeo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelSegments: 4,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      })
    );
    trayGeo.rotateX(Math.PI / 2);
    const trayMesh = new THREE.Mesh(trayGeo, walnutMat);
    trayMesh.position.y = 0.09;
    trayMesh.receiveShadow = true;
    trayMesh.castShadow = true;
    trayGroup.add(trayMesh);

    // 2. Brushed Brass Side Handles
    const handleGeo = track(new THREE.TorusGeometry(0.24, 0.025, 12, 28, Math.PI));
    handleGeo.rotateY(Math.PI / 2);
    const leftHandle = new THREE.Mesh(handleGeo, brassMat);
    leftHandle.position.set(-1.95, 0.14, 0);
    leftHandle.rotation.z = -Math.PI / 2;
    const rightHandle = new THREE.Mesh(handleGeo, brassMat);
    rightHandle.position.set(1.95, 0.14, 0);
    rightHandle.rotation.z = Math.PI / 2;
    trayGroup.add(leftHandle, rightHandle);

    // 3. Recessed Rim Inlay Line
    const inlayGeo = track(new THREE.BoxGeometry(3.45, 0.008, 2.1));
    const inlayMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b2f24,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const inlay = new THREE.Mesh(inlayGeo, inlayMat);
    inlay.position.y = 0.132;
    inlay.receiveShadow = true;
    trayGroup.add(inlay);

    // 4. Primary Matte Charcoal Stoneware Grain Bowl (LatheGeometry)
    const bowlPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.62, 0.14),
      new THREE.Vector2(0.76, 0.36),
      new THREE.Vector2(0.79, 0.48),
      new THREE.Vector2(0.73, 0.48),
      new THREE.Vector2(0.67, 0.33),
      new THREE.Vector2(0.46, 0.11),
      new THREE.Vector2(0.01, 0.09),
    ];
    const bowlGeo = track(new THREE.LatheGeometry(bowlPoints, 48));
    const bowl = new THREE.Mesh(bowlGeo, ceramicDarkMat);
    bowl.position.set(-0.55, 0.135, 0.12);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    trayGroup.add(bowl);

    // 5. Grain & Rice Mound inside bowl
    const riceGeo = track(new THREE.SphereGeometry(0.64, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2.2));
    riceGeo.scale(1, 0.34, 1);
    const riceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd9c8a5,
        roughness: 0.9,
        metalness: 0.0,
      })
    );
    const rice = new THREE.Mesh(riceGeo, riceMat);
    rice.position.set(-0.55, 0.28, 0.12);
    trayGroup.add(rice);

    // 6. Charred Paneer / Protein Cubes + Herb Garnish
    const paneerGeo = track(new THREE.BoxGeometry(0.18, 0.12, 0.18));
    const paneerMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe6a14f, roughness: 0.65, metalness: 0.04 })
    );
    const paneerPositions: [number, number, number, number][] = [
      [-0.72, 0.48, 0.04, 0.25],
      [-0.46, 0.49, -0.02, -0.35],
      [-0.6, 0.47, 0.26, 0.5],
      [-0.36, 0.46, 0.19, 0.1],
      [-0.81, 0.46, 0.22, -0.2],
    ];
    paneerPositions.forEach(([x, y, z, ry]) => {
      const cube = new THREE.Mesh(paneerGeo, paneerMat);
      cube.position.set(x, y, z);
      cube.rotation.set(0.08, ry, 0.05);
      cube.castShadow = true;
      trayGroup.add(cube);
    });

    const herbGeo = track(new THREE.DodecahedronGeometry(0.055, 0));
    const herbMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6e3f, roughness: 0.78 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const leaf = new THREE.Mesh(herbGeo, herbMat);
      leaf.scale.set(1.2, 0.4, 0.8);
      leaf.position.set(-0.55 + Math.cos(a) * 0.28, 0.47, 0.12 + Math.sin(a) * 0.26);
      leaf.rotation.y = a;
      trayGroup.add(leaf);
    }

    // 7. Brushed Brass Tasting Spoon
    const spoonGroup = new THREE.Group();
    const spoonHandleGeo = track(new THREE.CylinderGeometry(0.018, 0.032, 0.92, 12));
    spoonHandleGeo.rotateZ(Math.PI / 2);
    const spoonHandle = new THREE.Mesh(spoonHandleGeo, brassMat);
    const spoonHeadGeo = track(new THREE.SphereGeometry(0.11, 20, 14));
    spoonHeadGeo.scale(1.3, 0.3, 0.9);
    const spoonHead = new THREE.Mesh(spoonHeadGeo, brassMat);
    spoonHead.position.x = -0.5;
    spoonGroup.add(spoonHandle, spoonHead);
    spoonGroup.position.set(0.32, 0.18, 0.68);
    spoonGroup.rotation.y = 0.36;
    trayGroup.add(spoonGroup);

    // 8. Small Stoneware Chutney Ramekin
    const ramPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.28, 0.2),
      new THREE.Vector2(0.25, 0.2),
      new THREE.Vector2(0.2, 0.05),
      new THREE.Vector2(0.01, 0.05),
    ];
    const ramGeo = track(new THREE.LatheGeometry(ramPoints, 32));
    const ramekin = new THREE.Mesh(ramGeo, ceramicIvoryMat);
    ramekin.position.set(0.35, 0.135, -0.45);
    ramekin.castShadow = true;
    trayGroup.add(ramekin);

    const chutneyGeo = track(new THREE.CylinderGeometry(0.22, 0.2, 0.04, 24));
    const chutneyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6633, roughness: 0.52 }));
    const chutney = new THREE.Mesh(chutneyGeo, chutneyMat);
    chutney.position.set(0.35, 0.27, -0.45);
    trayGroup.add(chutney);

    // 9. Smoked Glass Tumbler with Amber Drink
    const tumblerGeo = track(new THREE.CylinderGeometry(0.27, 0.22, 0.72, 32, 1, true));
    const tumbler = new THREE.Mesh(tumblerGeo, glassMat);
    tumbler.position.set(1.18, 0.5, -0.42);
    tumbler.renderOrder = 3;
    trayGroup.add(tumbler);

    const liquidGeo = track(new THREE.CylinderGeometry(0.23, 0.2, 0.42, 24));
    const liquidMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xa45b1f,
        roughness: 0.2,
        transparent: true,
        opacity: 0.78,
      })
    );
    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.position.set(1.18, 0.35, -0.42);
    liquid.renderOrder = 2;
    trayGroup.add(liquid);

    // 10. Floating Ivory Embossed Menu Card
    const cardGroup = new THREE.Group();
    const cardGeo = track(new THREE.BoxGeometry(0.95, 1.26, 0.025));
    const cardEdgeMat = track(new THREE.MeshStandardMaterial({ color: 0xdfd7c7, roughness: 0.8 }));
    const cardFaceMat = track(
      new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.72, metalness: 0.02 })
    );
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardFaceMat,
      cardEdgeMat,
    ]);
    cardMesh.castShadow = true;
    cardGroup.add(cardMesh);
    cardGroup.position.set(1.16, 0.96, 0.42);
    cardGroup.rotation.set(-0.22, -0.34, 0.06);
    trayGroup.add(cardGroup);

    // 11. Floating Digital Data Bars (demand clusters rising beside the dish)
    const dataGroup = new THREE.Group();
    dataGroup.position.set(-0.55, 0.92, -0.78);
    const barHeights = [0.28, 0.52, 0.38, 0.72, 0.61];
    const bars: THREE.Mesh[] = [];
    barHeights.forEach((bh, idx) => {
      const geo = track(new THREE.BoxGeometry(0.11, bh, 0.11));
      const mat = idx === 3 ? saffronMat : brassMat;
      const bar = new THREE.Mesh(geo, mat);
      bar.position.set((idx - 2) * 0.24, bh / 2, 0);
      dataGroup.add(bar);
      bars.push(bar);
    });
    // Subtle hairline platform underneath bars
    const baseLineGeo = track(new THREE.BoxGeometry(1.32, 0.015, 0.28));
    const baseLine = new THREE.Mesh(
      baseLineGeo,
      track(
        new THREE.MeshStandardMaterial({
          color: 0xf5f1e8,
          roughness: 0.3,
          transparent: true,
          opacity: 0.22,
        })
      )
    );
    dataGroup.add(baseLine);
    trayGroup.add(dataGroup);

    // 12. Subtle Orbital Signal Arc linking Food Bowl -> Menu Card -> Data Bars
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, 0.72, 0.12),
      new THREE.Vector3(-0.15, 1.38, -0.36),
      new THREE.Vector3(0.55, 1.46, -0.18),
      new THREE.Vector3(1.12, 1.32, 0.42),
    ]);
    const arcGeo = track(new THREE.TubeGeometry(arcCurve, 44, 0.008, 8, false));
    const arcMesh = new THREE.Mesh(arcGeo, saffronMat);
    trayGroup.add(arcMesh);

    const pulseNodeGeo = track(new THREE.SphereGeometry(0.04, 16, 12));
    const pulseNode = new THREE.Mesh(pulseNodeGeo, saffronMat);
    trayGroup.add(pulseNode);

    // Soft grounded shadow plane beneath floating tray
    const shadowPlaneGeo = track(new THREE.PlaneGeometry(5.6, 4.0));
    const shadowPlaneMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.78;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax state
    let targetRotY = -0.18;
    let targetRotX = 0.08;
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = -0.18 + nx * 0.34;
      targetRotX = 0.08 + ny * 0.14;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    // Paced animation loop (zero per-frame allocations)
    const _arcPt = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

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

      if (!pausedRef.current) {
        elapsed += dt;
        const hover = reducedMotion ? 0 : Math.sin(elapsed * 0.85) * 0.09;
        trayGroup.position.y = 0.25 + hover;
        trayGroup.rotation.y = THREE.MathUtils.damp(trayGroup.rotation.y, targetRotY, 3.2, dt);
        trayGroup.rotation.x = THREE.MathUtils.damp(trayGroup.rotation.x, targetRotX, 3.2, dt);

        if (!reducedMotion) {
          cardGroup.position.y = 0.96 + Math.sin(elapsed * 1.15 + 0.8) * 0.05;
          dataGroup.position.y = 0.92 + Math.sin(elapsed * 1.05 + 1.6) * 0.045;
          bars.forEach((b, i) => {
            const s = 0.92 + Math.sin(elapsed * 1.6 + i * 0.9) * 0.12;
            b.scale.y = s;
            b.position.y = (barHeights[i] * s) / 2;
          });
          arcCurve.getPointAt((elapsed * 0.18) % 1, _arcPt);
          pulseNode.position.copy(_arcPt);
        }
        shadowPlaneMat.opacity = 0.72 - hover * 0.5;
        renderer.render(scene, camera);
      }

      if (reducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    // Initial frame
    trayGroup.rotation.set(targetRotX, targetRotY, 0);
    arcCurve.getPointAt(0.25, _arcPt);
    pulseNode.position.copy(_arcPt);
    renderer.render(scene, camera);
    if (!reducedMotion) {
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      ro?.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return null;
  }

  return <div ref={mountRef} className="h-full w-full" aria-hidden="true" />;
}
