// OHM — the channel's main character, sculpted from code (three.js).
// Matches characters/ohm/ohm_character_bible.md. The face, hair and outfit are LOCKED: do not change colours or parts.
// The shapes come from lib/sculpt.js (cloth folds, seams, hair locks) and lib/bodykit.js (head, face, hands, sneakers).
// Rig: root > hips > torso > neck > head ; torso > shoulderL/R > elbowL/R > hand ; hips > hipL/R > kneeL/R > footL/R
// All angles in radians.  Units: 1 = one Roblox "stud"-ish block; Ohm is about 5.7 tall without the hair.
import * as THREE from 'three';
import { V, PI, mix, smooth, loft, shell, sweep, patch, bevel, splineRings, folds, lumps, both, rbox, chip, put, invert, circle, bar, beads, tube, ringGeo, stitches, seam, piping, onSurface, shade, tone, occlude, merge, material, Part, mirrored, meshes } from './sculpt.js';
import { EXPRESSIONS, LOOK, createFace, headGeometry, messyHair, fist, poseHands, sneaker, sleeveTop, sleeveEnd, elbowFill, trouserSeat, trouserTop, trouserEnd, legFill, hipFill, wristEnd, wristShade } from './bodykit.js';

export const OHM_COLORS = {
  skin: 0xf2c6a0,
  hair: 0x2e201c,
  hairHi: 0x64493e,
  jacket: 0x2b2b33,
  hoodie: 0xd6d3de,      // light grey with a hint of lilac
  tshirt: 0x141418,
  pants: 0x2a2a30,
  pocket: 0x2f2f36,
  silver: 0xd4d8e2,
  shoeBlack: 0x26262b,
  shoeWhite: 0xeeeef2,
  strap: 0x1f1f25,
  stitch: 0xc9c9d4,      // visible seams on the black clothes
  watchBody: 0x3a3d45,
  watchGlow: 0x3b6cff,
};

// ---------- proportions ----------
const TH = 2.1, HIP_Y = 2.45, SX = 1.52, SY = TH - 0.15, HEAD_SCALE = 0.8;       // smaller head, joined to the body (user request 2026-12-17)
// where every joint is when Ohm stands still: used to paint soft shadows where body parts are close together
const REST = { torso: [0, HIP_Y, 0], neck: [0, HIP_Y + TH - 0.02, 0], pack: [0, HIP_Y + 1.092, -0.855], shoulder: [SX, HIP_Y + SY, 0], elbow: [SX, HIP_Y + SY - 0.95, 0], hips: [0, HIP_Y, 0], hip: [0.5, HIP_Y + 0.05, 0], knee: [0.5, HIP_Y - 1.03, 0], foot: [0.5, HIP_Y - 2.01, 0] };
const BLOCK = {                                                                    // [cx, cy, cz, half width, half height, half depth, rounding]
  torso: [0, 3.50, 0, 0.98, 1.0, 0.50, 0.18], head: [0, 5.32, 0, 0.60, 0.58, 0.60, 0.2], pack: [0, 3.38, -0.88, 0.70, 0.76, 0.26, 0.12],
  armU: [1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD: [1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15], armU2: [-1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD2: [-1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15],
  legU: [0.53, 1.95, 0, 0.42, 0.5, 0.44, 0.15], legD: [0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15], legU2: [-0.53, 1.95, 0, 0.42, 0.5, 0.44, 0.15], legD2: [-0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15], foot: [0.55, 0.22, 0.13, 0.44, 0.18, 0.6, 0.15],
};
const near = (...names) => names.map((n) => BLOCK[n]);

let SHAPES = null;
function shapes() {
  if (SHAPES) return SHAPES; const C = OHM_COLORS, o = {}, { dark, light } = LOOK;
  const ao = (at, blocks, opt = {}) => (g) => occlude(g, near(...blocks), { at: REST[at], ...opt });

  // ---- torso: hoodie, open jacket, hood, straps, dog tag ----
  { const P = new Part(), R = (y, w, d, r = 0.2, z = 0) => ({ y, w, d, r, z });
    const hoodie = loft(splineRings([R(-0.10, 1.96, 1.04), R(0.10, 1.95, 1.03), R(0.6, 1.88, 0.98), R(1.2, 1.88, 0.99), R(1.7, 1.84, 0.95), R(2.02, 1.5, 0.74)], 24), { cs: 4, ss: 14, color: C.hoodie, disp: both(lumps(0.012, 1, 2), folds([{ a: [-0.09, 1.42], b: [0.03, 1.12], w: 0.10, h: 0.030 }, { a: [0.10, 1.05], b: [-0.02, 0.80], w: 0.10, h: 0.028 }, { a: [-0.10, 0.52], b: [0.04, 0.38], w: 0.09, h: 0.026 }])) });
    shade(hoodie, light); P.add('cloth', hoodie, seam(hoodie, [[-0.075, 0.70], [0.075, 0.70]], { color: 0xa9a5b6, dash: 0.04, gap: 0.03, w: 0.012 }));
    const hem = loft(bevel([R(-0.13, 1.98, 1.06), R(0.02, 1.98, 1.06)], { start: 0.03, end: 0.02 }), { cs: 4, ss: 8, color: C.hoodie }); tone(hem, (x, y) => mix(0.80, 1, smooth(-0.16, -0.08, y))); P.add('cloth', hem);
    const gap = (q) => 0.375 + 0.055 * smooth(0.9, 0, q.y) + 0.10 * smooth(1.5, 2.05, q.y), jf = [{ a: [0.17, 1.42], b: [0.03, 1.10], w: 0.11, h: 0.040 }, { a: [0.34, 0.98], b: [0.12, 0.74], w: 0.11, h: 0.040 }, { a: [0.27, 0.60], b: [0.03, 0.40], w: 0.10, h: 0.045 }, { a: [0.40, 0.44], b: [0.20, 0.30], w: 0.09, h: 0.040 }];
    const jacket = shell(splineRings([R(0.10, 2.04, 1.12), R(0.30, 2.14, 1.20, 0.24), R(0.75, 2.10, 1.17, 0.24), R(1.30, 2.12, 1.18, 0.24), R(1.72, 2.10, 1.15, 0.24), R(1.93, 2.04, 1.08, 0.26), R(2.05, 1.86, 0.94, 0.28), R(2.10, 1.50, 0.70, 0.28)], 26), { cs: 6, ss: 12, gap, t: 0.075, color: C.jacket, disp: both(lumps(0.014, 1, 5), folds([...jf, ...jf.map((f) => ({ ...f, a: [-f.a[0], f.a[1]], b: [-f.b[0], f.b[1]] }))])) });
    shade(jacket, dark); P.add('nylon', jacket); const band = shell([R(-0.035, 2.02, 1.10), R(-0.01, 2.07, 1.15), R(0.10, 2.08, 1.16), R(0.135, 2.05, 1.13)], { cs: 5, ss: 10, gap: () => 0.43, t: 0.09, color: C.jacket }); shade(band, dark); P.add('nylon', band);
    // zip teeth on both edges, slanted pockets with sewn borders
    for (const s of [1, -1]) { for (let y = 0.0; y < 1.72; y += 0.062) { const q = onSurface(jacket, s * 0.0015, Math.max(0.12, y)); P.add('rubber', put(chip(0.036, 0.040, 0.040, { color: 0xf2f2f6 }), q.p.x - s * 0.028, y, q.p.z - 0.012)); } const w = [[s * 0.085, 0.92], [s * 0.150, 0.42]]; P.add('nylon', piping(jacket, w, { r: 0.026, color: 0x15151a, lift: 0.004 })); P.add('cloth', seam(jacket, w.map(([u, y]) => [u - s * 0.017, y]), { color: C.stitch }), seam(jacket, w.map(([u, y]) => [u + s * 0.017, y]), { color: C.stitch })); }
    // hood: thick roll round the neck, meeting in a V, and the hood itself hanging down the back
    const half = [[0.03, 1.60, 0.655], [0.24, 1.77, 0.715], [0.53, 1.99, 0.665], [0.79, 2.14, 0.38], [0.86, 2.20, -0.04], [0.73, 2.24, -0.42], [0.39, 2.26, -0.62]], ring = [...half.map((p) => V(...p)), V(0, 2.27, -0.67), ...half.map(([x, y, z]) => V(-x, y, z)).reverse()], nh = [[0.1, 0.35, 0.93], [0.15, 0.55, 0.82], [0.25, 0.8, 0.55], [0.3, 0.95, 0.15], [0.3, 0.95, 0], [0.25, 0.95, -0.2], [0.1, 0.95, -0.3]], nor = [...nh.map((p) => V(...p)), V(0, 0.95, -0.3), ...nh.map(([x, y, z]) => V(-x, y, z)).reverse()];
    const sec = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6); return [s * k, c * k]; });
    const roll = sweep(ring, { n: 60, sec, normal: nor, color: C.hoodie, size: (s) => { const e = Math.abs(s * 2 - 1), k = smooth(1, 0.62, e); return [mix(0.115, 0.205, k), mix(0.075, 0.175, k)]; } }); tone(roll, (x, y, z, nx, ny, nz) => 0.86 + 0.14 * smooth(-0.6, 0.5, ny) - 0.10 * smooth(0.5, 1, Math.sin(Math.atan2(x, z) * 7 + 1) * Math.abs(nx + nz))); P.add('cloth', roll);
    const lip = sweep(ring.map((p, i) => p.clone().add(V(-Math.sign(p.x) * 0.10 * Math.min(1, Math.abs(p.x) * 2), 0.085, p.z > 0.5 ? 0.012 : -Math.sign(p.z) * 0.09))), { n: 60, sec: circle(8), normal: nor, color: C.hoodie, size: (s) => { const k = smooth(1, 0.7, Math.abs(s * 2 - 1)); return [mix(0.05, 0.09, k), mix(0.04, 0.085, k)]; } }); P.add('cloth', tone(lip, () => 0.92));
    P.add('cloth', tone(invert(loft([R(2.20, 1.34, 1.24, 0.5, 0.0), R(2.08, 1.05, 0.98, 0.42, 0.0), R(1.80, 0.86, 0.80, 0.36, 0.02)], { cs: 5, ss: 5, caps: [false, false], color: C.hoodie, disp: ({ z }) => [0, -0.62 * Math.max(0, z / 0.6) ** 1.3] })), (x, y, z) => mix(0.35, 0.72, smooth(1.85, 2.2, y + 0.62 * Math.max(0, z / 0.6) ** 1.3))));
    const hang = (u, v) => { const s = 1 - 2 * u, t = 1 - v, a = Math.abs(s), len = 0.98 - 0.52 * a ** 1.25; return [s * 0.92 * (1 - 0.10 * t) * (1 - 0.05 * t * t), 2.30 - len * t - 0.05 * a * a, -0.60 - 0.62 * Math.sin(Math.min(1, t * 1.25) * PI / 2) * (1 - 0.86 * a ** 2.4) + 0.028 * Math.cos(a * 9 + t * 2.2) * Math.sin(PI * t) + 0.045 * (1 - smooth(0, 0.07, a)) * t]; }, drape = patch(hang, { nu: 26, nv: 16, t: (u) => 0.10 + 0.14 * Math.sin(PI * u), color: C.hoodie }); shade(drape, { edge: 0.05, crease: 0.6, L: 0.14 }); P.add('cloth', drape);
    P.add('cloth', stitches([0.94, 0.75, 0.5, 0.25, 0.06].map((v) => V(...hang(0.522, v))), () => V(0, 0.3, -1).normalize(), { color: 0xa9a5b6, w: 0.012, dash: 0.04, gap: 0.035, lift: 0.008 }));
    // drawstrings with metal tips
    for (const s of [1, -1]) { P.add('cloth', sweep([V(s * 0.215, 1.80, 0.86), V(s * 0.235, 1.66, 0.90), V(s * 0.250, 1.35, 0.72), V(s * 0.262, 1.02, 0.665)], { n: 14, sec: circle(7, 0.026, 0.026), color: 0xe6e3ee })); P.add('metal', put(tube(0.030, 0.034, 0.13, { color: C.silver, n: 9 }), s * 0.263, 0.965, 0.663), put(ringGeo(0.040, 0.013, { color: C.silver, n: 14, m: 6 }), s * 0.213, 1.805, 0.862, -0.45)); }
    // dog tag on a ball chain
    P.add('metal', beads([V(-0.150, 1.70, 0.800), V(-0.125, 1.56, 0.735), V(-0.045, 1.42, 0.625), V(0, 1.385, 0.605), V(0.045, 1.42, 0.625), V(0.125, 1.56, 0.735), V(0.150, 1.70, 0.800)], { r: 0.0165, step: 0.040, color: C.silver })); const tag = [rbox(0.185, 0.310, 0.034, 0.03, { seg: 2, color: C.silver }), put(rbox(0.150, 0.270, 0.010, 0.02, { seg: 1, color: 0x8e93a2 }), 0, 0, 0.016), put(ringGeo(0.030, 0.009, { color: C.silver, n: 12, m: 5 }), 0, 0.165, 0), ...[0.060, 0.015, -0.030, -0.075].map((y, i) => put(rbox([0.10, 0.07, 0.11, 0.08][i], 0.018, 0.008, 0.003, { seg: 1, color: 0xf2f4fa }), i % 2 ? -0.01 : 0, y, 0.023))]; tag.forEach((g) => P.add('metal', put(g, 0, 1.215, 0.575, -0.03)));
    // black tee at the neck
    P.add('cloth', put(ringGeo(0.40, 0.085, { color: C.tshirt, n: 22, m: 8 }), 0, 2.05, 0.02, PI / 2), put(rbox(0.56, 0.62, 0.16, 0.06, { color: C.tshirt }), 0, 1.80, 0.40, -0.12));
    // backpack straps: padded, then webbing with a buckle, going under the arm
    for (const s of [1, -1]) { const pad = sweep([V(s * 0.50, 1.55, -0.68), V(s * 0.55, 2.02, -0.50), V(s * 0.59, 2.17, -0.02), V(s * 0.61, 2.07, 0.42), V(s * 0.63, 1.80, 0.625), V(s * 0.665, 1.35, 0.655), V(s * 0.715, 0.99, 0.648)], { n: 30, sec: bar(0.150, 0.045, 0.03), normal: [V(0, 0, -1), V(0, 0.6, -0.8), V(0, 1, 0), V(0, 0.7, 0.7), V(0, 0.15, 1), V(0, 0, 1), V(0.1 * s, 0, 1)], color: C.strap }); shade(pad, dark); P.add('nylon', pad, sweep([V(s * 0.72, 1.00, 0.655), V(s * 0.775, 0.70, 0.655), V(s * 0.87, 0.42, 0.62), V(s * 1.03, 0.25, 0.42), V(s * 1.085, 0.20, 0.10), V(s * 1.05, 0.18, -0.35), V(s * 0.80, 0.20, -0.62)], { n: 24, sec: bar(0.085, 0.022, 0.015), normal: [V(0, 0, 1), V(0.1 * s, 0, 1), V(0.4 * s, -0.1, 1), V(s, -0.2, 0.7), V(s, 0, 0), V(s, 0, -0.6), V(0.5 * s, 0, -1)], color: 0x2b2b32 }));
      P.add('metal', put(rbox(0.265, 0.150, 0.075, 0.022, { color: C.silver }), s * 0.732, 0.905, 0.690, 0, 0, s * 0.15)); P.add('nylon', put(rbox(0.170, 0.050, 0.085, 0.012, { seg: 1, color: 0x121216 }), s * 0.732, 0.905, 0.694, 0, 0, s * 0.15), put(rbox(0.215, 0.30, 0.034, 0.02, { color: 0x34343c }), s * 0.647, 1.52, 0.690, -0.03, 0, s * 0.07)); const c = V(s * 0.647, 1.52, 0.708), e = (x, y) => V(c.x + x, c.y + y, c.z + 0.002); P.add('cloth', stitches([e(-0.085, 0.125), e(0.085, 0.125), e(0.085, -0.125), e(-0.085, -0.125), e(-0.085, 0.125)], () => V(0, 0, 1), { color: C.stitch, w: 0.013, dash: 0.036, gap: 0.03 })); }
    o.torso = P.done(ao('torso', ['armU', 'armU2', 'armD', 'armD2', 'head'], { reach: 0.6, k: 0.75, min: 0.42 })); }

  // ---- backpack (its own group, so a story can take it off) ----
  { const P = new Part(), body = loft(splineRings([{ y: -0.93, w: 1.34, d: 0.48, r: 0.17 }, { y: -0.80, w: 1.50, d: 0.58, r: 0.20 }, { y: -0.3, w: 1.54, d: 0.62, r: 0.21 }, { y: 0.25, w: 1.48, d: 0.60, r: 0.21 }, { y: 0.52, w: 1.34, d: 0.52, r: 0.21 }, { y: 0.62, w: 1.08, d: 0.36, r: 0.17 }], 22), { cs: 5, ss: 8, color: C.strap, disp: lumps(0.010, 1, 3) }); shade(body, dark); P.add('nylon', body, piping(body, [[0.375, -0.86], [0.375, 0.50]], { r: 0.022, color: 0x3a3a44 }), piping(body, [[-0.375, -0.86], [-0.375, 0.50]], { r: 0.022, color: 0x3a3a44 }));
    const box = (w, h, d, x, y, z, c = C.jacket, rx = 0) => { const g = put(rbox(w, h, d, 0.07, { seg: 3, color: c }), x, y, z, rx); shade(g, dark); P.add('nylon', g); }; box(1.12, 0.62, 0.24, 0, -0.56, -0.375, 0x29292f); box(1.18, 0.26, 0.29, 0, -0.17, -0.385, 0x32323a, -0.05); box(0.98, 0.22, 0.14, 0, 0.16, -0.335, 0x29292f); for (const s of [1, -1]) { box(0.17, 0.62, 0.40, s * 0.775, -0.50, -0.02, 0x29292f); box(0.10, 0.80, 0.03, s * 0.36, -0.42, -0.525, 0x18181c); P.add('metal', put(rbox(0.15, 0.09, 0.045, 0.014, { color: C.silver }), s * 0.36, -0.30, -0.545)); }
    P.add('nylon', sweep([V(-0.17, 0.52, 0.06), V(-0.15, 0.68, 0.08), V(0, 0.73, 0.09), V(0.15, 0.68, 0.08), V(0.17, 0.52, 0.06)], { n: 14, sec: bar(0.05, 0.022, 0.015), normal: V(0, 0, 1), color: 0x34343c })); const q = (x, y) => V(x, y, -0.532); P.add('cloth', stitches([q(-0.52, -0.075), q(0.52, -0.075)], () => V(0, 0, -1), { color: C.stitch, w: 0.013, dash: 0.045, gap: 0.04 }), stitches([V(-0.49, -0.82, -0.497), V(0.49, -0.82, -0.497)], () => V(0, 0, -1), { color: C.stitch, w: 0.013, dash: 0.045, gap: 0.04 }));
    o.pack = P.done(ao('pack', ['torso', 'armU', 'armU2', 'armD', 'armD2'], { reach: 0.45, k: 0.6 })); }

  // ---- neck ----
  o.neck = { skin: put(tube(0.29, 0.33, 0.42, { color: C.skin, n: 16 }), 0, 0.05, 0.01) }; tone(o.neck.skin, (x, y) => mix(0.45, 0.8, smooth(-0.1, 0.2, y)));

  // ---- arm (left; the right one is its mirror) ----
  { const P = new Part(), up = sleeveTop({ color: C.jacket });
    P.add('nylon', up, elbowFill(C.jacket)); P.add('cloth', seam(up, [[-0.16, -0.05], [0.02, -0.12], [0.25, -0.155], [0.48, -0.12], [0.66, -0.05]], { color: C.stitch }), seam(up, [[-0.155, -0.10], [0.02, -0.17], [0.25, -0.205], [0.48, -0.17], [0.655, -0.10]], { color: C.stitch }));
    o.shoulder = P.done(ao('shoulder', ['torso', 'head', 'armD'], { reach: 0.5, k: 0.8, min: 0.42 })); }
  { const P = new Part(), R = (y, w, d, r = 0.20, x = 0.045, z = 0) => ({ y, w, d, r, x, z }), lo = sleeveEnd({ color: C.jacket }); P.add('nylon', lo);
    // the hoodie sleeve folded back over the jacket: two layers
    const cuff = (y0, y1, w, d, tilt, c, open) => { const B = bevel([{ ...R(y0, w, d), rz: tilt }, { ...R((y0 + y1) / 2, w + 0.02, d + 0.02), rz: tilt }, { ...R(y1, w, d), rz: tilt }], { start: 0.04, end: 0.04, n: 3 }), g = loft(open ? [...B, ...wristEnd(B[B.length - 1])] : B, { cs: 5, ss: 9, color: c, disp: both(lumps(0.008, 1.3, 2), folds([{ a: [-0.16, y0 - 0.02], b: [0.02, y1 + 0.02], w: 0.05, h: 0.016 }, { a: [0.30, y0 - 0.02], b: [0.42, y1 + 0.02], w: 0.05, h: 0.016 }])), capColor: 0x17161c }); shade(g, light); return open ? wristShade(g, w, d) : g; }; P.add('cloth', cuff(-0.545, -0.700, 1.055, 1.085, 0.02, 0xcbc8d5), cuff(-0.690, -0.860, 1.105, 1.135, -0.015, C.hoodie, true));
    o.elbow = P.done(ao('elbow', ['torso', 'legU'], { reach: 0.42, k: 0.7, min: 0.45 })); }
  o.hand = { skin: fist({ skin: C.skin, side: 1 }).clone().translate(0.045, 0, 0) };

  // ---- hips: seat of the trousers, belt ----
  { const P = new Part(), R = (y, w, d, r = 0.22) => ({ y, w, d, r }), seat = trouserSeat({ color: C.pants }); P.add('cloth', seat, ...hipFill(C.pants)); const belt = loft(bevel([R(-0.215, 1.965, 1.07), R(-0.135, 1.965, 1.07)], { start: 0.02, end: 0.02, n: 2 }), { cs: 4, ss: 6, color: 0x17171b }); shade(belt, dark); P.add('nylon', belt); P.add('metal', put(rbox(0.24, 0.16, 0.05, 0.03, { color: C.silver }), 0, -0.175, 0.555)); P.add('nylon', put(rbox(0.15, 0.085, 0.055, 0.015, { seg: 1, color: 0x101014 }), 0, -0.175, 0.558)); for (const x of [-0.62, -0.32, 0.32, 0.62]) P.add('cloth', put(rbox(0.055, 0.15, 0.035, 0.012, { seg: 1, color: C.pants }), x, -0.175, 0.548));
    o.hips = P.done(ao('hips', ['armD', 'armD2'], { reach: 0.4, k: 0.6 })); }

  // ---- leg (left): wide cargo trousers ----
  { const P = new Part(), th = trouserTop({ color: C.pants }); P.add('cloth', th, ...legFill(C.pants), seam(th, [[0.25, 0.0], [0.25, -1.0]], { color: 0x5a5a66, w: 0.014 }));
    // cargo pocket with a flap, and the strap with its square buckle
    const pocket = put(rbox(0.13, 0.54, 0.60, 0.05, { seg: 3, color: C.pocket }), 0.540, -0.66, 0.02), flap = put(rbox(0.17, 0.18, 0.65, 0.04, { seg: 3, color: 0x36363e }), 0.548, -0.415, 0.02, 0, 0, 0.04); shade(pocket, dark); shade(flap, dark); P.add('cloth', pocket, flap, stitches([V(0.637, -0.485, -0.27), V(0.637, -0.485, 0.31)], () => V(1, 0, 0), { color: C.stitch, w: 0.013 }), stitches([V(0.608, -0.89, -0.22), V(0.608, -0.89, 0.26)], () => V(1, 0, 0), { color: C.stitch, w: 0.013 })); P.add('nylon', put(rbox(0.045, 0.44, 0.13, 0.015, { color: C.strap }), 0.640, -0.60, 0.02)); P.add('metal', put(rbox(0.05, 0.115, 0.19, 0.016, { color: C.silver }), 0.650, -0.60, 0.02)); P.add('nylon', put(rbox(0.055, 0.060, 0.12, 0.01, { seg: 1, color: 0x101014 }), 0.653, -0.60, 0.02));
    const web = put(rbox(0.15, 0.56, 0.035, 0.014, { color: C.strap }), 0.235, -0.50, 0.558, 0.01, 0, 0.05); P.add('nylon', web); for (const [w, h, x, y] of [[0.235, 0.034, 0, 0.082], [0.235, 0.034, 0, -0.082], [0.034, 0.198, 0.102, 0], [0.034, 0.198, -0.102, 0]]) P.add('metal', put(rbox(w, h, 0.045, 0.012, { color: C.silver }), 0.232 + x, -0.40 + y, 0.585));
    o.hip = P.done(ao('hip', ['legU2', 'legD', 'armD'], { reach: 0.4, k: 0.8, min: 0.42 })); }
  { const P = new Part(), R = (y, w, d, r = 0.20, x = 0.03, z = 0) => ({ y, w, d, r, x, z }), sh = trouserEnd({ color: C.pants }); P.add('cloth', sh, seam(sh, [[-0.499, -0.845], [-0.25, -0.845], [0, -0.845], [0.25, -0.845], [0.499, -0.845]], { color: 0x6a6a76, w: 0.014 }), seam(sh, [[0.25, -0.02], [0.25, -0.80]], { color: 0x5a5a66, w: 0.014 }));
    // knee strap with a silver buckle
    const ks = loft(bevel([R(-0.055, 1.045, 1.105, 0.21), R(-0.135, 1.045, 1.105, 0.21)], { start: 0.02, end: 0.02, n: 2 }), { cs: 5, ss: 6, color: C.strap }); shade(ks, dark); P.add('nylon', ks); P.add('metal', put(rbox(0.17, 0.15, 0.05, 0.02, { color: C.silver }), 0.24, -0.095, 0.572)); P.add('nylon', put(rbox(0.10, 0.075, 0.055, 0.01, { seg: 1, color: 0x101014 }), 0.24, -0.095, 0.575), put(rbox(0.075, 0.20, 0.03, 0.01, { seg: 1, color: C.strap }), 0.36, -0.20, 0.575, 0, 0, 0.12));
    o.knee = P.done(ao('knee', ['legD2', 'foot'], { reach: 0.4, k: 0.8, min: 0.42 })); }
  { const s = sneaker({ upper: C.shoeBlack, sole: C.shoeWhite, toe: C.shoeWhite, lace: 0xf6f6fa, trim: 0x55555f }); for (const k in s) { s[k].translate(0.045, 0, 0); occlude(s[k], near('legD', 'legD2'), { at: REST.foot, reach: 0.4, k: 0.75, min: 0.45, ground: 0 }); } o.foot = s; }

  // ---- hair ----
  { const h = messyHair({ color: C.hair, hi: C.hairHi }); o.hair = [merge(h.back), merge(h.front)]; o.fringe = h.fringe; }
  o.R = Object.fromEntries(['shoulder', 'elbow', 'hand', 'hip', 'knee', 'foot'].map((k) => [k, mirrored(o[k])])); return (SHAPES = o);
}

// ---------- the character ----------
export function createOhm({ watch = false } = {}) {
  const C = OHM_COLORS, S = shapes(), group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(); root.name = 'ohm';
  const hips = group(root, 0, HIP_Y, 0); meshes(S.hips, hips); const torso = group(hips, 0, 0, 0); meshes(S.torso, torso);
  const pack = group(torso, 0, 1.092, -0.855); pack.name = 'backpack'; meshes(S.pack, pack);

  // neck sits inside the hood so the head is attached to the body (no gap)
  const neck = group(torso, 0, TH - 0.02, 0); meshes(S.neck, neck);
  const head = group(neck, 0, 0.16, 0); head.scale.setScalar(HEAD_SCALE); const HS = 1.5;                       // head geometry size before HEAD_SCALE
  const face = createFace({ skin: C.skin }), skin = material('skin'), headMesh = new THREE.Mesh(headGeometry({ size: HS, skin: C.skin }), [skin, skin, skin, skin, face.material, skin]); headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = headMesh.userData.body = true; head.add(headMesh);
  // hair: back, front, then the nine locks of the fringe (always the last nine children).  Locks over the forehead cast no shadow, so the face stays clear.
  const hair = new THREE.Group(); hair.userData.body = true; head.add(hair); [...S.hair, ...S.fringe].forEach((g, i) => { const m = new THREE.Mesh(g, material('hair')); m.userData.body = true; m.castShadow = i === 0; m.receiveShadow = true; hair.add(m); });

  // arms and legs: L = the character's left (+x)
  const arm = (side) => { const P = side > 0 ? S : S.R, shoulder = group(torso, side * SX, SY, 0); meshes(P.shoulder, shoulder); const elbow = group(shoulder, 0, -0.95, 0); meshes(P.elbow, elbow); const hand = group(elbow, 0, -0.9, 0); meshes(P.hand, hand); return { shoulder, elbow, hand }; };
  const leg = (side) => { const P = side > 0 ? S : S.R, hip = group(hips, side * 0.5, 0.05, 0); meshes(P.hip, hip); const knee = group(hip, 0, -1.08, 0); meshes(P.knee, knee); const foot = group(knee, 0, -0.98, 0); meshes(P.foot, foot); return { hip, knee, foot }; };
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);

  // ---- optional watch (story-dependent) ----
  if (watch) {
    const w = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: C.watchBody, metalness: 0.8, roughness: 0.35, envMap: material('metal').envMap, envMapIntensity: 1 }), body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.13, 28), steel), glow = new THREE.Mesh(new THREE.CircleGeometry(0.215, 28), new THREE.MeshStandardMaterial({ color: 0x0a1030, emissive: C.watchGlow, emissiveIntensity: 2.5 }));
    body.rotation.z = PI / 2; body.position.x = 0.105; glow.rotation.y = PI / 2; glow.position.x = 0.172; const band = new THREE.Mesh(loft(bevel([{ y: -0.10, w: 1.165, d: 1.195, r: 0.21, x: -0.455 }, { y: 0.10, w: 1.165, d: 1.195, r: 0.21, x: -0.455 }], { start: 0.03, end: 0.03, n: 2 }), { cs: 5, ss: 5, color: C.strap }), material('nylon')); for (const m of [body, band]) m.castShadow = m.receiveShadow = true;
    body.name = 'watchCase'; glow.name = 'watchDial'; w.add(body, glow, band); w.position.set(0.5, -0.6, 0); armL.elbow.add(w); const light = new THREE.PointLight(C.watchGlow, 0.8, 2.5); light.position.x = 0.45; w.add(light);
  }

  // ---- expression + pose API ----
  const setExpression = (expr = 'serious', blink = false) => face.set(EXPRESSIONS.includes(expr) ? expr : 'serious', blink); setExpression('serious');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  // pose: { jointName: [x, y, z] } — missing joints reset to 0
  const hands = { L: armL.hand, R: armR.hand }, poseH = poseHands(hands, C.skin);                                  // openR, pointR ... in a pose
  function setPose(pose = {}) { for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); } hips.position.y = HIP_Y + (pose.hipsY || 0); poseH(pose); }

  // face: createFace() from bodykit.js; a character "built from Ohm" (his older self, a double) recolours eyes and brows with face.style({ iris, brow, ... })
  return { root, joints, setPose, setExpression, expressions: EXPRESSIONS, hasWatch: !!watch, height: 5.7, face, hands };
}
