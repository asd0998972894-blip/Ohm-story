// World kit: reusable story pieces for OHM STORY (characters other than Ohm, buildings, elemental effects,
// props, titles). Everything animated exposes update(t, ...) and depends only on t (deterministic).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';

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
  g.add(at(box(0.16, len, 0.16, mat(0x2a1e14), 0.03), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 4), mat(0x8a8a96, { metal: 0.8, rough: 0.3 })), 0, len / 2 + 0.4, 0));
  return g;
}
export function torch() {
  const g = new THREE.Group();
  g.add(at(box(0.18, 1.6, 0.18, mat(0x3a2a1a), 0.03), 0, 0, 0));
  const f = fire(g, { x: 0, y: 0.8, z: 0, n: 8, size: 0.35, h: 0.9, light: 5, seed: 3 });
  g.userData.fire = f; return g;
}

// ---------- buildings & landscape ----------
export function castle(scene, x, z, { wall = 0x8a8a92, roof = 0xb03020, flag = 0xff4020, s = 1, seed = 1, windowGlow = 0xffc070 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const W = mat(wall), Wd = mat(shade(wall, -0.08)), R = mat(roof, { rough: 0.6 });
  g.add(at(box(9, 6, 7, W, 0.15), 0, 3, 0));                         // curtain wall block
  g.add(at(box(5, 10, 4.5, Wd, 0.15), 0, 5, -0.5));                   // keep
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4, 4), R); keepRoof.rotation.y = Math.PI / 4; keepRoof.castShadow = true;
  g.add(at(keepRoof, 0, 12, -0.5)); keepRoof.rotation.y = Math.PI / 4;
  const flags = [];
  for (const [tx, tz] of [[-4.5, 3.5], [4.5, 3.5], [-4.5, -3.5], [4.5, -3.5]]) {
    g.add(at(box(2.4, 8.5, 2.4, W, 0.12), tx, 4.25, tz));
    const rf = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.8, 4), R); rf.castShadow = true;
    g.add(at(rf, tx, 9.9, tz, 0, Math.PI / 4, 0));
    const pole = box(0.1, 1.8, 0.1, mat(0x2a2a2a), 0.02); g.add(at(pole, tx, 12.1, tz));
    const fl = new THREE.Group(); fl.position.set(tx, 12.6, tz); g.add(fl);
    fl.add(at(box(1.2, 0.6, 0.05, mat(flag, { emissive: flag, ei: 0.25 }), 0.02), 0.6, 0, 0));
    flags.push(fl);
  }
  for (let i = -4; i <= 4; i += 1.6) for (const zz of [3.5, -3.5]) g.add(at(box(0.8, 0.8, 0.8, W, 0.06), i, 6.4, zz)); // battlements
  g.add(at(box(2.2, 3.2, 0.3, mat(0x1a120c), 0.05), 0, 1.6, 3.55));                                       // gate
  const wm = glowMat(windowGlow, 1.6), r = rng(seed * 7);
  for (let i = 0; i < 6; i++) g.add(at(box(0.5, 0.8, 0.08, r() < 0.8 ? wm : mat(0x111111), 0.02), -1.6 + (i % 3) * 1.6, 6.5 + Math.floor(i / 3) * 2, 1.76));
  scene.add(g);
  return { group: g, update(t) { flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; }); } };
}

export function house(scene, x, z, { wall = 0xc8b48a, roof = 0x8a3a2a, s = 1, ry = 0, lit = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry;
  g.add(at(box(4, 3, 3.6, mat(wall), 0.1), 0, 1.5, 0));
  g.add(at(box(4.2, 0.4, 3.8, mat(0x6a4a2a), 0.05), 0, 0.2, 0));
  const rf = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4), mat(roof, { rough: 0.7 })); rf.castShadow = true;
  g.add(at(rf, 0, 4.1, 0, 0, Math.PI / 4, 0)); rf.scale.z = 0.9;
  g.add(at(box(0.9, 1.7, 0.1, mat(0x4a2a18), 0.03), 0, 0.85, 1.82));
  for (const s2 of [-1, 1]) g.add(at(box(0.7, 0.7, 0.1, lit ? glowMat(0xffb060, 1.4) : mat(0x222222), 0.03), s2 * 1.3, 1.8, 1.82));
  scene.add(g); return g;
}

export function mountain(scene, x, z, { h = 14, w = 16, color = 0x7a6a58, snow = null, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const r = rng(seed * 11), n = 6;
  for (let i = 0; i < n; i++) {
    const k = 1 - i / n, bw = w * k * (0.85 + r() * 0.2);
    const c = snow && i >= n - 2 ? snow : shade(color, (r() - 0.5) * 0.06);
    g.add(at(box(bw, h / n + 0.05, bw * (0.8 + r() * 0.3), mat(c), 0.2), (r() - 0.5) * 1.2, (i + 0.5) * (h / n), (r() - 0.5) * 1.2, 0, r() * 0.6, 0));
  }
  scene.add(g); return g;
}

export function floatingIsland(scene, x, y, z, { w = 14, grass = 0x5ab05a, rockC = 0x8a7a6a, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const r = rng(seed * 5);
  g.add(at(box(w, 1.2, w * 0.8, mat(grass), 0.2), 0, 0, 0));
  for (let i = 0; i < 4; i++) { const k = 1 - (i + 1) / 5; g.add(at(box(w * k, 1.6, w * 0.8 * k, mat(shade(rockC, -i * 0.03)), 0.2), (r() - 0.5), -1.4 - i * 1.5, (r() - 0.5))); }
  scene.add(g); return g;
}

export function ground2(scene, { size = 200, color = 0x4a7a3a } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.4, size), mat(color, { rough: 0.9 }));
  m.position.y = -0.2; m.receiveShadow = true; scene.add(m); return m;
}

// ---------- elemental effects ----------
// Fire: a column of tumbling blocks that rise, shrink and fade. dark:true = black fire with violet edges.
export function fire(parent, { x = 0, y = 0, z = 0, n = 18, size = 1, h = 3, spread = 0.6, light = 8, seed = 1, speed = 1, dark = false,
  c1 = 0xffe080, c2 = 0xff3a00 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const r = rng(seed * 101 + 7), parts = [];
  const A = new THREE.Color(dark ? 0x9a3aff : c1), B = new THREE.Color(dark ? 0x2a0050 : c2);
  for (let i = 0; i < n; i++) {
    const isCore = dark && i % 2 === 0;
    const m = isCore ? new THREE.MeshStandardMaterial({ color: 0x050008, roughness: 1 })
      : new THREE.MeshStandardMaterial({ color: 0x000000, emissive: A.clone(), emissiveIntensity: 2.6, transparent: true, opacity: 1, depthWrite: false });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
    g.add(b); parts.push({ b, m, ph: r(), ox: (r() - 0.5) * spread, oz: (r() - 0.5) * spread, sp: 0.8 + r() * 0.6, rot: r() * 6, core: isCore });
  }
  const pl = light ? new THREE.PointLight(dark ? 0x8a2aff : 0xff7a30, light, 14 * size, 1.5) : null;
  if (pl) { pl.position.y = h * 0.4; g.add(pl); }
  const tmp = new THREE.Color();
  return {
    group: g, light: pl,
    update(t, k = 1) {
      for (const p of parts) {
        const life = (t * speed * p.sp * 0.9 + p.ph) % 1;
        const s = size * (1 - life) * 0.9 * k * (p.core ? 0.8 : 1);
        p.b.scale.setScalar(Math.max(0.001, s));
        p.b.position.set(p.ox * (1 - life * 0.5) + Math.sin(t * 3 + p.rot) * 0.1 * size, life * h * k, p.oz * (1 - life * 0.5));
        p.b.rotation.set(t * 1.3 + p.rot, t * 1.7 + p.rot, 0);
        if (!p.core) { tmp.copy(A).lerp(B, life); p.m.emissive.copy(tmp); p.m.opacity = 1 - life * 0.6; }
      }
      if (pl) pl.intensity = light * k * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7.3));
    },
  };
}

// Water surface (low-poly waves). freeze(k) lets the waves stop for "the rivers stopped flowing".
export function water(scene, { w = 60, d = 60, seg = 48, color = 0x2a7ad0, y = 0, x = 0, z = 0, amp = 0.35, opacity = 0.92 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.15, metalness: 0.2, flatShading: true, transparent: opacity < 1, opacity });
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.receiveShadow = true; scene.add(mesh);
  return {
    mesh, material: m,
    update(t, { a = amp, flow = 1.2 } = {}) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const X = base[i], Z = base[i + 2];
        p[i + 1] = (Math.sin(X * 0.45 + t * flow * 1.8) * 0.6 + Math.sin(Z * 0.6 - t * flow * 1.3) * 0.4 + Math.sin((X + Z) * 0.3 + t * flow) * 0.3) * a;
      }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    },
  };
}

// Tornado / storm: debris blocks spiralling up a funnel.
export function tornado(scene, { x = 0, z = 0, h = 22, n = 140, color = 0x8a8f98, seed = 3, r0 = 1, r1 = 7 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(seed), items = [];
  const mats = [mat(color, { opacity: 0.75 }), mat(shade(color, -0.15), { opacity: 0.85 }), mat(0x5a4a3a), mat(0x4a8a4a)];
  for (let i = 0; i < n; i++) {
    const s = 0.3 + r() * (i % 5 === 0 ? 1.6 : 0.8);
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), mats[i % 9 === 0 ? 2 : i % 13 === 0 ? 3 : i % 2]);
    b.castShadow = true; g.add(b);
    items.push({ b, hy: r(), a: r() * 6.28, sp: 0.6 + r() * 0.8 });
  }
  return {
    group: g,
    update(t, k = 1) {
      for (const it of items) {
        const yk = (it.hy + t * 0.05 * it.sp) % 1;
        const rad = (r0 + (r1 - r0) * yk * yk) * k;
        const a = it.a + t * (3.2 - yk * 1.6) * it.sp;
        it.b.position.set(Math.cos(a) * rad + Math.sin(t + yk * 4) * 0.8 * yk, yk * h * Math.max(0.3, k), Math.sin(a) * rad);
        it.b.rotation.set(t * it.sp * 2, a, t);
        it.b.visible = k > 0.02;
      }
    },
  };
}

// Ground crack: a jagged glowing fissure that opens along x, with chunks heaving up.
export function crack(scene, { x = 0, z = 0, len = 30, seed = 2, color = 0xff5a10, ground = 0x6a5a42 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const r = rng(seed), segs = [], chunks = [];
  let px = -len / 2, pz = 0;
  const N = 18;
  for (let i = 0; i < N; i++) {
    const nx = px + len / N, nz = (r() - 0.5) * 3;
    const L = Math.hypot(nx - px, nz - pz), ang = Math.atan2(nz - pz, nx - px);
    const s = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.3, 1), glowMat(color, 3));
    s.position.set((px + nx) / 2, 0.02, (pz + nz) / 2); s.rotation.y = -ang; g.add(s);
    segs.push({ s, at: i / N });
    for (const side of [-1, 1]) {
      const c = box(1.2 + r() * 1.5, 0.6 + r(), 1.2 + r() * 1.2, mat(shade(ground, (r() - 0.5) * 0.08)), 0.1);
      c.userData = { x: (px + nx) / 2 + (r() - 0.5), z: (pz + nz) / 2 + side * (1.1 + r() * 0.8), side, at: i / N, rx: r() };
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
        c.position.set(u.x, 0.3 + v * (0.4 + u.rx) + Math.sin(t * 20 + u.rx * 9) * 0.04 * v, u.z + u.side * v * 0.9);
        c.rotation.set(u.side * v * 0.35, u.rx, u.side * v * 0.15 * (u.rx - 0.5));
      }
      pl.intensity = k * 25;
    },
  };
}

// Swirling leaves / wind streaks around a point.
export function windSwirl(scene, { x = 0, y = 0, z = 0, n = 70, r = 6, h = 8, color = 0x9ae07a, seed = 4 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const rr = rng(seed), items = [];
  for (let i = 0; i < n; i++) {
    const streak = i % 3 === 0;
    const b = new THREE.Mesh(streak ? new THREE.BoxGeometry(1.6, 0.05, 0.05) : new THREE.BoxGeometry(0.3, 0.05, 0.22),
      streak ? glowMat(0xe8fff0, 1.2, 0.6) : mat(i % 2 ? color : shade(color, 0.1)));
    g.add(b); items.push({ b, a: rr() * 6.28, y: rr() * h, rad: r * (0.4 + rr() * 0.7), sp: 0.6 + rr() });
  }
  return {
    group: g,
    update(t, k = 1) {
      for (const it of items) {
        const a = it.a + t * it.sp * 1.6;
        it.b.position.set(Math.cos(a) * it.rad, it.y + Math.sin(t * it.sp + it.a) * 0.8, Math.sin(a) * it.rad);
        it.b.rotation.set(t * it.sp, -a, Math.sin(t + it.a));
        it.b.scale.setScalar(k);
      }
    },
  };
}

// Rising rocks (earth power).
export function risingRocks(scene, { x = 0, z = 0, n = 10, r = 5, color = 0x8a6a4a, seed = 6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const rr = rng(seed), items = [];
  for (let i = 0; i < n; i++) {
    const s = 0.6 + rr() * 1.2, b = box(s, s * 0.8, s, mat(shade(color, (rr() - 0.5) * 0.1)), 0.12);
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
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 8), mat(color, { rough: 0.6 })); top.position.y = 3; top.castShadow = top.receiveShadow = true; g.add(top);
  g.add(at(box(1.4, 3, 1.4, mat(shade(color, -0.1)), 0.1), 0, 1.5, 0));
  // inlaid four-element emblem
  const cols = [0xff4a1a, 0x2a9aff, 0x6ae08a, 0xc8903a];
  cols.forEach((c, i) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.06, 8, 1, false, i * Math.PI / 2, Math.PI / 2), glowMat(c, 0.9)); q.position.y = 3.27; g.add(q); });
  scene.add(g); return g;
}

// Throne
export function throne(scene, { x = 0, z = 0, color = 0x7a140c, gold = 0xd4af37, ry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const G = mat(gold, { metal: 0.85, rough: 0.3 }), C = mat(color);
  g.add(at(box(5, 1, 4, mat(0x3a3036), 0.1), 0, 0.5, 0));
  g.add(at(box(3, 2.4, 2.6, C, 0.1), 0, 2.2, 0));
  g.add(at(box(3.2, 6, 0.6, C, 0.1), 0, 4.4, -1.2));
  g.add(at(box(3.6, 0.5, 0.8, G, 0.1), 0, 7.4, -1.2));
  for (const s of [-1, 1]) g.add(at(box(0.5, 1.4, 2.6, G, 0.08), s * 1.7, 3.1, 0));
  scene.add(g); return g;
}

// Ancient temple exterior (for the forest reveal)
export function temple(scene, { x = 0, z = 0, s = 1, stone = 0x8a8a7a, moss = 0x3a6a3a, glow = 0xdde8ff } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  const S = mat(stone, { rough: 0.95 }), Sd = mat(shade(stone, -0.1), { rough: 0.95 }), Mo = mat(moss);
  for (let i = 0; i < 4; i++) g.add(at(box(18 - i * 1.6, 0.7, 12 - i * 1.2, i % 2 ? S : Sd, 0.08), 0, 0.35 + i * 0.7, 0));   // steps
  const pillars = [];
  for (let i = 0; i < 6; i++) {
    const px = -6 + i * 2.4, broken = i === 4;
    const p = box(1.3, broken ? 4 : 8, 1.3, S, 0.1); g.add(at(p, px, 2.8 + (broken ? 2 : 4), 3.2)); pillars.push(p);
    g.add(at(box(1.6, 0.5, 1.6, Sd, 0.06), px, 3.05, 3.2));
    if (i % 2 === 0) g.add(at(box(0.3, 3 + i * 0.3, 0.2, Mo, 0.05), px + 0.55, 6, 3.9));  // vines
  }
  g.add(at(box(15, 1.2, 9, Sd, 0.1), 0, 11.4, 0));
  g.add(at(box(11, 6, 6, S, 0.1), 0, 5.8, -1.2));                     // cella
  const ped = new THREE.Mesh(new THREE.ConeGeometry(9, 3, 4, 1), S); ped.rotation.y = Math.PI / 4; ped.scale.set(1, 1, 0.6); ped.castShadow = true;
  g.add(at(ped, 0, 13.5, 0)); ped.rotation.y = Math.PI / 4;
  g.add(at(box(14, 0.6, 8.5, Mo, 0.2), 0.4, 12.15, 0.2));           // moss on the roof
  const door = box(3, 4.6, 0.2, glowMat(glow, 0.8), 0.05); g.add(at(door, 0, 5.1, 1.82));
  const pl = new THREE.PointLight(glow, 12, 18, 1.5); pl.position.set(0, 5, 3.5); g.add(pl);
  scene.add(g); return { group: g, door, light: pl };
}

// Temple interior: hall of pillars with faint glowing glyphs, altar in the centre
export function templeInterior(scene, { stone = 0x6e6e66, glyph = 0x7ab8ff, len = 40 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const S = mat(stone, { rough: 0.95 }), Sd = mat(shade(stone, -0.12), { rough: 0.95 });
  g.add(at(box(24, 0.4, len, Sd, 0.05), 0, -0.2, -len / 2 + 10));
  const r = rng(77), glyphs = [];
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const z = 8 - i * 5.5;
    g.add(at(box(1.6, 14, 1.6, S, 0.12), s * 7, 7, z));
    g.add(at(box(2.2, 0.6, 2.2, Sd, 0.08), s * 7, 0.3, z));
    g.add(at(box(2.2, 0.6, 2.2, Sd, 0.08), s * 7, 13.7, z));
    const gl = box(0.6, 0.6, 0.06, glowMat(glyph, 1.2), 0.02); g.add(at(gl, s * 6.15, 4 + r() * 5, z, 0, s * Math.PI / 2, r())); glyphs.push(gl);
  }
  for (const s of [-1, 1]) g.add(at(box(0.8, 16, len, S, 0.1), s * 11, 8, -len / 2 + 10));
  g.add(at(box(24, 1, len, Sd, 0.1), 0, 15, -len / 2 + 10));
  // altar
  const altar = new THREE.Group(); altar.position.set(0, 0, -6); g.add(altar);
  altar.add(at(box(6, 0.6, 6, Sd, 0.08), 0, 0.3, 0));
  altar.add(at(box(4.4, 0.6, 4.4, S, 0.08), 0, 0.9, 0));
  altar.add(at(box(2.2, 2.6, 2.2, S, 0.1), 0, 2.5, 0));
  altar.add(at(box(3, 0.4, 3, Sd, 0.06), 0, 3.95, 0));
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
export function village(scene, lib, { burning = false, seed = 21, radius = 16, n = 9 } = {}) {
  const r = rng(seed), fires = [];
  lib.ground(scene, { size: 160, color: 0x4a6a32, studs: true, studArea: 30 });
  const sq = new THREE.Mesh(new THREE.CylinderGeometry(radius - 4, radius - 4, 0.1, 10), mat(0x8a7050, { rough: 1 }));
  sq.position.y = 0.1; sq.receiveShadow = true; scene.add(sq);
  const walls = [0xc8b48a, 0xb89a70, 0xd8c8a0, 0xa88a60], roofs = [0x8a3a2a, 0x5a4a3a, 0x6a2a1a, 0x7a5a30];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, rr = radius + r() * 4;
    const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    if (z > radius * 0.6 && Math.abs(x) < 8) continue; // keep the camera side open
    house(scene, x, z, { wall: walls[i % 4], roof: roofs[(i + 1) % 4], ry: a + Math.PI, s: 0.9 + r() * 0.3, lit: !burning || i % 2 === 0 });
    if (burning && i % 3 !== 1) fires.push(fire(scene, { x: x * 0.97, y: 3.5, z: z * 0.97, n: 16, size: 1.4, h: 4.5, spread: 2.2, light: 10, seed: i + 3 }));
  }
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, rr = radius + 10 + r() * 30;
    lib.tree(scene, Math.sin(a) * rr, Math.cos(a) * rr, { h: 4 + r() * 4, color: 0x2f6a34, seed: i + 50 });
  }
  return { fires, update(t, k = 1) { fires.forEach((f) => f.update(t, k)); } };
}

// Night forest with a clear path along z (x≈0).
export function forest(scene, lib, { seed = 7, n = 120, zMin = -60, zMax = 40, path = 6.5, color = 0x1f4f2e, groundColor = 0x24402a } = {}) {
  lib.ground(scene, { size: 200, color: groundColor, studs: true, studArea: 36 });
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 80, z = zMin + r() * (zMax - zMin);
    if (Math.abs(x) < path) continue;
    lib.tree(scene, x, z, { h: 5 + r() * 7, color: r() < 0.3 ? shade(color, 0.04) : color, seed: i });
  }
  for (let i = 0; i < 14; i++) lib.rock(scene, (r() - 0.5) * 40, zMin + r() * (zMax - zMin), { s: 0.5 + r(), seed: i, color: 0x5a6a5a });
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
export function continent(scene, { size = 460, seg = 150, kingdoms = [], grass = 0x5a9a44, seaLevel = 0, seaColor = 0x1f6ac0 } = {}) {
  const K = kingdoms.map((k) => ({ ...k, c: new THREE.Color(k.color) }));
  const G = new THREE.Color(grass), sand = new THREE.Color(0xd8c890), tmp = new THREE.Color();
  const edge = size * 0.46;
  function weights(x, z) { return K.map((k) => Math.exp(-Math.pow(Math.hypot(x - k.x, z - k.z) / (k.r || 70), 2))); }
  function height(x, z) {
    let h = 4.5 + vnoise(x, z) * 2.8;
    const w = weights(x, z);
    K.forEach((k, i) => {
      const d = Math.hypot(x - k.x, z - k.z);
      if (k.biome === 'volcano') { const v = Math.max(0, 1 - Math.hypot(x - k.x - (k.vx || 0), z - k.z - (k.vz || -38)) / 42); h += Math.pow(v, 1.3) * 46 - Math.pow(Math.max(0, v - 0.85) / 0.15, 2) * 8; }
      if (k.biome === 'coast') { const s = Math.max(0, 1 - Math.hypot(x - k.x - (k.sx || -55), z - k.z - (k.sz || 0)) / 75); h -= s * 14; }
      if (k.biome === 'highland') h += w[i] * 7 + w[i] * Math.abs(vnoise(x * 2, z * 2)) * 4;
      if (k.biome === 'mountains') h += w[i] * (10 + Math.abs(Math.sin(x * 0.09) * Math.cos(z * 0.07)) * 30 + Math.abs(vnoise(x * 3, z * 3)) * 14) * Math.min(1, d / 18);
    });
    const e = Math.max(Math.abs(x), Math.abs(z)); if (e > edge) h -= (e - edge) * 0.6;  // continent shore falls into the ocean
    return h;
  }
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h);
    const w = weights(x, z); tmp.copy(G).offsetHSL(0, 0, vnoise(z, x) * 0.04);
    let sw = 0; w.forEach((wi) => { sw += wi; });
    K.forEach((k, j) => tmp.lerp(k.c, Math.min(1, w[j] * 1.25)));
    if (h < seaLevel + 1.6) tmp.lerp(sand, 0.8);
    if (h > 34) tmp.lerp(new THREE.Color(0xe8e4dc), Math.min(1, (h - 34) / 10) * 0.8 * (K.some((k, j) => k.biome === 'mountains' && w[j] > 0.3) ? 1 : 0));
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }));
  land.receiveShadow = true; scene.add(land);
  const sea = water(scene, { w: size * 2.2, d: size * 2.2, seg: 60, color: seaColor, y: seaLevel, amp: 0.5, opacity: 0.95 });
  return { land, sea, height, weights, update(t) { sea.update(t, { a: 0.5, flow: 0.8 }); } };
}

// Many simple blocky trees in one draw call each for trunks and leaves (for big landscapes).
export function instancedTrees(scene, spots, { color = 0x2f7a3a, trunk = 0x5a3a22, s = 1 } = {}) {
  const n = spots.length; if (!n) return null;
  const tg = new THREE.BoxGeometry(0.9, 3, 0.9), lg = new THREE.BoxGeometry(3.4, 3.4, 3.4);
  const T = new THREE.InstancedMesh(tg, mat(trunk), n), L = new THREE.InstancedMesh(lg, mat(color), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  spots.forEach(([x, y, z, k = 1], i) => {
    const ss = s * k;
    q.setFromEuler(e.set(0, (x * 13.7 + z * 7.1) % 6.28, 0));
    m.compose(v.set(x, y + 1.5 * ss, z), q, sc.set(ss, ss, ss)); T.setMatrixAt(i, m);
    m.compose(v.set(x, y + 4.2 * ss, z), q, sc.set(ss, ss * 1.1, ss)); L.setMatrixAt(i, m);
  });
  T.castShadow = L.castShadow = true; T.receiveShadow = L.receiveShadow = true;
  scene.add(T, L); return { trunks: T, leaves: L };
}
