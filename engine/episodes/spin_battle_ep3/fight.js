// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, dodge, slip and stun below is the real log in episodes/2026-12-24_spin_battle_ep3/roll.json (seed 56056eb3...), only timed here.
// Red (z < 0, left on screen): goblin + ice + banana + dog.  Viewer (z > 0, right): werewolf + water + flame sword + bear.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { crackTexture } from './wheel_split.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 58.8, GOBLIN = 0.86;
export const T = {
  sword1: 6.35, ice1: 8.5, dodge: 12.95, peel: 15.2, peelLand: 15.75, slip: 17.5, fall: 18.7, up: 18.95, sword2: 24.85, bear: 29.0,
  charge: 30.3, throwB: 31.75, boom: 32.15, shatter: 36.3, leap: 36.75, slam: 37.55, seven: 42.85, last: 45.55, koFall: 46.5, win: 47.1, card: 48.4, card2: 49.65, end: 51.25, you: 54.35, follow: 55.7, make: 56.75,
};
const MAX = { red: 170, you: 230 };
const ROUND_AT = [0.2, 7.3, 14.0, 19.35, 23.25, 25.9, 30.05, 38.2, 43.45];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [3.6, 'you', -4, 'weapon'], [6.35, 'red', -33, 'sword'],
  [8.5, 'you', -20, 'ice'], [10.95, 'you', -7, 'pet'],
  [14.65, 'you', -5, 'weapon'],
  [19.95, 'you', -22, 'ice'], [20.55, 'you', -6, 'pet'], [22.35, 'red', -18, 'water'],
  [23.65, 'you', -4, 'weapon'], [24.85, 'red', -34, 'sword'],
  [26.35, 'you', -22, 'ice'], [26.95, 'you', -6, 'pet'], [27.75, 'red', -18, 'water'], [29.0, 'red', -18, 'bear'],
  [32.15, 'you', -52, 'ult'], [37.55, 'red', -22, 'slam'],
  [42.0, 'red', -20, 'water'],
  [43.85, 'you', -4, 'weapon'], [45.55, 'red', -33, 'sword'],
];
const PEEL = 2.2;

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [1.3, -9], [2.35, -1.75], [6.35, -1.75], [6.95, -7.5], [12.55, -7.5], [13.4, -8.3], [14.2, -8.3], [14.5, 2.7], [15.0, 2.7], [15.35, -1.8], [19.1, -1.8], [19.4, -5.2], [22.35, -5.2], [22.7, -6.8], [23.3, -6.8], [23.58, 1.5], [23.95, 1.5], [24.3, -0.4], [24.85, -0.4], [25.45, -7.2], [27.75, -7.2], [28.05, -7.9], [29.0, -7.9],
  [29.8, -10.4], [30.15, -10.4], [37.55, -9.4], [42.0, -9.4], [42.4, -10.6], [43.5, -10.6], [43.78, -1.6], [45.55, -1.6]];
const RED_X = [[0, 0], [1.3, 0], [1.6, -1.6], [1.95, 1.5], [2.35, 0], [60, 0]];                          // zig-zag dash: goblins are quick
const YOU_Z = [[0, 9], [0.4, 9], [2.3, 2.0], [7.0, 2.0], [7.5, 6], [16.4, 6], [T.slip, PEEL + 0.3], [24.3, 5], [24.68, 3.2], [25.5, 3.2], [32.15, 3.2], [32.7, 6.6], [T.leap, 6.6], [T.slam, -3.6], [38.1, -3.6], [38.6, 1.8], [60, 1.8]];
const RUN_R = [[1.3, 2.35], [14.2, 14.52], [23.3, 23.6], [43.5, 43.8]], RUN_Y = [[0.4, 2.3], [16.4, T.slip], [24.3, 24.65]];
const HOPS_R = [[6.35, 6.95, 1.5], [15.0, 15.35, 1.6], [19.1, 19.4, 1.0], [22.35, 22.7, 0.7], [23.95, 24.3, 1.0], [24.85, 25.45, 1.7], [27.75, 28.05, 0.5], [42.0, 42.4, 0.8]], HOPS_Y = [[7.0, 7.5, 1.5], [32.15, 32.7, 1.5], [38.1, 38.6, 1.6]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  swordHold: { shoulderR: [-1.15, 0, -0.2], elbowR: [-0.5, 0, 0], shoulderL: [-0.5, 0, 0.4], elbowL: [-0.9, 0, 0], torso: [0.05, -0.2, 0], head: [0, 0.15, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.1], kneeR: [0.2, 0, 0], hipsY: -0.12 },
  swordWind: { shoulderR: [-2.75, 0, -0.25], elbowR: [-0.75, 0, 0], torso: [-0.2, -0.45, 0], head: [0.05, 0.35, 0], shoulderL: [-1.2, 0, 0.3], elbowL: [-0.5, 0, 0], hipL: [-0.5, 0, 0.08], kneeL: [0.5, 0, 0], hipR: [0.4, 0, -0.08], kneeR: [0.3, 0, 0], hipsY: -0.15 },
  swordStrike: { shoulderR: [-0.75, 0, 0.35], elbowR: [-0.05, 0, 0], torso: [0.42, 0.55, 0], head: [-0.25, -0.35, 0], shoulderL: [0.6, 0, 0.5], hipL: [-0.75, 0, 0.06], kneeL: [0.7, 0, 0], hipR: [0.55, 0, -0.06], kneeR: [0.15, 0, 0], hipsY: -0.25 },
  raise: { shoulderR: [-1.95, 0, -0.1], elbowR: [-0.1, 0, 0], torso: [-0.12, -0.2, 0], head: [0, 0.15, 0], shoulderL: [-0.4, 0, 0.45], elbowL: [-0.9, 0, 0], hipL: [-0.45, 0, 0.1], kneeL: [0.45, 0, 0], hipR: [0.35, 0, -0.1], kneeR: [0.2, 0, 0], hipsY: -0.12 },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  hold: { shoulderR: [-1.25, 0, -0.1], elbowR: [-0.45, 0, 0], head: [0.25, 0.18, 0], shoulderL: [0.05, 0, 0.12], torso: [0, 0.1, 0] },
  sick: { torso: [0.42, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 },
  hopLeg: { hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], shoulderL: [-1.0, -0.2, 0.1], elbowL: [-0.6, 0, 0], shoulderR: [-1.0, 0.2, -0.1], elbowR: [-0.6, 0, 0], torso: [0.2, 0, 0], head: [0.25, 0, 0] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  tuck: { torso: [0.5, 0, 0], head: [0.4, 0, 0], shoulderL: [-1.2, 0, 0.2], elbowL: [-1.2, 0, 0], shoulderR: [-1.2, 0, -0.2], elbowR: [-1.2, 0, 0], hipL: [-1.9, 0, 0.1], kneeL: [2.0, 0, 0], hipR: [-1.9, 0, -0.1], kneeR: [2.0, 0, 0] },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  tossE: { shoulderR: [-1.2, 0, 0], elbowR: [0, 0, 0], torso: [0.2, 0.2, 0], head: [0, -0.1, 0] },
  shrug: { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  leap: { shoulderL: [-2.6, 0, 0.35], shoulderR: [-2.2, 0, -0.35], elbowL: [-0.3, 0, 0], hipL: [-0.9, 0, 0.12], hipR: [-0.5, 0, -0.12], kneeL: [1.2, 0, 0], kneeR: [1.1, 0, 0], head: [0.25, 0, 0], torso: [0.1, 0, 0] },
  pound: { torso: [0.75, 0, 0], head: [-0.45, 0, 0], shoulderL: [-0.75, 0, 0.12], shoulderR: [-0.75, 0, -0.12], hipL: [-1.35, 0, 0.18], kneeL: [1.75, 0, 0], hipR: [-0.9, 0, -0.18], kneeR: [1.75, 0, 0], hipsY: -0.95 },
  dizzy: { shoulderL: [0.1, 0, 0.35], shoulderR: [0.1, 0, -0.35], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [0.2, 0, 0.15], hipL: [-0.15, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [-0.05, 0, -0.12], kneeR: [0.25, 0, 0], torso: [0.12, 0, 0], hipsY: -0.1 },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const TR = [[0, 'armsCrossed'], [1.0, 'armsCrossed'], [1.3, 'fightReady'], [2.4, 'fightReady'], [2.75, P.wind], [3.4, P.wind], [3.6, P.strike], [4.0, P.strike], [4.3, P.hold], [5.3, P.hold], [5.55, 'alert'], [6.3, 'alert'], [6.45, P.blown], [7.0, P.blown], [7.3, 'crouch'], [7.7, 'fightReady'], [7.95, P.castW], [8.1, P.castW], [8.2, P.cast], [8.85, P.cast], [9.2, 'armsCrossed'],
  [12.3, 'armsCrossed'], [12.55, 'crouch'], [12.7, P.tuck], [13.25, P.tuck], [13.45, 'crouch'], [13.65, 'fightReady'], [14.2, 'fightReady'], [14.45, P.wind], [14.55, P.wind], [14.65, P.strike], [14.95, P.strike], [15.1, P.toss], [15.35, P.tossE], [15.9, 'armsCrossed'], [19.05, 'armsCrossed'], [19.4, 'fightReady'], [19.6, P.castW], [19.72, P.cast], [20.2, P.cast], [20.5, 'armsCrossed'], [21.9, 'armsCrossed'], [22.2, 'alert'], [22.42, P.blown], [22.8, P.blown], [23.1, 'fightReady'],
  [23.42, P.wind], [23.55, P.wind], [23.65, P.strike], [23.9, P.strike], [24.2, 'alert'], [24.8, 'shocked'], [24.95, P.blown], [25.5, P.blown], [25.8, 'fightReady'], [26.0, P.castW], [26.1, P.cast], [26.6, P.cast], [26.9, 'fightReady'], [27.6, 'alert'], [27.85, P.blown], [28.15, 'alert'], [28.5, 'shocked'], [28.95, 'shocked'], [29.08, P.slip], [29.8, P.lying], [29.95, P.lying], [30.25, 'crouch'],
  [30.6, P.charge], [31.62, P.charge], [31.8, P.hurl], [32.2, P.hurl], [32.7, 'victory'], [34.2, 'victory'], [34.8, 'armsCrossed'], [36.6, 'armsCrossed'], [36.95, 'shocked'], [37.5, 'shocked'], [37.62, P.slip], [38.35, P.slip], [38.6, P.dizzy], [41.8, P.dizzy], [42.05, P.blown], [42.4, P.blown], [42.8, P.dizzy], [43.4, P.dizzy], [43.62, P.wind], [43.76, P.wind], [43.85, P.strike], [44.3, P.strike], [44.6, P.hold], [45.0, P.dizzy], [45.5, P.dizzy], [45.65, P.slip], [T.koFall, P.lying], [60, P.lying]];
const TY = [[0, P.swordHold], [3.3, P.swordHold], [3.7, P.swordHold], [4.2, P.shrug], [5.0, P.shrug], [5.35, P.swordWind], [6.2, P.swordWind], [6.35, P.swordStrike], [6.85, P.swordStrike], [7.2, P.swordHold], [8.3, P.guard], [8.6, P.sick], [10.7, P.sick], [11.0, P.hopLeg], [11.7, P.hopLeg], [12.0, P.swordHold], [12.25, P.castW], [12.5, P.castW], [12.6, P.cast], [13.2, P.cast], [13.5, 'shocked'], [14.1, 'shocked'], [14.4, P.swordHold], [16.1, P.swordHold], [16.4, 'fightReady'], [T.slip, 'fightReady'], [T.slip + 0.45, P.slip], [T.fall, P.lying], [T.up, P.lying],
  [19.4, 'crouch'], [19.9, 'crouch'], [20.1, P.sick], [21.4, P.sick], [21.75, P.castW], [22.0, P.castW], [22.1, P.cast], [22.8, P.cast], [23.2, P.swordHold], [24.1, P.swordHold], [24.4, P.swordWind], [24.72, P.swordWind], [24.85, P.swordStrike], [25.35, P.swordStrike], [25.8, P.swordHold], [26.3, P.guard], [26.5, P.sick], [27.1, P.sick], [27.4, P.castW], [27.52, P.castW], [27.6, P.cast], [28.1, P.cast], [28.6, P.point], [29.6, P.point], [30.1, P.swordHold], [31.5, 'alert'], [32.0, P.guard], [32.25, P.blown], [32.75, P.blown], [33.1, 'crouch'], [35.8, 'crouch'], [36.2, 'crouch'],
  [T.shatter, 'victory'], [T.shatter + 0.2, 'victory'], [36.68, 'crouch'], [36.85, P.leap], [37.42, P.leap], [T.slam, P.pound], [38.05, P.pound], [38.3, P.leap], [38.65, P.swordHold], [41.4, P.swordHold], [41.65, P.castW], [41.78, P.castW], [41.85, P.cast], [42.5, P.cast], [42.8, P.swordHold], [43.95, P.swordHold], [44.25, P.raise], [45.15, P.raise], [45.38, P.swordWind], [45.55, P.swordStrike], [46.5, P.swordStrike], [T.win - 0.15, P.swordHold], [T.win + 0.15, 'victory'], [48.2, 'victory'], [48.6, P.swordHold], [60, P.swordHold]];

const HITCOL = { weapon: 0xffe14a, sword: 0xff8a20, ice: 0xbfeaff, pet: 0xffb060, water: 0x4ab8ff, bear: 0xffb060, ult: 0xc8f0ff, slam: 0xffc070 };
// slash arcs: [t, z of the centre]
const SLASHES = [[6.22, -0.2], [24.72, 1.2], [45.42, 0.2]];
// ice attacks: [stream start, stream end, hit]
const ICES = [[8.15, 8.75, 8.5], [19.68, 20.15, 19.95], [26.05, 26.55, 26.35]];
const WATERS = [[12.6, 13.25, 2.1], [22.05, 22.75, 1.4], [27.55, 28.0, 1.1], [41.8, 42.4, 1.3]];

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled. Redrawn on one fixed-size canvas.
function hpPanel(hud, { x, y, name, color, icons, flip }) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 190; const g = c.getContext('2d');
  const item = hud.add(c, { x, y, z: 4, opacity: 0 }); let key = '';
  return {
    item,
    draw({ hp, trail, max, low, used }) {
      const k = [hp.toFixed(1), trail.toFixed(1), low > 0.5, used].join(); if (k === key) return; key = k;
      g.clearRect(0, 0, 500, 190);
      g.fillStyle = 'rgba(10,8,20,0.74)'; roundRect(g, 4, 4, 492, 182, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = low > 0.5 ? '#ff4a3a' : color; g.stroke();
      g.textBaseline = 'middle'; g.font = `bold 38px ${THAI_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = flip ? 'right' : 'left'; g.fillText(name, flip ? 474 : 26, 38);
      g.textAlign = flip ? 'left' : 'right'; g.fillStyle = low > 0.5 ? '#ff8a7a' : '#ffffff'; g.font = `bold 40px ${THAI_FONT}`; g.fillText(`${Math.round(hp)}`, flip ? 26 : 474, 38);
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

    const red = createRival(); red.root.scale.setScalar(GOBLIN); scene.add(red.root);
    const you = createViewer({ name: '@art ful got you' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone(); you.tag.position.y = 7.7;
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      gob: F.goblinKit(red), iceR: F.iceKit(red, 'L'), banR: F.bananaKit(red, 'R'), dog: F.dogKit(red, { pos: [-2.4, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }),
      wolf: F.werewolfKit(you), sword: F.flameSwordKit(scene, you, 'R'), bear: F.bearKit(you, { pos: [2.4, 0, -1.9] }), auraY: F.createAura(scene, you, { seed: 4, count: 200 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.dog.group); scene.attach(kit.bear.group);                                    // pets run around on their own
    const slashes = SLASHES.map(() => F.createSlash(scene));
    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 170, { soft: true }), steam: F.createParticles(scene, 90, { soft: true }), dust: F.createParticles(scene, 130, { soft: true }), pull: F.createParticles(scene, 150), fire: F.createParticles(scene, 140) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const peel = F.bananaPeel(); scene.add(peel);
    // ice: shards in flight, crystals round the viewer's feet, the big prison after the bomb and two clusters behind it
    const feet = F.iceCluster({ n: 10, radius: 1.9, inner: 1.2, height: 1.5, seed: 5 }), prison = F.iceCluster({ n: 13, radius: 2.7, inner: 1.7, height: 2.7, seed: 21 }), back = F.iceCluster({ n: 9, radius: 1.8, height: 4.4, seed: 33 }), back2 = F.iceCluster({ n: 7, radius: 1.5, height: 3.2, seed: 8 });
    back.group.position.set(4.2, ARENA_TOP, 6.6); back2.group.position.set(2.2, ARENA_TOP, 9.8); scene.add(feet.group, prison.group, back.group, back2.group);
    const iceMat = feet.material, shards = Array.from({ length: 12 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 5), iceMat), b = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 5), iceMat); a.rotation.x = Math.PI / 2; a.position.z = 0.55; b.rotation.x = -Math.PI / 2; b.position.z = -0.2; g.add(a, b); scene.add(g); return { g, p: [r(), r(), r()] }; });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7274, roughness: 0.95, flatShading: true });
    const chunk = (mat, geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 7 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; };
    const iceBits = Array.from({ length: 22 }, () => chunk(iceMat, new THREE.OctahedronGeometry(0.22 + r() * 0.35, 0))), rockBits = Array.from({ length: 20 }, () => chunk(rockMat, new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06)));
    // rock spikes that race from the slam to Red
    const spikes = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.75 + r() * 0.3, 2.0 + r() * 1.3, 5), rockMat); m.castShadow = true; m.position.set((r() - 0.5) * 1.6 + 0.4, ARENA_TOP, -4.6 - i * 0.75); m.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.5); scene.add(m); return m; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -4.2); crack.renderOrder = 2; scene.add(crack);
    // Red's ice bomb and its explosion
    const bomb = new THREE.Group(), bombCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: 0xc8efff, emissive: 0x3a9af0, emissiveIntensity: 0.9, roughness: 0.12, flatShading: true })); bomb.add(bombCore, F.glowSprite(0x3a8ae0, 2.6)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x9ad8ff, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa8e4ff).multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const waves = [0xd8f4ff, 0xffd8a0].map((c) => { const w = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; scene.add(w); return w; });
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(faceLight);
    const stars = [0, 1, 2, 3].map(() => { const s = F.glowSprite(0xffd84a, 0.8); scene.add(s); return s; });

    // the "?" newcomer for the ending
    const ghost = createRival({ style: 'ep1' });
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(2.6, ARENA_TOP, 8.6); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(2.6, 16, 8.6); spot.target.position.set(2.6, 0, 8.6); scene.add(spot, spot.target);

    // ---- HUD
    const hud = createHud(1080, 1920);
    const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 1 });
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['👺', '❄️', '🍌', '🐶', '💣'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'art ful got you', color: '#22d3ff', icons: ['🐺', '💧', '⚔️', '🐻', '💥'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], sword: ['#ffb04a', 190], ice: ['#c4f0ff', 140], pet: ['#ffd08a', 120], water: ['#8fe0ff', 140], bear: ['#ffd08a', 180], ult: ['#d8f6ff', 210], slam: ['#ffd84a', 180] };
    const nums = EVENTS.map(([t, who, amt, kind]) => { const [color, size] = style[kind]; return { t, who, kind, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: kind === 'ice' || kind === 'ult' ? '#0a2a5a' : '#2a0a06', strokeWidth: size / 7 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const tag = (s, color, bg, y, size = 76) => big(s, { size, color, stroke: '#0a0610', strokeWidth: 12, bg, border: '#ffffff', pad: 22, radius: 28, y });
    const txt = {
      first: tag('⚡ เรดเร็วกว่า!', '#ffe27a', '#7a1a10', 470), weak1: tag('🔥 แพ้ทาง ×1.5', '#ffe27a', '#8a1a08', 420), weak2: tag('❄️ แพ้ทาง ×1.5', '#c4f0ff', '#123a78', 470), weak3: tag('🔥 แพ้ทาง ×1.5', '#ffe27a', '#8a1a08', 420),
      dodge: big('หลบได้!', { size: 170, color: '#8dff9a', stroke: '#0a2a10', strokeWidth: 24, y: 480 }), slip: big('ลื่น!', { size: 170, color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 24, y: 480 }),
      ult1: big('💣 ระเบิดพลังน้ำแข็ง!', { size: 98, color: '#d8f6ff', stroke: '#0a2a5a', strokeWidth: 20, y: 470 }), low: big('เหลือ 82!', { size: 170, color: '#ff8a7a', stroke: '#2a0404', strokeWidth: 26, y: 470 }),
      ult2: big('💥 กระโดดทุบพื้น!', { size: 104, color: '#ffd84a', stroke: '#5a1a00', strokeWidth: 22, y: 470 }), stun: big('มึน!', { size: 180, color: '#ffe14a', stroke: '#4a2a00', strokeWidth: 24, y: 470 }),
      seven: big('HP 7', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 }), ko: big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 }),
      win: big('อาร์ตฟูลชนะ!', { size: 150, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 26, y: 1490 }), c1: tag('❄️ ชนะ 💧', '#c4f0ff', '#123a78', 575, 92), c2: tag('🔥 ละลาย ❄️ หมด!', '#ffe27a', '#8a1a08', 385, 92),
      cta1: big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 }), cta1b: big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 }),
      cta2: big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 }), btn: big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 }), btn2: big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 }),
    };
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, slashes, fx, ph, peel, feet, prison, back, back2, shards, iceBits, rockBits, spikes, crack, bomb, bombCore, bombLight, shell, waves, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, txt, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const force = { weapon: 0.35, pet: 0.7, ice: 0.9, water: 0.9, sword: 0.8, bear: 0.3, ult: 0.5, slam: 0.3 };
    const kick = (who) => EVENTS.reduce((s, [te, w, , kind]) => s + (w === who && t >= te && t < te + 0.6 ? force[kind] * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    // bodies that tumble are placed by their middle: phi = lean (Red falls toward -z with phi < 0, the viewer toward +z with phi > 0)
    const HR = 3.1 * GOBLIN, HY = 3.1, FLAT = 0.68, TAU = Math.PI * 2;
    const flight = (t0, t1, H, z0, z1, phi1, peak, flat = true) => { const k = prog(t0, t1, lin), phi = phi1 * (flat ? k * k * (3 - 2 * k) : k), cy = A.lerp(H, flat ? FLAT : H, k * k) + Math.sin(Math.PI * k) * peak, cz = A.lerp(z0, z1, out(k)); return { phi, y: cy - H * Math.cos(phi), z: cz - H * Math.sin(phi) }; };
    const standUp = (t0, t1, H, z0, z1, phi0) => { const k = prog(t0, t1), phi = phi0 * (1 - k), cy = A.lerp(FLAT, H, k); return { phi, y: cy - H * Math.cos(phi), z: A.lerp(z0, z1, k) - H * Math.sin(phi) }; };

    // ================= Red =================
    let rb = { phi: 0, y: hopY(HOPS_R), z: kn(t, RED_Z) - kR * 0.5 }, rx = kn(t, RED_X), rRoll = 0, rDown = false;
    if (t > 12.6 && t < 13.35) rb = { ...flight(12.6, 13.35, HR, -7.5, -8.3, -TAU, 3.7, false) };                    // back flip over the water jet
    else if (t >= T.bear && t < 29.8) { rb = flight(T.bear, 29.8, HR, -7.9, -11.6, -TAU - Math.PI / 2, 3.0); rx = Math.sin(Math.PI * prog(T.bear, 29.8, lin)) * 1.2; rDown = true; }
    else if (t >= 29.8 && t < 30.2) { rb = standUp(29.92, 30.2, HR, -11.6, -10.4, -Math.PI / 2); rDown = t < 30.1; }
    else if (t >= T.slam && t < 38.35) rb = flight(T.slam, 38.35, HR, -9.6, -9.4, -TAU, 3.4, false);                  // thrown up by the quake
    else if (t >= T.last && !ending) { rb = flight(T.last, T.koFall, HR, -1.6, -7.6, -TAU - Math.PI / 2, 3.2); rDown = true; }
    const upR = prog(T.charge, 31.1) * (1 - prog(32.25, 32.75, (x) => x * x)); rb.y += upR * (2.4 + Math.sin(t * 5) * 0.12);
    const bounce = (f) => (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0);
    const dizzy = ending ? 0 : win(38.35, 43.5, 0.2); rRoll = Math.sin(t * 3.2) * 0.12 * dizzy; rx += Math.sin(t * 3.2 + 0.6) * 0.35 * dizzy;
    if (ending) { rb = { phi: 0, y: 0, z: 9.6 }; rx = 2.6; }
    const rz = rb.z;
    red.root.position.set(rx, ARENA_TOP + rb.y + bounce(29.8) + bounce(T.koFall), rz); red.root.rotation.set(rb.phi, ending ? Math.PI : 0, rRoll);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.4 }), running(RUN_R));
    if (ending) pR = P.rubHead;
    pR = A.addPose(rDown ? pR : A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR + 0.25 * Math.sin(t * 6.4) * dizzy, 0, 0.15 * kR + 0.25 * Math.cos(t * 6.4) * dizzy] });
    red.setPose(pR);
    red.setExpression(ending ? 'sad' : t < 1.4 ? 'smirk' : t < 3.6 ? 'angry' : t < 5.4 ? 'surprised' : t < 7.4 ? 'scared' : t < 8.4 ? 'angry' : t < 12.4 ? 'smirk' : t < 13.4 ? 'determined' : t < T.slip ? 'smirk' : t < 19.4 ? 'happy' : t < 22.3 ? 'smirk' : t < 23.3 ? 'surprised' : t < 24.3 ? 'angry' : t < 25.9 ? 'scared' : t < 27.7 ? 'angry' : t < 30.2 ? 'scared' : t < 32.4 ? 'angry' : t < T.leap ? 'happy' : t < 38.4 ? 'scared' : t < 43.4 ? 'sad' : t < 44.4 ? 'angry' : 'scared', (rDown && t > T.koFall) || (dizzy > 0.5 && Math.sin(t * 4) > 0.75) || A.isBlinking(t, 2));
    const melt = Math.max(win(6.4, 8.0, 0.2), win(24.9, 26.0, 0.2), t > T.last ? prog(T.last, T.last + 0.2, lin) : 0);              // the flame sword melts his ice for a moment
    kit.gob.set(1, t); kit.banR.set(t > T.peel && t < 16.2 ? 0.75 : 1); kit.iceR.set(ending ? 0.6 : 1 - melt);
    kit.auraR.update(t, { ice: (ending ? 0.25 : t > T.last ? 0 : 0.4 + 0.6 * Math.max(...ICES.map(([a, b]) => win(a - 0.3, b)), win(T.charge, T.boom))) * (1 - melt * 0.9) });

    // ================= the viewer =================
    let yb = { phi: 0, y: hopY(HOPS_Y), z: kn(t, YOU_Z) }, flatY = false;
    if (t >= T.slip && t < T.up) { yb = flight(T.slip, T.fall, HY, PEEL + 0.3, 4.9, Math.PI / 2, 1.6); flatY = true; }
    else if (t >= T.up && t < 19.4) yb = standUp(T.up, 19.4, HY, 4.9, 5, Math.PI / 2);
    else if (t >= 19.4 && t < 24.3) yb = { phi: 0, y: 0, z: 5 };
    const jk = prog(T.leap, T.slam, lin); if (t > T.leap && t < T.slam) yb.y = 7.0 * (1 - Math.pow(2 * Math.pow(jk, 0.8) - 1, 2));
    if (ending) yb = { phi: 0, y: 0, z: 9.6 };
    const yz = yb.z, standing = Math.abs(yb.phi) < 0.05, frozen = win(32.6, T.shatter, 0.1);
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yb.y + bounce(T.fall), yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(yb.phi, Math.PI, 0);
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (ending) pY = t < T.you + 0.4 ? A.poseAt([[T.end, 'victory'], [T.end + 1.0, 'victory'], [T.end + 1.5, P.swordHold]], t) : P.swordHold;
    const shiver = Math.max(win(8.6, 10.7) * 0.03, win(20.1, 21.2) * 0.03, win(26.45, 27.1) * 0.03, frozen * 0.035, win(44.3, T.last) * 0.02);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY - 0.35 * win(T.win, 48.3, 0.3) - 0.3 * win(T.shatter - 0.05, 36.65), Math.sin(t * 47) * shiver, -0.15 * kY] });
    if (t > 11.0 && t < 11.7) pY.hipsY = (pY.hipsY || 0) + Math.abs(Math.sin((t - 11.0) * 9)) * 0.45;       // hopping on the bitten leg
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : t < 3.6 ? 'determined' : t < 5.2 ? 'neutral' : t < 7.2 ? 'angry' : t < 8.4 ? 'surprised' : t < 11.9 ? 'sad' : t < 12.9 ? 'determined' : t < 14.2 ? 'surprised' : t < 16.2 ? 'angry' : t < T.slip ? 'determined' : t < T.up ? 'surprised' : t < 21.6 ? 'sad' : t < 26.2 ? 'angry' : t < 27.2 ? 'sad' : t < 28.3 ? 'angry' : t < 30.2 ? 'smirk' : t < 32.4 ? 'surprised' : t < 35.7 ? 'scared' : t < 38.6 ? 'angry' : t < 41.2 ? 'happy' : t < 43.8 ? 'determined' : t < 44.25 ? 'neutral' : t < T.win ? 'angry' : 'happy', A.isBlinking(t));
    const near2 = A.clamp01((Math.abs(yz - rz) - 5) / 3);
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), yz - 3.0); S.faceLight.intensity = 7 * Math.max(near2, 0.55);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    you.tag.visible = standing && !ending && t < 1.3; you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.wolf.set(1, t, { wag: ending || t > T.win ? 0.7 : 0.3 });
    const swing = Math.max(win(5.3, 6.9, 0.3), win(24.35, 25.4, 0.2)), finale = win(44.2, 46.6, 0.7);
    kit.sword.set(1, t, { power: frozen > 0 ? A.lerp(1, 0.25, frozen) : 1 + 1.1 * swing + 2.4 * finale + 1.2 * win(T.win, 48.2, 0.3) });
    kit.auraY.update(t, { water: ending ? 0.2 : !standing || frozen > 0.5 ? 0 : 0.3 + 0.7 * Math.max(...WATERS.map(([a, b]) => win(a - 0.35, b))) });

    // ================= pets =================
    const near = yz - 2.3, far = prog(28.2, 29.2), dogHome = [A.lerp(-2.3, 2.7, far), kn(t, RED_Z) - 1.0], bites = [[10.55, 10.95, 11.75], [20.2, 20.55, 21.3], [26.62, 26.95, 27.6]];
    let dx = dogHome[0], dz = dogHome[1], dy = 0, run = Math.max(running(RUN_R), win(28.2, 29.2) * 0.8), howl = 0;
    for (const [a, b, c] of bites) if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.2, c); dx = A.lerp(dogHome[0], -0.7, k); dz = A.lerp(dogHome[1], near, k); dy = t > b - 0.22 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.22) / 0.42) * 1.3 : 0; run = 1; }
    if (t > T.last) { dx = 2.7; dz = -6.5; run = 0; }
    if (ending) { dx = 1.6; dz = 5.2; }
    kit.dog.group.position.set(dx, ARENA_TOP + dy, dz); kit.dog.group.rotation.set(0, ending ? Math.PI : t > T.last ? -1.2 : 0, 0); kit.dog.set(1, t, { run, howl: t > T.koFall && !ending ? 0.7 : howl });
    // bear: stands behind its owner on the far side, runs past him for one big slap at T.bear
    const BZ = [[0, 11.6], [0.5, 11.6], [2.7, 4.6], [7.0, 4.6], [7.9, 8.6], [27.85, 8.0], [28.62, -4.7], [29.6, -4.7], [30.7, 8.0], [32.1, 8.0], [32.8, 10.2], [38.5, 10.2], [39.6, 4.4], [60, 4.4]], BX = [[0, 2.7], [27.85, 2.7], [28.0, 3.1], [28.35, 3.1], [28.62, 1.3], [29.6, 1.3], [29.9, 3.2], [30.7, 3.0]];
    let bx = kn(t, BX), bz = kn(t, BZ, lin), bRun = Math.max(win(0.5, 2.7), win(7.0, 7.9), win(27.85, 28.62), win(29.7, 30.7), win(32.1, 32.8) * 0.6, win(38.5, 39.6)), roar = Math.max(win(T.win, 49.0, 0.3), win(13.6, 14.1, 0.1) * 0);
    const swipe = t > 28.55 && t < 29.55 ? prog(28.9, 29.04, lin) : undefined;
    if (ending) { bx = -6.6; bz = 11.6; bRun = 0; }
    kit.bear.group.position.set(bx, ARENA_TOP + (t > 32.15 && t < 32.7 ? Math.sin(Math.PI * (t - 32.15) / 0.55) * 1.2 : 0), bz); kit.bear.group.rotation.set(0, Math.PI + (t > 29.75 && t < 30.6 ? Math.PI * win(29.75, 30.6, 0.15) : 0) + 0.25, 0); kit.bear.set(1, t, { run: bRun, swipe, roar: ending ? 0 : roar });

    // ================= attack streams (ice / water) + ice shards =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(rx, red.root.position.y + (rDown ? 1.4 : 3.1), rz + 0.4), chY = new V3(0, you.root.position.y + (standing ? 3.4 : 1.6), yz - 0.5);
    const ICE = [0xffffff, 0xbfeaff, 0x6ab0ff], WAT = [0xa8dcf0, 0x2a9ae0, 0x1050d0];
    const iceOn = ICES.find(([a, b]) => t > a && t < b + 0.15), watOn = WATERS.find(([a, b]) => t > a && t < b + 0.15), st = iceOn ? [iceOn[0], iceOn[1], hR, chY, ICE, 1.05] : watOn ? [watOn[0], watOn[1], hY, watOn[0] < 13 ? new V3(0, 2.8, -10.6) : chR, WAT, watOn[2]] : null;
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), iceOn ? 0.4 : 0.42, col);
    }
    fx.stream.commit();
    S.shards.forEach(({ g, p }, i) => { const u = iceOn ? (t - iceOn[0] - (i / 12) * (iceOn[1] - iceOn[0])) / 0.3 : -1; g.visible = u > 0 && u < 1; if (!g.visible) return; g.position.set(A.lerp(hR.x, chY.x, u) + (p[0] - 0.5) * 1.6 * u, A.lerp(hR.y, chY.y, u) + (p[1] - 0.5) * 2.2 * u + Math.sin(Math.PI * u) * 0.6, A.lerp(hR.z, chY.z, u)); g.rotation.set(0, 0, p[2] * 6 + t * 9); g.scale.setScalar(0.8 + p[2] * 0.6); });
    // crystals round the viewer: small ones after each ice hit, the prison after the bomb
    const fk = Math.max(win(8.45, 11.0, 0.3), win(19.9, 21.6, 0.25), win(26.3, 27.4, 0.2)); S.feet.group.position.set(0, ARENA_TOP, yz); S.feet.set(ending ? 0 : fk);
    const pk = ending || t > T.shatter ? 0 : prog(T.boom + 0.25, T.boom + 0.6, lin), bk = ending ? 0 : prog(T.boom + 0.05, T.boom + 0.4, lin) * (1 - prog(38.0, 38.8, lin));
    S.prison.group.position.set(0, ARENA_TOP, 6.6); S.prison.set(pk); S.back.set(bk); S.back2.set(bk);

    // splash at each hit
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev && !ending ? t - ev[0] : 9, sn = ev ? { sword: 1.6, ult: 2, slam: 1.3, bear: 1.5, weapon: 0.35 }[ev[3]] ?? 1 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // Red burns for a moment after each flame-sword hit, and his ice turns to steam
    const burnT = [6.35, 24.85, T.last].filter((b) => b <= t).pop(), ba0 = burnT != null && !ending ? t - burnT : 9, bk0 = ba0 < 1.6 ? Math.min(1, ba0 * 12) * (1 - ba0 / 1.6) : 0;
    for (let i = 0; i < fx.fire.count; i++) {
      if (bk0 < 0.01) { fx.fire.hide(i); continue; }
      const [p0, p1, p2] = ph.fire[i], age = (t * (1.4 + p1) + p0) % 1, a = p2 * 6.28; col.set(age < 0.3 ? 0xfff0a0 : age < 0.6 ? 0xff9a20 : 0xff3a10);
      fx.fire.set(i, chR.x + Math.cos(a) * 0.9, chR.y - 2 + p1 * 3.6 + age * 1.6, chR.z + Math.sin(a) * 0.8, (0.75 * (1 - age) + 0.12), bk0 * 0.8 * Math.sin(Math.PI * age), col);
    }
    fx.fire.commit();
    for (let i = 0; i < fx.steam.count; i++) {
      const k = ba0 < 2 ? Math.min(1, ba0 * 5) * (1 - ba0 / 2) : 0; if (k < 0.01) { fx.steam.hide(i); continue; }
      const [p0, p1, p2] = ph.steam[i], age = (t * (0.55 + p1 * 0.4) + p0) % 1, a = p2 * 6.28; col.setRGB(0.86, 0.9, 0.96);
      fx.steam.set(i, chR.x + Math.cos(a) * (0.7 + age), chR.y - 0.6 + age * 4.2, chR.z + Math.sin(a) * (0.7 + age), 0.9 + age * 1.3, k * 0.22 * Math.sin(Math.PI * age), col);
    }
    fx.steam.commit();

    // ================= Red's ultimate: the ice bomb =================
    const BOOM = new V3(0, ARENA_TOP + 3, 3.6), grow = prog(T.charge + 0.1, 31.6, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, red.root.position.y + 8.4, red.root.position.z + 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 2.9 * (1 + Math.sin(t * 24) * 0.03))); S.bombCore.rotation.set(t * 1.6, t * 2.1, 0);
    S.bomb.position.lerpVectors(top, BOOM, fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4; S.bombLight.intensity = S.bomb.visible ? grow * 24 : boom ? 55 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0x9ae0ff : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    const bs = A.ease.out(A.clamp01(ba / 0.8)); S.shell.visible = boom; S.shell.position.copy(BOOM); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.24 * (1 - A.clamp01(ba / 0.8));
    const sl = t - T.slam; [[ba, 3.6], [sl, -4.0]].forEach(([a, z], i) => { const w = S.waves[i]; w.visible = a > 0 && a < 1.2; w.position.set(0, ARENA_TOP + 0.12, z); w.scale.setScalar(1 + A.ease.out(A.clamp01(a / 0.9)) * 14); w.material.opacity = 0.9 * (1 - A.clamp01(a / 0.95)); });
    const scatter = (bits, a, z, s = 1) => bits.forEach(({ m, v, spin }) => { const on = a > 0 && a < 1.9 && !ending; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * a * s - 9.8 * a * a); m.position.set(v[0] * a * 0.6 * s, ARENA_TOP + 0.15 + y, z + v[2] * a * 0.6 * s); m.rotation.set(spin[0] * a, spin[1] * a, spin[2] * a); });
    if (t < T.shatter) scatter(S.iceBits, ba, 3.6); else scatter(S.iceBits, t - T.shatter, 6.6, 0.8);
    scatter(S.rockBits, sl, -4.0);
    const smk = prog(T.boom + 0.05, T.boom + 0.4) * (1 - prog(32.5, 33.2));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 33, A.ease.out)) + prog(32.8, 34) * 3, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.8, 0.9, 1.0); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 5.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, 5.6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.09, col);
    }
    fx.smoke.commit();

    // ================= the viewer's ultimate: ground slam =================
    S.crack.material.opacity = sl > 0 && !ending ? Math.min(1, sl * 10) : 0;
    S.spikes.forEach((m, i) => { const k = A.ease.back(A.clamp01((sl - 0.02 - i * 0.035) / 0.16)) * (1 - prog(38.7, 39.5)); m.visible = sl > 0 && k > 0.01 && !ending; m.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); m.position.y = ARENA_TOP + 0.5 * k; });
    const dusts = [[T.fall, 4.9], [29.8, -11.6], [T.slam, -4.0], [38.35, -9.4], [T.koFall, -7.6]].filter(([d]) => d <= t).pop(), dB = dusts && dusts[0] === T.slam ? 1.9 : 1;
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts && !ending ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4) * dB;
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * dB * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, (0.5 + a * 0.7) * dB, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= banana peel, slashes, bursts, stars =================
    const tossFrom = F.handOf(red, 'R').getWorldPosition(new V3()), peel = S.peel; peel.visible = t >= T.peel && t < T.slip + 1.2;
    if (peel.visible) {
      if (t < T.peelLand) { const k = (t - T.peel) / (T.peelLand - T.peel); peel.position.set(A.lerp(tossFrom.x, 0, k), A.lerp(tossFrom.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.4, A.lerp(tossFrom.z, PEEL, k)); peel.rotation.set(k * 9, k * 4, 0); }
      else if (t < T.slip) { peel.position.set(0, ARENA_TOP + 0.12, PEEL); peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(T.slip, T.slip + 1.0, A.ease.out); peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.6, PEEL - k * 4.2); peel.rotation.set(k * 6, 0.6 + k * 8, 0); }
    }
    S.slashes.forEach((s, i) => s.update(t, ending ? null : SLASHES[i][0], new V3(-0.9, ARENA_TOP + 3.6, SLASHES[i][1]), -1, i === 2 ? 5.2 : 4.0));
    const bA = [[6.35, 0xff8a20, 0.9], [22.35, 0x2a70b0, 0.4], [24.85, 0xff8a20, 0.9], [27.75, 0x2a70b0, 0.4], [T.bear, 0xffb060, 1.1], [T.slam + 0.15, 0xffc070, 1.0], [42.0, 0x2a70b0, 0.45], [T.last, 0xff7a1a, 1.0]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, new V3(rx, ARENA_TOP, t > T.last ? -1.6 : rz), bA ? bA[1] : 0xffffff, bA ? bA[2] : 1);
    const bB = [[3.6, 0x6a4e10, 0.35], [8.5, 0x9ad8ff, 0.6], [10.95, 0x7a5020, 0.4], [14.65, 0x6a4e10, 0.35], [19.95, 0x9ad8ff, 0.6], [23.65, 0x6a4e10, 0.35], [26.35, 0x9ad8ff, 0.6], [T.boom, 0x9ad8ff, 1.8], [T.shatter, 0x7ad0ff, 1.0], [43.85, 0x6a4e10, 0.35], [T.win, 0x22d3ff, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, yz), bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const sk = ending ? 0 : Math.max(dizzy, prog(T.koFall, T.koFall + 0.3)), head = red.joints.head.localToWorld(new V3(0, 2.4, 0));
    S.stars.forEach((s, i) => { const a = t * 3.4 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(head.x + Math.cos(a) * 1.25, head.y + (rDown ? 1 : 0.2) + Math.sin(a * 2) * 0.12, head.z + Math.sin(a) * 1.25); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in where Red stood =================
    ohm.root.visible = ending; const redOut = prog(T.you - 0.35, T.you, (x) => x * x);
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1)); red.root.position.x = 2.6 + redOut * 9; red.root.rotation.y = Math.PI + (redOut > 0 ? 1.4 * Math.min(1, redOut * 4) : 0); if (redOut >= 1) red.root.position.y = -30;
      kit.dog.group.position.x = 1.6 + redOut * 9.5; if (redOut >= 1) kit.dog.group.position.y = -30;
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), move = (t0, t1, a, b, e = lin) => { const k = prog(t0, t1, e); return { pos: c3(a[0], b[0], k), look: c3(a[1], b[1], k), fov: A.lerp(a[2], b[2], k) }; };
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const CAMS = [
      [0, 1.3, [[-5.0, 8.6, 21.5], [1.2, 3.6, 0], 52], [[-5.4, 7.6, 19.8], [1.1, 3.6, -1], 49]],                                  // both ready
      [1.3, 2.75, [[-12.6, 2.4, -4.6], [0, 4.0, -4.8], 56], [[-12.4, 3.0, 0.2], [0, 4.2, 0.2], 57], inOut],                     // the dash
      [2.75, 5.2, [[-12.4, 3.0, 0.2], [0, 4.2, 0.2], 57], [[-11.2, 3.4, 0.6], [0, 4.3, 0.6], 56]],                              // banana: 4
      [5.2, 6.5, [[-12.8, 2.2, 1.6], [0, 4.4, 0.6], 58], [[-12.6, 2.8, 0.8], [0, 4.4, 0.0], 58]],                 // flame sword: 33
      [6.5, 7.3, [[-12.6, 2.8, 0.2], [0, 4.4, -0.8], 58], [[-11.0, 3.4, -4.4], [0, 4.2, -6.4], 57], A.ease.out],               // follow Red as he flies back
      [7.3, 8.35, [[-7.0, 3.6, -0.2], [0, 4.2, -7.4], 49], [[-6.2, 3.7, -0.8], [0, 4.3, -7.4], 47]],                            // Red casts ice
      [8.35, 10.45, [[-6.4, 4.8, -4.6], [0, 4.3, 6], 49], [[-5.6, 4.8, -3.8], [0, 4.4, 6], 47]],                                // the viewer freezes
      [10.45, 11.75, [[-12, 2.8, 2.4], [-0.4, 4.2, 4.8], 54], [[-11.4, 3.0, 3.2], [0, 4.4, 5.0], 53]],                          // the dog
      [11.75, 14.0, [[-6.4, 6.8, 17.6], [0.4, 4.0, -2.0], 48], [[-6.4, 5.8, 16.0], [0, 4.4, -4.0], 46]],                          // water jet, back flip
      [14.0, 15.1, [[-13, 3.2, 4.8], [0, 4.4, 4.0], 57], [[-12.6, 3.0, 4.0], [0, 4.2, 3.7], 57]],                               // banana again
      [15.1, 16.1, [[-11.5, 2.6, 2.0], [0, 3.0, 1.6], 56], [[-7.4, 2.0, 2.2], [0, 1.3, 2.2], 50], inOut],                       // the peel
      [16.1, 19.35, [[-13, 2.0, 2.6], [0, 4.4, 3.6], 60], [[-12.8, 2.6, 4.2], [0, 4.1, 5.0], 60]],                            // slip
      [19.35, 21.45, [[-9.8, 3.4, -5.6], [0, 4.0, 4.4], 50], [[-7.6, 3.8, -4.6], [0, 4.3, 5], 48]],                             // ice + dog
      [21.45, 23.25, [[-9.6, 4.2, 12.4], [0, 4.2, -1], 52], [[-8.8, 3.8, 9.4], [0, 4.2, -4.6], 50], A.ease.out],                 // water hits
      [23.25, 25.0, [[-13, 2.4, 2.4], [0, 4.4, 2.4], 57], [[-12.8, 2.6, 1.4], [0, 4.4, 0.8], 57]],
      [25.0, 25.9, [[-12.6, 2.8, 0.6], [0, 4.3, -0.4], 57], [[-11.0, 3.4, -4.2], [0, 4.2, -6.2], 56], A.ease.out],                      // flame sword: 34
      [25.9, 27.3, [[-6.6, 8.2, -14.6], [0.2, 3.0, 1.4], 46], [[-6.8, 7.0, -13.2], [0, 3.0, 2.0], 45]],                         // over Red: ice + dog
      [27.3, 28.2, [[-8.6, 3.6, 10.4], [0, 3.6, -1.5], 50], [[-8.2, 3.4, 9.4], [0, 3.4, -3.0], 49]],                            // water
      [28.2, 30.05, [[-12.6, 2.4, -4.6], [0, 4.4, -6.0], 58], [[-11.4, 3.2, -8.6], [0, 4.2, -9.4], 60], inOut],                  // the bear
      [30.05, 31.7, [[-6.0, 1.4, -1.6], [0, 5.4, -10], 52], [[-6.8, 1.0, 0.2], [0, 7.6, -10], 56]],                             // Red charges
      [31.7, 32.75, [[-7.6, 9.6, -17.8], [0, 4.0, 1.4], 50], [[-7.0, 7.8, -15.8], [0, 3.2, 3.6], 47], A.ease.out],               // boom
      [32.75, 35.75, [[-8.4, 3.8, -1.6], [0, 4.2, 6.6], 50], [[-6.8, 4.2, -0.6], [0, 4.4, 6.6], 47]],                            // in the ice prison
      [35.75, 36.75, [[-8.4, 1.4, -0.4], [0, 4.6, 6.4], 53], [[-8.0, 1.2, 0.0], [0, 5.2, 6.4], 53]],                             // shatter
      [36.75, 37.5, [[-13.5, 1.6, 2.0], [0, 8.0, 3.0], 64], [[-13.5, 1.8, -3.0], [0, 6.6, -3.0], 64]],                              // leap
      [37.5, 38.35, [[-13, 2.2, -5.8], [0, 4.4, -6.6], 60], [[-12.4, 3.0, -6.4], [0, 4.6, -7.0], 59], A.ease.out],             // slam
      [38.35, 41.2, [[-7.2, 3.4, -2.0], [0, 4.4, -9.4], 50], [[-6.0, 3.8, -3.0], [0, 4.6, -9.4], 48]],                          // dizzy
      [41.2, 42.45, [[-6.8, 6.6, 15.8], [0.2, 4.0, -4], 48], [[-7.0, 5.8, 14.0], [0, 3.8, -5], 46]],                              // water again
      [42.45, 43.45, [[-6.6, 4.0, -3.6], [0, 4.5, -10.4], 49], [[-5.8, 4.0, -4.4], [0, 4.6, -10.4], 47]],                       // HP 7
      [43.45, 44.35, [[-12.6, 2.6, -1.0], [0, 4.4, 0.0], 57], [[-11.8, 3.0, 0.2], [0, 4.4, 0.4], 56]],                         // last banana
      [44.35, 45.42, [[-7.4, 2.4, -3.4], [0, 5.0, 2.0], 54], [[-6.2, 2.0, -2.8], [0, 5.6, 2.0], 53]],                           // the sword roars
      [45.42, T.win - 0.1, [[-12.8, 2.4, 0.4], [0, 4.4, -0.4], 58], [[-12.6, 3.6, -4.6], [0, 3.6, -5.4], 59], A.ease.out],       // KO
    ];
    let cam; const c = CAMS.find(([a, b]) => t < b);
    if (c) cam = move(...c);
    else if (!ending) { const a = prog(T.win - 0.1, T.end, lin); cam = { pos: [-5.6 + a * 1.4, 2.0 + a * 0.8, -7.4 + a * 0.6], look: [0.5, 5.1, 2.2], fov: 52 }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (kind !== 'ult' && kind !== 'slam' ? shakeAt(te, kind === 'weapon' ? 0.05 : 0.08 + Math.min(0.3, -amt * 0.009), 0.4) : 0), 0) + shakeAt(T.boom, 0.55, 1.0) + shakeAt(T.slam, 0.75, 1.0) + shakeAt(T.shatter, 0.2) + shakeAt(T.fall, 0.2) + shakeAt(29.8, 0.2) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05 + win(44.4, T.last, 0.6) * 0.05;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, X = H.txt, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = Math.max(next, A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)));
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: 0, used: t > T.leap }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = { ult: 1.6, sword: 1.3, slam: 1.4, bear: 1.2 }[n.kind] ?? 1.0, cut = n.t === T.last ? 0.55 : life;
      if (a < 0 || a > cut || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(n.who === 'red' ? rx : 0, ARENA_TOP + (n.who === 'you' ? (standing ? 5.6 : 3.4) : 4.9) + (n.who === 'red' ? Math.min(2, Math.max(0, rb.y)) : 0), n.who === 'red' ? rz : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * 70)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 ? amp * Math.max(0, 1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(fl(6.35, 0.25, 0.12), fl(24.85, 0.25, 0.12), fl(T.boom, 0.45, 0.22), fl(T.slam, 0.22, 0.14), fl(T.last, 0.22, 0.14)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(X.first, 1.35, 2.35, { rot: -0.03 }); pop(X.weak1, 6.55, 7.2, { rot: 0.03 }); pop(X.weak2, 9.1, 10.4, { rot: -0.03 }); pop(X.weak3, 25.0, 25.8, { rot: 0.03 }); pop(X.dodge, T.dodge, 14.0, { rot: -0.06 }); pop(X.slip, T.slip + 0.85, 19.2, { rot: -0.08 });
    pop(X.ult1, 31.45, 32.75, { rot: 0.03 }); pop(X.low, 34.45, 35.7); pop(X.ult2, 37.05, 38.3, { rot: -0.04 }); pop(X.stun, 39.4, 41.0, { rot: 0.06 }); pop(X.seven, T.seven, 43.55); X.seven.set({ scale: X.seven.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) });
    pop(X.ko, T.last + 0.5, T.win - 0.2, { rot: -0.06 }); pop(X.win, T.win, T.end - 0.3, { rot: -0.03 }); pop(X.c1, T.card, T.end - 0.3); pop(X.c2, T.card2, T.end - 0.3, { rot: -0.03 });
    pop(X.cta1, T.end + 0.2, T.you - 0.2); pop(X.cta1b, T.end + 1.95, T.you - 0.2);
    X.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); X.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); X.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
