// Inside the clock tower, in the channel's Toon World style: a spiral stairwell and the gear room behind the giant dial.
//   const R = gearRoom(stage, scene);  R.update(t, { hand: 0.02, turn: 0, blue: 0, broken: 0 });
//   const S = spiralStairs(scene);     S.at(angle) -> { pos, ry } on the steps
// Units are world units (Ohm is 5.7 tall). Gears turn from one number (`turn`), so they can stop, tremble or run backwards.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './toonworld.js';
import { Batch, clockFaceCanvas, drawNumeral, handGeometry, bakedSky } from './clocktown.js';
import { rng } from './stage.js';

const PI = Math.PI, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const WOOD = (c = 0x6b4228) => T.mat(c, { rough: 0.85 }), IRON = () => T.mat(0x2a2832, { rough: 0.5 }), GOLD = () => T.mat(0xd9a03a, { rough: 0.35, emissive: 0x4a2e08, ei: 0.5 });
const canvasTexture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- gears ----------
export const BLUE = { value: 0 }, GEAR_TIME = { value: 0 };                       // shared: how strongly time energy runs through the gears
export function gearMaterial(color = 0xb87a34, { rough = 0.42, own = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.25, emissive: color, emissiveIntensity: 0.1 }), k = own || BLUE;
  m.onBeforeCompile = (s) => { s.uniforms.uBlue = k; s.uniforms.uGT = GEAR_TIME; s.vertexShader = 'varying vec3 vNO, vPO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNO = normal; vPO = position;');
    s.fragmentShader = 'uniform float uBlue, uGT; varying vec3 vNO, vPO;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float side = pow(1.0 - abs(normalize(vNO).z), 1.4), r = length(vPO.xy), p = 0.6 + 0.4 * sin(r * 2.2 - uGT * 9.0); totalEmissiveRadiance += vec3(0.06, 0.42, 1.9) * uBlue * (0.05 + side * 1.15) * p; }`); };
  m.customProgramCacheKey = () => 'gear' + (own ? 'own' : ''); return m;
}
export function gearGeometry(r, teeth, { depth = 0.5, spokes = 5, hub = 0.3, rim = 0.74, solid = false } = {}) {
  const s = new THREE.Shape(), m = 2 * r / teeth, ro = r + m * 0.62, ri = r - m * 0.72, st = 2 * PI / teeth; let first = true;
  for (let i = 0; i < teeth; i++) for (const [da, rr] of [[-0.29, ri], [-0.17, ro], [0.17, ro], [0.29, ri]]) { const a = (i + da) * st; s[first ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr); first = false; } s.closePath();
  if (!solid) for (let k = 0; k < spokes; k++) { const a0 = k / spokes * 2 * PI, a1 = a0 + 2 * PI / spokes, R0 = r * hub, R1 = r * rim, g0 = 0.11 * r / R0, g1 = 0.09 * r / R1, h = new THREE.Path(); h.absarc(0, 0, R1, a0 + g1, a1 - g1, false); h.absarc(0, 0, R0, a1 - g0, a0 + g0, true); h.closePath(); s.holes.push(h); }
  const b = Math.min(0.06, m * 0.12); const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -depth / 2 + b); return g;
}
export function gear(parent, { r = 2, teeth = Math.round(r * 9), x = 0, y = 0, z = 0, color = 0xb87a34, depth = 0.5, spokes = 5, ratio = 1, phase = 0, solid = false, own = null, axle = true } = {}) {
  const m = new THREE.Mesh(gearGeometry(r, teeth, { depth, spokes, solid }), gearMaterial(color, { own })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  if (axle) { const c = new THREE.Mesh(cyl(r * 0.15 + 0.06, r * 0.17 + 0.06, depth + 0.3, 12), GOLD()); c.rotation.x = PI / 2; m.add(c); const n = new THREE.Mesh(cyl(r * 0.07 + 0.03, r * 0.07 + 0.03, depth + 0.5, 6), IRON()); n.rotation.x = PI / 2; m.add(n); }
  return { mesh: m, r, teeth, ratio, phase, set(turn) { m.rotation.z = phase + turn * ratio; } };
}

// Prism from a polygon [[a, b], ...] in the x-z plane (counter-clockwise seen from above), y0..y1
function prism(poly, y0, y1) {
  const p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), n = poly.length; for (let i = 1; i < n - 1; i++) { p.push(poly[0][0], y1, poly[0][1], poly[i][0], y1, poly[i][1], poly[i + 1][0], y1, poly[i + 1][1]); p.push(poly[0][0], y0, poly[0][1], poly[i + 1][0], y0, poly[i + 1][1], poly[i][0], y0, poly[i][1]); }
  for (let i = 0; i < n; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n]; quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

// ---------- glass dial that can shatter and mend ----------
// broken = seconds since it burst (0 = whole). Reversing the number flies every shard back into place.
export function glassDial(parent, { radius = 11, seed = 4, floor = -12.8, face } = {}) {
  const r = rng(seed * 17 + 1), R = [0, 1.1, 2.6, 4.3, 6.3, 8.6, 11].map((v) => v / 11 * radius), N = [1, 6, 11, 16, 22, 28, 36], rings = R.map((rad, i) => Array.from({ length: N[i] }, (_, k) => { const a = (k + (i % 2) * 0.5 + (i === 6 ? 0 : (r() - 0.5) * 0.55)) / N[i] * 2 * PI, q = i && i < 6 ? rad * (1 + (r() - 0.5) * 0.18) : rad; return [Math.cos(a) * q, Math.sin(a) * q, a]; }));
  const tris = []; for (let k = 0; k < 6; k++) tris.push([rings[0][0], rings[1][k], rings[1][(k + 1) % 6]]);
  for (let i = 1; i < 6; i++) { const A = rings[i], B = rings[i + 1]; let a = 0, b = 0; const an = (L, k) => L[k % L.length][2] + Math.floor(k / L.length) * 2 * PI; while (a < A.length || b < B.length) { if (b >= B.length || (a < A.length && an(A, a + 1) < an(B, b + 1))) { tris.push([A[a % A.length], B[b % B.length], A[(a + 1) % A.length]]); a++; } else { tris.push([A[a % A.length], B[b % B.length], B[(b + 1) % B.length]]); b++; } } }
  const P = [], C = [], AX = [], VE = [], NO = [], UV = [], H = 0.1, v = new THREE.Vector3();
  for (const t of tris) { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3, d = Math.hypot(cx, cy) / radius, sp = (16 + r() * 22) * (1.25 - d * 0.55); v.set(cx / radius * 0.75 + (r() - 0.5) * 0.35, cy / radius * 0.6 + 0.18 + (r() - 0.5) * 0.3, 1.0 - d * 0.35).normalize().multiplyScalar(sp); const ax = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), sr = 2 + r() * 7, dl = d * 0.1 + r() * 0.03, vel = [v.x, v.y, v.z, dl];
    const put = (x, y, z, n) => { P.push(x, y, z); C.push(cx, cy, 0); AX.push(ax.x, ax.y, ax.z, sr); VE.push(...vel); NO.push(...n); UV.push(x / radius * 0.5 + 0.5, y / radius * 0.5 + 0.5); }; const sgn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? t : [t[0], t[2], t[1]];
    for (const q of sgn) put(q[0], q[1], H, [0, 0, 1]); for (const q of [sgn[0], sgn[2], sgn[1]]) put(q[0], q[1], -H, [0, 0, -1]); for (let i = 0; i < 3; i++) { const a = sgn[i], b = sgn[(i + 1) % 3], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny), n = [nx / l, ny / l, 0]; for (const [q, z] of [[a, H], [a, -H], [b, H], [b, H], [a, -H], [b, -H]]) put(q[0], q[1], z, n); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['aC', C, 3], ['aX', AX, 4], ['aV', VE, 4], ['normal', NO, 3], ['uv', UV, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  const u = { map: { value: canvasTexture(face ?? clockFaceCanvas(1536)) }, uE: { value: 0 }, uGlow: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uBlue: { value: 0 }, uRed: { value: 0 }, uFloor: { value: floor }, uCrack: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec3 aC; attribute vec4 aX, aV; uniform float uE, uFloor; varying vec2 vU; varying vec3 vN, vW; varying float vF, vS;
      vec3 rot(vec3 p, vec3 a, float w){ float c = cos(w), s = sin(w); return p * c + cross(a, p) * s + a * dot(a, p) * (1.0 - c); }
      void main(){ float tau = max(0.0, uE - aV.w), k = (1.0 - exp(-0.9 * tau)) / 0.9; vec3 c = aC + aV.xyz * k; c.y -= 15.0 * tau * tau; float lie = smoothstep(uFloor + 1.2, uFloor + 0.2, c.y); float w = aX.w * min(tau, 1.6);
        vec3 p = c + rot(position - aC, aX.xyz, w); p.y = max(p.y, uFloor + 0.06 + fract(aX.w * 7.3) * 0.05); vN = normalize(mat3(modelMatrix) * mix(rot(normal, aX.xyz, w), vec3(0.0, 1.0, 0.0), lie)); vU = uv; vF = smoothstep(0.0, 0.12, tau); vS = 1.0 - abs(normal.z);
        vec4 q = modelMatrix * vec4(p, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `uniform sampler2D map; uniform float uGlow, uBlue, uRed; uniform vec3 uTint; varying vec2 vU; varying vec3 vN, vW; varying float vF, vS;
      void main(){ vec3 tex = texture2D(map, vec2(1.0 - vU.x, vU.y)).rgb, n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n; float d = length(vU - 0.5) * 2.0;
        vec3 whole = tex * uGlow * uTint * (1.12 - 0.42 * d * d); float sp = pow(max(dot(reflect(-v, n), normalize(vec3(-0.25, 0.65, 0.7))), 0.0), 18.0), fr = pow(1.0 - max(dot(n, v), 0.0), 2.5);
        vec3 fly = tex * (0.32 + 0.35 * max(n.y, 0.0)) * uTint * uGlow + vec3(0.75, 0.85, 1.0) * (sp * 1.1 + fr * 0.32) + vec3(1.0, 0.10, 0.08) * uRed * (0.16 + 0.5 * max(-n.z, 0.0) + fr * 0.8);
        vec3 c = mix(whole, fly, vF); c += vec3(0.65, 0.8, 1.0) * vS * 0.16 * vF; c += vec3(0.10, 0.46, 1.7) * uBlue * (0.04 + vS * 0.6 + fr * 0.35) * mix(0.2, 1.0, vF); gl_FragColor = vec4(c, 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; parent.add(mesh); return { mesh, u, set broken(v) { u.uE.value = v; } };
}

// ---------- glowing clock ring (time magic) ----------
export function timeRing(parent, { radius = 6, color = 0x4ab8ff, intensity = 2.2, size = 1024 } = {}) {
  const mk = (draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size / 2, size / 2); g.strokeStyle = g.fillStyle = '#fff'; draw(g, size / 2); return canvasTexture(c); }, ring = (g, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }, ro = new THREE.Group(); parent.add(ro);
  const a = mk((g, R) => { ring(g, R * 0.97, 10); ring(g, R * 0.7, 6); ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const q = i / 12 * 2 * PI; drawNumeral(g, n, Math.sin(q) * R * 0.835, -Math.cos(q) * R * 0.835, R * 0.16, q, R * 0.03); }); }), b = mk((g, R) => { ring(g, R * 0.62, 5); ring(g, R * 0.36, 7); for (let i = 0; i < 60; i++) { const q = i / 60 * 2 * PI, l = i % 5 ? 0.6 : 0.52; g.lineWidth = i % 5 ? 4 : 11; g.beginPath(); g.moveTo(Math.sin(q) * R * l, -Math.cos(q) * R * l); g.lineTo(Math.sin(q) * R * 0.65, -Math.cos(q) * R * 0.65); g.stroke(); } g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 4; k++) { const q = (i / 12 + k / 4) * 2 * PI; g[k ? 'lineTo' : 'moveTo'](Math.sin(q) * R * 0.5, -Math.cos(q) * R * 0.5); } g.stroke(); } });
  const ms = [a, b].map((t, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(color).multiplyScalar(intensity), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.z = i * 0.15; m.renderOrder = 6; ro.add(m); return m; });
  return { group: ro, layers: ms, update(t, { on = 1, spin = 1 } = {}) { ro.visible = on > 0.002; ro.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * on)); ms[0].rotation.z = t * 0.9 * spin; ms[1].rotation.z = -t * 1.7 * spin; ms.forEach((m) => { m.material.opacity = Math.min(1, on); }); } };
}

// ---------- the gear room ----------
export const SOCKET = new THREE.Vector3(-2.6, 4.35, 2.2);                      // centre of the missing small gear
export const DIAL = new THREE.Vector3(0, 13, -17);
export function gearRoom(stage, scene, { seed = 2, sky = true } = {}) {
  const root = new THREE.Group(); scene.add(root); const B = new Batch(), r = rng(seed * 91 + 5), st = (rx, ry, c = 0x8f8aa0) => T.stoneMat(c, rx, ry), wd = WOOD(0x70462a), dk = WOOD(0x4a2e1e), gd = GOLD(), ir = IRON();
  const S = sky ? bakedSky(stage, scene, { mode: 'night', swirl: 0.6, swirlDir: [0, 0.35, -1], cloudCover: 0.5, moonDir: [-0.35, 0.62, -0.7], size: 1024 }) : null; if (sky) T.mountains(scene, { mode: 'night', seed: 7, count: 14, radius: 420 });
  // floor boards, walls, wall with the round window, beams
  for (let i = 0; i < 22; i++) { const x = -17 + i * 1.6 + 0.4; let z = -17.4 - r() * 6; while (z < 30) { const l = 9 + r() * 7; B.add(box(1.54, 0.4, l - 0.08), T.mat([0x7a5030, 0x6b4428, 0x865a38, 0x5f3c24][Math.floor(r() * 4)], { rough: 0.85 }), x, -0.2, z + l / 2); z += l; } }
  B.add(box(1.4, 34, 48), st(12, 8), -18, 17, 6).add(box(1.4, 34, 48), st(12, 8), 18, 17, 6);
  { const s = new THREE.Shape(); s.moveTo(-18, 0); s.lineTo(18, 0); s.lineTo(18, 34); s.lineTo(-18, 34); s.closePath(); const h = new THREE.Path(); h.absarc(0, DIAL.y, 11.05, 0, 2 * PI, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 48 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 36, uv.getY(i) / 34); B.add(g, st(9, 8), 0, 0, -18.6); }
  B.add(new THREE.TorusGeometry(11.35, 0.55, 10, 72), gd, 0, DIAL.y, -16.95).add(new THREE.TorusGeometry(12.25, 0.24, 8, 72), ir, 0, DIAL.y, -16.9); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; B.add(new THREE.SphereGeometry(0.2, 8, 6), gd, Math.cos(a) * 11.85, DIAL.y + Math.sin(a) * 11.85, -16.75); }
  for (const x of [-16.6, 16.6]) for (const z of [-15.6, -2, 12]) B.add(box(1.3, 34, 1.3), wd, x, 17, z); for (const y of [9.5, 20, 30.5]) for (const s of [-1, 1]) B.add(box(0.9, 1.1, 46), dk, s * 16.9, y, 6); for (const z of [-15.6, -2, 12]) { B.add(box(34, 1.4, 1.4), wd, 0, 29.8, z); for (const s of [-1, 1]) B.add(box(0.9, 7.5, 0.9), dk, s * 14.2, 27.2, z, 0, 0, s * -0.78); }
  { const c = new THREE.Group(); root.add(c); const m = WOOD(0x3a2518); for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(box(3.02, 0.5, 50), m); b.position.set(-16.6 + i * 3.02, 34.2, 6); c.add(b); } }
  // main clock shaft from the front gears to the dial, chains, weights, crates, barrels, rail
  B.add(cyl(0.34, 0.34, 17.4, 12), gd, 0, DIAL.y, -7, PI / 2); for (const z of [-4, -10]) B.add(new THREE.TorusGeometry(0.55, 0.16, 6, 16), ir, 0, DIAL.y, z).add(box(0.3, 16, 0.3), ir, 0, DIAL.y + 8.4, z);
  const chain = (x, z, y0, y1) => { for (let y = y0, i = 0; y < y1; y += 0.46, i++) B.add(new THREE.TorusGeometry(0.2, 0.065, 5, 9), ir, x, y, z, 0, i % 2 ? PI / 2 : 0, 0, [1, 1.45, 1]); }; chain(11.2, -8, 8.6, 29); chain(13.4, -8, 13.6, 29); chain(-13.2, -6, 12.6, 29); for (const [x, y, z, h] of [[11.2, 7, -8, 3], [13.4, 12, -8, 3], [-13.2, 10.8, -6, 3.2]]) B.add(cyl(0.95, 0.95, h, 14), gd, x, y, z).add(cyl(1.02, 1.02, 0.3, 14), ir, x, y + h / 2 - 0.3, z).add(cyl(1.02, 1.02, 0.3, 14), ir, x, y - h / 2 + 0.3, z);
  for (const [x, z, s, a] of [[12.6, -12.6, 2.6, 0.2], [14.4, -9.4, 2.0, -0.3], [12.9, -12.4, 1.7, 0.5]]) { const y = s === 1.7 ? 3.45 : s / 2; B.add(box(s, s, s), wd, x, y, z, 0, a); for (const e of [-1, 1]) B.add(box(s * 1.04, 0.24, s * 1.04), dk, x, y + e * (s / 2 - 0.16), z, 0, a); } for (const [x, z] of [[-14, -12.6], [-12.2, -14.2]]) B.add(cyl(0.95, 0.95, 2.8, 12), wd, x, 1.4, z).add(cyl(1.08, 1.08, 0.24, 12), ir, x, 0.8, z).add(cyl(1.08, 1.08, 0.24, 12), ir, x, 2.0, z);
  // stand that carries the front gear train
  const TR = { b: [SOCKET.x, SOCKET.y - 1.8], a: [SOCKET.x, SOCKET.y + 2.2], c: [SOCKET.x - 2.89, SOCKET.y + 5.65], d: [SOCKET.x - 0.59, SOCKET.y + 9.63], z: [0, DIAL.y] }, zb = SOCKET.z - 1.75;
  const bar = (p, q, w = 0.5) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); B.add(box(w, l + w, 0.36), ir, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, zb, 0, 0, Math.atan2(-dx, dy)); }; const L = [SOCKET.x - 3.5, SOCKET.y - 1.8]; bar(TR.b, L, 0.55); bar(L, [L[0], TR.c[1]], 0.6); bar([L[0], TR.a[1]], TR.a); bar([L[0], TR.c[1]], TR.c); bar(TR.c, TR.d); bar(TR.d, TR.z); bar([L[0], 0], L, 0.75);
  B.add(box(5.6, 0.5, 3.0), st(2, 1, 0x7f7a90), SOCKET.x - 2.6, 0.25, SOCKET.z - 1.3).add(box(4.6, 0.5, 2.3), st(2, 1, 0x9590a6), SOCKET.x - 2.7, 0.72, SOCKET.z - 1.4); for (const p of [TR.a, TR.b, TR.c, TR.d]) B.add(cyl(0.16, 0.16, 1.7, 8), gd, p[0], p[1], SOCKET.z - 0.85, PI / 2);
  // lanterns
  const lant = [[9.6, 11.5, 3], [-10.5, 13.5, 6]]; for (const [x, y, z] of lant) B.add(cyl(0.05, 0.05, 29 - y, 5), ir, x, (29 + y) / 2 + 0.6, z).add(box(0.9, 1.2, 0.9), T.mat(0x111111, { emissive: 0xffa840, ei: 2.2 }), x, y, z).add(new THREE.ConeGeometry(0.95, 0.7, 4), ir, x, y + 0.95, z, 0, PI / 4).add(box(1.05, 0.15, 1.05), ir, x, y - 0.65, z);
  B.build(root); const pl = lant.map(([x, y, z], i) => { const l = new THREE.PointLight(0xffa850, i ? 70 : 90, 34, 1.5); l.position.set(x, y - 1.2, z); root.add(l); return l; });
  // gears: the working train at the front, big ones around the dial
  const g = {}, sz = SOCKET.z; g.a = gear(root, { r: 1.9, teeth: 18, x: TR.a[0], y: TR.a[1], z: sz, color: 0xc98a3c, depth: 0.42, ratio: 1, phase: 0 }); g.b = gear(root, { r: 1.5, teeth: 14, x: TR.b[0], y: TR.b[1], z: sz, color: 0xb5653a, depth: 0.42, ratio: 18 / 14, phase: 0, spokes: 4 });
  const mesh2 = (from, to, o) => { const p = Math.atan2(o.y - from.mesh.position.y, o.x - from.mesh.position.x), G = gear(root, { ...o, z: sz, ratio: -from.ratio * from.teeth / o.teeth }); G.phase = p + PI + PI / o.teeth + (p - from.phase) * from.teeth / o.teeth; G.set = (t) => { G.mesh.rotation.z = G.phase + t * G.ratio; }; return (g[to] = G); };
  mesh2(g.a, 'c', { r: 2.6, teeth: 25, x: TR.c[0], y: TR.c[1], color: 0xa8743a, depth: 0.46, spokes: 6 }); mesh2(g.c, 'd', { r: 2.0, teeth: 19, x: TR.d[0], y: TR.d[1], color: 0xc4793a, depth: 0.42 }); mesh2(g.d, 'z', { r: 1.36, teeth: 13, x: TR.z[0], y: TR.z[1], color: 0xe0a84a, depth: 0.5, spokes: 4 });
  const big = [[-13.4, 7.4, -13.6, 5.2, 26, 0x8a5a34, 0.32], [13.8, 20.2, -13.8, 6.6, 34, 0x9a6a3a, -0.25], [12.4, 9.2, -14.6, 4.0, 20, 0x7a4c30, 0.42], [-13.6, 21.4, -14.2, 5.4, 28, 0xa87440, -0.3], [-10.6, 27.2, -12.6, 3.2, 17, 0x8a5a34, 0.5], [8.4, 27.4, -12.8, 3.6, 19, 0xb5653a, 0.46]].map(([x, y, z, rr, n, c, k]) => gear(root, { r: rr, teeth: n, x, y, z, color: c, depth: 0.8, ratio: k, spokes: 6 }));
  const side = [[-16.6, 15, -6, 4.2, 22, 0x9a6a3a, 0.4], [-16.4, 8.4, -1.2, 3.0, 16, 0xb5653a, -0.55], [16.6, 14.5, 2, 4.6, 24, 0x8a5a34, 0.36], [16.4, 7.0, -3.6, 3.2, 17, 0xa87440, -0.5]].map(([x, y, z, rr, n, c, k]) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = x < 0 ? PI / 2 : -PI / 2; root.add(h); return gear(h, { r: rr, teeth: n, color: c, depth: 0.7, ratio: k }); });
  const all = [...Object.values(g), ...big, ...side];
  // the empty place: a pulsing ring exactly as big as the watch
  const ringT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 15; q.setLineDash([46, 26]); q.beginPath(); q.arc(128, 128, 104, 0, 7); q.stroke(); return new THREE.CanvasTexture(c); })(), slot = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: ringT, color: new THREE.Color(9, 1.3, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); slot.position.copy(SOCKET).add(new THREE.Vector3(0, 0, 0.3)); slot.renderOrder = 5; root.add(slot);
  const slotGlow = T.glowSprite(root, { color: 0xff3a1a, size: 2.4, intensity: 0.8, position: [SOCKET.x, SOCKET.y, SOCKET.z - 0.4] });
  // dial (seen from inside, so it is mirrored) with its hands outside the glass
  const dial = new THREE.Group(); dial.position.copy(DIAL); root.add(dial); const glass = glassDial(dial, { radius: 11, floor: -DIAL.y }), hm = new THREE.MeshBasicMaterial({ color: 0x0c0d1c }), hands = new THREE.Group(); hands.position.z = 0.42; dial.add(hands); const hh = new THREE.Mesh(handGeometry(5.7, 1.0, { depth: 0.2 }), hm), mh = new THREE.Mesh(handGeometry(9.1, 0.82, { depth: 0.2 }), hm); mh.position.z = 0.3; hh.position.z = 0; hands.add(hh, mh); const cap = new THREE.Mesh(cyl(0.9, 0.9, 0.7, 20), GOLD()); cap.rotation.x = PI / 2; cap.position.z = 0.75; dial.add(cap);
  // pendulum
  const pend = new THREE.Group(); pend.position.set(8.2, 27, -6); root.add(pend); const rod = new THREE.Mesh(cyl(0.13, 0.13, 17, 8), GOLD()); rod.position.y = -8.5; pend.add(rod); const bob = new THREE.Mesh(cyl(1.9, 1.9, 0.6, 28), gearMaterial(0xe0a84a)); bob.rotation.x = PI / 2; bob.position.y = -17.4; bob.castShadow = true; pend.add(bob); const bob2 = new THREE.Mesh(cyl(1.3, 1.3, 0.7, 28), gearMaterial(0xb5653a)); bob2.rotation.x = PI / 2; bob2.position.y = -17.4; pend.add(bob2);
  const dust = T.floaters(scene, { count: 160, center: [0, 0, 0], area: 26, height: 22, color: 0xffd8a0, size: 0.1, seed: 5, rise: 0.08 });
  return { root, sky: S, gears: g, all, glass, dial, hands: { hour: hh, minute: mh }, slot, slotGlow, pendulum: pend, lanterns: pl, dust, train: TR,
    // hand = minutes away from 12 (small number = almost midnight), turn = how far the train has turned (radians of gear A), blue = time energy 0..1.5, broken = seconds since the glass burst
    update(t, { hand = 0.05, turn = 0, blue = 0, broken = 0, slotOn = 1, glow = 1, tint = [1, 1, 1], swing = 0, red = 0, lamps = 1, live = 1 } = {}) {
      T.tick(t); GEAR_TIME.value = t; BLUE.value = blue; S?.update(t); all.forEach((x) => x.set(turn)); mh.rotation.z = -hand / 60 * 2 * PI; hh.rotation.z = -hand / 720 * 2 * PI; glass.broken = broken; glass.u.uGlow.value = glow; glass.u.uTint.value.setRGB(...tint); glass.u.uBlue.value = blue; glass.u.uRed.value = red;
      const p = 0.55 + 0.45 * Math.sin(t * 6.5); slot.visible = slotGlow.visible = slotOn > 0.01; slot.material.opacity = slotOn * (0.35 + 0.65 * p); slot.rotation.z = -t * 0.8; slotGlow.material.opacity = slotOn * 0.6 * p; pend.rotation.z = swing; dust.update?.(t * live); pl.forEach((l, i) => { l.intensity = (i ? 70 : 90) * lamps * (0.94 + 0.06 * Math.sin(t * 9 + i * 2)); });
    } };
}

// ---------- spiral stairwell ----------
export function spiralStairs(scene, { turns = 3.6, per = 26, rise = 0.86, inner = 5.4, outer = 12.8, below = 14, above = 16, seed = 3 } = {}) {
  const root = new THREE.Group(); scene.add(root); const n = Math.round(turns * per), st = 2 * PI / per, H = n * rise, B = new Batch(), r = rng(seed * 7 + 2), tones = [0x8f8aa2, 0x9a95ac, 0x847f96], ir = IRON(), geos = [[], [], []];
  for (let i = -Math.round(below / rise); i < n; i++) { const a0 = i * st, a1 = a0 + st * 1.02, poly = []; for (let k = 0; k <= 3; k++) { const a = a0 + (a1 - a0) * k / 3; poly.push([Math.sin(a) * outer, Math.cos(a) * outer]); } poly.push([Math.sin(a1) * inner, Math.cos(a1) * inner], [Math.sin(a0) * inner, Math.cos(a0) * inner]); geos[((i % 3) + 3) % 3].push(prism(poly, i * rise - 0.95, i * rise)); const am = a0 + st / 2; B.add(cyl(0.07, 0.07, 2.5, 5), ir, Math.sin(am) * (inner + 0.25), i * rise + 1.25, Math.cos(am) * (inner + 0.25)); if (i % 2 === 0) B.add(new THREE.SphereGeometry(0.13, 6, 5), GOLD(), Math.sin(am) * (inner + 0.25), i * rise + 1.3, Math.cos(am) * (inner + 0.25)); }
  geos.forEach((l, k) => { const m = new THREE.Mesh(mergeGeometries(l), T.mat(tones[k], { rough: 0.9 })); m.castShadow = m.receiveShadow = true; root.add(m); });
  const pts = []; for (let i = -Math.round(below / rise) * 1.0; i <= n; i += 1) { const a = (i + 0.5) * st; pts.push(new THREE.Vector3(Math.sin(a) * (inner + 0.25), i * rise + 2.55, Math.cos(a) * (inner + 0.25))); } const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.16, 6), GOLD()); rail.castShadow = true; root.add(rail);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(outer + 0.1, outer + 0.1, H + below + above, 56, 1, true), T.stoneMat(0x9a95ae, 18, Math.round((H + below + above) / 6)).clone()); wall.material.side = THREE.BackSide; wall.position.y = (H + above - below) / 2; wall.receiveShadow = true; root.add(wall);
  const lamps = []; for (let i = 4; i < n + 4; i += 7) { const a = (i + 0.5) * st, y = i * rise + 5.2, x = Math.sin(a) * (outer - 0.75), z = Math.cos(a) * (outer - 0.75); B.add(box(0.7, 1.0, 0.7), T.mat(0x111111, { emissive: 0xffb040, ei: 3.4 }), x, y, z, 0, a).add(new THREE.ConeGeometry(0.72, 0.5, 4), ir, x, y + 0.75, z, 0, a + PI / 4).add(box(0.12, 0.12, 0.9), ir, Math.sin(a) * (outer - 0.3), y + 0.2, Math.cos(a) * (outer - 0.3), 0, a); lamps.push(new THREE.Vector3(x, y, z)); const s = T.glowSprite(root, { color: 0xff9a30, size: 5, intensity: 0.7, position: [x, y, z] }); s.material.opacity = 0.7; }
  B.build(root);
  // red light welling up from below
  const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k, t; varying vec2 vU; void main(){ float d = length(vU), a = atan(vU.y, vU.x); float f = smoothstep(1.0, 0.05, d) * (0.75 + 0.25 * sin(a * 5.0 + t * 1.7 + d * 9.0)); gl_FragColor = vec4(vec3(1.0, 0.08, 0.06) * f * k, 1.0); }' }), red = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(outer, 40), rm); m.rotation.x = -PI / 2; m.position.y = -i * 4.2; m.renderOrder = 4; red.add(m); } root.add(red);
  return { root, height: H, lamps, red, redMat: rm, step: st, rise, inner, outer, at(a, rad = (inner + outer) / 2 - 0.2) { return { pos: new THREE.Vector3(Math.sin(a) * rad, Math.max(-below, a / st * rise), Math.cos(a) * rad), ry: a + PI / 2 }; }, update(t, { redY = -20, redK = 0.5 } = {}) { red.position.y = redY; rm.uniforms.k.value = redK; rm.uniforms.t.value = t; } };
}
