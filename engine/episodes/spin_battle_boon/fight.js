// Spin Battle, viewer "boon" vs Red, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, dodge and slip below is the real log in episodes/2026-12-25_spin_battle_boon/roll.json (seed 9414400d...), only timed here.
// Red (z < 0, left on screen): elf + water + banana + cat.  Viewer (z > 0, right): human + fire + banana + eagle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as K from '../../lib/forms_elf_pets.js';

const DURATION = 62.0;
export const T = { charge: 29.05, throwB: 30.05, boom: 30.45, reveal: 32.7, low: 39.6, ko: 48.72, koFall: 49.45, win: 50.2, card: 51.35, unused: 53.35, end: 54.85, you: 57.95, follow: 59.4, make: 60.4 };
const MAX = { red: 190, you: 200 };
const ROUND_AT = [0.2, 6.2, 14.15, 17.75, 22.5, 26.4, 33.9, 37.7, 43.75, 47.3];
// [time, who gets it, amount, kind] in the exact order of the log
export const EVENTS = [
  [1.7, 'you', -7, 'weapon'],
  [7.6, 'you', -35, 'water'], [9.3, 'you', -7, 'pet'], [11.2, 'red', -17, 'fire'],
  [15.1, 'you', -7, 'weapon'], [15.95, 'red', -6, 'weapon'],
  [18.6, 'you', -28, 'water'], [19.6, 'you', -8, 'pet'], [21.2, 'red', -16, 'fire'],
  [23.05, 'you', -6, 'weapon'],
  [26.95, 'you', -34, 'water'], [27.85, 'you', -6, 'pet'], [30.45, 'red', -35, 'ult'],
  [34.25, 'you', -7, 'weapon'],
  [38.5, 'you', -32, 'water'], [39.6, 'you', -7, 'pet'], [41.0, 'red', -19, 'fire'], [42.5, 'red', -10, 'pet'],
  [44.35, 'you', -7, 'weapon'], [46.1, 'red', -7, 'weapon'],
  [48.72, 'you', -31, 'water'],
];
export const SLIPS = [4.77, 25.3, 35.17];           // the viewer steps on the peel (rounds 1, 5, 7)
export const DODGES = [13.3, 22.1];                 // Red dodges the eagle (rounds 2, 4)
const HIT_EAGLE = 42.5;
// slip: peel thrown at p, lands at l, stepped on at ts; body on the floor at tf, up again from u to ue; z = where the peel lies, turns = flips in the air
const FALLS = [{ p: 2.3, l: 2.8, ts: 4.77, tf: 5.6, u: 5.95, ue: 6.4, z: 2.2, turns: 0, pk: 1.6, to: 6 }, { p: 23.3, l: 23.85, ts: 25.3, tf: 26.05, u: 26.2, ue: 26.6, z: 2.2, turns: 0, pk: 2.0, to: 5 }, { p: 34.55, l: 35.0, ts: 35.17 + 0.0, tf: 36.1, u: 37.35, ue: 37.8, z: 1.5, turns: 1, pk: 2.6, to: 4.4 }];
const WATER = [[6.95, 7.95, 1.25], [18.2, 18.95, 1.1], [26.55, 27.3, 1.25], [38.1, 38.9, 1.2], [48.15, 49.0, 1.7]];     // [from, to, size]
const FIRE = [[10.85, 11.6, 1.1], [20.85, 21.5, 1.1], [40.6, 41.35, 1.2]];
const SCRATCH = [[8.8, 9.3, 10.1], [19.1, 19.6, 20.4], [27.4, 27.85, 28.6], [39.1, 39.6, 40.4]];
const DIVE = [[12.3, 13.3, 14.1], [21.45, 22.1, 22.7], [41.6, 42.5, 43.4]];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [1.5, -1.8], [2.0, -1.8], [2.3, -3.2], [6.2, -3.2], [6.6, -6], [11.2, -6], [11.45, -6.8], [14.15, -6.8], [14.8, -1.8], [17.4, -1.8], [17.75, -6], [21.2, -6], [21.45, -6.7], [22.55, -6.7], [22.95, 2.6], [23.15, 2.6], [23.5, -1.8], [26.3, -1.8], [26.55, -5], [30.45, -5], [30.95, -6.8], [33.85, -6.8], [34.15, 1.5], [34.4, 1.5], [34.7, -3], [37.6, -3], [37.95, -6], [41.0, -6], [41.25, -6.7], [43.75, -6.7], [44.2, 0.6], [44.8, 0.6], [45.1, -1.8], [47.3, -1.8], [47.7, -5.6], [70, -5.6]];
const YOU_Z = [[0, 9], [0.3, 9], [1.5, 1.8], [1.75, 1.8], [2.2, 6], [3.95, 6], [4.77, 2.5], [6.4, 6], [14.15, 6], [14.8, 1.8], [17.4, 1.8], [17.75, 6], [24.45, 6], [25.3, 2.5], [26.6, 5], [34.6, 5], [35.17, 1.8], [37.8, 4.4], [45.55, 4.4], [45.95, 1.8], [47.3, 1.8], [47.7, 5], [70, 5]];
const RUN_R = [[0.3, 1.5], [14.15, 14.8], [22.55, 22.95], [33.87, 34.15], [43.75, 44.2]], RUN_Y = [[0.3, 1.5], [3.95, 4.77], [14.15, 14.8], [24.45, 25.3], [34.6, 35.17], [45.5, 45.95]];
const HOPS_R = [[2.0, 2.3, 0.9], [6.2, 6.6, 1.4], [17.4, 17.75, 1.2], [23.15, 23.5, 1.6], [26.3, 26.55, 1.0], [34.4, 34.7, 1.3], [37.6, 37.95, 1.1], [44.8, 45.1, 0.9], [47.3, 47.7, 1.3]], HOPS_Y = [[1.75, 2.2, 0.6], [17.4, 17.75, 1.2], [47.3, 47.7, 1.3]];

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
  up1: { shoulderR: [-2.9, 0, -0.15], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0], shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], torso: [-0.05, 0, 0] },
  lean: { torso: [0, 0.2, -0.55], head: [0, 0, 0.3], shoulderL: [-0.5, 0, 0.9], shoulderR: [-0.5, 0, -0.9], hipL: [0, 0, 0.35], hipR: [-0.3, 0, -0.1], kneeR: [0.5, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const TR = [[0, 'fightReady'], [1.45, P.wind], [1.60, P.wind], [1.7, P.strike], [1.92, P.strike], [2.2, P.toss], [2.45, P.tossE], [2.9, 'armsCrossed'], [6.1, 'armsCrossed'], [6.60, 'fightReady'], [6.80, P.castW], [6.95, P.castW], [7.03, P.cast], [7.95, P.cast], [8.4, 'armsCrossed'], [10.6, 'armsCrossed'], [10.9, 'alert'], [11.7, 'fightReady'], [12.9, 'alert'], [13.15, P.lean], [13.55, P.lean], [13.8, P.shrug], [14.1, P.shrug], [14.25, 'fightReady'],
  [14.85, P.wind], [15.00, P.wind], [15.1, P.strike], [15.32, P.strike], [15.6, 'fightReady'], [16.6, P.hold], [17.2, P.hold], [17.45, 'fightReady'], [17.85, 'fightReady'], [18.05, P.castW], [18.2, P.castW], [18.28, P.cast], [18.95, P.cast], [19.4, 'armsCrossed'], [20.7, 'armsCrossed'], [21.0, 'alert'], [21.75, 'fightReady'], [21.98, P.lean], [22.3, P.lean], [22.5, 'fightReady'], [22.80, P.wind], [22.95, P.wind], [23.05, P.strike], [23.27, P.strike], [23.32, P.toss], [23.6, P.tossE], [24.1, 'armsCrossed'], [26.1, 'armsCrossed'], [26.20, 'fightReady'], [26.40, P.castW], [26.55, P.castW], [26.63, P.cast], [27.3, P.cast], [27.7, 'armsCrossed'], [29.2, 'armsCrossed'], [29.8, 'alert'], [30.3, P.guard], [31.8, P.guard], [32.4, 'armsCrossed'], [33.75, 'armsCrossed'],
  [34.00, P.wind], [34.15, P.wind], [34.25, P.strike], [34.47, P.strike], [34.56, P.toss], [34.8, P.tossE], [35.2, 'armsCrossed'], [37.5, 'armsCrossed'], [37.75, 'fightReady'], [37.95, P.castW], [38.1, P.castW], [38.18, P.cast], [38.9, P.cast], [39.3, 'armsCrossed'], [40.4, 'armsCrossed'], [40.7, 'alert'], [41.6, 'fightReady'], [42.2, 'alert'], [42.6, P.blown], [43.0, P.blown], [43.4, 'fightReady'], [44.10, P.wind], [44.25, P.wind], [44.35, P.strike], [44.57, P.strike], [44.8, 'fightReady'], [45.8, 'alert'], [46.6, 'fightReady'], [47.80, 'fightReady'], [48.00, P.castW], [48.15, P.castW], [48.23, P.cast], [49.05, P.cast], [49.4, 'armsCrossed'], [49.95, 'armsCrossed'], [50.25, 'victory'], [51.2, 'victory'], [51.6, P.up1], [54.6, P.up1], [70, 'armsCrossed']];
const TY = [[0, 'fightReady'], [1.6, 'fightReady'], [1.85, 'alert'], [2.4, 'fightReady'], [4.77, 'fightReady'], [5.15, P.slip], [5.6, P.lying], [5.95, P.lying], [6.3, 'crouch'], [6.6, 'fightReady'], [7.3, 'alert'], [7.6, P.guard], [8.0, P.blown], [8.35, P.sick], [9.1, P.sick], [9.3, 'alert'], [9.45, P.bitten], [9.8, P.bitten], [10.2, 'fightReady'], [10.50, 'fightReady'], [10.70, P.castW], [10.85, P.castW], [10.93, P.cast], [11.6, P.cast], [12.0, P.point], [13.2, P.point], [13.5, 'shocked'], [14.0, 'shocked'], [14.2, 'fightReady'], [15.70, P.wind], [15.85, P.wind], [15.95, P.strike], [16.17, P.strike], [16.6, P.hold], [17.2, P.hold], [17.45, 'fightReady'],
  [18.35, 'alert'], [18.6, P.guard], [18.95, P.blown], [19.25, P.sick], [19.5, 'alert'], [19.7, P.bitten], [20.05, P.bitten], [20.50, 'fightReady'], [20.70, P.castW], [20.85, P.castW], [20.93, P.cast], [21.5, P.cast], [21.7, P.point], [22.1, P.point], [22.4, P.shrug], [22.8, P.shrug], [23.0, 'alert'], [23.6, 'fightReady'], [25.3, 'fightReady'], [25.62, P.slip], [26.05, P.lying], [26.2, P.lying], [26.55, 'crouch'], [26.95, P.guard], [27.25, P.blown], [27.55, P.sick], [27.8, 'alert'], [27.95, P.bitten], [28.25, P.sick], [28.85, P.sick], [29.25, P.charge], [29.95, P.charge], [30.12, P.hurl], [30.7, P.hurl], [31.3, 'fightReady'], [32.5, 'alert'], [32.8, 'shocked'], [33.9, 'shocked'], [34.2, 'alert'], [34.5, 'fightReady'],
  [35.17, 'fightReady'], [35.45, P.slip], [36.1, P.lying], [37.35, P.lying], [37.75, 'crouch'], [38.2, 'alert'], [38.5, P.guard], [38.85, P.blown], [39.2, P.sick], [39.5, P.sick], [39.7, P.bitten], [40.0, P.sick], [40.25, 'fightReady'], [40.45, P.castW], [40.6, P.castW], [40.68, P.cast], [41.35, P.cast], [41.7, P.point], [42.5, P.point], [42.75, 'victory'], [43.6, 'victory'], [44.0, 'alert'], [44.5, P.sick], [45.2, 'crouch'], [45.5, 'fightReady'], [45.85, P.wind], [46.00, P.wind], [46.1, P.strike], [46.32, P.strike], [46.7, 'fightReady'], [47.9, 'alert'], [48.4, P.guard], [T.ko, P.guard], [T.ko + 0.18, P.bitten], [T.koFall, P.lying], [70, P.lying]];

const HITCOL = { weapon: 0xffe14a, pet: 0xffb060, water: 0x4ab8ff, fire: 0xff7a2a, ult: 0xff8a2a };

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
    const you = createViewer({ name: '@บุญ', accent: VIEWER_ACCENTS.yellow }); you.root.rotation.y = Math.PI; scene.add(you.root); you.tag.renderOrder = 40;
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      elf: K.elfKit(red), banR: F.bananaKit(red, 'R'), cat: K.catKit(scene), auraR: F.createAura(scene, red, { seed: 8 }),
      banY: F.bananaKit(you, 'R'), eagle: K.eagleKit(scene), auraY: F.createAura(scene, you, { seed: 4 }), meteor: K.createMeteor(scene),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), splash: F.createParticles(scene, 170), steam: F.createParticles(scene, 120, { soft: true }), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 130), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const peels = FALLS.map(() => F.bananaPeel()); peels.forEach((p) => scene.add(p));
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the fire bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb04a).multiplyScalar(1.3) })), F.glowSprite(0xff5a1a, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0xff7a2a, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a2a).multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const goldLight = new THREE.PointLight(0xff7a2a, 0, 18, 1.3); scene.add(goldLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🧝', '💧', '🍌', '🐱', '☄️'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'บุญ', color: '#ffd23a', icons: ['🧑', '🔥', '🍌', '🦅', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], pet: ['#ffd08a', 120], water: ['#8fe0ff', 150], fire: ['#ffb04a', 136], ult: ['#ffc04a', 200] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => { const [color, size] = style[kind]; return { t, who, kind, i, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const weak = big('น้ำดับไฟ!', { size: 150, color: '#8fe0ff', stroke: '#04203a', strokeWidth: 24, y: 480 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#ffc04a', stroke: '#4a1200', strokeWidth: 22, y: 470 });
    const slipT = ['ลื่น!', 'ลื่นอีก!!', 'ลื่นรอบ 3!!!'].map((x, i) => big(x, { size: 170 + (i === 1 ? 15 : 0), color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 24, y: 480 }));
    const dodgeT = [0, 1].map(() => big('หลบ!', { size: 160, color: '#8dffb0', stroke: '#06301a', strokeWidth: 24, y: 480 }));
    const two = big('HP 16', { size: 200, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('☄️ อุกกาบาต', { size: 100, color: '#ffb04a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 520 });
    const unused = big('ยังไม่ได้ใช้!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 370 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, peels, debris, crack, bomb, bombLight, shell, wave, goldLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, weak, dodgeT, ultT, slipT, two, ko, winT, card, unused, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'ult' ? 0.5 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.5;
    const side = DODGES.reduce((m, d) => Math.max(m, prog(d - 0.28, d - 0.05) * (1 - prog(d + 0.35, d + 0.7))), 0);
    red.root.position.set(ending ? 2.6 : side * 2.3, ARENA_TOP + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 1.4 ? 'angry' : t < 4.7 ? 'smirk' : t < 6.4 ? 'happy' : t < 8.2 ? 'angry' : t < 10.8 ? 'smirk' : t < 12 ? 'surprised' : t < 13.2 ? 'surprised' : t < 14.2 ? 'happy' : t < 16.3 ? 'determined' : t < 17.5 ? 'surprised' : t < 19.1 ? 'angry' : t < 20.8 ? 'smirk' : t < 22.2 ? 'surprised' : t < 25.2 ? 'smirk' : t < 26.4 ? 'happy' : t < 27.5 ? 'angry' : t < 29.5 ? 'smirk' : t < 32.3 ? 'scared' : t < 35.1 ? 'smirk' : t < 37.6 ? 'happy' : t < 39 ? 'angry' : t < 40.6 ? 'smirk' : t < 43.7 ? 'surprised' : t < 45.4 ? 'determined' : t < 47.2 ? 'surprised' : t < 49.2 ? 'angry' : t < 51.3 ? 'happy' : 'smirk', A.isBlinking(t, 2));
    const speedR = running(RUN_R);
    kit.elf.set(1, t, { lift: Math.min(1, speedR * 0.9 + kR * 0.8 + side * 0.6 + win(T.boom, 32, 0.2) + win(T.win, T.end, 0.4) * 0.45 + 0.05) });
    const armed = !FALLS.some((f) => t > f.p && t < f.p + 0.8); kit.banR.set(armed ? 1 : 0.75);
    kit.auraR.update(t, { water: ending ? 0.25 : 0.4 + 0.6 * WATER.reduce((m, [a, b]) => Math.max(m, win(a - 0.3, b + 0.2)), 0) });

    // ================= the viewer =================
    // slips spin the body around its middle: centre (cy, cz), th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z)
    const HALF = 3.1, FLAT = 0.68;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    const lie = (t0, t1, z0, turns, peak) => {
      const k = prog(t0, t1, lin), s = k * k * (3 - 2 * k); th = s * (Math.PI / 2 + turns * Math.PI * 2);
      const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * peak, cz = z0 + s * 2.4;
      yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th);
    };
    const standUp = (t0, t1, z0, z1) => { const k = prog(t0, t1); th = Math.PI / 2 * (1 - k); const cy = A.lerp(FLAT, HALF, k), cz = A.lerp(z0 + 2.4, z1, k); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); };
    for (const f of FALLS) if (t >= f.ts && t < f.ue) { if (t < f.u) lie(f.ts, f.tf, f.z + 0.3, f.turns, f.pk); else standUp(f.u, f.ue, f.z + 0.3, f.to); }
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.4, cz = 5 + k * 1.8; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const up = prog(T.charge, 29.75) * (1 - prog(30.6, 31.2, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    const bounce = [...FALLS.map((f) => f.tf), T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (ending) pY = P.rubHead;
    const wetK = WATER.reduce((m, [a]) => Math.max(m, prog(a + 0.35, a + 0.5) * (1 - prog(a + 1.7, a + 2.4))), 0), shiver = wetK * 0.03 + (t > 39.6 && t < 40.5 ? 0.03 : 0);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 1.65 ? 'determined' : t < 2.6 ? 'surprised' : t < 4.77 ? 'angry' : t < 6.2 ? 'surprised' : t < 7 ? 'determined' : t < 9.2 ? 'scared' : t < 10.2 ? 'surprised' : t < 12 ? 'angry' : t < 13.35 ? 'happy' : t < 14.2 ? 'surprised' : t < 16.4 ? 'angry' : t < 17.5 ? 'thinking' : t < 20.6 ? 'scared' : t < 21.6 ? 'angry' : t < 22.1 ? 'happy' : t < 23 ? 'sad' : t < 25.3 ? 'angry' : t < 26.4 ? 'surprised' : t < 28.9 ? 'sad' : t < 30.8 ? 'angry' : t < 32.6 ? 'happy' : t < 34 ? 'scared' : t < 35.17 ? 'angry' : t < 37.6 ? 'surprised' : t < 40.4 ? 'scared' : t < 42.4 ? 'angry' : t < 44.2 ? 'happy' : t < 45.2 ? 'sad' : t < 47.4 ? 'determined' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.banY.set(1);
    you.tag.visible = standing && !ending && (t < 1.4 || (t > 10.3 && t < 11.8) || (t > 21 && t < 22.4)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { fire: ending ? 0.2 : !standing || t > T.ko ? 0 : (0.4 + 0.6 * Math.max(...FIRE.map(([a, b]) => win(a - 0.3, b + 0.2)), win(T.charge, T.boom + 0.2))) * (1 - 0.95 * wetK) });   // water puts the fire out

    // ================= pets =================
    // cat: waits beside Red; runs in, jumps at the viewer's face, bounces back
    const home = [-2.4, rz - 0.8]; let cx = home[0], cz = home[1], cy = 0, leap = 0, scr = 0, cry = 0;
    for (const [a, b, c] of SCRATCH) if (t > a && t < c) {
      const k = t < b ? prog(a, b, lin) : 1 - prog(b + 0.3, c); cx = A.lerp(home[0], -0.9, k); cz = A.lerp(home[1], yz - 2.0, k); leap = win(b - 0.3, b + 0.5, 0.15);
      cy = t < b ? Math.sin(Math.PI / 2 * prog(b - 0.32, b, lin)) * 3.0 : t < b + 0.3 ? 3.0 : 3.0 * (1 - prog(b + 0.3, b + 0.55, (x) => x * x)); if (t < b - 0.32 || t > b + 0.55) cy = Math.abs(Math.sin(t * 16)) * 0.3; scr = win(b - 0.05, b + 0.35, 0.05); cry = t > b + 0.3 ? Math.PI * win(b + 0.3, c, 0.15) : 0; }
    if (t > T.win && !ending) cy = Math.abs(Math.sin((t - T.win) * 6)) * 0.5 * (1 - prog(51.5, 52));
    if (ending) { cx = 1.9; cz = 5.0; cry = Math.PI; }
    kit.cat.set(1, t, { leap, scratch: scr > 0.1 ? 1 : 0 }); kit.cat.group.position.set(cx, ARENA_TOP + cy, cz); kit.cat.group.rotation.set(0, cry, 0);
    // eagle: hovers behind the viewer; dives at Red (missed twice, hits in round 8), then circles back
    const eh = new V3(2.4, 7.4 + Math.sin(t * 2.2) * 0.2, 7.6), hit = new V3(0, ARENA_TOP + 4.4, rz + 1.2), out = new V3(3.5, 9, rz - 5); const ep = eh.clone(); let ed = 0, epitch = 0, eyaw = Math.PI;
    for (const [a, b, c] of DIVE) if (t > a && t < c) {
      if (t < b) { const k = prog(a, b, (x) => x * x); ep.lerpVectors(eh, hit, k); ed = prog(a, a + 0.3); epitch = 0.55 * ed; }
      else if (b === HIT_EAGLE) { const k = prog(b + 0.15, c); ep.lerpVectors(hit, eh, k); ep.y += Math.sin(Math.PI * k) * 2.5; ed = 1 - prog(b + 0.1, b + 0.3); }
      else { const k = prog(b, c, lin); ep.copy(hit).multiplyScalar((1 - k) * (1 - k)).addScaledVector(out, 2 * k * (1 - k) * 1.3).addScaledVector(eh, k * k); ed = 1 - prog(b, b + 0.4); epitch = 0.55 * ed; eyaw = Math.PI * (1 - prog(b + 0.2, c - 0.15)) + Math.PI * prog(c - 0.15, c) ; } }
    if (ending) ep.set(-2.4, 7.2, 9.4); if (t > T.koFall && !ending) ep.set(1.6, 4.6 + Math.sin(t * 2.2) * 0.2, 8.6);
    kit.eagle.set(1, t, { dive: ed }); kit.eagle.group.visible = t < T.you; kit.eagle.group.position.copy(ep); kit.eagle.group.rotation.set(epitch, eyaw, 0);

    // ================= attack streams (water / fire) =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing ? 3.4 : 1.6), yz - 0.5);
    const WAT = [0xf0fcff, 0x5ad0ff, 0x1a6aff], FIR = [0xfff2b0, 0xffa020, 0xff3a10];
    const streams = [...WATER.map(([a, b, s]) => [a, b, hR, chY, WAT, s]), ...FIRE.map(([a, b, s]) => [a, b, hY, chR, FIR, s])];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'ult' || ev[0] === T.ko) ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // steam: white puffs rising when the water puts his fire out
    const sw = WATER.filter(([a]) => a + 0.45 <= t).pop(), sg = sw ? t - sw[0] - 0.45 : 9;
    for (let i = 0; i < fx.steam.count; i++) {
      const [p0, p1, p2, p3] = ph.steam[i], a = sg - p0 * 0.5; if (a < 0 || a > 1.5) { fx.steam.hide(i); continue; }
      const an = p1 * 6.28, rr = 0.9 + p2 * 0.8 + a * 0.9; col.setRGB(0.86, 0.92, 1.0);
      fx.steam.set(i, Math.cos(an) * rr, ARENA_TOP + 1.2 + p3 * 3 + a * 3.0, yz + Math.sin(an) * rr + (standing ? 0 : 2), 0.7 + a * 1.1, 0.11 * Math.sin(Math.PI * a / 1.5), col);
    }
    fx.steam.commit();

    // ================= the ultimate: fire bomb =================
    const grow = prog(T.charge + 0.1, 29.95, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -5), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0xff8a2a : 0xffe8b0); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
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
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 31.6, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.55, 0.47, 0.45); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: falls, landings after the crit
    const dusts = [...FALLS.map((f) => [f.tf, 0, f.z + 2.4]), [T.koFall, 0, 6.8]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= banana peels =================
    const tossFrom = F.handOf(red, 'R').getWorldPosition(new V3());
    S.peels.forEach((peel, i) => {
      const { p: t0, l: tl, ts, z } = FALLS[i];
      peel.visible = t >= t0 && t < ts + 1.2 && !ending; if (!peel.visible) return;
      if (t < tl) { const k = (t - t0) / (tl - t0); peel.position.set(A.lerp(tossFrom.x, 0, k), A.lerp(tossFrom.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.4, A.lerp(tossFrom.z, z, k)); peel.rotation.set(k * 9, k * 4, 0); }
      else if (t < ts) { peel.position.set(0, ARENA_TOP + 0.12, z); peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(ts, ts + 1.0, A.ease.out); peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.6, z - k * 4.2); peel.rotation.set(k * 6, 0.6 + k * 8, 0); }
    });

    // ================= bursts, KO stars, gold shimmer (the unused meteor) =================
    const bA = [...EVENTS.filter(([, , , k]) => k === 'weapon').map(([b, w]) => [b, w, 0x6a4e10, 0.45]), [T.boom, 'red', 0xff8a2a, 2.2], [HIT_EAGLE, 'red', 0xffb060, 0.9], [T.ko, 'you', 0x4ab8ff, 1.3], [T.win, 'red', 0xff3a3a, 1.1]].sort((a, b) => a[0] - b[0]).filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA && bA[1] === 'red' ? new V3(0, ARENA_TOP, rz) : new V3(0, ARENA_TOP, yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = EVENTS.filter(([b, , , k]) => b <= t && (k === 'water' || k === 'fire' || (k === 'pet' && b !== HIT_EAGLE))).map(([b, w, , k]) => [b, { water: 0x1a5a8a, fire: 0x8a3a10, pet: 0x7a5020 }[k], 0.6, w]).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, new V3(0, ARENA_TOP, bB && bB[3] === 'red' ? rz : yz), bB ? bB[1] : 0xffffff, bB ? bB[2] : 1);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const mk = ending ? 0 : prog(T.card + 0.4, T.card + 1.25, A.ease.out); kit.meteor.update(t, mk > 0.01 ? 1.25 * Math.min(1, mk * 2) : 0, 1.6 + (1 - mk) * 9, ARENA_TOP + 9.6 + (1 - mk) * 9 + Math.sin(t * 3) * 0.15, rz - 0.8);
    const gk = win(T.card + 0.9, T.end - 0.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 7));
    S.goldLight.position.set(-2.5, 5, rz + 1.5); S.goldLight.intensity = gk * 5;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(i % 3 ? 0xff8a2a : 0xffe0a0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, rz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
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
    // [end, from, to, easing]
    const CAMS = [
      [1.55, { pos: [-5, 8.6, 20.5], look: [0.5, 3, 0], fov: 50 }, { pos: [-11.8, 4, 5.6], look: [0, 3.4, 0], fov: 55 }, inOut],
      [2.35, { pos: [-13, 3, 1.2], look: [0, 3.7, 0.6], fov: 57 }, { pos: [-12.4, 3.2, 1.4], look: [0, 3.7, 0.8], fov: 56 }, lin],
      [3.3, { pos: [-11.5, 2.6, 2], look: [0, 3, 1], fov: 56 }, { pos: [-7.8, 2, 2.2], look: [0, 1.4, 2.2], fov: 52 }, inOut],
      [6.3, { pos: [-13.6, 1.7, 3.6], look: [0, 4.6, 4.6], fov: 66 }, { pos: [-13, 2.4, 4.2], look: [0, 3.8, 6], fov: 62 }, lin],
      [8.0, { pos: [-6.6, 8.6, -13.4], look: [0.2, 3, 2.6], fov: 47 }, { pos: [-6.6, 7.2, -11.6], look: [0, 3.2, 3.6], fov: 45 }, lin],
      [8.8, { pos: [-5, 4.4, -2.6], look: [0, 3.9, 6], fov: 46 }, { pos: [-4.4, 4.4, -2.2], look: [0, 4, 6], fov: 44 }, lin],
      [10.2, { pos: [-11.6, 3.4, 2.4], look: [-0.3, 3.9, 5], fov: 58 }, { pos: [-10.6, 3.4, 3.2], look: [0, 3.9, 5.4], fov: 54 }, lin],
      [11.9, { pos: [-9.5, 4.8, 12.5], look: [0, 3.4, -2], fov: 52 }, { pos: [-8.8, 4, 9.4], look: [0, 3.4, -4], fov: 50 }, lin],
      [14.15, { pos: [-5.4, 5, 8.4], look: [0.4, 4.8, -6.6], fov: 54 }, { pos: [-4.6, 4.8, 5.4], look: [1, 4.4, -6.8], fov: 50 }, lin],
      [17.6, { pos: [-13, 2.2, -1.2], look: [0, 3.7, 0], fov: 56 }, { pos: [-12, 2.6, 0.8], look: [0, 3.7, 0], fov: 55 }, lin],
      [18.95, { pos: [-6.6, 8.2, -13.2], look: [0.2, 3, 2.6], fov: 47 }, { pos: [-6.6, 7, -11.8], look: [0, 3.2, 3.6], fov: 45 }, lin],
      [20.5, { pos: [-10, 4, 1.2], look: [0, 3.9, 5.4], fov: 54 }, { pos: [-9, 4.2, 2], look: [0, 3.9, 5.6], fov: 50 }, lin],
      [22.5, { pos: [-5.4, 5, 8.0], look: [0.4, 4.6, -6.6], fov: 54 }, { pos: [-4.6, 4.8, 5.4], look: [1, 4.4, -6.8], fov: 50 }, lin],
      [23.35, { pos: [-13.4, 3.2, 5.6], look: [0, 3.9, 4.7], fov: 60 }, { pos: [-13, 3, 4.8], look: [0, 3.7, 4.4], fov: 60 }, lin],
      [24.2, { pos: [-11.5, 2.6, 2], look: [0, 3, 1.6], fov: 56 }, { pos: [-7.4, 2, 2.2], look: [0, 1.3, 2.2], fov: 50 }, inOut],
      [26.35, { pos: [-13.6, 1.7, 3.6], look: [0, 4.8, 4.6], fov: 66 }, { pos: [-13, 2.4, 4.2], look: [0, 3.8, 6], fov: 62 }, lin],
      [28.95, { pos: [-11, 3.4, -3.6], look: [0, 3.9, 4.2], fov: 54 }, { pos: [-9.4, 3.8, -2.4], look: [0, 4, 4.8], fov: 52 }, lin],
      [30.1, { pos: [-6.5, 1.4, -5], look: [0, 6, 4.8], fov: 52 }, { pos: [-7.5, 1, -6.4], look: [0, 8.2, 4.8], fov: 56 }, lin],
      [31.8, { pos: [-6.6, 10.5, 19], look: [0, 4.4, -2], fov: 50 }, { pos: [-6.4, 8.6, 17], look: [0, 3.2, -4], fov: 46 }, A.ease.out],
      [33.85, { pos: [-3.4, 3, 4.4], look: [0, 4, -6.6], fov: 47 }, { pos: [-2.6, 3.4, 2.4], look: [0, 4.4, -6.8], fov: 43 }, lin],
      [34.75, { pos: [-13, 2.6, 2.8], look: [0, 3.7, 3.2], fov: 57 }, { pos: [-12, 2.4, 2], look: [0, 3, 2.6], fov: 57 }, lin],
      [37.7, { pos: [-11.8, 1.5, -1.6], look: [0, 3.9, 3.4], fov: 58 }, { pos: [-11.4, 2, 0], look: [0, 2.7, 4.4], fov: 55 }, lin],
      [39.0, { pos: [-10.4, 4.4, -5.2], look: [0, 3.6, 3.6], fov: 54 }, { pos: [-9.4, 4.2, -4], look: [0, 3.7, 4], fov: 52 }, lin],
      [40.45, { pos: [-10.4, 3.8, -0.2], look: [0, 3.9, 3.9], fov: 56 }, { pos: [-9.4, 4, 0.4], look: [0, 3.9, 4.2], fov: 54 }, lin],
      [41.55, { pos: [-9.5, 4.8, 11.5], look: [0, 3.4, -2], fov: 52 }, { pos: [-8.8, 4, 8.4], look: [0, 3.6, -4], fov: 50 }, lin],
      [43.7, { pos: [-6.2, 4.6, 6.6], look: [0, 4.8, -6.4], fov: 56 }, { pos: [-5.2, 4.4, 4.2], look: [0, 4.2, -6.8], fov: 52 }, lin],
      [47.25, { pos: [-13.4, 2.6, 3.4], look: [0, 3.8, 2.5], fov: 60 }, { pos: [-12.6, 2.8, 1.4], look: [0, 3.7, 1], fov: 59 }, lin],
      [50.1, { pos: [-12.2, 3.4, -2.4], look: [0, 3.2, 0.4], fov: 62 }, { pos: [-11, 3.2, 2.4], look: [0, 2.6, 5], fov: 54 }, A.ease.out],
    ];
    const ci = CAMS.findIndex(([e]) => t < e);
    if (ci >= 0) cam = move(ci ? CAMS[ci - 1][0] : 0, CAMS[ci][0], CAMS[ci][1], CAMS[ci][2], CAMS[ci][3]);
    else if (!ending) { const a = prog(T.win - 0.1, T.end, lin); cam = { pos: [-6.4 + a * 1.6, 2.0 + a * 0.8, 7.2 - a * 0.6], look: [0.4, 4.9 + 1.9 * prog(T.card, T.card + 1), -4], fov: 50 + 8 * prog(T.card, T.card + 1) }; }
    else cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.008), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + FALLS.reduce((q, f) => q + shakeAt(f.tf, 0.25), 0) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: 0, used: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 65 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'ult' || n.kind === 'water' ? 1.4 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    H.flash.set({ opacity: Math.max(0, 0.9 * (1 - (t - T.boom) / 0.3) * (t >= T.boom ? 1 : 0), 0.5 * (1 - (t - T.ko) / 0.16) * (t >= T.ko ? 1 : 0)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.weak, 7.65, 8.75, { rot: -0.05 }); pop(H.ultT, 30.05, 31.3, { rot: 0.04 }); H.dodgeT.forEach((d, i) => pop(d, DODGES[i] + 0.02, DODGES[i] + (i ? 0.4 : 0.75), { rot: 0.06 }));
    H.slipT.forEach((s, i) => pop(s, SLIPS[i] + 0.12, FALLS[i].tf + (i === 2 ? 1.1 : 0.3), { rot: i % 2 ? 0.08 : -0.08 }));
    pop(H.two, 39.9, 41.0); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 49.9, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card + 0.35, T.end - 0.3); pop(H.unused, T.unused, T.end - 0.3, { rot: -0.06 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
