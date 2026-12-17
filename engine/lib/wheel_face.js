// Weighted wheel face for Spin Battle v2 (no three.js: canvas only, usable from the engine and from preview pages).
// Each slot's slice is as wide as its odds (a 2% legendary is a thin gold sliver), so what you see is the real chance.
// Angles: 0 = top, clockwise. slotArc(slots, i) gives the slice's start/end (radians) for landing the pointer.
const TAU = Math.PI * 2;
export const TIER_STYLE = {
  C: { a: '#5b6478', b: '#788298', text: '#ffffff', label: 'ธรรมดา' },
  U: { a: '#23894a', b: '#3fae5a', text: '#ffffff', label: 'ดี' },
  R: { a: '#6b2fd6', b: '#a35cff', text: '#ffffff', label: 'แรร์' },
  L: { a: '#b8780e', b: '#ffd34a', text: '#3a1c00', label: 'ตำนาน' },
};

export function slotArc(slots, i) {
  const total = slots.reduce((a, s) => a + s.weight, 0);
  let a0 = 0; for (let k = 0; k < i; k++) a0 += slots[k].weight / total * TAU;
  return [a0, a0 + slots[i].weight / total * TAU];
}

function star(g, x, y, r, color) {
  g.save(); g.translate(x, y); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = color; g.fill(); g.restore();
}

// Draw into a square canvas. font: CSS font family for Thai + emoji.
export function drawWeightedFace(canvas, slots, { font = '"Loma", "Noto Color Emoji", sans-serif', title = '' } = {}) {
  const S = canvas.width, g = canvas.getContext('2d'), cx = S / 2, cy = S / 2, R = S / 2 - 6;
  g.clearRect(0, 0, S, S);
  slots.forEach((slot, i) => {
    const [a0, a1] = slotArc(slots, i), st = TIER_STYLE[slot.tier];
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0 - Math.PI / 2, a1 - Math.PI / 2); g.closePath();
    const fill = g.createRadialGradient(cx, cy, R * 0.12, cx, cy, R);
    // commons alternate two greys so neighbours read apart
    const alt = slot.tier === 'C' && i % 2;
    fill.addColorStop(0, alt ? st.b : st.a); fill.addColorStop(1, alt ? st.a : st.b);
    g.fillStyle = fill; g.fill();
    if (slot.tier === 'L' || slot.tier === 'R') { g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, S, S); g.restore(); }
  });
  // dividers
  g.strokeStyle = '#ffe08a'; g.lineWidth = S * 0.006;
  slots.forEach((_, i) => { const [a0] = slotArc(slots, i), a = a0 - Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); });
  // labels: icon near the rim, text along the radius; thin slices get icon only (plus % outside the wheel in the legend)
  slots.forEach((slot, i) => {
    const [a0, a1] = slotArc(slots, i), mid = (a0 + a1) / 2 - Math.PI / 2, width = a1 - a0, st = TIER_STYLE[slot.tier];
    g.save(); g.translate(cx, cy); g.rotate(mid);
    const iconSize = Math.min(S * 0.075, width * R * 0.55);
    g.font = `${iconSize}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(R * 0.86, 0); g.rotate(Math.PI / 2); g.fillText(slot.icon, 0, 0); g.restore();
    if (width > 0.3) {
      const fs = Math.min(S * 0.042, width * R * 0.3);
      // keep text upright: slices on the left half are drawn turned around
      const flip = Math.cos(mid) < 0, x = flip ? -R * 0.74 : R * 0.74;
      if (flip) g.rotate(Math.PI);
      g.font = `bold ${fs}px ${font}`; g.textAlign = flip ? 'left' : 'right';
      g.lineWidth = fs * 0.22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(slot.label, x, 0);
      g.fillStyle = st.text; g.fillText(slot.label, x, 0);
      g.font = `bold ${fs * 0.72}px ${font}`; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText(`${slot.weight}%`, x, fs * 0.85);
    }
    g.restore();
    if (slot.tier === 'L') for (let k = 0; k < 3; k++) { const aa = mid + (k - 1) * 0.06; star(g, cx + Math.cos(aa) * R * 0.62, cy + Math.sin(aa) * R * 0.62, S * 0.014, '#fffbe0'); }
  });
  // rim and hub
  g.lineWidth = S * 0.016; g.strokeStyle = '#ffd35a'; g.beginPath(); g.arc(cx, cy, R - S * 0.008, 0, TAU); g.stroke();
  const hub = g.createRadialGradient(cx - S * 0.02, cy - S * 0.02, 0, cx, cy, S * 0.13);
  hub.addColorStop(0, '#fff4c2'); hub.addColorStop(1, '#c78b12');
  g.fillStyle = hub; g.beginPath(); g.arc(cx, cy, S * 0.12, 0, TAU); g.fill();
  if (title) { g.font = `bold ${S * 0.055}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a1c00'; g.fillText(title, cx, cy + S * 0.005); }
}
