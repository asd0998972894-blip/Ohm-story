// Scene 2 (p2): how he got here, who took him in, and what is at stake.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E, T } = W, C = W.cut(1.45, 3.42, 5.4, 7.84, 10.44);
const CAM = [
  [[0, { p: [13, 7, 44], l: [0, 34, 6], f: 56 }], [0.95, { p: [12, 6, 40], l: [0, 9, 8], f: 50 }, E.in2], [1.5, { p: [11.5, 5, 38], l: [0, 3, 9], f: 46 }, E.out]],
  [[1.4, { p: [3.6, 6.2, 27], l: [-1, 10, -20], f: 50 }], [3.45, { p: [5.4, 7.2, 30], l: [-4, 12.5, -20], f: 54 }]],
  [[3.4, { p: [1.2, 4.2, 25], l: [2.1, 3.3, 7.4], f: 46 }], [5.45, { p: [2.0, 4.3, 22.6], l: [2.1, 3.5, 7.4], f: 45 }]],
  [[5.4, { p: [3.4, 4.6, 24], l: [2.5, 3.8, 8.2], f: 45 }], [6.7, { p: [2.8, 4.6, 22.4], l: [2.5, 3.9, 8.2], f: 42 }], [7.9, { p: [2.4, 4.6, 17.0], l: [2.45, 4.2, 8.2], f: 33 }]],
  [[7.8, { p: [0.6, 5.4, 97.5], l: [0, 5.6, 80], f: 46 }], [9.5, { p: [0.2, 5.6, 95], l: [0, 6.0, 80], f: 44 }], [10.5, { p: [0, 5.7, 94.2], l: [0, 6.0, 80], f: 44 }]],
  [[10.4, { p: [10, 22, -44], l: [0, 80, -196], f: 57 }], [11.9, { p: [8, 23, -38], l: [0, 76, -196], f: 56 }], [13.7, { p: [4, 27, -8], l: [0, 40, -196], f: 58 }]],
];
export default { duration: LEN.s2, mood: 'day', bloom: 0.3,
  setup(ctx) { const dur = LEN.s2, at = (t) => (t < 7.8 ? [-6 + 10 * Math.sin(t * 0.7), -26 + 8 * Math.sin(t * 0.6)] : t < 10.4 ? [0, 40] : [-8 + 22 * Math.sin(t * 1.1), -70 + 22 * Math.cos(t * 0.8)]), M = W.createMatch(ctx, { dur, ballAt: at, kdir: [-34, 74, 60] }), rh = W.FB.stoneRhino(ctx.scene, { scale: 0.72 }), wh = W.FB.glassWhale(ctx.scene, { scale: 0.72 }), vx = T.vortex(ctx.scene, { position: [0, 41, 3], radius: 9, color: 0x7a8cff, dark: 0x1a1450 }), dust = W.dustRing(ctx.scene, { color: 0x8fd070, reach: 7 }), shirt = W.FB.shirt99(), note = W.notice(ctx.scene, ['คำสั่ง', 'ถ้านัดนี้ไม่ชนะ'], 'ยุบทีม'); ctx.scene.add(shirt); return { M, rh, wh, vx, dust, shirt, note, at }; },
  update(t, { camera }, { M, rh, wh, vx, dust, shirt, note, at }) {
    const i = C(t), B = M.B;
    M.kit.on(i > 3); M.update(t, { look: 'day', crowd: { cheer: 0.5, speed: 5, arms: 0.4 }, score: [2, 2, t < 12.05 ? '80:00' : 'เหลือ 10:00', i === 5 ? W.kick(t, 11.15, 1, 4) + 0.0 : 0], L: { sat: i === 4 ? 0.72 : 1, dim: i === 4 ? 0.82 : 1 } });
    // Ohm falls out of the sky and sits on the grass
    const f = E.in2(Math.min(1, t / 1.02)), land = ramp(t, 1.02, 1.4);
    if (i === 0) { const y = mix(42, 0, f), air = t < 1.02; M.ohm(t, 0, 8, 0.5, air ? W.F.floatPose(t * 1.6, 0.2, 'flail') : W.blendPose(W.POSES.crouch, W.POSES.sitGround, land), 'scared', { y: air ? y : -0.05, rx: air ? 0.9 * Math.sin(t * 5) : 0, rz: air ? 0.5 * Math.cos(t * 4) : 0, shadow: air ? 0.01 : 3.6 }); }
    else if (i === 1) M.ohm(t, 0.8, 9, PI + 0.12, W.addPose(W.addPose(W.POSES.sitGround, W.idle(t)), { head: [-0.35, 0.2 * Math.sin(t * 1.4), 0] }), 'surprised');
    else if (i === 2) M.ohm(t, 0, 7.6, 0.5, W.addPose(W.addPose(W.POSES.sitGround, W.idle(t)), { head: [-0.22 + 0.25 * (1 - ramp(t, 4.0, 4.5)), 0.75 * ramp(t, 3.9, 4.4), 0] }), W.pick([[0, 'sad'], [4.3, 'surprised']], t));
    else if (i === 3) { const g = ramp(t, 6.75, 7.2); M.ohm(t, 0.0, 8, PI / 2 - 0.62, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t)), { shoulderL: [-1.15 * g, -0.1, 0], shoulderR: [-1.15 * g, 0.1, 0], elbowL: [-0.35 * g, 0, 0], elbowR: [-0.35 * g, 0, 0], head: [0.1, 0, 0] }), W.pick([[0, 'surprised'], [6.9, 'happy']], t)); }
    else M.ohm(t, i === 4 ? -1.75 : 0, i === 4 ? 77.5 : 60, 0.06, W.addPose(W.SHAME, W.idle(t)), 'sad');
    // Pao: walks in, offers the shirt
    if (i < 2) M.keep(4, 114, PI, W.READY(t)); else if (i === 2) { const x = mix(9.5, 4.5, ramp(t, 3.4, 4.3)), g = ramp(t, 4.25, 4.8); M.keep(x, 7.2, -PI / 2 + 0.55 * ramp(t, 4.0, 4.5), W.addPose(W.blendPose(W.steps((9.5 - x) * 1.1), W.addPose(W.POSES.relaxed, W.idle(t)), ramp(t, 4.1, 4.4)), { shoulderR: [-1.0 * g, 0, 0.1], torso: [0.24 * g, 0, 0], head: [0.05, 0, 0] }), 'smile'); }
    else if (i === 3) { const g = ramp(t, 5.75, 6.4); M.keep(5.0, 8, -PI / 2 + 0.62, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t + 1)), { shoulderL: [-1.35 * g, -0.12, 0], shoulderR: [-1.35 * g, 0.12, 0], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0] }), t > 6.9 ? 'laugh' : 'smile'); } else if (i === 4) M.keep(1.75, 77.5, -0.06, W.addPose(W.SHAME, W.idle(t, 1.2)), 'sad'); else M.keep(0, 114, PI, W.READY(t));
    shirt.visible = i === 3; if (shirt.visible) { const g = ramp(t, 5.75, 6.4); shirt.position.set(mix(4.0, 2.5, g), mix(2.4, 3.6, g) + 0.04 * Math.sin(t * 5), 9.6); shirt.rotation.set(0.05 * Math.sin(t * 6), 0.05 * Math.sin(t * 4), 0.05 * Math.sin(t * 5)); shirt.scale.setScalar(0.74); }
    // the team: in shot 2 and 3 they walk away from him, in shot 4 they hear the order
    M.teams(t, (k, j) => { if (i === 2 && k === 'h' && j < 3) { const u = t - 3.4, x = [-5, -2.4, 5.2][j], z = 1 - u * (3.4 + j * 0.5) - j * 2.4; return { x: x - u * [1.5, 0.4, -1.0][j], z, ry: PI + [0.4, 0.1, -0.3][j], pose: W.addPose(W.steps(u * 4 + j), { head: [0.1, 0.2 * Math.sin(t * 7 + j), 0] }), ex: 'neutral' }; } if (i === 4) { if (k === 'h' && j < 6) { const x = [-4.7, 4.8, -7.4, 7.6, -2.9, 3.1][j], z = [75.6, 75.3, 73.4, 73, 71.6, 71.2][j]; return { x, z, ry: -x * 0.02, pose: W.addPose(j % 2 ? W.SHAME : { ...W.SHAME, shoulderL: [-2.5, 0, 0.75], shoulderR: [-2.5, 0, -0.75], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0] }, W.idle(t + j)), ex: 'sad' }; } return { hide: true }; } if (i === 0 && Math.abs(M['R' + (k === 'h' ? 'H' : 'A')][j](t).x) < 9) return { hide: true }; return null; }, { exA: i === 1 ? 'cheer' : 'neutral' });
    M.star(i === 1 ? -9 : i === 5 ? -20 : 30, i === 1 ? -14 : i === 5 ? -60 : -40, i === 1 ? 0.6 : PI, i === 1 ? W.steps(t * 14, { run: true }) : W.moving({ v: 0, d: 0 }, t), 'cheer'); if (i === 4) M.X.root.visible = false;
    // the giants at play
    const g1 = i === 1, u = t - 1.4; rh.set(t, { show: g1, x: mix(-40, -4, u / 2), z: -36 + u * 3, ry: PI / 2 - 0.35, phase: u * 1.5, amp: 1, head: [0.15 * Math.sin(t * 5), 0, 0] });
    wh.set(t, { show: g1, x: mix(34, -8, u / 2), y: 17 + 15 * Math.sin(Math.min(1, u / 2.1) * PI), z: -52, ry: -PI / 2 - 0.2, rx: 0.5 * Math.cos(Math.min(1, u / 2.1) * PI) * -1, s: 1.05, open: 0.15 });
    const bf = i === 1 ? (q) => { const v = q - 1.4; return V(mix(-26, 12, v / 2), 8 + 15 * Math.abs(Math.sin(v * 2.4)), -32); } : (q) => { const [x, z] = at(q); return V(x, 0.8, z); }; B.set(t, bf, { trail: g1 ? 0.55 : 0, scale: g1 ? 2.4 : 1, colors: [0x9fd8ff, 0x3a6aff], show: i !== 4 && i !== 2 && i !== 3 && i !== 0 });
    vx.on = i === 0 ? 1 - ramp(t, 0.9, 1.4) : 0; dust.set(t - 1.02, V(0, 0.2, 8), 1); note.group.visible = i === 4; note.group.position.set(0, 9.0 + 0.05 * Math.sin(t * 2), 78); note.group.scale.setScalar(0.66); note.set(t, 9.62);
    const sh = W.kick(t, 1.02, 0.5, 6) + W.kick(t, 9.74, 0.18, 7) + (g1 ? 0.05 : 0); W.shot(camera, CAM, i, t, { shake: sh });
    M.L.focus(0, i === 4 ? 80 : i === 5 ? -70 : i === 1 ? -14 : 8, i === 5 ? 70 : i === 1 ? 52 : 24); M.post.dof(i === 4 ? camera.position.z - 80.5 : i === 5 ? 200 : camera.position.distanceTo(V(1.8, 4, 8)), i === 1 || i === 5 || i === 0 ? 0 : 0.6, 9, 0.12); } };
