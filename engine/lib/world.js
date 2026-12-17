// World kit: reusable story pieces for OHM STORY (characters other than Ohm, buildings, elemental effects,
// props, titles). Everything animated exposes update(t, ...) and depends only on t (deterministic).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';
import * as N from './nature.js';
export { N as nature };
export { THREE };

// ---------- materials & blocks ----------
const cache = {};
export function mat(color, { rough = 0.8, metal = 0, emissive = 0x000000, ei = 1, opacity = 1, side } = {}) {
  const k = [color, rough, metal, emissive, ei, opacity, side].join('|');
  if (cache[k]) return cache[k];
  return (cache[k] = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei,
    transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: side ?? THREE.FrontSide,
  }));
}
// glowing material (blooms): black base, bright emissive
export const glowMat = (color, ei = 2.5, opacity = 1) => mat(0x000000, { emissive: color, ei, opacity, rough: 1 });

export function box(w, h, d, material, r = 0.06) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.max(0.001, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), material);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function at(o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
const col = (c) => (typeof c === 'number' ? c : new THREE.Color(c).getHex());
const shade = (c, l) => new THREE.Color(c).offsetHSL(0, 0, l).getHex();

// ---------- other characters (same rig/joint names as Ohm, so POSES/walk/idle work) ----------
function drawNpcFace(g, S, expr, blink, o) {
  g.fillStyle = '#' + new THREE.Color(o.skin).getHexString(); g.fillRect(0, 0, S, S);
  const ink = '#1d140e';
  const eyeY = S * 0.46, ex = S * 0.22;
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
  // brows
  g.lineWidth = S * 0.045;
  const browTilt = { angry: 0.09, shocked: -0.07, scared: -0.08, neutral: 0.02, happy: -0.02, stern: 0.06 }[expr] ?? 0;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(S / 2 + s * (ex + S * 0.11), eyeY - S * 0.13 - browTilt * S * -0.0);
    g.lineTo(S / 2 + s * (ex - S * 0.09), eyeY - S * 0.13 + browTilt * S);
    g.stroke();
  }
  // eyes
  for (const s of [-1, 1]) {
    const cx = S / 2 + s * ex;
    if (blink) { g.fillRect(cx - S * 0.07, eyeY - S * 0.01, S * 0.14, S * 0.03); continue; }
    const h = expr === 'shocked' || expr === 'scared' ? 0.15 : 0.11;
    g.fillStyle = '#ffffff'; g.fillRect(cx - S * 0.075, eyeY - S * h / 2, S * 0.15, S * h);
    g.fillStyle = '#' + new THREE.Color(o.eyeColor).getHexString();
    g.fillRect(cx - S * 0.045, eyeY - S * (h / 2 - 0.02), S * 0.09, S * (h - 0.03));
    g.fillStyle = ink;
  }
  // mouth
  g.lineWidth = S * 0.035;
  g.beginPath();
  const my = S * 0.72;
  if (expr === 'shocked' || expr === 'scared') { g.fillRect(S / 2 - S * 0.06, my - S * 0.05, S * 0.12, S * 0.1); }
  else if (expr === 'happy') { g.arc(S / 2, my - S * 0.05, S * 0.09, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  else if (expr === 'angry' || expr === 'stern') { g.moveTo(S / 2 - S * 0.09, my + S * 0.015); g.lineTo(S / 2 + S * 0.09, my - S * 0.01); g.stroke(); }
  else { g.moveTo(S / 2 - S * 0.07, my); g.lineTo(S / 2 + S * 0.07, my); g.stroke(); }
}

export function createNPC(o = {}) {
  o = {
    skin: 0xf0c49c, shirt: 0x7a5a3a, pants: 0x3a3a48, shoes: 0x2a2420, hair: 0x3a2818, eyeColor: 0x3a2a1a,
    crown: null, cape: null, robe: null, beard: null, helmet: null, glowEyes: null, trim: 0xd4af37, sash: null, ...o,
  };
  const M = {
    skin: mat(o.skin, { rough: 0.6 }), shirt: mat(o.shirt), pants: mat(o.pants), shoes: mat(o.shoes),
    hair: mat(o.hair, { rough: 0.7 }), trim: mat(o.trim, { metal: 0.7, rough: 0.35 }),
  };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.0, TH = 2.05, TD = 1.0;
  torso.add(at(box(TW, TH, TD, M.shirt, 0.1), 0, TH / 2, 0));
  if (o.sash) torso.add(at(box(TW + 0.04, 0.3, TD + 0.04, mat(o.sash), 0.05), 0, 0.35, 0));
  if (o.robe) {
    torso.add(at(box(0.36, TH * 0.92, 0.05, M.trim, 0.02), 0, TH * 0.48, TD / 2 + 0.02));
    torso.add(at(box(TW + 0.1, 0.25, TD + 0.1, M.trim, 0.05), 0, TH - 0.05, 0));
  }
  let capeMesh = null;
  if (o.cape) {
    capeMesh = new THREE.Group(); capeMesh.position.set(0, TH, -TD / 2 - 0.08); torso.add(capeMesh);
    capeMesh.add(at(box(TW + 0.3, 4.1, 0.14, mat(o.cape, { rough: 0.9 }), 0.05), 0, -2.05, 0));
    capeMesh.add(at(box(TW + 0.45, 0.35, 0.5, mat(shade(o.cape, 0.12)), 0.1), 0, -0.05, 0.12));
  }
  const neck = new THREE.Group(); neck.position.y = TH + 0.1; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.05; neck.add(head);
  const HS = 1.45;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const hm = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  hm.position.y = HS / 2; hm.castShadow = true; head.add(hm);
  if (!o.helmet) {
    head.add(at(box(HS + 0.1, 0.38, HS + 0.1, M.hair, 0.12), 0, HS - 0.02, 0));
    head.add(at(box(HS + 0.1, HS * 0.7, 0.25, M.hair, 0.1), 0, HS * 0.62, -HS / 2 - 0.05));
  }
  if (o.beard) {
    head.add(at(box(HS * 0.86, 0.32, 0.2, mat(o.beard), 0.1), 0, 0.12, HS / 2 + 0.05));
    head.add(at(box(HS * 0.45, 0.4, 0.2, mat(o.beard), 0.1), 0, -0.12, HS / 2 + 0.03));
  }
  if (o.crown) {
    const cm = mat(o.crown, { metal: 0.85, rough: 0.25 });
    head.add(at(box(HS + 0.14, 0.28, HS + 0.14, cm, 0.04), 0, HS + 0.25, 0));
    for (const [cx, cz] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
      const sp = box(0.22, cx && cz ? 0.5 : 0.36, 0.22, cm, 0.04);
      head.add(at(sp, cx * 0.68, HS + (cx && cz ? 0.6 : 0.53), cz * 0.68));
    }
    if (o.gem) { const g = box(0.24, 0.24, 0.08, glowMat(o.gem, 2.2), 0.04); head.add(at(g, 0, HS + 0.27, HS / 2 + 0.1)); }
  }
  if (o.helmet) {
    const hmM = mat(o.helmet, { metal: 0.6, rough: 0.4 });
    head.add(at(box(HS + 0.18, HS + 0.12, HS + 0.18, hmM, 0.12), 0, HS / 2 + 0.06, 0));
    head.add(at(box(HS * 0.9, 0.16, 0.06, mat(0x050505), 0.02), 0, HS * 0.55, HS / 2 + 0.11));     // visor slit
    head.add(at(box(0.25, 0.5, 1.1, hmM, 0.06), 0, HS + 0.32, -0.05));                              // crest
  }
  if (o.glowEyes) {
    for (const s of [-1, 1]) head.add(at(box(0.22, 0.09, 0.05, glowMat(o.glowEyes, 4), 0.02), s * 0.3, HS * 0.56, HS / 2 + 0.14));
  }
  function limbArm(side) {
    const sh = new THREE.Group(); sh.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(sh);
    sh.add(at(box(0.9, 1.0, 0.92, M.shirt, 0.1), 0, -0.45, 0));
    if (o.helmet) sh.add(at(box(1.05, 0.45, 1.05, mat(o.helmet, { metal: 0.6, rough: 0.4 }), 0.1), 0, -0.1, 0)); // pauldron
    const el = new THREE.Group(); el.position.y = -0.95; sh.add(el);
    el.add(at(box(0.86, 0.85, 0.88, M.shirt, 0.1), 0, -0.4, 0));
    const hand = new THREE.Group(); hand.position.y = -0.9; el.add(hand);
    hand.add(at(box(0.74, 0.48, 0.74, o.helmet ? mat(0x1a1a1e) : M.skin, 0.1), 0, -0.2, 0));
    return { sh, el, hand };
  }
  const aL = limbArm(1), aR = limbArm(-1);
  function limbLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.98, 1.12, 1.0, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.98, 1.0, 1.0, M.pants, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.98, 0.42, 1.25, M.shoes, 0.08), 0, -0.2, 0.1));
    return { hip, knee, foot };
  }
  const lL = limbLeg(1), lR = limbLeg(-1);
  if (o.robe) { // long robe skirt hanging from the hips
    hips.add(at(box(2.15, 2.3, 1.2, mat(o.robe), 0.12), 0, -1.12, 0));
    hips.add(at(box(2.2, 0.16, 1.25, M.trim, 0.04), 0, -2.2, 0));
  }
  const g2 = cv.getContext('2d'); let cur = '';
  function setExpression(expr = 'neutral', blink = false) {
    const k = expr + blink; if (k === cur) return; cur = k;
    drawNpcFace(g2, 256, expr, blink, o); tex.needsUpdate = true;
  }
  setExpression('neutral');
  const joints = { hips, torso, neck, head, shoulderL: aL.sh, elbowL: aL.el, shoulderR: aR.sh, elbowR: aR.el,
    hipL: lL.hip, kneeL: lL.knee, footL: lL.foot, hipR: lR.hip, kneeR: lR.knee, footR: lR.foot };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0], r[1], r[2]); }
    hips.position.y = 2.45 + (pose.hipsY || 0);
    if (capeMesh) capeMesh.rotation.x = 0.06 + (pose.capeSway || 0);
  }
  return { root, joints, hands: { L: aL.hand, R: aR.hand }, setPose, setExpression, cape: capeMesh, height: 5.6 };
}

// the hand group of Ohm (for attaching props / glow)
export function ohmHand(ohm, side = 'R') {
  const el = ohm.joints['elbow' + side];
  return el.children.filter((c) => c.isGroup).slice(-1)[0] || el;
}

// Presets for this saga
export const KINGS = {
  fire:  { shirt: 0x9a1f12, robe: 0x7a140c, cape: 0xd8401a, crown: 0xe8b030, gem: 0xff5a1a, beard: 0x2a120a, hair: 0x2a120a, skin: 0xe8b48c },
  water: { shirt: 0x1d4f9a, robe: 0x143a78, cape: 0x2a8ad8, crown: 0xd8e4ff, gem: 0x4ad8ff, beard: 0xdfe8f0, hair: 0xdfe8f0, skin: 0xf0c8a8 },
  wind:  { shirt: 0x3a8a5a, robe: 0x2a6a44, cape: 0x9ae0b0, crown: 0xf0f0d0, gem: 0x9affc0, hair: 0xcfd8c8, skin: 0xf4d2b0 },
  earth: { shirt: 0x7a5426, robe: 0x5a3c18, cape: 0xb07a30, crown: 0xc8a050, gem: 0xffb040, beard: 0x3a2818, hair: 0x2a1c10, skin: 0xc8946a },
};
export const createKing = (el) => createNPC(KINGS[el]);
export const createSoldier = (seed = 0) => createNPC({ shirt: 0x24242c, pants: 0x18181e, shoes: 0x0a0a0a, skin: 0x222226, helmet: 0x3a3a46, glowEyes: 0xff1a1a, sash: 0x5a0a0a, seed });
const VILLAGER = [
  { shirt: 0x8a6a3a, pants: 0x4a3a2a, hair: 0x2a1a10, sash: 0x5a3a1a },
  { shirt: 0x5a7a9a, pants: 0x3a3a4a, hair: 0x101010, skin: 0xd8a880 },
  { shirt: 0xa04a3a, pants: 0x3a2a2a, hair: 0x6a3a1a, skin: 0xf4cca8 },
  { shirt: 0x6a8a4a, pants: 0x4a4a3a, hair: 0x3a2a20, skin: 0xc8946a },
];
export const createVillager = (i = 0) => createNPC(VILLAGER[i % VILLAGER.length]);

// ---------- props ----------
export function spear(len = 6) {
  const g = new THREE.Group();
  g.add(at(N.mesh(new THREE.CylinderGeometry(0.07, 0.08, len, 10), N.envMat('wood', 0x3a2a1a, { local: true })), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 4), mat(0x8a8a96, { metal: 0.8, rough: 0.3 })), 0, len / 2 + 0.4, 0));
  return g;
}
export function torch() {
  const g = new THREE.Group();
  g.add(at(N.mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.6, 10), N.envMat('wood', 0x3a2a1a, { local: true })), 0, 0, 0));
  const f = fire(g, { x: 0, y: 0.8, z: 0, n: 8, size: 0.35, h: 0.9, light: 5, seed: 3 });
  g.userData.fire = f; return g;
}

// ---------- buildings & landscape (realistic: smooth shapes, stone / plaster / tile textures) ----------
function flagCloth(color) {
  const g = new THREE.PlaneGeometry(1.3, 0.75, 10, 4); g.translate(0.65, 0, 0);
  const m = new THREE.Mesh(g, N.envMat('fabric', color, { emissive: color, ei: 0.2, side: THREE.DoubleSide, local: true })); m.castShadow = true;
  const base = g.attributes.position.array.slice();
  m.userData.wave = (t, ph) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = base[i]; p[i + 2] = Math.sin(x * 4 - t * 6 + ph) * 0.12 * x; p[i + 1] = base[i + 1] - x * x * 0.05; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  return m;
}
export function castle(scene, x, z, { wall = 0x8a8a92, roof = 0xb03020, flag = 0xff4020, s = 1, seed = 1, windowGlow = 0xffc070 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s * 2);   // x2: castles tower over the characters
  const W = N.envMat('brick', wall), Wd = N.envMat('brick', shade(wall, -0.06)), R = N.envMat('roof', roof), wood = N.envMat('wood', 0x4a3220);
  const M = (geo, m) => N.mesh(geo, m);
  // curtain walls around a courtyard
  for (const [w, d, px, pz] of [[9, 1, 0, 3.5], [9, 1, 0, -3.5], [1, 7, -4.5, 0], [1, 7, 4.5, 0]]) g.add(at(M(new THREE.BoxGeometry(w, 6, d), W), px, 3, pz));
  g.add(at(M(new THREE.BoxGeometry(8.4, 0.3, 6.4), N.envMat('tiles', 0x8a8478)), 0, 0.15, 0));
  // keep with hip roof
  g.add(at(M(new THREE.BoxGeometry(5, 10, 4.5), Wd), 0, 5, -0.5));
  g.add(at(M(new THREE.BoxGeometry(5.4, 0.4, 4.9), W), 0, 10.1, -0.5));
  const keepRoof = M(new THREE.ConeGeometry(3.8, 4, 4, 1), R); keepRoof.rotation.y = Math.PI / 4; keepRoof.scale.z = 0.9; g.add(at(keepRoof, 0, 12.3, -0.5)); keepRoof.rotation.y = Math.PI / 4;
  // merlons on the walls
  const mg = new THREE.BoxGeometry(0.7, 0.8, 1.1);
  for (let i = -3.6; i <= 3.6; i += 1.2) for (const zz of [3.5, -3.5]) g.add(at(M(mg, W), i, 6.4, zz));
  for (let i = -2.4; i <= 2.4; i += 1.2) for (const xx of [-4.5, 4.5]) g.add(at(M(mg, W), xx, 6.4, i, 0, Math.PI / 2, 0));
  // round corner towers with conical roofs and flags
  const flags = [];
  for (const [tx, tz] of [[-4.5, 3.5], [4.5, 3.5], [-4.5, -3.5], [4.5, -3.5]]) {
    g.add(at(M(new THREE.CylinderGeometry(1.3, 1.45, 8.5, 28), W), tx, 4.25, tz));
    g.add(at(M(new THREE.CylinderGeometry(1.6, 1.4, 0.6, 28), Wd), tx, 8.7, tz));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.add(at(M(new THREE.BoxGeometry(0.5, 0.6, 0.45), W), tx + Math.cos(a) * 1.4, 9.3, tz + Math.sin(a) * 1.4, 0, -a, 0)); }
    g.add(at(M(new THREE.ConeGeometry(1.75, 3.4, 32), R), tx, 10.9, tz));
    g.add(at(M(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), N.envMat('wood', 0x2a2a2a)), tx, 13.3, tz));
    const fl = new THREE.Group(); fl.position.set(tx, 13.8, tz); g.add(fl); const cl = flagCloth(flag); fl.add(cl); flags.push({ fl, cl });
    for (const a of [0.6, 2.2, 3.9, 5.4]) g.add(at(N.mesh(new THREE.BoxGeometry(0.22, 0.7, 0.1), glowMat(windowGlow, 1.4)), tx + Math.cos(a) * 1.33, 5.5, tz + Math.sin(a) * 1.33, 0, -a + Math.PI / 2, 0));
  }
  // arched gate with wooden doors
  g.add(at(M(new THREE.BoxGeometry(2.4, 2.6, 0.3), wood), 0, 1.3, 4.02));
  const arch = M(new THREE.CylinderGeometry(1.2, 1.2, 0.3, 24, 1, false, -Math.PI / 2, Math.PI), wood); g.add(at(arch, 0, 2.6, 4.02, -Math.PI / 2, 0, 0));
  const archStone = M(new THREE.TorusGeometry(1.35, 0.22, 8, 24, Math.PI), Wd); g.add(at(archStone, 0, 2.6, 4.05));
  const wm = glowMat(windowGlow, 1.6), r = rng(seed * 7);
  for (let i = 0; i < 6; i++) g.add(at(N.mesh(new THREE.BoxGeometry(0.4, 0.9, 0.08), r() < 0.8 ? wm : mat(0x111111)), -1.6 + (i % 3) * 1.6, 6.5 + Math.floor(i / 3) * 2, 1.76));
  scene.add(g);
  return { group: g, update(t) { flags.forEach(({ fl, cl }, i) => { fl.rotation.y = Math.sin(t * 0.7 + i) * 0.3; cl.userData.wave(t, i); }); } };
}

export function house(scene, x, z, { wall = 0xc8b48a, roof = 0x8a3a2a, s = 1, ry = 0, lit = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s * 2.6); g.rotation.y = ry;   // door ≈ character height
  const P = N.envMat('plaster', wall), T = N.envMat('wood', 0x4a3020);
  g.add(at(N.mesh(new THREE.BoxGeometry(4, 3, 3.6), P), 0, 1.8, 0));
  g.add(at(N.mesh(new THREE.BoxGeometry(4.2, 0.3, 3.8), N.envMat('rock', 0x7a7468)), 0, 0.15, 0));                 // stone footing
  g.add(at(N.mesh(new THREE.BoxGeometry(1.5, 0.15, 0.5), N.envMat('rock', 0x7a7468)), 0, 0.08, 2.05));             // door step
  for (const [px, pz] of [[-2, 1.8], [2, 1.8], [-2, -1.8], [2, -1.8]]) g.add(at(N.mesh(new THREE.BoxGeometry(0.2, 3, 0.2), T), px, 1.8, pz)); // timber frame
  for (const pz of [1.82, -1.82]) g.add(at(N.mesh(new THREE.BoxGeometry(4.1, 0.16, 0.12), T), 0, 3.25, pz));
  const rf = N.gableRoof(4, 3.6, 2.1, N.envMat('roof', roof), P, 0.4); g.add(at(rf, 0, 3.3, 0));
  g.add(at(N.mesh(new THREE.BoxGeometry(0.55, 1.6, 0.55), N.envMat('brick', 0x7a6a5a)), 1.1, 4.6, -0.6));               // chimney
  g.add(at(N.mesh(new THREE.BoxGeometry(1.1, 2.2, 0.12), T), 0, 1.4, 1.82));                                       // door
  g.add(at(N.mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xb09040, { metal: 0.8, rough: 0.3 })), 0.38, 1.35, 1.9));
  for (const s2 of [-1, 1]) {
    g.add(at(N.mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), lit ? glowMat(0xffb060, 1.4) : mat(0x1a1a1a, { rough: 0.2 })), s2 * 1.3, 2.1, 1.83));
    g.add(at(N.mesh(new THREE.BoxGeometry(0.9, 0.1, 0.16), T), s2 * 1.3, 1.7, 1.86));
    g.add(at(N.mesh(new THREE.BoxGeometry(0.05, 0.7, 0.1), T), s2 * 1.3, 2.1, 1.86));
  }
  scene.add(g); return g;
}

export const mountain = N.mountain;
export const floatingIsland = N.floatingIsland;
export function ground2(scene, { size = 200, color = 0x4a7a3a, ...o } = {}) { return N.ground(scene, { size, color, ...o }); }

// ---------- elemental effects ----------
// Fire: soft glowing flame sprites that rise, shrink and fade. dark:true = black fire with violet edges.
export function fire(parent, { x = 0, y = 0, z = 0, n = 18, size = 1, h = 3, spread = 0.6, light = 8, seed = 1, speed = 1, dark = false,
  c1 = 0xffe080, c2 = 0xff3a00 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const r = rng(seed * 101 + 7), parts = [], tex = N.flameTexture();
  const A = new THREE.Color(dark ? 0x9a3aff : c1), B = new THREE.Color(dark ? 0x2a0050 : c2);
  const total = Math.round(n * 1.6);
  for (let i = 0; i < total; i++) {
    const isCore = dark && i % 2 === 0;
    const m = new THREE.SpriteMaterial({ map: tex, color: isCore ? 0x060008 : A.clone(), transparent: true, depthWrite: false, opacity: isCore ? 0.9 : 1,
      blending: isCore ? THREE.NormalBlending : THREE.AdditiveBlending, rotation: (r() - 0.5) * 0.5 });
    const b = new THREE.Sprite(m); g.add(b);
    parts.push({ b, m, ph: r(), ox: (r() - 0.5) * spread, oz: (r() - 0.5) * spread, sp: 0.8 + r() * 0.6, rot: r() * 6, core: isCore, w: 0.8 + r() * 0.5 });
  }
  const pl = light ? new THREE.PointLight(dark ? 0x8a2aff : 0xff7a30, light, 14 * size, 1.5) : null;
  if (pl) { pl.position.y = h * 0.4; g.add(pl); }
  const tmp = new THREE.Color();
  return {
    group: g, light: pl,
    update(t, k = 1) {
      for (const p of parts) {
        const life = (t * speed * p.sp * 0.9 + p.ph) % 1;
        const s = size * Math.sin(Math.min(1, life * 1.4 + 0.15) * Math.PI) * 1.25 * k * (p.core ? 0.8 : 1);
        p.b.scale.set(Math.max(0.001, s * p.w), Math.max(0.001, s * 1.7), 1);
        p.b.position.set(p.ox * (1 - life * 0.6) + Math.sin(t * 3 + p.rot) * 0.12 * size, life * h * k + s * 0.5, p.oz * (1 - life * 0.6));
        if (!p.core) { tmp.copy(A).lerp(B, Math.min(1, life * 1.3)).multiplyScalar(1.6); p.m.color.copy(tmp); p.m.opacity = (1 - life) * 0.9; }
        else p.m.opacity = (1 - life) * 0.85;
      }
      if (pl) pl.intensity = light * k * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7.3));
    },
  };
}

// Water surface (smooth waves). freeze(k) lets the waves stop for "the rivers stopped flowing".
export function water(scene, { w = 60, d = 60, seg = 48, color = 0x2a7ad0, y = 0, x = 0, z = 0, amp = 0.35, opacity = 0.92 } = {}) {
  seg = Math.max(seg, 80);
  const geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.15, transparent: opacity < 1, opacity });
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.receiveShadow = true; scene.add(mesh);
  return {
    mesh, material: m,
    update(t, { a = amp, flow = 1.2 } = {}) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const X = base[i], Z = base[i + 2];
        p[i + 1] = (Math.sin(X * 0.45 + t * flow * 1.8) * 0.5 + Math.sin(Z * 0.6 - t * flow * 1.3) * 0.35 + Math.sin((X + Z) * 0.3 + t * flow) * 0.25
          + Math.sin(X * 1.7 - Z * 1.3 + t * flow * 2.6) * 0.08) * a;
      }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    },
  };
}

// Tornado / storm: a funnel of dust clouds with rocks, planks and leaves spiralling up.
export function tornado(scene, { x = 0, z = 0, h = 22, n = 140, color = 0x8a8f98, seed = 3, r0 = 1, r1 = 7 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(seed), items = [], puff = N.puffTexture();
  const rockM = N.envMat('rock', 0x6a6660, { local: true }), woodM = N.envMat('wood', 0x6a4a30, { local: true }), leafM = mat(0x4a8a4a);
  for (let i = 0; i < n; i++) {
    let b;
    if (i % 3 !== 0) { b = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: new THREE.Color(color).offsetHSL(0, 0, (r() - 0.5) * 0.1), transparent: true, opacity: 0.55, depthWrite: false, rotation: r() * 6 })); b.userData.puff = 2 + r() * 3; }
    else if (i % 9 === 0) b = N.mesh(new THREE.BoxGeometry(1.4, 0.12, 0.35), woodM);
    else if (i % 15 === 0) b = N.mesh(new THREE.PlaneGeometry(0.4, 0.25), leafM);
    else { b = N.mesh(N.rockGeo(i), rockM); b.scale.setScalar(0.2 + r() * 0.4); }
    g.add(b); items.push({ b, hy: r(), a: r() * 6.28, sp: 0.6 + r() * 0.8 });
  }
  return {
    group: g,
    update(t, k = 1) {
      for (const it of items) {
        const yk = (it.hy + t * 0.05 * it.sp) % 1;
        const rad = (r0 + (r1 - r0) * yk * yk) * k;
        const a = it.a + t * (3.2 - yk * 1.6) * it.sp;
        it.b.position.set(Math.cos(a) * rad + Math.sin(t + yk * 4) * 0.8 * yk, yk * h * Math.max(0.3, k), Math.sin(a) * rad);
        if (it.b.userData.puff) { const s = it.b.userData.puff * (0.6 + yk * 1.4) * k; it.b.scale.set(s, s, 1); }
        else it.b.rotation.set(t * it.sp * 2, a, t);
        it.b.visible = k > 0.02;
      }
    },
  };
}

// Ground crack: a jagged glowing fissure that opens along x, with rock slabs heaving up.
export function crack(scene, { x = 0, z = 0, len = 30, seed = 2, color = 0xff5a10, ground = 0x6a5a42 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(seed), segs = [], chunks = [];
  let px = -len / 2, pz = 0;
  const N_ = 18;
  for (let i = 0; i < N_; i++) {
    const nx = px + len / N_, nz = (r() - 0.5) * 3;
    const L = Math.hypot(nx - px, nz - pz), ang = Math.atan2(nz - pz, nx - px);
    const s = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.3, 1), glowMat(color, 3));
    s.position.set((px + nx) / 2, 0.02, (pz + nz) / 2); s.rotation.y = -ang; g.add(s);
    segs.push({ s, at: i / N_ });
    for (const side of [-1, 1]) {
      const c = N.mesh(N.rockGeo(i * 2 + side + 3), N.envMat('rock', shade(ground, (r() - 0.5) * 0.08), { local: true }));
      c.scale.set(0.8 + r() * 0.9, 0.5 + r() * 0.6, 0.7 + r() * 0.7);
      c.userData = { x: (px + nx) / 2 + (r() - 0.5), z: (pz + nz) / 2 + side * (1.1 + r() * 0.8), side, at: i / N_, rx: r() };
      g.add(c); chunks.push(c);
    }
    px = nx; pz = nz;
  }
  const pl = new THREE.PointLight(color, 0, 30, 1.4); pl.position.y = 2; g.add(pl);
  return {
    group: g,
    update(t, k) { // k 0..1 = how far the crack has travelled/opened
      for (const { s, at: a } of segs) { const v = Math.max(0, Math.min(1, (k * 1.3 - a) * 4)); s.scale.set(Math.max(0.001, v), 1, 0.2 + v * 1.4); }
      for (const c of chunks) {
        const u = c.userData, v = Math.max(0, Math.min(1, (k * 1.3 - u.at) * 3));
        c.position.set(u.x, -0.1 + v * (0.4 + u.rx) + Math.sin(t * 20 + u.rx * 9) * 0.04 * v, u.z + u.side * v * 0.9);
        c.rotation.set(u.side * v * 0.35, u.rx * 6, u.side * v * 0.15 * (u.rx - 0.5));
      }
      pl.intensity = k * 25;
    },
  };
}

// Swirling leaves / wind streaks around a point.
export function windSwirl(scene, { x = 0, y = 0, z = 0, n = 70, r = 6, h = 8, color = 0x9ae07a, seed = 4 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const rr = rng(seed), items = [];
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, -0.18); leafShape.quadraticCurveTo(0.14, 0, 0, 0.18); leafShape.quadraticCurveTo(-0.14, 0, 0, -0.18);
  const leafG = new THREE.ShapeGeometry(leafShape, 4);
  for (let i = 0; i < n; i++) {
    const streak = i % 3 === 0;
    const b = new THREE.Mesh(streak ? new THREE.PlaneGeometry(1.8, 0.04) : leafG,
      streak ? glowMat(0xe8fff0, 1.2, 0.5) : mat(i % 2 ? color : shade(color, 0.1), { side: THREE.DoubleSide }));
    if (streak) { b.material = b.material.clone(); b.material.side = THREE.DoubleSide; }
    g.add(b); items.push({ b, a: rr() * 6.28, y: rr() * h, rad: r * (0.4 + rr() * 0.7), sp: 0.6 + rr() });
  }
  return {
    group: g,
    update(t, k = 1) {
      for (const it of items) {
        const a = it.a + t * it.sp * 1.6;
        it.b.position.set(Math.cos(a) * it.rad, it.y + Math.sin(t * it.sp + it.a) * 0.8, Math.sin(a) * it.rad);
        it.b.rotation.set(t * it.sp, -a, Math.sin(t + it.a));
        it.b.scale.setScalar(Math.max(0.001, k));
      }
    },
  };
}

// Rising rocks (earth power).
export function risingRocks(scene, { x = 0, z = 0, n = 10, r = 5, color = 0x8a6a4a, seed = 6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const rr = rng(seed), items = [];
  for (let i = 0; i < n; i++) {
    const s = 0.6 + rr() * 1.2, b = N.mesh(N.rockGeo(i + seed), N.envMat('rock', shade(color, (rr() - 0.5) * 0.1), { local: true }));
    b.scale.set(s * 0.7, s * 0.6, s * 0.7);
    const a = (i / n) * 6.28 + rr() * 0.4;
    g.add(b); items.push({ b, x: Math.cos(a) * r * (0.6 + rr() * 0.5), z: Math.sin(a) * r * (0.6 + rr() * 0.5), d: rr() * 0.4, top: 2 + rr() * 4, ph: rr() * 6 });
  }
  return {
    group: g,
    update(t, k) {
      for (const it of items) {
        const v = Math.max(0, Math.min(1, (k - it.d) / 0.6));
        const e = 1 - Math.pow(1 - v, 3);
        it.b.position.set(it.x, -1 + e * (it.top + 1) + Math.sin(t * 2 + it.ph) * 0.2 * e, it.z);
        it.b.rotation.set(t * 0.4 * e + it.ph, t * 0.3 * e, 0);
      }
    },
  };
}

// Scroll (message / treaty). open(k) unrolls it. Thai text drawn on a canvas.
export function scroll({ lines = [], w = 3, h = 4, paper = '#e9dcb8', ink = '#3a1a0a', glowInk = false } = {}) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
  const c = cv.getContext('2d');
  c.fillStyle = paper; c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = 'rgba(80,40,10,0.35)'; c.lineWidth = 10; c.strokeRect(18, 18, cv.width - 36, cv.height - 36);
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (glowInk) { c.shadowColor = ink; c.shadowBlur = 18; }
  const lh = cv.height / (lines.length + 1);
  lines.forEach((ln, i) => { c.font = `bold ${Math.round(Math.min(64, (cv.width * 1.5) / Math.max(4, ln.length)))}px Loma, sans-serif`; c.fillText(ln, cv.width / 2, lh * (i + 1)); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide, emissive: glowInk ? 0x220000 : 0x000000, emissiveMap: glowInk ? tex : null, emissiveIntensity: glowInk ? 0.6 : 0 });
  const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); g.add(paperMesh);
  const rm = mat(0x3a2414, { rough: 0.6 }), cap = mat(0xd4af37, { metal: 0.8, rough: 0.3 });
  const rollers = [-1, 1].map(() => {
    const ro = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, w + 0.5, 10), rm); cyl.rotation.z = Math.PI / 2; cyl.castShadow = true; ro.add(cyl);
    for (const s of [-1, 1]) ro.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), cap), s * (w / 2 + 0.3), 0, 0, 0, 0, Math.PI / 2));
    g.add(ro); return ro;
  });
  return {
    group: g,
    open(k) {
      k = Math.max(0.02, Math.min(1, k));
      paperMesh.scale.y = k; tex.repeat.set(1, k); tex.offset.set(0, (1 - k) / 2);
      rollers[0].position.y = (h / 2) * k + 0.1; rollers[1].position.y = -(h / 2) * k - 0.1;
    },
  };
}

// Round stone table (treaty scene).
export function roundTable(scene, { x = 0, z = 0, r = 4, color = 0x7a5a3a } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const top = N.mesh(new THREE.CylinderGeometry(r, r * 0.97, 0.5, 64), N.envMat('wood', color)); top.position.y = 3; g.add(top);
  g.add(at(N.mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.12, 64), N.envMat('wood', shade(color, -0.08))), 0, 2.72, 0));
  g.add(at(N.mesh(new THREE.CylinderGeometry(0.6, 1.0, 2.8, 24), N.envMat('wood', shade(color, -0.1))), 0, 1.4, 0));
  g.add(at(N.mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.3, 32), N.envMat('rock', 0x5a5450)), 0, 0.15, 0));
  // inlaid four-element emblem
  const cols = [0xff4a1a, 0x2a9aff, 0x6ae08a, 0xc8903a];
  cols.forEach((c, i) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.06, 48, 1, false, i * Math.PI / 2 + 0.03, Math.PI / 2 - 0.06), glowMat(c, 0.9)); q.position.y = 3.27; g.add(q); });
  scene.add(g); return g;
}

// Throne
export function throne(scene, { x = 0, z = 0, color = 0x7a140c, gold = 0xd4af37, ry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const G = mat(gold, { metal: 0.9, rough: 0.28 }), C = N.envMat('fabric', color), S = N.envMat('marble', 0x3a3036);
  g.add(at(box(5, 1, 4, S, 0.08), 0, 0.5, 0));
  g.add(at(box(3, 2.4, 2.6, C, 0.25), 0, 2.2, 0));
  g.add(at(box(3.2, 6, 0.6, C, 0.25), 0, 4.4, -1.2));
  g.add(at(box(3.6, 0.4, 0.8, G, 0.15), 0, 7.6, -1.2));
  for (const s of [-1, 1]) { g.add(at(box(0.5, 1.4, 2.6, G, 0.2), s * 1.7, 3.1, 0)); g.add(at(N.mesh(new THREE.SphereGeometry(0.32, 20, 14), G), s * 1.7, 3.95, 1.1)); }
  scene.add(g); return g;
}

// Ancient temple exterior (for the forest reveal)
export function temple(scene, { x = 0, z = 0, s = 1, stone = 0x8a8a7a, moss = 0x3a6a3a, glow = 0xdde8ff } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s * 1.8);   // x1.8: door taller than the characters
  const S = N.envMat('brick', stone), Sd = N.envMat('brick', shade(stone, -0.08)), Mo = N.envMat('leaves', moss);
  for (let i = 0; i < 4; i++) g.add(at(N.mesh(new THREE.BoxGeometry(18 - i * 1.6, 0.7, 12 - i * 1.2), i % 2 ? S : Sd), 0, 0.35 + i * 0.7, 0));   // steps
  for (let i = 0; i < 6; i++) {
    const px = -6 + i * 2.4, broken = i === 4;
    const c = N.column(8.6, 0.6, { color: stone, broken }); g.add(at(c, px, 2.8, 3.2));
    if (i % 2 === 0) { const vine = N.mesh(new THREE.CylinderGeometry(0.06, 0.08, 3 + i * 0.3, 6), Mo); g.add(at(vine, px + 0.5, 6.5, 3.75)); }
  }
  g.add(at(N.mesh(new THREE.BoxGeometry(15, 1.2, 9), Sd), 0, 12, 0));
  g.add(at(N.mesh(new THREE.BoxGeometry(11, 6.5, 6), S), 0, 6.05, -1.2));                     // cella
  const ped = N.gableRoof(15.4, 9.4, 2.8, N.envMat('brick', shade(stone, -0.04)), S, 0); g.add(at(ped, 0, 12.6, 0));
    const door = N.mesh(new THREE.BoxGeometry(3, 4.6, 0.2), glowMat(glow, 0.8)); g.add(at(door, 0, 5.1, 1.82));
  const pl = new THREE.PointLight(glow, 12, 18, 1.5); pl.position.set(0, 5, 3.5); g.add(pl);
  scene.add(g); return { group: g, door, light: pl };
}

// Temple interior: hall of pillars with faint glowing glyphs, altar in the centre
export function templeInterior(scene, { stone = 0x6e6e66, glyph = 0x7ab8ff, len = 40 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const S = N.envMat('brick', stone), Sd = N.envMat('tiles', shade(stone, -0.12)), Sm = N.envMat('rock', stone);
  g.add(at(N.mesh(new THREE.BoxGeometry(24, 0.4, len), Sd), 0, -0.2, -len / 2 + 10));
  const r = rng(77), glyphs = [];
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const z = 8 - i * 5.5;
    g.add(at(N.column(14, 0.8, { color: stone }), s * 7, 0, z));
    const gl = N.mesh(new THREE.CircleGeometry(0.35, 6), glowMat(glyph, 1.2)); g.add(at(gl, s * 6.1, 4 + r() * 5, z, 0, s * Math.PI / 2, r())); glyphs.push(gl);
  }
  for (const s of [-1, 1]) g.add(at(N.mesh(new THREE.BoxGeometry(0.8, 16, len), S), s * 11, 8, -len / 2 + 10));
  g.add(at(N.mesh(new THREE.BoxGeometry(24, 1, len), S), 0, 15, -len / 2 + 10));
  // rubble along the walls
  for (let i = 0; i < 16; i++) { const b = N.rockMesh(shade(stone, -0.05), i); b.scale.setScalar(0.3 + r() * 0.5); g.add(at(b, (r() < 0.5 ? -1 : 1) * (8.5 + r() * 2), 0, 8 - r() * 36)); }
  // altar
  const altar = new THREE.Group(); altar.position.set(0, 0, -6); g.add(altar);
  altar.add(at(N.mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.6, 8), Sm), 0, 0.3, 0));
  altar.add(at(N.mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.6, 8), Sm), 0, 0.9, 0));
  altar.add(at(N.mesh(new THREE.CylinderGeometry(1.0, 1.25, 2.6, 8), Sm), 0, 2.5, 0));
  altar.add(at(N.mesh(new THREE.CylinderGeometry(1.7, 1.4, 0.4, 8), Sm), 0, 3.95, 0));
  return { group: g, altar, glyphs, altarTop: new THREE.Vector3(0, 4.15, -6) };
}

// Floating crystal of the fifth element
export function crystal(parent, { x = 0, y = 0, z = 0, size = 1, color = 0xf4f8ff, tint = 0xbcd4ff } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.1, flatShading: true });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), m); core.scale.y = 1.6; core.castShadow = false; g.add(core);
  const shards = [];
  for (let i = 0; i < 5; i++) {
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(size * 0.22, 0), m); sh.scale.y = 1.6; g.add(sh); shards.push(sh);
  }
  const halo = haloSprite(tint, size * 6); g.add(halo);
  const pl = new THREE.PointLight(tint, 10, 20 * size, 1.4); g.add(pl);
  return {
    group: g, core, light: pl, halo,
    update(t, power = 1) {
      core.position.y = Math.sin(t * 1.6) * 0.18 * size;
      core.rotation.y = t * 0.8;
      shards.forEach((s, i) => { const a = t * 1.1 + (i / 5) * 6.28; s.position.set(Math.cos(a) * size * 1.6, Math.sin(t * 2 + i) * 0.3 * size + core.position.y, Math.sin(a) * size * 1.6); s.rotation.y = t * 2; });
      m.emissiveIntensity = 0.7 + power * 0.9 + Math.sin(t * 3) * 0.1;
      pl.intensity = 3 + power * 6;
      halo.material.opacity = Math.min(1, 0.18 + power * 0.22);
      halo.scale.setScalar(size * (3.5 + power * 2.5 + Math.sin(t * 2.4) * 0.3));
    },
  };
}

let haloTex = null;
export function haloSprite(color = 0xffffff, size = 4) {
  if (!haloTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256); haloTex = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}

// Light rays (god rays) from a point: thin additive planes
export function lightBeams(parent, { n = 10, len = 18, color = 0xe8f0ff, seed = 8 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const r = rng(seed), beams = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + r() * 0.8, len), m); b.geometry.translate(0, len / 2, 0);
    b.rotation.set((r() - 0.5) * 2.4, r() * 6.28, (r() - 0.5) * 2.4); g.add(b); beams.push({ b, m, ph: r() * 6 });
  }
  return { group: g, update(t, k) { beams.forEach(({ b, m, ph }) => { m.opacity = k * (0.18 + 0.1 * Math.sin(t * 3 + ph)); b.scale.set(1, 0.3 + k * 0.9, 1); b.rotation.y += 0; }); g.rotation.y = t * 0.2; } };
}

// Text on a plane (titles / map labels) - drawn with the Thai font Loma
export function textPlane(text, { h = 1, font = 'bold 150px Loma, sans-serif', color = '#ffffff', stroke = '#000000', strokeW = 10, glow = null, sub = null } = {}) {
  const cv = document.createElement('canvas'); const c = cv.getContext('2d');
  c.font = font; const tw = Math.ceil(c.measureText(text).width) + 80;
  cv.width = tw; cv.height = sub ? 360 : 240;
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (glow) { c.shadowColor = glow; c.shadowBlur = 30; }
  if (strokeW) { c.lineWidth = strokeW; c.strokeStyle = stroke; c.lineJoin = 'round'; c.strokeText(text, tw / 2, 120); }
  c.fillStyle = color; c.fillText(text, tw / 2, 120);
  if (sub) { c.font = 'bold 80px Loma, sans-serif'; c.lineWidth = strokeW * 0.7; c.strokeText(sub, tw / 2, 290); c.fillText(sub, tw / 2, 290); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * cv.width / 240, h * cv.height / 240), m);
  mesh.renderOrder = 10; return mesh;
}

// Full-screen colour overlay attached to the camera (flashes, fades)
export function screenOverlay(scene, camera) {
  scene.add(camera);
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), m); p.position.z = -0.5; p.renderOrder = 999; camera.add(p);
  return { set(color, opacity) { m.color.set(color); m.opacity = opacity; p.visible = opacity > 0.001; } };
}

// camera shake offset (deterministic)
export function shake(t, amount = 0.2) {
  return [Math.sin(t * 37.1) * Math.sin(t * 13.7) * amount, Math.sin(t * 41.3 + 1) * Math.sin(t * 11.1) * amount, 0];
}

// ---------- whole-set builders (reused across episodes) ----------
// Village: ring of houses around a dirt square, trees outside. burning:true puts fire on some roofs.
export function village(scene, lib, { burning = false, seed = 21, radius = 27, n = 10 } = {}) {
  const r = rng(seed), fires = [];
  N.ground(scene, { size: 200, color: 0x4a6a32, dirt: [{ x: 0, z: 0, r: radius - 4 }], tuftArea: 90, size: 260 });
  const walls = [0xc8b48a, 0xb89a70, 0xd8c8a0, 0xa88a60], roofs = [0x8a3a2a, 0x5a4a3a, 0x6a2a1a, 0x7a5a30];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, rr = radius + r() * 5;
    const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (Math.abs(z) > radius * 0.6 && Math.abs(x) < 10) continue; // keep the camera side and the road open
    const s = 0.9 + r() * 0.3;
    house(scene, x, z, { wall: walls[i % 4], roof: roofs[(i + 1) % 4], ry: a + Math.PI, s, lit: !burning || i % 2 === 0 });
    if (burning && i % 3 !== 1) fires.push(fire(scene, { x: x * 0.98, y: 9.5 * s, z: z * 0.98, n: 22, size: 3, h: 9, spread: 5, light: 14, seed: i + 3 }));
    // barrels and a fence piece beside some houses
    if (i % 2 === 0) { const b = N.mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.9, 16), N.envMat('wood', 0x6a4a2a)); b.scale.setScalar(1.6); b.position.set(x * 0.78 + Math.cos(a) * 4, 0.72, z * 0.78 - Math.sin(a) * 4); scene.add(b); }
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, rr = radius + 16 + r() * 34;
    N.tree(scene, Math.sin(a) * rr, Math.cos(a) * rr, { h: 7 + r() * 5, color: 0x2f6a34, seed: i + 50 });
  }
  for (let i = 0; i < 10; i++) { const a = r() * 6.28, rr = radius + 4 + r() * 12; lib.rock(scene, Math.sin(a) * rr, Math.cos(a) * rr, { s: 0.6 + r() * 0.8, seed: i + 3, color: 0x7a786e }); }
  return { fires, update(t, k = 1) { fires.forEach((f) => f.update(t, k)); } };
}

// Night forest with a clear dirt path along z (x≈0).
export function forest(scene, lib, { seed = 7, n = 120, zMin = -60, zMax = 40, path = 6.5, color = 0x1f4f2e, groundColor = 0x24402a } = {}) {
  N.ground(scene, { size: 220, color: groundColor, path: path * 0.8, dirtColor: 0x3a3226, tuftArea: 70 });
  const r = rng(seed);
  for (let i = 0; i < n * 1.2; i++) {
    const x = (r() - 0.5) * 100, z = zMin + r() * (zMax - zMin), h = 7 + r() * 8;
    if (Math.abs(x) - h * 1.5 * 0.45 < path + 1) continue;   // keep canopies off the path / camera
    N.tree(scene, x, z, { h, color: r() < 0.3 ? shade(color, 0.04) : color, seed: i, kind: r() < 0.55 ? 'conifer' : 'broad', trunk: 0x3a2a1e });
  }
  for (let i = 0; i < 18; i++) lib.rock(scene, (r() < 0.5 ? -1 : 1) * (path * 0.6 + r() * 16), zMin + r() * (zMax - zMin), { s: 0.6 + r() * 1.2, seed: i, color: 0x5a6a5a });
  for (let i = 0; i < 6; i++) { // fallen logs
    const log = N.mesh(new THREE.CylinderGeometry(0.35, 0.4, 4 + r() * 3, 12), N.envMat('bark', 0x3a2a1e));
    log.rotation.set(0, r() * 3, Math.PI / 2); log.position.set((r() < 0.5 ? -1 : 1) * (path + 2 + r() * 14), 0.35, zMin + r() * (zMax - zMin)); scene.add(log);
  }
}

// Blend between two lighting setups (for "the sky turns dark" moments).
export function blendLights(scene, lights, A, B, k) {
  const c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  scene.background = c(A.sky, B.sky);
  if (scene.fog) { scene.fog.color.copy(c(A.sky, B.sky)); scene.fog.near = A.near + (B.near - A.near) * k; scene.fog.far = A.far + (B.far - A.far) * k; }
  lights.hemi.color.copy(c(A.hemi, B.hemi)); lights.hemi.intensity = A.hi + (B.hi - A.hi) * k;
  lights.key.color.copy(c(A.key, B.key)); lights.key.intensity = A.ki + (B.ki - A.ki) * k;
  lights.rim.color.copy(c(A.rim, B.rim));
}

// ---------- continent: one connected land with a biome around each kingdom ----------
// kingdoms: [{ x, z, biome: 'volcano'|'coast'|'highland'|'mountains', color }]. Returns { height(x,z), sea, update(t) }.
function vnoise(x, z) { // smooth value-ish noise from sines (deterministic)
  return Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.7) * 0.5 + Math.sin(x * 0.057 - z * 0.043 + 2.1) * 0.3
    + Math.sin(x * 0.13 + z * 0.11) * Math.cos(z * 0.09 - x * 0.05) * 0.2;
}
export function continent(scene, { size = 460, seg = 150, kingdoms = [], grass = 0x5a9a44, seaLevel = 0, seaColor = 0x1f6ac0, paint = null } = {}) {
  const K = kingdoms.map((k) => ({ ...k, c: new THREE.Color(k.color) }));
  const G = new THREE.Color(grass), sand = new THREE.Color(0xd8c890), rockC = new THREE.Color(0x7a7062), snowC = new THREE.Color(0xeeeae4), tmp = new THREE.Color();
  const edge = size * 0.46;
  function weights(x, z) { return K.map((k) => Math.exp(-Math.pow(Math.hypot(x - k.x, z - k.z) / (k.r || 70), 2))); }
  function height(x, z) {
    let h = 4.5 + vnoise(x, z) * 2.8 + N.fbm3(x * 0.05, 0, z * 0.05, 3, 4) * 1.6;
    const w = weights(x, z);
    K.forEach((k, i) => {
      const d = Math.hypot(x - k.x, z - k.z);
      if (k.biome === 'volcano') { const v = Math.max(0, 1 - Math.hypot(x - k.x - (k.vx || 0), z - k.z - (k.vz || -38)) / 42); h += Math.pow(v, 1.3) * 46 - Math.pow(Math.max(0, v - 0.85) / 0.15, 2) * 8 + v * N.fbm3(x * 0.15, 0, z * 0.15, 5, 3) * 4; }
      if (k.biome === 'coast') { const s = Math.max(0, 1 - Math.hypot(x - k.x - (k.sx || -55), z - k.z - (k.sz || 0)) / 75); h -= s * 14; }
      if (k.biome === 'highland') h += w[i] * 7 + w[i] * Math.abs(vnoise(x * 2, z * 2)) * 4;
      if (k.biome === 'mountains') h += w[i] * (10 + Math.abs(Math.sin(x * 0.09) * Math.cos(z * 0.07)) * 30 + (0.5 - Math.abs(N.fbm3(x * 0.04, 0, z * 0.04, 8, 5))) * 28) * Math.min(1, d / 18);
    });
    const e = Math.max(Math.abs(x), Math.abs(z)) + N.fbm3(x * 0.02, 1, z * 0.02, 2, 3) * 30; if (e > edge) h -= (e - edge) * 0.6;  // ragged shore
    return h;
  }
  seg = Math.max(seg, 230);
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal, cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = p.getY(i), ny = nrm.getY(i);
    const w = weights(x, z); tmp.copy(G).offsetHSL(0, 0, N.fbm3(x * 0.04, 2, z * 0.04, 6, 4) * 0.06);
    K.forEach((k, j) => tmp.lerp(k.c, Math.min(1, w[j] * 1.25)));
    tmp.lerp(rockC, Math.min(1, Math.max(0, (0.86 - ny) / 0.18)) * 0.85);               // steep slopes show bare rock
    if (h < seaLevel + 1.8) tmp.lerp(sand, 0.85);
    if (h > 30) tmp.lerp(snowC, Math.min(1, (h - 30) / 8) * (K.some((k, j) => k.biome === 'mountains' && w[j] > 0.3) ? 1 : 0) * Math.min(1, Math.max(0, (ny - 0.45) / 0.3)));
    if (paint) paint(x, z, h, tmp);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const land = new THREE.Mesh(geo, N.envMat('rock', 0xffffff, { vertexColors: true, scale: 30, bump: 1.2, rough: 0.95 }));
  land.receiveShadow = true; land.castShadow = true; scene.add(land);
  const sea = water(scene, { w: size * 2.2, d: size * 2.2, seg: 90, color: seaColor, y: seaLevel, amp: 0.5, opacity: 0.95 });
  return { land, sea, height, weights, update(t) { sea.update(t, { a: 0.5, flow: 0.8 }); } };
}

export const instancedTrees = N.instancedTrees;

// =====================================================================================
// EP.2 additions (reusable): commander, hooded master, the previous keeper, black fireball,
// white shield burst, smoke, element orbs, ruined village, dark throne room
// =====================================================================================

// Army commander: a taller soldier with a long black cape, horned helmet and red eyes.
export function createCommander() {
  const c = createNPC({ shirt: 0x1c1a22, pants: 0x121016, shoes: 0x060606, skin: 0x1a1a1e, helmet: 0x2a2630, glowEyes: 0xff1010,
    sash: 0x6a0808, cape: 0x140a10, trim: 0x8a1a1a });
  const hm = mat(0x1a161e, { metal: 0.6, rough: 0.35 });
  for (const s of [-1, 1]) {   // horns: two segments curving up and out
    const h1 = N.mesh(new THREE.ConeGeometry(0.22, 0.9, 10), hm); h1.position.set(s * 0.85, 1.55, 0); h1.rotation.z = -s * 1.0; c.joints.head.add(h1);
    const h2 = N.mesh(new THREE.ConeGeometry(0.13, 0.7, 10), hm); h2.position.set(s * 1.18, 2.05, 0); h2.rotation.z = -s * 0.25; c.joints.head.add(h2);
  }
  c.root.scale.setScalar(1.18); c.height = 5.6 * 1.18;
  return c;
}

// Hooded figure ("the master"): long dark robe and hood; only two red eyes show inside the hood.
export function createHooded({ robe = 0x0e0a12, eyes = 0xff2020 } = {}) {
  const c = createNPC({ shirt: robe, pants: robe, shoes: 0x050505, skin: 0x050507, hair: robe, robe, cape: robe, trim: 0x3a1020, glowEyes: eyes });
  const head = c.joints.head, HS = 1.45, R = mat(robe, { rough: 0.95 });
  const hmesh = head.children.find((o) => o.isMesh && Array.isArray(o.material));
  if (hmesh) hmesh.material = hmesh.material.map(() => mat(0x030304, { rough: 1 }));   // featureless dark face
  head.add(at(box(HS + 0.5, 0.35, HS + 0.6, R, 0.1), 0, HS + 0.3, -0.05));                 // hood top
  head.add(at(box(HS + 0.5, HS + 0.6, 0.3, R, 0.1), 0, HS * 0.5 + 0.1, -HS / 2 - 0.25));   // back
  for (const s of [-1, 1]) head.add(at(box(0.25, HS + 0.6, HS + 0.6, R, 0.08), s * (HS / 2 + 0.2), HS * 0.5 + 0.1, 0.05)); // sides
  head.add(at(box(HS + 0.5, 0.3, 0.35, R, 0.08), 0, HS + 0.15, HS / 2 + 0.2));            // brim casts the face into shadow
  return c;
}

// The last keeper of the fifth element, long ago: white robes, silver beard.
export const createKeeper = () => createNPC({ shirt: 0xeeeef6, robe: 0xf4f4fa, cape: 0xdde6ff, trim: 0xbcd0ff, beard: 0xe8e8ee, hair: 0xe8e8ee, skin: 0xf0d2b4, pants: 0xdedeea, shoes: 0xb0b0c0 });

// Make every material under obj transparent and set its opacity (for dissolving characters).
export function setOpacity(obj, k) {
  obj.traverse((o) => {
    if (!o.material) return;
    if (!o.userData._ownMat) { o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); o.userData._ownMat = true; }
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { m.transparent = true; m.opacity = k; m.depthWrite = k > 0.95; }
    o.visible = k > 0.01;
  });
}

// Black fireball: dark-violet flame wrapped round a black core. Move .group yourself.
export function fireball(parent, { size = 1, seed = 4 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.45 * size, 20, 14), mat(0x050008, { rough: 1, emissive: 0x2a0050, ei: 0.6 })); g.add(core);
  const f = fire(g, { n: 16, size: 0.9 * size, h: 1.0 * size, spread: 0.7 * size, light: 10, seed, dark: true, speed: 2.2 });
  const halo = haloSprite(0x8a3aff, 4.2 * size); g.add(halo);
  return { group: g, update(t, k = 1) { f.update(t, k); core.scale.setScalar(Math.max(0.001, k)); halo.material.opacity = 0.55 * k; halo.scale.setScalar(size * (3 + Math.sin(t * 20) * 0.3) * k); core.rotation.y = t * 3; } };
}

// White shield burst from a palm: expanding ring + disc of light + rays. update(t, k) with k 0..1 growth, fade 0..1.
export function shieldBurst(parent, { color = 0xf2f6ff, r = 2.4 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const ringM = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 8, 64), ringM); g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r * 0.7, 0.05, 8, 64), ringM); g.add(ring2);
  const discM = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), discM); g.add(disc);
  const halo = haloSprite(color, r * 2.6); g.add(halo);
  const rays = lightBeams(g, { n: 12, len: r * 5, color });
  const pl = new THREE.PointLight(color, 0, 30, 1.2); g.add(pl);
  return { group: g, halo, update(t, grow, fade = 0) {
    const a = grow * (1 - fade); g.scale.setScalar(Math.max(0.001, 0.2 + grow * 0.8));
    ringM.opacity = a; discM.opacity = a * (0.14 + 0.04 * Math.sin(t * 14)); halo.material.opacity = a * 0.55;
    ring.rotation.z = t * 1.5; ring2.rotation.z = -t * 2.2; rays.update(t, a); pl.intensity = a * 14;
  } };
}

// Soft rising smoke column (normal-blended puffs).
export function smoke(scene, { x = 0, y = 0, z = 0, n = 16, size = 3, h = 14, color = 0x3a3634, opacity = 0.55, seed = 2, speed = 0.12, spread = 1.5 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const r = rng(seed * 31 + 3), tex = N.puffTexture(), parts = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity, rotation: r() * 6 });
    const s = new THREE.Sprite(m); g.add(s); parts.push({ s, m, ph: r(), ox: (r() - 0.5) * spread, w: 0.7 + r() * 0.6 });
  }
  return { group: g, update(t, k = 1) {
    for (const p of parts) {
      const life = (t * speed + p.ph) % 1, sc = size * (0.5 + life * 1.8) * p.w;
      p.s.position.set(p.ox + life * 2.5, life * h, Math.sin(p.ph * 9 + t * 0.3) * 0.6);
      p.s.scale.set(sc, sc, 1); p.m.opacity = opacity * k * Math.sin(Math.min(1, life * 1.2) * Math.PI);
    }
  } };
}

// Glowing element orb with optional cracks (for the five-element legend).
export function elementOrb(parent, { color = 0xffffff, size = 1, seed = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 1.5, roughness: 0.3 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 32, 20), m); g.add(ball);
  const halo = haloSprite(color, size * 5); g.add(halo);
  // cracks: random great-circle zigzags slightly above the surface, hidden until crack > 0
  const r = rng(seed * 13 + 1), pts = [];
  halo.scale.setScalar(size * 3.5);
  for (let c = 0; c < 6; c++) {
    let th = r() * 6.28, ph = r() * 3.14;
    for (let s = 0; s < 7; s++) {
      const p = (a, b) => new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(size * 1.01);
      const a0 = th, b0 = ph; th += (r() - 0.5) * 0.7; ph += (r() - 0.5) * 0.7; pts.push(p(a0, b0), p(th, ph));
    }
  }
  const crM = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 });
  const cracks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), crM); g.add(cracks);
  const pl = new THREE.PointLight(color, 4, 12 * size, 1.5); g.add(pl);
  return { group: g, update(t, k = 1, crack = 0) {
    const flick = crack > 0 ? 1 - crack * 0.6 * (0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7)) : 1;
    m.emissiveIntensity = (0.25 + k * 1.3) * flick; halo.material.opacity = (0.08 + k * 0.4) * flick;
    halo.scale.setScalar(size * (1.8 + k * 1.8)); pl.intensity = k * 6 * flick; crM.opacity = crack; ball.rotation.y = t * 0.4;
  } };
}

// Village the morning after: charred houses (some roofless), smoke, glowing embers.
export function ruinedVillage(scene, lib, { seed = 41, radius = 27, n = 10, intact = true } = {}) {   // intact:false -> every house burnt
  const r = rng(seed), smokes = [], embers = [];
  N.ground(scene, { size: 260, color: 0x4a5a32, dirt: [{ x: 0, z: 0, r: radius - 2 }], dirtColor: 0x4a3e30, tuftArea: 90 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, rr = radius + r() * 5, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (Math.abs(z) > radius * 0.6 && Math.abs(x) < 10) continue;
    const s = 0.9 + r() * 0.3, burnt = !intact || i % 3 !== 1;
    const hs = house(scene, x, z, { wall: burnt ? 0x4a4038 : 0xa89a7a, roof: burnt ? 0x1e1814 : 0x5a3a2a, ry: a + Math.PI, s, lit: false });
    if (burnt && (!intact || i % 2 === 0)) { hs.children.forEach((o) => { if (o.position.y > 3.2 * 1) o.visible = false; }); hs.rotation.z = (r() - 0.5) * 0.06; }  // roof gone
    if (burnt) { smokes.push(smoke(scene, { x: x * 0.97, y: 7 * s, z: z * 0.97, size: 4, h: 22, seed: i + 1, color: 0x55504c, opacity: 0.45 }));
      embers.push(fire(scene, { x: x * 0.9, y: 0.3, z: z * 0.9, n: 6, size: 0.6, h: 0.8, spread: 2, light: 3, seed: i + 9 })); }
    if (i % 2) { const b = N.mesh(new THREE.BoxGeometry(2.4, 0.3, 0.3), N.envMat('wood', 0x1a1410)); b.position.set(x * 0.75, 0.15, z * 0.75); b.rotation.y = r() * 3; scene.add(b); }
  }
  for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, rr = radius + 16 + r() * 34; N.tree(scene, Math.sin(a) * rr, Math.cos(a) * rr, { h: 7 + r() * 5, color: 0x2f5a30, seed: i + 50 }); }
  for (let i = 0; i < 10; i++) { const a = r() * 6.28, rr = radius + 4 + r() * 12; lib.rock(scene, Math.sin(a) * rr, Math.cos(a) * rr, { s: 0.6 + r() * 0.8, seed: i + 3, color: 0x6a6860 }); }
  return { smokes, update(t) { smokes.forEach((s) => s.update(t)); embers.forEach((e) => e.update(t, 0.8)); } };
}

// Dark throne hall (unknown place): long hall, braziers of black fire, throne at the end (z = -18).
export function darkHall(scene, { len = 40 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const S = N.envMat('brick', 0x2a2630), F = N.envMat('tiles', 0x1a181e);
  g.add(at(N.mesh(new THREE.BoxGeometry(26, 0.4, len), F), 0, -0.2, -len / 2 + 8));
  for (const s of [-1, 1]) g.add(at(N.mesh(new THREE.BoxGeometry(0.8, 20, len), S), s * 13, 10, -len / 2 + 8));
  const fires = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = 4 - i * 7; g.add(at(N.column(16, 0.8, { color: 0x2e2a34 }), s * 9, 0, z));
    const bowl = N.mesh(new THREE.CylinderGeometry(0.9, 0.5, 0.6, 16), mat(0x2a2a2a, { metal: 0.7, rough: 0.4 })); g.add(at(bowl, s * 7, 2.6, z));
    g.add(at(N.mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.3, 8), mat(0x2a2a2a, { metal: 0.7 })), s * 7, 1.15, z));
    fires.push(fire(g, { x: s * 7, y: 2.9, z, n: 10, size: 0.9, h: 2.2, dark: true, light: 6, seed: i * 2 + (s > 0) }));
  }
  const th = throne(scene, { x: 0, z: -18, color: 0x1a0a14, gold: 0x5a4a5a });
  g.add(at(N.mesh(new THREE.BoxGeometry(8, 0.6, 6), F), 0, 0.3, -18));
  return { group: g, fires, update(t) { fires.forEach((f) => f.update(t)); } };
}
