// NPCs for OHM STORY: blocky fantasy townsfolk, young adventurers, armoured warriors and mages.
// Same blocky build and SAME joint names as Ohm (createOhm), so every pose in actions.js works on them.
// They must never look like Ohm: no black jacket + grey hoodie + backpack combo.
//
//   createNPC({ seed, kind: 'villager' | 'adventurer' | 'warrior' | 'mage', ... })   -> { root, joints, hands, setPose, setExpression }
//   crowd(scene, createNPC, { count, area, ... })  natural crowd (rule 9): spaced, own direction/speed, some stand and talk,
//                                                  checked so nobody walks through anybody. crowd.update(t, A)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';

const cache = {};
function mat(color, { rough = 0.8, metal = 0, emissive = 0, ei = 0 } = {}) {
  const k = [color, rough, metal, emissive, ei].join('|');
  return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }));
}
const geoCache = {};
function box(w, h, d, m, r = 0.06) {
  const k = [w, h, d, r].map((x) => x.toFixed(3)).join('|');
  const geo = geoCache[k] || (geoCache[k] = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
  const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

const SKINS = [0xf3cfae, 0xe7b48c, 0xd09a6e, 0xa8714a, 0x7a4e32, 0xf6d9bf];
const HAIRS = [0x2a1a10, 0x5a3418, 0x8a5a2a, 0xd8b060, 0xb0401e, 0x1a1a1a, 0xe8e0d0, 0x4a2a5a];
const CLOTH = [0x3a6ad8, 0xc8402a, 0x3a9a5a, 0xd8a03a, 0x8a4ac8, 0x2a8a9a, 0xb85a8a, 0x6a7a3a, 0xe8e0c8, 0x9a5a2a];
const PANTS = [0x4a3a2a, 0x2a3048, 0x5a4a3a, 0x3a3a3a, 0x6a5a40];
const EXPR = ['neutral', 'happy', 'surprised', 'laugh', 'scared', 'angry', 'serious', 'sad', 'determined'];

function drawFace(g, W, H, C, expr, blink) {
  g.fillStyle = hex(C.skin); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.57, dx = W * 0.2, ew = W * 0.085, eh = H * 0.1;
  const open = blink ? 0.1 : ({ surprised: 1.3, scared: 1.25, laugh: 0.25, happy: 0.6 }[expr] ?? 1);
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    g.fillStyle = '#1c120c'; g.beginPath(); g.ellipse(cx, eyeY, ew, eh * open, 0, 0, Math.PI * 2); g.fill();
    if (open > 0.4) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - ew * 0.3, eyeY - eh * 0.3 * open, ew * 0.3, 0, 7); g.fill(); }
    g.strokeStyle = hex(C.hair); g.lineWidth = H * 0.035; g.lineCap = 'round';
    const tilt = { angry: 0.35, serious: 0.15, determined: 0.25, sad: -0.3, scared: -0.3, surprised: -0.2 }[expr] ?? 0;
    const by = eyeY - eh * 2.1 - (expr === 'surprised' || expr === 'scared' ? H * 0.03 : 0);
    g.beginPath(); g.moveTo(cx - s * ew * 0.9, by + tilt * H * 0.06); g.lineTo(cx + s * ew * 1.2, by - tilt * H * 0.04); g.stroke();
  }
  g.fillStyle = '#6a2a20'; g.strokeStyle = '#6a2a20'; g.lineWidth = H * 0.022;
  const my = H * 0.8, mw = W * 0.08; g.beginPath();
  if (expr === 'laugh') { g.ellipse(W / 2, my, mw, H * 0.06, 0, 0, Math.PI); g.fill(); }
  else if (expr === 'happy') { g.arc(W / 2, my - H * 0.03, mw * 0.9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  else if (expr === 'surprised' || expr === 'scared') { g.ellipse(W / 2, my, mw * 0.45, H * 0.045, 0, 0, 7); g.fill(); }
  else if (expr === 'sad') { g.arc(W / 2, my + H * 0.04, mw * 0.8, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else { g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke(); }
}

export function createNPC({ seed = 1, kind = 'villager', skin, hair, cloth, cloth2, pants, hairStyle, armor, helmet, cape, beard } = {}) {
  const r = rng(seed * 97 + 13);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const C = {
    skin: skin ?? pick(SKINS), hair: hair ?? pick(HAIRS), cloth: cloth ?? pick(CLOTH), cloth2: cloth2 ?? pick(CLOTH), pants: pants ?? pick(PANTS),
    leather: 0x5a3a22, metal: 0xa8b0bc, metalDark: 0x5a606c, gold: 0xc8a040,
  };
  hairStyle = hairStyle ?? pick(['short', 'spiky', 'long', 'bob', 'short', 'pony']);
  armor = armor ?? (kind === 'warrior');
  helmet = helmet ?? (kind === 'warrior' && r() < 0.6);
  cape = cape ?? (kind === 'warrior' || (kind === 'adventurer' && r() < 0.4) ? pick(CLOTH) : null);
  const M = {
    skin: mat(C.skin, { rough: 0.6 }), hair: mat(C.hair, { rough: 0.7 }), cloth: mat(C.cloth), cloth2: mat(C.cloth2), pants: mat(C.pants),
    leather: mat(C.leather, { rough: 0.85 }), metal: mat(C.metal, { rough: 0.35, metal: 0.8 }), metalDark: mat(C.metalDark, { rough: 0.4, metal: 0.7 }),
    gold: mat(C.gold, { rough: 0.35, metal: 0.8 }), shoe: mat(0x3a2a1e, { rough: 0.7 }),
  };
  const root = new THREE.Group(); root.name = 'npc';
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 1.95, TH = 2.05, TD = 1.0;
  const body = kind === 'mage' ? M.cloth : M.cloth;
  torso.add(at(box(TW, TH, TD, body, 0.12), 0, TH / 2, 0));
  torso.add(at(box(TW + 0.06, 0.24, TD + 0.06, M.leather, 0.06), 0, 0.35, 0));                     // belt
  torso.add(at(box(0.3, 0.26, 0.1, M.gold, 0.04), 0, 0.35, TD / 2 + 0.04));                         // buckle
  if (kind === 'villager') torso.add(at(box(1.1, 1.3, 0.06, M.cloth2, 0.04), 0, 0.95, TD / 2 + 0.03));   // apron / vest
  if (kind === 'adventurer') {                                                                    // leather vest + strap
    torso.add(at(box(TW + 0.04, 1.2, TD + 0.04, M.leather, 0.1), 0, TH - 0.75, 0));
    torso.add(at(box(0.22, 2.3, 0.08, M.leather, 0.03), 0, TH * 0.55, TD / 2 + 0.06, 0, 0, 0.7));
  }
  if (kind === 'mage') {                                                                          // robe skirt + collar trim
    torso.add(at(box(TW + 0.2, 1.4, TD + 0.2, M.cloth, 0.12), 0, -0.55, 0));
    torso.add(at(box(0.3, TH, 0.06, M.gold, 0.03), 0, TH / 2, TD / 2 + 0.03));
  }
  if (armor) {
    torso.add(at(box(TW + 0.14, 1.45, TD + 0.16, M.metal, 0.16), 0, TH - 0.7, 0));               // breastplate
    torso.add(at(box(0.5, 0.5, 0.08, M.gold, 0.05), 0, TH - 0.75, TD / 2 + 0.12, 0, 0, Math.PI / 4));
  }
  if (cape) { const cp = box(TW - 0.1, 2.9, 0.1, mat(cape, { rough: 0.9 }), 0.04); cp.position.set(0, TH - 1.45, -TD / 2 - 0.12); cp.rotation.x = 0.06; torso.add(cp); }

  const neck = new THREE.Group(); neck.position.y = TH - 0.02; torso.add(neck);
  neck.add(at(box(0.6, 0.3, 0.58, M.skin, 0.08), 0, 0.12, 0));
  const head = new THREE.Group(); head.position.y = 0.16; head.scale.setScalar(0.8); neck.add(head);
  const HS = 1.5;
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 });
  const hm = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, fm, M.skin]);
  hm.position.y = HS / 2; hm.castShadow = true; head.add(hm);
  // hair styles (blocky)
  const Hh = M.hair;
  if (!helmet) {
    head.add(at(box(HS + 0.1, 0.38, HS + 0.1, Hh, 0.12), 0, HS + 0.05, 0));
    if (hairStyle !== 'short') head.add(at(box(HS + 0.12, HS * 0.7, 0.3, Hh, 0.1), 0, HS * 0.62, -HS / 2 - 0.08));
    head.add(at(box(HS + 0.08, 0.28, 0.25, Hh, 0.08), 0, HS * 0.93, HS / 2 + 0.02));                // fringe
    if (hairStyle === 'spiky') for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 4), Hh); c.castShadow = true; head.add(at(c, -0.55 + i * 0.22, HS + 0.4, -0.1 + (i % 2) * 0.2, 0, 0, (i - 2.5) * 0.15)); }
    if (hairStyle === 'long') for (const s of [-1, 1]) head.add(at(box(0.25, HS * 1.1, HS * 0.8, Hh, 0.08), s * (HS / 2 + 0.06), HS * 0.42, -0.15));
    if (hairStyle === 'bob') for (const s of [-1, 1]) head.add(at(box(0.25, HS * 0.75, HS * 0.9, Hh, 0.08), s * (HS / 2 + 0.06), HS * 0.62, -0.05));
    if (hairStyle === 'pony') head.add(at(box(0.35, 1.0, 0.35, Hh, 0.12), 0, HS * 0.6, -HS / 2 - 0.35, 0.3));
    if (kind === 'mage') { const hat = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.0, 6), M.cloth2); hat.castShadow = true; head.add(at(hat, 0, HS + 1.15, -0.1, -0.12)); head.add(at(box(HS + 0.9, 0.12, HS + 0.9, M.cloth2, 0.05), 0, HS + 0.15, 0)); }
  } else {
    head.add(at(box(HS + 0.2, HS * 0.62, HS + 0.2, M.metal, 0.15), 0, HS * 0.84, 0));
    head.add(at(box(0.12, 0.7, HS + 0.25, M.metalDark, 0.04), 0, HS + 0.3, 0));                    // crest
    head.add(at(box(0.18, 0.62, 0.1, M.metalDark, 0.03), 0, HS * 0.62, HS / 2 + 0.12));            // nose guard
  }
  if (beard) head.add(at(box(HS * 0.7, 0.42, 0.12, Hh, 0.06), 0, HS * 0.15, HS / 2 + 0.04));

  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.88, 1.0, 0.9, armor ? M.metal : (kind === 'villager' ? M.cloth : M.cloth2), 0.1), 0, -0.45, 0));
    if (armor) shoulder.add(at(box(1.1, 0.4, 1.1, M.metalDark, 0.12), 0, 0.05, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.82, 0.7, 0.84, kind === 'warrior' ? M.leather : M.skin, 0.1), 0, -0.3, 0));
    const hand = new THREE.Group(); hand.position.y = -0.85; elbow.add(hand);
    hand.add(at(box(0.72, 0.5, 0.72, kind === 'warrior' ? M.leather : M.skin, 0.1), 0, -0.2, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.48, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.95, 1.1, 0.98, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.92, 0.95, 0.95, armor ? M.metalDark : M.pants, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.95, 0.4, 1.22, M.shoe, 0.1), 0, -0.12, 0.1));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);
  const g2 = fc.getContext('2d'); let cur = '';
  function setExpression(expr = 'neutral', blink = false) { const k = expr + blink; if (k === cur) return; cur = k; drawFace(g2, 256, 256, C, EXPR.includes(expr) ? expr : 'neutral', blink); ft.needsUpdate = true; }
  setExpression('neutral');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow, hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const rr = pose[k] || [0, 0, 0]; j.rotation.set(rr[0] || 0, rr[1] || 0, rr[2] || 0); }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }
  return { root, joints, hands: { L: armL.hand, R: armR.hand }, setPose, setExpression, colors: C, kind, height: 5.6 };
}

// Hand-held props for NPCs (static): 'sword', 'staff', 'spear', 'shield'
export function giveProp(npc, kind, { side = 'R', glow = null } = {}) {
  const hand = npc.hands[side], g = new THREE.Group(); g.position.y = -0.3; hand.add(g);
  const steel = mat(0xc8d0da, { rough: 0.3, metal: 0.85 }), wood = mat(0x6a4626, { rough: 0.85 });
  const glowM = glow ? new THREE.MeshBasicMaterial({ color: new THREE.Color(glow).multiplyScalar(2.2), toneMapped: false }) : steel;
  if (kind === 'sword') { g.add(at(box(0.14, 2.2, 0.06, glow ? glowM : steel, 0.03), 0, 0, 1.3, Math.PI / 2)); g.add(at(box(0.7, 0.12, 0.16, mat(0x3a3a40), 0.03), 0, 0, 0.22)); }
  if (kind === 'staff') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), wood), 0, 0.9, 0)); const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), glowM); g.add(at(orb, 0, 3.1, 0)); }
  if (kind === 'spear') { g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5, 6), wood), 0, 1.0, 0)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.8, 4), steel), 0, 3.9, 0)); }
  if (kind === 'shield') { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.14, 14), mat(npc.colors.cloth2, { rough: 0.6 })); sh.rotation.z = Math.PI / 2; sh.castShadow = true; g.add(at(sh, side === 'L' ? 0.45 : -0.45, 0.1, 0)); }
  return g;
}

// ---------------------------------------------------------------- natural crowd (rule 9)
// Each person is a stander (idle, chatting in a pair, looking at something) or a walker on its own straight path
// with its own speed and direction. Paths are simulated at setup over [0, dur] and re-rolled when two people
// would come closer than `minGap` (no walking through each other, no clumps).
export function crowd(scene, createNPCfn, { count = 14, center = [0, 0], area = [40, 30], dur = 10, seed = 5, minGap = 2.6, kinds = ['villager', 'adventurer', 'villager', 'mage', 'warrior'], walkFrac = 0.55, avoid = () => false, faceTo = null, npcOpts = {} } = {}) {
  const r = rng(seed), people = [];
  const inArea = () => [center[0] + (r() - 0.5) * area[0], center[1] + (r() - 0.5) * area[1]];
  const posAt = (p, t) => {
    if (!p.walk) return p.p0;
    const tt = Math.max(0, t - p.delay);
    return [p.p0[0] + Math.sin(p.dir) * p.speed * tt, p.p0[1] + Math.cos(p.dir) * p.speed * tt];
  };
  const ok = (cand) => {
    for (let t = 0; t <= dur; t += 0.25) {
      const a = posAt(cand, t);
      if (avoid(a[0], a[1])) return false;
      for (const q of people) { const b = posAt(q, t); const gap = (cand.pair && cand.pair === q) ? 1.9 : minGap; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < gap) return false; }
    }
    return true;
  };
  for (let i = 0; i < count; i++) {
    let placed = null;
    for (let tries = 0; tries < 80 && !placed; tries++) {
      const walk = r() < walkFrac;
      const cand = { walk, p0: inArea(), dir: r() * Math.PI * 2, speed: 1.6 + r() * 2.2, delay: r() < 0.3 ? r() * 2 : 0, ph: r() * 10, mood: r() };
      // standers: half of them talk with the previous stander (face each other)
      const prev = people[people.length - 1];
      if (!walk && prev && !prev.walk && !prev.pair && r() < 0.6) { cand.pair = prev; cand.p0 = [prev.p0[0] + Math.sin(prev.dir) * 2.4, prev.p0[1] + Math.cos(prev.dir) * 2.4]; cand.dir = prev.dir + Math.PI; }
      if (ok(cand)) placed = cand;
    }
    if (!placed) continue;
    if (placed.pair) placed.pair.pair = placed;
    const npc = createNPCfn({ seed: seed * 31 + i, kind: kinds[i % kinds.length], ...npcOpts });
    scene.add(npc.root); placed.npc = npc; people.push(placed);
  }
  return {
    people,
    // expr: force one expression for everyone (e.g. 'scared'); over: pose added on top for standers (e.g. look up); run: walkers run
    update(t, A, { heightAt = () => 0, expr = null, over = null, run = false } = {}) {
      for (const p of people) {
        const [x, z] = posAt(p, t), moving = p.walk && t > p.delay;
        p.npc.root.position.set(x, heightAt(x, z), z);
        let yaw = p.dir;
        if (!p.walk && faceTo && !p.pair) yaw = Math.atan2(faceTo[0] - x, faceTo[1] - z) + Math.sin(t * 0.3 + p.ph) * 0.3;
        p.npc.root.rotation.y = yaw;
        const talk = p.pair ? { head: [Math.sin(t * 2.2 + p.ph) * 0.06, 0, 0], shoulderR: [-0.3 - 0.3 * Math.max(0, Math.sin(t * 1.7 + p.ph)), 0, -0.15], elbowR: [-0.8, 0, 0] } : {};
        const base = moving ? A.walk(t + p.ph, { speed: p.speed * (run ? 0.3 : 0.42), run }) : A.addPose(A.POSES.relaxed, A.addPose(A.idle(t + p.ph), over || talk));
        p.npc.setPose(base);
        p.npc.setExpression(expr || (p.pair && Math.sin(t * 0.9 + p.ph) > 0.3 ? 'happy' : 'neutral'), A.isBlinking(t, p.ph * 10));
      }
    },
  };
}
