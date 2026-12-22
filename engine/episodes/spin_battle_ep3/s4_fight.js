// Scene 4 (1:02-1:30): round 7 critical -> แมน nearly falls -> second form -> even fight -> เรด shouts -> the cat saves แมน (round 13).
import * as THREE from 'three';
import { makeFight, PO, mixPose, env, V, TOP, clamp01, lerp, ease, two, one } from './fight.js';
import * as A from '../../lib/actions.js';
import * as X from '../../lib/battle_fx.js';
import * as TW from '../../lib/toonworld.js';
import { glowSprite } from '../../lib/forms.js';
import { kf } from './cast.js';
import { T0, T1, REV, REV2, hitTime } from './timeline.js';

const H = (id) => hitTime('s4', id);
const crit = H('R7.bat'), fall = crit + 0.66, ult = H('R7.ult'), wave = H('R7.awaken'), shout = REV('f11'), dodge = H('R13.dodge'), clang = dodge + 0.06;
const BIG = 1.55, WALL = 15.5;                                   // แมน's size in the second form; z of the pillar behind him
const run = (t, sp = 2.1) => A.walk(t, { run: true, speed: sp });
const flyZ = (t) => lerp(3.4, WALL, ease.out(clamp01((t - crit) / (fall - crit))) * 0.35 + clamp01((t - crit) / (fall - crit)) * 0.65);
const knocked = (t, M) => { if (t < crit) return; const k = clamp01((t - crit) / (fall - crit)); M.back = 0; M.z = flyZ(t); M.y = Math.sin(Math.PI * Math.min(1, k * 1.1)) * 1.3 * (k < 1 ? 1 : 0) + (k >= 1 ? -0.14 : 0); M.rx = -0.35 * Math.sin(Math.PI * k); M.pose = mixPose(PO.fly, PO.slump, ease.inOut(clamp01((t - fall - 0.03) / 0.3))); M.expr = 'scared'; M.tag = 0; M.puddle = k < 1 ? 0 : 1; M.bow = 0; if (k >= 1) M.hits.push([fall, 0.5]); };
const down = (M) => { M.pose = PO.slump; M.y = -0.14; M.floor = -0.14; M.z = WALL; M.add = {}; M.bow = 0; M.tag = 0; };
const big = { s: BIG, wake: 1 };

const beats = [
  // 1 เรด winds up with everything he has
  { t: 0, man: [0, 11], red: [0, -1.2], catSide: -1, cam: one([2.6, 1.3, 7.4], 'red', 10.5, { p2: [1.7, 1.1, 6.4], h2: 7.8, y: 4.0, y2: 4.4 }), shake: 0.05, shakeK: (t) => clamp01(t / 1.2),
    act(t, { R, G }) { G.at = [2.6, 0, -2.2]; G.ry = 0.2; const k = ease.out(clamp01((t - 0.15) / 0.35)); R.swing = k; R.u = 0; R.pose = mixPose(R.pose, { ...PO.batGuard, torso: [0.1, -0.95, 0], head: [-0.05, 0.85, 0], hipL: [-0.6, 0, 0.16], kneeL: [0.55, 0, 0], hipR: [0.5, 0, -0.16], hipsY: -0.3 }, k); R.rage = k; R.fire = k * 0.8; R.jitter = 0.04 * k; } },
  // 2 the critical hit, almost frozen in time
  { t: crit - 0.3, man: [0, 3.4], red: [0, -1.1], dash: 3.4, swooshColor: 0xff5a30, cam: two([12.6, 2.6, 6.2], [13.0, 2.8, 8.0], { fill: 0.5, y: 3.9, fol: 0.35 }), act(t, { M, R }) { R.rage = 1; R.fire = 0.8; knocked(t, M); } },
  // 3 into the pillar
  { t: crit + 0.36, man: [0, 14], red: [0, -1], cam: one([8.6, 3.2, 7.0], () => [0, 3.6, 14.6], 12.5, { p2: [8.0, 3.0, 7.6], h2: 11 }), act(t, { M }) { knocked(t, M); } },
  // 4 he can't get up; the cat comes running
  { t: T0('f7') - 0.06, man: [0, WALL], red: [0, 0], cam: one([6.0, 3.4, 4.4], () => [-1.0, 2.5, 14.6], 12.5, { p2: [5.0, 2.8, 5.4], h2: 10 }), shake: 0.02,
    act(t, { M, K }) { down(M); M.expr = 'sad'; M.blink = Math.sin(t * 3) > 0.7 || A.isBlinking(t); M.puddle = 1 + 0.35 * clamp01((t - 2.6) / 1.2); M.add = { torso: [Math.sin(t * 5) * 0.05, 0, 0] }; const k = clamp01((t - 2.7) / 0.65); K.at = [lerp(-4.6, -2.3, k), 0, lerp(6.4, 12.4, k)]; K.ry = lerp(0.48, 1.0, k); K.set = k < 1 ? { run: 1 } : { sit: 1, look: [-0.15, 0, 0.2 * Math.sin(t * 4)] }; } },
  // 5 เรด walks in to finish it
  { t: REV('f7') - 0.05, man: [0, WALL], red: [0, 2], cam: one([3.4, 1.3, 12.6], 'red', 9.4, { p2: [3.0, 1.2, 12.4], h2: 8.6, y: 3.8, dx: 0.03 }),
    act(t, { M, R, K }) { down(M); K.at = [-2.7, 0, 13]; const w = A.walk(t, { speed: 0.95 }); R.adv = (t - REV('f7')) * 2.4; R.pose = { ...w, shoulderR: undefined, elbowR: undefined, torso: [0.05, Math.sin(t * 6) * 0.06, 0] }; delete R.pose.shoulderR; delete R.pose.elbowR; R.expr = 'smirk'; R.rage = 0.8; R.add = {}; } },
  // 6 แมน opens his eyes
  { t: T0('f8') - 0.35, man: [0, WALL], red: [0, 8], cam: one([2.6, 2.5, 8.8], () => [0, 2.7, 15.3], 7.0, { p2: [2.0, 2.2, 9.6], h2: 4.8 }), shake: 0.06, shakeK: (t) => clamp01((t - 5.9) / 0.8),
    act(t, { M, R, K, G }) { down(M); R.show = false; R.smoke = 0; G.k = 0; K.at = [-2.7, 0, 13]; const k = ease.inOut(clamp01((t - 5.85) / 0.45)); M.pose = mixPose(PO.slump, { ...PO.slump, torso: [0.05, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.4], elbowL: [-1.2, 0, 0], shoulderR: [-0.4, 0, -0.4], elbowR: [-1.2, 0, 0] }, k); M.expr = t < 5.95 ? 'sad' : 'angry'; M.blink = t < 5.85; M.jitter = 0.05 * k; M.earth = k; } },
  // 7 SECOND FORM
  { t: ult - 0.09, man: [0, 14.4], red: [0, 4], cam: one([6.2, 1.5, 3.6], () => [0, 5.4, 14.0], 13.5, { p2: [5.4, 1.1, 1.8], h2: 18, e: ease.out }), shake: 0.12, shakeK: (t) => 1 - clamp01((t - ult) / 1.7),
    act(t, { M, R, K, G }) { G.k = 0; const a = t - ult, g = clamp01(a / 1.05), wob = Math.exp(-3 * Math.max(0, a - 0.7)) * Math.sin(Math.max(0, a - 0.7) * 16) * 0.09; M.floor = 0; M.z = lerp(WALL, 13.6, ease.out(clamp01(a / 0.4))); M.s = lerp(1, BIG, ease.inOut(g)) * (1 + wob); M.bulk = 1 + 0.9 * g; M.wake = clamp01((a - 0.45) / 0.65); M.bow = 0; M.tag = 0;
      M.pose = mixPose(mixPose(PO.kneel, { torso: [-0.25, 0, 0], head: [-0.35, 0, 0], shoulderL: [0.1, 0, 1.15], elbowL: [-0.9, 0, 0], shoulderR: [0.1, 0, -1.15], elbowR: [-0.9, 0, 0], hipL: [-0.1, 0, 0.32], hipR: [0, 0, -0.32], hipsY: -0.14 }, ease.out(clamp01(a / 0.45))), PO.guard, ease.inOut(clamp01((a - 1.45) / 0.4))); M.expr = 'angry'; M.jitter = 0.08 * (1 - clamp01((a - 0.9) / 0.3)); M.power = 1 + 1.4 * (1 - clamp01((a - 1) / 0.6));
      R.show = false; R.smoke = 0; K.at = [-4.2, 0, 11.6]; K.ry = 1.6; K.set = { sit: 0.6, alert: 1, look: [-0.5, 0, 0] }; } },
  // 8 the shock wave pushes เรด away while the HP bar runs back up
  { t: wave - 0.12, man: [0, 7.0], red: [0, 0.6], ...big, catSide: -1, cam: two([6.8, 2.8, -13.2], [6.2, 2.4, -12.6], { fill: 0.54, min: 50, max: 80, y: 5.4, y2: 5.2, fol: 0, b: [0, -3.6] }), lamp: [3.2, 7.4, 1.0, 14], shake: 0.05,
    act(t, { M, R }) { const k = ease.out(clamp01((t - wave) / 0.8)); R.adv = -5.4 * k; R.pose = mixPose(PO.batGuard, { ...PO.shield, torso: [0.35, 0, 0] }, env(t, wave, wave + 0.1, wave + 0.9, wave + 1.2)); R.expr = 'surprised'; M.pose = mixPose({ torso: [-0.2, 0, 0], head: [-0.2, 0, 0], shoulderL: [-0.1, 0, 1.3], elbowL: [-0.6, 0, 0], shoulderR: [-0.1, 0, -1.3], elbowR: [-0.6, 0, 0], hipL: [-0.1, 0, 0.3], hipR: [0, 0, -0.3], hipsY: -0.1 }, PO.guard, clamp01((t - wave - 0.8) / 0.4)); M.plus = (t - wave) % 0.95; M.bow = 0; M.power = 1.6; } },
  { t: REV('f9') + 0.12, man: [0, 5], red: [0, -7], ...big, cam: one([7.0, 1.5, -8.5], 'man', 15.5, { p2: [6.0, 1.7, -8], h2: 14, y: 4.6 }), lamp: [3.4, 7.6, -1.6, 16], shake: 0.1, shakeK: (t) => env(t, 10.02, 10.06, 10.1, 10.5),
    act(t, { M, K }) { const k = ease.in(clamp01((t - 9.75) / 0.3)), l = Math.sin(Math.PI * clamp01((t - 9.72) / 0.32)); M.z += 1.4 * (1 - k); M.pose = A.addPose(PO.guard, { hipL: [-0.9 * l, 0, 0], kneeL: [0.8 * l, 0, 0] }); M.expr = 'smirk'; K.set = { sit: 1, alert: 1, look: [-0.5, 0.6, 0] }; } },
  // 9 same HP on both sides: เรด above, แมน below, the bars in the middle
  { t: T0('f10') - 0.06, man: [0, 4.6], red: [0, -4.6], ...big, split: one([1.4, 4.4, 2.2], 'red', 4.6, { h2: 3.8, y: 5.35 }), cam: one([1.6, 7.4, -2.4], 'man', 6.4, { h2: 5.4, y: 5.45 }), lamp: [1.2, 9.0, 0.6, 10],
    act(t, { M, R }) { R.expr = 'angry'; R.rage = 0.6; M.expr = 'angry'; R.pose = { ...PO.batGuard, torso: [0.05, 0, 0], head: [0.05, 0, 0] }; M.pose = { ...PO.guard, torso: [0.05, 0, 0], head: [0.05, 0, 0] }; M.tag = 0; } },
  // 10 both charge
  { t: REV('f10') - 0.02, man: [0, 7.0], red: [0, -7.2], ...big, catSide: -1, cam: two([12.6, 4.0, 11.4], [13.6, 3.6, 7.4], { fill: 0.52, y: 4.2, max: 82, a: [0, 4.6], b: [0, -4.4] }),
    act(t, { M, R }) { const k = ease.in(clamp01((t - 12.44) / 0.74)); M.pose = mixPose(run(t, 1.9), PO.guard, 0.25); M.back = -4.2 * k; R.adv = 5.2 * k; R.pose = { ...run(t), torso: [0.3, 0, 0] }; delete R.pose.shoulderR; delete R.pose.elbowR; } },
  // rounds 8-11
  { t: H('R8.fire') - 0.14, man: [0, 4], red: [0, -3.8], ...big, fireDur: 0.3, fireW: 2, cam: two([6.0, 7.4, -14.6], [5.6, 7.0, -13.8], { fill: 0.46, y: 4.4 }) },
  { t: H('R8.rock') - 0.18, man: [0, 5.4], red: [0, -4], ...big, cam: two([13.8, 4.8, 3.6], [13.6, 4.6, 2.6], { fill: 0.58, y: 4.6, max: 84 }) },
  { t: H('R8.cat') - 0.12, man: [0, 5.4], red: [0, -4], ...big, cam: one([5.8, 4.8, 5.4], 'red', 9.4, { h2: 8.6, y: 4.1 }) },
  { t: H('R9.bat') - 0.2, man: [0, 4.4], red: [0, -0.7], ...big, dash: 4, cam: two([13.4, 3.4, 4.2], [13.2, 3.6, 5.0], { fill: 0.52, y: 4.3 }), act(t, { R }) { const a = t - H('R9.bat'); R.y = Math.max(0, 1.5 - 9 * a * a) * (a < 0.41 ? 1 : 0); } },
  { t: H('R9.bow') - 0.16, man: [0, 4.6], red: [0, -3], ...big, cam: two([7.0, 5.4, -13.4], [7.4, 5.2, -12.8], { fill: 0.5, y: 4.4 }) },
  { t: H('R10.fire') - 0.17, man: [0, 4], red: [0, -3.8], ...big, fireDur: 0.32, fireW: 2, cam: two([12.6, 2.2, 5.6], [12.8, 2.0, 4.6], { fill: 0.54, y: 5.0 }) },
  { t: H('R10.rock') - 0.17, man: [0, 4.4], red: [0, -4], ...big, cam: two([13.2, 4.6, -7.6], [12.6, 4.8, -9.0], { fill: 0.56, y: 4.2 }) },
  { t: H('R11.bat') - 0.18, man: [0, 4.4], red: [0, -0.7], ...big, dash: 4, cam: two([10.4, 1.6, -8.4], [10.0, 1.8, -7.4], { fill: 0.5, y: 4.6 }) },
  { t: H('R11.bow') - 0.17, man: [0, 5], red: [0, -4], ...big, cam: one([5.6, 3.6, 4.2], 'red', 9.6, { p2: [5.4, 3.4, 2.6], h2: 10, y: 3.9 }), act(t, { R }) { R.adv -= ease.in(clamp01((t - H('R11.bow') - 0.02) / 0.36)) * 5; } },
  // 11 เรด has nowhere left to go
  { t: T0('f11') - 0.06, man: [0, -5.5], red: [0, -15.3], ...big, cam: one([4.8, 3.4, -7.4], 'red', 10, { p2: [3.6, 3.2, -8.4], h2: 7.4, y: 3.9, y2: 4.4 }),
    act(t, { R, M }) { R.y = -0.14; const lk = Math.sin((t - 17.2) * 7.5) * 0.7 * (1 - clamp01((t - 18.05) / 0.15)), inh = env(t, 18.1, 18.45, 99, 100); R.pose = mixPose({ ...PO.shield, head: [-0.1, lk, 0], torso: [-0.12, lk * 0.2, 0], shoulderL: [-0.5, 0, 0.5], elbowL: [-0.8, 0, 0] }, PO.inhale, inh); R.expr = inh > 0.3 ? 'angry' : 'scared'; R.jitter = 0.035 * (1 - inh); R.rage = inh; R.hang = 1; } },
  // 12 the shout
  { t: shout - 0.06, man: [0, -4.6], red: [0, -15.3], ...big, shoutOpt: { len: 11, r1: 5.5, speed: 1.9 }, cam: two([11.8, 5.2, 3.6], [11.2, 4.8, 2.4], { fill: 0.54, y: 5.0 }), shake: 0.13,
    act(t, { R, M }) { R.y = -0.14; const k = clamp01((t - shout) / 0.12); R.pose = mixPose(PO.inhale, PO.shout, k); R.mouth = k; R.shout = k; R.expr = 'angry'; R.rage = 1; R.hang = 1; R.jitter = 0.05; M.expr = t > shout + 0.35 ? 'scared' : 'determined'; for (let i = 0; i < 6; i++) M.hits.push([shout + 0.35 + i * 0.13, 0.13]); } },
  { t: H('R12.scared') + 0.1, man: [0, -4.6], red: [0, -15.3], ...big, shoutOpt: { len: 11, r1: 6.5, speed: 1.9 }, cam: one([5.4, 5.6, -14.4], 'man', 12.5, { p2: [4.6, 5.8, -13.4], h2: 9.5, y: 4.4, y2: 4.9 }), lamp: [2.8, 7.4, -10, 18], shake: 0.1,
    act(t, { R, M }) { R.y = -0.14; const off = 1 - clamp01((t - T1('f11') - 0.25) / 0.2); R.pose = PO.shout; R.mouth = off; R.shout = off; R.hang = 1; M.expr = 'scared'; M.pose = mixPose(PO.hurt, PO.tremble, ease.inOut(clamp01((t - 19.9) / 0.4))); M.jitter = 0.07; for (let i = 0; i < 8; i++) M.hits.push([19.3 + i * 0.13, 0.12]); } },
  // 13 a giant hiding behind a small cat
  { t: T0('f12') - 0.12, man: [0, -3.4], red: [0, -15.3], ...big, cam: one([4.4, 2.8, -16.2], () => [0.2, 4.6, -4], 15, { p2: [3.6, 2.8, -15.4], h2: 12.6 }), lamp: [2.4, 8.2, -8.6, 22],
    act(t, { R, M, K, G }) { R.show = false; R.smoke = 0; G.k = 0; M.pose = PO.tremble; M.expr = 'scared'; M.jitter = 0.06; M.add = {}; M.bow = 0; M.tag = 0; for (let i = 0; i < 14; i++) M.hits.push([20.6 + i * 0.21, 0.09]); K.at = [0.5, 0, -8.2]; K.ry = 2.85; const y = env(t, 21.7, 21.95, 22.5, 22.7); K.set = y > 0.02 ? { sit: 1, yawn: y } : { sit: 1, lick: env(t, 20.7, 20.85, 21.45, 21.65), look: [0, 0.2, 0] }; } },
  // 14 ... and a very small stone
  { t: H('R12.rock') - 0.52, man: [0, 2.5], red: [0, -14.4], ...big, pebble: true, cam: one([4.4, 5.0, -5.6], 'red', 8.6, { p2: [3.8, 5.0, -6.4], h2: 7.4, y: 4.4 }),
    act(t, S) { const { R, M } = S, a = t - H('R12.rock'); M.pose = PO.flick; M.expr = 'scared'; R.pose = a < 0.05 ? PO.batGuard : A.addPose(PO.batGuard, { head: [-0.25 * Math.exp(-7 * Math.max(0, a)), 0, 0] }); R.adv = 0; R.expr = a < 0 ? 'smirk' : a < 0.3 ? 'neutral' : 'surprised'; if (a > 0.05 && a < 0.28) R.blink = Math.sin(a * 60) > 0.5; const c = t - H('R12.cat'); if (c > -0.02) R.pose = mixPose(R.pose, PO.clutch, env(c, -0.02, 0.05, 0.2, 0.42)); } },
  // 15 เรด charges again
  { t: T0('f13') - 0.08, man: [0, 14], red: [0, -4], ...big, cam: one([3.6, 1.8, 11], 'red', 10.5, { p2: [3.2, 1.7, 12], h2: 8.8, y: 3.8 }),
    act(t, { R, M }) { R.adv = (t - 24.4) * 8.2; R.pose = run(t, 2.2); R.rage = 1; R.swing = 1; R.u = 0; R.pose.torso = [0.25, -0.5, 0]; } },
  // 16 the cat shouts a warning
  { t: REV('f13') - 0.08, man: [0, 14], red: [0, 4], ...big, cam: one([5.6, 1.5, 4.6], () => [3.2, 1.5, 10.6], 5.6, { p2: [5.0, 1.4, 5.6], h2: 4.9 }),
    act(t, { M, R, K, G }) { R.show = false; R.smoke = 0; G.k = 0; const a = t - REV('f13'), hop = Math.abs(Math.sin(Math.max(0, a) * 9)) * 0.55 * clamp01(a / 0.05); K.at = [3.2, hop, 10.6]; K.ry = 2.75; K.set = { sit: 0.25, alert: 1, yawn: 0, claw: 0, look: [-0.12, 0, Math.sin(t * 24) * 0.06], blink: false }; K.shout = 1; M.pose = PO.tremble; M.expr = 'scared'; M.tag = 0; } },
  // 17 dodged! the bat hits the pillar
  { t: REV2('f13') - 0.2, man: [0, 14.1], red: [0, 12.2], ...big, dash: 5, cam: two([12.6, 4.6, 7.2], [12.0, 4.2, 7.8], { fill: 0.44, y: 4.2, a: [-1.2, 15.8], b: [-2.6, 10.6] }),
    act(t, { M, R, K }) { const k = ease.out(clamp01((t - dodge + 0.24) / 0.26)), a = t - clang; M.x = -4.9 * k; M.y = 0; M.rz = -0.3 * k; M.faceSet = true; M.ry = Math.PI; M.pose = mixPose(PO.tremble, { ...PO.slam, torso: [0.35, 0, -0.35], head: [-0.2, 0, 0], shoulderL: [-0.5, 0, 0.8], shoulderR: [-0.6, 0, -0.6], hipsY: -0.7 }, k); M.expr = a > 0 ? 'surprised' : 'scared'; M.tag = 0; K.at = [2.8, 0, 7.6]; K.ry = 0.1; K.set = { sit: 0.3, alert: 1 };
      R.faceSet = true; R.ry = 0; if (a > 0) { R.adv = 0; R.u = 0.5; R.swing = 1; R.jitter = 0.15 * Math.exp(-2.2 * a); R.expr = 'surprised'; R.pose = A.addPose({ ...PO.batGuard, torso: [0.12, 0, 0], head: [-0.1, 0, 0] }, { head: [0, 0, Math.sin(t * 90) * 0.12 * Math.exp(-2 * a)], torso: [0, 0, Math.sin(t * 84) * 0.05 * Math.exp(-2 * a)] }); } } },
  // 18 and one arrow for the road
  { t: H('R13.bow') - 0.2, man: [0, 6.4], red: [0, -2.6], ...big, cam: one([5.2, 4.2, 5.0], 'red', 9.4, { p2: [4.8, 4.2, 4.4], h2: 8.8, y: 4.0 }), act(t, { R }) { if (t < H('R13.bow')) { R.jitter = 0.06; R.expr = 'surprised'; } } },
];

export default makeFight('s4', {
  beats, stops: [[crit, 0.2, 0.3], H('R9.bat'), H('R11.bat')], eq: [T0('f10') - 0.06, REV('f10') - 0.05],
  lines: [[crit - 0.05, crit + 0.42, 0.85], [ult, ult + 0.7, 0.8], [H('R9.bat') - 0.05, H('R9.bat') + 0.22, 0.7], [H('R11.bat') - 0.05, H('R11.bat') + 0.22, 0.7], [REV('f10'), REV('f10') + 0.75, 0.7], [REV('f13'), REV('f13') + 0.45, 0.6]],
  flashes: [[crit, 0.3, 0.1], [ult - 0.03, 0.6, 0.24, 0xfff2c0], [H('R8.fire') - 0.03, 0.18, 0.12, 0xffa040], [H('R10.fire') - 0.03, 0.18, 0.12, 0xffa040], [clang, 0.3, 0.08]],
  texts: [
    { t: crit + 0.03, d: 0.75, text: 'คริติคอล!', y: 540, style: { size: 190 } },
    { t: ult + 0.3, d: 1.35, text: 'ร่างที่สอง!', y: 470, rot: 0, style: { size: 185, color: '#ffe14a', stroke: '#0a5a2a', strokeWidth: 26 } },
    { t: REV('f10') + 0.02, d: 0.65, text: 'ผลัดกันตี!', y: 560, style: { size: 150, color: '#ffffff', stroke: '#8a1408' } },
    { t: REV('f13') + 0.02, d: 0.42, text: 'เหมียว!!', y: 520, rot: 0.08, style: { size: 200, color: '#ffffff', stroke: '#c8661a', strokeWidth: 26 } },
    { t: clang + 0.02, d: 0.55, text: 'แกร๊ง!', y: 540, rot: 0.1, style: { size: 170, color: '#e8f0ff', stroke: '#2a3a6a', strokeWidth: 24 } },
    { t: H('R12.rock') + 0.01, d: 0.4, text: 'แปะ', y: 1290, rot: 0.12, k: 0.7, style: { size: 110, color: '#ffffff', stroke: '#2a2430', strokeWidth: 16 } },
  ],
  setup({ scene }, cast) {
    const beam = TW.energyBeam(scene, { from: [0, 0, 16.6], to: [0, 70, 16.6], color: 0xffb020, width: 1.7 }), gather = X.createGather(scene), halo = glowSprite(0xffd860, 1); scene.add(halo); beam.group.traverse((o) => { if (o.isSprite) o.visible = false; if (o.isMesh) o.material.color.multiplyScalar(0.26); });
    return { beam, gather, halo };
  },
  fx({ fx, rings }) {
    const pil = V(0, 2.6, 16.4);
    fx.stones.add({ t: fall, n: 22, at: pil, speed: 6, up: 6, size: [0.14, 0.5], dir: [0, -5], life: 2.2, floor: 0.16, tall: 3 }); fx.puffs.add({ t: fall, n: 40, at: pil, spread: 5, v: [0, 2, -4], life: 1.5, size: [1.2, 3.4], color: 0xb8a48c, alpha: 0.4 }); fx.drops.add({ t: fall, n: 18, at: V(0, 3, 15.4), speed: 5, up: 5, size: [0.14, 0.4], dir: [0, -4], life: 1.8, floor: 0.16 });
    for (let i = 0; i < 6; i++) fx.puffs.add({ t: crit + 0.05 + i * 0.09, n: 8, at: V(0, TOP + 0.6, 5 + i * 1.8), spread: 2, life: 0.8, size: [0.8, 2], color: 0xb8a48c, alpha: 0.3 });
    rings.push({ t: crit, at: V(0, TOP + 0.06, 3), r: 7, dur: 0.6 }, { t: ult, at: V(0, TOP + 0.06, 14), r: 13, dur: 0.9, color: 0xffd860 }, { t: ult + 0.15, at: V(0, TOP + 0.08, 14), r: 9, dur: 0.8, color: 0x39ff88 }, { t: wave, at: V(0, TOP + 0.06, 7.6), r: 15, dur: 0.8, color: 0xffd860 }, { t: wave + 0.12, at: V(0, TOP + 0.08, 7.6), r: 11, dur: 0.7, color: 0x39ff88 }, { t: 10.04, at: V(0, TOP + 0.06, 4.6), r: 6, dur: 0.5 });
    fx.puffs.add({ t: ult, n: 40, at: V(0, 0.8, 14), flat: true, spread: 12, v: [0, 1, 0], life: 1.3, size: [1.2, 3.2], color: 0x9a8a68, alpha: 0.2 }); fx.puffs.add({ t: wave, n: 60, at: V(0, 0.8, 7), flat: true, spread: 14, life: 1.1, size: [1.2, 3.2], color: 0xc8b89a, alpha: 0.35 }); fx.stones.add({ t: 10.04, n: 14, at: V(0.8, TOP, 4), speed: 4, up: 5, life: 1.2 }); fx.puffs.add({ t: 10.04, n: 26, at: V(0.8, TOP + 0.3, 4), flat: true, spread: 6, life: 0.9, size: [0.8, 2.4], color: 0xb8a48c, alpha: 0.4 });
    fx.sparks.add({ t: 12.44 + 0.76, n: 60, at: V(0, 4.4, 0), spread: 14, life: 0.5, size: [0.5, 0.08], color: 0xffffff, color2: 0xffc060, alpha: 1 });
    fx.stones.add({ t: clang, n: 20, at: V(0, 4.0, 16.4), speed: 4, up: 5, size: [0.1, 0.36], dir: [0, -4], life: 1.6, floor: 0.16 }); fx.sparks.add({ t: clang, n: 46, at: V(0, 4.0, 16.4), spread: 13, v: [0, 2, -6], life: 0.5, grav: 8, size: [0.4, 0.06], color: 0xfff0c0, color2: 0xffa030, alpha: 1 }); fx.puffs.add({ t: clang, n: 18, at: V(0, 4.0, 16.3), spread: 4, life: 0.9, size: [0.6, 2], color: 0xb8a48c, alpha: 0.4 });
    for (let i = 0; i < 5; i++) fx.puffs.add({ t: H('R11.bow') + 0.06 + i * 0.06, n: 8, at: V(0, TOP + 0.3, -4.5 - i), flat: true, spread: 3, life: 0.8, size: [0.6, 2], color: 0xb8a48c, alpha: 0.4 });
  },
  after(t, S, { cast, extra, pool }) {
    const a = t - ult, M = S.M; extra.beam.update(t, { grow: a > 0 && a < 1.9 ? 1 : 0, width: a > 0 ? ease.out(clamp01(a / 0.12)) * (1 - ease.inOut(clamp01((a - 0.9) / 0.9))) : 0.001 });
    extra.gather.set(clamp01((t - (T0('f8') + 0.15)) / 1.75), t, V(0, TOP, M.z), 1.05); extra.halo.visible = a > -0.8 && a < 1.8; extra.halo.position.set(0, 3.8 * M.s, M.z + 2.4); extra.halo.scale.setScalar(a < 0 ? 5 * clamp01((a + 0.8) / 0.7) : 9 * (1 - clamp01(a / 0.7))); extra.halo.material.opacity = a < 0 ? 0.26 : 0.2;
    if (a > -0.8 && a < 2) pool.set(0, V(0, 6, M.z - 4), 0xffd060, a < 0 ? 24 * clamp01((a + 0.8) / 0.7) : 34 * (1 - clamp01((a - 0.2) / 1.6)), 30);
    if (t > T0('f7') - 0.1 && t < ult) pool.set(1, V(3, 5, 10.5), 0x9ad0ff, 26, 16);                     // a cool light keeps the fallen แมน readable
    if (S.K.shout) cast.kit.cat.set(1, t, { ...S.K.set, meow: Math.sin(t * 26) > -0.4 ? 1 : 0.5, blink: false });
  },
});
