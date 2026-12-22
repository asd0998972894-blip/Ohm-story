// RED (เรด): Ohm's recurring rival for the "spin battle" series.
// Same blocky build and the SAME rig/joint names as Ohm (lib/ohm.js), so every pose in actions.js works on him.
// Two looks (same face, build and rig):
//  'white' (DEFAULT from EP2 on, locked in formats/spin_battle/characters/red/red_character_bible.md): Ohm's opposite pole.
//     Ohm is black, Red is white: silver-white spiky hair with red tips, RED headband, white bomber with red stripes,
//     charcoal tee, white cargo pants, red-and-white high-tops, amber eyes, cheek scar.
//  'ep1': the first look (black hair, red bomber, white headband, dark jeans), kept so EP1 re-renders the same.
// Ohm's file is not touched.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const RED_STYLES = {
  ep1: {
    skin: 0xe9b48c, hair: 0x15110f, hairTip: 0xc8262a, jacket: 0xb3202a, jacketDark: 0x7a141b, stripe: 0xf2f2f2,
    tee: 0x141416, pants: 0x2a3142, shoe: 0xc8262a, sole: 0xf4f4f4, band: 0xf4f4f4, metal: 0xc9ccd4,
  },
  white: {
    skin: 0xe9b48c, hair: 0xe4e6ec, hairTip: 0xd0222a, jacket: 0xeeeff2, jacketDark: 0xb9bcc6, stripe: 0xc8262a,
    tee: 0x26262c, pants: 0xdcdee4, shoe: 0xc8262a, sole: 0xf4f4f4, band: 0xc8262a, metal: 0xc9ccd4,
  },
};
export const RED_COLORS = RED_STYLES.white;

const cache = {};
function matBase(name, color, { rough = 0.8, metal = 0, noise = 10 } = {}) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, 64, 64);
  const img = g.getImageData(0, 0, 64, 64); let s = 98765;
  for (let i = 0; i < img.data.length; i += 4) { const n = (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * noise; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (cache[name] = new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal }));
}
function box(w, h, d, m, r = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }

const EXPRESSIONS = ['neutral', 'serious', 'angry', 'surprised', 'happy', 'sad', 'scared', 'determined', 'thinking', 'smirk'];

function drawFace(g, W, H, expr, blink, C) {
  g.fillStyle = '#' + new THREE.Color(C.skin).getHexString(); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.56, eyeDX = W * 0.21, eyeW = W * 0.13, eyeH = H * 0.075;
  const tilt = { neutral: 0.15, serious: 0.3, angry: 0.45, surprised: -0.25, happy: 0.05, sad: -0.3, scared: -0.3, determined: 0.35, thinking: 0.1, smirk: 0.25 }[expr] ?? 0.25;
  const open = blink ? 0.08 : ({ surprised: 1.3, scared: 1.25, happy: 0.6, smirk: 0.7, angry: 0.75 }[expr] ?? 1);
  for (const side of [-1, 1]) {
    const cx = W / 2 + side * eyeDX;
    g.save(); g.beginPath();
    // sharper, more slanted eyes than Ohm
    g.ellipse(cx, eyeY, eyeW, eyeH * open, side * 0.12, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.clip();
    if (open > 0.15) {
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.05, eyeW * 0.6, 0, Math.PI * 2); g.fillStyle = '#c77a12'; g.fill();
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.05, eyeW * 0.3, 0, Math.PI * 2); g.fillStyle = '#1a0c04'; g.fill();
      g.beginPath(); g.arc(cx - eyeW * 0.2, eyeY - eyeH * 0.25, eyeW * 0.14, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    }
    g.restore();
    g.lineCap = 'round'; g.strokeStyle = '#140a08'; g.lineWidth = H * 0.032;
    g.beginPath(); g.ellipse(cx, eyeY, eyeW * 1.05, eyeH * open * 1.05, side * 0.12, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.lineWidth = H * 0.045; g.strokeStyle = '#150d0b';
    const by = eyeY - eyeH * 2.3 - (expr === 'surprised' || expr === 'scared' ? H * 0.04 : 0);
    g.beginPath(); g.moveTo(cx - side * eyeW * 0.25, by + tilt * H * 0.1); g.lineTo(cx + side * eyeW * 1.2, by - tilt * H * 0.07); g.stroke();
  }
  // small scar on the left cheek (a mark that tells him apart from Ohm at a glance)
  g.strokeStyle = 'rgba(150,70,55,0.8)'; g.lineWidth = H * 0.012;
  g.beginPath(); g.moveTo(W * 0.74, H * 0.66); g.lineTo(W * 0.80, H * 0.74); g.stroke();
  g.strokeStyle = '#5a2418'; g.fillStyle = '#5a2418'; g.lineWidth = H * 0.022;
  const my = H * 0.8, mw = W * 0.07; g.beginPath();
  switch (expr) {
    case 'happy': case 'smirk':
      g.moveTo(W / 2 - mw, my + H * 0.01); g.quadraticCurveTo(W / 2 + mw * 0.2, my + H * 0.025, W / 2 + mw * 1.1, my - H * 0.035); g.stroke(); break;
    case 'surprised': case 'scared': g.ellipse(W / 2, my, mw * 0.55, H * 0.045, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sad': g.arc(W / 2, my + H * 0.04, mw, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
    case 'angry': // gritted teeth
      g.fillStyle = '#fff'; g.fillRect(W / 2 - mw, my - H * 0.025, mw * 2, H * 0.05); g.strokeRect(W / 2 - mw, my - H * 0.025, mw * 2, H * 0.05); break;
    default: g.moveTo(W / 2 - mw * 0.7, my); g.lineTo(W / 2 + mw * 0.7, my - H * 0.008); g.stroke();
  }
}

export function createRival({ style = 'white' } = {}) {
  const C = { ...(RED_STYLES[style] || RED_STYLES.white) };   // own copy, so a form can recolour the skin
  const mat = (name, color, o) => matBase(`${style}-${name}`, color, o);
  const M = {
    skin: mat('r-skin', C.skin, { noise: 3, rough: 0.6 }), hair: mat('r-hair', C.hair, { noise: 12, rough: 0.6 }),
    tip: mat('r-tip', C.hairTip, { noise: 8, rough: 0.55 }), jacket: mat('r-jacket', C.jacket, { noise: 12, rough: 0.6 }),
    jdark: mat('r-jdark', C.jacketDark, { noise: 10 }), stripe: mat('r-stripe', C.stripe, { noise: 4 }),
    tee: mat('r-tee', C.tee), pants: mat('r-pants', C.pants, { noise: 14 }), shoe: mat('r-shoe', C.shoe, { rough: 0.5 }),
    sole: mat('r-sole', C.sole, { noise: 3, rough: 0.5 }), band: mat('r-band', C.band, { noise: 6 }),
  };
  const root = new THREE.Group(); root.name = 'red';
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.05, TH = 2.1, TD = 1.05;
  torso.add(at(box(TW, TH, TD, M.jacket, 0.12), 0, TH / 2, 0));
  torso.add(at(box(0.7, TH * 0.8, 0.06, M.tee, 0.03), 0, TH * 0.52, TD / 2 + 0.02));           // open bomber shows black tee
  torso.add(at(box(TW + 0.06, 0.26, TD + 0.06, M.jdark, 0.08), 0, 0.13, 0));                   // ribbed hem
  torso.add(at(box(1.25, 0.26, 1.0, M.jdark, 0.1), 0, TH + 0.02, 0));                            // ribbed collar
  for (const s of [-1, 1]) torso.add(at(box(0.1, TH * 0.86, 0.07, M.stripe, 0.02), s * 0.42, TH * 0.5, TD / 2 + 0.03)); // zipper edges
  // back emblem: white lightning stripe
  torso.add(at(box(1.1, 0.16, 0.05, M.stripe, 0.02), 0, TH * 0.62, -TD / 2 - 0.02, 0, 0, 0.5));

  const neck = new THREE.Group(); neck.position.y = TH + 0.12; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const HS = 1.5;
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 512;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  // headband
  head.add(at(box(HS + 0.08, 0.2, HS + 0.08, M.band, 0.05), 0, HS * 0.86, 0));
  head.add(at(box(0.18, 0.5, 0.06, M.band, 0.03), -0.3, HS * 0.7, -HS / 2 - 0.08, 0, 0, 0.5));   // tails at the back
  head.add(at(box(0.18, 0.45, 0.06, M.band, 0.03), -0.05, HS * 0.68, -HS / 2 - 0.08, 0, 0, -0.35));
  // spiky hair swept up and back, red tips
  const hair = new THREE.Group(); head.add(hair);
  hair.add(at(box(HS + 0.1, 0.4, HS + 0.1, M.hair, 0.15), 0, HS + 0.08, -0.02));
  hair.add(at(box(HS + 0.1, HS * 0.7, 0.3, M.hair, 0.1), 0, HS * 0.62, -HS / 2 - 0.08));
  let s = 777; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2, rad = 0.45 + r() * 0.2;
    const x = Math.sin(a) * rad, z = Math.cos(a) * rad - 0.1;
    const len = 0.75 + r() * 0.45;
    const spike = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(0.24, len, 4), M.hair); base.position.y = len / 2; base.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, len * 0.32, 4), M.tip); tip.position.y = len * 0.9; tip.castShadow = true;
    spike.add(base, tip);
    spike.position.set(x, HS + 0.15, z);
    spike.rotation.set(-0.55 - (z < 0 ? 0.25 : 0) + r() * 0.2, 0, -x * 0.9);
    hair.add(spike);
  }

  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.47), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.95, 1.05, 0.98, M.jacket, 0.12), 0, -0.45, 0));
    shoulder.add(at(box(0.97, 0.09, 1.0, M.stripe, 0.02), 0, -0.15, 0));
    shoulder.add(at(box(0.97, 0.09, 1.0, M.stripe, 0.02), 0, -0.3, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.9, 0.7, 0.92, M.jacket, 0.1), 0, -0.3, 0));
    elbow.add(at(box(0.94, 0.26, 0.96, M.jdark, 0.08), 0, -0.72, 0));          // ribbed cuff
    const hand = new THREE.Group(); hand.position.y = -0.9; elbow.add(hand);
    hand.add(at(box(0.78, 0.5, 0.78, M.skin, 0.1), 0, -0.22, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(1.0, 1.15, 1.02, M.pants, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.98, 1.0, 1.0, M.pants, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.98, 0.4, 1.3, M.shoe, 0.1), 0, -0.12, 0.12));
    foot.add(at(box(1.02, 0.18, 1.36, M.sole, 0.06), 0, -0.35, 0.13));
    foot.add(at(box(1.0, 0.12, 0.5, M.sole, 0.04), 0, 0.02, -0.25));           // white heel band
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  const g2 = faceCanvas.getContext('2d');
  let curE = null, curB = null;
  function setExpression(expr = 'smirk', blink = false) {
    if (!EXPRESSIONS.includes(expr)) expr = 'serious';
    if (expr === curE && blink === curB) return;
    curE = expr; curB = blink; drawFace(g2, 512, 512, expr, blink, C); faceTex.needsUpdate = true;
  }
  setExpression('smirk');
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
  return { root, joints, hands: { L: armL.hand, R: armR.hand }, setPose, setExpression, expressions: EXPRESSIONS, height: 6.2, name: 'red', style, colors: C };
}
