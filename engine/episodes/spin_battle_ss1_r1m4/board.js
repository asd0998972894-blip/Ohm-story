// The bracket board of season 1, standing in the arena: same table as episodes/2026-12-29_spin_battle_viewers8/pairs.png
// (lit rows, winner and loser marks added), and on its back the sign that says how to join.
import * as THREE from 'three';
export const WIN = [1, 1, 1, 0];   // which side of each row won (0 left, 1 right)
export const ROWS = [['ภูมิ', 'bbkk'], ['เหนือ', 'พีช'], ['พอร์ชโตโต้', 'เอวา'], ['นาย', 'อิคคิว']];
const F = '"Loma", "Noto Color Emoji", sans-serif', W = 1080, H = 1330;
function bg(g) { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#24104e'); k.addColorStop(1, '#0d1a4a'); g.fillStyle = k; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; }
function table(g, { lit = [1, 1, 1, 1], won = [], glow = -1, warn = 0 }) {
  bg(g); g.fillStyle = '#ffd23f'; g.font = `bold 118px ${F}`; g.fillText('SPIN BATTLE', W / 2, 98); g.fillStyle = '#ffffff'; g.font = `bold 56px ${F}`; g.fillText('ซีซั่น 1 · ตารางประกบคู่', W / 2, 212);
  ROWS.forEach(([a, b], i) => {
    const y = 300 + i * 250, h = 214, k = won[i] || 0; g.save(); g.globalAlpha = 0.2 + 0.8 * lit[i]; g.beginPath(); g.roundRect(40, y, 1000, h, 36); g.save(); g.clip();
    g.fillStyle = '#ffd23f'; g.fillRect(40, y, 122, h); g.fillStyle = '#1f7ae0'; g.fillRect(162, y, 372, h); g.fillStyle = '#ffffff'; g.fillRect(534, y, 134, h); g.fillStyle = '#e2374e'; g.fillRect(668, y, 372, h);
    if (warn) { g.fillStyle = `rgba(20,0,10,${0.45 * warn})`; g.fillRect(40, y, 1000, h); }
    if (k) { g.fillStyle = `rgba(16,12,34,${0.82 * k})`; g.fillRect(WIN[i] ? 162 : 668, y, 372, h); } g.restore();
    g.fillStyle = '#24104e'; g.font = `bold 78px ${F}`; g.fillText(String(i + 1), 101, y + h / 2 + 4); g.font = `bold 50px ${F}`; g.fillText('VS', 601, y + h / 2 + 4);
    g.fillStyle = '#ffffff'; g.font = `bold ${a.length > 8 ? 60 : 74}px ${F}`; const L = 0.2 + 0.8 * lit[i], out = (q) => (k && WIN[i] !== q ? 1 - 0.6 * k : 1), up = (q) => (k && WIN[i] === q ? 30 * k : 2), wx = WIN[i] ? 854 : 348, lx = WIN[i] ? 230 : 736; g.globalAlpha = L * out(0); g.fillText(a, 348, y + h / 2 - up(0)); g.globalAlpha = L * out(1); g.font = `bold 74px ${F}`; g.fillText(b, 854, y + h / 2 - up(1)); g.globalAlpha = L;
    if (k) { g.globalAlpha = k * (0.35 + 0.65 * lit[i]); g.fillStyle = '#ffe14a'; g.font = `bold 46px ${F}`; g.fillText('🏆 เข้ารอบ', wx, y + h - 52); g.strokeStyle = '#ff5a5a'; g.lineWidth = 9; g.beginPath(); g.moveTo(lx, y + h / 2); g.lineTo(lx + 236 * k, y + h / 2); g.stroke(); }
    if (glow === i) { g.globalAlpha = 1; g.lineWidth = 16; g.strokeStyle = '#fff3a0'; g.beginPath(); g.roundRect(40, y, 1000, h, 36); g.stroke(); } g.restore();
  });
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
  return { root, flip, table: front, rowY: (i) => 0.3 + y + h / 2 - ((300 + i * 250 + 107) / H) * h };
}
