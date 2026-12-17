// Supporting characters (blocky, same rig/joint names as Ohm so POSES and walk() work on them).
// Each must look clearly different from Ohm (colours, hair, outfit).
//   const vendor = createNPC({ top: 0xd94f3d, apron: 0xf5f0e6, hair: 'bun' }); scene.add(vendor.root);
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowSprite } from './fx.js';

const cache = {};
function M(color, { rough = 0.8, metal = 0, emissive = 0, ei = 0 } = {}) {
  const k = [color, rough, metal, emissive, ei].join('-');
  return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }));
}
function box(w, h, d, mat, r = 0.06) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }

const EXPR = ['neutral', 'smile', 'laugh', 'scared', 'angry', 'smirk', 'shock', 'blank'];
function drawFace(g, S, skin, expr, eyeColor, blink) {
  g.fillStyle = skin; g.fillRect(0, 0, S, S);
  const ey = S * 0.48, ex = S * 0.2, er = S * 0.06;
  g.fillStyle = '#1b1620'; g.strokeStyle = '#1b1620'; g.lineCap = 'round';
  // eyes
  for (const s of [-1, 1]) {
    const x = S / 2 + s * ex;
    if (blink || expr === 'laugh') { g.lineWidth = S * 0.025; g.beginPath(); g.arc(x, ey + (expr === 'laugh' ? er * 0.6 : 0), er, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
    const big = expr === 'scared' || expr === 'shock';
    g.fillStyle = eyeColor || '#1b1620'; g.beginPath(); g.ellipse(x, ey, er * (big ? 1.1 : 0.85), er * (big ? 1.35 : 1.05), 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - er * 0.25, ey - er * 0.35, er * 0.28, 0, Math.PI * 2); g.fill();
  }
  // brows
  g.lineWidth = S * 0.03; g.strokeStyle = '#1b1620';
  for (const s of [-1, 1]) {
    const x = S / 2 + s * ex, y = ey - S * 0.14;
    const tilt = expr === 'angry' ? 0.18 : expr === 'scared' ? -0.15 : expr === 'smirk' ? (s > 0 ? 0.12 : -0.04) : 0;
    g.beginPath(); g.moveTo(x - S * 0.08, y - s * tilt * S * 0.4 * -1); g.lineTo(x + S * 0.08, y + s * tilt * S * 0.4 * -1); g.stroke();
  }
  // mouth
  const my = S * 0.72; g.lineWidth = S * 0.025;
  g.beginPath();
  if (expr === 'smile') g.arc(S / 2, my - S * 0.05, S * 0.09, 0.2 * Math.PI, 0.8 * Math.PI);
  else if (expr === 'laugh') { g.fillStyle = '#3a1820'; g.ellipse(S / 2, my, S * 0.11, S * 0.08, 0, 0, Math.PI); g.fill(); g.beginPath(); }
  else if (expr === 'scared' || expr === 'shock') { g.fillStyle = '#3a1820'; g.ellipse(S / 2, my, S * 0.06, S * 0.08, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); }
  else if (expr === 'angry') { g.moveTo(S * 0.4, my + S * 0.02); g.lineTo(S * 0.6, my - S * 0.01); }
  else if (expr === 'smirk') { g.moveTo(S * 0.42, my); g.quadraticCurveTo(S * 0.55, my + S * 0.02, S * 0.62, my - S * 0.05); }
  else if (expr !== 'blank') { g.moveTo(S * 0.44, my); g.lineTo(S * 0.56, my); }
  g.stroke();
}

export function createNPC({
  skin = 0xe8b48c, top = 0x3a5a8c, bottom = 0x2d2d38, shoes = 0x1e1e22, hairColor = 0x1c1410,
  hair = 'short', apron = null, cape = null, hat = null, belt = null, emblem = null, scale = 1,
  eyeColor = null, eyesGlow = null, horns = false, armor = null, seed = 1,
} = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.scale.setScalar(scale); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 2.45; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.0, TH = 2.1, TD = 1.0;
  const topM = M(top), botM = M(bottom), skinM = M(skin, { rough: 0.6 });
  torso.add(at(box(TW, TH, TD, topM, 0.12), 0, TH / 2, 0));
  if (apron) torso.add(at(box(TW * 0.8, TH * 0.75, 0.06, M(apron)), 0, TH * 0.4, TD / 2 + 0.03));
  if (belt) torso.add(at(box(TW + 0.04, 0.22, TD + 0.04, M(belt, { metal: 0.3, rough: 0.5 })), 0, 0.14, 0));
  if (emblem) {
    const em = new THREE.Mesh(new THREE.CircleGeometry(0.38, 6), M(0x222222, { emissive: emblem, ei: 2.2 }));
    torso.add(at(em, 0, TH * 0.62, TD / 2 + 0.02));
  }
  if (armor) for (const s of [-1, 1]) torso.add(at(box(0.9, 0.35, 1.15, M(armor, { metal: 0.6, rough: 0.35 }), 0.1), s * (TW / 2 + 0.3), TH - 0.05, 0));
  let capeMesh = null;
  if (cape) { capeMesh = new THREE.Group(); capeMesh.position.set(0, TH - 0.1, -TD / 2 - 0.05); torso.add(capeMesh); capeMesh.add(at(box(TW * 1.05, 3.6, 0.08, M(cape, { rough: 0.6 })), 0, -1.8, 0)); }

  // head + face
  const neck = new THREE.Group(); neck.position.y = TH + 0.12; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const HS = 1.45;
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
  const faceM = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.6 });
  const hm = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [skinM, skinM, skinM, skinM, faceM, skinM]);
  hm.position.y = HS / 2; hm.castShadow = true; head.add(hm);
  const hairM = M(hairColor, { rough: 0.75 });
  if (hair === 'short') { head.add(at(box(HS + 0.1, 0.35, HS + 0.1, hairM, 0.12), 0, HS - 0.02, 0)); head.add(at(box(HS + 0.1, HS * 0.7, 0.2, hairM, 0.08), 0, HS * 0.62, -HS / 2 - 0.05)); }
  if (hair === 'bun') { head.add(at(box(HS + 0.1, 0.4, HS + 0.1, hairM, 0.15), 0, HS, 0)); const bun = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), hairM); head.add(at(bun, 0, HS + 0.35, -0.3)); head.add(at(box(HS + 0.1, HS * 0.8, 0.2, hairM, 0.08), 0, HS * 0.6, -HS / 2 - 0.05)); }
  if (hair === 'spiky') { head.add(at(box(HS + 0.1, 0.35, HS + 0.1, hairM, 0.12), 0, HS, 0)); for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 5), hairM); head.add(at(c, -0.6 + i * 0.2, HS + 0.4, -0.1 + (i % 2) * 0.2, -0.2, 0, (i - 3) * 0.12)); } }
  if (hair === 'long') { head.add(at(box(HS + 0.12, 0.4, HS + 0.12, hairM, 0.15), 0, HS, 0)); head.add(at(box(HS + 0.14, HS * 1.3, 0.3, hairM, 0.1), 0, HS * 0.4, -HS / 2 - 0.08)); for (const s of [-1, 1]) head.add(at(box(0.2, HS * 1.1, HS * 0.7, hairM, 0.08), s * (HS / 2 + 0.08), HS * 0.5, -0.2)); }
  if (hat === 'police') { head.add(at(box(HS + 0.2, 0.45, HS + 0.2, M(0x1d2a4a), 0.1), 0, HS + 0.15, 0)); head.add(at(box(HS + 0.1, 0.08, 0.6, M(0x111111, { rough: 0.3 })), 0, HS - 0.02, HS / 2 + 0.2)); head.add(at(box(0.3, 0.25, 0.05, M(0xd4af37, { metal: 0.8, rough: 0.3 })), 0, HS + 0.18, HS / 2 + 0.11)); }
  if (hat === 'visor') head.add(at(box(HS + 0.06, 0.32, 0.12, M(0x67e8f9, { emissive: 0x22d3ee, ei: 1.5, rough: 0.2 })), 0, HS * 0.52, HS / 2 + 0.05));
  if (horns) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 6), M(0x2a2228, { rough: 0.5 })); head.add(at(h, s * 0.5, HS + 0.45, 0, 0, 0, -s * 0.35)); }
  const eyeGlows = [];
  if (eyesGlow) for (const s of [-1, 1]) { const g = glowSprite(head, 0.7, eyesGlow); g.position.set(s * HS * 0.2, HS * 0.52, HS / 2 + 0.12); eyeGlows.push(g); }

  // arms + legs
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * (TW / 2 + 0.47), TH - 0.15, 0); torso.add(sh);
    sh.add(at(box(0.92, 1.0, 0.95, topM, 0.12), 0, -0.45, 0));
    const el = new THREE.Group(); el.position.y = -0.95; sh.add(el);
    el.add(at(box(0.88, 0.85, 0.9, armor ? M(armor, { metal: 0.6, rough: 0.35 }) : topM, 0.1), 0, -0.38, 0));
    el.add(at(box(0.76, 0.5, 0.76, skinM, 0.1), 0, -1.08, 0));
    return { sh, el };
  }
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.98, 1.15, 1.0, botM, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.96, 1.0, 0.98, botM, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.98, 0.42, 1.25, M(shoes, { rough: 0.6 }), 0.1), 0, -0.2, 0.1));
    return { hip, knee, foot };
  }
  const aL = arm(1), aR = arm(-1), lL = leg(1), lR = leg(-1);

  const g2 = fc.getContext('2d'); const skinCss = '#' + new THREE.Color(skin).getHexString();
  let cur = '';
  function setExpression(expr = 'neutral', blink = false) {
    if (!EXPR.includes(expr)) expr = 'neutral';
    const k = expr + blink; if (k === cur) return; cur = k;
    drawFace(g2, 256, skinCss, expr, eyeColor, blink); ftex.needsUpdate = true;
  }
  setExpression('neutral');
  const joints = { hips, torso, neck, head, shoulderL: aL.sh, elbowL: aL.el, shoulderR: aR.sh, elbowR: aR.el, hipL: lL.hip, kneeL: lL.knee, footL: lL.foot, hipR: lR.hip, kneeR: lR.knee, footR: lR.foot };
  function setPose(p = {}) {
    for (const [k, j] of Object.entries(joints)) { const v = p[k] || [0, 0, 0]; j.rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); }
    hips.position.y = 2.45 + (p.hipsY || 0);
  }
  return { root, body, joints, setPose, setExpression, cape: capeMesh, eyeGlows, height: 5.6 * scale, headTop: () => head.localToWorld(new THREE.Vector3(0, HS + 0.9, 0)) };
}

// presets used in the "Zero" episode
export const CAST = {
  vendor:  { skin: 0xe9b48a, top: 0xc0473a, bottom: 0x3a3340, apron: 0xf3ede2, hair: 'bun', hairColor: 0x2a1a14 },
  police:  { skin: 0xd9a47c, top: 0x2a3f6e, bottom: 0x1f2a45, hat: 'police', belt: 0x15151a, hair: 'short' },
  hero:    { skin: 0xf0c49c, top: 0xeae6f2, bottom: 0xeae6f2, shoes: 0xd4af37, cape: 0x14b8a6, belt: 0xd4af37, emblem: 0x2dd4bf, armor: 0xd4af37, hair: 'spiky', hairColor: 0xe8c66a, hat: 'visor' },
  giant:   { skin: 0x24202a, top: 0x18151d, bottom: 0x141218, shoes: 0x0e0c10, hair: 'none', horns: true, eyesGlow: 0xff2244, eyeColor: '#ff3355', armor: 0x2e2833 },
  crowd: [
    { top: 0x6b8f4e, bottom: 0x34343c, hair: 'short', hairColor: 0x3a2a1c, skin: 0xe2b08a },
    { top: 0xd9a441, bottom: 0x2b3550, hair: 'long', hairColor: 0x140f0c, skin: 0xf0c8a4 },
    { top: 0x8a4f9e, bottom: 0x2f2f36, hair: 'short', hairColor: 0x5a3a22, skin: 0xc98f68 },
    { top: 0xe5e1d8, bottom: 0x5a4a3c, hair: 'bun', hairColor: 0x2a1a14, skin: 0xedc1a0 },
    { top: 0x2f6f73, bottom: 0x2b2b30, hair: 'spiky', hairColor: 0x1a1412, skin: 0xdba882 },
    { top: 0xb5523b, bottom: 0x3c3a44, hair: 'long', hairColor: 0x6b4524, skin: 0xf2cfae },
    { top: 0x4a5a7a, bottom: 0x22222a, hair: 'short', hairColor: 0x0f0c0a, skin: 0xb98260 },
    { top: 0xd47fa6, bottom: 0x34303a, hair: 'bun', hairColor: 0x1a1210, skin: 0xf0c4a0 },
  ],
};
