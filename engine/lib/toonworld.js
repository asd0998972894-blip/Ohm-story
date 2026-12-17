// Toon world: the channel's stylized "Roblox-cinematic" world (chosen by the user from a reference clip).
// Low-poly, saturated, toy-like buildings and trees, smooth soft lighting, glowing windows,
// swirling painterly sky, and big glowing magic VFX (magic circles, beams, vortex, rift, lightning, fire).
// Style guide: docs/style/toon_world_style.md. Example shots: shots/test_toon_castle_night.js, shots/test_toon_village_day.js
//
// Everything is deterministic: pass seeds, and drive animation only from t.
// Call toon.tick(t) once per frame (sky clouds, vortex, rift and magic circles read the shared time).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';
import { createNoise2D, fbm } from './nature.js';

// ---------- palette ----------
export const PALETTE = {
  night: {
    skyTop: 0x0f1236, skyHorizon: 0x3c3f86, cloud: 0x7174b8, cloudDark: 0x262a5c,
    stone: 0x9a98a8, stoneDark: 0x64627a, roof: 0x272d66, window: 0xffcf3a,
    grass: 0x1f4a2a, grassVary: 0x2f6a34, plaza: 0xb4b0c4, houseWall: 0x8a5a4a, houseRoof: 0x8a2622,
    fog: 0x2a2c5a, magic: 0xff2a3a,
  },
  day: {
    skyTop: 0x5aa8f5, skyHorizon: 0xdff2ff, cloud: 0xffffff, cloudDark: 0xbcd8f2,
    stone: 0xd8cfc0, stoneDark: 0xa89c8a, roof: 0x3a4aa8, window: 0x9fd8ff,
    grass: 0x5cc04a, grassVary: 0x8ad656, plaza: 0xe6d3a0, houseWall: 0xf1e6cf, houseRoof: 0xc83a32,
    fog: 0xcfe8ff, magic: 0x40e8ff,
  },
};

// ---------- shared time ----------
const uTime = { value: 0 };
export function tick(t) { uTime.value = t; }

// ---------- lighting preset ----------
// Re-tunes the lights that applyMood() created (pass ctx.lights) for the toon look.
export function toonLighting(stage, lights, mode = 'night') {
  const { scene, renderer, grade } = stage;
  if (mode === 'night') {
    lights.hemi.color.set(0xa4a6e0); lights.hemi.groundColor.set(0x2e2a3a); lights.hemi.intensity = 1.1;
    lights.key.color.set(0xe2e4ff); lights.key.intensity = 2.6; lights.key.position.set(-14, 26, 16);
    lights.rim.color.set(0xa07cff); lights.rim.intensity = 2.0; lights.rim.position.set(12, 10, -16);
    lights.fill.color.set(0x6a6a90); lights.fill.intensity = 0.6;
    scene.fog = new THREE.FogExp2(PALETTE.night.fog, 0.0045);
    renderer.toneMappingExposure = 1.25;
    grade.uniforms.tint.value.set(0.98, 0.97, 1.06);
  } else {
    lights.hemi.color.set(0xd2ecff); lights.hemi.groundColor.set(0x6aa040); lights.hemi.intensity = 1.3;
    lights.key.color.set(0xfff0d4); lights.key.intensity = 3.0; lights.key.position.set(16, 30, 14);
    lights.rim.color.set(0xffffff); lights.rim.intensity = 0.7; lights.rim.position.set(-10, 8, -14);
    lights.fill.color.set(0xa0c4ff); lights.fill.intensity = 0.5;
    scene.fog = new THREE.FogExp2(PALETTE.day.fog, 0.0035);
    renderer.toneMappingExposure = 1.05;
    grade.uniforms.tint.value.set(1.02, 1.0, 0.98);
  }
  grade.uniforms.contrast.value = 1.08;
  // widen the shadow box: toon scenes are big
  Object.assign(lights.key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });
  lights.key.shadow.camera.updateProjectionMatrix();
}

// ---------- materials & textures ----------
const cache = {};
export function mat(color, { rough = 0.75, flat = false, emissive = 0x000000, ei = 0, map = null } = {}) {
  const k = [color, rough, flat, emissive, ei, map?.uuid].join('|');
  return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: flat, emissive, emissiveIntensity: ei, map }));
}
function glowMat(color, intensity = 2, opacity = 1) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
}
function canvasTex(size, draw, { repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
// Stone-block texture (white-ish; tinted by material colour). Cached per repeat.
const brickCache = {};
function brickTex(rx, ry) {
  const k = `${rx.toFixed(1)}x${ry.toFixed(1)}`;
  if (brickCache[k]) return brickCache[k];
  const base = brickCache.base || (brickCache.base = canvasTex(256, (g, s) => {
    const r = rng(77);
    g.fillStyle = '#c9c6d2'; g.fillRect(0, 0, s, s);
    const rows = 8, bh = s / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 0.5, bw = s / 4;
      for (let x = -1; x < 5; x++) {
        const v = 200 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v},${v - 4},${v + 8})`;
        g.fillRect((x + off) * bw + 2, y * bh + 2, bw - 4, bh - 4);
      }
    }
  }));
  const t = base.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return (brickCache[k] = t);
}
const tileTex = () => cache.tile || (cache.tile = canvasTex(512, (g, s) => {
  const r = rng(31);
  g.fillStyle = '#9d99ab'; g.fillRect(0, 0, s, s);
  const n = 8, w = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 215 + Math.floor(r() * 30);
    g.fillStyle = `rgb(${v},${v - 2},${v + 6})`;
    g.fillRect(x * w + 3, y * w + 3, w - 6, w - 6);
  }
}));
const glowTex = () => cache.glow || (cache.glow = canvasTex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
}));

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

function archGeo(w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
  return new THREE.ShapeGeometry(s, 6);
}

// ---------- sky ----------
// Gradient dome + animated painterly clouds. swirl > 0 turns the clouds around `swirlDir` (a storm vortex).
export function toonSky(scene, { mode = 'night', swirl = 0, swirlDir = [0, 0.6, -1], cloudCover = 0.5, speed = 1 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uTime, top: { value: new THREE.Color(P.skyTop) }, horizon: { value: new THREE.Color(P.skyHorizon) },
      cloud: { value: new THREE.Color(P.cloud) }, cloudDark: { value: new THREE.Color(P.cloudDark) },
      swirl: { value: swirl }, swirlDir: { value: new THREE.Vector3(...swirlDir).normalize() },
      cover: { value: cloudCover }, speed: { value: speed },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime, swirl, cover, speed; uniform vec3 top, horizon, cloud, cloudDark, swirlDir; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
      float fb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + 1.7; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        vec3 c = mix(horizon, top, pow(clamp(y, 0.0, 1.0), 0.6));
        if (y < 0.0) c = horizon * 0.8;
        // clouds on a plane above the camera
        vec2 p = d.xz / (max(y, 0.02) + 0.25) * 1.4;
        vec2 sc = swirlDir.xz / (max(swirlDir.y, 0.02) + 0.25) * 1.4;
        vec2 q = p - sc; float r = length(q);
        float ang = swirl * (2.2 / (r + 0.5)) + uTime * 0.12 * swirl * speed;
        q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
        p = q + sc + vec2(uTime * 0.03 * speed, 0.0);
        float f = fb(p * 0.9);
        float cl = smoothstep(1.0 - cover - 0.1, 1.0 - cover + 0.25, f);
        float lit = smoothstep(0.35, 0.8, fb(p * 0.9 + vec2(0.15, 0.25)));
        vec3 cc = mix(cloud, cloudDark, lit * 0.8);
        float fade = smoothstep(0.0, 0.25, y);
        c = mix(c, cc, cl * fade * 0.9);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), m);
  sky.frustumCulled = false; sky.renderOrder = -1;
  sky.onBeforeRender = (r, s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };   // never clipped by the far plane
  scene.add(sky); scene.background = null;
  return sky;
}

// ---------- ground ----------
// Flat grass ground with gentle low-poly hills that rise only beyond `flatRadius` (so the town stays level).
export function toonGround(scene, { mode = 'night', size = 700, seg = 120, flatRadius = 150, hill = 28, seed = 2 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const noise = createNoise2D(seed);
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(P.grass), b = new THREE.Color(P.grassVary), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const k = Math.min(1, Math.max(0, (r - flatRadius) / 120));
    pos.setY(i, k * k * hill * (0.6 + fbm(noise, x * 0.008, z * 0.008, 4)) );
    c.copy(a).lerp(b, 0.5 + 0.5 * fbm(noise, x * 0.03 + 9, z * 0.03, 3));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true; scene.add(m);
  return m;
}

// Round stone-tile plaza with a raised rim (the "arena" ring in front of the castle).
export function plaza(scene, { x = 0, z = 0, radius = 16, mode = 'night', ring = true } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const t = tileTex().clone(); t.needsUpdate = true; t.repeat.set(radius / 7, radius / 7);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), mat(P.plaza, { rough: 0.85, map: t }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.receiveShadow = true; g.add(disc);
  if (ring) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.35, 6, 64), mat(P.stoneDark, { rough: 0.8 }));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.1; rim.receiveShadow = true; rim.castShadow = true; g.add(rim);
  }
  scene.add(g);
  return g;
}

// ---------- castle ----------
function towerInto(B, { x, z, r, h, stone, roof, win, seed, roofH = 1.4, windows = true }) {
  const rr = rng(seed);
  const wallM = mat(stone, { rough: 0.85, map: brickTex(Math.max(1, Math.round(r * 2)), Math.max(1, Math.round(h / 2.5))) });
  B.add(new THREE.CylinderGeometry(r, r * 1.04, h, 12), wallM, M4(x, h / 2, z));
  B.add(new THREE.CylinderGeometry(r * 1.15, r * 1.15, 0.9, 12), mat(stone, { rough: 0.85 }), M4(x, h + 0.2, z));   // cornice
  B.add(new THREE.ConeGeometry(r * 1.32, r * roofH * 2.2, 12), mat(roof, { rough: 0.6, flat: true }), M4(x, h + 0.6 + r * roofH * 1.1, z));
  if (!windows) return;
  const winM = win == null ? mat(0x2a3550, { rough: 0.3 }) : mat(0x111111, { emissive: win, ei: 2.2 });
  for (let y = 3.5; y < h - 2; y += 4.2) {
    for (let k = 0; k < 4; k++) {
      if (rr() < 0.25) continue;
      const a = (k / 4) * Math.PI * 2 + rr() * 0.6;
      B.add(archGeo(0.9, 1.9), winM, M4(x + Math.sin(a) * (r + 0.03), y, z + Math.cos(a) * (r + 0.03), a));
    }
  }
}
function wallInto(B, { x1, z1, x2, z2, h, t = 1.6, stone }) {
  const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const m = mat(stone, { rough: 0.85, map: brickTex(Math.max(1, Math.round(len / 3)), Math.max(1, Math.round(h / 2.5))) });
  const box = new THREE.BoxGeometry(t, h, len); B.add(box, m, M4(cx, h / 2, cz, ang));
  const mm = mat(stone, { rough: 0.85 });
  for (let s = -len / 2 + 0.6; s <= len / 2 - 0.6; s += 1.6) {           // crenellations
    B.add(new THREE.BoxGeometry(t + 0.2, 0.9, 0.8), mm, M4(cx + Math.sin(ang) * s, h + 0.45, cz + Math.cos(ang) * s, ang));
  }
}
// A big fairy-tale castle: curtain wall with corner towers, a keep, and a tall spire tower.
// About 3.3 Ohm-heights per 20 units; default footprint ~36 x 36.
export function castle(scene, { x = 0, z = 0, rotY = 0, scale = 1, mode = 'night', seed = 4, stone, roof, window: win } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  stone = stone ?? P.stone; roof = roof ?? P.roof;
  if (win === undefined) win = mode === 'night' ? P.window : null;   // null = dark glass (daytime)
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(scale);
  const B = new Batch();
  const S = 18;   // half side of the curtain wall
  const corners = [[-S, -S], [S, -S], [S, S], [-S, S]];
  corners.forEach(([cx, cz], i) => towerInto(B, { x: cx, z: cz, r: 3, h: 14, stone, roof, win, seed: seed + i }));
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    wallInto(B, { x1: ax, z1: az, x2: bx, z2: bz, h: 8, stone });
  }
  // gate house on the front (+z) wall
  B.add(new THREE.BoxGeometry(8, 11, 3), mat(stone, { rough: 0.85, map: brickTex(3, 4) }), M4(0, 5.5, S));
  B.add(archGeo(4, 6), mat(0x1a1622, { rough: 0.9 }), M4(0, 0, S + 1.52));
  // keep
  B.add(new THREE.BoxGeometry(16, 20, 12), mat(stone, { rough: 0.85, map: brickTex(6, 8) }), M4(0, 10, -2));
  const roofG = new THREE.CylinderGeometry(1, 1, 12.6, 3); roofG.rotateX(-Math.PI / 2); roofG.scale(16.8 / 2 / 0.866, 7 / 1.5, 1);
  B.add(roofG, mat(roof, { rough: 0.6, flat: true }), M4(0, 20 + 0.5 * 7 / 1.5, -2));
  const winM = win == null ? mat(0x2a3550, { rough: 0.3 }) : mat(0x111111, { emissive: win, ei: 2.2 });
  const rr = rng(seed * 7);
  for (let y = 4; y < 18; y += 4.5) for (let xx = -6; xx <= 6; xx += 3) {
    if (rr() < 0.3) continue;
    B.add(archGeo(1.1, 2.3), winM, M4(xx, y, 4.03));
  }
  towerInto(B, { x: -6, z: 4, r: 2.4, h: 26, stone, roof, win, seed: seed + 11 });
  towerInto(B, { x: 6.5, z: -6, r: 3.2, h: 38, stone, roof, win, seed: seed + 12, roofH: 1.9 });   // spire
  towerInto(B, { x: 7, z: 4.5, r: 1.8, h: 24, stone, roof, win, seed: seed + 13 });
  B.build(g);
  scene.add(g);
  // useful anchor points (world space, before scale changes)
  const spireTop = new THREE.Vector3(6.5, 38 + 0.6 + 3.2 * 1.9 * 2.2, -6).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
  return { group: g, spireTop, gate: new THREE.Vector3(0, 0, S * scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z)) };
}

// ---------- village ----------
function houseInto(B, P, r, { x, z, ry, lit, kind }) {
  if (kind === 'hut') {           // round hut with a thatched cone roof (day villages)
    const rad = 1.8 + r() * 0.8, hh = 2.4 + r();
    B.add(new THREE.CylinderGeometry(rad, rad, hh, 9), mat(0xc79a62, { rough: 0.9, flat: true }), M4(x, hh / 2, z, ry));
    B.add(new THREE.ConeGeometry(rad * 1.45, rad * 1.5, 9), mat(0xe0b24a, { rough: 0.9, flat: true }), M4(x, hh + rad * 0.75, z, ry));
    B.add(new THREE.BoxGeometry(0.9, 1.6, 0.1), mat(0x4a3020), M4(x + Math.sin(ry) * rad, 0.8, z + Math.cos(ry) * rad, ry));
    return;
  }
  const w = 4 + r() * 2.5, d = 4 + r() * 2, h = 3.2 + r() * 2.8, rh = 2.2 + r() * 1.4;
  const rot = new THREE.Matrix4().makeRotationY(ry);
  const at = (lx, ly, lz) => { const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(rot); return [x + v.x, ly, z + v.z]; };
  const wall = new THREE.Color(P.houseWall).offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.12).getHex();
  const roofC = new THREE.Color(P.houseRoof).offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.12).getHex();
  B.add(new THREE.BoxGeometry(w, h, d), mat(wall, { rough: 0.9 }), M4(x, h / 2, z, ry));
  const roof = new THREE.CylinderGeometry(1, 1, d + 0.6, 3); roof.rotateX(-Math.PI / 2); roof.scale((w + 0.8) / 2 / 0.866, rh / 1.5, 1);
  B.add(roof, mat(roofC, { rough: 0.7, flat: true }), M4(x, h + 0.5 * rh / 1.5, z, ry));
  B.add(new THREE.BoxGeometry(0.7, 2, 0.7), mat(0x5a4a44, { rough: 0.9 }), M4(...at(w * 0.25, h + rh * 0.6, -d * 0.2), ry));   // chimney
  const winM = lit ? mat(0x111111, { emissive: P.window, ei: 2.0 }) : mat(0x2a3a5a, { rough: 0.3 });
  for (const side of [1, -1]) for (const wx of [-w * 0.25, w * 0.25]) {
    if (r() < 0.2) continue;
    B.add(new THREE.PlaneGeometry(0.8, 1.0), winM, M4(...at(wx, h * 0.55, side * (d / 2 + 0.02)), ry + (side < 0 ? Math.PI : 0)));
  }
  B.add(new THREE.BoxGeometry(1.0, 1.8, 0.08), mat(0x3a2418), M4(...at(0, 0.9, d / 2 + 0.03), ry));
}
// Scatter houses in a ring (or rectangle) around a centre. `avoid(x,z)` returns true to keep a spot empty.
// kind: 'house' | 'hut' | 'mix'. lit: fraction of houses with glowing windows (night).
export function village(scene, { center = [0, 0], inner = 50, outer = 140, count = 160, mode = 'night', kind = 'house', lit = 0.8, avoid = () => false, seed = 5 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const r = rng(seed), B = new Batch(), spots = [];
  let tries = 0;
  while (spots.length < count && tries++ < count * 20) {
    const a = r() * Math.PI * 2, d = Math.sqrt(inner * inner + r() * (outer * outer - inner * inner));
    const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
    if (avoid(x, z) || spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 8)) continue;
    spots.push([x, z]);
    const k = kind === 'mix' ? (r() < 0.5 ? 'hut' : 'house') : kind;
    houseInto(B, P, r, { x, z, ry: Math.atan2(center[0] - x, center[1] - z) + (r() - 0.5) * 0.6, lit: r() < lit, kind: k });
  }
  const g = new THREE.Group(); B.build(g); scene.add(g);
  return { group: g, spots };
}

// ---------- trees ----------
// Low-poly instanced trees. kind: 'cone' (stacked cones, the signature look) or 'round'.
export function toonTrees(scene, { positions, kind = 'cone', mode = 'night', scale = [0.8, 1.5], seed = 8, heightAt = () => 0 } = {}) {
  const P = PALETTE[mode] || PALETTE.night;
  const r = rng(seed), n = positions.length;
  let foliage;
  if (kind === 'cone') {
    const a = new THREE.ConeGeometry(2.2, 4, 7); a.translate(0, 3.2, 0);
    const b = new THREE.ConeGeometry(1.6, 3.2, 7); b.translate(0, 5.4, 0);
    foliage = mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]);
  } else { foliage = new THREE.IcosahedronGeometry(2.2, 0); foliage.translate(0, 3.6, 0); }
  const trunk = new THREE.CylinderGeometry(0.3, 0.4, 1.8, 6); trunk.translate(0, 0.9, 0);
  const leafCol = mode === 'night' ? [0x1d5a34, 0x2a7040] : [0x2f9a4a, 0x56c25a];
  const fM = new THREE.InstancedMesh(foliage, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), n);
  const tM = new THREE.InstancedMesh(trunk, mat(0x6a4a30, { rough: 0.9 }), n);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  positions.forEach(([x, z], i) => {
    const s = scale[0] + r() * (scale[1] - scale[0]);
    m4.compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s, s));
    fM.setMatrixAt(i, m4); tM.setMatrixAt(i, m4);
    fM.setColorAt(i, c.set(leafCol[0]).lerp(new THREE.Color(leafCol[1]), r()));
  });
  for (const m of [fM, tM]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  return { foliage: fM, trunks: tM };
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
      m.color.copy(base).multiplyScalar(on * pulse); light.intensity = on * pulse * 6;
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
// Castle on the north side, round plaza at the origin (Ohm's stage), town ring and forest around, hills far away.
// Returns handles for VFX anchors. Example: shots/test_toon_castle_night.js
export function kingdom(scene, { mode = 'night', seed = 1, castleZ = -62, houses = 170, trees = 260, kind } = {}) {
  toonSky(scene, { mode, swirl: mode === 'night' ? 0.6 : 0, swirlDir: [0, 0.9, -0.5], cloudCover: mode === 'night' ? 0.55 : 0.35 });
  const ground = toonGround(scene, { mode, seed: seed + 1 });
  const pl = plaza(scene, { radius: 16, mode });
  const c = castle(scene, { z: castleZ, mode, seed: seed + 3 });
  const inCastle = (x, z) => Math.abs(x) < 32 && z > castleZ - 30 && z < castleZ + 26;
  const onRoad = (x, z) => Math.abs(x) < 6 && z > castleZ && z < 60;
  const avoid = (x, z) => inCastle(x, z) || onRoad(x, z) || Math.hypot(x, z) < 24;
  const town = village(scene, { inner: 26, outer: 135, count: houses, mode, kind: kind ?? (mode === 'night' ? 'house' : 'mix'), avoid, seed: seed + 5 });
  const r = rng(seed + 9), pos = [];
  while (pos.length < trees) {
    const a = r() * 6.28, d = 140 + r() * 110;
    pos.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  // a few trees close to the plaza for foreground depth
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 30 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!avoid(x, z)) pos.push([x, z]); }
  const forest = toonTrees(scene, { positions: pos, kind: 'cone', mode, seed: seed + 11, heightAt: (x, z) => 0 });
  return { ground, plaza: pl, castle: c, town, forest, avoid };
}
