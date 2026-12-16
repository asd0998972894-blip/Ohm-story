// NPC: blocky supporting characters (townspeople, waiters, old men...) that share Ohm's rig and pose API,
// so every pose in actions.js (POSES, walk, idle) works on them too. They must look clearly different from Ohm:
// no black jacket + grey hoodie + backpack combo, different hair.
//   const p = createNPC({ preset: 'oldMan' });  scene.add(p.root);  p.setPose(...); p.setExpression('sad');
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rng(seed = 1) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function noiseTex(color, strength = 10, seed = 7, size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size); const r = rng(seed);
  for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * strength; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export const NPC_PRESETS = {
  waiter:   { skin: 0xe9b48c, hair: 0x5a3a26, hairStyle: 'parted', top: 0xf2efe8, vest: 0x5a1f22, apron: 0xf4f1ea, pants: 0x1e1e24, shoes: 0x3a2618, bowtie: 0x161616 },
  oldMan:   { skin: 0xe2ad8c, hair: 0xd9d6d0, hairStyle: 'balding', beard: 0xdedbd5, top: 0x6b5a44, coat: 0x4a3b2c, pants: 0x3c3a36, shoes: 0x2a1f18, cane: true, hunch: 0.25, glasses: true },
  townMan:  { skin: 0xd9a07a, hair: 0x2e2420, hairStyle: 'short', top: 0x7a8a6a, vest: 0x5a4632, pants: 0x4a4038, shoes: 0x2a1f18, cap: 0x4a4038 },
  townWoman:{ skin: 0xf0c4a2, hair: 0x7a4a2a, hairStyle: 'bun', top: 0xb8a07a, dress: 0x6a3a4a, apron: 0xe9e2d0, shoes: 0x2a1f18 },
  baker:    { skin: 0xe8b996, hair: 0x9a6a3a, hairStyle: 'short', top: 0xf2f0ea, apron: 0xf6f4ee, pants: 0x6a6a72, shoes: 0x2a2a2a, chefHat: true },
  child:    { skin: 0xf2c8a6, hair: 0xc08a3a, hairStyle: 'messyShort', top: 0x3a6a9a, pants: 0x6a5a3a, shoes: 0x7a2a2a, scale: 0.72 },
  farmer:   { skin: 0xc98e66, hair: 0x3a2a22, hairStyle: 'short', beard: 0x3a2a22, top: 0xa87a4a, pants: 0x3a4a6a, shoes: 0x2a1f18, hat: 0xc8a86a },
  lady:     { skin: 0xd8a582, hair: 0x1e1a18, hairStyle: 'long', top: 0x3a5a6a, dress: 0x2a3e4e, shoes: 0x1a1a1a, shawl: 0x8a3a3a },
};

const FACES = ['neutral', 'serious', 'happy', 'sad', 'scared', 'surprised', 'blank', 'whisper'];

function drawFace(g, W, H, o, expr, blink) {
  g.fillStyle = '#' + new THREE.Color(o.skin).getHexString(); g.fillRect(0, 0, W, H);
  const grad = g.createRadialGradient(W / 2, H * 0.55, W * 0.1, W / 2, H * 0.55, W * 0.75);
  grad.addColorStop(0, 'rgba(255,255,255,0.05)'); grad.addColorStop(1, 'rgba(110,50,30,0.12)');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  if (o.age > 0.5) { // wrinkles
    g.strokeStyle = 'rgba(90,45,30,0.35)'; g.lineWidth = 5;
    for (const y of [0.3, 0.36]) { g.beginPath(); g.moveTo(W * 0.3, H * y); g.quadraticCurveTo(W / 2, H * (y - 0.02), W * 0.7, H * y); g.stroke(); }
  }
  const eyeY = H * 0.55, dx = W * 0.2, r = W * 0.055;
  const open = blink ? 0.12 : ({ surprised: 1.35, scared: 1.3, happy: 0.6, blank: 1.0, whisper: 0.75 }[expr] ?? 1);
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    if (expr === 'happy' && !blink) { // closed smiling eyes
      g.strokeStyle = '#1a0f0c'; g.lineWidth = H * 0.025; g.beginPath(); g.arc(cx, eyeY + r * 0.4, r, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    } else {
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, eyeY, r * 1.25, r * 1.05 * open, 0, 0, Math.PI * 2); g.fill();
      if (open > 0.2) {
        const pr = expr === 'blank' ? r * 0.45 : r * 0.7;
        g.fillStyle = expr === 'blank' ? '#2a2a30' : '#24160f'; g.beginPath(); g.arc(cx, eyeY + r * 0.1, pr, 0, Math.PI * 2); g.fill();
        if (expr !== 'blank') { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - r * 0.25, eyeY - r * 0.25, r * 0.2, 0, Math.PI * 2); g.fill(); }
      }
    }
    // brows
    const tilt = { serious: 0.25, sad: -0.35, scared: -0.3, surprised: -0.15, whisper: -0.2 }[expr] ?? 0;
    g.strokeStyle = '#' + new THREE.Color(o.brow ?? o.hair).multiplyScalar(0.8).getHexString(); g.lineWidth = H * 0.03; g.lineCap = 'round';
    const by = eyeY - r * 2.4 - (expr === 'surprised' || expr === 'scared' ? H * 0.03 : 0);
    g.beginPath(); g.moveTo(cx - s * r * 0.2, by + tilt * H * 0.06); g.lineTo(cx + s * r * 1.4, by - tilt * H * 0.04); g.stroke();
  }
  if (o.glasses) {
    g.strokeStyle = '#3a3020'; g.lineWidth = 7;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * dx, eyeY, r * 1.9, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(W / 2 - dx + r * 1.9, eyeY); g.lineTo(W / 2 + dx - r * 1.9, eyeY); g.stroke();
  }
  // nose hint
  g.fillStyle = 'rgba(120,60,40,0.25)'; g.beginPath(); g.ellipse(W / 2, H * 0.68, W * 0.03, H * 0.018, 0, 0, Math.PI * 2); g.fill();
  // mouth
  g.strokeStyle = '#6a2c22'; g.fillStyle = '#4a1a16'; g.lineWidth = H * 0.02; g.lineCap = 'round';
  const my = H * 0.8, mw = W * 0.07; g.beginPath();
  if (expr === 'happy') { g.arc(W / 2, my - H * 0.04, mw * 1.2, 0.15 * Math.PI, 0.85 * Math.PI); g.fill(); }
  else if (expr === 'surprised' || expr === 'scared') { g.ellipse(W / 2, my, mw * 0.5, H * 0.035, 0, 0, Math.PI * 2); g.fill(); }
  else if (expr === 'sad') { g.arc(W / 2, my + H * 0.04, mw, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else if (expr === 'whisper') { g.ellipse(W / 2, my, mw * 0.35, H * 0.015, 0, 0, Math.PI * 2); g.fill(); }
  else { g.moveTo(W / 2 - mw * 0.7, my); g.lineTo(W / 2 + mw * 0.7, my); g.stroke(); }
  if (o.beard) { // beard drawn on the lower face (the 3D beard block covers the chin)
    g.fillStyle = '#' + new THREE.Color(o.beard).getHexString();
    g.beginPath(); g.moveTo(W * 0.2, H * 0.74); g.quadraticCurveTo(W / 2, H * 0.7, W * 0.8, H * 0.74); g.lineTo(W * 0.85, H); g.lineTo(W * 0.15, H); g.closePath(); g.fill();
    g.fillStyle = '#4a1a16'; g.beginPath(); g.ellipse(W / 2, my + H * 0.02, mw * 0.6, H * 0.012, 0, 0, Math.PI * 2); g.fill();
  }
}

export function createNPC(opts = {}) {
  const o = { ...(NPC_PRESETS[opts.preset] || NPC_PRESETS.townMan), ...opts };
  o.age = o.age ?? (o.preset === 'oldMan' ? 1 : 0);
  const seed = o.seed ?? 11;
  const mats = [];
  const M = (color, { rough = 0.85, metal = 0, strength = 9 } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: noiseTex(color, strength, seed + mats.length), roughness: rough, metalness: metal });
    mats.push(m); return m;
  };
  const box = (w, h, d, m, r = 0.06) => { const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };
  const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };

  const skin = M(o.skin, { rough: 0.6, strength: 3 }), hairM = M(o.hair, { rough: 0.75, strength: 14 });
  const topM = M(o.top), pantsM = M(o.pants ?? o.dress ?? 0x333333), shoeM = M(o.shoes, { rough: 0.55 });
  const outer = o.coat ? M(o.coat) : null;

  const root = new THREE.Group(); root.name = 'npc';
  const body = new THREE.Group(); root.add(body); body.scale.setScalar(o.scale ?? 1);
  const hips = new THREE.Group(); hips.position.y = 2.45; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.0, TH = 2.05, TD = 1.0;
  torso.add(at(box(TW, TH, TD, outer || topM, 0.1), 0, TH / 2, 0));
  if (outer) torso.add(at(box(0.7, TH * 0.9, 0.06, topM, 0.03), 0, TH * 0.5, TD / 2 + 0.02));   // shirt showing in an open coat
  if (o.vest) { const v = M(o.vest); torso.add(at(box(TW + 0.04, TH * 0.75, TD + 0.04, v, 0.08), 0, TH * 0.5, 0)); torso.add(at(box(0.5, TH * 0.4, 0.06, topM, 0.02), 0, TH * 0.78, TD / 2 + 0.04)); }
  if (o.apron) { const a = M(o.apron, { strength: 5 }); torso.add(at(box(1.5, 1.2, 0.05, a, 0.02), 0, 0.45, TD / 2 + 0.06)); hips.add(at(box(1.6, 1.4, 0.05, a, 0.02), 0, -0.65, TD / 2 + 0.08)); }
  if (o.bowtie) { const b = M(o.bowtie); torso.add(at(box(0.42, 0.18, 0.1, b, 0.04), 0, TH - 0.12, TD / 2 + 0.08)); }
  if (o.shawl) { const s = M(o.shawl); torso.add(at(box(TW + 0.15, 0.55, TD + 0.15, s, 0.15), 0, TH - 0.2, 0)); }
  if (o.dress) hips.add(at(box(TW + 0.2, 1.6, TD + 0.25, pantsM, 0.1), 0, -0.75, 0));   // skirt over the legs

  // head
  const neck = new THREE.Group(); neck.position.y = TH + 0.1; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.08; neck.add(head);
  const HS = 1.42;
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const faceM = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 }); mats.push(faceM);
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [skin, skin, skin, skin, faceM, skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = true; head.add(headMesh);
  const hs = o.hairStyle;
  if (hs !== 'bald') {
    if (hs === 'balding') {
      for (const s of [-1, 1]) head.add(at(box(0.2, HS * 0.45, HS * 0.8, hairM, 0.08), s * (HS / 2 + 0.06), HS * 0.6, -0.1));
      head.add(at(box(HS + 0.1, HS * 0.5, 0.2, hairM, 0.08), 0, HS * 0.55, -HS / 2 - 0.06));
    } else {
      head.add(at(box(HS + 0.1, 0.32, HS + 0.1, hairM, 0.12), 0, HS + 0.02, 0));               // top cap
      head.add(at(box(HS + 0.12, HS * 0.7, 0.24, hairM, 0.1), 0, HS * 0.62, -HS / 2 - 0.06));   // back
      for (const s of [-1, 1]) head.add(at(box(0.18, HS * 0.42, HS * 0.85, hairM, 0.08), s * (HS / 2 + 0.05), HS * 0.75, -0.06));
      if (hs === 'parted') head.add(at(box(HS * 0.75, 0.24, 0.3, hairM, 0.1), -0.2, HS - 0.02, HS / 2 - 0.05, 0, 0, 0.12));
      if (hs === 'messyShort') { const r = rng(seed); for (let i = 0; i < 7; i++) head.add(at(box(0.35, 0.3, 0.35, hairM, 0.12), (r() - 0.5) * HS, HS + 0.12, (r() - 0.5) * HS, r(), r(), r())); }
      if (hs === 'bun') head.add(at(box(0.6, 0.55, 0.55, hairM, 0.25), 0, HS + 0.2, -0.45));
      if (hs === 'long') head.add(at(box(HS + 0.16, HS * 1.3, 0.3, hairM, 0.1), 0, HS * 0.25, -HS / 2 - 0.1));
    }
  }
  if (o.beard) head.add(at(box(HS * 0.86, 0.55, 0.3, M(o.beard, { strength: 16 }), 0.14), 0, 0.12, HS / 2 + 0.02));
  if (o.cap) { const c = M(o.cap); head.add(at(box(HS + 0.18, 0.3, HS + 0.18, c, 0.1), 0, HS + 0.12, 0)); head.add(at(box(HS * 0.8, 0.08, 0.5, c, 0.03), 0, HS + 0.02, HS / 2 + 0.2)); }
  if (o.hat) { const c = M(o.hat, { strength: 18 }); head.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 0.08, 20), c), 0, HS + 0.08, 0)); head.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.6, 20), c), 0, HS + 0.38, 0)); }
  if (o.chefHat) { const c = M(0xf8f8f6, { strength: 4 }); head.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.72, 0.9, 20), c), 0, HS + 0.45, 0)); }

  // arms
  const sleeve = outer || topM;
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.88, 1.0, 0.9, sleeve, 0.1), 0, -0.45, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.92; shoulder.add(elbow);
    elbow.add(at(box(0.82, 0.8, 0.84, sleeve, 0.1), 0, -0.36, 0));
    const hand = new THREE.Group(); hand.position.y = -0.85; elbow.add(hand);
    hand.add(at(box(0.72, 0.48, 0.72, skin, 0.1), 0, -0.2, 0));
    return { shoulder, elbow, hand };
  }
  const aL = arm(1), aR = arm(-1);
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.95, 1.12, 0.95, pantsM, 0.08), 0, -0.55, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.92, 1.0, 0.94, pantsM, 0.08), 0, -0.45, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.92, 0.42, 1.22, shoeM, 0.12), 0, -0.2, 0.12));
    return { hip, knee, foot };
  }
  const lL = leg(1), lR = leg(-1);
  let cane = null;
  if (o.cane) {
    cane = new THREE.Group();
    const wood = M(0x5a3a1e, { rough: 0.6 });
    cane.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.0, 8), wood), 0, -1.4, 0.15));
    cane.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 12, Math.PI), wood), 0, 0.05, 0.0, 0, Math.PI / 2, 0));
    cane.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    aR.hand.add(cane); cane.position.set(0, -0.25, 0.1);
  }

  const g2 = fc.getContext('2d');
  let cur = '';
  function setExpression(expr = 'neutral', blink = false) {
    if (!FACES.includes(expr)) expr = 'neutral';
    const k = expr + blink; if (k === cur) return; cur = k;
    drawFace(g2, 256, 256, o, expr, blink); ft.needsUpdate = true;
  }
  setExpression('neutral');

  const joints = { root, hips, torso, neck, head, shoulderL: aL.shoulder, elbowL: aL.elbow, shoulderR: aR.shoulder, elbowR: aR.elbow,
    hipL: lL.hip, kneeL: lL.knee, footL: lL.foot, hipR: lR.hip, kneeR: lR.knee, footR: lR.foot };
  const hunch = o.hunch || 0;
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const r = pose[k] || [0, 0, 0];
      j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0);
    }
    torso.rotation.x += hunch; neck.rotation.x -= hunch * 0.7;
    if (cane) { aR.shoulder.rotation.x += -0.35; aR.elbow.rotation.x += -0.25; }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }
  // fade / tint for "erased from tomorrow" and grey frozen-world effects
  function setOpacity(a) {
    for (const m of mats) { m.transparent = a < 0.999; m.opacity = a; m.depthWrite = a > 0.5; }
    headMesh.material.forEach((m) => { m.transparent = a < 0.999; m.opacity = a; });
  }
  function setTint(color, k) {   // k = 0..1 blend of every material toward one colour (e.g. grey statue)
    const c = new THREE.Color(color);
    for (const m of mats) { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).lerp(c, k); }
  }
  return { root, joints, setPose, setExpression, setOpacity, setTint, expressions: FACES, height: 5.6 * (o.scale ?? 1), options: o };
}
