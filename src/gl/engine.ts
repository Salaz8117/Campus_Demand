import {
  clamp,
  lookAt,
  mul,
  normalize,
  ortho,
  perspective,
  smoothstep,
  transform,
  type Mat4,
  type Vec3,
} from './math';
import { buildCulinarySculpture, SCULPTURE_META } from './sculpture';
import {
  COMP_FRAG,
  FULLSCREEN_VERT,
  MESH_FRAG,
  MESH_VERT,
  SHADOW_FRAG,
  SHADOW_VERT,
  TRAIL_FRAG,
} from './shaders';
import { computeLayout, type Layout } from '../layout';
import { PALETTE } from '../theme';

export type AnchorKey = keyof typeof SCULPTURE_META.anchors;

export interface AnchorProjection {
  x: number;
  y: number;
  front: boolean;
}

export interface TickData {
  yawDeg: number;
  following: boolean;
  anchors: Record<AnchorKey, AnchorProjection>;
  intro: number;
}

export type TickSink = (data: TickData) => void;

export interface EngineCallbacks {
  onTick?: TickSink;
  onReady?: () => void;
  onStatus?: (msg: string) => void;
  onError?: (reason: string) => void;
}

const TWIST: [number, number] = [-0.52, -0.18];
const PIVOT: [number, number] = [-0.45, 0.0];
const FOV_Y = (30 * Math.PI) / 180;

const hexToRgb = (hex: string): Vec3 => {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('Unable to allocate shader');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string
): { program: WebGLProgram; vs: WebGLShader; fs: WebGLShader } {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to allocate program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  return { program, vs, fs };
}

function assertProgram(
  gl: WebGL2RenderingContext,
  entry: { program: WebGLProgram; vs: WebGLShader; fs: WebGLShader },
  label: string
) {
  if (!gl.getShaderParameter(entry.vs, gl.COMPILE_STATUS)) {
    throw new Error(`${label} vertex shader: ${gl.getShaderInfoLog(entry.vs)}`);
  }
  if (!gl.getShaderParameter(entry.fs, gl.COMPILE_STATUS)) {
    throw new Error(`${label} fragment shader: ${gl.getShaderInfoLog(entry.fs)}`);
  }
  if (!gl.getProgramParameter(entry.program, gl.LINK_STATUS)) {
    throw new Error(`${label} link: ${gl.getProgramInfoLog(entry.program)}`);
  }
}

function createColorTarget(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  filter: number
): { fb: WebGLFramebuffer; tex: WebGLTexture } {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex };
}

function deformJS(
  p: Vec3,
  n: Vec3,
  headYaw: number,
  bodyYaw: number,
  headPitch: number,
  bodyPitch: number
): { p: Vec3; n: Vec3 } {
  const w = smoothstep(TWIST[0], TWIST[1], p[1]);
  const a = bodyYaw + (headYaw - bodyYaw) * w;
  const b = bodyPitch + (headPitch - bodyPitch) * w;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cb = Math.cos(b);
  const sb = Math.sin(b);

  const yawP = (v: Vec3): Vec3 => [ca * v[0] + sa * v[2], v[1], -sa * v[0] + ca * v[2]];
  const pitchP = (v: Vec3): Vec3 => {
    const qy = v[1] - PIVOT[0];
    const qz = v[2] - PIVOT[1];
    return [v[0], cb * qy - sb * qz + PIVOT[0], sb * qy + cb * qz + PIVOT[1]];
  };

  const dp = pitchP(yawP(p));
  const dnYaw = yawP(n);
  const dn = normalize([dnYaw[0], cb * dnYaw[1] - sb * dnYaw[2], sb * dnYaw[1] + cb * dnYaw[2]]);
  return { p: dp, n: dn };
}

export class SculptureEngine {
  private canvas: HTMLCanvasElement;
  private cb: EngineCallbacks;
  private gl: WebGL2RenderingContext;
  private raf = 0;
  private destroyed = false;
  private ready = false;
  private softwareGl = false;
  private reducedMotion = false;
  private paused = false;

  private layout: Layout;
  private cellCss = 1;
  private cellPx = 1;
  private cellsW = 1;
  private cellsH = 1;
  private trailW = 1;
  private trailH = 1;
  private shadowSize = 1024;

  // GL objects
  private vao!: WebGLVertexArrayObject;
  private fsVao!: WebGLVertexArrayObject;
  private posBuf!: WebGLBuffer;
  private normBuf!: WebGLBuffer;
  private occBuf!: WebGLBuffer;
  private idxBuf!: WebGLBuffer;
  private indexCount = 0;

  private shadowProg!: WebGLProgram;
  private meshProg!: WebGLProgram;
  private trailProg!: WebGLProgram;
  private compProg!: WebGLProgram;

  private shadowFb!: WebGLFramebuffer;
  private shadowTex!: WebGLTexture;
  private sceneTarget!: { fb: WebGLFramebuffer; tex: WebGLTexture; depth: WebGLRenderbuffer };
  private trailA!: { fb: WebGLFramebuffer; tex: WebGLTexture };
  private trailB!: { fb: WebGLFramebuffer; tex: WebGLTexture };
  private trailFlip = 0;

  // Uniform caches
  private shU: Record<string, WebGLUniformLocation | null> = {};
  private meU: Record<string, WebGLUniformLocation | null> = {};
  private trU: Record<string, WebGLUniformLocation | null> = {};
  private coU: Record<string, WebGLUniformLocation | null> = {};

  // Lighting & camera matrices
  private lightDir = normalize([0.52, 0.72, 0.46]);
  private rimDir = normalize([-0.78, 0.42, -0.45]);
  private fillDir = normalize([-0.6, -0.25, 0.72]);
  private lightVP: Mat4 = ortho(-1.6, 1.6, -1.6, 1.6, 0.2, 8.0);
  private viewProj: Mat4 = perspective(FOV_Y, 1, 0.1, 20);
  private camPos: Vec3 = [0, 0.15, 4.2];

  // Interaction state
  private pointerX = 0;
  private pointerY = 0;
  private pointerActive = false;
  private lastPointerMove = -10;
  private prevTrailX = 0;
  private prevTrailY = 0;
  private curTrailX = 0;
  private curTrailY = 0;
  private trailPending = false;
  private trailDirX = 0;
  private trailDirY = 0;
  private trailStrength = 0;

  private ringX = 0;
  private ringY = 0;
  private ringRadius = 0;
  private ringStrength = 0;

  // Pose state
  private headYaw = 0.22;
  private bodyYaw = 0.12;
  private headPitch = 0.16;
  private bodyPitch = 0.08;
  private velHeadYaw = 0;
  private velHeadPitch = 0;

  private elapsed = 0;
  private lastTime = 0;
  private intro = 1;
  private introStart = 0;

  private inkRgb = hexToRgb(PALETTE.ink);
  private inkDeepRgb = hexToRgb(PALETTE.inkDeep);
  private paperRgb = hexToRgb(PALETTE.paper);
  private sunRgb = hexToRgb(PALETTE.sun);

  private resizeObserver?: ResizeObserver;
  private onContextLostBound: (e: Event) => void;

  constructor(canvas: HTMLCanvasElement, cb: EngineCallbacks = {}) {
    this.canvas = canvas;
    this.cb = cb;

    const params = new URLSearchParams(window.location.search);
    const cellParam = parseFloat(params.get('cell') || '');
    this.cellCss = Number.isFinite(cellParam) && cellParam >= 1 && cellParam <= 4 ? cellParam : 1.5;

    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.intro = this.reducedMotion ? 0 : 1;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 unavailable');
    }
    this.gl = gl;

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.softwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    this.shadowSize = this.softwareGl ? 512 : 1536;

    this.layout = computeLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, this.cellCss);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.paused = true;
      this.cb.onError?.('Graphics context paused');
    };
    this.canvas.addEventListener('webglcontextlost', this.onContextLostBound);

    this.initPipeline();
  }

  private initPipeline() {
    const gl = this.gl;
    this.cb.onStatus?.('Preparing the print…');

    const sh = linkProgram(gl, SHADOW_VERT, SHADOW_FRAG);
    const me = linkProgram(gl, MESH_VERT, MESH_FRAG);
    const tr = linkProgram(gl, FULLSCREEN_VERT, TRAIL_FRAG);
    const co = linkProgram(gl, FULLSCREEN_VERT, COMP_FRAG);

    const finishSetup = () => {
      if (this.destroyed) return;
      try {
        assertProgram(gl, sh, 'shadow');
        assertProgram(gl, me, 'mesh');
        assertProgram(gl, tr, 'trail');
        assertProgram(gl, co, 'comp');
      } catch (err) {
        this.cb.onError?.(err instanceof Error ? err.message : 'Shader compilation failed');
        return;
      }

      this.shadowProg = sh.program;
      this.meshProg = me.program;
      this.trailProg = tr.program;
      this.compProg = co.program;

      this.cacheUniforms();
      this.uploadGeometry();
      this.createShadowTarget();
      this.resize(this.canvas.clientWidth || window.innerWidth, this.canvas.clientHeight || window.innerHeight);

      this.lightVP = mul(
        ortho(-1.35, 1.35, -1.35, 1.35, 0.2, 6.0),
        lookAt([this.lightDir[0] * 2.8, this.lightDir[1] * 2.8, this.lightDir[2] * 2.8], [0, -0.05, 0])
      );

      this.ready = true;
      this.introStart = performance.now();
      this.lastTime = performance.now();
      this.cb.onStatus?.('Ready');
      this.cb.onReady?.();

      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0 && rect.height > 0) {
            this.resize(rect.width, rect.height);
          }
        });
        this.resizeObserver.observe(this.canvas);
      }

      this.loop(performance.now());
    };

    const parallel = gl.getExtension('KHR_parallel_shader_compile') as {
      COMPLETION_STATUS_KHR: number;
    } | null;

    if (parallel) {
      const check = () => {
        if (this.destroyed) return;
        const done =
          gl.getProgramParameter(sh.program, parallel.COMPLETION_STATUS_KHR) &&
          gl.getProgramParameter(me.program, parallel.COMPLETION_STATUS_KHR) &&
          gl.getProgramParameter(tr.program, parallel.COMPLETION_STATUS_KHR) &&
          gl.getProgramParameter(co.program, parallel.COMPLETION_STATUS_KHR);
        if (done) {
          finishSetup();
        } else {
          this.raf = requestAnimationFrame(check);
        }
      };
      this.raf = requestAnimationFrame(check);
    } else {
      finishSetup();
    }
  }

  private cacheUniforms() {
    const gl = this.gl;
    const grab = (prog: WebGLProgram, names: string[]) => {
      const out: Record<string, WebGLUniformLocation | null> = {};
      for (const n of names) out[n] = gl.getUniformLocation(prog, n);
      return out;
    };
    this.shU = grab(this.shadowProg, [
      'uLightVP',
      'uHeadYaw',
      'uBodyYaw',
      'uHeadPitch',
      'uBodyPitch',
      'uTwist',
      'uPivot',
    ]);
    this.meU = grab(this.meshProg, [
      'uViewProj',
      'uLightVP',
      'uHeadYaw',
      'uBodyYaw',
      'uHeadPitch',
      'uBodyPitch',
      'uTwist',
      'uPivot',
      'uKey',
      'uRim',
      'uFill',
      'uCam',
      'uShadow',
      'uShadowTexel',
      'uExposure',
      'uGamma',
      'uRimAmt',
      'uSheen',
    ]);
    this.trU = grab(this.trailProg, [
      'uPrev',
      'uA',
      'uB',
      'uRadius',
      'uStrength',
      'uDecay',
      'uDir',
      'uRing',
      'uRingW',
    ]);
    this.coU = grab(this.compProg, [
      'uScene',
      'uTrail',
      'uCells',
      'uCellPx',
      'uTime',
      'uIntro',
      'uIntroCenter',
      'uIntroRadius',
      'uScatter',
      'uSmear',
      'uLift',
      'uDeep',
      'uSparks',
      'uInk',
      'uInkDeep',
      'uPaper',
      'uSun',
    ]);
  }

  private uploadGeometry() {
    const gl = this.gl;
    const mesh = buildCulinarySculpture();
    this.indexCount = mesh.indices.length;

    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);

    this.posBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    this.normBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    this.occBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.occBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.occ, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    this.idxBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    this.fsVao = gl.createVertexArray()!;
  }

  private createShadowTarget() {
    const gl = this.gl;
    const s = this.shadowSize;
    this.shadowTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, s, s, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

    this.shadowFb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private disposeTargets() {
    const gl = this.gl;
    if (this.sceneTarget) {
      gl.deleteFramebuffer(this.sceneTarget.fb);
      gl.deleteTexture(this.sceneTarget.tex);
      gl.deleteRenderbuffer(this.sceneTarget.depth);
    }
    if (this.trailA) {
      gl.deleteFramebuffer(this.trailA.fb);
      gl.deleteTexture(this.trailA.tex);
    }
    if (this.trailB) {
      gl.deleteFramebuffer(this.trailB.fb);
      gl.deleteTexture(this.trailB.tex);
    }
  }

  public resize(cssW: number, cssH: number) {
    const gl = this.gl;
    const rawDpr = this.softwareGl ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cssW));
    const h = Math.max(1, Math.round(cssH));
    this.layout = computeLayout(w, h, rawDpr, this.cellCss);

    const drawW = Math.max(1, Math.round(w * this.layout.dpr));
    const drawH = Math.max(1, Math.round(h * this.layout.dpr));
    if (this.canvas.width !== drawW || this.canvas.height !== drawH) {
      this.canvas.width = drawW;
      this.canvas.height = drawH;
    }

    this.cellPx = Math.max(1, Math.round(this.cellCss * this.layout.dpr));
    this.cellsW = Math.max(16, Math.ceil(drawW / this.cellPx));
    this.cellsH = Math.max(16, Math.ceil(drawH / this.cellPx));
    this.trailW = Math.max(32, Math.round(w / 4));
    this.trailH = Math.max(32, Math.round(h / 4));

    this.disposeTargets();

    // Offscreen scene target at cell resolution
    const st = createColorTarget(gl, this.cellsW, this.cellsH, gl.NEAREST);
    const depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, this.cellsW, this.cellsH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, st.fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sceneTarget = { ...st, depth };

    // Trail ping-pong targets
    this.trailA = createColorTarget(gl, this.trailW, this.trailH, gl.LINEAR);
    this.trailB = createColorTarget(gl, this.trailW, this.trailH, gl.LINEAR);
    for (const target of [this.trailA, this.trailB]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      gl.clearColor(0, 0.5, 0.5, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.trailFlip = 0;

    // Update projection so the vessel height matches layout.headPx and center sits at (cx, eyeY)
    const halfH = Math.tan(FOV_Y / 2);
    const worldPerPx = 1 / Math.max(1, this.layout.headPx);
    const camZ = 1 / (2 * halfH * worldPerPx / h);
    const aspect = w / h;
    const ndcShiftX = (this.layout.cx / w) * 2 - 1;
    const ndcShiftY = 1 - (this.layout.eyeY / h) * 2;

    this.camPos = [0, 0.14, camZ];
    const view = lookAt(this.camPos, [0, -0.06, 0]);
    const proj = perspective(FOV_Y, aspect, Math.max(0.2, camZ - 3.5), camZ + 4.5, ndcShiftX, ndcShiftY);
    this.viewProj = mul(proj, view);
  }

  public pointerMove(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    const tx = nx * this.trailW;
    const ty = (1 - ny) * this.trailH;
    if (!this.pointerActive) {
      this.prevTrailX = tx;
      this.prevTrailY = ty;
    } else {
      this.prevTrailX = this.curTrailX;
      this.prevTrailY = this.curTrailY;
    }
    this.curTrailX = tx;
    this.curTrailY = ty;

    const dx = this.curTrailX - this.prevTrailX;
    const dy = this.curTrailY - this.prevTrailY;
    const len = Math.hypot(dx, dy);
    if (len > 0.25) {
      this.trailDirX = dx / len;
      this.trailDirY = dy / len;
      this.trailStrength = clamp(len / 8, 0.22, 0.92);
      this.trailPending = true;
    }

    this.pointerX = clamp(nx * 2 - 1, -1, 1);
    this.pointerY = clamp(ny * 2 - 1, -1, 1);
    this.pointerActive = true;
    this.lastPointerMove = this.elapsed;
  }

  public pointerDown(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    this.ringX = nx * this.trailW;
    this.ringY = (1 - ny) * this.trailH;
    this.ringRadius = 2;
    this.ringStrength = 1.0;
    this.pointerMove(clientX, clientY);
  }

  public pointerLeave() {
    this.pointerActive = false;
  }

  public replay() {
    if (this.reducedMotion) return;
    this.intro = 1;
    this.introStart = performance.now();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  private loop = (now: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.ready || this.paused) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Intro dust-settle ramp
    if (this.reducedMotion) {
      this.intro = 0;
    } else {
      const introAge = (now - this.introStart) / 1000;
      this.intro = clamp(1 - introAge / 1.45, 0, 1);
      this.intro = this.intro * this.intro;
    }

    // Target yaw & pitch: follow cursor while active, gentle idle sweep otherwise
    const recentlyActive = this.pointerActive && this.elapsed - this.lastPointerMove < 4.5;
    let targetYaw: number;
    let targetPitch: number;
    if (recentlyActive && !this.reducedMotion) {
      targetYaw = this.pointerX * 0.62 + Math.sin(this.elapsed * 0.55) * 0.04;
      targetPitch = 0.22 + this.pointerY * 0.2;
    } else if (this.reducedMotion) {
      targetYaw = 0.3;
      targetPitch = 0.2;
    } else {
      targetYaw = Math.sin(this.elapsed * 0.36) * 0.48 + 0.16;
      targetPitch = 0.2 + Math.sin(this.elapsed * 0.24) * 0.06;
    }

    // Spring-damper head/cloche turn, softer lag on plinth/bowl
    const stiffness = 36;
    const damping = 9.5;
    this.velHeadYaw += ((targetYaw - this.headYaw) * stiffness - this.velHeadYaw * damping) * dt;
    this.velHeadPitch += ((targetPitch - this.headPitch) * stiffness - this.velHeadPitch * damping) * dt;
    this.headYaw += this.velHeadYaw * dt;
    this.headPitch += this.velHeadPitch * dt;
    this.bodyYaw += (this.headYaw * 0.62 - this.bodyYaw) * Math.min(1, dt * 4.5);
    this.bodyPitch += (this.headPitch * 0.45 - this.bodyPitch) * Math.min(1, dt * 4.5);

    // Expanding click shockwave
    if (this.ringStrength > 0.01) {
      this.ringRadius += dt * Math.max(this.trailW, this.trailH) * 0.85;
      this.ringStrength *= Math.pow(0.08, dt);
    } else {
      this.ringStrength = 0;
    }

    this.renderFrame();

    // Project anchors for SVG leader marks + emit dial state
    const anchors = {} as Record<AnchorKey, AnchorProjection>;
    const w = this.layout.vw;
    const h = this.layout.vh;
    (Object.keys(SCULPTURE_META.anchors) as AnchorKey[]).forEach((key) => {
      const a = SCULPTURE_META.anchors[key];
      const def = deformJS(a.p, a.n, this.headYaw, this.bodyYaw, this.headPitch, this.bodyPitch);
      const clip = transform(this.viewProj, def.p);
      const iw = clip[3] !== 0 ? 1 / clip[3] : 1;
      const sx = (clip[0] * iw * 0.5 + 0.5) * w;
      const sy = (0.5 - clip[1] * iw * 0.5) * h;
      const toCam = normalize([
        this.camPos[0] - def.p[0],
        this.camPos[1] - def.p[1],
        this.camPos[2] - def.p[2],
      ]);
      const dot = def.n[0] * toCam[0] + def.n[1] * toCam[1] + def.n[2] * toCam[2];
      anchors[key] = { x: sx, y: sy, front: dot > -0.18 };
    });

    this.cb.onTick?.({
      yawDeg: Math.round((this.headYaw * 180) / Math.PI),
      following: recentlyActive,
      anchors,
      intro: this.intro,
    });
  };

  private renderFrame() {
    const gl = this.gl;

    // Pass 1: Shadow depth map
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.8, 2.5);

    gl.useProgram(this.shadowProg);
    gl.uniformMatrix4fv(this.shU.uLightVP, false, this.lightVP);
    gl.uniform1f(this.shU.uHeadYaw, this.headYaw);
    gl.uniform1f(this.shU.uBodyYaw, this.bodyYaw);
    gl.uniform1f(this.shU.uHeadPitch, this.headPitch);
    gl.uniform1f(this.shU.uBodyPitch, this.bodyPitch);
    gl.uniform2f(this.shU.uTwist, TWIST[0], TWIST[1]);
    gl.uniform2f(this.shU.uPivot, PIVOT[0], PIVOT[1]);

    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Pass 2: Mesh luminance & sheen at cell resolution
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.fb);
    gl.viewport(0, 0, this.cellsW, this.cellsH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.meshProg);
    gl.uniformMatrix4fv(this.meU.uViewProj, false, this.viewProj);
    gl.uniformMatrix4fv(this.meU.uLightVP, false, this.lightVP);
    gl.uniform1f(this.meU.uHeadYaw, this.headYaw);
    gl.uniform1f(this.meU.uBodyYaw, this.bodyYaw);
    gl.uniform1f(this.meU.uHeadPitch, this.headPitch);
    gl.uniform1f(this.meU.uBodyPitch, this.bodyPitch);
    gl.uniform2f(this.meU.uTwist, TWIST[0], TWIST[1]);
    gl.uniform2f(this.meU.uPivot, PIVOT[0], PIVOT[1]);
    gl.uniform3fv(this.meU.uKey, this.lightDir);
    gl.uniform3fv(this.meU.uRim, this.rimDir);
    gl.uniform3fv(this.meU.uFill, this.fillDir);
    gl.uniform3fv(this.meU.uCam, this.camPos);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.uniform1i(this.meU.uShadow, 0);
    gl.uniform1f(this.meU.uShadowTexel, 1 / this.shadowSize);
    gl.uniform1f(this.meU.uExposure, 1.18);
    gl.uniform1f(this.meU.uGamma, 0.92);
    gl.uniform1f(this.meU.uRimAmt, 0.72);
    gl.uniform1f(this.meU.uSheen, 1.0);

    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);

    // Pass 3: Ping-pong cursor wake trail
    const srcTrail = this.trailFlip === 0 ? this.trailA : this.trailB;
    const dstTrail = this.trailFlip === 0 ? this.trailB : this.trailA;
    this.trailFlip = 1 - this.trailFlip;

    gl.bindFramebuffer(gl.FRAMEBUFFER, dstTrail.fb);
    gl.viewport(0, 0, this.trailW, this.trailH);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.trailProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, srcTrail.tex);
    gl.uniform1i(this.trU.uPrev, 0);
    gl.uniform2f(this.trU.uA, this.prevTrailX, this.prevTrailY);
    gl.uniform2f(this.trU.uB, this.curTrailX, this.curTrailY);
    gl.uniform1f(this.trU.uRadius, Math.max(9, this.trailW * 0.048));
    gl.uniform1f(this.trU.uStrength, this.trailPending ? this.trailStrength : 0);
    gl.uniform1f(this.trU.uDecay, 0.935);
    gl.uniform2f(this.trU.uDir, this.trailDirX, this.trailDirY);
    gl.uniform4f(this.trU.uRing, this.ringX, this.ringY, this.ringRadius, this.ringStrength);
    gl.uniform1f(this.trU.uRingW, Math.max(6, this.trailW * 0.032));

    gl.bindVertexArray(this.fsVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.trailPending = false;

    // Pass 4: Ordered 4x4 Bayer dither composite to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.compProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
    gl.uniform1i(this.coU.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, dstTrail.tex);
    gl.uniform1i(this.coU.uTrail, 1);

    gl.uniform2f(this.coU.uCells, this.cellsW, this.cellsH);
    gl.uniform1f(this.coU.uCellPx, this.cellPx);
    gl.uniform1f(this.coU.uTime, this.elapsed);
    gl.uniform1f(this.coU.uIntro, this.intro);
    gl.uniform2f(
      this.coU.uIntroCenter,
      (this.layout.cx / this.layout.vw) * this.cellsW,
      (1 - this.layout.eyeY / this.layout.vh) * this.cellsH
    );
    gl.uniform1f(this.coU.uIntroRadius, Math.max(this.cellsW, this.cellsH) * 0.52);
    gl.uniform1f(this.coU.uScatter, this.reducedMotion ? 0 : 10.5);
    gl.uniform1f(this.coU.uSmear, this.reducedMotion ? 0 : 16.0);
    gl.uniform1f(this.coU.uLift, this.reducedMotion ? 0 : 9.0);
    gl.uniform1f(this.coU.uDeep, 0.28);
    gl.uniform1f(this.coU.uSparks, this.reducedMotion ? 0 : 0.22);
    gl.uniform3fv(this.coU.uInk, this.inkRgb);
    gl.uniform3fv(this.coU.uInkDeep, this.inkDeepRgb);
    gl.uniform3fv(this.coU.uPaper, this.paperRgb);
    gl.uniform3fv(this.coU.uSun, this.sunRgb);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    const gl = this.gl;
    this.disposeTargets();
    if (this.shadowFb) gl.deleteFramebuffer(this.shadowFb);
    if (this.shadowTex) gl.deleteTexture(this.shadowTex);
    if (this.posBuf) gl.deleteBuffer(this.posBuf);
    if (this.normBuf) gl.deleteBuffer(this.normBuf);
    if (this.occBuf) gl.deleteBuffer(this.occBuf);
    if (this.idxBuf) gl.deleteBuffer(this.idxBuf);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.fsVao) gl.deleteVertexArray(this.fsVao);
    if (this.shadowProg) gl.deleteProgram(this.shadowProg);
    if (this.meshProg) gl.deleteProgram(this.meshProg);
    if (this.trailProg) gl.deleteProgram(this.trailProg);
    if (this.compProg) gl.deleteProgram(this.compProg);
  }
}
