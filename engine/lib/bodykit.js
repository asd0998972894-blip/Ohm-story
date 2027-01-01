// BODY KIT — sculpted body parts shared by every blocky character of the channel (Ohm, Red, the viewers, townsfolk):
// rounded square head, painted face with expressions, layered or spiky hair, hands with fingers, sleeves and trousers with folds, sneakers.
// Built with lib/sculpt.js.  Sizes match the shared rig (head 1.5, sleeve ~1, foot ~1.3 long), so any part fits any character.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PI, V, mix, smooth, clamp01, rng, grid, lock, loft, bevel, splineRings, folds, lumps, both, joint, onSurface, sweep, bar, rbox, put, aim, tone, wash, shade, merge, mirror, material } from './sculpt.js';

const css = (c) => (typeof c === 'string' ? c : '#' + new THREE.Color(c).getHexString());

// ---------------------------------------------------------------- face
export const EXPRESSIONS = ['neutral', 'serious', 'angry', 'surprised', 'happy', 'sad', 'scared', 'determined', 'thinking'];
// tilt: brow slant (+ = inner end down)   lift: brow height (- = up)   open: eye height   lid: how far the upper lid comes down (- = droops outside)   slant: 0 = level lid
// low: how far the lower lid is pushed up   pupil: size of the dark of the eye   look: gaze offset   mouth: shape
const FACES = {
  neutral:    { tilt: 0.13, lift: -0.012, open: 1.00, lid: 0.06, mouth: 'line' },
  serious:    { tilt: 0.33, lift: 0.000, open: 1.00, lid: 0.16, mouth: 'line' },
  angry:      { tilt: 0.52, lift: 0.012, open: 0.98, lid: 0.30, mouth: 'angry' },
  surprised:  { tilt: -0.16, lift: -0.066, open: 1.16, lid: 0, pupil: 0.80, mouth: 'o' },
  happy:      { tilt: -0.06, lift: -0.036, open: 0.98, lid: 0, low: 0.36, mouth: 'smile' },
  sad:        { tilt: -0.40, lift: -0.020, open: 0.94, lid: -0.26, look: [0, 0.020], mouth: 'sad' },
  scared:     { tilt: -0.36, lift: -0.052, open: 1.14, lid: 0, pupil: 0.62, mouth: 'gasp' },
  determined: { tilt: 0.42, lift: 0.006, open: 1.00, lid: 0.22, mouth: 'firm' },
  thinking:   { tilt: 0.12, lift: -0.010, open: 0.98, lid: 0.12, look: [0.026, -0.020], raise: 0.05, mouth: 'side' },
  smirk:      { tilt: 0.24, lift: -0.004, open: 0.98, lid: 0.24, raise: 0.030, mouth: 'smirk' },      // Red and the viewers only
};
// eye, ew, eh: size of the eyes; lid, tilt: how sharp the look is (added to every expression); soft: 0..1 calms brows and lids; spark: colour of the small highlight;
// mouths: { expression: other mouth }; faces: { expression: { changes to the table above } }; mark(g): extra marks (a scar), drawn in canvas widths
export const FACE_STYLE = { skin: 0xf2c6a0, iris: '#7a4526', irisDark: '#2c140a', pupil: '#120806', brow: '#2a1712', line: '#20110d', mouth: '#6e3226', browW: 1, eye: 1, ew: 1, eh: 1, lid: 0, tilt: 0, soft: 0, white: '#ffffff', spark: null, mouths: null, faces: null, mark: null };

// Draw on a square canvas.  Everything is measured in canvas widths, so any canvas size gives the same face.
export function drawFace(g, W, style = {}, expr = 'serious', blink = false) {
  const S = { ...FACE_STYLE, ...style }, F0 = { ...(FACES[expr] || FACES.serious), ...S.faces?.[expr] }, q0 = 1 - S.soft, F = { ...F0, tilt: F0.tilt * q0 + (F0.tilt > 0 ? S.tilt : 0), lid: (F0.lid || 0) * q0 + (F0.lid > 0 ? S.lid : 0), mouth: S.mouths?.[expr] ?? F0.mouth }; g.save(); g.scale(W, W); g.fillStyle = css(S.skin); g.fillRect(0, 0, 1, 1); g.lineCap = g.lineJoin = 'round';
  const ey = 0.556, dx = 0.205, ew = 0.090 * S.eye * S.ew, eh = 0.108 * S.eye * S.eh * F.open;
  for (const s of [-1, 1]) {
    const cx = 0.5 + s * dx, soft = g.createRadialGradient(cx, ey - 0.02, 0.05, cx, ey - 0.02, 0.17); soft.addColorStop(0, 'rgba(150,74,48,0.20)'); soft.addColorStop(1, 'rgba(150,74,48,0)'); g.fillStyle = soft; g.fillRect(cx - 0.18, ey - 0.2, 0.36, 0.36);
    // the lids: height of the visible top and bottom edge at x (-1 inner .. 1 outer)
    const tilt = F.lid < 0 ? -1 : 1, lid = Math.abs(F.lid || 0), top = (x) => { const e = -eh * Math.sqrt(Math.max(0, 1 - x * x)), l = -eh * (1 - 2 * lid * (1 - (F.slant ?? 0.75) * x * tilt)); return lid ? Math.max(e, l) : e; }, bot = (x) => { const e = eh * Math.sqrt(Math.max(0, 1 - x * x)); return F.low ? Math.min(e, eh * (1 - 2 * F.low * (1 - 0.35 * x * x))) : e; };
    if (blink) { g.strokeStyle = S.line; g.lineWidth = 0.021; g.beginPath(); g.moveTo(cx - ew * 1.04, ey + 0.012); g.quadraticCurveTo(cx, ey + 0.058, cx + ew * 1.04, ey + 0.012); g.stroke(); }
    else {
      const N = 28, path = () => { g.beginPath(); for (let i = 0; i <= N; i++) { const x = -Math.cos(i / N * PI); g.lineTo(cx + s * x * ew, ey + top(x)); } for (let i = N; i >= 0; i--) { const x = -Math.cos(i / N * PI); g.lineTo(cx + s * x * ew, ey + Math.max(top(x), bot(x))); } g.closePath(); };
      g.save(); path(); g.fillStyle = S.white; g.fill(); g.clip();
      const [lx, ly] = F.look || [0, 0], px = cx - s * 0.010 + lx, py = ey + 0.004 + ly, k = F.pupil ?? 1, iw = ew * 0.66 * k, ih = eh * 0.78 * k / (F.open > 1 ? F.open : 1);
      const ig = g.createLinearGradient(0, py - ih, 0, py + ih); ig.addColorStop(0, S.irisDark); ig.addColorStop(0.45, S.irisDark); ig.addColorStop(1, S.iris); g.fillStyle = ig; g.beginPath(); g.ellipse(px, py, iw, ih, 0, 0, PI * 2); g.fill();
      g.fillStyle = S.pupil; g.beginPath(); g.ellipse(px, py - ih * 0.10, iw * 0.62, ih * 0.66, 0, 0, PI * 2); g.fill(); g.strokeStyle = S.pupil; g.lineWidth = 0.007; g.beginPath(); g.ellipse(px, py, iw, ih, 0, 0, PI * 2); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(px - iw * 0.36, py - ih * 0.36, iw * 0.30, ih * 0.24, 0, 0, PI * 2); g.fill(); if (S.spark) g.fillStyle = css(S.spark); else g.globalAlpha = 0.55; g.beginPath(); g.ellipse(px + iw * 0.36, py + ih * 0.46, iw * (S.spark ? 0.22 : 0.15), ih * (S.spark ? 0.16 : 0.11), 0, 0, PI * 2); g.fill(); g.globalAlpha = 1;
      const sh = g.createLinearGradient(0, ey - eh, 0, ey - eh * 0.1); sh.addColorStop(0, 'rgba(60,40,70,0.42)'); sh.addColorStop(1, 'rgba(60,40,70,0)'); g.fillStyle = sh; g.fillRect(cx - ew, ey - eh, ew * 2, eh); g.restore();
      g.strokeStyle = 'rgba(70,34,24,0.55)'; g.lineWidth = 0.006; path(); g.stroke();                                         // thin rim all round, then a heavier upper lash line
      g.fillStyle = S.line; g.beginPath(); for (let i = 0; i <= N; i++) { const x = -Math.cos(i / N * PI); g.lineTo(cx + s * x * ew * 1.03, ey + top(x) + 0.003); } for (let i = N; i >= 0; i--) { const x = -Math.cos(i / N * PI), t = 0.017 * (0.45 + 0.55 * smooth(-1, 0.6, x)); g.lineTo(cx + s * x * ew * (1.03 + 0.05 * Math.max(0, x)), ey + top(x) - t * (1 - 0.5 * Math.abs(x) ** 6)); } g.closePath(); g.fill();
    }
    // brow: a thick slanted wedge, blunt inside, hooked down a little and pointed outside
    const up = (F.raise && s > 0 ? F.raise : 0), by = ey - 0.108 * S.eye * S.eh - 0.030 + (F.lift || 0) - up + (blink ? 0.008 : 0), a = F.tilt * (up ? -0.6 : 1), B = [[-1.30, 0.56], [-0.55, 1], [0.35, 0.96], [0.98, 0.62], [1.55, 0.08]].map(([x, w]) => { const X = x * 0.092, hook = Math.max(0, x - 0.35) ** 2 * 0.026; return [cx + s * X * Math.cos(a), by - X * Math.sin(a) + hook + (a < 0 ? -0.006 : 0), w * 0.030 * S.browW]; });
    const nx = s * Math.sin(a), ny = Math.cos(a), edge = (q, k) => B.map(([x, y, w]) => [x + nx * w * k, y + ny * w * k])[q], curve = (P) => { for (let i = 1; i < P.length - 1; i++) { const e = i === P.length - 2 ? P[i + 1] : [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; g.quadraticCurveTo(P[i][0], P[i][1], e[0], e[1]); } };
    g.fillStyle = g.strokeStyle = S.brow; g.lineWidth = 0.006; g.beginPath(); g.moveTo(...edge(0, 1)); curve([0, 1, 2, 3, 4].map((q) => edge(q, 1))); g.lineTo(...edge(4, -1)); curve([4, 3, 2, 1, 0].map((q) => edge(q, -1))); g.closePath(); g.fill(); g.stroke();
  }
  // mouth
  const my = 0.782, mw = 0.074; g.strokeStyle = S.mouth; g.fillStyle = S.mouth; g.lineWidth = 0.021; g.beginPath();
  const lips = () => { g.save(); g.globalAlpha = 0.20; g.fillStyle = '#8a3a2a'; g.beginPath(); g.ellipse(0.5, my + 0.030, mw * 0.7, 0.012, 0, 0, PI * 2); g.fill(); g.restore(); };
  switch (F.mouth) {
    case 'smile': g.moveTo(0.5 - mw * 1.25, my - 0.026); g.quadraticCurveTo(0.5, my + 0.012, 0.5 + mw * 1.25, my - 0.026); g.quadraticCurveTo(0.5 + mw * 0.8, my + 0.062, 0.5, my + 0.064); g.quadraticCurveTo(0.5 - mw * 0.8, my + 0.062, 0.5 - mw * 1.25, my - 0.026); g.fill(); g.lineWidth = 0.012; g.stroke(); g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(0.5 - mw * 1.1, my - 0.05, mw * 2.2, 0.054); g.fillStyle = '#d8685c'; g.beginPath(); g.ellipse(0.5, my + 0.066, mw * 0.6, 0.026, 0, 0, PI * 2); g.fill(); g.restore(); break;
    case 'o': g.ellipse(0.5, my + 0.008, mw * 0.56, 0.046, 0, 0, PI * 2); g.fill(); break;
    case 'gasp': g.moveTo(0.5 - mw, my + 0.030); g.quadraticCurveTo(0.5 - mw * 0.7, my - 0.030, 0.5, my - 0.026); g.quadraticCurveTo(0.5 + mw * 0.7, my - 0.030, 0.5 + mw, my + 0.030); g.quadraticCurveTo(0.5, my + 0.012, 0.5 - mw, my + 0.030); g.fill(); g.lineWidth = 0.012; g.stroke(); break;
    case 'sad': lips(); g.beginPath(); g.moveTo(0.5 - mw, my + 0.018); g.quadraticCurveTo(0.5, my - 0.026, 0.5 + mw, my + 0.018); g.stroke(); break;
    case 'angry': g.moveTo(0.5 - mw * 1.15, my + 0.020); g.quadraticCurveTo(0.5 - mw * 0.2, my - 0.030, 0.5 + mw * 1.15, my + 0.006); g.stroke(); g.lineWidth = 0.013; g.beginPath(); g.moveTo(0.5 - mw * 0.35, my + 0.046); g.lineTo(0.5 + mw * 0.45, my + 0.042); g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = 1; break;
    case 'firm': lips(); g.beginPath(); g.moveTo(0.5 - mw * 1.05, my + 0.010); g.quadraticCurveTo(0.5 - mw * 0.6, my - 0.003, 0.5, my - 0.003); g.quadraticCurveTo(0.5 + mw * 0.6, my - 0.003, 0.5 + mw * 1.05, my + 0.010); g.stroke(); break;
    case 'calm': g.moveTo(0.5 - mw * 0.90, my - 0.012); g.quadraticCurveTo(0.5, my + 0.040, 0.5 + mw * 0.90, my - 0.012); g.stroke(); break;                    // small closed smile
    case 'side': g.moveTo(0.5 - mw * 0.3, my + 0.006); g.quadraticCurveTo(0.5 + mw * 0.6, my - 0.008, 0.5 + mw * 1.2, my - 0.012); g.stroke(); break;
    case 'smirk': g.moveTo(0.5 - mw * 0.95, my + 0.004); g.quadraticCurveTo(0.5 + mw * 0.35, my + 0.026, 0.5 + mw * 1.25, my - 0.034); g.stroke(); g.lineWidth = 0.011; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0.5 + mw * 1.18, my - 0.050); g.quadraticCurveTo(0.5 + mw * 1.50, my - 0.036, 0.5 + mw * 1.42, my - 0.014); g.stroke(); g.globalAlpha = 1; break;
    case 'grit': { const w = mw * 1.15, h = 0.027; g.beginPath(); g.moveTo(0.5 - w, my - h * 0.55); g.quadraticCurveTo(0.5, my - h * 1.35, 0.5 + w, my - h * 0.55); g.lineTo(0.5 + w * 0.92, my + h); g.quadraticCurveTo(0.5, my + h * 0.62, 0.5 - w * 0.92, my + h); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(110,50,38,0.45)'; g.lineWidth = 0.006; g.beginPath(); for (const x of [-0.62, -0.2, 0.2, 0.62]) { g.moveTo(0.5 + x * w, my - 0.05); g.lineTo(0.5 + x * w * 0.97, my + 0.05); } g.stroke(); g.restore(); g.strokeStyle = S.mouth; g.lineWidth = 0.013; g.beginPath(); g.moveTo(0.5 - w, my - h * 0.55); g.quadraticCurveTo(0.5, my - h * 1.35, 0.5 + w, my - h * 0.55); g.lineTo(0.5 + w * 0.92, my + h); g.quadraticCurveTo(0.5, my + h * 0.62, 0.5 - w * 0.92, my + h); g.closePath(); g.stroke(); break; }
    default: lips(); g.beginPath(); g.moveTo(0.5 - mw, my); g.lineTo(0.5 + mw, my); g.stroke();
  } S.mark?.(g); g.restore();
}

// A face that can change: { canvas, texture, material, set(expr, blink), style(changes) }
export function createFace(style = {}, { size = 1024 } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const g = canvas.getContext('2d', { willReadFrequently: false }), texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, vertexColors: true }); material.name = 'face';
  // painted eyes, brows and mouth do not shine: in strong sun the reflection would wash them out
  material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight -= totalSpecular * (1.0 - smoothstep(0.10, 0.45, dot(diffuseColor.rgb, vec3(0.3333))));\n#include <opaque_fragment>'); };
  let S = { ...style }, cur = '', now = ['serious', false];
  const api = { canvas, texture, material, set(expr = 'serious', blink = false) { if (!FACES[expr]) expr = 'serious'; const k = expr + '|' + !!blink; if (k === cur) return; cur = k; now = [expr, !!blink]; drawFace(g, size, S, expr, !!blink); texture.needsUpdate = true; }, style(o) { S = { ...S, ...o }; cur = ''; api.set(...now); } }; return api;
}

// ---------------------------------------------------------------- head
// Rounded square head standing on y = 0.  Six material groups like a box (index 4 = the face), skin painted in, soft shadow under the hair and chin.
const HEADS = {};
export function headGeometry({ size = 1.5, r = 0.27, skin = 0xf2c6a0, hairShadow = 0.86, seg = 5 } = {}) {
  const id = [size, r, skin, hairShadow, seg].join(); if (HEADS[id]) return HEADS[id]; const g = new RoundedBoxGeometry(size, size, size, seg, r * size / 1.5), p = g.attributes.position.array, n = p.length / 3, c = new Float32Array(n * 3), S = new THREE.Color(skin), front = g.groups[4], nor = g.attributes.normal.array;
  for (let i = 0; i < n; i++) { const y = p[i * 3 + 1] / size, chin = 1 - 0.045 * smooth(-0.12, -0.5, y); p[i * 3] *= chin; p[i * 3 + 2] *= mix(1, chin, 0.6); const f = i >= front.start && i < front.start + front.count, k = mix(1, hairShadow, smooth(0.08, 0.42, y)) * mix(1, 0.80, smooth(-0.40, -0.52, y)) * (0.90 + 0.10 * clamp01(0.6 + nor[i * 3 + 2])) * mix(1, 0.6, smooth(-0.30, -0.90, nor[i * 3 + 1])); c[i * 3] = (f ? 1 : S.r) * k; c[i * 3 + 1] = (f ? 1 : S.g) * k; c[i * 3 + 2] = (f ? 1 : S.b) * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return (HEADS[id] = g);
}

// ---------------------------------------------------------------- hair
// The scalp: a boxy dome round the head (head size 1.5, standing on y = 0). a = compass angle (0 front, 90 deg = +x), f = angle down from the crown.
export const HC = V(0, 0.80, -0.03);
const POLE = V(1, 0, 0);
// scalpAt(d) = the same dome in the direction d (unit vector from HC)
export const scalpAt = (d, out = 0, { rx = 0.83, ry = 0.92, rz = 0.86, p = 2.7 } = {}) => HC.clone().addScaledVector(d, (Math.abs(d.x / rx) ** p + Math.abs(d.y / (d.y > 0 ? ry : 1.15)) ** p + Math.abs(d.z / rz) ** p) ** (-1 / p) + out);
export const scalp = (a, f, out = 0, { lean = -0.26, ...o } = {}) => scalpAt(V(Math.sin(f) * Math.sin(a), Math.cos(f), Math.sin(f) * Math.cos(a)).applyAxisAngle(POLE, lean), out, o);
// the dome is rounder than the head: hug() moves a point out until it clears the corners of the head by gap
export const hug = (q, gap = 0.03, h = 0.75, r = 0.26) => { const x = Math.max(0, Math.abs(q.x) - h + r), y = Math.max(0, Math.abs(q.y - 0.75) - h + r), z = Math.max(0, Math.abs(q.z) - h + r), l = Math.hypot(x, y, z), k = l > 1e-6 ? Math.max(0, gap - (l - r)) / l : 0; return q.set(q.x + Math.sign(q.x) * x * k, q.y + Math.sign(q.y - 0.75) * y * k, q.z + Math.sign(q.z) * z * k); };
export const hairOut = (p) => V(p.x, Math.max(0, p.y - 0.86) * 1.15, p.z + 0.03).normalize();
// cap under the locks; edge(a) = how far down it reaches at compass angle a (radians from the crown)
export function hairCap(color, edge, { out = 0.03, dark = 0.42, nj = 10, nk = 32, gap = 0.02 } = {}) { const P = []; for (let j = 0; j <= nj; j++) { const r = []; for (let k = 0; k <= nk; k++) { const a = -PI + k / nk * PI * 2; const q = hug(scalp(a, edge(a) * j / nj + 1e-4, out), gap); r.push([q.x, q.y, q.z]); } P.push(r); } const g = grid(P, { wrap: true, flip: true, color }); return tone(g, () => dark); }

// OHM's hair: snow-white with violet shade, many thin pointed locks in fluffy layers, every tip flicking out, a long loose fringe over the eyes.
// -> { back, front: [geometry...], fringe: [9 geometries] }   front = locks over the forehead (they cast no hard shadow on the face)
export function messyHair({ color = 0xbfbce8, hi = 0xe6e4fb, seed = 4242 } = {}) {
  const r = rng(seed), back = [], front = [], deg = PI / 180, J = (x) => (r() - 0.5) * 2 * x;
  const run = (a0, a1, f0, f1, o) => { const pts = []; for (let i = 0; i <= 5; i++) { const s = i / 5, a = mix(a0, a1, s ** 1.4), f = mix(f0, f1, s), out = mix(o.o0, o.o1, s) + (o.lift ?? 0.05) * Math.sin(PI * s) + (o.flick ?? 0.1) * s ** 2.7; const q = scalp(a, f, out, { lean: mix(-0.10, -0.26, smooth(0.5, 1.1, f)) }); q.y += (o.rise ?? 0) * s ** 3.4; pts.push(q); } return pts; };
  const add = (pts, o) => (pts[5].z > 0.42 && Math.abs(pts[5].x) < 0.95 ? front : back).push(lock(pts, { out: hairOut, color, hi, seed: 1 + r() * 9, n: 9, m: 6, grooves: 2, tip: 1.25, ...o }));
  back.push(hairCap(color, (a) => { const c = Math.cos(a); return c > 0.72 ? 1.02 : c > 0.25 ? mix(1.50, 1.02, smooth(0.25, 0.72, c)) : mix(1.50, 1.84, smooth(0.25, -0.85, c)); }, { dark: 0.62 }));
  // n locks round the head from compass angle a0 to a1 (degrees); every lock leans left or right of its neighbours
  const ring = (n, a0, a1, f0, f1, o) => { for (let i = 0; i < n; i++) { const a = (mix(a0, a1, n > 1 ? i / (n - 1) : 0) + J(4)) * deg, c = Math.cos(a), k = (i % 3) * 0.035, v = (x) => (typeof x === 'function' ? x(c) : x), side = (i % 2 ? 1 : -1); add(run(a, a + side * (o.lean ?? 0.2) + J(0.14), v(f0) + J(0.06), v(f1) + J(o.jf ?? 0.12), { o0: o.o0 + k, o1: o.o1 + k, flick: v(o.flick) + J(0.06), lift: o.lift, rise: v(o.rise ?? 0) + J(0.03) }), { w: o.w * (0.8 + r() * 0.45), h: o.h ?? 0.10, root: o.root ?? 0.72 }); } };
  // nape and sides, close to the head; short at the neck so the high collar stays free
  ring(30, 52, 308, 1.05, (c) => (c > 0.2 ? 1.84 : c > -0.35 ? 1.72 : 1.74), { o0: 0.04, o1: 0.05, flick: 0.12, lift: 0.06, lean: 0.10, w: 0.135, root: 0.62, jf: 0.09 });
  for (const s of [-1, 1]) for (const [a, f, w, u] of [[36, 1.66, 0.11, 0.04], [42, 1.90, 0.10, 0.06], [50, 1.98, 0.12, 0.08], [58, 1.80, 0.12, 0.13], [66, 1.92, 0.11, 0.12]]) add(run(s * a * deg, s * (a + 4) * deg, 0.80, f + J(0.05), { o0: 0.05, o1: 0.07, flick: u, lift: 0.06 }), { w, h: 0.09, root: 0.66 });
  // the fluffy outline: layer over layer, each one a little higher, with tips that turn up and out
  ring(26, 48, 312, 0.90, (c) => (c < -0.3 ? 1.56 : 1.62), { o0: 0.12, o1: 0.16, flick: 0.34, lift: 0.10, lean: 0.24, rise: 0.06, w: 0.155, root: 0.72 });
  ring(26, 42, 318, 0.66, 1.38, { o0: 0.20, o1: 0.24, flick: 0.42, lift: 0.12, lean: 0.30, rise: (c) => (c > 0.3 ? 0.05 : 0.12), w: 0.165, root: 0.78 });
  ring(24, 50, 310, 0.44, 1.12, { o0: 0.28, o1: 0.31, flick: 0.34, lift: 0.14, lean: 0.38, rise: 0.03, w: 0.170, root: 0.84 });
  // over the forehead: clumps that start at the crown, fan out to both sides and end free above the fringe, row over row
  for (const [n, f0, f1, o, u, w] of [[13, 0.34, 1.46, 0.13, 0.09, 0.15], [12, 0.24, 1.30, 0.20, 0.14, 0.16], [11, 0.14, 1.10, 0.28, 0.17, 0.165], [9, 0.06, 0.84, 0.35, 0.18, 0.165]]) for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, e = Math.abs(k), side = i % 2 ? 1 : -1; add(run(k * 52 * deg + J(0.08), (k * 76 + side * 13 * (1 - e * 0.5)) * deg + J(0.10), f0 + J(0.04), f1 + J(0.10) - 0.06 * e, { o0: o, o1: o, flick: u + (f1 > 1.2 ? 0.16 : -0.04) * e + J(0.04), lift: 0.10, rise: f1 > 1.2 ? 0.03 + 0.08 * e : 0 }), { w: w * (0.85 + r() * 0.35), h: 0.11, root: 0.86, n: 11, m: 8, grooves: 3, tip: 1.05 }); }
  ring(15, 60, 300, 0.20, 0.84, { o0: 0.36, o1: 0.36, flick: 0.24, lift: 0.17, lean: 0.52, rise: 0.02, w: 0.175, root: 0.88 });
  ring(12, 10, 340, 0.02, (c) => (c > 0.3 ? 0.80 : 0.70), { o0: 0.42, o1: 0.42, flick: 0.20, lift: 0.18, lean: 0.70, rise: 0.02, w: 0.185, root: 0.94 });
  // single tufts that break the outline
  for (const [a, f0, f1, u, w, up] of [[40, 0.05, 0.62, 0.20, 0.10, 0.03], [318, 0.05, 0.58, 0.20, 0.10, 0.04], [150, 0.06, 0.60, 0.20, 0.10, 0.04], [215, 0.05, 0.60, 0.20, 0.10, 0.03], [62, 0.6, 1.16, 0.36, 0.09, 0.08], [88, 0.8, 1.40, 0.38, 0.09, 0.04], [108, 0.7, 1.24, 0.35, 0.09, 0.10], [132, 0.9, 1.48, 0.35, 0.09, 0.05], [160, 0.7, 1.28, 0.32, 0.09, 0.10], [184, 0.9, 1.52, 0.32, 0.09, 0.05], [208, 0.7, 1.26, 0.33, 0.09, 0.10], [232, 0.9, 1.46, 0.36, 0.09, 0.05], [254, 0.7, 1.22, 0.35, 0.09, 0.10], [274, 0.8, 1.42, 0.38, 0.09, 0.04], [298, 0.6, 1.14, 0.36, 0.09, 0.08]]) add(run(a * deg, a * deg + 0.30, f0, f1, { o0: 0.34, o1: 0.38, flick: u, lift: 0.12, rise: up }), { w, h: 0.08, root: 0.88 });
  // fringe: nine bundles from the crown down to the eyes, sweeping both ways and crossing, every tip hooked: [root x, middle x, tip x, tip y, half width, forward, hook of the tip]
  const strand = ([x0, xm, x1, y1, w, fw, hk], i) => lock([V(x0 * 0.5, 1.76 + fw * 0.3, 0.10), V(mix(x0, xm, 0.25) * 0.95, 1.76 + fw * 0.2, 0.46), V(mix(x0, xm, 0.72), 1.53 + fw * 0.1, 0.82 + fw * 0.4), V(xm * 1.03, mix(1.50, y1, 0.48), 0.92 + fw * 0.4), V(mix(xm, x1, 0.72), mix(1.50, y1, 0.82), 0.87 + fw * 0.4), V(x1 + hk, y1, 0.84 + fw * 0.45)], { out: (p) => V(p.x * 0.6, Math.max(0, p.y - 1.25) * 1.7, 1).normalize(), w, h: 0.09, color, hi, root: 0.82, full: 0.30, grooves: 3, seed: i * 1.7 + 1, n: 14, m: 8, tip: 1.05 });
  const F = [
    [[-0.46, -0.84, -0.90, 0.42, 0.15, -0.06, -0.06], [-0.30, -0.74, -0.86, 0.72, 0.14, 0.04, -0.14], [-0.40, -0.72, -0.68, 0.56, 0.11, 0.00, 0.06]],
    [[-0.20, -0.56, -0.80, 0.90, 0.15, 0.12, -0.12], [-0.40, -0.60, -0.56, 0.78, 0.13, 0.06, 0.08], [0.02, -0.40, -0.66, 1.06, 0.12, 0.20, -0.10]],
    [[-0.28, -0.46, -0.40, 0.84, 0.13, 0.08, 0.10], [0.04, -0.28, -0.46, 0.90, 0.13, 0.17, -0.10]],
    [[-0.06, -0.24, -0.20, 0.70, 0.13, 0.06, 0.08], [0.10, -0.10, -0.24, 0.84, 0.12, 0.17, -0.08], [-0.20, -0.16, -0.02, 0.90, 0.11, 0.22, 0.10]],
    [[-0.10, -0.06, 0.02, 0.56, 0.12, 0.08, 0.07], [0.14, 0.08, -0.04, 0.70, 0.12, 0.14, -0.09]],
    [[0.00, 0.12, 0.20, 0.74, 0.13, 0.10, 0.08], [0.22, 0.24, 0.14, 0.86, 0.12, 0.18, -0.08], [-0.06, 0.20, 0.36, 0.98, 0.11, 0.23, 0.10]],
    [[0.10, 0.36, 0.48, 0.87, 0.14, 0.11, 0.10], [0.34, 0.44, 0.34, 0.84, 0.12, 0.06, -0.08]],
    [[0.10, 0.52, 0.74, 0.94, 0.14, 0.15, 0.14], [0.36, 0.62, 0.62, 0.74, 0.14, 0.06, -0.06], [0.24, 0.66, 0.84, 0.78, 0.13, 0.08, 0.12]],
    [[0.46, 0.84, 0.90, 0.44, 0.15, -0.06, 0.06], [0.42, 0.74, 0.72, 0.54, 0.12, 0.00, -0.06]]];
  const fluff = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - HC.y; p.setXYZ(i, p.getX(i) * k, HC.y + y * (y > 0 ? 1.20 : 1), HC.z + (p.getZ(i) - HC.z) * k); } }; back.forEach((g, i) => fluff(g, i ? 0.99 : 1.02)); front.forEach((g) => fluff(g, 1.01));      // round and tall like the reference: 1.8 x the head wide
  let q = 0; return { back, front, fringe: F.map((b) => merge(b.map((s) => strand(s, q++)))) };
}

// Ohm's own hair in another colour, for a character built from him (his older self, a double): hair = the hair group of createOhm(). Returns its material.
const DYED = {};
export function dyeHair(hair, { color, hi = 0xffffff, mat = material('hair') }) { const id = color + '|' + hi, L = DYED[id] || (DYED[id] = ((h) => [merge(h.back), merge(h.front), ...h.fringe])(messyHair({ color, hi }))); hair.children.forEach((m, i) => { m.geometry = L[i]; m.material = mat; }); return mat; }
// RED's hair: spikes that rise from the headband and sweep back, every tip dipped in colour.
export function spikyHair({ color = 0xe4e6ec, hi = 0xffffff, tip = 0xd0222a, seed = 777 } = {}) {
  const r = rng(seed), L = [], deg = PI / 180, J = (x) => (r() - 0.5) * 2 * x, n = 11, m = 8;
  const spike = (a, f, len, w, { up = 1, back = 0.5, out = 0.4, hook = 0.16, dip = 0.70 } = {}) => {
    const p = scalp(a * deg, f, -0.05), o = hairOut(p), d = V(o.x * out + J(0.06), up, o.z * out - back).normalize(), q = (s, k, h = 0) => p.clone().addScaledVector(o, k).addScaledVector(d, len * s).add(V(0, h * 0.6, -h));
    const g = lock([p, q(0.30, 0.07), q(0.66, 0.09, hook * 0.25), q(1, 0.03, hook)], { out: () => o, w, h: w * 0.95, n, m, grooves: 2, color, hi, root: 0.74, full: 0.30, start: 0.80, tip: 1.30, seed: 1 + r() * 9 });
    const bite = 0.05 * Math.sin(r() * 6); L.push(wash(g, tip, (x, y, z, nx, ny, nz, i) => smooth(dip - 0.03, dip + 0.05, Math.floor(i / (m + 4)) / n + bite * ((i % (m + 4)) / m - 0.5)))); };
  L.push(hairCap(color, (a) => { const c = Math.cos(a); return c > 0.2 ? mix(1.12, 1.24, smooth(0.2, 0.8, c)) : mix(1.12, 2.05, smooth(0.2, -0.7, c)); }, { out: 0.095, dark: 0.70 }));
  // a fan of thick spikes: short along the hairline, longest on the crown, sweeping back behind the ears
  for (const [a, l, w] of [[-50, 0.66, 0.25], [-28, 0.88, 0.29], [-6, 0.72, 0.27], [16, 0.98, 0.31], [40, 0.70, 0.26]]) spike(a + J(3), 1.04, l, w, { up: 0.95, back: 0.20, out: 0.80, hook: 0.20 });
  for (const [a, l, w] of [[-70, 0.92, 0.29], [-42, 1.12, 0.33], [-14, 1.28, 0.34], [18, 1.08, 0.32], [46, 1.24, 0.33], [74, 0.90, 0.29]]) spike(a + J(4), 0.62, l, w, { up: 0.90, back: 0.42, out: 0.85, hook: 0.24 });
  for (const [a, l, w] of [[0, 1.22, 0.33], [72, 1.06, 0.31], [144, 1.20, 0.33], [216, 1.12, 0.32], [288, 1.10, 0.31]]) spike(a + J(6), 0.24, l, w, { up: 0.95, back: 0.66, out: 0.70, hook: 0.26 });
  for (const s of [-1, 1]) for (const [a, f, l, w, u] of [[80, 1.00, 0.74, 0.25, 0.42], [103, 0.92, 0.92, 0.28, 0.46], [124, 1.04, 0.78, 0.26, 0.28]]) spike(s * a + J(3), f, l, w, { up: u, back: 0.62, out: 0.85, hook: 0.12 });
  for (const [a, f, l, u] of [[148, 0.72, 1.02, 0.62], [172, 0.62, 1.10, 0.66], [198, 0.72, 1.02, 0.60], [152, 1.08, 0.80, 0.24], [180, 1.02, 0.88, 0.30], [208, 1.08, 0.80, 0.24], [228, 0.80, 0.90, 0.50], [132, 0.70, 0.90, 0.56]]) spike(a + J(4), f, l, 0.30, { up: u, back: 0.80, out: 0.45, hook: 0.10 });
  // short hair under the headband: beside the ears and down the neck, no coloured tips
  for (let i = 0; i < 15; i++) { const a = (78 + i * 14.6 + J(3)) * deg, b = Math.cos(a), f1 = (b > -0.3 ? 1.66 : 2.10) + J(0.07), pts = []; for (let k = 0; k <= 4; k++) { const s = k / 4; pts.push(scalp(a + J(0.02), mix(1.08, f1, s), 0.02 + 0.05 * Math.sin(PI * s) + 0.10 * s ** 4)); } L.push(lock(pts, { out: hairOut, color, hi, w: 0.19 + r() * 0.04, h: 0.11, n: 7, m: 7, grooves: 2, root: 0.45, seed: 1 + r() * 9 })); }
  return merge(L);
}

// ---------------------------------------------------------------- clothes: one cut for every main character (left side; mirror() it for the right)
export const LOOK = { dark: { edge: 0.95, crease: 0.55, L: 0.10 }, light: { edge: 0.04, crease: 0.55, L: 0.11 } };       // how the painted shading reads on dark and on light cloth
const ring = (y, w, d, r = 0.20, x = 0.045, z = 0) => ({ y, w, d, r, x, z });
// slice(piece, y0, y1): the same surface again between two heights, `lift` further out: stripes, bands and trims that follow every fold
export function cloth(rings, { cs = 5, ss = 8, disp, color, look, capColor = null, caps = [true, true], capN = 2 }) { const g = loft(rings, { cs, ss, disp, color, capColor, caps, capN }); if (look) shade(g, look); g.userData.slice = (y0, y1, { lift = 0.014, n = 5, color: c = 0xffffff, edge = 0.012, look: l = null } = {}) => { const up = rings[rings.length - 1].y > rings[0].y, at = (y) => { let i = 0; while (i < rings.length - 2 && (up ? rings[i + 1].y < y : rings[i + 1].y > y)) i++; const a = rings[i], b = rings[i + 1], t = clamp01((y - a.y) / ((b.y - a.y) || 1)), o = {}; for (const k in a) o[k] = mix(a[k] ?? 0, b[k] ?? 0, t); o.y = y; return o; }, q = []; for (let i = 0; i <= n; i++) q.push(at(mix(y0, y1, i / n))); const f = (i) => (i === 0 || i === n ? -edge : lift), s = loft(q, { cs, ss, color: c, caps: [false, false], disp: (e) => (disp ? disp(e) : 0) + f(e.j) }); if (l) shade(s, l); return s; }; return g; }
export const sleeveTop = ({ color, look = LOOK.dark }) => cloth(bevel(splineRings([ring(0.01, 0.98, 1.02, 0.22), ring(-0.22, 1.04, 1.07), ring(-0.55, 1.03, 1.06), ring(-0.80, 1.05, 1.07), ring(-0.97, 1.01, 1.03)], 20), { start: 0.13, end: 0.09, n: 4 }), { color, look, disp: both(lumps(0.012, 1, 1), folds([{ a: [-0.20, -0.56], b: [0.20, -0.36], w: 0.10, h: 0.045 }, { a: [-0.24, -0.84], b: [0.26, -0.62], w: 0.11, h: 0.055 }, { a: [0.30, -0.42], b: [0.62, -0.60], w: 0.10, h: 0.045 }, { a: [0.24, -0.90], b: [0.62, -0.80], w: 0.09, h: 0.045 }, { a: [-0.30, -0.18], b: [-0.12, -0.40], w: 0.09, h: 0.030 }])) });
export const sleeveEnd = ({ color, look = LOOK.dark }) => cloth(bevel(splineRings([ring(0.02, 0.99, 1.01), ring(-0.18, 1.05, 1.08), ring(-0.38, 1.07, 1.10), ring(-0.53, 1.00, 1.03)], 16), { start: 0.07, end: 0.03, n: 3 }), { color, look, disp: both(lumps(0.012, 1, 4), folds([{ a: [-0.30, -0.16], b: [0.18, -0.06], w: 0.08, h: 0.042 }, { a: [-0.12, -0.36], b: [0.34, -0.22], w: 0.09, h: 0.050 }, { a: [0.16, -0.46], b: [0.66, -0.34], w: 0.085, h: 0.046 }, { a: [-0.46, -0.30], b: [-0.08, -0.45], w: 0.08, h: 0.042 }])) });
export const elbowFill = (color) => joint(0.475, 0.94, { color }).translate(0.045, -0.95, 0);
// the top of the thigh is narrower than the seat, so the belt and the shirt stay in front of it when the leg swings
export const trouserTop = ({ color, look = LOOK.dark }) => cloth(bevel(splineRings([ring(0.06, 0.80, 0.78, 0.2, -0.02, -0.02), ring(-0.14, 0.89, 0.93, 0.2, 0.0), ring(-0.31, 0.955, 1.005, 0.2, 0.012), ring(-0.70, 1.00, 1.06, 0.2, 0.025), ring(-1.04, 0.99, 1.04, 0.2, 0.03)], 22), { start: 0.08, end: 0.08, n: 3 }), { color, look, disp: both(lumps(0.014, 1, 6), folds([{ a: [-0.24, -0.36], b: [0.08, -0.50], w: 0.10, h: 0.038 }, { a: [-0.26, -0.98], b: [0.12, -0.84], w: 0.10, h: 0.048 }, { a: [0.05, -1.00], b: [0.40, -0.90], w: 0.09, h: 0.040 }, { a: [0.40, -0.30], b: [0.70, -0.46], w: 0.10, h: 0.036 }])) });
// wide: cargo hem over the shoe; slim: gathered above an ankle cuff (joggers)
export const trouserEnd = ({ color, look = LOOK.dark, slim = false }) => cloth(bevel(splineRings(slim ? [ring(0.02, 0.98, 1.03, 0.2, 0.03), ring(-0.22, 1.01, 1.07, 0.2, 0.03), ring(-0.52, 1.03, 1.08, 0.2, 0.035), ring(-0.70, 0.99, 1.03, 0.2, 0.04), ring(-0.80, 0.88, 0.92, 0.2, 0.045)] : [ring(0.02, 0.98, 1.03, 0.2, 0.03), ring(-0.22, 1.01, 1.07, 0.2, 0.03), ring(-0.55, 1.06, 1.13, 0.21, 0.045, 0.02), ring(-0.80, 1.11, 1.20, 0.22, 0.060, 0.03), ring(-0.90, 1.12, 1.22, 0.22, 0.062, 0.035)], 20), { start: 0.08, end: 0.03, n: 3 }), { color, look, capColor: slim ? null : 0x0c0c0e, disp: both(lumps(0.014, 1, 8), folds([{ a: [-0.22, -0.14], b: [0.20, -0.24], w: 0.09, h: 0.044 }, { a: [-0.10, -0.46], b: [0.30, -0.34], w: 0.10, h: 0.044 }, { a: [-0.34, -0.62], b: [0.12, -0.72], w: 0.095, h: 0.055 }, { a: [0.02, -0.60], b: [0.46, -0.72], w: 0.095, h: 0.050 }, { a: [0.44, -0.36], b: [0.80, -0.50], w: 0.10, h: 0.045 }])) });
export const legFill = (color) => [joint(0.475, 0.90, { color }).translate(0.03, -1.08, 0)];
// the round underside of both hips: part of the hips, and flat on top, so it never shows through the shirt when the chest turns
export const hipFill = (color) => [1, -1].map((s) => { const g = joint(0.46, 0.86, { color }), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > -0.17) p.setXYZ(i, p.getX(i), -0.17, p.getZ(i) * 0.92); return g.translate(s * 0.5, 0.05, 0); });
export const trouserSeat = ({ color, look = LOOK.dark }) => cloth(bevel([ring(-0.24, 1.90, 1.02, 0.22, 0), ring(-0.13, 1.95, 1.05, 0.22, 0), ring(-0.115, 1.72, 0.92, 0.30, 0), ring(-0.02, 1.46, 0.78, 0.34, 0), ring(0.08, 1.36, 0.74, 0.34, 0)], { start: 0.12, end: 0, n: 3 }), { cs: 4, color, look });   // above the belt it steps back, so it stays inside the shirt when the chest turns
// the end of a sleeve: rings to put after the last ring of a cuff. The cloth folds inward like a soft roll and closes round the wrist (opening = its size there).
export const wristEnd = (R, { open = [0.56, 0.66], up = 0.15 } = {}) => [[0.30, -0.012], [0.62, 0], [0.90, 0.045], [1, up]].map(([k, y]) => ({ ...R, y: R.y + y, w: mix(R.w, open[0], k), d: mix(R.d, open[1], k), r: mix(R.r ?? 0.2, 0.24, k) }));
export const wristShade = (g, w, d, x0 = 0.045) => tone(g, (x, y, z) => mix(0.42, 1, smooth(0.60, 0.92, Math.max(Math.abs(x - x0) * 2 / w, Math.abs(z) * 2 / d))));
// knitted band (cuff, hem, collar): every second column is painted darker, so it reads as ribbing
export function knit(rings, { cs = 5, ss = 12, color = 0xffffff, dark = 0.66, start = 0.035, end = 0.035, capColor = null, disp = null, open = false } = {}) { const B = bevel(rings, { start, end, n: 2 }), last = rings[rings.length - 1], g = loft(open ? [...B, ...wristEnd(B[B.length - 1])] : B, { cs, ss, color, capColor, disp }), R = g.userData.rows, c = R[0].length, n = R.length * c; tone(g, (x, y, z, nx, ny, nz, i) => (i < n && (i % c) % 2 ? dark : 1)); return open ? wristShade(g, last.w, last.d) : g; }
// a picture or badge that follows a piece's surface (uv 0..1): u0, y0 = its middle, w x h = its size
export function decal(g, u0, y0, w, h, { lift = 0.014, nu = 8, nv = 8, per = 5.6 } = {}) { const P = []; for (let j = 0; j <= nv; j++) { const r = []; for (let i = 0; i <= nu; i++) { const s = onSurface(g, u0 + (i / nu - 0.5) * w / per, y0 + (j / nv - 0.5) * h, lift); r.push([s.p.x, s.p.y, s.p.z]); } P.push(r); } return grid(P); }

// ---------------------------------------------------------------- hands
// A hand hanging from the wrist (y = 0, down = -y). side = +1: left hand (palm towards -x), -1: right hand. As it is: a relaxed fist.
// open 0..1 stretches and spreads the fingers, point 0..1 stretches only the index finger.
const FISTS = {};
export function fist({ skin = 0xf2c6a0, side = 1, turn = 0.42, size = 1.14, open = 0, point = 0 } = {}) {
  const id = [skin, turn, size, open, point].join(); if (!FISTS[id]) {
    const L = [], bone = (a, b, w, t, r, o = {}) => { const d = b.clone().sub(a); return aim(rbox(w, d.length() + (o.over ?? 0.10), t, r, { seg: 2, color: skin }), a.clone().add(b).multiplyScalar(0.5), d, new THREE.Vector3().crossVectors(d, V(0, 0, 1))); };
    // palm / back of the hand
    const palm = rbox(mix(0.36, 0.29, open), 0.52, 0.70, 0.13, { seg: 3, color: skin }); put(palm, 0.10, -0.17, 0); L.push(palm); L.push(put(rbox(0.42, 0.34, 0.50, 0.14, { seg: 2, color: skin }), 0.07, 0.10, 0));
    // four fingers: knuckle -> first joint -> second joint -> tip, curled towards the palm (-x) or stretched (e = 1)
    [[0.262, 0.172, 1.00], [0.088, 0.180, 1.07], [-0.088, 0.174, 1.02], [-0.254, 0.156, 0.88]].forEach(([z, w, l], i) => { const e = Math.max(open, i === 0 ? point : 0), fan = open * [0.20, 0.06, -0.08, -0.24][i], k = V(mix(0.165, 0.095, e), mix(-0.355, -0.385, e) + (i === 3 ? 0.03 : 0), z), a1 = mix(0.80 + i * 0.05, 0.06 + i * 0.03, e), a2 = a1 + mix(1.42, 0.14, e), a3 = a2 + mix(1.0, 0.16, e), D = (a) => V(-Math.sin(a) * Math.cos(fan), -Math.cos(a) * Math.cos(fan), Math.sin(fan)), p1 = k.clone().addScaledVector(D(a1), mix(0.205, 0.235, e) * l), p2 = p1.clone().addScaledVector(D(a2), mix(0.175, 0.19, e) * l), p3 = p2.clone().addScaledVector(D(a3), mix(0.11, 0.12, e) * l); for (const [a, b, t] of [[k, p1, 0.20], [p1, p2, 0.185], [p2, p3, 0.165]]) { const g = bone(a, b, w, t, 0.068, { over: 0.115 }); tone(g, (x, y, zz, nx, ny, nz) => 1 - mix(0.42, 0.24, e) * smooth(0.35, 0.95, i === 0 && nz > 0 ? 0 : i === 3 && nz < 0 ? 0 : Math.abs(nz))); L.push(g); } });
    // the thumb lies along the front of the fist, or stands off to the side
    const T = (a, b) => V(...a).lerp(V(...b), open), t0 = T([0.0, -0.06, 0.30], [0.03, -0.05, 0.29]), t1 = T([-0.10, -0.235, 0.385], [0.0, -0.215, 0.47]), t2 = T([-0.095, -0.40, 0.375], [-0.03, -0.365, 0.57]); L.push(bone(t0, t1, 0.19, 0.20, 0.08, { over: 0.13 }), bone(t1, t2, 0.175, 0.18, 0.075, { over: 0.11 }));
    const g = merge(L); shade(g, { edge: 0.10, crease: 0.5, L: 0.07 }); tone(g, (x, y, z, nx, ny) => mix(0.62, 1, smooth(0.10, -0.12, y)) * (nx < -0.4 && y > -0.42 && x > -0.1 ? mix(0.72, 0.97, open) : 1) * (ny < -0.6 ? 0.88 : 1)); put(g, 0, 0, 0, 0, turn * (1 - open), 0, size); FISTS[id] = { 1: g, [-1]: mirror(g) };
  } return FISTS[id][side];
}
// Lets the hands follow the pose: openR / openL: [0..1, twist, bend] opens the hand, pointR / pointL: the same with the index finger only.
// twist turns the palm to the front, bend lifts the fingers back at the wrist. A hand that holds something stays closed.
export function poseHands(hands, skin) {
  const wrist = tone(put(rbox(0.54, 0.40, 0.62, 0.17, { seg: 3, color: skin }), 0, 0.185, 0), (x, y) => mix(0.62, 0.95, smooth(0.14, -0.02, y))), made = {};                          // fills the sleeve when the hand turns and bends
  const H = Object.entries(hands).map(([k, g]) => { const mesh = g.children[0], w = new THREE.Mesh(wrist, mesh.material); w.position.x = (k === 'L' ? 1 : -1) * 0.045; w.receiveShadow = true; w.visible = false; g.add(w); return { k, g, s: k === 'L' ? 1 : -1, n: g.children.length, mesh, w, rest: mesh.geometry }; });
  const shape = (s, kind, q) => made[kind + q + s] || (made[kind + q + s] = fist({ skin, side: s, [kind]: q }).clone().translate(s * 0.045, 0, 0));
  return (pose) => { for (const h of H) { const kind = h.g.children.length > h.n ? null : pose['open' + h.k]?.[0] > 0 ? 'open' : pose['point' + h.k]?.[0] > 0 ? 'point' : null, v = kind ? pose[kind + h.k] : [0, 0, 0], q = Math.round(Math.min(1, v[0]) * 4) / 4; h.mesh.geometry = q ? shape(h.s, kind, q) : h.rest; h.w.visible = q > 0; h.mesh.rotation.set(v[2] || 0, h.s * (v[1] || 0), 0); } };
}

// ---------------------------------------------------------------- sneakers
// Chunky high-top. Ankle at the origin, sole bottom at y = -0.44, toes towards +z.
export function sneaker({ upper = 0x222226, sole = 0xeeeef2, toe = 0xe9e9ee, lace = 0xf4f4f8, trim = 0x8c8c96, panel = null, split = false } = {}) {
  const c = [], rub = [], foot = ({ z }) => (z < -0.1 ? -0.03 * smooth(-0.1, -0.6, z) : 0.02 * Math.sin(clamp01((z + 0.1) / 0.9) * PI));
  const S = (y, w, d, z = 0.13, r = 0.34) => ({ y, w, d, z, r }), sl = loft(bevel([S(-0.40, 1.00, 1.38), S(-0.335, 1.015, 1.40), S(-0.322, 0.985, 1.365), S(-0.305, 0.985, 1.365), S(-0.292, 1.01, 1.395), S(-0.245, 1.0, 1.385)], { start: 0.04, end: 0.035, n: 2 }), { cs: 6, ss: 6, disp: foot, color: sole }); tone(sl, (x, y, z, nx, ny) => (y < -0.30 && y > -0.33 ? 0.55 : 1) * (ny < -0.5 ? 0.5 : 1) * mix(0.82, 1, smooth(-0.44, -0.36, y))); if (!split) rub.push(sl);
  const up = loft(bevel([S(-0.24, 0.92, 1.26, 0.11, 0.34), S(-0.14, 0.92, 1.18, 0.075, 0.33), S(-0.03, 0.89, 1.00, 0.0, 0.30), S(0.07, 0.86, 0.88, -0.055, 0.27), S(0.18, 0.86, 0.84, -0.07, 0.26)], { start: 0.02, end: 0.03, n: 2 }), { cs: 5, ss: 6, disp: foot, color: upper }); shade(up, { edge: 0.5, crease: 0.4, L: 0.12 }); c.push(up);
  // toe cap: the front of the upper again, a little bigger; tongue, laces, heel tab, side panel
  const front = ({ k, cols }) => Math.abs(k / (cols - 1) - 0.5) < 0.215, tc = loft([S(-0.25, 0.92, 1.26, 0.11, 0.34), S(-0.19, 0.92, 1.22, 0.095, 0.335), S(-0.13, 0.92, 1.165, 0.07, 0.33), S(-0.085, 0.91, 1.09, 0.035, 0.32), S(-0.078, 0.84, 0.98, 0.0, 0.31)], { cs: 7, ss: 7, disp: (q) => foot(q) + (front(q) ? 0.034 : -0.05), caps: [false, false], color: toe }); tone(tc, (x, y) => mix(0.80, 1, smooth(-0.25, -0.17, y))); rub.push(tc);
  const at = (k) => [mix(0.595, 0.385, k), mix(-0.060, 0.170, k)];                                            // the front slope of the upper: k = 0 at the toe cap, 1 at the ankle
  c.push(put(rbox(0.40, 0.44, 0.10, 0.04, { color: trim }), 0, 0.075, 0.435, -0.70));
  for (let i = 0; i < 4; i++) { const [z, y] = at(0.10 + i * 0.27); rub.push(put(rbox(0.60 - i * 0.02, 0.064, 0.06, 0.026, { color: lace }), 0, y + 0.014, z + 0.012, -0.70, 0, (i % 2 ? 1 : -1) * 0.05)); }
  rub.push(put(rbox(0.26, 0.30, 0.05, 0.022, { color: trim }), 0, -0.05, -0.505, 0.03));
  if (panel !== null) for (const s of [-1, 1]) c.push(put(rbox(0.04, 0.16, 0.52, 0.018, { color: panel }), s * 0.462, -0.12, 0.02, 0.18));
  return { cloth: merge(c), rubber: merge(rub), ...(split ? { sole: sl } : {}) };
}
