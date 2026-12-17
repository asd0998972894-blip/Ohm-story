// Spin wheel (วงล้อสุ่ม): a 3D prize wheel on a stand. 8 slots, Thai labels + emoji, rare (gold) and joke slots,
// chasing rim bulbs, a flapper pointer that ticks over the pegs, and a glow on the winning slot.
// Everything is driven by time: compute the angle with spinAngle(...) and pass it to wheel.update(t, {...}).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THAI_FONT } from './hud.js';
import { clamp01 } from './actions.js';

const TAU = Math.PI * 2;

// The 5 wheels of the "spin battle" series. rare = gold slot (legendary), joke = the funny slot.
export const BATTLE_WHEELS = [
  { key: 'race', title: 'เผ่า', slots: [
    { label: 'มนุษย์', icon: '🧑' }, { label: 'ก็อบลิน', icon: '👺' }, { label: 'หุ่นยนต์', icon: '🤖' }, { label: 'เอลฟ์', icon: '🧝' },
    { label: 'อสูร', icon: '😈' }, { label: 'มนุษย์หมาป่า', icon: '🐺' }, { label: 'มังกร', icon: '🐉', rare: true }, { label: 'เทพ', icon: '😇', rare: true }] },
  { key: 'power', title: 'พลัง', slots: [
    { label: 'ไฟ', icon: '🔥' }, { label: 'น้ำ', icon: '💧' }, { label: 'สายฟ้า', icon: '⚡' }, { label: 'ดิน', icon: '🪨' },
    { label: 'ลม', icon: '🌪️' }, { label: 'น้ำแข็ง', icon: '❄️' }, { label: 'หยุดเวลา', icon: '⏳', rare: true }, { label: 'เป็ดยาง', icon: '🦆', joke: true }] },
  { key: 'weapon', title: 'อาวุธ', slots: [
    { label: 'ดาบ', icon: '🗡️' }, { label: 'ค้อนยักษ์', icon: '🔨' }, { label: 'ธนู', icon: '🏹' }, { label: 'หอก', icon: '🔱' },
    { label: 'โล่', icon: '🛡️' }, { label: 'ปืนเลเซอร์', icon: '🔫' }, { label: 'เคียวยมทูต', icon: '💀', rare: true }, { label: 'กล้วย', icon: '🍌', joke: true }] },
  { key: 'pet', title: 'คู่หู', slots: [
    { label: 'หมาป่า', icon: '🐺' }, { label: 'นกฮูก', icon: '🦉' }, { label: 'แมว', icon: '🐱' }, { label: 'งูยักษ์', icon: '🐍' },
    { label: 'หมี', icon: '🐻' }, { label: 'ฟีนิกซ์', icon: '🐦‍🔥', rare: true }, { label: 'มังกรน้อย', icon: '🐲', rare: true }, { label: 'หอยทาก', icon: '🐌', joke: true }] },
  { key: 'luck', title: 'ดวง', slots: [
    { label: 'พลังคูณ 2', icon: '✨' }, { label: 'ตัวใหญ่ขึ้น', icon: '💪' }, { label: 'ฟื้นพลัง 1 ครั้ง', icon: '❤️' }, { label: 'สลับพลัง', icon: '🔄', rare: true },
    { label: 'ตัวเล็กลง', icon: '🐜', joke: true }, { label: 'กลัวน้ำ', icon: '😱' }, { label: 'ใช้พลังได้ 3 ครั้ง', icon: '⏱️' }, { label: 'สุ่มใหม่', icon: '🎲' }] },
];

const PALETTES = {
  race:   ['#7b3fe4', '#3a7bf0'],
  power:  ['#e8562a', '#f0a020'],
  weapon: ['#4d5a6e', '#7d8aa0'],
  pet:    ['#2f9e5a', '#5fc06a'],
  luck:   ['#d23a8a', '#8a3ad2'],
};

// Draw a wheel face (1024 px canvas). Slot i is centred at i*45° clockwise from the top.
export function drawWheelFace(slots, palette = ['#7b3fe4', '#3a7bf0']) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), cx = S / 2, cy = S / 2, R = S / 2 - 4, n = slots.length, wedge = TAU / n;
  slots.forEach((slot, i) => {
    const th = i * wedge, a0 = th - wedge / 2 - Math.PI / 2, a1 = th + wedge / 2 - Math.PI / 2;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath();
    let fill;
    if (slot.rare) { fill = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R); fill.addColorStop(0, '#fff3b0'); fill.addColorStop(0.55, '#f5c033'); fill.addColorStop(1, '#b8780e'); }
    else if (slot.joke) { fill = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R); fill.addColorStop(0, '#ffffff'); fill.addColorStop(0.6, '#7fe0ff'); fill.addColorStop(1, '#ff7ad1'); }
    else { fill = g.createRadialGradient(cx, cy, R * 0.15, cx, cy, R); const base = palette[i % 2]; fill.addColorStop(0, shade(base, 0.35)); fill.addColorStop(1, base); }
    g.fillStyle = fill; g.fill();
    // inner sheen
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(cx, cy, R * 0.55, 0, TAU); g.fill(); g.restore();
    // rare sparkle stars
    if (slot.rare) for (let k = 0; k < 3; k++) {
      const aa = th + (k - 1) * wedge * 0.28 - Math.PI / 2, rr = R * (0.93 - (k % 2) * 0.05);
      star(g, cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 13, '#fffbe0');
    }
  });
  // gold dividers
  g.strokeStyle = '#ffe08a'; g.lineWidth = 9;
  for (let i = 0; i < n; i++) { const a = i * wedge + wedge / 2 - Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
  // labels: icon near the rim, text below it, written tangentially so the winning slot (at the top) reads upright
  slots.forEach((slot, i) => {
    const th = i * wedge;
    g.save(); g.translate(cx, cy); g.rotate(th);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `92px ${THAI_FONT}`; g.fillText(slot.icon || '', 0, -R * 0.79);
    const maxW = 2 * R * 0.56 * Math.sin(wedge / 2) * 0.98;
    let size = 64; g.font = `bold ${size}px ${THAI_FONT}`;
    while (g.measureText(slot.label).width > maxW && size > 30) { size -= 2; g.font = `bold ${size}px ${THAI_FONT}`; }
    g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = slot.rare ? '#6a3a00' : 'rgba(10,10,30,0.85)';
    g.strokeText(slot.label, 0, -R * 0.56); g.fillStyle = '#ffffff'; g.fillText(slot.label, 0, -R * 0.56);
    g.restore();
  });
  // outer ring + hub ring
  g.lineWidth = 14; g.strokeStyle = '#ffd35a'; g.beginPath(); g.arc(cx, cy, R - 7, 0, TAU); g.stroke();
  return c;
}
function shade(hex, k) { const c = new THREE.Color(hex); c.lerp(new THREE.Color(0xffffff), k); return '#' + c.getHexString(); }
function star(g, x, y, r, color) {
  g.save(); g.translate(x, y); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = color; g.shadowColor = '#fff'; g.shadowBlur = 10; g.fill(); g.restore();
}

// Angle helpers. The wheel spins clockwise (angle decreasing). Slot i is under the pointer when angle ≡ i*wedge.
// land in -0.9..0.9 moves the stop inside the slot (near an edge = "near miss").
export function stopAngle(startAngle, slotIndex, { n = 8, turns = 4, land = 0 } = {}) {
  const wedge = TAU / n, target = slotIndex * wedge + land * wedge / 2;
  const k = Math.floor((startAngle - turns * TAU - target) / TAU);
  return target + k * TAU;
}
// ease-out spin with a long slow tail; t0 = release, t1 = stop
export function spinAngle(t, t0, t1, a0, a1) {
  if (t <= t0) return a0;
  if (t >= t1) return a1;
  const p = (t - t0) / (t1 - t0);
  return a0 + (a1 - a0) * (1 - Math.pow(1 - p, 3.6));
}

export function createWheel({ radius = 2.6, faces = BATTLE_WHEELS, standHeight = 4.2, rimColor = 0xffc94a } = {}) {
  const root = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.85, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2630, metalness: 0.6, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd8262e, metalness: 0.3, roughness: 0.4 });
  const R = radius;

  // stand: base + two angled legs to the hub
  const base = new THREE.Mesh(new RoundedBoxGeometry(R * 1.3, 0.35, 1.4, 2, 0.1), darkMetal); base.position.y = 0.17; base.castShadow = base.receiveShadow = true; root.add(base);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.28, standHeight, 0.28, 2, 0.06), darkMetal);
    leg.position.set(s * R * 0.3, standHeight / 2, -0.35); leg.rotation.z = -s * 0.14; leg.castShadow = true; root.add(leg);
  }
  const hubPost = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 16), darkMetal);
  hubPost.rotation.x = Math.PI / 2; hubPost.position.set(0, standHeight, -0.25); root.add(hubPost);

  // flip group (to swap faces with a spin around Y) > spin group (rotates around Z)
  const flip = new THREE.Group(); flip.position.y = standHeight; root.add(flip);
  const spin = new THREE.Group(); flip.add(spin);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 64), darkMetal);
  back.rotation.x = Math.PI / 2; back.castShadow = true; spin.add(back);
  const faceTextures = faces.map((f) => { const tx = new THREE.CanvasTexture(drawWheelFace(f.slots, PALETTES[f.key] || undefined)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTextures[0], roughness: 0.42, metalness: 0.05, emissive: 0xffffff, emissiveMap: faceTextures[0], emissiveIntensity: 0.22 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), faceMat); face.position.z = 0.16; spin.add(face);
  // back side shows the same face mirrored (visible during the flip)
  const face2 = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), faceMat); face2.position.z = -0.16; face2.rotation.y = Math.PI; spin.add(face2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.13, 12, 96), gold); rim.castShadow = true; spin.add(rim);
  // pegs on the slot borders
  const n = 8, wedge = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 - (i * wedge + wedge / 2);
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), gold);
    peg.rotation.x = Math.PI / 2; peg.position.set(Math.cos(a) * (R - 0.12), Math.sin(a) * (R - 0.12), 0.3); spin.add(peg);
  }
  // winning-slot glow (additive wedge), rotated onto the slot when a winner is set
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 24, Math.PI / 2 - wedge / 2, wedge), glowMat); glow.position.z = 0.18; spin.add(glow);
  // hub cap
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.25, 32), gold); hub.rotation.x = Math.PI / 2; hub.position.z = 0.28; spin.add(hub);
  const hubGem = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 12), new THREE.MeshStandardMaterial({ color: 0xff3344, emissive: 0xff2030, emissiveIntensity: 0.8, roughness: 0.2 }));
  hubGem.position.z = 0.4; hubGem.scale.z = 0.6; spin.add(hubGem);

  // static outer ring with chasing bulbs (does not spin)
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R + 0.34, 0.2, 12, 96), red); outer.position.y = standHeight; outer.castShadow = true; root.add(outer);
  const bulbs = [], NB = 24;
  for (let i = 0; i < NB; i++) {
    const a = (i / NB) * TAU;
    const m = new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffe9a0, emissiveIntensity: 1 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m);
    b.position.set(Math.cos(a) * (R + 0.34), standHeight + Math.sin(a) * (R + 0.34), 0.2); root.add(b); bulbs.push(m);
  }
  // flapper pointer at the top, pivoting at its top end
  const pointerPivot = new THREE.Group(); pointerPivot.position.set(0, standHeight + R + 0.62, 0.42); root.add(pointerPivot);
  const shape = new THREE.Shape(); shape.moveTo(-0.36, 0); shape.lineTo(0.36, 0); shape.lineTo(0, -0.95); shape.closePath();
  const pointer = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), red);
  pointer.position.z = -0.08; pointer.castShadow = true; pointerPivot.add(pointer);
  const pointerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 20), gold); pointerCap.rotation.x = Math.PI / 2; pointerPivot.add(pointerCap);
  const winLight = new THREE.PointLight(0xffe08a, 0, 9, 1.5); winLight.position.set(0, standHeight + R * 0.6, 1.6); root.add(winLight);

  let curFace = 0;
  function setFace(i) { if (i === curFace) return; curFace = i; faceMat.map = faceTextures[i]; faceMat.emissiveMap = faceTextures[i]; faceMat.needsUpdate = true; }

  // angle: spin angle (radians); speed: |dAngle/dt| (for the pointer); winner: slot index or -1; win: 0..1 glow amount;
  // flipK: 0..1 face-swap flip progress (swaps to `face` at the half-way point)
  function update(t, { angle = 0, speed = 0, winner = -1, win = 0, face: fi = curFace, flipK = 1, show = 1 } = {}) {
    root.scale.setScalar(Math.max(1e-4, show));
    root.visible = show > 0.002;
    spin.rotation.z = angle;
    flip.rotation.y = flipK < 1 ? flipK * TAU : 0;
    if (flipK >= 0.25 || flipK >= 1) setFace(fi);
    // pointer: pegs push it while spinning, then it settles with a little wobble
    const u = (((Math.PI / 8 - angle) % wedge) + wedge) % wedge / wedge;  // 0 right after a peg passes
    const push = Math.exp(-u * 9) * Math.min(1, speed / 3) * 0.55 + Math.max(0, 0.12 - u) * (speed < 0.3 ? 1.5 : 0);
    pointerPivot.rotation.z = -push;
    // bulbs: chase while idle/spinning, all flash on a win
    for (let i = 0; i < NB; i++) {
      const chase = Math.sin(t * 9 - i * 0.9) > 0.2 ? 1 : 0.15;
      const flash = 0.25 + 0.75 * (Math.sin(t * 22) > 0 ? 1 : 0);
      bulbs[i].emissiveIntensity = (1 - win) * (0.4 + chase * 1.6) + win * flash * 2.6;
    }
    if (winner >= 0) glow.rotation.z = -winner * wedge;
    glowMat.opacity = win * (0.16 + 0.1 * Math.sin(t * 14));
    winLight.intensity = win * 14;
  }
  update(0);
  return { root, update, setFace, radius: R, standHeight, faces, wedge };
}

// ================================================================ Spin Battle v2: weighted 10-slot wheel
// Same stand, rim bulbs and flapper as createWheel, but each slice is as wide as its real odds
// (drawWeightedFace in wheel_face.js). faces = [{ key, title, slots: [{ label, icon, tier, weight }] }].
// A "pity" face (rare + legendary slots only) is just another face: pass it in the list.
import { drawWeightedFace, slotArc } from './wheel_face.js';

// angle that stops slot `idx` of `slots` under the pointer after at least `turns` clockwise turns from startAngle
export function weightedStopAngle(startAngle, slots, idx, { turns = 4, land = 0 } = {}) {
  const [a0, a1] = slotArc(slots, idx), target = (a0 + a1) / 2 + land * (a1 - a0) / 2;
  const k = Math.floor((startAngle - turns * TAU - target) / TAU);
  return target + k * TAU;
}

export function createWeightedWheel({ faces, radius = 2.2, standHeight = 4.2, rimColor = 0xffc94a, stand = true } = {}) {
  const root = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.85, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2630, metalness: 0.6, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd8262e, metalness: 0.3, roughness: 0.4 });
  const R = radius;
  const base = new THREE.Mesh(new RoundedBoxGeometry(R * 1.3, 0.35, 1.4, 2, 0.1), darkMetal); base.position.y = 0.17; base.castShadow = base.receiveShadow = true; root.add(base); base.visible = stand;
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.28, standHeight, 0.28, 2, 0.06), darkMetal);
    leg.position.set(s * R * 0.3, standHeight / 2, -0.35); leg.rotation.z = -s * 0.14; leg.castShadow = true; root.add(leg); leg.visible = stand;
  }
  const flip = new THREE.Group(); flip.position.y = standHeight; root.add(flip);
  const spin = new THREE.Group(); flip.add(spin);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 64), darkMetal); back.rotation.x = Math.PI / 2; back.castShadow = true; spin.add(back);
  const tex = faces.map((f) => {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    drawWeightedFace(c, f.slots, { font: THAI_FONT, title: f.title });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: tex[0], roughness: 0.42, metalness: 0.05, emissive: 0xffffff, emissiveMap: tex[0], emissiveIntensity: 0.24 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), faceMat); face.position.z = 0.16; spin.add(face);
  const face2 = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), faceMat); face2.position.z = -0.16; face2.rotation.y = Math.PI; spin.add(face2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.13, 12, 96), gold); rim.castShadow = true; spin.add(rim);
  // pegs on the slice borders (one set per face; only the current face's set is shown)
  const pegSets = faces.map((f) => {
    const g = new THREE.Group(); g.visible = false; spin.add(g);
    f.slots.forEach((_, i) => {
      const b = slotArc(f.slots, i)[0], a = Math.PI / 2 - b;
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.3, 8), gold);
      peg.rotation.x = Math.PI / 2; peg.position.set(Math.cos(a) * (R - 0.12), Math.sin(a) * (R - 0.12), 0.3); g.add(peg);
    });
    return g;
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 8), glowMat); glow.position.z = 0.18; spin.add(glow);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 32), gold); hub.rotation.x = Math.PI / 2; hub.position.z = 0.26; spin.add(hub);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R + 0.34, 0.2, 12, 96), red); outer.position.y = standHeight; outer.castShadow = true; root.add(outer);
  const bulbs = [], NB = 24;
  for (let i = 0; i < NB; i++) {
    const a = (i / NB) * TAU, m = new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffe9a0, emissiveIntensity: 1 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m); b.position.set(Math.cos(a) * (R + 0.34), standHeight + Math.sin(a) * (R + 0.34), 0.2); root.add(b); bulbs.push(m);
  }
  const pointerPivot = new THREE.Group(); pointerPivot.position.set(0, standHeight + R + 0.62, 0.42); root.add(pointerPivot);
  const shape = new THREE.Shape(); shape.moveTo(-0.36, 0); shape.lineTo(0.36, 0); shape.lineTo(0, -0.95); shape.closePath();
  const pointer = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), red);
  pointer.position.z = -0.08; pointer.castShadow = true; pointerPivot.add(pointer);
  const pointerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 20), gold); pointerCap.rotation.x = Math.PI / 2; pointerPivot.add(pointerCap);
  const winLight = new THREE.PointLight(0xffe08a, 0, 9, 1.5); winLight.position.set(0, standHeight + R * 0.6, 1.6); root.add(winLight);

  let curFace = -1, curGlow = '';
  function setFace(i) {
    if (i === curFace) return; curFace = i;
    faceMat.map = tex[i]; faceMat.emissiveMap = tex[i]; faceMat.needsUpdate = true;
    pegSets.forEach((g, k) => { g.visible = k === i; });
  }
  setFace(0);
  function update(t, { angle = 0, speed = 0, winner = -1, win = 0, face: fi = curFace, flipK = 1, show = 1 } = {}) {
    root.scale.setScalar(Math.max(1e-4, show)); root.visible = show > 0.002;
    spin.rotation.z = angle;
    flip.rotation.y = flipK < 1 ? flipK * TAU : 0;
    if (flipK >= 0.25) setFace(fi);
    const slots = faces[curFace].slots, n = slots.length;
    // pointer: distance (as a fraction of an average slice) since the last border passed under it
    const th = ((angle % TAU) + TAU) % TAU;
    let d = TAU;
    for (let i = 0; i < n; i++) { const b = slotArc(slots, i)[0]; d = Math.min(d, (((b - th) % TAU) + TAU) % TAU); }
    const u = d / (TAU / n);
    pointerPivot.rotation.z = -(Math.exp(-u * 9) * Math.min(1, speed / 3) * 0.55 + Math.max(0, 0.12 - u) * (speed < 0.3 ? 1.5 : 0));
    for (let i = 0; i < NB; i++) {
      const chase = Math.sin(t * 9 - i * 0.9) > 0.2 ? 1 : 0.15, flash = 0.25 + 0.75 * (Math.sin(t * 22) > 0 ? 1 : 0);
      bulbs[i].emissiveIntensity = (1 - win) * (0.4 + chase * 1.6) + win * flash * 2.6;
    }
    if (winner >= 0) {
      const key = curFace + ':' + winner;
      if (key !== curGlow) {
        curGlow = key; const [a0, a1] = slotArc(slots, winner);
        glow.geometry.dispose(); glow.geometry = new THREE.CircleGeometry(R * 0.97, 32, Math.PI / 2 - (a1 - a0) / 2, a1 - a0);
        glow.rotation.z = -(a0 + a1) / 2;
      }
    }
    glowMat.opacity = winner >= 0 ? win * (0.2 + 0.12 * Math.sin(t * 14)) : 0;
    winLight.intensity = win * 14;
  }
  update(0);
  return { root, update, setFace, radius: R, standHeight, faces };
}
