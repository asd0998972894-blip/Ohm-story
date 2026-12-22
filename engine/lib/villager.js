// VILLAGERS: blocky townsfolk for the Toon World sets (story format). Same build and the SAME rig / joint names as Ohm,
// so every pose and walk cycle in actions.js works on them. Simple friendly faces (Ohm stays the most detailed character).
// Every joint is one merged mesh with vertex colours, so a crowd of 15+ stays cheap.
//
//   const v = createVillager({ top: 0x3a7ad8, hair: 'bun', apron: 0xffffff }); scene.add(v.root);
//   v.setPose(pose); v.setExpression('laugh', blink); v.show('hat', false)
// Special people: createKnight(), createStrongman() (trousers rip: v.rip(true)), createWizard() (v.soot(true), v.hatTip).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SKINS = [0xf4cfae, 0xe8b48c, 0xc98a5e, 0x9a6440, 0xf0c29a];
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 });
const EUL = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), M4 = new THREE.Matrix4(), COL = new THREE.Color();

// collects coloured primitives and merges them into one mesh
class Part {
  constructor(material = cloth) { this.list = []; this.material = material; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(M4.compose(P.set(x, y, z), Q.setFromEuler(EUL.set(rx, ry, rz)), ONE));
    const n = g.attributes.position.count, c = new Float32Array(n * 3); COL.set(color);
    for (let i = 0; i < n; i++) c.set([COL.r, COL.g, COL.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); this.list.push(g); return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz, r = 0.08) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, color, x, y, z, rx, ry, rz, seg = 10) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx = 1, sy = 1, sz = 1, det = 1) { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); return this.add(g, color, x, y, z); }
  build(parent) { if (!this.list.length) return null; const m = new THREE.Mesh(mergeGeometries(this.list), this.material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
}

// ---------------------------------------------------------------- faces: drawn once per skin + expression, then shared
export const VILLAGER_EXPRESSIONS = ['neutral', 'happy', 'laugh', 'surprised', 'scared', 'strain', 'angry', 'sad', 'smug'];
const faces = {};
const css = (c) => '#' + new THREE.Color(c).getHexString();
function faceTexture(skin, expr, blink, o) {
  const key = [skin, expr, blink, o.lashes ? 1 : 0, o.soot ? 1 : 0, o.brow, o.eye].join('|');
  if (faces[key]) return faces[key];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = css(skin); g.fillRect(0, 0, S, S);
  const cx = S / 2, ey = S * 0.5, dx = S * 0.2, ink = '#241612', browC = css(o.brow ?? 0x3a2416), eyeC = css(o.eye ?? 0x3a2416);
  g.lineCap = g.lineJoin = 'round';
  if (o.soot) { g.fillStyle = 'rgba(24,20,22,0.82)'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = S * (0.47 + 0.05 * Math.sin(i * 2.7)); g.lineTo(cx + Math.cos(a) * r, S * 0.52 + Math.sin(a) * r); } g.fill(); }
  const arc = (x, y, r, a, b, w = 11, col = ink) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const line = (pts, w = 11, col = ink) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const cheeks = (a) => { g.fillStyle = `rgba(255,96,96,${a})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * S * 0.33, S * 0.67, S * 0.075, S * 0.05, 0, 0, 7); g.fill(); } };
  const inkS = o.soot ? '#fff' : ink;
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (expr === 'laugh') arc(x, ey + 12, 21, Math.PI * 1.08, Math.PI * 1.92, 12, inkS);
    else if (expr === 'strain') line([[x - s * 20, ey - 14], [x + s * 14, ey], [x - s * 20, ey + 14]].map(([a, b]) => [2 * x - a, b]), 11, inkS);
    else if (blink) line([[x - 17, ey + 4], [x + 17, ey + 4]], 10, inkS);
    else {
      const wide = expr === 'surprised' || expr === 'scared', w = wide ? 25 : 19, h = wide ? 32 : 26;
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, w, h, 0, 0, 7); g.fill();
      const pr = expr === 'scared' ? 7 : wide ? 12 : 15; g.fillStyle = eyeC; g.beginPath(); g.ellipse(x, ey + (expr === 'sad' ? 6 : 2), pr, pr * 1.3, 0, 0, 7); g.fill();
      g.fillStyle = '#120a08'; g.beginPath(); g.ellipse(x, ey + (expr === 'sad' ? 6 : 2), pr * 0.6, pr * 0.85, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, ey - 7, 4.5, 0, 7); g.fill();
      g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.ellipse(x, ey, w, h, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      if (expr === 'smug') { g.fillStyle = css(skin); g.fillRect(x - w - 3, ey - h - 5, w * 2 + 6, h * 0.95); line([[x - w, ey - 3], [x + w, ey - 3]], 7); }
      if (o.lashes) line([[x + s * w * 0.8, ey - h * 0.55], [x + s * (w + 11), ey - h * 0.85]], 6);
    }
    const by = ey - (expr === 'surprised' || expr === 'scared' ? 56 : expr === 'laugh' || expr === 'happy' ? 48 : 43), t = { angry: 13, strain: 13, sad: -12, scared: -11, smug: s > 0 ? -7 : 6 }[expr] ?? 0;
    if (!o.soot) line([[x - s * 22, by + t], [x + s * 22, by - t]], 11, browC);
  }
  const my = S * 0.76;
  const open = (w, h, teeth, tongue = true) => { g.fillStyle = '#7a1f2a'; g.beginPath(); g.moveTo(cx - w, my - h * 0.3); g.quadraticCurveTo(cx, my - h * 0.5, cx + w, my - h * 0.3); g.quadraticCurveTo(cx + w * 0.8, my + h, cx, my + h); g.quadraticCurveTo(cx - w * 0.8, my + h, cx - w, my - h * 0.3); g.fill(); g.save(); g.clip(); if (tongue) { g.fillStyle = '#ff7a86'; g.beginPath(); g.ellipse(cx, my + h, w * 0.6, h * 0.55, 0, 0, 7); g.fill(); } if (teeth) { g.fillStyle = '#fff'; g.fillRect(cx - w, my - h * 0.6, w * 2, h * 0.45); } g.restore(); };
  switch (expr) {
    case 'happy': open(38, 27, true); cheeks(0.3); break;
    case 'laugh': open(46, 40, true); cheeks(0.42); break;
    case 'surprised': g.fillStyle = '#7a1f2a'; g.beginPath(); g.ellipse(cx, my + 4, 15, 21, 0, 0, 7); g.fill(); break;
    case 'scared': g.fillStyle = 'rgba(90,120,255,0.20)'; g.fillRect(0, 0, S, S * 0.34); line([-3, -2, -1, 0, 1, 2, 3].map((i) => [cx + i * 13, my + (i % 2 ? 7 : -5)]), 9, inkS); break;
    case 'strain': g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.roundRect(cx - 34, my - 13, 68, 27, 9); g.fill(); g.stroke(); line([[cx - 32, my], [cx + 32, my]], 4); for (const i of [-1, 0, 1]) line([[cx + i * 17, my - 11], [cx + i * 17, my + 12]], 4); g.fillStyle = 'rgba(255,50,40,0.24)'; g.fillRect(0, 0, S, S); break;
    case 'angry': arc(cx, my + 24, 28, Math.PI * 1.2, Math.PI * 1.8); break;
    case 'sad': arc(cx, my + 26, 26, Math.PI * 1.18, Math.PI * 1.82); break;
    case 'smug': g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 24, my + 2); g.quadraticCurveTo(cx + 12, my + 16, cx + 32, my - 10); g.stroke(); break;
    default: arc(cx, my - 14, 24, Math.PI * 0.2, Math.PI * 0.8, 10, inkS); cheeks(0.18);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (faces[key] = t);
}

// ---------------------------------------------------------------- hair and hats (head cube is 1.5, centre y 0.75)
const HAIR = {
  short: (p, c) => p.box(1.66, 0.42, 1.66, c, 0, 1.5, -0.03).box(1.66, 0.75, 0.32, c, 0, 1.1, -0.72).box(0.2, 0.55, 1.1, c, 0.77, 1.18, -0.3).box(0.2, 0.55, 1.1, c, -0.77, 1.18, -0.3).box(1.4, 0.26, 0.22, c, 0.08, 1.36, 0.76, 0.1, 0, 0.05),
  bowl: (p, c) => p.box(1.74, 0.72, 1.74, c, 0, 1.42, -0.02, 0, 0, 0, 0.22).box(1.74, 0.6, 0.6, c, 0, 0.95, -0.6),
  long: (p, c) => p.box(1.7, 0.45, 1.7, c, 0, 1.5, -0.02).box(1.72, 1.9, 0.42, c, 0, 0.6, -0.74).box(0.26, 1.5, 1.0, c, 0.8, 0.75, -0.34).box(0.26, 1.5, 1.0, c, -0.8, 0.75, -0.34).box(0.8, 0.3, 0.2, c, 0.35, 1.34, 0.77, 0, 0, -0.25).box(0.8, 0.3, 0.2, c, -0.35, 1.34, 0.77, 0, 0, 0.25),
  bun: (p, c) => p.box(1.66, 0.42, 1.66, c, 0, 1.5, -0.03).box(1.66, 0.95, 0.32, c, 0, 1.0, -0.72).box(0.2, 0.7, 1.1, c, 0.77, 1.1, -0.3).box(0.2, 0.7, 1.1, c, -0.77, 1.1, -0.3).ball(0.55, c, 0, 1.95, -0.45),
  pigtails: (p, c) => HAIR.short(p, c).ball(0.42, c, 1.05, 1.05, -0.35, 0.8, 1.3, 0.8).ball(0.42, c, -1.05, 1.05, -0.35, 0.8, 1.3, 0.8).box(0.18, 0.18, 0.18, 0xff5a7a, 0.88, 1.45, -0.35).box(0.18, 0.18, 0.18, 0xff5a7a, -0.88, 1.45, -0.35),
  curly: (p, c) => { for (const [x, y, z] of [[0, 1.62, 0], [0.55, 1.5, 0.4], [-0.55, 1.5, 0.4], [0.6, 1.5, -0.45], [-0.6, 1.5, -0.45], [0, 1.45, 0.62], [0.78, 1.1, -0.1], [-0.78, 1.1, -0.1], [0.4, 1.1, -0.78], [-0.4, 1.1, -0.78], [0, 0.8, -0.8]]) p.ball(0.48, c, x, y, z); return p; },
  spiky: (p, c) => { HAIR.short(p, c); for (const [x, z, a] of [[-0.5, 0.35, 0.35], [0, 0.45, 0], [0.5, 0.35, -0.35], [-0.35, -0.2, 0.25], [0.35, -0.2, -0.25], [0, -0.6, 0]]) p.cyl(0, 0.34, 0.75, c, x, 1.95, z, 0.2, 0, a, 5); return p; },
  bald: (p) => p, sides: (p, c) => p.box(0.22, 0.5, 1.2, c, 0.78, 0.75, -0.25).box(0.22, 0.5, 1.2, c, -0.78, 0.75, -0.25).box(1.6, 0.5, 0.24, c, 0, 0.75, -0.76),
};
const HATS = {
  straw: (p, c = 0xf0cf72) => p.cyl(1.55, 1.62, 0.13, c, 0, 1.62, 0, 0, 0, 0, 14).cyl(0.78, 0.88, 0.62, c, 0, 1.95, 0, 0, 0, 0, 12).cyl(0.9, 0.9, 0.16, 0xc84a3a, 0, 1.74, 0, 0, 0, 0, 12),
  cap: (p, c = 0x7a4a2a) => p.box(1.78, 0.42, 1.78, c, 0, 1.7, -0.05, 0, 0, 0, 0.2).box(1.3, 0.14, 0.6, c, 0, 1.52, 0.98, 0.12),
  chef: (p) => p.cyl(0.8, 0.8, 0.6, 0xffffff, 0, 1.85, 0).ball(0.95, 0xffffff, 0, 2.45, 0, 1, 0.65, 1),
  bandana: (p, c = 0xd8423a) => p.box(1.7, 0.36, 1.7, c, 0, 1.45, 0).box(0.5, 0.5, 0.2, c, 0, 1.1, -0.95, 0.3),
  noble: (p, c = 0x3a3f9a) => p.cyl(0.95, 1.05, 0.5, c, 0, 1.78, 0, 0, 0, 0, 12).cyl(1.25, 1.25, 0.12, c, 0, 1.55, 0, 0, 0, 0, 14).box(0.16, 1.1, 0.4, 0xffffff, 0.75, 2.15, -0.25, -0.5, 0, -0.35),
};

// ---------------------------------------------------------------- build
export function createVillager(o = {}) {
  const O = { skin: SKINS[0], hair: 'short', hairColor: 0x5a3420, hat: null, hatColor: undefined, top: 0x3a7ad8, sleeve: null, bottom: 0x5a4632, shoe: 0x3a2a20, belt: 0x4a3020, apron: null, vest: null, skirt: null, scarf: null, beard: null, moustache: null, cape: null, lashes: false, brow: null, wide: 1, scale: 1, name: 'villager', ...o };
  const root = new THREE.Group(); root.name = O.name; root.scale.setScalar(O.scale);
  const G = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const W = O.wide, TW = 2.05 * W, TH = 2.1, TD = 1.05 * (W > 1 ? 1.12 : 1), bits = {};
  const hips = G(root, 0, 2.45, 0), torso = G(hips, 0, 0, 0), neck = G(torso, 0, TH - 0.02, 0), head = G(neck, 0, 0.16, 0); head.scale.setScalar(0.8);
  const sleeve = O.sleeve ?? O.top;

  const T = new Part(); T.box(TW, TH, TD, O.top, 0, TH / 2, 0, 0, 0, 0, 0.14).box(TW + 0.08, 0.24, TD + 0.08, O.belt, 0, 0.2, 0).box(0.36, 0.3, 0.1, 0xe8c048, 0, 0.2, TD / 2 + 0.06);
  T.box(0.95, 0.3, 0.98, O.collar ?? O.top, 0, TH, 0, 0, 0, 0, 0.1);
  if (O.apron != null) T.box(TW * 0.72, TH * 0.72, 0.1, O.apron, 0, TH * 0.42, TD / 2 + 0.05).box(0.16, 0.9, 0.1, O.apron, 0.5, TH * 0.86, TD / 2 + 0.04, 0, 0, 0.1).box(0.16, 0.9, 0.1, O.apron, -0.5, TH * 0.86, TD / 2 + 0.04, 0, 0, -0.1);
  if (O.vest != null) for (const s of [-1, 1]) T.box(TW * 0.36, TH * 0.86, TD + 0.12, O.vest, s * TW * 0.33, TH * 0.56, 0);
  if (O.scarf != null) T.box(1.3, 0.34, 1.3, O.scarf, 0, TH + 0.02, 0, 0, 0, 0, 0.14).box(0.36, 0.95, 0.14, O.scarf, 0.35, TH - 0.5, TD / 2 + 0.08, 0, 0, 0.12);
  if (O.extraTorso) O.extraTorso(T, { TW, TH, TD });
  T.build(torso);
  if (O.cape != null) { const c = new Part().box(TW * 1.05, 3.5, 0.12, O.cape, 0, -1.6, -0.06); const g = G(torso, 0, TH - 0.05, -TD / 2 - 0.05); c.build(g); bits.cape = g; }

  const H = new Part(); H.box(TW * 0.98, 0.42, TD * 0.98, O.bottom, 0, 0.02, 0);
  if (O.skirt != null) { const s = new THREE.CylinderGeometry(1.05 * W, 1.75 * W, O.skirtLen ?? 1.75, 10); s.scale(1, 1, 0.82); H.add(s, O.skirt, 0, -(O.skirtLen ?? 1.75) / 2 + 0.12, 0); if (O.apron != null) H.box(1.25, 1.3, 0.1, O.apron, 0, -0.62, 1.1, -0.26); }
  H.build(hips);

  // head: skin cube with the face on its front
  const faceM = new THREE.MeshStandardMaterial({ roughness: 0.65 }), skinM = new THREE.MeshStandardMaterial({ color: O.skin, roughness: 0.65 });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), [skinM, skinM, skinM, skinM, faceM, skinM]); cube.position.y = 0.75; cube.castShadow = cube.receiveShadow = true; head.add(cube);
  const hairP = new Part(); (HAIR[O.hair] || HAIR.short)(hairP, O.hairColor);
  if (O.beard != null) hairP.box(1.56, 0.5, 0.3, O.beard, 0, 0.16, 0.72, 0, 0, 0, 0.12).box(1.0, O.beardLen ?? 0.5, 0.34, O.beard, 0, 0.02 - (O.beardLen ?? 0.5) / 2, 0.72, 0, 0, 0, 0.14);
  if (O.moustache != null) for (const s of [-1, 1]) hairP.box(0.62, 0.22, 0.2, O.moustache, s * 0.3, 0.46, 0.82, 0, 0, s * 0.22).box(0.2, 0.32, 0.16, O.moustache, s * 0.6, 0.55, 0.82, 0, 0, -s * 0.3);
  bits.hair = hairP.build(head);
  if (O.hat) { const hp = new Part(); const g = G(head, 0, 0, 0); (typeof O.hat === 'function' ? O.hat : HATS[O.hat])(hp, O.hatColor); hp.build(g); bits.hat = g; }
  if (O.extraHead) O.extraHead(head, bits, G);

  const limbs = {};
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const sh = G(torso, s * (TW / 2 + 0.47), TH - 0.15, 0), el = G(sh, 0, -0.95, 0), ha = G(el, 0, -0.9, 0), a = 0.88 * (W > 1 ? 1.12 : 1);
    const A = new Part(O.armorMat ? metal : cloth); A.box(a, 1.08, a, sleeve, 0, -0.45, 0, 0, 0, 0, 0.12); if (O.extraArm) O.extraArm(A, s); A.build(sh);
    const B = new Part(); if (O.bareArm) B.box(a * 0.94, 0.95, a * 0.94, O.skin, 0, -0.4, 0, 0, 0, 0, 0.12); else B.box(a * 0.96, 0.72, a * 0.96, sleeve, 0, -0.3, 0, 0, 0, 0, 0.1).box(a, 0.2, a, O.cuff ?? O.belt, 0, -0.68, 0); B.build(el);
    new Part().box(0.76, 0.5, 0.76, O.skin, 0, -0.22, 0, 0, 0, 0, 0.1).build(ha);
    const hp = G(hips, s * 0.5 * (W > 1 ? 1.1 : 1), 0.05, 0), kn = G(hp, 0, -1.08, 0), ft = G(kn, 0, -0.98, 0);
    const L1 = new Part().box(0.96, 1.15, 0.98, O.bottom, 0, -0.55, 0).build(hp), L2 = new Part().box(0.92, 1.05, 0.94, O.bottom, 0, -0.42, 0).build(kn);
    new Part().box(0.98, 0.56, 1.3, O.shoe, 0, -0.17, 0.12, 0, 0, 0, 0.12).build(ft);
    limbs[k] = { sh, el, ha, hp, kn, ft, L1, L2 };
  }
  const joints = { root, hips, torso, neck, head, shoulderL: limbs.L.sh, elbowL: limbs.L.el, shoulderR: limbs.R.sh, elbowR: limbs.R.el, hipL: limbs.L.hp, kneeL: limbs.L.kn, footL: limbs.L.ft, hipR: limbs.R.hp, kneeR: limbs.R.kn, footR: limbs.R.ft };
  let curExpr = 'neutral', curBlink = false, soot = false;
  const redraw = () => { faceM.map = faceTexture(O.skin, curExpr, curBlink, { lashes: O.lashes, brow: O.brow ?? (O.hair === 'bald' ? O.moustache ?? 0x4a2c1a : O.hairColor), soot, eye: O.eye }); faceM.needsUpdate = true; };
  function setExpression(e = 'neutral', b = false) { if (!VILLAGER_EXPRESSIONS.includes(e)) e = 'neutral'; if (e === curExpr && b === curBlink && faceM.map) return; curExpr = e; curBlink = b; redraw(); }
  setExpression('neutral');
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k]; r ? j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0) : j.rotation.set(0, 0, 0); }
    hips.position.y = 2.45 + (pose.hipsY || 0);
    if (bits.cape) bits.cape.rotation.x = 0.1 + Math.max(0, pose.torso?.[0] || 0) * 0.8;
  }
  return { root, joints, hands: { L: limbs.L.ha, R: limbs.R.ha }, limbs, bits, setPose, setExpression, show: (k, on) => { if (bits[k]) bits[k].visible = on; }, setSoot: (on) => { if (on !== soot) { soot = on; redraw(); } }, height: 5.7 * O.scale, name: O.name, opts: O };
}

// ---------------------------------------------------------------- special people
export function createKnight(o = {}) {
  const st = 0xc8d0dc, dk = 0x8a94a4, red = 0xd8323a;
  return createVillager({ name: 'knight', skin: SKINS[0], top: st, sleeve: st, bottom: dk, shoe: dk, belt: 0x6a4a2a, cuff: dk, cape: red, armorMat: true, hair: 'bald', brow: 0x6a4020,
    extraTorso: (T, { TW, TH, TD }) => T.box(TW * 0.82, TH * 0.6, 0.24, 0xe4e9f0, 0, TH * 0.6, TD / 2 + 0.05).box(0.16, TH * 0.6, 0.12, 0xe8c048, 0, TH * 0.6, TD / 2 + 0.2).box(0.8, 0.16, 0.12, 0xe8c048, 0, TH * 0.68, TD / 2 + 0.2),
    extraArm: (A, s) => A.box(1.2, 0.5, 1.2, 0xe4e9f0, s * 0.06, 0.1, 0, 0, 0, 0, 0.18).box(1.26, 0.14, 1.26, 0xe8c048, s * 0.06, -0.12, 0),
    hat: (p) => { p.box(1.82, 0.5, 1.82, st, 0, 1.55, 0, 0, 0, 0, 0.18).box(1.82, 1.35, 0.3, st, 0, 0.8, -0.78).box(0.28, 1.35, 1.5, st, 0.8, 0.8, -0.1).box(0.28, 1.35, 1.5, st, -0.8, 0.8, -0.1).box(1.86, 0.34, 0.5, dk, 0, 1.45, 0.82, -0.35).box(1.86, 0.14, 1.86, 0xe8c048, 0, 1.3, 0); for (let i = 0; i < 6; i++) p.ball(0.4 - i * 0.02, red, 0, 2.05 + Math.sin(i * 0.55) * 0.35, 0.55 - i * 0.34, 0.6, 1.1, 1); }, ...o });
}
export function createStrongman(o = {}) {
  const v = createVillager({ name: 'strongman', skin: SKINS[1], top: SKINS[1], sleeve: SKINS[1], collar: SKINS[1], bareArm: true, bottom: 0x4a5a8a, shoe: 0x2a2a30, belt: 0x2a2018, hair: 'bald', moustache: 0x3a2014, brow: 0x3a2014, wide: 1.28, scale: 1.1,
    extraTorso: (T, { TW, TH, TD }) => { for (const s of [-1, 1]) T.box(0.24, TH * 1.0, TD + 0.14, 0xd8423a, s * 0.72, TH * 0.52, 0).box(1.0, 0.72, 0.24, 0xf0c09a, s * 0.56, TH * 0.68, TD / 2 - 0.02); },
    extraArm: (A) => A.ball(0.62, SKINS[1], 0, -0.35, 0.18, 1, 1, 0.9), ...o });
  // underneath: white boxers with red hearts and bare legs
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff8f2'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff3d5e';
  for (const [x, y] of [[32, 26], [96, 26], [64, 72], [0, 72], [128, 72], [32, 112], [96, 112]]) { g.beginPath(); g.moveTo(x, y + 15); g.bezierCurveTo(x - 24, y - 2, x - 12, y - 19, x, y - 6); g.bezierCurveTo(x + 12, y - 19, x + 24, y - 2, x, y + 15); g.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const bm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const under = []; const box = (p, w, h, d, m, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.y = y; b.castShadow = b.receiveShadow = true; b.visible = false; p.add(b); under.push(b); };
  const skinM = new THREE.MeshStandardMaterial({ color: SKINS[1], roughness: 0.7 });
  box(v.joints.hips, 2.62, 0.72, 1.24, bm, 0.0);
  for (const k of ['L', 'R']) { box(v.limbs[k].hp, 1.08, 0.72, 1.12, bm, -0.36); box(v.limbs[k].hp, 0.82, 0.6, 0.84, skinM, -0.85); box(v.limbs[k].kn, 0.78, 1.05, 0.8, skinM, -0.4); }
  const hipMesh = v.joints.hips.children.find((m) => m.isMesh);
  v.rip = (on) => { under.forEach((b) => { b.visible = on; }); for (const k of ['L', 'R']) { v.limbs[k].L1.visible = v.limbs[k].L2.visible = !on; } hipMesh.visible = !on; };
  v.rip(false);
  return v;
}
export function createWizard(o = {}) {
  const pur = 0x6a3ac8, gold = 0xf2c84a;
  const v = createVillager({ name: 'wizard', skin: SKINS[4], top: pur, sleeve: pur, bottom: 0x3a2070, shoe: 0x3a2070, belt: gold, cuff: gold, skirt: pur, skirtLen: 2.7, hair: 'long', hairColor: 0xf0f0f4, brow: 0xd8d8e0, beard: 0xf4f4f8, beardLen: 1.5,
    extraHead: (head, bits, G) => {
      const hat = G(head, 0, 1.45, 0), p = new Part(); p.cyl(1.7, 1.78, 0.14, pur, 0, 0.05, 0, 0, 0, 0, 16).cyl(0.72, 1.0, 0.9, pur, 0, 0.5, 0, 0, 0, 0, 12).cyl(0.42, 0.72, 0.9, pur, 0, 1.35, -0.06, -0.12, 0, 0, 12).cyl(0.06, 0.42, 1.2, pur, 0, 2.3, -0.36, -0.42, 0, 0, 12).cyl(1.04, 1.06, 0.24, gold, 0, 0.22, 0, 0, 0, 0, 12);
      for (const [a, y, r] of [[0.2, 0.75, 0.86], [1.7, 0.6, 0.93], [-1.4, 0.7, 0.88], [0.7, 1.35, 0.6], [-0.5, 1.5, 0.56]]) p.box(0.24, 0.24, 0.08, gold, Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0.78);
      p.build(hat); bits.hat = hat; const tip = G(hat, 0, 2.6, -0.55); bits.hatTip = tip;
      const burnt = G(head, 0, 1.45, 0), q = new Part(); q.cyl(1.35, 1.5, 0.14, 0x1c181c, 0, 0.05, 0, 0.05, 0, 0.06, 9).cyl(0.62, 0.95, 0.75, 0x241e22, 0, 0.42, 0, 0.1, 0, 0.12, 9); for (let i = 0; i < 7; i++) q.cyl(0, 0.2, 0.5, 0x1c181c, Math.sin(i * 0.9) * 0.55, 0.95, Math.cos(i * 0.9) * 0.55, 0.3, i, 0, 4); q.build(burnt); burnt.visible = false; bits.burnt = burnt;
    }, ...o });
  // staff in the right hand
  const staff = new THREE.Group(); staff.position.set(0, -0.3, 0.1); v.hands.R.add(staff);
  new Part().cyl(0.13, 0.16, 6.2, 0x7a4e2c, 0, 0.4, 0, 0, 0, 0, 7).cyl(0.34, 0.16, 0.5, 0xf2c84a, 0, 3.6, 0, 0, 0, 0, 7).build(staff);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0x9ff4ff, emissive: 0x3ad8ff, emissiveIntensity: 1.6, roughness: 0.2 })); orb.position.y = 4.15; staff.add(orb);
  v.staff = staff; v.orb = orb;
  v.burn = (on) => { v.bits.hat.visible = !on; v.bits.burnt.visible = on; v.setSoot(on); };
  return v;
}

// a varied cast of ordinary townsfolk (deterministic list; take as many as you need)
export const TOWNSFOLK = [
  { name: 'baker', skin: SKINS[0], hair: 'short', hairColor: 0x4a2c1a, hat: 'chef', top: 0xf4f0e6, bottom: 0x6a5a4a, apron: 0xffffff, moustache: 0x4a2c1a, wide: 1.12 },
  { name: 'girl', skin: SKINS[4], hair: 'pigtails', hairColor: 0xb8642a, top: 0xf06a9a, bottom: 0xf4e4d0, skirt: 0xf06a9a, lashes: true, scale: 0.74 },
  { name: 'farmer', skin: SKINS[1], hair: 'short', hairColor: 0x6a4a2a, hat: 'straw', top: 0xe8e0c8, bottom: 0x3a62a8, vest: 0x3a62a8 },
  { name: 'lady', skin: SKINS[0], hair: 'bun', hairColor: 0xd8a83a, top: 0x3aa87a, bottom: 0x2a7a5a, skirt: 0x3aa87a, apron: 0xfff4e0, lashes: true },
  { name: 'oldman', skin: SKINS[4], hair: 'sides', hairColor: 0xe4e4e8, beard: 0xeaeaee, beardLen: 0.8, top: 0x8a6a4a, bottom: 0x5a4a3a, vest: 0x6a4a32, brow: 0xd8d8dc, scale: 0.92 },
  { name: 'boy', skin: SKINS[2], hair: 'curly', hairColor: 0x2a1a14, top: 0xf2b83a, bottom: 0x4a6a3a, scale: 0.72 },
  { name: 'smith', skin: SKINS[3], hair: 'bald', beard: 0x241812, brow: 0x241812, hat: 'bandana', hatColor: 0xd8423a, top: 0xb8b0a4, bottom: 0x4a4038, apron: 0x6a4228, wide: 1.2, bareArm: true },
  { name: 'redhair', skin: SKINS[0], hair: 'long', hairColor: 0xc84a2a, top: 0x5a6ad8, bottom: 0x3a4498, skirt: 0x5a6ad8, scarf: 0xffd24a, lashes: true },
  { name: 'merchant', skin: SKINS[2], hair: 'short', hairColor: 0x2a1c18, hat: 'cap', hatColor: 0x2e7a6a, top: 0xd87a3a, bottom: 0x4a3a5a, vest: 0x7a3a5a, moustache: 0x2a1c18 },
  { name: 'youth', skin: SKINS[1], hair: 'spiky', hairColor: 0x7a3a20, top: 0xd8483a, bottom: 0x3a3a48, scarf: 0xf4f0e6 },
  { name: 'granny', skin: SKINS[4], hair: 'bun', hairColor: 0xdcdce2, top: 0x9a6ab8, bottom: 0x6a4a88, skirt: 0x9a6ab8, scarf: 0xf4e4c8, brow: 0xc8c8d0, lashes: true, scale: 0.86 },
  { name: 'teen', skin: SKINS[3], hair: 'bowl', hairColor: 0x1e1412, top: 0x4ab8d8, bottom: 0x6a5a3a, belt: 0x2a2018, scale: 0.94 },
  { name: 'noble', skin: SKINS[0], hair: 'long', hairColor: 0x7a4a2a, hat: 'noble', hatColor: 0x4a3aa8, top: 0x4a3aa8, bottom: 0xf0e8d8, vest: 0x6a5ad0, scarf: 0xffffff, moustache: 0x7a4a2a, cape: 0x8a2a5a },
];
