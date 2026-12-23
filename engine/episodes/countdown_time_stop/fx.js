// Small effects and helpers shared by the scenes of this episode.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from '../../lib/toonworld.js';
import { isBlinking, clamp01 } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';
import { watchFace } from './cast.js';
const PI = Math.PI;

// Ohm + his watch in a scene. place() puts him somewhere with a pose, a face and a contact shadow.
export function ohmActor(ctx, W = null, { watch = true } = {}) {
  const ohm = ctx.createOhm({ watch }), wf = watch ? watchFace(ohm) : null; ctx.scene.add(ohm.root); const y0 = wf ? wf.group.position.y : 0; const v = new THREE.Vector3(), n = new THREE.Vector3();
  return { ...ohm, ohm, watch: wf, slide(d) { wf.group.position.y = y0 - d; }, place(t, x, z, ry, pose, expr = 'neutral', { y = 0, blink = true, shadow = 3.7 } = {}) { ohm.root.position.set(x, y, z); ohm.root.rotation.set(0, ry, 0); ohm.setPose(pose); ohm.setExpression(expr, blink && isBlinking(t)); if (W) W.cs.set(W.first + 1, x, z, shadow, y); },
    watchAt() { ohm.root.updateMatrixWorld(true); return { p: wf.worldPos(v).clone(), n: n.set(0, 0, 1).transformDirection(wf.face.matrixWorld).clone() }; }, headAt(dy = 0.6, dz = 0) { ohm.root.updateMatrixWorld(true); return new THREE.Vector3(0, dy, dz).applyMatrix4(ohm.joints.head.matrixWorld); } };
}
// arm angles: LIFT = wrist up in front of the chest with the dial to the camera, FWD = left arm held out, EAR = watch at the ear
export const ARM = { show: { shoulderL: [-1.7, -0.4, -0.9], elbowL: [-0.05, 0, 0] }, tilt: { shoulderL: [-1.7, -0.9, -0.9], elbowL: [-0.4, 0, 0] }, fwd: { shoulderL: [-1.15, 0, 0.06], elbowL: [-0.42, 0, 0] }, ear: { shoulderL: [-2.15, 0.25, 0.42], elbowL: [-1.75, 0, 0] },
  chest: { shoulderL: [-1.58, 0, -0.34], elbowL: [-0.07, 0, -0.92] }, reach: { shoulderR: [-1.49, 0, 0.65], elbowR: [-0.06, 0, 0] }, holdTag: { shoulderR: [-0.8, 0.54, -0.02], elbowR: [-1.38, 0, 0.02] } };

// chunky block digits for the countdown
export function blockDigits(scene, { color = 0xffc23a, edge = 0xe0421e } = {}) {
  const P = { 3: [[0, 6, 9, 3], [0.5, 0, 8, 3], [0, -6, 9, 3], [3, 0, 3, 15]], 2: [[0, 6, 9, 3], [0, 0, 9, 3], [0, -6, 9, 3], [3, 3, 3, 9], [-3, -3, 3, 9]], 1: [[0.4, 0, 3.2, 15], [-1.8, 5, 2.6, 2.6], [0.4, -6, 8, 3]] }, out = {};
  for (const [n, l] of Object.entries(P)) { const g = new THREE.Group(), mk = (gr, d, z, m) => { const o = new THREE.Mesh(mergeGeometries(l.map(([x, y, w, h]) => new RoundedBoxGeometry(w + gr, h + gr, d, 2, 0.45).translate(x, y, z).toNonIndexed())), m); g.add(o); return o; };
    const front = mk(0, 3, 0.9, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.4 })); mk(1.1, 2.6, -0.5, new THREE.MeshStandardMaterial({ color: edge, emissive: edge, emissiveIntensity: 0.4, roughness: 0.6 })); front.castShadow = false; const s = T.glowSprite(g, { color: 0xffa030, size: 44, intensity: 0.4, position: [0, 0, -3] }); g.visible = false; scene.add(g); out[n] = { group: g, glow: s }; }
  return { digits: out, place(x, y, z, s = 1) { for (const d of Object.values(out)) { d.group.position.set(x, y, z); d.base = s; } }, update(t, times) { for (const [n, t0, t1] of times) { const d = out[n], on = t >= t0 && t < t1; d.group.visible = on; if (!on) continue; const a = clamp01((t - t0) / 0.2), b = clamp01((t - t1 + 0.12) / 0.12), k = (1 + 2.7 * Math.pow(a - 1, 3) + 1.7 * Math.pow(a - 1, 2)) * (1 - b); d.group.scale.setScalar(Math.max(0.001, d.base * k * (1 + (t - t0) * 0.06))); d.group.rotation.set(-0.12, Math.sin((t - t0) * 3) * 0.12 - 0.05, 0.03); d.glow.material.opacity = 0.75 * (1 - b); } } };
}
// blocks and chips thrown up from the ground. hits: [[time, x, z, amount], ...]
export function debris(scene, hits, { count = 22, seed = 3, color = 0x8a86a6 } = {}) {
  const r = rng(seed), N = hits.length * count, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), T.mat(color, { rough: 0.9 }), N), L = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0); m.frustumCulled = false; m.castShadow = true; scene.add(m);
  hits.forEach(([t, x, z, k = 1]) => { for (let i = 0; i < count; i++) { const a = r() * 6.28, sp = (4 + r() * 10) * k; L.push([t, x + Math.cos(a) * r() * 2, z + Math.sin(a) * r() * 2, Math.cos(a) * sp, (12 + r() * 16) * k, Math.sin(a) * sp, 0.25 + r() * r() * 1.1, r() * 9, r() * 9]); } });
  return { mesh: m, update(t) { L.forEach(([t0, x, z, vx, vy, vz, sz, w1, w2], i) => { const u = t - t0; if (u < 0 || u > 3) return m.setMatrixAt(i, zero); const y = Math.max(sz * 0.4, vy * u - 24 * u * u), land = vy / 24, uu = Math.min(u, land); q.setFromEuler(e.set(w1 * uu, w2 * uu, 0)); m.setMatrixAt(i, M.compose(p.set(x + vx * uu, y, z + vz * uu), q, s.set(sz, sz * 0.7, sz * 1.2))); }); m.instanceMatrix.needsUpdate = true; } };
}
// sparks / motes flying from one point: pure function of the time since start
export function sparkBurst(scene, { count = 60, color = 0x6ac8ff, size = 0.5, speed = 9, life = 1.2, gravity = 4, seed = 5, intensity = 3, up = 0.3 } = {}) {
  const r = rng(seed), g = new THREE.BufferGeometry(), d = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const y = r() * 2 - 1, a = r() * 6.28, h = Math.sqrt(1 - y * y), k = 0.35 + r() * 0.65; d.set([Math.cos(a) * h * k, (y + up) * k, Math.sin(a) * h * k, r()], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('aD', new THREE.BufferAttribute(d, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: -1 }, c: { value: new THREE.Color(color).multiplyScalar(intensity) }, p: { value: new THREE.Vector3(speed, life, gravity) }, s: { value: size }, px: { value: 1920 } }, vertexShader: 'attribute vec4 aD; uniform float t, s, px; uniform vec3 p; varying float vA; void main(){ float L = p.y * (0.5 + 0.5 * aD.w), f = t / L; vA = t < 0.0 || f > 1.0 ? 0.0 : (1.0 - f) * smoothstep(0.0, 0.05, t); vec3 q = aD.xyz * p.x * (1.0 - exp(-2.4 * t)) / 2.4; q.y -= 0.5 * p.z * t * t; vec4 v = modelViewMatrix * vec4(q, 1.0); gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(px * s * (0.4 + aD.w * 0.6) * (0.4 + 0.6 * vA) / -v.z, 1.0, px * 0.05); }', fragmentShader: 'uniform vec3 c; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float g = pow(1.0 - d, 2.0); gl_FragColor = vec4((c * g + vec3(1.6) * pow(1.0 - d, 7.0)) * vA, 1.0); }' }), pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7; scene.add(pts);
  return { points: pts, set(tau, pos, px = 1920) { m.uniforms.t.value = tau; m.uniforms.px.value = px; if (pos) pts.position.copy(pos); pts.visible = tau >= 0 && tau < life; } };
}
export const HOP = (t, t0, h, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : 4 * h * u * (1 - u); };
export const wob = (t, f = 1, p = 0) => Math.sin(t * f * 2 * PI + p);
// a street lamp that is knocked over at time `hit` (dir = which way it falls along x)
export function fallingPost(scene, x, z, hit, dir = 1) {
  const g = new THREE.Group(), iron = T.mat(0x2b2a38, { rough: 0.5 }), add = (geo, m, y, xx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(xx, y, 0); o.castShadow = true; g.add(o); return o; }; g.position.set(x, 0, z); scene.add(g);
  add(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 8), iron, 0.45); add(new THREE.CylinderGeometry(0.2, 0.3, 8.6, 8), iron, 4.6); add(new THREE.BoxGeometry(3.2, 0.22, 0.22), iron, 8.5); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.62, 0.42, 1.2, 6), T.mat(0x9fb4d8, { rough: 0.2, emissive: 0x3a4a78, ei: 0.5 }), 7.7, s * 1.5); add(new THREE.ConeGeometry(0.8, 0.6, 6), iron, 8.6, s * 1.5); }
  return { group: g, update(t, on = true) { g.visible = on; const u = Math.max(0, t - hit), a = Math.min(1.5, 1.6 * u * u * 3.4 + u * 0.8); g.rotation.set(0.25 * Math.min(1, u * 3), 0, -dir * (a - (a >= 1.5 ? 0.1 * Math.exp(-(u - 0.45) * 7) * Math.abs(Math.sin((u - 0.45) * 16)) : 0))); } };
}
// ice that creeps over Ohm's left forearm and hand (a passing effect: his clothes themselves never change)
export function iceArm(ohm, { seed = 4 } = {}) {
  const r = rng(seed), g = new THREE.Group(); ohm.joints.elbowL.add(g); const m = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.12, metalness: 0.05, emissive: 0x3a90e0, emissiveIntensity: 0.55, transparent: true, opacity: 0.86, flatShading: true }), L = [], up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  for (let i = 0; i < 46; i++) { const y = 0.1 - 1.5 * Math.pow(i / 46, 0.9) - 0.0, a = r() * 6.28, k = 0.5 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), c = new THREE.Mesh(new THREE.ConeGeometry(0.1 + r() * 0.12, 0.3 + r() * 0.55, 5), m); d.set(Math.cos(a), (r() - 0.5) * 0.9, Math.sin(a)).normalize(); if (Math.cos(a) > 0.55 && y < -0.35 && y > -0.85) continue; c.position.set(Math.cos(a) * k * 0.98, y, Math.sin(a) * k * 0.98); c.quaternion.setFromUnitVectors(up, d); c.castShadow = true; g.add(c); L.push([c, 1 - (0.1 - y) / 1.6 * 1.0 + r() * 0.12]); }
  return { group: g, set(k) { g.visible = k > 0.01; for (const [c, th] of L) { const q = clamp01((k * 1.25 - (1 - th)) * 4); c.scale.setScalar(Math.max(0.001, q)); } } };
}
