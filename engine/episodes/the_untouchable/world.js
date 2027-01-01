// The places of "The Untouchable" and everyone in them. Everything is a pure function of time.
//   createRoof(ctx)    the top of a tower above the whole city, in the sun (scene 1)
//   createRuins(ctx)   the square in the middle of the same city after the demon king broke it: red moon, violet smoke, broken houses (scenes 2 - 13)
import { THREE, T, F, X, V, PI, smooth, ramp, mix, E, num, pick, wob, steps, kick, rig, stand, makePerson, ohmActor, keeper, addPose, blendPose, idle, walk, POSES, chips, sparkBurst, rng, clamp01, cut, reach, groundCracks, dustRing, skyDome } from '../rift_king_ep1/world.js';
import { createMoon } from '../rift_king_ep2/world.js'; import { contactShadows } from '../../lib/townsfolk.js'; import { createPost } from '../dragon_fire/post.js'; import { paveRing } from '../../lib/masonry.js';
import * as D from '../../lib/demons.js'; import * as L from '../../lib/limitless.js';
export { THREE, T, F, X, D, L, V, PI, smooth, ramp, mix, E, num, pick, wob, steps, kick, rig, stand, makePerson, ohmActor, keeper, addPose, blendPose, idle, walk, POSES, chips, sparkBurst, rng, clamp01, cut, reach, groundCracks, dustRing };

// ---------- light ----------
const LOOK = {                                                          // key, sky/ground light, rim (from behind), fill, fog, exposure, grade
  day: { key: [0xffe2b0, 3.5], hemi: [0xd0e6ff, 0x9a9a88, 1.25], rim: [0xfff0d8, 2.2], fill: [0xa8c8ff, 0.5], fog: [0xc4dcff, 0.0013], exp: 1.0, tint: [1.01, 1.0, 0.99], sat: 1.22, con: 1.1, lift: [0.01, 0.012, 0.028], bloom: 0.34, vig: 0.32 },
  doom: { key: [0xb8b4ff, 1.5], hemi: [0x7a74e0, 0x3a2848, 0.85], rim: [0xff3450, 1.7], fill: [0x8a78d8, 0.6], fog: [0x2c1a54, 0.0052], exp: 1.05, tint: [1.02, 0.97, 1.06], sat: 1.18, con: 1.12, lift: [0.014, 0.006, 0.032], bloom: 0.40, vig: 0.50 },
  blue: { key: [0xc0dcff, 2.3], hemi: [0x78a8ff, 0x28386c, 1.15], rim: [0x48a0ff, 4.0], fill: [0x80b0ff, 0.9], fog: [0x143068, 0.0048], exp: 1.16, tint: [0.95, 1.0, 1.08], sat: 1.18, con: 1.1, lift: [0.006, 0.012, 0.038], bloom: 0.62, vig: 0.44 },
  zero: { key: [0xe2d4ff, 2.0], hemi: [0xa478ff, 0x40286c, 1.2], rim: [0xb054ff, 3.6], fill: [0x8a5cff, 0.8], fog: [0x22084a, 0.0036], exp: 1.15, tint: [1.0, 0.97, 1.05], sat: 1.16, con: 1.08, lift: [0.012, 0.004, 0.034], bloom: 0.58, vig: 0.42 },
  calm: { key: [0xffd8b8, 2.1], hemi: [0xb0b8ff, 0x5a5878, 1.15], rim: [0xffd0b0, 2.6], fill: [0x90a0e0, 0.6], fog: [0x6a6aa0, 0.0036], exp: 1.12, tint: [1.02, 1.0, 1.02], sat: 1.10, con: 1.06, lift: [0.014, 0.012, 0.034], bloom: 0.48, vig: 0.42 },
};
export function lighting(ctx, post, kdir, rdir = [6, 26, -40]) {
  const { scene, lights, stage } = ctx, { key, hemi, rim, fill } = lights, c = new THREE.Color(); scene.fog = new THREE.FogExp2(0xffffff, 0.001); scene.background = null; scene.add(key.target); stage.camera.far = 4000; Object.assign(key.shadow, { bias: -0.0006, normalBias: 0.05, radius: 3 }); key.shadow.mapSize.set(2048, 2048); rim.position.set(...rdir); if (rim.target) { rim.target.position.set(0, 0, 0); scene.add(rim.target); }
  const mc = (o, a, b, k) => o.set(a).lerp(c.set(b), k), u = post.u;
  return { set(a, b = a, k = 0, { dim = 1, exp = 1, fog = 1, bloom = 1, sat = 1, rim: rm = 1 } = {}) { const A = LOOK[a], B = LOOK[b], m = (x, y) => x + (y - x) * k; mc(key.color, A.key[0], B.key[0], k); key.intensity = m(A.key[1], B.key[1]) * dim; mc(hemi.color, A.hemi[0], B.hemi[0], k); mc(hemi.groundColor, A.hemi[1], B.hemi[1], k); hemi.intensity = m(A.hemi[2], B.hemi[2]) * dim; mc(rim.color, A.rim[0], B.rim[0], k); rim.intensity = m(A.rim[1], B.rim[1]) * dim * rm; mc(fill.color, A.fill[0], B.fill[0], k); fill.intensity = m(A.fill[1], B.fill[1]) * dim; mc(scene.fog.color, A.fog[0], B.fog[0], k); scene.fog.density = m(A.fog[1], B.fog[1]) * fog;
      u.exposure.value = m(A.exp, B.exp) * exp; u.tint.value.set(...[0, 1, 2].map((i) => m(A.tint[i], B.tint[i]))); u.sat.value = m(A.sat, B.sat) * sat; u.contrast.value = m(A.con, B.con); u.lift.value.set(...[0, 1, 2].map((i) => m(A.lift[i], B.lift[i]))); u.bloom.value = m(A.bloom, B.bloom) * bloom; u.vig.value = m(A.vig, B.vig); },
    focus(x, z, r = 40, { y = 0, dir = kdir, h = 80 } = {}) { const d = V(...dir).normalize(), D0 = Math.max(110, r * 2); key.target.position.set(x, y, z); key.position.set(x, y, z).addScaledVector(d, D0); key.target.updateMatrixWorld(); const s = key.shadow.camera; Object.assign(s, { left: -r, bottom: -r, right: r, top: r, near: 1, far: D0 * 2 + h }); key.shadow.bias = -0.0004 * Math.max(1, r / 60); key.shadow.normalBias = 0.05 * Math.max(1, r / 50); s.updateProjectionMatrix(); } };
}

// ---------- the sunny roof ----------
export const ROOF = [0, 84, 132];                                                // where the top of the tower is
export function createRoof(ctx, { kdir = [-22, 24, -16] } = {}) {
  const { stage, scene } = ctx, post = createPost(stage), Li = lighting(ctx, post, kdir, [14, 20, -40]), K = T.kingdom(scene, { mode: 'day', castleZ: -62, houses: 300, trees: 260, seed: 4, mist: false }); const [rx, ry, rz] = ROOF, S = new T.Painter(30000), g = new THREE.Group(); g.position.set(rx, ry, rz); scene.add(g); const st = 0xc4b8a8, dk = 0x8a8078, r = rng(5), R = 13;
  paveRing(S, { r1: R, size: 1.5, y: 0.06, h: 0.3, color: 0xcabfae, seed: 3, band: (k, n) => (k === n - 1 || k === 3 ? dk : null), gap: 0.05, bevel: 0.05 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, x = Math.sin(a) * (R + 0.5), z = Math.cos(a) * (R + 0.5); if (i % 2) S.box(2.2, 2.3, 1.3, st, x, 1.15, z, { ry: a, b: 0.09, v: 0.94 + r() * 0.12 }); S.box(3.4, 0.9, 1.4, dk, x, 0.3, z, { ry: a, b: 0.08, v: 0.95 + r() * 0.15 }); S.box(3.4, 1.2, 1.7, st, x, -0.9, z, { ry: a, b: 0.1 }); }
  S.lathe([[R + 0.2, -84], [R - 0.6, -40], [R - 0.9, -4], [R + 0.3, -1.4]], 26, 0xb0a494); S.build(g);
  const cs = contactShadows(scene, 2, { opacity: 0.4 }); cs.set(1, 0, -999, 0.01); return { post, L: Li, K, cs, groundAt: () => ry + 0.08, update(t, { look = 'day', L: lo = {} } = {}) { T.tick(t); Li.set(look, look, 0, lo); } };
}

// ---------- the broken square ----------
export const SQ = 36;                                                            // radius of the square
// one house that the explosion tore open: walls of stone cells with a ragged top edge, dark window holes, beams that stick out
function ruin(S, W, { x, z, ry, w, d, h, seed, near = true, lean = 0 }) {
  const r = rng(seed * 37 + 11), M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, ry, lean * 0.6, 'YXZ')).setPosition(x, -0.4, z), st = [0x6e6480, 0x7a6c84, 0x625a78, 0x80708a][Math.floor(r() * 4)], dk = 0x3a3248, bm = 0x4a3438, c = 2.6, ch = 3.1, b = near ? 0.10 : 0; S.at(M); W.at(M);
  for (const [len, q, D0] of [[w, 0, d / 2], [d, PI / 2, w / 2], [w, PI, d / 2], [d, -PI / 2, w / 2]]) { const n = Math.max(2, Math.round(len / c)), cw = len / n, sn = Math.sin(q), cn = Math.cos(q), P = (u, v, o) => [u * cn + (D0 + o) * sn, v, -u * sn + (D0 + o) * cn], ph = r() * 6, top = h * (0.55 + 0.45 * r()); let prev = 0;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * cw - len / 2, H = Math.max(ch * 0.7, top * (0.62 + 0.38 * Math.sin(ph + i * 1.7)) + (r() - 0.5) * 3), m = Math.ceil(H / ch); for (let j = 0; j < m; j++) { const y0 = j * ch, hh = Math.min(ch, H - y0); if (hh < 0.5) continue; const win = j > 0 && hh > ch * 0.95 && (i + j) % 2 === 0 && r() < 0.8, v = 0.72 + 0.3 * r() + 0.02 * j, put = (ww, hq, uu, vv, o = 0, k = 1, hex = st) => { const p = P(uu, vv, o); S.box(ww, hq, 0.9 + o * 1.2, hex, p[0], p[1], p[2], { ry: q, b, v: v * k }); };
        if (!win) put(cw, hh, u, y0 + hh / 2, r() * 0.06); else { put(cw * 0.28, hh, u - cw * 0.36, y0 + hh / 2); put(cw * 0.28, hh, u + cw * 0.36, y0 + hh / 2); put(cw * 0.5, hh * 0.24, u, y0 + hh * 0.12); put(cw * 0.5, hh * 0.18, u, y0 + hh * 0.91); put(cw * 0.56, 0.22, u, y0 + hh * 0.27, 0.16, 1.3, dk); const p = P(u, y0 + hh * 0.53, -0.35), lit = r(); if (lit < 0.34) W.box(cw * 0.46, hh * 0.6, 0.05, lit < 0.2 ? 0xff4a30 : 0xffa04a, p[0], p[1], p[2], { ry: q, v: 1 }); }
        if (j > 0 && near && r() < 0.5) put(cw, 0.24, u, y0, 0.12, 1.25, dk); }
      if (r() < 0.4) { const p = P(u, H + 0.2, -0.6); S.box(0.34, 2.2 + r() * 2.6, 0.34, bm, p[0], p[1] + 0.7, p[2], { ry: q + r(), rz: (r() - 0.5) * 0.9, rx: (r() - 0.5) * 0.7, b: near ? 0.04 : 0 }); } prev = H; } void prev; }
  if (near) for (let i = 0; i < 3; i++) S.box(w * (0.7 + 0.5 * r()), 0.4, 0.45, bm, (r() - 0.5) * 2, h * (0.25 + 0.22 * i), (r() - 0.5) * d * 0.6, { ry: (r() - 0.5) * 0.9, rz: (r() - 0.5) * 0.5, b: 0.05 });
}
export const MOON = [-0.16, 0.40, -1];
export function createRuins(ctx, { kdir = [14, 26, 16], skySize = 1024, moon = MOON, rubble = 90, far = 74, shadows = 14, rdir } = {}) {
  const { stage, scene } = ctx, post = createPost(stage), Li = lighting(ctx, post, kdir, rdir), sk = skyDome(stage, scene, { a: 'storm', b: 'dusk', tear: moon, size: skySize }), mn = createMoon(scene), r = rng(17), G = new THREE.Group(); G.scale.setScalar(3); scene.add(G);
  T.mountains(G, { mode: 'night', seed: 6, radius: 260 }); const gr = T.toonGround(G, { mode: 'night', seed: 5, flatRadius: 120 }); gr.material = gr.material.clone(); gr.material.color.set(0x5a4c78); T.village(G, { inner: 34, outer: 96, count: far, mode: 'night', kind: 'house', lit: 0.5, seed: 7, spacing: 9.5, avoid: (x, z) => Math.abs(x) < 14 && z < -40 }); const ks = T.castle(G, { z: -74, mode: 'night', seed: 7 });
  // the square itself
  const P = new T.Painter(60000), W = new T.Painter(4000), I = new THREE.Matrix4(); paveRing(P, { r1: SQ, size: 1.9, y: 0.06, h: 0.3, color: 0x54506e, seed: 8, band: (k, n) => (k % 6 === 5 ? 0x3a3652 : null), gap: 0.06, bevel: 0.06, spread: 0.16, wobble: 0.05 }); const base = new THREE.Mesh(new THREE.CircleGeometry(112, 64), new THREE.MeshStandardMaterial({ color: 0x2c2440, roughness: 0.95 })); base.rotation.x = -PI / 2; base.position.y = 0.01; base.receiveShadow = true; scene.add(base);
  // houses round the square in two rings; the way to the castle (-z) stays open
  const houses = []; for (const [n, R0, h0] of [[17, 47, 17], [22, 76, 25]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI + (r() - 0.5) * 0.14, R = R0 + r() * 7, x = Math.sin(a) * R, z = Math.cos(a) * R; if (Math.abs(x) < 11 && z < 0) continue; houses.push([x, z]); ruin(P, W, { x, z, ry: a + PI + (r() - 0.5) * 0.3, w: 9 + r() * 5, d: 8 + r() * 4, h: h0 * (0.5 + r() * 0.8), seed: i + n * 3, near: R0 < 60, lean: (r() - 0.5) * 0.10 }); }
  // blocks, slabs and beams that lie about
  P.at(I); for (let i = 0; i < rubble; i++) { const a = r() * 2 * PI, R = SQ - 6 + r() ** 1.5 * 34, s = 0.5 + r() * r() * 2.6, x = Math.sin(a) * R, z = Math.cos(a) * R; if (Math.abs(x) < 7 && z < 0) continue; P.box(s * (0.8 + r()), s * (0.6 + r() * 0.5), s * (0.8 + r()), [0x6e6480, 0x5a5270, 0x7e7088][i % 3], x, s * 0.25, z, { rx: (r() - 0.5) * 0.9, ry: r() * 6, rz: (r() - 0.5) * 0.9, b: 0.07 }); if (i % 6 === 0) P.box(0.4, 0.4, 5 + r() * 4, 0x4a3438, x * 1.05, 0.7, z * 1.05, { rx: (r() - 0.5) * 0.5, ry: r() * 6, b: 0.05 }); }
  for (const [x, z, h, seed] of [[-15, -30, 11, 2], [15, -30, 7.5, 3], [-31, -12, 6, 4], [31, -9, 10, 5], [-29, 16, 8, 6], [30, 17, 5, 7]]) T.stonePillar(P, { x, z, h, w: 2.5, broken: true, color: 0x7e7296, dark: 0x4e4666, seed }); P.build(scene); const wm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1.25, vertexColors: false }); wm.onBeforeCompile = () => {}; { const g = W.geometry(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.35, 1.3) })); scene.add(m); } wm.dispose();
  const mist = T.groundMist(scene, { mode: 'night', layers: 3, radius: 150, y: 0.7, gap: 1.3, opacity: 0.13, color: 0x8a5ad8 }); void mist; const fires = [[-25, -33, 2.2], [27, -32, 1.7], [-39, 9, 2.4], [40, 6, 2.0], [22, 38, 1.6]].map(([x, z, s], i) => T.toonFire(scene, { x, z, scale: s, seed: i + 2 }));
  const air = X.createRocks(scene, 34, { color: 0xff2440, seed: 9 }), dust = X.createSnow(scene, { n: 420, box: [70, 30, 70], color: 0xff5a50, gold: 0.25, size: 0.17, speed: 1.4, up: true, seed: 12 }), cs = contactShadows(scene, shadows, { opacity: 0.46 }); for (let i = 0; i < shadows; i++) cs.set(i, 0, -999, 0.01);
  const glow = new THREE.PointLight(0xff2a40, 0, 240, 1.1); glow.position.set(-10, 46, -80); scene.add(glow); void ks; void houses;
  return { post, L: Li, sky: sk, moon: mn, cs, air, dust, fires, groundAt: () => 0.10, slot: (i) => i,
    update(t, { look = 'doom', look2 = 'zero', k = 0, L: lo = {}, sky: so = {}, moon: mo = {}, air: ai = 1, dust: du = 1, dustC = null, at = [0, 0], px = stage.height } = {}) { T.tick(t); Li.set(look, look2, k, lo); sk.set(t, { red: 1, star: 0.6, ...so }); mn.set(t, { lit: 1, k: 1, dir: moon, size: 0.19, red: 1, ...mo }); air.set(t, V(0, 15, -12), 30, { k: ai, min: 0.2, y0: -0.2 }); dust.set(t, V(at[0], 6, at[1]), du, px); glow.intensity = 220 * (mo.k ?? 1) * (lo.dim ?? 1); void dustC; } };
}

// ---------- the cast ----------
export function demonActor(ctx, W, kind, { scale = 1, slot = 1, shadow = 3.8 } = {}) { const K = D.createDemon(kind, { scale }); ctx.scene.add(K.root); K.put = (t, x, z, ry, pose, { y = null, rx = 0, rz = 0, idle: id = 0.5, ph = 0, ...o } = {}) => { const gy = W?.groundAt?.(x, z) ?? 0; K.root.visible = true; K.root.rotation.set(rx, ry, rz, 'YXZ'); K.root.position.set(x, y ?? gy, z); K.setPose(id ? addPose(pose, idle(t + ph, id)) : pose); K.update(t + ph, o); W?.cs?.set(slot, x, z, shadow * scale * (kind === 'brute' ? 1.3 : 1), Math.max(0, (y ?? gy) - gy), gy + 0.05); }; K.hide = () => { K.root.visible = false; W?.cs?.set(slot, 0, -999, 0.01); }; return K; }
export const KS = 1.72;                                                          // the king is 1.72 x as tall as Ohm
export const kingActor = (ctx, W, o = {}) => { const K = demonActor(ctx, W, 'king', { scale: KS, slot: 1, ...o }), A = D.createAura(ctx.scene), R = D.createRibbons(ctx.scene, { n: 4 }); K.aura = (t, k = 1, { w = 17, h = 19 } = {}) => { const p = K.root.position; A.set(t, p, { w, h, k: K.root.visible ? k : 0, off: 2.2 }); R.set(t, p.clone().add(V(0, 1, 0)), { r: 4.6, h: 9.5, k: K.root.visible ? k : 0, w: 0.17 }); }; return K; };
// the ten: two of every rank. slots 2 - 11
export const TEN = [...D.RANKS, ...D.RANKS];
export const theTen = (ctx, W) => TEN.map((k, i) => { const d = demonActor(ctx, W, k, { scale: [1.04, 1.1, 1.16, 1.12, 1.2][i % 5] * (i > 4 ? 0.97 : 1), slot: 2 + i }); d.i = i; return d; });

// ---------- poses ----------
export const POCKETS = { shoulderL: [0.10, 0, 0.13], shoulderR: [0.10, 0, -0.13], elbowL: [-0.42, -0.35, 0], elbowR: [-0.42, 0.35, 0], hipL: [0, 0, 0.06], hipR: [0, 0, -0.06], head: [-0.03, 0, 0] };            // both hands in the pockets of the coat
export const PALM = { ...POCKETS, shoulderR: [-1.52, 0, -0.10], elbowR: [-0.10, 0, 0], openR: [1, 0.3, 0] };
export const PALMUP = { ...POCKETS, shoulderR: [-0.95, 0, -0.16], elbowR: [-1.05, 0, 0], openR: [0.5, 0.3, 0] };
export const SNAP = { ...POCKETS, shoulderR: [-2.05, 0, -0.10], elbowR: [-0.62, 0, 0], pointR: [1, 0.4, 0], head: [-0.04, -0.05, 0] };
export const LOOM = { shoulderL: [-0.12, 0, 0.22], shoulderR: [-0.12, 0, -0.22], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [0, 0, 0.10], hipR: [0, 0, -0.10], torso: [0.05, 0, 0], head: [0.16, 0, 0] };
export const RAISE = { ...LOOM, shoulderR: [-2.7, 0, -0.35], elbowR: [-0.25, 0, 0], head: [0.05, 0, 0] };
export const PUNCH = { torso: [0.16, 0.34, 0], head: [0.02, -0.30, 0], shoulderR: [-1.62, 0, 0.05], elbowR: [-0.04, 0, 0], shoulderL: [0.55, 0, 0.30], elbowL: [-1.5, 0, 0], hipL: [-0.75, 0, 0.08], kneeL: [0.85, 0, 0], hipR: [0.50, 0, -0.10], kneeR: [0.35, 0, 0], footR: [0.35, 0, 0], hipsY: -0.30 };
export const WIND = { torso: [0.05, -0.50, 0], head: [0.05, 0.42, 0], shoulderR: [0.75, 0, -0.65], elbowR: [-1.75, 0, 0], shoulderL: [-1.0, 0, 0.25], elbowL: [-0.7, 0, 0] };
export const KNEEL = { hipL: [-1.5, 0, 0.1], kneeL: [1.55, 0, 0], hipR: [0.1, 0, -0.1], kneeR: [1.5, 0, 0], footR: [0.4, 0, 0], hipsY: -1.25, torso: [0.34, 0, 0], head: [0.15, 0, 0], shoulderR: [-0.75, 0, -0.12], elbowR: [-0.25, 0, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.9, 0, 0] };
// five ways to hang in the air in the middle of an attack (S7)
export const ATTACK = [
  { ...PUNCH, hipsY: 0 }, { torso: [0.25, 0, 0], shoulderR: [-2.9, 0, -0.1], shoulderL: [-2.9, 0, 0.1], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], hipL: [-0.9, 0, 0.1], kneeL: [1.2, 0, 0], hipR: [0.3, 0, -0.1], kneeR: [0.9, 0, 0], head: [-0.2, 0, 0] },
  { torso: [0.35, -0.3, 0], shoulderL: [-1.7, 0, 0.15], elbowL: [-0.05, 0, 0], shoulderR: [-1.0, 0, -0.5], elbowR: [-1.4, 0, 0], hipL: [0.5, 0, 0], kneeL: [0.6, 0, 0], hipR: [-0.6, 0, 0], kneeR: [1.1, 0, 0], head: [-0.25, 0.2, 0] },
  { torso: [-0.1, 0, 0], shoulderR: [-1.7, 0, -0.05], elbowR: [-0.1, 0, 0], shoulderL: [-0.5, 0, 0.9], elbowL: [-0.5, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.7, 0, 0], hipR: [0.2, 0, -0.1], kneeR: [0.5, 0, 0] },
  { torso: [-0.25, 0.2, 0], hipR: [-1.55, 0, 0], kneeR: [0.05, 0, 0], hipL: [0.4, 0, 0], kneeL: [0.9, 0, 0], shoulderL: [-0.6, 0, 0.9], shoulderR: [0.4, 0, -0.7], elbowL: [-1.2, 0, 0], elbowR: [-0.9, 0, 0], head: [0.1, -0.2, 0] }];
