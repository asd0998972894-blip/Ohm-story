// MONSTER: a big blocky kaiju for Toon World stories (first used in the Huss episode).
// Chunky purple body, cream belly, horns, orange back spikes and a tail. Same joint names as Ohm/townsfolk
// for the limbs (shoulderL/R, elbowL/R, hipL/R, kneeL/R, torso, neck, head, hipsY) plus tail1/tail2,
// so poses from actions.js can be reused. Built about 6.2 units tall, then scaled by `size`
// (size 5 = about 31 units: five times Ohm). Change size any time with monster.setSize(s) (e.g. shrinking).
// Expressions (drawn on the face): neutral, angry, roar, eat (mouth wide open), chew, happy, relaxed
// (eyes shut, content), laugh (eyes shut + huge open mouth), surprised, dizzy.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = {};
function matC(color, rough = 0.7, emissive = 0x000000, ei = 0) {
  const k = [color, rough, emissive, ei].join('-');
  if (!cache[k]) cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, emissive, emissiveIntensity: ei });
  return cache[k];
}
function box(w, h, d, m, r = 0.12) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

export const MONSTER_EXPRESSIONS = ['neutral', 'angry', 'roar', 'eat', 'chew', 'happy', 'relaxed', 'laugh', 'surprised', 'dizzy'];

function drawFace(g, W, H, expr, C) {
  g.fillStyle = hex(C.body); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.34, dx = W * 0.22, shut = expr === 'relaxed' || expr === 'laugh' || expr === 'happy';
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    if (shut) {                                                   // ^ ^ (laugh/happy) or u u (relaxed)
      g.strokeStyle = '#1b0e22'; g.lineWidth = H * 0.04; g.beginPath();
      if (expr === 'relaxed') g.arc(cx, eyeY - H * 0.02, W * 0.08, 0.15 * Math.PI, 0.85 * Math.PI);
      else { g.moveTo(cx - W * 0.09, eyeY + H * 0.03); g.lineTo(cx, eyeY - H * 0.05); g.lineTo(cx + W * 0.09, eyeY + H * 0.03); }
      g.stroke();
    } else if (expr === 'dizzy') {
      g.strokeStyle = '#1b0e22'; g.lineWidth = H * 0.03;
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx - W * 0.07, eyeY - d * H * 0.07); g.lineTo(cx + W * 0.07, eyeY + d * H * 0.07); g.stroke(); }
    } else {
      const big = expr === 'surprised' || expr === 'eat' ? 1.2 : 1;
      g.fillStyle = '#fffbe8'; g.beginPath(); g.ellipse(cx, eyeY, W * 0.11 * big, H * 0.11 * big, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = expr === 'angry' || expr === 'roar' ? '#d21e1e' : '#1b0e22';
      g.beginPath(); g.ellipse(cx + s * -W * 0.015, eyeY + H * 0.01, W * 0.05, H * 0.06, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - W * 0.02, eyeY - H * 0.025, W * 0.016, 0, Math.PI * 2); g.fill();
    }
    // heavy brows
    const tilt = { angry: 0.9, roar: 1.0, chew: 0.2, surprised: -0.5, eat: -0.3, laugh: -0.3, happy: -0.2, relaxed: -0.2 }[expr] ?? 0.3;
    g.strokeStyle = hex(C.dark); g.lineWidth = H * 0.06;
    const by = eyeY - H * 0.16;
    g.beginPath(); g.moveTo(cx - s * W * 0.11, by + tilt * H * 0.04); g.lineTo(cx + s * W * 0.11, by - tilt * H * 0.04); g.stroke();
  }
  if (shut) { g.fillStyle = 'rgba(255,120,170,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * W * 0.34, H * 0.52, W * 0.07, H * 0.04, 0, 0, Math.PI * 2); g.fill(); } }
  // mouth
  const my = H * 0.66, mw = W * 0.3;
  const teeth = (y, w, n, down = true) => { g.fillStyle = '#fffbe8'; for (let i = 0; i < n; i++) { const x = W / 2 - w + (i + 0.5) * (2 * w / n); g.beginPath(); g.moveTo(x - w / n * 0.8, y); g.lineTo(x + w / n * 0.8, y); g.lineTo(x, y + (down ? 1 : -1) * H * 0.07); g.fill(); } };
  const open = (h, w = mw) => {
    g.fillStyle = '#3a0c1c'; g.beginPath();
    g.moveTo(W / 2 - w, my - h * 0.35); g.quadraticCurveTo(W / 2, my - h * 0.5, W / 2 + w, my - h * 0.35);
    g.quadraticCurveTo(W / 2 + w * 0.95, my + h * 0.65, W / 2, my + h * 0.7); g.quadraticCurveTo(W / 2 - w * 0.95, my + h * 0.65, W / 2 - w, my - h * 0.35); g.fill();
    g.fillStyle = '#e8607a'; g.beginPath(); g.ellipse(W / 2, my + h * 0.45, w * 0.5, h * 0.18, 0, 0, Math.PI * 2); g.fill();
  };
  switch (expr) {
    case 'roar': open(H * 0.28); teeth(my - H * 0.12, mw * 0.95, 6); teeth(my + H * 0.17, mw * 0.7, 5, false); break;
    case 'eat': open(H * 0.34, mw * 1.05); teeth(my - H * 0.15, mw, 6); break;
    case 'laugh': open(H * 0.3); teeth(my - H * 0.13, mw * 0.9, 6); break;
    case 'surprised': open(H * 0.16, mw * 0.4); break;
    case 'chew': case 'happy': case 'relaxed':
      g.strokeStyle = '#3a0c1c'; g.lineWidth = H * 0.04; g.beginPath(); g.arc(W / 2, my - H * 0.08, mw * 0.75, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      if (expr === 'chew') { g.fillStyle = hex(C.body); g.beginPath(); g.ellipse(W / 2 + mw * 0.85, my, W * 0.07, H * 0.06, 0, 0, Math.PI * 2); g.fill(); }
      teeth(my + H * 0.0, mw * 0.25, 2); break;
    case 'dizzy': g.strokeStyle = '#3a0c1c'; g.lineWidth = H * 0.035; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(W / 2 - mw * 0.6 + i * mw * 0.15, my + (i % 2 ? 1 : -1) * H * 0.02); g.stroke(); break;
    default: // angry / neutral: grumpy line with two fangs
      g.strokeStyle = '#3a0c1c'; g.lineWidth = H * 0.04; g.beginPath(); g.moveTo(W / 2 - mw * 0.8, my + H * 0.02); g.lineTo(W / 2 + mw * 0.8, my - H * 0.01); g.stroke();
      g.fillStyle = '#fffbe8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * mw * 0.5, my); g.lineTo(W / 2 + s * mw * 0.36, my); g.lineTo(W / 2 + s * mw * 0.43, my + H * 0.08); g.fill(); }
  }
}

export function createMonster({ body = 0x7b52d6, belly = 0xe6d6ff, dark = 0x3d2470, horn = 0xfff0c8, spikes = 0xff8a3c, size = 5 } = {}) {
  const C = { body, belly, dark, horn, spikes };
  const M = { body: matC(body, 0.65), belly: matC(belly, 0.7), dark: matC(dark, 0.6), horn: matC(horn, 0.5), spike: matC(spikes, 0.5, spikes, 0.25), claw: matC(0xfff8e6, 0.4) };
  const root = new THREE.Group(); root.name = 'monster';
  const S = new THREE.Group(); root.add(S);                       // scale group
  const HIPS_Y = 1.75;
  const hips = new THREE.Group(); hips.position.y = HIPS_Y; S.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 3.3, TH = 2.9, TD = 2.5;
  torso.add(at(box(TW, TH, TD, M.body, 0.45), 0, TH / 2, 0));
  torso.add(at(box(TW * 0.7, TH * 0.78, 0.3, M.belly, 0.25), 0, TH * 0.45, TD / 2 + 0.02));
  for (let i = 0; i < 4; i++) torso.add(at(box(0.5, 0.75 - i * 0.08, 0.5, M.spike, 0.08), 0, TH - 0.35 - i * 0.68, -TD / 2 - 0.12, 0.6, Math.PI / 4, 0));
  const neck = new THREE.Group(); neck.position.y = TH - 0.15; torso.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.1, 0.25); neck.add(head);
  const HW = 2.7, HH = 2.15, HD = 2.3;
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 256;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headMesh = new THREE.Mesh(new RoundedBoxGeometry(HW, HH, HD, 3, 0.35), M.body);
  headMesh.position.y = HH / 2; headMesh.castShadow = true; head.add(headMesh);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(HW * 0.86, HH * 0.86), faceMat); face.position.set(0, HH / 2, HD / 2 + 0.01); head.add(face);
  for (const s of [-1, 1]) {                                     // horns + little ears
    head.add(at(box(0.42, 0.9, 0.42, M.horn, 0.12), s * 0.85, HH + 0.32, -0.2, -0.2, 0, -s * 0.35));
    head.add(at(box(0.3, 0.5, 0.3, M.horn, 0.1), s * 1.1, HH + 0.85, -0.35, -0.3, 0, -s * 0.7));
    head.add(at(box(0.25, 0.6, 0.5, M.dark, 0.1), s * (HW / 2 + 0.1), HH * 0.62, -0.2, 0, 0, s * 0.5));
  }
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.35), TH - 0.55, 0.1); torso.add(shoulder);
    shoulder.add(at(box(0.95, 1.3, 1.0, M.body, 0.3), 0, -0.5, 0));
    const elbow = new THREE.Group(); elbow.position.y = -1.15; shoulder.add(elbow);
    elbow.add(at(box(0.9, 1.15, 0.95, M.body, 0.28), 0, -0.45, 0));
    const hand = new THREE.Group(); hand.position.y = -1.05; elbow.add(hand);
    hand.add(at(box(1.0, 0.55, 1.0, M.dark, 0.22), 0, -0.1, 0));
    for (let i = -1; i <= 1; i++) hand.add(at(box(0.18, 0.38, 0.18, M.claw, 0.05), i * 0.3, -0.5, 0.35, 0.3, 0, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.95, 0.15, 0); hips.add(hip);
    hip.add(at(box(1.35, 1.1, 1.4, M.body, 0.35), 0, -0.4, 0));
    const knee = new THREE.Group(); knee.position.y = -0.85; hip.add(knee);
    knee.add(at(box(1.2, 0.8, 1.25, M.body, 0.3), 0, -0.3, 0));
    const foot = new THREE.Group(); foot.position.y = -0.75; knee.add(foot);
    foot.add(at(box(1.35, 0.4, 1.75, M.dark, 0.18), 0, -0.05, 0.22));
    for (let i = -1; i <= 1; i++) foot.add(at(box(0.22, 0.22, 0.3, M.claw, 0.06), i * 0.4, -0.05, 1.15));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);
  const tail1 = new THREE.Group(); tail1.position.set(0, 0.4, -TD / 2 + 0.1); hips.add(tail1);
  tail1.add(at(box(1.3, 1.1, 1.8, M.body, 0.35), 0, -0.2, -0.8, 0.25, 0, 0));
  const tail2 = new THREE.Group(); tail2.position.set(0, -0.6, -1.6); tail1.add(tail2);
  tail2.add(at(box(0.85, 0.75, 1.7, M.body, 0.3), 0, -0.1, -0.7, 0.35, 0, 0));
  tail2.add(at(box(0.35, 0.5, 0.35, M.spike, 0.06), 0, 0.35, -0.6, 0.6, Math.PI / 4, 0));

  const g2 = faceCanvas.getContext('2d');
  let curE = null;
  function setExpression(expr = 'neutral') {
    if (!MONSTER_EXPRESSIONS.includes(expr)) expr = 'neutral';
    if (expr === curE) return;
    curE = expr; drawFace(g2, 256, 256, expr, C); faceTex.needsUpdate = true;
  }
  setExpression('angry');
  const joints = {
    root, hips, torso, neck, head, tail1, tail2,
    shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot,
  };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const rr = pose[k] || [0, 0, 0]; j.rotation.set(rr[0] || 0, rr[1] || 0, rr[2] || 0);
    }
    hips.position.y = HIPS_Y + (pose.hipsY || 0);
  }
  let cur = size;
  function setSize(s) { cur = Math.max(0.001, s); S.scale.setScalar(cur); }
  setSize(size);
  return {
    root, joints, hands: { L: armL.hand, R: armR.hand }, mouth: face, setPose, setExpression, setSize,
    get size() { return cur; }, get height() { return 6.2 * cur; }, colors: C, expressions: MONSTER_EXPRESSIONS,
  };
}

// ---- monster poses (all take t so they keep moving) ----
// heavy stomping walk: big slow steps, body rocks side to side, tail swings
export function monsterWalk(t, { speed = 0.7, amount = 1 } = {}) {
  const p = t * speed * Math.PI * 2, s = Math.sin(p), c = Math.cos(p), a = amount;
  return {
    hipL: [-0.45 * s * a, 0, 0], hipR: [0.45 * s * a, 0, 0], kneeL: [Math.max(0, c) * 0.4 * a, 0, 0], kneeR: [Math.max(0, -c) * 0.4 * a, 0, 0],
    torso: [0.08, 0, s * 0.08 * a], head: [-0.05, 0, -s * 0.05 * a], shoulderL: [0.35 * s * a - 0.3, 0, 0.25], shoulderR: [-0.35 * s * a - 0.3, 0, -0.25],
    elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], tail1: [0, s * 0.35 * a, 0], tail2: [0, s * 0.3 * a, 0], hipsY: -Math.abs(c) * 0.12 * a,
  };
}
// roar: arms up and out, leaning back
export function monsterRoar(t, k = 1) {
  const w = Math.sin(t * 30) * 0.03;
  return { torso: [-0.25 * k, 0, 0], head: [-0.35 * k + w, 0, 0], shoulderL: [-1.0 * k, 0, 1.2 * k], shoulderR: [-1.0 * k, 0, -1.2 * k], elbowL: [-0.9 * k, 0, 0], elbowR: [-0.9 * k, 0, 0], tail1: [0.3 * k, Math.sin(t * 6) * 0.2, 0], hipL: [0, 0, 0.12 * k], hipR: [0, 0, -0.12 * k] };
}
// laughing: hands on belly, bouncing
export function monsterLaugh(t, k = 1) {
  const b = Math.sin(t * 14);
  return { torso: [k * (0.25 + b * 0.12), 0, Math.sin(t * 2.5) * 0.08 * k], head: [k * (-0.4 + b * 0.1), 0, 0], shoulderL: [-0.7 * k, 0, 0.35 * k], shoulderR: [-0.7 * k, 0, -0.35 * k], elbowL: [-1.5 * k, 0, 0], elbowR: [-1.5 * k, 0, 0], tail1: [0, Math.sin(t * 9) * 0.4 * k, 0], tail2: [0, Math.sin(t * 9 + 1) * 0.4 * k, 0], hipsY: (-0.15 + b * 0.06) * k };
}
// idle breathing / looming
export function monsterIdle(t) {
  const b = Math.sin(t * 1.6);
  return { torso: [0.04 * b, 0, 0], head: [-0.04 * b, Math.sin(t * 0.7) * 0.12, 0], shoulderL: [-0.2, 0, 0.25 + 0.04 * b], shoulderR: [-0.2, 0, -0.25 - 0.04 * b], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], tail1: [0, Math.sin(t * 1.2) * 0.25, 0], tail2: [0, Math.sin(t * 1.2 + 0.8) * 0.3, 0] };
}
