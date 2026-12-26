// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, heal, block and dodge below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 5ebe6fdf...), only timed here.
// Red (z < 0, left on screen): werewolf + water + shield + chicken.  Viewer "เปียโน" (z > 0, right): elf + darkness + banana + chicken.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 66.4, PURPLE = 0xa060ff;
export const T = {
  gagPeck: 10.7, petCrit: 17.8, block: 22.15, dodge: 29.05, chair: 30.35, throwC: 31.85, chairHit: 32.15, stun: 33.1, stunEnd: 35.0,
  call: 37.7, sky: 38.6, fall: 40.0, boom: 41.1, reveal: 43.65, crit: 48.95, two: 51.4, ko: 54.45, koFall: 55.2, win: 55.6, chick: 57.5, end: 59.0, you: 62.05, follow: 63.4, make: 64.45,
};
const MAX = { red: 230, you: 190 };
const ROUND_AT = [0.2, 5.0, 13.0, 14.6, 18.6, 20.4, 24.9, 26.4, 29.85, 34.8, 39.2, 45.4];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.6, 'red', -4, 'weapon'], [4.1, 'you', -9, 'shield'],
  [5.9, 'red', -26, 'dark'], [7.4, 'you', 8, 'heal'], [T.gagPeck, 'red', -2, 'pet'], [11.75, 'you', -17, 'water'], [12.6, 'you', -9, 'pet'],
  [13.5, 'red', -3, 'weapon'], [14.1, 'you', -14, 'crit'],
  [15.05, 'red', -20, 'dark'], [15.4, 'you', 6, 'heal'], [15.9, 'red', -3, 'pet'], [16.5, 'you', -17, 'water'], [T.petCrit, 'you', -13, 'crit'],
  [19.2, 'red', -4, 'weapon'], [19.85, 'you', -9, 'shield'],
  [23.4, 'red', -2, 'pet'], [23.95, 'you', -19, 'water'], [24.55, 'you', -7, 'pet'],
  [25.3, 'red', -4, 'weapon'], [25.95, 'you', -10, 'shield'],
  [26.95, 'red', -26, 'dark'], [27.3, 'you', 8, 'heal'], [27.8, 'red', -4, 'pet'], [28.45, 'you', -17, 'water'],
  [T.chairHit, 'red', -18, 'ult'],
  [35.45, 'red', -27, 'dark'], [35.85, 'you', 8, 'heal'], [36.35, 'red', -4, 'pet'],
  [39.6, 'red', -3, 'weapon'], [T.boom, 'you', -40, 'ult'], [45.0, 'you', -9, 'shield'],
  [46.45, 'red', -23, 'dark'], [46.9, 'you', 7, 'heal'], [47.45, 'red', -2, 'pet'], [T.crit, 'you', -35, 'crit'], [T.ko, 'you', -10, 'pet'],
];
const of = (kind, who) => EVENTS.filter((e) => e[1] === who && e[3] === kind).map((e) => e[0]);
const DARKS = [...of('dark', 'red'), T.block].sort((a, b) => a - b), WATERS = [...of('water', 'you'), T.crit];
const PECKS_Y = of('pet', 'red'), PECKS_R = [12.6, T.petCrit, 24.55, T.dodge];                // T.ko has its own slow walk
const SLAPS = of('weapon', 'red'), BASHES = [...of('shield', 'you'), 14.1].sort((a, b) => a - b);

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [2.2, -2.0], [3.95, -2.0], [4.1, -1.3], [4.55, -1.3], [5.0, -6], [13.05, -6], [13.35, -1.9], [14.4, -1.9], [14.75, -6], [18.75, -6], [19.05, -1.9], [20.1, -1.9], [20.5, -6], [22.15, -6], [22.4, -6.5], [24.85, -6.5], [25.15, -1.9], [26.15, -1.9], [26.5, -6],
  [T.chairHit, -6], [T.chairHit + 0.35, -7.2], [36.8, -7.2], [37.2, -6], [44.55, -6], [44.9, 1.3], [45.3, 1.3], [45.7, -5], [60, -5]];
const YOU_Z = [[0, 9], [0.3, 9], [2.2, 2.0], [4.55, 2.0], [5.0, 6], [13.05, 6], [13.35, 1.9], [14.4, 1.9], [14.75, 6], [18.75, 6], [19.05, 1.9], [20.1, 1.9], [20.5, 6], [24.85, 6], [25.15, 1.9], [26.15, 1.9], [26.5, 6],
  [39.15, 6], [39.45, -2.4], [39.75, -2.4], [40.2, 4.5], [45.3, 4.5], [45.7, 6], [T.crit, 6], [T.crit + 0.7, 7.6], [60, 7.6]];
const RUN = [[0.3, 2.2], [13.05, 13.35], [18.75, 19.05], [24.85, 25.15]], RUN_R = [...RUN, [44.55, 44.9]], RUN_Y = [...RUN, [39.15, 39.45]];
const HOPS = [[4.55, 5.0, 1.4], [14.4, 14.75, 1.1], [20.1, 20.5, 1.3], [26.15, 26.5, 1.1]], HOPS_R = [...HOPS, [45.3, 45.7, 1.3]], HOPS_Y = [...HOPS, [39.75, 40.2, 1.8], [T.dodge - 0.2, T.dodge + 0.35, 1.5]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  bash: { shoulderR: [-1.35, 0, 0.15], elbowR: [-0.25, 0, 0], torso: [0.3, 0.45, 0], head: [-0.2, -0.25, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  bashW: { shoulderR: [-0.7, 0, -0.5], elbowR: [-1.2, 0, 0], torso: [-0.05, -0.5, 0], head: [0, 0.35, 0], shoulderL: [-0.6, 0, 0.3], elbowL: [-0.8, 0, 0], ...legsWide },
  shieldUp: { shoulderR: [-1.25, 0.35, 0.1], elbowR: [-0.5, 0, 0], torso: [0.15, 0.1, 0], head: [0.1, 0, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-1.2, 0, 0], ...legsWide },
  dizzy: { torso: [0.15, 0, 0.1], head: [0.2, 0, 0.2], shoulderL: [0.1, 0, 0.35], shoulderR: [0.1, 0, -0.35], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipL: [-0.15, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [-0.1, 0, -0.12], kneeR: [0.3, 0, 0], hipsY: -0.1 },
  callSky: { shoulderL: [-2.95, 0, 0.1], elbowL: [-0.05, 0, 0], head: [-0.6, 0, 0], torso: [-0.12, 0, 0], shoulderR: [0, 0, -0.35] },
  lookSky: { head: [-0.65, 0, 0], torso: [-0.12, 0, 0], shoulderL: [-0.2, 0, 0.3], shoulderR: [-0.2, 0, -0.3], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0] },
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
};
// pose tracks are built from the event times, then the special moments are laid over them
function track(blocks, rest) {
  const keys = [[0, rest]];
  for (const b of blocks.sort((x, y) => x[0][0] - y[0][0])) { while (keys.length > 1 && keys[keys.length - 1][0] >= b[0][0]) keys.pop(); keys.push(...b); }
  return keys;
}
const melee = (t, w, s, r = 'fightReady') => [[t - 0.34, r], [t - 0.14, w], [t, s], [t + 0.24, s], [t + 0.42, r]];
const cast = (t, end = 0.4) => [[t - 0.5, 'fightReady'], [t - 0.3, P.castW], [t - 0.18, P.cast], [t + end, P.cast], [t + end + 0.25, 'fightReady']];
const TR = track([...BASHES.map((t) => melee(t, P.bashW, P.bash)), ...WATERS.filter((t) => t !== T.crit).map((t) => cast(t, 0.25)),
  [[5.7, 'fightReady'], [5.95, P.blown], [6.5, P.blown], [6.9, 'fightReady'], [8.9, 'fightReady'], [9.3, 'armsCrossed'], [10.75, 'armsCrossed'], [11.0, 'relaxed'], [11.2, 'fightReady']],
  [[21.55, 'fightReady'], [21.85, P.shieldUp], [22.7, P.shieldUp], [23.0, 'fightReady']],
  [[29.8, 'fightReady'], [30.2, 'armsCrossed'], [31.8, 'armsCrossed'], [T.chairHit, 'alert'], [T.chairHit + 0.14, P.blown], [32.7, P.blown], [33.0, P.dizzy], [35.2, P.dizzy], [35.5, P.blown], [35.8, P.blown], [36.3, 'crouch'], [36.9, 'fightReady'], [37.2, P.lookSky], [T.call, P.lookSky], [T.call + 0.2, P.callSky], [39.2, P.callSky], [39.5, 'armsCrossed'], [39.6, 'armsCrossed'], [39.75, 'alert'], [40.3, P.callSky], [T.boom, P.callSky], [41.6, 'armsCrossed'], [43.9, 'armsCrossed'], [44.2, 'shocked'], [44.5, 'fightReady']],
  [[T.crit - 0.95, 'fightReady'], [T.crit - 0.6, P.charge], [T.crit - 0.3, P.charge], [T.crit - 0.15, P.cast], [T.crit + 0.75, P.cast], [T.crit + 1.1, 'armsCrossed'], [T.win - 0.2, 'armsCrossed'], [T.win + 0.1, 'victory'], [T.win + 1.3, 'victory'], [T.win + 1.7, P.shrug], [T.end, P.shrug]]], 'fightReady');
const TY = track([...SLAPS.map((t) => melee(t, P.wind, P.strike)), ...DARKS.map((t) => cast(t)),
  [[6.5, 'fightReady'], [6.8, P.drain], [8.5, P.drain], [8.9, P.point], [10.6, P.point], [10.95, P.shrug], [11.4, P.shrug], [11.65, 'alert'], [11.8, P.blown], [12.1, 'fightReady']],
  [[T.petCrit - 0.3, 'alert'], [T.petCrit + 0.12, P.hopLeg], [18.5, P.hopLeg], [18.75, 'fightReady']],
  [[T.block + 0.3, 'shocked'], [22.95, 'shocked'], [23.2, 'fightReady']],
  [[29.75, 'fightReady'], [T.chair, P.charge], [31.62, P.charge], [T.throwC, P.hurl], [32.4, P.hurl], [32.9, 'fightReady'], [33.2, 'victory'], [34.4, 'victory'], [34.8, 'fightReady']],
  [[37.9, 'fightReady'], [38.2, P.lookSky], [39.1, P.lookSky], [39.2, 'fightReady']],
  [[40.2, 'fightReady'], [40.45, P.lookSky], [40.75, P.guard], [42.9, P.guard], [T.reveal - 0.1, P.guard], [T.reveal + 0.2, 'fightReady']],
  [[T.crit - 0.15, 'alert'], [T.crit + 0.12, P.blown], [49.8, P.blown], [50.2, 'crouch'], [50.9, 'crouch'], [51.4, P.sick], [T.ko, P.sick], [T.ko + 0.15, P.bitten], [T.koFall, P.lying], [70, P.lying]]], 'fightReady');

const HITCOL = { weapon: 0xffe14a, shield: 0xd8e4ff, dark: 0xa050ff, pet: 0xffb060, water: 0x4ab8ff, crit: 0xffe14a, ult: 0xff8a3a };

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
function hpPanel(hud, { x, y, name, color, icons, flip, note }) {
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
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * (note ? 62 : 68) : 26 + 26 + i * (note ? 62 : 68); const dim = i === 4 && !used; g.globalAlpha = dim ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      if (note) { g.font = `bold 27px ${THAI_FONT}`; g.fillStyle = '#e0c8ff'; g.textAlign = flip ? 'left' : 'right'; g.fillText(note, flip ? 22 : 478, 150); }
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
    const you = createViewer({ name: '@เปียโน', accent: PURPLE }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      wolf: F.werewolfKit(red), shield: F.shieldKit(red, 'R'), chR: F.chickenKit(red, { pos: [-2.3, 0, -1] }), auraR: F.createAura(scene, red, { seed: 8 }),
      elf: F.elfKit(you), banY: F.bananaKit(you, 'R'), chY: F.chickenKit(you, { pos: [2.3, 0, -1], body: 0xc98a4a, wing: 0x9a5f2c, scarf: PURPLE }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.chR.group); scene.attach(kit.chY.group);                                     // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), drain: F.createParticles(scene, 150, { soft: true }), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 220, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), trail: F.createParticles(scene, 260) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const debris = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.6, 0.3 + r() * 0.4, 0.35 + r() * 0.6, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 15, 8 + r() * 9, (r() - 0.5) * 15], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, 4.5); crack.renderOrder = 2; scene.add(crack);
    const chair = F.chairMesh(); scene.add(chair);
    const meteor = F.meteorMesh(2.3); scene.add(meteor);
    const metLight = new THREE.PointLight(0xff7a2a, 0, 40, 1.1); scene.add(metLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a3a).multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    const faceLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(faceLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🐺', '💧', '🛡️', '🐔', '☄️'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'เปียโน', color: '#a060ff', icons: ['🧝', '🌑', '🍌', '🐔', '🪑'], flip: true, note: 'โบนัส +14%' });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 116], shield: ['#dfe8ff', 120], dark: ['#d9a8ff', 136], pet: ['#ffd08a', 116], water: ['#8fe0ff', 128], crit: ['#ffe14a', 160], ult: ['#ffb070', 190], heal: ['#8dff9a', 72] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size0] = style[kind], size = kind !== 'heal' && Math.abs(amt) < 5 ? 88 : size0;
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `💜+${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const gold = (s, size = 170, y = 480) => big(s, { size, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y });
    const crits = [14.1, T.petCrit, T.crit].map((t, i) => ({ t, item: gold('คริติคอล!', i ? 170 : 120) }));
    const blockT = big('🛡️ กันได้!', { size: 150, color: '#dfe8ff', stroke: '#101a3a', strokeWidth: 22, y: 480 });
    const dodgeT = big('หลบได้!', { size: 140, color: '#d9b8ff', stroke: '#1a0638', strokeWidth: 20, y: 480 });
    const chairT = big('🪑 ปาเก้าอี้!', { size: 140, color: '#ffd9a0', stroke: '#3a1a04', strokeWidth: 22, y: 470 });
    const stunT = big('💫 มึน!', { size: 150, color: '#ffe14a', stroke: '#3a1a04', strokeWidth: 22, y: 470 });
    const metT = big('☄️ เรียกอุกกาบาต!', { size: 112, color: '#ffb070', stroke: '#3a0a00', strokeWidth: 20, y: 470 });
    const two = big('HP 2', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const mvp = big('🐔 ตัวปิดเกม', { size: 96, color: '#ffe27a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 30, radius: 34, y: 440 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, debris, crack, chair, meteor, metLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crits, blockT, dodgeT, chairT, stunT, metT, two, ko, winT, mvp, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const near = (list, before, after) => list.reduce((m, x) => Math.max(m, win(x - before, x + after)), 0);
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (Math.abs(amt) < 5 ? 0.6 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');
    const stunned = win(T.chairHit + 0.2, T.stunEnd + 0.4, 0.3), rage = ending ? 0 : prog(47.0, 47.6);                  // under 30% HP the werewolf rages

    // ================= Red =================
    const rz = kn(t, RED_Z) - kR * 0.5;
    red.root.position.set(ending ? 2.6 : Math.sin(t * 3.2) * 0.25 * stunned, ARENA_TOP + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), running(RUN_R));
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 3.2) * 0.12 * stunned], head: [-0.4 * kR, Math.sin(t * 2.6) * 0.3 * stunned, 0.15 * kR + Math.cos(t * 3.2) * 0.16 * stunned] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 2.55 ? 'angry' : t < 5.7 ? 'determined' : t < 8.8 ? 'surprised' : t < 10.7 ? 'smirk' : t < 11.2 ? 'surprised' : t < 15.0 ? 'angry' : t < 16.1 ? 'surprised' : t < 18.7 ? 'smirk' : t < 21.6 ? 'angry' : t < 23 ? 'smirk' : t < 26.9 ? 'determined' : t < 28 ? 'surprised' : t < 31.7 ? 'smirk' : t < 32.8 ? 'surprised' : t < 35.4 ? 'neutral' : t < 36.9 ? 'scared' : t < 39.55 ? 'smirk' : t < 40 ? 'angry' : t < 43.7 ? 'smirk' : t < 44.6 ? 'surprised' : t < 46.4 ? 'angry' : t < 47.6 ? 'scared' : t < 50 ? 'angry' : t < T.win + 1.4 ? 'happy' : 'surprised', A.isBlinking(t, 2));
    kit.wolf.set(1, t, { rage });
    kit.shield.set(1, { glow: 0.9 * near([T.block], 0.02, 0.5) });
    kit.auraR.update(t, { water: ending ? 0.25 : 0.4 + 0.6 * near(WATERS, 0.5, 0.4) });

    // ================= the viewer (the KO spins the body around its middle) =================
    const HALF = 3.1, FLAT = 0.68;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    const KZ = 7.6;
    if (t >= T.ko && !ending) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.2, cz = KZ + k * 1.6; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const lift = prog(T.chair, 31.0) * (1 - prog(32.2, 32.7, (x) => x * x)); yy += lift * 1.2;
    const bounce = t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05, side = Math.sin(Math.PI * prog(T.dodge - 0.2, T.dodge + 0.7)) * 2.4;
    you.root.position.set(ending ? -4.4 : side, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (ending) pY = P.rubHead;
    const shiver = t > 50.2 && t < T.ko ? 0.045 : 0;
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    if (t > T.petCrit + 0.1 && t < 18.5) pY.hipsY = (pY.hipsY || 0) + Math.abs(Math.sin((t - T.petCrit) * 9)) * 0.45;     // hopping on one leg
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 3.4 ? 'determined' : t < 5.2 ? 'angry' : t < 6.5 ? 'angry' : t < 10.7 ? 'happy' : t < 11.6 ? 'neutral' : t < 13 ? 'scared' : t < 16.4 ? 'angry' : t < 18.7 ? (t > 16.9 ? 'surprised' : 'sad') : t < 22.1 ? 'determined' : t < 23.1 ? 'surprised' : t < 28.4 ? 'angry' : t < 29.4 ? 'scared' : t < 30.3 ? 'thinking' : t < 32.6 ? 'angry' : t < 34.7 ? 'happy' : t < 37.9 ? 'determined' : t < 39.1 ? 'scared' : t < 40.1 ? 'angry' : t < T.reveal - 0.1 ? 'scared' : t < 45 ? 'determined' : t < T.crit - 0.1 ? 'angry' : t < 50.3 ? 'scared' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (t > 32.4 && t < 34.75) { S.faceLight.position.set(-2, ARENA_TOP + 5.2, rz + 3); S.faceLight.intensity = 6; }
    if (t > 36.6 && t < 38.1) { S.faceLight.position.set(-2, ARENA_TOP + 6, rz + 3); S.faceLight.intensity = 9; }
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.elf.set(1, t); kit.banY.set(t > T.chair - 0.35 && t < 33 ? 0 : 1);
    you.tag.visible = standing && !ending && (t < 2.2 || (t > 5.0 && t < 6.4) || (t > 14.8 && t < 16) || (t > 46 && t < 47.7)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.7);
    kit.auraY.update(t, { dark: ending ? 0.2 : !standing ? 0 : 0.45 + 0.55 * near(DARKS, 0.5, 0.5) });

    // ================= chickens: each runs in, jabs, runs home. The first peck is slow on purpose (joke); the last one walks up for the KO =================
    const chick = (kitC, home, tgtZ, list, dir, slow) => {
      let x = home[0], z = home[1], y = 0, run = Math.max(running(RUN_R) * 0.8, 0), peck = 0, flap = 0;
      for (const p of list) {
        const a = p - (p === slow ? 1.7 : 0.5), c = p + (p === slow ? 1.0 : 0.6); if (t < a || t > c) continue;
        const k = t < p - 0.08 ? prog(a, p - 0.08, lin) : 1 - prog(p + 0.2, c, lin); x = A.lerp(home[0], -0.55, k); z = A.lerp(home[1], tgtZ - dir * 1.75, k);
        run = k > 0.02 && k < 0.98 ? 1 : 0; peck = Math.max(0, 1 - Math.abs(t - p) / 0.13); if (p !== slow) { y = Math.sin(Math.PI * A.clamp01((t - p + 0.35) / 0.55)) * 1.5; flap = 1; } else if (t > p - 0.05 && t < p + 0.5) peck = Math.abs(Math.cos((t - p) * 12));
      }
      return { x, y, z, run, peck, flap };
    };
    const cY = chick(kit.chY, [-2.4, (t >= T.ko ? KZ : kn(t, YOU_Z)) + 1.2], rz, PECKS_Y, -1, T.gagPeck);
    const cR = chick(kit.chR, [-2.4, kn(t, RED_Z) - 1.2], kn(t, YOU_Z), PECKS_R, 1, null);
    if (t > 51.9 && !ending) {
      const k = prog(51.9, 53.9, lin); cR.x = A.lerp(-2.4, -0.3, k); cR.z = A.lerp(-6.2, KZ - 2.6, k); cR.run = k < 1 ? 0.75 : 0;
      const j = prog(T.ko - 0.2, T.ko) * (1 - prog(T.ko + 0.35, T.ko + 0.7)); cR.z += j * 0.9; cR.y = Math.sin(Math.PI * Math.min(1, prog(T.ko - 0.25, T.ko + 0.3, lin))) * 1.2; cR.peck = Math.max(0, 1 - Math.abs(t - T.ko) / 0.16) + 0.3 * win(53.95, T.ko - 0.2); cR.flap = j;
      if (t > T.win) { cR.x = -2.6; cR.z = rz + 1.7; cR.flap = 0.8 * Math.abs(Math.sin((t - T.win) * 4)); cR.y = Math.abs(Math.sin((t - T.win) * 5)) * 0.5; cR.run = 0; cR.peck = 0; }
    }
    if (ending) { Object.assign(cR, { x: 1.7, y: 0, z: 5.0, run: 0, peck: 0, flap: 0.15 }); Object.assign(cY, { x: -3.0, y: 0, z: 5.0, run: 0, peck: 0, flap: 0 }); }
    kit.chR.group.position.set(cR.x, ARENA_TOP + cR.y, cR.z); kit.chR.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.6 : 0, 0); kit.chR.set(1, t, cR);
    kit.chY.group.position.set(cY.x, ARENA_TOP + cY.y, cY.z); kit.chY.group.rotation.set(0, Math.PI, 0); kit.chY.set(1, t + 0.4, cY);

    // ================= streams (darkness / water), drained life =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(you.root.position.x, you.root.position.y + (standing ? 3.4 : 1.6), t >= T.ko ? KZ : yz - 0.5);
    const DRK = [0xf0d8ff, 0x9a3cff, 0x4a10c0], WAT = [0xf0fcff, 0x5ad0ff, 0x1a6aff];
    const streams = [...DARKS.map((x) => [x - 0.2, x + (x === T.block ? 0.35 : 0.5), hY, x === T.block ? new V3(0.2, ARENA_TOP + 3.9, rz + 2.2) : chR, DRK, 1.35]), ...WATERS.map((x) => [x - 0.18, x + (x === T.crit ? 0.7 : 0.3), hR, chY, WAT, x === T.crit ? 1.9 : 1.1])];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.2 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const dk = cols === DRK ? 1.6 : 1, wob = Math.sin(t * 20 + p1 * 30 + u * 9 * (dk - 1)) * 0.28 * (0.4 + u) * sc * dk; col.set(cols[p2 < 0.2 ? 0 : p2 < 0.7 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + wob, A.lerp(from.y, to.y, u) + Math.sin(Math.PI * u) * 0.6 + Math.cos(t * 17 + p2 * 30 + u * 9 * (dk - 1)) * 0.28 * (0.4 + u) * sc * dk, A.lerp(from.z, to.z, u), (0.42 + p1 * 0.5) * sc * (0.6 + u * 0.6), sc > 1.5 ? 0.42 : cols === DRK ? 0.4 : 0.62, col);
    }
    fx.stream.commit();
    const dk = Math.max(win(6.5, 8.6, 0.3), win(15.2, 15.9), win(27.1, 27.8), win(35.65, 36.3), win(46.65, 47.3));
    for (let i = 0; i < fx.drain.count; i++) {
      if (dk < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xf0c8ff : p2 < 0.75 ? 0xb04aff : 0xff4a8a);
      fx.drain.set(i, sw, A.lerp(chR.y, chY.y + 0.2, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chR.z, chY.z, u), 0.3 + p1 * 0.3, dk * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit (and on the shield when it blocks)
    const hits = EVENTS.filter(([, , amt]) => amt < 0).concat([[T.block, 'block', -26, 'dark']]).filter(([te]) => te <= t).sort((a, b) => a[0] - b[0]);
    const ev = hits.pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ult' || ev[1] === 'block') ? 1.8 : ev && ev[2] > -5 ? 0.6 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'you' ? chY : ev[1] === 'block' ? new V3(0, ARENA_TOP + 3.9, rz + 2) : chR, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(ev[0] === T.crit ? 0x7ad8ff : HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the chair: pops in overhead, flies, bounces off Red's head =================
    const top = new V3(0, you.root.position.y + 7.5, you.root.position.z - 0.3), headR = new V3(0, ARENA_TOP + 5.9, rz + 0.9), ck = prog(T.chair, T.chair + 0.35, A.ease.back);
    S.chair.visible = t > T.chair && t < 33.6;
    if (S.chair.visible) {
      S.chair.scale.setScalar(Math.max(1e-3, ck * 1.25));
      if (t < T.throwC) { S.chair.position.copy(top); S.chair.rotation.set(0.15, 0.4 + Math.sin(t * 5) * 0.1, 0.05); }
      else if (t < T.chairHit) { const k = prog(T.throwC, T.chairHit, lin); S.chair.position.lerpVectors(top, new V3(0, ARENA_TOP + 5.9, -5.0), k); S.chair.position.y += Math.sin(Math.PI * k) * 1.2; S.chair.rotation.set(-k * 9, 0.4, k * 2); }
      else { const b = t - T.chairHit, y = Math.max(0.9, 5.9 + 5 * b - 9.8 * b * b); S.chair.position.set(-b * 2.4, ARENA_TOP + y, -5.0 + b * 1.6); S.chair.rotation.set(-9 - Math.min(b, 1.1) * 7, 0.4 + b, 2 + Math.min(b, 1.1) * 3); S.chair.scale.setScalar(1.25 * (1 - prog(33.2, 33.6))); }
    }

    // ================= the meteor: glows in the sky from the call, then falls on the viewer =================
    const M0 = new V3(10, 46, -46), M1 = new V3(1.5, 27, -21), M2 = new V3(0, ARENA_TOP + 1.5, 4.5), ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.meteor.visible = t > T.call && t < T.boom + 0.05;
    const mp = t < T.fall ? new V3().lerpVectors(M0, M1, prog(T.call, T.fall, lin)) : new V3().lerpVectors(M1, M2, prog(T.fall, T.boom, (x) => Math.pow(x, 1.6)));
    S.meteor.position.copy(mp); S.meteor.rock.rotation.set(t * 2.2, t * 1.7, 0); S.meteor.scale.setScalar(prog(T.call, T.call + 0.6) + 1e-3);
    S.metLight.position.copy(boom ? M2.clone().setY(4) : mp); S.metLight.intensity = S.meteor.visible ? 40 + 90 * prog(T.fall, T.boom, lin) : boom ? 160 * Math.exp(-ba * 4) : 0;
    const dir = (t < T.fall ? M0.clone().sub(M1) : M1.clone().sub(M2)).normalize();
    for (let i = 0; i < fx.trail.count; i++) {
      if (!S.meteor.visible) { fx.trail.hide(i); continue; }
      const [p0, p1, p2] = ph.trail[i], u = (t * 1.8 + p0) % 1, a = p1 * 6.28, rr = 1.9 * (1 - u * 0.7) * Math.sqrt(p2);
      col.set(u < 0.25 ? 0xfff0b0 : u < 0.6 ? 0xff9a2a : 0xff3a10); fx.trail.set(i, mp.x + dir.x * u * 13 + Math.cos(a) * rr, mp.y + dir.y * u * 13 + Math.sin(a) * rr, mp.z + dir.z * u * 13 + Math.sin(a) * rr * 0.6, 2.0 * (1 - u * 0.7), 0.55 * (1 - u), col);
    }
    fx.trail.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 2, 4.5); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, 4.5); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, 4.5 + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    // smoke hides the viewer, then parts for the reveal
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.8));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 42.2, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.8, 0.66, 0.58); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, 4.5 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    const dusts = [[T.chairHit + 0.2, 0, -7], [T.crit + 0.3, 0, 7], [T.koFall, 0, 8.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, stars (stunned Red, then the KO) =================
    const BC = { weapon: [0x6a4e10, 0.45], shield: [0x5a6a8a, 0.6], dark: [0x7a2ad0, 0.75], water: [0x2a80c0, 0.7], pet: [0x7a5020, 0.45], crit: [0xffb040, 1.0], ult: [0xff8a3a, 1.2] };
    const all = EVENTS.filter((e) => e[2] < 0).concat([[T.block, 'red', -1, 'dark'], [T.win, 'red', -1, 'crit']]).filter(([b]) => b <= t).sort((a, b) => a[0] - b[0]), lastOf = (w) => all.filter((e) => e[1] === w).pop();
    for (const [w, bst, z] of [['red', kit.burstA, rz], ['you', kit.burstB, t >= T.ko ? KZ : yz]]) { const e = lastOf(w), c = e && BC[e[3]]; bst.update(t, e && !ending ? e[0] : null, new V3(0, ARENA_TOP, z), c ? c[0] : 0xffffff, e && e[0] === T.boom ? 2.2 : c ? c[1] : 1); }
    const sk = ending ? 0 : Math.max(stunned, prog(T.koFall, T.koFall + 0.3)), onRed = t < 40;
    S.stars.forEach((s, i) => { const a = t * 3.4 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(red.root.position.x * (onRed ? 1 : 0) + Math.cos(a) * 1.3, ARENA_TOP + (onRed ? 7.6 : 2.3) + Math.sin(a * 2) * 0.15, (onRed ? rz : yz + 5.4) + Math.sin(a) * 1.3); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), C = (pos, look, fov) => ({ pos, look, fov });
    const SHOTS = [
      [0, 2.2, C([-5.0, 8.6, 20.5], [0.5, 3, 0], 50), C([-11.8, 4.0, 5.6], [0, 3.4, 0], 55), inOut],
      [2.2, 4.75, C([-13, 3.0, 1.2], [0, 3.7, 0], 57), C([-12, 3.4, -0.6], [0, 3.7, 0], 56)],
      [4.75, 6.45, C([-6.4, 8.0, 18.6], [0, 3, -0.5], 47), C([-6.0, 6.6, 16.4], [0, 3, -1.5], 45)],
      [6.45, 8.8, C([-5.0, 4.6, -4.2], [0, 3.9, 6], 46), C([-3.8, 4.4, -2.8], [0, 4.2, 6], 42)],
      [8.8, 11.3, C([-10.8, 2.6, -0.6], [0, 3.2, -3.9], 57), C([-9.6, 2.6, -1.8], [0, 3.3, -4.9], 54)],
      [11.3, 13.15, C([-6.6, 8.2, -13.2], [0.2, 3.0, 3], 46), C([-7.4, 5.4, -8.2], [0, 3.0, 4.4], 46)],
      [13.15, 14.6, C([-13, 2.2, -1.2], [0, 3.7, 0], 56), C([-12, 2.6, 0.8], [0, 3.7, 0], 55)],
      [14.6, 16.15, C([-6.4, 7.6, 18], [0, 3, -1], 46), C([-7.2, 5.6, 14.5], [0, 3, -2.4], 45)],
      [16.15, 18.9, C([-9.6, 3.4, -2.6], [0, 3.1, 4.2], 52), C([-10.4, 3.4, -0.4], [0, 4.2, 5.4], 56), A.ease.out],
      [18.9, 20.3, C([-12.4, 3.4, 2.4], [0, 3.7, 0], 56), C([-13, 2.6, 0], [0, 3.7, 0], 56)],
      [20.3, 22.95, C([-8.4, 6.2, 14], [0, 3.4, -2], 48), C([-7.2, 3.6, 1.6], [0, 3.5, -5.6], 47), inOut],
      [22.95, 23.72, C([-9.5, 3.0, -2.2], [0, 3.3, -5.4], 54), C([-8.6, 2.8, -2.6], [0, 3.3, -5.6], 53)],
      [23.72, 25.0, C([-7.4, 5.8, -9], [0, 3.1, 4], 47), C([-8.0, 4.2, -5.4], [0, 3.1, 5], 47)],
      [25.0, 26.35, C([-13, 2.4, 1.6], [0, 3.7, 0], 56), C([-12, 3.0, -1.2], [0, 3.7, 0], 55)],
      [26.35, 28.1, C([-6.6, 7.6, 17.6], [0, 3, -1], 46), C([-7.4, 5.0, 13.6], [0, 3, -2.6], 45)],
      [28.1, 29.8, C([-9.8, 3.8, -4.0], [0, 3.2, 4.0], 52), C([-10.2, 3.6, -2.4], [0.8, 4.9, 5.4], 60)],
      [29.8, 31.8, C([-5.2, 3.0, -3.4], [0, 5.0, 5.4], 52), C([-6.4, 1.6, -4.4], [0, 6.2, 5.4], 57)],
      [31.8, 32.55, C([-10.5, 4.6, 4.5], [0, 4.8, -1.5], 58), C([-9, 4.2, 0], [0, 4.6, -5.2], 54), A.ease.out],
      [32.55, 34.75, C([-5.2, 4.2, -0.4], [0, 4.7, -7], 47), C([-4.0, 4.6, -1.2], [0, 5.0, -7], 44)],
      [34.75, 36.65, C([-6.4, 7.0, 17], [0, 3, -1.5], 46), C([-7.4, 4.6, 12], [0, 3, -3.4], 45)],
      [36.65, 38.15, C([-3.6, 3.2, 0.4], [0, 5.2, -6], 46), C([-3.0, 1.8, -0.6], [0, 6.4, -6], 52)],
      [38.15, 39.15, C([-6.8, 2.2, 13], [1.5, 11, -10], 62), C([-6.2, 2.0, 12.4], [2, 12.5, -10], 60)],
      [39.15, 40.0, C([-12.5, 3.0, -1], [0, 3.8, -3.6], 57), C([-12, 3.2, 0.4], [0, 4.0, -2.6], 57)],
      [40.0, 41.05, C([-7.5, 2.4, 14.8], [0.8, 11, -8], 64), C([-8.0, 3.0, 15], [0, 4.6, 2.5], 60), (x) => x * x],
      [41.05, 42.85, C([-10.2, 4.4, -8.5], [0, 4.6, 4], 62), C([-8.4, 5.4, -8.2], [0, 3.4, 4], 54), A.ease.out],
      [42.85, 44.5, C([-4.4, 3.2, -5.4], [0, 3.8, 4.5], 48), C([-3.2, 3.8, -3.4], [0, 4.3, 4.5], 44)],
      [44.5, 45.42, C([-13, 2.6, 2.2], [0, 3.7, 2.4], 57), C([-12.2, 2.8, 1.0], [0, 3.6, 2.0], 57)],
      [45.42, 47.7, C([-6.4, 7.4, 18], [0, 3, -0.5], 46), C([-7.4, 5.2, 14.4], [0, 3, -2], 45)],
      [47.7, 49.95, C([-7.0, 5.6, -11.4], [0, 3.6, 2], 48), C([-8.6, 3.2, -2.2], [0, 3.0, 6.6], 50), inOut],
      [49.95, 51.95, C([-6.0, 3.2, -0.6], [0, 3.6, 7.4], 50), C([-4.6, 3.6, 0.2], [0, 4.2, 7.4], 46)],
      [51.95, 53.9, C([-7.5, 1.7, -1.6], [-1.2, 1.7, -3.6], 50), C([-7.5, 2.0, 3.4], [-0.4, 2.2, 5.4], 52), lin],
      [53.9, 55.5, C([-9.6, 2.2, 3.2], [0, 2.4, 6.4], 50), C([-9.8, 3.0, 4.6], [0, 2.4, 7.8], 54), A.ease.out],
      [55.5, T.end, C([-6.6, 2.0, 5.2], [-0.4, 4.4, -5], 50), C([-5.4, 2.6, 3.6], [-1.2, 3.8, -4.6], 47)],
    ];
    let cam;
    if (ending) cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    else { const [t0, t1, a, b, e = lin] = SHOTS.find((s) => t < s[1]), k = prog(t0, t1, e); cam = { pos: c3(a.pos, b.pos, k), look: c3(a.look, b.look, k), fov: A.lerp(a.fov, b.fov, k) }; }
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && te !== T.boom ? shakeAt(te, 0.04 + Math.min(0.2, -amt * 0.01), 0.4) : 0), 0) + shakeAt(T.block, 0.2) + shakeAt(T.boom, 0.7, 1.1) + shakeAt(T.koFall, 0.2) + win(T.fall, T.boom, 0.4) * 0.08;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: 0, used: t > T.call }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwC }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'heal' ? 0.9 : n.kind === 'ult' || n.kind === 'crit' ? 1.6 : 1.0;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : (t >= T.ko ? KZ : yz)).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? 230 : 70;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1340, Math.max(480, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130 - (n.t === T.ko ? 330 : 0);
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    H.flash.set({ opacity: Math.max(0, ...[[T.petCrit, 0.35, 0.14], [T.block, 0.3, 0.14], [T.chairHit, 0.5, 0.15], [T.boom, 0.9, 0.35], [T.crit, 0.45, 0.16], [T.ko, 0.6, 0.16]].map(([a, o, d]) => (t >= a ? o * (1 - (t - a) / d) : 0))) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    H.crits.forEach(({ t: tc, item }, i) => pop(item, tc, tc + (i === 1 ? 0.75 : i ? 0.95 : 0.4), { rot: -0.06 }));
    pop(H.blockT, T.block + 0.05, 23.0, { rot: 0.05 }); pop(H.dodgeT, T.dodge, 29.65, { rot: -0.06 }); pop(H.chairT, T.chair + 0.15, 31.7, { rot: 0.04 }); pop(H.stunT, T.stun, 34.5, { rot: -0.05 }); pop(H.metT, T.call + 0.1, 39.0, { rot: 0.03 });
    pop(H.two, T.two, 51.85); H.two.set({ scale: H.two.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 55.4, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.mvp, T.chick, T.end - 0.3);
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
