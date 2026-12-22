import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HERO_MEDIA } from '../../data/storyContent';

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

/* ------------------------------------------------------------------ *
 * Procedural High-Fidelity Canvas Textures (zero external 404 deps)
 * ------------------------------------------------------------------ */

function createWalnutTextures(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  // Rich cognac-walnut base that catches studio light clearly on dark & light themes
  ctx.fillStyle = '#4d3422';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 150; i++) {
    const y = (i / 150) * 512;
    const wave = Math.sin(i * 0.28) * 14 + Math.cos(i * 0.11) * 6;
    const shade = 48 + Math.sin(i * 0.42) * 14 + (i % 6) * 2.2;
    ctx.strokeStyle = `rgba(${shade + 38}, ${shade + 16}, ${shade - 4}, 0.56)`;
    ctx.lineWidth = 1.4 + (i % 4) * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.8, 512, y);
    ctx.stroke();

    const bv = Math.max(40, Math.min(220, 128 + Math.sin(i * 0.55) * 42));
    bctx.strokeStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bctx.lineWidth = 1.2 + (i % 3) * 0.7;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.8, 512, y);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createStonewareTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#332d27';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    const alpha = 0.06 + (Math.sin(y * 0.45) * 0.5 + 0.5) * 0.08;
    ctx.fillStyle = `rgba(220, 204, 180, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let i = 0; i < 380; i++) {
    const sx = (i * 73) % 256;
    const sy = (i * 151) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(18,14,12,0.55)' : 'rgba(185,165,138,0.28)';
    ctx.fillRect(sx, sy, 1.6, 1.6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGrainBedTextures(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  const rad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  rad.addColorStop(0, '#d68f3c');
  rad.addColorStop(0.65, '#ba7228');
  rad.addColorStop(1, '#7a4417');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, 512, 512);

  const grainColors = ['#e6c88d', '#f0dbb0', '#d1a35e', '#a97738', '#c6883e'];
  for (let i = 0; i < 1100; i++) {
    const a = i * 2.39996;
    const dist = Math.sqrt(i / 1100) * 244;
    const gx = 256 + Math.cos(a) * dist;
    const gy = 256 + Math.sin(a) * dist;
    const rot = (i * 1.13) % Math.PI;
    const rx = 3.2 + (i % 4) * 1.1;
    const ry = 1.6 + (i % 3) * 0.5;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.fillStyle = grainColors[i % grainColors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bctx.save();
    bctx.translate(gx, gy);
    bctx.rotate(rot);
    bctx.fillStyle = i % 2 === 0 ? '#dcdcdc' : '#b8b8b8';
    bctx.beginPath();
    bctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }

  for (let i = 0; i < 150; i++) {
    const a = i * 1.618 * Math.PI * 2;
    const dist = (i * 37) % 210;
    ctx.fillStyle = i % 3 === 0 ? '#2f6a32' : '#9c3214';
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * dist, 256 + Math.sin(a) * dist, 1.9 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createPaneerSearTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#ebb968');
  grad.addColorStop(0.5, '#f6d592');
  grad.addColorStop(1, '#d28e3a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(64, 28, 10, 0.72)';
  ctx.lineWidth = 22;
  ctx.strokeRect(8, 8, 240, 240);

  for (let i = 0; i < 4; i++) {
    const x = 38 + i * 54;
    ctx.fillStyle = 'rgba(72, 30, 10, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x, 128 + (i % 2 === 0 ? -24 : 18), 16, 62, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createChutneyTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  grad.addColorStop(0, '#5ba14b');
  grad.addColorStop(0.7, '#3a7530');
  grad.addColorStop(1, '#234b1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(148, 205, 118, 0.36)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 4; t += 0.15) {
    const r = t * 7.5;
    const x = 128 + Math.cos(t) * r;
    const y = 128 + Math.sin(t) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createNaanTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e2c28e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {
    const bx = (i * 59 + 20) % 230;
    const by = (i * 89 + 20) % 230;
    const r = 10 + (i % 4) * 7;
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(68, 36, 16, 0.78)' : 'rgba(148, 94, 44, 0.42)');
    g.addColorStop(1, 'rgba(226, 194, 142, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPilotBriefTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 512, 680);
  bg.addColorStop(0, '#231f1a');
  bg.addColorStop(1, '#14120f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);

  ctx.strokeStyle = 'rgba(209, 172, 110, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, 464, 632);

  ctx.fillStyle = '#E87335';
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CAMPUS MENU LAB · 01', 54, 78);

  ctx.fillStyle = '#F8F3EA';
  ctx.font = 'italic 52px Georgia, serif';
  ctx.fillText('Pilot Brief', 54, 144);

  ctx.fillStyle = '#C9A468';
  ctx.fillRect(54, 168, 72, 2.5);
  ctx.fillStyle = 'rgba(248, 243, 234, 0.16)';
  ctx.fillRect(126, 169, 332, 1);

  const rows = [
    ['DEMAND SIGNAL', 'Paneer Bowl · Late Night'],
    ['BUDGET BAND', '₹120 – ₹170'],
    ['ZONE FOCUS', 'Hostel Zone A'],
    ['GAP STATUS', 'Unmatched Candidate'],
  ];

  rows.forEach(([label, val], idx) => {
    const y = 228 + idx * 78;
    ctx.fillStyle = '#AFA493';
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(label, 54, y);

    ctx.fillStyle = idx === 3 ? '#E87335' : '#F8F3EA';
    ctx.font = '500 24px Georgia, serif';
    ctx.fillText(val, 54, y + 32);

    ctx.fillStyle = 'rgba(248, 243, 234, 0.1)';
    ctx.fillRect(54, y + 50, 404, 1);
  });

  ctx.fillStyle = '#AFA493';
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('PRIORITY SCORE', 54, 566);

  ctx.fillStyle = '#F8F3EA';
  ctx.font = '600 44px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('82', 54, 618);
  ctx.fillStyle = '#C9A468';
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('/ 100', 118, 616);

  const bars = [0.46, 0.68, 0.54, 0.94, 0.78];
  bars.forEach((h, i) => {
    const bx = 330 + i * 26;
    const bh = h * 70;
    ctx.fillStyle = i === 3 ? '#E87335' : 'rgba(209, 172, 110, 0.78)';
    ctx.fillRect(bx, 622 - bh, 14, bh);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createConsoleBackTexture(maxAnisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(28, 24, 19, 0.92)';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(209, 172, 110, 0.24)';
  ctx.lineWidth = 1;
  for (let y = 36; y <= 216; y += 36) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(484, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(209, 172, 110, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 508, 252);

  ctx.fillStyle = '#D9B675';
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('LIVE DEMAND CLUSTERS · 0–100', 28, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSteamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 244, 224, 0.34)');
  g.addColorStop(0.45, 'rgba(245, 232, 210, 0.12)');
  g.addColorStop(1, 'rgba(245, 232, 210, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 122);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function createLeafShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.06, 0.05, 0.04, 0.13);
  s.quadraticCurveTo(0.01, 0.17, 0, 0.19);
  s.quadraticCurveTo(-0.01, 0.17, -0.04, 0.13);
  s.quadraticCurveTo(-0.06, 0.05, 0, 0);
  return s;
}

/**
 * Editorial visual fallback if WebGL is unavailable or loses context.
 * Ensures the right side of the hero is never empty.
 */
function HeroTrayFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center p-4">
      <div className="relative w-full max-w-[460px] overflow-hidden border border-[var(--cml-line-strong)] bg-[var(--cml-surface)] shadow-2xl">
        <img
          src={HERO_MEDIA}
          alt="Campus Menu Lab seared paneer grain bowl composition"
          className="aspect-[4/3] w-full object-cover"
        />
        <div className="flex items-center justify-between border-t border-[var(--cml-line)] px-5 py-3.5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
              Pilot Brief · Hostel Zone A
            </div>
            <div className="font-display text-lg text-[var(--cml-ink)]">
              Paneer Bowl · Late Night
            </div>
          </div>
          <div className="text-right font-mono">
            <div className="text-2xl font-semibold text-[var(--cml-ink)]">82</div>
            <div className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--cml-gold)]">
              / 100 score
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Resilient Studio PBR Hero Sculpture for Campus Menu Lab.
 * Uses optical physical glass (without offscreen transmission pass conflicts with alpha:true),
 * preserveDrawingBuffer:true, explicit canvas sizing, context-loss guards, and a rich
 * editorial fallback so the hero canvas is never blank.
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

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    let disposed = false;
    let ro: ResizeObserver | null = null;
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };

    let onPointerMove: ((e: PointerEvent) => void) | null = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x000000, 0);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.addEventListener('webglcontextlost', onContextLost, false);

      const width = Math.max(240, container.clientWidth || 640);
      const height = Math.max(240, container.clientHeight || 520);
      renderer.setSize(width, height, false);
      container.innerHTML = '';
      container.appendChild(canvas);

      const scene = new THREE.Scene();
      const fitCamera = (cam: THREE.PerspectiveCamera, w: number, h: number) => {
        const aspect = w / Math.max(1, h);
        cam.aspect = aspect;
        // Pull back smoothly when viewport is narrow/portrait so brass handles and orbital ring never clip
        const pull = aspect < 1.15 ? THREE.MathUtils.clamp(1.15 / Math.max(0.62, aspect), 1, 1.55) : 1;
        cam.position.set(0.3 * (aspect < 1 ? 0.5 : 1), 3.05 * pull, 6.2 * pull);
        cam.lookAt(0.02, 0.38, 0.05);
        cam.updateProjectionMatrix();
      };
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
      fitCamera(camera, width, height);

      // Studio environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = track(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
      scene.environment = envTex;
      pmrem.dispose();

      // Balanced 4-light studio rig designed to pop on both dark and light backdrops
      const hemi = new THREE.HemisphereLight(0xe4edf7, 0x4d3826, 0.9);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(0xffe2ba, 2.3);
      key.position.set(4.2, 6.6, 4.4);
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

      const fill = new THREE.DirectionalLight(0xf6efe3, 1.0);
      fill.position.set(-3.4, 2.4, 5.0);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0xf59f64, 1.55);
      rim.position.set(-4.8, 3.2, -3.6);
      scene.add(rim);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
      const walnut = createWalnutTextures(maxAniso);
      const stoneTex = track(createStonewareTexture(maxAniso));
      const grain = createGrainBedTextures(maxAniso);
      const paneerTex = track(createPaneerSearTexture(maxAniso));
      const chutneyTex = track(createChutneyTexture(maxAniso));
      const naanTex = track(createNaanTexture(maxAniso));
      const cardTex = track(createPilotBriefTexture(maxAniso));
      const consoleTex = track(createConsoleBackTexture(maxAniso));
      const steamTex = track(createSteamTexture());
      const shadowTex = track(createContactShadowTexture());
      track(walnut.map);
      track(walnut.bumpMap);
      track(grain.map);
      track(grain.bumpMap);

      const walnutMat = track(
        new THREE.MeshStandardMaterial({
          map: walnut.map,
          bumpMap: walnut.bumpMap,
          bumpScale: 0.015,
          roughness: 0.58,
          metalness: 0.06,
        })
      );
      const brassMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xd9b372,
          roughness: 0.2,
          metalness: 0.94,
          clearcoat: 0.35,
          envMapIntensity: 1.4,
        })
      );
      const stonewareMat = track(
        new THREE.MeshStandardMaterial({
          map: stoneTex,
          roughness: 0.62,
          metalness: 0.08,
        })
      );
      const ceramicIvoryMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xf0e8d8,
          roughness: 0.34,
          metalness: 0.04,
        })
      );
      const saffronGlowMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xe87335,
          roughness: 0.26,
          metalness: 0.16,
          emissive: 0xe87335,
          emissiveIntensity: 0.52,
        })
      );
      const darkGlassMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x26211b,
          roughness: 0.1,
          metalness: 0.25,
          transparent: true,
          opacity: 0.82,
          clearcoat: 1.0,
          depthWrite: false,
        })
      );
      // Clean optical glass without offscreen transmission pass (compatible with alpha:true on all GPUs)
      const tumblerGlassMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xeee8dc,
          roughness: 0.06,
          metalness: 0.1,
          reflectivity: 1.0,
          transparent: true,
          opacity: 0.34,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 2.0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );

      const trayGroup = new THREE.Group();
      trayGroup.position.set(0, 0.24, 0);
      scene.add(trayGroup);

      // 1. Handcrafted Beveled Cognac-Walnut Serving Platter
      const trayW = 3.92;
      const trayD = 2.54;
      const radCorner = 0.2;
      const outerShape = new THREE.Shape();
      outerShape.moveTo(-trayW / 2 + radCorner, -trayD / 2);
      outerShape.lineTo(trayW / 2 - radCorner, -trayD / 2);
      outerShape.quadraticCurveTo(trayW / 2, -trayD / 2, trayW / 2, -trayD / 2 + radCorner);
      outerShape.lineTo(trayW / 2, trayD / 2 - radCorner);
      outerShape.quadraticCurveTo(trayW / 2, trayD / 2, trayW / 2 - radCorner, trayD / 2);
      outerShape.lineTo(-trayW / 2 + radCorner, trayD / 2);
      outerShape.quadraticCurveTo(-trayW / 2, trayD / 2, -trayW / 2, trayD / 2 - radCorner);
      outerShape.lineTo(-trayW / 2, -trayD / 2 + radCorner);
      outerShape.quadraticCurveTo(-trayW / 2, -trayD / 2, -trayW / 2 + radCorner, -trayD / 2);

      const trayGeo = track(
        new THREE.ExtrudeGeometry(outerShape, {
          depth: 0.1,
          bevelEnabled: true,
          bevelSegments: 4,
          bevelSize: 0.045,
          bevelThickness: 0.045,
        })
      );
      trayGeo.rotateX(Math.PI / 2);
      const trayMesh = new THREE.Mesh(trayGeo, walnutMat);
      trayMesh.position.y = 0.1;
      trayMesh.receiveShadow = true;
      trayMesh.castShadow = true;
      trayGroup.add(trayMesh);

      // Recessed deck + brass inlay frame
      const deckGeo = track(new THREE.BoxGeometry(3.62, 0.012, 2.24));
      const deckMat = track(
        new THREE.MeshStandardMaterial({
          map: walnut.map,
          color: 0xd0b99e,
          roughness: 0.72,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.y = 0.145;
      deck.receiveShadow = true;
      trayGroup.add(deck);

      const trimFrontBack = track(new THREE.BoxGeometry(3.66, 0.018, 0.028));
      const trimSide = track(new THREE.BoxGeometry(0.028, 0.018, 2.29));
      [
        [trimFrontBack, 0, 0.15, -1.135],
        [trimFrontBack, 0, 0.15, 1.135],
        [trimSide, -1.825, 0.15, 0],
        [trimSide, 1.825, 0.15, 0],
      ].forEach(([geo, x, y, z]) => {
        const m = new THREE.Mesh(geo as THREE.BufferGeometry, brassMat);
        m.position.set(x as number, y as number, z as number);
        trayGroup.add(m);
      });

      // 2. Bolted Brass D-Handles
      const collarGeo = track(new THREE.CylinderGeometry(0.056, 0.064, 0.09, 20));
      collarGeo.rotateZ(Math.PI / 2);
      const buildHandle = (side: -1 | 1) => {
        const hg = new THREE.Group();
        const baseX = side * 1.98;
        const c1 = new THREE.Mesh(collarGeo, brassMat);
        c1.position.set(baseX, 0.1, -0.42);
        const c2 = new THREE.Mesh(collarGeo, brassMat);
        c2.position.set(baseX, 0.1, 0.42);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(baseX, 0.1, -0.42),
          new THREE.Vector3(baseX + side * 0.22, 0.15, -0.34),
          new THREE.Vector3(baseX + side * 0.26, 0.16, 0),
          new THREE.Vector3(baseX + side * 0.22, 0.15, 0.34),
          new THREE.Vector3(baseX, 0.1, 0.42),
        ]);
        const bar = new THREE.Mesh(
          track(new THREE.TubeGeometry(curve, 28, 0.028, 12, false)),
          brassMat
        );
        bar.castShadow = true;
        hg.add(c1, c2, bar);
        return hg;
      };
      trayGroup.add(buildHandle(-1), buildHandle(1));

      // 3. Soft Warm-Linen Folded Napkin framing the dark stoneware bowl
      const napkinGeo = track(new THREE.BoxGeometry(1.78, 0.028, 1.56));
      const napkinMat = track(
        new THREE.MeshStandardMaterial({ color: 0xcabfae, roughness: 0.92, metalness: 0.0 })
      );
      const napkin = new THREE.Mesh(napkinGeo, napkinMat);
      napkin.position.set(-0.62, 0.16, 0.14);
      napkin.rotation.y = 0.09;
      napkin.receiveShadow = true;
      trayGroup.add(napkin);

      // 4. Artisanal Stoneware Bowl
      const bowlPoints = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.45, 0),
        new THREE.Vector2(0.68, 0.16),
        new THREE.Vector2(0.82, 0.39),
        new THREE.Vector2(0.84, 0.52),
        new THREE.Vector2(0.77, 0.52),
        new THREE.Vector2(0.72, 0.36),
        new THREE.Vector2(0.49, 0.12),
        new THREE.Vector2(0.01, 0.09),
      ];
      const bowl = new THREE.Mesh(track(new THREE.LatheGeometry(bowlPoints, 48)), stonewareMat);
      bowl.position.set(-0.62, 0.17, 0.12);
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      trayGroup.add(bowl);

      const lipGeo = track(new THREE.TorusGeometry(0.805, 0.011, 10, 48));
      lipGeo.rotateX(Math.PI / 2);
      const lip = new THREE.Mesh(lipGeo, brassMat);
      lip.position.set(-0.62, 0.69, 0.12);
      trayGroup.add(lip);

      // 5. Saffron Grain & Millet Mound
      const riceGeo = track(
        new THREE.SphereGeometry(0.73, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2.2)
      );
      riceGeo.scale(1, 0.34, 1);
      const riceMat = track(
        new THREE.MeshStandardMaterial({
          map: grain.map,
          bumpMap: grain.bumpMap,
          bumpScale: 0.032,
          roughness: 0.8,
          metalness: 0.02,
        })
      );
      const rice = new THREE.Mesh(riceGeo, riceMat);
      rice.position.set(-0.62, 0.33, 0.12);
      rice.receiveShadow = true;
      trayGroup.add(rice);

      // 6. Beveled Charred Tandoori Paneer Cubes
      const pShape = new THREE.Shape();
      const ps = 0.085;
      pShape.moveTo(-ps, -ps + 0.02);
      pShape.quadraticCurveTo(-ps, -ps, -ps + 0.02, -ps);
      pShape.lineTo(ps - 0.02, -ps);
      pShape.quadraticCurveTo(ps, -ps, ps, -ps + 0.02);
      pShape.lineTo(ps, ps - 0.02);
      pShape.quadraticCurveTo(ps, ps, ps - 0.02, ps);
      pShape.lineTo(-ps + 0.02, ps);
      pShape.quadraticCurveTo(-ps, ps, -ps, ps - 0.02);
      pShape.closePath();

      const paneerGeo = track(
        new THREE.ExtrudeGeometry(pShape, {
          depth: 0.095,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.018,
          bevelThickness: 0.018,
        })
      );
      paneerGeo.rotateX(Math.PI / 2);
      const paneerMat = track(
        new THREE.MeshStandardMaterial({ map: paneerTex, roughness: 0.4, metalness: 0.04 })
      );
      (
        [
          [-0.82, 0.59, 0.02, 0.35, 0.12],
          [-0.52, 0.61, -0.05, -0.45, -0.08],
          [-0.65, 0.58, 0.25, 0.62, 0.1],
          [-0.36, 0.57, 0.18, 0.18, -0.1],
          [-0.9, 0.57, 0.24, -0.22, 0.09],
          [-0.59, 0.62, 0.08, 0.9, 0.05],
        ] as [number, number, number, number, number][]
      ).forEach(([x, y, z, ry, rx]) => {
        const cube = new THREE.Mesh(paneerGeo, paneerMat);
        cube.position.set(x, y, z);
        cube.rotation.set(rx, ry, 0.04);
        cube.castShadow = true;
        trayGroup.add(cube);
      });

      // Onion ribbons & herbs
      const onionMat = track(
        new THREE.MeshStandardMaterial({ color: 0x6b2b38, roughness: 0.32, metalness: 0.06 })
      );
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.1 + 0.3;
        const oc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.62 + Math.cos(ang) * 0.22, 0.54, 0.12 + Math.sin(ang) * 0.2),
          new THREE.Vector3(
            -0.62 + Math.cos(ang + 0.5) * 0.36,
            0.57,
            0.12 + Math.sin(ang + 0.5) * 0.34
          ),
          new THREE.Vector3(
            -0.62 + Math.cos(ang + 1.0) * 0.24,
            0.53,
            0.12 + Math.sin(ang + 1.0) * 0.25
          ),
        ]);
        trayGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(oc, 14, 0.015, 6, false)), onionMat));
      }

      const leafGeo = track(new THREE.ShapeGeometry(createLeafShape(), 8));
      leafGeo.rotateX(-Math.PI / 2);
      const leafMatDark = track(
        new THREE.MeshStandardMaterial({ color: 0x357b3c, roughness: 0.58, side: THREE.DoubleSide })
      );
      const leafMatLight = track(
        new THREE.MeshStandardMaterial({ color: 0x5aa352, roughness: 0.54, side: THREE.DoubleSide })
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        const rDist = 0.14 + (i % 2) * 0.21;
        const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMatDark : leafMatLight);
        leaf.position.set(
          -0.62 + Math.cos(a) * rDist,
          0.59 + (i % 3) * 0.012,
          0.12 + Math.sin(a) * rDist
        );
        leaf.rotation.set(0.28 - (i % 2) * 0.45, a + 0.6, 0.15);
        leaf.scale.setScalar(0.95 + (i % 3) * 0.18);
        trayGroup.add(leaf);
      }

      // Soft steam wisps
      const steamSprites: { sprite: THREE.Sprite; phase: number; baseX: number; baseZ: number }[] =
        [];
      for (let i = 0; i < 4; i++) {
        const sm = track(
          new THREE.SpriteMaterial({
            map: steamTex,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
          })
        );
        const sp = new THREE.Sprite(sm);
        const bx = -0.62 + (i - 1.5) * 0.16;
        const bz = 0.12 + ((i % 2) - 0.5) * 0.16;
        sp.position.set(bx, 0.72 + i * 0.16, bz);
        sp.scale.set(0.55, 0.55, 1);
        trayGroup.add(sp);
        steamSprites.push({ sprite: sp, phase: i * 0.25, baseX: bx, baseZ: bz });
      }

      // 7. Toasted Flatbread / Naan
      const naanShape = new THREE.Shape();
      naanShape.ellipse(0, 0, 0.46, 0.28, 0, Math.PI * 2, false, 0);
      const naanGeo = track(
        new THREE.ExtrudeGeometry(naanShape, {
          depth: 0.042,
          bevelEnabled: true,
          bevelSegments: 2,
          bevelSize: 0.03,
          bevelThickness: 0.025,
        })
      );
      naanGeo.rotateX(Math.PI / 2);
      const naanMat = track(new THREE.MeshStandardMaterial({ map: naanTex, roughness: 0.82 }));
      const naan1 = new THREE.Mesh(naanGeo, naanMat);
      naan1.position.set(-1.38, 0.2, -0.58);
      naan1.rotation.set(0.08, 0.5, -0.1);
      naan1.castShadow = true;
      const naan2 = new THREE.Mesh(naanGeo, naanMat);
      naan2.position.set(-1.26, 0.26, -0.44);
      naan2.rotation.set(0.14, 0.7, -0.16);
      naan2.scale.setScalar(0.88);
      naan2.castShadow = true;
      trayGroup.add(naan1, naan2);

      // 8. Curved Hammered-Brass Spoon
      const spoonGroup = new THREE.Group();
      const spoonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.42, 0.015, 0),
        new THREE.Vector3(-0.18, 0.032, 0),
        new THREE.Vector3(0.42, 0.012, 0),
      ]);
      const spoonNeck = new THREE.Mesh(
        track(new THREE.TubeGeometry(spoonCurve, 20, 0.022, 10, false)),
        brassMat
      );
      const spoonBowlGeo = track(
        new THREE.SphereGeometry(0.125, 22, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48)
      );
      spoonBowlGeo.scale(1.38, 0.44, 0.92);
      const spoonBowl = new THREE.Mesh(spoonBowlGeo, brassMat);
      spoonBowl.position.set(-0.52, 0.046, 0);
      spoonGroup.add(spoonNeck, spoonBowl);
      spoonGroup.position.set(0.18, 0.155, 0.82);
      spoonGroup.rotation.y = 0.22;
      trayGroup.add(spoonGroup);

      // 9. Ivory Stoneware Chutney Ramekin
      const ramPoints = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.22, 0),
        new THREE.Vector2(0.29, 0.21),
        new THREE.Vector2(0.26, 0.21),
        new THREE.Vector2(0.21, 0.055),
        new THREE.Vector2(0.01, 0.055),
      ];
      const ramekin = new THREE.Mesh(track(new THREE.LatheGeometry(ramPoints, 32)), ceramicIvoryMat);
      ramekin.position.set(0.36, 0.155, -0.34);
      ramekin.castShadow = true;
      trayGroup.add(ramekin);

      const chutney = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.245, 0.22, 0.045, 28)),
        track(new THREE.MeshStandardMaterial({ map: chutneyTex, roughness: 0.26, metalness: 0.04 }))
      );
      chutney.position.set(0.36, 0.305, -0.34);
      trayGroup.add(chutney);

      // 10. Smoked-Glass Tumbler with Amber Drink & Ice Cube
      const tumblerGroup = new THREE.Group();
      const tBase = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.22, 0.08, 28)),
        tumblerGlassMat
      );
      tBase.position.y = 0.04;
      const tWall = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.29, 0.24, 0.72, 32, 1, true)),
        tumblerGlassMat
      );
      tWall.position.y = 0.39;
      tWall.renderOrder = 3;
      const tRimGeo = track(new THREE.TorusGeometry(0.29, 0.014, 10, 32));
      tRimGeo.rotateX(Math.PI / 2);
      const tRim = new THREE.Mesh(tRimGeo, brassMat);
      tRim.position.y = 0.75;

      const liquid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.255, 0.22, 0.44, 24)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: 0xc9691e,
            roughness: 0.14,
            transparent: true,
            opacity: 0.88,
            clearcoat: 1.0,
          })
        )
      );
      liquid.position.y = 0.28;
      liquid.renderOrder = 2;

      const ice = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.18, 0.16, 0.18)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: 0xfff7ea,
            roughness: 0.08,
            transparent: true,
            opacity: 0.65,
            clearcoat: 1.0,
          })
        )
      );
      ice.position.set(0.02, 0.48, -0.02);
      ice.rotation.set(0.32, 0.5, 0.22);
      ice.renderOrder = 2;

      tumblerGroup.add(tBase, liquid, ice, tWall, tRim);
      tumblerGroup.position.set(1.24, 0.155, -0.52);
      trayGroup.add(tumblerGroup);

      // 11. Brass-Framed Dark Slate Pilot Brief Card
      const cardGroup = new THREE.Group();
      const cardGeo = track(new THREE.BoxGeometry(1.02, 1.35, 0.032));
      const cardFaceMat = track(
        new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.52, metalness: 0.1 })
      );
      const cardMesh = new THREE.Mesh(cardGeo, [
        brassMat,
        brassMat,
        brassMat,
        brassMat,
        cardFaceMat,
        stonewareMat,
      ]);
      cardMesh.castShadow = true;
      cardGroup.add(cardMesh);

      const cTopBot = track(new THREE.BoxGeometry(1.04, 0.024, 0.046));
      const cSide = track(new THREE.BoxGeometry(0.024, 1.37, 0.046));
      const cbTop = new THREE.Mesh(cTopBot, brassMat);
      cbTop.position.y = 0.68;
      const cbBot = new THREE.Mesh(cTopBot, brassMat);
      cbBot.position.y = -0.68;
      const cbL = new THREE.Mesh(cSide, brassMat);
      cbL.position.x = -0.51;
      const cbR = new THREE.Mesh(cSide, brassMat);
      cbR.position.x = 0.51;
      cardGroup.add(cbTop, cbBot, cbL, cbR);

      cardGroup.position.set(1.26, 1.04, 0.52);
      cardGroup.rotation.set(-0.2, -0.36, 0.04);
      trayGroup.add(cardGroup);

      // 12. Smoked-Glass & Brass Analytics Console
      const dataGroup = new THREE.Group();
      dataGroup.position.set(-0.56, 1.18, -0.94);

      const backPlate = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.64, 0.86)),
        track(
          new THREE.MeshStandardMaterial({
            map: consoleTex,
            roughness: 0.25,
            metalness: 0.2,
            transparent: true,
            opacity: 0.94,
          })
        )
      );
      backPlate.position.set(0, 0.42, -0.1);
      dataGroup.add(backPlate);

      const bottomRail = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 0.026, 0.28)), darkGlassMat);
      bottomRail.position.set(0, 0, 0.02);
      const railTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.68, 0.014, 0.016)), brassMat);
      railTrim.position.set(0, 0.013, 0.16);
      dataGroup.add(bottomRail, railTrim);

      const barHeights = [0.28, 0.48, 0.36, 0.68, 0.56];
      const bars: THREE.Mesh[] = [];
      const barCaps: THREE.Mesh[] = [];
      const capMatGold = track(
        new THREE.MeshStandardMaterial({
          color: 0xf6f1e7,
          emissive: 0xc9a468,
          emissiveIntensity: 0.35,
          roughness: 0.2,
        })
      );
      barHeights.forEach((bh, idx) => {
        const bar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.056, 0.056, bh, 20)),
          idx === 3 ? saffronGlowMat : brassMat
        );
        const bx = (idx - 2) * 0.28;
        bar.position.set(bx, bh / 2 + 0.015, 0.02);
        dataGroup.add(bar);
        bars.push(bar);

        const cap = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.059, 0.059, 0.024, 20)),
          idx === 3 ? saffronGlowMat : capMatGold
        );
        cap.position.set(bx, bh + 0.025, 0.02);
        dataGroup.add(cap);
        barCaps.push(cap);
      });
      trayGroup.add(dataGroup);

      // 13. Brushed-Gold Orbital Ring
      const orbitGeo = track(new THREE.TorusGeometry(2.55, 0.01, 8, 88));
      orbitGeo.rotateX(Math.PI / 2);
      const orbitRing = new THREE.Mesh(
        orbitGeo,
        track(
          new THREE.MeshStandardMaterial({
            color: 0xd9b372,
            roughness: 0.22,
            metalness: 0.9,
            transparent: true,
            opacity: 0.42,
          })
        )
      );
      orbitRing.position.y = 0.22;
      orbitRing.rotation.set(0.12, 0, -0.06);
      trayGroup.add(orbitRing);

      // 14. Dual Signal Arcs + Traveling Orbs
      const arcCurve1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.62, 0.72, 0.12),
        new THREE.Vector3(-0.68, 1.12, -0.35),
        new THREE.Vector3(-0.56, 1.32, -0.86),
      ]);
      const arcCurve2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.32, 1.56, -0.86),
        new THREE.Vector3(0.45, 1.78, -0.25),
        new THREE.Vector3(1.18, 1.56, 0.48),
      ]);
      const arcMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xd9b372,
          roughness: 0.22,
          metalness: 0.85,
          transparent: true,
          opacity: 0.72,
        })
      );
      trayGroup.add(
        new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve1, 28, 0.007, 8, false)), arcMat),
        new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve2, 36, 0.007, 8, false)), arcMat)
      );
      const orbGeo = track(new THREE.SphereGeometry(0.04, 14, 10));
      const orb1 = new THREE.Mesh(orbGeo, saffronGlowMat);
      const orb2 = new THREE.Mesh(orbGeo, saffronGlowMat);
      trayGroup.add(orb1, orb2);

      // Grounding contact shadow
      const shadowPlaneMat = track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );
      const shadowPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(6.0, 4.2)), shadowPlaneMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.78;
      scene.add(shadowPlane);

      // Mouse parallax
      let targetRotY = -0.18;
      let targetRotX = 0.06;
      onPointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        targetRotY = -0.18 + nx * 0.3;
        targetRotX = 0.06 + ny * 0.12;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!renderer || disposed) return;
        const w = Math.max(240, container.clientWidth || 640);
        const h = Math.max(220, container.clientHeight || 520);
        fitCamera(camera, w, h);
        renderer.setSize(w, h, false);
        renderer.render(scene, camera);
      };
      ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
      ro?.observe(container);

      const _arcPt = new THREE.Vector3();
      let lastTime = performance.now();
      let elapsed = 0;

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        try {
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
        } catch {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (disposed || !renderer) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (!pausedRef.current) {
          elapsed += dt;
          const hover = reducedMotion ? 0 : Math.sin(elapsed * 0.8) * 0.075;
          trayGroup.position.y = 0.24 + hover;
          trayGroup.rotation.y = THREE.MathUtils.damp(trayGroup.rotation.y, targetRotY, 3.2, dt);
          trayGroup.rotation.x = THREE.MathUtils.damp(trayGroup.rotation.x, targetRotX, 3.2, dt);

          if (!reducedMotion) {
            cardGroup.position.y = 1.04 + Math.sin(elapsed * 1.1 + 0.6) * 0.04;
            dataGroup.position.y = 1.18 + Math.sin(elapsed * 1.0 + 1.4) * 0.036;
            orbitRing.rotation.z = -0.06 + Math.sin(elapsed * 0.45) * 0.03;

            bars.forEach((b, i) => {
              const s = 0.92 + Math.sin(elapsed * 1.5 + i * 0.85) * 0.1;
              const h = barHeights[i] * s;
              b.scale.y = s;
              b.position.y = h / 2 + 0.015;
              barCaps[i].position.y = h + 0.025;
            });

            steamSprites.forEach((s) => {
              const t = (elapsed * 0.26 + s.phase) % 1;
              s.sprite.position.y = 0.66 + t * 0.72;
              s.sprite.position.x = s.baseX + Math.sin(t * Math.PI * 2 + s.phase * 6) * 0.05;
              const sc = 0.34 + t * 0.48;
              s.sprite.scale.set(sc, sc, 1);
              (s.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.28;
            });

            arcCurve1.getPointAt((elapsed * 0.28) % 1, _arcPt);
            orb1.position.copy(_arcPt);
            arcCurve2.getPointAt((elapsed * 0.24 + 0.5) % 1, _arcPt);
            orb2.position.copy(_arcPt);
          }

          shadowPlaneMat.opacity = 0.7 - hover * 0.42;
          renderer.render(scene, camera);
        }

        if (reducedMotion) return;
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      // Draw initial frame immediately
      trayGroup.rotation.set(targetRotX, targetRotY, 0);
      arcCurve1.getPointAt(0.35, _arcPt);
      orb1.position.copy(_arcPt);
      arcCurve2.getPointAt(0.65, _arcPt);
      orb2.position.copy(_arcPt);
      renderer.render(scene, camera);

      if (!reducedMotion) {
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }
    } catch (err) {
      console.error('HeroTrayScene WebGL init failed, rendering editorial fallback:', err);
      setFallback(true);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (onPointerMove) window.removeEventListener('pointermove', onPointerMove);
      ro?.disconnect();
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // Ignore double-dispose
        }
      });
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  if (fallback) {
    return <HeroTrayFallback />;
  }

  return <div ref={mountRef} className="h-full w-full" aria-hidden="true" />;
}
