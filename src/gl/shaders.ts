/* All GLSL ES 3.00 shaders for the 4-pass ordered-dither WebGL2 sculpture engine. */

const DEFORM = /* glsl */ `
uniform float uHeadYaw;
uniform float uBodyYaw;
uniform float uHeadPitch;
uniform float uBodyPitch;
uniform vec2 uTwist;     // y range over which plinth rotation blends into upper vessel/cloche turn
uniform vec2 uPivot;     // pitch pivot (y, z)

vec3 yawRot(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
vec3 pitchRot(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  vec3 q = p - vec3(0., uPivot.x, uPivot.y);
  q = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
  return q + vec3(0., uPivot.x, uPivot.y);
}
void deform(inout vec3 p, inout vec3 n) {
  float w = smoothstep(uTwist.x, uTwist.y, p.y);
  float a = mix(uBodyYaw, uHeadYaw, w);
  float b = mix(uBodyPitch, uHeadPitch, w);
  p = pitchRot(yawRot(p, a), b);
  n = normalize(pitchRot(yawRot(n, a), b) - pitchRot(vec3(0.), b));
}
`;

export const SHADOW_VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
uniform mat4 uLightVP;
${DEFORM}
void main() {
  vec3 p = aPos;
  vec3 n = aNorm;
  deform(p, n);
  gl_Position = uLightVP * vec4(p, 1.);
}`;

export const SHADOW_FRAG = /* glsl */ `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(1.); }`;

export const MESH_VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec2 aOcc; // x = ambient occlusion, y = cavity (0.5 neutral)
uniform mat4 uViewProj;
uniform mat4 uLightVP;
${DEFORM}
out vec3 vP;
out vec3 vN;
out vec2 vOcc;
out vec4 vShadow;
void main() {
  vec3 p = aPos;
  vec3 n = aNorm;
  deform(p, n);
  vP = p;
  vN = n;
  vOcc = aOcc;
  vShadow = uLightVP * vec4(p + n * 0.008, 1.);
  gl_Position = uViewProj * vec4(p, 1.);
}`;

export const MESH_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vP;
in vec3 vN;
in vec2 vOcc;
in vec4 vShadow;
uniform vec3 uKey;
uniform vec3 uRim;
uniform vec3 uFill;
uniform vec3 uCam;
uniform sampler2DShadow uShadow;
uniform float uShadowTexel;
uniform float uExposure;
uniform float uGamma;
uniform float uRimAmt;
uniform float uSheen;
out vec4 o;

float shadowAt(vec4 lp) {
  vec3 c = lp.xyz / lp.w * 0.5 + 0.5;
  if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.;
  float k = uShadowTexel * 1.35;
  float s = texture(uShadow, vec3(c.xy + vec2(-k, -k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(k, -k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(-k, k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(k, k), c.z));
  return s * 0.25;
}

void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCam - vP);
  float ao = vOcc.x;
  float cav = vOcc.y * 2. - 1.;
  float crease = smoothstep(0.14, 0.8, cav);
  float ridge = smoothstep(0.24, 0.85, -cav);
  float sh = shadowAt(vShadow);

  float ndl = dot(N, uKey);
  float wrapK = clamp((ndl + 0.24) / 1.24, 0., 1.);
  float key = pow(wrapK, 1.4) * mix(0.18, 1., sh);
  float sky = 0.5 + 0.5 * N.y;
  float fill = max(dot(N, uFill), 0.);
  float facing = max(dot(N, V), 0.);
  float fres = pow(1. - facing, 2.5);
  float rim = fres * smoothstep(-0.32, 0.48, dot(N, uRim));

  float lum = key * 1.04 * mix(0.46, 1., ao);
  lum += (sky * 0.18 + fill * 0.12) * ao * ao;
  lum *= 1. - crease * 0.55;
  lum += ridge * 0.08 * sh;

  vec3 H = normalize(uKey + V);
  float spec = pow(max(dot(N, H), 0.), 26.) * sh * ao;
  lum += spec * 0.2 + rim * uRimAmt;

  lum = pow(clamp(lum * uExposure, 0., 1.), uGamma);
  float sheen = clamp(rim * 1.55 + spec * 0.6 * smoothstep(0.55, 1., lum), 0., 1.) * uSheen;
  o = vec4(lum, sheen, 0., 1.);
}`;

export const FULLSCREEN_VERT = /* glsl */ `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

/** Cursor wake ping-pong trail: R = intensity, GB = direction of motion (0.5 = none). */
export const TRAIL_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uStrength;
uniform float uDecay;
uniform vec2 uDir;
uniform vec4 uRing;
uniform float uRingW;
out vec4 o;
void main() {
  vec4 p = texture(uPrev, vUv);
  float r = max(p.r * uDecay - 0.0045, 0.);
  vec2 vel = (p.gb * 2. - 1.) * uDecay;
  vec2 fc = gl_FragCoord.xy;
  vec2 pa = fc - uA;
  vec2 ba = uB - uA;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.);
  float d = length(pa - ba * h);
  float s = exp(-(d * d) / (uRadius * uRadius)) * uStrength;
  float rd = (length(fc - uRing.xy) - uRing.z) / uRingW;
  float ring = exp(-rd * rd) * uRing.w;
  float add = clamp(max(s, ring), 0., 1.);
  r = r + add * (1. - r);
  vel = mix(vel, uDir, clamp(s * 1.4, 0., 1.));
  o = vec4(r, vel * 0.5 + 0.5, 1.);
}`;

/** 4x4 ordered Bayer dither print with fizzing grain wake, smear, lift & lime sparks. */
export const COMP_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uTrail;
uniform vec2 uCells;
uniform float uCellPx;
uniform float uTime;
uniform float uIntro;
uniform vec2 uIntroCenter;
uniform float uIntroRadius;
uniform float uScatter;
uniform float uSmear;
uniform float uLift;
uniform float uDeep;
uniform float uSparks;
uniform vec3 uInk;
uniform vec3 uInkDeep;
uniform vec3 uPaper;
uniform vec3 uSun;
out vec4 o;

const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
float bayer(vec2 c) {
  ivec2 p = ivec2(mod(c, 4.));
  return (BAYER[p.x + p.y * 4] + 0.5) / 16.;
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uCellPx);
  vec2 uv = (cell + 0.5) / uCells;
  vec4 tr = texture(uTrail, uv);
  float t = smoothstep(0.025, 0.9, tr.r);
  // intro: sculpture starts as dust and settles from the center outward
  float d = length((cell - uIntroCenter) / uIntroRadius);
  t = max(t, clamp(uIntro * 2.4 - d * 0.85, 0., 1.));

  float frame = floor(uTime * 30.);
  vec2 h = hash22(cell + frame * vec2(7.31, 3.17));
  vec2 g = hash22(cell.yx * 1.37 + frame * vec2(1.93, 5.29));
  vec2 dir = tr.gb * 2. - 1.;
  float tt = t * t;
  vec2 off = (h - 0.5) * 2. * uScatter * t - dir * uSmear * tt * g.x + vec2(0., -uLift * tt * g.y);
  vec2 sc = clamp(cell + off, vec2(0.), uCells - 1.);
  vec4 s = texelFetch(uScene, ivec2(sc), 0);
  if (s.a < 0.5) {
    o = vec4(0.);
    return;
  }
  float lum = s.r;
  float th = mix(bayer(cell), g.x, smoothstep(0.04, 0.45, t));
  vec3 col;
  if (lum > th) {
    col = uPaper;
    if (s.g > bayer(cell + vec2(2., 1.))) col = uSun;
    if (h.y > 1. - uSparks * tt) col = uSun;
  } else {
    col = lum < uDeep * bayer(cell + vec2(1., 3.)) ? uInkDeep : uInk;
  }
  o = vec4(col, 1.);
}`;
