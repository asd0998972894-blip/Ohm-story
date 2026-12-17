// Nature: realistic-looking (non-blocky) 3D environments built from code.
// Techniques from the skills `procedural-landscapes` (noise terrain, sky dome, instanced scatter)
// and `threejs-lighting` / `threejs-materials` / `threejs-shaders` (wind sway, light shafts).
// Ohm stays blocky (lib/ohm.js); only the world around him uses this file.
import * as THREE from 'three';
import { rng } from './stage.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- noise ----------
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
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- wind (shared time uniform; call nature.tick(t) every frame) ----------
const wind = { value: 0 };
export function tick(t) { wind.value = t; }
function addWind(mat, strength = 0.15, { heightFalloff = 1.0 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hk = pow(max(position.y, 0.0) * ${heightFalloff.toFixed(3)}, 1.5);
      float w = sin(uTime * 1.7 + ip.x * 0.35 + ip.z * 0.21) + 0.5 * sin(uTime * 3.1 + ip.z * 0.9);
      transformed.x += w * ${strength.toFixed(3)} * hk;
      transformed.z += cos(uTime * 1.3 + ip.x * 0.5) * ${(strength * 0.5).toFixed(3)} * hk;`);
  };
  mat.customProgramCacheKey = () => `wind-${strength}-${heightFalloff}`;   // different strengths must not share a shader
  return mat;
}

// ---------- sky ----------
export function sky(scene, { top = 0x3b6fb5, horizon = 0xffc48a, ground = 0x6a5a48, sunDir = [0, 0.12, 1], sunColor = 0xfff0c8, sunSize = 0.9965, glow = 1.0 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, ground: { value: new THREE.Color(ground) },
      sunDir: { value: new THREE.Vector3(...sunDir).normalize() }, sunColor: { value: new THREE.Color(sunColor) },
      sunSize: { value: sunSize }, glow: { value: glow },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, horizon, ground, sunColor, sunDir; uniform float sunSize, glow; varying vec3 vDir;
      void main(){ float y = vDir.y;
        vec3 c = y > 0.0 ? mix(horizon, top, pow(y, 0.55)) : mix(horizon, ground, pow(-y, 0.4));
        float d = dot(normalize(vDir), sunDir);
        c += sunColor * (smoothstep(sunSize, sunSize + 0.002, d) * 3.0 + pow(max(d, 0.0), 12.0) * 0.55 * glow + pow(max(d, 0.0), 3.0) * 0.18 * glow);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -1; m.userData.isSky = true;
  m.onBeforeRender = (r, sc, cam) => { m.position.copy(cam.position); m.updateMatrixWorld(); };   // the sky never ends
  scene.add(m); scene.background = null;
  return m;
}

// ---------- terrain ----------
// Rolling ground with a flat walkable path along z at x = pathX (y = 0 on the path).
// horizon (default on): the land carries on past the edge to hills and mountains at the horizon (see farLand),
// so the camera never sees the edge of the world. Pass horizon: { ...farLand options } to tune it, false only for a closed set.
export function terrain(scene, { size = 160, seg = 220, height = 6, seed = 3, pathX = 0, pathWidth = 2.2, pathEnd = size * 0.4,
  grass = [0x4f7a2c, 0x6f8f34, 0x3d6327], dirt = 0x8a6a48, rock = 0x6d6a62, horizon = true } = {}) {
  // pathEnd: the path fades out this far along z (both ways) and the land closes over it, so it never stops at an edge
  const noise = createNoise2D(seed), detail = createNoise2D(seed + 11);
  const pathAt = (z) => pathX + Math.sin(z * 0.07) * 1.6;               // a gently winding path
  const pathW = (z) => 1 - smooth(pathEnd - 18, pathEnd, Math.abs(z));    // 1 on the path, 0 past its end
  const heightAt = (x, z) => {
    const away = 1 - (1 - smooth(pathWidth, pathWidth + 6, Math.abs(x - pathAt(z)))) * pathW(z);
    return (fbm(noise, x * 0.018, z * 0.018, 5) * height + Math.abs(fbm(noise, x * 0.05 + 7, z * 0.05, 3)) * height * 0.35) * away
      + 0.06 * detail(x * 0.6, z * 0.6);
  };
  const gc = grass.map((c) => new THREE.Color(c)), dc = new THREE.Color(dirt), rc = new THREE.Color(rock);
  // ground colour, used for the near land and (without the path) for the far land, so they match exactly
  const colorAt = (x, z, hAt = heightAt, path = true) => {
    const c = new THREE.Color(), n = fbm(detail, x * 0.08, z * 0.08, 3) * 0.5 + 0.5;
    c.copy(gc[0]).lerp(gc[1], smooth(0.35, 0.75, n)).lerp(gc[2], smooth(0.5, 0.9, fbm(noise, x * 0.03 + 50, z * 0.03, 2) * 0.5 + 0.5) * 0.7);
    if (path) {
      const onPath = (1 - smooth(pathWidth * 0.55, pathWidth * 1.25 + detail(x * 0.4, z * 0.4) * 0.5, Math.abs(x - pathAt(z)))) * pathW(z);
      c.lerp(dc, onPath * 0.95);
    }
    c.multiplyScalar(0.88 + detail(x * 1.7, z * 1.7) * 0.12);
    const e = 0.6, gx = (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), gz = (hAt(x, z + e) - hAt(x, z - e)) / (2 * e);
    const slope = 1 - 1 / Math.sqrt(1 + gx * gx + gz * gz);               // same as 1 - normal.y
    return c.lerp(rc, smooth(0.25, 0.5, slope));                            // steep parts become rock
  };
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightAt(x, z));
    const c = colorAt(x, z); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  mesh.receiveShadow = true; scene.add(mesh);
  const out = { mesh, heightAt, nearHeightAt: heightAt, pathAt, colorAt,
    isPath: (x, z, pad = 0) => Math.abs(z) < pathEnd - 6 && Math.abs(x - pathAt(z)) < pathWidth + pad };
  if (horizon) {
    out.far = farLand(scene, { heightAt, colorAt, inner: size * 0.45, seed: seed + 100, ...(horizon === true ? {} : horizon) });
    out.heightAt = out.far.heightAt;   // valid everywhere, near and far
  }
  return out;
}

// Shared distance haze for everything far: light, so far land keeps its detail (aerial perspective, not a wall of fog).
export const HAZE = { start: 50, k: 0.1 };

// Fog that thins with distance past `start`, so far hills and mountains stay readable as silhouettes
// instead of vanishing into a flat wall of fog colour. Continuous at `start`, so there is no seam.
export function hazeFog(mat, { start = 60, k = 0.3 } = {}) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float fd = vFogDepth < ${start.toFixed(1)} ? vFogDepth : ${start.toFixed(1)} + (vFogDepth - ${start.toFixed(1)}) * ${k.toFixed(3)};
        #ifdef FOG_EXP2
          float fogFactor = 1.0 - exp(- fogDensity * fogDensity * fd * fd);
        #else
          float fogFactor = smoothstep(fogNear, fogFar, fd);
        #endif
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
      #endif`);
  };
  mat.customProgramCacheKey = () => `${prevKey()}|haze-${start}-${k}`;
  return mat;
}

// ---------- endless land to the horizon ----------
// A ring of land from `inner` out to `outer` around the origin: it continues the near terrain exactly
// (same height and colour, tucked 5 cm under it where they overlap), then rolls into wooded hills and,
// near the horizon, a ring of mountains, so every direction ends in land, never in empty sky.
// Returns { mesh, heightAt } where heightAt is valid everywhere.
export function farLand(scene, { heightAt = () => 0, colorAt = () => new THREE.Color(0x4f7a2c), inner = 70, outer = 1600, seed = 103,
  hills = 14, mountains = 90, mountainStart = 300, mountainFull = 650, treeline = 110, canopyFrom = 750, canopy = 0x2c4a24, canopyVary = 0x3f6230,
  rock = 0x6a6e72, snow = 0, haze = HAZE, rings = 220, sectors = 720 } = {}) {
  const noise = createNoise2D(seed), ridge = createNoise2D(seed + 7), tint = createNoise2D(seed + 13);
  const seamEnd = inner * 1.62;                    // past the corners of the near square
  const farH = (x, z) => {
    const r = Math.hypot(x, z), k = smooth(seamEnd, seamEnd + 80, r);
    const near = heightAt(x, z) - 0.05;
    if (k <= 0) return near;
    let h = fbm(noise, x * 0.004, z * 0.004, 5) * hills + hills * 0.5;
    const m = smooth(mountainStart, mountainFull, r);
    if (m > 0) { const rd = 1 - Math.abs(fbm(ridge, x * 0.0022, z * 0.0022, 5)); h += rd * rd * mountains * m + m * mountains * 0.15; }
    return near * (1 - k) + h * k;
  };
  const pos = [], col = [], idx = [], c = new THREE.Color(), cv = new THREE.Color(canopy), cv2 = new THREE.Color(canopyVary), rc = new THREE.Color(rock);
  for (let i = 0; i <= rings; i++) {
    const r = inner * Math.pow(outer / inner, i / rings);      // dense near, sparse far
    for (let j = 0; j < sectors; j++) {
      const a = (j / sectors) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = farH(x, z);
      pos.push(x, y, z);
      // the same ground colour as the near land (grass, slopes turn to rock), shaded darker where trees stand
      c.copy(colorAt(x, z, farH, false)).lerp(new THREE.Color().copy(cv).lerp(cv2, tint(x * 0.02, z * 0.02) * 0.5 + 0.5), 0.35 * smooth(seamEnd, seamEnd + 80, r));
      const alt = smooth(treeline - 10, treeline + 15, y);                // above the tree line: bare rock with streaks
      c.lerp(new THREE.Color().copy(rc).multiplyScalar(0.8 + tint(x * 0.05, z * 0.05 + y * 0.1) * 0.25), alt * 0.9);
      if (snow) c.lerp(new THREE.Color(snow), smooth(mountains * 0.7, mountains * 0.9, y));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sectors; j++) {
    const a = i * sectors + j, b = i * sectors + ((j + 1) % sectors), c2 = a + sectors, d = b + sectors;
    idx.push(a, b, c2, b, d, c2);   // counter-clockwise seen from above (faces up)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // Far surface detail, drawn per pixel: past `canopyFrom` the slopes below the tree line are covered by a
  // dense canopy of crowns (~one tree per 4.5 m, the same density as wildForest), and above it bare rock with strata.
  // At that distance a real tree is only a few pixels, so this reads exactly like the forest in front of it.
  const cv3 = new THREE.Color(canopy), cv4 = new THREE.Color(canopyVary);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = `varying vec3 vWP; varying vec3 vWN;
      vec2 h22(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
      // crowns: distance to the nearest tree centre (jittered grid), plus that tree's own shade
      vec2 crowns(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 9.0; float id = 0.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = h22(i + g);
          float dd = length(g + o - f); if (dd < d) { d = dd; id = h21(i + g); } }
        return vec2(d, id); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float dist = length(vWP.xz), slope = 1.0 - vWN.y;
        float forest = smoothstep(${canopyFrom.toFixed(1)}, ${(canopyFrom + 150).toFixed(1)}, dist)
                     * (1.0 - smoothstep(${(treeline - 8).toFixed(1)}, ${(treeline + 12).toFixed(1)}, vWP.y))
                     * (1.0 - smoothstep(0.45, 0.65, slope));
        vec2 c = crowns(vWP.xz / 4.5);
        float crown = 1.0 - smoothstep(0.25, 0.75, c.x);                        // 1 at a crown's top, 0 in the gaps
        vec3 leaf = mix(vec3(${cv3.r.toFixed(3)}, ${cv3.g.toFixed(3)}, ${cv3.b.toFixed(3)}), vec3(${cv4.r.toFixed(3)}, ${cv4.g.toFixed(3)}, ${cv4.b.toFixed(3)}), c.y);
        vec3 canopyCol = leaf * (0.45 + 0.75 * crown);
        diffuseColor.rgb = mix(diffuseColor.rgb, canopyCol, forest);
        // rock: horizontal strata and small speckle above the tree line
        float rockiness = smoothstep(${(treeline - 5).toFixed(1)}, ${(treeline + 20).toFixed(1)}, vWP.y) + smoothstep(0.5, 0.7, slope);
        float strata = 0.85 + 0.15 * sin(vWP.y * 0.9 + sin(vWP.x * 0.05) * 3.0) + 0.1 * (h21(floor(vWP.xz * 0.5)) - 0.5);
        diffuseColor.rgb *= mix(1.0, strata, clamp(rockiness, 0.0, 1.0));
      }`);
  };
  mat.customProgramCacheKey = () => `farland-${canopyFrom}-${treeline}-${canopy}-${canopyVary}`;
  if (haze) hazeFog(mat, haze);
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, heightAt: farH, seamEnd, treeline };
}

// Cheap instanced trees for the middle and far distance (fills the land between the detailed near
// forest and the horizon so no slope is left bare). avoid(x, z) skips places already filled or kept clear.
export function farForest(scene, { heightAt = () => 0, inner = 40, outer = 320, count = 9000, seed = 31, avoid = () => false,
  maxAltitude = 30, colors = [0x2c4a24, 0x37562a, 0x24401f, 0x41602f], scale = [0.8, 1.5], haze = HAZE } = {}) {
  const r = rng(seed);
  const cone = new THREE.ConeGeometry(1.6, 6, 7); cone.translate(0, 4, 0);
  const round = new THREE.IcosahedronGeometry(2.4, 1); round.scale(1, 0.85, 1); round.translate(0, 3.6, 0);
  const mk = (geo) => { const m = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }); if (haze) hazeFog(m, haze);
    const im = new THREE.InstancedMesh(geo, m, count); im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
  const pines = mk(cone), broad = mk(round), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0, tries = 0; i < count && tries < count * 4; tries++) {
    const rr = Math.sqrt(r() * (outer * outer - inner * inner) + inner * inner), a = r() * Math.PI * 2;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (avoid(x, z)) continue;
    const y = heightAt(x, z); if (y > maxAltitude) continue;
    const k = scale[0] + r() * (scale[1] - scale[0]) * (1 + rr / outer);
    const im = r() < 0.55 ? pines : broad;
    q.setFromAxisAngle(p.set(0, 1, 0), r() * 6.28); s.set(k, k * (0.85 + r() * 0.3), k);
    m4.compose(p.set(x, y - 0.3, z), q, s); im.setMatrixAt(im.count, m4);
    im.setColorAt(im.count, c.set(colors[Math.floor(r() * colors.length)]).multiplyScalar(0.85 + r() * 0.25)); im.count++; i++;
  }
  for (const im of [pines, broad]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  return { pines, broad };
}

// ---------- geometry helpers ----------
function blob(radius, seed, { detail = 3, rough = 0.28, squash = 0.85 } = {}) {
  let g = new THREE.IcosahedronGeometry(radius, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const n = createNoise2D(seed), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const d = v.clone().normalize();
    const k = 1 + rough * (n(d.x * 1.1 + d.y, d.z * 1.1 - d.y) * 0.75 + n(d.x * 3, d.z * 3 + d.y * 2) * 0.25);
    v.multiplyScalar(k); v.y *= squash; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function shade(g, base, vary, seed, { topLight = 0.25 } = {}) {    // per-vertex colour variation, lighter on top
  const p = g.attributes.position, col = new Float32Array(p.count * 3), n = createNoise2D(seed), c = new THREE.Color();
  let minY = Infinity, maxY = -Infinity; for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - minY) / (maxY - minY || 1);
    c.set(base).lerp(new THREE.Color(vary), n(p.getX(i) * 0.9, p.getZ(i) * 0.9 + p.getY(i)) * 0.5 + 0.5);
    c.multiplyScalar(1 - topLight + topLight * 2 * t);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function mergeGeos(list) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    if (!geos.every((g) => g.attributes[name])) continue;
    const arr = new Float32Array(total * 3); let o = 0;
    for (const g of geos) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  return out;
}
function trunkGeo(h, r, seed, bend = 0.5, color = 0x5a4030, detail = 3) {
  const g = new THREE.CylinderGeometry(r * 0.55, r, h, detail >= 3 ? 9 : detail === 2 ? 7 : 5, detail >= 3 ? 8 : detail === 2 ? 4 : 2); g.translate(0, h / 2, 0);
  const p = g.attributes.position, n = createNoise2D(seed);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = y / h;
    p.setX(i, p.getX(i) + Math.sin(k * 2.2 + seed) * bend * k + n(k * 3, seed) * 0.08);
    p.setZ(i, p.getZ(i) + Math.cos(k * 1.7 + seed) * bend * 0.6 * k);
    if (y < 0.4) { const flare = 1 + (0.4 - y) * 1.2; p.setX(i, p.getX(i) * flare); p.setZ(i, p.getZ(i) * flare); }   // root flare
  }
  g.computeVertexNormals();
  return shade(g, color, 0x3a2a20, seed, { topLight: 0.1 });
}

// ---------- trees (instanced: a few variants, many copies) ----------
// kind: 'broadleaf' (round soft canopy) or 'pine' (layered cones)
export function forest(scene, { positions, heightAt = () => 0, seed = 5, kind = 'broadleaf', leaf = 0x4d7a2a, leafVary = 0x8aa63a,
  trunk = 0x5a4030, variants = 4, scale = [0.8, 1.35], windStrength = 0.06, detail = 3, shadows = true, haze = HAZE } = {}) {
  // detail: 3 = close-up, 2 = middle distance, 1 = far. The SAME trees at every detail (same seeds, same shapes),
  // only with fewer triangles, so a tree far away is the same tree as one close up.
  const r = rng(seed * 7 + 1), group = new THREE.Group();
  const { leafMat, barkMat } = treeMats(windStrength, haze);
  const buckets = [...Array(variants)].map(() => []);
  positions.forEach((p, i) => buckets[i % variants].push(p));
  buckets.forEach((list, vi) => {
    if (!list.length) return;
    const { leaves, tg } = treeGeos(kind, seed * 31 + vi * 7, { leaf, leafVary, trunk, detail });
    const leafIM = new THREE.InstancedMesh(leaves, leafMat, list.length), barkIM = new THREE.InstancedMesh(tg, barkMat, list.length);
    const m = new THREE.Object3D(), tint = new THREE.Color();
    list.forEach(([x, z], j) => {
      const sc = scale[0] + r() * (scale[1] - scale[0]);
      m.position.set(x, heightAt(x, z) - 0.15, z); m.rotation.set(0, r() * Math.PI * 2, 0); m.scale.setScalar(sc); m.updateMatrix();
      leafIM.setMatrixAt(j, m.matrix); barkIM.setMatrixAt(j, m.matrix);
      leafIM.setColorAt(j, tint.setHSL(0, 0, 0.82 + r() * 0.3));
    });
    for (const im of [leafIM, barkIM]) { im.castShadow = shadows; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); }   // culled when off screen
  });
  scene.add(group);
  return group;
}
const matCache = new Map();
function treeMats(windStrength, haze) {
  const key = windStrength + '|' + JSON.stringify(haze);
  if (!matCache.has(key)) {
    const leafMat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), windStrength, { heightFalloff: 0.12 });
    const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    if (haze) { hazeFog(leafMat, haze); hazeFog(barkMat, haze); }
    matCache.set(key, { leafMat, barkMat });
  }
  return matCache.get(key);
}
// One tree variant. Everything random comes from its own seed, so detail changes the triangle count only.
const treeCache = new Map();
function treeGeos(kind, s, { leaf, leafVary, trunk, detail }) {
  const key = [kind, s, leaf, leafVary, trunk, detail].join('|');
  if (treeCache.has(key)) return treeCache.get(key);
  const r = rng(s * 13 + 5), h = 5 + r() * 3;
  const parts = [];
  if (kind === 'pine') {
    const radial = [5, 7, 10][Math.min(2, Math.max(0, detail - 1))];
    for (let k = 0; k < 6; k++) {
      const rad = 2.2 * (1 - k / 7), cy = h * 0.35 + k * 1.05;
      const cg = new THREE.ConeGeometry(rad, 2.0, radial, detail >= 3 ? 3 : 1); cg.translate(0, cy, 0);
      const cp = cg.attributes.position, nn = createNoise2D(s + k);
      for (let q = 0; q < cp.count; q++) { const f = 1 + nn(cp.getX(q), cp.getZ(q) + k) * 0.15; cp.setX(q, cp.getX(q) * f); cp.setZ(q, cp.getZ(q) * f); }
      cg.computeVertexNormals(); parts.push(shade(cg, leaf, leafVary, s + k, { topLight: 0.35 }));
    }
  } else {
    const n = 6 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r(), d = k === 0 ? 0 : 1.1 + r() * 0.9, rad = 1.3 + r() * 0.9, yy = h + (k === 0 ? 1.0 : r() * 1.4 - 0.2);
      const bg = blob(rad, s + k * 13, { rough: 0.2, detail }); bg.translate(Math.cos(a) * d, yy, Math.sin(a) * d);
      parts.push(shade(bg, leaf, leafVary, s + k, { topLight: 0.35 }));
    }
  }
  const leaves = mergeGeos(parts);
  const tg = trunkGeo(h + 0.6, 0.32, s, kind === 'pine' ? 0.05 : 0.35, trunk, detail);
  const out = { leaves, tg }; treeCache.set(key, out); return out;
}

// A whole forest that covers the land out to the horizon with the SAME trees as the close-up forest:
// one even density everywhere, the same kinds, colours and sizes; only the triangle count drops with distance
// (detail 3 near, 2 middle, 1 far), which cannot be seen at that size. Use this instead of farForest.
// center: where the action is (detail is highest there). avoid(x, z): skip paths, clearings, buildings.
export function wildForest(scene, { heightAt = () => 0, center = [0, 0], inner = 0, outer = 700, spacing = 4.5, clearings = 0.25,
  avoid = () => false, maxAltitude = 110, seed = 41,
  kinds = [{ kind: 'broadleaf', share: 0.6, leaf: 0x4b7a2a, leafVary: 0x93a83c }, { kind: 'pine', share: 0.4, leaf: 0x2f5a2c, leafVary: 0x4f7a34, scale: [0.9, 1.6] }],
  tiers = [[0, 70, 3], [70, 240, 2], [240, Infinity, 1]] } = {}) {
  const r = rng(seed), chunks = new Map(), total = kinds.reduce((a, k) => a + k.share, 0);
  let count = 0;
  for (let x = center[0] - outer; x <= center[0] + outer; x += spacing) for (let z = center[1] - outer; z <= center[1] + outer; z += spacing) {
    const px = x + (r() - 0.5) * spacing * 0.8, pz = z + (r() - 0.5) * spacing * 0.8, pick = r() * total, gap = r();
    const d = Math.hypot(px - center[0], pz - center[1]);
    if (d < inner || d > outer || gap < clearings || avoid(px, pz) || heightAt(px, pz) > maxAltitude) continue;
    const ti = tiers.findIndex(([a, b]) => d >= a && d < b); if (ti < 0) continue;
    let acc = 0, ki = 0; for (; ki < kinds.length - 1; ki++) { acc += kinds[ki].share; if (pick < acc) break; }
    // square chunks (smaller near the centre), so the renderer skips every chunk outside the camera's view
    const cs = ti === 0 ? 40 : ti === 1 ? 80 : 160, key = `${ti}|${ki}|${Math.floor(px / cs)}|${Math.floor(pz / cs)}`;
    if (!chunks.has(key)) chunks.set(key, { ti, ki, list: [] });
    chunks.get(key).list.push([px, pz]); count++;
  }
  const groups = [];
  for (const { ti, ki, list } of chunks.values()) {
    const k = kinds[ki];
    groups.push(forest(scene, { ...k, positions: list, heightAt, seed: seed + ki * 3, detail: tiers[ti][2], shadows: ti === 0 }));
  }
  return { groups, count };
}

// Ground cover that goes everywhere the trees go: bushes, ferns-like clumps and grass tufts, at one density
// near and far (fewer triangles far away), so no slope is a bare smooth green.
export function undergrowth(scene, { heightAt = () => 0, center = [0, 0], inner = 0, outer = 400, spacing = 2.2, avoid = () => false,
  maxAltitude = 110, seed = 57, bush = 0x3f6a26, bushVary = 0x7a9a34, tuft = 0x5c8a2e, tuftTip = 0xb9c45a } = {}) {
  const r = rng(seed), group = new THREE.Group();
  const bushGeo = (detail) => shade(blob(0.7, seed + detail, { detail, rough: 0.35, squash: 0.65 }), bush, bushVary, seed, { topLight: 0.35 });
  // a tuft = 7 blades in a fan, one mesh
  const tuftGeo = (() => { const parts = []; for (let i = 0; i < 7; i++) {
    const g = new THREE.PlaneGeometry(0.12, 1, 1, 2); g.translate(0, 0.5, 0); const a = (i / 7) * Math.PI * 2;
    g.rotateZ(0.35 * Math.cos(a)); g.rotateX(0.35 * Math.sin(a)); g.rotateY(a);
    const p = g.attributes.position; for (let q = 0; q < p.count; q++) if (p.getY(q) > 0.9) { p.setX(q, p.getX(q) * 0.15); }
    g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(shade(g, tuft, tuftTip, seed + i, { topLight: 0.5 })); }
    return mergeGeos(parts); })();
  const tiers = [[0, 60, 2], [60, Infinity, 1]];
  const bushes = tiers.map(() => []), tufts = tiers.map(() => []);
  for (let x = center[0] - outer; x <= center[0] + outer; x += spacing) for (let z = center[1] - outer; z <= center[1] + outer; z += spacing) {
    const px = x + (r() - 0.5) * spacing, pz = z + (r() - 0.5) * spacing, kind = r(), d = Math.hypot(px - center[0], pz - center[1]);
    if (d < inner || d > outer || avoid(px, pz) || heightAt(px, pz) > maxAltitude) continue;
    const ti = d < tiers[0][1] ? 0 : 1;
    (kind < 0.28 ? bushes : tufts)[ti].push([px, pz, kind]);
  }
  const bmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const tmat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.12);
  hazeFog(bmat, HAZE); hazeFog(tmat, HAZE);
  const m = new THREE.Object3D(), tint = new THREE.Color();
  const place = (list, geo, mat, sz) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, z], j) => { const s = sz[0] + r() * (sz[1] - sz[0]); m.position.set(x, heightAt(x, z) - 0.05, z); m.rotation.set(0, r() * 6.28, 0);
      m.scale.set(s * (0.8 + r() * 0.5), s, s * (0.8 + r() * 0.5)); m.updateMatrix(); im.setMatrixAt(j, m.matrix); im.setColorAt(j, tint.setHSL(0, 0, 0.8 + r() * 0.35)); });
    im.receiveShadow = true; im.frustumCulled = false; group.add(im); };
  tiers.forEach(([, , detail], ti) => { place(bushes[ti], bushGeo(detail), bmat, [0.6, 1.5]); place(tufts[ti], tuftGeo, tmat, [0.5, 1.0]); });
  scene.add(group); return group;
}

// ---------- grass, flowers, rocks ----------
export function grassField(scene, { count = 30000, area = [-20, 20, -40, 20], heightAt = () => 0, avoid = () => false, seed = 9,
  color = 0x5c8a2e, tip = 0xb9c45a, h = [0.35, 0.8], windStrength = 0.18 } = {}) {
  // one blade = 3 segments, tapering, slightly curved
  const g = new THREE.BufferGeometry(), segs = 3, w = 0.07, ps = [], cs = [], idx = [];
  const base = new THREE.Color(color), top = new THREE.Color(tip), c = new THREE.Color();
  for (let i = 0; i <= segs; i++) {
    const k = i / segs, ww = w * (1 - k * 0.85), bend = k * k * 0.25;
    ps.push(-ww, k, bend, ww, k, bend); c.copy(base).lerp(top, k).multiplyScalar(0.55 + 0.45 * k); cs.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const mat = addWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), windStrength);
  const im = new THREE.InstancedMesh(g, mat, count), r = rng(seed), m = new THREE.Object3D(), tint = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count * 2 && n < count; i++) {
    const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]);
    if (avoid(x, z)) continue;
    const hh = h[0] + r() * (h[1] - h[0]);
    m.position.set(x, heightAt(x, z) - 0.02, z); m.rotation.set((r() - 0.5) * 0.3, r() * Math.PI * 2, (r() - 0.5) * 0.3);
    m.scale.set(1 + r() * 0.6, hh, 1); m.updateMatrix(); im.setMatrixAt(n, m.matrix);
    im.setColorAt(n, tint.setHSL(0.0, 0, 0.75 + r() * 0.45)); n++;
  }
  im.count = n; im.receiveShadow = true; scene.add(im);
  return im;
}
export function flowers(scene, { count = 600, area, heightAt = () => 0, avoid = () => false, seed = 4, colors = [0xffffff, 0xffd84a, 0xd77bff, 0xff7a8a] } = {}) {
  const g = new THREE.IcosahedronGeometry(0.07, 0), mat = new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x222222 });
  const im = new THREE.InstancedMesh(g, mat, count), r = rng(seed), m = new THREE.Object3D(), c = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count * 2 && n < count; i++) {
    const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]);
    if (avoid(x, z)) continue;
    m.position.set(x, heightAt(x, z) + 0.3 + r() * 0.3, z); m.scale.setScalar(0.7 + r() * 0.8); m.updateMatrix();
    im.setMatrixAt(n, m.matrix); im.setColorAt(n, c.set(colors[Math.floor(r() * colors.length)])); n++;
  }
  im.count = n; scene.add(im); return im;
}
export function rocks(scene, { positions, heightAt = () => 0, seed = 6, color = 0x7a776e, moss = 0x55703a, size = [0.4, 1.6] } = {}) {
  const r = rng(seed), group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const variants = [0, 1, 2].map((k) => {
    const g = blob(1, seed + k * 17, { detail: 2, rough: 0.35, squash: 0.6 });
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), nn = createNoise2D(seed + k);
    for (let i = 0; i < p.count; i++) {
      const up = Math.max(0, p.getY(i)) * 1.6, v = nn(p.getX(i) * 2, p.getZ(i) * 2) * 0.5 + 0.5;
      c.set(color).multiplyScalar(0.75 + v * 0.35).lerp(new THREE.Color(moss), Math.min(1, up * v * 1.2));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  });
  const lists = [[], [], []]; positions.forEach((p, i) => lists[i % 3].push(p));
  lists.forEach((list, k) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(variants[k], mat, list.length), m = new THREE.Object3D();
    list.forEach(([x, z], j) => {
      const s = size[0] + r() * (size[1] - size[0]);
      m.position.set(x, heightAt(x, z) + s * 0.1, z); m.rotation.set(r() * 0.4, r() * 6.28, r() * 0.4); m.scale.set(s * (1 + r() * 0.4), s, s); m.updateMatrix();
      im.setMatrixAt(j, m.matrix);
    });
    im.castShadow = im.receiveShadow = true; group.add(im);
  });
  scene.add(group); return group;
}

// ---------- atmosphere ----------
// Soft volumetric-looking light shafts: additive, camera-facing-ish planes along the sun direction.
export function lightShafts(scene, { count = 7, center = [0, 0, 0], spread = 14, sunDir = [0, 0.35, 1], color = 0xffd9a0, opacity = 0.09, length = 40, seed = 12 } = {}) {
  const r = rng(seed), group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity }, uTime: wind },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 color; uniform float opacity, uTime; varying vec2 vUv;
      void main(){ float edge = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float fade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float flick = 0.85 + 0.15 * sin(uTime * 0.7 + vUv.y * 3.0);
        gl_FragColor = vec4(color, edge * fade * opacity * flick); }`,
  });
  const dir = new THREE.Vector3(...sunDir).normalize();
  for (let i = 0; i < count; i++) {
    const w = 1.2 + r() * 2.5, g = new THREE.PlaneGeometry(w, length); g.translate(0, length / 2, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.set(center[0] + (r() - 0.5) * spread, center[1], center[2] + (r() - 0.5) * spread);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.rotateY(r() * Math.PI);
    group.add(m);
  }
  scene.add(group); return group;
}
