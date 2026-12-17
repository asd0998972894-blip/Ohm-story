// VILLAGER: generic blocky townsperson for OHM STORY (format 1). Same rig/joint names as Ohm, so every
// pose in actions.js works. Options give each one a different look and an optional class prop:
//   cls: null | 'sword' (swordsman: sword + shoulder pad) | 'mage' (staff + glowing orb + pointed hat)
//        | 'assassin' (hood up, face mask, twin daggers, dark cloak)
// Expressions: neutral, happy, laugh, surprised, angry, shout, bow (eyes closed), scared
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowSprite } from './forms.js';

const cache = {};
function mat(color, { rough = 0.8, metal = 0, noise = 10, emissive = 0, ei = 0 } = {}) {
  const key = `${color}-${rough}-${metal}-${emissive}-${ei}`;
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, 64, 64);
  const img = g.getImageData(0, 0, 64, 64); let s = 13579 + (color % 977);
  for (let i = 0; i < img.data.length; i += 4) { const n = (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * noise; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (cache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }));
}
function box(w, h, d, m, r = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

export const VILLAGER_EXPRESSIONS = ['neutral', 'happy', 'laugh', 'surprised', 'angry', 'shout', 'bow', 'scared'];

function drawFace(g, W, H, expr, blink, C) {
  g.fillStyle = hex(C.skin); g.fillRect(0, 0, W, H);
  if (C.mask) { g.fillStyle = hex(C.mask); g.fillRect(0, H * 0.68, W, H * 0.32); }
  const eyeY = H * 0.56, eyeDX = W * 0.2, eyeW = W * 0.1, eyeH = H * 0.085;
  const closed = blink || expr === 'bow' || expr === 'laugh';
  const tilt = { angry: 0.4, shout: 0.35, surprised: -0.3, scared: -0.35, happy: -0.1, laugh: -0.15 }[expr] ?? 0.08;
  for (const side of [-1, 1]) {
    const cx = W / 2 + side * eyeDX;
    g.lineCap = 'round';
    if (closed) {   // happy closed arcs
      g.strokeStyle = '#1a100a'; g.lineWidth = H * 0.03; g.beginPath();
      g.arc(cx, eyeY + eyeH * 0.4, eyeW * 0.8, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    } else {
      const open = { surprised: 1.3, scared: 1.25 }[expr] ?? 1;
      g.beginPath(); g.ellipse(cx, eyeY, eyeW, eyeH * open, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.08, eyeW * 0.6, 0, Math.PI * 2); g.fillStyle = hex(C.eye); g.fill();
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.08, eyeW * 0.3, 0, Math.PI * 2); g.fillStyle = '#120a05'; g.fill();
      g.beginPath(); g.arc(cx - eyeW * 0.25, eyeY - eyeH * 0.25, eyeW * 0.16, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    }
    g.lineWidth = H * 0.035; g.strokeStyle = '#24170f';
    const by = eyeY - eyeH * 2.0 - (expr === 'surprised' || expr === 'scared' ? H * 0.04 : 0);
    g.beginPath(); g.moveTo(cx - side * eyeW * 0.6, by + tilt * H * 0.07); g.lineTo(cx + side * eyeW * 1.0, by - tilt * H * 0.05); g.stroke();
  }
  if (C.mask) return;
  const my = H * 0.8, mw = W * 0.08;
  g.strokeStyle = '#5a2a1c'; g.fillStyle = '#4a1a12'; g.lineWidth = H * 0.022; g.beginPath();
  switch (expr) {
    case 'happy': case 'bow': g.arc(W / 2, my - H * 0.03, mw, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
    case 'laugh': case 'shout': {
      const big = expr === 'shout' ? 1.25 : 1;
      g.moveTo(W / 2 - mw * 1.3 * big, my - H * 0.04); g.lineTo(W / 2 + mw * 1.3 * big, my - H * 0.04);
      g.quadraticCurveTo(W / 2 + mw * 1.2 * big, my + H * 0.08 * big, W / 2, my + H * 0.085 * big);
      g.quadraticCurveTo(W / 2 - mw * 1.2 * big, my + H * 0.08 * big, W / 2 - mw * 1.3 * big, my - H * 0.04); g.fill();
      g.fillStyle = '#c8564a'; g.beginPath(); g.ellipse(W / 2, my + H * 0.055 * big, mw * 0.7, H * 0.02, 0, 0, Math.PI * 2); g.fill();
      break; }
    case 'surprised': case 'scared': g.ellipse(W / 2, my, mw * 0.45, H * 0.04, 0, 0, Math.PI * 2); g.fill(); break;
    case 'angry': g.moveTo(W / 2 - mw, my + H * 0.015); g.lineTo(W / 2 + mw, my - H * 0.01); g.stroke(); break;
    default: g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke();
  }
}

export const VILLAGER_PALETTE = {
  shirts: [0x8a3b2e, 0x2f5d8a, 0x5d7a3a, 0xb0873a, 0x6a4a8a, 0x3a7a74, 0x9a5a2a, 0x7a2a4a],
  pants: [0x3a3226, 0x2a2e3a, 0x4a3a2a, 0x2e3a2e],
  skins: [0xf2c6a0, 0xe0a47e, 0xc98a5e, 0x9a6440],
  hairs: [0x2a1a12, 0x6a3a1a, 0xc89a4a, 0x8a8a8a, 0x1a1a1a, 0xa04a1a],
};

export function createVillager({ shirt = 0x8a3b2e, pants = 0x3a3226, skin = 0xf2c6a0, hair = 0x2a1a12, eye = 0x4a2c16,
  hairStyle = 0, cls = null, apron = null, belt = 0x3a2416 } = {}) {
  const isA = cls === 'assassin';
  const C = { skin, eye, mask: isA ? 0x15141a : null };
  if (isA) { shirt = 0x1c1b22; pants = 0x18171c; }
  const M = { shirt: mat(shirt), shirtD: mat(new THREE.Color(shirt).multiplyScalar(0.78).getHex()), pants: mat(pants), skin: mat(skin, { noise: 3, rough: 0.6 }),
    hair: mat(hair, { noise: 14, rough: 0.7 }), shoe: mat(0x2a1e16, { rough: 0.7 }), belt: mat(belt, { rough: 0.6 }), metal: mat(0xc8ccd4, { metal: 0.85, rough: 0.3, noise: 0 }),
    gold: mat(0xd8a838, { metal: 0.8, rough: 0.35, noise: 0 }) };

  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 1.95, TH = 2.05, TD = 1.0;
  torso.add(at(box(TW, TH, TD, M.shirt, 0.12), 0, TH / 2, 0));
  torso.add(at(box(TW + 0.06, 0.22, TD + 0.06, M.belt, 0.05), 0, 0.2, 0));
  torso.add(at(box(0.28, 0.2, 0.08, M.gold, 0.03), 0, 0.2, TD / 2 + 0.04));
  if (apron) torso.add(at(box(1.3, 1.5, 0.06, mat(apron), 0.03), 0, 0.8, TD / 2 + 0.04));
  torso.add(at(box(0.7, 0.35, 0.06, M.shirtD, 0.03), 0, TH - 0.15, TD / 2 + 0.02));   // collar

  const neck = new THREE.Group(); neck.position.y = TH + 0.1; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.05; neck.add(head);
  const HS = 1.45;
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 });
  const hm = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  hm.position.y = HS / 2; hm.castShadow = true; head.add(hm);
  // hair styles (simple blocky)
  if (!isA) {
    if (hairStyle === 0) { head.add(at(box(HS + 0.1, 0.35, HS + 0.1, M.hair, 0.12), 0, HS + 0.1, 0)); head.add(at(box(HS + 0.1, HS * 0.6, 0.25, M.hair, 0.08), 0, HS * 0.7, -HS / 2 - 0.05)); }
    else if (hairStyle === 1) { head.add(at(box(HS + 0.14, 0.5, HS + 0.14, M.hair, 0.2), 0, HS + 0.12, 0)); head.add(at(box(HS + 0.14, 0.3, 0.35, M.hair, 0.1), 0, HS - 0.05, HS / 2)); head.add(at(box(HS + 0.14, HS * 1.1, 0.3, M.hair, 0.1), 0, HS * 0.4, -HS / 2 - 0.08)); }
    else if (hairStyle === 2) { head.add(at(box(HS * 0.95, 0.2, HS * 0.95, M.hair, 0.08), 0, HS + 0.05, 0)); head.add(at(box(0.5, 0.25, 0.2, M.hair, 0.05), 0, HS * 0.25, HS / 2 + 0.05)); }   // short + beard
    else { head.add(at(box(HS + 0.3, 0.12, HS + 0.3, mat(0x6a4a2a), 0.04), 0, HS + 0.05, 0)); head.add(at(box(HS * 0.8, 0.45, HS * 0.8, mat(0x6a4a2a), 0.08), 0, HS + 0.3, 0)); } // hat
  }

  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.44), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.88, 1.0, 0.9, M.shirt, 0.1), 0, -0.45, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.84, 0.75, 0.86, M.shirtD, 0.1), 0, -0.32, 0));
    const hand = new THREE.Group(); hand.position.y = -0.85; elbow.add(hand);
    hand.add(at(box(0.74, 0.5, 0.74, isA ? mat(0x111116) : M.skin, 0.1), 0, -0.2, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.48, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.95, 1.12, 0.98, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.92, 0.95, 0.94, M.pants, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.95, 0.42, 1.25, M.shoe, 0.1), 0, -0.2, 0.12));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  // ---- class props ----
  let prop = null, orb = null;
  if (cls === 'sword') {
    torso.add(at(box(1.1, 0.35, 1.1, M.metal, 0.1), TW / 2 + 0.4, TH + 0.05, 0));          // shoulder pad (left)
    prop = new THREE.Group();
    prop.add(at(box(0.16, 3.0, 0.07, M.metal, 0.03), 0, 1.7, 0));        // blade
    prop.add(at(box(0.85, 0.16, 0.22, M.gold, 0.04), 0, 0.2, 0));        // guard
    prop.add(at(box(0.18, 0.55, 0.18, M.belt, 0.04), 0, -0.15, 0));      // grip
    prop.add(at(box(0.26, 0.2, 0.26, M.gold, 0.06), 0, -0.48, 0));
    prop.position.set(0, -0.3, 0.1); prop.rotation.x = Math.PI / 2; armR.hand.add(prop);
  } else if (cls === 'mage') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.0, 4), mat(0x3a2a7a)); hat.rotation.y = Math.PI / 4; hat.position.y = HS + 1.0; hat.castShadow = true; head.add(hat);
    head.add(at(box(2.2, 0.12, 2.2, mat(0x3a2a7a), 0.05), 0, HS + 0.05, 0));
    prop = new THREE.Group();
    prop.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 6), mat(0x5a3a22)), 0, 0.6, 0));
    orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0x4ac8ff, emissiveIntensity: 2 }));
    orb.position.y = 2.85; prop.add(orb);
    const gl = glowSprite(0x6ad0ff, 2.2); gl.position.y = 2.85; prop.add(gl); orb.userData.glow = gl;
    prop.position.set(0, -0.3, 0.05); armR.hand.add(prop);
  } else if (isA) {
    const hood = mat(0x22202a);
    head.add(at(box(HS + 0.3, HS + 0.25, HS + 0.3, hood, 0.25), 0, HS / 2 + 0.12, -0.12));
    head.add(at(box(HS + 0.32, 0.5, 0.3, hood, 0.1), 0, HS + 0.1, HS / 2 + 0.05));     // hood brim shadows the eyes
    torso.add(at(box(TW + 0.3, TH + 1.2, 0.2, mat(0x1a1920), 0.06), 0, TH / 2 - 0.5, -TD / 2 - 0.12)); // cloak
    prop = [];
    for (const a of [armL, armR]) {
      const d = new THREE.Group();
      d.add(at(box(0.12, 1.3, 0.05, M.metal, 0.02), 0, 0.75, 0)); d.add(at(box(0.45, 0.1, 0.15, M.gold, 0.03), 0, 0.1, 0));
      d.position.set(0, -0.3, 0.1); d.rotation.x = Math.PI / 2; a.hand.add(d); prop.push(d);
    }
  }

  const g2 = fc.getContext('2d'); let cur = '';
  function setExpression(expr = 'neutral', blink = false) {
    const k = expr + blink; if (k === cur) return; cur = k;
    drawFace(g2, 256, 256, expr, blink, C); ft.needsUpdate = true;
  }
  setExpression('neutral');
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }
  return { root, joints, setPose, setExpression, hands: { L: armL.hand, R: armR.hand }, prop, orb, cls, height: 5.5 };
}

// a crowd of varied villagers from a seed; positions = [[x, z, rotY], ...]
export function createCrowd(scene, positions, { seed = 1, groundY = 0 } = {}) {
  let s = seed * 7919 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = VILLAGER_PALETTE;
  return positions.map(([x, z, ry = 0], i) => {
    const v = createVillager({ shirt: P.shirts[Math.floor(r() * P.shirts.length)], pants: P.pants[Math.floor(r() * P.pants.length)],
      skin: P.skins[Math.floor(r() * P.skins.length)], hair: P.hairs[Math.floor(r() * P.hairs.length)], hairStyle: Math.floor(r() * 4),
      apron: r() < 0.2 ? 0xd8cfb8 : null });
    v.root.position.set(x, groundY, z); v.root.rotation.y = ry; v.root.scale.setScalar(0.92 + r() * 0.14);
    v.phase = r() * 10; scene.add(v.root); return v;
  });
}
