// Scene 1 (p1): the laughed-at substitute, and what sits in his shadow.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E } = W, C = W.cut(1.36, 2.2, 4.42, 6.12);
const CAM = [
  [[0, { p: [68, 5.4, 15.5], l: [87, 6.6, 20.2], f: 50 }], [1.4, { p: [73, 5.0, 17.8], l: [87, 5.9, 20], f: 47 }, E.out]],
  [[1.3, { p: [68.2, 4.0, 20.4], l: [86, 4.6, 20], f: 37 }], [2.25, { p: [70.0, 4.0, 20.0], l: [86, 4.5, 20], f: 35 }]],
  [[2.2, { p: [77.2, 2.7, 20], l: [90, 7.8, 20], f: 52 }], [4.45, { p: [73.4, 1.9, 20], l: [92, 10.6, 20], f: 58 }]],
  [[4.4, { p: [52, 9, 38], l: [92, 11.5, 18], f: 50 }], [6.15, { p: [60, 8, 32], l: [92, 9.5, 19], f: 46 }]],
  [[6.1, { p: [72.2, 7.6, 20], l: [83.2, 1.2, 20], f: 47 }], [7.5, { p: [73.6, 6.6, 20], l: [83.6, 1.9, 20], f: 45 }, E.out]],
];
export default { duration: LEN.s1, mood: 'day', bloom: 0.3,
  setup(ctx) { const dur = LEN.s1, M = W.createMatch(ctx, { dur, kdir: [-52, 66, 44], ballAt: (t) => [-20 + 16 * Math.sin(t * 0.8), -10 + 30 * Math.sin(t * 0.5)] }), owl = W.FB.nightOwl(ctx.scene), S = W.shadowOwl(ctx.scene), D = W.dugout(ctx.scene, { x: 86, z: 20 }), b1 = W.FB.kitPlayer(ctx.scene, { kit: 'away', num: 14, seed: 104, hair: 'short', hairColor: 0x8a4a24 }), b2 = W.FB.kitPlayer(ctx.scene, { kit: 'away', num: 17, seed: 108, hair: 'side', hairColor: 0x1c1c24, skin: 0xe2ab80 });
    const paper = W.paperBalls(ctx.scene, [[0.42, 85.2, 5.4, 20.3], [0.95, 85.6, 4.4, 19.4], [1.75, 85.2, 5.5, 20], [4.9, 85.4, 5.3, 20.2], [5.45, 85.6, 4.4, 20.8]], {}); const light = W.keeper(ctx.scene, { k: 60, color: 0xffeeda }); return { M, owl, S, D, b1, b2, paper, light }; },
  update(t, { camera }, { M, owl, S, b1, b2, paper, light }) {
    const i = C(t), dark = i === 2 ? ramp(t, 2.25, 2.9) : 0;
    M.update(t, { look: 'day', look2: 'night', k: dark, sky: { dark: dark * 0.95 }, crowd: { cheer: i === 2 ? 0.1 : 0.9, speed: i === 2 ? 1 : 7, arms: i === 2 ? 0 : 0.8 }, night: dark, L: { exp: 1 - 0.25 * dark } });
    M.teams(t); M.keep(0, 114, PI, W.READY(t)); M.star(-10, 20, 0, W.moving({ v: 0, d: 0 }, t), 'neutral'); M.B.set(t, (q) => V(-20 + 16 * Math.sin(q * 0.8), 0.8, -10 + 30 * Math.sin(q * 0.5)));
    const hit = W.kick(t, 0.42, 1, 6) + W.kick(t, 0.95, 0.7, 6) + W.kick(t, 1.75, 1, 6) + W.kick(t, 4.9, 1, 6) + W.kick(t, 5.45, 0.7, 6), up = i === 2 ? ramp(t, 2.9, 3.6) : 0, press = i === 4 ? ramp(t, 6.62, 6.78) : 0;
    let pose = W.addPose(W.addPose(W.BENCH, W.idle(t, 1.2)), { torso: [0.24 - 0.22 * up, 0, 0], head: [0.36 + 0.22 * hit - 0.42 * up, 0, 0], shoulderL: [-0.75, -0.18, 0.05], shoulderR: [-0.75, 0.18, -0.05], elbowL: [-0.55, 0, 0], elbowR: [-0.55, 0, 0] }); if (i === 4) pose = W.addPose(pose, { torso: [0.12, 0, 0], head: [0.16, 0, 0], kneeR: [-0.55 + 0.55 * press, 0, 0], hipR: [-0.35 + 0.35 * press, 0, 0] });
    M.ohm(t, 85.55, 20, -PI / 2, pose, i === 2 ? 'serious' : i === 4 ? 'determined' : 'sad', { shadow: 3 });
    // the two who laugh: they only stand there in the first half
    [[b1, 78.2, 16.7, 0.98, 0], [b2, 78.8, 23.5, PI - 0.98, 2]].forEach(([p, x, z, ry, ph]) => { p.root.visible = i === 1 || i === 3 || (i === 0 && p === b2); W.stand(p, x + (i === 3 ? -4 : 0), z, ry, W.LAUGH(t, ph), 'laugh'); });
    paper(i === 2 || i === 4 ? 99 : t);
    owl.set(t, { show: i === 2, x: 98, y: -5 + 2.5 * ramp(t, 2.3, 3.6), z: 20, ry: -PI / 2, s: 0.62, spread: 0.15 + 0.55 * ramp(t, 2.8, 4.4), flap: 0.35, wrap: 0.2, full: 0, glow: 0.25 + 0.75 * ramp(t, 2.7, 3.1), eyes: ramp(t, 2.72, 2.95) * (1 - 0.95 * W.kick(t, 3.55, 1, 30)), look: [0.42, 0, 0.06 * Math.sin(t * 2)], alpha: ramp(t, 2.3, 2.75), light: 60 * ramp(t, 2.8, 3.3) });
    S.set(i === 4 ? mix(79.6, 82.6, W.smooth((t - 6.74) / 0.25)) : 0, 20, -PI / 2, i === 4 ? mix(11.5 + 0.5 * Math.sin(t * 5), 3.0, W.smooth((t - 6.74) / 0.25)) : 1, i === 4 ? 0.85 : 0, i === 4 ? ramp(t, 6.2, 6.4) * (1 - ramp(t, 6.7, 6.78)) : 0);
    W.shot(camera, CAM, i, t, { shake: i === 4 ? W.kick(t, 6.74, 0.12, 9) : 0 }); light.set(V(85, 3.6, 20), camera, i === 2 ? 0 : i === 3 ? 0.2 : 0.42); M.L.focus(84, 20, i === 3 ? 60 : 26); M.post.dof(camera.position.distanceTo(V(85.5, 4, 20)), i === 1 ? 0.9 : i === 2 ? 0.15 : 0.55, 9, 0.12); } };
