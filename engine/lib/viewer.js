// VIEWER (คนดู): the challenger template for "follow and I'll put you in" episodes. Red fights the viewers.
// Polarity: Ohm = black, Red = white, Viewer = Red's opposite: dark graphite hoodie with the HOOD UP and one neon
// accent colour (the viewer's own colour). Same blocky build and the SAME rig/joint names as Ohm, so every pose works.
// Per-viewer options: name (floating @tag), accent colour, skin, hair (fringe under the hood), eye colour.
// Locked look: formats/spin_battle/characters/viewer/viewer_character_bible.md
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const VIEWER_ACCENTS = { cyan: 0x22d3ff, green: 0x39ff88, purple: 0xa060ff, pink: 0xff4fa3, yellow: 0xffd23a, orange: 0xff8a2a };
export const VIEWER_SKINS = { light: 0xf1c7a5, medium: 0xe0a47e, tan: 0xc98a5e, dark: 0x8d5a3b };
export const VIEWER_BASE = { hoodie: 0x1d2130, hoodieDark: 0x141722, pocket: 0x171a26, pants: 0x262a36, shoe: 0x17171b, eye: 0x4a2c16 };

const cache = {};
function matBase(name, color, { rough = 0.8, metal = 0, noise = 10, emissive = 0, ei = 0 } = {}) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, 64, 64);
  const img = g.getImageData(0, 0, 64, 64); let s = 24681;
  for (let i = 0; i < img.data.length; i += 4) { const n = (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * noise; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (cache[name] = new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei }));
}
function box(w, h, d, m, r = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();

const EXPRESSIONS = ['neutral', 'serious', 'angry', 'surprised', 'happy', 'sad', 'scared', 'determined', 'thinking', 'smirk'];

// rounder, friendlier eyes than Ohm/Red; a small accent sparkle in each eye
function drawFace(g, W, H, expr, blink, C) {
  g.fillStyle = hex(C.skin); g.fillRect(0, 0, W, H);
  const eyeY = H * 0.58, eyeDX = W * 0.2, eyeW = W * 0.11, eyeH = H * 0.1;
  const tilt = { neutral: 0, serious: 0.2, angry: 0.4, surprised: -0.3, happy: -0.1, sad: -0.35, scared: -0.3, determined: 0.3, thinking: 0.05, smirk: 0.1 }[expr] ?? 0;
  const open = blink ? 0.08 : ({ surprised: 1.25, scared: 1.2, happy: 0.55, smirk: 0.75, angry: 0.75, determined: 0.85 }[expr] ?? 1);
  for (const side of [-1, 1]) {
    const cx = W / 2 + side * eyeDX;
    g.save(); g.beginPath(); g.ellipse(cx, eyeY, eyeW, eyeH * open, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.clip();
    if (open > 0.15) {
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.08, eyeW * 0.7, 0, Math.PI * 2); g.fillStyle = hex(C.eye); g.fill();
      g.beginPath(); g.arc(cx, eyeY + eyeH * 0.08, eyeW * 0.34, 0, Math.PI * 2); g.fillStyle = '#120a05'; g.fill();
      g.beginPath(); g.arc(cx - eyeW * 0.25, eyeY - eyeH * 0.22, eyeW * 0.18, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(cx + eyeW * 0.28, eyeY + eyeH * 0.3, eyeW * 0.1, 0, Math.PI * 2); g.fillStyle = hex(C.accent); g.fill();
    }
    g.restore();
    g.lineCap = 'round'; g.strokeStyle = '#1a100a'; g.lineWidth = H * 0.026;
    g.beginPath(); g.ellipse(cx, eyeY, eyeW * 1.04, eyeH * open * 1.04, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.lineWidth = H * 0.034; g.strokeStyle = '#24170f';
    const by = eyeY - eyeH * 1.9 - (expr === 'surprised' || expr === 'scared' ? H * 0.035 : 0);
    g.beginPath(); g.moveTo(cx - side * eyeW * 0.8, by + tilt * H * 0.06); g.lineTo(cx + side * eyeW * 0.9, by - tilt * H * 0.05); g.stroke();
  }
  g.strokeStyle = '#5a2a1c'; g.fillStyle = '#5a2a1c'; g.lineWidth = H * 0.02;
  const my = H * 0.82, mw = W * 0.075; g.beginPath();
  switch (expr) {
    case 'happy': g.arc(W / 2, my - H * 0.02, mw, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
    case 'smirk': g.moveTo(W / 2 - mw, my); g.quadraticCurveTo(W / 2, my + H * 0.02, W / 2 + mw, my - H * 0.03); g.stroke(); break;
    case 'surprised': case 'scared': g.ellipse(W / 2, my, mw * 0.5, H * 0.04, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sad': g.arc(W / 2, my + H * 0.04, mw, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
    case 'angry': case 'determined':
      g.fillStyle = '#fff'; g.fillRect(W / 2 - mw, my - H * 0.022, mw * 2, H * 0.044); g.strokeRect(W / 2 - mw, my - H * 0.022, mw * 2, H * 0.044); break;
    default: g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke();
  }
}

function playEmblem(accent) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.lineWidth = 18; g.strokeStyle = hex(accent); g.beginPath(); g.arc(128, 128, 100, 0, Math.PI * 2); g.stroke();
  g.fillStyle = hex(accent); g.beginPath(); g.moveTo(100, 78); g.lineTo(180, 128); g.lineTo(100, 178); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function nameTag(name, accent) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const font = 'bold 72px "Loma", "Noto Color Emoji", sans-serif'; g.font = font;
  const w = Math.ceil(g.measureText(name).width) + 80; c.width = w; c.height = 120;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(10,12,20,0.85)'; const r = 50; g.beginPath(); g.roundRect(4, 4, w - 8, 112, r); g.fill();
  g.lineWidth = 8; g.strokeStyle = hex(accent); g.stroke();
  g.fillStyle = '#fff'; g.fillText(name, w / 2, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  sp.scale.set((w / 120) * 0.9, 0.9, 1); sp.renderOrder = 5; return sp;
}

export function createViewer({ name = null, accent = VIEWER_ACCENTS.cyan, skin = VIEWER_SKINS.light, hair = 0x2a1a12, eye = VIEWER_BASE.eye } = {}) {
  const C = { ...VIEWER_BASE, accent, skin, hair, eye };
  const key = [accent, skin, hair].map((v) => v.toString(16)).join('-');
  const mat = (n, color, o) => matBase(`v-${n}-${['accent', 'glow', 'skin', 'hair'].includes(n) ? key : 'base'}`, color, o);
  const M = {
    skin: mat('skin', C.skin, { noise: 3, rough: 0.6 }), hair: mat('hair', C.hair, { noise: 12, rough: 0.6 }),
    hoodie: mat('hoodie', C.hoodie, { noise: 14, rough: 0.85 }), dark: mat('dark', C.hoodieDark, { noise: 10, rough: 0.9 }),
    pocket: mat('pocket', C.pocket, { noise: 10 }), pants: mat('pants', C.pants, { noise: 14 }), shoe: mat('shoe', C.shoe, { rough: 0.5 }),
    accent: mat('accent', C.accent, { noise: 4, rough: 0.4, emissive: C.accent, ei: 0.35 }),
    glow: mat('glow', C.accent, { noise: 0, rough: 0.3, emissive: C.accent, ei: 1.2 }),
  };
  const root = new THREE.Group(); root.name = 'viewer';
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.05, TH = 2.1, TD = 1.05;
  torso.add(at(box(TW, TH, TD, M.hoodie, 0.14), 0, TH / 2, 0));
  torso.add(at(box(TW + 0.06, 0.24, TD + 0.06, M.dark, 0.08), 0, 0.12, 0));                    // ribbed hem
  torso.add(at(box(1.3, 0.55, 0.08, M.pocket, 0.05), 0, 0.55, TD / 2 + 0.02));                // kangaroo pocket
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: playEmblem(C.accent), transparent: true, emissive: C.accent, emissiveMap: playEmblem(C.accent), emissiveIntensity: 0.8 }));
  torso.add(at(emb, 0, TH * 0.66, TD / 2 + 0.035));                                            // ▶ play-button emblem
  for (const s of [-1, 1]) {                                                                   // drawstrings
    torso.add(at(box(0.07, 0.6, 0.07, M.accent, 0.03), s * 0.22, TH - 0.35, TD / 2 + 0.05));
    torso.add(at(box(0.11, 0.11, 0.11, M.accent, 0.04), s * 0.22, TH - 0.68, TD / 2 + 0.05));
  }
  // back: big ▶ outline
  const embB = emb.clone(); embB.scale.setScalar(1.6); torso.add(at(embB, 0, TH * 0.58, -TD / 2 - 0.035, 0, Math.PI, 0));

  const neck = new THREE.Group(); neck.position.y = TH + 0.12; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const HS = 1.5;
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 512;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = headMesh.receiveShadow = true; head.add(headMesh);
  // fringe under the hood
  head.add(at(box(HS * 0.92, 0.3, 0.2, M.hair, 0.08), 0, HS * 0.9, HS / 2 + 0.02, 0.15, 0, 0));
  head.add(at(box(0.35, 0.42, 0.18, M.hair, 0.08), -0.38, HS * 0.8, HS / 2 + 0.04, 0.1, 0, 0.25));
  // hood (up): shell around top/sides/back, open face; accent rim
  const hood = new THREE.Group(); head.add(hood);
  const T = 0.2, HO = HS + 0.32;
  hood.add(at(box(HO, T, HO, M.hoodie, 0.12), 0, HS + 0.1, -0.04));                              // top
  for (const s of [-1, 1]) hood.add(at(box(T, HS + 0.15, HO, M.hoodie, 0.1), s * (HO / 2 - T / 2), HS / 2 + 0.05, -0.04)); // sides
  hood.add(at(box(HO, HS + 0.15, T, M.hoodie, 0.1), 0, HS / 2 + 0.05, -HO / 2 + 0.06));           // back
  hood.add(at(box(HO + 0.04, 0.12, 0.12, M.accent, 0.05), 0, HS + 0.2, HO / 2 - 0.08));              // rim top
  for (const s of [-1, 1]) hood.add(at(box(0.12, HS + 0.2, 0.12, M.accent, 0.05), s * (HO / 2 - 0.02), HS / 2 + 0.08, HO / 2 - 0.08));
  hood.add(at(box(HO * 0.7, 0.55, 0.5, M.hoodie, 0.18), 0, HS + 0.12, -HO / 2 - 0.05, -0.5, 0, 0)); // hood tip at the back

  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.47), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.95, 1.05, 0.98, M.hoodie, 0.12), 0, -0.45, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.9, 0.7, 0.92, M.hoodie, 0.1), 0, -0.3, 0));
    elbow.add(at(box(0.94, 0.24, 0.96, M.dark, 0.08), 0, -0.72, 0));                          // cuff
    elbow.add(at(box(0.96, 0.07, 0.98, M.accent, 0.02), 0, -0.56, 0));                        // accent cuff stripe
    const hand = new THREE.Group(); hand.position.y = -0.9; elbow.add(hand);
    hand.add(at(box(0.78, 0.5, 0.78, M.skin, 0.1), 0, -0.22, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(1.0, 1.15, 1.02, M.pants, 0.08), 0, -0.55, 0));
    hip.add(at(box(0.07, 1.1, 0.25, M.accent, 0.02), side * 0.51, -0.55, 0));                   // jogger side stripe
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.98, 1.0, 1.0, M.pants, 0.08), 0, -0.45, 0));
    knee.add(at(box(0.07, 0.75, 0.25, M.accent, 0.02), side * 0.5, -0.35, 0));
    knee.add(at(box(0.92, 0.2, 0.96, M.dark, 0.06), 0, -0.88, 0));                             // jogger cuff
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.98, 0.4, 1.3, M.shoe, 0.1), 0, -0.12, 0.12));
    foot.add(at(box(1.02, 0.18, 1.36, M.glow, 0.06), 0, -0.35, 0.13));                         // glowing accent sole
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  let tag = null;
  if (name) { tag = nameTag(name, C.accent); tag.position.set(0, 6.1 + 1.0, 0); root.add(tag); }

  const g2 = faceCanvas.getContext('2d');
  let curE = null, curB = null;
  function setExpression(expr = 'determined', blink = false) {
    if (!EXPRESSIONS.includes(expr)) expr = 'neutral';
    if (expr === curE && blink === curB) return;
    curE = expr; curB = blink; drawFace(g2, 512, 512, expr, blink, C); faceTex.needsUpdate = true;
  }
  setExpression('determined');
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
  return { root, joints, hands: { L: armL.hand, R: armR.hand }, setPose, setExpression, expressions: EXPRESSIONS, height: 6.2, name: 'viewer', tag, colors: C };
}
