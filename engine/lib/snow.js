// Snow for the Toon World style: snowy ground, snow on top of any existing set, falling snow, storms, snow bursts, powder, chimney smoke.
//   snowify(root)                         // houses, trees, lamps from lib/toonworld.js get snow on everything that faces up
//   const G = snowGround(scene, { height: (x, z) => 0 });      G.heightAt(x, z)
//   const F = snowfall(scene, { count: 2600 });                F.update(t, camera, { wind: [0, 0], fall: 5 })
// Everything is a pure function of t (no Math.random), so frames can be rendered in any order.
import * as THREE from 'three';
import { createNoise2D, fbm } from './toonworld.js';
import { rng } from './stage.js';

export const SNOW = 0xe6edff, SNOW_SHADE = 0xa9bbec;
// One brightness and tint for all the snow in the scene. Night scenes turn it down so that snow never burns out: snowLight(0.36, 0.44, 0.72).
export const SNOW_LIGHT = { uSnMul: { value: new THREE.Color(1, 1, 1) } };
export const snowLight = (r, g, b) => SNOW_LIGHT.uSnMul.value.setRGB(r, g, b);
const NOISE = `float snH(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float snN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(snH(i), snH(i + vec3(1,0,0)), f.x), mix(snH(i + vec3(0,1,0)), snH(i + vec3(1,1,0)), f.x), f.y), mix(mix(snH(i + vec3(0,0,1)), snH(i + vec3(1,0,1)), f.x), mix(snH(i + vec3(0,1,1)), snH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
// tiny ice crystals that catch the light when the camera moves
const GLINT = `float snGlint(vec3 wp, vec3 vd){ vec3 c = floor(wp * 9.0); float h = snH(c + 7.0); if (h < 0.965) return 0.0; vec3 q = fract(wp * 9.0) - 0.5; float a = snH(c + 1.3) * 6.283, b = snH(c + 4.7) * 3.1416;
  vec3 n = vec3(cos(a) * sin(b), abs(cos(b)) + 0.25, sin(a) * sin(b)); float s = pow(max(dot(normalize(n), vd), 0.0), 26.0); return s * smoothstep(0.30, 0.05, length(q)); }\n`;

// Paints snow on every surface that faces up. amount: how much of the slopes is covered (0..1), sway: trees move with the wind.
export const SWAY = { uSway: { value: 0 }, uSwayT: { value: 0 }, uSwayDir: { value: new THREE.Vector2(1, 0) } };
export function snowify(root, { amount = 0.55, color = SNOW, soft = 0.12, noise = 0.22, scale = 1.6, sway = 0, skip = () => false } = {}) {
  const c = new THREE.Color(color), lo = 1 - amount - soft, hi = 1 - amount + soft, done = new Set();
  root.traverse((o) => { if (!o.isMesh || o.isSprite) return; const list = Array.isArray(o.material) ? o.material : [o.material], out = list.map((m) => {
    if (!m || m.isShaderMaterial || m.isMeshBasicMaterial || m.transparent || m.userData.snow || skip(m, o)) return m;
    const key = m.uuid + '|' + amount + '|' + sway; let k = snowify.cache.get(key);
    if (!k) { k = m.clone(); k.userData.snow = true; const prev = m.onBeforeCompile; k.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, SWAY, SNOW_LIGHT, { uSnC: { value: c }, uSnE: { value: new THREE.Vector2(lo, hi) } });
      s.vertexShader = 'varying vec3 vSnN, vSnP; uniform float uSway, uSwayT; uniform vec2 uSwayDir;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.0); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        vSnP = (modelMatrix * q).xyz; vSnN = normalize(mat3(modelMatrix) * n); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway ? `{ float hh = max(transformed.y - 1.0, 0.0); float ph = 0.0;
        #ifdef USE_INSTANCING
          ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;
        #endif
        float w = uSway * (0.65 + 0.35 * sin(uSwayT * 3.1 + ph) + 0.16 * sin(uSwayT * 7.7 + ph * 2.0)); transformed.xz += uSwayDir * w * hh * hh * ${(0.012 * sway).toFixed(4)}; }` : ''}`);
      s.fragmentShader = 'varying vec3 vSnN, vSnP; uniform vec3 uSnC, uSnMul; uniform vec2 uSnE; float snK;\n' + NOISE + GLINT + s.fragmentShader
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float nn = snN(vSnP * ${scale.toFixed(2)}) * 0.65 + snN(vSnP * ${(scale * 3.1).toFixed(2)}) * 0.35; vec3 fn = normalize(cross(dFdx(vSnP), dFdy(vSnP)) + 1e-9); fn *= sign(dot(fn, cameraPosition - vSnP)); vec3 gn = normalize(mix(normalize(vSnN), fn, 0.8));
          snK = smoothstep(uSnE.x, uSnE.y, gn.y + (nn - 0.5) * ${(noise * 2).toFixed(2)}); diffuseColor.rgb = mix(diffuseColor.rgb, uSnC * uSnMul, snK); totalEmissiveRadiance *= 1.0 - snK; }`)
        .replace('#include <opaque_fragment>', `outgoingLight += snK * snGlint(vSnP, normalize(cameraPosition - vSnP)) * vec3(0.9, 0.95, 1.2) * 1.6;\n#include <opaque_fragment>`); };
      k.customProgramCacheKey = () => m.customProgramCacheKey() + '|snow' + [m.flatShading, sway, noise, scale].join('|'); snowify.cache.set(key, k); }
    return k; }); o.material = Array.isArray(o.material) ? out : out[0]; done.add(o); });
  return done.size;
}
snowify.cache = new Map();

export function snowMaterial({ color = SNOW, shade = SNOW_SHADE, glint = 1, flat = false, rough = 0.92, tint = 0.55, lift = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: flat, emissive: 0x9db2f0, emissiveIntensity: lift }), sh = new THREE.Color(shade); m.userData.snow = true;
  m.onBeforeCompile = (s) => { s.uniforms.uSh = { value: sh }; s.uniforms.uSnMul = SNOW_LIGHT.uSnMul; s.vertexShader = 'varying vec3 vSnP;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n { vec4 q = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n vSnP = (modelMatrix * q).xyz; }`);
    s.fragmentShader = 'varying vec3 vSnP; uniform vec3 uSh, uSnMul;\n' + NOISE + GLINT + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n { float n = snN(vSnP * vec3(0.33, 0.33, 0.33)) * 0.6 + snN(vSnP * 1.7) * 0.4; diffuseColor.rgb = mix(diffuseColor.rgb, uSh, smoothstep(0.35, 0.85, n) * ${tint.toFixed(2)}) * uSnMul; }`)
      .replace('#include <opaque_fragment>', `outgoingLight += snGlint(vSnP, normalize(cameraPosition - vSnP)) * vec3(0.9, 0.95, 1.2) * ${(1.8 * glint).toFixed(2)};\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'snowmat' + [glint, tint, flat].join('|');
  return m;
}

// Snow field: finely divided near the middle, wide squares far away. height(x, z) shapes it. deform() can be called every frame.
export function snowGround(scene, { size = 520, near = 46, seg = 150, height = () => 0, bumps = 0.22, seed = 3, center = [0, 0], calm = 0, color, shade, flat = false, glint = 1 } = {}) {
  const noise = createNoise2D(seed), n = seg + 1, pos = new Float32Array(n * n * 3), idx = [], warp = (u) => { const a = Math.abs(u), k = a < 0.72 ? a / 0.72 * near : near + Math.pow((a - 0.72) / 0.28, 2.2) * (size / 2 - near); return Math.sign(u) * k; };
  const quiet = (x, z) => calm ? 0.12 + 0.88 * Math.min(1, Math.max(0, (Math.hypot(x - center[0], z - center[1]) - calm) / (calm * 0.6))) : 1, base = (x, z) => height(x, z) + bumps * quiet(x, z) * (0.7 * fbm(noise, x * 0.09, z * 0.09, 3) + 0.3 * fbm(noise, x * 0.33 + 5, z * 0.33, 2));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = center[0] + warp(i / seg * 2 - 1), z = center[1] + warp(j / seg * 2 - 1); pos.set([x, base(x, z), z], (j * n + i) * 3); if (i < seg && j < seg) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(new Float32Array(n * n * 3), 3); g.setAttribute('position', P); g.setAttribute('normal', N); g.setIndex(idx);
  const y0 = new Float32Array(n * n); for (let i = 0; i < n * n; i++) y0[i] = pos[i * 3 + 1];
  const normals = () => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (j * n + Math.max(0, i - 1)) * 3, b = (j * n + Math.min(seg, i + 1)) * 3, c = (Math.max(0, j - 1) * n + i) * 3, d = (Math.min(seg, j + 1) * n + i) * 3, sx = (pos[b + 1] - pos[a + 1]) / (pos[b] - pos[a]), sz = (pos[d + 1] - pos[c + 1]) / (pos[d + 2] - pos[c + 2]), l = 1 / Math.hypot(sx, 1, sz); N.setXYZ(j * n + i, -sx * l, l, -sz * l); } N.needsUpdate = true; };
  normals(); const mesh = new THREE.Mesh(g, snowMaterial({ color, shade, flat, glint })); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, heightAt: base, deform(fn) { for (let i = 0; i < n * n; i++) pos[i * 3 + 1] = y0[i] + fn(pos[i * 3], pos[i * 3 + 2]); P.needsUpdate = true; normals(); } };
}

// A soft pillow of snow lying on something flat (roof, step, fence post). Origin = centre of the bottom, w along x, d along z.
export function snowSlab(w, d, th = 0.6, { seed = 1, seg = 1.1, wave = 0.16, droop = 0 } = {}) {
  const nx = Math.max(4, Math.round(w / seg)), nz = Math.max(4, Math.round(d / seg)), noise = createNoise2D(seed * 13 + 1), pos = [], idx = [], N = nx + 1, warp = (i, n) => { const u = i / n * 2 - 1; return Math.sign(u) * (1 - Math.pow(1 - Math.abs(u), 1.5)); };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = warp(i, nx), v = warp(j, nz), e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 7))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v), 7))), wob = noise(u * w * 0.21 + 3, v * d * 0.21) * wave, out = 1 + noise(u * w * 0.5, v * d * 0.5 + 9) * 0.03; pos.push(u * w / 2 * out, e * th * (0.86 + wob) - droop * Math.pow(Math.abs(u), 8), v * d / 2 * out); if (i < nx && j < nz) { const a = j * N + i; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Falling snow in a box that follows the camera. wind = [x, z] units per second, streak > 0 stretches flakes along their way (storm).
export function snowfall(scene, { count = 2600, box = [64, 40, 64], size = 0.16, color = 0xffffff, seed = 5, opacity = 0.95, streak = 0, near = 0.8 } = {}) {
  const r = rng(seed * 57 + 11), quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
  const a = new Float32Array(count * 4), b = new Float32Array(count * 4); for (let i = 0; i < count; i++) { a.set([r(), r(), r(), r()], i * 4); b.set([0.35 + r() * r() * 1.3, r() * 6.283, 0.7 + r() * 0.6, r()], i * 4); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4));
  const U = { t: { value: 0 }, box: { value: new THREE.Vector3(...box) }, off: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3(0, -5, 0) }, cam: { value: new THREE.Vector3() }, size: { value: size }, streak: { value: streak }, col: { value: new THREE.Color(color) }, op: { value: opacity }, amt: { value: 1 }, nearK: { value: near }, gold: { value: new THREE.Vector4(0, 0, 0, 0) }, goldC: { value: new THREE.Color(2.6, 1.7, 0.5) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 aA, aB; uniform float t, size, streak, amt, nearK; uniform vec3 box, off, vel, cam; uniform vec4 gold; varying vec2 vQ; varying float vA, vG;
      void main(){ vQ = position.xy; vec3 p = aA.xyz * box + off * aB.z; p += vec3(sin(t * 0.9 + aB.y), 0.0, cos(t * 0.7 + aB.y * 1.7)) * 0.55; p = mod(p - cam + box * 0.5, box) - box * 0.5; vec3 wp = cam + p;
        vec4 mv = viewMatrix * vec4(wp, 1.0); float d = -mv.z; vec2 dir = (viewMatrix * vec4(vel, 0.0)).xy; float L = length(dir); dir = L > 0.001 ? dir / L : vec2(0.0, 1.0); vec2 nrm = vec2(dir.y, -dir.x); float s = size * aB.x;
        mv.xy += nrm * position.x * s + dir * position.y * (s + streak * L * 0.022 * (0.5 + aB.w)); gl_Position = projectionMatrix * mv; vec3 e = abs(p) / (box * 0.5); float edge = 1.0 - smoothstep(0.8, 1.0, max(e.x, max(e.y, e.z)));
        vA = edge * smoothstep(nearK * 0.6, nearK * 1.6, d) * step(aA.w, amt); vG = gold.w * (1.0 - smoothstep(gold.w - 5.0, gold.w, distance(wp, gold.xyz))) / max(gold.w, 0.001); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform vec3 col, goldC; uniform float op; varying vec2 vQ; varying float vA, vG; void main(){ float d = length(vQ); if (d > 1.0) discard; float k = smoothstep(1.0, 0.25, d); gl_FragColor = vec4(mix(col, goldC, clamp(vG, 0.0, 1.0)), k * vA * op); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
  // drift = how far the air has moved so far: pass the integral of the wind when it changes, or just a constant wind
  return { mesh, uniforms: U, update(t, camera, { wind = [0.8, 0.3], fall = 5, drift = null, amount = 1, streak: st = streak } = {}) { U.t.value = t; U.cam.value.copy(camera.position); U.vel.value.set(wind[0], -fall, wind[1]); drift ? U.off.value.set(...drift) : U.off.value.set(wind[0] * t, -fall * t, wind[1] * t); U.amt.value = amount; U.streak.value = st; }, gold(p, radius) { U.gold.value.set(p ? p.x : 0, p ? p.y : 0, p ? p.z : 0, radius); } };
}

const lumpGeo = () => { const g = new THREE.SphereGeometry(1, 9, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 4.1 + y * 2.3) + 0.12 * Math.sin(z * 5.3 - y * 3.1); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
// Lumps of snow thrown up from the ground. hits: [[time, x, y, z, power, dirX, dirZ], ...]
export function snowBurst(scene, hits, { count = 40, seed = 4, size = 0.5, gravity = 26, life = 2.4, spread = 1, floor = 0.05, color = SNOW } = {}) {
  const r = rng(seed * 91 + 3), N = hits.length * count, m = new THREE.InstancedMesh(lumpGeo(), snowMaterial({ color, glint: 0.4, lift: 0.34, tint: 0.25 }), N), L = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0); m.frustumCulled = false; m.castShadow = true; scene.add(m);
  hits.forEach(([t, x, y, z, k = 1, dx = 0, dz = 0]) => { for (let i = 0; i < count; i++) { const a = r() * 6.283, sp = (2 + r() * 7) * k * spread; L.push([t + r() * 0.05, x + Math.cos(a) * r() * 1.2, y, z + Math.sin(a) * r() * 1.2, Math.cos(a) * sp + dx * (0.4 + r()), (6 + r() * 13) * k, Math.sin(a) * sp + dz * (0.4 + r()), size * (0.18 + r() * r() * 0.9), r() * 9, r() * 9]); } });
  return { mesh: m, update(t) { L.forEach(([t0, x, y, z, vx, vy, vz, sz, w1, w2], i) => { const u = t - t0; if (u < 0 || u > life) return m.setMatrixAt(i, zero); const land = (vy + Math.sqrt(vy * vy + 2 * gravity * Math.max(0, y - floor))) / gravity, uu = Math.min(u, land), yy = Math.max(floor, y + vy * uu - 0.5 * gravity * uu * uu), k = 1 - Math.max(0, (u - life + 0.5) / 0.5); q.setFromEuler(e.set(w1 * uu, w2 * uu, 0)); m.setMatrixAt(i, M.compose(p.set(x + vx * uu, yy, z + vz * uu), q, s.set(sz * k, sz * 0.8 * k, sz * k))); }); m.instanceMatrix.needsUpdate = true; } };
}

// Soft clouds of powder snow, breath or smoke. puffs: [{ t, p: [x,y,z], v: [x,y,z], r0, r1, life, a, c }, ...]
let puffTex = null;
function softPuff() { if (puffTex) return puffTex; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(77), im = g.createImageData(S, S), L = Array.from({ length: 26 }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.46; return [Math.cos(a) * d, Math.sin(a) * d, 0.16 + r() * 0.24]; }); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S * 2 - 1, y = j / S * 2 - 1; let a = 0, h = 0; for (const [lx, ly, lr] of L) { const q = Math.max(0, 1 - ((x - lx) ** 2 + (y - ly) ** 2) / (lr * lr * 1.9)); a = 1 - (1 - a) * (1 - q * q * 0.55); h = Math.max(h, q * (0.6 - ly * 0.6)); } const e = Math.max(0, 1 - Math.hypot(x, y)), k = (j * S + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 150 + 105 * Math.min(1, h * 1.3); im.data[k + 3] = 255 * a * Math.min(1, e * 3); } g.putImageData(im, 0, 0); puffTex = new THREE.CanvasTexture(c); return puffTex; }
export function powder(scene, puffs, { color = 0xe8efff, drag = 2.4, additive = false, order = 5 } = {}) {
  const n = puffs.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), D = new Float32Array(n * 3), col = new THREE.Color(); puffs.forEach((q, i) => { A.set([...q.p, q.t], i * 4); B.set([...(q.v || [0, 0, 0]), q.life ?? 1.5], i * 4); C.set([q.r0 ?? 0.5, q.r1 ?? 2.5, q.a ?? 0.6, (i * 2.399) % 6.283], i * 4); col.set(q.c ?? color); D.set([col.r, col.g, col.b], i * 3); });
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 3));
  const U = { t: { value: 0 }, map: { value: softPuff() }, drag: { value: drag }, mul: { value: new THREE.Color(1, 1, 1) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: U,
    vertexShader: `attribute vec4 aA, aB, aC; attribute vec3 aD; uniform float t, drag; varying vec2 vQ; varying float vA; varying vec3 vC; void main(){ float u = t - aA.w, f = u / aB.w; vC = aD; vec3 p = aA.xyz + aB.xyz * (1.0 - exp(-drag * max(u, 0.0))) / drag; float s = mix(aC.x, aC.y, 1.0 - pow(1.0 - clamp(f, 0.0, 1.0), 2.0)); vA = u < 0.0 || f > 1.0 ? 0.0 : aC.z * smoothstep(0.0, 0.06, f) * pow(1.0 - f, 1.4);
      float a = aC.w + u * 0.3, c = cos(a), n = sin(a); vQ = position.xy * 0.5 + 0.5; vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += mat2(c, n, -n, c) * position.xy * s; vA *= smoothstep(0.4, 2.0, -mv.z); gl_Position = vA > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'uniform sampler2D map; uniform vec3 mul; varying vec2 vQ; varying float vA; varying vec3 vC; void main(){ vec4 k = texture2D(map, vQ); gl_FragColor = vec4(vC * mix(0.78, 1.0, k.r) * mul, k.a * vA); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return { mesh, uniforms: U, update(t) { U.t.value = t; } };
}
// ready-made puff lists
export const burstPuffs = (t, [x, y, z], { n = 14, r = 1.6, speed = 6, life = 1.4, a = 0.55, seed = 1, up = 0.6 } = {}) => { const q = rng(seed * 31 + 7); return Array.from({ length: n }, () => { const b = q() * 6.283, k = 0.4 + q() * 0.6; return { t: t + q() * 0.06, p: [x + Math.cos(b) * 0.4, y + q() * 0.4, z + Math.sin(b) * 0.4], v: [Math.cos(b) * speed * k, speed * up * q() * 1.4, Math.sin(b) * speed * k], r0: r * 0.35, r1: r * (0.9 + q() * 0.9), life: life * (0.6 + q() * 0.6), a }; }); };
export const smokePuffs = ([x, y, z], { from = -6, to = 60, every = 0.3, r = 1.3, rise = 2.6, wind = 0.8, a = 0.4, life = 4.5, seed = 2, color = 0xaab4d8 } = {}) => { const q = rng(seed * 17 + 5), out = []; for (let t = from; t < to; t += every) out.push({ t, p: [x + (q() - 0.5) * 0.3, y, z + (q() - 0.5) * 0.3], v: [wind * (2 + q()), rise * 2.4, (q() - 0.5) * 0.8], r0: r * 0.3, r1: r * (0.9 + q() * 0.6), life, a, c: color }); return out; };
