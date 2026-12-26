// Scene 3: ten viewers, the wheel, the fight, one champion left. No real contestants or results: numbers only count down.
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { confetti } from '../../lib/fireworks.js';
import * as F from '../../lib/forms.js';
import { softBurst, base, big, pop, shake, viewers, trophy, ARENA_TOP } from './common.js';
import { SCENES, B } from './vo_cues.js';
const N = 10, CH = 0;                                                       // CH = the one left at the end
const RING = [[-2.2, 7.5], [-6, 0.3], [5.6, 4.6], [-7.2, -4], [4.6, -8], [2.2, 7.5], [-5.6, 4.6], [6, 0.3], [-4.6, -8], [7.2, -4]], ring = (i) => RING[i];   // a wide ring, ~4.5 apart, everyone visible
// fighting spots: five pairs, well apart, all in view
const PAIR = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]], SPOT = [[0, 5.2], [-2.9, 0.9], [2.9, 0.7], [-3.1, -4.4], [3.1, -4.8]];
const OUT = { 5: 12.0, 6: 12.2, 2: 12.36, 8: 12.52, 4: 12.66, 1: 12.8, 7: 12.94, 3: 13.07, 9: 13.2 };      // when each one is knocked out
const place = (i, k) => { const p = PAIR.findIndex((q) => q.includes(i)), s = PAIR[p][0] === i ? -1 : 1, [x, z] = ring(i), [sx, sz] = SPOT[p]; return [x + (sx + s * 1.2 - x) * k, z + (sz - z) * k, s]; };
export default {
  duration: SCENES[3] - SCENES[2], mood: 'sunset', bloom: 0.3,
  setup(ctx) {
    const S = base(ctx, 2), { scene, THREE } = ctx;
    ctx.lights.hemi.intensity = 1.7;
    const wheel = createWheel({ radius: 2.6, standHeight: 5.2, weighted: true, faces: WHEELS_V2 }); wheel.root.position.set(0, ARENA_TOP, -1.2); scene.add(wheel.root);
    const men = viewers(scene, N), arms = men.map((m, i) => (i % 2 ? F.hammerKit(m, 'R') : F.bananaKit(m, 'R')));
    const cup = trophy(); scene.add(cup);
    const glow = new THREE.PointLight(0xffd070, 0, 16, 1.4); glow.position.set(0, 7, 5); scene.add(glow);
    const h = S.hud, count = Array.from({ length: N }, (_, i) => big(h, `เหลือ ${N - i} คน`, { size: 130, color: i === N - 1 ? '#ffd84a' : '#fff', stroke: '#7a0a0a', strokeWidth: 22 }, { y: 1640 }));
    return { ...S, wheel, men, arms, cup, glow, bursts: Array.from({ length: 5 }, (_, i) => softBurst(scene, { seed: 11 + i, count: 50 })), conf: confetti(scene, { count: 260, center: [0, 0, 0], area: [16, 12], height: 14, size: 0.3, start: B.champ + 0.1 }), count,
      rule: big(h, 'กติกาใหม่!', { size: 140 }, { y: 1640 }), ten: big(h, '10 คน', { size: 190, color: '#fff', stroke: '#4a0c8a', strokeWidth: 28 }, { y: 1640 }), champ: big(h, 'แชมป์ประจำสัปดาห์!', { size: 118, bg: '#5b1fb8', border: '#ffc94a', pad: 28, radius: 32 }, { y: 640 }) };
  },
  update(tt, { camera, actions: A, lib, THREE }, S) {
    const t = tt + S.T0; S.arena.update(t);
    const gone = A.progress(t, B.fight - 0.05, B.fight + 0.35); S.wheel.update(t, { angle: -t * 1.2 - 9 * A.progress(t, B.spin - 0.1, B.fight + 0.3, A.ease.out), speed: 4, face: 2, show: 1 - gone });
    const outs = Object.values(OUT).filter((x) => x <= t).length, k = A.progress(t, B.fight - 0.15, B.fight + 0.25, A.ease.inOut), won = A.progress(t, 13.3, 13.65);
    S.men.forEach((m, i) => {
      const [x, z, s] = place(i, k), out = OUT[i], e = out ? t - out : -1;
      m.root.visible = !(e > 0.55); if (!m.root.visible) return;
      const wp = A.progress(t, B.spin + 0.1 + i * 0.02, B.spin + 0.4 + i * 0.02); S.arms[i].set(i === CH ? wp * (1 - won) : wp);
      m.root.position.set(i === CH ? A.lerp(x, 0, won) : x, ARENA_TOP, z); m.root.rotation.set(0, A.lerp(Math.atan2(-x * 0.5, 14), s < 0 ? Math.PI / 2 : -Math.PI / 2, k), 0); m.root.scale.setScalar(1);
      if (i === CH) m.root.rotation.y = A.lerp(m.root.rotation.y, 0, won);
      let pose;
      if (e > 0) { m.root.position.y += Math.sin(Math.min(1, e / 0.55) * Math.PI) * 2.4 + e * 3; m.root.position.x += -Math.sin(m.root.rotation.y) * e * 9; m.root.rotation.z = s * e * 7; m.root.scale.setScalar(Math.max(0.01, 1 - (e / 0.55) ** 2)); pose = A.POSES.shocked; }
      else if (k <= 0) pose = i % 2 ? A.POSES.fightReady : A.POSES.alert;
      else if (k < 1) pose = A.walk(t, { speed: 2.4, run: true });
      else if (i === CH && t > 13.25) pose = A.poseAt([[13.25, 'fightReady'], [13.65, 'relaxed'], [B.champ, 'relaxed'], [B.champ + 0.25, 'victory']], t);
      else { const u = Math.sin(t * 13 + (s < 0 ? 0 : Math.PI) + i * 0.6); pose = A.blendPose({ ...A.POSES.fightReady, shoulderR: [-2.7, 0, -0.2], elbowR: [-0.4, 0, 0] }, { ...A.POSES.fightReady, shoulderR: [-0.9, 0, 0.15], elbowR: [0, 0, 0], torso: [0.3, 0.2, 0] }, 0.5 + 0.5 * u); }
      m.setPose(A.addPose(pose, A.idle(t + i * 0.8, 1.4))); m.setExpression(e > 0 ? 'scared' : i === CH && t > 13.4 ? 'happy' : 'determined', A.isBlinking(t, i));
    });
    if (t > B.champ) S.men[CH].root.position.y = ARENA_TOP + Math.abs(Math.sin((t - B.champ) * 5)) * 0.55 * Math.max(0, 1 - (t - B.champ) / 2.2);
    // hits: every knock-out fires the next burst; clashes before that
    const ev = [...PAIR.map((_, p) => [B.fight + 0.3 + p * 0.09, SPOT[p][0], SPOT[p][1], 0xffa040]), ...Object.entries(OUT).map(([i, tm]) => { const [x, z] = place(+i, 1); return [tm, x, z, 0xff5a3a]; })].sort((a, b) => a[0] - b[0]);
    S.bursts.forEach((b, j) => { const mine = ev.filter((_, n) => n % 5 === j && ev[n][0] <= t).pop(); b.update(t, mine ? mine[0] : null, mine ? new THREE.Vector3(mine[1], ARENA_TOP, mine[2]) : new THREE.Vector3(), mine ? mine[3] : 0xffffff, 0.45); });
    // the cup comes down into the champion's hands
    const c = A.progress(t, B.champ - 0.15, B.champ + 0.3, A.ease.out); S.cup.visible = c > 0; S.cup.scale.setScalar(1.25); S.cup.position.set(0, A.lerp(15, 6.7, c) + S.men[CH].root.position.y, 5.2); S.cup.rotation.y = Math.sin(t * 2.2) * 0.5 + (1 - c) * 6;
    S.glow.intensity = c * 1.2; S.conf.update(t);
    lib.cameraAt(camera, [[9.1, { pos: [-2.5, 21, 31], look: [0, 3, -0.5], fov: 44 }], [10.7, { pos: [1.2, 19, 29.5], look: [0, 3.4, -0.5], fov: 44 }, A.ease.linear], [11.5, { pos: [2.5, 11, 23.5], look: [0, 3.6, 0], fov: 44 }], [13.15, { pos: [-2.5, 9, 22.5], look: [0, 3.8, 0.6], fov: 44 }, A.ease.linear], [13.8, { pos: [-1.6, 5, 24], look: [0, 6, 3], fov: 40 }], [16.3, { pos: [1.6, 4.4, 21.5], look: [0, 6, 3], fov: 40 }, A.ease.linear]], t);
    shake(camera, t, B.fight + 0.3, 0.28); [12.0, 12.36, 12.66, 12.94, 13.2].forEach((x) => shake(camera, t, x, 0.14, 0.2)); shake(camera, t, B.champ + 0.1, 0.15);
    pop(S.rule, t, 9.3, 10.05, -0.03); pop(S.ten, t, B.ten, 11.7, 0.03);
    S.count.forEach((c2, i) => { const on = t > 11.95 && outs === i && t < B.champ - 0.05; const t0 = i ? Object.values(OUT).sort((a, b) => a - b)[i - 1] : 11.95; c2.set({ scale: on ? c2.fit * (1 + 0.25 * Math.max(0, 1 - (t - t0) / 0.12)) : 0 }); });
    pop(S.champ, t, B.champ, null, -0.02); S.subs(t, { hide: t > B.champ - 0.2 });
  },
};
