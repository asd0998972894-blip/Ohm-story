// Buildings of the Toon World: houses, huts, the castle, street lamps, roads and squares. Everything is made of real stones, beams,
// boards and tiles (lib/masonry.js), so the edges stay sharp however close the camera comes. toonworld.js re-exports everything here.
// Sizes are in metres: put them in a group scaled by WORLD (kingdom() and street() do that). Everything is deterministic (seeds).
import * as THREE from 'three';
import { rng } from './stage.js';
import { Painter, Batch, M4, rgb, stoneTint, blocks, paveArc, paveRing, paveRect, kerbRing, tileSlope, coneRoof, paintedMaterial } from './masonry.js';
import { PALETTE, mat, uTime, cobbleMat, roadMat } from './toonworld.js';

const PI = Math.PI, mix = (a, b, k) => a + (b - a) * k, dim = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T3 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RY = (a) => new THREE.Matrix4().makeRotationY(a);
const TIMBER = 0x5e3b22, OAK = 0x8a5c34, IRON = 0x35333f, GOLD = 0xd8b040, LEAF = 0x4aa03a, SHUTTERS = [0x2f7390, 0x3f8650, 0xa8403a, 0x7a5494, 0xc8842c, 0x4a62a8], BLOOMS = [0xff5a6a, 0xffd23a, 0xffffff, 0xb06aff, 0xff8ab0];
// a wall seen from outside: x along it, y up, z towards the viewer. k = 0 front, 1 right, 2 back, 3 left
const face = (base, k, out, y = 0) => base.clone().multiply(RY(k * PI / 2)).multiply(T3(0, y, out));

// ---------- detail only where it can be seen ----------
// `far` is always ready; `near(S, G)` fills in the detailed version the first time the camera is close enough to see it.
// px: how tall one metre must look (on a picture 1920 pixels high) before the detailed version is used.
const _a = V(), _b = V();
export class Detail extends THREE.Object3D {
  constructor({ x = 0, y = 0, z = 0, radius = 5, px = 42, near, far = null, materials = [], castShadow = true, keepFar = false }) {
    super(); this.isLOD = true; this.autoUpdate = true; Object.assign(this, { cx: x, cy: y, cz: z, radius, px, fill: near, far, keepFar, ready: false });
    this.parts = new Map([paintedMaterial(), ...materials].map((m) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.castShadow = castShadow; o.receiveShadow = true; o.visible = false; this.add(o); return [m, o]; })); if (far) this.add(far);
  }
  update(camera) {
    const e = this.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]), d = Math.max(0.01, _a.set(this.cx, this.cy, this.cz).applyMatrix4(this.matrixWorld).distanceTo(_b.setFromMatrixPosition(camera.matrixWorld)) - this.radius * s), on = s / d * 960 / Math.tan((camera.fov || 40) * PI / 360) * (camera.zoom || 1) > this.px;
    if (on) this.build(); for (const o of this.parts.values()) o.visible = on && !!o.geometry.attributes.position; if (this.far) this.far.visible = !on || this.keepFar;
  }
  build() {
    if (this.ready) return; const S = new Painter(), G = new Batch(); this.fill(S, G); this.ready = true; const p = this.parts.get(paintedMaterial()); if (S.k) p.geometry = S.geometry(); const tmp = new THREE.Group(); for (const m of G.build(tmp)) { const o = this.parts.get(m.material); if (o) o.geometry = m.geometry; }
  }
  // Keep the detailed version for good (for code that merges or bends the meshes afterwards).
  settle() { this.build(); this.autoUpdate = false; for (const o of [...this.parts.values()]) { o.visible = !!o.geometry.attributes.position; if (!o.visible) this.remove(o); } if (this.far && !this.keepFar) this.remove(this.far); }
}

// ---------- cloth, flags ----------
// Cloth that waves in the wind; uses the shared time.
const flags = {};
function flagMat(color) {
  if (flags[color]) return flags[color]; const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += objectNormal * sin(uTime * 5.0 + uv.x * 7.0 + position.y * 0.6) * 0.22 * uv.x;`); };
  return (flags[color] = m);
}
function flagInto(S, G, { x, y, z, color, pole = 3, size = 1.6 }) {
  S.lathe([[0.07, 0], [0.05, pole], [0.12, pole + 0.02], [0.15, pole + 0.12], [0.10, pole + 0.22], [0, pole + 0.27]], 6, IRON, x, y, z);
  const fg = new THREE.PlaneGeometry(size * 1.5, size * 0.9, 8, 2); fg.translate(size * 0.75, 0, 0); { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / (size * 1.5); p.setX(i, p.getX(i) - (p.getY(i) === 0 ? size * 0.32 * k : 0)); } }   // swallow tail
  G.add(fg, flagMat(color), M4(x + 0.06, y + pole - size * 0.5, z, 0.5));
}

// ---------- windows ----------
const paneMat = (win, ei = 1.6) => (win == null ? null : mat(0x111111, { emissive: win, ei }));   // null = daytime glass (painted)
const GLASS = 0x44709a, SHINE = 0xb4d8f2;
function glass(S, w, h, z = 0.03, dark = 1) {   // a painted reflection of the sky: dark below, light above, two bright streaks
  const c = rgb(GLASS), s = rgb(SHINE), y = -h / 2; S.quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y + h, z], [-w / 2, y + h, z], c, 0.34 * dark, 0.34 * dark, 1.25 * dark, 1.25 * dark);
  for (const [a, b] of [[-0.40, 0.16], [-0.14, 0.07]]) S.quad([w * a, y + h * 0.10, z + 0.006], [w * (a + b), y + h * 0.10, z + 0.006], [w * (a + b + 0.34), y + h * 0.92, z + 0.006], [w * (a + 0.34), y + h * 0.92, z + 0.006], s, 0.42 * dark, 0.42 * dark, 0.95 * dark, 0.95 * dark);
}
// A cottage window (M = its centre on the wall): frame, cross bars, sill, shutters, sometimes a flower box.
function houseWindow(S, G, M, { w = 0.8, h = 1.0, pane, frame = TIMBER, accent, r, fine, box = false }) {
  S.at(M); if (!fine) { S.board(w + 0.26, h + 0.26, 0.06, frame, 0, 0, 0, { b: 0 }); if (pane) G.add(new THREE.PlaneGeometry(w, h), pane, M.clone().multiply(T3(0, 0, 0.07))); else glass(S, w, h, 0.07); if (accent) for (const s of [-1, 1]) S.board(0.42, h + 0.08, 0.05, accent, s * (w / 2 + 0.35), 0, 0, { b: 0 }); return; }
  if (pane) G.add(new THREE.PlaneGeometry(w, h), pane, M.clone().multiply(T3(0, 0, 0.03))); else glass(S, w, h);
  for (const s of [-1, 1]) S.board(0.13, h + 0.04, 0.11, frame, s * (w / 2 + 0.05), 0, 0, { b: 0.022 });
  S.board(w + 0.36, 0.16, 0.13, frame, 0, h / 2 + 0.08, 0, { b: 0.028 }).box(w + 0.42, 0.11, 0.28, frame, 0, -h / 2 - 0.05, 0.12, { b: 0.022 }).board(0.055, h, 0.065, frame, 0, 0, 0, { b: 0.012 }).board(w, 0.055, 0.065, frame, 0, h * 0.08, 0, { b: 0.012 });
  if (accent) for (const s of [-1, 1]) { const x = s * (w / 2 + 0.35); S.board(0.42, h + 0.08, 0.055, accent, x, 0, 0, { b: 0.02, v: 0.86 }); for (let k = 0; k < 4; k++) S.board(0.31, (h - 0.16) / 4 - 0.03, 0.082, accent, x, -h / 2 + 0.08 + (k + 0.5) * (h - 0.16) / 4, 0, { b: 0.02, v: 1.06 }); }
  if (box) { S.box(w + 0.34, 0.20, 0.24, OAK, 0, -h / 2 - 0.21, 0.19, { b: 0.024 }); for (let i = 0; i < 13; i++) { const x = (i / 12 - 0.5) * (w + 0.22), y = -h / 2 - 0.12, z = 0.12 + r() * 0.16, q = 0.13 + r() * 0.10, a = r() * 3, k = 0.8 + r() * 0.5; for (let j = 0; j < 3; j++) { const b = a + j * 2.1; S.tri([x + Math.cos(b) * 0.09, y, z + Math.sin(b) * 0.09], [x + Math.cos(b + 2.1) * 0.09, y, z + Math.sin(b + 2.1) * 0.09], [x + (r() - 0.5) * 0.08, y + q, z + 0.05], rgb(LEAF), k * 0.5, k * 0.5, k * 1.3); }
      if (i % 2 === 0) { const c = BLOOMS[Math.floor(r() * BLOOMS.length)], Y = y + q + 0.02, Z = z + 0.07; S.lathe([[0.015, -0.045], [0.062, 0], [0.028, 0.045], [0, 0.05]], 5, c, x, Y, Z); } } }
}
// Points of an arched opening w wide and h high (its foot at 0, 0). pointed = gothic.
function archPoints(w, h, pointed, n = 6) {
  const R = pointed ? w : w / 2, hs = h - (pointed ? w * 0.866 : w / 2), P = [[-w / 2, 0], [w / 2, 0]]; if (pointed) { for (let i = 0; i <= n; i++) { const a = i / n * PI / 3; P.push([-w / 2 + Math.cos(a) * R, hs + Math.sin(a) * R]); } for (let i = 1; i <= n; i++) { const a = PI * 2 / 3 + i / n * PI / 3; P.push([w / 2 + Math.cos(a) * R, hs + Math.sin(a) * R]); } }
  else for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * PI; P.push([Math.cos(a) * R, hs + Math.sin(a) * R]); } return { P, hs, R };
}
// The stone frame of an arched opening: blocks up both sides and wedge stones over the top (S stands on the wall, foot at 0, 0).
function archFrame(S, r, { w, h, fw = 0.24, d = 0.14, b = 0.035, pointed = true, n = 3, hex, row = 0.5 }) {
  const { hs, R } = archPoints(w, h, pointed), J = Math.max(1, Math.round(hs / row)); const put = (at, u0, u1, v0, v1, k = 1) => { const [c, v] = stoneTint(hex, r, 0.08); S.raise(at, u0, u1, v0, v1, d * k, b, c, v); };
  for (const s of [-1, 1]) for (let i = 0; i < J; i++) { const e = i % 2 ? fw * 1.35 : fw; put((u, v, q) => [u, v, q], s < 0 ? -w / 2 - e : w / 2, s < 0 ? -w / 2 : w / 2 + e, i * hs / J, (i + 1) * hs / J); }
  const arc = (cx, a0, a1, m) => { for (let i = 0; i < m; i++) { const L = (a0 - a1) * R, at = (u, v, q) => { const a = a0 - u / R; return [cx + Math.cos(a) * (R + v), hs + Math.sin(a) * (R + v), q]; }, key = !pointed && i === (m - 1) / 2; put(at, i * L / m, (i + 1) * L / m, 0, fw * (key ? 1.5 : i % 2 ? 1.12 : 1), key ? 1.3 : 1); } };
  if (pointed) { arc(w / 2, PI, PI * 2 / 3, n); arc(-w / 2, PI / 3, 0, n); } else arc(0, PI, 0, n);
}
const paneGeo = {}; function archPane(w, h, pointed) { const k = `${w}|${h}|${pointed}`; return paneGeo[k] || (paneGeo[k] = new THREE.ShapeGeometry(new THREE.Shape(archPoints(w, h, pointed).P.map(([x, y]) => new THREE.Vector2(x, y))))); }
function castleWindow(S, G, M, r, { w = 1, h = 2, pointed = true, pane, hex }) {   // M = the foot of the window, z out of the wall
  S.at(M); archFrame(S, r, { w, h, pointed, hex, n: w > 1 ? 4 : 3 }); if (pane) G.add(archPane(w, h, pointed), pane, M.clone().multiply(T3(0, 0, 0.09)));
  else { const { P } = archPoints(w, h, pointed), c = rgb(GLASS), k = (y) => mix(0.28, 1.05, y / h); for (let i = 1; i < P.length - 1; i++) S.tri([...P[0], 0.09], [...P[i], 0.09], [...P[i + 1], 0.09], c, k(P[0][1]), k(P[i][1]), k(P[i + 1][1])); S.quad([-w * 0.34, h * 0.10, 0.096], [-w * 0.16, h * 0.10, 0.096], [w * 0.20, h * 0.66, 0.096], [w * 0.02, h * 0.66, 0.096], rgb(SHINE), 0.35, 0.35, 0.8, 0.8); }
  S.board(0.08, h * 0.93, 0.04, IRON, 0, h * 0.47, 0.08, { b: 0 }).board(w, 0.08, 0.04, IRON, 0, h * 0.36, 0.08, { b: 0 }).box(w + 0.66, 0.17, 0.36, hex, 0, -0.07, 0.12, { b: 0.04 });
}

// ---------- houses ----------
const WALL_STYLES = ['timber', 'plaster', 'brick', 'plank'];
// All choices about one house, drawn from the town's own random row (so towns keep their layout).
export function housePlan(P, r, { x, z, ry, lit, kind }) {
  const seed = Math.floor(Math.abs(x * 73.13 + z * 37.71 + 11) * 10) + 1; if (kind === 'hut') { const rad = 1.9 + r() * 0.9, hh = 2.3 + r() * 0.8; return { kind, x, z, ry, rad, hh, seed, lit, half: [rad, rad] }; }
  const style = WALL_STYLES[Math.floor(r() * WALL_STYLES.length)], wall = P.walls[Math.floor(r() * P.walls.length)], roof = P.roofs[Math.floor(r() * P.roofs.length)], two = r() < 0.4;
  const w = 4.2 + r() * 2.2, d = 4 + r() * 1.8, h1 = 3.2 + r() * 0.8, h2 = two ? 2.8 : 0, rh = 2.4 + r() * 1.4, ow = two ? w + 0.5 : w, od = two ? d + 0.5 : d, win = [];
  for (const side of [1, -1]) for (const [wx, wy, up] of [[-w * 0.27, h1 * 0.5, 0], [w * 0.27, h1 * 0.5, 0], ...(two ? [[-ow * 0.25, h1 + h2 * 0.45, 1], [ow * 0.25, h1 + h2 * 0.45, 1]] : [])]) { if (side > 0 && !up && Math.abs(wx) < 0.9) continue; if (r() < 0.15) continue; win.push([side > 0 ? 0 : 2, wx, wy, up]); }
  const q = rng(seed + 5); for (const k of [1, 3]) { if (q() < 0.75) win.push([k, (q() - 0.5) * d * 0.3, h1 * 0.5, 0]); if (two && q() < 0.8) win.push([k, (q() - 0.5) * d * 0.3, h1 + h2 * 0.45, 1]); }
  return { kind: 'house', x, z, ry, lit, style, wall, roof, two, w, d, h1, h2, rh, ow, od, win, seed, half: [w / 2, d / 2] };
}
function wallInto(S, r, style, len, h, hex, { fine, up, extra = 0, door = false }) {   // S stands on the wall: x along it from the middle
  const H = h + extra, posts = [-len / 2 + 0.13, len / 2 - 0.13];
  if (!fine) { S.panel(len, H, hex, { foot: up ? 0.8 : 0.62 }); if (style !== 'brick') { for (const x of posts) S.board(0.26, H, 0.06, style === 'plaster' ? 0x9a948c : TIMBER, x, H / 2, 0, { b: 0 }); S.board(len, 0.24, 0.07, TIMBER, 0, H - 0.12, 0, { b: 0 }); } return; }
  if (style === 'brick') { blocks(S, { len, h: H, block: 0.74, row: 0.40, hex, r, out: 0.05, bevel: 0.045, spread: 0.12, y0: up ? 3 : 0 }); return; }
  if (style === 'plank') { const n = Math.round(len / 0.40), P = (u, v, q) => [u - len / 2, v, q]; for (let i = 0; i < n; i++) { const [c, v] = stoneTint(hex, r, 0.12); S.raise(P, i * len / n, (i + 1) * len / n, 0, H, 0.045, 0.028, c, v * 0.92); } for (const y of [0.13, H - 0.12]) S.board(len, 0.22, 0.10, TIMBER, 0, y, 0, { b: 0.028 }); for (const x of posts) S.board(0.26, H, 0.11, TIMBER, x, H / 2, 0, { b: 0.03 }); return; }
  S.panel(len, H, hex, { foot: up ? 0.8 : 0.62, r });
  if (style === 'timber') {
    const t = (w, q, x, y, rz = 0, k = 0.085) => S.board(w, q, k, TIMBER, x, y, 0, { rz, b: 0.026, v: 0.92 + r() * 0.2 }), bay = len / 2 - 0.26; for (const x of posts) t(0.26, H, x, H / 2, 0, 0.11); t(len, 0.24, 0, 0.12, 0, 0.10); t(len, 0.24, 0, H - 0.12, 0, 0.10); { const y = h * 0.5 - 0.84, a = len / 2 - 0.25; if (door) for (const s of [-1, 1]) t(a - 0.6, 0.17, s * (0.6 + a) / 2, y); else t(a * 2, 0.17, 0, y); t(a * 2, 0.17, 0, h * 0.5 + 0.86); }
    for (const s of [-1, 1]) { const a = h * 0.5 - 0.92, L = Math.hypot(0.9, a - 0.2); t(0.16, L, s * (bay - 0.40), 0.22 + (a - 0.22) / 2, s * Math.atan2(0.75, a - 0.2)); if (!door) t(0.18, h - 0.4, s * 0.62, h / 2); const b0 = h * 0.5 + 0.95, b = H - 0.24 - b0; if (b > 0.35) t(0.15, Math.hypot(0.7, b), s * (bay - 0.36), b0 + b / 2, -s * Math.atan2(0.62, b)); }
  } else {   // plaster: corner stones and a few places where the bricks show
    const n = Math.max(3, Math.round(H / 0.44)), P = (u, v, q) => [u - len / 2, v, q]; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const e = (i + s) % 2 ? 0.58 : 0.36, [c, v] = stoneTint(0xa8a098, r, 0.10); S.raise(P, s ? len - e : 0, s ? len : e, i * H / n, (i + 1) * H / n, 0.06, 0.04, c, v * (i ? 1 : 0.8)); }
    for (let k = 0; k < 2; k++) { const x0 = (r() - 0.5) * (len - 2.4) - 0.5, y0 = k ? H - 0.75 : 0.62 + r() * 0.3, m = 2 + Math.floor(r() * 2); for (let j = 0; j < m; j++) for (let i = 0; i < 3 - (j % 2); i++) { const [c, v] = stoneTint(0xc07a58, r, 0.14), x = x0 + (i + (j % 2) * 0.5) * 0.36, y = y0 + j * 0.17 * (k ? -1 : 1); S.raise((u, q, d) => [u, q, d], x, x + 0.34, y, y + 0.155, 0.028, 0.022, c, v); } }
  }
}
function houseDoor(S, G, P, M, r, { fine, lit, accent }) {
  const w = 1.1, h = 2.08, hex = r() < 0.5 ? 0x7a4426 : accent; S.at(M);
  if (!fine) { S.board(w + 0.4, h + 0.24, 0.12, TIMBER, 0, (h + 0.24) / 2, 0, { b: 0 }).board(w, h - 0.1, 0.05, hex, 0, h / 2, 0.10, { b: 0 }).box(w + 0.7, 0.16, 0.7, P.stoneDark, 0, 0.08, 0.36); return; }
  for (let i = 0; i < 4; i++) S.board(w / 4, h - 0.16, 0.07, hex, (i - 1.5) * w / 4, 0.16 + (h - 0.16) / 2, 0, { b: 0.018, v: 0.9 + r() * 0.2 });
  for (const y of [0.52, h - 0.40]) S.board(w * 0.84, 0.09, 0.10, IRON, -0.05, y, 0, { b: 0.014 }); S.lathe([[0.02, -0.05], [0.055, 0], [0.02, 0.05]], 6, GOLD, w * 0.34, 1.1, 0.13);
  for (const s of [-1, 1]) S.box(0.2, h + 0.06, 0.22, TIMBER, s * (w / 2 + 0.09), (h + 0.06) / 2, 0.06, { b: 0.03 }); S.box(w + 0.66, 0.22, 0.27, TIMBER, 0, h + 0.17, 0.08, { b: 0.034 });
  S.box(w + 0.8, 0.16, 0.78, P.stoneDark, 0, 0.08, 0.38, { b: 0.045 }).box(w + 1.2, 0.08, 1.15, P.stoneDark, 0, 0.04, 0.58, { b: 0.03, v: 0.86 });
  if (r() < 0.6) {   // little tiled roof over the door
    for (const s of [-1, 1]) S.at(M).box(0.11, 0.11, 0.78, TIMBER, s * (w / 2 + 0.2), h + 0.36, 0.38, { b: 0.02 }).board(0.10, 0.72, 0.10, TIMBER, s * (w / 2 + 0.2), h + 0.05, 0.0, { b: 0.02 }).box(0.09, 0.09, 0.74, TIMBER, s * (w / 2 + 0.2), h + 0.08, 0.32, { b: 0.018, rx: -0.72 });
    tileSlope(S, M.clone().multiply(T3(0, h + 0.86, 0)).multiply(RY(-PI / 2)), { run: 0.92, drop: 0.46, len: w + 0.95, rows: 3, cols: 5, hex: P.roofs[Math.floor(r() * P.roofs.length)], r, thick: 0.06 }); S.at(M).quad([-w / 2 - 0.45, h + 0.83, 0.02], [-w / 2 - 0.45, h + 0.39, 0.86], [w / 2 + 0.45, h + 0.39, 0.86], [w / 2 + 0.45, h + 0.83, 0.02], rgb(TIMBER), 0.6);
  }
  S.at(M).box(0.05, 0.05, 0.32, IRON, w / 2 + 0.52, h + 0.34, 0.16).box(0.24, 0.05, 0.24, IRON, w / 2 + 0.52, h + 0.26, 0.30, { b: 0.012 }).box(0.2, 0.05, 0.2, IRON, w / 2 + 0.52, h - 0.12, 0.30); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(0.026, 0.34, 0.026, IRON, w / 2 + 0.52 + a * 0.09, h + 0.07, 0.30 + b * 0.09);
  const L = M.clone().multiply(T3(w / 2 + 0.52, h + 0.07, 0.30)); if (lit) G.add(new THREE.BoxGeometry(0.16, 0.3, 0.16), lampMat(P, 1.9), L); else S.box(0.16, 0.3, 0.16, 0xfff0c8, w / 2 + 0.52, h + 0.07, 0.30);
}
const lampMat = (P, ei) => mat(0x111111, { emissive: P.lamp, ei });
function buildHouse(S, G, P, H, fine) {
  const r = rng(H.seed), base = M4(H.x, 0, H.z, H.ry); if (H.kind === 'hut') return buildHut(S, G, P, H, r, base, fine);
  const { w, d, h1, h2, rh, two, style, ow, od } = H, h = h1 + h2, run = ow / 2 + 0.5, e = rh * 0.5 / run, accent = r() < 0.75 ? SHUTTERS[Math.floor(r() * SHUTTERS.length)] : null, tilt = Math.atan2(rh, run), L = Math.hypot(rh, run), pane = H.lit ? mat(0x111111, { emissive: P.window ?? 0xffcf3a, ei: 1.5 }) : null, roofK = base.clone().multiply(T3(0, h + rh, 0)), rough = (up) => ((style === 'brick' && !up) || style === 'plank' ? 0.045 : 0);
  for (let f = 0; f < (two ? 2 : 1); f++) { const W = f ? ow : w, D = f ? od : d, st = f && style === 'brick' ? 'timber' : style, top = f === (two ? 1 : 0); for (let k = 0; k < 4; k++) { S.at(face(base, k, (k % 2 ? W : D) / 2, f ? h1 : 0)); wallInto(S, r, st, k % 2 ? D : W, f ? h2 : h1, H.wall, { fine, up: f, extra: top && k % 2 ? e : 0, door: k === 0 && !f }); } }
  if (two) { S.at(base).box(ow + 0.06, 0.24, od + 0.06, TIMBER, 0, h1 + 0.02, 0, { b: fine ? 0.03 : 0, foot: 0.5 }); if (fine) for (const k of [0, 2]) { S.at(face(base, k, d / 2, h1 - 0.17)); for (let i = 0; i < 6; i++) S.box(0.17, 0.18, 0.44, TIMBER, (i - 2.5) * (w - 0.5) / 5, 0, 0.16, { b: 0.02 }); } }
  // foundation stones
  if (fine) for (let k = 0; k < 4; k++) { const len = (k % 2 ? d : w) + 0.24; S.at(face(base, k, (k % 2 ? w : d) / 2 + 0.12, -0.05)); blocks(S, { len, h: 0.54, block: 0.72, row: 0.54, hex: P.stoneDark, r, out: 0.05, bevel: 0.05, spread: 0.14, y0: 1.4 }); S.quad([-len / 2, 0.54, 0], [len / 2, 0.54, 0], [len / 2 - 0.12, 0.60, -0.12], [-len / 2 + 0.12, 0.60, -0.12], rgb(P.stoneDark), 0.9); }
  else S.at(base).box(w + 0.24, 0.52, d + 0.24, P.stoneDark, 0, 0.24, 0);
  // gables
  for (const k of [0, 2]) { const M = face(base, k, od / 2, h); S.at(M); const c = rgb(H.wall), q = style === 'brick' && !two, half = (y) => (y < e ? ow / 2 : ow / 2 * (rh - y) / (rh - e)); if (q && fine) blocks(S, { len: ow, h: rh, block: 0.74, row: 0.40, hex: H.wall, r, out: 0.05, bevel: 0.045, spread: 0.12, y0: 3, half: (y) => half(Math.min(rh, y + 0.2)) / (ow / 2) }); { const Y = [0, e, rh * 0.45, rh * 0.75, rh], K = [0.98, 1.0, 0.98, 0.86, 0.66], z = q ? -0.02 : 0; for (let i = 0; i < 4; i++) S.quad([-half(Y[i]), Y[i], z], [half(Y[i]), Y[i], z], [half(Y[i + 1]), Y[i + 1], z], [-half(Y[i + 1]), Y[i + 1], z], c, K[i], K[i], K[i + 1], K[i + 1]); }
    if (style !== 'brick' || two) { S.board(ow, 0.2, 0.09, TIMBER, 0, 0.1, 0, { b: fine ? 0.026 : 0 }); if (fine) S.board(0.2, rh * 0.42, 0.08, TIMBER, 0, rh * 0.76, 0, { b: 0.024 }).board(half(rh * 0.56) * 2, 0.17, 0.085, TIMBER, 0, rh * 0.56, 0, { b: 0.024 }); }
    houseWindow(S, G, M.clone().multiply(T3(0, rh * 0.30, style === 'brick' && !two ? 0.045 : 0)), { w: 0.62, h: 0.62, pane, r, fine }); }
  // roof: tiles, dark boards below, ridge, edge boards, rafter ends
  for (const s of [-1, 1]) {
    if (fine) tileSlope(S, roofK, { run, drop: rh, len: od + 0.8, rows: Math.round(L / 0.56), cols: Math.round((od + 0.8) / 0.62), hex: H.roof, r, side: s }); else flatSlope(S, roofK, { run, drop: rh, len: od + 0.8, rows: 6, cols: 4, hex: H.roof, r, side: s });
    S.at(roofK); const u = [0, -0.05, -od / 2 - 0.38], v = [s * run, -rh - 0.05, -od / 2 - 0.38], q = [u, v, [v[0], v[1], -v[2]], [0, -0.05, -u[2]]]; s > 0 ? S.quad(q[0], q[1], q[2], q[3], rgb(TIMBER), 0.42, 0.62, 0.62, 0.42) : S.quad(q[3], q[2], q[1], q[0], rgb(TIMBER), 0.42, 0.62, 0.62, 0.42);
    for (const z of [-1, 1]) S.box(L + 0.06, 0.26, 0.10, TIMBER, s * run / 2, -rh / 2 - 0.08, z * (od / 2 + 0.38), { rz: -s * tilt, b: fine ? 0.026 : 0 }); S.box(0.09, 0.17, od + 0.7, TIMBER, s * (run - 0.02), -rh - 0.05, 0, { b: fine ? 0.02 : 0 });
    if (fine) for (let i = 0; i < 6; i++) S.box(0.62, 0.13, 0.12, TIMBER, s * (ow / 2 + 0.18), -rh + e - 0.23, (i - 2.5) * (od - 0.3) / 5, { rz: -s * tilt });
  }
  ridge(S, roofK, od + 0.86, H.roof, r, fine); if (fine) for (const z of [-1, 1]) S.at(roofK).lathe([[0.05, 0], [0.09, 0.12], [0.05, 0.22], [0.10, 0.32], [0.04, 0.46], [0, 0.62]], 6, TIMBER, 0, 0.06, z * (od / 2 + 0.36));
  // chimney
  { const M = base.clone().multiply(T3(ow * 0.25, 0, -od * 0.18)), y0 = h + rh * 0.30, y1 = h + rh * 0.55 + 1.2, n = fine ? 5 : 1; S.at(M); for (let i = 0; i < n; i++) { const [c, v] = stoneTint(0xb0785e, r, 0.12), t = (y1 - y0) / n; S.box(0.8 + (fine ? (r() - 0.5) * 0.05 : 0), t, 0.8 + (fine ? (r() - 0.5) * 0.05 : 0), c, 0, y0 + (i + 0.5) * t, 0, { b: fine ? 0.04 : 0, v, ry: fine ? (r() - 0.5) * 0.06 : 0 }); } S.box(1.02, 0.2, 1.02, P.stoneDark, 0, y1 + 0.08, 0, { b: fine ? 0.045 : 0 }); if (fine) S.lathe([[0.17, 0], [0.20, 0.30], [0.24, 0.32], [0.24, 0.40], [0.14, 0.41], [0.12, 0.2]], 8, 0xc06a44, 0, y1 + 0.17, 0); }
  for (const [k, x, y, up] of H.win) { const out = (k % 2 ? (up ? ow : w) : up ? od : d) / 2; houseWindow(S, G, face(base, k, out, y).multiply(T3(x, 0, rough(up))), { pane, accent: k % 2 ? null : accent, r, fine, box: fine && k === 0 && r() < 0.5 }); }
  houseDoor(S, G, P, face(base, 0, d / 2 + rough(0)), r, { fine, lit: H.lit, accent: accent ?? 0x7a4426 });
}
function flatSlope(S, base, { run, drop, len, rows, cols, hex, r, side }) {   // far version of a tiled slope: stepped rows
  S.at(base); const L = Math.hypot(run, drop), nx = drop / L, ny = run / L, q = (i, h) => [side * (run * i / rows + nx * h), -drop * i / rows + ny * h]; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [c, v] = stoneTint(hex, r, 0.10), z0 = (j / cols - 0.5) * len, z1 = ((j + 1) / cols - 0.5) * len, a = q(i, 0.02), b = q(i + 1, 0.10), e = q(i + 1, -0.02), k = rgb(c); const f = (A, B, C, D, ...l) => (side < 0 ? S.quad(A, B, C, D, k, ...l) : S.quad(D, C, B, A, k, l[3], l[2], l[1], l[0])); f([...a, z0], [...b, z0], [...b, z1], [...a, z1], v * 0.78, v * 1.05, v * 1.05, v * 0.78); f([...b, z0], [...e, z0], [...e, z1], [...b, z1], v * 0.6); }
}
function ridge(S, base, len, hex, r, fine) {   // bent cap tiles along the top edge
  S.at(base); const n = fine ? Math.round(len / 0.5) : 1, t = len / n; for (let i = 0; i < n; i++) { const [c, v] = stoneTint(hex, r, 0.12), k = rgb(c), z0 = -len / 2 + i * t, z1 = z0 + t + (fine ? 0.04 : 0), A = [[-0.27, -0.16], [-0.13, 0.10], [0.13, 0.10], [0.27, -0.16]], B = fine ? A.map(([x, y]) => [x * 0.86, y - 0.035]) : A; const L = [0.8, 1.2, 0.9]; for (let j = 0; j < 3; j++) S.quad([...A[j + 1], z0], [...A[j], z0], [...B[j], z1], [...B[j + 1], z1], k, v * L[j] * 1.1, v * L[j] * 1.1, v * L[j] * 0.85, v * L[j] * 0.85); S.quad([...A[0], z0], [...A[1], z0], [...A[2], z0], [...A[3], z0], k, v * 0.7); if (i === n - 1) S.quad([...B[3], z1], [...B[2], z1], [...B[1], z1], [...B[0], z1], k, v * 0.7); }
}
function buildHut(S, G, P, H, r, base, fine) {   // round hut: upright planks and a thick straw roof
  const { rad, hh } = H, n = fine ? 0.38 : 1.2; S.at(base); blocks(S, { len: PI * 2 * rad, h: hh, at: (u, v, d) => { const a = u / rad, q = rad + d; return [Math.sin(a) * q, v, Math.cos(a) * q]; }, block: n, row: hh, hex: 0xc89a66, r, out: 0.05, bevel: 0.035, spread: 0.14, loop: true, y0: 2 });
  S.lathe([[rad + 0.16, 0], [rad + 0.16, 0.26], [rad + 0.02, 0.34]], fine ? 16 : 10, P.stoneDark); for (const y of [0.62, hh - 0.45]) S.lathe([[rad + 0.04, y], [rad + 0.10, y + 0.03], [rad + 0.10, y + 0.12], [rad + 0.04, y + 0.15]], fine ? 18 : 10, OAK);
  const R = rad * 1.55, T = rad * 1.45, tiers = fine ? 7 : 4, m = fine ? 62 : 24; S.lathe([[0.1, hh - 0.08], [R * 0.97, hh - 0.10], [0.05, hh + T * 0.98]], m, 0x9a7028, 0, 0, 0, { v: 0.95, light: () => 1 });
  for (let t = tiers - 1; t >= 0; t--) { const k0 = t / tiers, k1 = Math.min(1, (t + 1.25) / tiers), r0 = R * (1 - k0) + 0.10, r1 = R * (1 - k1) + 0.02, y0 = hh + T * k0 - 0.10, y1 = hh + T * k1 + 0.05, off = r(); for (let i = 0; i < m; i++) { const a0 = (i + off) / m * PI * 2, a1 = (i + 1 + off) / m * PI * 2, am = (a0 + a1) / 2, [c, v] = stoneTint(0xe2b04a, r, 0.22), k = rgb(c), p = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], tip = p(am + (r() - 0.5) * 0.06, r0 * (1.03 + r() * 0.06), y0 - 0.06 - r() * 0.24), A = p(a0, r0, y0 + 0.03), B = p(a1, r0, y0 + 0.03), C = p(a1, r1, y1), D = p(a0, r1, y1); S.quad(A, B, C, D, k, v * 0.92, v * 0.86, v * 0.42, v * 0.42); S.tri(A, tip, B, k, v * 0.92, v * 1.18, v * 0.86); S.tri(B, tip, A, k, v * 0.4); } }
  S.lathe([[0.22, 0], [0.26, 0.14], [0.12, 0.3], [0, 0.5]], 8, 0xc8962e, 0, hh + T * 0.98, 0);
  const D = base.clone().multiply(T3(0, 0, rad)); S.at(D).board(1.24, 1.98, 0.12, TIMBER, 0, 0.99, -0.02, { b: fine ? 0.03 : 0 }); if (fine) for (let i = 0; i < 3; i++) S.board(0.31, 1.76, 0.05, 0x9a6236, (i - 1) * 0.32, 0.92, 0.10, { b: 0.016, v: 0.9 + r() * 0.2 }); else S.board(0.96, 1.76, 0.05, 0x9a6236, 0, 0.92, 0.10, { b: 0 }); S.box(1.4, 0.14, 0.6, P.stoneDark, 0, 0.07, 0.34, { b: fine ? 0.04 : 0 });
  for (const s of [-1, 1]) houseWindow(S, G, base.clone().multiply(RY(s * 1.25)).multiply(T3(0, hh * 0.56, rad + 0.03)), { w: 0.6, h: 0.62, pane: H.lit && P.window ? mat(0x111111, { emissive: P.window, ei: 1.5 }) : null, frame: OAK, r, fine });
}
// Puts up a list of houses. Small groups are fully detailed; in towns only the houses near the camera are.
export function buildHouses(parent, P, plans) {
  const mats = [mat(0x111111, { emissive: P.window ?? 0xffcf3a, ei: 1.5 }), lampMat(P, 1.9)]; if (plans.length <= 14) { const S = new Painter(), G = new Batch(); for (const H of plans) buildHouse(S, G, P, H, true); S.build(parent); G.build(parent); return; }
  const cells = new Map(), C = 22; for (const H of plans) { const k = `${Math.floor(H.x / C)},${Math.floor(H.z / C)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(H); }
  for (const list of cells.values()) { const x = list.reduce((s, H) => s + H.x, 0) / list.length, z = list.reduce((s, H) => s + H.z, 0) / list.length, R = Math.max(...list.map((H) => Math.hypot(H.x - x, H.z - z))) + 3, far = new THREE.Group(), S = new Painter(), G = new Batch(); for (const H of list) buildHouse(S, G, P, H, false); S.build(far); G.build(far); parent.add(new Detail({ x, y: 3, z, radius: R, far, materials: mats, near: (s, g) => { for (const H of list) buildHouse(s, g, P, H, true); } })); }
}
// Where grass must not grow: under every house and its doorstep.
export const houseBoxes = (plans) => plans.flatMap((H) => [[H.x, H.z, H.half[0], H.half[1], H.ry], [H.x + Math.sin(H.ry) * (H.half[1] + 0.55), H.z + Math.cos(H.ry) * (H.half[1] + 0.55), 0.95, 0.5, H.ry]]);
// Scatter houses in a ring around a centre. `avoid(x,z)` returns true to keep a spot empty.
// kind: 'house' | 'hut' | 'mix'. lit: fraction of houses with glowing yellow windows, by day too (0 = dark glass). spacing: min distance.
// Returns { group, spots: [[x, z], ...], boxes: [[x, z, half width, half depth, ry], ...] } (boxes: for grassField, so no grass grows indoors).
export function village(scene, { center = [0, 0], inner = 50, outer = 140, count = 160, mode = 'night', kind = 'house', lit = 0.8, avoid = () => false, spacing = 8, faceTo, seed = 5 } = {}) {
  const P = PALETTE[mode] || PALETTE.night, r = rng(seed), spots = [], plans = [];
  const grid = new Map(), key = (x, z) => `${Math.floor(x / spacing)},${Math.floor(z / spacing)}`;
  const near = (x, z) => { const gx = Math.floor(x / spacing), gz = Math.floor(z / spacing);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [sx, sz] of grid.get(`${gx + i},${gz + j}`) || []) if (Math.hypot(sx - x, sz - z) < spacing) return true; return false; };
  let tries = 0;
  while (spots.length < count && tries++ < count * 30) {
    const a = r() * Math.PI * 2, d = Math.sqrt(inner * inner + r() * (outer * outer - inner * inner)), x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
    if (avoid(x, z) || near(x, z)) continue;
    spots.push([x, z]); const k0 = key(x, z); if (!grid.has(k0)) grid.set(k0, []); grid.get(k0).push([x, z]);
    const k = kind === 'mix' ? (r() < 0.45 ? 'hut' : 'house') : kind, ry = faceTo ? faceTo(x, z) : Math.atan2(center[0] - x, center[1] - z) + (r() - 0.5) * 0.6;
    plans.push(housePlan(P, r, { x, z, ry, lit: r() < lit, kind: k }));
  }
  const g = new THREE.Group(); buildHouses(g, P, plans); scene.add(g);
  return { group: g, spots, boxes: houseBoxes(plans) };
}

// ---------- castle ----------
const round = (x, z, rad) => (u, v, d) => { const q = (typeof rad === 'function' ? rad(v) : rad) + d, a = u / (typeof rad === 'function' ? rad(0) : rad); return [x + Math.sin(a) * q, v, z + Math.cos(a) * q]; };
function towerInto(S, G, P, base, { x, z, r, h, stone, roof, win, seed, roofH = 1.4, windows = true, flag = 0xc8282a }) {
  const rr = rng(seed), q = rng(seed * 3 + 1), at = (y, rad) => { const f = round(x, z, rad); return (u, v, d) => { const p = f(u, v, d); p[1] += y; return p; }; }; S.at(base);
  blocks(S, { len: PI * 2 * r * 1.04, h, at: round(x, z, (v) => r * mix(1.04, 1, v / h)), block: 1.15, row: 0.66, hex: stone, r: q, out: 0.06, bevel: 0.06, loop: true });
  blocks(S, { len: PI * 2 * r * 1.2, h: 1.5, at: at(0, r * 1.18), block: 1.3, row: 0.75, hex: P.stoneDark, r: q, out: 0.08, bevel: 0.08, loop: true, y0: 0.6 }); S.lathe([[r * 1.18, 1.5], [r * 1.02, 1.78]], 20, P.stoneDark, x, 0, z, { v: 1.05, light: () => 1 });
  S.lathe([[r * 1.0, 0], [r * 1.09, 0.06], [r * 1.09, 0.32], [r * 1.0, 0.38]], 20, P.stoneDark, x, h * 0.55 - 0.18, z);
  const n = Math.max(8, Math.round(r * 4)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = stoneTint(P.stoneDark, q)[0]; S.box(0.44, 0.34, 0.34, c, x + Math.sin(a) * r * 1.05, h - 0.72, z + Math.cos(a) * r * 1.05, { ry: a, b: 0.045 }).box(0.44, 0.34, 0.56, c, x + Math.sin(a) * r * 1.10, h - 0.40, z + Math.cos(a) * r * 1.10, { ry: a, b: 0.045 }); }
  S.lathe([[r * 0.98, h - 0.28], [r * 1.2, h - 0.24]], 20, P.stoneDark, x, 0, z, { v: 0.6 }); blocks(S, { len: PI * 2 * r * 1.2, h: 1.0, at: at(h - 0.24, r * 1.19), block: 0.9, row: 0.5, hex: stone, r: q, loop: true, y0: 3 });
  const coneH = r * roofH * 2.2; coneRoof(S, { x, y: h + 0.76, z, radius: r * 1.34, h: coneH, hex: roof, seg: Math.round(r * 5 + 8), rows: Math.round(coneH / 0.85), r: q }); flagInto(S, G, { x, y: h + 0.8 + coneH - 0.2, z, color: flag, pole: 2.6, size: 1.2 });
  if (!windows) return;
  for (let y = 3.6; y < h - 2.5; y += 4.4) for (let k = 0; k < 4; k++) { if (rr() < 0.22) continue; const a = k / 4 * PI * 2 + rr() * 0.6; castleWindow(S, G, base.clone().multiply(M4(x + Math.sin(a) * (r + 0.05), y, z + Math.cos(a) * (r + 0.05), a)), q, { w: 0.85, h: 1.8, pane: paneMat(win), hex: P.stoneDark }); S.at(base); }
}
function curtainWall(S, P, base, r, { x1, z1, x2, z2, h, t = 1.8, stone }) {
  const len = Math.hypot(x2 - x1, z2 - z1), M = base.clone().multiply(M4((x1 + x2) / 2, 0, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1)));
  for (const k of [1, 3]) { S.at(face(M, k, t / 2)); blocks(S, { len, h, block: 1.25, row: 0.7, hex: stone, r }); S.at(face(M, k, t / 2 + 0.22, h - 0.36)).board(len, 0.5, 0.05, P.stoneDark, 0, 0.25, 0, { b: 0.05 }).quad([-len / 2, 0, 0], [-len / 2, 0, -0.24], [len / 2, 0, -0.24], [len / 2, 0, 0], rgb(P.stoneDark), 0.5); }
  S.at(M).quad([-t / 2 - 0.26, h + 0.14, len / 2], [t / 2 + 0.26, h + 0.14, len / 2], [t / 2 + 0.26, h + 0.14, -len / 2], [-t / 2 - 0.26, h + 0.14, -len / 2], rgb(P.stoneDark), 1.05);
  for (let s = -len / 2 + 0.7; s <= len / 2 - 0.7; s += 1.7) for (const side of [-1, 1]) { const [c, v] = stoneTint(stone, r); S.box(0.5, 1.0, 1.0, c, side * (t / 2), h + 0.62, s, { b: 0.07, v }); }
}
// A big fairy-tale castle: curtain wall with corner towers, gatehouse with portcullis, a keep and a tall spire.
// About 3.3 Ohm-heights per 20 units; default footprint ~36 x 36.
export function castle(scene, { x = 0, z = 0, rotY = 0, scale = 1, mode = 'night', seed = 4, stone, roof, window: win } = {}) {
  const P = PALETTE[mode] || PALETTE.night; stone = stone ?? P.stone; roof = roof ?? P.roof; if (win === undefined) win = P.window;            // null = dark glass (daytime)
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(scale); scene.add(g);
  const E = new THREE.Matrix4(), R = 18, q = rng(seed * 13 + 3), corners = [[-R, -R], [R, -R], [R, R], [-R, R]], part = (fn) => { const S = new Painter(8192), G = new Batch(); fn(S, G); S.build(g); G.build(g); };
  const tower = (o) => part((S, G) => towerInto(S, G, P, E, { stone, roof, win, ...o }));
  corners.forEach(([cx, cz], i) => tower({ x: cx, z: cz, r: 3.2, h: 15, seed: seed + i, flag: i % 2 ? 0x2a4ac8 : 0xc8282a }));
  for (let i = 0; i < 4; i++) { const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4]; part((S) => curtainWall(S, P, E, q, { x1: ax, z1: az, x2: bx, z2: bz, h: 8.5, stone })); }
  // gatehouse: two small towers, arch, portcullis, wooden doors, lanterns
  for (const sx of [-5, 5]) tower({ x: sx, z: R + 0.6, r: 1.9, h: 13.5, seed: seed + 20 + sx, windows: false });
  part((S, G) => {
    const C = M4(0, 0, R); for (let k = 0; k < 4; k++) { const len = k % 2 ? 3.4 : 9; S.at(face(C, k, k % 2 ? 4.5 : 1.7)); blocks(S, { len, h: 12, block: 1.2, row: 0.68, hex: stone, r: q }); } S.at(C).box(9.5, 0.5, 3.9, P.stoneDark, 0, 12.1, 0, { b: 0.07 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) S.box(0.95, 0.95, 0.5, stone, (i - 2.5) * 1.62, 12.8, s * 1.7, { b: 0.07 });
    const F = M4(0, 0, R + 1.72); S.at(F); const { P: A } = archPoints(4.4, 6.6, false, 8); for (let i = 1; i < A.length - 1; i++) S.tri([...A[0], 0.05], [...A[i], 0.05], [...A[i + 1], 0.05], rgb(0x4a2e1a), 0.5, 0.75, 0.75);
    for (let i = 0; i < 8; i++) { const X = (i - 3.5) * 0.55, Y = 4.4 + Math.sqrt(Math.max(0, 2.2 * 2.2 - Math.pow(Math.abs(X) + 0.27, 2))); S.board(0.55, Y, 0.06, 0x6a4226, X, Y / 2, 0.05, { b: 0.03, v: 0.85 + q() * 0.25 }); } for (const y of [1.0, 3.9]) S.board(4.3, 0.26, 0.05, IRON, 0, y, 0.11, { b: 0.02 });
    for (let i = -2; i <= 2; i++) { const Y = 4.4 + Math.sqrt(2.2 * 2.2 - i * i * 0.64); S.board(0.15, Y - 0.9, 0.10, IRON, i * 0.8, 0.9 + (Y - 0.9) / 2, 0.18, { b: 0.03 }).lathe([[0, -0.32], [0.1, 0]], 4, IRON, i * 0.8, 0.9, 0.23); } for (let j = 0; j < 4; j++) S.board(4.3, 0.15, 0.10, IRON, 0, 1.6 + j * 1.3, 0.20, { b: 0.03 });
    archFrame(S, q, { w: 4.4, h: 6.6, fw: 0.72, d: 0.42, b: 0.07, pointed: false, n: 13, hex: P.stoneDark, row: 0.74 });
    for (const sx of [-3.3, 3.3]) { S.box(0.16, 0.16, 0.5, IRON, sx, 5.15, 0.2, { b: 0.03 }).box(0.58, 0.1, 0.58, IRON, sx, 5.0, 0.42, { b: 0.03 }).box(0.5, 0.1, 0.5, IRON, sx, 4.22, 0.42, { b: 0.03 }); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(0.06, 0.72, 0.06, IRON, sx + a * 0.22, 4.6, 0.42 + b * 0.22); G.add(new THREE.BoxGeometry(0.4, 0.66, 0.4), mode === 'day' ? mat(0xfff2d0, { emissive: P.lamp, ei: 0.3 }) : lampMat(P, 2.2), F.clone().multiply(T3(sx, 4.6, 0.42))); }
  });
  // keep
  part((S, G) => {
    const C = M4(0, 0, -2), pane = paneMat(win), W = 16, D = 12, H = 20; for (let k = 0; k < 4; k++) { const len = k % 2 ? D : W; S.at(face(C, k, (k % 2 ? W : D) / 2)); blocks(S, { len, h: H, block: 1.25, row: 0.68, hex: stone, r: q }); }
    S.at(C).box(W + 0.5, 0.42, D + 0.5, P.stoneDark, 0, 10.5, 0, { b: 0.08 }).box(W + 0.6, 0.6, D + 0.6, P.stoneDark, 0, 20, 0, { b: 0.1 }).box(W + 0.5, 1.2, D + 0.5, P.stoneDark, 0, 0.6, 0, { b: 0.12 });
    const run = 8.6, rh = 7.5, len = 12.8, K = M4(0, 20.3 + rh, -2), L = Math.hypot(run, rh); for (const s of [-1, 1]) { tileSlope(S, K, { run, drop: rh, len, rows: 16, cols: 15, hex: roof, r: q, side: s, thick: 0.13 }); S.at(K); const u = [0, -0.06, -len / 2 + 0.02], v = [s * run, -rh - 0.06, -len / 2 + 0.02], a = [u, v, [v[0], v[1], -v[2]], [0, -0.06, -u[2]]]; s > 0 ? S.quad(a[0], a[1], a[2], a[3], rgb(TIMBER), 0.5) : S.quad(a[3], a[2], a[1], a[0], rgb(TIMBER), 0.5); for (const e of [-1, 1]) S.box(L + 0.1, 0.42, 0.18, P.stoneDark, s * run / 2, -rh / 2 - 0.10, e * (len / 2 + 0.02), { rz: -s * Math.atan2(rh, run), b: 0.05 }); }
    ridge(S, K, len + 0.1, roof, q, true); for (const k of [0, 2]) { S.at(face(C, k, D / 2 + 0.1, 20.3)); const c = rgb(stone); S.tri([-8.1, 0, -0.02], [8.1, 0, -0.02], [0, 7.1, -0.02], c, 0.9, 0.9, 0.7); blocks(S, { len: 16.2, h: 7.05, block: 1.2, row: 0.68, hex: stone, r: q, y0: 3, half: (y) => Math.max(0, 1 - (y + 0.36) / 7.1) }); }
    for (const [gx, gy, gw, gh] of [[0, 21.2, 1.3, 2.6], [-3.4, 20.9, 0.8, 1.4], [3.4, 20.9, 0.8, 1.4]]) castleWindow(S, G, M4(gx, gy, 4.16), q, { w: gw, h: gh, pane, hex: P.stoneDark });
    const rr = rng(seed * 7), O = { w: 1.1, h: 2.3, pane, hex: P.stoneDark }; for (let y = 3; y < 18; y += 4.8) for (let xx = -6; xx <= 6; xx += 3) { if (rr() < 0.25) continue; castleWindow(S, G, M4(xx, y, 4.05), q, O); }
    for (let y = 3; y < 18; y += 4.8) for (const zz of [-5, 1]) for (const sx of [-1, 1]) { if (rr() < 0.35) continue; castleWindow(S, G, M4(sx * 8.05, y, zz - 2 + 3, sx * PI / 2), q, O); }
  });
  tower({ x: -6, z: 4, r: 2.4, h: 27, seed: seed + 11 });
  tower({ x: 6.5, z: -6, r: 3.3, h: 39, seed: seed + 12, roofH: 1.9, flag: 0xd8a020 });   // spire
  tower({ x: 7.2, z: 4.6, r: 1.8, h: 24, seed: seed + 13, flag: 0x2a4ac8 });
  tower({ x: -7.5, z: -7, r: 2.0, h: 30, seed: seed + 14 });
  const toWorld = (v) => v.multiplyScalar(scale).applyAxisAngle(V(0, 1, 0), rotY).add(V(x, 0, z));
  return { group: g, spireTop: toWorld(V(6.5, 39 + 0.8 + 3.3 * 1.9 * 2.2, -6)), gate: toWorld(V(0, 0, R + 1.8)) };
}

// Castle walls to put anywhere: walls [[x1, z1, x2, z2]], round towers [{ x, z, r, h, roofH, flag }] and great gates [{ x, z, ry, open, h }]
// (two tall towers with a bridge high above the road; `open` = half the free width). In metres, like everything here. Every piece is a group of its own
// that stands on the ground (pieces: [{ group, x, z, kind }]), so it can be crushed or moved.
export function rampart(scene, { walls = [], towers = [], gates = [], h = 8.5, mode = 'night', seed = 9, stone, roof, window: win, banner = 0xb8242c } = {}) {
  const P = PALETTE[mode] || PALETTE.night, I = new THREE.Matrix4(), root = new THREE.Group(), pieces = []; stone = stone ?? P.stone; roof = roof ?? P.roof; if (win === undefined) win = P.window; scene.add(root);
  const piece = (kind, x, z, ry, fn) => { const g = new THREE.Group(), S = new Painter(8192), G = new Batch(); g.position.set(x, 0, z); g.rotation.y = ry; fn(S, G); S.build(g); G.build(g); root.add(g); pieces.push({ group: g, x, z, kind }); };
  walls.forEach(([x1, z1, x2, z2, hh = h], i) => piece('wall', (x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1), (S) => { const l = Math.hypot(x2 - x1, z2 - z1) / 2; curtainWall(S, P, I, rng(seed + i * 7), { x1: 0, z1: -l, x2: 0, z2: l, h: hh, stone }); }));
  towers.forEach(({ x, z, r = 3.2, h: th = 15, roofH = 1.4, flag = 0xc8282a }, i) => piece('tower', x, z, 0, (S, G) => towerInto(S, G, P, I, { x: 0, z: 0, r, h: th, stone, roof, win, seed: seed + 40 + i, roofH, flag })));
  gates.forEach(({ x = 0, z = 0, ry = 0, open = 6, r = 3.5, h: gh = 24, deck = 14.5 }, i) => {
    const c = open + r * 1.22; for (const s of [-1, 1]) piece('gate', x + Math.cos(ry) * s * c, z - Math.sin(ry) * s * c, ry, (S, G) => { towerInto(S, G, P, I, { x: 0, z: 0, r, h: gh, stone, roof, win, seed: seed + 60 + i * 2 + (s > 0 ? 1 : 0), roofH: 1.6, flag: s > 0 ? 0x2a4ac8 : 0xc8282a });
      for (const k of [1, -1]) { const y = gh * 0.52, M = M4(0, y, k * (r * 1.10 + 0.05), k > 0 ? 0 : PI); S.at(M).board(2.3, 6.4, 0.07, banner, 0, 0, 0, { b: 0.03 }).board(2.7, 0.26, 0.22, GOLD, 0, 3.3, 0, { b: 0.05 }).board(2.3, 0.22, 0.10, GOLD, 0, -3.0, 0, { b: 0.03 }); S.tri([-1.15, -3.2, 0.06], [0, -4.4, 0.06], [1.15, -3.2, 0.06], rgb(banner), 0.9); S.board(1.1, 1.1, 0.12, GOLD, 0, 0.6, 0, { rz: PI / 4, b: 0.05 }).board(0.5, 0.5, 0.16, banner, 0, 0.6, 0, { rz: PI / 4, b: 0.03 }); } });
    piece('gate', x, z, ry, (S, G) => { const q = rng(seed + 80 + i), W = 2 * (c - r * 0.8), t = 3.0, H = 3.4, n = 11, Ro = open + 0.9;      // the bridge: a flat arch of wedge stones carries a wall with battlements
      for (const k of [0, 2]) { const F = face(M4(0, deck, 0), k, t / 2); S.at(F); blocks(S, { len: W, h: H, block: 1.2, row: 0.68, hex: stone, r: q }); S.board(W, 0.4, 0.14, P.stoneDark, 0, 0.2, 0, { b: 0.05 }).board(W, 0.4, 0.14, P.stoneDark, 0, H - 0.1, 0, { b: 0.05 }); for (const a of [-1, 1]) castleWindow(S, G, F.clone().multiply(T3(a * open * 0.55, 0.95, 0.02)), q, { w: 0.8, h: 1.5, pane: paneMat(win), hex: P.stoneDark }); S.at(F).board(1.7, 1.7, 0.16, GOLD, 0, 1.75, 0.04, { rz: PI / 4, b: 0.06 }).board(0.9, 0.9, 0.2, banner, 0, 1.75, 0.04, { rz: PI / 4, b: 0.04 }); }
      S.at(M4(0, deck, 0)); S.box(W, 0.3, t + 0.5, P.stoneDark, 0, H + 0.1, 0, { b: 0.05 }).quad([-W / 2, 0, -t / 2], [W / 2, 0, -t / 2], [W / 2, 0, t / 2], [-W / 2, 0, t / 2], rgb(P.stoneDark), 0.45); for (let a = -W / 2 + 0.8; a < W / 2; a += 1.7) for (const k of [-1, 1]) { const [cc, v] = stoneTint(stone, q); S.box(1.0, 1.0, 0.5, cc, a, H + 0.74, k * (t / 2 + 0.05), { b: 0.07, v }); }
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const [cc, v] = stoneTint(P.stoneDark, q), w = 3.4 - j * 0.85; S.box(w, 0.78, t * 0.9, cc, s * (Ro + 0.2 - w / 2), -0.4 - j * 0.8, 0, { b: 0.07, v }); } void n; }); });
  return { root, pieces };
}

// ---------- street lamps ----------
// Stone foot, iron post and a glowing lantern. Batched, no real lights (the glow + bloom does the work).
export function lampPosts(scene, { positions, mode = 'night', height = 4.2 } = {}) {
  const P = PALETTE[mode] || PALETTE.night, glow = mode === 'night' ? mat(0x111111, { emissive: P.lamp, ei: 2.0 }) : mat(0xfff2d0, { emissive: P.lamp, ei: 0.3 }), g = new THREE.Group(), h = height, S = new Painter(), G = new Batch();
  positions.forEach(([x, z], i) => {
    const M = M4(x, 0, z, (i * 2.399) % 0.5); S.at(M).box(0.48, 0.30, 0.48, P.stoneDark, 0, 0.15, 0, { b: 0.05 });
    S.lathe([[0.15, 0.30], [0.16, 0.40], [0.09, 0.54], [0.065, 0.72], [0.055, h - 0.42], [0.10, h - 0.36], [0.055, h - 0.28], [0.07, h - 0.14], [0.20, h - 0.05], [0.21, h]], 7, IRON);
    for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(0.045, 0.52, 0.045, IRON, a * 0.185, h + 0.26, b * 0.185); S.lathe([[0.22, 0.50], [0.36, 0.52], [0.35, 0.57], [0.12, 0.78], [0.05, 0.84], [0.075, 0.90], [0, 0.98]], 4, IRON, 0, h, 0, { a0: PI / 4 });
    G.add(new THREE.BoxGeometry(0.33, 0.50, 0.33), glow, M.clone().multiply(T3(0, h + 0.26, 0)));
  });
  S.build(g); G.build(g); scene.add(g); return g;
}

// ---------- roads and squares ----------
// Round plaza (the stage in front of the castle): real paving stones in rings, a raised stone rim and a ring of lamps.
export function plaza(scene, { x = 0, z = 0, radius = 16, mode = 'night', ring = true, lamps = 10, seed = 3 } = {}) {
  const P = PALETTE[mode] || PALETTE.night, g = new THREE.Group(), S = new Painter(8192); g.position.set(x, 0, z);
  const n = Math.max(3, Math.round(radius / 0.95)), dark = new Set([1, Math.round(n * 0.47), n - 1]); paveRing(S, { r1: radius, size: radius / n, y: 0.05, h: 0.05, bevel: 0.034, gap: 0.024, color: dim(P.plaza, 0.72), band: (k) => (dark.has(k) ? dim(P.stoneDark, 0.92) : null), seed, wobble: 0.006, spread: 0.15 });
  const base = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), mat(0x4a4650, { rough: 0.95 })); base.rotation.x = -PI / 2; base.position.y = 0.008; base.receiveShadow = true; g.add(base);
  if (ring) kerbRing(S, { r: radius + 0.12, w: 0.62, y0: 0, y1: 0.42, block: 1.35, bevel: 0.07, color: P.stoneDark, seed: seed + 4 });
  S.build(g, { castShadow: ring }); scene.add(g);
  if (lamps) lampPosts(scene, { mode, positions: Array.from({ length: lamps }, (_, i) => { const a = (i / lamps) * Math.PI * 2 + 0.3; return [x + Math.cos(a) * (radius + 1.4), z + Math.sin(a) * (radius + 1.4)]; }) });
  return g;
}
// Cobblestone ring roads and straight spokes. Real stones near the camera, a painted road further away.
// Returns isRoad(x,z,margin) and lamp spots along the roads.
export function roads(scene, { mode = 'night', center = [0, 0], rings = [60, 105], ringWidth = 6, spokes = 8, spokeFrom = 20, spokeTo = 150, width = 6, extra = [], lampEvery = 14, seed = 3 } = {}) {
  const P = PALETTE[mode] || PALETTE.night, g = new THREE.Group(), lamps = [], [cx, cz] = center, flat = (geo, m) => { const o = new THREE.Mesh(geo, m); o.rotation.x = -PI / 2; o.receiveShadow = true; g.add(o); return o; }, look = { size: 0.78, y: 0.05, h: 0.05, gap: 0.022, bevel: 0.032, color: dim(P.road, 0.80), wobble: 0.006, spread: 0.15 }, near = (x, z, radius, fill) => g.add(new Detail({ x, z, radius, px: 62, castShadow: false, near: fill }));
  for (const R of rings) {
    const o = flat(new THREE.RingGeometry(R - ringWidth / 2, R + ringWidth / 2, 128, 1), cobbleMat(dim(P.road, 0.86), R / 3, R / 3)); o.position.set(cx, 0.014, cz);
    const n = Math.floor((2 * PI * R) / lampEvery); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; for (const s of [-1, 1]) lamps.push([cx + Math.cos(a) * (R + s * (ringWidth / 2 + 0.8)), cz + Math.sin(a) * (R + s * (ringWidth / 2 + 0.8))]); }
    const m = Math.round(2 * PI * R / 10); for (let i = 0; i < m; i++) { const a0 = i / m * PI * 2, a1 = (i + 1) / m * PI * 2, am = (a0 + a1) / 2; near(cx + Math.cos(am) * R, cz + Math.sin(am) * R, 6.5, (S) => { const o2 = { x: cx, z: cz, a0, a1, seed: seed + i * 7 + R }; paveArc(S, { ...look, ...o2, r0: R - ringWidth / 2 + 0.45, r1: R + ringWidth / 2 - 0.45 }); for (const s of [-1, 1]) paveArc(S, { ...look, ...o2, r0: R + s * (ringWidth / 2 - 0.225) - 0.225, r1: R + s * (ringWidth / 2 - 0.225) + 0.225, size: 0.45, long: 2.4, y: 0.09, h: 0.09, color: P.stoneDark }); }); }
  }
  const segs = [];
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * PI * 2 + PI / spokes; segs.push([cx + Math.cos(a) * spokeFrom, cz + Math.sin(a) * spokeFrom, cx + Math.cos(a) * spokeTo, cz + Math.sin(a) * spokeTo, width]); }
  for (const e of extra) segs.push([...e.slice(0, 4), e[4] ?? width]);
  const onRing = (x, z, m = 0) => rings.some((R) => Math.abs(Math.hypot(x - cx, z - cz) - R) < ringWidth / 2 + m);
  segs.forEach(([x1, z1, x2, z2, w], si) => {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1), o = flat(new THREE.PlaneGeometry(w, len), roadMat(dim(P.road, 0.86), Math.max(1, Math.round(len / w)))); o.rotation.z = ang; o.position.set((x1 + x2) / 2, 0.018, (z1 + z2) / 2);
    const n = Math.floor(len / lampEvery); for (let i = 1; i < n; i++) { const k = i / n, x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k; for (const s of [-1, 1]) lamps.push([x + Math.cos(ang) * s * (w / 2 + 0.8), z - Math.sin(ang) * s * (w / 2 + 0.8)]); }
    const m = Math.max(1, Math.round(len / 9)), l = len / m; for (let i = 0; i < m; i++) { const k = (i + 0.5) / m, x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k, rot = { x, z, l, ry: ang, seed: seed + si * 31 + i * 5 }; near(x, z, 6, (S) => { paveRect(S, { ...look, ...rot, w: w - 0.9, skip: (a, b) => onRing(a, b, 0.3) }); for (const s of [-1, 1]) paveRect(S, { ...look, ...rot, x: x + Math.cos(ang) * s * (w / 2 - 0.225), z: z - Math.sin(ang) * s * (w / 2 - 0.225), w: 0.45, size: 1.1, y: 0.09, h: 0.09, color: P.stoneDark, skip: (a, b) => onRing(a, b, 0.2) }); }); }
  });
  scene.add(g);
  const isRoad = (x, z, margin = 1) => {
    if (rings.some((R) => Math.abs(Math.hypot(x - cx, z - cz) - R) < ringWidth / 2 + margin)) return true;
    return segs.some(([x1, z1, x2, z2, w]) => { const vx = x2 - x1, vz = z2 - z1, L2 = vx * vx + vz * vz, k = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / L2)); return Math.hypot(x - (x1 + vx * k), z - (z1 + vz * k)) < w / 2 + margin; });
  };
  return { group: g, isRoad, lamps };
}
