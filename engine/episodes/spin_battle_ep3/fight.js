// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit and heal below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 6de28c0e...), only timed here.
// Red (z < 0, left on screen): robot + earth + bat + chicken + power bomb.  Viewer "สแตมป์" (z > 0, right): vampire + ice + sword + eagle + spin kick.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 59.4;
export const T = {
  crit1: 16.6, lead: 26.2, charge: 27.3, throwB: 29.05, boom: 29.5, kick0: 32.4, kick: 32.95, crit3: 35.4, crit4: 36.8,
  seven: 40.65, crit5: 42.4, reveal: 43.4, eight: 44.45, ko: 46.75, koFall: 47.55, win: 48.2, card: 49.4, gap: 51.0, end: 52.1, you: 55.05, follow: 56.4, make: 57.5,
};
const MAX = { red: 250, you: 230 };
const ROUND_AT = [0.2, 7.2, 12.9, 14.5, 19.0, 20.0, 21.1, 21.8, 22.95, 23.65, 24.95, 31.5, 34.85, 36.3, 41.15];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [1.65, 'red', -7, 'weapon'], [3.2, 'you', 1, 'heal'], [6.3, 'you', -11, 'weapon'],
  [8.0, 'red', -12, 'ice'], [8.2, 'you', 2, 'heal'], [8.7, 'red', -5, 'pet'], [8.85, 'you', 1, 'heal'], [9.6, 'you', -13, 'rock'], [11.95, 'you', -6, 'pet'],
  [13.4, 'red', -11, 'weapon'], [13.55, 'you', 2, 'heal'], [13.9, 'you', -11, 'weapon'],
  [15.0, 'red', -11, 'ice'], [15.15, 'you', 2, 'heal'], [16.6, 'red', -16, 'crit'], [16.85, 'you', 3, 'heal'], [18.2, 'you', -16, 'rock'], [18.7, 'you', -6, 'pet'],
  [19.3, 'red', -9, 'weapon'], [19.42, 'you', 2, 'heal'], [19.7, 'you', -12, 'weapon'],
  [20.15, 'red', -12, 'ice'], [20.25, 'you', 2, 'heal'], [20.4, 'red', -7, 'pet'], [20.5, 'you', 1, 'heal'], [20.7, 'you', -14, 'rock'], [20.95, 'you', -6, 'pet'],
  [21.3, 'red', -9, 'weapon'], [21.4, 'you', 2, 'heal'], [21.6, 'you', -11, 'weapon'],
  [22.0, 'red', -13, 'ice'], [22.1, 'you', 3, 'heal'], [22.25, 'red', -7, 'pet'], [22.35, 'you', 1, 'heal'], [22.55, 'you', -16, 'rock'], [22.8, 'you', -6, 'pet'],
  [23.15, 'red', -11, 'weapon'], [23.25, 'you', 2, 'heal'], [23.45, 'you', -12, 'weapon'],
  [23.85, 'red', -13, 'ice'], [23.95, 'you', 3, 'heal'], [24.1, 'red', -4, 'pet'], [24.2, 'you', 1, 'heal'], [24.4, 'you', -15, 'rock'], [24.65, 'you', -6, 'pet'],
  [25.7, 'red', -10, 'weapon'], [25.95, 'you', 2, 'heal'], [29.5, 'you', -53, 'ult'],
  [32.95, 'red', -28, 'crit'], [33.2, 'you', 6, 'heal'], [34.0, 'you', -13, 'rock'], [34.5, 'you', -7, 'pet'],
  [35.4, 'red', -16, 'crit'], [35.6, 'you', 3, 'heal'], [36.05, 'you', -12, 'weapon'],
  [36.8, 'red', -19, 'crit'], [37.0, 'you', 4, 'heal'], [37.4, 'red', -6, 'pet'], [37.55, 'you', 1, 'heal'], [37.95, 'you', -13, 'rock'], [38.4, 'you', -7, 'pet'],
  [42.4, 'red', -16, 'crit'], [42.7, 'you', 3, 'heal'], [46.75, 'you', -13, 'ko'],
];
const at = (who, kinds, not = []) => EVENTS.filter(([t, w, a, k]) => w === who && kinds.includes(k) && !not.includes(t)).map(([t]) => t);
const SWORD = [...at('red', ['weapon']), 35.4, 42.4].sort((a, b) => a - b), BAT = at('you', ['weapon']);
const ICE = [...at('red', ['ice']), 36.8].sort((a, b) => a - b), ROCK = at('you', ['rock']);
const DIVE = [...at('red', ['pet']), 16.6].sort((a, b) => a - b), PECK = at('you', ['pet']);
const FAST = (t) => t > 19 && t < 24.9;                                                    // rounds 5-10: quick cuts

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const NEAR = 2.3, C = 0.01;
const BOTH = [[0, 9], [0.3, 9], [1.4, NEAR], [6.9, NEAR], [7.3, 6], [12.9, 6], [13.25, NEAR], [14.2, NEAR], [14.5, 6]];
const CUTS = [[19 - C, 6], [19, NEAR], [20 - C, NEAR], [20, 6], [21.1 - C, 6], [21.1, NEAR], [21.8 - C, NEAR], [21.8, 6], [22.95 - C, 6], [22.95, NEAR], [23.65 - C, NEAR], [23.65, 6], [24.95, 6], [25.55, NEAR], [26.6, NEAR], [27.0, 6]];
const CUT2 = [[34.85 - C, 6], [34.85, NEAR], [36.3 - C, NEAR], [36.3, 6]];
const YOU_Z = [...BOTH, ...CUTS, [32.0, 6], [32.4, 2.0], [T.kick, -3.2], [33.15, -3.2], [33.6, 5], [34.7, 5], ...CUT2, [38.5, 6], [38.9, 4.4], [41.3, 4.4], [42.35, -0.2]];
const RED_Z = [...BOTH, [16.6, 6], [17.2, 8.4], [17.6, 8.4], [17.95, 6.8], ...CUTS, [T.kick, 6], [33.35, 8.4], [33.6, 8.4], [33.9, 6.6], ...CUT2, [36.8, 6], [37.2, 7.2], [38.5, 7.2], [40.9, 6], [42.4, 4.4], [42.8, 6.6], [46.1, 6.6], [46.7, 4.3]].map(([t, v]) => [t, -v]);
const RUN_Y = [[0.3, 1.4], [12.9, 13.25], [24.97, 25.5], [32.0, 32.4], [41.35, 42.2]], RUN_R = [[0.3, 1.4], [12.9, 13.25], [24.97, 25.5], [46.1, 46.6]];
const HOPS = [[6.9, 7.3, 1.4], [14.2, 14.5, 1.0], [26.6, 27.0, 1.2]], HOPS_Y = [...HOPS, [T.kick0, 33.1, 2.0], [33.15, 33.6, 1.2]];

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  ready: { torso: [0.08, -0.25, 0], head: [-0.05, 0.2, 0], shoulderR: [-0.75, 0, -0.35], elbowR: [-0.75, 0, 0], shoulderL: [-0.8, 0, 0.3], elbowL: [-1.4, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.14 },
  wind: { shoulderR: [-2.7, 0, -0.4], elbowR: [-0.45, 0, 0], torso: [-0.12, -0.35, 0], shoulderL: [-0.5, 0, 0.3], elbowL: [-0.6, 0, 0], hipR: [0.3, 0, -0.05] },
  strike: { shoulderR: [-0.85, 0, 0.25], elbowR: [-0.05, 0, 0], torso: [0.35, 0.4, 0], head: [-0.2, -0.2, 0], shoulderL: [0.4, 0, 0.35], ...legsWide },
  batW: { shoulderR: [-1.5, 0, -1.5], elbowR: [-0.6, 0, 0], shoulderL: [-1.3, -0.6, 0], elbowL: [-0.6, 0, 0], torso: [0, -0.95, 0], head: [0, 0.8, 0], ...legsWide },
  batS: { shoulderR: [-1.45, 0, 0.35], elbowR: [-0.05, 0, 0], shoulderL: [-0.9, 0, 0.5], elbowL: [-0.6, 0, 0], torso: [0.15, 0.85, 0], head: [0, -0.6, 0], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.2], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [0.2, 0, -0.35], ...legsWide },
  lift: { shoulderL: [-2.9, 0, 0.15], shoulderR: [-2.4, 0, -0.5], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], torso: [-0.2, 0, 0], head: [-0.15, 0, 0], ...legsWide },
  hurlL: { shoulderL: [-1.1, 0, -0.1], shoulderR: [-0.2, 0, -0.4], torso: [0.45, 0.3, 0], head: [-0.35, 0, 0], ...legsWide },
  drain: { shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] },
  lookPet: { head: [0.5, 0.25, 0], torso: [0.12, 0, 0], shoulderL: [-0.4, 0, 0.5], elbowL: [-1.0, 0, 0], shoulderR: [-0.3, 0, -0.4], elbowR: [-0.5, 0, 0] },
  hopLeg: { hipL: [-1.4, 0, 0.1], kneeL: [1.5, 0, 0], shoulderL: [-1.0, -0.2, 0.1], elbowL: [-0.6, 0, 0], shoulderR: [-0.9, 0, -0.5], elbowR: [-0.5, 0, 0], torso: [0.2, 0, 0], head: [0.25, 0, 0] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  guard: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  spinKick: { hipR: [-1.7, 0, -0.15], kneeR: [0, 0, 0], hipL: [0.15, 0, 0.05], kneeL: [0.4, 0, 0], torso: [-0.35, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.4, 0, 1.2], shoulderR: [-0.4, 0, -1.2], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] },
  kneel: { torso: [0.4, 0, 0], head: [0.15, 0, 0], hipL: [-1.5, 0, 0.1], kneeL: [1.5, 0, 0], hipR: [0.05, 0, -0.08], kneeR: [1.55, 0, 0], shoulderR: [-0.55, 0, -0.1], elbowR: [-0.35, 0, 0], shoulderL: [-0.9, -0.4, 0.1], elbowL: [-1.2, 0, 0], hipsY: -1.15 },
  drag: { shoulderR: [0.75, 0, -0.45], elbowR: [-0.1, 0, 0], torso: [0.35, -0.2, 0], head: [-0.25, 0, 0], shoulderL: [-0.8, 0, 0.3], elbowL: [-1.2, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  hitFly: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.6], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  shoulderBat: { shoulderR: [-0.9, 0, -0.35], elbowR: [-1.9, 0, 0], shoulderL: [-0.2, 0, 0.35], elbowL: [-0.9, 0, 0], torso: [0, -0.1, 0], head: [-0.08, 0.1, 0] },
  wobble: { torso: [0.35, 0, 0.12], head: [0.3, 0, -0.15], shoulderL: [-0.3, 0, 0.3], shoulderR: [-0.1, 0, -0.25], elbowL: [-0.5, 0, 0], elbowR: [-0.3, 0, 0], hipL: [-0.3, 0, 0.12], kneeL: [0.6, 0, 0], hipR: [0.1, 0, -0.12], kneeR: [0.4, 0, 0], hipsY: -0.25 },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
// attack moves: each one is [seconds from the hit, pose]; `f` squeezes them for the quick rounds
const MOVE = { sword: [[-0.34, 0], [-0.1, P.wind], [0, P.strike], [0.2, P.strike], [0.45, 0]], bat: [[-0.42, 0], [-0.13, P.batW], [0, P.batS], [0.2, P.batS], [0.45, 0]], ice: [[-0.5, 0], [-0.3, P.castW], [-0.18, P.cast], [0.3, P.cast], [0.55, 0]], rock: [[-0.75, 0], [-0.45, P.lift], [-0.36, P.lift], [-0.22, P.hurlL], [0.05, P.hurlL], [0.35, 0]] };
function track(moves, extra) {                                                              // merge attack moves with hand-placed keys (hand-placed keys win inside their range)
  const inside = (t) => extra.some((e) => t > e[0][0] - 0.02 && t < e[e.length - 1][0] + 0.02), keys = [[0, P.ready]];
  for (const [kind, times] of moves) for (const h of times) { const f = FAST(h) ? 0.42 : 1; for (const [d, p] of MOVE[kind]) if (!inside(h + d * f)) keys.push([h + d * f, p || P.ready]); }
  for (const e of extra) keys.push(...e);
  return keys.sort((a, b) => a[0] - b[0]).filter((k, i, a) => !i || k[0] > a[i - 1][0] + 1e-3);
}
const TY = track([['sword', SWORD], ['ice', ICE]], [
  [[2.45, P.ready], [2.9, P.drain], [4.5, P.drain], [4.9, P.ready]], [[10.3, P.ready], [10.7, P.lookPet], [11.9, P.lookPet], [12.05, P.hopLeg], [12.6, P.hopLeg], [12.85, P.ready]], [[15.6, P.ready], [15.8, P.point], [16.7, P.point], [17.0, 'victory'], [17.7, 'victory'], [17.95, P.ready]],
  [[26.0, P.strike], [26.2, 'victory'], [26.65, P.ready], [27.6, 'alert'], [28.6, 'alert'], [29.2, P.guard], [T.boom, P.guard], [T.boom + 0.1, P.blown], [30.2, P.lying], [30.9, P.lying], [31.4, 'crouch'], [31.95, P.ready], [T.kick0, P.ready], [T.kick0 + 0.12, P.spinKick], [33.1, P.spinKick], [33.4, P.ready]],
  [[38.45, P.ready], [38.8, P.kneel], [41.1, P.kneel], [41.4, P.drag], [42.05, P.drag], [42.25, P.wind], [T.crit5, P.strike], [43.0, P.strike], [44.0, P.ready], [44.45, 'shocked'], [46.6, 'shocked'], [T.ko, P.guard], [T.ko + 0.12, P.hitFly], [T.koFall, P.lying], [61, P.lying]]]);
const TR = track([['bat', BAT], ['rock', ROCK]], [
  [[16.55, P.ready], [16.7, P.blown], [17.35, P.blown], [17.6, P.ready]], [[T.charge, P.ready], [27.8, P.charge], [28.95, P.charge], [29.15, P.hurl], [29.7, P.hurl], [30.2, 'armsCrossed'], [31.9, 'armsCrossed'], [32.3, 'alert'], [T.kick, P.guard], [33.05, P.blown], [33.45, P.blown], [33.5, P.ready]],
  [[36.78, P.ready], [36.9, P.blown], [37.15, P.ready]], [[38.6, P.shoulderBat], [41.4, P.shoulderBat], [41.9, 'alert'], [T.crit5, P.guard], [42.55, P.blown], [43.1, P.wobble], [44.9, P.wobble], [45.4, P.batW], [46.62, P.batW], [T.ko, P.batS], [47.3, P.batS], [T.win - 0.1, P.shoulderBat], [T.win + 0.2, 'victory'], [49.3, 'victory'], [49.8, P.wobble], [61, P.wobble]]]);

const HITCOL = { weapon: 0xffe14a, pet: 0xffffff, ice: 0x9ae4ff, rock: 0xc98a4a, crit: 0xffe14a, ult: 0xff8a2a, ko: 0xffb060 };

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

    const red = createRival(); scene.add(red.root);
    const you = createViewer({ name: '@สแตมป์' }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      robot: F.robotKit(red), bat: F.batKit(red, 'R'), hen: F.chickenKit(red, { size: 0.95 }), auraR: F.createAura(scene, red, { seed: 8 }),
      vamp: F.vampireKit(you), sword: F.swordKit(you, 'R'), eagle: F.eagleKit(you, { size: 1.35 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.hen.group); scene.attach(kit.eagle.group);                                    // pets move around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 300), drain: F.createParticles(scene, 130, { soft: true }), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 220, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), pull: F.createParticles(scene, 150), arc: F.createParticles(scene, 160) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    // ice: flying shards, then a crystal cluster that pops up on whoever was hit
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfefff, roughness: 0.15, metalness: 0.1, emissive: 0x4ab8ff, emissiveIntensity: 0.55, flatShading: true, transparent: true, opacity: 0.88 });
    const shards = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.0, 5), iceMat); m.rotation.x = -Math.PI / 2; m.castShadow = true; scene.add(m); return { m, p: [(r() - 0.5) * 1.5, (r() - 0.5) * 1.9, r()] }; });
    const crystals = new THREE.Group(); scene.add(crystals);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28, h = 1.1 + r() * 1.5, c = new THREE.Mesh(new THREE.ConeGeometry(0.3 + r() * 0.15, h, 5), iceMat); c.position.set(Math.cos(a) * 1.35, h / 2 - 0.1, Math.sin(a) * 1.35); c.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); c.castShadow = true; crystals.add(c); }
    // earth: the thrown boulder + the pieces it breaks into
    const rock = F.boulder(0.85); scene.add(rock);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.95, flatShading: true });
    const chips = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + r() * 0.2, 0), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 9, 2 + r() * 5, (r() - 0.65) * 7] }; });
    const debris = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, 6); crack.renderOrder = 2; scene.add(crack);
    // the earth bomb and its explosion shell
    const bomb = new THREE.Group(); const bombCore = F.boulder(0.6, { glow: 1.3 }); bomb.add(bombCore, F.glowSprite(0xff7a1a, 3.0)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0xff9a3a, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a2a).multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
    // slash trails: a glowing crescent at each weapon hit
    const slashGeo = new THREE.RingGeometry(1.7, 2.35, 40, 1, 0, 2.2), mkSlash = (c) => { const m = new THREE.Mesh(slashGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.order = 'YXZ'; scene.add(m); return m; };
    const slashY = mkSlash(0x9ae4ff), slashR = mkSlash(0xffc070);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🤖', '🪨', '🏏', '🐔', '💣'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'สแตมป์', color: '#22d3ff', icons: ['🧛', '❄️', '🗡️', '🦅', '🦶'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { weapon: ['#ffffff', 120], ice: ['#a8ecff', 126], rock: ['#ffc58a', 126], pet: ['#fff0c0', 104], crit: ['#ffe14a', 160], ult: ['#ff9a4a', 210], ko: ['#ff6a4a', 190], heal: ['#ff9aa6', 64] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => {
      const [color, size] = style[kind];
      return { t, who, kind, i, item: hud.add(textCanvas(kind === 'heal' ? `🩸+${amt}` : `${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const critO = { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 };
    const crits = [[T.crit1, 17.8], [30.3, 31.3], [T.kick + 0.05, 33.8], [T.crit3, 36.0], [T.crit4, 37.7], [T.crit5, 43.2]].map(([a, b], i) => ({ a, b, i, item: big('คริติคอล!', critO) }));
    const drainT = big('🩸 ดูดเลือด 20%', { size: 104, color: '#ff9aa6', stroke: '#2a0408', strokeWidth: 18, y: 470 });
    const henT = big('🐔 จิก!', { size: 150, color: '#ffffff', stroke: '#5a2a00', strokeWidth: 22, y: 470 });
    const leadT = big('สแตมป์นำ!', { size: 150, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 22, y: 470 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#ffc07a', stroke: '#3a1400', strokeWidth: 22, y: 470 });
    const kickT = big('🦶 เตะหมุน!', { size: 140, color: '#8fe8ff', stroke: '#04141c', strokeWidth: 22, y: 640 });
    const seven = big('HP 7', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const eight = big('HP 8', { size: 210, color: '#ffb04a', stroke: '#2a0a04', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const card = big('สู้กัน 15 รอบ', { size: 92, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 28, radius: 34, y: 520 });
    const gap = big('ห่างแค่ 8 แต้ม!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 360 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, shards, crystals, rock, chips, debris, crack, bomb, bombCore, bombLight, shell, wave, slashY, slashR, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crits, drainT, henT, leadT, ultT, kickT, seven, eight, ko, winT, card, gap, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const last = (list, lead = 0) => { let r = null; for (const h of list) if (t >= h - lead) r = h; return r; };
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? (kind === 'crit' || kind === 'ult' || kind === 'ko' ? 0.5 : kind === 'pet' ? 0.55 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = Math.min(1.2, kick('red')), kY = Math.min(1.2, kick('you'));

    // ================= Red =================
    const rz = kn(t, RED_Z) - kR * 0.5, speedR = running(RUN_R);
    const upR = prog(27.5, 28.6) * (1 - prog(29.3, 29.8, (x) => x * x));                                 // lifts off while charging the bomb
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + hopY(HOPS) + upR * (2.2 + Math.sin(t * 5) * 0.12), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.5 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: true, speed: 2.1 }), speedR * (t > 46 ? 0 : 1));
    if (t > 46.1 && t < 46.65) { const w = A.walk(t, { run: true, speed: 2.1 }); for (const k of ['hipL', 'hipR', 'kneeL', 'kneeR']) pR[k] = w[k]; }
    const daze = t > 43 && t < 45.2 ? 1 : 0;
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7 + daze)), { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 3) * 0.08 * daze], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 1.6 ? 'angry' : t < 3 ? 'surprised' : t < 7.3 ? 'angry' : t < 8.9 ? 'surprised' : t < 12.7 ? 'happy' : t < 16.5 ? 'angry' : t < 17.8 ? 'scared' : t < 25.7 ? 'angry' : t < 27.2 ? 'surprised' : t < 31.9 ? 'smirk' : t < 33.7 ? 'scared' : t < 38.5 ? 'angry' : t < 41.8 ? 'smirk' : t < 43.3 ? 'scared' : t < 45 ? 'sad' : t < T.win ? 'angry' : t < 49.6 ? 'happy' : 'surprised', A.isBlinking(t, 2));
    kit.robot.set(1, t); kit.bat.set(t > 27.4 && t < 30.1 ? 0 : 1);
    kit.auraR.update(t, { earth: ending ? 0.25 : 0.45 + 0.55 * Math.max(win(27.4, 29.3), ...ROCK.map((h) => win(h - 0.8, h))) });

    // ================= the viewer =================
    // falls turn the body around its middle: centre (cy, cz), th = lean backwards (0 = standing, PI/2 = flat on the back, head toward +z)
    const HALF = 3.1, FLAT = 0.68;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0, spin = 0;
    const lie = (t0, t1, z0, peak, back) => { const k = prog(t0, t1, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * peak, cz = z0 + k * back; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); };
    if (t >= T.boom && t < 30.9) lie(T.boom, 30.3, 6, 2.2, 2.6);
    else if (t >= 30.9 && t < 31.4) { const k = prog(30.9, 31.4); th = Math.PI / 2 * (1 - k); const cy = A.lerp(FLAT, HALF, k), cz = A.lerp(8.6, 6, k); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    else if (t >= T.ko) lie(T.ko, T.koFall, -0.2, 2.6, 5.2);
    if (t > T.kick0 && t < 33.15) spin = prog(T.kick0, 33.15, lin) * Math.PI * 4;                         // two full turns, the leg lands on the second
    const bounce = [30.3, T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(ending ? -4.4 : 0, ARENA_TOP + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI + spin, 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    const runY = running(RUN_Y); let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), runY * (t > 41 ? 0 : 1));
    if (t > 41.35 && t < 42.2) { const w = A.walk(t, { run: true, speed: 2.2 }); for (const k of ['hipL', 'hipR', 'kneeL', 'kneeR']) pY[k] = w[k]; }
    if (ending) pY = P.rubHead;
    const shiver = win(38.8, 41.2, 0.2) * 0.035;
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7)) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver, -0.15 * kY] });
    if (t > 11.98 && t < 12.65) pY.hipsY = (pY.hipsY || 0) + Math.abs(Math.sin((t - 11.98) * 9.4)) * 0.45;       // hopping on one leg after the peck
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 1.9 ? 'determined' : t < 5.2 ? 'happy' : t < 7 ? 'surprised' : t < 9.5 ? 'determined' : t < 10.5 ? 'angry' : t < 12.8 ? 'surprised' : t < 16.5 ? 'determined' : t < 17.9 ? 'happy' : t < 25.7 ? 'angry' : t < 27.3 ? 'happy' : t < 31.2 ? 'scared' : t < 34 ? 'angry' : t < 37.9 ? 'determined' : t < 41.2 ? 'sad' : t < 43.2 ? 'angry' : t < 44.2 ? 'happy' : t < T.koFall ? 'scared' : 'sad', (t > T.koFall && !ending) || (t > 30.2 && t < 30.9) ? true : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 4) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    const drainK = Math.max(win(2.8, 4.7, 0.3), win(8.05, 9.0), win(16.7, 17.5), win(25.8, 26.6), win(33.0, 33.6), win(35.5, 36.0), win(36.9, 37.7), win(42.5, 43.1));
    kit.vamp.set(1, t, { lift: Math.min(1, runY * 0.9 + kY * 0.7 + drainK * 0.6 + win(T.kick0, 33.5, 0.2) + win(T.boom, 30.2, 0.2) + 0.05) * (th > 1 ? 0 : 1) });
    kit.sword.set(1);
    you.tag.visible = standing && !ending && (t < 1.4 || (t > 7.3 && t < 10) || (t > 14.6 && t < 16) || (t > 27.1 && t < 29)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { ice: ending ? 0.2 : !standing || t > T.ko ? 0 : 0.4 + 0.6 * Math.max(0, ...ICE.map((h) => win(h - 0.6, h + 0.3))) });

    // ================= pets =================
    // eagle: hovers behind and above its owner; dives in an arc through Red's head and climbs back
    let ex = 2.2, ey = 7.2, ez = (t > T.boom && t < 32 ? 6 : t >= T.ko ? 2 : yz) + 1.6, dive = 0, turn = 0;
    { const h = last(DIVE, 0.75), f = h && FAST(h) ? 0.45 : 1; if (h && t > h - 0.72 * f && t < h + 0.8 * f) {
      const k = t < h ? prog(h - 0.72 * f, h, (x) => x * x) : 1 - prog(h + 0.05, h + 0.8 * f), up = t < h ? 0 : Math.sin(Math.PI * prog(h, h + 0.8 * f, lin)) * 3;
      ex = A.lerp(ex, 0, k); ey = A.lerp(ey, 4.6, k) + up; ez = A.lerp(ez, rz + 1.1, k); dive = t < h ? Math.min(1, k * 2) : Math.max(0, 1 - (t - h) * 6); turn = t < h ? 0 : Math.PI * 2 * prog(h + 0.05, h + 0.6 * f); } }
    if (t >= T.ko && !ending) { ey = 6.4; }
    if (ending) { ex = -5.6; ey = 6.6; ez = 10.4; }
    kit.eagle.group.position.set(ex, ARENA_TOP + ey, ez); kit.eagle.group.rotation.set(0, Math.PI + turn, 0); kit.eagle.set(ending && t > T.you ? 0 : 1, t, { dive });
    // chicken: next to Red; runs over, pecks, runs home. The first peck (round 2) is the slow, silly one
    const hx = -2.3, hz = rz + (t > 28 && t < 30 ? 0 : 0.2), near = (standing ? yz : 5) - 2.35; let cx = hx, cz = hz, cy = 0, crun = speedR, peck = 0;
    { const h = last(PECK, 2.1), slow = h === PECK[0], q = h && FAST(h), a = slow ? 1.9 : q ? 0.28 : 0.55, b = slow ? 1.0 : q ? 0.3 : 0.6;
      if (h && t > h - a && t < h + b) { const k = t < h ? prog(h - a, h - (slow ? 0.35 : 0.05), lin) : 1 - prog(h + b * 0.4, h + b, lin); cx = A.lerp(hx, -0.55, k); cz = A.lerp(hz, near, k); crun = k > 0.01 && k < 0.99 ? 1 : 0; cy = Math.abs(Math.sin(t * 14)) * 0.25 * crun; peck = slow ? (t > h - 0.12 ? Math.max(0, Math.sin((t - h + 0.12) * 14)) * (t < h + 0.45 ? 1 : 0) : 0) : win(h - 0.1, h + 0.15, 0.08); } }
    if (t > T.win && !ending) { cy = Math.abs(Math.sin((t - T.win) * 7)) * 0.7; peck = 0.2; }
    if (ending) { cx = 1.9; cz = 5.4; cy = 0; crun = 0; }
    kit.hen.group.position.set(cx, ARENA_TOP + cy, cz); kit.hen.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.9 * prog(T.win, T.win + 0.4) : 0, 0); kit.hen.set(1, t, { run: crun, peck });

    // ================= ice: shards + frost stream + crystals =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(0, you.root.position.y + (standing ? 3.4 : 1.6), yz - 0.5);
    const ih = last(ICE, 0.25), ia = ih === null ? 9 : t - ih, big = ih === T.crit4 ? 1.7 : 1;
    S.shards.forEach(({ m, p }) => { const u = (ia + 0.22 - p[2] * 0.12) / 0.24; m.visible = u > 0 && u < 1; if (m.visible) { m.position.set(A.lerp(hY.x, p[0] * big, u), A.lerp(hY.y, chR.y + p[1], u), A.lerp(hY.z, chR.z + 0.4, u)); m.scale.setScalar(big * (0.6 + 0.5 * u)); } });
    for (let i = 0; i < fx.stream.count; i++) {
      const [p0, p1, p2] = ph.stream[i], u = (t * 3 + p0) % 1; if (ia < -0.2 || ia > 0.35 || u > (ia + 0.2) / 0.2 || u < (ia - 0.2) / 0.15) { fx.stream.hide(i); continue; }
      col.set([0xffffff, 0xa8ecff, 0x5ab4ff][p2 < 0.3 ? 0 : p2 < 0.75 ? 1 : 2]); const w = 0.3 * (0.4 + u) * big;
      fx.stream.set(i, A.lerp(hY.x, chR.x, u) + Math.sin(t * 20 + p1 * 30) * w, A.lerp(hY.y, chR.y, u) + Math.cos(t * 17 + p2 * 30) * w, A.lerp(hY.z, chR.z, u), (0.3 + p1 * 0.4) * big, 0.6, col);
    }
    fx.stream.commit();
    const ck = ia > 0 && !ending ? A.ease.back(A.clamp01(ia / 0.14)) * (1 - A.progress(ia, 0.4, 0.8)) : 0; S.crystals.visible = ck > 0.01; S.crystals.position.set(0, ARENA_TOP, rz); S.crystals.scale.setScalar(Math.max(1e-3, ck * (0.8 + big * 0.35)));

    // ================= earth: boulder thrown from above Red's head =================
    const rh = last(ROCK, 0.8), ra = rh === null ? 9 : t - rh, rf = rh && FAST(rh) ? 0.45 : 1;
    const from = new V3(0.2, red.root.position.y + 7.2, rz + 0.2), gk = A.clamp01((ra + 0.75 * rf) / (0.35 * rf)), fk = A.clamp01((ra + 0.3 * rf) / (0.3 * rf));
    S.rock.visible = ra < 0 && gk > 0.01; S.rock.scale.setScalar(Math.max(1e-3, gk)); S.rock.position.lerpVectors(from, chY, fk); S.rock.position.y += Math.sin(Math.PI * fk) * 0.8; S.rock.rotation.set(t * 6, t * 3, 0);
    S.chips.forEach(({ m, v }) => { m.visible = ra >= 0 && ra < 0.8 && !ending; if (m.visible) { m.position.set(v[0] * ra, Math.max(ARENA_TOP + 0.15, chY.y + v[1] * ra - 12 * ra * ra), chY.z + v[2] * ra); m.rotation.set(ra * 9, ra * 7, 0); m.scale.setScalar(1 - A.clamp01((ra - 0.55) / 0.25)); } });

    // ================= blood drain: from Red to the vampire =================
    for (let i = 0; i < fx.drain.count; i++) {
      if (drainK < 0.01) { fx.drain.hide(i); continue; }
      const [p0, p1, p2] = ph.drain[i], u = (t * 1.1 + p0) % 1, sw = Math.sin(u * 9 + p1 * 6.28 + t * 3) * (0.9 * Math.sin(Math.PI * u) + 0.15);
      col.set(p2 < 0.3 ? 0xff9aa0 : p2 < 0.75 ? 0xff2a3a : 0xa00818);
      fx.drain.set(i, sw, A.lerp(chR.y, chY.y + 0.4, u) + Math.sin(Math.PI * u) * 0.9 + Math.cos(u * 9 + p1 * 6.28) * 0.5, A.lerp(chR.z, chY.z, u), 0.3 + p1 * 0.3, drainK * 0.95 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), col);
    }
    fx.drain.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ult' || ev[3] === 'ko') ? 1.8 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || ending) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // slashes (sword = vertical cut, bat = flat swing) and the ring of the spin kick
    const sl = (m, list, z, flat) => { const h = last(list, 0.08), a = h === null ? 9 : t - h + 0.08; m.visible = a < 0.32 && !ending; if (!m.visible) return; const k = A.clamp01(a / 0.18); m.position.set(flat ? 0 : -0.5, ARENA_TOP + 3.4, z); m.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : -Math.PI / 2, flat ? 2.6 - k * 2.6 : (0.9 - k * 1.8) + Math.PI * 0.9); m.scale.setScalar(0.9 + k * 0.4); m.material.opacity = 0.85 * (1 - A.clamp01((a - 0.12) / 0.2)); };
    sl(S.slashY, SWORD, rz + 1.6, false); sl(S.slashR, [...BAT, T.ko], (standing ? yz : -0.2) - 1.6, true);
    const kk = win(T.kick0 + 0.05, 33.25, 0.12);
    for (let i = 0; i < fx.arc.count; i++) { if (kk < 0.01) { fx.arc.hide(i); continue; } const [p0, p1, p2] = ph.arc[i], a = -spin - p0 * 2.6 + Math.PI / 2, rr = 2.6 + p1 * 0.7; col.set(p2 < 0.4 ? 0xffffff : 0x4ad8ff); fx.arc.set(i, Math.cos(a) * rr, you.root.position.y + 3.1 + (p2 - 0.5) * 0.4, yz + Math.sin(a) * rr, 0.6 * (1 - p0 * 0.7), kk * (1 - p0) * 0.8, col); }
    fx.arc.commit();

    // ================= the ultimate: earth bomb =================
    const grow = prog(T.charge + 0.2, 28.8, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, red.root.position.y + 9.0, red.root.position.z + 0.3), hitB = new V3(0, ARENA_TOP + 3, 6);
    S.bomb.visible = t > T.charge + 0.2 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 2.9 * (1 + Math.sin(t * 24) * 0.04))); S.bombCore.rotation.set(t * 1.5, t * 2, 0);
    S.bomb.position.lerpVectors(top, hitB, fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 110 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0xff9a3a : 0xffe0a0); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.copy(hitB); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, 6); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin: sp }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, 6 + v[2] * ba * 0.6); m.rotation.set(sp[0] * ba, sp[1] * ba, sp[2] * ba); });
    // smoke: after the bomb (around the viewer), and after the last sword crit (around Red, parts for the HP 8 reveal)
    const s1 = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(30.8, 32.1)), s2 = prog(T.crit5 + 0.05, T.crit5 + 0.4) * (1 - prog(T.reveal + 0.25, T.reveal + 1.2)), smk = Math.max(s1, s2);
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const second = t > 40, [p0, p1, p2, p3] = ph.smoke[i], open = second ? prog(T.reveal, T.reveal + 0.9) : prog(30.8, 32), t0 = second ? T.crit5 : T.boom, rad = (0.4 + p0 * (second ? 3.6 : 5)) * (0.5 + 0.5 * prog(t0, t0 + 1, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      if (second) col.setRGB(0.72, 0.76, 0.86); else col.setRGB(0.68, 0.55, 0.42);
      fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * (second ? 6.6 : 4.6) + Math.sin(t * 0.7 + p3 * 6) * 0.3, (second ? rz : 7) + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: landings and falls
    const dusts = [[1.45, 0], [7.3, 6], [14.5, 6], [16.7, -8], [27.0, 6], [30.3, 8], [33.2, -7.5], [33.6, 5], [T.crit5, -5], [T.koFall, 4]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.8 || ending) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars =================
    const bl = EVENTS.filter(([te, , amt]) => amt < 0 && te <= t), bA = bl[bl.length - 1], bB = bl[bl.length - 2], sz = { weapon: 0.45, pet: 0.35, ice: 0.6, rock: 0.6, crit: 1.1, ult: 2.2, ko: 1.3 }, dim = { weapon: 0x6a4e10, pet: 0x6a5a40, ice: 0x2f6a8a, rock: 0x6a4020, crit: 0xffd060, ult: 0xff8a2a, ko: 0xffb060 };
    const burst = (b, e) => b.update(t, e && !ending ? e[0] : null, e && e[1] === 'red' ? new V3(0, ARENA_TOP, rz) : new V3(0, ARENA_TOP, standing ? yz : t < 40 ? 6 : 0.5), e ? dim[e[3]] : 0xffffff, e ? sz[e[3]] : 1);
    const even = bl.length % 2; burst(even ? kit.burstA : kit.burstB, bA); burst(even ? kit.burstB : kit.burstA, bB);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    // (stone pillars stand at radius 17.4: wide shots look in between them, side shots stay inside the ring)
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), S1 = (p, l, f) => ({ pos: p, look: l, fov: f });
    const SHOTS = [                                                                        // [from, to, start framing, end framing, easing]
      [0, 1.4, S1([-5.0, 8.6, 20.5], [0.5, 3, 0], 50), S1([-11.8, 4.0, 5.6], [0, 3.4, 0], 55), inOut],
      [1.4, 2.6, S1([-13, 3.0, 1.2], [0, 3.7, 0], 57), S1([-11.8, 3.4, 0.2], [0, 3.8, 0], 56)],
      [2.6, 5.1, S1([-12.0, 3.2, -1.6], [0, 3.9, 0.4], 56), S1([-10.2, 3.8, -3.4], [0, 4.1, 0.9], 55)],
      [5.1, 7.25, S1([-12.6, 2.4, -1.6], [0, 3.7, 0], 57), S1([-12.0, 3.0, 0.8], [0, 3.6, 0.2], 58)],
      [7.25, 8.95, S1([-8.4, 7.6, 16.6], [0, 3.2, -1], 49), S1([-8.2, 6.8, 15.4], [0, 3.4, -1.4], 48)],
      [8.95, 10.0, S1([-6.8, 7.4, -14.4], [0, 4.4, 1], 48), S1([-6.8, 6.6, -13], [0, 3.6, 3], 46)],
      [10.0, 11.6, S1([-9.5, 1.5, -2.4], [-1.4, 1.9, -1.8], 50), S1([-9.0, 1.6, 3.0], [-0.8, 2.6, 3.4], 52), lin],
      [11.6, 12.9, S1([-7.6, 2.0, 1.2], [-0.2, 3.0, 5.2], 50), S1([-7.0, 2.4, 1.4], [0, 3.2, 5.4], 48)],
      [12.9, 14.5, S1([-13, 2.2, -1.2], [0, 3.7, 0], 57), S1([-12, 2.6, 0.8], [0, 3.7, 0], 56)],
      [14.5, 15.45, S1([-8.4, 7.6, 16.6], [0, 3.2, -1], 49), S1([-8.2, 7.0, 15.8], [0, 3.4, -1.4], 48)],
      [15.45, 16.35, S1([-5.4, 3.2, -1.0], [0.8, 6.6, 6.6], 52), S1([-6.4, 3.0, -2.0], [0.6, 6.0, 3], 54)],
      [16.35, 17.75, S1([-10.5, 3.0, -1.0], [0, 4.2, -5.6], 54), S1([-9.8, 3.4, -1.8], [0, 3.6, -7.2], 52), A.ease.out],
      [17.75, 19, S1([-6.8, 7.4, -15.2], [0, 4.2, 1], 48), S1([-6.8, 6.6, -14], [0, 3.6, 3], 46)],
      [19, 20, S1([-12.8, 2.4, 1.4], [0, 3.7, 0], 56), S1([-12.4, 2.6, 0], [0, 3.7, 0], 56)],
      [20, 21.1, S1([-6.2, 7.6, 17], [0, 3.4, -0.6], 48), S1([-6.8, 7.2, 16.4], [0, 3.4, -0.2], 48)],
      [21.1, 21.8, S1([-11.6, 5.4, -3.0], [0, 3.5, 0], 56), S1([-11.8, 5.0, -2.0], [0, 3.6, 0], 56)],
      [21.8, 22.95, S1([-6.8, 7.4, -15.4], [0, 3.8, 1], 49), S1([-6.4, 7.0, -14.8], [0, 3.6, 1.4], 48)],
      [22.95, 23.65, S1([-12.6, 1.5, 0.6], [0, 4.0, 0], 57), S1([-12.2, 1.7, 1.2], [0, 4.0, 0], 57)],
      [23.65, 24.95, S1([-6.4, 9.4, 17], [0, 3.0, -0.6], 48), S1([-6.8, 8.6, 16.2], [0, 3.2, -0.2], 48)],
      [24.95, 26.05, S1([-13, 2.6, 0.2], [0, 3.6, 0], 58), S1([-11.8, 3.0, -0.4], [0, 3.8, 0], 56)],
      [26.05, 27.25, S1([-10.6, 3.6, -1.8], [0, 4.0, 2.4], 50), S1([-9.6, 3.8, -1.0], [0, 4.0, 5.4], 50)],
      [27.25, 28.95, S1([-6.5, 1.4, 4.4], [0, 6.0, -5.2], 54), S1([-7.5, 1.0, 5.4], [0, 8.0, -5.2], 60)],
      [28.95, 30.9, S1([-6.8, 10.5, -17], [0, 5.2, 1], 52), S1([-6.6, 8.2, -14.4], [0, 3.0, 5], 47), A.ease.out],
      [30.9, 32.1, S1([-8.6, 2.4, -2.6], [0, 3.0, 6.6], 52), S1([-7.8, 3.0, -2.2], [0, 3.9, 6.0], 50)],
      [32.1, 33.65, S1([-12.8, 2.6, 0.4], [0, 4.0, -1.6], 58), S1([-12.0, 3.2, -3.4], [0, 4.0, -5.0], 56), A.ease.out],
      [33.65, 34.85, S1([-6.8, 7.4, -15.2], [0, 4.0, 1], 48), S1([-6.6, 6.6, -13.6], [0, 3.6, 3], 46)],
      [34.85, 36.3, S1([-11.6, 2.0, 2.2], [0, 3.8, 0], 57), S1([-12.0, 2.8, -0.6], [0, 3.7, 0], 56)],
      [36.3, 37.65, S1([-7.6, 5.0, 12.4], [0, 3.6, -2], 50), S1([-7.2, 4.2, 9.6], [0, 3.6, -5.6], 47), A.ease.out],
      [37.65, 38.75, S1([-6.8, 6.4, -14], [0, 3.8, 2], 47), S1([-6.6, 5.4, -11.4], [0, 3.2, 4.4], 45)],
      [38.75, 41.2, S1([-8.2, 3.0, -4.2], [0, 3.2, 4.4], 46), S1([-5.6, 2.8, -2.8], [0, 3.4, 4.2], 44), inOut],
      [41.2, 42.2, S1([-11.8, 1.6, 3.6], [0, 3.4, 1.2], 56), S1([-11.6, 1.8, -0.6], [0, 3.6, -1.6], 55)],
      [42.2, 43.3, S1([-10.6, 3.0, -0.4], [0, 3.8, -2.8], 56), S1([-9.6, 3.4, -1.0], [0, 3.6, -4.6], 52), A.ease.out],
      [43.3, 45.0, S1([-9.0, 3.2, -1.2], [0, 3.7, -6.0], 48), S1([-7.9, 3.4, -1.3], [0, 4.3, -6.4], 48)],
      [45.0, 46.55, S1([-7.6, 1.6, 4.6], [0, 4.0, -4.6], 52), S1([-9.0, 1.8, 3.0], [0, 4.0, -3.6], 54)],
      [46.55, 48.1, S1([-12.0, 2.6, -1.0], [0, 3.6, -1.2], 57), S1([-12.2, 4.0, 3.6], [0, 2.6, 3.6], 56), A.ease.out],
      [48.1, T.end, S1([-6.2, 2.0, 5.4], [0, 4.9, -4.4], 50), S1([-4.6, 2.8, 4.6], [0, 4.9, -4.4], 50)],
      [T.end, 99, S1([-0.9, 5.4, -8.4], [-0.9, 4.3, 8], 58), S1([-0.9, 5.4, -8.4 + (99 - T.end) / (DURATION - T.end) * 1.5], [-0.9, 4.3, 8], 58)],
    ];
    const [f0, f1, ca, cb, ce] = SHOTS.find(([, b]) => t < b), ck2 = prog(f0, f1, ce || lin), cam = { pos: c3(ca.pos, cb.pos, ck2), look: c3(ca.look, cb.look, ck2), fov: A.lerp(ca.fov, cb.fov, ck2) };
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind]) => s + (amt < 0 && kind !== 'ult' ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(30.3, 0.2) + shakeAt(T.koFall, 0.25) + win(T.charge, T.throwB, 0.5) * 0.05;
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
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 50 ? blink : 0, used: t > T.throwB }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 50 ? blink : 0, used: t > T.kick0 }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.2 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, q = FAST(n.t), life = q ? (n.kind === 'heal' ? 0.45 : 0.55) : n.kind === 'heal' ? 0.9 : n.kind === 'ult' || n.kind === 'crit' || n.kind === 'ko' ? 1.3 : 0.95;
      if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, ARENA_TOP + (n.who === 'you' && !standing ? 3.4 : 5.6), n.who === 'red' ? rz : yz).project(camera);
      const side = n.who === 'red' ? -1 : 1, off = n.kind === 'heal' ? -30 : 70 + (n.i % 2) * 40;
      const x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * off)), y = Math.min(1300, Math.max(600, (v.y * 0.5 + 0.5) * 1920 - (n.kind === 'heal' ? 120 : (n.i % 3) * 50))) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: q ? 0.12 : 0.22 }), opacity: 1 - A.clamp01((a - life + 0.25) / 0.25), rot: side * -0.08 });
    }
    const fl = (t0, k, d) => (t >= t0 ? k * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.crit1, 0.35, 0.14), fl(T.boom, 0.85, 0.3), fl(T.kick, 0.4, 0.14), fl(T.crit5, 0.6, 0.18), fl(T.ko, 0.6, 0.16)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    H.crits.forEach(({ a, b, i, item }) => pop(item, a, b, { rot: i % 2 ? 0.05 : -0.06 }));
    pop(H.drainT, 3.0, 4.8, { rot: -0.04 }); pop(H.henT, 11.95, 12.7, { rot: 0.06 }); pop(H.leadT, T.lead, 27.1, { rot: -0.05 }); pop(H.ultT, 29.2, 30.15, { rot: 0.04 }); pop(H.kickT, T.kick0 + 0.15, 33.7, { rot: 0.05 });
    pop(H.seven, T.seven, 41.6); H.seven.set({ scale: H.seven.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.eight, T.eight, 45.6); pop(H.ko, T.ko + 0.1, 48.0, { rot: -0.06 });
    pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.card, T.card, T.end - 0.3); pop(H.gap, T.gap, T.end - 0.3, { rot: -0.05 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
