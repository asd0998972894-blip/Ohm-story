// RED (เรด): Ohm's recurring rival for the "spin battle" series.
// Same blocky build and the SAME rig/joint names as Ohm (lib/ohm.js), so every pose in actions.js works on him.
// Sculpted with the same tools as Ohm (lib/sculpt.js, lib/bodykit.js): cloth folds, ribbed knit, hands with fingers, head joined to the body (his own head size, not Ohm's small one).
// Two looks (same face, build and rig):
//  'white' (DEFAULT from EP2 on, locked in formats/spin_battle/characters/red/red_character_bible.md): Ohm's opposite pole.
//     Ohm is black, Red is white: silver-white spiky hair with red tips, RED headband, white bomber with red stripes,
//     charcoal tee, white cargo pants, red-and-white high-tops, amber eyes, cheek scar.
//  'ep1': the first look (black hair, red bomber, white headband, dark jeans), kept so EP1 can be rendered again.
import * as THREE from 'three';
import { V, PI, mix, smooth, loft, shell, sweep, bevel, splineRings, folds, lumps, both, rbox, chip, put, bar, tube, ringGeo, stitches, seam, piping, onSurface, shade, tone, occlude, merge, material, Part, mirrored, meshes, paint, grid } from './sculpt.js';
import { EXPRESSIONS as BASE, LOOK, createFace, headGeometry, spikyHair, fist, poseHands, sneaker, sleeveTop, sleeveEnd, elbowFill, trouserSeat, trouserTop, trouserEnd, legFill, hipFill, knit } from './bodykit.js';

export const RED_STYLES = {
  ep1: {
    skin: 0xe9b48c, hair: 0x1c1715, hairHi: 0x4a3a36, hairTip: 0xc8262a, jacket: 0xb3202a, jacketDark: 0x7a141b, stripe: 0xf2f2f2,
    tee: 0x18181b, pants: 0x2a3142, shoe: 0xc8262a, sole: 0xf4f4f4, band: 0xf4f4f4, metal: 0xc9ccd4, seam: 0xe0868a, dark: true,
  },
  white: {
    skin: 0xe9b48c, hair: 0xe4e6ec, hairHi: 0xffffff, hairTip: 0xd0222a, jacket: 0xeeeff2, jacketDark: 0xb9bcc6, stripe: 0xc8262a,
    tee: 0x26262c, pants: 0xdcdee4, shoe: 0xc8262a, sole: 0xf4f4f4, band: 0xc8262a, metal: 0xc9ccd4, seam: 0xa9acb8, dark: false,
  },
};
export const RED_COLORS = RED_STYLES.white;
const EXPRESSIONS = [...BASE, 'smirk'];

const TH = 2.1, HIP_Y = 2.45, SX = 1.52, SY = TH - 0.15, HEAD_SCALE = 1;
const REST = { torso: [0, HIP_Y, 0], shoulder: [SX, HIP_Y + SY, 0], elbow: [SX, HIP_Y + SY - 0.95, 0], hips: [0, HIP_Y, 0], hip: [0.5, HIP_Y + 0.05, 0], knee: [0.5, HIP_Y - 1.03, 0], foot: [0.5, HIP_Y - 2.01, 0] };
const B = { torso: [0, 3.50, 0, 0.98, 1.0, 0.50, 0.18], head: [0, 5.42, 0, 0.75, 0.73, 0.75, 0.25], armU: [1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD: [1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15], armU2: [-1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD2: [-1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15], legU2: [-0.53, 1.95, 0, 0.42, 0.5, 0.44, 0.15], legD: [0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15], legD2: [-0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15], foot: [0.55, 0.22, 0.13, 0.44, 0.18, 0.6, 0.15] };

const SHAPES = {};
function shapes(style) {
  if (SHAPES[style]) return SHAPES[style]; const C = RED_STYLES[style], o = {}, body = C.dark ? LOOK.dark : LOOK.light, legs = C.dark ? LOOK.dark : LOOK.light, soft = { edge: 0.10, crease: 0.5, L: 0.1 };
  const ao = (at, names, opt = {}) => (g) => occlude(g, names.map((n) => B[n]), { at: REST[at], ...opt }), R = (y, w, d, r = 0.2, z = 0) => ({ y, w, d, r, x: 0, z });

  // ---- torso: tee, open bomber, knitted hem and collar, bolt on the back ----
  { const P = new Part(), tee = loft(splineRings([R(-0.135, 1.96, 1.04), R(0.10, 1.95, 1.03), R(0.6, 1.88, 0.98), R(1.2, 1.88, 0.99), R(1.7, 1.84, 0.95), R(2.04, 1.44, 0.72)], 22), { cs: 4, ss: 14, color: C.tee, disp: both(lumps(0.012, 1, 2), folds([{ a: [-0.09, 1.42], b: [0.03, 1.12], w: 0.10, h: 0.030 }, { a: [0.10, 1.00], b: [-0.02, 0.76], w: 0.10, h: 0.028 }, { a: [-0.10, 0.50], b: [0.04, 0.36], w: 0.09, h: 0.026 }])) }); shade(tee, LOOK.dark); P.add('cloth', tee, put(ringGeo(0.40, 0.080, { color: C.tee, n: 22, m: 8 }), 0, 2.06, 0.02, PI / 2));
    const gap = (q) => 0.345 + 0.05 * smooth(0.9, 0.1, q.y) + 0.12 * smooth(1.45, 2.02, q.y), jf = [{ a: [0.17, 1.42], b: [0.03, 1.10], w: 0.11, h: 0.045 }, { a: [0.34, 0.98], b: [0.12, 0.74], w: 0.11, h: 0.045 }, { a: [0.27, 0.62], b: [0.03, 0.42], w: 0.10, h: 0.050 }, { a: [0.42, 0.46], b: [0.20, 0.32], w: 0.09, h: 0.045 }];
    const jacket = shell(splineRings([R(0.17, 2.06, 1.14), R(0.34, 2.20, 1.26, 0.27), R(0.78, 2.16, 1.22, 0.26), R(1.30, 2.13, 1.19, 0.25), R(1.72, 2.10, 1.15, 0.25), R(1.93, 2.04, 1.08, 0.27), R(2.05, 1.86, 0.94, 0.29), R(2.11, 1.52, 0.72, 0.29)], 26), { cs: 6, ss: 12, gap, t: 0.075, color: C.jacket, disp: both(lumps(0.015, 1, 5), folds([...jf, ...jf.map((f) => ({ ...f, a: [-f.a[0], f.a[1]], b: [-f.b[0], f.b[1]] }))])) }); shade(jacket, body); P.add('nylon', jacket);
    // knitted hem, open at the front
    const hem = shell([R(-0.045, 2.03, 1.11), R(-0.015, 2.09, 1.17), R(0.17, 2.10, 1.18), R(0.205, 2.05, 1.13)], { cs: 6, ss: 16, gap: () => 0.39, t: 0.08, color: C.jacketDark }), hn = hem.userData.rows[0].length + 6; tone(hem, (x, y, z, nx, ny, nz, i) => ((i % hn) % 2 ? 0.70 : 1)); P.add('cloth', hem);
    // zip tape and teeth on both edges, slanted pockets, sewn lines
    for (const s of [1, -1]) { P.add('cloth', piping(jacket, [[s * 0.007, 0.20], [s * 0.007, 1.98]], { r: 0.042, color: C.stripe, n: 6, lift: -0.004 })); for (let y = 0.06; y < 1.74; y += 0.062) { const q = onSurface(jacket, s * 0.0015, Math.max(0.2, y)); P.add('metal', put(chip(0.034, 0.038, 0.040, { color: C.metal }), q.p.x - s * 0.030, y, q.p.z - 0.020)); } const w = [[s * 0.088, 0.98], [s * 0.150, 0.50]]; P.add('nylon', piping(jacket, w, { r: 0.028, color: C.stripe, lift: 0.004 })); P.add('cloth', seam(jacket, w.map(([u, y]) => [u + s * 0.018, y]), { color: C.seam }), seam(jacket, w.map(([u, y]) => [u - s * 0.018, y]), { color: C.seam })); }
    P.add('cloth', seam(jacket, [[0.27, 0.30], [0.27, 1.55]], { color: C.seam, w: 0.013 }), seam(jacket, [[-0.27, 0.30], [-0.27, 1.55]], { color: C.seam, w: 0.013 }));
    // standing knitted collar
    const half = [[0.30, 1.90, 0.60], [0.50, 2.02, 0.52], [0.70, 2.12, 0.24], [0.74, 2.17, -0.10], [0.60, 2.20, -0.42], [0.30, 2.21, -0.56]], path = [...half.map((p) => V(...p)), V(0, 2.215, -0.60), ...half.map(([x, y, z]) => V(-x, y, z)).reverse()], out = (p) => V(p.x * 0.9, 0.10, p.z).normalize(), col = sweep(path, { n: 72, sec: bar(0.150, 0.075, 0.06, 3), normal: out, color: C.jacketDark, size: (s) => { const k = smooth(1, 0.8, Math.abs(s * 2 - 1)); return [mix(0.55, 1, k), mix(0.7, 1, k)]; } }); { const c = bar(0.15, 0.075, 0.06, 3).length; tone(col, (x, y, z, nx, ny, nz, i) => (i < 73 * c && Math.floor(i / c) % 2 ? 0.72 : 1)); } P.add('cloth', col);
    // a red bolt across the back
    const pts = [[0.44, 0.62], [-0.02, 0.10], [0.17, 0.06], [-0.46, -0.60], [-0.12, -0.02], [-0.30, 0.02], [0.02, 0.62]], S2 = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), bolt = new THREE.ExtrudeGeometry(S2, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 }); bolt.deleteAttribute('uv'); const bn = bolt.attributes.position.count; bolt.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bn * 2), 2)); bolt.setIndex([...Array(bn).keys()]); P.add('nylon', put(paint(bolt, C.stripe), 0, 1.28, -0.575, 0, PI, 0));
    P.add('skin', tone(put(tube(0.29, 0.33, 0.50, { color: C.skin, n: 16 }), 0, 2.14, 0.0), (x, y) => mix(0.45, 0.85, smooth(1.95, 2.3, y))));
    o.torso = P.done(ao('torso', ['armU', 'armU2', 'armD', 'armD2', 'head'], { reach: 0.6, k: C.dark ? 0.75 : 0.62, min: 0.45 })); }

  // ---- arm ----
  { const P = new Part(), up = sleeveTop({ color: C.jacket, look: body }); P.add('nylon', up, elbowFill(C.jacket)); for (const [a, b] of [[-0.165, -0.265], [-0.335, -0.435]]) P.add('cloth', up.userData.slice(a, b, { color: C.stripe, lift: 0.012 })); P.add('cloth', seam(up, [[-0.16, -0.035], [0.02, -0.075], [0.25, -0.10], [0.48, -0.075], [0.66, -0.035]], { color: C.seam })); o.shoulder = P.done(ao('shoulder', ['torso', 'head', 'armD'], { reach: 0.5, k: C.dark ? 0.8 : 0.65, min: 0.45 })); }
  { const P = new Part(), lo = sleeveEnd({ color: C.jacket, look: body }), r = (y, w, d) => ({ y, w, d, r: 0.2, x: 0.045, z: 0 }); P.add('nylon', lo); P.add('cloth', knit([r(-0.535, 0.98, 1.01), r(-0.68, 0.96, 0.99), r(-0.83, 0.97, 1.0)], { color: C.jacketDark, capColor: 0x101014, open: true })); o.elbow = P.done(ao('elbow', ['torso'], { reach: 0.42, k: 0.6, min: 0.5 })); }
  o.hand = { skin: fist({ skin: C.skin, side: 1 }).clone().translate(0.045, 0, 0) };

  // ---- hips and legs: cargo trousers ----
  { const P = new Part(), seat = trouserSeat({ color: C.pants, look: legs }); P.add('cloth', seat, ...hipFill(C.pants)); const belt = loft(bevel([R(-0.215, 1.965, 1.07, 0.22), R(-0.135, 1.965, 1.07, 0.22)], { start: 0.02, end: 0.02, n: 2 }), { cs: 4, ss: 6, color: C.tee }); shade(belt, LOOK.dark); P.add('nylon', belt); P.add('metal', put(rbox(0.24, 0.16, 0.05, 0.03, { color: C.metal }), 0, -0.175, 0.555)); P.add('nylon', put(rbox(0.15, 0.085, 0.055, 0.015, { seg: 1, color: C.tee }), 0, -0.175, 0.558)); o.hips = P.done(ao('hips', ['armD', 'armD2'], { reach: 0.4, k: 0.5 })); }
  const pk = (C.dark ? new THREE.Color(C.pants).multiplyScalar(1.15) : new THREE.Color(C.pants).multiplyScalar(0.94)).getHex();
  { const P = new Part(), th = trouserTop({ color: C.pants, look: legs }); P.add('cloth', th, ...legFill(C.pants), seam(th, [[0.25, 0.0], [0.25, -1.0]], { color: C.seam, w: 0.013 }), seam(th, [[0.06, 0.02], [0.13, -0.10], [0.20, -0.22]], { color: C.seam, w: 0.013 }));
    const pocket = put(rbox(0.12, 0.54, 0.60, 0.05, { seg: 3, color: pk }), 0.540, -0.66, 0.02), flap = put(rbox(0.16, 0.18, 0.65, 0.04, { seg: 3, color: C.pants }), 0.548, -0.415, 0.02, 0, 0, 0.04); shade(pocket, soft); shade(flap, soft); P.add('cloth', pocket, flap, stitches([V(0.632, -0.485, -0.27), V(0.632, -0.485, 0.31)], () => V(1, 0, 0), { color: C.seam, w: 0.013 }), stitches([V(0.603, -0.89, -0.22), V(0.603, -0.89, 0.26)], () => V(1, 0, 0), { color: C.seam, w: 0.013 })); P.add('metal', put(rbox(0.035, 0.075, 0.075, 0.016, { color: C.metal }), 0.640, -0.42, 0.02));
    o.hip = P.done(ao('hip', ['legU2', 'legD', 'armD'], { reach: 0.4, k: C.dark ? 0.8 : 0.65, min: 0.45 })); }
  { const P = new Part(), sh = trouserEnd({ color: C.pants, look: legs }); P.add('cloth', sh, seam(sh, [[-0.499, -0.845], [-0.25, -0.845], [0, -0.845], [0.25, -0.845], [0.499, -0.845]], { color: C.seam, w: 0.013 }), seam(sh, [[0.25, -0.02], [0.25, -0.80]], { color: C.seam, w: 0.013 })); o.knee = P.done(ao('knee', ['legD2', 'foot'], { reach: 0.4, k: C.dark ? 0.8 : 0.65, min: 0.45 })); }
  { const s = sneaker({ upper: C.shoe, sole: C.sole, toe: 0xd8353a, lace: 0xffffff, trim: C.sole }); shade(s.cloth, soft); for (const k in s) { s[k].translate(0.045, 0, 0); occlude(s[k], [B.legD, B.legD2], { at: REST.foot, reach: 0.4, k: 0.7, min: 0.5, ground: 0 }); } o.foot = s; }

  // ---- head: spikes, headband with two tails ----
  { const P = new Part(); P.add('hair', spikyHair({ color: C.hair, hi: C.hairHi, tip: C.hairTip })); const h = (y, w) => ({ y, w, d: w + 0.03, r: 0.36, x: 0, z: -0.015, rx: 0.03 }), band = loft(bevel([h(1.155, 1.66), h(1.24, 1.69), h(1.33, 1.67)], { start: 0.03, end: 0.03, n: 3 }), { cs: 6, ss: 10, color: C.band, disp: folds([{ a: [-0.20, 1.19], b: [0.16, 1.25], w: 0.035, h: 0.016 }, { a: [0.22, 1.28], b: [0.46, 1.20], w: 0.035, h: 0.018 }, { a: [-0.44, 1.28], b: [-0.26, 1.20], w: 0.035, h: 0.018 }]) }); shade(band, { edge: 0.12, crease: 0.6, L: 0.06 }); P.add('cloth', band, put(rbox(0.30, 0.25, 0.17, 0.07, { seg: 3, color: C.band }), 0, 1.25, -0.93, 0.1, 0, 0.12));
    for (const [s, l] of [[-1, 1.0], [1, 0.80]]) { const tl = sweep([V(s * 0.02, 1.24, -0.96), V(s * 0.13, 1.10, -1.10), V(s * 0.24, 1.10 - 0.42 * l, -1.17), V(s * 0.24, 1.10 - 0.78 * l, -1.08), V(s * 0.33, 1.10 - 1.12 * l, -1.18)], { n: 22, sec: bar(0.105, 0.018, 0.014, 2), normal: [V(0, 0.4, -1), V(s * 0.15, 0.5, -1), V(s * 0.25, 0.1, -1), V(s * -0.1, -0.2, -1), V(s * 0.2, 0.2, -1)], size: (q) => [mix(0.8, 1.15, smooth(0, 0.5, q)), 1], color: C.band }); shade(tl, { edge: 0.12, crease: 0.55, L: 0.08 }); P.add('cloth', tl); }
    o.head = P.done(); }
  o.R = Object.fromEntries(['shoulder', 'elbow', 'hand', 'hip', 'knee', 'foot'].map((k) => [k, mirrored(o[k])])); return (SHAPES[style] = o);
}

export function createRival({ style = 'white' } = {}) {
  if (!RED_STYLES[style]) style = 'white'; const C = RED_STYLES[style], S = shapes(style), group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(); root.name = 'red';
  const hips = group(root, 0, HIP_Y, 0); meshes(S.hips, hips); const torso = group(hips, 0, 0, 0); meshes(S.torso, torso);
  const neck = group(torso, 0, TH - 0.02, 0), head = group(neck, 0, 0.16, 0); head.scale.setScalar(HEAD_SCALE); const HS = 1.5;
  // amber eyes, narrower and sharper than Ohm's, and the small scar on his left cheek (the mark that tells him apart at a glance)
  const scar = (g) => { g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(150,66,50,0.9)'; g.lineWidth = 0.013; g.beginPath(); g.moveTo(0.755, 0.672); g.lineTo(0.822, 0.752); g.stroke(); g.lineWidth = 0.008; for (const [x, y] of [[0.772, 0.706], [0.796, 0.734]]) { g.beginPath(); g.moveTo(x - 0.004, y + 0.012); g.lineTo(x + 0.020, y - 0.012); g.stroke(); } g.restore(); };
  const face = createFace({ skin: C.skin, iris: '#f0a020', irisDark: '#a85a0a', pupil: '#1a0c04', brow: '#17100e', line: '#160c0a', ew: 1.06, eh: 0.90, lid: 0.07, tilt: 0.05, mouths: { angry: 'grit' }, mark: scar });
  const skin = material('skin'), headMesh = new THREE.Mesh(headGeometry({ size: HS, skin: C.skin, hairShadow: 0.9 }), [skin, skin, skin, skin, face.material, skin]); headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = headMesh.userData.body = true; head.add(headMesh); meshes(S.head, head);
  const arm = (side) => { const P = side > 0 ? S : S.R, shoulder = group(torso, side * SX, SY, 0); meshes(P.shoulder, shoulder); const elbow = group(shoulder, 0, -0.95, 0); meshes(P.elbow, elbow); const hand = group(elbow, 0, -0.9, 0); meshes(P.hand, hand); return { shoulder, elbow, hand }; };
  const leg = (side) => { const P = side > 0 ? S : S.R, hip = group(hips, side * 0.5, 0.05, 0); meshes(P.hip, hip); const knee = group(hip, 0, -1.08, 0); meshes(P.knee, knee); const foot = group(knee, 0, -0.98, 0); meshes(P.foot, foot); return { hip, knee, foot }; };
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);
  const setExpression = (expr = 'smirk', blink = false) => face.set(EXPRESSIONS.includes(expr) ? expr : 'serious', blink); setExpression('smirk');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  const hands = { L: armL.hand, R: armR.hand }, poseH = poseHands(hands, C.skin);                                  // openR, pointR ... in a pose
  function setPose(pose = {}) { for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); } hips.position.y = HIP_Y + (pose.hipsY || 0); poseH(pose); }
  return { root, joints, hands, setPose, setExpression, expressions: EXPRESSIONS, height: 6.2, name: 'red', style, face };
}
