// Living shadows and people who fade away.
//   shade(ctx, puppet, opts)  a shadow with a life of its own: a hidden puppet is drawn as a flat silhouette, and that picture lies on any
//                             surface you describe with surf(u, v) -> point (the ground, up a wall, across the sky, into a lantern).
//   fader(root, opts)         makes a character fade: the whole body, or only what is near two points (finger tips first).
//   swarm(ctx, n)             hundreds of small shadows racing over the ground at once.
// All of it is a pure function of what is passed in, so frames can be drawn in any order.
import * as THREE from 'three';
import { clamp01 } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

const RED = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide }), GREEN = new THREE.MeshBasicMaterial({ color: 0x00ff00 }), BLACKRED = RED;
// two glowing eyes for a silhouette head. set(open, look x, look y, size)
export function eyes(head, { x = 0.3, y = 0.74, z = 0.79, r = 0.17 } = {}) {
  const g = new THREE.Group(); head.add(g); const E = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), GREEN); m.position.set(s * x, y, z); m.userData.eye = true; g.add(m); return m; });
  return { group: g, set(open = 1, lx = 0, ly = 0, size = 1, sad = 0) { g.visible = open > 0.03; E.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * x + lx * 0.12, y + ly * 0.12, z); m.scale.set(size, Math.max(0.04, open) * 1.35 * size, 1); m.rotation.z = -s * sad * 0.5; }); } };
}
// turn any character into a flat silhouette
export function flat(root) { root.traverse((o) => { if (!o.isMesh || o.userData.eye) return; if (!Array.isArray(o.material) && o.material.map && o.material.transparent) { o.visible = false; return; } o.material = Array.isArray(o.material) ? o.material.map(() => BLACKRED) : BLACKRED; o.castShadow = false; }); return root; }

export function shade(ctx, puppet, { w = 7.4, h = 8.2, res = 512, nu = 14, nv = 40, y0 = -0.25, order = 3 } = {}) {
  const { renderer } = ctx.stage, S = new THREE.Scene(); S.background = new THREE.Color(0, 0, 0); S.add(puppet);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h + y0, y0, 0.1, 80); cam.position.set(0, 0, 40); cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(Math.round(res * w / h), res, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, magFilter: THREE.LinearFilter, depthBuffer: true });
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, U = g.attributes.uv; g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { tM: { value: rt.texture }, k: { value: 0.86 }, col: { value: new THREE.Color(0.012, 0.012, 0.045) }, soft: { value: new THREE.Vector2(0.6, 2.6) }, eye: { value: new THREE.Color(3.2, 3.0, 2.4) }, eyeK: { value: 1 }, rim: { value: new THREE.Color(0, 0, 0) }, t: { value: 0 }, wob: { value: 0.0 }, cut: { value: 1.1 }, end: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tM; uniform float k, eyeK, t, wob, cut, end; uniform vec2 soft; uniform vec3 col, eye, rim; varying vec2 vU;
      void main(){ vec2 u = vU; u.x += wob * sin(u.y * 17.0 - t * 5.0) * u.y; u.y += wob * 0.6 * sin(u.x * 13.0 + t * 4.0);
        float l = mix(soft.x, soft.y, u.y), a = 0.0, n = 0.0; float px = exp2(l) / 512.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { float w = (i == 0 && j == 0) ? 2.0 : 1.0; a += w * textureLod(tM, u + vec2(float(i), float(j)) * px * 0.8, l).r; n += w; } a /= n;
        float e = texture2D(tM, u).g * eyeK, s = smoothstep(0.5 - 0.16 - 0.10 * l, 0.5 + 0.12 + 0.10 * l, a + e);
        float r = (textureLod(tM, u, l + 2.6).r) * (1.0 - s);
        if (vU.y > cut) discard; float f = 1.0 - end * vU.y;
        vec3 c = mix(col, eye, smoothstep(0.25, 0.75, e)); float A = max(s * k * f, smoothstep(0.25, 0.75, e)); c = mix(c, rim, clamp(r * 1.6, 0.0, 1.0) * step(0.001, rim.r + rim.g + rim.b)); A = max(A, clamp(r * 1.4, 0.0, 1.0) * step(0.001, rim.r + rim.g + rim.b));
        gl_FragColor = vec4(c, A); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; ctx.scene.add(mesh); const p = V();
  return { mesh, u: m.uniforms, w, h, puppet,
    // draw the puppet as it stands now, then lay it on the surface. surf(u, v, out): u -1..1 across, v 0..1 from the feet to the top; both in the puppet's own size when multiplied by w/2 and h
    set(surf, { t = 0, k = 0.86, show = true } = {}) { mesh.visible = show; if (!show) return; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(S, cam); renderer.setRenderTarget(old); m.uniforms.t.value = t; m.uniforms.k.value = k;
      for (let i = 0; i < P.count; i++) { surf(U.getX(i) * 2 - 1, U.getY(i), p); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } };
}
export const GY = (x) => (Math.abs(x) > 10.9 ? 0.6 : 0.11);
// a shadow lying on the ground: feet at (x, z), pointing along angle a (0 = +z), as long as len and as wide as wid; a wall at x = wall (or z = wallZ) bends it upwards
export function onGround(S, x, z, a, { s = 1, len = 1, wall = null, wallZ = null, gy = GY, lift = 0, warp = null } = {}) {
  const dx = Math.sin(a), dz = Math.cos(a), W = S.w / 2 * s, L = S.h * s * len;
  return (u, v, o) => { let px = x + dx * v * L - dz * u * W, pz = z + dz * v * L + dx * u * W, y = gy(px, pz) + lift; if (wall !== null && (wall > 0 ? px > wall : px < wall)) { y += Math.abs(px - wall); px = wall - Math.sign(wall) * 0.06; } if (wallZ !== null && pz < wallZ) { y += wallZ - pz; pz = wallZ + 0.07; } o.set(px, y, pz); if (warp) warp(u, v, o); };
}
// a shadow standing upright on a wall. at = point under its feet, right = direction of its own +x side
export const onWall = (S, at, right, { s = 1, tall = 1, warp = null } = {}) => (u, v, o) => { o.copy(at).addScaledVector(right, u * S.w / 2 * s); o.y += v * S.h * s * tall; if (warp) warp(u, v, o); };
// pull a surface into one point (the open lantern): k 0..1, the top goes first, everything twists on the way
export const suckInto = (k, to, { twist = 5, spread = 0.75, mid = null, first = 1 } = {}) => (u, v, o) => { if (k <= 0) return; const q = clamp01(k * (1 + spread) - spread * (first ? 1 - v : v)), e = q * q * (3 - 2 * q), a = twist * e, r = o.clone().sub(to).multiplyScalar(1 - e), c = Math.cos(a), s = Math.sin(a), up = mid ? Math.sin(PI * e) : 0; o.set(to.x + r.x * c - r.y * s, to.y + r.y * c + r.x * s, to.z + r.z); if (mid) o.addScaledVector(mid, up); };

// ---------- fading ----------
// Every mesh gets its own material, so a hand can be see-through while the body behind it stays solid; arms are drawn after the body.
export function fader(root, { joints = null, clone = false, rim = [0.75, 0.95, 1.35], order = 8 } = {}) {
  const u = { fA: { value: 1 }, fT1: { value: new THREE.Vector4(0, 0, 0, 0) }, fT2: { value: new THREE.Vector4(0, 0, 0, 0) }, fRim: { value: new THREE.Color(...rim) }, fRk: { value: 1 } }, depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }), list = [], c = V();
  const none = { value: new THREE.Vector4(0, 0, 0, 0) }, patch = (m0, arm = true) => { const m = m0.clone(), was = m0.onBeforeCompile, key = clone ? 'ohm' : m0.customProgramCacheKey?.() ?? '';
    m.onBeforeCompile = (sh, r) => { was?.call(m0, sh, r); Object.assign(sh.uniforms, u, arm ? {} : { fT1: none, fT2: none });
      sh.vertexShader = 'varying vec3 vFW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float fA, fRk; uniform vec4 fT1, fT2; uniform vec3 fRim; varying vec3 vFW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float a = fA; if (fT1.w > 0.0) a *= smoothstep(fT1.w * 0.22, fT1.w, distance(vFW, fT1.xyz)); if (fT2.w > 0.0) a *= smoothstep(fT2.w * 0.22, fT2.w, distance(vFW, fT2.xyz));
        float f = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); outgoingLight += fRim * f * (1.0 - a) * fRk; diffuseColor.a *= max(1.0 - pow(1.0 - a, 1.9), (0.05 + f * 0.6) * (1.0 - a) * fRk); }\n #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => key + '|fade'; return m; };
  root.traverse((o) => { if (o.isMesh && !o.userData.noFade) list.push(o); });
  const L = list.map((o) => { const face = !Array.isArray(o.material) && !!(o.material.map && o.material.transparent); let arm = 0; for (let p = o; p && p !== root; p = p.parent) if (joints && (p === joints.shoulderL || p === joints.shoulderR)) arm = 1; const tip = !!arm || !joints; o.material = Array.isArray(o.material) ? o.material.map((m) => patch(m, tip)) : patch(o.material, tip); let d = null; if (!face) { d = new THREE.Mesh(o.geometry, depth); d.visible = false; o.add(d); } o.geometry.computeBoundingSphere(); return { o, d, face, arm, tip, ro: o.renderOrder, mats: Array.isArray(o.material) ? o.material : [o.material], r: o.geometry.boundingSphere, on: false }; });
  return { u, list,
    // a = how solid the whole body is; tips = [[point, radius], ...] fades what is near a point (radius 0 = nothing); glow = strength of the pale edge
    set(a = 1, tips = [], glow = 1) { u.fA.value = a; u.fRk.value = glow; [u.fT1, u.fT2].forEach((q, i) => (tips[i] ? q.value.set(tips[i][0].x, tips[i][0].y, tips[i][0].z, tips[i][1]) : q.value.set(0, 0, 0, 0))); root.updateMatrixWorld(true); root.visible = a > 0.004 || glow * (1 - a) > 0.02;
      for (const q of L) { let on = a < 0.995; if (!on && q.tip) for (const t of tips) if (t[1] > 0.01 && c.copy(q.r.center).applyMatrix4(q.o.matrixWorld).distanceTo(t[0]) < t[1] + q.r.radius * q.o.matrixWorld.getMaxScaleOnAxis()) on = true; if (on !== q.on) { q.on = on; if (!q.face) for (const m of q.mats) { m.transparent = on; m.needsUpdate = true; } if (q.d) q.d.visible = on; } const b = order + q.arm * 3; q.o.renderOrder = on ? b + (q.face ? 2 : 1) : q.ro; if (q.d) q.d.renderOrder = b; } } };
}
// small glowing cubes that come off something that fades. from(i) -> point where cube i starts
export function bits(scene, n = 60, { color = [0.45, 1.15, 2.0], size = 0.13, seed = 4, life = 1.5, rise = 2.2, spread = 1 } = {}) {
  const r = rng(seed), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), transparent: true, toneMapped: false }), n), L = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); m.frustumCulled = false; m.renderOrder = 12; scene.add(m);
  return { mesh: m, set(t, from, k = 1, wind = [0, 0, 0], sz = 1) { m.visible = k > 0.01; if (!m.visible) return; L.forEach(([a, b, c, d, f], i) => { const T = life * (0.6 + 0.8 * a), u = ((t / T + b) % 1 + 1) % 1, cyc = Math.floor(t / T + b), p = from(i, (c * 7.31 + cyc * 0.377) % 1, (d * 5.17 + cyc * 0.713) % 1, (f * 3.3 + cyc * 0.531) % 1), s = size * sz * (0.4 + d) * Math.sin(PI * Math.pow(u, 0.6)) * (i / n < k ? 1 : 0); q.setFromEuler(e.set(u * 5 * a, u * 6 * b + c * 6, 0)); m.setMatrixAt(i, M.compose(V(p.x + Math.sin(u * 5 + a * 9) * 0.25 * spread + wind[0] * u, p.y + rise * u * (0.5 + c), p.z + Math.cos(u * 4 + b * 9) * 0.25 * spread + wind[2] * u), q, V(s, s, s))); }); m.instanceMatrix.needsUpdate = true; } };
}

// ---------- hundreds of shadows ----------
// each one is a running silhouette lying flat; set(fn): fn(i) -> { x, z, a, s, k, y } or null
export function swarm(ctx, puppet, n = 140, { w = 7.4, h = 8.2, res = 256, order = 3 } = {}) {
  const { renderer } = ctx.stage, S = new THREE.Scene(); S.background = new THREE.Color(0, 0, 0); S.add(puppet); const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h - 0.25, -0.25, 0.1, 80); cam.position.z = 40; cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(Math.round(res * w / h), res, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }), g = new THREE.PlaneGeometry(1, 1, 1, 6); g.translate(0, 0.5, 0); const K = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aK', K);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { tM: { value: rt.texture }, k: { value: 0.8 } }, vertexShader: 'attribute vec3 aK; varying vec2 vU; varying vec3 vK; void main(){ vU = uv; vK = aK; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D tM; uniform float k; varying vec2 vU; varying vec3 vK; void main(){ vec2 u = vU; u.x += vK.y * sin(u.y * 9.0 + vK.z) * 0.12; vec4 c = texture2D(tM, u); float a = smoothstep(0.2, 0.6, c.r + c.g) * vK.x * k * (1.0 - vK.y * u.y * 0.7); gl_FragColor = vec4(mix(vec3(0.012, 0.012, 0.045), vec3(2.6, 2.4, 2.0), smoothstep(0.4, 0.7, c.g) * step(fract(vK.z + 0.1), 0.35)), a); }' });
  const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.renderOrder = order; ctx.scene.add(mesh); const M = new THREE.Matrix4(), A = V(), B = V(), C = V();
  return { mesh, set(fn, show = true) { mesh.visible = show; if (!show) return; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(S, cam); renderer.setRenderTarget(old);
      for (let i = 0; i < n; i++) { const o = fn(i); if (!o) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); K.setXYZ(i, 0, 0, 0); continue; } const s = o.s ?? 1, L = h * s * (o.len ?? 1), up = o.up ?? 0; B.set(Math.sin(o.a) * Math.cos(up), Math.sin(up), Math.cos(o.a) * Math.cos(up)); A.set(-Math.cos(o.a), 0, Math.sin(o.a)); C.crossVectors(A, B); M.makeBasis(A.multiplyScalar(w * s), B.multiplyScalar(L), C); M.setPosition(o.x, o.y ?? GY(o.x) + 0.02 + i * 0.0004, o.z); mesh.setMatrixAt(i, M); K.setXYZ(i, o.k ?? 1, o.wob ?? 0, i + (o.eyes === false ? 0.5 : 0)); } mesh.instanceMatrix.needsUpdate = true; K.needsUpdate = true; } };
}
