// Spin Battle EP2, part 2: the fight (8 rounds, straight from roll.json) + result + ending with Ohm.
// Nabil: goblin, fire, bat, frog, POWER BLAST.  Red: elf (fire x1.25), fire, banana, chicken, METEOR (never needed it).
// Screen direction is fixed: camera stays on the +x side, Nabil (+z) on the left, Red (-z) on the right.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP as Y0 } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES, F as B, HITS, MAXHP } from './beats.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), lin = (x) => x, out = (x) => 1 - Math.pow(1 - x, 3);
// keys: [t, value(s), easing?]
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b, e] = keys[i + 1]; if (t <= t1) { const k = (e || io)((t - t0) / Math.max(1e-6, t1 - t0)); return a.map((v, j) => v + (b[j] - v) * k); } }
  return keys[keys.length - 1][1];
}
const NS = 0.88;                                   // the goblin is a bit smaller
const PEEL1 = V(0, Y0, 0.6), PEEL2 = V(0, Y0, 1.6);

// ---------------- paths [x, y, z]
const NK = [[0, [0, 0, 4.5]], [B.ban1, [0, 0, 4.5]], [B.ban1 + 0.3, [0, 0.0, 5.3], out], [2.9, [0, 0, 5.3]], [B.bat1 - 0.08, [0, 0, 4.4]], [4.2, [0, 0, 4.4]], [4.6, [0, 0, 5.0]],
  [B.fireR1[2], [0, 0, 5.0]], [B.fireR1[2] + 0.25, [0, 1.5, 6.6], out], [B.fireR1[2] + 0.5, [0, 0, 7.6], lin], [9.9, [0, 0, 7.0]], [11.65, [0, 0, 5.5]],
  [11.75, [0, 0, 3.5]], [B.bat2 - 0.05, [0, 0, -0.9], lin], [B.ban2, [0, 0, -0.9]], [13.1, [0, 0, 3.6], out], [B.fireR2[2], [0, 0, 3.6]], [B.fireR2[2] + 0.35, [0, 0, 5.4], out],
  [15.0, [0, 0, 5.4]], [15.95, [0, 0, -0.9], lin], [B.ban3, [0, 0, -0.9]], [B.ban3 + 0.6, [0, 0, 4.4], out], [19.4, [0, 0, 6.6]], [B.slip1, [0, 0, PEEL1.z], lin], [B.fireR3[2], [0, 0, PEEL1.z]], [B.fireR3[2] + 0.5, [0, 0, 2.6], out],
  [24.44, [0, 0, 2.6]], [24.45, [0, 0, 4.2]], [B.ban4, [0, 0, 4.2]], [B.ban4 + 0.3, [0, 0, 5.0], out], [33.7, [0, 0, 5.0]], [B.slip2, [0, 0, PEEL2.z], lin], [B.ko, [0, 0, PEEL2.z]],
  [B.ko + 0.6, [0, 4.6, 4.2], out], [B.koLand, [0, 0, 6.4], (x) => x * x], [B.sit - 0.01, [0, 0, 6.4]], [B.sit, [0, 0, 3.4]], [B.outro - 0.01, [0, 0, 3.4]], [B.outro, [-1.2, 0, 4.3]], [B.end, [-1.2, 0, 4.3]]];
const RK = [[0, [0, 0, -5.5]], [0.45, [0, 0, -5.5]], [1.2, [0, 0, 1.2], lin], [B.bat1, [0, 0, 1.2]], [B.bat1 + 0.25, [0, 0.9, -1.0], out], [B.bat1 + 0.55, [0, 0, -3.4], lin], [4.5, [0, 0, -4.6]],
  [B.fireN1[2], [0, 0, -4.6]], [B.fireN1[2] + 0.3, [0, 0, -5.4], out], [7.3, [0, 0, -4.8]], [B.bat2, [0, 0, -4.8]], [B.bat2 + 0.25, [0, 0, -5.6], out], [B.ban2 - 0.08, [0, 0, -4.4]], [B.fireN2[2], [0, 0, -4.6]], [B.fireN2[2] + 0.3, [0, 0, -5.2], out],
  [15.8, [0, 0, -4.8]], [16.05, [0, 0, -4.8]], [B.dodge, [-2.4, 0.5, -4.6], out], [16.7, [-1.6, 0, -4.3]], [B.ban3 - 0.06, [0, 0, -4.2]], [19.0, [0, 0, -4.8]], [B.boom + 0.05, [0, 0, -4.8]],
  [B.boom + 0.9, [0, 5.2, -8.2], out], [B.redLand - 0.35, [0, 0, -10.2], (x) => x * x], [B.redLand + 0.5, [0, 0, -11.6], out], [31.9, [0, 0, -11.6]], [B.ban4 - 0.15, [0, 0, 0.7], lin], [33.1, [0, 0, 0.7]], [33.6, [0, 0, -3.4]], [B.outro - 0.01, [0, 0, -3.4]], [B.outro, [-1.2, 0, -4.3]], [B.end, [-1.2, 0, -4.3]]];

// ---------------- poses
const P = {
  batReady: { torso: [0.08, -0.5, 0], head: [-0.05, 0.45, 0], shoulderR: [-0.35, 0, -0.45], elbowR: [-1.75, 0, 0], shoulderL: [-1.1, 0, 0.1], elbowL: [-1.2, 0, 0], hipL: [-0.3, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.15 },
  batBack: { torso: [-0.05, -0.95, 0], head: [0, 0.8, 0], shoulderR: [-2.4, 0, -0.7], elbowR: [-1.0, 0, 0], shoulderL: [-1.4, 0, 0.1], elbowL: [-0.9, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.1], hipsY: -0.15 },
  batHit: { torso: [0.3, 0.75, 0], head: [-0.1, -0.5, 0], shoulderR: [-1.35, 0, 0.25], elbowR: [0, 0, 0], shoulderL: [-0.7, 0, 0.5], elbowL: [-1, 0, 0], hipL: [-0.65, 0, 0.1], kneeL: [0.7, 0, 0], hipR: [0.5, 0, -0.1], hipsY: -0.3 },
  banBack: { torso: [-0.1, 0.6, 0], head: [0, -0.5, 0], shoulderL: [-2.9, 0, 0.35], elbowL: [-0.5, 0, 0], shoulderR: [-0.6, 0, -0.4], elbowR: [-1.0, 0, 0], hipR: [-0.4, 0, -0.1], kneeR: [0.4, 0, 0], hipL: [0.3, 0, 0.1] },
  banHit: { torso: [0.4, -0.5, 0], head: [-0.25, 0.35, 0], shoulderL: [-1.15, 0, -0.1], elbowL: [0, 0, 0], shoulderR: [0.3, 0, -0.5], elbowR: [-0.6, 0, 0], hipR: [-0.7, 0, -0.1], kneeR: [0.7, 0, 0], hipL: [0.45, 0, 0.1], hipsY: -0.3 },
  castBack: { torso: [-0.15, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.7], elbowL: [-1.8, 0, 0], shoulderR: [-0.4, 0, -0.7], elbowR: [-1.8, 0, 0], hipL: [0.2, 0, 0.1], hipR: [-0.35, 0, -0.1], kneeR: [0.5, 0, 0], hipsY: -0.15 },
  castFwd: { torso: [0.25, 0, 0], head: [-0.2, 0, 0], shoulderL: [-1.55, 0, -0.12], elbowL: [0, 0, 0], shoulderR: [-1.55, 0, 0.12], elbowR: [0, 0, 0], hipL: [0.45, 0, 0.1], hipR: [-0.6, 0, -0.1], kneeR: [0.6, 0, 0], hipsY: -0.25 },
  overhead: { torso: [-0.18, 0, 0], head: [-0.4, 0, 0], shoulderL: [-2.95, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [-2.95, 0, -0.1], elbowR: [-0.1, 0, 0], hipL: [-0.15, 0, 0.15], hipR: [0.1, 0, -0.15] },
  hurt: { torso: [-0.4, 0.2, 0], head: [-0.35, 0, 0], shoulderL: [-0.9, 0, 0.9], elbowL: [-0.6, 0, 0], shoulderR: [-0.9, 0, -0.9], elbowR: [-0.6, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [0.15, 0, -0.1] },
  cover: { torso: [0.35, 0, 0], head: [0.4, 0, 0], shoulderL: [-2.5, -0.5, 0.2], elbowL: [-1.6, 0, 0], shoulderR: [-2.5, 0.5, -0.2], elbowR: [-1.6, 0, 0], hipL: [-0.4, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [-0.2, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.25 },
  lean: { torso: [-0.65, 0.3, 0.15], head: [0.25, 0, 0], shoulderL: [0.2, 0, 0.9], shoulderR: [0.2, 0, -0.9], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipR: [-0.1, 0, -0.1], kneeR: [0.5, 0, 0], hipsY: -0.2 },
  toss: { shoulderR: [-2.0, 0, -0.4], elbowR: [-0.1, 0, 0], torso: [0, 0.3, 0], head: [0, -0.1, 0], shoulderL: [-0.3, 0, 0.2] },
  slip: { hipL: [-1.6, 0, 0.2], hipR: [-1.1, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.2], hipR: [0, 0, -0.2], head: [0.1, 0.3, 0] },
  getUp: { torso: [0.55, 0, 0], head: [0.3, 0, 0], shoulderL: [0.5, 0, 0.5], shoulderR: [0.5, 0, -0.5], hipL: [-0.4, 0, 0.1], hipR: [-0.1, 0, -0.1], kneeL: [0.7, 0, 0] },
  pant: { torso: [0.5, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.2, 0, 0], shoulderR: [-0.6, 0, -0.25], elbowR: [-0.2, 0, 0], hipL: [-0.55, 0, 0.12], kneeL: [0.8, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.75, 0, 0], hipsY: -0.35 },
  fly: { torso: [-0.3, 0, 0], head: [0.3, 0, 0], shoulderL: [-1.7, 0, 0.6], shoulderR: [-1.7, 0, -0.6], hipL: [-1.0, 0, 0.1], hipR: [-0.7, 0, -0.1], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0] },
  kneel: { torso: [0.45, 0, 0], head: [-0.4, 0, 0], hipL: [-1.35, 0, 0.12], kneeL: [1.35, 0, 0], hipR: [0.15, 0, -0.1], kneeR: [1.4, 0, 0], shoulderR: [-0.75, 0, -0.15], elbowR: [-0.1, 0, 0], shoulderL: [0.6, 0, 0.6], hipsY: -1.0 },
  sit: { hipL: [-1.5, 0, 0.18], hipR: [-1.5, 0, -0.18], kneeL: [0.35, 0, 0], kneeR: [0.2, 0, 0], shoulderL: [-0.4, 0, 0.25], elbowL: [-0.7, 0, 0], shoulderR: [-0.35, 0, -0.2], elbowR: [-1.0, 0, 0], torso: [0.1, 0, 0], head: [0.25, 0, 0], hipsY: -1.95 },
  sitThumb: { hipL: [-1.5, 0, 0.18], hipR: [-1.5, 0, -0.18], kneeL: [0.35, 0, 0], kneeR: [0.2, 0, 0], shoulderL: [-1.75, 0, 0.35], elbowL: [-0.6, 0, 0], shoulderR: [0.35, 0, -0.3], torso: [-0.05, 0, 0], head: [-0.15, 0, 0], hipsY: -1.95 },
  lookUp: { head: [-0.55, 0, 0], torso: [-0.12, 0, 0], shoulderR: [-1.3, 0, -0.5], elbowR: [-1.9, 0, 0], shoulderL: [0.05, 0, 0.15] },
  rubHead: { head: [0.35, 0.1, 0.15], torso: [0.15, 0, 0], shoulderR: [-2.7, 0.3, -0.2], elbowR: [-1.4, 0, 0], shoulderL: [-0.2, 0, 0.3] },
  present: { shoulderR: [-1.0, 0, -0.75], elbowR: [-0.7, 0, 0], shoulderL: [-1.0, 0, 0.75], elbowL: [-0.7, 0, 0], head: [-0.03, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
};
const E = { in: (x) => x * x * x, snap: (x) => 1 - Math.pow(1 - x, 4) };
// melee: wind up, hit exactly at th, hold, recover. cast: charge from t0, throw at t1.
const melee = (th, back, hit, rest) => [[th - 0.42, rest], [th - 0.16, back], [th, hit, E.in], [th + 0.22, hit], [th + 0.55, rest]];
const cast = ([t0, t1], rest) => [[t0 - 0.05, rest], [Math.min(t1 - 0.12, t0 + 0.25), P.castBack], [t1 - 0.08, P.castBack], [t1 + 0.04, P.castFwd, E.in], [t1 + 0.3, P.castFwd], [t1 + 0.6, rest]];
const ouch = (th, rest, d = 0.5) => [[th, rest], [th + 0.08, P.hurt, E.snap], [th + d * 0.6, P.hurt], [th + d, rest]];
const R0 = P.batReady, R1 = 'fightReady';
const tidy = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, a) => i === 0 || e[0] > a[i - 1][0] + 1e-3);
const NT = tidy([[0, R0], ...ouch(B.ban1, R0), ...melee(B.bat1, P.batBack, P.batHit, R0), ...cast(B.fireN1, R0), [B.fireR1[1], R0], [B.fireR1[1] + 0.2, P.cover], [B.fireR1[2], P.cover], [B.fireR1[2] + 0.08, P.hurt, E.snap], [9.6, P.hurt], [10.0, P.cover], [11.55, P.cover], [11.75, P.batBack],
  [B.bat2 - 0.12, P.batBack], [B.bat2, P.batHit, E.in], [B.bat2 + 0.2, P.batHit], [B.bat2 + 0.45, R0], ...ouch(B.ban2, R0, 0.24), [13.12, P.castBack], [B.fireN2[1] + 0.03, P.castFwd, E.in], [13.75, P.castFwd], [13.95, R0], [B.fireR2[2], R0], [B.fireR2[2] + 0.06, P.hurt, E.snap], [14.55, P.cover], [14.9, R0],
  ...melee(B.dodge, P.batBack, P.batHit, R0), ...ouch(B.ban3, R0, 0.7), [B.slip1, R0], [B.slip1 + 0.45, P.slip, E.snap], [B.fall1, P.slip], [B.fall1 + 0.3, P.lying], [22.1, P.lying], [22.8, P.getUp], [B.fireR3[2], P.getUp], [B.fireR3[2] + 0.12, P.slip, E.snap], [23.6, P.lying], [24.44, P.lying],
  [24.45, P.pant], [27.0, P.pant], [27.5, P.overhead], [B.boom - 0.1, P.overhead], [B.boom + 0.06, P.castFwd, E.in], [29.6, P.castFwd], [30.2, P.pant], [32.4, R0], ...ouch(B.ban4, R0), [B.slip2, R0], [B.slip2 + 0.4, P.slip, E.snap], [B.fall2, P.slip], [B.fall2 + 0.3, P.lying], [36.3, P.lying], [36.8, P.getUp], [B.ko, P.getUp], [B.ko + 0.15, P.slip, E.snap], [B.koLand, P.slip], [B.koLand + 0.25, P.lying],
  [B.sit - 0.01, P.lying], [B.sit, P.sit], [44.9, P.sit], [45.3, P.sitThumb], [B.outro - 0.01, P.sitThumb], [B.outro, 'wave'], [47.9, 'wave'], [48.3, 'relaxed'], [B.you, 'relaxed'], [B.you + 0.4, 'victory'], [B.end, 'victory']]);
const RT = tidy([[0, R1], ...melee(B.ban1, P.banBack, P.banHit, R1), ...ouch(B.bat1, R1, 0.9), ...ouch(B.fireN1[2], R1, 0.5), ...ouch(B.tongue1 + 0.12, R1, 0.5), ...cast(B.fireR1, R1), [10.2, R1], [10.6, 'armsCrossed'], [11.7, 'armsCrossed'], [12.0, R1], ...ouch(B.bat2, R1, 0.2), [B.ban2 - 0.2, P.banBack], [B.ban2, P.banHit, E.in], [13.05, P.banHit], [13.3, R1], ...ouch(B.fireN2[2], R1, 0.2), [13.85, P.castBack], [B.fireR2[1] - 0.04, P.castBack], [B.fireR2[1] + 0.05, P.castFwd, E.in], [14.5, P.castFwd], [14.8, R1],
  [16.05, R1], [B.dodge, P.lean, E.snap], [16.55, P.lean], [16.8, P.banBack], [B.ban3, P.banHit, E.in], [17.2, P.banHit], [B.toss1 - 0.15, P.castBack], [B.toss1 + 0.05, P.toss, E.snap], [18.1, P.toss], [18.6, 'armsCrossed'], [21.9, 'armsCrossed'], ...cast(B.fireR3, R1).slice(1), [28.0, R1], [B.boom - 0.2, P.cover], [B.boom + 0.08, P.cover], [B.boom + 0.2, P.fly, E.snap], [B.redLand - 0.4, P.fly], [B.redLand - 0.2, P.kneel], [31.5, P.kneel], [31.85, R1],
  [B.ban4 - 0.18, P.banBack], [B.ban4, P.banHit, E.in], [B.toss2 - 0.02, P.banHit], [B.toss2 + 0.1, P.toss, E.snap], [33.5, P.toss], [33.9, 'armsCrossed'], [B.fireR4[0], 'armsCrossed'], [36.0, P.overhead], [B.fireR4[1] - 0.05, P.overhead], [B.fireR4[1] + 0.08, P.castFwd, E.in], [37.6, P.castFwd], [38.4, 'relaxed'], [B.win - 0.1, 'relaxed'], [B.win + 0.3, 'victory'], [B.look - 0.1, 'victory'], [B.look + 0.4, P.lookUp], [B.bonk, P.lookUp], [B.bonk + 0.12, P.rubHead, E.snap], [B.sit + 0.6, P.rubHead], [B.outro - 0.01, 'relaxed'], [B.outro, 'armsCrossed'], [B.end, 'armsCrossed']]);
const runs = { n: [[11.7, 12.05], [15.0, 15.85], [19.4, B.slip1], [33.7, B.slip2]], r: [[0.45, 1.15], [31.95, 32.65]] };
const val = (t, list) => { let v = list[0][1]; for (const [a, b] of list) if (t >= a) v = b; return v; };
const NX = [[0, 'determined'], [B.ban1, 'surprised'], [2.3, 'angry'], [4.0, 'determined'], [8.2, 'scared'], [11.7, 'angry'], [B.fireR2[2], 'scared'], [14.9, 'angry'], [B.dodge + 0.1, 'surprised'], [B.ban3, 'sad'], [18.9, 'angry'], [B.slip1, 'surprised'], [B.fall1, 'sad'], [22.5, 'scared'], [24.45, 'sad'], [26.4, 'determined'], [27.3, 'angry'], [29.8, 'happy'], [31.0, 'surprised'], [32.0, 'scared'], [33.6, 'angry'], [B.slip2, 'surprised'], [B.fall2, 'sad'], [36.5, 'scared'], [B.koLand, 'sad'], [B.sit, 'sad'], [45.1, 'happy']];
const RX = [[0, 'smirk'], [0.5, 'angry'], [1.8, 'happy'], [B.bat1, 'surprised'], [4.3, 'angry'], [B.tongue1, 'surprised'], [7.0, 'angry'], [9.2, 'smirk'], [10.3, 'happy'], [12.0, 'angry'], [B.dodge - 0.2, 'surprised'], [16.6, 'smirk'], [B.toss1, 'smirk'], [B.slip1, 'happy'], [22.0, 'angry'], [23.4, 'smirk'], [27.4, 'surprised'], [28.2, 'scared'], [B.redLand, 'angry'], [33.3, 'smirk'], [B.slip2, 'happy'], [35.7, 'angry'], [B.win, 'happy'], [B.look + 0.3, 'surprised'], [B.bonk, 'scared'], [B.sit, 'sad'], [B.outro, 'smirk']];

// a subtitle always clears before the next one appears
const noOverlap = (l) => l.map((c, i) => (l[i + 1] ? { ...c, d: Math.min(c.d, l[i + 1].t - c.t - 0.32) } : c));

export default {
  duration: B.end, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    // the camera lives on the +x side for the whole shot: take away the pillars standing in its way (never in view)
    for (const o of [...scene.children]) if (o.position.x > 8 && Math.abs(Math.hypot(o.position.x, o.position.z) - (arena.radius + 3.4)) < 0.2) scene.remove(o);
    arena.braziers.forEach((b) => { if (b.x > 8 && b.fire.group) scene.remove(b.fire.group); });
    lights.key.color.set(0xffc08a); lights.key.intensity = 2.7; lights.key.position.set(13, 15, 3);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd6b0ff); lights.rim.intensity = 1.7; lights.rim.position.set(-10, 9, -6);
    lights.hemi.color.set(0xb0b0ff); lights.hemi.groundColor.set(0x4a3a30); lights.hemi.intensity = 1.15; lights.fill.color.set(0x7a6a8a); lights.fill.intensity = 0.7; stage.renderer.toneMappingExposure = 1.1;
    const nabil = createViewer({ name: '@นาบิ้ล' }); nabil.root.scale.setScalar(NS); scene.add(nabil.root);
    const red = createRival(); scene.add(red.root);
    const face = new THREE.PointLight(0xfff0e0, 5, 12, 1.4); scene.add(face);
    const ohm = createOhm(); scene.add(ohm.root);
    const kit = { gob: G.goblinKit(nabil), bat: G.batKit(nabil, 'R'), frog: G.frogKit(scene), bomb: G.bombCharm(scene), auraN: F.createAura(scene, nabil, { seed: 4, count: 200 }),
      elf: G.elfKit(red), ban: F.bananaKit(red, 'L'), hen: G.chickenKit(scene), met: G.meteorCharm(scene), auraR: F.createAura(scene, red, { seed: 8, count: 240 }),
      fb: G.createFireball(scene), blast: G.createBlast(scene), burst: F.createBurst(scene, { seed: 5 }), burst2: F.createBurst(scene, { seed: 12, count: 60 }) };
    const peel = G.peelMesh(1.4); scene.add(peel);
    const r = rng(77), dust = F.createParticles(scene, 90, { soft: true }), sm = F.createParticles(scene, 40, { soft: true }), dph = Array.from({ length: 90 }, () => [r(), r(), r()]);
    const feather = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.04, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x888888 }), 26); feather.frustumCulled = false; scene.add(feather);
    const stars = new THREE.Group(); scene.add(stars); for (let i = 0; i < 5; i++) { const s = F.glowSprite(0xffe14a, 0.9); const a = i / 5 * 6.283; s.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5); stars.add(s); }

    // ---------------- HUD: HP bars, damage numbers, titles
    const hud = createHud(1080, 1920), H = { dmg: [], num: { nabil: [], red: [] } }, yB = 1716;
    const side = { nabil: { x0: 48, dir: 1, c: 0x23c8f0, cx: 283 }, red: { x0: 1032, dir: -1, c: 0xff3a3a, cx: 797 } }, BW = 470;
    H.bars = {}; for (const w of ['nabil', 'red']) { const s = side[w]; H.bars[w] = { bg: hud.bar({ x: s.cx, y: yB, w: BW + 14, h: 62, color: 0xffffff, z: 1 }), in: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: 0x1a1020, z: 2 }), lag: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: 0xffe9a0, z: 3 }), hp: hud.bar({ x: s.cx, y: yB, w: BW, h: 48, color: s.c, z: 4 }) }; }
    H.nN = hud.add(textCanvas('👺 นาบิ้ล', { size: 54, stroke: '#04222c', strokeWidth: 12 }), { x: 190, y: yB + 72, z: 5 }); H.nR = hud.add(textCanvas('🧝 เรด', { size: 54, stroke: '#3a0000', strokeWidth: 12 }), { x: 915, y: yB + 72, z: 5 });
    H.vs = hud.add(textCanvas('VS', { size: 46, stroke: '#b3202a', strokeWidth: 10, bg: '#14101f', border: '#ffc94a', pad: 10, radius: 34, borderWidth: 5 }), { x: 540, y: yB, z: 6 });
    for (const w of ['nabil', 'red']) { const vals = [[-1, MAXHP[w]], ...HITS.filter((h) => h[1] === w).map((h) => [h[0], h[3]])]; vals.forEach(([t0, v], i) => H.num[w].push({ t0, t1: vals[i + 1]?.[0] ?? 1e9, it: hud.add(textCanvas(`${v}/${MAXHP[w]}`, { size: 36, stroke: '#0a0610', strokeWidth: 9, shadow: false }), { x: side[w].cx, y: yB, z: 7, opacity: 0 }) })); }
    HITS.forEach(([t0, w, d], i) => H.dmg.push({ t0, w, i, it: hud.add(textCanvas(`-${d}`, { size: d > 20 ? 130 : 84, color: d > 20 ? '#ff5a3a' : '#ffe27a', stroke: '#200400', strokeWidth: d > 20 ? 20 : 14 }), { z: 7, opacity: 0 }) }));
    const big = (s, o, p) => hud.add(textCanvas(s, { stroke: '#140a00', strokeWidth: 20, ...o }), { z: 8, opacity: 0, x: 540, y: 1480, ...p });
    H.miss = big('หลบ!', { size: 150, color: '#8dffb0' }); H.slip1 = big('ลื่น! 🍌', { size: 160, color: '#ffe14a' }); H.slip2 = big('ลื่นอีก! 🍌', { size: 160, color: '#ffe14a' });
    H.strong = big('ไฟเอลฟ์ แรงขึ้น 25%', { size: 76, color: '#ffb050', strokeWidth: 14 }); H.ult = big('💣 ระเบิดพลัง!', { size: 136, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 24 }); H.ko = big('K.O.', { size: 260, color: '#ff4a3a', stroke: '#1a0004', strokeWidth: 34 });
    H.win = big('เรดชนะ!', { size: 190, color: '#ffd84a', stroke: '#5a0a0a', strokeWidth: 26 }, { y: 1500 }); H.unused = big('☄️ ไม่ได้ใช้!', { size: 104, color: '#ffffff', strokeWidth: 16 }, { y: 1600 });
    H.c1 = big('ตอนหน้าอยากให้โอมสุ่มได้อะไร?', { size: 66, strokeWidth: 12 }, { y: 1660 }); H.c1b = big('💬 คอมเมนต์มาเลย!', { size: 74, color: '#8fe8ff', strokeWidth: 12 }, { y: 1550 });
    H.c2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', strokeWidth: 14 }, { y: 1640 }); H.btn = big('＋ ติดตามไว้เลย!', { size: 78, stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }, { y: 430 }); H.b2 = big('เดี๋ยวผมทำให้!', { size: 64, strokeWidth: 12 }, { y: 300 });
    H.white = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xfff0d0, opacity: 0, z: 9 }); H.redV = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xff1010, opacity: 0, z: 0 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { face, arena, nabil, red, ohm, kit, peel, dust, sm, dph, feather, stars, H, side, BW, yB, subs: createSubs(hud, noOverlap(CUES.fight)), col: new THREE.Color(), m4: new THREE.Matrix4(), q: new THREE.Quaternion() };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, nabil, red, ohm, kit, H, col } = S, pr = (a, b, e) => A.progress(t, a, b, e);
    const outro = t >= B.outro, sitting = t >= B.sit && !outro;
    arena.update(t);
    const inRun = (l) => l.find(([a, b]) => t >= a && t < b);

    // ================= Nabil
    const np = kf(t, NK), nr = nabil.root; let nRot = 0, pn = A.poseAt(NT, t);
    if (inRun(runs.n)) pn = Object.assign(A.walk(t, { run: true, speed: 2.0 }), { shoulderR: [-2.2, 0, -0.5], elbowR: [-0.9, 0, 0] });
    let ny = np[1];
    for (const [s, f, end] of [[B.slip1, B.fall1, 24.44], [B.slip2, B.fall2, B.ko]]) if (t >= s && t < end) { const k = pr(s, f, (x) => x * x * (3 - 2 * x)), a = Math.min(1, (t - s) / (f - s)); nRot = Math.PI / 2 * k; ny += Math.sin(Math.PI * a) * 1.1 + k * 0.6; }
    if (t >= B.fireR3[2] && t < 24.4) ny += Math.max(0, Math.sin(Math.PI * Math.min(1, (t - B.fireR3[2]) / 0.5))) * 1.6;
    if (t >= B.ko && t < B.sit) { nRot = Math.PI / 2 + pr(B.ko, B.koLand, lin) * Math.PI * 2; ny += 0.6; const a = t - B.koLand; if (a > 0 && a < 0.35) ny += Math.sin(Math.PI * a / 0.35) * 0.5; }
    let nzo = 0; if (t >= B.ko && t < B.sit) { ny -= 2.6 * Math.cos(nRot); nzo = 2.6 - 2.6 * Math.sin(nRot); }   // spin around the body, not the feet
    nr.position.set(np[0], Y0 + ny, np[2] + nzo); nr.rotation.set(nRot, outro ? Math.PI / 2 : sitting ? Math.PI / 2 + 0.25 : nRot > 0 ? Math.PI : Math.PI - (t > 24.45 && t < 27 ? 0.75 : 0.45), 0);
    if (t > B.peck1[0] && t < B.peck1[1]) pn = A.addPose(pn, { hipL: [Math.sin(t * 24) * 0.5, 0, 0], hipR: [-Math.sin(t * 24) * 0.5, 0, 0], torso: [0, Math.sin(t * 15) * 0.2, 0] });
    if (t > 24.45 && t < 27) pn = A.addPose(pn, { torso: [Math.sin(t * 7) * 0.07, 0, 0], head: [-Math.sin(t * 7) * 0.05, 0, 0] });
    if (t > 27.3 && t < B.boom) pn = A.addPose(pn, { torso: [0, Math.sin(t * 50) * 0.03, Math.sin(t * 43) * 0.03] });
    if (outro && t < 48) pn = A.addPose(pn, { elbowR: [0, 0, Math.sin(t * 13) * 0.35] });
    nabil.setPose(A.addPose(pn, A.idle(t, 0.7)));
    kit.gob.set(1, t); nabil.setExpression(val(t, NX), (t > B.koLand && t < B.sit) || A.isBlinking(t));
    kit.bat.set(t < B.ko || outro ? 1 : 0); nabil.tag.visible = outro;
    const nHead = nabil.joints.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.6, 0));

    S.face.position.set(nHead.x + 3.2, nHead.y + 0.6, nHead.z - (outro || sitting ? 0 : 2.4));
    // ================= Red
    const rp = kf(t, RK), rr = red.root; let pR = A.poseAt(RT, t);
    if (inRun(runs.r)) pR = Object.assign(A.walk(t, { run: true, speed: 2.0 }), { shoulderL: [-2.6, 0, 0.3], elbowL: [-0.6, 0, 0] });
    const spin = t > B.boom + 0.1 && t < B.redLand - 0.35 ? -Math.PI * 2 * pr(B.boom + 0.1, B.redLand - 0.35, lin) : 0;
    rr.position.set(rp[0], Y0 + rp[1] + 3 - 3 * Math.cos(spin), rp[2] - 3 * Math.sin(spin)); rr.rotation.set(spin, outro ? Math.PI / 2 : t > B.win - 0.6 ? pr(B.win - 0.6, B.win - 0.1) * (Math.PI / 2.3 - 0.45) + 0.45 : 0.45, 0);
    if (t > B.win && t < B.look) rr.position.y += Math.abs(Math.sin((t - B.win) * 7)) * 0.4;
    red.setPose(A.addPose(pR, A.idle(t + 1.3, 0.7))); red.setExpression(val(t, RX), A.isBlinking(t, 2));
    kit.elf.set(1, t, { wind: Math.min(1, (inRun(runs.r) ? 1 : 0) + (spin ? 1 : 0)) });
    const eaten = (t > B.toss1 && t < 19) || (t > B.toss2 && t < 35); kit.ban.set(eaten ? 0 : t > 19 && t < 19.4 ? (t - 19) / 0.4 : 1);
    red.root.updateMatrixWorld(true); nabil.root.updateMatrixWorld(true);

    // ================= Ohm walks in for the ending
    ohm.root.visible = outro;
    if (outro) {
      const w = pr(B.outro, B.outro + 1.0, out); ohm.root.position.set(-5 + w * 7.2, Y0, 0); ohm.root.rotation.y = Math.PI / 2;
      let po = A.poseAt([[B.outro, 'relaxed'], [47.7, 'relaxed'], [48.1, P.present], [B.you - 0.2, P.present], [B.you + 0.3, P.point], [B.follow + 0.6, P.point], [B.follow + 1.1, 'victory']], t);
      if (w < 0.98) po = A.blendPose(A.walk(t, { speed: 1.6 }), po, pr(B.outro + 0.7, B.outro + 1.0));
      ohm.setPose(A.addPose(po, A.idle(t))); ohm.setExpression(t < B.follow ? 'happy' : 'happy', A.isBlinking(t, 1));
    }

    // ================= pets
    const fg = kit.frog.group, hg = kit.hen.group; let ft = null, hop = 0;
    for (const s of [B.tongue1, B.tongue2]) if (t > s && t < s + 0.42) ft = { k: t < s + 0.12 ? (t - s) / 0.12 : t < s + 0.2 ? 1 : 1 - (t - s - 0.2) / 0.22, to: V(rp[0] + 0.3, Y0 + 3.6, rp[2] + 0.6) };
    if (outro) { fg.position.set(4.2, Y0, 1.9); fg.rotation.y = Math.PI / 2; } else if (t > B.sit) { fg.position.set(1.6, Y0, 6.2); fg.rotation.y = Math.PI / 2 + 0.5; } else { fg.position.set(-3.8, Y0, 2.6); fg.rotation.y = Math.PI - 0.6; }
    for (const s of [2.6, 9.0, 21.0, 28.8, 37.3, 45.2, 49.0, 51.6]) if (t > s && t < s + 0.5) hop = (t - s) / 0.5;
    kit.frog.set(1, t, { hop, tongue: ft });
    let hp = [-3.8, 0, -2.4], hy = 0.6, hs = {};
    for (const [a, b, end] of [[...B.peck1, 12.0], [...B.peck2, 15.2], [...B.peck3, 24.44]]) if (t > a - 0.55 && t < end) {
      const go = pr(a - 0.55, a, lin), back = pr(b, end, lin), top = [nHead.x + 0.2, nHead.y - Y0 + (nRot > 0.5 ? 0.3 : 0.95), nHead.z - (nRot > 0.5 ? 0 : 0.6)];
      const k = back > 0 ? 1 - back : go; hp = hp.map((v, i) => A.lerp(v, top[i], k)); hp[1] += Math.sin(Math.PI * k) * 1.6 * (k < 1 ? 1 : 0); hs = { flap: 1, peck: k > 0.95 ? 1 : 0 }; hy = back > 0 ? Math.PI : 0; if (k >= 1) hp[1] += Math.abs(Math.sin(t * 26)) * 0.25;
    }
    if (outro) { hp = [4.2, 0, -1.9]; hy = Math.PI / 2; hs = { flap: t > B.follow ? 1 : 0 }; } else if (t > B.win - 0.35) { hp = [-0.6, 0, -6.4]; hy = Math.PI / 2; hs = { flap: t < B.look ? 1 : 0 }; }
    hg.position.set(hp[0], Y0 + hp[1], hp[2]); hg.rotation.y = hy; kit.hen.set(1, t, hs);
    const fl = [B.peck1, B.peck2, B.peck3].filter(([a]) => t > a).pop();
    for (let i = 0; i < 26; i++) { const [a, b, c] = S.dph[i], t0 = fl ? fl[0] + a * (fl[1] - fl[0]) : 1e9, age = t - t0; const on = age > 0 && age < 1.5 && !(t >= 24.45 && t < B.sit); S.q.setFromEuler(new THREE.Euler(age * 4 + b * 6, c * 6, age * 5)); S.m4.compose(V(nHead.x + (b - 0.5) * 4 * Math.min(1, age * 2), nHead.y + 1 + Math.sin(Math.min(1, age) * 2.5) * 1.6 - age * 1.8, nHead.z + (c - 0.5) * 4 * Math.min(1, age * 2)), S.q, V(1, 1, 1).multiplyScalar(on ? 1 : 0.0001)); S.feather.setMatrixAt(i, S.m4); } S.feather.instanceMatrix.needsUpdate = true;

    // ================= fire: hand auras + projectiles
    const chN = t > B.charge && t < B.boom, down = t > B.ko && t < B.outro;
    kit.auraN.update(t, { fire: down || outro ? 0 : chN ? 1 : 0.5 }); kit.auraR.update(t, { fire: outro ? 0 : (t > B.boom && t < 31.8) ? 0.3 : 0.75 });
    let shot = null;
    for (const [who, [t0, t1, t2], size] of [['n', B.fireN1, 0.8], ['r', B.fireR1, 1.7], ['n', B.fireN2, 0.8], ['r', B.fireR2, 1.4], ['r', B.fireR3, 1.6], ['r', B.fireR4, 2.4]]) if (t >= t0 && t < t2) shot = { who, t0, t1, t2, size };
    if (shot) {
      const { who, t0, t1, t2, size } = shot, me = who === 'n' ? nabil : red, tg = who === 'n' ? red : nabil;
      const a = F.handOf(me, 'L').getWorldPosition(V(0, 0, 0)), b = F.handOf(me, 'R').getWorldPosition(V(0, 0, 0)), h = a.add(b).multiplyScalar(0.5); h.z += who === 'n' ? -0.8 : 0.8; if (t0 === B.fireR4[0]) h.y += 1.8 * (1 - pr(t1 - 0.05, t1 + 0.05));
      const e = tg.joints.torso.getWorldPosition(V(0, 0, 0)).add(V(0, 0.9, 0));
      if (t < t1) kit.fb.set(true, t, h, null, size * (0.25 + 0.75 * pr(t0, t1, out))); else { const k = (t - t1) / (t2 - t1), p = h.clone().lerp(e, k); p.y += Math.sin(Math.PI * k) * 0.5; kit.fb.set(true, t, p, e.clone().sub(h).normalize(), size); }
    } else kit.fb.set(false, t, V(0, 0, 0), null);
    const chg = pr(B.charge + 0.2, B.boom, (x) => x * x), bp = chN ? V(np[0], Y0 + 7.4 + chg * 0.6, np[2]) : V(np[0] + 0.5, Y0 + 6.9 + Math.sin(t * 2.6) * 0.18, np[2] + 1.8);
    kit.bomb.set(t < B.boom ? 1 : 0, t, chN ? bp.lerp(V(np[0] + 0.5, Y0 + 6.9, np[2] + 1.8), 1 - pr(B.charge, B.charge + 0.4)) : bp, 0.8 + chg * 2.2);
    // blasts: the ultimate and the KO; smaller fire hits use the burst
    const bl = t >= B.ko ? [B.ko, V(0, Y0 + 1.5, 2.6), 5.2] : t >= B.boom ? [B.boom, V(0, Y0 + 2.6, -3.6), 7.5] : t >= 24.45 ? [null, V(0, 0, 0), 1] : t >= B.fireR3[2] ? [B.fireR3[2], V(0, Y0 + 1.2, 2.2), 3.2] : t >= B.fireR1[2] ? [B.fireR1[2], V(0, Y0 + 3, 5.0), 3.4] : [null, V(0, 0, 0), 1];
    kit.blast.update(t, ...bl);
    const ev = HITS.filter((h) => h[0] <= t).pop(); if (ev) { const v = ev[1] === 'red' ? rr.position : nr.position; kit.burst.update(t, ev[0], V(v.x, Y0 - 0.2, v.z), [9, 12, 11, 6].includes(ev[2]) || ev[2] < 9 ? 0xfff0b0 : 0xff8a30, 0.5); } else kit.burst.update(t, null, V(0, 0, 0));
    kit.burst2.update(t, t > B.win ? B.win : null, rr.position, 0xffd84a, 1.1);

    // ================= banana peel (thrown twice, slipped on twice)
    const thr = F.handOf(red, 'R').getWorldPosition(V(0, 0, 0)), pl = S.peel; pl.visible = false;
    for (const [a, b, s, at, end] of [[B.toss1, B.land1, B.slip1, PEEL1, 24.4], [B.toss2, B.land2, B.slip2, PEEL2, 99]]) if (t >= a && t < end && !(at === PEEL2 && outro)) {
      pl.visible = true;
      if (t < b) { const k = (t - a) / (b - a); pl.position.copy(thr).lerp(at, k); pl.position.y += Math.sin(Math.PI * k) * 2.6; pl.rotation.set(k * 9, k * 4, 0); }
      else if (t < s) { pl.position.copy(at); pl.position.y += 0.12; pl.rotation.set(0, 0.6, 0); }
      else { const k = pr(s, s + 0.8, out); pl.position.set(k * 2.4, at.y + 0.12 + Math.sin(Math.PI * k) * 1.2, at.z - k * 1.6); pl.rotation.set(0, 0.6 + k * 9, 0); }
    }
    // ================= meteor: follows Red the whole fight, then drops on his own head as a joke
    const rH = red.joints.head.getWorldPosition(V(0, 0, 0)); let mp = V(rp[0] - 0.6, rr.position.y + 7.4 + Math.sin(t * 2.2) * 0.2, rp[2] - 1.8), mk = 1, tr = 1;
    if (t > B.win - 0.6 && !outro) mp.lerp(V(rH.x, rH.y + 4.0 + Math.sin(t * 2.2) * 0.15, rH.z), pr(B.win - 0.6, B.look));
    if (t > B.bonk - 0.35 && !outro) { const k = Math.min(1, (t - B.bonk + 0.35) / 0.35), hit = V(rH.x, rH.y + 2.5, rH.z); mp = V(rH.x, A.lerp(rH.y + 4.1, hit.y, k * k), rH.z); if (t > B.bonk) { const a = t - B.bonk; mp = V(hit.x + a * 3, Math.max(Y0 + 0.6, hit.y + a * 4 - a * a * 12), hit.z - a * 2.5); tr = 0; } }
    if (outro) mk = 0; kit.met.set(mk, t, mp, { trail: tr });

    // ================= dust, smoke on the loser, dizzy stars
    const dEv = [[B.fall1, V(0, Y0, 3.4)], [B.redLand - 0.35, V(0, Y0, -10.4)], [B.fall2, V(0, Y0, 4.4)], [B.koLand, V(0, Y0, 8.8)]].filter(([a]) => a <= t).pop();
    for (let i = 0; i < 90; i++) { const a = dEv ? t - dEv[0] : 9; if (a > 1.8) { S.dust.hide(i); continue; } const [p0, p1, p2] = S.dph[i], d = (1 - Math.exp(-a * 2.4)) * (1.8 + p1 * 3.4); col.set(0xa89888); S.dust.set(i, dEv[1].x + Math.cos(p0 * 6.28) * d, Y0 + 0.3 + p2 * 1.4 * (1 - Math.exp(-a * 3)), dEv[1].z + Math.sin(p0 * 6.28) * d, 0.7 + a * 0.8, 0.38 * (1 - a / 1.8), col); } S.dust.commit();
    for (let i = 0; i < 40; i++) { const on = t > B.koLand && t < B.outro; if (!on) { S.sm.hide(i); continue; } const [p0, p1, p2] = S.dph[i], age = (t * 0.6 + p0) % 1; col.setScalar(0.28); S.sm.set(i, nHead.x + (p1 - 0.5) * 1.2, nHead.y + 0.4 + age * 2.6, nHead.z + (p2 - 0.5) * 1.2, 0.35 + age * 0.9, 0.35 * (1 - age), col); } S.sm.commit();
    const dz = (t > B.fall1 && t < 22.6) || (t > B.koLand && t < 45); S.stars.visible = dz; if (dz) { S.stars.position.copy(nHead).add(V(0, nRot > 0.5 ? 1.3 : 1.7, 0)); S.stars.rotation.y = t * 4; }

    // ================= camera (always on the +x side)
    const mid = (np[2] + rp[2]) / 2, L = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)); let c;
    const cut = (a, b, A0, B0, e = out) => { const k = pr(a, b, e); return { p: L(A0[0], B0[0], k), l: L(A0[1], B0[1], k), f: A.lerp(A0[2], B0[2], k) }; };
    if (t < 2.2) c = cut(0, 2.2, [[16.5, 4.4, 9.5], [0, 3.6, -0.9], 54], [[15.5, 3.8, 6], [0, 3.6, 3.2], 50]);
    else if (t < 4.4) c = cut(2.2, 4.4, [[14, 3.0, -5], [0, 3.6, 2.6], 48], [[15.5, 3.4, -4], [0, 3.6, 0.6], 50]);
    else if (t < 7.2) c = cut(4.4, 7.2, [[19, 5.2, 7.5], [0, 3.3, 0.5], 54], [[18, 4.8, 6.5], [0, 3.4, 0.2], 53]);
    else if (t < 8.55) c = cut(7.2, 8.5, [[9.8, 2.6, 1.6], [0, 4.2, -4.4], 48], [[8.8, 2.6, 0.6], [0, 4.4, -4.4], 45]);
    else if (t < 9.9) c = cut(8.55, 9.9, [[16, 4.6, 0], [0, 3.6, 3.0], 50], [[15, 4.2, 2], [0, 3.4, 5.8], 48]);
    else if (t < 11.7) c = cut(9.9, 11.7, [[11.5, 5.8, 1.5], [0, 4.7, 6.4], 50], [[11, 5.6, 1.0], [0, 4.9, 5.8], 48]);
    else if (t < 13.05) c = { p: [15.5, 3.6, -1.0], l: [0, 3.6, -2.4], f: 50 };
    else if (t < 14.9) c = cut(13.05, 14.9, [[17, 6.0, 9.5], [0, 3.4, -0.9], 54], [[16.5, 5.4, 8.5], [0, 3.5, -0.1], 53]);
    else if (t < 17.3) c = cut(14.9, 16.2, [[15, 3.0, 5.0], [0, 3.6, 1.5], 50], [[15.5, 3.2, -0.5], [0, 3.6, -2.4], 50]);
    else if (t < 19.1) { const k = pr(B.toss1, B.land1 + 0.1); c = { p: L([11, 4.6, 2.0], [8.0, 3.0, 5.2], k), l: L([0, 4.0, -4.4], [0, 0.9, 0.4], k), f: 46 }; }
    else if (t < 22.0) c = cut(19.1, 21.6, [[14.5, 2.2, 0.0], [0, 3.6, 3.2], 52], [[15, 2.6, 1.4], [0, 3.0, 2.6], 50]);
    else if (t < 24.45) c = cut(22.0, 23.2, [[13, 8.0, 11], [0, 2.8, -1.0], 48], [[12.5, 7.0, 9.5], [0, 2.2, 2.0], 48]);
    else if (t < 27.0) c = cut(24.45, 27.0, [[7.2, 4.6, -1.8], [0, 3.5, 4.1], 44], [[6.0, 4.3, -0.8], [0, 3.6, 4.1], 42]);
    else if (t < B.boom - 0.1) c = cut(27.0, B.boom, [[10, 1.6, -2.2], [0, 4.8, 4.2], 50], [[9.2, 1.4, -1.4], [0, 5.8, 4.2], 54]);
    else if (t < 30.0) c = cut(B.boom - 0.1, 30.0, [[19.5, 6.5, 1.0], [0, 4.2, -1.8], 52], [[20.5, 7.4, -2.0], [0, 4.4, -6.0], 52]);
    else if (t < 32.0) { const k = pr(30.0, 32.0, out); c = { p: L([14.5, 3.0, -4.0], [11, 2.8, -5.5], k), l: [0, rp[1] * 0.8 + 3.1, rp[2]], f: A.lerp(54, 47, k) }; }
    else if (t < 33.45) c = cut(32.0, 33.0, [[15.5, 3.4, -2.0], [0, 3.6, -0.6], 54], [[15.5, 3.4, 1.5], [0, 3.6, 2.6], 50]);
    else if (t < 35.6) c = cut(33.45, 35.4, [[14, 2.2, -1.0], [0, 3.4, 3.4], 52], [[14.5, 2.6, 0.6], [0, 3.0, 3.0], 50]);
    else if (t < B.fireR4[1]) c = cut(35.6, 36.8, [[11, 2.0, 2.2], [0, 4.8, -3.4], 52], [[10, 1.8, 1.4], [0, 5.4, -3.4], 54]);
    else if (t < B.win - 0.35) c = cut(B.fireR4[1] + 0.2, 38.0, [[18, 5.4, 1.0], [0, 3.4, 0.6], 52], [[18, 4.6, 5.0], [0, 3.6, 7.2], 52]);
    else if (t < B.look) c = cut(B.win - 0.35, B.look, [[13, 2.4, 0.4], [0, 4.4, -3.4], 50], [[12, 2.6, -3.0], [0, 4.6, -3.4], 50]);
    else if (t < B.sit) c = cut(B.look, B.sit, [[14.5, 4.8, -1.6], [0, 5.2, -3.4], 50], [[13, 4.6, -2.6], [0, 5.2, -3.4], 48]);
    else if (t < B.outro) c = cut(B.sit, B.outro, [[12.5, 4.0, 2.0], [0, 2.7, 4.0], 46], [[11, 3.6, 2.8], [0, 2.7, 4.0], 44]);
    else c = cut(B.outro, B.end, [[26, 5.0, 0], [0, 4.4, 0], 48], [[24, 4.8, 0], [0, 4.4, 0], 48], io);
    let sh = 0; for (const [t0, amp, d] of [...HITS.map((h) => [h[0], h[2] > 20 ? 0.32 : 0.13, 0.4]), [B.boom, 0.75, 1.1], [B.ko, 0.6, 0.9], [B.fall1, 0.25, 0.4], [B.fall2, 0.25, 0.4], [B.redLand - 0.35, 0.25, 0.4], [B.koLand, 0.3, 0.4], [B.bonk, 0.12, 0.3]]) if (t > t0 && t < t0 + d) sh += amp * (1 - (t - t0) / d); if (chN) sh += chg * 0.09;
    camera.position.set(c.p[0], c.p[1] + Math.cos(t * 53) * sh, c.p[2] + Math.sin(t * 61) * sh); camera.fov = c.f; camera.updateProjectionMatrix(); camera.lookAt(...c.l); camera.rotation.z += Math.sin(t * 1.3) * 0.004;

    // ================= HUD
    const hudOn = (t < B.win - 0.2 ? 1 : 0) * pr(0, 0.3);
    for (const w of ['nabil', 'red']) {
      const s = S.side[w], hs2 = HITS.filter((h) => h[1] === w && h[0] <= t), last = hs2[hs2.length - 1], prev = hs2.length > 1 ? hs2[hs2.length - 2][3] : MAXHP[w], cur = last ? last[3] : MAXHP[w];
      const q = last ? A.lerp(prev, cur, pr(last[0], last[0] + 0.12)) / MAXHP[w] : 1, lg = last ? A.lerp(prev, cur, pr(last[0] + 0.3, last[0] + 0.75)) / MAXHP[w] : 1, b = H.bars[w], j = last && t - last[0] < 0.3 ? Math.sin(t * 90) * 7 : 0;
      const put = (bar, k) => bar.set({ x: s.x0 + s.dir * S.BW * k / 2 + j, sx: k, opacity: hudOn * (k > 0.002 ? 1 : 0) });
      b.bg.set({ x: s.cx + j, opacity: hudOn }); b.in.set({ x: s.cx + j, opacity: hudOn }); put(b.lag, lg); put(b.hp, q); b.hp.mesh.material.color.set(q < 0.25 && Math.sin(t * 14) > 0 ? 0xffffff : s.c);
      for (const n of H.num[w]) n.it.set({ x: s.cx + j, opacity: t >= n.t0 && t < n.t1 ? hudOn : 0 });
    }
    H.nN.set({ opacity: hudOn }); H.nR.set({ opacity: hudOn }); H.vs.set({ opacity: hudOn });
    camera.updateMatrixWorld(true);
    for (const d of H.dmg) { const a = t - d.t0; if (a < 0 || a > 0.85) { d.it.set({ opacity: 0 }); continue; } const v = (d.w === 'red' ? rr.position : nr.position).clone(); v.y = Y0 + 4.6; v.project(camera); d.it.set({ x: Math.max(150, Math.min(930, (v.x + 1) * 540 + (d.i % 2 ? 90 : -60))), y: Math.max(420, Math.min(1500, (v.y + 1) * 960 + 120 + a * 150)), scale: popScale(t, d.t0, { dur: 0.22, tOut: d.t0 + 0.6 }), opacity: 1 }); }
    const T = (it, a, b, o = {}) => it.set({ scale: popScale(t, a, { tOut: b, dur: 0.3 }) * (o.k || 1), opacity: t >= a && t < b + 0.25 ? 1 : 0, rot: o.rot || 0 });
    T(H.strong, B.fireR1[2] - 0.05, 9.9); T(H.miss, B.dodge, 16.9, { rot: 0.08 }); T(H.slip1, B.slip1 + 0.05, 21.9, { rot: -0.06 }); T(H.slip2, B.slip2 + 0.05, 35.4, { rot: 0.06 }); T(H.ult, 28.2, 29.6, { rot: -0.04, k: 1 + Math.sin(t * 30) * 0.02 }); T(H.ko, B.ko + 0.62, 38.75, { rot: -0.05 });
    T(H.win, B.win + 0.05, B.look - 0.25, { rot: -0.04 }); T(H.unused, 41.9, B.sit - 0.25, { rot: 0.03 }); T(H.c1, B.comment + 0.1, B.you - 0.25); T(H.c1b, B.comment + 1.6, B.you - 0.25); T(H.c2, B.you, 99); T(H.btn, B.follow, 99, { k: 1 + Math.max(0, Math.sin((t - B.follow) * 6)) * 0.05 }); T(H.b2, B.follow + 0.95, 99);
    const fw = (t0, d, m) => (t >= t0 && t < t0 + d ? m * (1 - (t - t0) / d) : 0); H.white.set({ opacity: fw(B.boom, 0.28, 0.85) + fw(B.ko, 0.22, 0.7) }); H.redV.set({ opacity: t > 24.45 && t < 27 ? 0.1 + 0.07 * Math.sin(t * 7) : 0 });
    S.subs(t);
  },
};
