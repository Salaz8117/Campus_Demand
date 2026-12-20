import type {Vec3} from './math';

export interface SculptureMesh {
  vertices: number;
  triangles: number;
  positions: Float32Array;
  normals: Float32Array;
  occ: Float32Array; // vec2: [ao, cavity]
  indices: Uint32Array;
}

export const SCULPTURE_META = {
  crown: 0.72,
  bottom: -0.95,
  anchors: {
    rim: {p: [0.46, 0.04, 0.34] as Vec3, n: [0.78, 0.25, 0.56] as Vec3},
    bowl: {p: [0.34, -0.32, 0.42] as Vec3, n: [0.62, -0.22, 0.75] as Vec3},
    cloche: {p: [-0.34, 0.42, 0.32] as Vec3, n: [-0.62, 0.55, 0.56] as Vec3},
  },
};

class MeshBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private oc: number[] = [];
  private idx: number[] = [];

  addVertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, ao: number, cav: number) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.pos.push(x, y, z);
    this.nor.push(nx / l, ny / l, nz / l);
    this.oc.push(ao, cav);
    return this.pos.length / 3 - 1;
  }

  addTri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }

  /** Build a fluted surface of revolution around the Y axis. */
  addLathe(
    profile: [number, number][], // [radius, y]
    radialSegs: number,
    options?: {
      flutes?: number;
      fluteAmp?: number;
      tiltX?: number;
      offsetY?: number;
      offsetX?: number;
      offsetZ?: number;
      aoBase?: number;
      cavFn?: (t: number, theta: number) => number;
      flip?: boolean;
    }
  ) {
    const flutes = options?.flutes || 0;
    const fluteAmp = options?.fluteAmp || 0;
    const tiltX = options?.tiltX || 0;
    const ox = options?.offsetX || 0;
    const oy = options?.offsetY || 0;
    const oz = options?.offsetZ || 0;
    const aoBase = options?.aoBase ?? 0.92;
    const ct = Math.cos(tiltX);
    const st = Math.sin(tiltX);

    const grid: number[][] = [];
    const nProf = profile.length;

    for (let i = 0; i < nProf; i++) {
      const [r0, y0] = profile[i];
      const prev = profile[Math.max(0, i - 1)];
      const next = profile[Math.min(nProf - 1, i + 1)];
      const dr = next[0] - prev[0];
      const dy = next[1] - prev[1];
      // Outward tangent normal in radial-Y plane
      let nr = dy;
      let ny = -dr;
      if (options?.flip) {
        nr = -nr;
        ny = -ny;
      }
      const nl = Math.hypot(nr, ny) || 1;
      nr /= nl;
      ny /= nl;

      const t = i / Math.max(1, nProf - 1);
      const fluteMask = Math.sin(t * Math.PI);
      const row: number[] = [];

      for (let j = 0; j <= radialSegs; j++) {
        const theta = (j / radialSegs) * Math.PI * 2;
        const fluteWave = flutes > 0 ? Math.sin(theta * flutes) * fluteAmp * fluteMask : 0;
        const fluteDeriv = flutes > 0 ? Math.cos(theta * flutes) * fluteAmp * fluteMask * flutes : 0;

        const r = Math.max(0.001, r0 + fluteWave);
        const cx = Math.cos(theta);
        const sx = Math.sin(theta);

        let x = r * cx;
        let y = y0;
        let z = r * sx;

        // Tangent normal including flute ridge angle
        const tx = -sx;
        const tz = cx;
        let nx = nr * cx - (fluteDeriv / r) * tx * 0.45;
        let nyVal = ny;
        let nz = nr * sx - (fluteDeriv / r) * tz * 0.45;

        // Apply optional X tilt (e.g. slightly raised cloche or tilted dish)
        if (tiltX !== 0) {
          const ry = y * ct - z * st;
          const rz = y * st + z * ct;
          y = ry;
          z = rz;
          const nry = nyVal * ct - nz * st;
          const nrz = nyVal * st + nz * ct;
          nyVal = nry;
          nz = nrz;
        }

        // Subtle crevice darkening inside flute valleys
        const fluteCav = flutes > 0 ? -Math.sin(theta * flutes) * 0.34 * fluteMask : 0;
        const extraCav = options?.cavFn ? options.cavFn(t, theta) : 0;
        const cav = Math.max(0.05, Math.min(0.95, 0.5 + fluteCav + extraCav));
        const ao = Math.max(0.28, Math.min(1, aoBase - Math.max(0, fluteCav) * 0.35 + (nyVal > 0 ? 0.08 : -0.1)));

        row.push(this.addVertex(x + ox, y + oy, z + oz, nx, nyVal, nz, ao, cav));
      }
      grid.push(row);
    }

    for (let i = 0; i < nProf - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = grid[i][j];
        const b = grid[i + 1][j];
        const c = grid[i + 1][j + 1];
        const d = grid[i][j + 1];
        this.addTri(a, b, d);
        this.addTri(b, c, d);
      }
    }
  }

  /** Add a solid cylinder/tube segment between two 3D points. */
  addRod(p0: Vec3, p1: Vec3, r0: number, r1: number, segs = 12, ao = 0.88) {
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ax = dx / len;
    const ay = dy / len;
    const az = dz / len;

    // Build orthonormal basis
    const upX = Math.abs(ay) < 0.9 ? 0 : 1;
    const upY = Math.abs(ay) < 0.9 ? 1 : 0;
    let ux = upY * az;
    let uy = -upX * az;
    let uz = upX * ay - upY * ax;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const vx = ay * uz - az * uy;
    const vy = az * ux - ax * uz;
    const vz = ax * uy - ay * ux;

    const ring0: number[] = [];
    const ring1: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const nx = ux * ca + vx * sa;
      const ny = uy * ca + vy * sa;
      const nz = uz * ca + vz * sa;
      ring0.push(this.addVertex(p0[0] + nx * r0, p0[1] + ny * r0, p0[2] + nz * r0, nx, ny, nz, ao, 0.42));
      ring1.push(this.addVertex(p1[0] + nx * r1, p1[1] + ny * r1, p1[2] + nz * r1, nx, ny, nz, ao, 0.42));
    }
    for (let i = 0; i < segs; i++) {
      this.addTri(ring0[i], ring1[i], ring0[i + 1]);
      this.addTri(ring1[i], ring1[i + 1], ring0[i + 1]);
    }
  }

  /** Add a sculptural sphere / culinary garnish node. */
  addSphere(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, lat = 14, lon = 20, ao = 0.9) {
    const grid: number[][] = [];
    for (let i = 0; i <= lat; i++) {
      const v = i / lat;
      const phi = v * Math.PI;
      const row: number[] = [];
      for (let j = 0; j <= lon; j++) {
        const u = j / lon;
        const theta = u * Math.PI * 2;
        const sx = Math.sin(phi) * Math.cos(theta);
        const sy = Math.cos(phi);
        const sz = Math.sin(phi) * Math.sin(theta);
        row.push(
          this.addVertex(
            cx + sx * rx,
            cy + sy * ry,
            cz + sz * rz,
            sx / rx,
            sy / ry,
            sz / rz,
            ao * (0.72 + 0.28 * (sy * 0.5 + 0.5)),
            0.46
          )
        );
      }
      grid.push(row);
    }
    for (let i = 0; i < lat; i++) {
      for (let j = 0; j < lon; j++) {
        const a = grid[i][j];
        const b = grid[i + 1][j];
        const c = grid[i + 1][j + 1];
        const d = grid[i][j + 1];
        this.addTri(a, b, d);
        this.addTri(b, c, d);
      }
    }
  }

  /** Add a tilted sculptural halo ring (representing campus demand orbit). */
  addTorus(majorR: number, minorR: number, majorSegs: number, minorSegs: number, tiltX: number, tiltZ: number, oy: number) {
    const cx = Math.cos(tiltX);
    const sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ);
    const sz = Math.sin(tiltZ);

    const grid: number[][] = [];
    for (let i = 0; i <= majorSegs; i++) {
      const u = (i / majorSegs) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      const row: number[] = [];
      for (let j = 0; j <= minorSegs; j++) {
        const v = (j / minorSegs) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        let x = (majorR + minorR * cv) * cu;
        let y = minorR * sv;
        let z = (majorR + minorR * cv) * su;
        let nx = cv * cu;
        let ny = sv;
        let nz = cv * su;

        // Tilt X then Z
        const y1 = y * cx - z * sx;
        const z1 = y * sx + z * cx;
        const ny1 = ny * cx - nz * sx;
        const nz1 = ny * sx + nz * cx;

        const x2 = x * cz - y1 * sz;
        const y2 = x * sz + y1 * cz;
        const nx2 = nx * cz - ny1 * sz;
        const ny2 = nx * sz + ny1 * cz;

        row.push(this.addVertex(x2, y2 + oy, z1, nx2, ny2, nz1, 0.94, 0.4));
      }
      grid.push(row);
    }
    for (let i = 0; i < majorSegs; i++) {
      for (let j = 0; j < minorSegs; j++) {
        const a = grid[i][j];
        const b = grid[i + 1][j];
        const c = grid[i + 1][j + 1];
        const d = grid[i][j + 1];
        this.addTri(a, b, d);
        this.addTri(b, c, d);
      }
    }
  }

  build(): SculptureMesh {
    return {
      vertices: this.pos.length / 3,
      triangles: this.idx.length / 3,
      positions: new Float32Array(this.pos),
      normals: new Float32Array(this.nor),
      occ: new Float32Array(this.oc),
      indices: new Uint32Array(this.idx),
    };
  }
}

/**
 * Generates the high-resolution procedural Campus Culinary Vessel sculpture:
 * - Classical fluted pedestal plinth & waist column
 * - Deep carved ceramic ramen/meal bowl with bold stepped rim
 * - Poached culinary dome contents (steamed rice mound + paneer/protein cubes + garnish pearls)
 * - Sculptural lifted cloche dome with ribbed grooves & ornate finial sphere (angled gracefully)
 * - Crossed precision chopsticks resting across the bowl rim
 * - Subtle tilted campus-demand orbital ring with 6 satellite signal nodes
 */
export function buildCulinarySculpture(): SculptureMesh {
  const b = new MeshBuilder();

  // 1. Classical fluted pedestal base (stays mostly anchored below twist band)
  const pedestalProfile: [number, number][] = [
    [0.52, -0.96],
    [0.52, -0.87],
    [0.44, -0.82],
    [0.41, -0.77],
    [0.24, -0.68],
    [0.19, -0.58],
    [0.22, -0.49],
    [0.28, -0.45],
  ];
  b.addLathe(pedestalProfile, 84, {
    flutes: 24,
    fluteAmp: 0.018,
    aoBase: 0.85,
  });

  // 2. Sculptural main ceramic bowl (deep ribbed classic curvature + thick rolled rim)
  const bowlProfile: [number, number][] = [
    [0.02, -0.46],
    [0.24, -0.45],
    [0.37, -0.39],
    [0.49, -0.29],
    [0.56, -0.17],
    [0.595, -0.05],
    [0.625, 0.01],
    [0.615, 0.055],
    [0.56, 0.05],
    [0.515, -0.02],
    [0.43, -0.12],
    [0.02, -0.14],
  ];
  b.addLathe(bowlProfile, 96, {
    flutes: 28,
    fluteAmp: 0.012,
    aoBase: 0.94,
    cavFn: (t) => (t > 0.5 && t < 0.68 ? -0.24 : 0),
  });

  // 3. Textured bowl interior crest (grain/broth wave)
  const interiorProfile: [number, number][] = [
    [0.01, 0.03],
    [0.16, 0.025],
    [0.29, 0.005],
    [0.42, -0.025],
    [0.51, -0.04],
  ];
  b.addLathe(interiorProfile, 64, {
    flutes: 14,
    fluteAmp: 0.009,
    aoBase: 0.88,
  });

  // 4. Elevated culinary ingredients (textured spheres symbolizing bowls, garnishes & spices)
  b.addSphere(-0.14, 0.075, 0.14, 0.13, 0.09, 0.13, 14, 20, 0.94);
  b.addSphere(0.16, 0.068, 0.09, 0.11, 0.085, 0.11, 12, 18, 0.92);
  b.addSphere(0.02, 0.095, -0.09, 0.15, 0.1, 0.14, 14, 20, 0.95);
  b.addSphere(-0.22, 0.045, -0.1, 0.095, 0.07, 0.095, 12, 16, 0.86);
  b.addSphere(0.24, 0.05, -0.14, 0.085, 0.068, 0.085, 12, 16, 0.88);
  // Subtle micro-pearls along the surface
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const r = 0.28 + (i % 2) * 0.08;
    b.addSphere(Math.cos(a) * r, 0.032, Math.sin(a) * r, 0.032, 0.028, 0.032, 8, 12, 0.9);
  }

  // 5. Classical floating ribbed cloche dome (suspended diagonally above bowl like a crown!)
  const clocheProfile: [number, number][] = [
    [0.485, 0.02],
    [0.515, 0.04],
    [0.495, 0.075],
    [0.465, 0.19],
    [0.41, 0.32],
    [0.315, 0.43],
    [0.19, 0.50],
    [0.075, 0.535],
    [0.048, 0.575],
    [0.085, 0.635],
    [0.078, 0.69],
    [0.008, 0.725],
  ];
  b.addLathe(clocheProfile, 96, {
    flutes: 32,
    fluteAmp: 0.011,
    tiltX: -0.26,
    offsetY: 0.17,
    offsetZ: -0.05,
    aoBase: 0.96,
    cavFn: (t) => (t < 0.15 ? 0.15 : t > 0.72 ? -0.2 : 0),
  });

  // 6. Crossed precision chopsticks resting over the bowl rim
  b.addRod([-0.68, 0.11, 0.22], [0.68, 0.03, 0.16], 0.011, 0.022, 12, 0.92);
  b.addRod([-0.64, 0.135, 0.11], [0.66, 0.045, 0.05], 0.011, 0.022, 12, 0.92);

  // 7. Tilted sculptural demand-intelligence orbit ring with 6 node spheres
  b.addTorus(0.76, 0.016, 84, 14, 0.48, -0.24, 0.04);
  for (let i = 0; i < 6; i++) {
    const u = (i / 6) * Math.PI * 2 + 0.5;
    const r = 0.76;
    const x0 = r * Math.cos(u);
    const z0 = r * Math.sin(u);
    const y1 = -z0 * Math.sin(0.48);
    const z1 = z0 * Math.cos(0.48);
    const x2 = x0 * Math.cos(-0.24) - y1 * Math.sin(-0.24);
    const y2 = x0 * Math.sin(-0.24) + y1 * Math.cos(-0.24);
    b.addSphere(x2, y2 + 0.04, z1, 0.042, 0.042, 0.042, 10, 14, 0.98);
  }

  return b.build();
}
