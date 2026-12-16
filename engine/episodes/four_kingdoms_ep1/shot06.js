// EARTH KINGDOM: stone castle among mountains, the Earth King stomps and rocks rise around him.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(6), mood: 'sunset', bloom: 0.35,
  setup({ scene, lib, lights }) {
    scene.background.set(0xe0a060); scene.fog.color.set(0xd09050); lights.key.position.set(-10, 10, 10); lights.key.color.set(0xffd090);
    W.ground2(scene, { color: 0x7a5a36 });
    [[-25, -40, 30], [20, -45, 36], [0, -60, 40], [-40, -20, 20], [38, -18, 22]].forEach(([x, z, h], i) => W.mountain(scene, x, z, { h, w: h * 0.9, color: 0x7a6048, snow: i === 2 ? 0xf0eee8 : null, seed: i }));
    const cs = W.castle(scene, 0, -22, { wall: 0x8a6a4a, roof: 0x5a4030, flag: 0xffb040, s: 1.1 });
    const r = lib.rng(9); for (let i = 0; i < 14; i++) lib.rock(scene, (r() - 0.5) * 40, -3 - r() * 20, { s: 0.6 + r() * 1.5, color: 0x6a5a48, seed: i });
    const king = W.createKing('earth'); scene.add(king.root);
    const rocks = W.risingRocks(scene, { r: 5.5, n: 12, color: 0x8a6a4a });
    const dust = lib.particles(scene, { count: 200, area: 16, height: 4, color: 0xd8b890, size: 0.12, seed: 6 });
    return { king, rocks, cs, dust };
  },
  update(t, { camera, actions: A }, { king, rocks, cs, dust }) {
    const lift = A.progress(t, 0.3, 0.9, A.ease.out) * (1 - A.progress(t, 1.05, 1.2, A.ease.in));
    const fists = A.progress(t, 0.2, 0.8);
    let pose = { hipR: [-1.3 * lift, 0, -0.05], kneeR: [1.5 * lift, 0, 0], hipsY: -0.15 * (1 - lift) * A.progress(t, 1.1, 1.3),
      shoulderL: [-0.9 * fists, 0, 0.5 * fists], shoulderR: [-0.9 * fists, 0, -0.5 * fists], elbowL: [-1.6 * fists, 0, 0], elbowR: [-1.6 * fists, 0, 0], torso: [0.1 * fists, 0, 0] };
    king.setPose({ ...A.addPose(pose, A.idle(t)), capeSway: 0 });
    king.setExpression('angry', A.isBlinking(t));
    const st = A.progress(t, 1.15, 3.0, A.ease.out);
    rocks.update(t, st); cs.update(t); dust.update(t, { drift: 1.2 * st });
    const quake = Math.max(0, 1 - Math.abs(t - 1.25) * 2.5);
    const k = A.progress(t, 0, dur(6));
    setCam(camera, L3(A, [3, 1.0, 15], [2, 1.6, 12], k), L3(A, [0, 4.5, -2], [0, 7, -6], k), 42, t, W.shake(t, quake * 0.35));
  },
};
