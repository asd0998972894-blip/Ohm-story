// OHM's face: calm, half-closed ice-blue eyes with white lashes and thin white brows, as on characters/ohm/ohm_reference_sheet.png.
// Same interface as createFace() in bodykit.js ({ canvas, texture, material, set, style }), plus glow(k): the eyes light up when he uses his power.
import * as THREE from 'three';

const PI = Math.PI, css = (c) => (typeof c === 'string' ? c : '#' + new THREE.Color(c).getHexString());
// open: height of the eye, tilt: + = upper lid slants down towards the nose, low: lower lid pushed up, pupil: size of iris and pupil, lift/brow: height and slant of the brows (+ = inner end down)
const FACES = {
  neutral:    { open: 0.54, tilt: 0.10, brow: 0.10, mouth: 'line' },
  serious:    { open: 0.43, tilt: 0.24, brow: 0.22, mouth: 'line' },
  angry:      { open: 0.60, tilt: 0.50, brow: 0.46, lift: 0.014, low: 0.12, mouth: 'angry' },
  surprised:  { open: 1.22, tilt: -0.04, brow: -0.10, lift: -0.040, pupil: 0.84, mouth: 'o' },
  happy:      { open: 0.72, tilt: -0.04, brow: -0.06, lift: -0.020, low: 0.34, mouth: 'smile' },
  sad:        { open: 0.62, tilt: -0.34, brow: -0.36, lift: -0.010, look: [0, 0.008], mouth: 'sad' },
  scared:     { open: 1.20, tilt: -0.16, brow: -0.34, lift: -0.032, pupil: 0.68, mouth: 'gasp' },
  determined: { open: 0.58, tilt: 0.36, brow: 0.36, lift: 0.006, mouth: 'firm' },
  thinking:   { open: 0.52, tilt: 0.10, brow: 0.08, look: [0.024, -0.008], raise: 0.030, mouth: 'side' },
};
const STYLE = { skin: 0xeed5d1, iris: '#6ea6ff', irisDark: '#2347b8', ring: '#152a7c', pupil: '#0c1650', brow: '#c9c6e6', line: '#1d1930', lash: '#eceaff', mouth: '#a8747c', browW: 1, white: '#f4f6ff', faces: null, mark: null };
const EY = 0.556, DX = 0.205, EW = 0.124, EH = 0.072;

function draw(g, W, S, expr, blink, light) {
  const F0 = { ...(FACES[expr] || FACES.serious), ...S.faces?.[expr] }, F = { ...F0, brow: F0.brow ?? F0.tilt }; g.save(); g.scale(W, W); g.lineCap = g.lineJoin = 'round'; g.fillStyle = light ? '#000' : css(S.skin); g.fillRect(0, 0, 1, 1);
  if (!light) { const sh = g.createLinearGradient(0, 0.30, 0, 0.60); sh.addColorStop(0, 'rgba(120,110,190,0.30)'); sh.addColorStop(1, 'rgba(120,110,190,0)'); g.fillStyle = sh; g.fillRect(0, 0, 1, 0.60); }              // soft violet shade under the fringe
  for (const s of [-1, 1]) {
    const cx = 0.5 + s * DX, X = (x) => cx + s * x * EW, o = F.open;
    // outline: x = -1 at the nose, 1 at the outer corner. The upper lid is long and flat, the lower one almost straight.
    const mid = (x) => EY + 0.004 - 0.006 * x, top = (x) => mid(x) - EH * o * (0.62 * Math.pow(Math.max(0, 1 - Math.abs(x + 0.10) ** 2.4 / 1.25), 0.9) * Math.min(1, (1 - Math.abs(x)) * 5) + 0.24 * (1 - x * x)) + F.tilt * EH * 0.42 * -x * (1 - x ** 6), bot = (x) => mid(x) + EH * (0.52 + 0.16 * Math.max(0, o - 0.7)) * Math.max(0, 1 - Math.abs(x - 0.15 * (1 - x * x)) ** 2.2) * (1 - 1.1 * (F.low || 0));
    const N = 32, at = (i) => -Math.cos(i / N * PI), path = () => { g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(X(at(i)), top(at(i))); for (let i = N; i >= 0; i--) g.lineTo(X(at(i)), Math.max(top(at(i)), bot(at(i)))); g.closePath(); };
    if (blink) { if (!light) { g.strokeStyle = S.line; g.lineWidth = 0.013; g.beginPath(); g.moveTo(X(-1), EY + 0.010); g.quadraticCurveTo(X(0), EY + 0.046, X(1.05), EY + 0.008); g.stroke(); g.strokeStyle = S.lash; g.lineWidth = 0.006; for (const x of [0.45, 0.72, 0.96]) { g.beginPath(); g.moveTo(X(x), EY + 0.026 - x * 0.014); g.lineTo(X(x + 0.18), EY + 0.050 - x * 0.016); g.stroke(); } } }
    else {
      g.save(); path(); g.fillStyle = light ? (light > 1 ? '#8fb4ff' : '#000') : S.white; g.fill(); g.clip();
      const [lx, ly] = F.look || [0, 0], k = F.pupil ?? 1, px = cx - s * 0.006 + lx, py = EY - 0.004 + ly, R = 0.058 * k;
      const ig = g.createLinearGradient(0, py - R, 0, py + R); ig.addColorStop(0, S.irisDark); ig.addColorStop(0.42, light ? S.irisDark : '#2f66dd'); ig.addColorStop(1, S.iris); if (S.iris !== STYLE.iris) { ig.addColorStop(0.43, S.irisDark); }
      g.fillStyle = light > 1 ? '#dcebff' : ig; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill();
      if (light > 1) { g.strokeStyle = '#4f7cff'; g.lineWidth = 0.006; g.beginPath(); g.arc(px, py, R * 0.97, 0, 7); g.moveTo(px + R * 0.5, py); g.arc(px, py, R * 0.5, 0, 7); g.stroke(); }
      else {
        // rays and rings inside the iris, dark rim, small pupil, two lights
        g.globalAlpha = 0.45; g.strokeStyle = '#d8ebff'; g.lineWidth = 0.0024; for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + 0.1, r0 = R * (i % 2 ? 0.52 : 0.60), r1 = R * (i % 3 ? 0.84 : 0.92); g.beginPath(); g.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); g.lineTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1); g.stroke(); } g.lineWidth = 0.0036; g.beginPath(); g.arc(px, py, R * 0.50, 0, 7); g.stroke(); g.globalAlpha = 1;
        g.strokeStyle = S.ring; g.lineWidth = 0.0062; g.beginPath(); g.arc(px, py, R * 0.96, 0, 7); g.stroke(); g.fillStyle = S.pupil; g.beginPath(); g.arc(px, py, R * 0.34, 0, 7); g.fill();
        if (!light) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(px - R * 0.40, py - R * 0.16, R * 0.20, R * 0.24, 0, 0, 7); g.fill(); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(px + R * 0.42, py + R * 0.46, R * 0.12, R * 0.09, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      if (!light) { g.save(); g.translate(0, 0.019); g.strokeStyle = 'rgba(60,62,130,0.34)'; g.lineWidth = 0.026; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(X(at(i)), top(at(i)) - 0.010); g.stroke(); g.restore(); } g.restore();                        // the lid throws a shadow on the eye
      if (!light) {
        g.fillStyle = S.line; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(X(at(i) * 1.02), top(at(i)) + 0.0035); for (let i = N; i >= 0; i--) { const x = at(i); g.lineTo(X(x * (1.02 + 0.07 * Math.max(0, x))), top(x) - 0.0150 * (0.35 + 0.65 * Math.min(1, (x + 1) * 0.8)) * (1 - 0.6 * Math.abs(x) ** 8)); } g.closePath(); g.fill();
        g.strokeStyle = 'rgba(110,96,150,0.55)'; g.lineWidth = 0.0045; g.beginPath(); for (let i = 5; i <= N - 1; i++) g.lineTo(X(at(i)), bot(at(i)) + 0.002); g.stroke();
        g.strokeStyle = 'rgba(140,116,160,0.55)'; g.beginPath(); for (let i = 5; i <= N - 3; i++) g.lineTo(X(at(i)), top(at(i)) - 0.028); g.stroke();                                  // fold of the eyelid
        g.fillStyle = S.lash; for (const [x, a, l] of [[0.62, 1.05, 0.030], [0.82, 1.35, 0.036], [1.00, 1.65, 0.034]]) { const X0 = X(x), Y0 = top(x) - 0.011, w = 0.0045, ex = X0 + s * l * a * 0.75, ey = Y0 - l * 0.45; g.beginPath(); g.moveTo(X0 - s * w, Y0); g.quadraticCurveTo(X0 + s * l * a * 0.30, Y0 - l * 0.44, ex, ey); g.quadraticCurveTo(X0 + s * l * a * 0.42, Y0 - l * 0.20, X0 + s * w, Y0 + 0.002); g.closePath(); g.fill(); }
      }
    }
    if (light) continue;
    // brow: thin and white, pointed outside
    const up = F.raise && s > 0 ? F.raise : 0, by = EY - 0.112 + (F.lift || 0) - up - 0.020 * Math.max(0, F.open - 0.7), a = F.brow * 0.9, w = 0.0125 * S.browW, P = (x, q) => [cx + s * x * 0.118, by - x * 0.118 * Math.sin(a) + 0.018 * Math.max(0, x - 0.2) ** 2 + q * w * (x < 0 ? 0.75 + 0.25 * (x + 1) : 1 - x ** 1.5)];
    g.fillStyle = S.brow; g.strokeStyle = 'rgba(112,104,160,0.55)'; g.lineWidth = 0.003; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(...P(-1 + i / 6, -1)); for (let i = 12; i >= 0; i--) g.lineTo(...P(-1 + i / 6, 1)); g.closePath(); g.fill(); g.stroke();
  }
  // the mouth sits low: the high collar hides it until he lifts his head
  if (!light) {
    const my = 0.880, mw = 0.056; g.strokeStyle = g.fillStyle = S.mouth; g.lineWidth = 0.012; g.beginPath(); const line = (y0, yc, y1, k = 1) => { g.moveTo(0.5 - mw * k, my + y0); g.quadraticCurveTo(0.5, my + yc, 0.5 + mw * k, my + y1); g.stroke(); };
    switch (F.mouth) {
      case 'smile': case 'calm': line(-0.008, 0.026, -0.008, 1.1); break; case 'o': g.ellipse(0.5, my, mw * 0.42, 0.030, 0, 0, 7); g.fill(); break; case 'gasp': g.ellipse(0.5, my, mw * 0.72, 0.026, 0, 0, 7); g.fill(); break; case 'sad': line(0.010, -0.016, 0.010, 0.9); break;
      case 'angry': line(0.012, -0.018, 0.004, 1.1); break; case 'firm': line(0.006, -0.006, 0.006); break; case 'side': line(0.004, -0.004, -0.008); break; default: line(0, 0, 0, 0.85);
    } S.mark?.(g);
  } g.restore();
}

export function createOhmFace(style = {}, { size = 1024 } = {}) {
  const sheet = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [c, c.getContext('2d'), t]; }, [canvas, g, texture] = sheet(size), [, eg, et] = sheet(size / 2);
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, vertexColors: true, emissive: 0xffffff, emissiveMap: et, emissiveIntensity: 0.30 }); material.name = 'face';
  // painted eyes and brows do not shine: in strong sun the reflection would wash them out
  material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight -= totalSpecular * (1.0 - smoothstep(0.10, 0.45, dot(diffuseColor.rgb, vec3(0.3333))));\n#include <opaque_fragment>'); };
  let S = { ...STYLE, ...style }, cur = '', now = ['serious', false], power = 0;
  const api = { canvas, texture, material,
    set(expr = 'serious', blink = false) { if (!FACES[expr]) expr = 'serious'; const k = expr + '|' + !!blink + '|' + (power > 0); if (k === cur) return; cur = k; now = [expr, !!blink]; draw(g, size, S, expr, !!blink, 0); draw(eg, size / 2, S, expr, !!blink, power > 0 ? 2 : 1); texture.needsUpdate = et.needsUpdate = true; },
    style(o) { S = { ...S, ...o }; cur = ''; api.set(...now); },
    // 0 = normal eyes, 1 = full power (the whole eye shines blue-white)
    glow(k = 0) { power = k; material.emissiveIntensity = k > 0 ? 0.30 + 2.6 * k : 0.30; api.set(...now); } }; return api;
}
