// Helpers shared by the scenes of this episode: camera, value tracks, lighting, Ohm / Santa / fawn actors, holding things.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { clamp01, isBlinking, walk, addPose, blendPose, idle, POSES } from '../../lib/actions.js';
import { contactShadows } from '../../lib/townsfolk.js';
import { createPost } from './post.js';
import { snowLight } from '../../lib/snow.js';
import { createSanta, createFawn } from '../../lib/christmas_cast.js';
import { createBell, createGift } from '../../lib/christmas.js';
import { reach, OHM_ARM } from '../../lib/ik.js';
import { rng } from '../../lib/stage.js';
export { clamp01, walk, addPose, blendPose, idle, POSES, reach, T, THREE };
export const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const lin = (t, a, b) => clamp01((t - a) / (b - a));

// ---------- camera: keys [[t, { p, l, f, r }, ease?], ...] with a little hand-held life on top ----------
export function rig(camera, keys, t, { ease = (x) => x * x * (3 - 2 * x), shake = 0, near = 0.3, life = 1 } = {}) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : (b[2] || ease)(clamp01((t - a[0]) / (b[0] - a[0] || 1))), A = a[1], B = b[1], mix = (x, y) => x + (y - x) * k;
  const n = (s, f) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4, d = Math.hypot(A.p[0] - A.l[0], A.p[1] - A.l[1], A.p[2] - A.l[2]) * 0.0022 * life;
  camera.position.set(mix(A.p[0], B.p[0]) + n(1, 0.9) * d + n(5, 31) * shake, mix(A.p[1], B.p[1]) + n(2, 1.1) * d + n(6, 37) * shake, mix(A.p[2], B.p[2]) + n(8, 27) * shake * 0.5); camera.fov = mix(A.f ?? 35, B.f ?? 35); camera.near = near; camera.updateProjectionMatrix();
  camera.lookAt(mix(A.l[0], B.l[0]) + n(3, 0.8) * d, mix(A.l[1], B.l[1]) + n(4, 1.0) * d, mix(A.l[2], B.l[2])); camera.rotateZ(mix(A.r ?? 0, B.r ?? 0) + n(7, 0.7) * 0.0022 * life + n(9, 29) * shake * 0.03); camera.updateMatrixWorld(true);
}
export const E = { lin: (x) => x, in: (x) => x * x * x, in2: (x) => x * x, out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => x * x * (3 - 2 * x), back: (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2) };
export function num(tr, t, e = E.io) { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) { const k = (f || e)(clamp01((t - a) / (b - a || 1))); return Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * k) : va + (vb - va) * k; } } return tr[tr.length - 1][1]; }
export const pick = (tr, t) => { let v = tr[0][1]; for (const [a, x] of tr) if (t >= a) v = x; return v; };
export const poses = (tr, t, e = E.io) => { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) return blendPose(va, vb, (f || e)(clamp01((t - a) / (b - a || 1)))); } return tr[tr.length - 1][1]; };
export const steps = (d, { run = false, amount = 1, stride = run ? 9 : 5.1 } = {}) => walk(d / stride, { speed: 1, run, amount });
export const HOP = (t, t0, h, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : 4 * h * u * (1 - u); };
export const wob = (t, f = 1, p = 0) => Math.sin(t * f * 2 * PI + p);
export const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export const decay = (t, t0, k = 5) => t < t0 ? 0 : Math.exp(-(t - t0) * k);

// ---------- light ----------
// mode: night (blue moonlight), storm (flat grey-blue), dawn (pink-gold morning). half = size of the shadow area around the focus point.
export function light(ctx, mode = 'night', { half = 26 } = {}) {
  const { stage, lights, scene } = ctx, L = { night: { hemi: [0x9aa8f0, 0x40486e, 1.15], key: [0xdfe6ff, 2.1, [-13, 24, 15]], rim: [0x8f8cff, 1.9, [12, 12, -18]], fill: [0x7f86c0, 0.5], fog: [0x2b3066, 0.0021], snow: [0.38, 0.46, 0.78] },
    storm: { hemi: [0x9fb0e0, 0x505a84, 1.3], key: [0xc8d4ff, 1.3, [-12, 26, 10]], rim: [0x9fb4ff, 1.5, [10, 10, -16]], fill: [0x7f8ac0, 0.5], fog: [0x5b689c, 0.012], snow: [0.46, 0.54, 0.82] },
    dawn: { hemi: [0xffd8d0, 0x8a86b8, 1.25], key: [0xffc890, 3.0, [16, 13, -13]], rim: [0xffb0a0, 1.2, [-12, 10, -14]], fill: [0xc0b4e8, 0.9], fog: [0xf0b8a8, 0.0022], snow: [0.62, 0.56, 0.68] },
    room: { hemi: [0xffcfa0, 0x5a3a2c, 0.85], key: [0xffd8a8, 1.5, [8, 16, 12]], rim: [0x9ab0ff, 0.9, [6, 9, -14]], fill: [0xc08a60, 0.5], fog: [0x3a2018, 0.0001], snow: [0.5, 0.56, 0.8] } }[mode];
  T.toonLighting(stage, lights, 'night'); lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2]; for (const k of ['key', 'rim']) { lights[k].color.set(L[k][0]); lights[k].intensity = L[k][1]; lights[k].position.set(...L[k][2]); } lights.fill.color.set(L.fill[0]); lights.fill.intensity = L.fill[1]; scene.fog = new THREE.FogExp2(L.fog[0], L.fog[1]); snowLight(...L.snow);
  const key = lights.key, dir = V(...L.key[2]).normalize(), c = key.shadow.camera; Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 170 }); c.updateProjectionMatrix(); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; if (!key.target.parent) scene.add(key.target);
  return { L, dir, focus(x, y, z, h = half) { const px = h * 2 / 2048; x = Math.round(x / px) * px; z = Math.round(z / px) * px; key.target.position.set(x, y, z); key.position.set(x + dir.x * 80, y + dir.y * 80, z + dir.z * 80); if (c.right !== h) { Object.assign(c, { left: -h, right: h, top: h, bottom: -h }); c.updateProjectionMatrix(); } key.target.updateMatrixWorld(); } };
}
// soft warm light that keeps a face readable in close-ups; replaces the light inside the bell when the bell does not glow
export function faceLight(scene, { color = 0xffe2c8 } = {}) { const l = new THREE.PointLight(color, 0, 40, 1.2); scene.add(l); return { light: l, set(p, k) { if (p) l.position.copy(p); l.intensity = k; } }; }
export function look(ctx, { exposure = 1.12, tint = [0.99, 0.98, 1.05], bloom = 0.5, contrast = 1.14, sat = 1.16, vig = 0.4 } = {}) { const post = createPost(ctx.stage, { bloom }); post.u.exposure.value = exposure; post.u.tint.value.set(...tint); post.u.contrast.value = contrast; post.u.sat.value = sat; post.u.vig.value = vig; return post; }

// ---------- actors ----------
const tmp = V(0, 0, 0), HAND = V(0, -1.12, 0);
export function actor(base, scene, shadows = null, slot = 0, { size = 3.8, arm = base.arm || OHM_ARM } = {}) {
  scene.add(base.root); const J = base.joints;
  return { ...base, place(t, x, z, ry, pose, expr, { y = 0, rx = 0, rz = 0, blink = true, shadow = size, order = 'YXZ' } = {}) { base.root.position.set(x, y, z); base.root.rotation.set(rx, ry, rz, order); base.setPose(pose); if (expr) base.setExpression(expr, blink && isBlinking(t)); base.root.updateMatrixWorld(true); shadows?.set(slot, x, z, shadow, y); return base; },
    hand(side) { J['elbow' + side].updateWorldMatrix(true, false); return V(0, -arm.lower, 0).applyMatrix4(J['elbow' + side].matrixWorld); }, reach(side, p, o = {}) { reach(J, side, p, { arm, ...o }); }, at(joint, x = 0, y = 0, z = 0) { J[joint].updateWorldMatrix(true, false); return V(x, y, z).applyMatrix4(J[joint].matrixWorld); }, dir(joint, x, y, z) { J[joint].updateWorldMatrix(true, false); return V(x, y, z).transformDirection(J[joint].matrixWorld); } };
}
export const ohmActor = (ctx, shadows, slot = 0) => actor(ctx.createOhm({ watch: false }), ctx.scene, shadows, slot);
export const santaActor = (ctx, shadows, slot = 1) => actor(createSanta(), ctx.scene, shadows, slot, { size: 4.6 });
export const shadowsFor = (scene, n = 4, y = 0.32) => contactShadows(scene, n, { y, color: 0x0a1030, opacity: 0.5 });

// The gift held in front of the chest with both hands. d = distance from the chest, up = height of the box bottom above the hips.
export function holdGift(A, gift, { up = 0.28, d = 1.42, tilt = 0.05, k = 1, hands = [1, 1] } = {}) {
  const J = A.joints; J.torso.updateWorldMatrix(true, false); const p = V(0, up, d).applyMatrix4(J.torso.matrixWorld), q = new THREE.Quaternion(); J.torso.getWorldQuaternion(q); gift.root.position.copy(p); gift.root.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0))); gift.root.updateMatrixWorld(true);
  const s = gift.size / 2 + 0.33; ['L', 'R'].forEach((side, i) => { if (!hands[i]) return; const m = i ? -1 : 1; reach(J, side, V(m * s, gift.height * 0.30, -0.12).applyMatrix4(gift.root.matrixWorld), { pole: [0.75, -1, -0.9], k: k * hands[i] }); });
}
// The gift carried under the left arm, so the right hand is free and the bell on the strap stays visible.
export function carryGift(A, gift, { x = 1.02, up = 0.05, d = 1.42, yaw = 0.28, tilt = 0.04, k = 1 } = {}) {
  const J = A.joints; J.torso.updateWorldMatrix(true, false); const p = V(x, up, d).applyMatrix4(J.torso.matrixWorld), q = new THREE.Quaternion(); J.torso.getWorldQuaternion(q); gift.root.position.copy(p); gift.root.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0))); gift.root.updateMatrixWorld(true);
  reach(J, 'L', V(gift.size / 2 + 0.33, gift.height * 0.34, 0.1).applyMatrix4(gift.root.matrixWorld), { pole: [1, -0.7, -0.9], k });
}
// bell clipped to Ohm's chest strap (always the same place, so it reads as "his" bell)
export function wearBell(A, bell, { swing = 0 } = {}) { const J = A.joints; J.torso.updateWorldMatrix(true, false); const p = V(-0.60, 1.10, 0.68).applyMatrix4(J.torso.matrixWorld), q = new THREE.Quaternion(); J.torso.getWorldQuaternion(q); bell.root.position.copy(p); bell.root.quaternion.copy(q); bell.ring(swing, -swing * 1.5); }
export { createBell, createGift, createFawn, createSanta, rng };

// integral of a smooth switch-on between a and b (used to move the air when the wind changes, without jumps)
export const area = (t, a, b) => { const u = clamp01((t - a) / (b - a)); return (b - a) * (u * u * u - u * u * u * u / 2) + Math.max(0, t - b); };
