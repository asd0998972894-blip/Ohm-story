// Scene 5 (1:30-1:48): rounds 14-16. The biggest fireball, both nearly out, stone pillars, and the cat ends it.
import * as THREE from 'three';
import { makeFight, PO, mixPose, env, V, TOP, clamp01, lerp, ease, two, one } from './fight.js';
import * as A from '../../lib/actions.js';
import * as X from '../../lib/battle_fx.js';
import * as F2 from '../../lib/forms_v2.js';
import { kf } from './cast.js';
import { T0, T1, REV, REV2, hitTime } from './timeline.js';

const H = (id) => hitTime('s5', id);
const boom = H('R14.fire'), thrown = boom - 0.42, spike = H('R16.rock'), slam = spike - 0.2, claw = H('R16.cat'), ko = H('R16.ko'), win = T0('f19');
const BIG = 1.55, big = { s: BIG, wake: 1 };
const leap = T0('f17') + 0.95;                                    // the cat takes off (slow motion until it lands on เรด)
const lifted = (t) => { const a = t - spike; return a < 0 ? 0 : a < 1.25 ? Math.max(0, 14 * a - 11.2 * a * a) : 0; };   // เรด thrown up by the pillars, lands 1.25 s later

const flyCat = (t, { K, R, M }) => { const k = clamp01((t - leap) / (claw - leap)); M.puddle = 0; K.at = [lerp(1.8, 0.1, k), 3.6 + Math.sin(Math.PI * (0.2 + k * 0.62)) * 2.1, lerp(2.4, -4.9, k)]; K.ry = Math.PI + 0.06; K.rx = lerp(-0.35, 0.22, k); K.scale = 1.15; K.set = { leap: 1, claw: 1, meow: 1, blink: false }; R.pose = { ...PO.kneel, head: [-0.5, 0, 0] }; R.expr = 'surprised'; R.hang = 1; R.add = {}; R.rage = 0; R.smoke = 0.25; R.adv = 0; };

const beats = [
  // 1 all the fire he has left
  { t: 0, man: [0, 6], red: [0, -5], noFire: true, catSide: -1, cam: one([4.6, 1.3, 4.0], () => [0, 6.0, -5], 13, { p2: [4.0, 1.1, 3.0], h2: 15.5, y: 6 }), shake: 0.09, shakeK: (t) => clamp01(t / 0.7),
    act(t, { R }) { const k = ease.out(clamp01(t / 0.25)); R.pose = mixPose(PO.batGuard, { ...PO.rockLift, shoulderL: [-2.9, 0, 0.35], shoulderR: [-2.9, 0, -0.35], torso: [-0.12, 0, 0] }, k); R.bat = 0; R.rage = 1; R.fire = 1; R.expr = 'angry'; } },
  // 2 the critical fire
  { t: thrown - 0.02, man: [0, 5], red: [0, -5.4], ...big, noFire: true, catSide: -1, cam: two([10.6, 6.0, 12.0], [11.2, 5.4, 11.0], { fill: 0.5, min: 62, max: 84, y: 5.2 }), shake: 0.05,
    act(t, { M, R }) { const k = ease.out(clamp01((t - thrown) / 0.14)), a = t - boom; R.pose = mixPose(PO.rockLift, PO.rockThrow, k); R.bat = 0; R.fire = 1 - k * 0.5; R.rage = 1; R.expr = 'angry'; if (a > 0) { M.pose = mixPose(PO.shield, PO.hurt, ease.out(clamp01(a / 0.15))); M.expr = 'scared'; M.back = 3.2 * (1 - Math.exp(-4 * a)); M.hits.push([boom, 0.5]); M.jitter = 0.12 * Math.exp(-2 * a); } else M.expr = 'surprised'; } },
  // round 14 and 15, everybody hits everybody
  { t: H('R14.frog') - 0.16, man: [0, 4.4], red: [0, -4], ...big, cam: two([13.6, 4.4, 3.4], [13.4, 4.4, 2.0], { fill: 0.6, y: 4.2, max: 82 }) },
  { t: H('R14.cat') - 0.13, man: [0, 5], red: [0, -4], ...big, cam: one([5.4, 4.6, 5.6], 'red', 9.4, { h2: 8.6, y: 4.1 }) },
  { t: H('R15.bat') - 0.22, man: [0, 4.4], red: [0, -0.7], ...big, dash: 4, cam: two([10.2, 1.6, -8.2], [9.8, 1.8, -7.2], { fill: 0.5, y: 4.6 }) },
  { t: H('R15.bow') - 0.17, man: [0, 4.6], red: [0, -3], ...big, cam: two([13.4, 4.2, 4.6], [13.2, 4.2, 3.8], { fill: 0.58, y: 4.4, max: 82 }) },
  { t: H('R16.fire') - 0.17, man: [0, 4], red: [0, -3.8], ...big, fireDur: 0.32, fireW: 2, cam: two([5.8, 7.2, -14.4], [5.4, 6.9, -13.6], { fill: 0.46, y: 4.4 }) },
  { t: H('R16.frog') - 0.13, man: [0, 4.0], red: [0, -4], ...big, cam: two([13.4, 3.2, 2.4], [13.2, 3.0, 1.4], { fill: 0.58, y: 4.0, max: 82 }) },
  // 3 both out of breath
  { t: T0('f15') - 0.1, man: [0, 9], red: [0, -9], ...big, catSide: -1, split: one([2.4, 2.9, -1.6], 'red', 6.2, { h2: 5.2, y: 4.0, max: 60 }), cam: one([2.8, 4.6, 0.4], 'man', 7.6, { h2: 6.4, y: 4.0 }), lamp: [2.0, 7.0, 3.6, 14],
    act(t, { M, R, G }) { const b = Math.sin(t * 7.5), c = Math.sin(t * 7.5 + 1.2); M.pose = { ...PO.pant, torso: [0.5 + b * 0.07, 0, 0], head: [-0.12 - b * 0.06, 0, 0] }; R.pose = { ...PO.pant, torso: [0.5 + c * 0.08, 0, 0], head: [-0.12 - c * 0.07, 0, 0] }; M.add = R.add = {}; R.hang = 1; M.bow = 0; M.expr = R.expr = 'sad'; R.rage = 0.1; M.power = 0.5; M.tag = 0; M.drip = 1; } },
  // 4 แมน slams the ground
  { t: T0('f16') - 0.12, man: [0, 5], red: [0, -5], ...big, catSide: -1, cam: one([5.6, 1.6, -5.6], 'man', 15, { p2: [5.0, 1.4, -4.8], h2: 13.5, y: 4.2 }),
    act(t, { M }) { const up = env(t, 7.4, 7.62, slam - 0.1, slam); M.pose = mixPose(mixPose(PO.guard, PO.rockLift, up), PO.slam, ease.in(clamp01((t - slam + 0.1) / 0.1))); M.expr = 'angry'; M.y = 0.9 * env(t, 7.5, 7.7, slam - 0.12, slam); M.earth = 1; M.bow = 0; M.power = 1.5; } },
  // 5 the pillars throw เรด into the air
  { t: slam + 0.05, man: [0, 5.4], red: [0, -5.4], ...big, catSide: -1, noRock: true, cam: two([6.4, 2.2, -12.8], [6.9, 2.6, -11.6], { fill: 0.4, min: 64, y: 5.6, fol: 0 }), lamp: [3.0, 4.6, 0.6, 10], shake: 0.14, shakeK: (t) => Math.exp(-3 * (t - slam)),
    act(t, { M, R }) { M.pose = PO.slam; M.expr = 'angry'; M.bow = 0; M.earth = 1; const a = t - spike; R.adv = 0; if (a > 0) { R.y = lifted(t); R.z = -5.4 - 1.6 * clamp01(a / 1.25); R.pivot = 3; R.rx = -clamp01(a / 1.2) * Math.PI * 2; R.pose = PO.trip; R.expr = 'surprised'; R.jitter = 0.05; } } },
  // 6 seven HP left
  { t: spike + 1.2, man: [0, 6], red: [0, -7], ...big, catSide: -1, noRock: true, cam: one([4.6, 2.6, 0.6], 'red', 9, { p2: [3.6, 2.8, -0.6], h2: 6.8, y: 3.0 }),
    act(t, { R, M, G }) { const a = t - spike - 1.25, k = ease.out(clamp01(a / 0.12)); R.adv = 0; R.pose = mixPose(PO.trip, PO.kneel, k); R.y = 0; R.hang = 1; R.expr = a < 0.35 ? 'surprised' : 'sad'; R.hits.push([spike + 1.25, 0.32]); R.add = { torso: [Math.sin(t * 7) * 0.06, 0, 0], head: [Math.sin(t * 7 + 1) * 0.05, 0, 0] }; R.rage = 0; R.smoke = 0.5; } },
  // 7 "and the cat that looked useless..."
  { t: T0('f17') - 0.1, man: [0, 9], red: [0, -7], ...big, cam: one([4.0, 1.2, -1.4], () => [3.0, 1.75, 4.2], 6.0, { p2: [3.4, 1.0, 0.0], h2: 4.7 }),
    act(t, { K, R, G }) { R.show = false; R.smoke = 0; G.k = 0; K.at = [3.0, 0, 4.2]; K.ry = Math.PI; const l = 1 - clamp01((t - 11.05) / 0.12); K.set = { sit: 1, lick: l, alert: 1 - l, claw: 0, look: [-0.05, 0, 0], blink: l > 0.5 }; if (t > leap - 0.18) { const c = clamp01((t - leap + 0.18) / 0.18); K.set.sit = 0.35; K.at[1] = -0.12 * c; K.set.claw = c; } } },
  // 8 ... flies, in slow motion: first from the side, then from behind the cat with เรด looking up at it
  { t: leap, man: [0, 9], red: [0, -7], ...big, noCat: true, cam: (t, S) => { const c = S.K.at, k = clamp01((t - leap) / 0.85); return [[c[0] + lerp(5.6, 4.6, k), c[1] + lerp(-0.4, 0.5, k), c[2] - lerp(2.6, 5.0, k)], [c[0], c[1] + 1.5, c[2] - 0.5], 62]; }, act(t, S) { flyCat(t, S); } },
  { t: leap + 0.82, man: [0, 9], red: [0, -7], ...big, noCat: true, cam: (t, S) => { const c = S.K.at, k = clamp01((t - leap - 0.82) / (claw - leap - 0.82)); return [[c[0] + 3.4, c[1] - 0.5 + k * 0.4, c[2] + 6.6 - k * 1.2], [c[0] * 0.6 + 0.2, 5.7 - k * 0.3, -5.6], 58]; }, act(t, S) { flyCat(t, S); } },
  // 9 critical
  { t: claw, man: [0, 9], red: [0, -7], ...big, noCat: true, cam: one([3.4, 4.0, 0.4], 'red', 7.4, { p2: [3.0, 3.8, -0.2], h2: 6.6, y: 4.0 }), shake: 0.03,
    act(t, { K, R, G }) { const a = t - claw; R.adv = 0; R.hang = 1; R.rage = 0; R.smoke = 0.4; R.pose = mixPose({ ...PO.kneel, head: [-0.5, 0, 0] }, { ...PO.kneel, torso: [-0.25, 0.3, 0.1], head: [-0.3, 0.5, 0.25], shoulderL: [-1.2, 0, 1.0], shoulderR: [-0.8, 0, -1.1] }, ease.out(clamp01(a / 0.1))); R.expr = 'surprised'; R.jitter = 0.1 * Math.exp(-3 * a); const p = clamp01(a / 0.55); K.at = [lerp(0.1, 3.6, ease.out(p)), Math.max(0, 5.2 - 0.2 * a + 1.2 * Math.sin(Math.PI * p) - 6.4 * p * p), lerp(-5.8, -4.4, p)]; K.ry = lerp(Math.PI, Math.PI * 2 + 0.5, ease.inOut(p)); K.set = p < 1 ? { leap: 0.6, claw: 1, meow: 0.6, blink: false } : { sit: 1, lick: clamp01((a - 0.8) / 0.15) }; } },
  // 10 เรด falls
  { t: REV2('f18') - 0.14, man: [0, 9], red: [0, -6], ...big, noCat: true, cam: one([8.4, 2.4, -1.4], () => [0, 2.6, -8.4], 11, { p2: [7.8, 2.0, -2.0], h2: 9.6 }),
    act(t, { K, R, G }) { const k = ease.in(clamp01((t - ko + 0.38) / 0.38)), a = t - ko; R.adv = 0; R.rage = 0; R.smoke = 0.3 * (1 - clamp01(a)); R.demon = 1; R.pose = mixPose({ ...A.POSES.stand, torso: [-0.1, 0, 0], shoulderL: [0, 0, 0.5], shoulderR: [0, 0, -0.5] }, PO.lying, k); R.rx = -Math.PI / 2 * k; R.y = 0.62 * k + (a > 0 ? Math.abs(Math.sin(Math.min(1, a / 0.3) * Math.PI)) * 0.4 : 0); R.bat = 0; R.expr = a > 0 ? 'sad' : 'surprised'; R.blink = a > 0.02; R.add = {}; K.at = [3.0, 0, -2.6]; K.ry = -2.5; K.set = { sit: 1, lick: clamp01((t - ko - 0.3) / 0.15) };
      const h = clamp01((t - ko + 0.15) / 1.0), n = h * 3, hp = Math.abs(Math.sin(n * Math.PI)); G.at = [lerp(1.6, 6.4, h), hp * 1.3, lerp(-7.4, -9.6, h)]; G.ry = 1.9; G.hop = hp; if (h <= 0) G.at = [1.6, 1.0, -7.2]; } },
  // 11 the winner, and the real hero held up to the sky
  { t: win - 0.18, man: [0, 4], red: [-4.2, -5], noCat: true, cam: one([3.0, 2.4, -6.4], 'man', 13, { p2: [-1.6, 2.6, -6.2], h2: 11.4, y: 5.5 }),
    act(t, { M, R, K, G }) { const a = t - win, k = ease.back(clamp01((a + 0.1) / 0.3)); M.pose = A.addPose({ ...PO.lift, torso: [-0.05, 0, 0], head: [-0.06, 0, 0] }, { hipsY: Math.abs(Math.sin(a * 6)) * 0.12 }); M.add = {}; M.expr = 'happy'; M.bow = 0; M.tag = 0; M.liftCat = k; M.wake = 0; M.bulk = 1; M.s = 1; R.show = false; R.smoke = 0; R.bat = 0; G.k = 0; K.set = { held: 1, sit: 0, alert: 1, meow: env(a, 0.55, 0.65, 0.95, 1.05), look: [-0.2, 0, Math.sin(t * 3) * 0.1], blink: Math.sin(t * 1.9) > 0.92 }; } },
];

export default makeFight('s5', {
  beats, stops: [H('R15.bat'), [claw, 0.22, 0.2]],
  lines: [[boom - 0.02, boom + 0.35, 0.7], [H('R15.bat') - 0.05, H('R15.bat') + 0.22, 0.7], [slam, slam + 0.4, 0.8], [claw - 0.02, claw + 0.45, 0.9]],
  flashes: [[boom, 0.55, 0.22, 0xffb050], [H('R16.fire') - 0.03, 0.18, 0.12, 0xffa040], [slam, 0.25, 0.1], [claw, 0.75, 0.12], [win, 0.35, 0.2, 0xfff2c0]],
  big: { claw },
  texts: [
    { t: boom + 0.05, d: 0.7, text: 'คริติคอล!', y: 540, style: { size: 190 } },
    { t: claw + 0.05, d: 0.75, text: 'คริติคอล!', y: 540, style: { size: 205 } },
    { t: spike + 1.35, d: 0.95, text: 'เลือดเหลือ 7!', y: 520, rot: 0, style: { size: 130, color: '#ff8a7a', stroke: '#3a0608', strokeWidth: 22 } },
    { t: win, d: 9, text: 'แมนชนะ!', y: 520, rot: 0, style: { size: 215, color: '#ffe14a', stroke: '#0a5a2a', strokeWidth: 28 } },
  ],
  spikes: Array.from({ length: 9 }, (_, i) => ({ t: slam + 0.01 + i * 0.021, x: (i % 2 ? 0.8 : -0.8) * (i < 8 ? 1 : 0), z: 2.2 - i * 0.98, h: 1.2 + i * 0.4, r: 0.62 + i * 0.1, lean: [0, -0.22], out: spike + 0.8 })),
  hpShow: (t) => 1 - ease.in(clamp01((t - win + 0.1) / 0.3)),
  setup({ scene }) { return { ball: X.createFireball(scene), confetti: X.createConfetti(scene, { area: 9 }) }; },
  fx({ fx, rings }) {
    const c = V(0, 5.6, 4.2);
    fx.puffs.add({ t: boom, dur: 0.25, n: 64, at: c, r: 1.5, spread: 9, v: [0, 5, 4], life: 1.4, size: [1.6, 4.4], color: 0x9a948c, alpha: 0.2 }); fx.sparks.add({ t: boom, n: 130, at: c, spread: 17, v: [0, 4, 0], grav: 7, life: 1.0, size: [0.7, 0.08], color: 0xffc860, color2: 0xff4a10, alpha: 1 }); fx.drops.add({ t: boom, n: 26, at: c, speed: 8, up: 8, size: [0.16, 0.5], life: 1.7 }); fx.stones.add({ t: boom, n: 14, at: c, speed: 6, up: 6, size: [0.12, 0.36], life: 1.7 });
    rings.push({ t: boom, at: V(0, TOP + 0.06, 5), r: 11, dur: 0.7, color: 0xff9040 }, { t: slam, at: V(0, TOP + 0.06, 3), r: 8, dur: 0.5 }, { t: ko, at: V(0, TOP + 0.06, -9), r: 6, dur: 0.6 });
    for (let i = 0; i < 8; i++) { fx.puffs.add({ t: slam + 0.02 + i * 0.022, n: 9, at: V(0, TOP + 0.4, 2 - i), flat: true, spread: 5, v: [0, 3, 0], life: 1.1, size: [0.9, 2.8], color: 0xb8a48c, alpha: 0.42 }); fx.stones.add({ t: slam + 0.02 + i * 0.022, n: 6, at: V(0, TOP + 0.5, 2 - i), speed: 5, up: 8, size: [0.12, 0.42], life: 1.7 }); }
    fx.puffs.add({ t: spike + 1.25, n: 30, at: V(0, TOP + 0.3, -7), flat: true, spread: 7, life: 1.0, size: [0.9, 2.8], color: 0xb8a48c, alpha: 0.42 });
    fx.puffs.add({ t: ko, n: 54, at: V(0, TOP + 0.3, -9), r: 1.4, flat: true, spread: 8, v: [0, 1.5, 0], life: 1.4, size: [1, 3.4], color: 0xb8a48c, alpha: 0.42 });
  },
  after(t, S, { cast, extra, pool, camera }) {
    // the giant fireball: grows over เรด's hands, flies, bursts on แมน
    const { M, R, b } = S, top = V(R.x, TOP + 10.6, R.z), g = ease.out(clamp01(t / 0.7)), p = clamp01((t - thrown - 0.06) / (boom - thrown - 0.06)), hit = V(0, TOP + 5.2, 4), burst = clamp01((t - boom) / 0.18);
    const pos = top.clone().lerp(hit, ease.in(p) * 0.4 + p * 0.6), r = t < boom ? 0.4 + 2.5 * g + Math.sin(t * 30) * 0.05 : 2.9 + burst * 2.6; extra.ball.set(t, pos, t < boom + 0.18 ? r : 0, t < boom ? 1 : 1 - burst, p > 0 ? V(0, -2, 9) : V());
    if (t < boom + 0.6) pool.set(0, t < boom ? pos.clone().add(V(4.5, -1, -1)) : hit.clone().add(V(3, 1, 3)), 0xff7a2a, t < boom ? 50 * g : 120 * (1 - clamp01((t - boom) / 0.6)), 26);
    // the cat held up by แมน: both palms under its arms
    if (M.liftCat) { const L = F2.palm(cast.man, 'L'), Rr = F2.palm(cast.man, 'R'), c = cast.kit.cat.group, m = L.add(Rr).multiplyScalar(0.5); c.position.set(m.x, m.y - 0.55 + Math.sin(t * 6) * 0.05, m.z - 0.15); c.rotation.set(0, Math.PI, Math.sin(t * 3.2) * 0.1, 'YXZ'); c.scale.setScalar(1.18 * M.liftCat); }
    extra.confetti.update(t, win, V(0, TOP, 4)); if (t > win - 0.2) pool.set(0, V(0, 6, -3), 0xffe0a0, 30, 18);
  },
});
