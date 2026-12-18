// TOWNSFOLK (ชาวเมือง): reusable blocky extras for OHM STORY scenes (Toon World style).
// Same build and SAME joint names as Ohm, so every pose in actions.js (POSES, walk, idle) works on them.
// Options: shirt, pants, skin, hair colour, hairStyle ('short' | 'long' | 'bald' | 'bun'), beard, kid (smaller), old (grey + hunch).
// Also: walkerLanes() — crowd motion for rule 9 (spread out, different directions/speeds, nobody walks through anybody).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { walk, idle, addPose, poseAt } from './actions.js';

export const TOWN_SHIRTS = [0xe8574a, 0x4a90e2, 0xf2c94c, 0x6fcf97, 0xbb6bd9, 0xf2994a, 0x56ccf2, 0xeb5757, 0x9b51e0, 0x27ae60, 0xffffff, 0xff7eb6];
export const TOWN_PANTS = [0x2d3a5a, 0x3b3b44, 0x5a4632, 0x24486a, 0x6a6a72, 0x3a5a3a];
export const TOWN_SKINS = [0xf1c7a5, 0xe0a47e, 0xc98a5e, 0x8d5a3b, 0xf5d0b5];
export const TOWN_HAIR = [0x2a1a12, 0x4a2e1a, 0x111111, 0x7a4a22, 0xd9a84a, 0x3a2418];

const cache = {};
function matC(color, { rough = 0.8, emissive = 0, ei = 0 } = {}) {
  const key = `${color}-${rough}-${emissive}-${ei}`;
  if (cache[key]) return cache[key];
  return (cache[key] = new THREE.MeshStandardMaterial({ color, roughness: rough, emissive, emissiveIntensity: ei }));
}
function box(w, h, d, m, r = 0.08) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

const EXPRESSIONS = ['neutral', 'happy', 'surprised', 'scared', 'sad', 'talk', 'smile'];

function drawFace(g, W, H, expr, blink, C) {
  g.fillStyle = hex(C.skin); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.56, dx = W * 0.19, ew = W * 0.075, eh = H * 0.085;
  const open = blink ? 0.1 : ({ surprised: 1.35, scared: 1.3, happy: 0.45, smile: 0.6 }[expr] ?? 1);
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    if (open < 0.6 && !blink && (expr === 'happy' || expr === 'smile')) {   // happy arcs
      g.strokeStyle = '#1a100a'; g.lineWidth = H * 0.03; g.lineCap = 'round';
      g.beginPath(); g.arc(cx, eyeY + eh * 0.3, ew, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke();
    } else {
      g.fillStyle = '#1a100a'; g.beginPath(); g.ellipse(cx, eyeY, ew * 0.75, eh * open, 0, 0, Math.PI * 2); g.fill();
      if (open > 0.3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - ew * 0.25, eyeY - eh * 0.35, ew * 0.22, 0, Math.PI * 2); g.fill(); }
    }
    g.strokeStyle = hex(C.brow); g.lineWidth = H * 0.03; g.lineCap = 'round';
    const by = eyeY - eh * 1.9 - (expr === 'surprised' || expr === 'scared' ? H * 0.04 : 0);
    const tilt = expr === 'sad' || expr === 'scared' ? -0.05 : 0;
    g.beginPath(); g.moveTo(cx - s * ew, by + tilt * H * s * -1); g.lineTo(cx + s * ew, by); g.stroke();
  }
  if (C.beard) { g.fillStyle = hex(C.hair); g.beginPath(); g.ellipse(W / 2, H * 0.9, W * 0.3, H * 0.13, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#5a2a1c'; g.fillStyle = '#5a2a1c'; g.lineWidth = H * 0.022; g.lineCap = 'round';
  const my = H * 0.8, mw = W * 0.08; g.beginPath();
  switch (expr) {
    case 'happy': case 'smile': g.arc(W / 2, my - H * 0.03, mw, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
    case 'talk': g.ellipse(W / 2, my, mw * 0.6, H * 0.035, 0, 0, Math.PI * 2); g.fill(); break;
    case 'surprised': case 'scared': g.ellipse(W / 2, my, mw * 0.5, H * 0.05, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sad': g.arc(W / 2, my + H * 0.05, mw, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
    default: g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke();
  }
}

export function createTownsperson({ shirt = 0x4a90e2, pants = 0x2d3a5a, skin = 0xf1c7a5, hair = 0x2a1a12, hairStyle = 'short', beard = false, kid = false, old = false, shoes = 0x222222, scale } = {}) {
  if (old) hair = 0xd8d8d8;
  const C = { skin, hair, beard, brow: old ? 0xbdbdbd : 0x24170f };
  const M = { skin: matC(skin, { rough: 0.6 }), hair: matC(hair, { rough: 0.7 }), shirt: matC(shirt, { rough: 0.85 }), pants: matC(pants), shoe: matC(shoes, { rough: 0.5 }), sole: matC(0xf2f2f2, { rough: 0.6 }) };
  const root = new THREE.Group(); root.name = 'townsperson';
  const body = new THREE.Group(); root.add(body);
  const S = scale ?? (kid ? 0.62 : old ? 0.9 : 0.92); body.scale.setScalar(S);
  const hips = new THREE.Group(); hips.position.y = 2.45; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.0, TH = 2.05, TD = 1.0;
  torso.add(at(box(TW, TH, TD, M.shirt, 0.12), 0, TH / 2, 0));
  torso.add(at(box(TW + 0.04, 0.2, TD + 0.04, M.pants, 0.06), 0, 0.1, 0));                       // belt line
  const neck = new THREE.Group(); neck.position.y = TH - 0.02; torso.add(neck);
  neck.add(at(box(0.6, 0.3, 0.58, M.skin, 0.08), 0, 0.1, 0));
  const head = new THREE.Group(); head.position.y = 0.16; neck.add(head);
  const HS = 1.5; head.scale.setScalar(kid ? 1.0 : 0.85);
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 256;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  if (hairStyle !== 'bald') {
    head.add(at(box(HS + 0.1, 0.4, HS + 0.1, M.hair, 0.15), 0, HS + 0.05, 0));                   // cap
    head.add(at(box(HS + 0.1, HS * 0.55, 0.3, M.hair, 0.1), 0, HS * 0.72, -HS / 2 - 0.05));       // back
    head.add(at(box(HS + 0.1, 0.32, 0.25, M.hair, 0.1), 0, HS * 0.93, HS / 2 + 0.02));            // fringe
    if (hairStyle === 'long') head.add(at(box(HS + 0.2, HS * 1.2, 0.4, M.hair, 0.12), 0, HS * 0.25, -HS / 2 - 0.12));
    if (hairStyle === 'bun') head.add(at(box(0.7, 0.6, 0.7, M.hair, 0.25), 0, HS + 0.45, -0.2));
  } else {
    for (const s of [-1, 1]) head.add(at(box(0.18, 0.5, HS * 0.7, M.hair, 0.06), s * (HS / 2 + 0.06), HS * 0.55, -0.1));
  }
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.9, 1.0, 0.92, M.shirt, 0.12), 0, -0.42, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.92; shoulder.add(elbow);
    elbow.add(at(box(0.8, 0.8, 0.82, M.skin, 0.1), 0, -0.35, 0));
    const hand = new THREE.Group(); hand.position.y = -0.85; elbow.add(hand);
    hand.add(at(box(0.74, 0.45, 0.74, M.skin, 0.1), 0, -0.2, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.98, 1.12, 1.0, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.96, 1.0, 0.98, M.pants, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.96, 0.36, 1.25, M.shoe, 0.1), 0, -0.12, 0.12));
    foot.add(at(box(1.0, 0.14, 1.3, M.sole, 0.05), 0, -0.32, 0.13));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  const g2 = faceCanvas.getContext('2d');
  let curE = null, curB = null;
  function setExpression(expr = 'neutral', blink = false) {
    if (!EXPRESSIONS.includes(expr)) expr = 'neutral';
    if (expr === curE && blink === curB) return;
    curE = expr; curB = blink; drawFace(g2, 256, 256, expr, blink, C); faceTex.needsUpdate = true;
  }
  setExpression('neutral');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  const hunch = old ? { torso: [0.18, 0, 0], head: [-0.12, 0, 0] } : {};
  function setPose(pose = {}) {
    pose = addPose(pose, hunch);
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const rr = pose[k] || [0, 0, 0]; j.rotation.set(rr[0] || 0, rr[1] || 0, rr[2] || 0);
    }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }
  // world-space height of the top of the head (for floating labels)
  const height = (2.45 + TH + 0.3 + HS * (kid ? 1.0 : 0.85) + 0.3) * S;
  return { root, body, joints, head, hands: { L: armL.hand, R: armR.hand }, setPose, setExpression, height, scale: S, faceZ: (HS / 2) };
}

// Talking mouth: alternate open/closed at a syllable-ish rate (deterministic).
export function talking(t, seed = 0, rate = 7) {
  return Math.sin(t * rate * Math.PI + seed * 1.7) + Math.sin(t * rate * 0.53 * Math.PI + seed) * 0.6 > 0.2;
}

// Crowd lanes (rule 9): every walker owns a lane line (x) and keeps a fixed speed + direction, so two walkers can
// only share a lane if they move at the same speed/direction with a gap -> nobody overlaps or walks through anybody.
// lanes: [{ x, dir: +1|-1, speed, count, phase, gap }]. Walkers wrap around inside [zMin, zMax].
export function walkerLanes(parent, { lanes, zMin = -120, zMax = 120, seed = 1, y = 0, make }) {
  const out = [];
  let k = seed;
  for (const L of lanes) {
    for (let i = 0; i < L.count; i++) {
      const p = make(k++);
      parent.add(p.root);
      out.push({ p, x: L.x, dir: L.dir, speed: L.speed, off: L.phase + i * (L.gap ?? 26), y, seed: k, stride: 0.9 + (k % 4) * 0.08 });
    }
  }
  const span = zMax - zMin;
  function update(t) {
    for (const w of out) {
      let z = (w.off + w.dir * w.speed * t) % span; if (z < 0) z += span; z += zMin;
      w.p.root.position.set(w.x, w.y, z);
      w.p.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
      w.p.setPose(addPose(walk(t + w.seed * 0.37, { speed: w.speed * 0.17 * w.stride }), {}));
      w.p.setExpression('neutral', (t + w.seed) % 3.7 < 0.12);
    }
  }
  return { walkers: out, update };
}

// Standing extras: chat (turn to each other, gesture), look at something, check phone. Pure function of t.
export function standingLife(p, t, { kind = 'chat', seed = 0 } = {}) {
  const base = kind === 'chat'
    ? poseAt([[0, 'relaxed'], [1.2, { shoulderR: [-0.9, 0, -0.3], elbowR: [-1.0, 0, 0] }], [2.4, 'relaxed'], [3.6, 'relaxed']], (t + seed) % 3.6)
    : kind === 'look' ? { head: [0.1, Math.sin(t * 0.4 + seed) * 0.4, 0], shoulderL: [0, 0, 0.08], shoulderR: [0, 0, -0.08] }
    : { shoulderR: [-1.0, 0.2, -0.1], elbowR: [-1.3, 0, 0], head: [0.4, 0, 0] };               // 'phone'
  p.setPose(addPose(base, idle(t + seed, 1)));
  p.setExpression(kind === 'chat' && talking(t, seed) ? 'talk' : 'neutral', (t + seed) % 3.3 < 0.12);
}
