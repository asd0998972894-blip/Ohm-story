// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal and slip below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 63ed4bdc...), only timed here.
// Red (z < 0, left on screen): vampire + water + spear + frog.  Viewer "winning" (z > 0, right): werewolf + fire + banana + cat.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 72.4;
export const T = {
  peel1: 4.5, peel1Land: 5.0, slip1: 5.55, fall1: 6.5, up1: 10.95,
  weak: 14.15, crit: 24.05, charge: 29.45, throwB: 30.5, boom: 30.8, reveal: 32.55, kick: 36.2,
  rage: 39.15, bigFire: 45.35, spear2: 48.1, two: 50.15, peel2: 52.4, peel2Land: 52.9, slip2: 53.65, fall2: 54.6, up2: 57.95,
  ko: 59.2, koFall: 60.0, win: 60.9, card: 62.25, banana: 63.55, end: 64.8, you: 67.95, follow: 69.3, make: 70.35,
};
const MAX = { red: 230, you: 230 };
const ROUND_AT = [0.2, 7.05, 11.2, 13.0, 19.0, 22.3, 28.3, 33.75, 37.1, 41.15, 46.95, 55.6];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.1, 'you', -19, 'weapon'], [2.4, 'red', 4, 'heal'], [4.18, 'red', -8, 'weapon'],
  [8.25, 'red', -22, 'fire'], [10.35, 'red', -8, 'pet'],
  [11.9, 'you', -19, 'weapon'], [12.1, 'red', 4, 'heal'], [12.5, 'red', -8, 'weapon'],
  [14.15, 'you', -30, 'weak'], [14.5, 'red', 6, 'heal'], [16.95, 'you', -8, 'pet'], [17.2, 'red', 2, 'heal'], [18.0, 'red', -20, 'fire'], [18.6, 'red', -9, 'pet'],
  [19.4, 'you', -15, 'weapon'], [20.75, 'red', 3, 'heal'], [21.95, 'red', -8, 'weapon'],
  [22.75, 'red', -19, 'fire'], [24.05, 'red', -15, 'crit'], [25.75, 'you', -26, 'weak'], [26.05, 'red', 5, 'heal'], [27.05, 'you', -8, 'pet'], [27.3, 'red', 2, 'heal'],
  [28.8, 'you', -16, 'weapon'], [29.0, 'red', 3, 'heal'], [30.8, 'red', -35, 'ult'],
  [34.0, 'red', -16, 'fire'], [34.65, 'red', -10, 'pet'], [36.2, 'you', -19, 'kick'], [36.55, 'red', 4, 'heal'],
  [37.6, 'you', -15, 'weapon'], [37.8, 'red', 3, 'heal'], [40.75, 'red', -12, 'weapon'],
  [41.95, 'you', -26, 'weak'], [42.2, 'red', 5, 'heal'], [42.95, 'you', -8, 'pet'], [43.2, 'red', 2, 'heal'], [45.35, 'red', -26, 'fire'], [46.3, 'red', -15, 'pet'],
  [48.1, 'you', -19, 'weapon'], [48.45, 'red', 4, 'heal'], [51.95, 'red', -11, 'weapon'],
  [56.95, 'red', -24, 'fire'], [59.2, 'red', -13, 'pet'],
];
const PEEL1 = -1.9, PEEL2 = -1.9;
const THRUSTS = [2.1, 11.9, 19.4, 28.8, 37.6, 48.1];                                             // spear hits
const SLAPS = [4.18, 12.5, 21.95, 40.75, 51.95];                                                 // banana hits
const FIRES = [[8.05, 9.0, 1], [17.85, 18.35, 0.9], [22.6, 23.2, 1], [33.85, 34.35, 0.9], [45.15, 46.1, 1.9], [56.75, 57.75, 1.6]];
const WATERS = [[13.95, 14.85, 1.5], [25.55, 26.35, 1.3], [41.75, 42.5, 1.4]];
const CATS = [[9.85, 10.35, 11.0], [18.3, 18.6, 19.0], [23.45, 24.05, 24.75], [34.4, 34.65, 35.1], [45.95, 46.3, 46.9]];   // [starts, claws land, home]
const FROGS = [[16.45, 16.95, 17.6], [26.6, 27.05, 27.7], [42.55, 42.95, 43.55]];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [1.9, -3.2], [5.2, -3.2], [T.slip1, PEEL1 - 0.2], [T.up1, -5], [11.4, -5], [11.82, -3.2], [12.65, -3.2], [13.0, -7], [19.05, -7], [19.33, -3.2], [22.05, -3.2], [22.4, -7], [28.42, -7], [28.72, -3.2], [29.1, -3.2], [29.42, -6], [30.8, -6], [31.3, -7.6], [35.4, -7.6], [36.1, 3.0], [36.5, 3.0], [36.9, -0.6], [37.3, -0.6], [37.53, 1.7], [38.0, 1.7], [38.4, -4], [40.9, -4], [41.25, -7], [47.6, -7], [48.02, -3.2], [53.2, -3.2], [T.slip2, PEEL2 - 0.2], [T.up2, -5], [90, -5]];
const YOU_Z = [[0, 9], [0.3, 9], [1.9, 3.0], [2.1, 3.0], [2.4, 3.8], [3.8, 3.8], [4.12, 0.7], [4.3, 0.7], [4.65, 3.4], [6.9, 3.4], [7.6, 4.6], [11.4, 4.6], [11.8, 3.0], [12.2, 3.2], [12.44, 0.7], [12.65, 0.7], [13.0, 6], [14.15, 6], [14.6, 7], [16.4, 7], [17.3, 6], [19.0, 6], [19.3, 3.0], [19.8, 3.7], [21.55, 3.7], [21.9, 0.7], [22.05, 0.7], [22.4, 6], [25.75, 6], [26.2, 6.8], [28.4, 6.8], [28.7, 3.0], [29.05, 3.6], [29.42, 6], [36.2, 6], [36.65, 8.3], [40.35, 8.0], [40.7, -0.1], [40.9, -0.1], [41.25, 6], [41.95, 6], [42.4, 6.8], [44, 6.2], [47.6, 6.2], [48.0, 3.0], [48.1, 3.0], [48.45, 4.7], [51.55, 4.7], [51.9, 0.7], [52.05, 0.7], [52.35, 3.6], [55.6, 3.6], [56.2, 4.4], [90, 4.4]];
const RUN_R = [[0.3, 1.9], [5.2, T.slip1], [11.4, 11.85], [19.05, 19.35], [28.42, 28.74], [35.4, 35.85], [37.3, 37.55], [47.6, 48.04], [53.2, T.slip2]];
const RUN_Y = [[0.3, 1.9], [3.8, 4.1], [11.4, 11.8], [12.2, 12.42], [19.0, 19.3], [21.55, 21.88], [28.4, 28.7], [40.35, 40.68], [47.6, 48.0], [51.55, 51.88]];
const HOPS_R = [[12.65, 13.0, 1.2], [22.05, 22.4, 1.2], [29.1, 29.42, 1], [35.7, 36.4, 1.3], [36.5, 36.9, 0.9], [38.0, 38.4, 1.2], [40.9, 41.25, 1.1]];
const HOPS_Y = [[4.3, 4.65, 1.1], [12.65, 13.0, 1.2], [22.05, 22.4, 1.2], [29.05, 29.42, 1.1], [36.2, 36.65, 1.5], [40.35, 40.7, 1.5], [40.9, 41.25, 1.1], [52.05, 52.35, 1.0]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  spearReady: { shoulderR: [-0.65, 0, -0.35], elbowR: [-0.85, 0, 0], torso: [0.06, -0.2, 0], head: [-0.03, 0.2, 0], shoulderL: [-0.6, 0, 0.35], elbowL: [-1.0, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipR: [0.25, 0, -0.1], kneeR: [0.2, 0, 0], hipsY: -0.12 },
  spearW: { shoulderR: [0.45, 0, -0.3], elbowR: [-1.3, 0, 0], torso: [0.05, -0.6, 0], head: [0, 0.5, 0], shoulderL: [-1.2, 0, 0.1], elbowL: [-0.2, 0, 0], ...legsWide },
  spearS: { shoulderR: [-1.4, 0, 0.1], elbowR: [-0.05, 0, 0], torso: [0.25, 0.45, 0], head: [-0.2, -0.35, 0], shoulderL: [0.6, 0, 0.4], elbowL: [-0.4, 0, 0], hipL: [-0.75, 0, 0.06], kneeL: [0.75, 0, 0], hipR: [0.6, 0, -0.06], kneeR: [0.1, 0, 0], hipsY: -0.25 },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  hold: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.25, 0.18, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  drain: { shoulderL: [-0.9, 0, 0.7], elbowL: [-0.4, 0, 0], shoulderR: [-0.65, 0, -0.5], elbowR: [-0.7, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] },
  soaked: { torso: [0.42, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.25 },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  tossE: { shoulderR: [-1.2, 0, 0], elbowR: [0, 0, 0], torso: [0.2, 0.2, 0], head: [0, -0.1, 0] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  burnt: { shoulderL: [-1.6, 0, 0.9], shoulderR: [-1.6, 0, -0.9], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0], hipL: [-1.0, 0, 0.3], hipR: [-0.6, 0, -0.3], kneeL: [1.0, 0, 0], kneeR: [0.8, 0, 0], head: [0.4, 0, 0] },
  dizzy: { torso: [0.2, 0, 0.12], head: [0.3, 0, -0.2], shoulderL: [0.05, 0, 0.3], shoulderR: [0.05, 0, -0.3], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipL: [0, 0, 0.12], hipR: [0, 0, -0.12], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], hipsY: -0.08 },
  kickW: { hipR: [0.5, 0, -0.15], kneeR: [1.2, 0, 0], hipL: [-0.2, 0, 0.05], torso: [0.1, -0.5, 0], shoulderL: [-0.8, 0, 0.8], shoulderR: [-0.4, 0, -0.9], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] },
  kick: { hipR: [-1.6, 0, -0.1], kneeR: [0.02, 0, 0], hipL: [0.15, 0, 0.05], torso: [-0.35, 0.3, 0], shoulderL: [-0.6, 0, 1.1], shoulderR: [-0.5, 0, -1.0], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0] },
  kneel: { torso: [0.35, 0, 0], head: [0.05, 0, 0], hipL: [-1.35, 0, 0.1], kneeL: [1.4, 0, 0], hipR: [0.1, 0, -0.1], kneeR: [1.45, 0, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.3, 0, -0.25], elbowR: [-0.2, 0, 0], hipsY: -1.0 },
  howl: { shoulderL: [-0.3, 0, 0.9], shoulderR: [-0.3, 0, -0.9], elbowL: [-1.2, 0, 0], elbowR: [-1.2, 0, 0], head: [-0.75, 0, 0], torso: [-0.25, 0, 0], ...legsWide },
  beast: { torso: [0.4, 0, 0], head: [-0.4, 0, 0], shoulderL: [-0.35, 0, 0.75], shoulderR: [-0.35, 0, -0.75], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], hipL: [-0.7, 0, 0.15], kneeL: [0.8, 0, 0], hipR: [0.1, 0, -0.15], kneeR: [0.5, 0, 0], hipsY: -0.3 },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
// pose tracks are built from the hit lists, then a few special beats on top
const spear = (h) => [[h - 0.35, P.spearW], [h - 0.12, P.spearW], [h, P.spearS], [h + 0.25, P.spearS], [h + 0.55, P.spearReady]];
const slapP = (h) => [[h - 0.25, P.wind], [h - 0.1, P.wind], [h, P.strike], [h + 0.15, P.strike], [h + 0.45, 'fightReady']];
const castP = (rest) => ([a, b]) => [[a - 0.35, rest], [a - 0.18, P.castW], [a - 0.08, P.castW], [a, P.cast], [b, P.cast], [b + 0.3, rest]];
const tidy = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
const TR = tidy([[0, P.spearReady], ...THRUSTS.flatMap(spear), ...WATERS.flatMap(castP(P.spearReady)),
  [T.slip1, P.spearReady], [T.slip1 + 0.35, P.slip], [T.fall1, P.lying], [8.2, P.lying], [8.4, P.burnt], [9.1, P.burnt], [9.5, P.lying], [T.up1, P.lying], [11.3, 'crouch'], [11.42, P.spearReady],
  [15.2, P.spearReady], [15.6, 'armsCrossed'], [17.4, 'armsCrossed'], [17.75, P.spearReady], [18.05, P.blown], [18.75, P.blown], [18.95, P.spearReady],
  [20.05, P.spearReady], [20.35, P.drain], [21.4, P.drain], [21.7, P.spearReady], [22.72, P.spearReady], [22.85, P.blown], [23.3, P.guard], [23.95, P.guard], [24.1, P.blown], [24.8, P.blown], [25.05, P.spearReady],
  [26.9, P.spearReady], [27.2, 'armsCrossed'], [28.2, 'armsCrossed'],
  [30.0, P.spearReady], [30.3, 'alert'], [30.7, P.guard], [32.2, P.guard], [32.9, P.spearReady], [33.9, P.spearReady], [34.05, P.blown], [34.75, P.blown], [35.05, P.spearReady], [35.4, P.spearReady], [35.75, P.kickW], [36.08, P.kickW], [36.2, P.kick], [36.45, P.kick], [36.9, P.spearReady], [37.15, P.spearReady],
  [38.4, P.spearReady], [39.0, P.spearReady], [39.4, 'shocked'], [40.6, 'shocked'], [40.78, P.blown], [41.1, P.spearReady],
  [45.2, P.spearReady], [45.4, P.blown], [46.5, P.blown], [46.9, P.spearReady],
  [49.0, P.spearReady], [49.4, 'armsCrossed'], [51.6, 'armsCrossed'], [51.98, P.blown], [52.4, P.blown], [52.8, P.spearReady],
  [T.slip2, P.spearReady], [T.slip2 + 0.35, P.slip], [T.fall2, P.lying], [56.9, P.lying], [57.1, P.burnt], [57.75, P.burnt], [57.9, P.lying], [58.35, P.dizzy], [T.ko, P.dizzy], [T.ko + 0.15, P.slip], [T.koFall, P.lying], [90, P.lying]]);
const TY = tidy([[0, 'fightReady'], ...SLAPS.flatMap(slapP), ...FIRES.flatMap((f) => castP(f[0] > 40 ? P.beast : 'fightReady')(f)),
  [2.08, 'fightReady'], [2.2, P.blown], [2.6, P.blown], [2.95, P.hold], [3.6, P.hold], [3.8, 'fightReady'], [4.4, P.toss], [4.62, P.tossE], [5.1, 'alert'], [6.4, 'alert'], [6.7, 'victory'], [7.3, 'victory'],
  [9.4, 'fightReady'], [10.4, 'victory'], [11.0, 'victory'], [11.3, 'fightReady'], [11.9, P.blown], [12.12, P.blown],
  [14.1, 'fightReady'], [14.3, P.blown], [14.9, P.blown], [15.3, P.soaked], [16.8, P.soaked], [17.0, P.blown], [17.35, 'fightReady'], [19.4, 'fightReady'], [19.52, P.blown], [19.9, P.soaked], [21.0, P.soaked], [21.4, 'fightReady'],
  [23.6, 'fightReady'], [24.2, 'victory'], [24.9, 'victory'], [25.3, 'alert'], [25.72, 'alert'], [25.9, P.blown], [26.4, P.soaked], [28.0, P.soaked], [28.3, 'fightReady'], [28.8, 'fightReady'], [28.92, P.blown], [29.1, P.blown],
  [29.42, 'crouch'], [29.8, P.charge], [30.4, P.charge], [30.56, P.hurl], [31.1, P.hurl], [31.7, 'fightReady'], [32.5, 'alert'], [32.9, 'shocked'], [33.4, 'shocked'], [33.6, 'fightReady'],
  [36.15, 'alert'], [36.3, P.blown], [36.75, P.blown], [37.1, 'crouch'], [37.6, 'crouch'], [37.75, P.blown], [38.1, P.kneel], [38.85, P.kneel], [T.rage, P.howl], [40.0, P.howl], [40.25, P.beast], [41.2, P.beast],
  [41.93, P.beast], [42.1, P.blown], [42.6, P.soaked], [43.9, P.soaked], [44.3, P.beast], [44.85, P.beast], [46.5, P.beast], [48.08, P.beast], [48.2, P.blown], [48.6, P.kneel], [51.2, P.kneel], [51.5, P.beast], [52.25, P.toss], [52.5, P.tossE], [53.1, P.beast], [54.2, P.beast], [54.7, 'victory'], [55.5, 'victory'], [55.9, P.beast], [56.3, P.beast], [58.1, 'fightReady'], [59.1, 'alert'], [59.6, 'victory'], [61.4, 'victory'], [62.0, 'victory'], [62.5, P.hold], [90, P.hold]]);

const HITCOL = { weapon: 0xffe14a, weak: 0x5ad0ff, pet: 0xffb060, fire: 0xff7a2a, crit: 0xffd23a, ult: 0xff8a2a, kick: 0xff5a4a };

function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(31);
  g.strokeStyle = 'rgba(20,14,10,0.95)'; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    let x = 256, y = 256, a = (i / 12) * Math.PI * 2 + r() * 0.4;
    for (let s = 0; s < 9; s++) { g.lineWidth = Math.max(2, 10 - s); g.beginPath(); g.moveTo(x, y); a += (r() - 0.5) * 0.9; x += Math.cos(a) * (18 + r() * 14); y += Math.sin(a) * (18 + r() * 14); g.lineTo(x, y); g.stroke(); }
  }
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 130); gr.addColorStop(0, 'rgba(15,10,8,0.85)'); gr.addColorStop(1, 'rgba(15,10,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled, optional bonus chip
function hpPanel(hud, { x, y, name, color, icons, flip, bonus }) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 190; const g = c.getContext('2d');
  const item = hud.add(c, { x, y, z: 4, opacity: 0 }); let key = '';
  return {
    item,
    draw({ hp, trail, max, low, used, rage }) {
      const k = [hp.toFixed(1), trail.toFixed(1), low > 0.5, used, rage].join(); if (k === key) return; key = k;
      g.clearRect(0, 0, 500, 190);
      g.fillStyle = 'rgba(10,8,20,0.74)'; roundRect(g, 4, 4, 492, 182, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = low > 0.5 ? '#ff4a3a' : color; g.stroke();
      g.textBaseline = 'middle'; g.font = `bold 38px ${THAI_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = flip ? 'right' : 'left'; g.fillText(name, flip ? 474 : 26, 38);
      g.textAlign = flip ? 'left' : 'right'; g.fillStyle = low > 0.5 ? '#ff8a7a' : '#ffffff'; g.font = `bold 40px ${THAI_FONT}`; g.fillText(`${Math.round(hp)}`, flip ? 26 : 474, 38);
      if (rage) { g.font = `bold 30px ${THAI_FONT}`; g.textAlign = 'left'; g.fillStyle = '#ff6a4a'; g.fillText('🔥คลั่ง', 26 + 84, 38); }
      const bx = 24, bw = 452, by = 66, bh = 42; g.fillStyle = '#2a2436'; roundRect(g, bx, by, bw, bh, 14); g.fill();
      g.save(); roundRect(g, bx, by, bw, bh, 14); g.clip();
      const seg = (v, col) => { const w = bw * Math.max(0, v) / max; g.fillStyle = col; g.fillRect(flip ? bx + bw - w : bx, by, w, bh); };
      seg(trail, '#fff0c0'); const f = hp / max; seg(hp, f > 0.5 ? '#3ecf5a' : f > 0.25 ? '#f0b52a' : '#ee3a2e');
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(bx, by, bw, 14); g.restore();
      g.font = `42px ${THAI_FONT}`; g.textAlign = 'center'; g.fillStyle = '#ffffff';
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; g.globalAlpha = i === 4 && !used ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      if (bonus) { g.font = `bold 26px ${THAI_FONT}`; g.textAlign = 'left'; g.fillStyle = '#ffe27a'; g.fillText(bonus, 22, 150); }
      item.mesh.material.map.needsUpdate = true;
    },
  };
}

// camera cuts: [from, to, posA, lookA, fovA, posB, lookB, fovB, ease]. Always from the -x side: Red stays left, the viewer right (like the HP bars).
const CUTS = [
  [0, 1.75, [-5.0, 8.6, 20.5], [0.5, 3, 0], 50, [-11.8, 4.4, 6.6], [0, 3.4, 0], 55, inOut],
  [1.75, 2.95, [-13.6, 3.0, 1.6], [0, 3.6, 0.2], 58, [-12.6, 3.2, 0.8], [0, 3.7, 0.4], 57],
  [2.95, 3.75, [-4.6, 4.4, -2.6], [0, 4.3, 4.2], 44, [-3.8, 4.5, -1.8], [0, 4.5, 4.2], 41],                 // a banana?
  [3.75, 4.75, [-12.8, 2.8, -0.8], [0, 3.7, -0.6], 57, [-12.2, 3.0, 0.2], [0, 3.6, -0.2], 57],
  [4.75, 7.1, [-12.2, 1.6, -1.0], [0, 2.6, -2.2], 56, [-11.6, 2.3, -3.2], [0, 2.4, -3.6], 54],                // slip!
  [7.1, 9.6, [-6.2, 7.6, 15.5], [0, 2.6, -1.5], 48, [-6.6, 6.2, 13.2], [0, 2.2, -2.4], 45],
  [9.6, 11.15, [-10.6, 2.4, -1.2], [0, 1.8, -3.6], 50, [-10.0, 2.8, -2.4], [0, 2.0, -4.0], 48],
  [11.15, 13.0, [-13.4, 2.4, -1.2], [0, 3.7, 0], 57, [-12.4, 2.8, 0.8], [0, 3.7, 0], 56],
  [13.0, 15.0, [-7.2, 7.8, -15.4], [0.2, 3.0, 1.6], 47, [-7.0, 6.6, -13.2], [0, 3.0, 3.0], 46],               // water beats fire
  [15.0, 16.4, [-5.0, 4.4, -2.2], [0, 3.7, 7], 44, [-3.9, 4.2, -0.8], [0, 4.0, 7], 41],
  [16.4, 17.65, [-11.6, 2.6, 3.4], [-0.3, 2.9, 5.4], 53, [-11.0, 2.8, 4.2], [0, 3.2, 5.4], 51],
  [17.65, 19.05, [-7.0, 6.6, 14.5], [0, 3, -2.5], 47, [-7.6, 5.0, 11], [0, 2.9, -4.2], 46],
  [19.05, 20.0, [-13.4, 2.6, 1.6], [0, 3.6, 0.2], 58, [-12.8, 2.9, 0.6], [0, 3.6, 0], 57],
  [20.0, 21.5, [-5.8, 4.2, 3.4], [0, 4.3, -3.2], 46, [-4.9, 3.9, 2.6], [0, 4.6, -3.4], 43],                   // drains blood
  [21.5, 22.4, [-12.8, 2.6, -1.4], [0, 3.6, -0.8], 57, [-12.2, 2.9, -0.4], [0, 3.6, -0.6], 57],
  [22.4, 23.4, [-6.8, 7.4, 16.5], [0, 3, -1.4], 48, [-6.8, 6.4, 14.5], [0, 3, -2.4], 46],
  [23.4, 25.0, [-9.8, 2.4, -2.4], [0, 3.2, -6.0], 50, [-8.4, 3.0, -3.4], [0, 3.6, -7.0], 47],                 // cat crit
  [25.0, 26.5, [-7.2, 7.8, -15.0], [0.2, 3.0, 1.8], 47, [-7.0, 6.8, -13.0], [0, 3.0, 3.4], 45],
  [26.5, 28.3, [-9.6, 2.8, 2.0], [0, 3.1, 6.0], 50, [-7.0, 3.4, 2.0], [0, 3.6, 6.8], 45],
  [28.3, 29.42, [-13.4, 2.4, -1.0], [0, 3.7, 0], 57, [-12.6, 2.7, 0.6], [0, 3.7, 0], 57],
  [29.42, 30.5, [-6.6, 1.4, -4.4], [0, 6.0, 5.8], 53, [-7.6, 1.0, -5.8], [0, 8.2, 5.8], 57],                  // charge
  [30.5, 32.0, [-6.6, 10.5, 20], [0, 4.4, -2], 50, [-6.4, 8.6, 18], [0, 3.2, -5], 46],
  [32.0, 33.75, [-3.6, 3.0, 3.4], [0, 4.0, -7.4], 47, [-2.7, 3.4, 1.4], [0, 4.4, -7.6], 43],
  [33.75, 35.35, [-7.2, 6.4, 14.8], [0, 3, -2.8], 47, [-7.6, 5.0, 11.4], [0, 2.9, -5.2], 46],
  [35.35, 37.05, [-13.4, 3.2, 0.4], [0, 3.6, 1.6], 58, [-11.6, 2.8, 5.4], [0, 3.6, 5.0], 56, inOut],          // spin kick
  [37.05, 38.0, [-12.6, 2.6, 5.6], [0, 3.6, 4.8], 57, [-12.0, 2.9, 5.0], [0, 3.6, 5.0], 56],
  [38.0, 40.25, [-6.6, 2.6, 1.0], [0, 3.0, 7.8], 48, [-4.9, 2.2, 1.6], [0, 4.4, 7.8], 46, inOut],             // rage
  [40.25, 41.25, [-13.2, 2.8, 1.8], [0, 3.8, 1.0], 58, [-12.4, 2.8, -1.4], [0, 3.6, -1.4], 56],
  [41.25, 42.55, [-7.2, 7.8, -15.4], [0.2, 3.0, 1.6], 47, [-7.0, 6.6, -13.2], [0, 3.0, 3.0], 46],
  [42.55, 44.0, [-9.4, 2.8, 2.4], [0, 3.0, 6.0], 50, [-6.6, 3.6, 1.8], [0, 3.6, 6.8], 44],
  [44.0, 45.1, [-6.6, 2.6, -2.6], [0, 4.3, 6.2], 50, [-5.8, 2.4, -1.6], [0, 4.4, 6.2], 47],                  // gathering fire
  [45.1, 46.95, [-8.0, 5.4, 14.0], [0, 3.3, -2.0], 50, [-8.4, 4.0, 9.4], [0, 3.1, -5.2], 48],
  [46.95, 48.9, [-13.6, 2.5, -1.0], [0, 3.6, -0.6], 57, [-12.6, 2.6, 1.2], [0, 3.5, 0.6], 56],
  [48.9, 51.4, [-8.6, 4.4, -2.4], [0, 2.8, 4.2], 48, [-5.6, 3.4, -2.6], [0, 3.4, 3.8], 44, inOut],            // HP 2
  [51.4, 52.6, [-12.8, 2.6, 0.6], [0, 3.6, -0.4], 57, [-12.0, 2.6, -0.4], [0, 3.3, -0.8], 56],
  [52.6, 55.6, [-12.2, 1.5, -0.6], [0, 2.5, -2.0], 56, [-11.4, 2.3, -3.2], [0, 2.4, -3.4], 54],              // slips again
  [55.6, 56.65, [-6.8, 2.6, -4.0], [0, 4.2, 4.2], 50, [-6.0, 2.4, -3.0], [0, 4.3, 4.4], 47],
  [56.65, 57.9, [-7.4, 6.4, 13.4], [0, 2.8, -1.6], 48, [-7.8, 5.0, 10.4], [0, 2.2, -3.0], 46],
  [57.9, 60.7, [-13.2, 2.4, -0.4], [0, 3.9, -3.4], 56, [-12.2, 2.7, -1.6], [0, 3.4, -4.8], 54],              // the last scratch
];

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-14, 15, -5);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.1;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.65;
    stage.renderer.toneMappingExposure = 1.1;

    const red = createRival(); scene.add(red.root);
    const you = createViewer({ name: '@winning', accent: VIEWER_ACCENTS.yellow }); you.root.rotation.y = Math.PI; scene.add(you.root); you.tag.position.y = 7.6;
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      vamp: F.vampireKit(red), spear: F.spearKit(red, 'R', { shaft: 0x8a4a26 }), frog: F.frogKit(red, { pos: [-2.4, 0, -1], size: 0.95 }), auraR: F.createAura(scene, red, { seed: 8 }),
      wolf: F.werewolfKit(you), ban: F.bananaKit(you, 'R'), cat: F.catKit(you, { pos: [2.4, 0, -1.9], size: 0.9 }), auraY: F.createAura(scene, you, { seed: 4, count: 320 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.frog.group); scene.attach(kit.cat.group);                                     // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 420), drain: F.createParticles(scene, 120, { soft: true }), splash: F.createParticles(scene, 170), steam: F.createParticles(scene, 90, { soft: true }), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 150), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const peels = [F.bananaPeel(), F.bananaPeel()]; peels.forEach((p) => scene.add(p));
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -6); crack.renderOrder = 2; scene.add(crack);
    // the fire bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa030).multiplyScalar(1.4) })), F.glowSprite(0xff4a10, 3.4)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0xff8a30, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a20).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffdca0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    // hot swirling surface + two glow layers so the bomb reads as a ball of fire, not a flat disc
    const bc = document.createElement('canvas'); bc.width = 512; bc.height = 256; const bg = bc.getContext('2d'), br = rng(12); bg.fillStyle = '#ff7a14'; bg.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 150; i++) { const x = br() * 512, y = br() * 256, w = 18 + br() * 60, h = 5 + br() * 14; bg.fillStyle = ['#c02a04', '#ff4a08', '#ffb02a', '#fff0a0', '#8a1602'][i % 5]; bg.globalAlpha = 0.55; for (const o of [-512, 0, 512]) { bg.beginPath(); bg.ellipse(x + o, y, w, h, (br() - 0.5) * 0.8, 0, 7); bg.fill(); } }
    const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bomb.children[0].material.map = bt; bomb.children[0].material.color.setScalar(1.05);
    const halo = [1.14, 1.32].map((k, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55 * k, 28, 20), new THREE.MeshBasicMaterial({ color: i ? 0xff2a08 : 0xff7a18, transparent: true, opacity: i ? 0.2 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide })); bomb.add(m); return m; });
    // bright streak along the spear at the moment of the thrust
    const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.16, 1, 10), new THREE.MeshBasicMaterial({ color: 0xffdc90, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); streak.rotation.x = Math.PI / 2; scene.add(streak);
    // claw marks of the cat (three slashes that flash across Red)
    const claw = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 2.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd890).multiplyScalar(0.95), transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.position.x = (i - 1) * 0.55; claw.add(m); } claw.renderOrder = 6; scene.add(claw);
    // arc trail of the spin kick
    const arc = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.9, 48, 1, 0, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); arc.rotation.order = 'YXZ'; scene.add(arc);
    const rageLight = new THREE.PointLight(0xff3a10, 0, 16, 1.3); scene.add(rageLight);
    const goldLight = new THREE.PointLight(0xffc83a, 0, 18, 1.3); scene.add(goldLight);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 8, 1.4); scene.add(faceLight);
    const stars = [0, 1, 2, 3].map(() => { const s = F.glowSprite(0xffd84a, 0.8); scene.add(s); return s; });

    // the "?" newcomer for the ending
    const ghost = createRival({ style: 'ep1' });
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(-4.2, ARENA_TOP, 8.6); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(-4.2, 16, 8.6); spot.target.position.set(-4.2, 0, 8.6); scene.add(spot, spot.target);

    // ---- HUD
    const hud = createHud(1080, 1920);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧛', '💧', '🔱', '🐸', '🦶'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'winning', color: '#ffd23a', icons: ['🐺', '🔥', '🍌', '🐱', '💣'], flip: true, bonus: '⚔️+14%' });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], weak: ['#8fe0ff', 160], pet: ['#ffd08a', 116], fire: ['#ffb04a', 130], crit: ['#ffe14a', 160], ult: ['#ffc05a', 200], kick: ['#ff8a7a', 150], heal: ['#ff9aa6', 64] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size] = style[kind];
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `🩸+${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const weak = big('💧 แพ้ทาง! ×1.5', { size: 124, color: '#9ae6ff', stroke: '#04203a', strokeWidth: 20, y: 480 });
    const crit = big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#ffc05a', stroke: '#3a0a00', strokeWidth: 22, y: 470 });
    const kickT = big('🦶 เตะหมุน!', { size: 150, color: '#ff8a7a', stroke: '#2a0404', strokeWidth: 22, y: 480 });
    const slipT = [0, 1].map((i) => big(i ? 'ลื่นอีก!!' : 'ลื่น!', { size: i ? 190 : 170, color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 24, y: 480 }));
    const rageT = big('🐺 คลั่ง!!', { size: 180, color: '#ff6a3a', stroke: '#2a0000', strokeWidth: 26, y: 480 });
    const two = big('HP 2', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('วินนิ่งชนะ!', { size: 160, color: '#ffe14a', stroke: '#2a1400', strokeWidth: 26, y: 1490 });
    const card = big('❤️ เหลือแค่ 2', { size: 100, color: '#ff8a7a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const saved = big('🍌 กล้วยช่วยไว้!', { size: 96, color: '#ffffff', stroke: '#3a2000', strokeWidth: 16, bg: '#d08a10', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, peels, debris, crack, bomb, halo, streak, bombLight, shell, wave, claw, arc, rageLight, goldLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, weak, crit, ultT, kickT, slipT, rageT, two, ko, winT, card, saved, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'crit' || kind === 'ult' ? 0.5 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    // how enraged the werewolf is (HP under 30%: from the hit at 37.6 on)
    const rage = prog(38.9, T.rage + 0.2) * (ending ? 0 : 1 - 0.75 * prog(T.win, T.win + 0.6));

    // ================= Red =================
    // falls spin the body around its middle: centre (cy, cz), th = lean backwards (0 = standing, PI/2 = flat on the back, head toward -z)
    const HALF = 3.1, FLAT = 0.68, HEAD = -2.4;
    let rz = kn(t, RED_Z), ry = hopY(HOPS_R), th = 0;
    const lieAt = (cy, cz, a) => { th = a; ry = cy - HALF * Math.cos(a); rz = cz + HALF * Math.sin(a); };
    const fall = (t0, t1, z0, turns, peak) => { const k = prog(t0, t1, lin), s = k * k * (3 - 2 * k); lieAt(A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * peak, z0 + s * HEAD, s * (Math.PI / 2 + turns * Math.PI * 2)); };
    const rise = (t0, t1, z0, z1) => { const k = prog(t0, t1); lieAt(A.lerp(FLAT, HALF, k), A.lerp(z0 + HEAD, z1, k), Math.PI / 2 * (1 - k)); };
    if (t >= T.slip1 && t < T.up1) fall(T.slip1, T.fall1, PEEL1 - 0.2, 0, 1.6);
    else if (t >= T.up1 && t < 11.4) rise(T.up1, 11.35, PEEL1 - 0.2, -5);
    else if (t >= T.slip2 && t < T.up2) fall(T.slip2, T.fall2, PEEL2 - 0.2, 1, 2.6);
    else if (t >= T.up2 && t < T.ko) rise(T.up2, 58.4, PEEL2 - 0.2, -5);
    else if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); lieAt(A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, -5 - k * 1.8, Math.PI / 2 * k * k); }
    if (ending) { ry = 0; rz = 9.8; th = 0; }
    const rStand = th < 0.05;
    const bounce = [T.fall1, T.fall2, T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    // the real spin: 2 full turns while closing in, ends facing the viewer when the foot lands
    const spinA = t > 35.6 && t < 36.7 ? -(1 - prog(35.6, T.kick, (x) => x)) * Math.PI * 4 : 0;
    red.root.position.set(ending ? -4.4 : 0, ARENA_TOP + ry + bounce, rz - (rStand && !ending ? kR * 0.5 : 0));
    red.root.rotation.set(-th, ending ? Math.PI : spinA, 0); red.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) red.root.position.y = -30;
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R) * 0.85);
    if (ending) pR = P.rubHead;
    pR = A.addPose(rStand ? A.addPose(pR, A.idle(t + 1.3, 0.7)) : pR, { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 5) * 0.1 * win(58.4, T.ko, 0.2)], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'surprised' : (t < 2.9 ? 'angry' : t < 4.2 ? 'smirk' : t < 5.5 ? 'angry' : t < 8.2 ? 'surprised' : t < 11.3 ? 'scared' : t < 14 ? 'angry' : t < 17.9 ? 'smirk' : t < 19 ? 'surprised' : t < 20.2 ? 'angry' : t < 21.8 ? 'happy' : t < 25 ? 'scared' : t < 28.3 ? 'smirk' : t < 29.6 ? 'angry' : t < 32.7 ? 'surprised' : t < 34 ? 'smirk' : t < 35 ? 'surprised' : t < 36.6 ? 'angry' : t < 39.2 ? 'smirk' : t < 41.3 ? 'scared' : t < 45.2 ? 'smirk' : t < 47 ? 'scared' : t < 48.6 ? 'angry' : t < 51.9 ? 'happy' : t < 53.6 ? 'surprised' : t < T.koFall ? 'scared' : 'sad'), t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    kit.vamp.set(1, t, { lift: Math.min(1, running(RUN_R) * 0.9 + kR * 0.8 + win(20.2, 21.6, 0.3) * 0.7 + win(35.6, 36.6, 0.2) + win(T.boom, 32.4, 0.2) + 0.05) * (rStand ? 1 : 0.1) });
    // levelled while thrusting; lies beside him on the floor
    const aim = Math.max(...THRUSTS.map((h) => prog(h - 0.42, h - 0.2) * (1 - prog(h + 0.3, h + 0.6))));
    kit.spear.set(ending ? 0 : 1 - 0.999 * win(35.45, 36.85, 0.15), rStand ? aim : 0);
    kit.auraR.update(t, { water: ending || !rStand ? 0 : 0.4 + 0.6 * Math.max(...WATERS.map(([a, b]) => win(a - 0.4, b + 0.2, 0.2))) });

    // ================= the viewer =================
    let yz = kn(t, YOU_Z), yy = hopY(HOPS_Y);
    const up = prog(T.charge + 0.1, 30.1) * (1 - prog(31.0, 31.6, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    if (t > T.win - 0.1 && !ending) yy += Math.abs(Math.sin((t - T.win) * 5.2)) * 0.6 * (1 - prog(62.2, 62.6));
    if (ending) { yy = 0; yz = 9.8; }
    you.root.position.set(ending ? 2.6 : 0, ARENA_TOP + yy, yz + (ending ? 0 : kY * 0.5)); you.root.rotation.set(0, Math.PI + (t > T.win - 0.2 && !ending ? 0.5 * prog(T.win - 0.2, T.win + 0.2) : 0), 0);
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (ending) pY = A.poseAt([[T.end, 'victory'], [T.end + 1.2, 'victory'], [T.end + 1.6, P.hold], [T.follow, P.hold], [T.follow + 0.3, 'victory']], t);
    const shiver = win(15.2, 16.8) * 0.03 + win(26.4, 27.9) * 0.03 + win(T.rage - 0.2, 40.2) * 0.05 + win(42.6, 43.9) * 0.03 + win(48.6, 51.3) * 0.04 + win(44.2, 45.2) * 0.04;
    pY = A.addPose(A.addPose(pY, A.idle(t, 0.7)), { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : t < 2.1 ? 'determined' : t < 2.9 ? 'surprised' : t < 3.8 ? 'thinking' : t < 5.4 ? 'angry' : t < 7.2 ? 'happy' : t < 9.6 ? 'angry' : t < 11.2 ? 'happy' : t < 13.4 ? 'angry' : t < 14.1 ? 'surprised' : t < 17.5 ? 'sad' : t < 19.3 ? 'angry' : t < 21.3 ? 'scared' : t < 23.9 ? 'angry' : t < 25.2 ? 'happy' : t < 28.3 ? 'sad' : t < 30.9 ? 'angry' : t < 32.4 ? 'happy' : t < 33.5 ? 'scared' : t < 35.4 ? 'angry' : t < 38.9 ? 'scared' : t < 41.9 ? 'angry' : t < 44 ? 'sad' : t < 48.1 ? 'angry' : t < 51.3 ? 'scared' : t < 54 ? 'angry' : t < 55.6 ? 'happy' : t < 58 ? 'angry' : t < 59.3 ? 'determined' : 'happy', A.isBlinking(t));
    kit.wolf.set(1, t, { rage });
    S.faceLight.position.set(-1.8, you.root.position.y + 5.4, you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (t > T.win && !ending) { S.faceLight.position.set(-3.2, 5.6, yz - 3.4); S.faceLight.intensity = 10; }
    if (ending) { S.faceLight.position.set(-0.5, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.ban.set((t > T.peel1 && t < T.slip1) || (t > T.peel2 && t < T.slip2) ? 0.75 : 1);
    you.tag.visible = !ending && (t < 1.75 || (t > 7.1 && t < 9.6) || (t > 13 && t < 14.9) || (t > 25 && t < 26.5)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { fire: ending ? 0.25 : Math.min(1, (0.45 + 0.35 * rage + 0.55 * Math.max(...FIRES.map(([a, b]) => win(a - 0.5, b + 0.2, 0.2)), win(T.charge, 31, 0.3))) * (1 - 0.75 * Math.max(win(14.2, 17.2, 0.3), win(25.8, 27.9, 0.3), win(42.0, 43.8, 0.3)))) });
    S.rageLight.position.set(-2.4, you.root.position.y + 3, yz - 2.2); S.rageLight.intensity = rage * (6 + Math.sin(t * 13) * 2.5) + 30 * win(T.rage, T.rage + 0.7, 0.1) * (1 - prog(T.rage, T.rage + 0.7));

    // ================= pets =================
    // cat: waits beside its owner, dashes over, leaps with claws out
    const redC = rStand ? [rz + 1.9, 1.5] : [-3.4, 0.9];
    const catHome = [-2.3, yz + 0.9]; let cx = catHome[0], cz = catHome[1], cy = 0, cRun = running(RUN_Y), swipe = 0, cHowl = 0, cTurn = 0;
    for (const [a, b, c] of CATS) if (t > a && t < c) {
      const k = t < b ? prog(a, b, (x) => x) : 1 - prog(b + 0.15, c); cx = A.lerp(catHome[0], -0.5, k); cz = A.lerp(catHome[1], redC[0], k);
      cy = Math.max(0, Math.sin(Math.PI * A.clamp01((t - (b - 0.3)) / 0.55))) * redC[1]; cRun = 1; swipe = win(b - 0.25, b + 0.3, 0.1) * (0.5 + 0.5 * Math.sin((t - b) * 14 + 1.2)); cTurn = t > b + 0.2 ? Math.PI * win(b + 0.2, c, 0.08) : 0;
    }
    if (t > 57.9 && !ending) {                                                                   // the last scratch: strolls over, looks up, SWIPE
      const zEnd = -2.2, k = prog(57.9, 58.75, lin); cx = A.lerp(catHome[0], -0.7, k); cz = A.lerp(catHome[1], zEnd, k); cRun = k < 1 ? 0.7 : 0;
      const l = prog(T.ko - 0.16, T.ko, lin) * (1 - prog(T.ko + 0.3, T.ko + 0.7)); cz -= l * 1.1; cy = l * 1.7; swipe = win(T.ko - 0.2, T.ko + 0.35, 0.08);
      cHowl = 0.5 * win(58.7, T.ko - 0.1, 0.15);
      if (t > T.win - 0.3) { const j = prog(T.win - 0.3, T.win - 0.1); cx = A.lerp(cx, -2.5, j); cz = A.lerp(cz, yz - 1.6, j); cy = Math.abs(Math.sin((t - T.win) * 5.6)) * 0.45 * (1 - prog(62.4, 62.8)); cHowl = win(T.win + 0.1, T.win + 1.4, 0.3); }
    }
    if (ending) { cx = 1.4; cz = 5.4; cy = 0; cRun = 0; }
    kit.cat.group.position.set(cx, ARENA_TOP + cy, cz); kit.cat.group.rotation.set(-0.35 * Math.min(1, cy) * (swipe > 0 ? 1 : 0), Math.PI + cTurn + (t > T.win && !ending ? 0.6 : 0), 0); kit.cat.set(1, t, { run: cRun, howl: cHowl, swipe });
    const lastCat = [...CATS.map((c) => c[1]), T.ko].filter((b) => b <= t).pop(), ca = lastCat != null ? t - lastCat : 9;
    S.claw.visible = ca < 0.45 && !ending; if (S.claw.visible) { S.claw.position.set(-1.6, ARENA_TOP + (rStand || t > T.ko ? 3.4 : 1.4), rz + (rStand || t > T.ko ? 0.2 : -2.8)); S.claw.rotation.set(0, -Math.PI / 2, 0.6); const g = A.ease.out(A.clamp01(ca / 0.12)); S.claw.scale.set(1.2, 1.3 * g, 1); S.claw.children.forEach((m) => { m.material.opacity = 1 - A.clamp01((ca - 0.15) / 0.3); }); }
    // frog: sits behind Red, hops up and slaps with its tongue
    let fz = (rStand ? rz : -5.2) - 1.7, fx0 = -2.3, hop = 0, tongue = 0; if (t > T.slip2) fz = -7.6;
    for (const [a, b, c] of FROGS) if (t > a && t < c) { const u = t < b - 0.1 ? prog(a, b - 0.12, lin) : 1 - prog(b + 0.25, c, lin); fz = A.lerp(rz - 1.7, yz - 5.2, u); fx0 = A.lerp(-2.3, -0.9, u); hop = u > 0 && u < 1 ? Math.abs(Math.sin(Math.PI * u * 2)) : 0; tongue = 4.4 * Math.max(0, 1 - Math.abs(t - b) / 0.16); }
    if (ending) { fx0 = -3.1; fz = 5.0; }
    kit.frog.set(1, t, { hop, tongue }); kit.frog.body.rotation.x = tongue > 0 ? -0.3 : 0;
    kit.frog.group.position.set(fx0, ARENA_TOP + hop * 1.3, fz); kit.frog.group.rotation.set(0, ending ? Math.PI : 0, 0);

    // ================= attack streams (fire / water), blood drain =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = rStand ? new V3(0, ARENA_TOP + 3.6, rz + 0.5) : new V3(0, ARENA_TOP + 1.0 + Math.max(0, t > T.ko && t < T.koFall ? 2 : 0), rz - 2.8), chY = new V3(0, you.root.position.y + 3.4, yz - 0.5);
    const FIR = [0xfff2b0, 0xff9a20, 0xff3a10], WAT = [0xf0fcff, 0x5ad0ff, 0x1a6aff];
    const streams = [...FIRES.map(([a, b, s]) => [a, b, hY, chR, FIR, s]), ...WATERS.map(([a, b, s]) => [a, b, hR, chY, WAT, s])];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc, hot = cols === FIR; col.set(cols[hot ? (u < 0.25 ? 0 : p2 < 0.6 ? 1 : 2) : p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc + (hot ? u * p1 * 0.6 : 0), A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * (hot ? 1.0 : 0.6)), sc > 1.45 ? 0.4 : 0.6, col);
    }
    fx.stream.commit();
    const heals = EVENTS.filter(([, , , kind]) => kind === 'heal');
    const dk = ending ? 0 : heals.reduce((m, [te]) => Math.max(m, Math.abs(te - 20.75) < 0.01 ? win(20.1, 21.5, 0.25) : win(te - 0.15, te + 0.4)), 0);
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xff9aa0 : p2 < 0.75 ? 0xff2a3a : 0xa00818);
      fx.drain.set(i, sw, A.lerp(chY.y, chR.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chY.z, chR.z, u), 0.3 + p1 * 0.3, dk * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev && !ending ? t - ev[0] : 9, sn = ev && ['crit', 'ult', 'weak', 'kick'].includes(ev[3]) ? 1.7 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // steam: water on the burning wolf; smoke from the burnt vampire
    const wet = Math.max(win(14.3, 17.3, 0.3), win(25.9, 28, 0.3), win(42.1, 44, 0.3)), sing = Math.max(win(8.8, 11.2, 0.4), win(46.0, 47.4, 0.4), win(57.4, 59.6, 0.4));
    for (let i = 0; i < fx.steam.count; i++) {
      const k = ending ? 0 : Math.max(wet, sing); if (k < 0.01) { fx.steam.hide(i); continue; }
      const [p0, p1, p2] = ph.steam[i], at = wet > sing ? chY : chR, u = (t * (0.5 + p1 * 0.3) + p0) % 1, a = p2 * 6.28 + t * 0.4; if (wet > sing) col.setRGB(0.82, 0.88, 0.95); else col.setRGB(0.25, 0.22, 0.24);
      fx.steam.set(i, at.x + Math.cos(a) * (0.7 + p1 * 0.6 + u * 0.5), at.y - 1.2 + u * 4.6, at.z + Math.sin(a) * (0.7 + p1 * 0.6 + u * 0.5), 0.5 + u * 0.9, k * 0.22 * Math.sin(Math.PI * u), col);
    }
    fx.steam.commit();

    // ================= the ultimate: fire bomb =================
    const grow = prog(T.charge + 0.1, T.throwB - 0.1, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, you.root.position.z - 0.4), BZ = -6;
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, BZ), fly); S.bomb.children[0].rotation.set(t * 2.2, t * 3.4, 0); S.halo.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * (17 + i * 6)) * 0.05)); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = Math.max(win(T.charge, T.throwB, 0.2), win(44.1, 45.15, 0.2)); if (k < 0.01) { fx.pull.hide(i); continue; }
      const c0 = t < 40 ? S.bomb.position : hY, [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = (t < 40 ? 7 : 4) * (1 - u) + 0.4, y = (p2 - 0.6) * (t < 40 ? 9 : 5) * (1 - u);
      col.set(i % 3 ? 0xff8a20 : 0xfff0b0); fx.pull.set(i, c0.x + Math.cos(a) * rr, c0.y + y, c0.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, BZ); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, BZ); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, BZ + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides Red, then parts for the reveal
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.9));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 31.9, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.42, 0.36, 0.38); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -7 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: falls and landings
    const dusts = [[24.1, 0, -7.4], [T.fall1, 0, -4.5], [36.7, 0, 8], [T.fall2, 0, -4.5], [T.koFall, 0, -7]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();
    // spear streak
    const th0 = THRUSTS.filter((h) => t > h - 0.12 && t < h + 0.22).pop(); S.streak.visible = th0 != null;
    if (th0 != null) { const h = F.handOf(red, 'R').getWorldPosition(new V3()), L = 5.6 * prog(th0 - 0.12, th0); S.streak.position.set(h.x - 0.25, h.y, h.z + L / 2); S.streak.scale.set(1.6, Math.max(0.01, L), 1.6); S.streak.material.opacity = 0.85 * (1 - prog(th0 + 0.04, th0 + 0.22, lin)); }
    // spin kick arc
    const ak = win(35.75, 36.5, 0.15); S.arc.material.opacity = ak * 0.55; S.arc.visible = ak > 0.01; S.arc.position.set(0, ARENA_TOP + 2.6 + ry, rz); S.arc.rotation.set(-Math.PI / 2 + 0.12, spinA + 0.4, 0);

    // ================= banana peels: the viewer tosses them at Red's feet =================
    const tossFrom = F.handOf(you, 'R').getWorldPosition(new V3());
    S.peels.forEach((peel, i) => {
      const [t0, tl, ts, z] = i ? [T.peel2, T.peel2Land, T.slip2, PEEL2] : [T.peel1, T.peel1Land, T.slip1, PEEL1];
      peel.visible = t >= t0 && t < ts + 1.2 && !ending; if (!peel.visible) return;
      if (t < tl) { const k = (t - t0) / (tl - t0); peel.position.set(A.lerp(tossFrom.x, 0, k), A.lerp(tossFrom.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.0, A.lerp(tossFrom.z, z, k)); peel.rotation.set(k * 9, k * 4, 0); }
      else if (t < ts) { peel.position.set(0, ARENA_TOP + 0.12, z); peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(ts, ts + 1.0, A.ease.out); peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.6, z + k * 4.0); peel.rotation.set(k * 6, 0.6 + k * 8, 0); }
    });

    // ================= bursts, KO stars, winner's gold =================
    const bA = [...THRUSTS.map((h) => [h, 'you', 0x6a4e10, 0.45]), ...SLAPS.map((h) => [h, 'red', 0x6a5a10, 0.45]), [T.kick, 'you', 0xff4a3a, 1.0], [T.crit, 'red', 0xc08a20, 0.75], [T.boom, 'red', 0xff7a20, 2.2], [T.rage, 'you', 0xff3a10, 1.3], [T.ko, 'red', 0xffb060, 1.2], [T.win, 'you', 0xffd23a, 1.1]].sort((a, b) => a[0] - b[0]).filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, bA && bA[1] === 'red' ? (rStand ? rz : rz - 2) : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [...FIRES.map(([a, , s]) => [a + 0.2, 'red', 0x8a3a10, 0.6 * s]), ...WATERS.map(([a]) => [a + 0.2, 'you', 0x1a5a9a, 0.9]), ...CATS.map(([, b]) => [b, 'red', 0x7a5020, 0.4]), ...FROGS.map(([, b]) => [b, 'you', 0x3a6a20, 0.45])].sort((a, b) => a[0] - b[0]).filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP - (bB && bB[1] === 'red' && !rStand ? 1.6 : 0), bB && bB[1] === 'red' ? (rStand ? rz : rz - 2.6) : yz), bB ? bB[2] : 0xffffff, bB ? bB[3] : 1);
    const sk = ending ? 0 : Math.max(prog(T.koFall, T.koFall + 0.3), win(T.fall1, 8, 0.3), win(T.fall2, 56.6, 0.3), win(58.3, T.ko, 0.2)); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + (rStand ? 7 : 2.3) + Math.sin(a * 2) * 0.15, (rStand ? rz : rz - 5.4) + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gk = win(T.win, T.end - 0.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 7));
    S.goldLight.position.set(-2.5, 5, yz - 1.5); S.goldLight.intensity = gk * 5;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.9 + p1 * 1.6;
      col.set(i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, yz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer pops in where Red stood =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera =================
    let cam; const cut = CUTS.find(([a, b]) => t >= a && t < b);
    if (cut) { const [a, b, pa, la, fa, pb, lb, fb, e] = cut, k = prog(a, b, e || lin), mix = (u, v) => u.map((x, i) => A.lerp(x, v[i], k)); cam = { pos: mix(pa, pb), look: mix(la, lb), fov: A.lerp(fa, fb, k) }; }
    else if (!ending) { const a = prog(60.7, T.end, lin); cam = { pos: [-6.6 + a * 1.6, 2.2 + a * 0.8, -5.0 + a * 0.6], look: [0, 4.9, 5.2], fov: 50 }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.01), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(T.fall1, 0.2) + shakeAt(T.fall2, 0.3) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05 + shakeAt(T.rage, 0.22, 0.9);
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), blink = Math.sin(t * 9) > 0 ? 1 : 0;
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 45 ? blink : 0, used: t > T.kick, rage: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 45 ? blink : 0, used: t > T.throwB, rage: rage > 0.5 }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.9 : ['ult', 'crit', 'weak', 'kick'].includes(n.kind) ? 1.4 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      const down = n.who === 'red' && !rStand;
      v.set(0, ARENA_TOP + (down ? 3.4 : 5.6), n.who === 'red' ? (down ? rz - 2.4 : rz) : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? -40 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(620, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, k, d) => (t >= t0 ? k * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.crit, 0.25, 0.12), fl(T.kick, 0.35, 0.12), fl(T.boom, 0.9, 0.3), fl(T.spear2, 0.35, 0.12), fl(T.ko, 0.45, 0.14)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.weak, T.weak + 0.1, 15.7, { rot: -0.05 }); pop(H.crit, T.crit, 25.0, { rot: -0.06 }); pop(H.ultT, T.throwB - 0.05, 31.7, { rot: 0.04 }); pop(H.kickT, T.kick, 37.0, { rot: -0.05 });
    pop(H.slipT[0], T.slip1 + 0.6, 7.0, { rot: -0.08 }); pop(H.slipT[1], T.slip2 + 0.15, 55.2, { rot: 0.08 }); pop(H.rageT, T.rage + 0.1, 40.3, { rot: -0.05 }); H.rageT.set({ scale: H.rageT.mesh.scale.x * (1 + 0.05 * Math.sin(t * 30)) });
    pop(H.two, T.two, 51.15); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 60.6, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.35, T.end - 0.3); pop(H.saved, T.banana, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
