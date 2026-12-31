// The board of the final of season 1, standing in the arena: the two finished semi-finals (เอวา and พีช went through) and the final below them,
// and on its back the sign that says how to join.
import * as THREE from 'three';
export const ROWS = [['นาย', 'เอวา', '#12a85a', '#e0a800'], ['พีช', 'bbkk', '#e83a8c', '#f07a1a']];
const F = '"Loma", "Noto Color Emoji", sans-serif', W = 1080, H = 1330, RY = [300, 585], RH = 250, FY = 890, FH = 390;
function bg(g) { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#24104e'); k.addColorStop(1, '#0d1a4a'); g.fillStyle = k; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; }
// lit: brightness of the two semi-final rows; glow: row with the bright frame; fin: brightness of the final, finGlow: its frame; champ: เอวา's win of the final (0..1); warn: dark flicker
function table(g, { lit = [1, 1], glow = -1, fin = 0.55, finGlow = 0, champ = 0, warn = 0 }) {
  bg(g); g.fillStyle = '#ffd23f'; g.font = `bold 118px ${F}`; g.fillText('SPIN BATTLE', W / 2, 98); g.fillStyle = '#ffffff'; g.font = `bold 60px ${F}`; g.fillText('ซีซั่น 1 · รอบชิงชนะเลิศ', W / 2, 212);
  ROWS.forEach(([a, b, ca, cb], i) => {
    const y = RY[i], h = RH, k = 1, lx = i ? 854 : 348, wx = i ? 348 : 854;   // lx / wx: middle of the loser's and the winner's side
    g.save(); g.globalAlpha = 0.2 + 0.8 * lit[i]; g.beginPath(); g.roundRect(40, y, 1000, h, 36); g.save(); g.clip();
    g.fillStyle = '#ffd23f'; g.fillRect(40, y, 122, h); g.fillStyle = ca; g.fillRect(162, y, 372, h); g.fillStyle = '#ffffff'; g.fillRect(534, y, 134, h); g.fillStyle = cb; g.fillRect(668, y, 372, h);
    if (warn) { g.fillStyle = `rgba(20,0,10,${0.45 * warn})`; g.fillRect(40, y, 1000, h); } if (k) { g.fillStyle = `rgba(16,12,34,${0.82 * k})`; g.fillRect(lx - 186, y, 372, h); } g.restore();
    const L = g.globalAlpha; g.fillStyle = '#24104e'; g.font = `bold 86px ${F}`; g.fillText(String(i + 1), 101, y + h / 2 + 4); g.font = `bold 54px ${F}`; g.fillText('VS', 601, y + h / 2 + 4);
    g.fillStyle = '#ffffff'; g.font = `bold 92px ${F}`; for (const [n, x] of [[a, 348], [b, 854]]) { g.globalAlpha = x === lx ? L * (1 - 0.6 * k) : L; g.fillText(n, x, y + h / 2 - (x === lx ? 0 : 34 * k)); } g.globalAlpha = L;
    if (k) { g.globalAlpha = k * L; g.fillStyle = i ? '#ffffff' : '#24104e'; g.font = `bold 50px ${F}`; g.fillText('🏆 เข้าชิง', wx, y + h - 56); g.strokeStyle = '#ff5a5a'; g.lineWidth = 10; g.beginPath(); g.moveTo(lx - 118, y + h / 2); g.lineTo(lx - 118 + 236 * k, y + h / 2); g.stroke(); }
    if (glow === i) { g.globalAlpha = 1; g.lineWidth = 16; g.strokeStyle = '#fff3a0'; g.beginPath(); g.roundRect(40, y, 1000, h, 36); g.stroke(); } g.restore();
  });
  // the final
  g.save(); g.globalAlpha = 0.2 + 0.8 * fin; g.fillStyle = '#3a1a08'; g.beginPath(); g.roundRect(40, FY, 1000, FH, 40); g.fill(); g.lineWidth = finGlow ? 18 : 8; g.strokeStyle = finGlow ? '#fff3a0' : '#ffc23a'; g.stroke();
  g.fillStyle = '#ffd23f'; g.font = `bold 84px ${F}`; g.fillText('🏆 ชิงแชมป์', W / 2, FY + 84);
  const L = g.globalAlpha;
  for (const [x, n, c, lose] of [[90, 'เอวา', '#e0a800', 0], [610, 'พีช', '#e83a8c', 1]]) {
    g.fillStyle = c; g.beginPath(); g.roundRect(x, FY + 158, 380, 190, 34); g.fill(); if (lose && champ) { g.fillStyle = `rgba(16,12,34,${0.82 * champ})`; g.fill(); }
    if (!lose && champ) { g.lineWidth = 14 * champ; g.strokeStyle = '#fff3a0'; g.stroke(); }
    g.globalAlpha = L * (lose ? 1 - 0.6 * champ : 1); g.fillStyle = '#ffffff'; g.font = `bold 104px ${F}`; g.fillText(n, x + 190, FY + 256 - (lose ? 0 : 30 * champ)); g.globalAlpha = L;
    if (champ && !lose) { g.globalAlpha = L * champ; g.fillStyle = '#24104e'; g.font = `bold 56px ${F}`; g.fillText('👑 แชมป์!', x + 190, FY + 312); g.globalAlpha = L; }
    if (champ && lose) { g.strokeStyle = '#ff5a5a'; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 60, FY + 253); g.lineTo(x + 60 + 260 * champ, FY + 253); g.stroke(); } }
  g.fillStyle = '#ffffff'; g.font = `bold 56px ${F}`; g.fillText('VS', W / 2, FY + 256); g.restore();
}
function sign(g) {
  bg(g); const T = (s, y, size, col) => { g.font = `bold ${size}px ${F}`; g.fillStyle = col; g.fillText(s, W / 2, y); };
  T('อยากเข้ามาอยู่ในคลิป?', 140, 90, '#ffffff'); g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(70, 240, 940, 380, 50); g.fill(); T('ทุกวัน', 325, 90, '#24104e'); T('อังคาร', 490, 200, '#c01830');
  T('คอมเมนต์ที่', 740, 90, '#9fe8ff'); T('โพสต์หน้าช่อง', 885, 130, '#ffffff'); T('แล้วจะได้เข้ามาสู้!', 1060, 92, '#ffe14a');
}
export function createBoard(scene, { x = 0, y = 10.5, z = -8, w = 10 } = {}) {
  const root = new THREE.Group(), flip = new THREE.Group(); root.position.set(x, 0.3, z); root.add(flip); flip.position.y = y; scene.add(root); const h = (w * H) / W;
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }), frame = std(0xffc23a, { metalness: 0.7, roughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.6 }), wood = std(0x4a2a5a);
  const box = (a, b, c, m, px, py, pz, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(px, py, pz); o.castShadow = true; p.add(o); return o; };
  box(w + 0.7, h + 0.7, 0.3, frame, 0, 0, 0, flip); for (const s of [-1, 1]) box(0.55, y + h / 2 + 0.8, 0.55, wood, s * (w / 2 + 0.75), (y + h / 2 + 0.8) / 2, 0, root); box(w + 2.4, 0.5, 0.6, wood, 0, y + h / 2 + 0.75, 0, root);
  const face = (draw, back) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.05, 1.05, 1.05) })); m.position.z = back ? -0.17 : 0.17; if (back) m.rotation.y = Math.PI; flip.add(m); let key = null; return (o = {}) => { const k = JSON.stringify(o, (q, v) => (typeof v === 'number' ? Math.round(v * 20) / 20 : v)); if (k === key) return; key = k; g.clearRect(0, 0, W, H); draw(g, o); t.needsUpdate = true; }; };
  const front = face(table), back = face(sign, true); front(); back();
  return { root, flip, table: front, rowY: (i) => 0.3 + y + h / 2 - ([425, 710, 1085][i] / H) * h };
}
