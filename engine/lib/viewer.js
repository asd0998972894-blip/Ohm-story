// VIEWER (คนดู): the challenger template for "follow and I'll put you in" episodes. Red fights the viewers.
// Polarity: Ohm = black, Red = white, Viewer = Red's opposite: dark graphite hoodie with the HOOD UP and one neon
// accent colour (the viewer's own colour). Same blocky build and the SAME rig/joint names as Ohm, so every pose works.
// Sculpted with the same tools as Ohm (lib/sculpt.js, lib/bodykit.js); the shapes are built once and shared, only the materials carry a viewer's own colours.
// Per-viewer options: name (floating @tag), accent colour, skin, hair (fringe under the hood), eye colour.
// Locked look: formats/spin_battle/characters/viewer/viewer_character_bible.md
import * as THREE from 'three';
import { V, PI, mix, smooth, loft, sweep, patch, bevel, splineRings, folds, lumps, both, circle, rbox, put, tube, seam, onSurface, shade, tone, occlude, invert, lock, merge, grid, material, SculptMaterial, Part, mirrored, meshes } from './sculpt.js';
import { EXPRESSIONS as BASE, LOOK, createFace, headGeometry, fist, poseHands, sneaker, sleeveTop, sleeveEnd, elbowFill, trouserSeat, trouserTop, trouserEnd, legFill, hipFill, knit, decal } from './bodykit.js';

export const VIEWER_ACCENTS = { cyan: 0x22d3ff, green: 0x39ff88, purple: 0xa060ff, pink: 0xff4fa3, yellow: 0xffd23a, orange: 0xff8a2a };
export const VIEWER_SKINS = { light: 0xf1c7a5, medium: 0xe0a47e, tan: 0xc98a5e, dark: 0x8d5a3b };
export const VIEWER_BASE = { hoodie: 0x1d2130, hoodieDark: 0x141722, pocket: 0x171a26, pants: 0x262a36, shoe: 0x17171b, eye: 0x4a2c16 };
const hex = (c) => '#' + new THREE.Color(c).getHexString(), EXPRESSIONS = [...BASE, 'smirk'];

function playEmblem(accent) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.lineWidth = 36; g.strokeStyle = hex(accent); g.beginPath(); g.arc(256, 256, 200, 0, PI * 2); g.stroke();
  g.fillStyle = g.strokeStyle; g.lineJoin = 'round'; g.lineWidth = 26; g.beginPath(); g.moveTo(208, 168); g.lineTo(350, 256); g.lineTo(208, 344); g.closePath(); g.fill(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function nameTag(name, accent) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const font = 'bold 72px "Loma", "Noto Color Emoji", sans-serif'; g.font = font;
  const w = Math.ceil(g.measureText(name).width) + 80; c.width = w; c.height = 120;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(10,12,20,0.85)'; const r = 50; g.beginPath(); g.roundRect(4, 4, w - 8, 112, r); g.fill();
  g.lineWidth = 8; g.strokeStyle = hex(accent); g.stroke();
  g.fillStyle = '#fff'; g.fillText(name, w / 2, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  sp.scale.set((w / 120) * 0.9, 0.9, 1); sp.renderOrder = 5; return sp;
}

const TH = 2.1, HIP_Y = 2.45, SX = 1.52, SY = TH - 0.15, HEAD_SCALE = 1;
const REST = { torso: [0, HIP_Y, 0], shoulder: [SX, HIP_Y + SY, 0], elbow: [SX, HIP_Y + SY - 0.95, 0], hips: [0, HIP_Y, 0], hip: [0.5, HIP_Y + 0.05, 0], knee: [0.5, HIP_Y - 1.03, 0], foot: [0.5, HIP_Y - 2.01, 0] };
const B = { torso: [0, 3.50, 0, 0.98, 1.0, 0.50, 0.18], hood: [0, 5.50, -0.02, 0.95, 0.96, 0.92, 0.36], armU: [1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD: [1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15], armU2: [-1.57, 3.96, 0, 0.45, 0.46, 0.45, 0.15], armD2: [-1.57, 3.05, 0, 0.45, 0.42, 0.45, 0.15], legU2: [-0.53, 1.95, 0, 0.42, 0.5, 0.44, 0.15], legD: [0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15], legD2: [-0.56, 0.98, 0, 0.45, 0.42, 0.46, 0.15] };

// Kinds "accent", "glow", "tint" (skin) and "strand" (hair) are painted white here and coloured by each viewer's own materials.
let SHAPES = null;
function shapes() {
  if (SHAPES) return SHAPES; const C = VIEWER_BASE, o = {}, { dark } = LOOK, W = 0xffffff, stitch = 0x6b7390;
  const ao = (at, names, opt = {}) => (g, k) => (k === 'accent' || k === 'glow' ? g : occlude(g, names.map((n) => B[n]), { at: REST[at], ...opt })), R = (y, w, d, r = 0.2, z = 0) => ({ y, w, d, r, x: 0, z });
  const strip = (g, u0, w, y0, y1, lift = 0.012) => { const P = []; for (let j = 0; j <= 22; j++) { const r = []; for (let i = 0; i <= 4; i++) { const s = onSurface(g, u0 + (i / 4 - 0.5) * w / 3.6, mix(y0, y1, j / 22), i === 0 || i === 4 ? -0.01 : lift); r.push([s.p.x, s.p.y, s.p.z]); } P.push(r); } return grid(P, { flip: y1 < y0 }); };

  // ---- torso: hoodie, pocket, drawstrings, collar of the raised hood ----
  { const P = new Part(), f = [{ a: [0.20, 1.36], b: [0.05, 1.02], w: 0.11, h: 0.040 }, { a: [0.36, 0.98], b: [0.14, 0.72], w: 0.11, h: 0.045 }, { a: [0.27, 0.56], b: [0.12, 0.34], w: 0.10, h: 0.050 }, { a: [0.44, 0.46], b: [0.22, 0.30], w: 0.09, h: 0.045 }];
    const body = loft(splineRings([R(0.12, 2.02, 1.10), R(0.30, 2.16, 1.21, 0.25), R(0.75, 2.10, 1.17, 0.24), R(1.30, 2.10, 1.16, 0.24), R(1.72, 2.08, 1.12, 0.24), R(1.93, 2.02, 1.06, 0.26), R(2.05, 1.84, 0.93, 0.28), R(2.11, 1.50, 0.72, 0.28)], 26), { cs: 6, ss: 14, color: C.hoodie, disp: both(lumps(0.013, 1, 5), folds([...f, ...f.map((q) => ({ ...q, a: [-q.a[0], q.a[1]], b: [-q.b[0], q.b[1]] }))])) }); shade(body, dark); P.add('cloth', body, knit([R(-0.10, 2.03, 1.11), R(0.02, 2.05, 1.13), R(0.14, 2.04, 1.12)], { cs: 6, ss: 18, color: C.hoodieDark }));
    const pocket = patch((u, v) => { const s = onSurface(body, (u - 0.5) * mix(1.40, 0.92, smooth(0.30, 1, v)) / 5.7, mix(0.24, 0.88, v), 0.062); return [s.p.x, s.p.y, s.p.z]; }, { nu: 14, nv: 10, t: 0.05, color: C.pocket }); shade(pocket, dark); P.add('cloth', pocket); const pk = (u, v) => [(u - 0.5) * mix(1.40, 0.92, smooth(0.30, 1, v)) / 5.7, mix(0.24, 0.88, v)]; P.add('cloth', seam(body, [pk(0.05, 0.42), pk(0.09, 0.62), pk(0.10, 0.93)], { color: stitch, lift: 0.070, w: 0.013 }), seam(body, [pk(0.95, 0.42), pk(0.91, 0.62), pk(0.90, 0.93)], { color: stitch, lift: 0.070, w: 0.013 }), seam(body, [pk(0.10, 0.93), pk(0.90, 0.93)], { color: stitch, lift: 0.070, w: 0.013 }));
    // collar: two soft rolls the raised hood grows out of
    const loop = (w, d, y, z, h) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2; return V(Math.sin(a) * w * (1 - 0.06 * Math.cos(2 * a)), y + h * Math.cos(a) + 0.018 * Math.sin(a * 5), z + Math.cos(a) * d); });
    for (const [w, d, y, z, h, a, b, k] of [[0.76, 0.53, 2.10, 0.02, -0.075, 0.16, 0.15, 1], [0.66, 0.50, 2.27, 0.0, -0.075, 0.13, 0.14, 0.92]]) { const g = sweep(loop(w, d, y, z, h), { n: 48, closed: true, sec: circle(10, a, b), normal: (p) => V(p.x, 0, p.z).normalize(), color: C.hoodie }); shade(g, dark); P.add('cloth', tone(g, () => k)); }
    P.add('tint', tone(put(tube(0.29, 0.33, 0.46, { color: W, n: 14 }), 0, 2.16, 0.0), () => 0.5));
    for (const s of [1, -1]) { P.add('accent', sweep([V(s * 0.20, 2.02, 0.660), V(s * 0.250, 1.92, 0.690), V(s * 0.300, 1.78, 0.655), V(s * 0.335, 1.66, 0.632)], { n: 12, sec: circle(7, 0.028, 0.028), color: W }), put(tube(0.034, 0.040, 0.12, { color: W, n: 9 }), s * 0.340, 1.605, 0.630)); }
    o.torso = P.done(ao('torso', ['armU', 'armU2', 'armD', 'armD2', 'hood'], { reach: 0.6, k: 0.7, min: 0.45 })); o.logo = decal(body, 0, 1.20, 0.56, 0.56, { lift: 0.016 }); o.logoBack = decal(body, 0.5, 1.12, 1.06, 1.06, { lift: 0.016, nu: 12, nv: 12 }); }

  // ---- arm ----
  { const P = new Part(), up = sleeveTop({ color: C.hoodie }); P.add('cloth', up, elbowFill(C.hoodie), seam(up, [[-0.16, -0.05], [0.02, -0.12], [0.25, -0.155], [0.48, -0.12], [0.66, -0.05]], { color: stitch, w: 0.013 })); o.shoulder = P.done(ao('shoulder', ['torso', 'hood', 'armD'], { reach: 0.5, k: 0.75, min: 0.45 })); }
  { const P = new Part(), lo = sleeveEnd({ color: C.hoodie }), r = (y, w, d) => ({ y, w, d, r: 0.2, x: 0.045, z: 0 }); P.add('cloth', lo, knit([r(-0.60, 0.97, 1.0), r(-0.72, 0.95, 0.98), r(-0.84, 0.96, 0.99)], { color: C.hoodieDark, capColor: 0x08080d, open: true })); P.add('accent', loft(bevel([r(-0.535, 1.035, 1.065), r(-0.60, 1.03, 1.06)], { start: 0.018, end: 0.018, n: 2 }), { cs: 5, ss: 8, color: W })); o.elbow = P.done(ao('elbow', ['torso'], { reach: 0.42, k: 0.65, min: 0.5 })); }
  o.hand = { tint: fist({ skin: W, side: 1 }).clone().translate(0.045, 0, 0) };

  // ---- joggers ----
  { const P = new Part(); P.add('cloth', trouserSeat({ color: C.pants }), ...hipFill(C.pants), knit([R(-0.22, 1.97, 1.07, 0.22), R(-0.13, 1.97, 1.07, 0.22)], { cs: 4, ss: 14, start: 0.02, end: 0.02, color: C.hoodieDark })); o.hips = P.done(ao('hips', ['armD', 'armD2'], { reach: 0.4, k: 0.55 })); }
  { const P = new Part(), th = trouserTop({ color: C.pants }); P.add('cloth', th, ...legFill(C.pants)); P.add('accent', strip(th, 0.25, 0.20, 0.03, -1.06)); o.hip = P.done(ao('hip', ['legU2', 'legD', 'armD'], { reach: 0.4, k: 0.75, min: 0.45 })); }
  { const P = new Part(), sh = trouserEnd({ color: C.pants, slim: true }), r = (y, w, d) => ({ y, w, d, r: 0.2, x: 0.045, z: 0 }); P.add('cloth', sh, knit([r(-0.80, 0.90, 0.94), r(-0.96, 0.89, 0.93)], { color: C.hoodieDark })); P.add('accent', strip(sh, 0.25, 0.20, 0.02, -0.76)); o.knee = P.done(ao('knee', ['legD2'], { reach: 0.4, k: 0.75, min: 0.45 })); }
  { const s = sneaker({ upper: C.shoe, sole: W, toe: 0x26262d, lace: 0x5a6078, trim: 0x33343d, split: true }), g = {}; for (const k in s) { s[k].translate(0.045, 0, 0); if (k !== 'sole') occlude(s[k], [B.legD, B.legD2], { at: REST.foot, reach: 0.4, k: 0.7, min: 0.5 }); g[k === 'sole' ? 'glow' : k] = s[k]; } o.foot = g; }

  // ---- head: raised hood with a glowing rim, fringe ----
  { const P = new Part(), H = (y, w, h, r, z = -0.80) => ({ y, w, d: h, r, x: 0, z }), up = (g) => put(g, 0, 0, 0, PI / 2);                                    // built lying down (ring height = depth of the hood), then turned: u = 0 is under the chin, 0.5 the crown
    const peak = ({ u, y }) => { const top = smooth(0.30, 0.5, Math.abs(u)); return 0.13 * top * smooth(0.3, -0.55, y) * smooth(-1.10, -0.80, y); }, fold = folds([{ a: [0.20, 0.55], b: [0.36, -0.10], w: 0.12, h: 0.040 }, { a: [-0.20, 0.55], b: [-0.36, -0.10], w: 0.12, h: 0.040 }, { a: [0.12, 0.30], b: [0.26, -0.45], w: 0.12, h: 0.045 }, { a: [-0.12, 0.30], b: [-0.26, -0.45], w: 0.12, h: 0.045 }]);
    const hood = loft(bevel(splineRings([H(-1.13, 0.10, 0.10, 0.05, -0.88), H(-1.11, 0.55, 0.58, 0.27, -0.87), H(-1.02, 1.05, 1.10, 0.50, -0.85), H(-0.84, 1.48, 1.54, 0.64, -0.82), H(-0.52, 1.78, 1.86, 0.66, -0.80), H(-0.10, 1.91, 1.99, 0.60), H(0.36, 1.93, 2.02, 0.54), H(0.70, 1.90, 2.00, 0.50), H(0.80, 1.86, 1.96, 0.50)], 30), { start: 0, end: 0 }), { cs: 8, ss: 10, caps: [true, false], color: C.hoodie, disp: both(lumps(0.014, 1, 3), fold, peak) }); shade(hood, dark); P.add('cloth', up(hood));
    P.add('cloth', up(tone(invert(loft([H(0.80, 1.72, 1.82, 0.44), H(0.45, 1.64, 1.72, 0.40), H(-0.10, 1.60, 1.66, 0.38)], { cs: 8, ss: 10, caps: [false, false], color: C.hoodieDark })), (x, y) => mix(0.35, 0.95, smooth(0.2, 0.8, y)))));
    const rim = loft([H(0.770, 1.88, 1.98, 0.50), H(0.790, 1.925, 2.025, 0.52), H(0.830, 1.925, 2.025, 0.52), H(0.860, 1.87, 1.97, 0.49), H(0.860, 1.79, 1.89, 0.46), H(0.835, 1.735, 1.835, 0.44), H(0.790, 1.735, 1.835, 0.44)], { cs: 8, ss: 10, caps: [false, false], color: W }); P.add('accent', up(rim));
    const r = [[-0.56, -0.62, 0.92, 0.19], [-0.36, -0.50, 0.98, 0.21], [-0.12, -0.34, 1.04, 0.22], [0.10, -0.10, 1.07, 0.21], [0.30, 0.22, 1.02, 0.21], [0.52, 0.50, 0.96, 0.20], [0.62, 0.68, 0.90, 0.17]]; r.forEach(([x0, x1, y1, w], i) => P.add('strand', lock([V(x0 * 0.8, 1.60, 0.52), V(x0, 1.50, 0.74), V(mix(x0, x1, 0.6), 1.28, 0.86 + (i % 2) * 0.03), V(x1, y1, 0.82 + (i % 2) * 0.02)], { out: (p) => V(p.x * 0.4, 0.15, 1).normalize(), w, h: 0.14, color: 0xb8b8b8, hi: 0xffffff, n: 9, m: 8, grooves: 3, root: 0.45, seed: 1 + i * 1.3 })));
    for (const s of [-1, 1]) P.add('strand', lock([V(s * 0.70, 1.45, 0.45), V(s * 0.78, 1.15, 0.62), V(s * 0.76, 0.85, 0.68), V(s * 0.70, 0.62, 0.70)], { out: () => V(s, 0, 0.7).normalize(), w: 0.15, h: 0.10, color: 0xb8b8b8, hi: 0xffffff, n: 8, m: 7, grooves: 2, root: 0.4, seed: s + 3 }));
    o.head = P.done(); }
  o.R = Object.fromEntries(['shoulder', 'elbow', 'hand', 'hip', 'knee', 'foot'].map((k) => [k, mirrored(o[k])])); return (SHAPES = o);
}

export function createViewer({ name = null, accent = VIEWER_ACCENTS.cyan, skin = VIEWER_SKINS.light, hair = 0x2a1a12, eye = VIEWER_BASE.eye } = {}) {
  const C = { ...VIEWER_BASE, accent, skin, hair, eye }, S = shapes(), base = (k, o) => { const m = material(k).clone(); m.color.set(o.color); if (o.ei) { m.emissive.set(o.color); m.emissiveIntensity = o.ei; } return m; };
  const mats = { tint: base('skin', { color: skin }), strand: base('hair', { color: new THREE.Color(hair).lerp(new THREE.Color(0xffffff), 0.10) }), accent: new SculptMaterial({ color: accent, vertexColors: true, roughness: 0.4, emissive: accent, emissiveIntensity: 0.35 }), glow: new SculptMaterial({ color: accent, vertexColors: true, roughness: 0.3, emissive: accent, emissiveIntensity: 1.2 }) };
  const group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, dress = (part, parent) => meshes(part, parent, { mats });
  const root = new THREE.Group(); root.name = 'viewer';
  const hips = group(root, 0, HIP_Y, 0); dress(S.hips, hips); const torso = group(hips, 0, 0, 0); dress(S.torso, torso);
  const tex = playEmblem(accent), logoM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: accent, emissiveMap: tex, emissiveIntensity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); for (const g of [S.logo, S.logoBack]) { const m = new THREE.Mesh(g, logoM); m.receiveShadow = true; torso.add(m); }   // the play button: small on the chest, big on the back
  const neck = group(torso, 0, TH - 0.02, 0), head = group(neck, 0, 0.16, 0); head.scale.setScalar(HEAD_SCALE); const HS = 1.5;
  // rounder, friendlier eyes than Ohm's or Red's, with a sparkle in the viewer's own colour
  const face = createFace({ skin, iris: hex(new THREE.Color(eye).lerp(new THREE.Color(0xffffff), 0.16)), irisDark: hex(eye), pupil: '#120a05', brow: hex(new THREE.Color(hair).multiplyScalar(0.8)), line: '#1a100a', ew: 1.14, eh: 1.0, browW: 0.72, soft: 0.42, spark: hex(accent), mouths: { angry: 'grit', determined: 'grit' } }); Object.assign(face.material, { emissive: new THREE.Color(0xffffff), emissiveMap: face.texture, emissiveIntensity: 0.10 });   // a touch of light of its own: the face stays readable inside the hood
  const headMesh = new THREE.Mesh(headGeometry({ size: HS, skin: 0xffffff, hairShadow: 0.82 }), [mats.tint, mats.tint, mats.tint, mats.tint, face.material, mats.tint]); headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = headMesh.userData.body = true; head.add(headMesh); dress(S.head, head);
  const arm = (side) => { const P = side > 0 ? S : S.R, shoulder = group(torso, side * SX, SY, 0); dress(P.shoulder, shoulder); const elbow = group(shoulder, 0, -0.95, 0); dress(P.elbow, elbow); const hand = group(elbow, 0, -0.9, 0); dress(P.hand, hand); return { shoulder, elbow, hand }; };
  const leg = (side) => { const P = side > 0 ? S : S.R, hip = group(hips, side * 0.5, 0.05, 0); dress(P.hip, hip); const knee = group(hip, 0, -1.08, 0); dress(P.knee, knee); const foot = group(knee, 0, -0.98, 0); dress(P.foot, foot); return { hip, knee, foot }; };
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);

  let tag = null;
  if (name) { tag = nameTag(name, accent); tag.position.set(0, 6.95, 0); root.add(tag); }

  const setExpression = (expr = 'determined', blink = false) => face.set(EXPRESSIONS.includes(expr) ? expr : 'neutral', blink); setExpression('determined');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  const hands = { L: armL.hand, R: armR.hand }, poseH = poseHands(hands, 0xffffff);                                // openR, pointR ... in a pose
  function setPose(pose = {}) { for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); } hips.position.y = HIP_Y + (pose.hipsY || 0); poseH(pose); }
  return { root, joints, hands, setPose, setExpression, expressions: EXPRESSIONS, height: 6.2, name: 'viewer', tag, colors: C, face };
}
