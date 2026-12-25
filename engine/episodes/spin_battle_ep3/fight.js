// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit and dodge below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed e4989d7a...), only timed here.
// Red (z < 0, left on screen): skeleton + earth + bow + wolf + meteor.  Viewer "ดีม" (z > 0, right): goblin + poison + sword + chicken + meteor.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import * as G from '../../lib/forms_more.js';

const DURATION = 60.0;
export const T = {
  slash1: 2.2, crit1: 14.85, crit2: 16.6, crit3: 24.2, dodge: 25.45, call1: 31.0, boom1: 35.05, call2: 38.0, boom2: 41.15, reveal: 42.4, one: 43.3,
  last: 45.55, ko: 46.15, koFall: 46.95, win: 47.5, chick: 48.65, eight: 51.4, end: 52.6, you: 55.65, follow: 57.0, make: 58.05,
};
const MAX = { red: 160, you: 170 };
const ROUND_AT = [0.2, 5.1, 15.65, 18.55, 23.5, 26.75, 30.5, 34.6, 39.35];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.2, 'red', -6, 'sword'], [3.95, 'you', -12, 'arrow'],
  [5.8, 'red', -5, 'poison'], [11.15, 'red', -2, 'peck'], [13.0, 'you', -17, 'rock'], [14.85, 'you', -17, 'crit'],
  [16.6, 'red', -16, 'crit'], [18.05, 'you', -12, 'arrow'],
  [18.95, 'red', -7, 'poison'], [21.15, 'red', -2, 'peck'], [22.45, 'you', -16, 'rock'], [23.05, 'you', -12, 'bite'],
  [24.2, 'red', -15, 'crit'],
  [27.05, 'red', -5, 'poison'], [27.6, 'red', -2, 'peck'], [28.3, 'you', -14, 'rock'], [29.45, 'you', -14, 'bite'],
  [33.65, 'you', -14, 'arrow'],
  [35.05, 'red', -34, 'ult'], [36.6, 'red', -8, 'poison'], [37.1, 'red', -2, 'peck'],
  [39.75, 'red', -7, 'sword'], [41.15, 'you', -41, 'ult'], [46.15, 'you', -12, 'arrow'],
];
// arrows: [release, reaches the viewer, does it hit?]
const ARROWS = [[3.75, 3.95, 1], [17.85, 18.05, 1], [25.2, 25.75, 0], [33.42, 33.65, 1], [T.last, T.ko, 1]];
const ROCKS = [[12.5, 13.0], [22.0, 22.45], [27.85, 28.3]];
const POISON = [[5.4, 6.1], [18.6, 19.2], [26.8, 27.25], [36.3, 36.85]];
const PECKS = [[9.4, 11.15, 11.95], [19.4, 21.15, 21.9], [27.2, 27.6, 28.2], [36.7, 37.1, 37.9]];
const BITES = [[13.75, 14.85, 15.6], [22.7, 23.05, 23.7], [28.55, 29.45, 30.3]];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.4, -9], [1.6, -5.5], [16.6, -5.5], [17.05, -7], [17.6, -7], [18.6, -6], [24.2, -5.8], [24.6, -7.2], [26.6, -6], [35.05, -6], [35.5, -7.6], [36.2, -7.6], [37.5, -6], [39.75, -6], [40.1, -6.8], [60, -6.8]];
const YOU_Z = [[0, 9], [0.3, 9], [2.0, -1.7], [2.45, -1.7], [2.95, 6], [15.75, 6], [16.4, -1.7], [16.95, -1.7], [17.4, 6], [23.6, 6], [24.05, -2.0], [24.55, -2.0], [25.0, 6], [39.3, 6], [39.65, -2.1], [39.9, -2.1], [40.35, 5.4], [60, 5.4]];
const RUN_R = [[0.4, 1.6]], RUN_Y = [[0.3, 2.0], [15.75, 16.4], [23.6, 24.05], [39.3, 39.65]];
const HOPS_Y = [[2.45, 2.95, 1.9], [16.95, 17.4, 1.7], [24.55, 25.0, 1.7], [39.9, 40.35, 1.7]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  aim: { shoulderR: [-1.5, 0, -0.4], elbowR: [0, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [-2.0, 0, 0], torso: [0, 0.4, 0], head: [0, -0.35, 0], ...legsWide },
  slashW: { shoulderR: [-2.9, 0, -0.35], elbowR: [-0.5, 0, 0], shoulderL: [-2.5, 0, 0.1], elbowL: [-0.7, 0, 0], torso: [-0.2, -0.3, 0], head: [0.1, 0, 0], ...legsWide },
  slash: { shoulderR: [-0.75, 0, 0.45], elbowR: [-0.05, 0, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], torso: [0.42, 0.4, 0], head: [-0.3, -0.2, 0], ...legsWide },
  summon: { shoulderR: [-2.95, 0, -0.15], elbowR: [-0.05, 0, 0], shoulderL: [-0.5, 0, 0.9], elbowL: [-0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.12, 0, 0], ...legsWide },
  summonL: { shoulderL: [-2.95, 0, 0.15], elbowL: [-0.05, 0, 0], shoulderR: [-0.4, 0, -0.9], elbowR: [-0.3, 0, 0], head: [-0.4, 0, 0], torso: [-0.12, 0, 0], ...legsWide },
  pat: { shoulderL: [-0.95, -0.4, 0], elbowL: [-1.9, 0, 0], shoulderR: [0, 0, -0.35], elbowR: [-0.2, 0, 0], torso: [-0.12, 0, 0], head: [-0.15, 0, 0.12] },
  lookFoot: { head: [0.6, 0.1, 0], torso: [0.12, 0, 0], shoulderL: [-0.6, 0, 0.5], elbowL: [-1.3, 0, 0], shoulderR: [0, 0, -0.3] },
  limbo: { shoulderL: [-1.0, 0, 1.4], shoulderR: [-1.0, 0, -1.4], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [0.35, 0, 0], kneeL: [0.7, 0, 0], kneeR: [0.7, 0, 0], hipL: [-0.2, 0, 0.15], hipR: [-0.2, 0, -0.15] },
  kneel: { hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], hipR: [0.1, 0, -0.1], kneeR: [1.5, 0, 0], torso: [0.4, 0, 0], head: [0.05, 0, 0], shoulderR: [-1.1, 0, -0.1], elbowR: [-0.5, 0, 0], shoulderL: [-0.5, 0, 0.2], elbowL: [-0.6, 0, 0], hipsY: -1.15 },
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
// Red: an aim (draw .. release) for every arrow, a throw for every rock
const aimT = (t0, tr) => [[t0, 'fightReady'], [t0 + 0.25, P.aim], [tr, P.aim], [tr + 0.12, P.aim], [tr + 0.5, 'fightReady']];
const throwT = (tr) => [[tr - 0.42, 'fightReady'], [tr - 0.2, P.charge], [tr - 0.04, P.charge], [tr + 0.1, P.hurl], [tr + 0.3, P.hurl], [tr + 0.55, 'fightReady']];
const slashT = (th) => [[th - 0.42, 'fightReady'], [th - 0.2, P.slashW], [th - 0.06, P.slashW], [th + 0.03, P.slash], [th + 0.25, P.slash], [th + 0.5, 'fightReady']];
const castT = (a, b) => [[a - 0.25, 'fightReady'], [a - 0.05, P.castW], [a + 0.06, P.cast], [b, P.cast], [b + 0.3, 'fightReady']];
const TR = [[0, 'fightReady'], ...aimT(2.75, 3.75), [6.4, 'fightReady'], [6.8, P.shrug], [7.5, P.shrug], [7.8, P.pat], [8.9, P.pat], [9.2, 'armsCrossed'], [10.7, 'armsCrossed'], [11.0, P.lookFoot], [11.75, P.lookFoot], ...throwT(12.5),
  [13.4, 'fightReady'], [13.7, 'armsCrossed'], [15.5, 'armsCrossed'], [16.3, 'alert'], [16.58, 'alert'], [16.7, P.blown], [17.0, P.blown], ...aimT(17.2, 17.85), [19.6, 'armsCrossed'], [20.9, 'armsCrossed'], [21.05, P.lookFoot], [21.5, P.lookFoot], ...throwT(22.0),
  [23.9, 'alert'], [24.18, 'alert'], [24.3, P.blown], [24.55, P.blown], ...aimT(24.62, 25.2), [26.0, 'shocked'], [26.5, 'shocked'], [26.75, 'fightReady'], ...throwT(27.85), [28.9, 'armsCrossed'], [30.8, 'armsCrossed'], [31.4, P.shrug], [32.2, P.shrug], ...aimT(32.5, 33.42),
  [34.4, 'alert'], [34.75, P.guard], [35.05, P.guard], [35.15, P.blown], [35.4, P.kneel], [36.35, P.kneel], [36.7, 'alert'], [37.2, 'fightReady'], [37.7, 'fightReady'], [38.0, P.summonL], [39.2, P.summonL], [39.6, 'alert'], [39.78, 'alert'], [39.9, P.blown], [40.2, P.blown], [40.5, P.point], [41.0, P.point], [41.4, 'armsCrossed'],
  [44.2, 'armsCrossed'], ...aimT(44.35, T.last), [46.9, 'fightReady'], [T.win, 'victory'], [48.6, 'victory'], [49.0, 'armsCrossed'], [60, 'armsCrossed']];
const TY = [[0, 'fightReady'], ...slashT(T.slash1), [3.6, 'fightReady'], [3.9, 'alert'], [4.6, 'fightReady'], ...castT(5.4, 6.1), [6.8, 'victory'], [7.6, 'alert'], [8.2, 'shocked'], [9.0, 'shocked'], [9.3, P.point], [10.6, P.point], [11.2, P.shrug], [12.0, P.shrug], [12.4, 'alert'], [12.95, P.guard], [13.4, P.sick], [14.2, 'alert'], [14.8, 'alert'], [14.95, P.bitten], [15.3, P.hopLeg], [15.6, 'fightReady'],
  ...slashT(T.crit2), [17.6, 'fightReady'], ...castT(18.6, 19.2), [19.7, P.point], [20.8, P.point], [21.3, P.shrug], [21.9, P.shrug], [22.4, P.guard], [22.8, 'alert'], [23.05, P.bitten], [23.4, 'fightReady'], ...slashT(T.crit3), [25.1, 'fightReady'], [25.3, 'alert'], [25.5, P.limbo], [26.0, P.limbo], [26.4, 'victory'], [26.6, 'fightReady'], ...castT(26.85, 27.25), [27.8, 'alert'], [28.25, P.guard], [28.6, P.sick], [29.4, 'alert'], [29.5, P.bitten], [29.85, P.hopLeg], [30.4, P.sick],
  [30.7, P.sick], [31.0, P.summon], [32.3, P.summon], [32.7, 'fightReady'], [33.6, 'alert'], [33.75, P.blown], [34.0, P.sick], [34.5, P.sick], [34.8, P.point], [35.2, P.point], [35.5, 'victory'], [36.0, 'victory'], ...castT(36.3, 36.85), [37.4, 'alert'], [38.2, 'alert'], [38.6, 'shocked'], [39.1, 'shocked'], ...slashT(39.75), [40.5, 'lookUp'], [40.8, 'shocked'], [41.0, P.guard], [41.2, P.kneel], [T.ko, P.kneel], [T.ko + 0.12, P.blown], [T.koFall, P.lying], [60, P.lying]];

const HITCOL = { sword: 0xbcd4ff, arrow: 0xffe14a, poison: 0x8aff2a, peck: 0xffffff, rock: 0xb08050, crit: 0xffd84a, bite: 0xffb060, ult: 0xff8a2a };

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
    const you = createViewer({ name: '@ดีม', accent: VIEWER_ACCENTS.purple }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      bone: G.skeletonKit(red), bow: G.bowKit(red, 'R'), wolf: F.wolfKit(red, { pos: [-2.4, 0, -1], size: 0.95 }), rocks: G.rockAura(scene, red),
      gob: G.goblinKit(you), sword: G.swordKit(you, 'R'), hen: G.chickenKit(you, { pos: [2.4, 0, -1.9], size: 0.95 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.wolf.group); scene.attach(kit.hen.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), feather: F.createParticles(scene, 60, { soft: true }), splash: F.createParticles(scene, 170), bub: F.createParticles(scene, 60), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), gold: F.createParticles(scene, 110) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const arrow = G.arrowMesh(); arrow.scale.setScalar(1.25); scene.add(arrow); const rock = G.boulder(1.3); scene.add(rock); const meteor = G.createMeteor(scene, { count: 260 });
    const trail = F.glowSprite(0xffe9b0, 1); scene.add(trail);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6a4a38, roughness: 0.95 });
    const debris = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the two meteors and their explosion shell
    const bombLight = new THREE.PointLight(0xff8a3a, 0, 36, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd29a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['💀', '🪨', '🏹', '🐺', '☄️'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ดีม', color: '#a060ff', icons: ['👺', '☠️', '🗡️', '🐔', '☄️'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { sword: ['#d6e4ff', 124], arrow: ['#ffe9a0', 128], poison: ['#b6ff5a', 116], peck: ['#ffffff', 84], rock: ['#ffc890', 132], crit: ['#ffe14a', 170], bite: ['#ffb27a', 128], ult: ['#ffb040', 220] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => { const [color, size] = style[kind]; return { t, who, kind, i, item: hud.add(textCanvas(kind === 'peck' ? `🐔 ${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crit = [0, 1, 2].map((i) => big('คริติคอล!', { size: 165, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 450 }));
    const immune = big('💀 ไม่ติดพิษ!', { size: 124, color: '#ffffff', stroke: '#2a1440', strokeWidth: 20, y: 450 });
    const dodgeT = big('หลบได้!', { size: 170, color: '#c9a0ff', stroke: '#1a0636', strokeWidth: 24, y: 470 });
    const ult1 = big('☄️ อุกกาบาต!', { size: 140, color: '#ffb040', stroke: '#3a0a00', strokeWidth: 22, y: 450 });
    const ult2 = big('☄️ เรดก็มี!', { size: 146, color: '#ff7a5a', stroke: '#3a0400', strokeWidth: 22, y: 450 });
    const one = big('HP 1', { size: 220, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 460 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1470 });
    const card = big('🐔 2 + 2 + 2 + 2', { size: 104, color: '#ffffff', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 1440 });
    const eight = big('= 8!', { size: 190, color: '#ffe14a', stroke: '#5a1a00', strokeWidth: 26, y: 1240 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, arrow, rock, meteor, trail, debris, crack, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crit, immune, dodgeT, ult1, ult2, one, ko, winT, card, eight, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    // a hit reaction: sharp impulse after each damage event on `who`
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'ult' ? 0.4 : kind === 'peck' ? 0.25 : kind === 'poison' ? 0.5 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    let rz = kn(t, RED_Z) - kR * 0.5;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP, ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    const step = (list) => list.reduce((e, [t0, x]) => (t >= t0 ? x : e), list[0][1]);
    red.setExpression(ending ? 'smirk' : step([[0, 'determined'], [2.2, 'angry'], [4.0, 'smirk'], [5.6, 'surprised'], [6.7, 'happy'], [9.2, 'smirk'], [11.1, 'neutral'], [12.0, 'angry'], [13.3, 'smirk'], [16.4, 'scared'], [17.2, 'angry'], [18.9, 'smirk'], [21.1, 'neutral'], [21.6, 'angry'], [23.2, 'smirk'], [23.9, 'scared'], [24.6, 'angry'], [25.7, 'surprised'], [27.0, 'angry'], [28.6, 'smirk'], [31.6, 'surprised'], [32.4, 'determined'], [34.2, 'scared'], [36.4, 'angry'], [38.0, 'determined'], [39.75, 'angry'], [40.5, 'smirk'], [44.3, 'serious'], [46.2, 'smirk'], [T.win, 'happy'], [48.6, 'smirk']]), A.isBlinking(t, 2));
    const laugh = (t > 6.7 && t < 9.0) || (t > T.win && t < 48.6) ? 1 : 0;
    kit.bone.set(1, t, { clack: laugh });
    let draw = 0, nocked = false; for (const [tr] of ARROWS) { const t0 = tr - (tr === T.last ? 1.1 : 0.6); if (t > t0 - 0.2 && t < tr + 0.05) { nocked = t < tr; draw = t < tr ? prog(t0, t0 + 0.4) : 0; } }
    kit.bow.set(1, { draw, nocked });
    kit.rocks.update(t, ending ? 0 : 0.9);

    // ================= the viewer =================
    // th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z); a KO spins the body around its middle
    const HALF = 3.1, FLAT = 0.68;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    const limbo = prog(25.3, 25.5) * (1 - prog(25.95, 26.3)); th = limbo * 0.95;
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.0, cz = 5.4 + k * 2.6; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const bounce = t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = t < T.ko || ending;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.3 }), running(RUN_Y) * (1 - EVENTS.reduce((m, [te, w]) => Math.max(m, w === 'red' && t > te - 0.3 && t < te ? 0.8 : 0), 0)));
    if (ending) pY = P.rubHead;
    const shiver = (t > 41.4 && t < T.ko ? 0.045 : 0) + (t > 29.6 && t < 30.6 ? 0.03 : 0);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : step([[0, 'determined'], [2.0, 'angry'], [2.9, 'smirk'], [3.9, 'surprised'], [5.0, 'angry'], [6.4, 'happy'], [7.6, 'surprised'], [9.2, 'determined'], [11.2, 'neutral'], [12.3, 'scared'], [15.6, 'angry'], [17.2, 'happy'], [18.0, 'surprised'], [18.5, 'angry'], [19.6, 'determined'], [21.2, 'neutral'], [22.0, 'scared'], [23.5, 'angry'], [24.7, 'happy'], [25.3, 'surprised'], [26.1, 'happy'], [26.7, 'angry'], [27.9, 'scared'], [30.7, 'angry'], [32.4, 'determined'], [33.6, 'scared'], [34.6, 'determined'], [35.4, 'happy'], [36.2, 'angry'], [37.6, 'surprised'], [39.2, 'angry'], [40.4, 'scared'], [42.3, 'sad'], [43.2, 'surprised'], [44.4, 'scared']]), t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.sword.set(1); kit.gob.set(1, t);
    you.tag.visible = standing && !ending && t < 1.9; you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { poison: ending ? 0.2 : !standing ? 0 : 0.35 + 0.65 * Math.max(...POISON.map(([a, b]) => win(a - 0.3, b + 0.2))) });

    // ================= pets =================
    // wolf: waits behind Red, sprints and leaps for every bite.  chicken: waits beside its owner, runs over and pecks Red's foot
    let wx = -2.6, wz = rz - 1.2, wy = 0, wrun = running(RUN_R), howl = 0;
    for (const [a, b, c] of BITES) if (t > a && t < c) { const k = t < b ? prog(a, b, (x) => x * x * 0.4 + x * 0.6) : 1 - prog(b + 0.25, c); wx = A.lerp(-2.6, -0.5, k); wz = A.lerp(rz - 1.2, yz - 2.5, k); wy = t > b - 0.25 && t < b + 0.2 ? Math.sin(Math.PI * (t - b + 0.25) / 0.45) * 1.7 : 0; wrun = 1; }
    if (t > T.win && !ending) howl = win(T.win + 0.1, 48.6, 0.3);
    if (ending) { wx = 1.7; wz = 5.0; wy = 0; wrun = 0; }
    kit.wolf.group.position.set(wx, ARENA_TOP + wy, wz); kit.wolf.group.rotation.set(0, ending ? Math.PI : 0, 0); kit.wolf.set(1, t, { run: wrun, howl });
    let hx = -2.3, hz = (t > T.ko ? 7.6 : kn(t, [[0, 9.5], [0.4, 9.5], [2.0, 6.6], [60, 6.6]])), hrun = t > 0.4 && t < 2.0 ? 1 : 0, flap = 0, peck = 0, hy = 0, hr = Math.PI;
    for (const [a, b, c] of PECKS) if (t > a && t < c) {
      const go = Math.min(b - 0.18, a + 1.4), k = t < b + 0.3 ? prog(a, go, lin) : 1 - prog(b + 0.3, c, lin); hx = A.lerp(-2.3, -0.9, k); hz = A.lerp(6.6, rz + 1.7, k); hrun = t < go || t > b + 0.3 ? 1 : 0; flap = hrun * 0.8;
      hr = t > b + 0.3 ? 0 : Math.PI - 0.35 * k; peck = t > go ? Math.max(0, 1 - Math.abs(t - b) / 0.16) : 0; hy = Math.abs(Math.sin(t * 9)) * 0.25 * hrun; }
    if ((t > 25.05 && t < 26.75) || (t >= T.last && t < T.win - 0.1)) { hx = 3.2; hz = 8.4; hrun = 0; }
    if (t > 35.0 && t < 35.9) { flap = 1; hy = Math.abs(Math.sin((t - 35) * 7)) * 1.2; }
    if (t > 41.0 && t < 42.4) { flap = 1; hx = -3.6; hy = Math.abs(Math.sin((t - 41) * 7)) * 1.4; }
    if (t > T.chick - 0.1 && !ending) { hx = -2.4; hz = 4.2; hr = -2.2; peck = Math.max(0, Math.sin((t - T.chick) * 8)) * (t < T.eight - 0.35 ? 1 : 0); flap = t > T.eight ? 1 : 0; hy = t > T.eight ? Math.abs(Math.sin((t - T.eight) * 8)) * 0.6 : 0; }
    if (ending) { hx = -2.7; hz = 5.0; hr = Math.PI; peck = 0; flap = 0; hy = 0; hrun = 0; }
    kit.hen.group.position.set(hx, ARENA_TOP + hy, hz); kit.hen.group.rotation.set(0, hr, 0); kit.hen.set(1, t, { run: hrun, flap, peck });

    // ================= poison stream, arrows, rocks =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hY = F.handOf(you, 'L').getWorldPosition(new V3()), bowP = F.handOf(red, 'R').getWorldPosition(new V3());
    const kneeling = t > 41.2 && t < T.ko, chR = new V3(0, ARENA_TOP + (t > 35.3 && t < 36.5 ? 2.6 : 3.6), rz + 0.5), chY = new V3(0, you.root.position.y + (kneeling ? 2.5 : standing ? 3.4 : 1.6), t > T.ko ? 5.0 : yz - 0.5);
    const POI = [0xe6ff9a, 0x7de02a, 0x9a3cff];
    const streams = POISON.map(([a, b]) => [a, b, hY, chR, POI, 1.1]);
    S.arrow.visible = S.trail.visible = false;
    for (const [a, b, hit] of ARROWS) {
      const end = hit ? b + (b === T.ko ? 0 : 0.12) : b + 0.4; if (t < a || t > end) continue;
      const k = (t - a) / (b - a), from = new V3(-0.2, ARENA_TOP + 4.1, rz + 2.6), to = hit ? chY : new V3(0, ARENA_TOP + 4.7, yz - 1); if (hit && k > 1) { S.arrow.visible = true; S.arrow.position.copy(to); S.arrow.position.z -= 0.6; continue; }
      S.arrow.visible = S.trail.visible = true; S.arrow.position.lerpVectors(from, to, k); S.arrow.rotation.set(Math.atan2(from.y - to.y, to.z - from.z), 0, a === T.last ? t * 14 : 0); S.trail.position.copy(S.arrow.position); S.trail.position.z -= 0.8; S.trail.scale.setScalar(a === T.last ? 2.2 : 1.5);
    }
    S.rock.visible = false;
    for (const [a, b] of ROCKS) if (t > a - 0.42 && t < b) { S.rock.visible = true; const k = prog(a, b, lin), rise = prog(a - 0.42, a - 0.1); const from = new V3(0, ARENA_TOP + A.lerp(0.2, 8.0, rise), rz + A.lerp(2.2, 0.2, rise)); S.rock.position.lerpVectors(from, chY, k); S.rock.position.y += Math.sin(Math.PI * k) * 1.4; S.rock.rotation.set(t * 6, t * 3, 0); S.rock.scale.setScalar(0.3 + 0.7 * rise); }
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const wob = Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u) * sc; col.set(cols[p2 < 0.25 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u) * sc, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : 0.62, col);
    }
    fx.stream.commit();
    // feathers fly at every peck
    const pk0 = PECKS.map(([, b]) => b).filter((b) => b <= t).pop(), fa = pk0 ? t - pk0 : 9;
    for (let i = 0; i < fx.feather.count; i++) { if (fa > 1.1 || i > 22) { fx.feather.hide(i); continue; } const [p0, p1, p2] = ph.feather[i], a = p0 * 6.28, d = (1 - Math.exp(-fa * 4)) * (0.6 + p1 * 1.6); col.set(0xfffaf0); fx.feather.set(i, -0.8 + Math.cos(a) * d, ARENA_TOP + 1.4 + p2 * 1.6 - fa * 0.7 + Math.sin(t * 6 + p0 * 9) * 0.1, rz + 1.6 + Math.sin(a) * d, 0.24, 1 - fa / 1.1, col); }
    fx.feather.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && ev[3] === 'peck' ? 0.25 : ev && (ev[3] === 'crit' || ev[3] === 'ult') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // poison bubbles that slide off the bones: they fall straight down and fade
    const pk = ending ? 0 : Math.max(...EVENTS.filter((e) => e[3] === 'poison').map(([te]) => win(te, te + (te < 6 ? 3.0 : 1.2), 0.2)));
    for (let i = 0; i < fx.bub.count; i++) {
      if (pk < 0.01) { fx.bub.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.bub[i], u = (t * (0.7 + p1 * 0.5) + p0) % 1, a = p2 * 6.28; col.set(p3 < 0.7 ? 0x86e02a : 0xa04aff);
      fx.bub.set(i, Math.cos(a) * (1.2 + u * 0.8), ARENA_TOP + 0.2 + (1 - u * u) * (2 + p1 * 3.5), rz + Math.sin(a) * (1.1 + u * 0.8), 0.22 + p3 * 0.24, pk * 0.8 * (1 - u * u), col);
    }
    fx.bub.commit();

    // ================= the two meteors =================
    // seen as a star in the sky after the call, crosses it slowly, then slams down
    const M = [[T.call1 + 0.2, 34.45, T.boom1, new V3(16, 74, -72), new V3(5, 27, -26), new V3(0, ARENA_TOP + 1.4, -6), 1.7], [T.call2 + 0.2, 40.45, T.boom2, new V3(16, 74, 72), new V3(5, 30, 30), new V3(0, ARENA_TOP + 1.4, 5.4), 2.1]].find(([a, , c]) => t > a && t < c);
    if (M) { const [a, b, c, p0, p1, p2, sc] = M, k1 = prog(a, b, (x) => x), k2 = prog(b, c, (x) => x * x), pos = t < b ? p0.clone().lerp(p1, k1) : p1.clone().lerp(p2, k2), dir = (t < b ? p1.clone().sub(p0) : p2.clone().sub(p1)).normalize(); S.meteor.set(true, pos, dir, sc * (0.4 + 0.6 * prog(a, a + 0.6)), t); }
    else S.meteor.set(false);
    const second = t >= T.boom2, bT = second ? T.boom2 : T.boom1, bz = second ? 5.4 : -6, ba = t - bT, boom = ba > 0 && ba < 1.4;
    S.bombLight.position.set(-2, 4, bz); S.bombLight.intensity = boom ? 140 * Math.exp(-ba * 5) : 0;
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 2, bz); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, bz); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.position.z = bz; S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, bz + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides whoever was hit, then parts
    const rv = second ? T.reveal : 35.7, smk = prog(bT + 0.05, bT + 0.4) * (1 - prog(rv - 0.15, rv + 0.8));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(rv - 0.4, rv + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(bT, bT + 1, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5), warm = Math.max(0, 1 - ba * 1.3);
      col.setRGB(0.5 + warm * 0.5, 0.42 + warm * 0.1, 0.4 - warm * 0.2); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, bz + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.17, col);
    }
    fx.smoke.commit();
    // dust: falls, landings after the crit
    const dusts = [[13.0, 0, 6], [16.65, 0, -6.5], [22.45, 0, 6], [24.25, 0, -6.5], [28.3, 0, 6], [T.koFall, 0, 7]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars, gold shimmer (the unused second form) =================
    const bA = [[T.slash1, 'red', 0x4a5a80, 0.5], [3.95, 'you', 0x806a20, 0.5], [13.0, 'you', 0x7a5020, 0.8], [T.crit1, 'you', 0xffb060, 0.9], [T.crit2, 'red', 0xffd84a, 1.0], [18.05, 'you', 0x806a20, 0.5], [22.45, 'you', 0x7a5020, 0.8], [23.05, 'you', 0x7a5020, 0.6], [T.crit3, 'red', 0xffd84a, 1.0], [28.3, 'you', 0x7a5020, 0.8], [29.45, 'you', 0x7a5020, 0.7], [T.call1, 'you', 0xff8a2a, 0.8], [33.65, 'you', 0x806a20, 0.6], [T.boom1, 'red', 0xff8a2a, 2.2], [T.call2, 'red', 0xff8a2a, 0.8], [39.75, 'red', 0x4a5a80, 0.5], [T.boom2, 'you', 0xff7a1a, 2.4], [T.ko, 'you', 0xffe14a, 1.1], [T.win, 'red', 0xff3a3a, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA && bA[1] === 'red' ? new V3(0, ARENA_TOP, rz) : new V3(0, ARENA_TOP, t >= T.ko ? 5 : yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    kit.burstB.update(t, null, new V3());
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });
    const gk = Math.max(win(T.call1, 33, 0.3), win(T.call2, 39.6, 0.3)), gz = t > 36 ? rz : yz;
    for (let i = 0; i < fx.gold.count; i++) {
      if (gk < 0.01) { fx.gold.hide(i); continue; }
      const [p0, p1, p2] = ph.gold[i], u = (t * (0.35 + p1 * 0.4) + p0) % 1, a = p2 * 6.28 + t * 1.5, rr = 1.7 + p1 * 1.3;
      col.set(i % 3 ? 0xff8a2a : 0xffe0a0); fx.gold.set(i, Math.cos(a) * rr, ARENA_TOP + u * 8, gz + Math.sin(a) * rr, 0.36 * (1 - u * 0.6), gk * Math.sin(Math.PI * u), col);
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
    const C = (t0, t1, p0, l0, f0, p1, l1, f1, e) => { if (!cam && t < t1) cam = move(t0, t1, { pos: p0, look: l0, fov: f0 }, { pos: p1, look: l1, fov: f1 }, e); };
    const SIDE = [-13, 3.0, -2.4], SL = [0, 3.7, -3.4];
    C(0, 1.75, [-5, 8.6, 20.5], [0.5, 3, 0], 50, [-10.5, 4.6, 8], [0, 3.4, -1.5], 54, inOut);
    C(1.75, 2.7, SIDE, SL, 57, [-12, 3.2, -2.8], SL, 55);
    C(2.7, 3.74, [-6.4, 3.6, 2.2], [0, 4.0, -5.2], 50, [-5.4, 3.7, 1.2], [0, 4.2, -5.4], 46);
    C(3.74, 5.1, [-9.2, 3.4, -3.4], [0, 3.4, 5.4], 50, [-7.6, 3.8, -2.6], [0, 3.8, 5.8], 47);
    C(5.1, 6.4, [-5.0, 6.8, 15], [0.8, 3.4, -4], 48, [-5.4, 5.8, 13.6], [0.8, 3.5, -4], 46);
    C(6.4, 9.1, [-5.4, 4.0, 2.4], [0, 4.0, -5.5], 46, [-3.8, 4.5, 0.6], [0, 4.5, -5.5], 43);
    C(9.1, 12.0, [-8.0, 2.0, 3.2], [-0.6, 2.0, -0.5], 54, [-5.8, 1.7, -0.4], [0, 2.7, -4.6], 54, inOut);
    C(12.0, 13.5, [-6.6, 8.6, -14.0], [0.2, 4.2, 2], 48, [-6.6, 7.4, -12.4], [0, 3.6, 3.4], 46);
    C(13.5, 15.6, [-13, 2.8, 1.4], [-0.4, 3.4, 4.0], 56, [-11.4, 3.0, 2.4], [0, 3.8, 5.2], 52);
    C(15.6, 17.3, SIDE, SL, 57, [-11.2, 3.4, -3.6], [0, 3.8, -4.2], 53, A.ease.out);
    C(17.3, 18.5, [-6.6, 6.2, -14.4], [0, 3.8, 2], 48, [-6.2, 5.6, -13.2], [0, 3.6, 4], 46);
    C(18.5, 19.4, [-5.0, 6.8, 15], [0.8, 3.4, -4], 48, [-5.4, 5.8, 13.6], [0.8, 3.5, -4], 46);
    C(19.4, 21.95, [-8.4, 1.6, -1.6], [-0.6, 2.4, -2.6], 56, [-5.6, 1.8, -1.0], [0, 3.0, -5.4], 54, inOut);
    C(21.95, 23.5, [-9.2, 3.4, -3.4], [0, 3.6, 5.2], 53, [-8.0, 3.4, -2.0], [0, 3.4, 5.6], 50);
    C(23.5, 25.05, SIDE, SL, 57, [-11.2, 3.2, -4.0], [0, 3.8, -4.4], 53, A.ease.out);
    C(25.05, 26.75, [-13.2, 3.0, 2.6], [0, 3.4, 6.0], 56, [-11.4, 2.8, 3.6], [0, 3.6, 6.8], 54, A.ease.out);
    C(26.75, 27.75, [-5.0, 6.8, 15], [0.8, 3.4, -4], 48, [-5.4, 5.8, 13.6], [0.8, 3.5, -4], 46);
    C(27.75, 30.5, [-9.2, 3.2, -2.8], [0, 3.6, 5.2], 52, [-5.4, 3.8, -1.6], [0, 4.0, 6], 45);
    C(30.5, 32.2, [-6.4, 1.5, -2.6], [0, 5.8, 6], 54, [-6.8, 1.2, -3.4], [0, 7.0, 6], 57);
    C(32.2, 34.45, [-6.2, 3.4, 17.5], [1.0, 8.6, -8], 60, [-5.8, 3.0, 15.8], [0.8, 8.0, -8], 58);
    C(34.45, 36.2, [-6.6, 6.0, 15.5], [0.6, 7.6, -7], 56, [-6.0, 5.6, 11.5], [0, 3.4, -6.4], 48, A.ease.out);
    C(36.2, 37.6, [-9.4, 2.8, 1.6], [0, 3.2, -4.6], 52, [-8.6, 2.6, 0.4], [0, 3.4, -5.4], 50);
    C(37.6, 39.3, [-6.4, 1.5, 1.6], [0, 5.8, -6], 54, [-6.8, 1.2, 2.4], [0, 7.0, -6], 57);
    C(39.3, 40.3, SIDE, SL, 57, [-12, 3.2, -2.8], [0, 4.0, -3.0], 57);
    C(40.3, 42.2, [-6.4, 3.4, -13.6], [0.8, 8.4, 6], 60, [-6.0, 5.0, -10.2], [0, 4.0, 5.4], 52, A.ease.out);
    C(42.2, 44.35, [-7.4, 3.6, -3.6], [0, 3.0, 5.0], 48, [-4.8, 3.4, -1.0], [0, 3.6, 5.2], 43, inOut);
    C(44.35, T.last, [-6.2, 3.4, 1.0], [0, 4.0, -6.2], 48, [-4.6, 3.8, -0.6], [0, 4.4, -6.6], 44);
    C(T.last, T.win - 0.1, [-14.4, 3.2, 0.4], [0, 4.2, 3.0], 62, [-13.0, 3.0, 4.0], [0, 3.4, 6.4], 58, A.ease.out);
    C(T.win - 0.1, T.chick, [-6.4, 2.0, 2.6], [0, 4.9, -6.8], 50, [-5.6, 2.4, 2.0], [0, 5.0, -6.8], 48);
    C(T.chick, T.end, [-6.4, 2.4, -1.2], [-1.7, 2.0, 4.8], 50, [-5.2, 2.0, 0.2], [-1.9, 2.0, 4.8], 47);
    if (!cam) cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'peck' && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.2, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom1, 0.6, 1.0) + shakeAt(T.boom2, 0.75, 1.1) + shakeAt(T.koFall, 0.2) + win(34.2, T.boom1, 0.3) * 0.08 + win(40.4, T.boom2, 0.3) * 0.1;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: 0, used: t > T.call2 }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: hp.you < 60 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.call1 }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'poison' ? 0.8 : n.kind === 'ult' || n.kind === 'crit' ? 1.6 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && (!standing || kneeling) ? 4.4 : n.kind === 'peck' ? 3 : 5.6), n.who === 'red' ? rz : (t > T.ko ? 5.4 : yz)).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.15 || (t > T.ko + 0.15 && t < T.win)) { n.item.set({ opacity: 0 }); continue; }   // the one who was hit is out of this shot
      const side = n.who === 'red' ? -1 : 1, off = 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130 - (n.kind === 'bite' ? 190 : 0);
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    H.flash.set({ opacity: Math.max(0, 0.4 * (1 - (t - T.crit2) / 0.14) * (t >= T.crit2 ? 1 : 0), 0.4 * (1 - (t - T.crit3) / 0.14) * (t >= T.crit3 ? 1 : 0), 0.9 * (1 - (t - T.boom1) / 0.3) * (t >= T.boom1 ? 1 : 0), 0.9 * (1 - (t - T.boom2) / 0.35) * (t >= T.boom2 ? 1 : 0), 0.6 * (1 - (t - T.ko) / 0.16) * (t >= T.ko ? 1 : 0)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    [T.crit1, T.crit2, T.crit3].forEach((c, i) => pop(H.crit[i], c, c + 0.75, { rot: i % 2 ? 0.05 : -0.06 }));
    pop(H.immune, 7.85, 8.95, { rot: -0.05 }); pop(H.dodgeT, 25.65, 26.6, { rot: 0.06 }); pop(H.ult1, 31.25, 32.2, { rot: 0.04 }); pop(H.ult2, 38.3, 39.2, { rot: -0.05 });
    pop(H.one, T.one, 44.25); H.one.set({ scale: H.one.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.15, T.win - 0.3, { rot: -0.06 });
    pop(H.winT, T.win, T.chick - 0.2, { rot: -0.04 }); pop(H.card, T.chick + 1.9, T.end - 0.3); pop(H.eight, T.eight, T.end - 0.3, { rot: -0.08 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
