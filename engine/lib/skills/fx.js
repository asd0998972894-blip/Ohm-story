// Skill effects, drawn fresh every frame ("immediate mode"): fx.begin(f) -> call the effects you want for this moment -> fx.end().
// Everything is a pure function of the arguments, so any frame can be rendered alone. Local space of `group`: floor at y = 0.
import * as THREE from 'three';
import { createParticles, glowSprite } from '../forms.js';
import { rng } from '../stage.js';
const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rnd = rng(77), R = Array.from({ length: 4099 }, () => rnd()), h = (i, k = 0) => R[(i * 7 + k * 613 + 11) % 4099];
const add = (o) => ({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o });

function circleTexture(clock) {
  const s = 1024, cv = document.createElement('canvas'); cv.width = cv.height = s; const g = cv.getContext('2d'), c = s / 2; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r * c, 0, TAU); g.stroke(); }, line = (a, r1, r2, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(c + Math.sin(a) * r1 * c, c - Math.cos(a) * r1 * c); g.lineTo(c + Math.sin(a) * r2 * c, c - Math.cos(a) * r2 * c); g.stroke(); };
  ring(0.96, 14); ring(0.88, 6);
  if (clock) {
    for (let i = 0; i < 60; i++) line((i / 60) * TAU, i % 5 ? 0.82 : 0.74, 0.87, i % 5 ? 5 : 16);
    g.font = `bold ${c * 0.17}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = (i / 12) * TAU; g.fillText(n, c + Math.sin(a) * 0.62 * c, c - Math.cos(a) * 0.62 * c); }); ring(0.08, 12);
  } else {
    ring(0.6, 8); ring(0.2, 6); for (let i = 0; i < 48; i++) line((i / 48) * TAU, 0.9, i % 3 ? 0.93 : 0.955, 7);
    g.lineWidth = 8; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = (i * 2 * TAU) / 5; g[i ? 'lineTo' : 'moveTo'](c + Math.sin(a) * c * 0.86, c - Math.cos(a) * c * 0.86); } g.stroke();
  }
  return new THREE.CanvasTexture(cv);
}

export function createFx(group, { N = 2600, NS = 420 } = {}) {   // N, NS = how many glowing / soft particles one frame may use
  const c = new THREE.Color(), c2 = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p = new THREE.Vector3(), q = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const P = createParticles(group, N), S = createParticles(group, NS, { soft: true }); let n = 0, ns = 0, F = 0;
  const std = (o) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, flatShading: true, ...o });
  // solid and glowing instanced shapes
  const cone = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0);
  const pools = Object.fromEntries(Object.entries({
    rock: [new THREE.IcosahedronGeometry(1, 0), std(), 160], box: [new THREE.BoxGeometry(1, 1, 1), std({ flatShading: false, roughness: 0.45, metalness: 0.25 }), 160], spike: [cone, std(), 80],
    ice: [cone, std({ transparent: true, opacity: 0.88, roughness: 0.15, emissive: 0x2a78b8, emissiveIntensity: 0.55 }), 80], iceBox: [new THREE.BoxGeometry(1, 1, 1), std({ transparent: true, opacity: 0.42, roughness: 0.08, emissive: 0x2a78b8, emissiveIntensity: 0.4, depthWrite: false }), 6],
    blob: [new THREE.IcosahedronGeometry(1, 2), std({ transparent: true, opacity: 0.8, roughness: 0.12, flatShading: false, emissive: 0x0a3a70, emissiveIntensity: 0.5 }), 700], dark: [new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }), 60],
    seg: [new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(add({ toneMapped: false })), 420], orb: [new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 120],
  }).map(([k, [g, m, max]]) => { const o = new THREE.InstancedMesh(g, m, max); o.setColorAt(0, c.set(0xffffff)); o.frustumCulled = false; o.castShadow = ['rock', 'box', 'spike', 'ice', 'blob'].includes(k); group.add(o); return [k, { o, max, i: 0 }]; }));
  function put(kind, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, col = 0xffffff, k = 1) {
    const b = pools[kind]; if (b.i >= b.max) return; M.compose(p.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s.set(Math.max(1e-4, sx), Math.max(1e-4, sy), Math.max(1e-4, sz))); b.o.setMatrixAt(b.i, M); b.o.setColorAt(b.i++, c.set(col).multiplyScalar(k));
  }
  const pool = (make, count) => { const L = Array.from({ length: count }, () => { const m = make(); m.visible = false; group.add(m); return m; }); let i = 0; return { reset() { i = 0; L.forEach((m) => { m.visible = false; }); }, get: () => { const m = L[i % count]; i++; m.visible = true; return m; } }; };
  const rings = pool(() => new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 56), new THREE.MeshBasicMaterial(add({}))), 16), glows = pool(() => glowSprite(0xffffff, 1), 20);
  const cuts = pool(() => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial(add({
    uniforms: { head: { value: 0 }, len: { value: 2.4 }, col: { value: new THREE.Color() }, k: { value: 1 }, dir: { value: 1 }, wid: { value: 0.4 } }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 v; uniform float head, len, k, dir, wid; uniform vec3 col; void main(){ float r = length(v), d = mod(head - atan(v.y, v.x) * dir, 6.2831853); if (d > len || r > 1.0) discard; float t = d / len, w = wid * sin(3.1416 * pow(1.0 - t, 0.7) * 0.96 + 0.06), b = smoothstep(1.0 - w, 1.0 - w * 0.35, r) * smoothstep(1.0, 0.975, r);
      vec3 cc = mix(col, vec3(1.0), smoothstep(0.55, 1.0, b) * (1.0 - t) * 0.8); gl_FragColor = vec4(cc * b * k * (1.0 - t * 0.7), b * k); }`, toneMapped: false }))), 16);
  const domes = pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color() }, k: { value: 1 }, body: { value: 0.1 } },
    vertexShader: 'varying float f; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); f = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float f; uniform vec3 col; uniform float k, body; void main(){ gl_FragColor = vec4(col * k * (body + pow(f, 2.2)), 1.0); }' })), 5);
  const tex = circleTexture(false), ctex = circleTexture(true), circles = pool(() => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial(add({ map: tex, toneMapped: false }))), 10);
  const light = new THREE.PointLight(0xffffff, 0, 22, 1.3); group.add(light);
  const pt = (x, y, z, size, a, col, k = 1) => { if (n < N && a > 0.004) P.set(n++, x, y, z, size * 1.45, a, c.set(col).multiplyScalar(k)); };
  const fx = {
    begin(f) { F = f; n = ns = 0; light.intensity = 0; for (const b of Object.values(pools)) b.i = 0; for (const L of [rings, glows, cuts, domes, circles]) L.reset(); },
    end() { for (let i = n; i < N; i++) P.hide(i); for (let i = ns; i < NS; i++) S.hide(i); P.commit(); S.commit(); for (const b of Object.values(pools)) { b.o.count = b.i; b.o.instanceMatrix.needsUpdate = b.o.instanceColor.needsUpdate = true; } },
    pt, put, rand: h,
    soft(x, y, z, size, a, col) { if (ns < NS && a > 0.004) S.set(ns++, x, y, z, size, a, c.set(col)); },
    light(x, y, z, col, k) { if (k > light.intensity) { light.position.set(x, y, z + 1.5); light.color.set(col); light.intensity = k; } },
    glow(x, y, z, size, col, k = 1) { if (k < 0.01) return; const m = glows.get(); m.position.set(x, y, z); m.scale.setScalar(size); m.material.color.set(col); m.material.opacity = cl(k); },
    ring(age, x, y, z, { col = 0xffffff, r = 3, dur = 0.4, flat = false, k = 0.8, rx = 0, ry = 0.5 } = {}) { if (age < 0 || age > dur) return; const m = rings.get(), a = age / dur; m.position.set(x, y, z); m.rotation.set(flat ? -Math.PI / 2 : rx, flat ? 0 : ry, 0); m.scale.setScalar(0.3 + (1 - (1 - a) ** 3) * r); m.material.color.set(col); m.material.opacity = (1 - a) * k; },
    dome(x, y, z, r, col, k = 1, body = 0.1) { if (k < 0.01 || r < 0.01) return; const m = domes.get(); m.position.set(x, y, z); m.scale.setScalar(r); m.material.uniforms.col.value.set(col); m.material.uniforms.k.value = k; m.material.uniforms.body.value = body; },
    circle(x, y, z, r, col, k = 1, { spin = 0.8, clock = false, face = false } = {}) { if (k < 0.01) return; const m = circles.get(); m.position.set(x, y, z); m.rotation.set(face ? 0 : -Math.PI / 2, 0, clock ? 0 : F * spin); m.scale.setScalar(r); m.material.map = clock ? ctex : tex; m.material.color.set(col).multiplyScalar(1.8 * k); },
    // a sweeping crescent of light: age since the swing began
    cut(age, x, y, z, { r = 2.6, rx = 0, ry = 0, rz = 0, col = 0xffffff, dur = 0.3, from = 2.2, sweep = -3.4, len = 2.6, wid = 0.4, k = 1.5 } = {}) { if (age < 0 || age > dur) return; const m = cuts.get(), a = age / dur, u = m.material.uniforms, d = Math.sign(sweep); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(r); u.dir.value = d; u.head.value = (from + sweep * (1 - (1 - cl(a * 1.9)) ** 2)) * d; u.len.value = Math.min(len, Math.abs(sweep) * cl(a * 3) + 0.15); u.col.value.set(col); u.wid.value = wid; u.k.value = k * (a < 0.45 ? 1 : (1 - a) / 0.55); },
    // straight glowing bar between two points
    bar(a, b, w, col, k = 1.6, kind = 'seg', wz = w) { const B = pools[kind]; if (B.i >= B.max) return; p.set(...a); q.set(...b); const L = p.distanceTo(q); if (L < 1e-3) return; q.sub(p).normalize(); Q.setFromUnitVectors(up, q); p.addScaledVector(q, L / 2); M.compose(p, Q, s.set(w, L, wz)); B.o.setMatrixAt(B.i, M); B.o.setColorAt(B.i++, c.set(col).multiplyScalar(k)); },
    bolt(a, b, { col = 0xfff27a, w = 0.14, seed = 0, k = 2, jag = 0.7, seg = 9, forks = 2 } = {}) {
      const tick = Math.floor(F * 24) + seed * 31; let o = a; const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (let i = 1; i <= seg; i++) { const u = i / seg, j = i === seg ? 0 : jag * Math.min(1, L / 5), e = [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * u + (h(tick * 9 + i, d) - 0.5) * 2 * j); fx.bar(o, e, w, col, k); fx.bar(o, e, w * 0.4, 0xffffff, k); if (i % 3 === 1 && i / 3 < forks) fx.bar(e, [0, 1, 2].map((d) => e[d] + (h(tick * 5 + i, d + 4) - 0.5) * 3 * jag), w * 0.5, col, k * 0.7); o = e; }
    },
    beam(a, b, w, col, k = 1) { if (k < 0.01) return; const f = 1 + Math.sin(F * 70) * 0.08; fx.bar(a, b, w * f, col, 0.7 * k); fx.bar(a, b, w * 0.62 * f, col, 1.2 * k); fx.bar(a, b, w * 0.3 * f, 0xffffff, 1.8 * k); fx.jet(a, b, { n: 60, col, size: w * 0.5, spread: w * 0.8, life: 0.25, k }); fx.glow(...a, w * 4, col, 0.8 * k); fx.glow(...b, w * 5, col, 0.9 * k); fx.light((a[0] + b[0]) / 2, a[1], a[2], col, 14 * k); },
    burst(age, x, y, z, { n: m = 40, col = 0xffd890, col2 = col, sp = 9, life = 0.6, size = 0.24, grav = 6, seed = 0, upOnly = false, k = 1, drag = 6 } = {}) {
      if (age < 0 || age > life) return; const d = (1 - Math.exp(-age * drag)) / drag;
      for (let i = 0; i < m; i++) { const li = life * (0.45 + 0.55 * h(i, 1 + seed)); if (age > li) continue; const a = h(i, 2 + seed) * TAU, v = h(i, 3 + seed) * 2 - 1, r = Math.sqrt(1 - v * v), w = sp * (0.35 + h(i, 4 + seed)); pt(x + Math.cos(a) * r * w * d, y + (upOnly ? Math.abs(v) * 1.3 : v) * w * d - grav * age * age, z + Math.sin(a) * r * w * d * 0.7, size * (1 - age / li) * (0.6 + h(i, 5)), k, h(i, 6) < 0.5 ? col : col2); }
    },
    jet(a, b, { n: m = 60, col = 0xff8a30, col2 = col, size = 0.5, spread = 0.6, life = 0.4, k = 1, grow = 0, rise = 0, seed = 0 } = {}) {
      if (k < 0.01) return; const DX = b[0] - a[0], DY = b[1] - a[1], DL = Math.hypot(DX, DY) || 1, nx = -DY / DL, ny = DX / DL; for (let i = 0; i < m; i++) { const u = (F / life + h(i, 7 + seed)) % 1, g = spread * (grow ? u : 1), an = h(i, 8 + seed) * TAU, r = Math.sqrt(h(i, 9 + seed)) * g; pt(a[0] + DX * u + nx * Math.cos(an) * r, a[1] + DY * u + ny * Math.cos(an) * r + rise * u * u, a[2] + (b[2] - a[2]) * u + Math.sin(an) * r, size * (grow ? 0.4 + u : 1 - u * 0.5), k * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), h(i, 10) < 0.45 ? col : col2); }
    },
    // wave: a rolling wall of water with a curling foam crest, moving towards +x (x = its front)
    wave(x, H, k = 1, s = 1) {
      if (k < 0.01) return; H *= k;
      for (let i = 0; i < 230; i++) { const c = i % 23, v = Math.floor(i / 23) / 9, d = c / 22, r = (0.78 + 0.16 * Math.sin(F * 12 + i * 1.7)) * k * s; put('blob', x + v * v * v * s - d * 7.5 * s * (1 - v * 0.8) - Math.sin(v * 2.6) * 0.7 * s, v * H * (1 - d * 0.35) + Math.sin(F * 9 + c * 0.9) * 0.18, -1.6 * s - ((i * 7) % 5) * 0.55 * s, r, r, r, 0, 0, 0, v > 0.88 ? 0xeafcff : v > 0.5 ? 0x3aaaf0 : 0x1a6ccc); }
      for (let i = 0; i < 60; i++) { const u = (i % 12) / 11, an = 1.75 - u * 2.9, r = (0.72 - u * 0.3) * k * s; put('blob', x + (1.1 + Math.cos(an) * 1.9) * s, H * 0.86 + Math.sin(an) * 1.7 * s, (-1.4 - Math.floor(i / 12) * 0.6) * s, r, r, r, 0, 0, 0, u > 0.4 ? 0xeafcff : 0x7ad0ff); }
      for (let i = 0; i < 160; i++) { const q = i + Math.floor(F * 24) * 3; pt(x + (0.6 + h(q, 1) * 3) * s, H * 0.95 + (h(q, 2) - 0.6) * 3 * s, -0.8 + h(q, 3), 0.4 * s, 0.8 * k, 0xe0f8ff); }
    },
    swirl(x, y, z, { r = 2, r1 = r, h: H = 5, n: m = 80, col = 0xffffff, col2 = col, speed = 5, size = 0.35, k = 1, life = 1, inward = 0 } = {}) {
      if (k < 0.01) return; for (let i = 0; i < m; i++) { const u = (F / life + h(i, 11)) % 1, a = h(i, 12) * TAU + F * speed + u * 3, rr = (r + (r1 - r) * u) * (inward ? 1 - u * inward : 1); pt(x + Math.cos(a) * rr, y + u * H, z + Math.sin(a) * rr, size * (0.5 + h(i, 13)), k * Math.sin(Math.PI * u), h(i, 14) < 0.5 ? col : col2); }
    },
    pull(x, y, z, { r = 4, n: m = 60, col = 0xffffff, size = 0.25, life = 0.5, k = 1 } = {}) { if (k < 0.01) return; for (let i = 0; i < m; i++) { const u = (F / life + h(i, 15)) % 1, a = h(i, 16) * TAU, v = h(i, 17) * 2 - 1, d = r * (1 - u * u), w = Math.sqrt(1 - v * v); pt(x + Math.cos(a + u) * w * d, y + v * d, z + Math.sin(a + u) * w * d * 0.6, size * (1.2 - u), k * Math.min(1, u * 3), col); } },
    dust(age, x, z, { n: m = 26, r = 3, col = 0xd8c8c0, y = 0.4, dur = 0.8, k = 0.35 } = {}) { if (age < 0 || age > dur) return; const e = 1 - Math.exp(-age * 5); for (let i = 0; i < m; i++) { const a = h(i, 18) * TAU, d = e * r * (0.5 + h(i, 19)); fx.soft(x + Math.cos(a) * d, y + e * h(i, 20) * 1.4, z + Math.sin(a) * d * 0.7, 0.9 + e * 1.5, (1 - age / dur) * k, col); } },
    debris(age, x, z, { n: m = 14, col = 0x8a7a80, sp = 6, size = 0.35, seed = 0, y = 0.2, dur = 1.2 } = {}) { if (age < 0 || age > dur) return; for (let i = 0; i < m; i++) { const a = h(i, 21 + seed) * TAU, v = sp * (0.4 + h(i, 22 + seed)), vy = 7 + h(i, 23 + seed) * 6, g = 26, yy = Math.max(0.1, y + vy * age - g * age * age / 2), land = Math.min(age, (vy + Math.sqrt(vy * vy + 2 * g * y)) / g), sz = size * (0.5 + h(i, 24)) * cl((dur - age) * 4); put('rock', x + Math.cos(a) * v * land * 0.8, yy, z + Math.sin(a) * v * land * 0.6, sz, sz, sz, land * 9 + i, land * 7, i, col); } },
    // comet: a bright ball with a tail (from -> now)
    comet(x, y, z, dx, dy, { r = 0.6, col = 0xff7a20, col2 = 0xffd060, len = 3, n: m = 60, k = 1 } = {}) { put('orb', x, y, z, r, r, r, 0, 0, 0, col2, 1.6 * k); fx.glow(x, y, z, r * 6, col, k); fx.light(x, y, z, col, 12 * k); const L = Math.hypot(dx, dy) || 1; fx.jet([x, y, z], [x - dx / L * len, y - dy / L * len, z], { n: m, col, col2, size: r * 1.7, spread: r * 0.7, life: 0.3, k }); },
  };
  return fx;
}
