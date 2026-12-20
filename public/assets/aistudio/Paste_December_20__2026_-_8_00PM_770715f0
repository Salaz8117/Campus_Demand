# Heliotrope — Dithered Sculpture Hero Rebuild Prompt

> One-shot prompt for an AI code generator (Claude Code, Cursor, v0, Bolt, etc.). Paste this entire file as a single prompt into an empty directory. It contains the exact, complete source of every file in the project — follow it literally and the result is pixel-for-pixel the original.

## What this project is

**Heliotrope** is a one-screen, no-scroll **hero for a solar-grid forecasting company**, built around a **real 3D marble-bust scan printed live as a two-tone dither** in raw WebGL2. The page is a deep bottle green. In the middle stands a classical bust, the ideal portrait of Alexander the Great as Helios (a public-domain plaster-cast scan), lit with real shadows, ambient occlusion and carved-crease shading, and printed in a 4 × 4 ordered dither of cream paper dots on green ink. The deepest shadows print in a darker green so the head reads as a solid, and the sunlit rim and highlights break into lime dots. On load the whole bust starts as dust and settles from the face outward while the head turns in. The head then follows the cursor, turning on the neck while the chest takes about a third of the turn. To the left it goes all the way to profile, to the right it stops at about 62°, and the key light leans toward the cursor. When the pointer has been still for 3.4 s the bust goes back to tracking the sun on its own, a slow ~17-second sweep from the front to the left profile to a three-quarter right. Moving the cursor across the bust leaves a wake: inside it the dots break into fizzing grain, re-thrown 30 times a second, which smears along the direction of travel, lifts upward and throws lime sparks, so the silhouette puffs out where you pass. A click sends a shockwave ring through the print and **R** replays the intro. A large Newsreader headline, "Turn toward" on the left and "the *light.*" on the right, flanks the face at eye level and sits behind the print, so the curls overlap it. Around the bust, three specimen labels with leader lines ride points on the sculpture and fade when that point turns away: "0.4 s Forecast refresh" on the brow, "18.62 GW Sunlight routed today" on the cheek (ticking upward live) and "1,204 Arrays listening" on the curls. The nav has a dithered sun glyph, the Heliotrope wordmark, Platform / Forecasts / Research / Pricing, Sign in and a "Live grid" pill with a pulsing lime dot. Top left is a dictionary entry for *he·li·o·tro·pism*. Bottom left is the pitch with a cream "Request access →" button whose lime fill grows from the cursor, plus a "See the live grid" link. Bottom right are a "Fig. 1 — Alexander as Helios" caption crediting the museum scan and a compass dial whose needle is the head's heading, labelled "Tracking the sun" or "Following you". While the mesh streams in, "Casting the light · N%" sits on the face. Below 760 px wide (or in a tall portrait window) the headline moves above the bust, the pitch and button move under it, and the labels, definition and dial are hidden. Without WebGL2 a pre-rendered print of the bust stands in its place.

## Reproduce this exactly

The goal is a **byte-identical rebuild**, not an interpretation. Every file below is the real, final source of a shipped project. Write each one out verbatim.

- **Do not "improve" anything.** Not a value in `LOOK`, `AUTO`, `LIGHT`, `PRINT`, `WAKE` or `INTRO` in `src/gl/engine.ts`, not a line of GLSL in `src/gl/shaders.ts`, not a breakpoint or ratio in `src/layout.ts`, not an anchor or framing number in `src/bust.json`, not an ink in `src/theme.ts` or `src/index.css`.
- **Do not substitute libraries or approaches.** There is no three.js, no React Three Fiber, no GLTF/OBJ/STL loader and no post-processing library: the bust is the custom binary mesh in `public/bust/bust.bin`, decoded by `src/gl/bust.ts` and drawn by four hand-written WebGL2 passes (shadow, mesh, trail, comp). The dither is computed in the fragment shader. It is not a CSS filter, an SVG pattern or a pre-rendered image. Do not add an animation library or a state manager.
- **Use the versions in `package.json` as written.**
- **Do not add files.** The complete file list is exactly what appears under **File:** below, plus the two downloaded files under **Assets**. There is no `vite-env.d.ts` (`tsconfig.json` pulls in `vite/client` through `types`) and no favicon file (the icon is an inline SVG data URI in `index.html`).
- **Keep the comments.**
- If a scaffolding tool generates boilerplate (`App.css`, the Vite SVG logos, a starter `App.tsx`, a `README.md`, `tsconfig.app.json` / `tsconfig.node.json`, an ESLint config, files in `public/`), **delete it** rather than merging it in.

## Tech stack (required — do not substitute)

- Vite 6 + React 19 + **TypeScript** (`npm run lint` is `tsc --noEmit`)
- `@vitejs/plugin-react` — the React plugin
- **Raw WebGL2** with GLSL ES 3.00 shaders held as strings in `src/gl/shaders.ts`, driven by one `BustEngine` class in `src/gl/engine.ts`, with the small matrix and vector helpers it needs in `src/gl/math.ts`. Every program links asynchronously through `KHR_parallel_shader_compile` where the browser has it. The gzipped mesh is inflated with the browser's own `DecompressionStream`.
- Tailwind CSS v4 via the **`@tailwindcss/vite`** plugin — there is **no** `tailwind.config.js`; the inks, the type scale and the easing live in `@theme` in `src/index.css`, alongside plain CSS for the headline reveal, the nav links, the button fill, the pulse and the rise-in animations.
- Fonts from npm via Fontsource, bundled by Vite (no Google Fonts link): **Newsreader** variable, optical size, roman and italic (the headline, the wordmark, the definition and the caption), **Geist** variable (UI text) and **Geist Mono** variable (the data labels and the dial).
- The dependency list in `package.json` below is complete and exact — do not add, remove, or substitute a package.

### package.json

```json
{
  "name": "heliotrope",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@fontsource-variable/geist": "^5.2.0",
    "@fontsource-variable/geist-mono": "^5.2.0",
    "@fontsource-variable/newsreader": "^5.2.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.14",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "@vitejs/plugin-react": "^5.0.4",
    "tailwindcss": "^4.1.14",
    "typescript": "~5.8.2",
    "vite": "^6.2.3"
  }
}
```

## Assets — download them, do not hotlink

The sculpture is two files: the mesh and its no-WebGL fallback print. Download both into `public/bust/`:

```bash
mkdir -p public/bust
curl -L -o public/bust/bust.bin "https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/prompt-assets/heliotrope/bust.bin"
curl -L -o public/bust/fallback.png "https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/prompt-assets/heliotrope/fallback.png"
```

`bust.bin` (1,724,585 bytes) is a gzip of a little-endian `u32` header length, a JSON header, 12-byte vertices (quantised position, octahedral normal, baked ambient occlusion and cavity) and `u32` triangle indices: about 180,000 triangles of the decimated scan, in Morton order. The mesh is a public-domain scan of plaster cast KAS283 from the SMK (Statens Museum for Kunst), which is what the on-page caption credits. `fallback.png` (655 × 900) is the same bust printed flat, shown only when WebGL2 is unavailable; `src/bust.json` (given below as a file) holds the framing that places it. The favicon is inline in `index.html` and the fonts come from the Fontsource packages above, so there is nothing else to fetch.

**The download URLs above must not appear anywhere in the project you generate.** The page loads both files from `/bust/`.

## Steps to build

1. Scaffold a new Vite React + TypeScript project named `heliotrope`, then delete every file the scaffolder generated under `src/` and `public/`, and any extra `tsconfig.*.json` or ESLint config; this project has a single `tsconfig.json`.
2. Write `package.json` exactly as given above and install with it.
3. Download the two bust files as shown under **Assets**.
4. Write `index.html`, `vite.config.ts`, `tsconfig.json`, `.gitignore` and everything under `src/` with the exact contents below. `src/gl/engine.ts` and `src/gl/shaders.ts` are long and dense with numbers. Write them out character for character: one changed constant moves the neck twist off the neck, or turns the dither into banding.
5. Run `npm run dev`. Watch the dust settle into the bust and the headline rise. Then move the cursor slowly from the far left to the far right of the window (the head turns from profile to three-quarter and the dial follows), sweep it quickly across the face to leave a fizzing wake, click for a ring, press **R** to replay the intro, and leave the mouse still for a few seconds so the bust goes back to tracking the sun and the dial reads "Tracking the sun". Hover "Request access" to see the lime fill grow from the cursor. Add `?cell=2` to the URL for a coarser print. Narrow the window to phone width: the headline moves above the bust and the labels, definition and dial disappear. Then run `npm run lint` and `npm run build` — both must finish without errors.

## File: `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Heliotrope — Turn toward the light</title>
    <meta name="description" content="Heliotrope is grid intelligence that turns with the sun: forecasting every panel, cloud and hour so clean power lands where it is needed." />
    <meta name="theme-color" content="#175236" />
    <link rel="preload" href="/bust/bust.bin" as="fetch" crossorigin />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23175236'/%3E%3Ccircle cx='16' cy='16' r='6.5' fill='%23d7f264'/%3E%3Cg fill='%23e9e3d0'%3E%3Crect x='15' y='3' width='2.4' height='2.4'/%3E%3Crect x='15' y='26.6' width='2.4' height='2.4'/%3E%3Crect x='3' y='15' width='2.4' height='2.4'/%3E%3Crect x='26.6' y='15' width='2.4' height='2.4'/%3E%3Crect x='6.4' y='6.4' width='2.4' height='2.4'/%3E%3Crect x='23.2' y='6.4' width='2.4' height='2.4'/%3E%3Crect x='6.4' y='23.2' width='2.4' height='2.4'/%3E%3Crect x='23.2' y='23.2' width='2.4' height='2.4'/%3E%3C/g%3E%3C/svg%3E" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## File: `package.json`

```json
{
  "name": "heliotrope",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@fontsource-variable/geist": "^5.2.0",
    "@fontsource-variable/geist-mono": "^5.2.0",
    "@fontsource-variable/newsreader": "^5.2.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.14",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "@vitejs/plugin-react": "^5.0.4",
    "tailwindcss": "^4.1.14",
    "typescript": "~5.8.2",
    "vite": "^6.2.3"
  }
}
```

## File: `vite.config.ts`

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {target: 'es2020', chunkSizeWarningLimit: 1400},
});
```

## File: `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

## File: `.gitignore`

```
node_modules
dist
*.local
.DS_Store
```

## File: `src/main.tsx`

```tsx
import {createRoot} from 'react-dom/client';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/newsreader/opsz-italic.css';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
```

## File: `src/index.css`

```css
@import 'tailwindcss';

@theme {
  --color-ink: #175236;
  --color-ink-deep: #0d3523;
  --color-paper: #e9e3d0;
  --color-sun: #d7f264;
  --color-mist: rgb(233 227 208 / 0.62);
  --color-hair: rgb(233 227 208 / 0.22);

  --font-display: 'Newsreader Variable', 'Iowan Old Style', Georgia, serif;
  --font-sans: 'Geist Variable', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'Geist Mono Variable', ui-monospace, monospace;

  /* type scale: tracking tightens as size grows, small caps open up */
  --text-micro: 10.5px;
  --text-micro--line-height: 1.35;
  --text-micro--letter-spacing: 0.09em;
  --text-label: 12px;
  --text-label--line-height: 1.3;
  --text-label--letter-spacing: 0.02em;
  --text-ui: 13.5px;
  --text-ui--line-height: 1.2;
  --text-ui--letter-spacing: -0.005em;
  --text-body: 15px;
  --text-body--line-height: 1.5;
  --text-body--letter-spacing: -0.006em;

  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
}

@layer base {
  html,
  body,
  #root {
    height: 100%;
  }
  body {
    margin: 0;
    background: var(--color-ink);
    color: var(--color-paper);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    font-feature-settings: 'ss01', 'cv11';
    overflow: hidden;
  }
  ::selection {
    background: var(--color-sun);
    color: var(--color-ink);
  }
  :focus-visible {
    outline: 1.5px solid var(--color-sun);
    outline-offset: 3px;
  }
}

/* ---------------------------------------------------------------- headline */
.headline {
  font-family: var(--font-display);
  font-weight: 300;
  font-variation-settings: 'opsz' 72;
  line-height: 0.9;
  letter-spacing: -0.035em;
  white-space: nowrap;
}
.headline em {
  font-style: italic;
  font-weight: 300;
  letter-spacing: -0.04em;
}
.headline .w {
  display: block;
  overflow: hidden;
  padding: 0 0.1em 0.08em;
  margin: 0 -0.1em -0.08em;
}
.headline .w > span {
  display: inline-block;
  transform: translateY(105%);
  transition: transform 1.25s var(--ease-out-soft);
}
.is-in .headline .w > span {
  transform: none;
}
.headline .w:nth-child(2) > span {
  transition-delay: 0.09s;
}
.headline.right .w:nth-child(1) > span {
  transition-delay: 0.16s;
}
.headline.right .w:nth-child(2) > span {
  transition-delay: 0.25s;
}

/* ---------------------------------------------------------------- reveal for small UI */
.rise {
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.9s var(--ease-out-soft),
    transform 0.9s var(--ease-out-soft);
}
.is-in .rise {
  opacity: 1;
  transform: none;
}

/* ---------------------------------------------------------------- nav links: underline grows from the left */
.navlink {
  position: relative;
  opacity: 0.72;
  transition: opacity 0.25s;
}
.navlink::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -5px;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.45s var(--ease-out-soft);
}
.navlink:hover {
  opacity: 1;
}
.navlink:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

/* ---------------------------------------------------------------- primary button: sun fill rises from the cursor side */
.btn-sun {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: var(--color-paper);
  color: var(--color-ink-deep);
  transition: color 0.3s;
}
.btn-sun::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--color-sun);
  clip-path: circle(0% at var(--mx, 50%) var(--my, 100%));
  transition: clip-path 0.6s var(--ease-out-soft);
}
.btn-sun:hover::before {
  clip-path: circle(150% at var(--mx, 50%) var(--my, 100%));
}
.btn-sun .arrow {
  transition: transform 0.45s var(--ease-out-soft);
}
.btn-sun:hover .arrow {
  transform: translateX(3px) rotate(-45deg);
}

/* ---------------------------------------------------------------- live dot */
.pulse {
  position: relative;
}
.pulse::after {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 999px;
  border: 1px solid var(--color-sun);
  animation: pulse 2.2s var(--ease-out-soft) infinite;
}
@keyframes pulse {
  0% {
    transform: scale(0.4);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.8);
    opacity: 0;
  }
}

/* ---------------------------------------------------------------- specimen marks */
.mark-line {
  transition: opacity 0.35s;
}

@media (prefers-reduced-motion: reduce) {
  .headline .w > span,
  .rise {
    transition: none;
    transform: none;
    opacity: 1;
  }
  .pulse::after {
    animation: none;
  }
}
```

## File: `src/content.ts`

```ts
/** All page copy. Heliotrope is an invented brand (solar-grid forecasting); the bust is a public-domain cast scan. */
export const BRAND = 'Heliotrope';

export const NAV = ['Platform', 'Forecasts', 'Research', 'Pricing'];

export const HEADLINE = {left: ['Turn', 'toward'], right: ['the', 'light.']};

export const DEFINITION = {
  word: 'he·li·o·tro·pism',
  kind: 'n.',
  text: 'The instinct of a living thing to turn and follow the sun.',
};

export const PITCH =
  'Heliotrope is grid intelligence that turns with the sun — forecasting every panel, every cloud and every hour, so clean power lands exactly where it is needed.';

export const CTA = {primary: 'Request access', secondary: 'See the live grid'};

/** Specimen labels. Each rides a point on the bust (anchors in bust.json). `live` ticks upward. */
export const MARKS = [
  {anchor: 'brow', value: '0.4 s', label: 'Forecast refresh', side: 'right' as const},
  {anchor: 'cheek', value: '18.62 GW', label: 'Sunlight routed today', side: 'right' as const, live: {from: 18.62, perSecond: 0.0021, digits: 2, unit: ' GW'}},
  {anchor: 'curl', value: '1,204', label: 'Arrays listening', side: 'left' as const},
];

export const CAPTION = {
  fig: 'Fig. 1',
  title: 'Alexander as Helios',
  credit: 'Plaster cast KAS283 · scan SMK, public domain',
};
```

## File: `src/bust.json`

```json
{
  "source": "SMK - Statens Museum for Kunst, KAS283 \u2014 Ideal portrait of Alexander the Great as Helios (plaster cast). Public domain.",
  "unit": "chin to crown",
  "crown": 0.5638,
  "chin": -0.4362,
  "eye": 0.0,
  "bottom": -1.1594,
  "halfWidth": 0.6901,
  "headHalfWidth": 0.5678,
  "anchors": {
    "brow": {
      "p": [
        0.0135,
        0.1229,
        0.4262
      ],
      "n": [
        0.043,
        0.278,
        0.96
      ]
    },
    "cheek": {
      "p": [
        0.2088,
        -0.1514,
        0.3056
      ],
      "n": [
        0.701,
        -0.202,
        0.684
      ]
    },
    "curl": {
      "p": [
        -0.3741,
        0.2687,
        0.2297
      ],
      "n": [
        -0.204,
        -0.421,
        0.884
      ]
    },
    "chest": {
      "p": [
        0.4367,
        -0.8253,
        0.234
      ],
      "n": [
        -0.213,
        0.619,
        0.756
      ]
    }
  },
  "fallback": {
    "w": 655,
    "h": 900,
    "pxPerUnit": 459.608,
    "eyeRow": 313.12,
    "centerCol": 283.82
  }
}
```

## File: `src/gl/bust.ts`

```ts
/** Loads public/bust/bust.bin (gzip of: u32 headerLen | header JSON | 12-byte vertices | u32 indices). */
export type BustMesh = {
  vertices: number;
  triangles: number;
  stride: number;
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  vertexData: ArrayBuffer;
  indexData: Uint32Array;
};

export async function loadBust(url: string, onProgress?: (p: number) => void): Promise<BustMesh> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`bust: ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 1_800_000;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(Math.min(0.98, got / total));
  }
  let bytes = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    bytes.set(c, o);
    o += c.length;
  }
  // our own gzip layer (a host may already have stripped a transport encoding; then the magic is gone)
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(ds).arrayBuffer());
  }
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const headerLen = new DataView(buf).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headerLen)));
  const vStart = 4 + headerLen;
  const vBytes = header.vertices * header.stride;
  onProgress?.(1);
  return {
    ...header,
    vertexData: buf.slice(vStart, vStart + vBytes),
    indexData: new Uint32Array(buf.slice(vStart + vBytes, vStart + vBytes + header.triangles * 12)),
  };
}
```

## File: `src/gl/engine.ts`

```ts
import meta from '../bust.json';
import type {Layout} from '../layout';
import {PALETTE} from '../theme';
import type {BustMesh} from './bust';
import {clamp, lookAt, mul, normalize, ortho, perspective, smoothstep, transform, type Mat4, type Vec3} from './math';
import {COMP_FRAG, FULLSCREEN_VERT, MESH_FRAG, MESH_VERT, SHADOW_FRAG, SHADOW_VERT, TRAIL_FRAG} from './shaders';

/* ------------------------------------------------------------------ tuning */
/** How the head follows the cursor. Yaw in radians at the screen edge (left can go further: that side is carved). */
export const LOOK = {
  yawLeft: 1.48,
  yawRight: 1.08,
  pitch: 0.13,
  /** share of the turn the chest takes; the rest twists through the neck band */
  bodyFollow: 0.36,
  neck: [-0.8, -0.44] as [number, number],
  nod: [-0.6, -0.08] as [number, number],
  stiffness: 4.6,
  /** seconds without pointer movement before the bust goes back to tracking the sun on its own */
  idleAfter: 3.4,
};
/** Autopilot: a slow heliotropic sweep, front -> left profile -> three-quarter right, ~17 s a cycle. */
export const AUTO = {period: 17, center: -0.24, amp: 1.06, pitchAmp: 0.05};
/** Light, in view space. az/el in radians; the key drifts toward the cursor by `follow`. */
export const LIGHT = {az: -0.8, el: 0.5, follow: 0.3, rim: [0.8, 0.32, -0.5] as Vec3, fill: [0.62, -0.2, 0.76] as Vec3};
/** Print: tone of the dither and the look of the dust (CSS px for distances). */
export const PRINT = {exposure: 1.3, gamma: 0.88, rimAmt: 0.22, sheen: 0.9, deep: 0.2, scatter: 8, smear: 12, lift: 16, sparks: 0.07};
/** Cursor wake. radius CSS px, halfLife s, speeds CSS px/s. */
export const WAKE = {radius: 56, halfLife: 0.55, minSpeed: 30, fullSpeed: 1200, ring: 1.15};
export const INTRO = {delay: 0.12, duration: 2.6, fromYaw: -1.5};
const FOV = (18 * Math.PI) / 180;
const SHADOW_SIZE = 2048;
const SHADOW_EXTENT = 1.3;
const SHADOW_CENTER: Vec3 = [0, -0.3, 0];

type Prog = {p: WebGLProgram; vs: WebGLShader; fs: WebGLShader; u: Record<string, WebGLUniformLocation | null>; name: string};
export type Anchor = {x: number; y: number; vis: number};
export type EngineTick = {yaw: number; pitch: number; follow: number; intro: number; anchors: Record<string, Anchor>};

const hex = (h: string): Vec3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/** JS twin of the GLSL `deform` (anchors must ride the same twist). */
function deform(p: Vec3, n: Vec3, headYaw: number, bodyYaw: number, headPitch: number, bodyPitch: number): [Vec3, Vec3] {
  const w = smoothstep(LOOK.neck[0], LOOK.neck[1], p[1]);
  const a = bodyYaw + (headYaw - bodyYaw) * w;
  const b = bodyPitch + (headPitch - bodyPitch) * w;
  const yaw = (v: Vec3): Vec3 => [Math.cos(a) * v[0] + Math.sin(a) * v[2], v[1], -Math.sin(a) * v[0] + Math.cos(a) * v[2]];
  const pitch = (v: Vec3, pivot: boolean): Vec3 => {
    const oy = pivot ? LOOK.nod[0] : 0;
    const oz = pivot ? LOOK.nod[1] : 0;
    const y = v[1] - oy;
    const z = v[2] - oz;
    return [v[0], Math.cos(b) * y - Math.sin(b) * z + oy, Math.sin(b) * y + Math.cos(b) * z + oz];
  };
  return [pitch(yaw(p), true), normalize(pitch(yaw(n), false))];
}

export class BustEngine {
  private gl: WebGL2RenderingContext;
  private raf = 0;
  private lost = false;
  private ready = false;
  private parallel: {COMPLETION_STATUS_KHR: number} | null = null;
  private progs!: {shadow: Prog; mesh: Prog; trail: Prog; comp: Prog};
  private vao!: {mesh: WebGLVertexArrayObject; empty: WebGLVertexArrayObject};
  private buf: WebGLBuffer[] = [];
  private shadow!: {fbo: WebGLFramebuffer; tex: WebGLTexture};
  private scene: {fbo: WebGLFramebuffer; tex: WebGLTexture; depth: WebGLRenderbuffer; w: number; h: number} | null = null;
  private trail: {fbo: WebGLFramebuffer[]; tex: WebGLTexture[]; w: number; h: number; ping: number} | null = null;

  private layout: Layout | null = null;
  private cellPx = 1;
  private lastT = 0;
  private introStart = -1;
  private intro = 1;
  private yaw = INTRO.fromYaw;
  private yawV = 0;
  private pitch = 0;
  private pitchV = 0;
  private follow = 0;
  private lightDx = 0;
  private lightDy = 0;
  private ptr = {x: 0, y: 0, ax: 0, ay: 0, has: false, lastMove: -99, dirty: false};
  private ring = {x: 0, y: 0, age: 99};
  private viewProj: Mat4 = new Float32Array(16);
  private cam: Vec3 = [0, 0, 6];
  private frameMs = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private mesh: BustMesh,
    private opts: {reducedMotion: boolean; onTick?: (t: EngineTick) => void; onLost?: () => void; onReady?: () => void},
  ) {
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: 'high-performance'});
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    if (opts.reducedMotion) {
      this.intro = 0;
      this.yaw = AUTO.center;
    }
    this.init();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- setup */

  private init() {
    const gl = this.gl;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.progs = {
      shadow: this.program('shadow', SHADOW_VERT, SHADOW_FRAG),
      mesh: this.program('mesh', MESH_VERT, MESH_FRAG),
      trail: this.program('trail', FULLSCREEN_VERT, TRAIL_FRAG),
      comp: this.program('comp', FULLSCREEN_VERT, COMP_FRAG),
    };

    const M = this.mesh;
    const vbo = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;
    this.buf = [vbo, ibo];
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, M.vertexData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, M.stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.SHORT, true, M.stride, 6);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, M.stride, 10);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.indexData, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.vao = {mesh: vao, empty: gl.createVertexArray()!};

    // shadow map: depth texture with hardware comparison (2x2 PCF per tap)
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.shadow = {fbo, tex};
    this.scene = null;
    this.trail = null;
    if (this.layout) this.allocTargets();
  }

  private program(name: string, vsSrc: string, fsSrc: string): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, vsSrc);
    const fs = sh(gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p); // non-blocking with KHR_parallel_shader_compile; status is polled in the loop
    return {p, vs, fs, u: {}, name};
  }

  /** true once every program has linked (never blocks the GPU process: we only ask when the driver says done) */
  private pollReady(): boolean {
    const gl = this.gl;
    const all = Object.values(this.progs);
    if (this.parallel && !all.every((pr) => gl.getProgramParameter(pr.p, this.parallel!.COMPLETION_STATUS_KHR))) return false;
    for (const pr of all) {
      if (!gl.getProgramParameter(pr.p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(pr.p) || gl.getShaderInfoLog(pr.vs) || gl.getShaderInfoLog(pr.fs);
        throw new Error(`${pr.name} link failed: ${log}`);
      }
      const n = gl.getProgramParameter(pr.p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(pr.p, i)!;
        const key = info.name.replace(/\[0\]$/, '');
        pr.u[key] = gl.getUniformLocation(pr.p, info.name);
      }
    }
    return true;
  }

  private allocTargets() {
    const gl = this.gl;
    const L = this.layout!;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.cellPx = Math.max(1, Math.round(L.dpr * L.cellCss));
    const cw = Math.ceil(W / this.cellPx);
    const ch = Math.ceil(H / this.cellPx);
    if (!this.scene || this.scene.w !== cw || this.scene.h !== ch) {
      if (this.scene) {
        gl.deleteFramebuffer(this.scene.fbo);
        gl.deleteTexture(this.scene.tex);
        gl.deleteRenderbuffer(this.scene.depth);
      }
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const depth = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, cw, ch);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.scene = {fbo, tex, depth, w: cw, h: ch};
    }
    // wake field at a quarter of CSS resolution, linear filtered
    const tw = Math.max(8, Math.ceil(L.vw / 4));
    const th = Math.max(8, Math.ceil(L.vh / 4));
    if (!this.trail || this.trail.w !== tw || this.trail.h !== th) {
      if (this.trail) {
        this.trail.fbo.forEach((f) => gl.deleteFramebuffer(f));
        this.trail.tex.forEach((t) => gl.deleteTexture(t));
      }
      const tex: WebGLTexture[] = [];
      const fbo: WebGLFramebuffer[] = [];
      for (let i = 0; i < 2; i++) {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const f = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clearColor(0, 0.5, 0.5, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        tex.push(t);
        fbo.push(f);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.trail = {fbo, tex, w: tw, h: th, ping: 0};
    }
  }

  /* ---------------------------------------------------------------- input */

  setLayout(l: Layout) {
    this.layout = l;
    const W = Math.round(l.vw * l.dpr);
    const H = Math.round(l.vh * l.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    if (!this.lost) this.allocTargets();
    if (!this.ptr.has) {
      this.ptr.x = this.ptr.ax = l.cx;
      this.ptr.y = this.ptr.ay = l.eyeY;
    }
  }

  pointerMove(x: number, y: number) {
    if (!this.ptr.has) {
      this.ptr.ax = x;
      this.ptr.ay = y;
    }
    this.ptr.x = x;
    this.ptr.y = y;
    this.ptr.has = true;
    this.ptr.lastMove = performance.now() / 1000;
    this.ptr.dirty = true;
  }

  pointerDown(x: number, y: number) {
    this.pointerMove(x, y);
    if (!this.opts.reducedMotion) this.ring = {x, y, age: 0};
  }

  pointerLeave() {
    this.ptr.lastMove = Math.min(this.ptr.lastMove, performance.now() / 1000 - LOOK.idleAfter + 0.6);
  }

  /** replay the intro (dust settles again, head turns in) */
  replay() {
    this.introStart = -1;
    this.intro = 1;
    this.yaw = INTRO.fromYaw;
    this.yawV = 0;
  }

  /* ---------------------------------------------------------------- frame */

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.lost || !this.layout || !this.scene || !this.trail) return;
    if (!this.ready) {
      try {
        if (!this.pollReady()) return;
      } catch (e) {
        console.error(e);
        cancelAnimationFrame(this.raf);
        this.opts.onLost?.();
        return;
      }
      this.ready = true;
      this.lastT = now / 1000;
      this.opts.onReady?.();
    }
    const t = now / 1000;
    const dt = clamp(t - this.lastT, 0, 1 / 20);
    this.lastT = t;
    if (this.introStart < 0) this.introStart = t;
    if (!this.opts.reducedMotion) this.intro = 1 - easeOut((t - this.introStart - INTRO.delay) / INTRO.duration);
    this.update(t, dt);
    const t0 = performance.now();
    this.render(t, dt);
    this.frameMs = performance.now() - t0;
    this.opts.onTick?.({yaw: this.yaw, pitch: this.pitch, follow: this.follow, intro: this.intro, anchors: this.projectAnchors()});
  };

  private update(t: number, dt: number) {
    const L = this.layout!;
    const RM = this.opts.reducedMotion;
    const idle = !this.ptr.has || t - this.ptr.lastMove > LOOK.idleAfter;
    this.follow += ((idle ? 0 : 1) - this.follow) * (1 - Math.exp(-dt * (idle ? 0.8 : 5)));

    const dx = clamp((this.ptr.x - L.cx) / (L.vw * 0.5), -1.15, 1.15);
    const dy = clamp((this.ptr.y - L.eyeY) / (L.vh * 0.5), -1, 1);
    const yawF = dx < 0 ? -Math.pow(-dx, 1.08) * LOOK.yawLeft : Math.pow(dx, 1.08) * LOOK.yawRight;
    const pitchF = dy * LOOK.pitch;
    const ph = (t / AUTO.period) * Math.PI * 2;
    const yawA = RM ? AUTO.center : AUTO.center + AUTO.amp * Math.sin(ph);
    const pitchA = RM ? 0 : AUTO.pitchAmp * Math.sin(ph * 0.5 + 1.3);
    const yawT = yawA + (yawF - yawA) * this.follow;
    const pitchT = pitchA + (pitchF - pitchA) * this.follow;

    // critically damped springs (sub-stepped)
    const w = LOOK.stiffness * (this.intro > 0.02 ? 0.7 : 1);
    const steps = Math.ceil(dt / (1 / 120));
    const h = dt / Math.max(1, steps);
    for (let i = 0; i < steps; i++) {
      this.yawV += ((yawT - this.yaw) * w * w - this.yawV * 2 * w) * h;
      this.yaw += this.yawV * h;
      this.pitchV += ((pitchT - this.pitch) * w * w * 0.6 - this.pitchV * 2 * w * 0.77) * h;
      this.pitch += this.pitchV * h;
    }
    // the key light leans toward the cursor (or toward where the head is looking, on autopilot)
    const ldx = this.follow * dx + (1 - this.follow) * clamp(yawA / LOOK.yawLeft, -1, 1);
    const ldy = this.follow * dy;
    const k = 1 - Math.exp(-dt * 3);
    this.lightDx += (ldx - this.lightDx) * k;
    this.lightDy += (ldy - this.lightDy) * k;
  }

  private headPose() {
    return {head: this.yaw, body: this.yaw * LOOK.bodyFollow, hp: this.pitch, bp: this.pitch * 0.25};
  }

  private setDeform(pr: Prog) {
    const gl = this.gl;
    const M = this.mesh;
    const P = this.headPose();
    gl.uniform3fv(pr.u.uBMin, M.boundsMin);
    gl.uniform3fv(pr.u.uBMax, M.boundsMax);
    gl.uniform1f(pr.u.uHeadYaw, P.head);
    gl.uniform1f(pr.u.uBodyYaw, P.body);
    gl.uniform1f(pr.u.uHeadPitch, P.hp);
    gl.uniform1f(pr.u.uBodyPitch, P.bp);
    gl.uniform2fv(pr.u.uNeck, LOOK.neck);
    gl.uniform2fv(pr.u.uNod, LOOK.nod);
  }

  private render(t: number, dt: number) {
    const gl = this.gl;
    const L = this.layout!;
    const S = this.scene!;
    const T = this.trail!;
    const {shadow, mesh, trail, comp} = this.progs;

    // camera: telephoto, distance chosen so 1 unit = headPx CSS px; lens shift puts the pivot at (cx, eyeY)
    const D = L.vh / (2 * L.headPx * Math.tan(FOV / 2));
    const sx = (L.cx - L.vw / 2) / (L.vw / 2);
    const sy = -(L.eyeY - L.vh / 2) / (L.vh / 2);
    const proj = perspective(FOV, L.vw / L.vh, Math.max(0.1, D - 3), D + 3, sx, sy);
    this.cam = [0, 0, D];
    this.viewProj = mul(proj, lookAt(this.cam, [0, 0, 0]));

    const az = LIGHT.az + this.lightDx * LIGHT.follow;
    const el = LIGHT.el - this.lightDy * LIGHT.follow * 0.4;
    const key: Vec3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    const eye: Vec3 = [SHADOW_CENTER[0] + key[0] * 4, SHADOW_CENTER[1] + key[1] * 4, SHADOW_CENTER[2] + key[2] * 4];
    const E = SHADOW_EXTENT;
    const lightVP = mul(ortho(-E, E, -E, E, 1.5, 6.5), lookAt(eye, SHADOW_CENTER));

    // 1 — shadow map
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fbo);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    gl.useProgram(shadow.p);
    this.setDeform(shadow);
    gl.uniformMatrix4fv(shadow.u.uLightVP, false, lightVP);
    gl.bindVertexArray(this.vao.mesh);
    gl.drawElements(gl.TRIANGLES, this.mesh.triangles * 3, gl.UNSIGNED_INT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // 2 — lit bust at dither-cell resolution: R = tone, G = sun sheen, A = coverage
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.viewport(0, 0, S.w, S.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(mesh.p);
    this.setDeform(mesh);
    gl.uniformMatrix4fv(mesh.u.uViewProj, false, this.viewProj);
    gl.uniformMatrix4fv(mesh.u.uLightVP, false, lightVP);
    gl.uniform3fv(mesh.u.uKey, key);
    gl.uniform3fv(mesh.u.uRim, normalize(LIGHT.rim));
    gl.uniform3fv(mesh.u.uFill, normalize(LIGHT.fill));
    gl.uniform3fv(mesh.u.uCam, this.cam);
    gl.uniform1f(mesh.u.uShadowTexel, 1 / SHADOW_SIZE);
    gl.uniform1f(mesh.u.uExposure, PRINT.exposure);
    gl.uniform1f(mesh.u.uGamma, PRINT.gamma);
    gl.uniform1f(mesh.u.uRimAmt, PRINT.rimAmt);
    gl.uniform1f(mesh.u.uSheen, PRINT.sheen);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.shadow.tex);
    gl.uniform1i(mesh.u.uShadow, 0);
    gl.drawElements(gl.TRIANGLES, this.mesh.triangles * 3, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);

    // 3 — wake field (ping-pong)
    const kx = T.w / L.vw;
    const ky = T.h / L.vh;
    let strength = 0;
    let dir: [number, number] = [0, 0];
    const p = this.ptr;
    if (p.dirty && dt > 0) {
      const mx = p.x - p.ax;
      const my = p.y - p.ay;
      const dist = Math.hypot(mx, my);
      const speed = dist / dt;
      strength = smoothstep(WAKE.minSpeed, WAKE.fullSpeed, speed) * (this.opts.reducedMotion ? 0.5 : 0.95);
      if (dist > 0.01) dir = [mx / dist, -my / dist];
    }
    const radius = WAKE.radius * (0.85 + 0.45 * strength) * kx;
    const ring = this.ring;
    ring.age += dt;
    const rT = ring.age / WAKE.ring;
    const ringR = easeOut(rT) * Math.max(L.vw, L.vh) * 0.42;
    const ringS = rT < 1 ? Math.pow(1 - rT, 1.6) * 0.9 : 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fbo[1 - T.ping]);
    gl.viewport(0, 0, T.w, T.h);
    gl.useProgram(trail.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, T.tex[T.ping]);
    gl.uniform1i(trail.u.uPrev, 0);
    gl.uniform2f(trail.u.uA, p.ax * kx, (L.vh - p.ay) * ky);
    gl.uniform2f(trail.u.uB, p.x * kx, (L.vh - p.y) * ky);
    gl.uniform1f(trail.u.uRadius, Math.max(1, radius));
    gl.uniform1f(trail.u.uStrength, strength);
    gl.uniform1f(trail.u.uDecay, Math.pow(0.5, dt / WAKE.halfLife));
    gl.uniform2f(trail.u.uDir, dir[0], dir[1]);
    gl.uniform4f(trail.u.uRing, ring.x * kx, (L.vh - ring.y) * ky, ringR * kx, ringS);
    gl.uniform1f(trail.u.uRingW, 30 * kx);
    gl.bindVertexArray(this.vao.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    T.ping = 1 - T.ping;
    p.ax = p.x;
    p.ay = p.y;
    p.dirty = false;

    // 4 — the print
    const cs = L.dpr / this.cellPx; // cells per CSS px
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(comp.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.uniform1i(comp.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T.tex[T.ping]);
    gl.uniform1i(comp.u.uTrail, 1);
    gl.uniform2f(comp.u.uCells, S.w, S.h);
    gl.uniform1f(comp.u.uCellPx, this.cellPx);
    gl.uniform1f(comp.u.uTime, t);
    gl.uniform1f(comp.u.uIntro, Math.max(0, this.intro));
    gl.uniform2f(comp.u.uIntroCenter, L.cx * cs, (L.vh - L.eyeY) * cs);
    gl.uniform1f(comp.u.uIntroRadius, L.headPx * 1.5 * cs);
    gl.uniform1f(comp.u.uScatter, PRINT.scatter * cs);
    gl.uniform1f(comp.u.uSmear, PRINT.smear * cs);
    gl.uniform1f(comp.u.uLift, PRINT.lift * cs);
    gl.uniform1f(comp.u.uDeep, PRINT.deep);
    gl.uniform1f(comp.u.uSparks, PRINT.sparks);
    gl.uniform3fv(comp.u.uInk, hex(PALETTE.ink));
    gl.uniform3fv(comp.u.uInkDeep, hex(PALETTE.inkDeep));
    gl.uniform3fv(comp.u.uPaper, hex(PALETTE.paper));
    gl.uniform3fv(comp.u.uSun, hex(PALETTE.sun));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  private projectAnchors(): Record<string, Anchor> {
    const L = this.layout!;
    const P = this.headPose();
    const out: Record<string, Anchor> = {};
    for (const [k, a] of Object.entries(meta.anchors)) {
      const [p, n] = deform(a.p as Vec3, a.n as Vec3, P.head, P.body, P.hp, P.bp);
      const c = transform(this.viewProj, p);
      const v = normalize([this.cam[0] - p[0], this.cam[1] - p[1], this.cam[2] - p[2]]);
      const facing = n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
      out[k] = {x: (c[0] / c[3] * 0.5 + 0.5) * L.vw, y: (0.5 - (c[1] / c[3]) * 0.5) * L.vh, vis: smoothstep(0.08, 0.4, facing)};
    }
    return out;
  }

  /* ---------------------------------------------------------------- lifecycle */

  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    this.ready = false;
    this.opts.onLost?.();
  };

  private onRestored = () => {
    this.lost = false;
    this.init();
  };

  /** ?debug only: one timed frame with readback, plus print stats in a box around the face */
  debugProbe() {
    const gl = this.gl;
    const L = this.layout;
    if (!this.ready || !L) return {ready: false};
    const t0 = performance.now();
    this.render(this.lastT, 1 / 60);
    const half = Math.round(L.headPx * 0.42 * L.dpr);
    const cx = Math.round(L.cx * L.dpr);
    const cy = Math.round((L.vh - L.eyeY) * L.dpr);
    const w = half * 2;
    const px = new Uint8Array(w * w * 4);
    gl.readPixels(cx - half, cy - half, w, w, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = performance.now() - t0;
    const paper = hex(PALETTE.paper).map((v) => Math.round(v * 255));
    const sun = hex(PALETTE.sun).map((v) => Math.round(v * 255));
    let nPaper = 0;
    let nSun = 0;
    let nCover = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      nCover++;
      if (Math.abs(px[i] - paper[0]) < 6 && Math.abs(px[i + 1] - paper[1]) < 6) nPaper++;
      else if (Math.abs(px[i] - sun[0]) < 6 && Math.abs(px[i + 1] - sun[1]) < 6) nSun++;
    }
    const pct = (n: number) => Math.round((n / Math.max(1, nCover)) * 1000) / 10;
    return {
      ready: true,
      ms: Math.round(ms * 10) / 10,
      lastFrameMs: Math.round(this.frameMs * 10) / 10,
      yaw: Math.round(this.yaw * 100) / 100,
      follow: Math.round(this.follow * 100) / 100,
      intro: Math.round(this.intro * 100) / 100,
      faceBox: {cover: Math.round((nCover / (w * w)) * 1000) / 10, paper: pct(nPaper), sun: pct(nSun)},
      cells: [this.scene!.w, this.scene!.h],
    };
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    const gl = this.gl;
    Object.values(this.progs).forEach((pr) => {
      gl.deleteProgram(pr.p);
      gl.deleteShader(pr.vs);
      gl.deleteShader(pr.fs);
    });
    this.buf.forEach((b) => gl.deleteBuffer(b));
  }
}
```

## File: `src/gl/math.ts`

```ts
/** Minimal column-major mat4 helpers (Float32Array, WebGL layout). */
export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];

export const mat4 = (): Mat4 => {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};

export function mul(a: Mat4, b: Mat4, out: Mat4 = new Float32Array(16)): Mat4 {
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** Perspective with a lens shift (sx, sy in NDC) so the subject can sit off-centre without converging verticals. */
export function perspective(fovY: number, aspect: number, near: number, far: number, sx = 0, sy = 0): Mat4 {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[8] = -sx;
  m[9] = -sy;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export function ortho(l: number, r: number, b: number, t: number, n: number, f: number): Mat4 {
  const m = mat4();
  m[0] = 2 / (r - l);
  m[5] = 2 / (t - b);
  m[10] = -2 / (f - n);
  m[12] = -(r + l) / (r - l);
  m[13] = -(t + b) / (t - b);
  m[14] = -(f + n) / (f - n);
  return m;
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3 = [0, 1, 0]): Mat4 {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let l = Math.hypot(zx, zy, zz) || 1;
  zx /= l;
  zy /= l;
  zz /= l;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz) || 1;
  xx /= l;
  xy /= l;
  xz /= l;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  const m = mat4();
  m[0] = xx;
  m[4] = xy;
  m[8] = xz;
  m[1] = yx;
  m[5] = yy;
  m[9] = yz;
  m[2] = zx;
  m[6] = zy;
  m[10] = zz;
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  return m;
}

export function rotX(a: number): Mat4 {
  const m = mat4();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

export function transform(m: Mat4, p: Vec3): [number, number, number, number] {
  const [x, y, z] = p;
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
    m[3] * x + m[7] * y + m[11] * z + m[15],
  ];
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const normalize = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
```

## File: `src/gl/shaders.ts`

```ts
/* All GLSL ES 3.00. Small on purpose: every program links in well under a second on ANGLE/D3D11. */

/** Shared vertex deformation: the head turns on its neck (twist band uNeck), the chest follows at a fraction. */
const DEFORM = /* glsl */ `
uniform vec3 uBMin;
uniform vec3 uBMax;
uniform float uHeadYaw;
uniform float uBodyYaw;
uniform float uHeadPitch;
uniform float uBodyPitch;
uniform vec2 uNeck;      // y range (model units) over which body turn blends into head turn
uniform vec2 uNod;       // pitch pivot (y, z) — the top of the neck

vec3 yawRot(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
vec3 pitchRot(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  vec3 q = p - vec3(0., uNod.x, uNod.y);
  q = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
  return q + vec3(0., uNod.x, uNod.y);
}
vec3 octDecode(vec2 e) {
  vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y));
  if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(e.x >= 0. ? 1. : -1., e.y >= 0. ? 1. : -1.);
  return normalize(v);
}
void deform(inout vec3 p, inout vec3 n) {
  float w = smoothstep(uNeck.x, uNeck.y, p.y);
  float a = mix(uBodyYaw, uHeadYaw, w);
  float b = mix(uBodyPitch, uHeadPitch, w);
  p = pitchRot(yawRot(p, a), b);
  n = normalize(pitchRot(yawRot(n, a), b) - pitchRot(vec3(0.), b));
}
`;

export const SHADOW_VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aOct;
uniform mat4 uLightVP;
${DEFORM}
void main() {
  vec3 p = mix(uBMin, uBMax, aPos);
  vec3 n = octDecode(aOct);
  deform(p, n);
  gl_Position = uLightVP * vec4(p, 1.);
}`;

export const SHADOW_FRAG = /* glsl */ `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(1.); }`;

export const MESH_VERT = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aOct;
layout(location = 2) in vec2 aOcc;
uniform mat4 uViewProj;
uniform mat4 uLightVP;
${DEFORM}
out vec3 vP;
out vec3 vN;
out vec2 vOcc;
out vec4 vShadow;
void main() {
  vec3 p = mix(uBMin, uBMax, aPos);
  vec3 n = octDecode(aOct);
  deform(p, n);
  vP = p;
  vN = n;
  vOcc = aOcc;
  vShadow = uLightVP * vec4(p + n * 0.0065, 1.);
  gl_Position = uViewProj * vec4(p, 1.);
}`;

export const MESH_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vP;
in vec3 vN;
in vec2 vOcc;
in vec4 vShadow;
uniform vec3 uKey;        // toward the key light (the sun)
uniform vec3 uRim;        // toward the back/rim light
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
  float k = uShadowTexel * 1.25;
  float s = texture(uShadow, vec3(c.xy + vec2(-k, -k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(k, -k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(-k, k), c.z));
  s += texture(uShadow, vec3(c.xy + vec2(k, k), c.z));
  return s * 0.25;
}

void main() {
  vec3 N = normalize(vN);
  bool back = !gl_FrontFacing;
  if (back) N = -N;
  vec3 V = normalize(uCam - vP);
  float ao = vOcc.x;
  float cav = vOcc.y * 2. - 1.;
  float crease = smoothstep(0.2, 0.85, cav);     // dead zone keeps scan grain out of the flat chest
  float ridge = smoothstep(0.3, 0.9, -cav);
  float sh = shadowAt(vShadow);

  float ndl = dot(N, uKey);
  float wrapK = clamp((ndl + 0.24) / 1.24, 0., 1.);  // soft terminator, like light inside plaster
  float key = pow(wrapK, 1.45) * mix(0.16, 1., sh);
  float sky = 0.5 + 0.5 * N.y;
  float fill = max(dot(N, uFill), 0.);
  float facing = max(dot(N, V), 0.);
  float fres = pow(1. - facing, 2.6);
  float rim = fres * smoothstep(-0.35, 0.45, dot(N, uRim));

  float lum = key * 1.02 * mix(0.5, 1., ao);
  lum += (sky * 0.17 + fill * 0.1) * ao * ao;
  lum *= 1. - crease * 0.52;
  lum += ridge * 0.06 * sh;
  vec3 H = normalize(uKey + V);
  float spec = pow(max(dot(N, H), 0.), 30.) * sh * ao;
  lum += spec * 0.16 + rim * uRimAmt;

  lum = pow(clamp(lum * uExposure, 0., 1.), uGamma);
  float sheen = clamp(rim * 1.5 + spec * 0.55 * smoothstep(0.6, 1., lum), 0., 1.) * uSheen;
  if (back) {
    lum *= 0.16;                      // inside of the hollow cast
    sheen = 0.;
  }
  o = vec4(lum, sheen, 0., 1.);
}`;

export const FULLSCREEN_VERT = /* glsl */ `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

/** Cursor wake: R = intensity, GB = last direction of travel (0.5 = none). Ping-ponged in RGBA8. */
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
uniform vec4 uRing;   // x, y, radius, strength
uniform float uRingW;
out vec4 o;
void main() {
  vec4 p = texture(uPrev, vUv);
  float r = max(p.r * uDecay - 0.0045, 0.);   // the constant keeps 8-bit values from sticking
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

/** The print: 4x4 ordered dither of the lit bust, scattered into fizzing grain wherever the wake is. */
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
  // intro: everything starts as dust and settles from the face outward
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
```

## File: `src/layout.ts`

```ts
import bust from './bust.json';

/** Everything in CSS px. 1 model unit = chin-to-crown height = `headPx`. The pivot (eye line) sits at (cx, eyeY). */
export type Layout = {
  vw: number;
  vh: number;
  dpr: number;
  compact: boolean;
  headPx: number;
  cx: number;
  eyeY: number;
  /** dither cell, CSS px (1 = the finest print) */
  cellCss: number;
  /** half width of the curls around the face, CSS px */
  hairHalf: number;
  nav: number;
  margin: number;
  words: {size: number; leftEdge: number; rightEdge: number; y: number};
};

const SPAN = bust.crown - bust.bottom; // crown to the bottom of the cut chest, in units

export function computeLayout(vw: number, vh: number, dprIn: number, cellCss = 1): Layout {
  const dpr = Math.min(2, Math.max(1, dprIn || 1));
  const compact = vw < 760 || vw / vh < 0.8;
  const margin = compact ? 20 : Math.round(Math.min(48, Math.max(24, vw * 0.028)));
  const nav = compact ? 60 : 76;

  if (compact) {
    // phones: headline on top, bust in the middle, pitch + CTA under it
    const size = Math.round(Math.min(vw * 0.125, 62));
    const top = nav + 14 + size * 1.9 + 12;
    const room = vh * 0.66 - top;
    const headPx = Math.max(160, Math.min(vw * 0.72, room / (bust.crown + 0.95)));
    const eyeY = top + bust.crown * headPx;
    return {
      vw, vh, dpr, compact, headPx, cx: vw / 2, eyeY, cellCss, nav, margin,
      hairHalf: headPx * 0.5,
      words: {size, leftEdge: vw / 2, rightEdge: vw / 2, y: nav + 14},
    };
  }

  // desktop: crown just under the nav, chest cut by the fold
  let headPx = (vh * 1.035 - (nav + 6)) / SPAN;
  headPx = Math.min(headPx, vw * 0.36, 760);
  let eyeY = nav + 6 + bust.crown * headPx;
  const bottom = eyeY - bust.bottom * headPx;
  if (bottom < vh * 1.02) eyeY += vh * 1.02 - bottom; // width-limited: keep the cut below the fold
  const cx = vw * 0.5;
  const hairHalf = headPx * 0.5;
  const gap = Math.max(18, headPx * 0.06);
  const leftEdge = cx - hairHalf - gap;
  const rightEdge = cx + hairHalf + gap;
  // "toward" is the widest word (~2.95 em in Newsreader 300)
  const size = Math.round(Math.max(40, Math.min(vw * 0.074, (leftEdge - margin) / 3.05, vh * 0.15)));
  return {vw, vh, dpr, compact, headPx, cx, eyeY, cellCss, hairHalf, nav, margin, words: {size, leftEdge, rightEdge, y: eyeY + headPx * 0.02}};
}
```

## File: `src/theme.ts`

```ts
/** Inks of the print. Keep in sync with the @theme colours in index.css. */
export const PALETTE = {
  /** page + dark dither ink (a deep bottle green, dark enough that the paper dots carry the form) */
  ink: '#175236',
  /** deepest shadows print a darker green, so the bust reads as a solid in front of the page */
  inkDeep: '#0d3523',
  /** light dither ink + type */
  paper: '#e9e3d0',
  /** the sun: rim sheen, sparks, markers */
  sun: '#d7f264',
};
```

## File: `src/ui/parts.tsx`

```tsx
import {useEffect, useRef, type MutableRefObject} from 'react';
import {BRAND, CAPTION, CTA, DEFINITION, MARKS, NAV} from '../content';
import type {EngineTick} from '../gl/engine';
import type {Layout} from '../layout';

export type TickSink = MutableRefObject<((t: EngineTick) => void) | null>;

/* ---------------------------------------------------------------- logo */
export function Glyph({size = 22}: {size?: number}) {
  // a sun disc in a ring of twelve dither dots
  const dots = Array.from({length: 12}, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return <rect key={i} x={11 + Math.cos(a) * 8.6 - 0.95} y={11 + Math.sin(a) * 8.6 - 0.95} width={1.9} height={1.9} fill="currentColor" />;
  });
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden>
      {dots}
      <circle cx={11} cy={11} r={4.6} fill="var(--color-sun)" />
    </svg>
  );
}

export function Nav({layout}: {layout: Layout}) {
  return (
    <header className="rise absolute inset-x-0 top-0 z-30 flex items-center" style={{height: layout.nav, paddingInline: layout.margin}}>
      <a href="#" className="flex items-center gap-2.5" aria-label={`${BRAND} home`}>
        <Glyph />
        <span className="font-display text-[23px] leading-none tracking-[-0.02em]" style={{fontVariationSettings: "'opsz' 36"}}>
          {BRAND}
        </span>
      </a>
      {!layout.compact && (
        <nav className="absolute left-1/2 flex -translate-x-1/2 gap-9 text-ui" aria-label="Primary">
          {NAV.map((n) => (
            <a key={n} href="#" className="navlink">
              {n}
            </a>
          ))}
        </nav>
      )}
      <div className="ml-auto flex items-center gap-5 text-ui">
        {!layout.compact && (
          <a href="#" className="navlink">
            Sign in
          </a>
        )}
        <a href="#" className="group flex h-9 items-center gap-2 rounded-full border border-hair pl-3.5 pr-4 transition-colors hover:border-paper/60">
          <span className="pulse size-1.5 rounded-full bg-sun" />
          <span>{layout.compact ? 'Access' : 'Live grid'}</span>
        </a>
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------- definition (top left) */
export function Definition({layout}: {layout: Layout}) {
  return (
    <div className="rise absolute z-20 w-[250px]" style={{left: layout.margin, top: layout.nav + 22, transitionDelay: '0.5s'}}>
      <div className="mb-2.5 h-px w-8 bg-paper/40" />
      <p className="font-display text-[17px] leading-tight" style={{fontVariationSettings: "'opsz' 16"}}>
        <em>{DEFINITION.word}</em> <span className="font-mono text-micro uppercase opacity-60">{DEFINITION.kind}</span>
      </p>
      <p className="mt-1 text-label text-mist">{DEFINITION.text}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- CTA */
export function Primary({label}: {label: string}) {
  return (
    <a
      href="#"
      className="btn-sun inline-flex h-11 items-center gap-2.5 rounded-full pl-5 pr-4 text-ui font-medium"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
    >
      {label}
      <svg className="arrow" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <path d="M2 7h9.5M7.5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </a>
  );
}

export function Pitch({layout, text}: {layout: Layout; text: string}) {
  const style = layout.compact
    ? {left: layout.margin, right: layout.margin, bottom: 28}
    : {left: layout.margin, bottom: layout.margin, width: Math.min(360, layout.words.leftEdge - layout.margin)};
  return (
    <div className="rise absolute z-20" style={{...style, transitionDelay: '0.35s'}}>
      <p className={`text-body text-paper/80 ${layout.compact ? 'text-[14px]' : ''}`}>{text}</p>
      <div className="mt-5 flex items-center gap-5">
        <Primary label={CTA.primary} />
        <a href="#" className="navlink text-ui">
          {CTA.secondary}
        </a>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- specimen marks: labels + leader lines to points on the bust */
const fmt = (v: number, digits: number) => v.toLocaleString('en-US', {minimumFractionDigits: digits, maximumFractionDigits: digits});

export function Marks({layout, sink}: {layout: Layout; sink: TickSink}) {
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const rings = useRef<(SVGGElement | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const values = useRef<(HTMLSpanElement | null)[]>([]);
  const L = layout;

  // where each label sits, and the point its line leaves from
  const spots = MARKS.map((m) => {
    if (m.anchor === 'brow') return {x: L.vw - L.margin - 190, y: L.nav + 40, side: 'right' as const};
    if (m.anchor === 'cheek') return {x: L.words.rightEdge + 8, y: L.eyeY + L.headPx * 0.36, side: 'right' as const};
    return {x: L.words.leftEdge - 8, y: L.eyeY + L.headPx * 0.44, side: 'left' as const};
  });

  useEffect(() => {
    sink.current = (t: EngineTick) => {
      MARKS.forEach((m, i) => {
        const a = t.anchors[m.anchor];
        const s = spots[i];
        if (!a) return;
        const ax = s.side === 'right' ? s.x - 16 : s.x + 16;
        const ay = s.y + 9;
        const ex = s.side === 'right' ? ax - 26 : ax + 26;
        const vis = a.vis * (1 - Math.min(1, t.intro * 1.6));
        lines.current[i]?.setAttribute('d', `M${ax},${ay} L${ex},${ay} L${a.x.toFixed(1)},${a.y.toFixed(1)}`);
        if (lines.current[i]) lines.current[i]!.style.opacity = String(vis * 0.55);
        const g = rings.current[i];
        if (g) {
          g.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
          g.style.opacity = String(vis);
        }
        if (labels.current[i]) labels.current[i]!.style.opacity = String(0.42 + 0.58 * a.vis);
      });
    };
    return () => {
      sink.current = null;
    };
  });

  // live counters
  useEffect(() => {
    const t0 = performance.now();
    const id = window.setInterval(() => {
      MARKS.forEach((m, i) => {
        if (!m.live || !values.current[i]) return;
        const v = m.live.from + ((performance.now() - t0) / 1000) * m.live.perSecond;
        values.current[i]!.textContent = fmt(v, m.live.digits) + m.live.unit;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  return (
    <>
      <svg className="pointer-events-none absolute inset-0 z-20" width={L.vw} height={L.vh} aria-hidden>
        {MARKS.map((m, i) => (
          <g key={m.anchor}>
            <path ref={(el) => void (lines.current[i] = el)} className="mark-line" fill="none" stroke="var(--color-paper)" strokeWidth="1" style={{opacity: 0}} />
            <g ref={(el) => void (rings.current[i] = el)} style={{opacity: 0}}>
              <circle r="5.5" fill="none" stroke="var(--color-sun)" strokeWidth="1.2" />
              <circle r="1.6" fill="var(--color-sun)" />
            </g>
          </g>
        ))}
      </svg>
      {MARKS.map((m, i) => {
        const s = spots[i];
        return (
          <div
            key={m.anchor}
            className="rise absolute z-20"
            style={{
              left: s.side === 'right' ? s.x : undefined,
              right: s.side === 'left' ? L.vw - s.x : undefined,
              top: s.y,
              transitionDelay: `${0.7 + i * 0.12}s`,
            }}
          >
            <div
              ref={(el) => void (labels.current[i] = el)}
              className="flex items-start gap-2.5 transition-opacity duration-300"
              style={{flexDirection: s.side === 'left' ? 'row-reverse' : 'row', textAlign: s.side === 'left' ? 'right' : 'left'}}
            >
              <span className="mt-[5px] size-[9px] shrink-0 bg-sun" />
              <span>
                <span ref={(el) => void (values.current[i] = el)} className="block font-mono text-[13px] leading-tight tabular-nums">
                  {m.value}
                </span>
                <span className="block font-mono text-micro uppercase text-mist">{m.label}</span>
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ---------------------------------------------------------------- heading dial (bottom right) */
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function Dial({layout, sink}: {layout: Layout; sink: TickSink}) {
  const needle = useRef<SVGGElement>(null);
  const deg = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const last = useRef({h: -1, f: -1});
  useEffect(() => {
    sink.current = (t: EngineTick) => {
      const heading = (((180 - (t.yaw * 180) / Math.PI) % 360) + 360) % 360;
      needle.current?.setAttribute('transform', `rotate(${heading.toFixed(2)} 36 36)`);
      const h = Math.round(heading);
      if (h !== last.current.h && deg.current) {
        last.current.h = h;
        deg.current.textContent = `${String(h).padStart(3, '0')}° ${COMPASS[Math.round(h / 45) % 8]}`;
      }
      const f = t.follow > 0.5 ? 1 : 0;
      if (f !== last.current.f && status.current) {
        last.current.f = f;
        status.current.textContent = f ? 'Following you' : 'Tracking the sun';
      }
    };
    return () => {
      sink.current = null;
    };
  }, [sink]);
  const ticks = Array.from({length: 36}, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const long = i % 9 === 0;
    const r0 = long ? 25 : 28;
    return (
      <line
        key={i}
        x1={36 + Math.sin(a) * r0}
        y1={36 - Math.cos(a) * r0}
        x2={36 + Math.sin(a) * 31}
        y2={36 - Math.cos(a) * 31}
        stroke="var(--color-paper)"
        strokeOpacity={long ? 0.9 : 0.35}
        strokeWidth={1}
      />
    );
  });
  return (
    <div className="rise absolute z-20 flex items-center gap-4" style={{right: layout.margin, bottom: layout.margin, transitionDelay: '0.45s'}}>
      <div className="text-right">
        <p className="font-display text-[15px] italic leading-tight" style={{fontVariationSettings: "'opsz' 16"}}>
          {CAPTION.fig} — {CAPTION.title}
        </p>
        <p className="mt-0.5 font-mono text-micro uppercase text-mist">{CAPTION.credit}</p>
        <p className="mt-3 flex items-center justify-end gap-2 font-mono text-micro uppercase">
          <span className="text-mist">Heading</span>
          <span ref={deg} className="tabular-nums">
            180° S
          </span>
        </p>
        <p className="mt-1 flex items-center justify-end gap-2 font-mono text-micro uppercase">
          <span className="pulse size-1.5 rounded-full bg-sun" />
          <span ref={status}>Tracking the sun</span>
        </p>
      </div>
      <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
        <circle cx="36" cy="36" r="34" fill="none" stroke="var(--color-paper)" strokeOpacity="0.18" />
        {ticks}
        <text x="36" y="17.5" textAnchor="middle" fontSize="7" fill="var(--color-paper)" fillOpacity="0.6" fontFamily="var(--font-mono)">
          N
        </text>
        <g ref={needle} transform="rotate(180 36 36)">
          <line x1="36" y1="36" x2="36" y2="12" stroke="var(--color-sun)" strokeWidth="1.5" />
          <circle cx="36" cy="12" r="2.4" fill="var(--color-sun)" />
        </g>
        <circle cx="36" cy="36" r="2.2" fill="var(--color-paper)" />
      </svg>
    </div>
  );
}
```

## File: `src/App.tsx`

```tsx
import {useEffect, useRef, useState} from 'react';
import bust from './bust.json';
import {HEADLINE, PITCH} from './content';
import {loadBust} from './gl/bust';
import {BustEngine, type EngineTick} from './gl/engine';
import {computeLayout, type Layout} from './layout';
import {Definition, Dial, Marks, Nav, Pitch, type TickSink} from './ui/parts';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
/** ?cell=2 prints a coarser grain */
const CELL = Math.max(1, Math.min(4, Number(params.get('cell')) || 1));

const measure = (): Layout => computeLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio, CELL);

export default function App() {
  const [layout, setLayout] = useState<Layout>(measure);
  const [state, setState] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [progress, setProgress] = useState(0);
  const [isIn, setIn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<BustEngine | null>(null);
  const layoutRef = useRef(layout);
  const marksSink: TickSink = useRef(null);
  const dialSink: TickSink = useRef(null);
  layoutRef.current = layout;

  // viewport
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setLayout(measure()));
    };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // mesh -> engine
  useEffect(() => {
    let dead = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onTick = (t: EngineTick) => {
      marksSink.current?.(t);
      dialSink.current?.(t);
    };
    loadBust('/bust/bust.bin', (p) => !dead && setProgress(p))
      .then((mesh) => {
        if (dead || !canvas.current) return;
        try {
          const e = new BustEngine(canvas.current, mesh, {
            reducedMotion: reduced,
            onTick,
            onReady: () => setState('ready'),
            onLost: () => setState('fallback'),
          });
          e.setLayout(layoutRef.current);
          engine.current = e;
          if (DEBUG) (window as unknown as {__hp: unknown}).__hp = {engine: e, layout: () => layoutRef.current};
        } catch (err) {
          console.warn('[heliotrope] WebGL2 unavailable, static print instead', err);
          setState('fallback');
        }
      })
      .catch((err) => {
        console.warn('[heliotrope] bust failed to load', err);
        setState('fallback');
      });
    return () => {
      dead = true;
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setLayout(layout);
  }, [layout]);

  // type comes in with the bust (or after a beat, whatever happens)
  useEffect(() => {
    if (state !== 'loading') {
      const id = window.setTimeout(() => setIn(true), state === 'ready' ? 350 : 0);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setIn(true), 2600);
    return () => window.clearTimeout(id);
  }, [state]);

  // pointer: the cursor is the sun the bust turns toward
  useEffect(() => {
    const move = (e: PointerEvent) => engine.current?.pointerMove(e.clientX, e.clientY);
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('a,button')) return;
      engine.current?.pointerDown(e.clientX, e.clientY);
    };
    const leave = () => engine.current?.pointerLeave();
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) engine.current?.replay();
    };
    window.addEventListener('pointermove', move, {passive: true});
    window.addEventListener('pointerdown', down, {passive: true});
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
      window.removeEventListener('keydown', key);
    };
  }, []);

  const L = layout;
  const fb = bust.fallback;
  const k = L.headPx / fb.pxPerUnit;

  return (
    <main className={`relative h-full w-full overflow-hidden bg-ink select-none ${isIn ? 'is-in' : ''}`} style={{touchAction: 'none'}}>
      <h1 className="sr-only">Heliotrope — grid intelligence that turns toward the light.</h1>

      {/* headline flanks the face, behind the print */}
      {L.compact ? (
        <div className="headline absolute inset-x-0 z-0 text-center" style={{top: L.words.y, fontSize: L.words.size}} aria-hidden>
          <span className="w">
            <span>{HEADLINE.left.join(' ')}</span>
          </span>
          <span className="w">
            <span>
              {HEADLINE.right[0]} <em>{HEADLINE.right[1]}</em>
            </span>
          </span>
        </div>
      ) : (
        <>
          <div
            className="headline absolute z-0 text-right"
            style={{right: L.vw - L.words.leftEdge, top: L.words.y, fontSize: L.words.size, transform: 'translateY(-50%)'}}
            aria-hidden
          >
            {HEADLINE.left.map((w) => (
              <span key={w} className="w">
                <span>{w}</span>
              </span>
            ))}
          </div>
          <div className="headline right absolute z-0" style={{left: L.words.rightEdge, top: L.words.y, fontSize: L.words.size, transform: 'translateY(-50%)'}} aria-hidden>
            <span className="w">
              <span>{HEADLINE.right[0]}</span>
            </span>
            <span className="w">
              <span>
                <em>{HEADLINE.right[1]}</em>
              </span>
            </span>
          </div>
        </>
      )}

      {/* the print */}
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 z-10 h-full w-full" style={{opacity: state === 'fallback' ? 0 : 1}} aria-hidden />
      {state === 'fallback' && (
        <img
          src="/bust/fallback.png"
          alt=""
          className="pointer-events-none absolute z-10"
          style={{left: L.cx - fb.centerCol * k, top: L.eyeY - fb.eyeRow * k, width: fb.w * k, imageRendering: 'pixelated'}}
        />
      )}
      <p
        className="pointer-events-none absolute z-20 -translate-x-1/2 font-mono text-micro uppercase text-mist transition-opacity duration-700"
        style={{left: L.cx, top: L.eyeY, opacity: state === 'loading' ? 1 : 0}}
        aria-live="polite"
      >
        Casting the light · {Math.round(progress * 100)}%
      </p>

      <Nav layout={L} />
      {!L.compact && <Definition layout={L} />}
      {!L.compact && <Marks layout={L} sink={marksSink} />}
      {!L.compact && <Dial layout={L} sink={dialSink} />}
      <Pitch layout={L} text={PITCH} />
    </main>
  );
}
```

## Design notes (context, not instructions to change anything)

- **Four passes, each at the resolution it needs.** *Shadow* renders a 2048² depth map from the key light (orthographic, with polygon offset), so the nose, brow and curls cast real shadows. *Mesh* draws the lit bust once per dither cell, not once per device pixel, into an RGBA8 target: R is tone (wrapped key light × shadow × AO, sky and fill, carved creases and ridges from the cavity term with a dead zone, Blinn specular, Fresnel rim), G is the sun sheen and A is coverage. *Trail* is an RGBA8 ping-pong wake at a quarter of CSS resolution. *Comp* turns all of it into the print. Rendering the mesh at cell resolution is what keeps 180k triangles cheap at 60 fps on a laptop GPU.
- **The print is a real ordered dither.** Each cell compares its tone with a 4 × 4 Bayer threshold and becomes paper or ink. Below a dithered `PRINT.deep` threshold it prints in the darker `inkDeep`, and where the sheen channel beats a shifted Bayer value it prints lime. `PRINT.exposure` 1.3 and `gamma` 0.88 were set so the face stays mostly paper with readable shadow structure. Push them and the face either burns out or goes muddy. `?cell=2` doubles the cell size for a coarser grain without touching anything else.
- **The wake changes the threshold, not the image.** Inside the trail the comp pass samples the lit bust at an offset made of random jitter (`scatter`), a smear along the direction of travel (`smear`) and an upward `lift`, then thresholds it against white noise that is re-rolled 30 times a second instead of the Bayer matrix. Paired with lime `sparks`, that is the fizzing grain. The trail fades with a half-life of 0.55 s, its strength depends on cursor speed (`WAKE.minSpeed` to `fullSpeed`), and a click stamps an expanding ring into the same texture. The intro runs through the same code: the whole bust starts at full wake strength and clears from the face outward.
- **The head turns on the neck.** The mesh vertex shader's `deform` twists the head through a band of the neck (`LOOK.neck`), gives the chest `bodyFollow` 0.36 of the turn and nods about `LOOK.nod`. Yaw is asymmetric: 1.48 rad to the left (full profile) but only 1.08 rad to the right, because the back of this cast is unfinished and would show. The specimen labels have to stay pinned to points on the moving sculpture, so `engine.ts` has a JS twin of the same `deform` and re-projects the anchors in `bust.json` every frame. Each label fades as its point's normal turns away from the viewer, and that only works while the twin and the GLSL agree.
- **The headline is behind the bust, and the canvas makes that work.** The canvas is transparent outside the silhouette and sits above the headline in z-order, so the curls cover the inner edges of "toward" and "the" with no masking code. `src/layout.ts` sizes everything from one number, `headPx` (the chin-to-crown height), chosen so the crown sits just under the nav and the cut chest just below the fold, capped at 0.36 × the viewport width and 760 px. The headline sets its size from the room left of the head and its inner edges from the width of the curls (`hairHalf` plus a gap), so it never runs into the face on any desktop aspect.
- **Boot never stalls the page.** The mesh is fetched as a stream with a progress readout ("Casting the light · N%"). The loader only gunzips when the gzip magic bytes are still there, so a host that already strips a transport encoding still works. Programs link with `KHR_parallel_shader_compile` and the engine only asks for link status once the driver reports it is done, so a slow shader compile never blocks the GPU process. A missing WebGL2 context, a failed mesh download or a lost context all switch to `fallback.png`, placed with the `fallback` framing in `bust.json` and rendered pixelated so it reads as the same print.
- **Making it yours** starts in `src/content.ts`: the brand, nav, headline words, definition, pitch, buttons, the three specimen labels (each names an anchor in `bust.json`; `live` makes one tick upward) and the caption. The inks are in two places that must match, `src/theme.ts` (read by the shaders) and the `@theme` block in `src/index.css` (read by the DOM): ink `#175236`, inkDeep `#0d3523`, paper `#e9e3d0`, sun `#d7f264`. The motion and lighting knobs are the exported constants at the top of `src/gl/engine.ts`, and `prefers-reduced-motion` turns off the intro and the click ring and weakens the wake. `?debug` exposes `window.__hp` with the engine and the current layout.
