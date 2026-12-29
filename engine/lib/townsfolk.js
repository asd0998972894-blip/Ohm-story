// Townsfolk: blocky background people for crowd scenes in the Toon World style, sculpted with the same tools as the main cast (lib/sculpt.js).
// They never look like Ohm (smaller softer eyes, rosy cheeks, slimmer bodies, bright winter clothes) and use the same joint names, so POSES / walk / idle work on them.
// detail: true = a lead character seen close up (finer shapes); without it a person stays light enough for a crowd (about 7,000 triangles).
//   const p = createPerson({ seed: 7 });  scene.add(p.root);  p.setPose(...);  p.setExpression('cheer');
//   createPerson({ seed: 3, kid: true, hat: 'party', hair: 'pigtails', top: 'dress' })
// p.drain.value = world height below which the person has turned grey (used when their time is stolen; -99 = normal colours).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';
import { V, mix, smooth, clamp01, loft, bevel, splineRings, folds, lumps, both, sweep, circle, bar, patch, lock, rbox, chip, tube, put, paint, tone, shade, merge, mirror } from './sculpt.js';
import { headGeometry, hairCap, hairOut, scalp, scalpAt, hug, HC, cloth } from './bodykit.js';

const SKINS = [0xf3c9a4, 0xe2ab80, 0xc98c60, 0xffdcc0, 0xa56a44, 0xeebb92];
const HAIRS = [0x2b1a14, 0x5a3420, 0x8a5428, 0xc88a3a, 0x1c1c24, 0xa83c22, 0xd8d4d0];
const TOPS = [0xe0453a, 0x2f8fd0, 0xf0b02e, 0x3fae6a, 0x9a5fd0, 0xf27fa6, 0x20a5a0, 0xf07a30, 0xf2efe6, 0x4a5ad0];
const BOTTOMS = [0x3a4668, 0x5a4636, 0x30303c, 0x6a4a6a, 0x2f5a58, 0x7a6a52];
const ACCENTS = [0xfff0d0, 0xff5a4a, 0xffd23e, 0x5ad0c0, 0xff9ac0, 0xffffff, 0x7ab8ff];
const SHOES = [0x4a2e20, 0x2a2a34, 0x8a3a30, 0xe8e4da];
export const PERSON_EXPRESSIONS = ['smile', 'cheer', 'wow', 'neutral', 'sad', 'laugh', 'puzzled', 'sleepy'];

// ---- faces: one atlas, transparent so the skin colour shows through ----
// Same drawing language as the main cast (tall white eyes, big dark pupils, one highlight), but smaller and softer, with rosy cheeks.
let faceTex = null;
function atlas() {
  if (faceTex) return faceTex;
  const C = 512, c = document.createElement('canvas'); c.width = C * 4; c.height = C * 4; const g = c.getContext('2d'), PI = Math.PI;
  for (let lash = 0; lash < 2; lash++) PERSON_EXPRESSIONS.forEach((e, i) => {
    g.save(); g.translate((i % 4) * C, (Math.floor(i / 4) + lash * 2) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); g.scale(C, C); g.lineCap = g.lineJoin = 'round';
    const ink = '#22130f', dx = 0.215, ey = 0.515, arc = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - h * 2, x + w, y); g.stroke(); };
    for (const s of [-1, 1]) {
      const x = 0.5 + s * dx, ch = g.createRadialGradient(x + s * 0.06, ey + 0.165, 0.01, x + s * 0.06, ey + 0.165, 0.105); ch.addColorStop(0, 'rgba(255,96,80,0.34)'); ch.addColorStop(1, 'rgba(255,96,80,0)'); g.fillStyle = ch; g.fillRect(x - 0.15, ey + 0.05, 0.33, 0.23);
      g.strokeStyle = ink; g.fillStyle = ink;
      if (e === 'cheer' || e === 'laugh') { g.lineWidth = 0.036; arc(x, ey + 0.035, 0.074, 0.062); }                                                                // happy closed eyes
      else if (e === 'sleepy') { g.lineWidth = 0.034; arc(x, ey, 0.074, -0.040); if (lash) { g.lineWidth = 0.016; for (const q of [0.2, 0.75]) { g.beginPath(); g.moveTo(x + s * q * 0.074, ey + 0.030 * (1 - q * q)); g.lineTo(x + s * (q * 0.074 + 0.026), ey + 0.034 * (1 - q * q) + 0.030); g.stroke(); } } }
      else {
        const wow = e === 'wow', ew = wow ? 0.088 : 0.079, eh = wow ? 0.122 : 0.103, k = wow ? 0.66 : 1, lx = e === 'puzzled' ? 0.018 : -s * 0.008, ly = e === 'sad' ? 0.016 : e === 'puzzled' ? -0.014 : 0.004;
        g.save(); g.beginPath(); g.ellipse(x, ey, ew, eh, 0, 0, PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.clip(); const ig = g.createLinearGradient(0, ey - eh, 0, ey + eh); ig.addColorStop(0.45, '#23120c'); ig.addColorStop(1, '#6a3a22'); g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, ey + ly, ew * 0.72 * k, eh * 0.80 * k, 0, 0, PI * 2); g.fill(); g.fillStyle = '#120806'; g.beginPath(); g.ellipse(x + lx, ey + ly - 0.008, ew * 0.46 * k, eh * 0.55 * k, 0, 0, PI * 2); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + lx - ew * 0.26 * k, ey + ly - eh * 0.34 * k, ew * 0.22, eh * 0.19, 0, 0, PI * 2); g.fill(); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x + lx + ew * 0.26 * k, ey + ly + eh * 0.40 * k, ew * 0.11, eh * 0.09, 0, 0, PI * 2); g.fill(); g.globalAlpha = 1; g.restore();
        if (e === 'sad') { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(x - s * 0.12, ey - 0.16); g.lineTo(x + s * 0.13, ey - 0.16); g.lineTo(x + s * 0.13, ey - 0.030); g.lineTo(x - s * 0.12, ey - 0.098); g.fill(); g.restore(); g.lineWidth = 0.020; g.beginPath(); g.moveTo(x - s * 0.040, ey - 0.080); g.lineTo(x + s * 0.080, ey - 0.046); g.stroke(); }
        else { g.lineWidth = lash ? 0.026 : 0.018; g.beginPath(); g.ellipse(x, ey + 0.002, ew * 1.01, eh * 1.01, 0, PI * 1.12, PI * 1.88); g.stroke(); }
        if (lash) { g.lineWidth = 0.015; for (const [q, l] of [[1.80, 0.040], [1.90, 0.036]]) { const px = Math.cos(PI * q) * ew * s, py = Math.sin(PI * q) * eh; g.beginPath(); g.moveTo(x + px, ey + py); g.lineTo(x + px + s * l, ey + py - l * 0.62); g.stroke(); } }
      }
      const by = ey - (e === 'wow' ? 0.225 : e === 'cheer' || e === 'laugh' ? 0.150 : 0.172), t = { sad: -0.040, puzzled: s > 0 ? -0.045 : 0.022, wow: -0.012, cheer: -0.012, neutral: 0.006 }[e] ?? 0; g.lineWidth = lash ? 0.024 : 0.034; g.strokeStyle = 'rgba(44,24,18,0.92)'; g.beginPath(); g.moveTo(x - s * 0.070, by + t); g.quadraticCurveTo(x + s * 0.02, by - 0.024 - t * 0.2, x + s * 0.084, by - t * 0.5 + 0.010); g.stroke();
    }
    const my = 0.735; g.strokeStyle = '#6a2a22'; g.fillStyle = '#6e221e'; g.lineWidth = 0.024; g.beginPath();
    if (e === 'smile') { g.moveTo(0.425, my - 0.014); g.quadraticCurveTo(0.5, my + 0.050, 0.575, my - 0.014); g.stroke(); }
    else if (e === 'cheer' || e === 'laugh') { const w = e === 'cheer' ? 0.125 : 0.105; g.moveTo(0.5 - w, my - 0.040); g.quadraticCurveTo(0.5, my - 0.014, 0.5 + w, my - 0.040); g.quadraticCurveTo(0.5 + w * 0.82, my + 0.095, 0.5, my + 0.098); g.quadraticCurveTo(0.5 - w * 0.82, my + 0.095, 0.5 - w, my - 0.040); g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(0.3, my - 0.06, 0.4, 0.056); g.fillStyle = '#e8776c'; g.beginPath(); g.ellipse(0.5, my + 0.098, w * 0.62, 0.040, 0, 0, PI * 2); g.fill(); g.restore(); }
    else if (e === 'wow') { g.ellipse(0.5, my + 0.018, 0.044, 0.060, 0, 0, PI * 2); g.fill(); }
    else if (e === 'sad') { g.moveTo(0.440, my + 0.022); g.quadraticCurveTo(0.5, my - 0.034, 0.560, my + 0.022); g.stroke(); }
    else if (e === 'puzzled') { g.moveTo(0.430, my + 0.010); g.quadraticCurveTo(0.465, my - 0.030, 0.502, my + 0.004); g.quadraticCurveTo(0.540, my + 0.036, 0.575, my - 0.006); g.stroke(); }
    else { g.moveTo(0.448, my); g.lineTo(0.552, my); g.stroke(); }
    g.restore();
  });
  faceTex = new THREE.CanvasTexture(c); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 4;
  return faceTex;
}
const faceGeo = {};
function faceGeometry(expr, lash, size) {
  const i = Math.max(0, PERSON_EXPRESSIONS.indexOf(expr)), k = `${i}|${lash}|${size}`;
  if (faceGeo[k]) return faceGeo[k];
  const g = new THREE.PlaneGeometry(size, size), uv = g.attributes.uv, cx = i % 4, cy = Math.floor(i / 4) + (lash ? 2 : 0);
  for (let v = 0; v < 4; v++) uv.setXY(v, (cx + uv.getX(v)) / 4, 1 - (cy + 1 - uv.getY(v)) / 4);
  return (faceGeo[k] = g);
}

// ---- merged, vertex-coloured geometry (one mesh per joint; the soft shading is painted into the colours) ----
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex(), lift = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(0xffffff), k).getHex();
const paintedPatch = (fn, color, fine, t = 0.05, flat = false) => shade(patch(fn, { nu: fine ? 10 : 6, nv: fine ? 8 : 4, t, color }), { edge: 0.12, crease: 0.4, L: 0.08 });
// a hand hanging from the cuff (left): mitten, or a loose fist with four fingers and a thumb
function hand(color, glove, fine) {
  const b = (w, h, d, q, x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => put(tone(fine ? rbox(w, h, d, q, { seg: 3, color }) : w * h * d < 0.006 ? chip(w * 0.92, h * 0.94, d * 0.90, { color }) : rbox(w, h, d, q, { seg: 1, color }), () => k), x, y, z, rx, ry, rz);
  if (glove) return [b(0.42, 0.42, 0.50, 0.17, 0, -0.82, 0), b(0.18, 0.28, 0.19, 0.08, -0.05, -0.76, 0.27, -0.5), b(0.50, 0.11, 0.55, 0.05, 0, -0.655, 0, 0, 0, 0, 0.82)];
  const L = [b(0.32, 0.36, 0.48, 0.11, 0.03, -0.75, 0)]; for (let i = 0; i < 4; i++) { const z = 0.175 - i * 0.117; L.push(b(0.20, 0.18, 0.112, 0.05, -0.005, -0.93 + (i === 3 ? 0.02 : 0), z, 0, 0, 0.5, 1.0), b(0.12, 0.17, 0.108, 0.045, -0.105, -0.855, z, 0, 0, -0.1, 0.92)); } L.push(b(0.14, 0.28, 0.14, 0.06, -0.06, -0.80, 0.265, -0.15, 0, 0.35)); const g = merge(L); shade(g, { edge: 0.06, crease: 0.5, L: 0.06 }); return [g];
}
const bare = (g) => { g.deleteAttribute('uv'); g.clearGroups(); return g; };

function personMaterial(drain, fine) {
  const m = fine ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.drain = drain;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDrain = drain;
    sh.vertexShader = 'varying float vPY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = 'uniform float uDrain; varying float vPY;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float k = 1.0 - smoothstep(uDrain - 0.25, uDrain + 0.25, vPY);
      float l = dot(outgoingLight, vec3(0.3, 0.6, 0.1)); outgoingLight = mix(outgoingLight, vec3(l) * vec3(0.40, 0.38, 0.40), k); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'townsfolk' + fine;
  return m;
}

// ---- hair, built on the same scalp as the main cast (head size 1.5) and scaled to the person's head ----
const deg = Math.PI / 180;
function hairParts(kind, color, r, fine, hat) {
  const L = [], hi = lift(color, 0.20), J = (x) => (r() - 0.5) * 2 * x, n = fine ? 9 : 6, m = fine ? 8 : 5, covered = hat && hat !== 'party' && hat !== 'none', G = fine ? 3 : 2;
  const cap = (front, side, back) => L.push(hairCap(color, (a) => { const c = Math.cos(a); return c > 0.35 ? mix(side, front, smooth(0.35, 0.78, c)) : mix(side, back, smooth(0.2, -0.7, c)); }, { out: 0.05, dark: 0.62, nj: fine ? 10 : 7, nk: fine ? 32 : 24, gap: fine ? 0.035 : 0.05 }));
  // one lock from (angle a0, height f0) to (a1, f1): f counts down from the crown
  const run = (a0, a1, f0, f1, w, o = {}) => { const pts = []; for (let i = 0; i <= 4; i++) { const s = i / 4, q = scalp(mix(a0, a1, s) * deg, mix(f0, f1, s), mix(o.o0 ?? 0.05, o.o1 ?? 0.08, s) + (o.puff ?? 0.05) * Math.sin(Math.PI * s) + (o.flick ?? 0.06) * s ** 4); q.y -= (o.drop ?? 0) * s ** 2; pts.push(o.drop ? q : hug(q, 0.03)); } L.push(lock(pts, { out: hairOut, color, hi, w, h: o.h ?? 0.13, n, m, grooves: G, root: o.root ?? 0.55, tip: o.tip ?? 1.5, full: o.full ?? 0.4, start: 0.7, seed: 1 + r() * 9 })); };
  // one lock lying across the head, the short way from A to B: [angle, height] or a point
  const dir = (p) => (Array.isArray(p) ? scalp(p[0] * deg, p[1]) : p.clone()).sub(HC).normalize();
  const comb = (A, B, w, o = {}) => { const a = dir(A), b = dir(B), th = Math.max(1e-3, a.angleTo(b)), pts = []; for (let i = 0; i <= 4; i++) { const s = i / 4; pts.push(hug(scalpAt(a.clone().multiplyScalar(Math.sin((1 - s) * th)).addScaledVector(b, Math.sin(s * th)).normalize(), mix(o.o0 ?? 0.05, o.o1 ?? 0.07, s) + (o.puff ?? 0.03) * Math.sin(Math.PI * s) + (o.flick ?? 0) * s ** 4), 0.03)); } L.push(lock(pts, { out: hairOut, color, hi, w, h: o.h ?? 0.12, n, m, grooves: G, root: o.root ?? 0.75, start: 0.75, full: 0.35, tip: o.tip ?? 2.4, seed: 1 + r() * 9 })); };
  // fringe: locks falling over the forehead. list of [root x, tip x, tip y, half width]
  const bangs = (list, z = 0) => list.forEach(([x0, x1, y1, w], i) => L.push(covered ? lock([V(x0, 1.34, 0.66), V(mix(x0, x1, 0.4), 1.22, 0.77), V(mix(x0, x1, 0.8), mix(1.22, y1, 0.6), 0.81 + (i % 2) * 0.02), V(x1, y1 - 0.04, 0.80)], { out: () => V(0, 0.1, 1), w: w * 0.92, h: 0.10, color, hi, n, m, grooves: G, root: 0.7, tip: 1.5, seed: 1 + i * 1.7 + r() }) : lock([V(x0 * 0.6, 1.66, 0.26), V(mix(x0, x1, 0.25), 1.62, 0.66 + z), V(mix(x0, x1, 0.7), mix(1.45, y1, 0.35), 0.90 + z + (i % 2) * 0.02), V(x1, y1, 0.84 + z)], { out: (p) => V(p.x * 0.5, Math.max(0, p.y - 1.25) * 1.6, 1).normalize(), w, h: 0.13, color, hi, n: n + 1, m, grooves: G, root: 0.6, tip: 1.5, seed: 1 + i * 1.7 + r() })));
  const ring = (a0, a1, count, f0, f1, w, o) => { for (let i = 0; i < count; i++) { const a = mix(a0, a1, count > 1 ? i / (count - 1) : 0.5) + J(3); run(a, a + (o.turn ?? 0) * (i % 2 ? 1 : -1) + (o.sweep ?? 0), (covered ? Math.max(f0, 1.22) : f0) + J(0.04), (typeof f1 === 'function' ? f1(Math.abs(180 - a)) : f1) + J(o.jag ?? 0.06), w, { ...o, o0: covered ? 0.0 : (o.o0 ?? 0.05) + (i % 2) * 0.03, o1: (o.o1 ?? 0.08) + (i % 2) * 0.03 }); } };
  const ballAt = (p, q, k, det = fine ? 2 : 1) => { const g = mergeVertices(bare(new THREE.IcosahedronGeometry(q, det))); g.computeVertexNormals(); paint(g, k); tone(g, (x, y) => mix(0.72, 1.12, smooth(-q, q, y))); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); L.push(put(g, p.x, p.y, p.z)); };
  if (kind === 'none') return L;
  if (kind === 'bald') { const o = { h: 0.09, o0: 0.02, o1: 0.05, flick: 0.05, jag: 0.03 }; ring(80, 280, fine ? 13 : 10, 1.34, 1.70, 0.19, o); ring(86, 274, fine ? 12 : 9, 1.56, 1.96, 0.19, o); for (const s of [-1, 1]) L.push(lock([V(s * 0.02, 0.50, 0.80), V(s * 0.14, 0.53, 0.83), V(s * 0.30, 0.50, 0.80), V(s * 0.42, 0.40, 0.76)], { out: () => V(0, 0.3, 1).normalize(), w: 0.085, h: 0.09, color, hi, n, m, grooves: 1, root: 0.8, seed: s + 3 })); return L; }
  if (kind === 'curly') { cap(1.10, 1.45, 1.95); const soft = lift(color, 0.07), seen = [[0, 0.02], ...Array.from({ length: 6 }, (_, i) => [i * 60 + 20, 0.52]), ...Array.from({ length: 10 }, (_, i) => [i * 36, 0.98]), ...Array.from({ length: 11 }, (_, i) => [55 + i * 25, 1.42]), ...Array.from({ length: 7 }, (_, i) => [105 + i * 25, 1.84])]; for (const [a, f] of seen) if (!covered || f > 1.2) ballAt(scalp((a + J(8)) * deg, f + J(0.06), 0.10), 0.24 + r() * 0.07, r() < 0.35 ? soft : color); return L; }
  const girl = kind === 'long' || kind === 'bob' || kind === 'bun' || kind === 'ponytail' || kind === 'pigtails', tied = kind === 'bun' || kind === 'ponytail' || kind === 'pigtails';
  cap(covered ? 1.10 : 1.02, girl && !tied ? 1.70 : 1.36, tied ? 1.92 : 2.05);
  const sides = (front, back) => (d) => mix(front, back, smooth(128, 92, d));                  // short beside the forehead, longer behind the ears
  if (kind === 'short') { bangs([[-0.55, -0.62, 1.02, 0.19], [-0.30, -0.36, 0.94, 0.20], [-0.02, -0.08, 1.02, 0.21], [0.26, 0.24, 0.93, 0.20], [0.55, 0.60, 1.02, 0.19]]); ring(50, 310, fine ? 18 : 13, 1.0, sides(1.46, 1.72), 0.23, { turn: 7, jag: 0.08, flick: 0.10 }); if (!covered) ring(-150, 150, fine ? 12 : 9, 0.10, 1.22, 0.27, { turn: 16, o0: 0.07, o1: 0.13, flick: 0.14, h: 0.17, root: 0.8 }); }
  if (kind === 'side') { bangs([[0.50, 0.66, 1.00, 0.19], [0.42, 0.34, 0.95, 0.22], [0.34, 0.02, 0.98, 0.24], [0.22, -0.32, 1.02, 0.24], [0.10, -0.64, 0.98, 0.22]], 0.02); ring(50, 310, fine ? 18 : 13, 1.0, sides(1.46, 1.70), 0.23, { sweep: 6, flick: 0.06 }); if (!covered) {   // from the parting: down on one side, across the crown on the other
    for (const [a, f, b, g] of [[60, 0.62, 58, 1.34], [88, 0.55, 90, 1.38], [118, 0.60, 118, 1.40], [145, 0.80, 146, 1.46]]) comb([a, f], [b, g], 0.25, { o0: 0.08, o1: 0.11, flick: 0.04, h: 0.15 });
    [[160, 0.92, -172, 1.44], [145, 0.66, -146, 1.38], [118, 0.46, -118, 1.34], [80, 0.40, -90, 1.32], [52, 0.52, -62, 1.26], [36, 0.70, -36, 1.06]].forEach(([a, f, b, g], i) => comb([a, f], [b, g], 0.28, { o0: 0.10, o1: 0.12 + (i % 2) * 0.03, puff: 0.07, flick: 0.05, h: 0.17 })); } }
  if (kind === 'bob') { bangs([[-0.62, -0.62, 0.95, 0.17], [-0.36, -0.37, 0.90, 0.19], [-0.12, -0.12, 0.89, 0.19], [0.12, 0.12, 0.89, 0.19], [0.36, 0.37, 0.90, 0.19], [0.62, 0.62, 0.95, 0.17]]); ring(58, 302, fine ? 17 : 13, 0.72, 2.02, 0.25, { o0: 0.08, o1: 0.13, flick: -0.10, jag: 0.03, h: 0.15, puff: 0.07, root: 0.85, tip: 2.4, full: 0.6 }); if (!covered) ring(-160, 160, 8, 0.05, 1.05, 0.30, { o0: 0.08, o1: 0.13, h: 0.14, root: 0.85 }); }
  if (kind === 'long') { bangs([[-0.10, -0.66, 0.86, 0.23], [-0.06, -0.42, 1.04, 0.21], [0.08, 0.42, 1.04, 0.21], [0.12, 0.66, 0.86, 0.23]]); ring(62, 298, fine ? 13 : 10, 0.72, 1.95, 0.28, { o0: 0.08, o1: 0.12, flick: 0.04, drop: 0.95, jag: 0.10, h: 0.16, root: 0.85, tip: 2.2, full: 0.55 }); if (!covered) ring(-160, 160, 8, 0.05, 1.10, 0.30, { o0: 0.08, o1: 0.13, h: 0.14, root: 0.85 }); for (const s of [-1, 1]) { run(s * 46, s * 50, 0.70, 1.72, 0.19, { o0: 0.05, o1: 0.05, flick: 0, drop: 0.34, h: 0.13, root: 0.9, tip: 2.0 }); if (!covered) run(s * 48, s * 52, 0.20, 1.02, 0.28, { o0: 0.05, o1: 0.08, h: 0.13, root: 0.9 }); } }   // the last pair frames the face
  if (tied) { bangs([[0.34, -0.64, 0.92, 0.23], [0.30, -0.30, 1.02, 0.23], [0.24, 0.10, 1.06, 0.21], [0.34, 0.62, 0.94, 0.20]]); for (const s of [-1, 1]) run(s * 62, s * 66, 1.0, 1.80, 0.13, { h: 0.09 }); 
    if (covered) ring(80, 280, fine ? 11 : 8, 1.86, 0.95, 0.25, { o0: 0.05, o1: 0.08, h: 0.12, root: 0.6, tip: 2.6, full: 0.6, flick: 0 });
    else if (kind === 'pigtails') for (const s of [-1, 1]) (fine ? [[6, 1.0], [6, 0.66], [8, 0.30], [172, 0.15], [174, 0.55], [175, 0.95], [174, 1.35], [171, 1.75], [162, 2.0], [138, 2.0], [112, 1.86], [60, 1.32], [36, 1.08]] : [[7, 1.0], [8, 0.60], [150, 0.10], [173, 0.60], [173, 1.10], [170, 1.55], [160, 1.96], [128, 1.96], [60, 1.32], [36, 1.08]]).forEach(([a, f]) => comb([s * a, f], V(s * 0.80, 1.12, -0.14), fine ? 0.20 : 0.25));   // from the middle parting to both ties
    else (fine ? [[0, 1.0], [22, 1.0], [43, 1.08], [62, 1.28], [80, 1.46], [100, 1.58], [120, 1.76], [140, 1.94], [160, 2.0], [180, 2.0]] : [[0, 1.0], [28, 1.0], [54, 1.18], [78, 1.44], [104, 1.62], [130, 1.86], [156, 2.0], [180, 2.0]]).forEach(([a, f]) => { for (const s of a % 180 ? [-1, 1] : [1]) comb([s * a, f], kind === 'bun' ? V(0, 1.70, -0.55) : V(0, 1.44, -0.84), fine ? 0.21 : 0.26); }); }   // from the hairline all round to the tie
  if (kind === 'bun') { const p = V(0, 1.72, -0.62); ballAt(p, 0.36, lift(color, 0.05), 2); for (let i = 0; i < 4; i++) { const a = i * 90 * deg; L.push(lock([0, 1, 2, 3].map((k) => p.clone().add(V(Math.cos(a + k * 0.7) * 0.31, 0.16 - k * 0.10, Math.sin(a + k * 0.7) * 0.31))), { out: (q) => q.clone().sub(p).normalize(), w: 0.15, h: 0.12, color, hi, n, m, grooves: 2, root: 0.8, seed: i + 1 })); } }
  const tail = (p, d, len, w, k = 3) => { for (let i = 0; i < k; i++) { const s = (i - (k - 1) / 2) * 0.16; L.push(lock([p, p.clone().add(V(d[0] * 0.30 + s * d[2], 0.10, d[1] * 0.30)), p.clone().add(V(d[0] * 0.42 + s * d[2] * 1.5, -len * 0.45, d[1] * 0.40)), p.clone().add(V(d[0] * 0.30 + s * d[2] * 0.9, -len, d[1] * 0.26 + Math.abs(s) * 0.2))], { out: () => V(d[0], 0.15, d[1]).normalize(), w, h: 0.20, color, hi, n: n + 2, m, grooves: G, root: 0.7, tip: 2.2, full: 0.55, start: 0.6, seed: i + 2 })); } };
  if (kind === 'ponytail') tail(V(0, 1.42, -0.86), [0, -1, 1], 1.35, 0.25); if (kind === 'pigtails') for (const s of [-1, 1]) tail(V(s * 0.84, 1.10, -0.14), [s, 0, 0], 0.85, 0.24, 2);
  return L;
}

// the hair of createPerson as one geometry, for characters that wear it as a separate mesh
export const hairGeometry = (kind, color, { seed = 1, fine = true, hat = null, kid = false } = {}) => { const g = merge(hairParts(kind, color, rng(seed), fine, hat).map((q) => put(q, 0, 0, 0, 0, 0, 0, (kid ? 1.42 : 1.24) / 1.5))); g.deleteAttribute('uv'); return g; };

// hat: 'beanie' | 'cap' | 'party' | 'top' | 'none', or 'helmet' = the hair stays low because the caller puts his own helmet on
export function createPerson(opts = {}) {
  const r = rng((opts.seed ?? 1) * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const kid = !!opts.kid, fine = !!opts.detail, female = opts.female ?? r() < 0.5;
  const skin = opts.skin ?? pick(SKINS), hairC = opts.hairColor ?? pick(HAIRS), topC = opts.topColor ?? pick(TOPS), botC = opts.bottomColor ?? pick(BOTTOMS);
  let acc = opts.accent ?? pick(ACCENTS); if (acc === topC) acc = 0xffffff;
  const shoe = opts.shoes ?? pick(SHOES);
  const top = opts.top ?? pick(kid ? ['sweater', 'puffer', 'dress'] : female ? ['coat', 'dress', 'puffer', 'sweater'] : ['coat', 'puffer', 'sweater', 'coat']);
  const hair = opts.hair ?? pick(female ? ['long', 'bun', 'ponytail', 'bob', ...(kid ? ['pigtails'] : [])] : ['short', 'short', 'curly', 'side']);
  const hat = opts.hat ?? (r() < 0.55 ? pick(['beanie', 'party', 'beanie', 'cap', 'party']) : null);
  const scarf = opts.scarf ?? r() < 0.5, wide = opts.wide ?? (0.94 + r() * 0.16);

  const drain = { value: -99 }, M = personMaterial(drain, fine);
  const root = new THREE.Group(); root.name = 'person';
  const scale = (opts.scale ?? 1) * (kid ? 0.64 : 0.93 + r() * 0.12); const body = new THREE.Group(); body.scale.setScalar(scale); root.add(body);
  const J = {}, joint = (n, parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[n] = g; return g; };
  const meshes = [], add = (j, list) => { const g = merge(list); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, M); m.castShadow = m.receiveShadow = true; J[j].add(m); meshes.push(m); return m; };
  const HIP = 2.3, TH = 1.92, TW = 1.72 * wide, TD = 0.98, PI = Math.PI, rh = rng((opts.seed ?? 1) * 31 + 7);
  joint('hips', body, 0, HIP, 0); joint('torso', J.hips, 0, 0, 0); joint('neck', J.torso, 0, TH, 0); joint('head', J.neck, 0, 0.1, 0);

  // every cloth piece: a loft with a few soft folds; dark cloth gets lighter edges, light cloth darker creases
  const cs = fine ? 4 : 2, ss = fine ? 7 : 4, lum = (c) => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.6 + q.b * 0.1; }, look = (c) => (lum(c) < 0.10 ? { edge: 0.7, crease: 0.5, L: 0.13 } : { edge: 0.12, crease: 0.55, L: 0.14 });
  const R = (y, w, d, rr = 0.18, x = 0, z = 0) => ({ y, w, d, r: rr, x, z }), piece = (keys, rows, color, { fold = [], b0 = 0.08, b1 = 0.08, caps = [true, true], extra = null, plain = false } = {}) => { return cloth(bevel(splineRings(keys, Math.round(rows * (fine ? 1.8 : 1))), { start: b0, end: b1, n: fine ? 3 : 1 }), { cs, ss, color, caps, capN: fine ? 2 : 1, look: plain ? null : look(color), disp: both(...(fold.length ? [folds(fold)] : []), ...(extra ? [extra] : []), lumps(0.012, 1, rh() * 9)) }); };
  const band = (y0, y1, w, d, color, rr = 0.18, x = 0) => { const g = loft(bevel([R(y0, w, d, rr, x), R(y1, w, d, rr, x)], { start: 0.03, end: 0.03, n: fine ? 2 : 1 }), { cs, ss, color, capN: 1 }); shade(g, look(color)); return g; };
  const box = (w, h, d, q, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => put(fine ? rbox(w, h, d, q, { seg: 2, color }) : Math.min(w, h, d) < 0.10 ? chip(w, h, d, { color }) : rbox(w, h, d, q, { seg: 1, color }), x, y, z, rx, ry, rz);
  const roll = (w, d, y, z, t, color, tilt = 0, n = fine ? 28 : 16) => shade(sweep(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return V(Math.sin(a) * w, y + tilt * Math.cos(a) + 0.015 * Math.sin(a * 5), z + Math.cos(a) * d); }), { n, closed: true, sec: circle(fine ? 9 : 6, t, t * 0.9), normal: (p) => V(p.x, 0, p.z).normalize(), color }), { edge: 0.15, crease: 0.4, L: 0.1 });

  // ---- torso ----
  const T = [], dark = tint(topC, 0.72), tf = [{ a: [0.24, 1.25], b: [0.06, 0.95], w: 0.15, h: 0.045 }, { a: [-0.24, 1.18], b: [-0.05, 0.86], w: 0.15, h: 0.045 }, { a: [0.42, 0.80], b: [0.16, 0.52], w: 0.15, h: 0.045 }, { a: [-0.40, 0.70], b: [-0.14, 0.42], w: 0.15, h: 0.045 }];
  const trunk = (c, o = {}) => piece([R(0.03, TW * 0.99, TD * 0.99), R(0.5, TW * 0.99, TD), R(1.2, TW * 1.01, TD * 1.02), R(1.66, TW, TD * 0.98, 0.22), R(1.89, TW * 0.86, TD * 0.80, 0.24)], 11, c, { fold: tf, b0: 0.10, b1: 0.05, ...o });
  if (top === 'puffer') { const N = fine ? 26 : 16, q = (y) => 0.5 - 0.5 * Math.cos(clamp01(y / 1.80) * PI * 6), keys = []; for (let i = 0; i < N; i++) { const y = mix(0.02, 1.86, i / (N - 1)), s = smooth(1.55, 1.92, y); keys.push(R(y, TW * mix(1.02 + 0.10 * q(y), 0.84, s), TD * mix(1.04 + 0.13 * q(y), 0.80, s), 0.24)); } const g = loft(bevel(keys, { start: 0.06, end: 0.04, n: 2 }), { cs, ss, color: topC, disp: lumps(0.016, 1.6, 3) }); shade(g, { edge: 0.22, crease: 0.95, L: 0.13, blur: 0 }); T.push(g, box(0.09, 1.66, 0.07, 0.025, acc, 0, 0.92, TD * 0.575), roll(0.52, 0.42, TH + 0.02, 0.0, 0.15, topC, -0.03)); }
  else {
    const tr = trunk(topC); T.push(tr);
    if (top === 'sweater') { T.push(tr.userData.slice(0.74, 0.85, { color: acc, lift: 0.02 }), tr.userData.slice(1.02, 1.26, { color: acc, lift: 0.02 }), band(-0.02, 0.16, TW * 1.02, TD * 1.04, dark), roll(0.42, 0.34, TH - 0.01, 0.02, 0.09, dark, -0.02)); }
    if (top === 'coat') {
      T.push(piece([R(0.42, TW * 1.03, TD * 1.05), R(0.10, TW * 1.06, TD * 1.09), R(-0.40, TW * 1.12, TD * 1.18), R(-0.76, TW * 1.16, TD * 1.24)], 7, topC, { fold: [{ a: [0.14, 0.2], b: [0.17, -0.8], w: 0.13, h: 0.035 }, { a: [-0.14, 0.2], b: [-0.17, -0.8], w: 0.13, h: 0.035 }, { a: [0.36, 0.2], b: [0.38, -0.8], w: 0.13, h: 0.04 }, { a: [-0.36, 0.2], b: [-0.38, -0.8], w: 0.13, h: 0.04 }], b0: 0.02, b1: 0.03 }), band(0.25, 0.40, TW * 1.08, TD * 1.12, dark), box(0.30, 0.20, 0.05, 0.03, acc, 0, 0.325, TD * 0.575));
      T.push(box(0.085, 1.26, 0.045, 0.02, dark, 0, 1.05, TD * 0.525), box(0.085, 0.98, 0.045, 0.02, dark, 0, -0.24, TD * 0.578, -0.07)); for (let i = 0; i < 3; i++) T.push(put(paint(new THREE.CylinderGeometry(0.075, 0.075, 0.05, fine ? 14 : 8), acc), 0.17, 0.62 + i * 0.36, TD * 0.525, PI / 2));
      for (const s of [-1, 1]) T.push(put(paintedPatch((u, v) => [s * (0.07 + 0.40 * v * (0.55 + 0.45 * u) + 0.02 * u), 1.32 + 0.56 * v + 0.05 * u * v, TD * 0.50 + 0.045 - 0.10 * v * v], dark, fine), 0, 0, 0), box(0.40, 0.09, 0.06, 0.03, dark, s * TW * 0.34, -0.02, TD * 0.575, -0.05, 0, s * -0.08)); T.push(roll(0.47, 0.38, TH + 0.01, -0.02, 0.12, dark, -0.05));
    }
    if (top === 'dress') { const pleat = ({ u, y }) => 0.055 * smooth(0.1, -1.0, y) * Math.cos(u * PI * 2 * 9); T.push(piece([R(0.20, TW * 1.00, TD * 1.00, 0.22), R(-0.10, TW * 1.14, TD * 1.22, 0.34), R(-0.60, TW * 1.42, TD * 1.62, 0.50), R(-1.02, TW * 1.62, TD * 1.88, 0.62)], 7, topC, { extra: pleat, b0: 0.02, b1: 0.03 }), piece([R(-0.96, TW * 1.62, TD * 1.88, 0.62), R(-1.12, TW * 1.70, TD * 1.98, 0.66)], 2, acc, { extra: pleat, b0: 0.02, b1: 0.03 }), band(0.06, 0.24, TW * 1.03, TD * 1.05, acc), roll(0.42, 0.34, TH - 0.01, 0.02, 0.08, acc, -0.02)); }
  }
  T.push(put(tone(tube(0.27, 0.30, 0.36, { color: skin, n: fine ? 14 : 8 }), () => 0.74), 0, TH + 0.06, 0));
  if (scarf) { T.push(roll(0.50, 0.44, TH + 0.00, 0.02, 0.17, acc, -0.05), roll(0.44, 0.40, TH + 0.16, 0.02, 0.12, lift(acc, 0.12), -0.03)); const e = (x, l, a) => { T.push(shade(sweep([V(x, TH - 0.04, 0.48), V(x + 0.02, TH - 0.30, 0.60), V(x + a, TH - l, 0.585)], { n: fine ? 10 : 6, sec: bar(0.16, 0.05, 0.035, 1), color: acc }), { edge: 0.1, crease: 0.4, L: 0.1 })); T.push(box(0.33, 0.09, 0.11, 0.03, tint(acc, 0.68), x + a, TH - l + 0.10, 0.587)); }; e(0.30, 1.02, 0.03); e(0.10, 0.72, -0.04); }
  if (opts.backpack) { const g = piece([R(0.42, 1.02, 0.42), R(0.75, 1.12, 0.50), R(1.35, 1.10, 0.50), R(1.66, 0.94, 0.40)], 7, acc, { b0: 0.10, b1: 0.12 }); T.push(g.translate(0, 0, -TD * 0.74), box(0.82, 0.48, 0.18, 0.07, tint(acc, 0.82), 0, 0.76, -TD * 1.02), box(0.86, 0.14, 0.21, 0.05, tint(acc, 0.66), 0, 1.00, -TD * 1.02)); for (const s of [-1, 1]) T.push(shade(sweep([V(s * 0.42, 1.62, -0.52), V(s * 0.46, 1.96, -0.10), V(s * 0.46, 1.82, 0.42), V(s * 0.50, 1.30, 0.55), V(s * 0.58, 0.85, 0.52)], { n: fine ? 16 : 9, sec: bar(0.10, 0.035, 0.02, 1), normal: [V(0, 0.3, -1), V(0, 1, 0), V(0, 0.6, 0.8), V(0, 0, 1), V(0, 0, 1)], color: tint(acc, 0.7) }), look(acc))); }
  add('torso', T);

  // ---- head ----
  const HS = kid ? 1.42 : 1.24, k15 = HS / 1.5, headG = headGeometry({ size: HS, r: 0.26, skin, hairShadow: 0.84, seg: fine ? 4 : 2 }).clone(), H = [], hw = HS / 2;
  { const c = headG.attributes.color.array, f = headG.groups[4], S = new THREE.Color(skin); for (let i = f.start; i < f.start + f.count; i++) { c[i * 3] *= S.r; c[i * 3 + 1] *= S.g; c[i * 3 + 2] *= S.b; } headG.clearGroups(); if (!headG.index) headG.setIndex([...Array(headG.attributes.position.count).keys()]); H.push(put(headG, 0, HS / 2, 0, 0, 0, 0, [1, 0.96, 0.98])); }
  H.push(...hairParts(hair, hairC, rh, fine, hat).map((g) => put(g, 0, 0, 0, 0, 0, 0, k15)));
  if (hair === 'ponytail') H.push(put(paint(new THREE.TorusGeometry(0.15, 0.065, 5, fine ? 16 : 9), acc), 0, HS * 0.96, -hw * 1.20, 0.5)); if (hair === 'pigtails') for (const s of [-1, 1]) H.push(put(paint(new THREE.TorusGeometry(0.13, 0.06, 5, fine ? 16 : 9), acc), s * hw * 1.16, HS * 0.74, -0.12, 0, PI / 2));
  const hats = [], dome = (keys, rows, color, o) => piece(keys, rows, color, { b0: 0.02, b1: 0.10, ...o }), rq = 0.42;
  if (hat === 'beanie') { const rib = ({ k, y }) => (k % 2 ? 0.012 : -0.014) * smooth(HS * 1.5, HS * 1.15, y); hats.push(dome([R(HS * 0.84, HS * 1.17, HS * 1.17, rq, 0, -0.02), R(HS * 1.02, HS * 1.15, HS * 1.15, rq, 0, -0.02), R(HS * 1.18, HS * 0.98, HS * 0.98, rq, 0, -0.03), R(HS * 1.27, HS * 0.66, HS * 0.66, 0.36, 0, -0.03)], 6, topC, { extra: rib }), piece([R(HS * 0.76, HS * 1.21, HS * 1.21, rq, 0, -0.02), R(HS * 0.95, HS * 1.23, HS * 1.23, rq, 0, -0.02)], 3, acc, { extra: rib, b0: 0.04, b1: 0.04 })); const pom = mergeVertices(bare(new THREE.IcosahedronGeometry(0.21, fine ? 3 : 1))); pom.computeVertexNormals(); paint(pom, acc); { const p = pom.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + 0.10 * Math.sin(p.getX(i) * 53 + p.getY(i) * 71 + p.getZ(i) * 37); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } } shade(pom, { edge: 0.15, crease: 0.4, L: 0.05, blur: 0 }); pom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pom.attributes.position.count * 2), 2)); hats.push(put(pom, 0, HS * 1.36, -0.03)); }
  if (hat === 'party') { const c0 = topC === 0xffd23e ? 0xe0453a : 0xffd23e, y = (s) => HS * 1.06 + s, n = fine ? 22 : 12, cone = (a, b, ra, rb, c) => put(tube(rb, ra, b - a, { color: c, n }), 0, y((a + b) / 2), 0); for (let i = 0; i < 4; i++) { const a = i * 0.24, b = a + 0.24, f = (s) => 0.46 * (1 - s / 1.02); hats.push(cone(a, b, f(a), f(b), i % 2 ? 0xe0453a : c0)); } hats.push(put(paint(new THREE.TorusGeometry(0.455, 0.05, 6, n), acc), 0, y(0.02), 0, PI / 2)); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; hats.push(box(0.07, 0.26, 0.07, 0.03, i % 2 ? 0xffffff : 0xfff0d0, Math.sin(a) * 0.09, y(1.02), Math.cos(a) * 0.09, Math.cos(a) * 0.75, 0, -Math.sin(a) * 0.75)); } }
  if (hat === 'cap') { hats.push(dome([R(HS * 0.86, HS * 1.16, HS * 1.16, rq, 0, -0.02), R(HS * 1.02, HS * 1.13, HS * 1.13, rq, 0, -0.02), R(HS * 1.13, HS * 0.96, HS * 0.96, rq, 0, -0.03), R(HS * 1.19, HS * 0.62, HS * 0.62, 0.34, 0, -0.03)], 6, acc), put(paintedPatch((u, v) => { const x = (u - 0.5) * 2; return [x * HS * 0.50 * (1 - 0.18 * v * v), HS * 0.885 - 0.10 * x * x - 0.06 * v * v, hw * 1.02 + v * 0.62 * Math.sqrt(1 - 0.62 * x * x)]; }, tint(acc, 0.82), fine, 0.06, true), 0, 0, 0), put(paint(new THREE.SphereGeometry(0.07, 8, 5), tint(acc, 0.7)), 0, HS * 1.225, -0.03), box(0.34, 0.24, 0.03, 0.02, 0xffffff, 0, HS * 1.02, hw * 1.09, -0.14)); }
  if (hat === 'top') { const n = fine ? 28 : 16, blk = 0x2a2632; hats.push(put(tube(0.90, 0.92, 0.07, { color: blk, n }), 0, HS * 1.05, 0), put(paint(new THREE.TorusGeometry(0.90, 0.045, 5, n), blk), 0, HS * 1.055, 0, PI / 2), put(tube(0.60, 0.53, 0.86, { color: blk, n }), 0, HS * 1.06 + 0.45, 0), put(tube(0.55, 0.545, 0.19, { color: 0xe0453a, n }), 0, HS * 1.06 + 0.14, 0)); }
  add('head', H);
  let hatMesh = null; if (hats.length) hatMesh = add('head', hats);
  const FS = HS * 0.94, faceMesh = new THREE.Mesh(faceGeometry('smile', female, FS), new THREE.MeshLambertMaterial({ map: atlas(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  faceMesh.position.set(0, HS * 0.47, HS * 0.49 + 0.012); J.head.add(faceMesh);
  faceMesh.material.onBeforeCompile = (sh) => { sh.uniforms.uDrain = drain; sh.fragmentShader = 'uniform float uDrain;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if (uDrain > 4.5) outgoingLight = vec3(dot(outgoingLight, vec3(0.33)));\n #include <opaque_fragment>'); };
  faceMesh.material.customProgramCacheKey = () => 'townsface';

  // ---- limbs ----
  const sleeve = top === 'dress' ? acc : topC, glove = opts.gloves ?? r() < 0.4, legC = top === 'dress' ? tint(botC, 0.9) : botC, fat = top === 'puffer' ? 1.16 : 1, quilt = top === 'puffer' ? ({ y }) => 0.035 * Math.abs(Math.sin(y * PI * 3.1)) - 0.02 : null;
  const flip = (g, s) => (s > 0 ? g : mirror(g));
  const loose = opts.looseHands ?? '', hands = {}, fist = (s) => hand(glove ? acc : skin, glove, fine).map((g) => flip(g, s));   // looseHands: 'R', 'L' or 'LR' = that hand is a mesh of its own (P.hands.R), so it can be hidden
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    joint('shoulder' + n, J.torso, s * (TW / 2 + 0.27), TH - 0.2, 0); joint('elbow' + n, J['shoulder' + n], 0, -0.84, 0);
    add('shoulder' + n, [flip(piece([R(0.06, 0.58 * fat, 0.62 * fat, 0.18), R(-0.25, 0.62 * fat, 0.68 * fat), R(-0.60, 0.59 * fat, 0.65 * fat), R(-0.82, 0.58 * fat, 0.63 * fat)], 8, sleeve, { b0: 0.09, b1: 0.08, extra: quilt, fold: quilt ? [] : [{ a: [-0.1, -0.52], b: [0.36, -0.34], w: 0.11, h: 0.035 }, { a: [0.30, -0.78], b: [0.86, -0.62], w: 0.11, h: 0.040 }] }), s), put(paint(new THREE.SphereGeometry(0.29 * fat, fine ? 12 : 8, fine ? 9 : 6), tint(sleeve, 0.9)), 0, -0.84, 0)]);
    add('elbow' + n, [flip(piece([R(0.04, 0.57 * fat, 0.62 * fat), R(-0.25, 0.59 * fat, 0.65 * fat), R(-0.50, 0.55 * fat, 0.60 * fat)], 6, sleeve, { b0: 0.07, b1: 0.03, extra: quilt, fold: quilt ? [] : [{ a: [-0.3, -0.16], b: [0.3, -0.06], w: 0.10, h: 0.035 }, { a: [0.2, -0.40], b: [0.75, -0.26], w: 0.10, h: 0.035 }] }), s), band(-0.62, -0.50, 0.60 * fat, 0.65 * fat, tint(sleeve, 0.72)), ...(loose.includes(n) ? [] : fist(s))]); if (loose.includes(n)) hands[n] = add('elbow' + n, fist(s));
    joint('hip' + n, J.hips, s * 0.42, 0, 0); joint('knee' + n, J['hip' + n], 0, -1.05, 0); joint('foot' + n, J['knee' + n], 0, -0.98, 0);
    add('hip' + n, [flip(piece([R(0.04, 0.75, 0.80), R(-0.40, 0.76, 0.83), R(-1.02, 0.73, 0.79)], 7, legC, { b0: 0.07, b1: 0.07, fold: [{ a: [-0.2, -0.28], b: [0.2, -0.42], w: 0.13, h: 0.035 }, { a: [-0.25, -0.98], b: [0.25, -0.84], w: 0.13, h: 0.045 }] }), s), put(paint(new THREE.CylinderGeometry(0.36, 0.36, 0.66, fine ? 14 : 9), tint(legC, 0.9)), 0, -1.05, 0, 0, 0, PI / 2)]);
    add('knee' + n, [flip(piece([R(0.02, 0.72, 0.78), R(-0.35, 0.74, 0.80), R(-0.62, 0.73, 0.79)], 6, legC, { b0: 0.07, b1: 0.02, fold: [{ a: [-0.3, -0.30], b: [0.2, -0.18], w: 0.12, h: 0.035 }, { a: [0.1, -0.52], b: [0.7, -0.40], w: 0.12, h: 0.035 }] }), s), piece([R(-0.60, 0.78, 0.84, 0.24), R(-0.78, 0.76, 0.82, 0.24), R(-0.98, 0.76, 0.86, 0.26)], 4, shoe, { b0: 0.03, b1: 0.02 }), band(-0.66, -0.56, 0.83, 0.89, lift(shoe, 0.18), 0.26)]);
    add('foot' + n, [piece([R(-0.24, 0.80, 1.20, 0.34, 0, 0.13), R(-0.10, 0.81, 1.18, 0.34, 0, 0.12), R(0.02, 0.76, 1.00, 0.32, 0, 0.04), R(0.09, 0.70, 0.80, 0.28, 0, -0.03)], 5, shoe, { b0: 0.01, b1: 0.05 }), piece([R(-0.30, 0.84, 1.24, 0.36, 0, 0.13), R(-0.20, 0.85, 1.25, 0.36, 0, 0.13)], 2, tint(shoe, 0.55), { b0: 0.02, b1: 0.03, plain: true }), box(0.46, 0.05, 0.05, 0.02, lift(shoe, 0.45), 0, 0.075, 0.36, -0.6), box(0.46, 0.05, 0.05, 0.02, lift(shoe, 0.45), 0, 0.010, 0.48, -0.6)]);
  }

  let cur = 'smile';
  function setExpression(e = 'smile') { if (e !== cur) { cur = e; faceMesh.geometry = faceGeometry(e, female, FS); } }
  function setPose(pose = {}) {
    for (const k in J) { const v = pose[k]; if (v) J[k].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); else J[k].rotation.set(0, 0, 0); }
    J.hips.position.y = HIP + (pose.hipsY || 0);
  }
  setPose({});
  return { root, body, hands, joints: { root, ...J }, setPose, setExpression, drain, material: M, face: faceMesh, hat: hatMesh, meshes, kid, scale, height: (HIP + TH + 0.1 + HS) * scale, headSize: HS * scale };
}

// Soft dark spots under feet so people sit on the ground (cheap contact shadow). spots: [{x, z, r}] or call .set(i, x, z, r, k).
export function contactShadows(scene, count, { y = 0.09, color = 0x05060f, opacity = 0.55 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false }), count);
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) m.setMatrixAt(i, hide);
  return { mesh: m, set(i, x, z, r = 2.4, lift = 0, yy = y) { const s = r * (1 + lift * 0.25); m.setMatrixAt(i, lift > 6 ? hide : M4.compose(new THREE.Vector3(x, yy, z), q, new THREE.Vector3(s, 1, s))); m.instanceMatrix.needsUpdate = true; } };
}
