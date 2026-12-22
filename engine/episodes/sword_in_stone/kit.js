// Shot kit: everything a shot function gets, plus the shared stage business of this episode (grip on the sword, crowd spots...).
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import * as T from '../../lib/toonworld.js';
import { rng } from '../../lib/stage.js';
import { DRAGON, mixState } from '../../lib/dragon.js';
import { L } from './vo_cues.js';
import { SWORD, hillY } from './world.js';

export { A, T, DRAGON, mixState, hillY, SWORD, THREE, L };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const W = (id, i = 0) => L[id].w[i];                 // absolute time a subtitle word starts
export const lerp = A.lerp, clamp01 = A.clamp01, ease = A.ease;
export const P = (t, a, b, e = ease.inOut) => A.progress(t, a, b, e);
export const bump = (t, a, len) => { const k = (t - a) / len; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
export const add = (...ps) => ps.reduce((x, y) => A.addPose(x, y));

// Townsfolk spots: a loose half circle in front of the hill, everybody at least 5 units apart, different directions and distances.
const r0 = rng(12); export const SPOTS = [];
for (let tries = 0; SPOTS.length < 18 && tries < 4000; tries++) { const a = (0.10 + r0() * 0.80) * Math.PI, d = 24 + r0() * 17, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 4 && z < 34) continue; if (x > 8 && x < 24 && z < 27) continue; if (SPOTS.every(([u, v]) => Math.hypot(u - x, v - z) > 5.6)) SPOTS.push([x, z]); }

// Audience in front of the hill (south side), seen from the hill top: 16 people, 4.4+ apart, uneven rows
export const AUD = [[-6.5, 25.5], [-1.2, 27.5], [4.2, 25], [8.8, 28.6], [-9.6, 30.5], [-4.3, 32], [1.4, 33.2], [6.2, 34.2], [-7.8, 37], [-1.9, 38.4], [3.6, 39.6], [9.8, 38], [-12, 25.6], [12.6, 33], [-12.4, 41], [0.4, 44]];
const HEAVE = { torso: [0.34, 0, 0], head: [0.12, 0, 0], hipL: [-0.6, 0, 0.26], kneeL: [0.85, 0, 0], footL: [-0.25, 0, -0.2], hipR: [-0.6, 0, -0.26], kneeR: [0.85, 0, 0], footR: [-0.25, 0, 0.2], hipsY: -0.36 };
const STRETCH = { torso: [-0.10, 0, 0], head: [-0.2, 0, 0], hipL: [-0.12, 0, 0.22], kneeL: [0.12, 0, 0], footL: [0, 0, -0.18], hipR: [-0.12, 0, -0.22], kneeR: [0.12, 0, 0], footR: [0, 0, 0.18], hipsY: -0.06 };
export const POSE = { HEAVE, STRETCH,
  flex: { shoulderL: [-0.2, 0, 1.5], elbowL: [-2.0, 0, 0], shoulderR: [-0.2, 0, -1.5], elbowR: [-2.0, 0, 0], torso: [-0.08, 0, 0], head: [-0.1, 0.2, 0], hipL: [0, 0, 0.12], hipR: [0, 0, -0.12] },
  cover: { torso: [0.35, 0, 0], head: [0.1, 0, 0], shoulderL: [-0.75, 0, -0.35], elbowL: [-0.6, 0, 0], shoulderR: [-0.75, 0, 0.35], elbowR: [-0.6, 0, 0], hipL: [-0.4, 0, -0.16], kneeL: [0.65, 0, 0], hipR: [-0.4, 0, 0.16], kneeR: [0.65, 0, 0], hipsY: -0.2 },
  offer: { torso: [0.2, 0, 0], shoulderL: [-1.15, 0, -0.05], elbowL: [-0.75, 0, 0], shoulderR: [-1.15, 0, 0.05], elbowR: [-0.75, 0, 0], head: [0.05, 0, 0] },
  kneel: { torso: [0.12, 0, 0], shoulderL: [-1.35, 0, -0.05], elbowL: [-0.6, 0, 0], shoulderR: [-1.35, 0, 0.05], elbowR: [-0.6, 0, 0], head: [-0.25, 0, 0], hipL: [-1.5, 0, 0.05], kneeL: [1.5, 0, 0], hipR: [-0.15, 0, -0.05], kneeR: [1.72, 0, 0], footR: [0.6, 0, 0], hipsY: -1.18 },
  laughBend: { torso: [0.5, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.6, 0, -0.25], elbowL: [-1.5, 0, 0], shoulderR: [-0.6, 0, 0.25], elbowR: [-1.5, 0, 0], hipL: [-0.2, 0, 0.1], kneeL: [0.3, 0, 0], hipR: [-0.2, 0, -0.1], kneeR: [0.3, 0, 0], hipsY: -0.08 },
  laughPoint: { torso: [-0.12, 0, 0], head: [-0.25, 0, 0], shoulderR: [-1.7, 0, -0.1], elbowR: [-0.1, 0, 0], shoulderL: [-0.5, 0, -0.3], elbowL: [-1.4, 0, 0] },
  panic: { torso: [0.16, 0, 0], shoulderL: [-2.7, 0, 0.5], elbowL: [-0.4, 0, 0], shoulderR: [-2.7, 0, -0.5], elbowR: [-0.4, 0, 0], head: [-0.15, 0, 0] },
  shrug: { shoulderL: [-0.55, 0, 0.75], elbowL: [-1.5, 0, 0.0], shoulderR: [-0.55, 0, -0.75], elbowR: [-1.5, 0, 0.0], head: [0.05, 0, 0.16], torso: [-0.04, 0, 0] },
  no: { shoulderL: [-1.35, 0, 0.35], elbowL: [-0.75, 0, 0], shoulderR: [-1.35, 0, -0.35], elbowR: [-0.75, 0, 0], head: [0, 0, 0] },
  ride: { hipL: [-1.35, 0, 0.62], kneeL: [1.15, 0, 0], hipR: [-1.35, 0, -0.62], kneeR: [1.15, 0, 0], shoulderL: [-0.9, 0, 0.12], elbowL: [-0.5, 0, 0], shoulderR: [-0.9, 0, -0.12], elbowR: [-0.5, 0, 0], torso: [0.08, 0, 0], hipsY: -2.0 },
  crawl: { torso: [1.15, 0, 0], head: [-0.9, 0, 0], shoulderL: [-1.5, 0, 0.25], elbowL: [-0.2, 0, 0], shoulderR: [-1.5, 0, -0.25], elbowR: [-0.2, 0, 0], hipL: [-0.7, 0, 0.3], kneeL: [1.7, 0, 0], hipR: [-0.7, 0, -0.3], kneeR: [1.7, 0, 0], hipsY: -1.25 },
  heroSword: { torso: [0.02, 0.25, 0], head: [0, -0.2, 0], hipL: [-0.35, 0, 0.16], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.16], kneeR: [0.15, 0, 0], hipsY: -0.12 },
};

export class Kit {
  constructor(ctx, w, d, c, fx) { Object.assign(this, { ctx, w, d, c, fx, camera: ctx.camera, stage: ctx.stage }); this.dofPass = T.cinematicDOF(ctx.stage, { focus: 20, aperture: 0.001, maxblur: 0.011 }); const F = c.by; this.cast = [c.knight, F.girl, F.baker, F.farmer, F.lady, c.strong, c.wizard, F.merchant, F.boy, F.redhair, F.youth, F.granny, F.oldman, F.smith, F.teen, F.noble]; this.look = V(); this.front = new THREE.DirectionalLight(0xfff2e2, 0); ctx.scene.add(this.front, this.front.target); this.face = 0.7; }
  start(T0, a, b) { this.T = T0; this.a = a; this.t = T0 - a; this.len = b - a; this.p = clamp01(this.t / this.len); }
  reset() {
    const { w, d, c, fx } = this; c.hide(); fx.begin(this.T); w.sword.hide(); w.sword2.hide(); w.crown.group.visible = w.crown.cushion.visible = false; w.crown.group.scale.setScalar(1); w.crown.group.rotation.set(0, 0, 0); w.crown.cushion.rotation.set(0, 0, 0);
    w.sign.visible = true; w.sign.position.set(-14.5, 0, 20.5); w.sign.rotation.set(0, 0.32, 0); w.clouds.visible = w.birds.visible = false; w.deco.visible = true; w.hill.update(-9);
    d.root.visible = false; d.tears.visible = false; d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0); this.dofPass.pass.enabled = false; w.townShadows(false); w.shadow(0, 4, 44); this.moodSet = false; this.face = 0.7; this.bandaid(0); this.stage.bloomPass.strength = 0.36;
  }
  bandaid(k) { this.aid.visible = k > 0.01; this.aid.scale.setScalar(Math.max(0.001, k)); }
  light(m, m2 = m, k = 0) { this.w.mood(m, m2, k); this.moodSet = true; }
  // camera keys in local seconds: [[t, [px,py,pz], [lx,ly,lz], fov], ...]
  cam(keys, { shake = 0, e = ease.inOut, roll = 0, hand = 1 } = {}) {
    const t = this.t, cam = this.camera; let a = keys[0], b = keys[0], k = 0;
    if (t >= keys[keys.length - 1][0]) a = b = keys[keys.length - 1]; else for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; k = (b[4] || e)(clamp01((t - a[0]) / (b[0] - a[0]))); break; }
    const m = (i, j) => lerp(a[i][j], b[i][j], k), s = shake, T1 = this.T;
    const sx = s * (Math.sin(T1 * 61) * 0.6 + Math.sin(T1 * 37 + 1) * 0.4), sy = s * (Math.sin(T1 * 53 + 2) * 0.6 + Math.sin(T1 * 71) * 0.4);
    cam.position.set(m(1, 0) + sx + Math.sin(T1 * 0.9) * 0.04 * hand, m(1, 1) + sy + Math.sin(T1 * 1.2 + 1) * 0.03 * hand, m(1, 2)); this.look.set(m(2, 0) + sx * 0.6, m(2, 1) + sy * 0.6, m(2, 2));
    cam.fov = lerp(a[3] ?? 38, b[3] ?? 38, k); cam.near = 0.3; cam.far = 4000; cam.up.set(0, 1, 0); cam.updateProjectionMatrix(); cam.lookAt(this.look); cam.rotateZ(roll + Math.sin(T1 * 1.3) * 0.002 + s * 0.02 * Math.sin(T1 * 47)); cam.updateMatrixWorld();
    this.front.position.copy(cam.position); this.front.position.y += 3; this.front.target.position.copy(this.look); this.front.target.updateMatrixWorld(); this.front.intensity = this.face;
  }
  dof(target, aperture = 0.0011, blur = 0.011) { const p = this.dofPass; p.pass.enabled = true; p.focus = typeof target === 'number' ? target : this.camera.position.distanceTo(target); p.aperture = aperture; p.pass.uniforms.maxblur.value = blur; }
  grip(s = 0, off = 0, wob = 0) { const ax = SWORD.axis.clone(); if (wob) ax.applyAxisAngle(V(0, 0, 1), wob); return SWORD.base.clone().addScaledVector(ax, SWORD.grip + s + off); }
  // somebody behind the sword with both hands on the grip; h = heave 0 (crouched) .. 1 (stretched)
  puller(ch, h, { x = 1.15, z = -1.05, ry = 0, expr = 'strain', s = 0, wob = 0, hands = 'LR', lean = 0, y = null } = {}) {
    const pose = add(A.blendPose(HEAVE, STRETCH, h), { torso: [0, 0, -lean], head: [0, 0, lean * 0.5] }); this.c.put(ch, x, z, { ry, pose, expr, t: this.T, idle: 0, hill: true, y });
    if (hands.includes('R')) this.c.reach(ch, 'R', this.grip(s, 0.22, wob)); if (hands.includes('L')) this.c.reach(ch, 'L', this.grip(s, -0.2, wob));
  }
  // crowd standing on their spots around the hill. f(v, i) may return overrides { pose, expr, ry, y, dx, dz }
  crowd(n, f = () => ({}), { list = this.cast, from = 0, spots = AUD } = {}) { for (let i = 0; i < n && i < list.length; i++) { const v = list[i], [x, z] = spots[(i + from) % spots.length], o = f(v, i, x, z) || {}; if (o.skip) continue; this.c.put(v, x + (o.dx || 0), z + (o.dz || 0), { ry: o.ry ?? Math.atan2(-x, -z), pose: o.pose ?? 'relaxed', expr: o.expr ?? 'neutral', t: this.T, y: o.y ?? 0, rx: o.rx || 0, rz: o.rz || 0, idle: o.idle ?? 1 }); } }
  // idle town life: some stand and talk, some walk their own way
  milling(list, paths) { list.forEach((v, i) => { const q = paths[i % paths.length]; q.stand ? this.c.put(v, q.stand[0], q.stand[1], { ry: q.ry, pose: q.pose || 'relaxed', expr: q.expr || 'happy', t: this.T }) : this.c.go(v, this.T, q.path, { t0: q.t0 ?? this.a - 1, speed: q.speed ?? 4.6, expr: q.expr || 'neutral', run: q.run, phase: i * 0.37 }); }); }
  // the dragon: state, place, tears
  dragon(state, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, cry = 0, power = 1, floor = 0.1 } = {}) { const d = this.d; const [hx, hy, hz] = state.head, nb = state.y > 0.5 && !state.crust && state.wing < 0.9 ? Math.max(0, 17 - hz) * (1 - THREE.MathUtils.smoothstep(hy, 8.5, 15)) : 0; if (nb > 0) { state = { ...state, head: [hx, hy, hz + nb], n1: lerp(state.n1, 6, Math.min(1, nb / 4)), n2: lerp(state.n2, 6, Math.min(1, nb / 4)), nUp: lerp(state.nUp, 0.55, Math.min(1, nb / 4)) }; x -= Math.sin(ry) * nb; z -= Math.cos(ry) * nb; } d.root.visible = d.tears.visible = true; d.root.rotation.order = 'YXZ'; d.root.position.set(x, y, z); d.root.rotation.set(rx, ry, rz); d.set(state, this.T); d.root.updateMatrixWorld(true); d.cry(cry, this.T, { floor, power }); return d; }
  at(name, off = null) { const a = this.d.anchors[name]; a.updateWorldMatrix(true, false); return off ? a.localToWorld(off.clone()) : a.getWorldPosition(V()); }
  // Ohm sits on the dragon's neck
  ride(pose, expr = 'happy', off = V(0, -0.35, 0)) { const o = this.c.ohm, a = this.d.anchors.seat; a.updateWorldMatrix(true, false); this.c.put(o, 0, 0, { pose, expr, t: this.T, idle: 0.6, y: 0 }); o.root.position.copy(a.localToWorld(off.clone())); a.getWorldQuaternion(o.root.quaternion); return o; }
  // second sword, stuck in the dragon's behind
  rumpSword(show = true) { if (!show) return; const a = this.d.anchors.rump, g = this.w.sword2; a.updateWorldMatrix(true, false); const q = new THREE.Quaternion(), dir = V(0.42, 0.86, -0.3).normalize(); a.getWorldQuaternion(q); const w = dir.clone().applyQuaternion(q), p = a.getWorldPosition(V()).addScaledVector(w, 3.1); g.at(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), w.clone().negate())); return { p, w }; }
  // the crown sits on the dragon's head
  crownHead(show = true) { if (!show) return null; const h = this.d.head, g = this.w.crown.group; h.updateWorldMatrix(true, false); g.visible = true; g.position.copy(h.localToWorld(V(0.15, 2.55, 0.35))); h.getWorldQuaternion(g.quaternion); g.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0.2, -0.14))); g.scale.setScalar(1.9); return g.position; }
  // flight: a big circle around the castle at sunset. Returns helpers in the dragon's own frame (x = its left, z = forward).
  flight(state, { roll = 0, bob = 1, at = this.T } = {}) {
    const th = 2.62 + (at - 109) * 0.125, R = 178, C = V(0, 0, -186), T = this.T, D = V(C.x + Math.cos(th) * R, 74 + Math.sin(T * 1.9) * 1.6 * bob, C.z + Math.sin(th) * R), ry = Math.atan2(-Math.sin(th), Math.cos(th)); this.w.hill.hide();
    this.dragon(state, { x: D.x, y: D.y, z: D.z, ry, rz: roll }); const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), W1 = (x, y, z) => V(x, y, z).applyQuaternion(q).add(D); this.w.shadow(D.x, D.z, 30);
    // clouds rush past
    const cl = this.w.clouds; cl.visible = true; this.w.puffs.forEach((c, i) => { const s = i % 2 ? 1 : -1, z = 170 - ((T * 46 + i * 41) % 340), p = W1(s * (46 + (i * 37 % 5) * 15), -34 + (i * 29 % 7) * 9, z); c.position.copy(p); c.rotation.y = i; c.scale.setScalar(0.7 + (i % 3) * 0.35); }); return { D, ry, W: W1, arr: (x, y, z) => { const p = W1(x, y, z); return [p.x, p.y, p.z]; } };
  }
  mem(k = 1) { this.fx.set('mem', k); }
  jump(t, i, h = 1.5, f = 2.1) { const k = ((t * f + i * 0.37) % 1); return Math.max(0, Math.sin(k * Math.PI)) * h; }
}
