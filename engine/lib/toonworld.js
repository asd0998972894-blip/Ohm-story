// Toon world: the channel's stylized "Roblox-cinematic" world (chosen by the user from a reference clip).
// Low-poly, saturated, toy-like buildings and trees with real surface detail (bevelled stone blocks, roof tiles,
// framed windows), soft cinematic light, glowing windows and lamps, painterly swirling sky with stars and moon,
// ground mist, depth of field, and big glowing magic VFX (magic circles, beams, vortex, rift, lightning, fire).
// Style guide: docs/style/toon_world_style.md. Example shots: shots/test_toon_castle_night.js, shots/test_toon_village_day.js
//
// Everything is deterministic: pass seeds, and drive animation only from t.
// Call toon.tick(t) once per frame (sky, flags, mist, vortex, rift and magic circles read the shared time).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { rng } from './stage.js';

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
  // stormy battlefield night (dragon scenes): ember-red horizon, dark violet clouds, scorched rock instead of grass
  storm: {
    skyTop: 0x0e0814, skyHorizon: 0x8a2a2a, cloud: 0x6a3a5a, cloudDark: 0x1a0c1e,
    stone: 0x8a8494, stoneDark: 0x4a4554, roof: 0x2a2a4a, window: 0xffa03a, lamp: 0xff9a40,
    grass: 0x34303c, grassVary: 0x4e4756, plaza: 0x6e6878, road: 0x5a5464,
    walls: [0x8a8090, 0x6a6070, 0x7a7080, 0x5a5060], roofs: [0x4a2a2a, 0x3a2a3a, 0x2a2a4a, 0x4a3a2a],
    mountain: 0x3e2a48, fog: 0x2a1222, mist: 0x8a4a5a, magic: 0xff4a2a,
  },
};

// ---------- world scale ----------
// The set builders below work in metres (door 2 m, storey 3-4 m, lane 3.5 m). Ohm is 5.7 units tall, so sets are
// placed in a group scaled by WORLD (= Roblox-like proportions: a door is a bit taller than a character).
export const WORLD = 3;

// ---------- shared time ----------
const uTime = { value: 0 };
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
    scene.fog = new THREE.FogExp2(PALETTE.night.fog, 0.0042 / WORLD);
    renderer.toneMappingExposure = 1.25;
    grade.uniforms.tint.value.set(0.98, 0.97, 1.06);
  } else if (mode === 'dusk') {
    lights.hemi.color.set(0xffc0a0); lights.hemi.groundColor.set(0x3a2a40); lights.hemi.intensity = 1.0;
    lights.key.color.set(0xffa868); lights.key.intensity = 3.0; lights.key.position.set(-20, 12, -18);
    lights.rim.color.set(0xff7aa8); lights.rim.intensity = 1.6; lights.rim.position.set(14, 8, -12);
    lights.fill.color.set(0x6a5aa0); lights.fill.intensity = 0.6;
    scene.fog = new THREE.FogExp2(PALETTE.dusk.fog, 0.004 / WORLD);
    renderer.toneMappingExposure = 1.1;
    grade.uniforms.tint.value.set(1.05, 0.99, 0.96);
  } else if (mode === 'storm') {
    lights.hemi.color.set(0xa890c0); lights.hemi.groundColor.set(0x3a1a1e); lights.hemi.intensity = 1.0;
    lights.key.color.set(0xd8d0ff); lights.key.intensity = 2.4; lights.key.position.set(-16, 26, -14);
    lights.rim.color.set(0xff5a2a); lights.rim.intensity = 2.8; lights.rim.position.set(10, 8, 18);
    lights.fill.color.set(0x7a5a8a); lights.fill.intensity = 1.0;
    scene.fog = new THREE.FogExp2(PALETTE.storm.fog, 0.004 / WORLD);
    renderer.toneMappingExposure = 1.45;
    grade.uniforms.tint.value.set(1.04, 0.98, 1.02);
  } else if (mode === 'interior') {        // warm torch/chandelier-lit hall (guildHall)
    lights.hemi.color.set(0xffe0b8); lights.hemi.groundColor.set(0x3a2a1e); lights.hemi.intensity = 1.0;
    lights.key.color.set(0xffd8a0); lights.key.intensity = 2.2; lights.key.position.set(-12, 30, 10);
    lights.rim.color.set(0x7ab8ff); lights.rim.intensity = 1.6; lights.rim.position.set(8, 14, -30);
    lights.fill.color.set(0x8a6a50); lights.fill.intensity = 0.8;
    scene.fog = new THREE.FogExp2(0x2a2018, 0.003 / WORLD);
    renderer.toneMappingExposure = 1.2;
    grade.uniforms.tint.value.set(1.04, 1.0, 0.95);
  } else if (mode === 'dungeon') {         // cold blue cave (dungeonGate night / dungeonHall)
    lights.hemi.color.set(0x8aa8ff); lights.hemi.groundColor.set(0x1a1a2a); lights.hemi.intensity = 0.9;
    lights.key.color.set(0xa8c0ff); lights.key.intensity = 1.6; lights.key.position.set(-10, 30, 12);
    lights.rim.color.set(0x7a5aff); lights.rim.intensity = 2.0; lights.rim.position.set(10, 10, -16);
    lights.fill.color.set(0x4a5a8a); lights.fill.intensity = 0.9;
    scene.fog = new THREE.FogExp2(0x0a0e1e, 0.006 / WORLD);
    renderer.toneMappingExposure = 1.4;
    grade.uniforms.tint.value.set(0.96, 1.0, 1.08);
  } else {
    lights.hemi.color.set(0xd2ecff); lights.hemi.groundColor.set(0x6aa040); lights.hemi.intensity = 1.25;
    lights.key.color.set(0xfff0d4); lights.key.intensity = 3.2; lights.key.position.set(16, 30, 14);
    lights.rim.color.set(0xffffff); lights.rim.intensity = 0.8; lights.rim.position.set(-10, 8, -14);
    lights.fill.color.set(0xa0c4ff); lights.fill.intensity = 0.45;
    scene.fog = new THREE.FogExp2(PALETTE.day.fog, 0.0032 / WORLD);
    renderer.toneMappingExposure = 1.05;
    grade.uniforms.tint.value.set(1.02, 1.0, 0.98);
  }
  grade.uniforms.contrast.value = (mode === 'storm' || mode === 'dungeon') ? 1.0 : 1.1;     // dark scenes: no contrast crush (it clips dark hues to pure green)
  Object.assign(lights.key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
  lights.key.shadow.camera.updateProjectionMatrix();
  stage.camera.far = 4000; stage.camera.updateProjectionMatrix();     // the world is big (WORLD scale)
}

// Film-style depth of field. Returns { pass, focus, aperture } (set focus = distance to the subject every frame).
// Transparent no-depth VFX (glows, mist, magic) are hidden from the depth render so they don't leave hard edges.
export function cinematicDOF(stage, { focus = 15, aperture = 0.0025, maxblur = 0.006 } = {}) {
  const pass = new BokehPass(stage.scene, stage.camera, { focus, aperture, maxblur });
  const orig = pass.render.bind(pass);
  pass.render = (...a) => {
    const hidden = [];
    stage.scene.traverse((o) => { const m = o.material; if (o.visible && m && m.transparent && m.depthWrite === false) { o.visible = false; hidden.push(o); } });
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
// Paired colour + height canvases, drawn once, then shared by every material that repeats them differently.
function pairCanvases(key, size, draw) {
  if (cache[key]) return cache[key];
  const col = document.createElement('canvas'), hgt = document.createElement('canvas');
  col.width = col.height = hgt.width = hgt.height = size;
  draw(col.getContext('2d'), hgt.getContext('2d'), size);
  return (cache[key] = { col, hgt });
}
function bevelBlock(g, h, x, y, w, hh, fill, r) {
  g.fillStyle = fill; g.fillRect(x, y, w, hh);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, hh);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + hh - 5, w, 5); g.fillRect(x + w - 5, y, 5, hh);
  for (let i = 0; i < 10; i++) {                 // speckles and chips
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.08)';
    g.fillRect(x + r() * (w - 8), y + r() * (hh - 8), 3 + r() * 9, 2 + r() * 6);
  }
  h.fillStyle = '#9a9a9a'; h.fillRect(x, y, w, hh);
  h.fillStyle = '#d0d0d0'; h.fillRect(x + 3, y + 3, w - 6, hh - 6);
  h.fillStyle = '#ffffff'; h.fillRect(x + 6, y + 6, w - 12, hh - 12);
}
// Stone blocks of mixed widths with bevels and chips.
const stoneC = () => pairCanvases('stoneC', 512, (g, h, S) => {
  const r = rng(77);
  g.fillStyle = '#77748a'; g.fillRect(0, 0, S, S); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  const rows = 6, bh = S / rows;
  for (let y = 0; y < rows; y++) {
    let x = -r() * S / 4;
    while (x < S) {
      const w = S / 7 + r() * S / 5, v = 185 + Math.floor(r() * 50);
      const fill = `rgb(${v},${v - 3},${v + 7})`;
      for (const ox of [0, -S]) bevelBlock(g, h, x + ox + 2, y * bh + 2, w - 4, bh - 4, fill, r);
      x += w;
    }
  }
});
// Overlapping roof tiles (rows run along the texture's x axis).
const roofC = () => pairCanvases('roofC', 256, (g, h, S) => {
  const r = rng(13);
  g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, S, S); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  const rows = 8, th = S / rows, tw = S / 8;
  for (let y = 0; y < rows; y++) for (let x = -1; x < 9; x++) {
    const px = (x + (y % 2) * 0.5) * tw, py = y * th, v = 200 + Math.floor(r() * 45);
    const gr = g.createLinearGradient(0, py, 0, py + th);
    gr.addColorStop(0, `rgb(${v - 50},${v - 50},${v - 50})`); gr.addColorStop(1, `rgb(${v},${v},${v})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(px + 1, py); g.lineTo(px + tw - 1, py); g.lineTo(px + tw - 1, py + th * 0.7);
    g.quadraticCurveTo(px + tw / 2, py + th * 1.15, px + 1, py + th * 0.7); g.closePath(); g.fill();
    const hg = h.createLinearGradient(0, py, 0, py + th); hg.addColorStop(0, '#202020'); hg.addColorStop(1, '#ffffff');
    h.fillStyle = hg; h.fillRect(px + 1, py, tw - 2, th);
  }
});
// Cobblestones for roads and the plaza.
const cobbleC = () => pairCanvases('cobbleC', 512, (g, h, S) => {
  const r = rng(31);
  g.fillStyle = '#6e6a7c'; g.fillRect(0, 0, S, S); h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  const n = 10, w = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 200 + Math.floor(r() * 45), jx = (r() - 0.5) * 6, jy = (r() - 0.5) * 6;
    bevelBlock(g, h, x * w + 3 + jx, y * w + 3 + jy, w - 6, w - 6, `rgb(${v},${v - 2},${v + 6})`, r);
  }
});
// Half-timbered / plank / brick / plaster house walls (one face of a box shows the whole texture).
const wallC = (style) => pairCanvases('wall_' + style, 256, (g, h, S) => {
  const r = rng(5 + style.length);
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  if (style === 'timber' || style === 'plaster') {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.fillRect(r() * S, r() * S, 2 + r() * 6, 2 + r() * 6); }
    if (style === 'timber') {
      g.fillStyle = '#4a3020'; h.fillStyle = '#ffffff';
      const beam = (x, y, w, hh) => { g.fillRect(x, y, w, hh); h.fillRect(x, y, w, hh); };
      beam(0, 0, S, 14); beam(0, S - 14, S, 14); beam(0, S * 0.48, S, 12); beam(0, 0, 14, S); beam(S - 14, 0, 14, S); beam(S / 2 - 6, 0, 12, S);
      g.lineWidth = 11; h.lineWidth = 11; g.strokeStyle = '#4a3020'; h.strokeStyle = '#fff';
      for (const [a, b, c, d] of [[14, S * 0.48, S / 2 - 6, 14], [S / 2 + 6, 14, S - 14, S * 0.48]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); h.beginPath(); h.moveTo(a, b); h.lineTo(c, d); h.stroke(); }
    }
  } else if (style === 'plank') {
    const n = 8, w = S / n;
    for (let i = 0; i < n; i++) { const v = 175 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v - 20},${v - 45})`; g.fillRect(i * w, 0, w - 3, S); h.fillStyle = '#fff'; h.fillRect(i * w + 2, 0, w - 7, S); }
  } else {   // brick
    g.fillStyle = '#d8d0c8'; g.fillRect(0, 0, S, S);
    const rows = 16, bh = S / rows, bw = S / 6;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 7; x++) {
      const v = 190 + Math.floor(r() * 50);
      bevelBlock(g, h, (x + (y % 2) * 0.5) * bw + 1, y * bh + 1, bw - 2, bh - 2, `rgb(${v},${v - 8},${v - 14})`, r);
    }
  }
});
const texCache = {};
function pairTex(kind, canv, rx, ry, rotation = 0) {
  const k = `${kind}|${rx.toFixed(2)}|${ry.toFixed(2)}|${rotation}`;
  return texCache[k] || (texCache[k] = { map: texFrom(canv.col, { repeat: [rx, ry], rotation }), bump: texFrom(canv.hgt, { repeat: [rx, ry], rotation, color: false }) });
}
export function stoneMat(color, rx = 1, ry = 1) { const t = pairTex('stone', stoneC(), Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))); return mat(color, { rough: 0.9, map: t.map, bump: t.bump, bumpScale: 3 }); }
export function roofMat(color, rx = 1, ry = 1, rotation = 0) { const t = pairTex('roof', roofC(), Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry)), rotation); return mat(color, { rough: 0.6, map: t.map, bump: t.bump, bumpScale: 2.5 }); }
export function cobbleMat(color, rx = 1, ry = 1) { const t = pairTex('cobble', cobbleC(), rx, ry); return mat(color, { rough: 0.9, map: t.map, bump: t.bump, bumpScale: 2.5 }); }
function wallMat(style, color) { const t = pairTex('wall_' + style, wallC(style), 1, 1); return mat(color, { rough: 0.9, map: t.map, bump: t.bump, bumpScale: 1.5 }); }
const glowTex = () => cache.glow || (cache.glow = canvasTex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}));
// Cloth that waves in the wind (flags and banners); uses the shared time.
function flagMat(color) {
  const k = 'flag' + color;
  if (cache[k]) return cache[k];
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += objectNormal * sin(uTime * 5.0 + uv.x * 7.0 + position.y * 0.6) * 0.22 * uv.x;`);
  };
  return (cache[k] = m);
}

// ---------- geometry batching (few draw calls for big towns) ----------
class Batch {
  constructor() { this.groups = new Map(); }
  add(geo, material, matrix) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(matrix);
    if (!this.groups.has(material)) this.groups.set(material, []);
    this.groups.get(material).push(g);
  }
  build(parent, { castShadow = true, receiveShadow = true } = {}) {
    const meshes = [];
    for (const [material, list] of this.groups) {
      const m = new THREE.Mesh(mergeGeometries(list, false), material);
      m.castShadow = castShadow && !material.transparent; m.receiveShadow = receiveShadow;
      parent.add(m); meshes.push(m);
    }
    return meshes;
  }
}
const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
const local = (base, x, y, z) => base.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));

function archShape(w, h, pointed) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0);
  if (pointed) { s.lineTo(w / 2, h - w * 0.55); s.quadraticCurveTo(w / 2, h - w * 0.1, 0, h); s.quadraticCurveTo(-w / 2, h - w * 0.1, -w / 2, h - w * 0.55); }
  else { s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); }
  s.lineTo(-w / 2, 0);
  return s;
}
function archGeo(w, h, pointed = false) { return new THREE.ShapeGeometry(archShape(w, h, pointed), 6); }
// Framed window: stone frame (extruded), glowing or glass pane, cross bars and a sill. `base` faces +z.
const winGeoCache = {};
function windowGeos(w, h, pointed) {
  const k = `${w}|${h}|${pointed}`;
  if (winGeoCache[k]) return winGeoCache[k];
  const fw = 0.22, outer = archShape(w + fw * 2, h + fw * 1.6, pointed), inner = archShape(w, h, pointed);
  const hole = new THREE.Path(inner.getPoints(10).map((p) => new THREE.Vector2(p.x, p.y + fw * 0.4)));
  outer.holes.push(hole);
  const frame = new THREE.ExtrudeGeometry(outer, { depth: 0.16, bevelEnabled: false, curveSegments: 6 });
  frame.translate(0, -fw * 0.4, 0);
  const pane = new THREE.ShapeGeometry(inner, 6);
  return (winGeoCache[k] = { frame, pane, barV: new THREE.BoxGeometry(0.09, h * 0.95, 0.06), barH: new THREE.BoxGeometry(w, 0.09, 0.06), sill: new THREE.BoxGeometry(w + 0.6, 0.16, 0.34) });
}
function windowInto(B, base, { w = 1, h = 2, pointed = true, pane, frame, bars = 0x2a2230 }) {
  const G = windowGeos(w, h, pointed);
  B.add(G.frame, frame, base);
  B.add(G.pane, pane, local(base, 0, 0, 0.02));
  B.add(G.barV, mat(bars, { rough: 0.8 }), local(base, 0, h * 0.48, 0.07));
  B.add(G.barH, mat(bars, { rough: 0.8 }), local(base, 0, h * 0.55, 0.07));
  B.add(G.sill, frame, local(base, 0, -0.12, 0.12));
}
const paneMat = (win, ei = 2.4) => (win == null ? mat(0x2a3a5c, { rough: 0.25 }) : mat(0x111111, { emissive: win, ei }));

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

// ---------- ground, mountains, mist ----------
// Flat grass ground with gentle low-poly hills that rise only beyond `flatRadius` (so the town stays level).
export function toonGround(scene, { mode = 'night', size = 760, seg = 140, flatRadius = 150, hill = 30, seed = 2 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const noise = createNoise2D(seed);
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(P.grass), b = new THREE.Color(P.grassVary), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const k = Math.min(1, Math.max(0, (r - flatRadius) / 120));
    pos.setY(i, k * k * hill * (0.6 + fbm(noise, x * 0.008, z * 0.008, 4)));
    c.copy(a).lerp(b, 0.5 + 0.5 * fbm(noise, x * 0.03 + 9, z * 0.03, 3));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; scene.add(m);
  return m;
}
// Ring of big low-poly mountains on the horizon (they fade into the fog for depth).
export function mountains(scene, { mode = 'night', radius = 360, count = 18, height = [38, 85], seed = 6 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const r = rng(seed), B = new Batch();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + r() * 0.3, d = radius + r() * 40, hh = height[0] + r() * (height[1] - height[0]);
    const geo = new THREE.ConeGeometry(hh * (0.9 + r() * 0.5), hh, 7, 3);
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) if (p.getY(v) < hh / 2 - 0.01) { p.setX(v, p.getX(v) * (0.85 + r() * 0.3)); p.setZ(v, p.getZ(v) * (0.85 + r() * 0.3)); p.setY(v, p.getY(v) + (r() - 0.5) * hh * 0.08); }
    B.add(geo, mat(new THREE.Color(P.mountain).offsetHSL(0, 0, (r() - 0.5) * 0.06).getHex(), { rough: 1, flat: true }), M4(Math.cos(a) * d, hh / 2 - 8, Math.sin(a) * d, r() * 6));
  }
  const g = new THREE.Group(); B.build(g, { castShadow: false }); scene.add(g);
  return g;
}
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

// ---------- roads & lamps ----------
// Cobblestone ring roads and straight spokes. Returns isRoad(x,z,margin) and lamp spots along the roads.
export function roads(scene, { mode = 'night', center = [0, 0], rings = [60, 105], ringWidth = 6, spokes = 8, spokeFrom = 20, spokeTo = 150, width = 6, extra = [], lampEvery = 14, seed = 3 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const g = new THREE.Group(); g.position.set(center[0], 0.04, center[1]);
  const lamps = [];
  for (const R of rings) {
    const m = new THREE.Mesh(new THREE.RingGeometry(R - ringWidth / 2, R + ringWidth / 2, 128, 1), cobbleMat(P.road, R / 2, 1));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m);
    const n = Math.floor((2 * Math.PI * R) / lampEvery);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; for (const s of [-1, 1]) lamps.push([center[0] + Math.cos(a) * (R + s * (ringWidth / 2 + 0.8)), center[1] + Math.sin(a) * (R + s * (ringWidth / 2 + 0.8))]); }
  }
  const segs = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + Math.PI / spokes;
    segs.push([center[0] + Math.cos(a) * spokeFrom, center[1] + Math.sin(a) * spokeFrom, center[0] + Math.cos(a) * spokeTo, center[1] + Math.sin(a) * spokeTo, width]);
  }
  for (const e of extra) segs.push([...e.slice(0, 4), e[4] ?? width]);
  for (const [x1, z1, x2, z2, w] of segs) {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), cobbleMat(P.road, 1, len / w));
    m.rotation.x = -Math.PI / 2; m.rotation.z = ang; m.position.set((x1 + x2) / 2 - center[0], 0.01, (z1 + z2) / 2 - center[1]); m.receiveShadow = true; g.add(m);
    const n = Math.floor(len / lampEvery);
    for (let i = 1; i < n; i++) { const k = i / n, x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k; for (const s of [-1, 1]) lamps.push([x + Math.cos(ang) * s * (w / 2 + 0.8), z - Math.sin(ang) * s * (w / 2 + 0.8)]); }
  }
  scene.add(g);
  const isRoad = (x, z, margin = 1) => {
    const dx = x - center[0], dz = z - center[1], d = Math.hypot(dx, dz);
    if (rings.some((R) => Math.abs(d - R) < ringWidth / 2 + margin)) return true;
    return segs.some(([x1, z1, x2, z2, w]) => {
      const vx = x2 - x1, vz = z2 - z1, L2 = vx * vx + vz * vz, k = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / L2));
      return Math.hypot(x - (x1 + vx * k), z - (z1 + vz * k)) < w / 2 + margin;
    });
  };
  return { group: g, isRoad, lamps };
}
// Street lamps (pole + glowing lantern). Batched, no real lights (the glow + bloom does the work).
export function lampPosts(scene, { positions, mode = 'night', height = 4.2 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const B = new Batch(), iron = mat(0x24222c, { rough: 0.5 });
  const glass = mode === 'night' ? mat(0x111111, { emissive: P.lamp, ei: 3.2 }) : mat(0xfff2d0, { emissive: P.lamp, ei: 0.3 });
  for (const [x, z] of positions) {
    B.add(new THREE.CylinderGeometry(0.09, 0.14, height, 6), iron, M4(x, height / 2, z));
    B.add(new THREE.BoxGeometry(0.42, 0.55, 0.42), glass, M4(x, height + 0.25, z));
    B.add(new THREE.ConeGeometry(0.38, 0.3, 4), iron, M4(x, height + 0.68, z, Math.PI / 4));
  }
  const g = new THREE.Group(); B.build(g); scene.add(g);
  return g;
}

// Round plaza (the stage in front of the castle): cobbles, a raised stone rim and a ring of lamps.
export function plaza(scene, { x = 0, z = 0, radius = 16, mode = 'night', ring = true, lamps = 10 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), cobbleMat(P.plaza, radius / 1.6, radius / 1.6));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; disc.receiveShadow = true; g.add(disc);
  const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.45, radius * 0.47, 96), mat(P.stoneDark, { rough: 0.8 }));
  inner.rotation.x = -Math.PI / 2; inner.position.y = 0.07; g.add(inner);
  if (ring) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.4, 6, 96), stoneMat(P.stoneDark, 24, 1));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.12; rim.receiveShadow = true; rim.castShadow = true; g.add(rim);
  }
  scene.add(g);
  if (lamps) lampPosts(scene, { mode, positions: Array.from({ length: lamps }, (_, i) => { const a = (i / lamps) * Math.PI * 2 + 0.3; return [x + Math.cos(a) * (radius + 1.4), z + Math.sin(a) * (radius + 1.4)]; }) });
  return g;
}

// ---------- castle ----------
function flagInto(B, { x, y, z, color, pole = 3, size = 1.6 }) {
  B.add(new THREE.CylinderGeometry(0.06, 0.06, pole, 5), mat(0x2a2830, { rough: 0.5 }), M4(x, y + pole / 2, z));
  B.add(new THREE.SphereGeometry(0.14, 6, 4), mat(0xd8b040, { rough: 0.3 }), M4(x, y + pole + 0.1, z));
  const fg = new THREE.PlaneGeometry(size * 1.5, size * 0.9, 8, 2); fg.translate(size * 0.75, 0, 0);
  B.add(fg, flagMat(color), M4(x + 0.06, y + pole - size * 0.5, z, 0.5));
}
function towerInto(B, P, { x, z, r, h, stone, roof, win, seed, roofH = 1.4, windows = true, flag = 0xc8282a }) {
  const rr = rng(seed);
  const wallM = stoneMat(stone, r * 2.2, h / 2.6);
  B.add(new THREE.CylinderGeometry(r, r * 1.04, h, 16), wallM, M4(x, h / 2, z));
  B.add(new THREE.CylinderGeometry(r * 1.14, r * 1.2, 1.6, 16), stoneMat(P.stoneDark, r * 2.4, 1), M4(x, 0.8, z));          // plinth
  B.add(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.35, 16), mat(P.stoneDark, { rough: 0.8 }), M4(x, h * 0.55, z));    // band
  B.add(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 1.1, 16), stoneMat(stone, r * 2.6, 1), M4(x, h + 0.25, z));            // cornice
  const n = Math.max(8, Math.round(r * 4));
  for (let i = 0; i < n; i++) {                                                                                                // corbels
    const a = (i / n) * Math.PI * 2;
    B.add(new THREE.BoxGeometry(0.45, 0.6, 0.4), mat(P.stoneDark, { rough: 0.85 }), M4(x + Math.sin(a) * r * 1.08, h - 0.5, z + Math.cos(a) * r * 1.08, a));
  }
  const coneH = r * roofH * 2.2;
  B.add(new THREE.ConeGeometry(r * 1.34, coneH, 16), roofMat(roof, 10, 6), M4(x, h + 0.8 + coneH / 2, z));
  flagInto(B, { x, y: h + 0.8 + coneH - 0.2, z, color: flag, pole: 2.6, size: 1.2 });
  if (!windows) return;
  const frame = mat(P.stoneDark, { rough: 0.85 }), pane = paneMat(win);
  for (let y = 3.6; y < h - 2.5; y += 4.4) {
    for (let k = 0; k < 4; k++) {
      if (rr() < 0.22) continue;
      const a = (k / 4) * Math.PI * 2 + rr() * 0.6;
      windowInto(B, M4(x + Math.sin(a) * (r + 0.04), y, z + Math.cos(a) * (r + 0.04), a), { w: 0.85, h: 1.8, pointed: true, pane, frame });
    }
  }
}
function wallInto(B, P, { x1, z1, x2, z2, h, t = 1.8, stone }) {
  const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  B.add(new THREE.BoxGeometry(t, h, len), stoneMat(stone, len / 3, h / 2.6), M4(cx, h / 2, cz, ang));
  B.add(new THREE.BoxGeometry(t + 0.5, 0.5, len), mat(P.stoneDark, { rough: 0.85 }), M4(cx, h - 0.1, cz, ang));            // walkway lip
  const mm = stoneMat(stone, 1, 1);
  for (let s = -len / 2 + 0.7; s <= len / 2 - 0.7; s += 1.7) {                                                                 // crenellations
    for (const side of [-1, 1]) B.add(new THREE.BoxGeometry(0.5, 1.0, 0.9), mm, M4(cx + Math.sin(ang) * s + Math.cos(ang) * side * (t / 2), h + 0.6, cz + Math.cos(ang) * s - Math.sin(ang) * side * (t / 2), ang));
  }
}
// A big fairy-tale castle: curtain wall with corner towers, gatehouse with portcullis, a keep and a tall spire.
// About 3.3 Ohm-heights per 20 units; default footprint ~36 x 36.
export function castle(scene, { x = 0, z = 0, rotY = 0, scale = 1, mode = 'night', seed = 4, stone, roof, window: win } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  stone = stone ?? P.stone; roof = roof ?? P.roof;
  if (win === undefined) win = P.window;            // null = dark glass (daytime)
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(scale);
  const B = new Batch();
  const S = 18;
  const corners = [[-S, -S], [S, -S], [S, S], [-S, S]];
  corners.forEach(([cx, cz], i) => towerInto(B, P, { x: cx, z: cz, r: 3.2, h: 15, stone, roof, win, seed: seed + i, flag: i % 2 ? 0x2a4ac8 : 0xc8282a }));
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    wallInto(B, P, { x1: ax, z1: az, x2: bx, z2: bz, h: 8.5, stone });
  }
  // gatehouse: two small towers, arch, portcullis, wooden doors, lanterns
  B.add(new THREE.BoxGeometry(9, 12, 3.4), stoneMat(stone, 3, 4.5), M4(0, 6, S));
  for (const sx of [-5, 5]) towerInto(B, P, { x: sx, z: S + 0.6, r: 1.9, h: 13.5, stone, roof, win, seed: seed + 20 + sx, windows: false });
  const archFrame = new THREE.ExtrudeGeometry((() => { const o = archShape(5.4, 7.2, false); o.holes.push(new THREE.Path(archShape(4.4, 6.6, false).getPoints(12))); return o; })(), { depth: 0.3, bevelEnabled: false });
  B.add(archFrame, stoneMat(P.stoneDark, 2, 2), M4(0, 0, S + 1.7));
  B.add(archGeo(4.4, 6.6), mat(0x3a2416, { rough: 0.9 }), M4(0, 0, S + 1.72));
  for (let i = -2; i <= 2; i++) B.add(new THREE.BoxGeometry(0.14, 5.6, 0.12), mat(0x1a1820, { rough: 0.5 }), M4(i * 0.8, 3.4, S + 1.85));
  for (let j = 0; j < 4; j++) B.add(new THREE.BoxGeometry(4.2, 0.14, 0.12), mat(0x1a1820, { rough: 0.5 }), M4(0, 1.6 + j * 1.3, S + 1.86));
  const lantern = mode === 'night' ? mat(0x111111, { emissive: P.lamp, ei: 3 }) : mat(0xfff2d0, { emissive: P.lamp, ei: 0.3 });
  for (const sx of [-3.3, 3.3]) B.add(new THREE.BoxGeometry(0.45, 0.65, 0.45), lantern, M4(sx, 4.6, S + 1.95));
  // keep
  const frame = mat(P.stoneDark, { rough: 0.85 }), pane = paneMat(win);
  B.add(new THREE.BoxGeometry(16, 20, 12), stoneMat(stone, 6, 8), M4(0, 10, -2));
  B.add(new THREE.BoxGeometry(16.6, 0.6, 12.6), mat(P.stoneDark, { rough: 0.85 }), M4(0, 20, -2));
  B.add(new THREE.BoxGeometry(16.6, 0.4, 12.6), mat(P.stoneDark, { rough: 0.85 }), M4(0, 10.5, -2));
  const roofG = new THREE.CylinderGeometry(1, 1, 12.8, 3); roofG.rotateX(-Math.PI / 2); roofG.scale(17.2 / 2 / 0.866, 7.5 / 1.5, 1);
  B.add(roofG, roofMat(roof, 6, 8, Math.PI / 2), M4(0, 20.3 + 0.5 * 7.5 / 1.5, -2));
  for (const [gx, gy, gw, gh] of [[0, 21.2, 1.3, 2.6], [-3.4, 20.9, 0.8, 1.4], [3.4, 20.9, 0.8, 1.4]]) windowInto(B, M4(gx, gy, 4.42), { w: gw, h: gh, pointed: true, pane, frame });   // gable windows
  const rr = rng(seed * 7);
  for (let y = 3; y < 18; y += 4.8) for (let xx = -6; xx <= 6; xx += 3) {
    if (rr() < 0.25) continue;
    windowInto(B, M4(xx, y, 4.0), { w: 1.1, h: 2.3, pointed: true, pane, frame });
  }
  for (let y = 3; y < 18; y += 4.8) for (const zz of [-5, 1]) for (const sx of [-1, 1]) {
    if (rr() < 0.35) continue;
    windowInto(B, M4(sx * 8.0, y, zz - 2 + 3, sx * Math.PI / 2), { w: 1.1, h: 2.3, pointed: true, pane, frame });
  }
  towerInto(B, P, { x: -6, z: 4, r: 2.4, h: 27, stone, roof, win, seed: seed + 11 });
  towerInto(B, P, { x: 6.5, z: -6, r: 3.3, h: 39, stone, roof, win, seed: seed + 12, roofH: 1.9, flag: 0xd8a020 });   // spire
  towerInto(B, P, { x: 7.2, z: 4.6, r: 1.8, h: 24, stone, roof, win, seed: seed + 13, flag: 0x2a4ac8 });
  towerInto(B, P, { x: -7.5, z: -7, r: 2.0, h: 30, stone, roof, win, seed: seed + 14 });
  B.build(g);
  scene.add(g);
  const toWorld = (v) => v.multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
  return { group: g, spireTop: toWorld(new THREE.Vector3(6.5, 39 + 0.8 + 3.3 * 1.9 * 2.2, -6)), gate: toWorld(new THREE.Vector3(0, 0, S + 1.8)) };
}

// ---------- village ----------
const WALL_STYLES = ['timber', 'plaster', 'brick', 'plank'];
function houseInto(B, P, r, { x, z, ry, lit, kind }) {
  const rot = new THREE.Matrix4().makeRotationY(ry);
  const at = (lx, ly, lz) => { const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(rot); return [x + v.x, ly, z + v.z]; };
  if (kind === 'hut') {           // round hut with a thatched cone roof and a skirt (day villages)
    const rad = 1.9 + r() * 0.9, hh = 2.3 + r() * 0.8;
    B.add(new THREE.CylinderGeometry(rad, rad * 1.05, hh, 12), wallMat('plank', 0xe0c090), M4(x, hh / 2, z, ry));
    B.add(new THREE.ConeGeometry(rad * 1.55, rad * 1.45, 12, 2), mat(0xe6b84a, { rough: 0.95, flat: true }), M4(x, hh + rad * 0.68, z, ry));
    B.add(new THREE.CylinderGeometry(rad * 1.58, rad * 1.62, 0.25, 12), mat(0xc8962e, { rough: 0.95 }), M4(x, hh + 0.02, z, ry));
    B.add(new THREE.BoxGeometry(0.9, 1.6, 0.12), mat(0x4a3020), M4(...at(0, 0.8, rad + 0.02), ry));
    return;
  }
  const style = WALL_STYLES[Math.floor(r() * WALL_STYLES.length)];
  const wallC = P.walls[Math.floor(r() * P.walls.length)], roofCol = P.roofs[Math.floor(r() * P.roofs.length)];
  const two = r() < 0.4;
  const w = 4.2 + r() * 2.2, d = 4 + r() * 1.8, h1 = 3.2 + r() * 0.8, h2 = two ? 2.8 : 0, h = h1 + h2, rh = 2.4 + r() * 1.4;
  B.add(new THREE.BoxGeometry(w, h1, d), wallMat(style, wallC), M4(x, h1 / 2, z, ry));
  if (two) B.add(new THREE.BoxGeometry(w + 0.5, h2, d + 0.5), wallMat(style === 'brick' ? 'timber' : style, wallC), M4(x, h1 + h2 / 2, z, ry));   // jettied upper floor
  const ow = two ? w + 0.5 : w, od = two ? d + 0.5 : d;
  B.add(new THREE.BoxGeometry(ow + 0.2, 0.35, od + 0.2), mat(0x3a2a20, { rough: 0.9 }), M4(x, 0.17, z, ry));                // foundation
  const roof = new THREE.CylinderGeometry(1, 1, od + 0.8, 3); roof.rotateX(-Math.PI / 2); roof.scale((ow + 1.0) / 2 / 0.866, rh / 1.5, 1);
  B.add(roof, roofMat(roofCol, 3, 2, Math.PI / 2), M4(x, h + 0.5 * rh / 1.5, z, ry));
  B.add(new THREE.BoxGeometry(0.8, 2.4, 0.8), wallMat('brick', 0xb08070), M4(...at(ow * 0.25, h + rh * 0.55, -od * 0.18), ry));   // chimney
  const pane = lit ? mat(0x111111, { emissive: P.window ?? 0xffcf3a, ei: 2.2 }) : mat(0x2a3a5c, { rough: 0.25 });
  const trim = mat(0xf0e8d8, { rough: 0.8 });
  for (const side of [1, -1]) {
    const face = ry + (side < 0 ? Math.PI : 0);
    for (const [wx, wy, dd] of [[-w * 0.27, h1 * 0.5, d], [w * 0.27, h1 * 0.5, d], ...(two ? [[-ow * 0.25, h1 + h2 * 0.45, od], [ow * 0.25, h1 + h2 * 0.45, od]] : [])]) {
      if (side > 0 && wy < h1 && Math.abs(wx) < 0.9) continue;
      if (r() < 0.15) continue;
      const base = M4(...at(wx, wy, side * (dd / 2 + 0.01)), face);
      B.add(new THREE.BoxGeometry(1.05, 1.25, 0.12), trim, base);
      B.add(new THREE.PlaneGeometry(0.8, 1.0), pane, local(base, 0, 0, 0.07));
      B.add(new THREE.BoxGeometry(0.06, 1.0, 0.05), trim, local(base, 0, 0, 0.09));
      B.add(new THREE.BoxGeometry(0.8, 0.06, 0.05), trim, local(base, 0, 0, 0.09));
    }
  }
  const doorBase = M4(...at(0, 0, d / 2 + 0.01), ry);
  B.add(new THREE.BoxGeometry(1.4, 2.25, 0.12), trim, local(doorBase, 0, 1.12, 0));
  B.add(new THREE.BoxGeometry(1.1, 2.0, 0.1), mat(0x5a3420, { rough: 0.9 }), local(doorBase, 0, 1.0, 0.06));
  if (lit) B.add(new THREE.BoxGeometry(0.3, 0.4, 0.3), mat(0x111111, { emissive: P.lamp, ei: 2.6 }), local(doorBase, 0.95, 2.3, 0.2));   // door lantern
}
// Scatter houses in a ring around a centre. `avoid(x,z)` returns true to keep a spot empty.
// kind: 'house' | 'hut' | 'mix'. lit: fraction of houses with glowing windows (night). spacing: min distance.
export function village(scene, { center = [0, 0], inner = 50, outer = 140, count = 160, mode = 'night', kind = 'house', lit = 0.8, avoid = () => false, spacing = 8, faceTo, seed = 5 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const r = rng(seed), B = new Batch(), spots = [];
  const grid = new Map(), key = (x, z) => `${Math.floor(x / spacing)},${Math.floor(z / spacing)}`;
  const near = (x, z) => { const gx = Math.floor(x / spacing), gz = Math.floor(z / spacing);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [sx, sz] of grid.get(`${gx + i},${gz + j}`) || []) if (Math.hypot(sx - x, sz - z) < spacing) return true; return false; };
  let tries = 0;
  while (spots.length < count && tries++ < count * 30) {
    const a = r() * Math.PI * 2, d = Math.sqrt(inner * inner + r() * (outer * outer - inner * inner));
    const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
    if (avoid(x, z) || near(x, z)) continue;
    spots.push([x, z]); const k0 = key(x, z); if (!grid.has(k0)) grid.set(k0, []); grid.get(k0).push([x, z]);
    const k = kind === 'mix' ? (r() < 0.45 ? 'hut' : 'house') : kind;
    const ry = faceTo ? faceTo(x, z) : Math.atan2(center[0] - x, center[1] - z) + (r() - 0.5) * 0.6;
    houseInto(B, P, r, { x, z, ry, lit: r() < lit, kind: k });
  }
  const g = new THREE.Group(); B.build(g); scene.add(g);
  return { group: g, spots };
}

// ---------- trees & bushes ----------
// Low-poly instanced trees. kind: 'cone' (stacked cones), 'pine' (three tiers), 'round' (puffy) or 'autumn' (round, red/orange).
export function toonTrees(scene, { positions, kind = 'cone', mode = 'night', scale = [0.8, 1.5], seed = 8, heightAt = () => 0, colors } = {}) {
  const r = rng(seed), n = positions.length;
  if (!n) return null;
  let foliage;
  const cone = (rad, h, y) => { const g = new THREE.ConeGeometry(rad, h, 8); g.translate(0, y, 0); return g.toNonIndexed(); };
  if (kind === 'cone') foliage = mergeGeometries([cone(2.2, 4, 3.2), cone(1.6, 3.2, 5.4)]);
  else if (kind === 'pine') foliage = mergeGeometries([cone(2.4, 3.4, 2.9), cone(1.9, 3.0, 4.6), cone(1.3, 2.6, 6.2)]);
  else {
    const blobs = [[0, 3.6, 0, 2.1], [1.1, 3.1, 0.4, 1.4], [-1.0, 3.2, -0.3, 1.5], [0.2, 4.6, -0.2, 1.4]].map(([x, y, z, s]) => { const g = new THREE.IcosahedronGeometry(s, 1); g.translate(x, y, z); return g.toNonIndexed(); });
    foliage = mergeGeometries(blobs);
  }
  const trunk = new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6); trunk.translate(0, 1.1, 0);
  const pal = colors ?? (kind === 'autumn' ? [0xd8402a, 0xf09a2a] : mode === 'night' ? [0x1b5232, 0x2c7442] : [0x2f9a4a, 0x62c85a]);
  const fM = new THREE.InstancedMesh(foliage, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), n);
  const tM = new THREE.InstancedMesh(trunk, mat(0x6a4a30, { rough: 0.9 }), n);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  positions.forEach(([x, z], i) => {
    const s = scale[0] + r() * (scale[1] - scale[0]);
    m4.compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * (0.9 + r() * 0.25), s));
    fM.setMatrixAt(i, m4); tM.setMatrixAt(i, m4);
    fM.setColorAt(i, c.set(pal[0]).lerp(new THREE.Color(pal[1]), r()));
  });
  for (const m of [fM, tM]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  return { foliage: fM, trunks: tM };
}
// Small round bushes (instanced) to fill gaps along roads and walls.
export function bushes(scene, { positions, mode = 'night', seed = 4, scale = [0.6, 1.3] } = {}) {
  const r = rng(seed), n = positions.length;
  if (!n) return null;
  const geo = new THREE.IcosahedronGeometry(1, 1); geo.scale(1.2, 0.8, 1.2); geo.translate(0, 0.5, 0);
  const pal = mode === 'night' ? [0x1d4a2e, 0x2a6a3c] : [0x3aa84a, 0x7acc5a];
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), n);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  positions.forEach(([x, z], i) => { const s = scale[0] + r() * (scale[1] - scale[0]); m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); m.setMatrixAt(i, m4); m.setColorAt(i, c.set(pal[0]).lerp(new THREE.Color(pal[1]), r())); });
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  return m;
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
export function toonFire(scene, { x = 0, z = 0, y = 0, scale = 1, seed = 2, colors = [0xff5a10, 0xffc020, 0xff8a30] } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const geo = new THREE.ConeGeometry(0.6 - i * 0.05, 2.2 - i * 0.2, 6); geo.translate(0, (2.2 - i * 0.2) / 2, 0);
    const m = new THREE.Mesh(geo, glowMat(i < 2 ? colors[0] : colors[1], 1.8, 0.85));
    m.position.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); m.userData.ph = r() * 6.28; g.add(m); flames.push(m);
  }
  const light = new THREE.PointLight(colors[2], 12 * scale, 10 * scale, 1.6); light.position.y = 1.5; g.add(light);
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
export function kingdom(scene, { mode = 'night', seed = 1, castleZ = -62, houses = 380, trees = 420, kind, mist = true, scale = WORLD, sky = true } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  if (sky) toonSky(root, { mode, swirl: mode === 'night' ? 0.6 : 0.15, swirlDir: [0, 0.9, -0.5], cloudCover: mode === 'night' ? 0.55 : 0.38 });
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
  if (mist) groundMist(scene, { mode, opacity: mode === 'night' ? 0.2 : 0.12 });
  const W = (v) => v.clone().multiplyScalar(scale);
  return { root: scene, scale, ground, plaza: pl, castle: { ...c, spireTop: W(c.spireTop), gate: W(c.gate) }, town, forest, roads: rd,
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
const asphaltC = () => pairCanvases('asphaltC', 256, (g, h, S) => {
  const r = rng(91);
  g.fillStyle = '#5a5a62'; g.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 1800; i++) { const v = 70 + Math.floor(r() * 60); g.fillStyle = `rgb(${v},${v},${v + 6})`; const x = r() * S, y = r() * S, s = 1 + r() * 2.5; g.fillRect(x, y, s, s); h.fillStyle = r() < 0.5 ? '#9a9a9a' : '#666'; h.fillRect(x, y, s, s); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(30,30,34,0.5)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
});
export function street(scene, { mode = 'day', length = 260, lane = 3.6, lanes = 2, sidewalk = 3, houses = true, carsParked = 10, keepClear = [-14, 16], seed = 4, scale = WORLD, mountainsOn = true, mist = false } = {}) {
  const P = PALETTE[mode] || PALETTE.day;
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  toonSky(root, { mode, cloudCover: mode === 'night' ? 0.5 : 0.36, swirl: 0.1 });
  if (mountainsOn) mountains(scene, { mode, seed: seed + 2, radius: 300 });
  toonGround(scene, { mode, seed: seed + 1, flatRadius: 120 });
  const roadW = lane * lanes, half = roadW / 2, r = rng(seed);
  const at = pairTex('asphalt', asphaltC(), roadW / 4, length / 4);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadW, length), mat(0x8a8a92, { rough: 0.92, map: at.map, bump: at.bump, bumpScale: 1.5 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
  const B = new Batch(), paint = mat(0xf4f4ec, { rough: 0.6 }), yellow = mat(0xf2c23a, { rough: 0.6 });
  for (let zz = -length / 2 + 2; zz < length / 2; zz += 6) B.add(new THREE.BoxGeometry(0.15, 0.02, 3), lanes > 1 ? yellow : paint, M4(0, 0.03, zz));   // centre dashes
  for (const sx of [-1, 1]) B.add(new THREE.BoxGeometry(0.14, 0.02, length), paint, M4(sx * (half - 0.3), 0.03, 0));        // edge lines
  for (let k = 0; k < 7; k++) B.add(new THREE.BoxGeometry(0.5, 0.02, 3), paint, M4(-half + 0.6 + k * (roadW - 1.2) / 6, 0.03, 12));   // zebra crossing
  const swM = cobbleMat(P.plaza, sidewalk / 1.5, length / 1.5), curb = stoneMat(P.stoneDark, 1, length / 2);
  for (const sx of [-1, 1]) {
    B.add(new THREE.BoxGeometry(sidewalk, 0.18, length), swM, M4(sx * (half + sidewalk / 2), 0.09, 0));
    B.add(new THREE.BoxGeometry(0.25, 0.22, length), curb, M4(sx * (half + 0.12), 0.11, 0));
  }
  B.build(scene);
  const lamps = [], treesP = [], bushP = [];
  for (let zz = -length / 2 + 8; zz < length / 2; zz += 16) for (const sx of [-1, 1]) { lamps.push([sx * (half + 0.6), zz]); treesP.push([sx * (half + sidewalk - 0.8), zz + 8]); }
  lampPosts(scene, { mode, positions: lamps });
  toonTrees(scene, { positions: treesP, kind: 'round', mode, seed: seed + 3, scale: [0.6, 0.8] });
  if (houses) {
    const HB = new Batch();
    for (const sx of [-1, 1]) for (let zz = -length / 2 + 6; zz < length / 2 - 4; zz += 9 + r() * 3) {
      const x = sx * (half + sidewalk + 6 + r() * 2);
      houseInto(HB, P, r, { x, z: zz, ry: sx > 0 ? -Math.PI / 2 : Math.PI / 2, lit: mode === 'night' ? r() < 0.8 : false, kind: 'house' });
      if (r() < 0.6) bushP.push([sx * (half + sidewalk + 1.4), zz + 3]);
    }
    HB.build(scene);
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
  if (mist) groundMist(scene, { mode, opacity: 0.1 });
  return { root: scene, scale, half, sidewalkX: (half + sidewalk / 2) * scale, laneX: (lane / 2) * scale, parked };
}


// ---------- ready-made set: ruined mountain-top battlefield (dragon fights) ----------
// A flat, cracked plateau on a mountain peak: broken temple columns and toppled drums, an old cracked stone
// floor (Ohm's stage at the origin), scattered boulders, lost swords and shields stuck in the ground, glowing
// lava cracks, small fires, embers, mist and lower peaks all around under a storm sky.
// Keep-clear corridor: |x| < clearX metres for z between clearZ[0] and clearZ[1] (camera behind Ohm, foe in front);
// keepClear: extra [x, z, radius] circles in metres (camera spots) with no props.
// Example: episodes/weakest_class_dragon/shot01.js
export function ruinedPeak(scene, { mode = 'storm', seed = 3, scale = WORLD, clearX = 7, clearZ = [-14, 46], keepClear = [], swirl = 0.8, lowerMountains = true } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  const P = PALETTE[mode] || PALETTE.storm, r = rng(seed), noise = createNoise2D(seed);
  toonSky(root, { mode, swirl, swirlDir: [0, 0.8, 1], cloudCover: 0.62, speed: 1.6, stars: false });
  const lower = new THREE.Group(); lower.position.y = -55; scene.add(lower);
  if (lowerMountains) {      // off when a town far below must be seen (ending shots)
    mountains(lower, { mode, radius: 170, count: 16, height: [60, 120], seed: seed + 1 });
    mountains(lower, { mode, radius: 300, count: 20, height: [80, 150], seed: seed + 2 });
  }
  // plateau: flat in the middle, dropping away like a peak beyond ~40 m
  const heightAt = (x, z) => {
    const d = Math.hypot(x, z * 0.85), n = fbm(noise, x * 0.05, z * 0.05, 4);
    const edge = Math.max(0, d - 40);
    return (d < 12 ? 0 : (n - 0.5) * Math.min(1, (d - 12) / 14) * 1.6) - Math.pow(edge, 1.35) * 0.5 + (edge > 0 ? (n - 0.5) * edge * 0.35 : 0);
  };
  const geo = new THREE.PlaneGeometry(300, 300, 150, 150); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const ca = new THREE.Color(P.grass), cb = new THREE.Color(P.grassVary), scorch = new THREE.Color(0x1e1a22), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightAt(x, z));
    c.copy(ca).lerp(cb, 0.5 + 0.6 * (fbm(noise, x * 0.12 + 7, z * 0.12, 3) - 0.5));
    c.lerp(scorch, Math.max(0, fbm(noise, x * 0.04 - 3, z * 0.04 + 5, 3) - 0.45) * 1.6);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);

  const B = new Batch();
  const clear = (x, z, m = 0) => (Math.abs(x) < clearX + m && z > clearZ[0] - m && z < clearZ[1] + m) || keepClear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + m);
  // old cracked temple floor around the origin: big flagstones, some missing, some tilted
  const flag = cobbleMat(P.road, 1, 1), flagDark = cobbleMat(P.stoneDark, 1, 1);
  for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
    const x = gx * 2.1 + (r() - 0.5) * 0.2, z = gz * 2.1 + (r() - 0.5) * 0.2, d = Math.hypot(x, z);
    if (d > 13 || (d > 6 && r() < (d - 6) / 9)) continue;
    const tilt = d > 5 && r() < 0.25 ? (r() - 0.5) * 0.25 : 0;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.08 + (tilt ? 0.12 : 0), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, r() * 0.1, -tilt * 0.6)), new THREE.Vector3(1, 1, 1));
    B.add(new THREE.BoxGeometry(1.95, 0.25, 1.95), r() < 0.3 ? flagDark : flag, m);
  }
  // broken columns in a rough ring (temple ruin), standing at different heights; drums toppled nearby
  const stone = stoneMat(P.stone, 1, 2), stoneD = mat(P.stoneDark, { rough: 0.9, flat: true });
  const ring = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.1, R = 19 + (i % 2) * 3; ring.push([Math.cos(a) * R, Math.sin(a) * R * 1.1]); }
  ring.forEach(([x, z], i) => {
    if (clear(x, z, 1.5)) return;
    const h = [9, 3.2, 6.5, 1.8, 7.8, 4.2, 2.6, 8.6][i % 8];
    B.add(new THREE.CylinderGeometry(0.85, 0.95, h, 10), stone, M4(x, h / 2, z, r()));
    B.add(new THREE.BoxGeometry(2.4, 0.6, 2.4), stoneD, M4(x, 0.3, z, r()));          // plinth
    if (h > 7) B.add(new THREE.BoxGeometry(2.2, 0.7, 2.2), stoneD, M4(x, h + 0.35, z, r()));   // surviving capital
    else { const g = new THREE.ConeGeometry(0.9, 0.9, 7); B.add(g, stone, M4(x, h + 0.3, z, r())); }  // jagged break
    if (h < 5) {                                                                        // its fallen drums
      const a = r() * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const d = new THREE.CylinderGeometry(0.85, 0.85, 1.6, 10); d.rotateZ(Math.PI / 2);
        const px = x + Math.cos(a) * (2 + k * 1.9), pz = z + Math.sin(a) * (2 + k * 1.9);
        if (!clear(px, pz)) B.add(d, stone, M4(px, 0.8 + heightAt(px, pz), pz, -a + (r() - 0.5) * 0.3));
      }
    }
  });
  // broken archway behind Ohm's left and a fallen lintel
  B.add(new THREE.BoxGeometry(1.6, 8, 1.6), stone, M4(-15, 4, -6)); B.add(new THREE.BoxGeometry(1.6, 5, 1.6), stone, M4(-15, 2.5, 2));
  B.add(new THREE.BoxGeometry(1.9, 1.2, 6.5), stoneD, M4(-15, 8.4, -4.2));
  // boulders (low-poly) scattered over the plateau and the slopes
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2, d = 10 + Math.pow(r(), 0.7) * 70, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear(x, z, 1)) continue;
    const s = 0.4 + r() * (d > 40 ? 4 : 1.8);
    const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.6 + r() * 0.5, 1);
    B.add(g, mat(new THREE.Color(P.stoneDark).offsetHSL(0, 0, (r() - 0.5) * 0.08).getHex(), { rough: 0.95, flat: true }), M4(x, heightAt(x, z) + s * 0.25, z, r() * 6));
  }
  // lost swords and round shields of the warriors who fell back
  const steel = mat(0x9aa2ae, { rough: 0.35 }), wood = mat(0x5a3a22, { rough: 0.85 }), rim = mat(0x6a6a72, { rough: 0.4 });
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = 7 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear(x, z, -2) && Math.abs(x) < 3) continue;
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6));
    const base = new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z), z), tilt, new THREE.Vector3(1, 1, 1));
    if (i % 3) {
      B.add(new THREE.BoxGeometry(0.12, 1.3, 0.03), steel, local(base, 0, 0.5, 0));
      B.add(new THREE.BoxGeometry(0.42, 0.07, 0.08), rim, local(base, 0, 1.15, 0));
      B.add(new THREE.BoxGeometry(0.06, 0.3, 0.06), wood, local(base, 0, 1.33, 0));
    } else {
      const sh = new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12); sh.rotateX(Math.PI / 2 - 0.35);
      B.add(sh, wood, local(base, 0, 0.45, 0));
      const bo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8); bo.rotateX(Math.PI / 2 - 0.35); B.add(bo, rim, local(base, 0, 0.47, 0.03));
    }
  }
  B.build(scene);
  // glowing lava cracks across the plateau (additive decal) + a few fires
  const cracks = canvasTex(1024, (g, S) => {
    const rr = rng(seed + 40); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 26; k++) {
      let x = rr() * S, y = rr() * S, a = rr() * 6.28; const n = 5 + Math.floor(rr() * 9);
      if (Math.hypot(x - S / 2, y - S / 2) < S * 0.06) continue;
      g.lineWidth = 2 + rr() * 5; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < n; j++) { a += (rr() - 0.5) * 1.3; x += Math.cos(a) * (10 + rr() * 26); y += Math.sin(a) * (10 + rr() * 26); g.lineTo(x, y); }
      g.stroke();
    }
  });
  const crackMat = new THREE.MeshBasicMaterial({ map: cracks, color: new THREE.Color(0xff5a18).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), crackMat); crackMesh.rotation.x = -Math.PI / 2; crackMesh.position.y = 0.22; crackMesh.renderOrder = 3; scene.add(crackMesh);
  const fires = [[-12, 14], [14, 10], [-22, 30], [20, 34], [-16, -4], [18, -2], [27, 4], [-27, 8]].filter(([x, z]) => !keepClear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + 3))
    .map(([x, z], i) => toonFire(scene, { x, z, y: heightAt(x, z), scale: 0.9 + (i % 3) * 0.35, seed: seed + i }));
  groundMist(scene, { mode, opacity: 0.16, radius: 110, y: 0.5 });
  const embers = floaters(root, { count: 420, center: [0, 0, 40], area: 170, height: 60, color: 0xff7a30, size: 0.45, seed: seed + 9, rise: 1.6 });
  return {
    root: scene, scale, ground, fires, embers, cracks: crackMat,
    heightAt: (x, z) => heightAt(x / scale, z / scale) * scale,
    tick(t) { fires.forEach((f) => f.update(t)); embers.update(t); crackMat.color.set(0xff5a18).multiplyScalar(1.8 + 0.5 * Math.sin(t * 1.7)); },
  };
}


// ---------- magic crystal (class awakening, dungeon light) ----------
// Tall floating faceted crystal with an inner glow, slow spin and bob. update(t, { color, power })  power 0..1+
export function crystal(scene, { x = 0, y = 0, z = 0, scale = 1, color = 0x5ad8ff } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); scene.add(g);
  const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(1, 2.2, 1);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: color, emissiveIntensity: 0.8, flatShading: true });
  const body = new THREE.Mesh(geo, m); body.castShadow = true; g.add(body);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2), toneMapped: false })); core.scale.y = 2; g.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); halo.scale.set(7, 9, 1); g.add(halo);
  const small = [0, 1, 2, 3].map((i) => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), m); s.scale.y = 1.8; g.add(s); return s; });
  const light = new THREE.PointLight(color, 30, 30, 1.5); g.add(light);
  const c = new THREE.Color();
  return { group: g, update(t, { color: col = color, power = 1 } = {}) {
    c.set(col); m.color.copy(c); m.emissive.copy(c); m.emissiveIntensity = 0.15 + power * 0.45;
    body.rotation.y = t * 0.6; body.position.y = Math.sin(t * 1.4) * 0.15; core.rotation.y = -t;
    halo.material.color.copy(c).multiplyScalar(0.12 + power * 0.5); halo.scale.set(5 + power * 4, 7 + power * 5, 1);
    light.color.copy(c); light.intensity = 6 + power * 14;
    small.forEach((s, i) => { const a = t * 0.9 + i * Math.PI / 2; s.position.set(Math.cos(a) * 1.9, Math.sin(t * 2 + i) * 0.5, Math.sin(a) * 1.9); s.rotation.y = t * 2; });
  } };
}

// ---------- adventurer guild hall (interior) ----------
// Long stone hall: pillars, tall glowing windows, hanging banners, chandeliers, long wooden tables; a raised dais
// with a magic circle at the far end (z = -dais). Ohm's mark spot is the dais front (0, 0, -dais + 6) in metres.
// Returns { root, scale, crystalPos (world), daisFront (world), tick(t) }.  Use with mood 'interior'.
export function guildHall(scene, { scale = WORLD, length = 44, width = 26, height = 15, dais = 16, seed = 6 } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  const r = rng(seed), B = new Batch(), P = PALETTE.night;
  const floor = cobbleMat(0xb8a890, width / 2.5, length / 2.5), wallM = stoneMat(0xc8b8a0, length / 3, height / 2.6), dark = mat(0x4a3a2c, { rough: 0.85 });
  B.add(new THREE.BoxGeometry(width, 0.3, length), floor, M4(0, -0.15, 0));
  B.add(new THREE.BoxGeometry(width - 4, 0.12, length - 6), mat(0x8a2a2a, { rough: 0.95 }), M4(0, 0.06, 2));                           // long red carpet
  for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.8, height, length), wallM, M4(s * width / 2, height / 2, 0));
  B.add(new THREE.BoxGeometry(width, height, 0.8), wallM, M4(0, height / 2, -length / 2));
  B.add(new THREE.BoxGeometry(width, height, 0.8), wallM, M4(0, height / 2, length / 2));
  // windows (glowing warm, pointed) along both walls
  const pane = mat(0x111111, { emissive: 0xffcf7a, ei: 1.3 }), frame = mat(0x6a5a4a, { rough: 0.85 });
  for (let z = -length / 2 + 6; z < length / 2 - 3; z += 7) for (const s of [-1, 1])
    windowInto(B, new THREE.Matrix4().compose(new THREE.Vector3(s * (width / 2 - 0.42), 4.5, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s * Math.PI / 2), new THREE.Vector3(1, 1, 1)), { w: 2.2, h: 6, pointed: true, pane, frame });
  windowInto(B, M4(0, 7, -length / 2 + 0.42), { w: 5, h: 7, pointed: true, pane: mat(0x111111, { emissive: 0x7ad0ff, ei: 0.8 }), frame });     // big rose window behind the dais
  // pillars + beams
  for (let z = -length / 2 + 3; z < length / 2; z += 7) for (const s of [-1, 1]) {
    B.add(new THREE.CylinderGeometry(0.8, 0.9, height, 10), stoneMat(0xd8c8b0, 2, height / 2.6), M4(s * (width / 2 - 2.6), height / 2, z));
    B.add(new THREE.BoxGeometry(2.2, 0.8, 2.2), dark, M4(s * (width / 2 - 2.6), 0.4, z));
    B.add(new THREE.BoxGeometry(width, 0.8, 0.8), dark, M4(0, height - 0.5, z));
  }
  // dais with steps
  B.add(new THREE.BoxGeometry(width - 2, 1.0, 10), stoneMat(0xd8ccb8, 8, 3), M4(0, 0.5, -length / 2 + 5));
  B.add(new THREE.BoxGeometry(10, 0.5, 1.2), stoneMat(0xd8ccb8, 3, 1), M4(0, 0.25, -length / 2 + 10.6));
  B.add(new THREE.CylinderGeometry(0.8, 1.05, 2.0, 8), stoneMat(0xe8dcc8, 2, 1), M4(0, 2.0, -length / 2 + 4));                          // crystal pedestal
  // long tables with benches and mugs along the sides
  for (const s of [-1, 1]) for (let z = -6; z <= 12; z += 9) {
    B.add(new THREE.BoxGeometry(2.2, 0.25, 6.5), mat(0x7a5232, { rough: 0.8 }), M4(s * 7.2, 1.15, z));
    for (const lz of [-2.8, 2.8]) for (const lx of [-0.8, 0.8]) B.add(new THREE.BoxGeometry(0.25, 1.1, 0.25), dark, M4(s * 7.2 + lx, 0.55, z + lz));
    for (const bx of [-1.7, 1.7]) B.add(new THREE.BoxGeometry(0.6, 0.6, 6.0), mat(0x6a4428, { rough: 0.85 }), M4(s * 7.2 + bx, 0.3, z));
    for (let i = 0; i < 4; i++) B.add(new THREE.CylinderGeometry(0.16, 0.14, 0.4, 8), mat(0xb08a4a, { rough: 0.5 }), M4(s * 7.2 + (r() - 0.5) * 1.2, 1.47, z + (r() - 0.5) * 5));
  }
  B.build(scene);
  // banners hanging between pillars (cloth with a gold stripe)
  const banner = (color) => canvasTex(128, (g, S) => { g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, S, S); g.fillStyle = '#e8c050'; g.fillRect(0, S * 0.08, S, S * 0.06); g.beginPath(); g.arc(S / 2, S * 0.5, S * 0.18, 0, 7); g.fill(); });
  const banners = [];
  for (let z = -length / 2 + 6.5; z < length / 2 - 3; z += 7) for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5.5, 1, 6), new THREE.MeshStandardMaterial({ map: banner(s > 0 ? 0x2a4ab0 : 0xb02a2a), side: THREE.DoubleSide, roughness: 0.9 }));
    m.position.set(s * (width / 2 - 0.6), height - 4.5, z); m.rotation.y = -s * Math.PI / 2; scene.add(m); banners.push(m);
  }
  // chandeliers: ring + candle glows + warm light
  const chand = [];
  for (const z of [-8, 4, 15]) {
    const g = new THREE.Group(); g.position.set(0, height - 3.5, z); scene.add(g);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 6, 20), dark).rotateX(Math.PI / 2));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(0xffb040).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(0.9); sp.position.set(Math.cos(a) * 2.2, 0.35, Math.sin(a) * 2.2); g.add(sp); }
    const l = new THREE.PointLight(0xffb060, 60, 40, 1.4); l.position.y = -0.5; g.add(l); chand.push(g);
  }
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.6, length), mat(0x3a2a1e, { rough: 0.9 })); ceil.position.y = height + 0.3; ceil.castShadow = false; scene.add(ceil);
  const circle = magicCircle(scene, { x: 0, z: -length / 2 + 4, y: 1.04, radius: 4.5, color: 0x5ad8ff, intensity: 1.6 });
  const dust = floaters(scene, { count: 160, center: [0, 0, 0], area: 22, height: 12, color: 0xffd890, size: 0.08, rise: 0.05 });
  const W = (x, y, z) => new THREE.Vector3(x * scale, y * scale, z * scale);
  return {
    root: scene, scale, circle, crystalPos: W(0, 5.2, -length / 2 + 4), daisFront: W(0, 1.0, -length / 2 + 8.2), floorY: 0,
    tick(t, { circleOn = 1 } = {}) { dust.update(t); circle.update(t, { on: circleOn, spin: 0.3 }); chand.forEach((g, i) => { g.rotation.y = Math.sin(t * 0.4 + i) * 0.05; }); banners.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.8 + i) * 0.02; }); },
  };
}

// ---------- ancient dungeon gate (exterior) ----------
// A cliff of big low-poly rocks with a huge carved stone doorway (dark inside), wide steps, blue-flame braziers,
// guardian statues, dead trees, mist. Night, cold blue. The doorway centre is (0, 0, -gateZ) metres.
export function dungeonGate(scene, { scale = WORLD, gateZ = 26, seed = 8 } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  const r = rng(seed), B = new Batch(), P = PALETTE.night;
  toonSky(root, { mode: 'night', swirl: 0.3, cloudCover: 0.6, stars: true });
  toonGround(scene, { mode: 'night', seed, flatRadius: 60, hill: 18 });
  mountains(scene, { mode: 'night', seed: seed + 1 });
  const rockM = mat(0x5a5870, { rough: 0.95, flat: true }), rockD = mat(0x3e3c52, { rough: 0.95, flat: true });
  // cliff wall
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 120, z = -gateZ - 4 - r() * 14, s = 5 + r() * 9;
    if (Math.abs(x) < 9 && z > -gateZ - 8) continue;
    const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 1.2 + r() * 0.8, 0.8);
    B.add(g, r() < 0.5 ? rockM : rockD, M4(x, s * 0.7 + (Math.abs(x) < 14 ? 10 : r() * 8), z, r() * 6));
  }
  // the doorway: huge blocks framing a dark opening + lintel with runes
  const st = stoneMat(0x8a88a0, 3, 5), stD = mat(0x2a2838, { rough: 0.9 });
  for (const s of [-1, 1]) { B.add(new THREE.BoxGeometry(4, 16, 4), st, M4(s * 7, 8, -gateZ)); B.add(new THREE.BoxGeometry(5, 2, 5), stD, M4(s * 7, 1, -gateZ)); }
  B.add(new THREE.BoxGeometry(19, 3.5, 4.5), st, M4(0, 17.5, -gateZ));
  B.add(new THREE.ConeGeometry(4, 4, 4), st, M4(0, 21, -gateZ, Math.PI / 4));
  B.add(new THREE.BoxGeometry(10.2, 15.6, 6), new THREE.MeshBasicMaterial({ color: 0x010103, fog: false }), M4(0, 7.8, -gateZ - 3.2));
  for (let i = 0; i < 5; i++) B.add(new THREE.BoxGeometry(20 - i * 1.2, 0.5, 2.2), stoneMat(0x7a7890, 6, 1), M4(0, 0.25 + i * 0.0, -gateZ + 3.5 + (4 - i) * 2.0 - 8));
  for (let i = 0; i < 4; i++) B.add(new THREE.BoxGeometry(16 - i * 1.5, 0.45, 1.8), stoneMat(0x7a7890, 5, 1), M4(0, 0.22 + i * 0.45, -gateZ + 6 - i * 1.6));
  // guardian statues (blocky knights with swords)
  for (const s of [-1, 1]) {
    const x = s * 12.5, z = -gateZ + 3;
    B.add(new THREE.BoxGeometry(3, 1.4, 3), stD, M4(x, 0.7, z));
    B.add(new THREE.BoxGeometry(2.0, 3.0, 1.4), st, M4(x, 3.4, z)); B.add(new THREE.BoxGeometry(1.4, 1.4, 1.4), st, M4(x, 5.6, z));
    B.add(new THREE.BoxGeometry(0.3, 4.4, 0.3), st, M4(x, 3.6, z + 1.0));
  }
  // dead trees
  for (let i = 0; i < 16; i++) { const x = (r() - 0.5) * 80, z = -gateZ + 8 + r() * 40; if (Math.abs(x) < 14) continue; B.add(new THREE.CylinderGeometry(0.15, 0.4, 7, 5), mat(0x2e2620, { rough: 1, flat: true }), M4(x, 3.5, z, r() * 3)); B.add(new THREE.CylinderGeometry(0.06, 0.15, 3, 4).rotateZ(0.9), mat(0x2e2620), M4(x + 0.9, 5.5, z, r() * 3)); }
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 70, z = -gateZ + 4 + r() * 45; if (Math.abs(x) < 6) continue; const s = 0.4 + r() * 1.4; B.add(new THREE.IcosahedronGeometry(s, 0), rockD, M4(x, s * 0.3, z, r() * 6)); }
  B.build(scene);
  // blue braziers + floating wisps + rune glow on the lintel
  const blue = [0x2a6aff, 0x7ad8ff, 0x4a9aff];
  const fires = [[-4.5, -gateZ + 7], [4.5, -gateZ + 7], [-9.6, -gateZ + 1], [9.6, -gateZ + 1]].map(([x, z], i) => {
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 1.4, 8), mat(0x3a3848, { rough: 0.6 })); bb.position.set(x, z > -gateZ + 4 ? 2.3 : 0.7, z); scene.add(bb);
    new THREE.Mesh(); const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, z > -gateZ + 4 ? 1.6 : 0, 6), mat(0x3a3848)); st2.position.set(x, 0.8, z); scene.add(st2);
    return toonFire(scene, { x, z, y: bb.position.y + 0.6, scale: 0.6, seed: i + 3, colors: blue });
  });
  const runes = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(512, (g, S) => { g.fillStyle = '#fff'; const rr = rng(4); for (let i = 0; i < 14; i++) { const x = 18 + i * 34; g.fillRect(x, S * 0.42, 6, S * 0.16); g.fillRect(x - 8 + rr() * 16, S * 0.42 + rr() * 30, 18, 5); } }), color: new THREE.Color(0x5ad8ff).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  runes.position.set(0, 17.5, -gateZ + 2.3); scene.add(runes);
  const wisps = floaters(scene, { count: 160, center: [0, 0, -gateZ + 10], area: 40, height: 14, color: 0x7ad8ff, size: 0.25, rise: 0.25, seed: seed + 3 });
  groundMist(scene, { mode: 'night', opacity: 0.1, color: 0x6a8ac8, center: [0, -gateZ + 10], radius: 90 });
  const W = (x, y, z) => new THREE.Vector3(x * scale, y * scale, z * scale);
  return { root: scene, scale, door: W(0, 0, -gateZ + 1), stepsFront: W(0, 0, -gateZ + 10), tick(t) { fires.forEach((f) => f.update(t)); wisps.update(t); } };
}

// ---------- dungeon hall (interior chamber) ----------
// Round underground chamber: cracked stone floor, block walls with blue torches and glowing wall crystals, broken
// pillars and rubble, darkness above. Centre at the origin. Use with mood 'mystery'.
export function dungeonHall(scene, { scale = WORLD, radius = 26, seed = 9, torchColor = [0x2a6aff, 0x7ad8ff, 0x4a9aff], crystalColor = 0x7a5aff } = {}) {
  const root = scene; scene = new THREE.Group(); scene.scale.setScalar(scale); root.add(scene);
  const r = rng(seed), B = new Batch();
  root.background = new THREE.Color(0x05060c);
  B.add(new THREE.CylinderGeometry(radius + 4, radius + 4, 0.3, 40), cobbleMat(0x6a6a7e, radius / 2.5, radius / 2.5), M4(0, -0.15, 0));
  const wallM = stoneMat(0x5a5a70, 3, 6), wallD = mat(0x2e2e3e, { rough: 0.9 });
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    B.add(new THREE.BoxGeometry(6.4, 22, 3), wallM, M4(x, 11, z, -a + Math.PI / 2));
    if (i % 4 === 0) B.add(new THREE.BoxGeometry(2.4, 22, 2.4), wallD, M4(Math.cos(a) * (radius - 1.8), 11, Math.sin(a) * (radius - 1.8), -a));
  }
  // broken pillars inside
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2, R = radius * 0.62, x = Math.cos(a) * R, z = Math.sin(a) * R, h = [9, 3, 6, 2.5, 8, 4, 2, 7][i];
    B.add(new THREE.CylinderGeometry(1.0, 1.1, h, 8), stoneMat(0x7a7a90, 2, h / 2.6), M4(x, h / 2, z, r()));
    B.add(new THREE.BoxGeometry(2.6, 0.6, 2.6), wallD, M4(x, 0.3, z));
  }
  for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 13 + r() * (radius - 15), s = 0.3 + r() * 1.1; B.add(new THREE.IcosahedronGeometry(s, 0), r() < 0.5 ? wallD : mat(0x4a4a5e, { rough: 0.95, flat: true }), M4(Math.cos(a) * d, s * 0.3, Math.sin(a) * d, r() * 6)); }
  // cracks with faint blue glow on the floor
  B.build(scene);
  const crackT = canvasTex(1024, (g, S) => { const rr = rng(seed + 2); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let k = 0; k < 18; k++) { let x = rr() * S, y = rr() * S, a = rr() * 6.28; g.lineWidth = 1.5 + rr() * 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { a += (rr() - 0.5) * 1.2; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); } });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: crackT, color: new THREE.Color(0x3a8aff).multiplyScalar(0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  cm.rotation.x = -Math.PI / 2; cm.position.y = 0.03; scene.add(cm);
  const fires = [], gems = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.15, x = Math.cos(a) * (radius - 2.2), z = Math.sin(a) * (radius - 2.2);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), mat(0x2a2a34)); br.position.set(x, 5.4, z); scene.add(br);
    fires.push(toonFire(scene, { x, z, y: 6.0, scale: 0.6, seed: i + 1, colors: torchColor }));
  }
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, x = Math.cos(a) * (radius - 1.5), z = Math.sin(a) * (radius - 1.5);
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + r() * 0.8, 0), new THREE.MeshStandardMaterial({ color: crystalColor, emissive: crystalColor, emissiveIntensity: 1.2, flatShading: true, roughness: 0.2 }));
    c.scale.y = 2; c.position.set(x, 0.8 + r() * 9, z); c.rotation.set(r(), r(), r()); scene.add(c); gems.push(c);
  }
  const motes = floaters(scene, { count: 220, area: radius * 1.7, height: 14, color: 0x8ab8ff, size: 0.12, rise: 0.12, seed: seed + 4 });
  groundMist(scene, { mode: 'night', opacity: 0.18, color: 0x4a6ab0, radius: radius * 1.2 });
  return { root: scene, scale, tick(t) { fires.forEach((f) => f.update(t)); motes.update(t); } };
}

// ---------- volcano (dragon's lair) ----------
// Big low-poly cone with a glowing crater, lava streams down the sides and a smoke column. Position in metres
// inside a WORLD-scaled group (or pass scale). update(t, { erupt }) erupt 0..1 brightens and shakes the glow.
export function volcano(scene, { x = 0, z = -300, height = 120, radius = 150, scale = WORLD, seed = 5 } = {}) {
  const g = new THREE.Group(); g.position.set(x * scale, 0, z * scale); g.scale.setScalar(scale); scene.add(g);
  const r = rng(seed);
  const geo = new THREE.CylinderGeometry(radius * 0.16, radius, height, 18, 6, true); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.14; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const cone = new THREE.Mesh(geo, mat(0x2a2028, { rough: 1, flat: true })); cone.position.y = height / 2 - 4; g.add(cone);
  const crater = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.16, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a10).multiplyScalar(2.5), toneMapped: false }));
  crater.rotation.x = -Math.PI / 2; crater.position.y = height - 4.5; g.add(crater);
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(0xff6a20).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glowS.position.y = height + 6; glowS.scale.set(radius * 0.9, radius * 0.6, 1); g.add(glowS);
  // lava streams: emissive ribbons down the slope
  const lavaM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a10).multiplyScalar(2), toneMapped: false });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r() * 0.4, pts = [];
    for (let k = 0; k <= 10; k++) { const tt = k / 10, rr = radius * (0.16 + 0.84 * tt) * 1.01, aa = a + Math.sin(tt * 6 + i) * 0.06; pts.push(new THREE.Vector3(Math.cos(aa) * rr, height - 4 - tt * height, Math.sin(aa) * rr)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 1.4 - i * 0.08, 5), lavaM));
  }
  const light = new THREE.PointLight(0xff5a20, 4000, radius * 6, 1.6); light.position.y = height + 10; g.add(light);
  return { group: g, top: new THREE.Vector3(x * scale, (height - 4) * scale, z * scale), update(t, { erupt = 0 } = {}) {
    const f = 0.8 + 0.2 * Math.sin(t * 7) + erupt * 0.8; glowS.material.color.set(0xff6a20).multiplyScalar(1.4 * f); light.intensity = 3000 * f;
  } };
}
