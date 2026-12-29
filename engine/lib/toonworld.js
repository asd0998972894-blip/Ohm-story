// Toon world: the channel's stylized "Roblox-cinematic" world (chosen by the user from a reference clip).
// Sharp, hand-crafted, toy-like sets: real bevelled stones, tiles and beams (lib/masonry.js), grass made of real blades, leafy trees,
// chiselled rocks and ridged mountains (lib/flora.js), soft cinematic light, glowing windows and lamps, painterly swirling sky,
// ground mist, a light depth of field, and big glowing magic VFX (magic circles, beams, vortex, rift, lightning, fire).
// Style guide: docs/style/toon_world_style.md. Example shots: shots/test_toon_castle_night.js, shots/test_toon_village_day.js
//
// Everything is deterministic: pass seeds, and drive animation only from t.
// Call toon.tick(t) once per frame (sky, flags, mist, vortex, rift and magic circles read the shared time).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { rng } from './stage.js';
import { toonGround, mountains, toonTrees, bushes, rocks, grassField } from './flora.js';
export { toonGround, mountains, toonTrees, bushes, rocks, grassField, GRASS } from './flora.js';
import { Batch, Painter, M4, paveRect } from './masonry.js';
export { Painter, paveRing, paveRect, kerbRing, stonePillar, stoneArch } from './masonry.js';
import { roads, plaza, lampPosts, castle, village, housePlan, buildHouses, houseBoxes, Detail } from './buildings.js';
export { roads, plaza, lampPosts, castle, village } from './buildings.js';

// ---------- noise (deterministic simplex + fbm) ----------
export function createNoise2D(seed = 1) {
  const perm = new Uint8Array(512);
  let s = seed;
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const G2 = (3 - Math.sqrt(3)) / 6, F2 = 0.5 * (Math.sqrt(3) - 1);
  const grad = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  return (x, y) => {
    const s0 = (x + y) * F2, i = Math.floor(x + s0), j = Math.floor(y + s0);
    const t0 = (i + j) * G2, x0 = x - (i - t0), y0 = y - (j - t0);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0, t;
    if ((t = 0.5 - x0 * x0 - y0 * y0) > 0) { const g = grad[perm[ii + perm[jj]] & 7]; n += t ** 4 * (g[0] * x0 + g[1] * y0); }
    if ((t = 0.5 - x1 * x1 - y1 * y1) > 0) { const g = grad[perm[ii + i1 + perm[jj + j1]] & 7]; n += t ** 4 * (g[0] * x1 + g[1] * y1); }
    if ((t = 0.5 - x2 * x2 - y2 * y2) > 0) { const g = grad[perm[ii + 1 + perm[jj + 1]] & 7]; n += t ** 4 * (g[0] * x2 + g[1] * y2); }
    return 70 * n;
  };
}
export function fbm(noise, x, y, oct = 5, lac = 2, gain = 0.5) {
  let sum = 0, amp = 1, f = 1, max = 0;
  for (let i = 0; i < oct; i++) { sum += noise(x * f, y * f) * amp; max += amp; amp *= gain; f *= lac; }
  return sum / max;
}

// ---------- palette ----------
export const PALETTE = {
  night: {
    skyTop: 0x0c0f30, skyHorizon: 0x3c3f86, cloud: 0x7477bc, cloudDark: 0x23275a,
    stone: 0xa3a1b3, stoneDark: 0x66647c, roof: 0x2a3172, window: 0xffcf3a, lamp: 0xffc860,
    grass: 0x1d4428, grassVary: 0x2f6634, plaza: 0xb8b4c8, road: 0x8e8a9e,
    walls: [0xe8dcc4, 0xc9a07a, 0xb8b0a8, 0x9a6a50], roofs: [0x8a2622, 0x6a2a3a, 0x3a3f6a, 0x7a3a22],
    mountain: 0x2c2f66, fog: 0x2a2c5a, mist: 0x6a6cb0, magic: 0xff2a3a,
  },
  day: {
    skyTop: 0x4f9ef2, skyHorizon: 0xdcf0ff, cloud: 0xffffff, cloudDark: 0xc4dcf2,
    stone: 0xdcd3c4, stoneDark: 0xa89c8a, roof: 0x3a4ab0, window: null, lamp: 0xffe2a0,
    grass: 0x5cc04a, grassVary: 0x92d858, plaza: 0xe8d6a4, road: 0xcdb98e,
    walls: [0xf4ead4, 0xe8c898, 0xd8d0c4, 0xc8946a], roofs: [0xc83a32, 0xd86a2a, 0x3a5ab0, 0x9a3a2a],
    mountain: 0x6f9ac8, fog: 0xcfe6ff, mist: 0xffffff, magic: 0x40e8ff,
  },
  dusk: {
    skyTop: 0x262c6a, skyHorizon: 0xff9a66, cloud: 0xffb894, cloudDark: 0x5a3a6a,
    stone: 0xc8b8b0, stoneDark: 0x7a6a6a, roof: 0x3a3a7a, window: 0xffc84a, lamp: 0xffb860,
    grass: 0x3e6a34, grassVary: 0x6a8a40, plaza: 0xd0b8a8, road: 0xa8988e,
    walls: [0xf0dcc4, 0xd8a880, 0xc8b8b0, 0xa87a5a], roofs: [0xa83028, 0xc0602a, 0x4a4a8a, 0x8a3a2a],
    mountain: 0x5a4a7a, fog: 0x9a6a7a, mist: 0xffc0a0, magic: 0xff7a2a,
  },
};

// ---------- world scale ----------
// The set builders below work in metres (door 2 m, storey 3-4 m, lane 3.5 m). Ohm is 5.7 units tall, so sets are
// placed in a group scaled by WORLD (= Roblox-like proportions: a door is a bit taller than a character).
export const WORLD = 3;

// ---------- shared time ----------
export const uTime = { value: 0 };
export function tick(t) { uTime.value = t; }

// ---------- lighting preset ----------
// Re-tunes the lights that applyMood() created (pass ctx.lights) for the toon look.
export function toonLighting(stage, lights, mode = 'night') {
  const { scene, renderer, grade } = stage;
  if (mode === 'night') {
    lights.hemi.color.set(0xa4a6e0); lights.hemi.groundColor.set(0x2e2a3a); lights.hemi.intensity = 1.1;
    lights.key.color.set(0xe2e4ff); lights.key.intensity = 2.8; lights.key.position.set(-14, 26, 16);
    lights.rim.color.set(0xa07cff); lights.rim.intensity = 2.2; lights.rim.position.set(12, 10, -16);
    lights.fill.color.set(0x6a6a90); lights.fill.intensity = 0.55;
    scene.fog = new THREE.FogExp2(PALETTE.night.fog, 0.0026 / WORLD);
    renderer.toneMappingExposure = 1.25;
    grade.uniforms.tint.value.set(0.98, 0.97, 1.06);
  } else if (mode === 'dusk') {
    lights.hemi.color.set(0xffc0a0); lights.hemi.groundColor.set(0x3a2a40); lights.hemi.intensity = 1.0;
    lights.key.color.set(0xffa868); lights.key.intensity = 3.0; lights.key.position.set(-20, 12, -18);
    lights.rim.color.set(0xff7aa8); lights.rim.intensity = 1.6; lights.rim.position.set(14, 8, -12);
    lights.fill.color.set(0x6a5aa0); lights.fill.intensity = 0.6;
    scene.fog = new THREE.FogExp2(PALETTE.dusk.fog, 0.0024 / WORLD);
    renderer.toneMappingExposure = 1.1;
    grade.uniforms.tint.value.set(1.05, 0.99, 0.96);
  } else {
    lights.hemi.color.set(0xd2ecff); lights.hemi.groundColor.set(0x9a9c74); lights.hemi.intensity = 1.25;
    lights.key.color.set(0xfff0d4); lights.key.intensity = 3.2; lights.key.position.set(16, 30, 14);
    lights.rim.color.set(0xffffff); lights.rim.intensity = 0.8; lights.rim.position.set(-10, 8, -14);
    lights.fill.color.set(0xa0c4ff); lights.fill.intensity = 0.45;
    scene.fog = new THREE.FogExp2(PALETTE.day.fog, 0.0013 / WORLD);
    renderer.toneMappingExposure = 1.05;
    grade.uniforms.tint.value.set(1.02, 1.0, 0.98);
  }
  grade.uniforms.contrast.value = 1.1;
  Object.assign(lights.key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
  lights.key.shadow.camera.updateProjectionMatrix(); lights.key.shadow.mapSize.set(4096, 4096); lights.key.shadow.normalBias = 0.03;   // crisp contact shadows
  stage.camera.far = 4000; stage.camera.updateProjectionMatrix();     // the world is big (WORLD scale)
}

// Film-style depth of field. Returns { pass, focus, aperture } (set focus = distance to the subject every frame).
// The channel's picture is sharp: the defaults only soften things far behind the subject. Keep aperture under 0.0004 and maxblur under 0.004.
// Transparent no-depth VFX (glows, mist, magic) are hidden from the depth render so they don't leave hard edges.
export function cinematicDOF(stage, { focus = 15, aperture = 0.00005, maxblur = 0.0022 } = {}) {
  const pass = new BokehPass(stage.scene, stage.camera, { focus, aperture, maxblur });
  const orig = pass.render.bind(pass);
  pass.render = (...a) => {
    const hidden = [];
    stage.scene.traverse((o) => { const m = o.material; if (o.visible && ((m && m.transparent && m.depthWrite === false) || o.userData.skipDepth)) { o.visible = false; hidden.push(o); } });
    orig(...a);
    hidden.forEach((o) => { o.visible = true; });
  };
  const i = stage.composer.passes.indexOf(stage.renderPass);
  stage.composer.insertPass(pass, i + 1);
  return {
    pass,
    set focus(d) { pass.uniforms.focus.value = d; }, get focus() { return pass.uniforms.focus.value; },
    set aperture(a) { pass.uniforms.aperture.value = a; },
  };
}

// ---------- materials & textures ----------
const cache = {};
export function mat(color, { rough = 0.75, flat = false, emissive = 0x000000, ei = 0, map = null, bump = null, bumpScale = 1, side } = {}) {
  const k = [color, rough, flat, emissive, ei, map?.uuid, bump?.uuid, bumpScale, side].join('|');
  return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: flat, emissive, emissiveIntensity: ei, map, bumpMap: bump, bumpScale, side: side ?? THREE.FrontSide }));
}
function glowMat(color, intensity = 2, opacity = 1) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
}
function canvasTex(size, draw, { repeat = [1, 1], color = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return texFrom(c, { repeat, color });
}
function texFrom(canvas, { repeat = [1, 1], color = true, rotation = 0 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.rotation = rotation; t.anisotropy = 8;
  return t;
}
// One painted block: uneven corners, light from above, a bright upper edge and a dark lower edge, a few brush strokes and chips.
function paintBlock(g, x, y, w, h, v, r, { warm = 0.03, cut = 0.08, edge = 5 } = {}) {
  const c = Math.min(w, h) * cut, j = () => c * (0.5 + r()), t = (r() - 0.5) * 2 * warm, col = (k, q = 1) => `rgb(${Math.round(Math.min(255, v * k * (1 + t)))},${Math.round(Math.min(255, v * k))},${Math.round(Math.min(255, v * k * (1 - t * q)))})`;
  const a = [j(), j(), j(), j()], path = (o) => { g.beginPath(); g.moveTo(x + a[0] + o, y + o); g.lineTo(x + w - a[1] - o, y + o); g.lineTo(x + w - o, y + a[1] + o); g.lineTo(x + w - o, y + h - a[2] - o); g.lineTo(x + w - a[2] - o, y + h - o); g.lineTo(x + a[3] + o, y + h - o); g.lineTo(x + o, y + h - a[3] - o); g.lineTo(x + o, y + a[0] + o); g.closePath(); };
  g.save(); path(0); g.clip(); g.fillStyle = col(0.80); g.fillRect(x, y, w, h);
  g.fillStyle = col(1.22); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - edge * 1.6, y + edge * 1.6); g.lineTo(x + edge, y + edge * 1.6); g.lineTo(x + edge, y + h - edge); g.lineTo(x, y + h); g.fill();     // light edge
  g.fillStyle = col(0.56); g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + edge * 1.4, y + h - edge * 1.7); g.lineTo(x + w - edge * 1.2, y + h - edge * 1.7); g.lineTo(x + w - edge * 1.2, y + edge); g.lineTo(x + w, y); g.fill();   // shaded edge
  path(edge * 1.3); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, col(1.06)); q.addColorStop(1, col(0.90)); g.fillStyle = q; g.fill(); g.clip();
  for (let i = 0; i < 5; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'; g.lineWidth = h * (0.08 + r() * 0.16); g.beginPath(); const Y = y + r() * h; g.moveTo(x - 5, Y); g.quadraticCurveTo(x + w / 2, Y + (r() - 0.5) * h * 0.4, x + w + 5, Y + (r() - 0.5) * h * 0.2); g.stroke(); }
  for (let i = 0; i < 2; i++) if (r() < 0.45) { const X = x + w * (0.1 + 0.8 * r()), Y = y + h * (0.15 + 0.7 * r()), s = 3 + r() * 7; g.fillStyle = col(0.66); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + s * 1.5, Y - s * 0.4); g.lineTo(X + s, Y + s); g.fill(); g.strokeStyle = col(1.2); g.lineWidth = 1.6; g.beginPath(); g.moveTo(X, Y + 1.5); g.lineTo(X + s, Y + s + 1.5); g.lineTo(X + s * 1.6, Y - s * 0.4 + 1.5); g.stroke(); }
  g.restore();
}
// Every kind of surface is one painted picture, drawn once and shared by all its repeats.
function picture(key, size, draw) { if (cache[key]) return cache[key]; const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return (cache[key] = texFrom(c)); }
const wrapX = (S, x, w, f) => { f(x); if (x + w > S) f(x - S); if (x < 0) f(x + S); };
// Stone blocks of mixed widths.
const stoneC = () => picture('stoneC', 1024, (g, S) => {
  const r = rng(77), rows = 6, bh = S / rows; g.fillStyle = '#5c5968'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < rows; y++) { const cuts = []; let q = 0; while (q < S - S / 9) { cuts.push(q); q += S / 7 + r() * S / 6; } const off = r() * S / 4; cuts.forEach((c, i) => { const w = (cuts[i + 1] ?? S) - c, v = 188 + r() * 40, sd = 1 + Math.floor(r() * 1e6); wrapX(S, (c + off) % S, w, (X) => paintBlock(g, X + 4, y * bh + 4, w - 8, bh - 8, v, rng(sd))); }); }
});
// Overlapping roof tiles (rows run along the texture's x axis).
const roofC = () => picture('roofC', 1024, (g, S) => {
  const r = rng(13), rows = 8, th = S / rows, tw = S / 8; g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, S, S);
  for (let y = rows - 1; y >= -1; y--) for (let x = 0; x < 8; x++) { const px = (x + (((y % 2) + 2) % 2) * 0.5) * tw, py = y * th, v = 178 + Math.floor(((x * 37 + (((y % rows) + rows) % rows) * 53) % 17) / 17 * 62); wrapX(S, px, tw, (X) => { const p = () => { g.beginPath(); g.moveTo(X + 2, py - 6); g.lineTo(X + tw - 2, py - 6); g.lineTo(X + tw - 2, py + th * 0.80); g.quadraticCurveTo(X + tw * 0.86, py + th * 1.10, X + tw / 2, py + th * 1.12); g.quadraticCurveTo(X + tw * 0.14, py + th * 1.10, X + 2, py + th * 0.80); g.closePath(); }; g.fillStyle = 'rgba(0,0,0,0.42)'; g.save(); g.translate(0, 9); p(); g.fill(); g.restore(); const gr = g.createLinearGradient(0, py, 0, py + th * 1.1); gr.addColorStop(0, `rgb(${v - 70},${v - 70},${v - 70})`); gr.addColorStop(0.8, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgb(${Math.min(255, v + 26)},${Math.min(255, v + 26)},${Math.min(255, v + 26)})`); g.fillStyle = gr; p(); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X + 4, py + th * 0.80); g.quadraticCurveTo(X + tw * 0.14, py + th * 1.07, X + tw / 2, py + th * 1.09); g.quadraticCurveTo(X + tw * 0.86, py + th * 1.07, X + tw - 4, py + th * 0.80); g.stroke(); }); }
});
// Paving for roads and squares; the road version has long kerb stones on both sides.
const cobbles = (g, S, x0, w, n, r) => { const cw = w / n, m = Math.round(S / cw), ch = S / m; for (let y = 0; y < m; y++) { const cuts = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 0 : i === n ? w : (i + (y % 2 ? 0.26 : -0.26) + (r() - 0.5) * 0.2) * cw)); for (let i = 0; i < n; i++) paintBlock(g, x0 + cuts[i] + 4, y * ch + 4, cuts[i + 1] - cuts[i] - 8, ch - 8, 182 + r() * 50, r, { cut: 0.12, edge: 5 }); } };
const cobbleC = () => picture('cobbleC', 1024, (g, S) => { g.fillStyle = '#57535f'; g.fillRect(0, 0, S, S); cobbles(g, S, 0, S, 8, rng(31)); });
const roadC = () => picture('roadC', 1024, (g, S) => { const r = rng(37), k = S * 0.075; g.fillStyle = '#57535f'; g.fillRect(0, 0, S, S); cobbles(g, S, k, S - 2 * k, 7, r); for (const x of [0, S - k]) for (let i = 0; i < 5; i++) paintBlock(g, x + 3, i * S / 5 + 4, k - 6, S / 5 - 8, 150 + r() * 24, r, { cut: 0.12, edge: 6 }); });
const texCache = {};
function pairTex(kind, base, rx, ry, rotation = 0) {   // clones share one picture in memory
  const k = `${kind}|${rx.toFixed(2)}|${ry.toFixed(2)}|${rotation}`; if (texCache[k]) return texCache[k]; const t = base.clone(); t.repeat.set(rx, ry); t.rotation = rotation; return (texCache[k] = { map: t });
}
export function stoneMat(color, rx = 1, ry = 1) { return mat(color, { rough: 0.9, map: pairTex('stone', stoneC(), Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))).map }); }
export function roofMat(color, rx = 1, ry = 1, rotation = 0) { return mat(color, { rough: 0.7, map: pairTex('roof', roofC(), Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry)), rotation).map }); }
export function cobbleMat(color, rx = 1, ry = 1) { return mat(color, { rough: 0.9, map: pairTex('cobble', cobbleC(), rx, ry).map }); }
export const roadMat = (color, ry = 1) => mat(color, { rough: 0.9, map: pairTex('road', roadC(), 1, ry).map });
const glowTex = () => cache.glow || (cache.glow = canvasTex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}));
// ---------- sky ----------
// Gradient dome + animated painterly clouds (+ stars and a moon at night). swirl > 0 turns the clouds around
// `swirlDir` (a storm vortex).
export function toonSky(scene, { mode = 'night', swirl = 0, swirlDir = [0, 0.6, -1], cloudCover = 0.5, speed = 1, moonDir = [-0.45, 0.42, -0.78], stars = mode === 'night' } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uTime, top: { value: new THREE.Color(P.skyTop) }, horizon: { value: new THREE.Color(P.skyHorizon) },
      cloud: { value: new THREE.Color(P.cloud) }, cloudDark: { value: new THREE.Color(P.cloudDark) },
      swirl: { value: swirl }, swirlDir: { value: new THREE.Vector3(...swirlDir).normalize() },
      cover: { value: cloudCover }, speed: { value: speed },
      moonDir: { value: new THREE.Vector3(...moonDir).normalize() }, night: { value: stars ? 1 : 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime, swirl, cover, speed, night; uniform vec3 top, horizon, cloud, cloudDark, swirlDir, moonDir; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
      float fb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ s += a*n(p); p = p*2.03 + 1.7; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        vec3 c = mix(horizon, top, pow(clamp(y, 0.0, 1.0), 0.55));
        if (y < 0.0) c = horizon * 0.8;
        // stars (fixed to the sky, twinkling) and the moon with a soft halo
        vec2 sp = vec2(atan(d.z, d.x) * 60.0, asin(clamp(y, -1.0, 1.0)) * 60.0);
        vec2 cell = floor(sp); vec2 fr = fract(sp) - 0.5;
        float star = step(0.985, h(cell)) * smoothstep(0.18, 0.0, length(fr)) * (0.6 + 0.4 * sin(uTime * 3.0 + h(cell + 3.1) * 40.0));
        c += vec3(0.9, 0.92, 1.0) * star * night * smoothstep(0.05, 0.3, y) * 1.4;
        float md = dot(d, moonDir);
        c += night * (vec3(1.0, 0.97, 0.88) * smoothstep(0.9993, 0.9996, md) * 2.5 + vec3(0.55, 0.6, 1.0) * pow(max(md, 0.0), 60.0) * 0.6);
        // clouds on a plane above the camera
        vec2 p = d.xz / (max(y, 0.02) + 0.25) * 1.4;
        vec2 sc = swirlDir.xz / (max(swirlDir.y, 0.02) + 0.25) * 1.4;
        vec2 q = p - sc; float r = length(q);
        float ang = swirl * (2.2 / (r + 0.5)) + uTime * 0.12 * swirl * speed;
        q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
        p = q + sc + vec2(uTime * 0.03 * speed, 0.0);
        float f = fb(p * 0.9);
        float cl = smoothstep(1.0 - cover - 0.1, 1.0 - cover + 0.22, f);
        float shade = smoothstep(0.35, 0.8, fb(p * 0.9 + vec2(0.12, 0.2)));
        float rim = smoothstep(0.0, 0.25, cl) * (1.0 - smoothstep(0.25, 0.7, cl));     // bright cloud edges
        vec3 cc = mix(cloud, cloudDark, shade * 0.85) + cloud * rim * 0.35;
        cc += night * vec3(0.5, 0.55, 0.9) * pow(max(md, 0.0), 8.0) * 0.5;               // moonlit side
        float fade = smoothstep(0.0, 0.22, y);
        c = mix(c, cc, cl * fade * 0.92);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), m);
  sky.frustumCulled = false; sky.renderOrder = -1;
  sky.onBeforeRender = (r, s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };   // never clipped by the far plane
  scene.add(sky); scene.background = null;
  return sky;
}

// ---------- mist (the ground, grass, trees, rocks and mountains are in lib/flora.js) ----------
// Low drifting mist layers (soft, animated). Keep opacity low; it is strongest in low-angle shots.
export function groundMist(scene, { mode = 'night', layers = 3, radius = 200, y = 0.6, gap = 1.4, opacity = 0.22, color, center = [0, 0] } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const g = new THREE.Group();
  for (let i = 0; i < layers; i++) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { uTime, color: { value: new THREE.Color(color ?? P.mist) }, op: { value: opacity * (1 - i * 0.25) }, seed: { value: i * 17.3 }, R: { value: radius } },
      vertexShader: 'varying vec2 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime, op, seed, R; uniform vec3 color; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
          return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
        void main(){ vec2 p = vP * 0.035 + vec2(uTime * 0.04, seed);
          float f = n(p) * 0.6 + n(p * 2.3 + 4.0) * 0.3 + n(p * 5.1) * 0.1;
          float a = smoothstep(0.35, 0.8, f) * op * (1.0 - smoothstep(R * 0.6, R, length(vP)));
          gl_FragColor = vec4(color, a); }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(center[0], y + i * gap, center[1]); mesh.renderOrder = 5;
    g.add(mesh);
  }
  scene.add(g);
  return g;
}
// Floating dust / embers / fireflies (additive glowing points). update(t).
export function floaters(scene, { count = 500, center = [0, 0, 0], area = 40, height = 12, color = 0xffd890, size = 0.18, seed = 9, rise = 0.15 } = {}) {
  const r = rng(seed), pos = new Float32Array(count * 3), base = [];
  for (let i = 0; i < count; i++) base.push([(r() - 0.5) * area, r() * height, (r() - 0.5) * area, r() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: glowTex(), color: new THREE.Color(color).multiplyScalar(2), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pts = new THREE.Points(geo, m); pts.position.set(...center); pts.frustumCulled = false; scene.add(pts);
  return {
    points: pts,
    update(t) {
      for (let i = 0; i < count; i++) {
        const [x, y, z, ph] = base[i];
        pos[i * 3] = x + Math.sin(t * 0.6 + ph) * 0.6;
        pos[i * 3 + 1] = ((y + t * rise * (0.5 + (ph % 1))) % height + height) % height;
        pos[i * 3 + 2] = z + Math.cos(t * 0.5 + ph * 1.3) * 0.6;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- VFX ----------
// Soft additive glow sprite (flashes, orbs, light halos).
export function glowSprite(scene, { color = 0xffffff, size = 4, intensity = 2, position = [0, 0, 0] } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(color).multiplyScalar(intensity), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }));
  s.scale.set(size, size, 1); s.position.set(...position); scene.add(s);
  return s;
}

// Glowing magic circle on the ground: rings, a star and rune marks. update(t, { on, spin }) to animate.
export function magicCircle(scene, { x = 0, z = 0, y = 0.08, radius = 6, color = 0xff2a3a, intensity = 2.5, points = 5 } = {}) {
  const tex = canvasTex(1024, (g, s) => {
    const c = s / 2; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
    const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); };
    ring(c * 0.97, 14); ring(c * 0.88, 6); ring(c * 0.62, 8); ring(c * 0.2, 6);
    for (let i = 0; i < 48; i++) {                       // rune ticks between the outer rings
      const a = (i / 48) * Math.PI * 2, r1 = c * 0.895, r2 = c * (i % 3 ? 0.94 : 0.965);
      g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2); g.stroke();
    }
    g.lineWidth = 8; g.beginPath();                      // star polygon
    for (let i = 0; i <= points; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI * 2) / points;
      const px = c + Math.cos(a) * c * 0.86, py = c + Math.sin(a) * c * 0.86;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    for (let i = 0; i < points; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / points; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.75, c + Math.sin(a) * c * 0.75, 18, 0, Math.PI * 2); g.fill(); }
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(color).multiplyScalar(intensity), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); scene.add(mesh);
  const light = new THREE.PointLight(color, 0, radius * 3, 1.5); light.position.set(x, 1.5, z); scene.add(light);
  const base = new THREE.Color(color).multiplyScalar(intensity);
  return {
    mesh, light,
    update(t, { on = 1, spin = 0.4 } = {}) {
      mesh.rotation.z = t * spin; mesh.scale.setScalar(0.6 + 0.4 * on);
      const pulse = 0.85 + 0.15 * Math.sin(t * 6);
      m.color.copy(base).multiplyScalar(on * pulse); light.intensity = on * pulse * 1.2;
      mesh.visible = on > 0.001;
    },
  };
}

// Energy beam between two points (laser into the sky, attack beam). update(t, { grow, width }).
export function energyBeam(scene, { from = [0, 0, 0], to = [0, 40, 0], color = 0xff3344, width = 0.6 } = {}) {
  const A = new THREE.Vector3(...from), Bv = new THREE.Vector3(...to), len = A.distanceTo(Bv);
  const g = new THREE.Group(); g.position.copy(A);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
  const mk = (r, c, i, o) => { const geo = new THREE.CylinderGeometry(r, r, 1, 12, 1, true); geo.translate(0, 0.5, 0); const m = new THREE.Mesh(geo, glowMat(c, i, o)); g.add(m); return m; };
  const core = mk(width * 0.35, 0xffffff, 2.5, 1), outer = mk(width, color, 2.2, 0.55), halo = mk(width * 2.2, color, 1.2, 0.18);
  const tip = glowSprite(g, { color, size: width * 8, intensity: 2.5 });
  scene.add(g);
  return {
    group: g,
    update(t, { grow = 1, width: wk = 1 } = {}) {
      const L = Math.max(0.001, len * grow), f = 1 + Math.sin(t * 40) * 0.08 + Math.sin(t * 17) * 0.06;
      for (const [m, k] of [[core, 1], [outer, f], [halo, f * 1.1]]) m.scale.set(wk * k, L, wk * k);
      tip.position.set(0, L, 0); tip.visible = grow > 0.001 && grow < 0.999; g.visible = grow > 0.001;
    },
  };
}

// Spiral vortex portal (the red swirl). Faces +z unless you rotate it (or call lookAt). update via tick(t).
export function vortex(scene, { position = [0, 20, 0], radius = 12, color = 0xff2a3a, dark = 0x3a0008, intensity = 1.6, arms = 3, speed = 2.5 } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uTime, color: { value: new THREE.Color(color) }, dark: { value: new THREE.Color(dark) }, k: { value: intensity }, arms: { value: arms }, speed: { value: speed }, on: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime, k, arms, speed, on; uniform vec3 color, dark; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float s = sin(a * arms + log(r + 0.02) * 7.0 - uTime * speed);
        float band = smoothstep(-0.2, 0.9, s);
        vec3 c = mix(dark, color, band) * k;
        c += vec3(1.0, 0.85, 0.8) * pow(1.0 - smoothstep(0.0, 0.32, r), 2.0) * 4.0;
        float alpha = (1.0 - smoothstep(0.7, 1.0, r)) * on;
        gl_FragColor = vec4(c * on, alpha); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
  mesh.position.set(...position); scene.add(mesh);
  return { mesh, set on(v) { m.uniforms.on.value = v; mesh.visible = v > 0.001; } };
}

// Vertical eye-shaped dimensional rift with a burning edge. update via tick(t); .open = 0..1.
export function rift(scene, { position = [0, 10, 0], height = 14, width = 5, color = 0xff2030, intensity = 2.2 } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uTime, color: { value: new THREE.Color(color) }, k: { value: intensity }, open: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime, k, open; uniform vec3 color; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0;
        float hw = 0.42 * open * pow(max(1.0 - p.y * p.y, 0.0), 0.85);
        float d = abs(p.x) - hw;
        float edge = exp(-abs(d) * 26.0) * (0.85 + 0.15 * sin(uTime * 9.0 + p.y * 14.0));
        float inside = step(d, 0.0);
        float sw = sin(atan(p.y, p.x * 3.0) * 4.0 + length(p) * 10.0 - uTime * 3.0) * 0.5 + 0.5;
        vec3 inner = mix(vec3(0.05, 0.0, 0.01), color * 0.6, sw * 0.6) * (1.0 - abs(p.x) / max(hw, 0.001) * 0.5);
        vec3 c = inner * inside + (color * k + vec3(1.0, 0.7, 0.6) * edge * 0.6) * edge;
        float alpha = clamp(inside + edge, 0.0, 1.0) * step(0.01, open) * smoothstep(1.0, 0.9, abs(p.y));
        gl_FragColor = vec4(c, alpha); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), m);
  mesh.position.set(...position); scene.add(mesh);
  return { mesh, set open(v) { m.uniforms.open.value = v; } };
}

// Lightning bolt from `from` to `to`. update(t, { on }) flickers between pre-built bolt shapes.
export function lightning(scene, { from = [0, 60, 0], to = [0, 0, 0], color = 0xfff36a, width = 0.35, variants = 5, seed = 3, segments = 14 } = {}) {
  const r = rng(seed), A = new THREE.Vector3(...from), Bv = new THREE.Vector3(...to), len = A.distanceTo(Bv);
  const bolts = [];
  for (let v = 0; v < variants; v++) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const p = A.clone().lerp(Bv, i / segments);
      if (i > 0 && i < segments) p.add(new THREE.Vector3((r() - 0.5), (r() - 0.5) * 0.3, (r() - 0.5)).multiplyScalar(len * 0.08));
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, segments * 3, width * 0.4, 5), glowMat(0xffffff, 3)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, segments * 3, width, 5), glowMat(color, 2.2, 0.6)));
    g.visible = false; scene.add(g); bolts.push(g);
  }
  const flash = new THREE.PointLight(color, 0, len * 1.5, 1.2); flash.position.copy(Bv).lerp(A, 0.3); scene.add(flash);
  return {
    bolts, flash,
    update(t, { on = 1 } = {}) {
      const k = Math.floor(t * 14) % variants, flick = on > 0 && Math.sin(t * 61) > -0.6;
      bolts.forEach((b, i) => { b.visible = flick && i === k; });
      flash.intensity = flick ? on * 60 : 0;
    },
  };
}

// Stylized fire: flickering additive flame cones + a warm light. update(t).
export function toonFire(scene, { x = 0, z = 0, y = 0, scale = 1, seed = 2 } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const geo = new THREE.ConeGeometry(0.6 - i * 0.05, 2.2 - i * 0.2, 6); geo.translate(0, (2.2 - i * 0.2) / 2, 0);
    const m = new THREE.Mesh(geo, glowMat(i < 2 ? 0xff5a10 : 0xffc020, 1.8, 0.85));
    m.position.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); m.userData.ph = r() * 6.28; g.add(m); flames.push(m);
  }
  const light = new THREE.PointLight(0xff8a30, 12 * scale, 10 * scale, 1.6); light.position.y = 1.5; g.add(light);
  scene.add(g);
  return {
    group: g,
    update(t) {
      for (const f of flames) { const ph = f.userData.ph; f.scale.set(1, 0.75 + 0.35 * Math.abs(Math.sin(t * 9 + ph)), 1); f.rotation.y = t * 2 + ph; }
      light.intensity = scale * (10 + 4 * Math.sin(t * 13));
    },
  };
}


// ---------- ready-made set: castle town ----------
// Castle on the north side, round plaza at the origin (Ohm's stage) on the avenue to the gate, cobble ring
// roads and spokes with street lamps, a dense town, forest and bushes, mountains on the horizon, ground mist.
// Example: shots/test_toon_castle_night.js
export function kingdom(scene, { mode = 'night', seed = 1, castleZ = -62, houses = 380, trees = 420, kind, mist = true, scale = WORLD } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  toonSky(root, { mode, swirl: mode === 'night' ? 0.6 : 0.15, swirlDir: [0, 0.9, -0.5], cloudCover: mode === 'night' ? 0.55 : 0.38 });
  mountains(scene, { mode, seed: seed + 2 });
  const ground = toonGround(scene, { mode, seed: seed + 1 });
  const rd = roads(scene, { mode, rings: [62, 108], spokes: 8, spokeFrom: 22, spokeTo: 150, extra: [[0, -16, 0, castleZ + 19, 7]] });
  const pl = plaza(scene, { radius: 16, mode });
  const c = castle(scene, { z: castleZ, mode, seed: seed + 3 });
  const inCastle = (x, z) => Math.abs(x) < 30 && z > castleZ - 28 && z < castleZ + 25;
  const avoid = (x, z) => inCastle(x, z) || rd.isRoad(x, z, 3.2) || Math.hypot(x, z) < 23;
  lampPosts(scene, { mode, positions: rd.lamps.filter(([x, z]) => !inCastle(x, z) && Math.hypot(x, z) > 19) });
  const town = village(scene, { inner: 25, outer: 138, count: houses, mode, kind: kind ?? (mode === 'night' ? 'house' : 'mix'), avoid, spacing: 7.2, seed: seed + 5,
    faceTo: (x, z) => { const a = Math.atan2(-x, -z); return Math.round(a / (Math.PI / 4)) * (Math.PI / 4); } });
  const r = rng(seed + 9), pos = [], round = [], bush = [];
  while (pos.length < trees) { const a = r() * 6.28, d = 142 + r() * 120; pos.push([Math.cos(a) * d, Math.sin(a) * d]); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 26 + r() * 110, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!avoid(x, z) && !town.spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 5)) round.push([x, z]); }
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = 18 + r() * 125, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!inCastle(x, z) && !rd.isRoad(x, z, 0.6) && Math.hypot(x, z) > 17.5 && !town.spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 4.2)) bush.push([x, z]); }
  const forest = toonTrees(scene, { positions: pos, kind: 'pine', mode, seed: seed + 11, scale: [1.0, 1.9] });
  toonTrees(scene, { positions: round.filter((_, i) => i % 3), kind: 'round', mode, seed: seed + 12, scale: [0.7, 1.1] });
  toonTrees(scene, { positions: round.filter((_, i) => !(i % 3)), kind: mode === 'day' ? 'autumn' : 'round', mode, seed: seed + 13, scale: [0.7, 1.1] });
  bushes(scene, { positions: bush, mode, seed: seed + 14 });
  const lawn = grassField(scene, { mode, region: [0, 0, 300 * scale], mask: (x, z) => { const X = x / scale, Z = z / scale; return Math.hypot(X, Z) < 16.7 || rd.isRoad(X, Z, 0.1) || (Math.abs(X) < 20.5 && Math.abs(Z - castleZ) < 20.5) ? 0 : 1; }, height: (x, z) => ground.userData.heightAt(x / scale, z / scale) * scale,
    boxes: town.boxes.map(([x, z, a, b, ry]) => [x * scale, z * scale, a * scale, b * scale, ry]), discs: [...round.map(([x, z]) => [x * scale, z * scale, 0.5 * scale, 1.7 * scale]), ...bush.map(([x, z]) => [x * scale, z * scale, 0.5 * scale, 1.5 * scale])] }); lawn.shade(ground);
  if (mist) groundMist(scene, { mode, opacity: mode === 'night' ? 0.12 : 0.06 });
  const W = (v) => v.clone().multiplyScalar(scale);
  return { root: scene, scale, ground, lawn, plaza: pl, castle: { ...c, spireTop: W(c.spireTop), gate: W(c.gate) }, town, forest, roads: rd,
    avoid: (x, z) => avoid(x / scale, z / scale), plazaRadius: 16 * scale };
}

// ---------- vehicles ----------
// Toy-like low-poly cars in metres (place them inside a WORLD-scaled set, or pass scale: WORLD on their own).
// type: 'sedan' | 'hatch' | 'pickup' | 'van' | 'taxi' | 'police'. Returns { group, wheels, update(t, { speed }) } -
// update spins the wheels; move car.group yourself (it faces +z).
const CAR_COLORS = [0xd83a3a, 0x3a6ad8, 0xf2c23a, 0x3ab86a, 0xf2f2f2, 0x2a2a34, 0xff8a3a, 0x8a5ad8];
export function car(scene, { x = 0, z = 0, ry = 0, type = 'sedan', color, mode = 'day', scale = 1, seed = 1 } = {}) {
  const r = rng(seed);
  color = color ?? (type === 'taxi' ? 0xf2c23a : type === 'police' ? 0xf4f4f4 : CAR_COLORS[Math.floor(r() * CAR_COLORS.length)]);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(scale);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1c2a40, roughness: 0.1, metalness: 0.5 });
  const dark = mat(0x1a1a20, { rough: 0.7 }), chrome = mat(0xc8ccd4, { rough: 0.25 });
  const night = mode === 'night';
  const head = mat(0x222222, { emissive: 0xfff2c8, ei: night ? 3 : 0.4 }), tail = mat(0x330000, { emissive: 0xff2020, ei: night ? 2.5 : 0.6 });
  const L = type === 'van' ? 4.8 : type === 'pickup' ? 5.0 : type === 'hatch' ? 3.7 : 4.4, W = 1.85;
  const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const RB = (w, h, d, rad = 0.18) => new THREE.BoxGeometry(w, h, d).toNonIndexed();
  add(RB(W, 0.75, L), paint, 0, 0.75, 0);                                               // body
  add(RB(W + 0.04, 0.18, L + 0.08), dark, 0, 0.42, 0);                                  // bumper line
  if (type === 'van') add(RB(W - 0.05, 1.1, L * 0.82), paint, 0, 1.65, -L * 0.06);
  else if (type === 'pickup') { add(RB(W - 0.1, 0.8, L * 0.38), paint, 0, 1.5, L * 0.08); add(RB(W, 0.3, L * 0.42), paint, 0, 1.25, -L * 0.28); }
  else add(RB(W - 0.15, 0.7, type === 'hatch' ? L * 0.6 : L * 0.5), paint, 0, 1.45, type === 'hatch' ? -L * 0.1 : -L * 0.05);
  // windows
  const cabZ = type === 'van' ? -L * 0.06 : type === 'pickup' ? L * 0.08 : type === 'hatch' ? -L * 0.1 : -L * 0.05;
  const cabL = type === 'van' ? L * 0.82 : type === 'pickup' ? L * 0.38 : type === 'hatch' ? L * 0.6 : L * 0.5;
  const cabY = type === 'van' ? 1.75 : 1.48, cabH = type === 'van' ? 0.7 : 0.5;
  add(new THREE.PlaneGeometry(W - 0.35, cabH), glass, 0, cabY, cabZ + cabL / 2 + 0.01);
  const back = add(new THREE.PlaneGeometry(W - 0.35, cabH), glass, 0, cabY, cabZ - cabL / 2 - 0.01); back.rotation.y = Math.PI;
  for (const sx of [-1, 1]) { const w = add(new THREE.PlaneGeometry(cabL - 0.3, cabH), glass, sx * ((W - 0.15) / 2 + 0.01), cabY, cabZ); w.rotation.y = sx * Math.PI / 2; }
  // lights, grille, plates, mirrors
  for (const sx of [-0.62, 0.62]) { add(RB(0.42, 0.2, 0.06), head, sx, 0.88, L / 2 + 0.01); add(RB(0.38, 0.18, 0.06), tail, sx, 0.88, -L / 2 - 0.01); add(RB(0.12, 0.1, 0.3), paint, sx * 1.55, 1.25, cabZ + cabL / 2 - 0.2); }
  add(RB(0.8, 0.2, 0.05), dark, 0, 0.7, L / 2 + 0.02); add(RB(0.5, 0.14, 0.04), chrome, 0, 0.5, L / 2 + 0.05);
  if (type === 'taxi') add(RB(0.6, 0.22, 0.3), mat(0xffee88, { emissive: 0xffd040, ei: night ? 2 : 0.5 }), 0, cabY + cabH / 2 + 0.12, cabZ);
  if (type === 'police') { add(RB(0.5, 0.18, 0.3), mat(0x200000, { emissive: 0xff2020, ei: 2.5 }), -0.3, cabY + cabH / 2 + 0.1, cabZ); add(RB(0.5, 0.18, 0.3), mat(0x000020, { emissive: 0x2060ff, ei: 2.5 }), 0.3, cabY + cabH / 2 + 0.1, cabZ); add(RB(W + 0.02, 0.3, L * 0.5), mat(0x1a1a2a, { rough: 0.4 }), 0, 0.8, 0); }
  // wheels
  const wheels = [];
  const tyre = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14); tyre.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8); hub.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(sx * (W / 2 - 0.08), 0.38, sz * L * 0.32); g.add(wg);
    const t1 = new THREE.Mesh(tyre, dark); t1.castShadow = true; wg.add(t1); wg.add(new THREE.Mesh(hub, chrome)); wheels.push(wg);
  }
  scene.add(g);
  return { group: g, wheels, length: L, update(t, { speed = 0 } = {}) { for (const w of wheels) w.rotation.x = (t * speed) / 0.38; } };
}

// ---------- modern street set ----------
// Asphalt with lane markings, raised sidewalks with curbs, lamps, trees, houses on both sides, parked cars,
// mountains and sky. The road runs along z through the origin; Ohm can stand on a sidewalk (x = ±sidewalk centre).
const asphaltC = () => picture('asphaltC', 1024, (g, S) => {
  const r = rng(91); g.fillStyle = '#62626a'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, R = 60 + r() * 160; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 9000; i++) { const v = 78 + Math.floor(r() * 62), x = r() * S, y = r() * S, s = 1.5 + r() * 4; g.fillStyle = `rgb(${v},${v},${v + 7})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * 0.4); g.lineTo(x + s * 0.7, y + s); g.lineTo(x - s * 0.3, y + s * 0.6); g.fill(); }
  for (let i = 0; i < 5; i++) { let x = 80 + r() * (S - 160), y = 60 + r() * (S - 400); const pts = [[x, y]]; for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 70; y += 16 + r() * 44; pts.push([x, y]); } for (const [c, w, o] of [['rgba(255,255,255,0.10)', 4, 3], ['rgba(24,24,30,0.75)', 3.5, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([X, Y], k) => (k ? g.lineTo(X + o, Y) : g.moveTo(X + o, Y))); g.stroke(); } }
});
export function street(scene, { mode = 'day', length = 260, lane = 3.6, lanes = 2, sidewalk = 3, houses = true, carsParked = 10, keepClear = [-14, 16], seed = 4, scale = WORLD, mountainsOn = true, mist = false, grass = houses } = {}) {
  const P = PALETTE[mode] || PALETTE.day;
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  toonSky(root, { mode, cloudCover: mode === 'night' ? 0.5 : 0.36, swirl: 0.1 });
  if (mountainsOn) mountains(scene, { mode, seed: seed + 2, radius: 300 });
  const ground = toonGround(scene, { mode, seed: seed + 1, flatRadius: 120 });
  const roadW = lane * lanes, half = roadW / 2, r = rng(seed);
  const at = pairTex('asphalt', asphaltC(), roadW / 4, length / 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadW, length), mat(0x9a9aa2, { rough: 0.92, map: at.map }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
  const B = new Batch(), paint = mat(0xf4f4ec, { rough: 0.6 }), yellow = mat(0xf2c23a, { rough: 0.6 });
  for (let zz = -length / 2 + 2; zz < length / 2; zz += 6) B.add(new THREE.BoxGeometry(0.15, 0.02, 3), lanes > 1 ? yellow : paint, M4(0, 0.03, zz));   // centre dashes
  for (const sx of [-1, 1]) B.add(new THREE.BoxGeometry(0.14, 0.02, length), paint, M4(sx * (half - 0.3), 0.03, 0));        // edge lines
  for (let k = 0; k < 7; k++) B.add(new THREE.BoxGeometry(0.5, 0.02, 3), paint, M4(-half + 0.6 + k * (roadW - 1.2) / 6, 0.03, 12));   // zebra crossing
  const seg = 10, swM = cobbleMat(P.plaza, sidewalk / 3.2, seg / 3.2), curb = mat(P.stoneDark, { rough: 0.9 });
  for (const sx of [-1, 1]) for (let i = 0; i < length / seg; i++) {   // sidewalks: real slabs and kerb stones near the camera, a painted strip further away
    const z = -length / 2 + (i + 0.5) * seg, x = sx * (half + sidewalk / 2), far = new THREE.Group(), FB = new Batch(); FB.add(new THREE.BoxGeometry(sidewalk, 0.18, seg), swM, M4(x, 0.09, z)); FB.add(new THREE.BoxGeometry(0.25, 0.22, seg), curb, M4(sx * (half + 0.12), 0.11, z)); FB.build(far);
    scene.add(new Detail({ x, z, radius: 5.5, px: 62, far, near: (S) => { const o = { z, l: seg, bevel: 0.026, gap: 0.014, seed: seed * 50 + i * 2 + (sx > 0 ? 1 : 0), wobble: 0.004 }; paveRect(S, { ...o, x: x + sx * 0.125, w: sidewalk - 0.25, size: 1.0, y: 0.18, h: 0.18, color: P.plaza }); paveRect(S, { ...o, x: sx * (half + 0.125), w: 0.25, size: 1.25, y: 0.22, h: 0.22, bevel: 0.035, color: P.stoneDark }); } }));
  }
  B.build(scene);
  const lamps = [], treesP = [], bushP = [], homes = [];
  for (let zz = -length / 2 + 8; zz < length / 2; zz += 16) for (const sx of [-1, 1]) { lamps.push([sx * (half + 0.6), zz]); treesP.push([sx * (half + sidewalk - 0.8), zz + 8]); }
  lampPosts(scene, { mode, positions: lamps });
  toonTrees(scene, { positions: treesP, kind: 'round', mode, seed: seed + 3, scale: [0.6, 0.8] });
  if (houses) {
    const plans = [];
    for (const sx of [-1, 1]) for (let zz = -length / 2 + 6; zz < length / 2 - 4; zz += 9 + r() * 3) {
      const x = sx * (half + sidewalk + 6 + r() * 2);
      plans.push(housePlan(P, r, { x, z: zz, ry: sx > 0 ? -Math.PI / 2 : Math.PI / 2, lit: mode === 'night' ? r() < 0.8 : false, kind: 'house' }));
      if (r() < 0.6) bushP.push([sx * (half + sidewalk + 1.4), zz + 3]);
    }
    buildHouses(scene, P, plans); homes.push(...plans);
  }
  bushes(scene, { positions: bushP, mode, seed: seed + 5, scale: [0.5, 0.8] });
  const far = []; for (let i = 0; i < 300; i++) { const x = (r() < 0.5 ? -1 : 1) * (35 + r() * 120), zz = (r() - 0.5) * length * 1.6; far.push([x, zz]); }
  toonTrees(scene, { positions: far, kind: 'pine', mode, seed: seed + 6, scale: [1.0, 1.7] });
  const parked = [];
  for (let i = 0; i < carsParked; i++) {
    const sx = i % 2 ? 1 : -1, zz = -length / 2 + 15 + r() * (length - 30);
    if (Math.abs(zz - 12) < 6 || (zz > keepClear[0] && zz < keepClear[1])) continue;
    parked.push(car(scene, { x: sx * (half - 1.3), z: zz, ry: sx > 0 ? Math.PI : 0, type: ['sedan', 'hatch', 'van', 'pickup', 'taxi'][Math.floor(r() * 5)], mode, seed: seed + 20 + i }));
  }
  let lawn = null; if (grass) { const edge = (half + sidewalk + 0.05) * scale; lawn = grassField(scene, { mode, region: [0, 0, length * scale * 1.1], mask: (x) => (Math.abs(x) < edge ? 0 : 1), height: (x, z) => ground.userData.heightAt(x / scale, z / scale) * scale, boxes: houseBoxes(homes).map(([x, z, a, b, ry]) => [x * scale, z * scale, a * scale, b * scale, ry]), discs: [...bushP, ...far].map(([x, z]) => [x * scale, z * scale, 0.5 * scale, 1.5 * scale]) }); lawn.shade(ground); }
  if (mist) groundMist(scene, { mode, opacity: 0.1 });
  return { root: scene, scale, lawn, half, sidewalkX: (half + sidewalk / 2) * scale, laneX: (lane / 2) * scale, parked };
}
