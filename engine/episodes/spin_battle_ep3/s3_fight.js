// Scene 3 (0:46-1:02): rounds 1-6, เรด is faster and fire beats slime. Every hit, number and HP value comes from the real log.
import * as THREE from 'three';
import { makeFight, PO, mixPose, env, V, TOP, clamp01, lerp, ease, two, one } from './fight.js';
import * as A from '../../lib/actions.js';
import { T0, T1, REV, REV2, hitTime } from './timeline.js';

const H = (id) => hitTime('s3', id);
const bat1 = H('R1.bat'), bow1 = H('R1.bow'), heal1 = H('R1.regen'), fire2 = H('R2.fire');
const run = (t, sp = 2.1) => A.walk(t, { run: true, speed: sp });

const beats = [
  // 1 เรด runs straight at แมน (seen over แมน's shoulder)
  { t: 0, man: [0, 7.5], red: [0, -9], cam: two([4.8, 5.6, 18.2], [4.2, 4.6, 16.6], { fill: 0.62, y: 3.7, b: [0, -8] }),
    act(t, { M, R }) { const k = ease.in(clamp01((t - 0.25) / 0.95)); R.adv += k * 11; R.pose = mixPose(R.pose, { ...run(t), shoulderR: [-0.5, 0, -0.3], elbowR: [-1.2, 0, 0] }, clamp01((t - 0.2) / 0.2)); R.rage = 0.6; M.expr = t > 0.7 ? 'surprised' : 'determined'; } },
  // 2 the first swing
  { t: 1.16, man: [0, 4.4], red: [0, -0.1], dash: 6, cam: two([13.4, 3.4, 5.4], [12.8, 3.0, 6.6], { fill: 0.52, y: 3.5 }),
    act(t, { R }) { if (t < bat1 - 0.3) R.pose = mixPose(R.pose, run(t), 0.7); } },
  // 3 แมน flips back and draws
  { t: 2.62, man: [0, 6.2], red: [0, -5], pre: ['R1.bow'], cam: one([6.6, 2.6, -6.5], 'man', 11.5, { p2: [5.4, 3.2, -5.4], h2: 9, y: 3.9, dx: -0.04 }),
    act(t, { M }) { const k = clamp01((t - 2.62) / 0.5); if (k < 1) { M.pivot = 3; M.rx = -k * Math.PI * 2; M.y = Math.sin(Math.PI * k) * 2.4; M.z -= (1 - k) * 2.6; M.bow = 0; M.pose = PO.rockLift; M.tag = 0; M.drip = 0; M.puddle = 0; } else M.tag = clamp01((t - 3.15) / 0.2); } },
  // 4 the arrow lands
  { t: bow1 - 0.13, man: [0, 6.2], red: [0, -5], cam: one([5.6, 4.8, 5.4], 'red', 9.6, { p2: [5.0, 4.6, 4.6], h2: 8.8, y: 3.8, dx: 0.04 }) },
  // 5 the dent in the jelly fills up again
  { t: T0('f3') - 0.02, man: [0, 5], red: [0, -9], cam: one([6.2, 5.0, -5.5], 'man', 9.2, { p2: [4.4, 5.2, -5.0], h2: 6.8, y: 3.9, y2: 4.3 }),
    act(t, { M, K }) { const dent = 1 - ease.inOut(clamp01((t - heal1 + 0.1) / 0.45)); M.rz = 0.1 * dent; M.x -= 0.15 * dent; M.pose = mixPose({ torso: [0.22 * dent, 0.1, 0.05], head: [0.3, 0.2, 0], shoulderL: [-1.0, -0.2, 0.15], elbowL: [-1.35, 0, 0], shoulderR: [-1.0, 0.2, -0.15], elbowR: [-1.35, 0, 0], hipsY: -0.05 }, { ...PO.guard, head: [-0.1, 0.25, 0] }, clamp01((t - heal1 - 0.55) / 0.3)); M.hits.push([T0('f3') - 0.1, 0.3]); M.expr = t < REV('f3') ? 'surprised' : 'happy'; K.set = { sit: 1, look: [0, 0.5, 0] }; M.bow = 1; } },
  // 6 เรด breathes in ...
  { t: T0('f4') - 0.15, man: [0, 6], red: [0, -4], cam: one([4.6, 3.6, 6.4], 'red', 9, { p2: [3.4, 4.0, 5.4], h2: 6.2, y: 4.2, y2: 4.9 }), shake: 0.03,
    act(t, { R, G }) { const k = env(t, T0('f4') + 0.2, T0('f4') + 0.9, 99, 100); R.pose = mixPose(R.pose, PO.inhale, k); R.mouth = 0.35 * k; R.glow = k * (0.6 + 0.3 * Math.sin(t * 20)); R.rage = k; R.fire = k; R.expr = t < T0('f4') + 0.4 ? 'smirk' : 'angry'; G.croak = env(t, 7.4, 7.6, 7.9, 8.1); } },
  // 7 ... and the fire fills the frame
  { t: fire2 - 0.3, man: [0, 3.8], red: [0, -3.4], fireDur: 0.85, fireW: 1.7, cam: two([9.6, 5.6, 13.4], [11.2, 4.8, 11.6], { fill: 0.56, y: 3.6 }), shake: 0.06,
    act(t, { M, R }) { const k = clamp01((t - fire2) / 0.8); M.s = 1 - 0.1 * k; R.fire = 1; } },
  // 8 the frog, a rock and the cat, one after the other
  { t: T1('f4') + 0.03, man: [0, 3.6], red: [0, -3.2], cam: two([11.6, 5.8, 10.6], [12.8, 5.0, 7.6], { fill: 0.54, y: 3.2 }),
    act(t, { M }) { M.s = 0.92 + 0.08 * clamp01((t - 10.5) / 0.3); } },
  // 9 "hit"
  { t: T0('f5') + 0.02, man: [0, 4.4], red: [0, -0.1], dash: 4.2, cam: two([9.8, 1.5, -7.6], [9.2, 1.7, -6.2], { fill: 0.5, y: 4.0 }) },
  { t: H('R3.bow') - 0.16, man: [0, 4.6], red: [0, -3], cam: one([5.6, 4.4, 7.4], 'red', 9.2, { h2: 8.6, y: 3.9 }) },
  // 10 "burned"
  { t: H('R4.fire') - 0.16, man: [0, 5], red: [0, -4], fireDur: 0.6, fireW: 1.7, cam: two([5.2, 6.4, -13.6], [4.8, 6.0, -12.8], { fill: 0.42, y: 3.7 }), shake: 0.05 },
  // 11 "and the frog too": the tongue pulls his leg away
  { t: REV2('f5') - 0.12, man: [0, 3.6], red: [0, -3.6], cam: two([10.6, 2.0, 11.2], [10.2, 1.8, 10.6], { fill: 0.6, y: 2.7 }),
    act(t, S) { const { M } = S, a = t - H('R4.frog'), k = ease.in(clamp01(a / 0.34)); if (a > 0) { M.pose = mixPose(M.pose, { ...PO.slump, torso: [-0.3, 0, 0], head: [0.1, 0, 0], shoulderL: [0.6, 0, 0.7], shoulderR: [0.6, 0, -0.7] }, k); M.hits.push([H('R4.frog') + 0.34, 0.35]); M.expr = 'surprised'; } } },
  // 12 แมน answers: rock, then the cat
  { t: H('R4.rock') - 0.36, man: [0, 5.4], red: [0, -4.2], cam: two([5.6, 5.8, 15.4], [5.2, 5.4, 14.8], { fill: 0.55, y: 3.8 }) },
  { t: H('R4.cat') - 0.14, man: [0, 5.4], red: [0, -4.2], cam: one([5.4, 4.8, 5.6], 'red', 9, { h2: 8.2, y: 4.2 }) },
  // 13 rounds 5 and 6, trading blows
  { t: H('R5.bat') - 0.2, man: [0, 4.4], red: [0, -0.1], dash: 4, cam: two([13.2, 3.0, 3.4], [12.8, 3.2, 4.4], { fill: 0.55, y: 3.5 }) },
  { t: H('R5.bow') - 0.16, man: [0, 4], red: [0, -2.4], cam: two([6.4, 4.4, -11.6], [6.8, 4.4, -11], { fill: 0.5, y: 3.9 }) },
  { t: H('R6.fire') - 0.17, man: [0, 3.6], red: [0, -3.2], fireDur: 0.32, fireW: 1.6, cam: two([9.4, 6.4, 13.2], [10.6, 5.8, 12], { fill: 0.55, y: 3.3 }) },
  { t: H('R6.rock') - 0.18, man: [0, 3.6], red: [0, -3.2], cam: two([12.6, 4.6, -8.2], [12, 4.8, -9.4], { fill: 0.55, y: 3.4 }) },
];

export default makeFight('s3', {
  beats, stops: [bat1, H('R3.bat')], hpShow: (t) => ease.out(clamp01(t / 0.45)),
  lines: [[0.4, 1.15, 0.7], [bat1 - 0.06, bat1 + 0.3, 0.75], [H('R3.bat') - 0.05, H('R3.bat') + 0.25, 0.75], [H('R5.bat') - 0.05, H('R5.bat') + 0.22, 0.9]],
  flashes: [[bat1, 0.12, 0.07], [H('R3.bat'), 0.18, 0.08], [fire2 - 0.05, 0.2, 0.14, 0xffa040], [H('R4.fire') - 0.03, 0.18, 0.12, 0xffa040]],
  fx({ fx, rings }) {
    // dust from เรด's run, a skid ring under the first hit, extra steam while the slime boils
    for (let i = 0; i < 7; i++) fx.puffs.add({ t: 0.35 + i * 0.12, n: 9, at: V(0, TOP + 0.2, -8.6 + i * i * 0.24), flat: true, spread: 3, v: [0, 1.5, 0], life: 0.8, size: [0.6, 2], color: 0xb8a48c, alpha: 0.4 });
    rings.push({ t: bat1, at: V(0, TOP + 0.06, 4), r: 5, dur: 0.45, alpha: 0.5 }, { t: H('R3.bat'), at: V(0, TOP + 0.06, 4), r: 5.5, dur: 0.45, alpha: 0.6 }, { t: heal1, at: V(0, TOP + 0.05, 5), r: 3.4, dur: 0.6, color: 0x39ff88, alpha: 0.6 });
    fx.puffs.add({ t: fire2 + 0.1, dur: 1.0, n: 70, at: V(0, 4.4, 5.6), r: 1.2, spread: 2.2, v: [0, 6, 2], life: 1.5, size: [1.2, 3.6], color: 0xf0f8f0, alpha: 0.3 });
  },
});
