// OHM's black clothes: sharp blocks with flat, angular folds (like low-poly cloth), matching characters/ohm/ohm_reference_sheet.png.
// Every fold is a ridge line with two flat slopes. The same height map is used three times, so they always agree:
//   it pushes the surface out (silhouette), it bends the light (normal map) and it is painted in (lighter planes, bright ridges, dark tucks).
// One texture sheet and one material for the coat, the trousers and the boots.
import * as THREE from 'three';
import { loft, rbox, paint, tone, clamp01, mix, SculptMaterial } from './sculpt.js';

export const COAT = { base: 0x0e0c17, hi: 0x2f2b58, lo: 0x050409 };
const SIZE = 2048, PAD = 8;
// where each piece of cloth lives on the sheet: px rectangle, size in units (per = once round the body, y0..y1)
const CELLS = {
  torso:  { at: [0, 0, 2048, 780], per: 5.9, y: [-0.36, 2.12] },
  collar: { at: [0, 780, 2048, 230], per: 5.5, y: [1.90, 2.56] },
  armU:   { at: [0, 1010, 1024, 430], per: 4.1, y: [-1.02, 0.08] },
  armD:   { at: [1024, 1010, 1024, 430], per: 4.1, y: [-0.76, 0.06] },
  legU:   { at: [0, 1440, 1024, 460], per: 4.0, y: [-1.14, 0.12] },
  legD:   { at: [1024, 1440, 1024, 460], per: 4.3, y: [-1.30, 0.06] },
};
const FLAT = [0.5, 1 - (1900 + 74) / SIZE];                                          // an empty spot: plain cloth

// fold: [u0, y0, u1, y1, height, up, down, taper]   u = place round the body (0 front, 0.25 = his left, 0.5 back), up/down = width of the two slopes
const both = (l) => l.flatMap((f) => [f, [-f[0], f[1], -f[2], f[3], ...f.slice(4)]]);
const FOLDS = {
  torso: [
    // the closing edge down the middle: one side lies over the other, and opens into a flap at the hem
    [0.012, -0.5, 0.012, 2.3, 0.022, 0.018, 0.42, 0.01], [0.012, -0.44, 0.100, 0.40, 0.050, 0.20, 0.30, 0.5],
    // chest: long planes from the arms to the middle
    [0.175, 1.78, 0.024, 1.02, 0.050, 0.70, 0.16, 0.5], [-0.175, 1.10, 0.000, 1.90, 0.046, 0.22, 0.62, 0.5], [-0.175, 1.36, -0.010, 0.72, 0.050, 0.50, 0.16, 0.5], [0.175, 0.70, 0.040, 1.24, 0.042, 0.16, 0.50, 0.5],
    // waist: two flat rolls, then the skirt of the coat
    [-0.185, 0.36, 0.005, 0.66, 0.050, 0.36, 0.11, 0.45], [0.020, 0.58, 0.185, 0.34, 0.050, 0.36, 0.11, 0.45], [-0.175, 0.02, -0.020, 0.26, 0.040, 0.24, 0.12, 0.5], [-0.120, -0.44, -0.060, 0.20, 0.036, 0.20, 0.36, 0.5],
    // sides, under the arms
    ...both([[0.185, 0.24, 0.325, 0.60, 0.050, 0.40, 0.12, 0.45], [0.190, 1.40, 0.320, 0.78, 0.046, 0.50, 0.16, 0.5], [0.225, -0.40, 0.285, 0.30, 0.036, 0.20, 0.30, 0.5]]),
    // back: big crossing planes between the shoulder blades and the waist
    [0.340, 1.84, 0.490, 0.90, 0.056, 0.70, 0.30, 0.5], [0.665, 1.80, 0.515, 1.16, 0.052, 0.66, 0.20, 0.5], [0.660, 1.10, 0.440, 0.52, 0.056, 0.56, 0.20, 0.5], [0.340, 0.94, 0.470, 0.56, 0.046, 0.40, 0.16, 0.5], [0.340, 0.14, 0.580, 0.44, 0.050, 0.32, 0.12, 0.45], [0.430, -0.44, 0.475, 0.26, 0.038, 0.22, 0.34, 0.5], [0.600, -0.44, 0.560, 0.16, 0.036, 0.34, 0.22, 0.5],
  ],
  collar: [[-0.088, 1.8, -0.066, 2.8, 0.030, 0.022, 0.55, 0.02], [0.105, 1.8, 0.128, 2.8, 0.026, 0.45, 0.040, 0.02], [0.02, 1.98, 0.16, 2.16, 0.024, 0.16, 0.06, 0.4], [0.282, 1.8, 0.262, 2.8, 0.024, 0.34, 0.040, 0.02], [-0.296, 1.8, -0.262, 2.8, 0.024, 0.040, 0.36, 0.02], [0.44, 1.8, 0.420, 2.8, 0.028, 0.030, 0.48, 0.02], [0.59, 1.8, 0.606, 2.8, 0.024, 0.40, 0.040, 0.02], [0.36, 2.0, 0.60, 2.12, 0.022, 0.14, 0.06, 0.4]],
  armU: [
    [-0.18, -0.62, 0.10, -0.10, 0.050, 0.46, 0.18, 0.5], [0.02, -0.70, 0.34, -0.36, 0.056, 0.40, 0.12, 0.5], [-0.28, -0.92, 0.06, -0.68, 0.062, 0.28, 0.11, 0.45], [0.08, -1.04, 0.36, -0.80, 0.056, 0.24, 0.11, 0.45], [0.16, 0.10, 0.24, -0.46, 0.036, 0.34, 0.26, 0.5],
    [0.32, -0.14, 0.60, -0.56, 0.050, 0.46, 0.16, 0.5], [0.58, -0.40, 0.86, -0.20, 0.046, 0.34, 0.14, 0.5], [0.38, -0.96, 0.70, -0.66, 0.062, 0.30, 0.11, 0.45], [0.62, -1.00, 0.86, -0.80, 0.050, 0.22, 0.11, 0.45],
  ],
  armD: [
    [-0.26, -0.16, 0.12, -0.30, 0.058, 0.26, 0.10, 0.45], [0.00, -0.46, 0.34, -0.18, 0.058, 0.28, 0.11, 0.45], [-0.28, -0.66, 0.06, -0.44, 0.052, 0.24, 0.10, 0.45], [-0.06, -0.74, 0.02, -0.28, 0.034, 0.20, 0.30, 0.5],
    [0.28, -0.52, 0.60, -0.28, 0.056, 0.28, 0.10, 0.45], [0.52, -0.26, 0.82, -0.08, 0.050, 0.24, 0.10, 0.45], [0.54, -0.68, 0.84, -0.48, 0.050, 0.22, 0.10, 0.45],
  ],
  legU: [
    [-0.18, -0.06, 0.12, -0.66, 0.044, 0.56, 0.22, 0.5], [0.18, -0.34, -0.08, -0.90, 0.044, 0.44, 0.20, 0.5], [0.00, -1.16, 0.28, -0.80, 0.048, 0.36, 0.14, 0.5], [0.18, -0.10, 0.36, -0.70, 0.040, 0.46, 0.20, 0.5],
    [0.34, -0.20, 0.58, -0.66, 0.046, 0.50, 0.18, 0.5], [0.64, -0.14, 0.50, -0.92, 0.038, 0.34, 0.40, 0.5], [0.38, -1.10, 0.70, -0.82, 0.050, 0.34, 0.12, 0.5], [0.66, -0.46, 0.88, -0.90, 0.040, 0.42, 0.18, 0.5],
  ],
  legD: [
    [-0.22, -0.32, 0.10, -0.06, 0.050, 0.28, 0.12, 0.45], [-0.02, -0.14, -0.13, -1.36, 0.050, 0.40, 0.46, 0.5], [0.16, -0.30, 0.07, -1.50, 0.050, 0.44, 0.36, 0.4], [-0.24, -1.06, 0.00, -0.66, 0.042, 0.36, 0.18, 0.5],
    [0.30, -0.20, 0.24, -1.40, 0.046, 0.36, 0.34, 0.45], [0.34, -0.10, 0.66, -0.38, 0.050, 0.30, 0.12, 0.45], [0.47, -0.34, 0.40, -1.44, 0.048, 0.40, 0.42, 0.45], [0.60, -0.50, 0.58, -1.50, 0.044, 0.36, 0.36, 0.4], [0.72, -0.20, 0.77, -1.44, 0.042, 0.32, 0.36, 0.45],
  ],
};

// height of the cloth at (u, y): the highest plane wins, which is what makes clean straight edges between planes
const READY = {};
function heightOf(name) {
  if (READY[name]) return READY[name]; const { per } = CELLS[name], L = FOLDS[name].map(([u0, y0, u1, y1, h, up, dn, tp]) => { const ax = (u1 - u0) * per, ay = y1 - y0, len = Math.hypot(ax, ay), s = ax < 0 ? -1 : 1; return { u0, mid: (u1 - u0) / 2, y0, lo: Math.min(y0, y1) - Math.max(up, dn), hi: Math.max(y0, y1) + Math.max(up, dn), tx: ax / len / len, ty: ay / len / len, nx: -ay / len * s, ny: ax / len * s, h, up, dn, tp }; });
  return (READY[name] = (u, y) => { let m = 0; for (const f of L) { if (y < f.lo || y > f.hi) continue; let du = u - f.u0; du -= Math.round(du - f.mid); const px = du * per, py = y - f.y0, t = px * f.tx + py * f.ty; if (t <= 0 || t >= 1) continue; const d = px * f.nx + py * f.ny, k = d > 0 ? 1 - d / f.up : 1 + d / f.dn; if (k <= 0) continue; const v = f.h * Math.min(k, t / f.tp, (1 - t) / f.tp); if (v > m) m = v; } return m; });
}

let MAT = null;
export function coatMaterial() {
  if (MAT) return MAT; const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return c; }, cc = canvas(), nc = canvas(), cg = cc.getContext('2d'), ng = nc.getContext('2d'), rgb = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255], B = rgb(COAT.base), Hi = rgb(COAT.hi), Lo = rgb(COAT.lo);
  cg.fillStyle = `rgb(${B})`; cg.fillRect(0, 0, SIZE, SIZE); ng.fillStyle = 'rgb(128,128,255)'; ng.fillRect(0, 0, SIZE, SIZE);
  const LX = -0.42, LY = 0.62, LZ = 0.66;
  for (const [name, { at: [X, Y, W, H], per, y: [y0, y1] }] of Object.entries(CELLS)) {
    const h = heightOf(name), N = new Float32Array((W + 2) * (H + 2)), w = W - 2 * PAD, hh = H - 2 * PAD, sx = per / w, sy = (y1 - y0) / hh, ci = cg.createImageData(W, H), ni = ng.createImageData(W, H);
    for (let j = 0; j < H + 2; j++) { const y = y1 - (j - 1 - PAD + 0.5) * sy; for (let i = 0; i < W + 2; i++) N[j * (W + 2) + i] = h((i - 1 - PAD + 0.5) / w - 0.5, y); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const q = (j + 1) * (W + 2) + i + 1, l = N[q - 1], r = N[q + 1], u = N[q - W - 2], d = N[q + W + 2], dx = (r - l) / (2 * sx), dy = (u - d) / (2 * sy), n = 1 / Math.hypot(dx, dy, 1), nx = -dx * n, ny = -dy * n;
      const lit = nx * LX + ny * LY + n * LZ - LZ, bend = (l + r - 2 * N[q]) / (sx * sx) * sx + (u + d - 2 * N[q]) / (sy * sy) * sy, ridge = clamp01(-bend * 1.5), tuck = clamp01(bend * 1.2), up = clamp01(Math.max(0, lit) * 0.95 + ridge * 0.55), dn = clamp01(Math.max(0, -lit) * 1.7 + tuck * 0.7), k = (j * W + i) * 4;
      for (let c = 0; c < 3; c++) ci.data[k + c] = mix(mix(B[c], Hi[c], up), Lo[c], dn); ci.data[k + 3] = 255;
      ni.data[k] = 127.5 + nx * 127.5; ni.data[k + 1] = 127.5 + ny * 127.5; ni.data[k + 2] = 127.5 + n * 127.5; ni.data[k + 3] = 255;
    } cg.putImageData(ci, X, Y); ng.putImageData(ni, X, Y);
  }
  const map = new THREE.CanvasTexture(cc), normalMap = new THREE.CanvasTexture(nc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  MAT = new SculptMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.80, map, normalMap, rim: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 2.2 }); MAT.name = 'sculpt-coat'; return MAT;
}

// rings: [{ y, w, d, r, x, z, rx }] from one end to the other, straight lines in between -> a folded piece of cloth
export function coatPiece(name, rings, { rows = 34, ss = 16, cs = 2, push = 1, caps = [true, true], inside = 0 } = {}) {
  const h = heightOf(name), { at: [X, Y, W, H], per, y: [y0, y1] } = CELLS[name], full = rings.map((R) => ({ x: 0, z: 0, rx: 0, rz: 0, r: 0.07, ...R })), D = [0], dense = []; for (let i = 1; i < full.length; i++) D.push(D[i - 1] + Math.hypot(full[i].y - full[i - 1].y, (full[i].w - full[i - 1].w) / 2)); const stops = new Set(D); for (let i = 0; i <= rows; i++) stops.add(D[D.length - 1] * i / rows);
  for (const s of [...stops].sort((a, b) => a - b)) { let i = 0; while (i < full.length - 2 && s > D[i + 1]) i++; const t = clamp01((s - D[i]) / (D[i + 1] - D[i] || 1)), R = {}; for (const k in full[i]) R[k] = mix(full[i][k], full[i + 1][k], t); R.in = inside && s > D[inside] + 1e-6; dense.push(R); }
  const o = { cs, ss, caps }, g = loft(dense, { ...o, disp: ({ u, y, R, j }) => (R.in || j === 0 || j === dense.length - 1 ? 0 : push * h(u, y)) }), g0 = loft(dense, o); g.attributes.normal.copy(g0.attributes.normal);       // the normal map adds the planes to the plain block
  const P = g.userData.rows, nc = P[0].length, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const j = Math.floor(i / nc), k = i % nc; if (j >= P.length || dense[j].in) { uv.setXY(i, ...FLAT); continue; } const R = P[j], u = R[k][3] / R[nc - 1][3]; uv.setXY(i, (X + PAD + u * (W - 2 * PAD)) / SIZE, 1 - (Y + PAD + clamp01((y1 - dense[j].y) / (y1 - y0)) * (H - 2 * PAD)) / SIZE); }
  if (inside) tone(g, (x, y, z, nx, ny, nz, i) => (i < P.length * nc && dense[Math.floor(i / nc)].in ? 0.55 : 1)); return g;
}
// any other shape in the same plain black cloth (k = brightness)
export function plain(g, k = 1) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...FLAT); paint(g, 0xffffff); return k === 1 ? g : tone(g, () => k); }
export const block = (w, h, d, r = 0.06, k = 1) => plain(rbox(w, h, d, r, { seg: 2 }), k);
