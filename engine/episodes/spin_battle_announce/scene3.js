// Scene 3: sixteen viewers, the wheel, the fight, one champion left. No real contestants or results: numbers only count down (16, 8, 4, 2, 1).
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import { confetti } from '../../lib/fireworks.js';
import * as F from '../../lib/forms.js';
import { softBurst, base, big, pop, shake, viewers, trophy, ARENA_TOP } from './common.js';
import { SCENES, B, KO } from './vo_cues.js';
const N = 16, CH = 0;                                                       // CH = the one left at the end
const HALF = [[-2.2, 7.6], [-5.8, 4.9], [-6.3, 0.9], [-7.4, -3.2], [-2.7, 3.9], [-4.3, -6.4], [-8.2, -7.6], [-3.4, -10.6]];
const ring = (i) => { const [x, z] = HALF[i % 8]; return [i < 8 ? x : -x, z]; };   // a wide ring, everyone visible
// 1 v 1 in every round: man i meets man i + half; the right side loses, the left side runs on to the next opponent
const SPOTS = [[[0, 8.6], [-3.6, 4.6], [3.6, 4.4], [-5.3, -0.6], [0, 0], [5.3, -0.8], [-3.3, -5.8], [3.3, -6]], [[0, 5], [-3.6, 0.6], [3.6, 0.4], [0, -4]], [[-3, 2.4], [3, 2.2]], [[0, 3.4]]];
const at = (i, r) => { const h = SPOTS[r].length, s = i < h ? -1 : 1, [x, z] = SPOTS[r][i % h]; return [x + s * 1.2, z, s]; };
const lost = (i) => { for (let r = 0; r < 4; r++) if (i >= SPOTS[r].length) return r; return -1; };
const outAt = (i) => { const r = lost(i); return r < 0 ? null : KO[r] + (i % SPOTS[r].length) * 0.018; };
export default {
  duration: SCENES[3] - SCENES[2], mood: 'sunset', bloom: 0.3,
  setup(ctx) {
    const S = base(ctx, 2), { scene, THREE } = ctx;
    ctx.lights.hemi.intensity = 1.7;
    const wheel = createWheel({ radius: 2.6, standHeight: 5.2, weighted: true, faces: WHEELS_V2 }); wheel.root.position.set(0, ARENA_TOP, -1.2); scene.add(wheel.root);
    const men = viewers(scene, N), arms = men.map((m, i) => (i % 2 ? F.hammerKit(m, 'R') : F.bananaKit(m, 'R')));
    const cup = trophy(); scene.add(cup);
    const glow = new THREE.PointLight(0xffd070, 0, 16, 1.4); glow.position.set(0, 7, 5); scene.add(glow);
    const h = S.hud, count = [8, 4, 2, 1].map((n) => big(h, `เหลือ ${n} คน`, { size: 130, color: n === 1 ? '#ffd84a' : '#fff', stroke: '#7a0a0a', strokeWidth: 22 }, { y: 1640 }));
    return { ...S, wheel, men, arms, cup, glow, bursts: Array.from({ length: 8 }, (_, i) => softBurst(scene, { seed: 11 + i, count: 36 }, 0.14)), conf: confetti(scene, { count: 260, center: [0, 0, 0], area: [16, 12], height: 14, size: 0.3, start: B.champ + 0.1 }), count,
      rule: big(h, 'กติกาใหม่!', { size: 140 }, { y: 1640 }), ten: big(h, '16 คน', { size: 190, color: '#fff', stroke: '#4a0c8a', strokeWidth: 28 }, { y: 1640 }), champ: big(h, 'แชมป์ประจำสัปดาห์!', { size: 118, bg: '#5b1fb8', border: '#ffc94a', pad: 28, radius: 32 }, { y: 640 }) };
  },
  update(tt, { camera, actions: A, lib, THREE }, S) {
    const t = tt + S.T0; S.arena.update(t);
    const gone = A.progress(t, B.fight - 0.05, B.fight + 0.35); S.wheel.update(t, { angle: -t * 1.2 - 9 * A.progress(t, B.spin - 0.1, B.fight + 0.3, A.ease.out), speed: 4, face: 2, show: 1 - gone });
    const k = A.progress(t, B.fight - 0.15, B.fight + 0.25, A.ease.inOut), won = A.progress(t, 13.3, 13.65);
    S.men.forEach((m, i) => {
      const out = outAt(i), e = out ? t - out : -1, last = lost(i) < 0 ? 3 : lost(i);
      // run to this round's opponent, starting right after the previous knock-out
      let [x, z] = ring(i), s = i < 8 ? -1 : 1, run = 0, dx = 0, dz = 1;
      for (let q = 0; q <= last; q++) { const t0 = q ? KO[q - 1] + 0.06 : B.fight - 0.15, p = A.progress(t, t0, t0 + (q ? 0.22 : 0.4), A.ease.inOut), to = at(i, q); if (p > 0) { if (p < 1) { run = 1; dx = to[0] - x; dz = to[1] - z; } x = A.lerp(x, to[0], p); z = A.lerp(z, to[1], p); s = to[2]; } }
      m.root.visible = !(e > 0.55); if (!m.root.visible) return;
      const wp = A.progress(t, B.spin + 0.1 + i * 0.02, B.spin + 0.4 + i * 0.02); S.arms[i].set(i === CH ? wp * (1 - won) : wp);
      m.root.position.set(i === CH ? A.lerp(x, 0, won) : x, ARENA_TOP, z); m.root.rotation.set(0, A.lerp(Math.atan2(-x * 0.5, 14), s < 0 ? Math.PI / 2 : -Math.PI / 2, k), 0); m.root.scale.setScalar(1);
      if (i === CH) m.root.rotation.y = A.lerp(m.root.rotation.y, 0, won);
      let pose;
      if (e > 0) { m.root.position.y += Math.sin(Math.min(1, e / 0.55) * Math.PI) * 2.4 + e * 3; m.root.position.x += -Math.sin(m.root.rotation.y) * e * 9; m.root.rotation.z = s * e * 7; m.root.scale.setScalar(Math.max(0.01, 1 - (e / 0.55) ** 2)); pose = A.POSES.shocked; }
      else if (k <= 0) pose = i % 2 ? A.POSES.fightReady : A.POSES.alert;
      else if (run && Math.hypot(dx, dz) > 0.8) { m.root.rotation.y = Math.atan2(dx, dz); pose = A.walk(t, { speed: 2.8, run: true }); }
      else if (i === CH && t > 13.25) pose = A.poseAt([[13.25, 'fightReady'], [13.65, 'relaxed'], [B.champ, 'relaxed'], [B.champ + 0.25, 'victory']], t);
      else { const u = Math.sin(t * 13 + (s < 0 ? 0 : Math.PI) + i * 0.6); pose = A.blendPose({ ...A.POSES.fightReady, shoulderR: [-2.7, 0, -0.2], elbowR: [-0.4, 0, 0] }, { ...A.POSES.fightReady, shoulderR: [-0.9, 0, 0.15], elbowR: [0, 0, 0], torso: [0.3, 0.2, 0] }, 0.5 + 0.5 * u); }
      m.setPose(A.addPose(pose, A.idle(t + i * 0.8, 1.4))); m.setExpression(e > 0 ? 'scared' : i === CH && t > 13.4 ? 'happy' : 'determined', A.isBlinking(t, i));
    });
    if (t > B.champ) S.men[CH].root.position.y = ARENA_TOP + Math.abs(Math.sin((t - B.champ) * 5)) * 0.55 * Math.max(0, 1 - (t - B.champ) / 2.2);
    // hits: every knock-out fires the next burst; clashes before that
    const ev = [...SPOTS[0].map(([x, z], p) => [B.fight + 0.3 + p * 0.03, x, z, 0xffa040]), ...S.men.map((_, i) => [outAt(i), ...at(i, Math.max(0, lost(i))).slice(0, 2), 0xff5a3a]).filter((e) => e[0])].sort((a, b) => a[0] - b[0]);
    S.bursts.forEach((b, j) => { const mine = ev.filter((_, n) => n % 8 === j && ev[n][0] <= t).pop(); b.update(t, mine ? mine[0] : null, mine ? new THREE.Vector3(mine[1], ARENA_TOP, mine[2]) : new THREE.Vector3(), mine ? mine[3] : 0xffffff, 0.45); });
    // the cup comes down into the champion's hands
    const c = A.progress(t, B.champ - 0.15, B.champ + 0.3, A.ease.out); S.cup.visible = c > 0; S.cup.scale.setScalar(1.25); S.cup.position.set(0, A.lerp(15, 6.7, c) + S.men[CH].root.position.y, 5.2); S.cup.rotation.y = Math.sin(t * 2.2) * 0.5 + (1 - c) * 6;
    S.glow.intensity = c * 1.2; S.conf.update(t);
    lib.cameraAt(camera, [[9.1, { pos: [-2.5, 27, 31], look: [0, 1.5, -1], fov: 46 }], [10.7, { pos: [1.2, 26, 30], look: [0, 1.5, -1], fov: 46 }, A.ease.linear], [11.4, { pos: [1.5, 28, 26], look: [0, 1.2, 0.6], fov: 46 }], [12.0, { pos: [1, 27, 25.5], look: [0, 1.2, 0.6], fov: 46 }, A.ease.linear], [12.35, { pos: [0.5, 22, 24], look: [0, 1.8, 0.4], fov: 46 }, A.ease.linear], [12.75, { pos: [-1, 14, 24], look: [0, 3, 1], fov: 44 }], [13.15, { pos: [-2, 9.5, 23], look: [0, 3.8, 1.5], fov: 44 }, A.ease.linear], [13.8, { pos: [-1.6, 5, 24], look: [0, 6, 3], fov: 40 }], [16.3, { pos: [1.6, 4.4, 21.5], look: [0, 6, 3], fov: 40 }, A.ease.linear]], t);
    shake(camera, t, B.fight + 0.3, 0.28); KO.forEach((x) => shake(camera, t, x, 0.14, 0.2)); shake(camera, t, B.champ + 0.1, 0.15);
    pop(S.rule, t, 9.3, 10.05, -0.03); pop(S.ten, t, B.ten, 11.7, 0.03);
    S.count.forEach((c2, i) => { const on = t >= KO[i] && t < (KO[i + 1] ?? B.champ - 0.05); c2.set({ scale: on ? c2.fit * (1 + 0.25 * Math.max(0, 1 - (t - KO[i]) / 0.12)) : 0 }); });
    pop(S.champ, t, B.champ, null, -0.02); S.subs(t, { hide: t > B.champ - 0.2 });
  },
};
