// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, block, heal and poison tick below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 0925429f...), only timed here.
// Red (z < 0, left on screen): slime + light + shield + dog.  Viewer "ไม้" (z > 0, right): skeleton + poison + bat + eagle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 58.6;
export const T = {
  crit1: 8.57, light1: 10.95, crit2: 19.43, hp38: 23.66, charge: 25.25, throwB: 26.7, boom: 27.05, reveal: 28.95, crit3: 31.75, bigheal: 34.85,
  five: 42.2, light4: 41.3, ko: 44.65, koFall: 45.4, win: 46.2, card: 47.35, unused: 49.35, end: 51.1, you: 54.2, follow: 55.55, make: 56.6,
};
const MAX = { red: 230, you: 160 };
const ROUND_AT = [0.2, 5.0, 12.75, 14.5, 18.15, 21.45, 25.0, 31.05, 35.95, 37.5];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.6, 'red', -10, 'bat'], [3.35, 'you', -4, 'bash'], [3.95, 'red', 8, 'heal'],
  [8.57, 'red', -15, 'petcrit'], [10.95, 'you', -45, 'lightcrit'], [12.1, 'you', -6, 'pet'], [12.45, 'red', 8, 'heal'],
  [13.35, 'red', -11, 'bat'], [13.9, 'you', -3, 'bash'], [14.25, 'red', 8, 'heal'],
  [15.1, 'red', -11, 'poison'], [15.95, 'red', -8, 'pet'], [16.75, 'you', -22, 'light'], [17.35, 'you', -7, 'pet'], [17.7, 'red', -10, 'tick'], [17.95, 'red', 8, 'heal'],
  [19.43, 'red', -20, 'crit'], [20.75, 'you', -5, 'bash'], [21.05, 'red', -10, 'tick'], [21.3, 'red', 8, 'heal'],
  [21.85, 'red', -11, 'poison'], [22.95, 'you', -25, 'light'], [23.5, 'you', -5, 'pet'], [24.45, 'red', -10, 'tick'], [24.7, 'red', 8, 'heal'],
  [27.05, 'red', -34, 'ult'], [30.4, 'you', -6, 'bash'], [30.7, 'red', -10, 'tick'], [30.9, 'red', 8, 'heal'],
  [31.75, 'red', -23, 'pcrit'], [34.85, 'red', 40, 'bigheal'], [35.5, 'red', -10, 'tick'], [35.75, 'red', 8, 'heal'],
  [36.35, 'red', -9, 'bat'], [36.9, 'you', -4, 'bash'], [37.2, 'red', -10, 'tick'], [37.4, 'red', 8, 'heal'],
  [37.95, 'red', -9, 'poison'], [41.3, 'you', -23, 'light'], [44.65, 'you', -5, 'pet'],
];
// the four attacks Red's shield stopped: [time, what it stopped]
export const BLOCKS = [[6.35, 'power'], [22.35, 'pet'], [33.0, 'pet'], [38.65, 'pet']];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [2.3, -2], [3.1, -2], [3.35, -1.1], [3.6, -2], [4.9, -2], [5.3, -5.5], [8.57, -5.5], [9.0, -6.6], [9.5, -5.8], [12.8, -5.8], [13.15, -1.9], [13.75, -1.9], [13.9, -1.0], [14.1, -1.9], [14.35, -1.9], [14.7, -5.5], [19.43, -5.5], [20.0, -9.2], [20.35, -9.2], [20.72, 1.2], [20.95, 1.2], [21.35, -5.5], [27.05, -5.5], [27.5, -7.3], [30.05, -7.3], [30.37, 2.4], [30.6, 2.4], [31.0, -5], [31.75, -5], [32.1, -6], [36.0, -6], [36.3, -1.9], [36.75, -1.9], [36.9, -1.0], [37.1, -1.9], [37.4, -1.9], [37.75, -5], [60, -5]];
const YOU_Z = [[0, 9], [0.3, 9], [2.3, 2], [4.9, 2], [5.3, 5.5], [10.95, 5.5], [11.4, 7.0], [12.8, 7.0], [13.15, 1.9], [14.35, 1.9], [14.7, 5.5], [18.35, 5.5], [19.35, -3.0], [19.75, -3.0], [20.2, 3.4], [21.0, 3.4], [21.35, 5.0], [36.0, 5.0], [36.3, 1.9], [37.4, 1.9], [37.75, 4.4], [60, 4.4]];
const RUN_R = [[0.3, 2.3], [12.8, 13.17], [20.35, 20.74], [30.05, 30.39], [36.0, 36.32]], RUN_Y = [[0.3, 2.3], [12.8, 13.17], [18.35, 19.35], [36.0, 36.32]];
const HOPS_R = [[4.9, 5.3, 1.4], [14.35, 14.7, 1.0], [20.95, 21.35, 1.6], [30.6, 31.0, 1.4], [37.4, 37.75, 1.0]], HOPS_Y = [[4.9, 5.3, 1.4], [14.35, 14.7, 1.0], [19.75, 20.2, 1.8], [19.1, 19.43, 0.9], [37.4, 37.75, 1.0]];
const BITES = [[11.6, 12.1, 12.8], [16.95, 17.35, 18.0], [23.1, 23.5, 24.2]];
// eagle dives: [leaves, reaches Red, back home, stopped by the shield?]
const DIVES = [[7.55, 8.57, 9.5, 0], [15.35, 15.95, 16.7, 0], [21.9, 22.35, 23.1, 1], [32.35, 33.0, 33.8, 1], [38.0, 38.65, 39.5, 1]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  batW: { shoulderR: [-2.9, 0, -0.25], elbowR: [-0.5, 0, 0], torso: [-0.15, -0.45, 0], head: [0, 0.3, 0], shoulderL: [-0.6, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  batS: { shoulderR: [-1.15, 0, 0.3], elbowR: [-0.05, 0, 0], torso: [0.4, 0.45, 0], head: [-0.25, -0.25, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  batReady: { shoulderR: [-0.95, 0, -0.1], elbowR: [-1.0, 0, 0], torso: [0.1, -0.3, 0], head: [-0.05, 0.25, 0], shoulderL: [-0.6, 0, 0.3], elbowL: [-1.0, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  batHold: { shoulderR: [-1.75, 0, -0.5], elbowR: [-0.1, 0, 0], head: [-0.1, -0.2, 0], shoulderL: [-0.2, 0, 0.4] },
  guardUp: { shoulderL: [-1.0, -0.45, 0], elbowL: [-0.7, 0, 0], shoulderR: [-0.3, 0, -0.35], elbowR: [-0.9, 0, 0], torso: [0.22, 0, 0], head: [0.05, 0, 0], ...legsWide, hipsY: -0.15 },
  bash: { shoulderL: [-1.35, -0.3, 0], elbowL: [-0.2, 0, 0], shoulderR: [0.5, 0, -0.35], torso: [0.35, -0.2, 0], head: [-0.25, 0.1, 0], ...legsWide },
  readyR: { shoulderL: [-0.35, 0, 0.35], elbowL: [-0.7, 0, 0], shoulderR: [-0.9, 0, -0.35], elbowR: [-1.7, 0, 0], torso: [0.1, 0.25, 0], head: [-0.05, -0.2, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  castRW: { shoulderR: [-2.9, 0, -0.3], elbowR: [-0.2, 0, 0], torso: [-0.1, 0.35, 0], head: [-0.2, -0.2, 0], shoulderL: [-0.2, 0, 0.4], ...legsWide },
  castR: { shoulderR: [-1.5, 0, -0.05], elbowR: [0, 0, 0], torso: [0.14, -0.25, 0], head: [0, 0.05, 0], shoulderL: [0.1, 0, 0.45], ...legsWide },
  pray: { shoulderL: [-2.4, 0, 0.75], shoulderR: [-2.4, 0, -0.75], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.4, 0, 0], torso: [-0.12, 0, 0] },
  burn: { torso: [-0.3, 0, 0], head: [-0.35, 0, 0], shoulderL: [-1.9, -0.5, 0.2], elbowL: [-1.4, 0, 0], shoulderR: [-1.9, 0.5, -0.2], elbowR: [-1.4, 0, 0], hipL: [-0.4, 0, 0.1], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0], hipsY: -0.25 },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  hold: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.25, 0.18, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  drain: { shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] },
  sick: { torso: [0.42, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 },
  hopLeg: { hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], shoulderL: [-1.0, -0.2, 0.1], elbowL: [-0.6, 0, 0], shoulderR: [-1.0, 0.2, -0.1], elbowR: [-0.6, 0, 0], torso: [0.2, 0, 0], head: [0.25, 0, 0] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  tossE: { shoulderR: [-1.2, 0, 0], elbowR: [0, 0, 0], torso: [0.2, 0.2, 0], head: [0, -0.1, 0] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  bitten: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.6], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const R0 = P.readyR, Y0 = P.batReady, SIT = 'sitGround';
const hitR = (t) => [[t - 0.35, R0], [t - 0.12, P.guardUp], [t, P.bash], [t + 0.2, P.bash], [t + 0.5, R0]];             // shield bash
const swing = (t, w = 0.4) => [[t - w, Y0], [t - w + 0.2, P.batW], [t - 0.1, P.batW], [t, P.batS], [t + 0.22, P.batS], [t + 0.55, Y0]];
const castAt = (t0, t1, a, b, rest) => [[t0 - 0.45, rest], [t0 - 0.2, a], [t0 - 0.08, a], [t0, b], [t1, b], [t1 + 0.35, rest]];
const block = (t) => [[t - 0.5, R0], [t - 0.25, P.guardUp], [t + 0.45, P.guardUp], [t + 0.75, R0]];
const TR = [[0, R0], ...hitR(3.35), [4.1, P.shrug], [4.7, P.shrug], [4.88, R0], ...block(6.35), [7.2, 'armsCrossed'], [8.3, 'armsCrossed'], [8.5, 'alert'], [8.65, P.blown], [9.1, P.blown], [9.5, R0], ...castAt(10.6, 11.4, P.castRW, P.castR, R0),
  ...hitR(13.9), [15.0, R0], [15.2, P.sick], [15.75, P.sick], [16.1, R0], ...castAt(16.6, 17.1, P.castRW, P.castR, R0), [17.62, P.sick], [18.1, P.sick], [18.4, 'alert'], [19.35, 'alert'], [19.5, P.blown], [20.0, P.blown], [20.25, 'crouch'], ...hitR(20.75).slice(1), [21.75, R0], [21.95, P.guardUp], [22.55, P.guardUp],
  [22.7, P.castRW], [22.8, P.castR], [23.2, P.castR], [23.6, 'armsCrossed'], [25.9, 'armsCrossed'], [26.4, 'alert'], [26.85, P.guard], [28.4, P.guard], [28.95, 'armsCrossed'], [30.0, 'armsCrossed'], ...hitR(30.4).slice(1), [31.7, R0], [31.85, P.sick], [32.4, P.sick], ...block(33.0).slice(1), [34.0, R0], [34.4, P.pray], [35.3, P.pray], [35.7, R0],
  ...hitR(36.9), [37.9, R0], [38.1, 'alert'], [38.4, P.guardUp], [39.1, P.guardUp], [39.4, 'armsCrossed'], [40.5, 'armsCrossed'], [40.8, P.castRW], [41.12, P.castRW], [41.22, P.castR], [41.8, P.castR], [42.2, 'armsCrossed'], [45.8, 'armsCrossed'], [46.25, 'victory'], [47.3, 'victory'], [47.8, 'armsCrossed'], [60, 'armsCrossed']];
const TY = [[0, Y0], ...swing(2.6), [4.2, 'shocked'], [4.75, 'shocked'], [4.88, Y0], ...castAt(5.95, 6.4, P.castW, P.cast, Y0), [7.3, P.batHold], [8.4, P.batHold], [8.8, 'victory'], [9.4, 'victory'], [9.8, 'alert'], [10.8, 'alert'], [11.0, P.burn], [11.5, P.burn], [11.8, P.hopLeg], [12.45, P.hopLeg], [12.7, Y0],
  ...swing(13.35, 0.3), [14.6, Y0], [14.72, P.castW], [14.88, P.castW], [14.98, P.cast], [15.35, P.cast], [15.6, P.batHold], [16.55, P.batHold], [16.8, P.burn], [17.2, P.burn], [17.4, P.hopLeg], [17.85, P.hopLeg], [18.2, Y0], [18.35, Y0], [18.75, P.batW], [19.33, P.batW], [19.43, P.batS], [19.7, P.batS], [20.15, Y0],
  ...castAt(21.75, 22.05, P.castW, P.cast, Y0).slice(1), [22.75, 'alert'], [23.0, P.burn], [23.35, P.burn], [23.55, P.hopLeg], [24.0, P.hopLeg], [24.3, P.sick], [25.1, P.sick], [25.5, P.charge], [26.55, P.charge], [26.75, P.hurl], [27.2, P.hurl], [27.8, 'victory'], [28.8, 'victory'], [29.1, 'shocked'], [30.2, 'shocked'], [30.9, Y0],
  [31.3, Y0], [31.45, P.castW], [31.6, P.castW], [31.68, P.cast], [32.2, P.cast], [32.6, 'victory'], [32.95, 'victory'], [33.3, P.shrug], [34.3, P.shrug], [34.8, 'shocked'], [35.7, 'shocked'], [35.95, Y0], ...swing(36.35, 0.32), [37.6, Y0], [37.72, P.castW], [37.8, P.castW], [37.88, P.cast], [38.2, P.cast], [38.6, 'shocked'], [40.9, 'shocked'], [41.35, P.burn], [41.8, P.burn], [42.1, SIT], [T.ko, SIT], [T.ko + 0.15, P.bitten], [T.koFall, P.lying], [60, P.lying]];
for (const tr of [TR, TY]) { tr.sort((a, b) => a[0] - b[0]); for (let i = 1; i < tr.length; i++) if (tr[i][0] <= tr[i - 1][0]) tr[i][0] = tr[i - 1][0] + 0.01; }

const HITCOL = { bat: 0xffe14a, bash: 0xff8a6a, poison: 0x8aff2a, pcrit: 0x8aff2a, pet: 0xffb060, petcrit: 0xffd84a, light: 0xfff0a0, lightcrit: 0xfff0a0, crit: 0xffe14a, ult: 0xb06aff, tick: 0x8aff2a };
const BIG = ['crit', 'ult', 'petcrit', 'lightcrit', 'pcrit'];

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

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled. Redrawn on one fixed-size canvas.
function hpPanel(hud, { x, y, name, color, icons, flip }) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 190; const g = c.getContext('2d');
  const item = hud.add(c, { x, y, z: 4, opacity: 0 }); let key = '';
  return {
    item,
    draw({ hp, trail, max, poisoned, low, used }) {
      const k = [hp.toFixed(1), trail.toFixed(1), poisoned, low > 0.5, used].join(); if (k === key) return; key = k;
      g.clearRect(0, 0, 500, 190);
      g.fillStyle = 'rgba(10,8,20,0.74)'; roundRect(g, 4, 4, 492, 182, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = low > 0.5 ? '#ff4a3a' : color; g.stroke();
      g.textBaseline = 'middle'; g.font = `bold 38px ${THAI_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = flip ? 'right' : 'left'; g.fillText(name, flip ? 474 : 26, 38);
      g.textAlign = flip ? 'left' : 'right'; g.fillStyle = low > 0.5 ? '#ff8a7a' : '#ffffff'; g.font = `bold 40px ${THAI_FONT}`; g.fillText(`${Math.round(hp)}`, flip ? 26 : 474, 38);
      if (poisoned) { g.font = `34px ${THAI_FONT}`; g.textAlign = 'left'; g.fillText('☠️', 26 + 92, 37); }
      const bx = 24, bw = 452, by = 66, bh = 42; g.fillStyle = '#2a2436'; roundRect(g, bx, by, bw, bh, 14); g.fill();
      g.save(); roundRect(g, bx, by, bw, bh, 14); g.clip();
      const seg = (v, col) => { const w = bw * Math.max(0, v) / max; g.fillStyle = col; g.fillRect(flip ? bx + bw - w : bx, by, w, bh); };
      seg(trail, '#fff0c0'); const f = hp / max; seg(hp, f > 0.5 ? '#3ecf5a' : f > 0.25 ? '#f0b52a' : '#ee3a2e');
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(bx, by, bw, 14); g.restore();
      g.font = `42px ${THAI_FONT}`; g.textAlign = 'center';
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; const dim = i === 4 && !used; g.globalAlpha = dim ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      item.mesh.material.map.needsUpdate = true;
    },
  };
}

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
    const you = createViewer({ name: '@ไม้', accent: VIEWER_ACCENTS.orange }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      slime: F.slimeKit(red), shield: F.shieldKit(red), dog: F.dogKit(red, { pos: [-2.4, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }),
      skel: F.skeletonKit(you, { glow: 0xff8a2a }), bat: F.batKit(you, 'R'), eagle: F.eagleKit(scene, { size: 1.35 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.dog.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), drain: F.createParticles(scene, 120, { soft: true }), splash: F.createParticles(scene, 170), bub: F.createParticles(scene, 60), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    // light: a pillar of light that comes down on its target; shield flash
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 30, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(pillar);
    const core = pillar.clone(); core.material = pillar.material.clone(); core.material.color.set(0xffffff); scene.add(core);
    const pillarLight = new THREE.PointLight(0xffe9a0, 0, 24, 1.2); scene.add(pillarLight);
    const blockRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(blockRing);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the water bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa4f03a).multiplyScalar(1.2) })), F.glowSprite(0x7a3cff, 3.4)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x9a5aff, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8a4aff).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xd8ffb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🟢', '✨', '🛡️', '🐶', '🌟'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ไม้ (คนดู)', color: '#ff8a2a', icons: ['💀', '☠️', '🏏', '🦅', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 180, y: 1560, z: 5, opacity: 0 }));
    const style = { bat: ['#ffffff', 124], bash: ['#ffb0a0', 116], poison: ['#b6ff5a', 124], pet: ['#ffd08a', 116], petcrit: ['#ffe14a', 150], light: ['#fff2a0', 134], lightcrit: ['#fff2a0', 210], crit: ['#ffe14a', 160], pcrit: ['#b6ff5a', 160], ult: ['#d0a0ff', 200], tick: ['#9aff4a', 88], heal: ['#8dffa0', 76], bigheal: ['#fff2a0', 190] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size] = style[kind];
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `💚+${amt}` : kind === 'bigheal' ? `+${amt}` : kind === 'tick' ? `☠️ ${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crits = [T.crit1, T.crit2, T.crit3].map((t0) => ({ t0, it: big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 }) }));
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#d8b0ff', stroke: '#1c0438', strokeWidth: 22, y: 470 });
    const poisonT = big('☠️ ติดพิษ!', { size: 120, color: '#b6ff5a', stroke: '#10240a', strokeWidth: 20, y: 470 });
    const weakT = big('แพ้แสง ×1.5!', { size: 120, color: '#fff2a0', stroke: '#4a2a00', strokeWidth: 20, y: 470 });
    const healT = big('✨ ฮีล!', { size: 150, color: '#fff2a0', stroke: '#4a2a00', strokeWidth: 22, y: 470 });
    const blockT = BLOCKS.map(([t0], i) => ({ t0, it: big(i === 3 ? '🛡️ กันครั้งที่ 4!' : '🛡️ กันได้!', { size: 140, color: '#ffffff', stroke: '#7a1014', strokeWidth: 22, y: 470 }) }));
    const hp38 = big('HP 38', { size: 170, color: '#ffb45a', stroke: '#2a0c04', strokeWidth: 26, y: 470 });
    const two = big('HP 5', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const bonus = hud.add(textCanvas('โบนัสคนดู ตีแรง +14%', { size: 34, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#c85a10', border: '#ffffff', borderWidth: 4, pad: 14, radius: 20, shadow: false }), { x: 808, y: 1572, z: 5, opacity: 0 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('🌟 ร่างที่สอง', { size: 100, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const unused = big('ยังไม่ได้ใช้!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, debris, crack, bomb, bombLight, shell, wave, goldLight, faceLight, stars, ghost, q, spot, pillar, core, pillarLight, blockRing, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crits, ultT, poisonT, weakT, healT, blockT, hp38, two, bonus, ko, winT, card, unused, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'tick' ? 0.35 : BIG.includes(kind) ? 0.5 : Math.abs(amt) < 4 ? 0.7 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    const pulse = (t0, a = 0.3, b = 0.5) => prog(t0 - a, t0 - 0.05) * (1 - prog(t0 + b, t0 + b + 0.35));
    let rz = kn(t, RED_Z) - kR * 0.5; const bk = BLOCKS.reduce((s, [b]) => s + (t >= b && t < b + 0.6 ? Math.exp(-(t - b) * 8) : 0), 0); rz -= bk * 0.7;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 2.3 ? 'angry' : t < 3 ? 'surprised' : t < 5 ? 'happy' : t < 7.2 ? 'determined' : t < 8.4 ? 'smirk' : t < 9.6 ? 'surprised' : t < 11.6 ? 'angry' : t < 12.8 ? 'smirk' : t < 15 ? 'angry' : t < 16.2 ? 'surprised' : t < 17.6 ? 'angry' : t < 18.4 ? 'sad' : t < 20.2 ? 'scared' : t < 23.3 ? 'angry' : t < 26.3 ? 'smirk' : t < 28.6 ? 'surprised' : t < 30 ? 'smirk' : t < 31.6 ? 'angry' : t < 32.6 ? 'surprised' : t < 33.9 ? 'determined' : t < 36 ? 'happy' : t < 38.3 ? 'angry' : t < 40.6 ? 'happy' : t < 42 ? 'angry' : t < T.win - 0.1 ? 'smirk' : t < 47.8 ? 'happy' : 'smirk', A.isBlinking(t, 2));
    kit.slime.set(1, t, { wobble: Math.min(1, kR * 1.2 + bk * 0.6 + win(3.7, 4.8, 0.2) * 0.7), puddle: hopY(HOPS_R) > 0.05 ? 0 : 1 });
    const guard = Math.max(...BLOCKS.map(([b]) => pulse(b)), ...[3.35, 13.9, 20.75, 30.4, 36.9].map((b) => pulse(b, 0.25, 0.15)), win(26.6, 28.8, 0.25));
    kit.shield.set(1, t, { guard: ending ? 0 : guard, flash: Math.min(1, bk * 1.3) });
    kit.auraR.update(t, { light: ending ? 0.25 : 0.4 + 0.6 * Math.max(win(10.1, 11.6), win(16.2, 17.2), win(22.5, 23.4), 0.5 * win(34.2, 35.6), win(40.6, 42)) });

    // ================= the viewer =================
    // the KO spins the body around its middle: th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z)
    const HALF = 3.1, FLAT = 0.68, KOZ = 5.0;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    if (t > T.light4 && t < T.ko) yz = A.lerp(4.4, KOZ, prog(T.light4, T.light4 + 0.5));
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, cz = KOZ + k * 1.8; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const up = prog(T.charge, 26.0) * (1 - prog(27.1, 27.7, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    const bounce = t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y) * (t > 18.6 && t < 19.5 ? 0.6 : 1));
    if (ending) pY = P.rubHead;
    const shiver = (t > 10.9 && t < 11.7 ? 0.05 : 0) + (t > 24.1 && t < 25.2 ? 0.035 : 0) + (t > 41.3 && t < T.ko ? 0.04 : 0);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    for (const [a, b] of [[11.8, 12.45], [17.4, 17.85], [23.55, 24.0]]) if (t > a && t < b) pY.hipsY = (pY.hipsY || 0) + Math.abs(Math.sin((t - a) * 9)) * 0.45;       // hopping on one leg after a dog bite
    you.setPose(pY); you.setExpression('determined', false);
    const mood = ending ? 'sad' : t < 2.9 ? 'angry' : t < 4 ? 'happy' : t < 5 ? 'scared' : t < 6.4 ? 'angry' : t < 7.4 ? 'sad' : t < 9.7 ? 'happy' : t < 12.7 ? 'scared' : t < 15.1 ? 'angry' : t < 16.6 ? 'happy' : t < 18.2 ? 'sad' : t < 22.6 ? 'angry' : t < 25.2 ? 'sad' : t < 27.4 ? 'angry' : t < 28.8 ? 'happy' : t < 31 ? 'scared' : t < 32 ? 'angry' : t < 33.1 ? 'happy' : t < 34.8 ? 'sad' : t < 36 ? 'scared' : t < 38.6 ? 'angry' : t < 42 ? 'scared' : 'sad';
    kit.skel.set(1, t, { mood, jaw: Math.min(1, kY * 1.5 + win(7.5, 9.3) * (0.5 + 0.5 * Math.sin(t * 24)) * 0.6 + win(4.0, 4.9) * 0.9 + win(29.0, 30.3) * 0.9 + win(34.85, 35.8) * 0.9 + win(38.65, 40.4) * 0.8 + win(27.6, 28.8) * (0.5 + 0.5 * Math.sin(t * 24)) * 0.6) });
    kit.bat.set(1, { swing: Math.max(...[2.6, 13.35, 19.43, 36.35].map((b) => prog(b - 0.12, b, lin) * (1 - prog(b + 0.2, b + 0.5)))) });
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 5 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.tag.visible = standing && !ending && (t < 2.3 || (t > 5.2 && t < 7.0) || (t > 14.7 && t < 16.6) || (t > 21.4 && t < 22.6)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(t, { poison: ending ? 0.2 : !standing || t > T.koFall ? 0 : 0.35 + 0.65 * Math.max(win(5.5, 6.6), win(14.6, 15.5), win(21.5, 22.2), win(25.3, 27.2), win(31.2, 32.3), win(37.6, 38.3)) });

    // ================= pets =================
    const near = yz - 2.3, dogHome = [-2.3, rz - 1.0];
    let dx = dogHome[0], dz = dogHome[1], dy = 0, run = running(RUN_R), howl = 0;
    for (const [a, b, c] of BITES) if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.25, c); dx = A.lerp(dogHome[0], -0.7, k); dz = A.lerp(dogHome[1], near, k); dy = t > b - 0.22 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.22) / 0.42) * 1.3 : 0; run = 1; }
    if (t > 43.1 && !ending) {                                                                      // the last bite: trots over, waits, SNAP
      const zEnd = KOZ - 3.6, k = prog(43.1, 44.2, lin); dx = A.lerp(dogHome[0], -0.5, k); dz = A.lerp(dogHome[1], zEnd, k); run = k < 1 ? 0.7 : 0;
      const l = prog(T.ko - 0.16, T.ko, (x) => x) * (1 - prog(T.ko + 0.3, T.ko + 0.7)); dz += l * 1.3; dy = Math.sin(Math.PI * Math.min(1, l)) * 0.8 + l * 0.5;
      if (t > T.win) { howl = win(T.win + 0.1, T.win + 1.4, 0.3); dy += Math.abs(Math.sin((t - T.win) * 6)) * 0.35; }
    }
    if (ending) { dx = 1.7; dz = 5.0; dy = 0; run = 0; }
    kit.dog.group.position.set(dx, ARENA_TOP + dy, dz); kit.dog.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 * prog(T.win, T.win + 0.4) : 0, 0); kit.dog.set(1, t, { run, howl });
    // eagle: circles above its owner; a dive climbs a little, folds the wings and strikes Red's head (or bounces off the shield)
    const eh = new V3(1.7 + Math.sin(t * 0.9) * 0.5, ARENA_TOP + 7.0 + Math.sin(t * 2.1) * 0.25 + (t > T.koFall ? 1 : 0), (t > T.ko ? KOZ : yz) + 1.6), ep = eh.clone(); let fold = 0, pitch = 0.05, yaw = Math.PI;
    for (const [a, b, c, stop] of DIVES) if (t > a && t < c) {
      const hit = new V3(0, ARENA_TOP + (stop ? 4.2 : 5.7), rz + (stop ? 3.2 : 1.7));
      if (t < b) { const k = prog(a, b, (x) => x * x * (1.6 - 0.6 * x)); ep.lerpVectors(eh, hit, k); ep.y += Math.sin(Math.PI * Math.min(1, k * 1.05)) * 1.4 * (1 - k); fold = A.clamp01((k - 0.1) * 3) * (k < 0.85 ? 0.75 : 0.2); pitch = 0.5 * Math.sin(Math.PI * Math.min(1, k + 0.1)) + 0.15; }
      else { const k = prog(b, c, A.ease.out); ep.lerpVectors(hit, eh, k); ep.y += Math.sin(Math.PI * k) * (stop ? 2.2 : 1.6); ep.x += Math.sin(Math.PI * k) * 1.5; yaw = Math.PI + (stop ? Math.sin(Math.PI * k) * 5 * (1 - k) : Math.sin(Math.PI * k) * 2.2); pitch = -0.5 * (1 - k); }
    }
    if (ending) { ep.set(-1.4, ARENA_TOP + 8.0 + Math.sin(t * 2.1) * 0.25, 10.5); yaw = Math.PI; }
    kit.eagle.group.position.copy(ep); kit.eagle.group.rotation.set(0, yaw, 0); kit.eagle.set(1, t, { fold, pitch });

    // ================= attack streams (poison / water), blood drain =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'R').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing && t < 42 ? 3.4 : 1.8), t > T.ko ? KOZ : yz - 0.5);
    const POI = [0xe6ff9a, 0x7de02a, 0x9a3cff], LIG = [0xb0a070, 0xa8903c, 0x9a6a14], front = new V3(0, chR.y, rz + 2.0);
    const streams = [[5.97, 6.55, hY, front, POI, 1.1], [10.62, 11.35, hR, chY, LIG, 1.8], [14.9, 15.3, hY, chR, POI, 1.1], [16.6, 17.05, hR, chY, LIG, 1.2], [21.68, 22.02, hY, chR, POI, 1.1], [22.8, 23.2, hR, chY, LIG, 1.2], [31.6, 32.15, hY, chR, POI, 1.8], [37.82, 38.15, hY, chR, POI, 1.1], [41.18, 41.75, hR, chY, LIG, 1.5]];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    // healing sparkles rise around Red
    const dk = Math.max(win(3.9, 4.8), win(12.4, 13), win(14.2, 14.7), win(17.9, 18.4), win(21.25, 21.7), win(24.65, 25.1), win(30.85, 31.3), win(35.7, 36.1), win(37.35, 37.8), 0.55 * win(34.5, 35.6, 0.2));
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, a = p1 * 6.28 + t * 1.5, rr = 1.3 + p2 * 0.9;
      col.set(t > 34.4 && t < 35.65 ? (p2 < 0.5 ? 0xffe27a : 0xffffff) : p2 < 0.3 ? 0xd0ffd0 : 0x3aff5a);
      fx.drain.set(i, Math.cos(a) * rr, ARENA_TOP + u * 6.5, rz + Math.sin(a) * rr, 0.22 + p1 * 0.24, Math.min(1, dk) * 0.9 * Math.sin(Math.PI * u), col);
    }
    fx.drain.commit();
    // pillar of light: lands on the viewer with every light attack, on Red for the big heal
    const pl = [[T.light1, 1.0, 0.9], [16.75, 0.7, 0.45], [22.95, 0.7, 0.45], [T.light4, 1.0, 0.75]].map(([b, s, d]) => s * (t >= b - 0.08 && t < b + d ? Math.min(1, (t - b + 0.08) / 0.08) * (1 - prog(b + d * 0.4, b + d, lin)) : 0)).reduce((a, b) => Math.max(a, b), 0), hl = win(34.5, 35.6, 0.25);
    const pk2 = Math.max(pl, hl * 0.8), pz = hl > 0 ? rz : yz;
    S.pillar.visible = S.core.visible = pk2 > 0.01; S.pillar.position.set(0, ARENA_TOP + 15, pz); S.core.position.copy(S.pillar.position); S.pillar.scale.set(1 + 0.08 * Math.sin(t * 40), 1, 1 + 0.08 * Math.sin(t * 40)); S.core.scale.set(0.5, 1, 0.5); S.pillar.material.opacity = (hl > 0 ? 0.13 : 0.2) * pk2; S.core.material.opacity = (hl > 0 ? 0.05 : 0.16) * pk2;
    S.pillarLight.position.set(-3, ARENA_TOP + 5, pz); S.pillarLight.intensity = pk2 * 14;
    // shield: a ring of light at each block
    const bl = BLOCKS.filter(([b]) => b <= t).pop(), ba2 = bl ? t - bl[0] : 9; S.blockRing.visible = ba2 < 0.5; S.blockRing.position.set(0, ARENA_TOP + 3.6, rz + 2.1); S.blockRing.scale.setScalar(0.8 + A.ease.out(A.clamp01(ba2 / 0.5)) * 3.6); S.blockRing.material.opacity = 1 - A.clamp01(ba2 / 0.5); S.blockRing.lookAt(-9, 4.5, 8);
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && ev[3] === 'tick' ? 0.35 : ev && BIG.includes(ev[3]) ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // poison bubbles on Red from the first poisoning until he wins
    const pk = ending ? 0 : prog(15.1, 15.4) * (1 - prog(T.win - 0.4, T.win));
    for (let i = 0; i < fx.bub.count; i++) {
      if (pk < 0.01) { fx.bub.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.bub[i], u = (t * (0.5 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t;
      col.set(p3 < 0.3 ? 0x86e02a : 0xa04aff);
      fx.bub.set(i, Math.cos(a) * (1.3 + p1 * 0.7), red.root.position.y + 0.4 + u * 6.4, rz + Math.sin(a) * (1.3 + p1 * 0.6), 0.22 + p3 * 0.24, pk * 0.8 * Math.sin(Math.PI * u), col);
    }
    fx.bub.commit();

    // ================= the ultimate: poison bomb =================
    const grow = prog(T.charge + 0.1, 26.55, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -5.2), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0x9aff4a : 0xb06aff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, -5); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, -5); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, -5 + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides Red, then parts for the reveal
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.9));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 28.2, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.62, 0.7, 0.55); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: falls, landings after the crit
    const dusts = [[20.0, 0, -9], [T.koFall, 0, KOZ + 1.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars, gold shimmer (the unused second form) =================
    const bA = [[2.6, 'red', 0x6a4e10, 0.5], [3.35, 'you', 0x7a2010, 0.4], [6.35, 'red', 0x8a7a40, 0.6], [T.crit1, 'red', 0xffb060, 1.0], [13.35, 'red', 0x6a4e10, 0.45], [13.9, 'you', 0x7a2010, 0.4], [T.crit2, 'red', 0xffd84a, 1.4], [20.75, 'you', 0x7a2010, 0.5], [22.35, 'red', 0x8a7a40, 0.6], [T.boom, 'red', 0x9a5aff, 2.2], [30.4, 'you', 0x7a2010, 0.5], [33.0, 'red', 0x8a7a40, 0.6], [36.35, 'red', 0x6a4e10, 0.45], [36.9, 'you', 0x7a2010, 0.4], [38.65, 'red', 0xb0a060, 0.8], [T.ko, 'you', 0xffb060, 1.2], [T.win, 'red', 0xff3a3a, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA && bA[1] === 'red' ? new V3(0, ARENA_TOP, rz) : new V3(0, ARENA_TOP, t > T.ko ? KOZ - 0.8 : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [[T.light1, 'y', 0xffe27a, 1.3], [12.1, 'y', 0x7a5020, 0.5], [15.1, 'r', 0x3f7a14, 0.6], [15.95, 'r', 0x7a5020, 0.5], [16.75, 'y', 0xc8a040, 0.7], [17.35, 'y', 0x7a5020, 0.5], [21.85, 'r', 0x3f7a14, 0.6], [22.95, 'y', 0xc8a040, 0.7], [23.5, 'y', 0x7a5020, 0.5], [T.crit3, 'r', 0x7ae02a, 1.2], [T.bigheal, 'r', 0xffe27a, 1.0], [37.95, 'r', 0x3f7a14, 0.6], [T.light4, 'y', 0xffe27a, 1.0]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, bB && bB[1] === 'r' ? rz : yz), bB ? bB[2] : 0xffffff, bB ? bB[3] : 1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gk = win(T.card + 0.1, T.end - 0.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 7));
    S.goldLight.position.set(-2.5, 5, rz + 1.5); S.goldLight.intensity = gk * 5;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, rz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), move = (t0, t1, a, b, e = lin) => { const k = prog(t0, t1, e); return { pos: c3(a.pos, b.pos, k), look: c3(a.look, b.look, k), fov: A.lerp(a.fov, b.fov, k) }; };
    let cam;
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const SHOTS = [
      [2.3, [-5.0, 8.6, 20.5], [0.5, 3, 0], 50, [-11.8, 4.0, 5.6], [0, 3.4, 0], 55, inOut],
      [4.95, [-13, 3.0, 1.0], [0, 3.7, 0], 57, [-11.8, 3.6, -0.6], [0, 3.8, -0.4], 56],                 // bat vs shield, side on
      [7.25, [-5.0, 6.8, 15], [0.8, 3.4, -4], 48, [-5.4, 5.6, 13.0], [0.8, 3.6, -4], 45],                // poison into the shield
      [9.45, [-7.6, 3.4, 8.5], [0.6, 5.4, -2.0], 58, [-7.0, 3.6, 4.4], [0, 5.0, -5.6], 52, A.ease.out],  // the eagle dives
      [10.5, [-5.6, 3.0, 0.8], [0, 4.6, -5.6], 47, [-4.8, 3.0, 0.0], [0, 4.8, -5.6], 44],                // Red raises the light
      [11.7, [-7.6, 3.2, -3.6], [0, 4.4, 5.6], 52, [-8.2, 3.8, -4.4], [0, 4.4, 6.2], 54],                // 45!
      [12.8, [-11, 2.6, 2.6], [-0.3, 3.2, 5.4], 54, [-10.4, 3.0, 3.6], [0, 3.6, 6.0], 52],               // dog
      [14.4, [-13, 2.2, -1.2], [0, 3.7, 0], 56, [-12, 2.6, 0.8], [0, 3.7, 0], 55],
      [16.4, [-5.4, 6.8, 15.5], [0.8, 4.0, -4], 48, [-5.8, 6.0, 13.4], [0.6, 4.2, -4.4], 46],            // poisoned, eagle again
      [18.15, [-6.6, 8.0, -13.6], [0.2, 3.4, 3], 47, [-6.6, 6.8, -12], [0, 3.4, 3.8], 46],               // light + dog from Red's side
      [19.2, [-11.5, 2.2, 5.0], [0, 3.8, 3.4], 55, [-11.8, 2.4, -2.6], [0, 4.0, -3.2], 56, (x) => x * x],  // the run-up
      [20.3, [-12.0, 2.4, -3.4], [0, 3.8, -4.2], 57, [-11.6, 3.2, -5.6], [0, 3.6, -6.8], 57, A.ease.out],
      [21.4, [-12.4, 2.8, 0.6], [0, 3.6, 1.4], 57, [-12.0, 3.0, 1.0], [0, 3.6, 1.6], 57],
      [22.7, [-5.2, 6.4, 14.4], [0.8, 4.2, -4], 48, [-5.4, 5.8, 13.0], [0.6, 4.2, -4.4], 46],
      [25.05, [-7.8, 3.8, -4.6], [0, 3.8, 5.0], 50, [-5.4, 4.0, -2.4], [0, 4.0, 5.0], 46],               // HP 38
      [26.68, [-6.5, 1.4, -4.8], [0, 6.0, 5.0], 54, [-7.5, 1.0, -6.4], [0, 8.2, 5.0], 57],               // charge
      [28.2, [-6.6, 10.5, 19], [0, 4.4, -2], 50, [-6.4, 8.6, 17], [0, 3.2, -4], 46, A.ease.out],
      [29.98, [-3.6, 3.0, 3.8], [0, 4.0, -7.1], 47, [-2.8, 3.4, 1.8], [0, 4.4, -7.3], 43],               // still standing
      [31.05, [-12.6, 2.8, 3.4], [0, 3.7, 3.6], 57, [-12.0, 2.8, 2.8], [0, 3.7, 3.0], 57],
      [32.5, [-6.8, 5.6, 14.6], [0.4, 3.6, -3], 48, [-6.4, 4.6, 11.4], [0, 3.7, -4.6], 44, A.ease.out],  // poison critical
      [33.85, [-9.6, 3.6, 3.2], [0, 4.6, -3.4], 56, [-9.0, 3.8, 2.4], [0, 4.6, -4.4], 54],               // blocked
      [35.95, [-5.8, 2.2, 1.6], [0, 5.0, -6], 52, [-6.4, 2.6, 2.4], [0, 4.8, -6], 52],                    // +40
      [37.45, [-13, 2.6, 0.8], [0, 3.7, 0], 56, [-12, 2.4, -0.6], [0, 3.7, 0], 56],
      [39.35, [-9.8, 3.8, 5.0], [0, 4.4, -1.6], 58, [-8.8, 3.6, 2.6], [0, 4.4, -3.8], 53],               // fourth block
      [40.4, [-4.2, 4.0, -3.0], [0, 4.4, 4.4], 48, [-3.4, 4.2, -2.0], [0, 4.6, 4.4], 45],                 // the viewer cannot believe it
      [42.05, [-6.6, 7.6, -13.0], [0, 4.0, 2.4], 48, [-6.8, 6.4, -11.4], [0, 3.8, 3.2], 48],
      [43.4, [-7.4, 4.0, -2.8], [0, 2.8, 4.6], 48, [-5.0, 3.8, -1.2], [0, 2.7, 5.0], 43, inOut],         // HP 5
      [T.win - 0.1, [-11.6, 2.4, -0.4], [0, 2.6, 3.2], 50, [-11.6, 3.4, 4.0], [0, 2.4, 6.4], 57, A.ease.out],
    ];
    let t0s = 0; for (const [t1, p0, l0, f0, p1, l1, f1, e] of SHOTS) { if (!ending && t < t1) { cam = move(t0s, t1, { pos: p0, look: l0, fov: f0 }, { pos: p1, look: l1, fov: f1 }, e || lin); break; } t0s = t1; }
    if (cam) { /* one of the shots above */ }
    else if (!ending) { const a = prog(T.win - 0.1, T.end, lin); cam = { pos: [-6.2 + a * 1.6, 2.0 + a * 0.8, 4.4 - a * 0.6], look: [0, 4.9, -5], fov: 50 }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'tick' && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.3, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + BLOCKS.reduce((s, [b]) => s + shakeAt(b, 0.16, 0.35), 0) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: t > 15.1 && t < T.win, low: 0, used: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.bonus.set({ scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.9 : n.kind === 'tick' ? 0.72 : n.kind === 'bigheal' || BIG.includes(n.kind) ? 1.5 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : (t > T.ko ? KOZ : yz)).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' || n.kind === 'bigheal' ? -30 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      // a tick or a small heal while the camera looks at the other fighter: show it under Red's own HP bar
      const behind = (n.kind === 'tick' || n.kind === 'heal') && ((t >= 16.4 && t < 18.15) || (t >= 22.7 && t < 25.05));
      if (behind) { n.item.set({ x: 420, y: 1555, scale: 0.8 * popScale(t, n.t, { dur: 0.12 }), opacity: 1, rot: -0.04 }); continue; }
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, a, d) => (t >= t0 ? a * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.crit1, 0.25, 0.12), fl(T.light1, 0.35, 0.16), fl(T.crit2, 0.3, 0.14), fl(T.boom, 0.7, 0.24), fl(T.crit3, 0.25, 0.12), fl(T.light4, 0.35, 0.16), fl(T.ko, 0.4, 0.14)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.weakT, 11.15, 12.4, { rot: -0.05 }); pop(H.poisonT, 15.3, 16.4, { rot: -0.05 }); pop(H.ultT, 26.2, 27.4, { rot: 0.04 }); pop(H.healT, 34.7, 35.7, { rot: 0.04 });
    H.crits.forEach(({ t0, it }) => pop(it, t0, t0 + 1.0, { rot: -0.06 })); H.blockT.forEach(({ t0, it }, i) => pop(it, t0 + 0.05, t0 + (i === 3 ? 1.6 : 0.8), { rot: 0.05 })); pop(H.hp38, T.hp38, 24.8, { rot: -0.03 });
    pop(H.two, T.five, 43.25); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 46.0, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.35, T.end - 0.3); pop(H.unused, T.unused, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
