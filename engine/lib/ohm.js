// OHM — the channel's main character, sculpted from code (three.js).  Used by every format: OHM STORY and Spin Battle.
// Matches characters/ohm/ohm_reference_sheet.png and ohm_character_bible.md. The face, hair and outfit are LOCKED: do not change colours or parts.
// Cloth: lib/ohm_coat.js (sharp blocks, flat angular folds).  Face: lib/ohm_face.js.  Hair: messyHair() in lib/bodykit.js.
// Rig: root > hips > torso > neck > head ; torso > shoulderL/R > elbowL/R > hand ; hips > hipL/R > kneeL/R > footL/R
// All angles in radians.  Units: 1 = one Roblox "stud"-ish block; Ohm is about 5.7 tall without the hair.
import * as THREE from 'three';
import { V, PI, mix, smooth, loft, bevel, rbox, put, tube, tone, occlude, merge, joint, material, Part, mirrored, mirror, meshes } from './sculpt.js';
import { EXPRESSIONS, headGeometry, messyHair } from './bodykit.js';
import { coatMaterial, coatPiece, plain, block } from './ohm_coat.js';
import { createOhmFace } from './ohm_face.js';

export const OHM_COLORS = {
  skin: 0xeed5d1,        // very pale
  hair: 0xbfbce8,        // violet shade of the white hair
  hairHi: 0xe6e4fb,
  coat: 0x0e0c17,        // black with a hint of violet: coat, trousers, boots (painted in ohm_coat.js)
  eyes: 0x5b8cff,
  strap: 0x1f1f25,
  watchBody: 0x3a3d45,
  watchGlow: 0x3b6cff,
};

// ---------- proportions ----------
const TH = 2.1, HIP_Y = 2.45, SX = 1.52, SY = TH - 0.15, HEAD_SCALE = 0.8;       // smaller head, joined to the body (user request 2026-12-17)
// where every joint is when Ohm stands still: used to paint soft shadows where body parts are close together
const REST = { torso: [0, HIP_Y, 0], shoulder: [SX, HIP_Y + SY, 0], elbow: [SX, HIP_Y + SY - 0.95, 0], hand: [SX, HIP_Y + SY - 1.85, 0], hip: [0.5, HIP_Y + 0.05, 0], knee: [0.5, HIP_Y - 1.03, 0], foot: [0.5, HIP_Y - 2.01, 0] };
const BLOCK = {                                                                    // [cx, cy, cz, half width, half height, half depth, rounding]
  torso: [0, 3.35, 0, 0.98, 1.15, 0.50, 0.08], collar: [0, 4.65, 0, 0.80, 0.28, 0.70, 0.1],
  armU: [1.57, 3.96, 0, 0.50, 0.46, 0.50, 0.08], armD: [1.57, 3.05, 0, 0.50, 0.42, 0.50, 0.08], armU2: [-1.57, 3.96, 0, 0.50, 0.46, 0.50, 0.08], armD2: [-1.57, 3.05, 0, 0.50, 0.42, 0.50, 0.08],
  legU: [0.53, 1.95, 0, 0.46, 0.5, 0.48, 0.08], legD: [0.56, 0.90, 0, 0.50, 0.55, 0.52, 0.08], legU2: [-0.53, 1.95, 0, 0.46, 0.5, 0.48, 0.08], legD2: [-0.56, 0.90, 0, 0.50, 0.55, 0.52, 0.08],
};
const near = (...names) => names.map((n) => BLOCK[n]);

let SHAPES = null, HAIR = null;
// the jaw narrows where the collar hides it, so the corners of the head stay inside the collar when he turns
let HEAD = null;
const ohmHead = (o) => { if (!HEAD) { HEAD = headGeometry(o).clone(); const p = HEAD.attributes.position; for (let i = 0; i < p.count; i++) { const k = mix(0.80, 1, smooth(-0.75, -0.28, p.getY(i))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } return HEAD; };
// white hair lets light through: a little violet glow of its own, so its shaded side never turns grey
const hairMaterial = () => { if (!HAIR) { HAIR = material('hair').clone(); HAIR.emissive.set(0x9492d6); HAIR.emissiveIntensity = 0.20; HAIR.name = 'sculpt-hair'; } return HAIR; };
function shapes() {
  if (SHAPES) return SHAPES; const C = OHM_COLORS, o = {}, ao = (at, blocks, opt = {}) => (g) => occlude(g, near(...blocks), { at: REST[at], ...opt });

  const c = (y, w, d, rx = 0.05, z = 0) => ({ y, w, d, r: 0.17, rx, z });              // a ring of the collar
  // ---- coat: a block with a short skirt, sloping shoulders, and the high collar that stands away from the face ----
  { const P = new Part();
    P.add('coat', coatPiece('torso', [{ y: -0.37, w: 2.02, d: 1.10 }, { y: -0.34, w: 2.14, d: 1.20 }, { y: -0.24, w: 2.13, d: 1.19 }, { y: 0.10, w: 2.02, d: 1.07 }, { y: 0.55, w: 1.93, d: 1.00 }, { y: 1.30, w: 1.95, d: 1.02 }, { y: 1.91, w: 1.95, d: 1.00 }, { y: 1.97, w: 1.88, d: 0.96 }, { y: 2.12, w: 1.40, d: 1.06, r: 0.14 }], { rows: 54, ss: 26 }));
    P.add('coat', coatPiece('collar', [c(1.88, 1.78, 1.18, 0.03), c(1.96, 1.79, 1.22, 0.04), c(2.13, 1.58, 1.42, 0.05), c(2.15, 1.50, 1.36, 0.05), c(2.08, 1.40, 1.28, 0.05)], { rows: 12, ss: 14, cs: 3, inside: 3, caps: [false, false] }));            // the fold at the foot of the collar
    o.torso = P.done(ao('torso', ['armU', 'armU2', 'armD', 'armD2'], { reach: 0.5, k: 0.6, min: 0.5 })); }

  // ---- the high collar: a piece of its own, because it follows the head a little when he turns ----
  o.collar = { coat: tone(coatPiece('collar', [c(2.06, 1.42, 1.32), c(2.16, 1.43, 1.36), c(2.45, 1.63, 1.54), c(2.485, 1.61, 1.52), c(2.485, 1.55, 1.46), c(2.45, 1.52, 1.43), c(2.06, 1.30, 1.18)], { rows: 24, ss: 14, cs: 3, inside: 3, caps: [false, false] }), () => 2.2).translate(0, -TH, 0) };                 // leans out and faces down, so it is painted lighter

  // ---- neck ----
  o.neck = { skin: put(tube(0.30, 0.34, 0.46, { color: C.skin, n: 16 }), 0, 0.03, 0.01) }; tone(o.neck.skin, (x, y) => mix(0.40, 0.75, smooth(-0.1, 0.2, y)));

  // ---- arm (left; the right one is its mirror): two straight blocks of cloth ----
  const A = { x: 0.01 };
  { const P = new Part(); P.add('coat', coatPiece('armU', [{ ...A, y: 0.05, w: 0.94, d: 0.98 }, { ...A, y: 0.01, w: 1.02, d: 1.06 }, { ...A, y: -0.50, w: 1.02, d: 1.06 }, { ...A, y: -0.97, w: 0.98, d: 1.02 }], { rows: 28, push: 0.7 }), plain(joint(0.475, 0.94), 0.9).translate(0.01, -0.95, 0));
    o.shoulder = P.done(ao('shoulder', ['torso', 'armD'], { reach: 0.4, k: 0.6, min: 0.5 })); }
  { const P = new Part(); P.add('coat', coatPiece('armD', [{ ...A, y: 0.03, w: 0.98, d: 1.02 }, { ...A, y: -0.24, w: 1.05, d: 1.09 }, { ...A, y: -0.66, w: 1.09, d: 1.13 }, { ...A, y: -0.685, w: 1.06, d: 1.10 }, { ...A, y: -0.685, w: 0.97, d: 1.01 }, { ...A, y: -0.55, w: 0.93, d: 0.97 }], { rows: 26, inside: 3, push: 0.7 }));
    o.elbow = P.done(ao('elbow', ['torso', 'legU'], { reach: 0.4, k: 0.55, min: 0.5 })); }

  // ---- hips: only seen when he bends; the coat covers them ----
  { const P = new Part(); P.add('coat', block(1.84, 0.42, 0.98, 0.06, 0.8).translate(0, -0.06, 0)); for (const s of [1, -1]) P.add('coat', plain(joint(0.44, 0.84), 0.85).translate(s * 0.5, 0.02, 0)); o.hips = P.done(); }

  // ---- leg (left): wide trousers that fall over the boots ----
  { const P = new Part(); P.add('coat', coatPiece('legU', [{ y: 0.06, w: 0.86, d: 0.88, x: -0.01 }, { y: -0.20, w: 0.94, d: 0.99, x: 0.005 }, { y: -0.60, w: 0.95, d: 1.01, x: 0.03 }, { y: -1.09, w: 0.95, d: 1.02, x: 0.045 }], { rows: 28, push: 0.7 }), plain(joint(0.47, 0.88), 0.9).translate(0.045, -1.08, 0));
    o.hip = P.done(ao('hip', ['legU2', 'torso', 'armD'], { reach: 0.5, k: 0.9, min: 0.35 })); }
  { const P = new Part(); P.add('coat', coatPiece('legD', [{ y: 0.03, w: 0.95, d: 1.02, x: 0.045 }, { y: -0.30, w: 0.98, d: 1.07, x: 0.06 }, { y: -0.80, w: 1.07, d: 1.20, x: 0.10, z: 0.01 }, { y: -1.19, w: 1.16, d: 1.32, x: 0.14, z: 0.025 }, { y: -1.22, w: 1.13, d: 1.29, x: 0.14, z: 0.025 }], { rows: 32, push: 0.8 }));
    o.knee = P.done(ao('knee', ['legD2'], { reach: 0.4, k: 0.6, min: 0.5 })); }
  // plain black boots
  { const P = new Part(), S = (y, w, d, z, r = 0.16) => ({ y, w, d, z, r, x: 0.125 }); P.add('coat', plain(loft(bevel([S(-0.44, 1.14, 1.40, 0.065), S(-0.35, 1.14, 1.40, 0.065)], { start: 0.02, end: 0.02, n: 2 }), { cs: 4, ss: 4 }), 0.75), plain(loft(bevel([S(-0.34, 1.10, 1.35, 0.06), S(-0.18, 1.08, 1.28, 0.04), S(0.02, 0.90, 0.94, -0.06)], { start: 0.01, end: 0.05, n: 2 }), { cs: 4, ss: 4 }), 1.25)); o.foot = P.done(); }

  // ---- hair ----
  { const h = messyHair({ color: C.hair, hi: C.hairHi }); o.hair = [merge(h.back), merge(h.front)]; o.fringe = h.fringe; }
  o.R = Object.fromEntries(['shoulder', 'elbow', 'hip', 'knee', 'foot'].map((k) => [k, mirrored(o[k])])); return (SHAPES = o);
}

// ---------- hands: plain rounded blocks ----------
// 'rest' = the block alone, 'point' = the block with one finger stretched out, 'open' = the block with the thumb out.  q 0..1 = how far the finger is out.
const HANDS = {};
function blockHand(kind, q, side) {
  const id = kind + q; if (!HANDS[id]) {
    const skin = OHM_COLORS.skin, L = [rbox(0.94, 0.76, 0.98, 0.115, { seg: 4, color: skin }).translate(0.01, -0.10, 0)];
    const finger = (w, len, at, rx) => { const g = rbox(w, len, w * 1.05, w * 0.34, { seg: 3, color: skin }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = mix(1, 0.72, smooth(len * 0.1, -len / 2, p.getY(i))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return put(g.translate(0, -len / 2, 0), ...at, rx); };
    if (kind === 'point') L.push(finger(0.34, 0.20 + 0.56 * q, [0.01, -0.36, 0.24], -0.06)); if (kind === 'open') L.push(finger(0.33, 0.24 + 0.46 * q, [0.01, -0.12, 0.30], -0.95));
    const g = merge(L); tone(g, (x, y, z, nx, ny) => (ny < -0.6 ? 0.93 : 1) * mix(0.72, 1, smooth(0.20, 0.02, y))); HANDS[id] = { 1: g, [-1]: mirror(g) };
  } return HANDS[id][side];
}
// Same words in a pose as for everybody else (poseHands in bodykit.js): openR / openL, pointR / pointL: [0..1, twist, bend]
function poseBlockHands(hands) {
  const H = Object.entries(hands).map(([k, g]) => ({ k, g, s: k === 'L' ? 1 : -1, n: g.children.length, mesh: g.children[0] }));
  return (pose) => { for (const h of H) { const kind = h.g.children.length > h.n ? null : pose['open' + h.k]?.[0] > 0 ? 'open' : pose['point' + h.k]?.[0] > 0 ? 'point' : null, v = kind ? pose[kind + h.k] : [0, 0, 0], q = Math.round(Math.min(1, v[0]) * 4) / 4; h.mesh.geometry = q ? blockHand(kind, q, h.s) : blockHand('rest', 0, h.s); h.mesh.rotation.set(v[2] || 0, h.s * (v[1] || 0), 0); } };
}

// ---------- the character ----------
export function createOhm({ watch = false } = {}) {
  const C = OHM_COLORS, S = shapes(), mats = { coat: coatMaterial() }, group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const root = new THREE.Group(); root.name = 'ohm';
  const hips = group(root, 0, HIP_Y, 0); meshes(S.hips, hips, { mats }); const torso = group(hips, 0, 0, 0); meshes(S.torso, torso, { mats });

  const collar = group(torso, 0, TH, 0); collar.userData.body = true; meshes(S.collar, collar, { mats });
  // neck sits inside the collar so the head is attached to the body (no gap)
  const neck = group(torso, 0, TH - 0.02, 0); meshes(S.neck, neck);
  const head = group(neck, 0, 0.16, 0); head.scale.setScalar(HEAD_SCALE); const HS = 1.5;                       // head geometry size before HEAD_SCALE
  const face = createOhmFace({ skin: C.skin }), skin = material('skin'), headMesh = new THREE.Mesh(ohmHead({ size: HS, skin: C.skin, hairShadow: 0.90, r: 0.31 }), [skin, skin, skin, skin, face.material, skin]); headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = headMesh.userData.body = true; head.add(headMesh);
  // hair: back, front, then the nine locks of the fringe (always the last nine children).  Locks over the forehead cast no shadow, so the face stays clear.
  const hair = new THREE.Group(); hair.userData.body = true; head.add(hair); [...S.hair, ...S.fringe].forEach((g, i) => { const m = new THREE.Mesh(g, hairMaterial()); m.userData.body = true; m.castShadow = i === 0; m.receiveShadow = true; hair.add(m); });

  // arms and legs: L = the character's left (+x)
  const arm = (side) => { const P = side > 0 ? S : S.R, shoulder = group(torso, side * SX, SY, 0); meshes(P.shoulder, shoulder, { mats }); const elbow = group(shoulder, 0, -0.95, 0); meshes(P.elbow, elbow, { mats }); const hand = group(elbow, 0, -0.9, 0); meshes({ skin: blockHand('rest', 0, side) }, hand); return { shoulder, elbow, hand }; };
  const leg = (side) => { const P = side > 0 ? S : S.R, hip = group(hips, side * 0.5, 0.05, 0); meshes(P.hip, hip, { mats }); const knee = group(hip, 0, -1.08, 0); meshes(P.knee, knee, { mats }); const foot = group(knee, 0, -0.98, 0); meshes(P.foot, foot, { mats }); return { hip, knee, foot }; };
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);

  // ---- optional watch (story-dependent) ----
  if (watch) {
    const w = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: C.watchBody, metalness: 0.8, roughness: 0.35, envMap: material('metal').envMap, envMapIntensity: 1 }), body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.13, 28), steel), glow = new THREE.Mesh(new THREE.CircleGeometry(0.215, 28), new THREE.MeshStandardMaterial({ color: 0x0a1030, emissive: C.watchGlow, emissiveIntensity: 2.5 }));
    body.rotation.z = PI / 2; body.position.x = 0.105; glow.rotation.y = PI / 2; glow.position.x = 0.172; const band = new THREE.Mesh(loft(bevel([{ y: -0.10, w: 1.165, d: 1.195, r: 0.21, x: -0.455 }, { y: 0.10, w: 1.165, d: 1.195, r: 0.21, x: -0.455 }], { start: 0.03, end: 0.03, n: 2 }), { cs: 5, ss: 5, color: C.strap }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); for (const m of [body, band]) m.castShadow = m.receiveShadow = true;
    body.name = 'watchCase'; glow.name = 'watchDial'; w.add(body, glow, band); w.position.set(0.5, -0.6, 0); armL.elbow.add(w); const light = new THREE.PointLight(C.watchGlow, 0.8, 2.5); light.position.x = 0.45; w.add(light);
  }

  // ---- expression + pose API ----
  const setExpression = (expr = 'serious', blink = false) => face.set(EXPRESSIONS.includes(expr) ? expr : 'serious', blink); setExpression('serious');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  // pose: { jointName: [x, y, z] } — missing joints reset to 0
  const hands = { L: armL.hand, R: armR.hand }, poseH = poseBlockHands(hands);                                  // openR, pointR ... in a pose
  function setPose(pose = {}) { for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); } hips.position.y = HIP_Y + (pose.hipsY || 0); collar.rotation.set(0.35 * Math.max(0, neck.rotation.x + head.rotation.x), 0.8 * (neck.rotation.y + head.rotation.y), 0); poseH(pose); }

  // face: lib/ohm_face.js; face.glow(0..1) lights his eyes up when he uses his power; a character "built from Ohm" (his older self, a double) recolours eyes and brows with face.style({ iris, brow, ... })
  return { root, joints, setPose, setExpression, expressions: EXPRESSIONS, hasWatch: !!watch, height: 5.7, face, hands };
}
