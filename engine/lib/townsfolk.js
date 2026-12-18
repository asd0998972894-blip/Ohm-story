// TOWNSFOLK: ordinary blocky people for story scenes (extras / supporting characters).
// Same build and the SAME rig/joint names as Ohm, so every pose and walk in actions.js works on them.
// Look is set per person: shirt, pants, skin, hair colour + hair style ('short' | 'spiky' | 'bob' | 'ponytail' | 'cap').
// createCrowd() places people that walk naturally (house rule 9): spread out, each in its own lane and
// direction, different speeds, some standing / talking / looking at things, never walking into each other.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { walkBlocky, idle, addPose, isBlinking } from './actions.js';

export const TOWN_SHIRTS = [0xe8553e, 0x3e8ee8, 0xf2c23a, 0x46b46a, 0x9a5ee0, 0xf07ab0, 0xf4f1e8, 0x2fb7b0, 0xff9a3c];
export const TOWN_PANTS = [0x2b3550, 0x3a3a42, 0x6a4a32, 0x22406e, 0x4a5a3a, 0x1f1f26];
export const TOWN_SKINS = [0xf6d2b0, 0xf1c7a5, 0xe0a47e, 0xc98a5e, 0x8d5a3b];
export const TOWN_HAIR = [0x2a1a12, 0x5a3a1e, 0xd8a24a, 0x14110f, 0xa4482a, 0x7a7a80];
export const HAIR_STYLES = ['short', 'spiky', 'bob', 'ponytail', 'cap'];

const cache = {};
function matC(color, rough = 0.8) {
  const k = color + '-' + rough;
  if (!cache[k]) cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough });
  return cache[k];
}
function box(w, h, d, m, r = 0.08) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

// 'laugh' = eyes squeezed shut + big open mouth (for the Huss story); 'smile' = soft happy face
export const TOWN_EXPRESSIONS = ['neutral', 'happy', 'smile', 'laugh', 'surprised', 'sad', 'angry', 'determined', 'proud'];

function drawFace(g, W, H, expr, blink, C) {
  g.fillStyle = hex(C.skin); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.56, dx = W * 0.19;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    if (expr === 'laugh' || blink) {                                     // ^ ^ closed eyes
      g.strokeStyle = '#1a120c'; g.lineWidth = H * 0.035; g.beginPath();
      if (expr === 'laugh') { g.moveTo(cx - W * 0.07, eyeY + H * 0.02); g.lineTo(cx, eyeY - H * 0.04); g.lineTo(cx + W * 0.07, eyeY + H * 0.02); }
      else { g.moveTo(cx - W * 0.06, eyeY); g.lineTo(cx + W * 0.06, eyeY); }
      g.stroke();
    } else {
      const big = expr === 'surprised' ? 1.3 : 1;
      g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(cx, eyeY, W * 0.045 * big, H * 0.07 * big, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - W * 0.015, eyeY - H * 0.025, W * 0.014, 0, Math.PI * 2); g.fill();
    }
    // brows
    g.strokeStyle = hex(C.hair); g.lineWidth = H * 0.03;
    const tilt = { angry: 0.5, determined: 0.35, sad: -0.4, surprised: -0.2, proud: 0.15 }[expr] ?? 0;
    const by = eyeY - H * 0.13 - (expr === 'surprised' || expr === 'laugh' ? H * 0.03 : 0);
    g.beginPath(); g.moveTo(cx - s * W * 0.06, by + tilt * H * 0.03); g.lineTo(cx + s * W * 0.06, by - tilt * H * 0.03); g.stroke();
  }
  // cheeks when laughing
  if (expr === 'laugh' || expr === 'happy') { g.fillStyle = 'rgba(240,110,110,0.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * W * 0.27, H * 0.7, W * 0.06, H * 0.035, 0, 0, Math.PI * 2); g.fill(); } }
  const my = H * 0.78, mw = W * 0.09;
  g.strokeStyle = '#4a1e14'; g.fillStyle = '#4a1e14'; g.lineWidth = H * 0.028; g.beginPath();
  switch (expr) {
    case 'laugh':                                                        // big D mouth with tongue
      g.moveTo(W / 2 - mw * 1.5, my - H * 0.04); g.lineTo(W / 2 + mw * 1.5, my - H * 0.04);
      g.quadraticCurveTo(W / 2 + mw * 1.4, my + H * 0.14, W / 2, my + H * 0.14); g.quadraticCurveTo(W / 2 - mw * 1.4, my + H * 0.14, W / 2 - mw * 1.5, my - H * 0.04);
      g.fill(); g.fillStyle = '#e86a6a'; g.beginPath(); g.ellipse(W / 2, my + H * 0.09, mw * 0.8, H * 0.04, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.fillRect(W / 2 - mw * 1.3, my - H * 0.04, mw * 2.6, H * 0.025); break;
    case 'happy': case 'proud': g.arc(W / 2, my - H * 0.03, mw, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); break;
    case 'smile': g.arc(W / 2, my - H * 0.04, mw * 0.8, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
    case 'surprised': g.ellipse(W / 2, my, mw * 0.45, H * 0.05, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sad': g.arc(W / 2, my + H * 0.05, mw * 0.8, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
    case 'angry': case 'determined': g.moveTo(W / 2 - mw * 0.8, my); g.lineTo(W / 2 + mw * 0.8, my - H * 0.01); g.stroke(); break;
    default: g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke();
  }
}

function addHair(head, HS, style, M) {
  const top = HS;
  if (style === 'cap') {
    head.add(at(box(HS + 0.1, 0.35, HS + 0.1, M.hat, 0.12), 0, top + 0.05, 0));
    head.add(at(box(HS * 0.9, 0.08, 0.6, M.hat, 0.03), 0, top - 0.08, HS / 2 + 0.25));
    return;
  }
  head.add(at(box(HS + 0.08, 0.3, HS + 0.08, M.hair, 0.12), 0, top + 0.05, 0));            // cap of hair
  head.add(at(box(HS + 0.08, HS * 0.55, 0.22, M.hair, 0.08), 0, top - HS * 0.25, -HS / 2 - 0.04)); // back
  for (const s of [-1, 1]) head.add(at(box(0.18, HS * 0.4, HS * 0.9, M.hair, 0.06), s * (HS / 2 + 0.04), top - HS * 0.2, -0.05));
  head.add(at(box(HS * 0.95, 0.22, 0.18, M.hair, 0.06), 0, top - 0.1, HS / 2 + 0.03));         // fringe
  if (style === 'spiky') for (let i = 0; i < 5; i++) head.add(at(box(0.32, 0.55, 0.32, M.hair, 0.05), -0.6 + i * 0.3, top + 0.35, -0.1 + (i % 2) * 0.2, 0.3 * ((i % 3) - 1), 0, 0.25 * (i - 2)));
  if (style === 'bob') for (const s of [-1, 1]) head.add(at(box(0.3, HS * 0.85, HS * 0.95, M.hair, 0.1), s * (HS / 2 + 0.1), top - HS * 0.42, -0.02));
  if (style === 'ponytail') { head.add(at(box(0.4, 0.4, 0.4, M.hair, 0.12), 0, top - 0.25, -HS / 2 - 0.3)); head.add(at(box(0.32, 0.9, 0.32, M.hair, 0.12), 0, top - 0.8, -HS / 2 - 0.45, 0.25, 0, 0)); }
}

export function createTownsperson({ shirt = TOWN_SHIRTS[0], pants = TOWN_PANTS[0], skin = TOWN_SKINS[1], hair = TOWN_HAIR[0], hairStyle = 'short', hat = 0xd83a3a, shoe = 0x2a2a30 } = {}) {
  const C = { shirt, pants, skin, hair, hat, shoe };
  const M = { shirt: matC(shirt, 0.85), pants: matC(pants, 0.85), skin: matC(skin, 0.6), hair: matC(hair, 0.6), hat: matC(hat, 0.7), shoe: matC(shoe, 0.5), sole: matC(0xf2f2ee, 0.5) };
  const root = new THREE.Group(); root.name = 'townsperson';
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 1.95, TH = 2.0, TD = 1.0;
  torso.add(at(box(TW, TH, TD, M.shirt, 0.12), 0, TH / 2, 0));
  const neck = new THREE.Group(); neck.position.y = TH + 0.08; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.05; neck.add(head);
  const HS = 1.45;
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 256;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  addHair(head, HS, hairStyle, M);
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.9, 0.9, 0.92, M.shirt, 0.1), 0, -0.38, 0));                      // sleeve
    shoulder.add(at(box(0.82, 0.25, 0.84, M.skin, 0.08), 0, -0.9, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.82, 0.95, 0.84, M.skin, 0.1), 0, -0.42, 0));
    const hand = new THREE.Group(); hand.position.y = -0.9; elbow.add(hand);
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.49, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.96, 1.15, 0.98, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.94, 0.95, 0.96, M.pants, 0.08), 0, -0.42, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.96, 0.32, 1.2, M.shoe, 0.1), 0, -0.1, 0.1));
    foot.add(at(box(0.98, 0.12, 1.24, M.sole, 0.05), 0, -0.3, 0.11));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);
  const g2 = faceCanvas.getContext('2d');
  let curE = null, curB = null;
  function setExpression(expr = 'neutral', blink = false) {
    if (!TOWN_EXPRESSIONS.includes(expr)) expr = 'neutral';
    if (expr === curE && blink === curB) return;
    curE = expr; curB = blink; drawFace(g2, 256, 256, expr, blink, C); faceTex.needsUpdate = true;
  }
  setExpression('neutral');
  const joints = {
    root, hips, torso, neck, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot,
  };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const rr = pose[k] || [0, 0, 0]; j.rotation.set(rr[0] || 0, rr[1] || 0, rr[2] || 0);
    }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }
  return { root, joints, hands: { L: armL.hand, R: armR.hand }, setPose, setExpression, expressions: TOWN_EXPRESSIONS, height: 5.6, colors: C };
}

// random-looking but deterministic person
export function randomTownsperson(r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  return createTownsperson({ shirt: pick(TOWN_SHIRTS), pants: pick(TOWN_PANTS), skin: pick(TOWN_SKINS), hair: pick(TOWN_HAIR), hairStyle: pick(HAIR_STYLES), hat: pick(TOWN_SHIRTS) });
}

// ---------- crowd (house rule 9) ----------
// lanes: [{ x, dir: +1 | -1, y }] — each lane has ONE walking direction, so walkers never meet head-on.
// Walkers in a lane are spaced so that, with their different speeds, they cannot catch up within `duration`.
// standers: [{ x, z, y, ry, kind: 'talk' | 'look' | 'phone' | 'idle' }] stand still with life.
// zRange: [zMin, zMax] where walkers appear. Returns { people, update(t) }.
const WALK_STRIDE = 5.2;   // travel per walkBlocky cycle (units) -> no foot sliding
// paths: [{ from: [x, z], to: [x, z], y, start }] one walker each, straight from -> to (e.g. crossing the road), stops at `to`.
// wander: sideways sway (units) so a lane of walkers does not look like a straight row from above.
export function createCrowd(scene, r, { lanes = [], perLane = 3, zRange = [-60, 60], duration = 6, speed = [2.6, 4.6], standers = [], paths = [], wander = 0.45 } = {}) {
  const people = [];
  for (const L of lanes) {
    const span = zRange[1] - zRange[0], gap = span / perLane;
    for (let i = 0; i < perLane; i++) {
      const v = speed[0] + r() * (speed[1] - speed[0]);
      const z0 = zRange[0] + gap * (i + 0.2 + r() * 0.5);
      people.push({ p: randomTownsperson(r), type: 'walk', x: L.x + (r() - 0.5) * 0.6, y: L.y ?? 0, dir: L.dir, z0, v, phase: r() });
    }
  }
  // keep walkers in one lane from overtaking: sort by start and cap each speed so the gap stays >= 4.5 units
  for (const L of lanes) {
    const lane = people.filter((q) => q.type === 'walk' && Math.abs(q.x - L.x) < 0.5).sort((a, b) => (a.z0 - b.z0) * L.dir);
    for (let i = 0; i < lane.length - 1; i++) {
      const back = lane[i], front = lane[i + 1];
      const gap = Math.abs(front.z0 - back.z0);
      const maxV = front.v + (gap - 4.5) / duration;
      if (back.v > maxV) back.v = Math.max(speed[0] * 0.8, maxV);
    }
  }
  for (const w of paths) {
    const dx = w.to[0] - w.from[0], dz = w.to[1] - w.from[1], len = Math.hypot(dx, dz);
    people.push({ p: randomTownsperson(r), type: 'path', from: w.from, dir2: [dx / len, dz / len], len, y: w.y ?? 0, start: w.start ?? 0, v: speed[0] + r() * (speed[1] - speed[0]), phase: r() });
  }
  for (const s of standers) people.push({ p: randomTownsperson(r), type: s.kind || 'idle', x: s.x, y: s.y ?? 0, z0: s.z, ry: s.ry ?? 0, phase: r() * 6 });
  for (const q of people) scene.add(q.p.root);
  function update(t) {
    people.forEach((q, i) => {
      const P = q.p.root.position;
      if (q.type === 'walk') {
        P.set(q.x + Math.sin(t * 0.7 + q.phase * 6.28) * wander, q.y, q.z0 + q.dir * q.v * t); q.p.root.rotation.y = (q.dir > 0 ? 0 : Math.PI) + Math.cos(t * 0.7 + q.phase * 6.28) * 0.08;
        q.p.setPose(walkBlocky(t, { speed: q.v / WALK_STRIDE, phase: q.phase }));
        q.p.setExpression('smile', isBlinking(t, i));
        return;
      }
      if (q.type === 'path') {
        const d = Math.min(q.len, Math.max(0, (t - q.start) * q.v)), moving = t > q.start && d < q.len;
        P.set(q.from[0] + q.dir2[0] * d, q.y, q.from[1] + q.dir2[1] * d); q.p.root.rotation.y = Math.atan2(q.dir2[0], q.dir2[1]);
        q.p.setPose(moving ? walkBlocky(t, { speed: q.v / WALK_STRIDE, phase: q.phase }) : idle(t + q.phase * 5));
        q.p.setExpression('smile', isBlinking(t, i));
        return;
      }
      P.set(q.x, q.y, q.z0); q.p.root.rotation.y = q.ry;
      const tt = t + q.phase;
      let pose = idle(tt);
      if (q.type === 'talk') pose = addPose(pose, { shoulderR: [-0.5 - Math.max(0, Math.sin(tt * 3)) * 0.5, 0, -0.2], elbowR: [-1.1, 0, 0], head: [0, Math.sin(tt * 1.7) * 0.15, 0] });
      if (q.type === 'look') pose = addPose(pose, { head: [0.15, 0.5, 0], torso: [0, 0.2, 0], shoulderR: [-1.2, 0.2, -0.1], elbowR: [-0.2, 0, 0] });
      if (q.type === 'phone') pose = addPose(pose, { head: [0.35, 0, 0], shoulderR: [-0.9, 0.35, 0], elbowR: [-1.4, 0, 0], shoulderL: [-0.9, -0.35, 0], elbowL: [-1.4, 0, 0] });
      q.p.setPose(pose);
      q.p.setExpression(q.type === 'talk' ? (Math.sin(tt * 2.3) > 0.3 ? 'happy' : 'smile') : 'neutral', isBlinking(t, i + 3));
    });
  }
  return { people, update };
}
