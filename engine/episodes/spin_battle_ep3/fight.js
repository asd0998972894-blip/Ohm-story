// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, dodge and heal below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 2649cd8b...), only timed here.
// Red (z < 0, left on screen): human + wind + bow + cat + second form.  EMS (z > 0, right): goblin + wind + hammer + dog + power bomb.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 67.3;
export const T = {
  crit: 2.55, charge: 27.9, throwB: 29.3, boom: 29.6, reveal: 31.67, awake: 34.02, crit2: 39.6, seven: 48.95, last: 52.6, ko: 55.45, koFall: 56.45, win: 56.9, left: 59.35,
  end: 60.2, you: 63.3, follow: 64.65, make: 65.7,
};
const MAX = { red: 200, you: 170 };
const ROUND_AT = [0.2, 6.05, 9.6, 13.8, 17.1, 18.75, 23.7, 25.2, 27.6, 38.3, 42.1, 43.8, 46.0, 49.5];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.55, 'red', -26, 'crit'], [5.45, 'you', -15, 'arrow'],
  [7.45, 'red', -7, 'pet'], [8.05, 'you', -15, 'wind'], [8.8, 'you', -7, 'pet'],
  [10.2, 'red', -19, 'hammer'],
  [14.25, 'red', -17, 'wind'], [14.85, 'red', -8, 'pet'], [16.2, 'you', -14, 'crit'],
  [17.55, 'red', -20, 'hammer'], [18.35, 'you', -14, 'arrow'],
  [19.1, 'red', -12, 'wind'], [19.6, 'red', -9, 'pet'], [20.1, 'you', -15, 'wind'], [20.6, 'you', -9, 'pet'],
  [26.5, 'you', -16, 'wind'],
  [29.6, 'red', -39, 'ult'], [34.1, 'red', 80, 'heal'],
  [39.6, 'red', -22, 'crit'], [41.6, 'you', -10, 'pet'],
  [42.6, 'red', -16, 'hammer'], [43.3, 'you', -15, 'arrow'],
  [44.1, 'red', -16, 'wind'], [44.6, 'red', -8, 'pet'], [45.1, 'you', -18, 'wind'],
  [46.5, 'red', -19, 'hammer'], [47.3, 'you', -15, 'arrow'],
  [50.2, 'red', -16, 'wind'], [51.0, 'red', -9, 'pet'], [55.45, 'you', -20, 'ko'],
];
// [time, who dodges, what they dodge]
export const DODGES = [[6.6, 'red', 'power'], [12.2, 'you', 'weapon'], [15.4, 'you', 'power'], [24.2, 'red', 'weapon'], [24.9, 'you', 'weapon'], [25.5, 'red', 'power'], [25.95, 'red', 'pet'], [27.1, 'you', 'pet'], [40.4, 'red', 'pet'], [41.0, 'you', 'power'], [45.6, 'you', 'pet']];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function kn(t, keys, e = inOut) {                       // keyframed number: keys = [[t, v], ...]
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const HOME = 5;
const RED_Z = [[0, -9], [0.3, -9], [2.3, -2.0], [2.55, -2.0], [3.15, -7.2], [3.8, -7.2], [4.4, -HOME], [29.6, -HOME], [30.0, -6.4], [32.9, -6.4], [33.9, -HOME], [T.win, -HOME], [T.win + 0.7, -2.6], [80, -2.6]];
const YOU_Z = [[0, 9], [0.3, 9], [2.3, 0.7], [3.4, 0.7], [4.0, HOME], [52.7, HOME], [54.9, -0.6], [T.ko, -0.9]];
// hammer jumps: take-off, hit, leave, back home
const LEAPS = [[9.65, 10.2, 10.55, 11.05], [17.1, 17.55, 17.75, 18.12], [23.75, 24.2, 24.4, 24.72], [42.15, 42.6, 42.8, 43.12], [46.05, 46.5, 46.75, 47.12]];
// tornadoes: cast, arrives, from, dodged?, size
const WINDS = [[6.2, 6.6, 'you', 1, 0.8], [7.7, 8.05, 'red', 0, 0.8], [13.85, 14.25, 'you', 0, 0.9], [15.0, 15.4, 'red', 1, 0.9], [18.8, 19.1, 'you', 0, 0.8], [19.75, 20.1, 'red', 0, 0.8], [25.15, 25.5, 'you', 1, 0.8], [26.15, 26.5, 'red', 0, 0.9], [39.1, 39.6, 'you', 0, 1.25], [40.6, 41.0, 'red', 1, 1.1], [43.75, 44.1, 'you', 0, 0.9], [44.7, 45.1, 'red', 0, 1.1], [49.75, 50.2, 'you', 0, 1.0], [54.5, T.ko, 'red', 0, 1.55]];
const ARROWS = [[5.2, 5.45, 0], [11.85, 12.2, 1], [18.12, 18.35, 0], [24.62, 24.9, 1], [43.08, 43.3, 0], [47.08, 47.3, 0]];   // release, hit, dodged?
const DOG = [[7.45, 0], [14.85, 0], [19.6, 0], [25.95, 1], [40.4, 1], [44.6, 0], [51.0, 0]], CAT = [[8.8, 0], [16.2, 0], [20.6, 0], [27.1, 1], [41.6, 0], [45.6, 1]];
const RUN_R = [[0.3, 2.3], [T.win, T.win + 0.7]], RUN_Y = [[0.3, 2.3], [52.75, 54.9]];
const FLIPS = [[11.95, 12.65], [24.68, 25.25]];                       // backflips over the arrows

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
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
  aim: { shoulderL: [-1.52, 0, 0], elbowL: [0, 0, 0], shoulderR: [-1.5, -0.75, 0], elbowR: [-1.6, 0, 0], torso: [0, -0.3, 0], head: [0, 0.3, 0], hipL: [-0.3, 0, 0.06], hipR: [0.35, 0, -0.06], kneeR: [0.15, 0, 0] },
  loose: { shoulderL: [-1.52, 0, 0], elbowL: [0, 0, 0], shoulderR: [-1.2, -1.2, -0.3], elbowR: [-0.7, 0, 0], torso: [0, -0.4, 0], head: [0, 0.4, 0], hipL: [-0.3, 0, 0.06], hipR: [0.35, 0, -0.06] },
  hamUp: { shoulderR: [-2.9, 0, -0.15], elbowR: [-0.3, 0, 0], shoulderL: [-2.6, 0, 0.15], elbowL: [-0.5, 0, 0], torso: [-0.25, 0, 0], head: [-0.1, 0, 0], hipL: [-0.9, 0, 0.1], kneeL: [1.3, 0, 0], hipR: [-0.4, 0, -0.1], kneeR: [1.3, 0, 0] },
  hamHit: { shoulderR: [-0.95, 0, 0.15], elbowR: [-0.05, 0, 0], shoulderL: [-0.9, 0, -0.2], elbowL: [-0.4, 0, 0], torso: [0.5, 0.1, 0], head: [-0.35, 0, 0], hipL: [-0.7, 0, 0.1], kneeL: [0.9, 0, 0], hipR: [0.3, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.25 },
  tuck: { hipL: [-1.7, 0, 0.1], kneeL: [1.9, 0, 0], hipR: [-1.7, 0, -0.1], kneeR: [1.9, 0, 0], shoulderL: [-1.1, 0, 0.2], shoulderR: [-1.1, 0, -0.2], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0], torso: [0.3, 0, 0] },
  kneel: { hipL: [-1.35, 0, 0.1], kneeL: [1.45, 0, 0], hipR: [0.1, 0, -0.1], kneeR: [1.55, 0, 0], footR: [0.4, 0, 0], torso: [0.5, 0, 0], head: [0.35, 0, 0], shoulderL: [-0.7, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.3, 0, -0.2], hipsY: -1.0 },
  power: { shoulderL: [0.2, 0, 1.0], shoulderR: [0.2, 0, -1.0], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], torso: [-0.2, 0, 0], head: [-0.4, 0, 0], hipL: [-0.1, 0, 0.18], hipR: [-0.1, 0, -0.18] },
  tired: { torso: [0.4, 0, 0], head: [0.1, 0, 0], shoulderL: [-0.6, 0, 0.1], elbowL: [-0.4, 0, 0], shoulderR: [-0.4, 0, -0.15], elbowR: [-0.2, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.4, 0, 0], hipR: [-0.3, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.1 },
};
// pose tracks are built from the attack tables, so a move and its hit can never drift apart
function buildTracks() {
  const R = [[0, 'fightReady'], [2.5, 'fightReady'], [2.62, P.blown], [3.2, P.blown], [3.7, 'crouch'], [4.2, 'fightReady']], Y = [[0, 'fightReady'], [2.2, 'fightReady'], [2.4, P.hamUp], [2.55, P.hamHit], [3.2, P.hamHit], [3.5, 'fightReady']];
  for (const [t0, th, , ] of ARROWS) { const w = th === 12.2 ? 0.9 : 0.42; R.push([t0 - w, 'fightReady'], [t0 - w + 0.22, P.aim], [t0 - 0.01, P.aim], [t0 + 0.06, P.loose], [t0 + 0.3, P.loose], [t0 + 0.55, 'fightReady']); }
  for (const [t0, th, who] of WINDS) { const K = who === 'red' ? R : Y; if (th === T.ko) continue; K.push([t0 - 0.28, 'fightReady'], [t0 - 0.12, P.castW], [t0, P.cast], [th + 0.05, P.cast], [th + 0.35, 'fightReady']); }
  for (const [a, b, c, d] of LEAPS) Y.push([a - 0.12, 'crouch'], [a + 0.12, P.hamUp], [b - 0.1, P.hamUp], [b, P.hamHit], [c, P.hamHit], [c + 0.12, P.tuck], [d - 0.05, P.tuck], [d + 0.12, 'fightReady']);
  for (const [a, b] of FLIPS) Y.push([a - 0.1, 'crouch'], [a + 0.12, P.tuck], [b - 0.15, P.tuck], [b + 0.12, 'fightReady']);
  Y.push([20.9, P.tired], [23.4, P.tired], [27.75, 'fightReady'], [28.15, P.charge], [29.18, P.charge], [29.36, P.hurl], [29.8, P.hurl], [30.4, 'fightReady'], [31.2, 'victory'], [33.6, 'victory'], [33.95, 'shocked'], [37.9, 'shocked'], [38.5, 'fightReady'],
    [47.75, P.tired], [49.2, P.tired], [51.3, 'fightReady'], [52.7, 'fightReady'], [54.7, P.hamUp], [T.ko, P.hamUp], [T.ko + 0.15, P.slip], [T.koFall, P.lying], [80, P.lying]);
  R.push([20.95, P.tired], [23.4, P.tired], [28.3, 'fightReady'], [28.8, 'alert'], [29.45, P.guard], [29.6, P.guard], [29.75, P.blown], [30.1, P.kneel], [33.2, P.kneel], [33.9, P.kneel], [34.05, P.power], [35.3, P.power], [35.9, 'armsCrossed'], [38.2, 'armsCrossed'], [38.6, 'fightReady'],
    [47.8, 'fightReady'], [51.25, P.kneel], [53.7, P.kneel], [54.1, P.castW], [54.45, P.castW], [54.6, P.cast], [T.ko + 0.3, P.cast], [T.win - 0.1, 'fightReady'], [T.win + 0.75, 'victory'], [58.4, 'victory'], [58.9, P.tired], [80, P.tired]);
  const clean = (tr) => tr.map((e, i) => [e, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(([e]) => e).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
  return { R: clean(R), Y: clean(Y) };
}
const EXPR_R = [[0, 'angry'], [2.55, 'scared'], [4.3, 'determined'], [5.45, 'smirk'], [7.4, 'surprised'], [7.8, 'angry'], [10.2, 'surprised'], [10.9, 'determined'], [12.3, 'surprised'], [14.25, 'angry'], [16.2, 'happy'], [17.5, 'surprised'], [18, 'determined'], [20.7, 'serious'], [23.7, 'determined'], [24.2, 'smirk'], [25, 'surprised'], [25.5, 'smirk'], [28.2, 'surprised'], [28.9, 'scared'], [30, 'serious'], [33.1, 'determined'], [34, 'angry'], [35.6, 'smirk'], [39.6, 'surprised'], [40.3, 'smirk'], [42.5, 'angry'], [46.5, 'surprised'], [47, 'determined'], [48.5, 'smirk'], [50.1, 'angry'], [51, 'scared'], [53.7, 'determined'], [54.4, 'angry'], [56.9, 'happy'], [58.9, 'surprised'], [T.end, 'smirk']];
const EXPR_Y = [[0, 'determined'], [2.4, 'angry'], [2.8, 'happy'], [5.4, 'surprised'], [6.1, 'determined'], [8.8, 'angry'], [10.2, 'happy'], [11.6, 'surprised'], [12.6, 'happy'], [13.8, 'determined'], [16.2, 'surprised'], [17, 'angry'], [18.3, 'surprised'], [18.7, 'angry'], [20.7, 'serious'], [23.7, 'angry'], [25, 'happy'], [26.5, 'surprised'], [27.7, 'angry'], [29.8, 'happy'], [33.9, 'scared'], [38.3, 'determined'], [39.6, 'happy'], [41.6, 'angry'], [47.3, 'scared'], [49.5, 'angry'], [51.2, 'happy'], [52.7, 'determined'], [54.6, 'surprised'], [T.koFall, 'sad']];
const exprAt = (list, t) => list.filter(([a]) => a <= t).pop()[1];

const HITCOL = { hammer: 0xffc84a, arrow: 0xff6a5a, pet: 0xffb060, wind: 0x9affe0, crit: 0xffe14a, ult: 0x7affc0, ko: 0xffc83a };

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
    const you = createViewer({ name: '@EMS' }); you.root.rotation.y = Math.PI; you.root.scale.setScalar(F.GOBLIN_SCALE); scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      bow: F.bowKit(red), cat: F.catKit(red, { pos: [0, 0, 0] }), auraR: F.createAura(scene, red, { seed: 8 }), second: F.secondFormKit(red),
      goblin: F.goblinKit(you), hammer: F.hammerKit(you, 'R'), dog: F.dogKit(you, { pos: [0, 0, 0] }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }), torY: F.createTornado(scene, { seed: 21 }), torR: F.createTornado(scene, { seed: 33 }),
    };
    scene.attach(kit.dog.group); scene.attach(kit.cat.group);                                    // pets run around on their own
    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 170), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));
    const arrow = F.arrowMesh(); arrow.scale.setScalar(1.25); const arrowGlow = F.glowSprite(0xff7a4a, 1.6); arrow.add(arrowGlow); scene.add(arrow);
    // three claw marks (cat) that flash where the scratch lands
    const claws = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.6), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.position.x = (i - 1) * 0.55; claws.add(m); } scene.add(claws);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -HOME); crack.renderOrder = 2; scene.add(crack);
    // the wind bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9affd8).multiplyScalar(1.2) })), F.glowSprite(0x2affb0, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x6affc8, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5affc0).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xd0ffe8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const goldLight = new THREE.PointLight(0xffc83a, 0, 22, 1.3); scene.add(goldLight);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 26, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(pillar);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧑', '🌪️', '🏹', '🐱', '🌟'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'EMS', color: '#22d3ff', icons: ['👺', '🌪️', '🔨', '🐶', '💣'], flip: true });
    const bonus = hud.add(textCanvas('โบนัสคนดู ตีแรง +14%', { size: 34, color: '#ffffff', stroke: null, strokeWidth: 0, bg: 'rgba(12,90,120,0.9)', border: '#8fe8ff', borderWidth: 4, pad: 12, radius: 20, shadow: false }), { x: 830, y: 1572, z: 4, opacity: 0 });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 130, y: 1555, z: 5, opacity: 0 }));
    const style = { hammer: ['#ffd06a', 140], arrow: ['#ffffff', 124], pet: ['#ffd08a', 112], wind: ['#b8ffe8', 126], crit: ['#ffe14a', 160], ult: ['#9affd8', 200], ko: ['#ffd84a', 190], heal: ['#7dff8a', 170] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => ({ t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `+${amt}` : `${amt}`, { size: style[kind][1], color: style[kind][0], stroke: '#140606', strokeWidth: style[kind][1] / 8 }), { z: 6, opacity: 0 }) }));
    const dodges = DODGES.map(([t, who]) => ({ t, who, item: hud.add(textCanvas('หลบ!', { size: 120, color: '#ffffff', stroke: '#0a2a5a', strokeWidth: 20 }), { z: 6, opacity: 0 }) }));
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crit = [0, 1, 2].map(() => big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 }));
    const even = big('82  VS  81', { size: 170, color: '#ffffff', stroke: '#3a0a3a', strokeWidth: 26, y: 480 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#9affd8', stroke: '#04302a', strokeWidth: 22, y: 470 });
    const hp43 = big('เหลือ 43!', { size: 180, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 26, y: 470 });
    const second = big('🌟 ร่างที่สอง!', { size: 150, color: '#ffd84a', stroke: '#4a1a00', strokeWidth: 24, y: 470 });
    const stronger = big('แรงขึ้น x1.5', { size: 110, color: '#ffffff', stroke: '#4a1a00', strokeWidth: 18, bg: '#b3202a', border: '#ffc94a', pad: 20, radius: 26, y: 470 });
    const seven = big('HP 7', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1450 });
    const left = big('เหลือเลือดแค่ 17!', { size: 116, color: '#ffffff', stroke: '#3a0000', strokeWidth: 18, y: 460 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, arrow, claws, debris, crack, bomb, bombLight, shell, wave, goldLight, pillar, faceLight, stars, ghost, q, spot, tracks: buildTracks(), col: new THREE.Color(),
      hud: { flash, hpR, hpY, bonus, rounds, nums, dodges, crit, even, ultT, hp43, second, stronger, seven, ko, winT, left, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const ending = t >= T.end, awake = t >= T.awake;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && kind !== 'ko' && t >= te && t < te + 0.7 ? (kind === 'pet' ? 0.6 : kind === 'hammer' || kind === 'crit' ? 1.3 : 1) * Math.exp(-(t - te) * 6) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    // dodges: a quick sidestep that starts just before the attack arrives (arrows are jumped with a backflip instead)
    const step = (who) => DODGES.reduce((s, [td, w, kind], i) => (w !== who || (who === 'you' && kind === 'weapon') ? s : s + (i % 2 ? -1 : 1) * A.progress(t, td - 0.26, td - 0.02, A.ease.out) * (1 - A.progress(t, td + 0.2, td + 0.5))), 0);
    const sR = step('red'), sY = step('you');

    // ================= Red =================
    const flown = win(2.55, 3.15, 0.05) * Math.sin(Math.PI * prog(2.55, 3.15, lin)) * 1.6;
    const rz = kn(t, RED_Z) - kR * 0.8, hover = awake && t < 51 ? 0.35 * prog(T.awake, T.awake + 0.5) * (1 - prog(50.6, 51)) * (1 + Math.sin(t * 3) * 0.3) : 0;
    red.root.position.set(ending ? 2.6 : sR * 2.1, ARENA_TOP + (ending ? 0 : flown + hover + Math.abs(sR) * 0.5), ending ? 9.8 : rz);
    red.root.rotation.set(0, ending ? Math.PI : -0.6 * prog(T.win + 0.4, T.win + 0.9), sR * -0.3);
    let pR = A.blendPose(A.poseAt(S.tracks.R, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(ending ? A.POSES.armsCrossed : pR, A.idle(t + 1.3, 0.7)), { torso: [-0.4 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR); red.setExpression(exprAt(EXPR_R, t), A.isBlinking(t, 2));
    const draw = ARROWS.reduce((m, [a, h]) => Math.max(m, t < a ? A.progress(t, a - (h === 12.2 ? 0.68 : 0.22), a - 0.05) * (t > a - 1 ? 1 : 0) : 0), 0);
    kit.bow.set(1, draw);
    kit.second.set(ending ? 0 : A.clamp01((t - T.awake) / 0.5), t);
    kit.auraR.update(t, ending ? { wind: 0.2 } : awake ? { gold: 0.75 } : { wind: 0.35 + 0.65 * WINDS.reduce((m, [a, b, w]) => Math.max(m, w === 'red' ? win(a - 0.3, b + 0.2) : 0), 0) });

    // ================= EMS =================
    const HALF = 3.1 * F.GOBLIN_SCALE, FLAT = 0.62;
    let yz = kn(t, YOU_Z), yy = 0, th = 0, spinY = 0, yx = -sY * 2.1;
    for (const [a, b, c, d] of LEAPS) {
      if (t > a && t < d) { const near = -HOME + 3.3; if (t < b) { const k = prog(a, b, (x) => x); yz = A.lerp(HOME, near, k); yy = Math.sin(Math.PI * Math.pow(k, 0.8)) * 3.2; } else if (t < c) yz = near; else { const k = prog(c, d, (x) => x); yz = A.lerp(near, HOME, k); yy = Math.sin(Math.PI * k) * 1.8; } }
    }
    if (t > 3.4 && t < 4.0) yy = Math.sin(Math.PI * prog(3.4, 4.0, lin)) * 1.6;
    for (const [a, b] of FLIPS) if (t > a && t < b) { const k = prog(a, b, lin); th = -k * Math.PI * 2 * -1; const cy = HALF + Math.sin(Math.PI * k) * 2.2; yy = cy - HALF * Math.cos(th); yz -= HALF * Math.sin(th); }
    if (t >= T.ko) {                                                   // caught by the golden storm: lifted, spun, thrown
      const k = prog(T.ko, T.koFall, lin), s = k * k * (3 - 2 * k); th = s * Math.PI / 2; spinY = (1 - k) * 0 + Math.sin(Math.PI * Math.min(1, k * 1.15)) * 9 * (1 - k);
      const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, cz = A.lerp(-0.9, 4.2, s); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th);
    }
    const up = prog(T.charge, 28.7) * (1 - prog(29.7, 30.3, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    if (t > T.koFall && t < T.koFall + 0.3) yy += Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35;
    if (ending) { yy = 0; yz = 9.8; th = 0; spinY = 0; yx = 0; }
    const standing = Math.abs(th) < 0.05, body = new V3(yx, ARENA_TOP + yy + (standing ? HALF * 1.15 : HALF * Math.cos(th)), yz + (standing ? 0 : HALF * Math.sin(th)));
    you.root.position.set(ending ? -4.4 : yx, ARENA_TOP + yy + Math.abs(sY) * 0.5, yz + (standing ? kY * 0.8 : 0)); you.root.rotation.set(th, Math.PI + spinY, sY * 0.3);
    you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(S.tracks.Y, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y) * (t > 52 ? 0.75 : 1));
    if (ending) pY = P.rubHead;
    const shiver = t > 47.8 && t < 49.4 ? 0.04 : t > 34.0 && t < 37.8 ? 0.025 : 0;
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.4 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    you.setPose(pY); kit.goblin.set(1, t); you.setExpression(ending ? 'happy' : exprAt(EXPR_Y, t), t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(yx - 1.8, ARENA_TOP + yy + (standing ? 5 : 3), yz - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.hammer.set(ending ? 0 : 1);
    you.tag.visible = standing && !ending && (t < 2.2 || (t > 5.6 && t < 6.6) || (t > 13.5 && t < 14.8) || (t > 38.2 && t < 39.8)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(t, { wind: ending ? 0.2 : !standing || t > T.ko ? 0 : 0.35 + 0.65 * Math.max(win(T.charge, 29.5), WINDS.reduce((m, [a, b, w]) => Math.max(m, w === 'you' ? win(a - 0.3, b + 0.2) : 0), 0)) });

    // ================= pets: dash in, bite / scratch, dash home =================
    const pet = (k, list, home, target, face, size) => {
      let x = home[0], z = home[1], y = 0, run = running(face < 0 ? RUN_Y : RUN_R), yaw = 0;
      for (const [b, miss] of list) if (t > b - 0.6 && t < b + 0.95) {
        const over = miss ? 3.2 : 0, go = prog(b - 0.6, b, (u) => u * u * 0.4 + u * 0.6), past = prog(b, b + 0.25, lin), back = prog(b + 0.3, b + 0.95, lin);
        const zz = A.lerp(home[1], target, go) + face * over * past; z = A.lerp(zz, home[1], back); x = A.lerp(A.lerp(home[0], -0.6, go), home[0], back);
        y = t > b - 0.3 && t < b + 0.25 ? Math.sin(Math.PI * (t - b + 0.3) / 0.55) * 1.9 : 0; run = 1; yaw = prog(b + 0.25, b + 0.4) * (1 - prog(b + 0.85, b + 0.95)) * Math.PI;
      }
      k.group.position.set(x, ARENA_TOP + y, z); k.group.rotation.set(0, (face < 0 ? Math.PI : 0) + yaw, 0);
      return run;
    };
    const dogRun = pet(kit.dog, DOG, [-2.5, t < 4 ? yz + 1.6 : t > T.last ? 5.6 : 6.4], rz + 2.2, -1), catRun = pet(kit.cat, CAT, [-2.5, t < 4 ? rz - 1.4 : -6.2], yz - 1.9, 1);
    if (ending) { kit.dog.group.position.set(-3.0, ARENA_TOP, 5.2); kit.cat.group.position.set(1.7, ARENA_TOP, 5.2); kit.dog.group.rotation.y = kit.cat.group.rotation.y = Math.PI; }
    kit.dog.set(1, t, { run: ending ? 0 : dogRun, howl: win(2.9, 4, 0.2) * 0.5 }); kit.cat.set(1, t, { run: ending ? 0 : catRun, howl: win(T.win, T.end, 0.3) * 0.5 });
    const cs = CAT.filter(([b, m]) => !m && b <= t && t < b + 0.45).pop(); S.claws.visible = !!cs;
    if (cs) { const a = (t - cs[0]) / 0.45, s = cs[0] === 16.2 ? 1.4 : 1; S.claws.position.set(yx - 0.9, ARENA_TOP + 3.0, yz - 0.9); S.claws.quaternion.copy(camera.quaternion); S.claws.rotateZ(-0.6); S.claws.scale.set(s, s * Math.min(1, a * 5), 1); S.claws.children.forEach((m) => { m.material.opacity = 1 - a; }); }

    // ================= tornadoes =================
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(yx, t > T.ko ? body.y : ARENA_TOP + yy + 3.0, t > T.ko ? body.z : yz - 0.4);
    for (const who of ['you', 'red']) {
      const w = WINDS.filter(([a, , f]) => f === who && a <= t).pop(), tor = who === 'you' ? kit.torY : kit.torR;
      if (!w || ending) { tor.set(0, t, chR); continue; }
      const [a, b, , miss, size] = w, dir = who === 'you' ? -1 : 1, z0 = (who === 'you' ? yz : rz) + dir * 1.8, z1 = who === 'you' ? rz : b === T.ko ? body.z : yz, last = b === T.ko;
      const u = (t - a) / (b - a), z = u < 1 ? A.lerp(z0, z1, u) : miss ? z1 + dir * (t - b) * 16 : z1, k = Math.min(1, u * 2.5) * (1 - A.progress(t, b + (last ? 0.7 : 0.18), b + (last ? 1.1 : 0.5), lin));
      tor.set(k, t, new V3(miss && u > 0.4 ? 0 : 0, ARENA_TOP, z), size, who === 'red' && awake ? 0xffc83a : 0x9affe0);
    }
    // ================= arrows =================
    const ar = ARROWS.find(([a, h, m]) => t >= a && t < h + (m ? 0.5 : 0)); S.arrow.visible = !!ar && !ending;
    if (ar) { const [a, h, miss] = ar, z = A.lerp(rz + 2.2, HOME - (miss ? 0 : 0.6), (t - a) / (h - a)); S.arrow.position.set(0, ARENA_TOP + A.lerp(4.3, miss ? 1.5 : 3.0, Math.min(1, (t - a) / (h - a))), z); S.arrow.rotation.set(0.08, 0, t * 20); }

    // ================= hit sparks =================
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && ['crit', 'ult', 'ko'].includes(ev[3]) ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the ultimate: wind bomb =================
    const grow = prog(T.charge + 0.1, 29.0, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 8.4, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -HOME), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {                          // energy sucked in: the bomb, then Red's second form
      const k = win(T.charge, T.throwB, 0.2), k2 = win(33.0, T.awake + 0.1, 0.3); if (k + k2 < 0.01) { fx.pull.hide(i); continue; }
      const c = k2 > 0 ? new V3(0, ARENA_TOP + 2.4, rz) : S.bomb.position, [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - (k2 > 0 ? 0.2 : 0.6)) * 9 * (1 - u);
      col.set(k2 > 0 ? (i % 3 ? 0xffc83a : 0xfff4c0) : i % 3 ? 0x6affc8 : 0xffffff); fx.pull.set(i, c.x + Math.cos(a) * rr, c.y + y, c.z + Math.sin(a) * rr, 0.3, Math.max(k, k2) * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, -HOME); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, -HOME); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, -HOME + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.5, T.reveal + 0.5));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.6, T.reveal + 0.5), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 31, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.7, 0.8, 0.76); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    const dusts = [[2.6, 0, -4], [3.15, 0, -7], [10.2, 0, -3], [17.55, 0, -3], [24.2, 0, -3], [42.6, 0, -3], [46.5, 0, -3], [T.koFall, 0, 4.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, second form light, KO stars =================
    const bA = [[2.55, 'red', 0xffc84a, 1.0], [10.2, 'red', 0x8a6010, 0.6], [16.2, 'you', 0xb08020, 0.8], [17.55, 'red', 0x8a6010, 0.6], [T.boom, 'red', 0x7affc0, 2.2], [T.awake, 'red', 0xffc83a, 1.9], [T.crit2, 'red', 0x9affe0, 1.1], [42.6, 'red', 0x8a6010, 0.6], [46.5, 'red', 0x8a6010, 0.7], [T.ko, 'you', 0xffc83a, 1.5], [T.win + 0.7, 'red', 0xff3a3a, 0.9]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(0, ARENA_TOP, bA && bA[1] === 'red' ? rz : bA && bA[0] === T.ko ? -0.5 : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = EVENTS.filter(([te, , amt, kind]) => te <= t && amt < 0 && ['arrow', 'wind', 'pet'].includes(kind)).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, bB && bB[1] === 'red' ? rz : yz), bB && bB[3] === 'wind' ? 0x2f7a64 : 0x7a5020, 0.5);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.1 + Math.sin(a * 2) * 0.15, body.z + 2.2 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const flare = prog(T.awake, T.awake + 0.15) * (1 - prog(35.4, 36.6)), gk = ending ? 0 : Math.max(flare, awake ? 0.3 : 0);
    S.pillar.visible = flare > 0.01; S.pillar.position.set(0, ARENA_TOP + 13, rz); S.pillar.scale.set(0.6 + flare * 0.6, 1, 0.6 + flare * 0.6); S.pillar.material.opacity = flare * (0.17 + 0.04 * Math.sin(t * 23));
    S.goldLight.position.set(-2.8, 5, rz - 0.5); S.goldLight.intensity = gk * 9;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.5;
      col.set(i % 3 ? 0xffc83a : 0xfff4c0); fx.gold.set(i, red.root.position.x + Math.cos(a) * rr, ARENA_TOP + u * 8, rz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
    }
    fx.gold.commit();

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and EMS right (matches the HP bars) =================
    // [t0, t1, position a, look a, fov a, position b, look b, fov b]
    const CAMS = [
      [0, 2.1, [-5.0, 7.5, 20], [2, 3, 0], 50, [-9.0, 4.0, 11], [0, 3.4, -0.4], 52, inOut],
      [2.1, 4.25, [-12.4, 2.6, 1.6], [0, 3.8, -0.6], 56, [-12.2, 3.0, -2.2], [0, 3.2, -3.4], 56],                 // hammer crit
      [4.25, 5.3, [-7.6, 3.6, 3.0], [0, 4.4, -5], 50, [-6.6, 3.6, 1.8], [0, 4.5, -5], 48],                       // Red draws the bow
      [5.3, 6.1, [-9.2, 3.4, -3.6], [0, 3.2, 4.6], 48, [-8.0, 3.4, -3.0], [0, 3.2, 4.8], 46],
      [6.1, 7.55, [-6.4, 8.0, 17.6], [0, 3, -0.8], 47, [-6.4, 7.0, 15.8], [0, 2.9, -1.4], 46],
      [7.55, 9.55, [-6.6, 8.0, -17.4], [0, 3.0, 1.0], 47, [-6.4, 6.8, -15.6], [0, 3.0, 1.6], 46],
      [9.55, 10.95, [-14.5, 2.4, -0.6], [0, 4.2, -1.2], 57, [-13.6, 2.8, -2.8], [0, 3.8, -3.3], 56],                   // hammer jump
      [10.95, 11.8, [-7.6, 3.6, 3.0], [0, 4.4, -5], 50, [-6.6, 3.6, 1.8], [0, 4.5, -5], 48],                     // aims
      [11.8, 13.75, [-12.4, 2.6, 1.8], [0, 4.8, 4.0], 57, [-11.4, 3.0, 3.4], [0, 4.2, 4.8], 52],                  // backflip
      [13.75, 14.95, [-6.4, 7.6, 17], [0, 3, -1.0], 47, [-6.4, 6.6, 15], [0, 2.9, -1.8], 45],
      [14.95, 17.05, [-10.4, 3.4, -4.4], [0, 3.3, 4.0], 50, [-7.4, 3.4, -2.0], [0, 3.1, 4.8], 46],                // cat crit
      [17.05, 18.0, [-14.5, 2.4, -0.6], [0, 4.2, -1.2], 57, [-13.6, 2.8, -2.8], [0, 3.8, -3.3], 56],
      [18.0, 18.75, [-9.2, 3.4, -3.8], [0, 3.2, 4.4], 48, [-8.4, 3.4, -3.2], [0, 3.2, 4.8], 46],
      [18.75, 19.75, [-6.4, 8.0, 17.2], [0, 3, -1.0], 47, [-6.4, 7.2, 16], [0, 2.9, -1.6], 46],
      [19.75, 20.95, [-6.6, 8.0, -17.4], [0, 3.0, 1.0], 47, [-6.4, 6.8, -15.6], [0, 3.0, 1.6], 46],
      [20.95, 22.3, [-7.6, 3.6, 3.0], [0, 4.4, -5], 50, [-6.6, 3.6, 1.8], [0, 4.5, -5], 48],                     // out of breath: Red...
      [22.3, 23.65, [-7.4, 3.6, -2.6], [0, 3.9, 5], 48, [-6.4, 3.6, -1.4], [0, 3.9, 5], 46],                     // ...and EMS
      [23.65, 24.55, [-14.5, 2.4, -0.6], [0, 4.2, -1.2], 57, [-13.6, 2.8, -2.8], [0, 3.8, -3.3], 56],
      [24.55, 25.1, [-12.4, 2.6, 2.4], [0, 4.8, 4.2], 57, [-11.8, 2.8, 3.2], [0, 4.6, 4.6], 55],
      [25.1, 26.1, [-6.4, 7.8, 16.6], [0, 3, -1.4], 46, [-6.4, 7.0, 15.4], [0, 2.9, -2.0], 45],
      [26.1, 27.65, [-6.6, 8.0, -17.4], [0, 3.0, 1.0], 47, [-6.4, 6.8, -15.6], [0, 3.0, 1.6], 46],
      [27.65, 29.3, [-6.5, 1.5, -4.4], [0, 5.6, 4.6], 53, [-7.5, 1.0, -6.0], [0, 7.4, 4.6], 58],                   // charging
      [29.3, 30.9, [-6.6, 10.5, 19], [0, 4.4, -2], 50, [-6.4, 8.6, 17], [0, 3.2, -4], 46],
      [30.9, 33.0, [-8.0, 3.4, 2.6], [0, 3.4, -6.4], 48, [-6.6, 3.0, 1.2], [0, 3.4, -6.4], 46],                  // smoke parts: Red on one knee
      [33.0, 34.0, [-6.4, 1.8, 1.6], [0, 3.9, -6.2], 50, [-5.8, 1.6, 1.4], [0, 4.3, -5.2], 50],
      [34.0, 35.6, [-6.6, 2.0, 3.6], [0, 4.9, -5], 54, [-7.6, 2.4, 5.2], [0, 5.4, -5], 56],                       // SECOND FORM
      [35.6, 36.9, [-7.4, 3.6, -2.6], [0, 3.9, 5], 48, [-6.4, 3.6, -1.4], [0, 3.9, 5], 46],                      // EMS: oh no
      [36.9, 38.3, [-8.6, 1.4, 1.2], [0, 4.6, -5], 54, [-7.4, 1.6, 0.6], [0, 4.7, -5], 51],
      [38.3, 40.2, [-7.0, 6.8, 15.6], [0, 3.4, -0.4], 48, [-6.4, 5.4, 12.6], [0, 3.6, -2.6], 45],
      [40.2, 42.05, [-6.6, 8.0, -17.4], [0, 3.0, 1.0], 47, [-6.4, 6.8, -15.6], [0, 3.0, 1.6], 46],
      [42.05, 42.95, [-14.5, 2.4, -0.6], [0, 4.2, -1.2], 57, [-13.6, 2.8, -2.8], [0, 3.8, -3.3], 56],
      [42.95, 43.7, [-9.2, 3.4, -3.8], [0, 3.2, 4.4], 48, [-8.4, 3.4, -3.2], [0, 3.2, 4.8], 46],
      [43.7, 44.75, [-6.4, 7.6, 16.4], [0, 3.2, -1.2], 47, [-6.4, 6.8, 15], [0, 3.1, -1.8], 46],
      [44.75, 45.95, [-6.6, 8.0, -17.4], [0, 3.0, 1.0], 47, [-6.4, 6.8, -15.6], [0, 3.0, 1.6], 46],
      [45.95, 47.0, [-14.5, 2.4, -0.6], [0, 4.2, -1.2], 57, [-13.6, 2.8, -2.8], [0, 3.8, -3.3], 56],
      [47.0, 49.5, [-8.6, 3.6, -3.4], [0, 3.6, 4.6], 48, [-6.2, 3.6, -1.2], [0, 3.9, 5], 46],                    // HP 7
      [49.5, 51.2, [-6.4, 7.4, 16.4], [0, 3.2, -1.4], 47, [-6.2, 5.6, 12.4], [0, 3.0, -3.4], 44],
      [51.2, 52.6, [-7.6, 3.0, 2.6], [0, 3.6, -5], 48, [-6.4, 2.8, 1.4], [0, 3.5, -5], 46],                      // Red nearly down
      [52.6, 54.05, [-9.0, 1.4, -1.0], [0, 3.6, 4.6], 52, [-10.6, 1.6, -3.6], [0, 4.0, 1.6], 55],                 // one more hit...
      [54.05, 54.75, [-6.8, 2.6, 2.4], [0, 4.7, -5], 50, [-6.2, 2.4, 1.8], [0, 4.8, -5], 49],                    // Red rises
      [54.75, T.win, [-13, 2.6, 0.2], [0, 4.2, -0.6], 58, [-12.4, 3.4, 3.4], [0, 3.4, 3.0], 56],
      [T.win, T.end, [-7.4, 2.8, 5.6], [0, 5.0, -2.2], 50, [-6.2, 3.4, 5.2], [0, 5.2, -2.4], 47],
    ];
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), cc = CAMS.find((c) => t < c[1]) || CAMS[CAMS.length - 1], ck = prog(cc[0], cc[1], cc[8] || ((x) => 1 - (1 - x) * (1 - x)));
    const cam = ending ? { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 } : { pos: c3(cc[2], cc[5], ck), look: c3(cc[3], cc[6], ck), fov: A.lerp(cc[4], cc[7], ck) };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.011), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(T.awake, 0.4, 0.8) + shakeAt(T.ko, 0.35, 0.8) + shakeAt(T.koFall, 0.25) + shakeAt(24.2, 0.18) + win(T.charge, T.throwB, 0.5) * 0.05 + win(33.0, T.awake, 0.5) * 0.06;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + (amt > 0 ? 1.1 : 0.12), lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), blink = Math.sin(t * 9) > 0 ? 1 : 0;
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: hp.red < 50 ? blink : 0, used: awake }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 45 ? blink : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.bonus.set({ scale: barOn, opacity: ending ? 0 : 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3(), at = (n, life, dy) => {
      const a = t - n.t; if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); return; }
      v.set(0, ARENA_TOP + (n.who === 'you' ? 4.8 : 5.4), n.who === 'red' ? rz : t > T.ko ? body.z : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, x = Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + side * 70)), y = Math.min(1340, Math.max(560, (v.y * 0.5 + 0.5) * 1920)) + dy + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    };
    for (const n of H.nums) at(n, ['crit', 'ult', 'heal', 'ko'].includes(n.kind) ? 1.5 : 0.95, n.kind === 'heal' ? 130 : n.kind === 'ko' ? -360 : 0);
    for (const n of H.dodges) at(n, 0.8, -40);
    H.flash.set({ opacity: Math.max(0, ...[[T.crit, 0.4, 0.14], [T.boom, 0.9, 0.3], [T.awake, 0.8, 0.35], [T.crit2, 0.35, 0.14], [T.ko, 0.6, 0.2]].map(([a, o, d]) => (t >= a ? o * (1 - (t - a) / d) : 0))) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    [T.crit, 16.2, T.crit2].forEach((c, i) => pop(H.crit[i], c, i === 1 ? 16.85 : c + 1.3, { rot: -0.06 }));
    pop(H.even, 21.0, 23.4); pop(H.ultT, 28.86, 30.3, { rot: 0.04 }); pop(H.hp43, T.reveal, 32.8, { rot: -0.05 }); pop(H.second, T.awake, 35.9, { rot: -0.04 }); pop(H.stronger, 36.8, 38.1, { rot: 0.04 });
    pop(H.seven, T.seven, 49.45); H.seven.set({ scale: H.seven.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 56.75, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.left, T.left, T.end - 0.1);
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
