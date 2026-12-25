// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, dodge and crit below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 0c9e0a51...), only timed here.
// Red (z < 0, left on screen): goblin + earth + flaming sword + frog + scary shout.  Viewer (z > 0, right): goblin + wind + giant hammer + chicken + power bomb.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 56.8;
export const T = { crit1: 19.2, charge: 20.4, throwB: 21.45, boom: 21.75, reveal: 23.1, shout: 31.12, scared: 32.0, crit2: 36.3, lift: 42.15, throwR: 43.65, ko: 43.95, koFall: 44.7, win: 45.4, close: 47.85, end: 49.5, you: 52.6, follow: 53.95, make: 55.0 };
const MAX = { red: 170, you: 170 };
const ROUND_AT = [0.2, 6.9, 14.0, 15.75, 18.1, 24.9, 26.95, 28.9, 37.6, 41.9];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [3.8, 'you', -17, 'sword'], [5.05, 'red', -17, 'hammer'],
  [7.7, 'you', -15, 'earth'], [8.35, 'you', -6, 'pet'], [12.35, 'red', -4, 'pet'],
  [14.6, 'you', -19, 'sword'], [15.25, 'red', -17, 'hammer'],
  [16.35, 'you', -14, 'earth'], [16.8, 'you', -5, 'pet'], [17.3, 'red', -11, 'wind'], [17.75, 'red', -4, 'pet'],
  [19.2, 'you', -28, 'crit'], [21.75, 'red', -34, 'ult'],
  [25.35, 'you', -13, 'earth'], [25.75, 'you', -5, 'pet'], [26.25, 'red', -11, 'wind'], [26.65, 'red', -3, 'pet'],
  [27.35, 'you', -17, 'sword'], [28.05, 'red', -17, 'hammer'],
  [36.3, 'red', -16, 'crit'], [37.2, 'red', -3, 'pet'],
  [38.05, 'you', -18, 'sword'], [38.65, 'red', -14, 'hammer'],
  [43.95, 'you', -16, 'ko'],
];
export const DODGE = 9.95;                                    // round 2: Red dodges the wind
const SWORDS = EVENTS.filter(([t, , , k]) => k === 'sword').map(([t]) => t).concat([T.crit1]).sort((a, b) => a - b), HAMMERS = EVENTS.filter(([, , , k]) => k === 'hammer').map(([t]) => t);
const ROCKS = [7.7, 16.35, 25.35], WINDS = [[9.2, DODGE], [16.95, 17.3], [25.9, 26.25], [35.6, T.crit2]];
const FROGS = [8.35, 16.8, 25.75], CHICKS = [12.35, 17.75, 26.65, 37.2];

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const RED_Z = [[0, -9], [0.3, -9], [2.4, -2.4], [6.5, -2.4], [6.95, -5.6], [14.05, -5.6], [14.4, -2.4], [15.5, -2.4], [15.85, -5.4], [18.35, -5.4], [19.15, 1.4], [19.75, 1.4], [20.2, -4.8], [T.boom, -4.8], [22.3, -6.6], [24.6, -6.6], [25.0, -5.4], [26.95, -5.4], [27.2, -2.4], [28.45, -2.4], [28.8, -5.2], [T.crit2, -5.2], [36.75, -7.2], [37.55, -7.0], [37.88, -2.4], [39.0, -2.4], [39.5, -3.1], [41.95, -3.1], [42.0, -4.4], [60, -4.4]];
const YOU_Z = [[0, 9], [0.3, 9], [2.4, 2.4], [6.5, 2.4], [6.95, 5.6], [14.05, 5.6], [14.4, 2.4], [15.5, 2.4], [15.85, 5.4], [T.crit1, 5.4], [19.65, 7.4], [24.4, 7.0], [25.0, 5.4], [26.95, 5.4], [27.2, 2.4], [28.45, 2.4], [28.8, 5.2], [37.55, 5.2], [37.88, 2.4], [39.0, 2.4], [39.5, 3.1], [41.95, 3.1], [42.0, 4.4], [60, 4.4]];
const RED_X = [[0, 0], [DODGE - 0.4, 0], [DODGE - 0.02, -2.7], [10.9, -2.7], [11.4, 0], [60, 0]];
const RUN_R = [[0.3, 2.4], [14.05, 14.42], [18.35, 18.8], [26.93, 27.22], [37.55, 37.9]], RUN_Y = [[0.3, 2.4], [14.05, 14.42], [26.93, 27.22], [37.55, 37.9]];
const HOPS_R = [[6.5, 6.95, 1.3], [DODGE - 0.4, DODGE + 0.02, 1.9], [15.5, 15.85, 1.1], [18.75, 19.2, 2.6], [19.75, 20.2, 1.4], [28.45, 28.8, 1.1], [39.0, 39.5, 1.0]], HOPS_Y = [[6.5, 6.95, 1.3], [15.5, 15.85, 1.1], [28.45, 28.8, 1.1], [39.0, 39.5, 1.0]];

// ---- poses. Sword arm: the blade is ~112 deg ahead of the arm. Hammer arm: the hammer continues the arm.
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  guardS: { shoulderR: [-0.75, 0, -0.2], elbowR: [-0.75, 0, 0], torso: [0.06, -0.25, 0], head: [-0.03, 0.22, 0], shoulderL: [-0.8, 0, 0.35], elbowL: [-1.4, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.15 },
  windS: { shoulderR: [-2.75, 0, -0.35], elbowR: [-0.6, 0, 0], torso: [-0.15, -0.4, 0], shoulderL: [-0.7, 0, 0.3], elbowL: [-0.7, 0, 0], hipR: [0.3, 0, -0.05] },
  slash: { shoulderR: [-0.55, 0, 0.25], elbowR: [0, 0, 0], torso: [0.4, 0.45, 0], head: [-0.25, -0.25, 0], shoulderL: [0.5, 0, 0.4], ...legsWide },
  guardH: { shoulderR: [-1.15, 0, -0.18], elbowR: [-1.25, 0, 0], torso: [0.04, -0.2, 0], head: [0, 0.18, 0], shoulderL: [-0.75, 0, 0.35], elbowL: [-1.3, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.15 },
  windH: { shoulderR: [-2.95, 0, -0.15], elbowR: [-0.5, 0, 0], shoulderL: [-2.6, 0, 0.1], elbowL: [-0.5, 0, 0], torso: [-0.22, 0, 0], head: [-0.05, 0, 0], hipR: [0.3, 0, -0.05] },
  smash: { shoulderR: [-1.15, 0, 0.1], elbowR: [0, 0, 0], shoulderL: [-1.0, 0, -0.05], elbowL: [-0.1, 0, 0], torso: [0.5, 0, 0], head: [-0.35, 0, 0], ...legsWide, hipsY: -0.2 },
  liftR: { shoulderL: [-2.5, 0, 0.35], elbowL: [-0.3, 0, 0], torso: [-0.12, -0.2, 0], head: [-0.15, 0.1, 0], shoulderR: [-0.2, 0, -0.5], ...legsWide },
  pushR: { shoulderL: [-1.45, 0, 0.05], elbowL: [0, 0, 0], torso: [0.3, 0.35, 0], head: [-0.15, -0.2, 0], shoulderR: [0.2, 0, -0.5], ...legsWide },
  castW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-1.2, 0, -0.35], elbowR: [-1.2, 0, 0], ...legsWide },
  cast: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [-1.0, 0, -0.5], elbowR: [-1.4, 0, 0], ...legsWide },
  dodge: { torso: [0, 0, 0.45], head: [0, 0, -0.3], shoulderL: [-0.4, 0, 1.5], shoulderR: [-0.5, 0, -1.0], elbowR: [-0.5, 0, 0], hipL: [-0.9, 0, 0.3], kneeL: [1.2, 0, 0], hipR: [0, 0, -0.35], kneeR: [0.5, 0, 0] },
  taunt: { shoulderL: [-1.5, 0, 0.1], elbowL: [-0.4, 0, 0], shoulderR: [-0.3, 0, -0.4], elbowR: [-0.5, 0, 0], head: [-0.1, 0, 0.12], torso: [0, 0.15, 0] },
  pecked: { hipL: [-1.3, 0, 0.1], kneeL: [1.4, 0, 0], shoulderL: [-0.9, -0.2, 0.3], elbowL: [-0.8, 0, 0], shoulderR: [-0.4, 0, -0.6], torso: [0.2, 0, 0], head: [0.35, 0.2, 0] },
  blown: { torso: [-0.45, 0, 0], head: [-0.3, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.9], hipL: [-0.75, 0, 0.12], hipR: [-0.55, 0, -0.12], kneeL: [0.15, 0, 0], kneeR: [0.15, 0, 0], hipsY: -0.35 },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.6, 0, -0.75], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.5, 0, -0.35], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  cover: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.0, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  tired: { torso: [0.42, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.6, 0, 0.15], elbowL: [-0.35, 0, 0], shoulderR: [-0.95, 0, -0.35], elbowR: [-0.9, 0, 0], hipL: [-0.3, 0, 0.12], kneeL: [0.45, 0, 0], hipR: [-0.1, 0, -0.12], kneeR: [0.35, 0, 0], hipsY: -0.15 },
  inhale: { shoulderL: [0.5, 0, 0.5], elbowL: [-1.2, 0, 0], shoulderR: [0.4, 0, -0.5], elbowR: [-1.0, 0, 0], torso: [-0.3, 0, 0], head: [-0.4, 0, 0] },
  roar: { shoulderL: [-0.3, 0, 1.15], elbowL: [-0.9, 0, 0], shoulderR: [-0.3, 0, -1.15], elbowR: [-0.7, 0, 0], torso: [0.38, 0, 0], head: [-0.4, 0, 0], ...legsWide, hipsY: -0.2 },
  shiver: { shoulderL: [-1.7, -0.45, 0], elbowL: [-1.9, 0, 0], shoulderR: [-1.0, 0, -0.1], elbowR: [-1.5, 0, 0], torso: [0.28, 0, 0], head: [0.15, 0, 0], hipL: [-0.5, 0, -0.06], kneeL: [0.9, 0, 0], hipR: [-0.5, 0, 0.06], kneeR: [0.9, 0, 0], hipsY: -0.3 },
  liftBig: { shoulderL: [-2.9, 0, 0.1], shoulderR: [-2.6, 0, -0.75], elbowL: [-0.1, 0, 0], elbowR: [-0.3, 0, 0], torso: [-0.15, 0, 0], head: [-0.25, 0, 0], hipL: [-0.3, 0, 0.2], kneeL: [0.5, 0, 0], hipR: [-0.3, 0, -0.2], kneeR: [0.5, 0, 0], hipsY: -0.2 },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.5, 0, -1.3], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  bitten: { shoulderL: [-2.4, 0, 0.6], shoulderR: [-2.4, 0, -0.9], hipL: [-0.7, 0, 0.3], hipR: [-0.4, 0, -0.3], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], head: [-0.4, 0, 0], torso: [-0.2, 0, 0] },
  winS: { shoulderR: [-1.5, 0, -0.45], elbowR: [-0.3, 0, 0], shoulderL: [-0.2, 0, 2.6], elbowL: [-0.3, 0, 0], head: [-0.15, 0, 0], torso: [-0.05, 0, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [-1.05, 0, -0.15], elbowR: [-1.25, 0, 0] },
};
// pose tracks are assembled from the beats: each strike = wind up, hit exactly on the event, hold, recover
const strike = (tr, t, wind, hit, guard, lead = 0.42) => tr.push([t - lead, guard], [t - 0.14, wind], [t - 0.06, wind], [t + 0.03, hit], [t + 0.3, hit], [t + 0.55, guard]);
const TR = [[0, P.guardS]], TY = [[0, P.guardH]];
for (const t of SWORDS) strike(TR, t, P.windS, P.slash, P.guardS, t === T.crit1 ? 0.75 : 0.36);
for (const t of HAMMERS) strike(TY, t, P.windH, P.smash, P.guardH);
for (const t of ROCKS) TR.push([t - 0.75, P.guardS], [t - 0.5, P.liftR], [t - 0.33, P.liftR], [t - 0.22, P.pushR], [t + 0.12, P.pushR], [t + 0.38, P.guardS]);
for (const [a, b] of WINDS) TY.push([a - 0.3, P.guardH], [a - 0.1, P.castW], [a, P.castW], [a + 0.1, P.cast], [b + 0.2, P.cast], [b + 0.45, P.guardH]);
TR.push([DODGE - 0.42, P.guardS], [DODGE - 0.2, P.dodge], [DODGE + 0.05, P.dodge], [DODGE + 0.35, P.taunt], [11.6, P.taunt], [12.0, P.guardS], [12.32, P.guardS], [12.45, P.pecked], [13.5, P.pecked], [13.85, P.guardS],
  [20.9, P.guardS], [21.4, P.cover], [22.3, P.cover], [22.9, P.tired], [24.5, P.tired], [28.5, P.guardS], [28.95, P.tired], [29.6, P.tired], [30.1, P.guardS], [30.6, P.inhale], [31.0, P.inhale], [T.shout, P.roar], [32.1, P.roar], [32.5, P.taunt], [35.9, P.taunt], [T.crit2 - 0.02, P.guardS], [T.crit2 + 0.12, P.blown], [36.9, P.blown], [37.3, P.guardS],
  [39.4, P.guardS], [39.7, P.tired], [41.9, P.tired], [T.lift, P.guardS], [T.lift + 0.45, P.liftBig], [T.throwR - 0.05, P.liftBig], [T.throwR + 0.08, P.hurl], [T.ko + 0.35, P.hurl], [T.ko + 0.8, P.tired], [T.win - 0.1, P.tired], [T.win + 0.2, P.winS], [47.7, P.winS], [48.1, P.tired], [60, P.tired]);
TY.push([10.5, P.guardH], [10.75, 'shocked'], [11.3, 'shocked'], [11.6, P.guardH], [T.crit1 - 0.02, P.guardH], [T.crit1 + 0.1, P.blown], [19.8, P.blown], [20.2, P.tired], [T.charge, P.tired], [T.charge + 0.3, P.charge], [T.throwB - 0.08, P.charge], [T.throwB + 0.08, P.hurl], [22.1, P.hurl], [22.6, P.guardH],
  [28.6, P.guardH], [28.95, P.tired], [30.6, P.tired], [T.shout, P.guardH], [T.shout + 0.2, P.shiver], [35.0, P.shiver], [39.3, P.guardH], [39.7, P.tired], [42.4, P.tired], [42.9, P.cover], [T.ko - 0.02, P.cover], [T.ko + 0.12, P.bitten], [T.koFall, P.lying], [60, P.lying]);
const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
const TRc = clean(TR), TYc = clean(TY);

const HITCOL = { sword: 0xff8a2a, hammer: 0xffe9a0, earth: 0xd99a4a, pet: 0xfff0c0, wind: 0x9affe0, crit: 0xffd84a, ult: 0x9affe0, ko: 0xe0a050 };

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

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled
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
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; g.globalAlpha = i === 4 && !used ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      item.mesh.material.map.needsUpdate = true;
    },
  };
}

// a lumpy low-poly boulder
function boulder(size, seed, mat) {
  const g = new THREE.Group(), r = rng(seed);
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), mat); main.scale.set(1.1, 0.95, 1); main.castShadow = true; g.add(main);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(size * (0.35 + r() * 0.25), 0), mat), a = r() * 6.28, b = (r() - 0.5) * 2; m.position.set(Math.cos(a) * size * 0.75, b * size * 0.6, Math.sin(a) * size * 0.75); m.rotation.set(r() * 3, r() * 3, 0); m.castShadow = true; g.add(m); }
  return g;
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

    const red = createRival(); red.root.scale.setScalar(0.9); scene.add(red.root);
    const you = createViewer({ name: '@zzzzxyou', accent: VIEWER_ACCENTS.purple }); you.root.rotation.y = Math.PI; you.root.scale.setScalar(0.9); scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      gobR: F.goblinKit(red), sword: F.fireSwordKit(scene, red), frog: F.frogKit(red, { pos: [-2.4, 0, -1], size: 0.95 }), auraR: F.createAura(scene, red, { seed: 8 }),
      gobY: F.goblinKit(you, { earX: 0.94 }), hammer: F.hammerKit(you, 'R'), chick: F.chickenKit(you, { pos: [2.4, 0, -1.9] }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    scene.attach(kit.frog.group); scene.attach(kit.chick.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { wind: F.createParticles(scene, 420), splash: F.createParticles(scene, 190), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 130, { soft: true }), pull: F.createParticles(scene, 150), trail: F.createParticles(scene, 160) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a7450, roughness: 0.95, flatShading: true });
    const rocks = [0, 1, 2].map((i) => { const b = boulder(0.75 - i * 0.12, 11 + i, rockMat); scene.add(b); return b; });
    const bigRock = boulder(2.1, 5, rockMat); scene.add(bigRock);
    const debris = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.35 + r() * 0.5, 0.3 + r() * 0.35, 0.35 + r() * 0.5, 1, 0.06), rockMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 13, 8 + r() * 8, (r() - 0.5) * 13], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crackTex = crackTexture();
    const cracks = [[T.boom, -4.8, 9], [T.ko, 4.6, 8]].map(([t0, z, s]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.set(0, ARENA_TOP + 0.02, z); m.renderOrder = 2; scene.add(m); return { m, t0 }; });
    // wind: spinning tornado rings; sword: a fiery slash arc; shout: sound rings
    const add = THREE.AdditiveBlending;
    const twist = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 40, Math.PI * 1.5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0x9affe0, transparent: true, opacity: 0, blending: add, depthWrite: false })); m.rotation.order = 'YXZ'; scene.add(m); return m; });
    const arcs = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(i ? 2.6 : 3.4, 4.7, 48, 1, 0, 2.1), new THREE.MeshBasicMaterial({ color: i ? 0xff5a10 : 0xffd070, transparent: true, opacity: 0, blending: add, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); return m; });
    const rings = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: 0, blending: add, depthWrite: false })); scene.add(m); return m; });
    // the wind bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa8ffe0).multiplyScalar(1.15) })), F.glowSprite(0x4adcb0, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0x7affd0, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7affd0), transparent: true, opacity: 0, blending: add, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xdffff0, transparent: true, opacity: 0, blending: add, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['👺', '🪨', '⚔️', '🐸', '📢'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'zzzzxyou', color: '#a060ff', icons: ['👺', '🌪️', '🔨', '🐔', '💣'], flip: true });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { sword: ['#ffb060', 128], hammer: ['#ffffff', 128], earth: ['#ffd9a0', 124], pet: ['#fff0c0', 96], wind: ['#a8ffe0', 124], crit: ['#ffe14a', 165], ult: ['#a8ffe0', 200], ko: ['#ff6a4a', 190] };
    const nums = EVENTS.map(([t, who, amt, kind]) => { const [color, size] = style[kind]; return { t, who, kind, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const gold = { color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24 };
    const same = big('170 = 170', { size: 130, ...gold, y: 470 });
    const dodge = big('หลบได้!', { size: 165, color: '#ffffff', stroke: '#1a3a5a', strokeWidth: 24, y: 480 });
    const crit = [0, 1].map(() => big('คริติคอล!', { size: 170, ...gold, y: 480 }));
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#a8ffe0', stroke: '#04302a', strokeWidth: 22, y: 470 });
    const roarT = big('ย้ากกก!!', { size: 210, color: '#ffb060', stroke: '#5a0a00', strokeWidth: 30, y: 480 });
    const scaredT = big('😱 กลัว! ตีเบาลง', { size: 96, color: '#c8d8ff', stroke: '#101a4a', strokeWidth: 16, y: 470 });
    const duel = big('19 : 13', { size: 210, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const left = big('เหลือเลือด 19!', { size: 104, color: '#ffffff', stroke: '#3a0000', strokeWidth: 16, bg: '#c8262a', border: '#ffffff', pad: 22, radius: 24, y: 400 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, rocks, bigRock, debris, cracks, twist, arcs, rings, bomb, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, same, dodge, crit, ultT, roarT, scaredT, duel, ko, winT, left, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3, G = ARENA_TOP;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && t >= te && t < te + 0.6 ? (kind === 'crit' || kind === 'ult' || kind === 'ko' ? 0.5 : kind === 'pet' ? 0.6 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red =================
    const rz = kn(t, RED_Z) - kR * 0.5, rx = kn(t, RED_X), speedR = running(RUN_R);
    red.root.position.set(ending ? 2.6 : rx, G + hopY(HOPS_R), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : t > T.win - 0.3 ? -0.55 * prog(T.win - 0.3, T.win + 0.2) : 0, 0);
    // runs keep the weapon arm in its pose
    const runBlend = (pose, k, tt) => { const w = A.walk(tt, { run: true, speed: 2.1 }); delete w.shoulderR; delete w.elbowR; const m = A.blendPose(pose, { ...w, shoulderR: pose.shoulderR || [0, 0, 0], elbowR: pose.elbowR || [0, 0, 0] }, k); return m; };
    let pR = ending ? A.addPose(A.POSES.armsCrossed, { shoulderR: [0, 0, 0] }) : runBlend(A.poseAt(TRc, t), speedR, t);
    if (ending) pR = P.guardS;
    const roarK = win(T.shout, 32.1, 0.1), wob = win(12.4, 13.6);
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7 + 1.4 * Math.max(win(22.9, 24.6), win(39.6, 42.1), win(47.9, T.end)))), { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 60) * 0.03 * roarK], head: [-0.4 * kR, Math.sin(t * 53) * 0.05 * roarK, 0.15 * kR], hipsY: wob * Math.abs(Math.sin((t - 12.4) * 9)) * 0.45 });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 2.9 ? 'angry' : t < 5.0 ? 'determined' : t < 6.6 ? 'surprised' : t < DODGE - 0.5 ? 'smirk' : t < DODGE + 0.2 ? 'surprised' : t < 12.3 ? 'happy' : t < 13.6 ? 'surprised' : t < 16.9 ? 'angry' : t < 18.2 ? 'surprised' : t < 20.9 ? 'angry' : t < 22.9 ? 'scared' : t < 24.6 ? 'sad' : t < 28.4 ? 'angry' : t < 30.5 ? 'determined' : t < T.shout ? 'determined' : t < 32.2 ? 'surprised' : t < 36.0 ? 'happy' : t < 37.4 ? 'surprised' : t < 39.4 ? 'angry' : t < T.lift ? 'determined' : t < T.ko + 0.4 ? 'angry' : t < T.win ? 'surprised' : t < T.close ? 'happy' : 'smirk', A.isBlinking(t, 2));
    kit.gobR.set(1, t, { droop: win(22.9, 24.7) });
    const swing = SWORDS.reduce((m, s) => Math.max(m, win(s - 0.3, s + 0.35, 0.1)), 0);
    kit.sword.set(1, t, { power: ending ? 0.2 : Math.max(0.35, swing, win(18.0, 19.6, 0.4)) });
    kit.auraR.update(t, { earth: ending ? 0.2 : 0.35 + 0.6 * Math.max(...ROCKS.map((x) => win(x - 0.7, x + 0.1)), win(T.lift, T.ko)) });

    // ================= the viewer =================
    const SC = 0.9, HALF = 3.1 * SC, FLAT = 0.68 * SC;
    let yy = hopY(HOPS_Y), yz = kn(t, YOU_Z), th = 0;
    if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 2.6, cz = 4.4 + k * 3.0; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    const up = prog(T.charge, 21.1) * (1 - prog(21.95, 22.55, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    const bounce = t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    if (ending) { yy = 0; yz = 9.8; th = 0; }
    const standing = th < 0.05, bodyZ = standing ? yz : yz + HALF * Math.sin(th);
    you.root.visible = t < T.you + 0.12;
    you.root.position.set(ending ? -4.0 : 0, t >= T.you + 0.12 ? -30 : G + yy + bounce, yz + (standing ? kY * 0.5 : 0)); you.root.rotation.set(th, Math.PI, 0);
    let pY = ending ? P.rubHead : runBlend(A.poseAt(TYc, t), running(RUN_Y), t + 0.2);
    const shiver = 0.055 * win(T.shout + 0.2, 35.1, 0.2) + 0.02 * win(42.4, T.ko, 0.2);
    pY = A.addPose(standing ? A.addPose(pY, A.idle(t, 0.7 + 1.6 * win(39.6, 42.3))) : pY, { torso: [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: [-0.4 * kY, Math.sin(t * 47) * shiver * 1.4, -0.15 * kY], kneeL: [Math.sin(t * 50) * shiver * 1.5, 0, 0], kneeR: [-Math.sin(t * 50) * shiver * 1.5, 0, 0] });
    you.setPose(pY);
    you.setExpression(ending ? 'sad' : t < 3.7 ? 'determined' : t < 4.5 ? 'surprised' : t < 5.6 ? 'angry' : t < 6.9 ? 'happy' : t < 8.9 ? 'surprised' : t < DODGE + 0.1 ? 'determined' : t < 12.2 ? 'surprised' : t < 13.9 ? 'happy' : t < 18.4 ? 'angry' : t < 20.3 ? 'scared' : t < 22.2 ? 'angry' : t < 24.6 ? 'happy' : t < 28.5 ? 'angry' : t < T.shout ? 'determined' : t < 35.2 ? 'scared' : t < 36.4 ? 'angry' : t < 37.5 ? 'happy' : t < 39.3 ? 'angry' : t < 42.3 ? 'determined' : t < T.koFall ? 'scared' : 'sad', t > T.koFall && !ending ? true : A.isBlinking(t));
    S.faceLight.position.set(-1.8, you.root.position.y + (standing ? 5.0 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 5) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.gobY.set(1, t, { droop: Math.max(win(T.shout + 0.2, 35.1), t > T.koFall ? 1 : 0) }); kit.hammer.set(1);
    you.tag.visible = standing && !ending && (t < 2.4 || (t > 6.9 && t < 8.1) || (t > 24.8 && t < 26.9)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.6);
    kit.auraY.update(t, { wind: ending ? 0.2 : !standing || t > T.ko ? 0 : 0.35 + 0.6 * Math.max(...WINDS.map(([a, b]) => win(a - 0.3, b + 0.2)), win(T.charge, 22)) });

    // ================= pets =================
    const slap = (tt, w = 0.16) => Math.max(0, 1 - Math.abs(t - tt) / w), chY = new V3(0, you.root.position.y + (standing ? 3.0 : 1.2), bodyZ - 0.4), chR = new V3(rx, red.root.position.y + 3.0, rz + 0.4);
    // frog: beside Red; hops forward, slaps with the tongue, hops home
    let fxx = -2.3, fz = rz - 0.8, hop = running(RUN_R) * Math.abs(Math.sin(t * 9)), tongue = 0, pitch = 0;
    if (t > DODGE - 0.6 && t < 11.5) { fz = -6.4; fxx = -1.0 + 0; }
    for (const s of FROGS) if (t > s - 0.5 && t < s + 0.8) { const k = prog(s - 0.5, s - 0.12) * (1 - prog(s + 0.3, s + 0.75)), u = t < s ? (t - s + 0.5) / 0.38 : (t - s - 0.3) / 0.45; fz = A.lerp(rz - 0.8, yz - 5.2, k); fxx = A.lerp(-2.3, -1.4, k); hop = u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; tongue = 4.4 * slap(s, 0.17); pitch = -0.3 * k; }
    if (t > T.boom - 0.2 && t < 24.6) fz = -8.0;
    if (t > T.win && !ending) hop = Math.abs(Math.sin((t - T.win) * 6)) * 0.8;
    if (ending) { fxx = 1.7; fz = 5.0; hop = 0; }
    kit.frog.set(1, t, { hop, tongue }); kit.frog.body.rotation.x = pitch; kit.frog.group.position.set(fxx, G + hop * 1.0, fz); kit.frog.group.rotation.set(0, ending ? Math.PI : t > T.win ? -0.7 * prog(T.win, T.win + 0.4) : 0, 0);
    // chicken: beside the viewer; sprints flapping, pecks, runs home
    let cx = -2.4, cz = (t > T.ko ? 7.6 : yz + 1.0), cy = 0, crun = running(RUN_Y), peck = 0, flap = 0;
    for (const s of CHICKS) {
      const slow = s === CHICKS[0], a = s - (slow ? 1.15 : 0.45), b = s + (slow ? 1.6 : 0.6); if (t < a || t > b) continue;
      const k = prog(a, s - 0.12, lin) * (1 - prog(slow ? s + 0.95 : s + 0.2, b, lin)); cz = A.lerp(yz + 1.0, rz + 2.1, k); cx = A.lerp(-2.4, -0.9 + rx, k); crun = k > 0.98 ? 0 : 1; flap = k > 0.98 ? 0.2 : 0.8;
      cy = slow ? 0 : Math.sin(Math.PI * A.clamp01((t - s + 0.4) / 0.6)) * 1.3; peck = Math.max(slap(s, 0.13), slow ? slap(s + 0.36, 0.13) : 0, slow ? slap(s + 0.7, 0.13) : 0);
    }
    if (t > T.shout && t < 35.0) { flap = 0.9; cz = yz + 2.2 + prog(T.shout, T.shout + 0.5) * 1.2; cy = Math.abs(Math.sin((t - T.shout) * 8)) * 0.35 * (1 - prog(32.4, 33)); }        // panics at the shout
    if (t > T.ko - 0.1 && !ending) { const k = prog(T.ko - 0.1, T.koFall, lin); cx = A.lerp(-2.4, 3.0, k); cz = A.lerp(5.4, 7.0, k); cy = Math.sin(Math.PI * k) * 2.2; flap = k < 1 ? 1 : 0.4 * (1 - prog(46, 47)); crun = k < 1 ? 1 : 0; }
    if (ending) { cx = -3.0; cz = 5.0; cy = 0; crun = 0; flap = 0; peck = Math.max(0, Math.sin(t * 4 - 1)) ** 6; }
    kit.chick.set(1, t, { peck, flap, run: crun }); kit.chick.group.position.set(cx, G + cy, cz); kit.chick.group.rotation.set(0, Math.PI + (ending ? 0 : 0.25 * Math.sin(t * 0.9)), 0);

    // ================= earth: boulders rise beside Red, then fly =================
    S.rocks.forEach((m, i) => {
      const s = ROCKS.find((x) => t > x - 0.8 && t < x + 0.02 + i * 0.05); m.visible = s !== undefined; if (!m.visible) return;
      const rise = prog(s - 0.75, s - 0.4, A.ease.out), f = A.clamp01((t - (s - 0.27 + i * 0.04)) / 0.29), sx = (i - 1) * 1.5 - 0.3;
      m.position.set(A.lerp(rx + sx, (i - 1) * 0.4, f), A.lerp(G - 0.8 + rise * (6.2 - i * 0.4), chY.y, f) + Math.sin(Math.PI * f) * 0.5, A.lerp(rz + 1.2, chY.z, f)); m.rotation.set(t * 5 + i, t * 3, i);
    });
    const lk = prog(T.lift, T.lift + 0.6, A.ease.out), bf = prog(T.throwR, T.ko, (x) => x * x); S.bigRock.visible = t > T.lift && t < T.ko + 0.02;
    S.bigRock.scale.setScalar(Math.max(1e-3, 0.4 + lk * 0.75)); S.bigRock.position.set(0, A.lerp(G - 2.2 + lk * 11.0 + Math.sin(t * 6) * 0.08, chY.y, bf), A.lerp(rz, chY.z, bf)); S.bigRock.rotation.set(bf * 4 + t * 0.5, t * 0.6, 0);
    // debris: from the bomb and from the last rock; small bits at each boulder hit
    const deb = [[7.7, 5.2, 0.45, 'y'], [16.35, 5, 0.45], [T.boom, -4.8, 1], [25.35, 5, 0.45], [T.ko, 4.4, 1]].filter(([d]) => d <= t).pop(), da = deb ? t - deb[0] : 9;
    S.debris.forEach(({ m, v, spin }, i) => { const on = da < 1.7 && !ending && (deb[2] === 1 || i < 12); m.visible = on; if (!on) return; const k = deb[2], y0 = k === 1 ? 0 : 3, y = Math.max(0, y0 + v[1] * k * da - 9.8 * da * da); m.scale.setScalar(k === 1 ? 1 : 0.55); m.position.set(v[0] * da * 0.6 * k, G + 0.15 + y, deb[1] + v[2] * da * 0.6 * k); m.rotation.set(spin[0] * da, spin[1] * da, spin[2] * da); });
    S.cracks.forEach(({ m, t0 }) => { m.material.opacity = t > t0 && !ending ? Math.min(1, (t - t0) * 8) : 0; });

    // ================= wind: a tornado runs from the viewer to Red =================
    const W = WINDS.find(([a, b]) => t > a && t < b + 0.55), wk = W ? prog(W[0], W[0] + 0.15) * (1 - prog(W[1] + 0.15, W[1] + 0.55)) : 0;
    const wCrit = W && W[1] === T.crit2, ws = wCrit ? 1.35 : 0.9, wp = W ? prog(W[0], W[1], lin) + (W[1] === DODGE ? prog(W[1], W[1] + 0.55, lin) * 0.7 : 0) : 0, wz = A.lerp(yz - 1.8, W && W[1] === DODGE ? -5.6 : rz, wp);
    S.twist.forEach((m, i) => { m.visible = wk > 0.01; const h = i / 6; m.position.set(Math.sin(t * 9 + i) * 0.18, G + 0.3 + h * 6 * ws, wz + Math.cos(t * 9 + i) * 0.18); m.scale.setScalar((0.45 + h * 1.6) * ws); m.rotation.set(Math.PI / 2 + Math.sin(t * 7 + i) * 0.14, t * 16 + i * 1.3, 0); m.material.opacity = wk * 0.6; });
    for (let i = 0; i < fx.wind.count; i++) {
      if (wk < 0.01) { fx.wind.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.wind[i], h = (p0 + t * (0.9 + p1 * 0.6)) % 1, a = p2 * 6.28 + t * (14 - h * 5), rr = (0.4 + h * 1.7) * ws * (0.85 + p3 * 0.35);
      col.set(p1 < 0.35 ? 0xffffff : p1 < 0.75 ? 0x9affe0 : 0x4adcb0); fx.wind.set(i, Math.cos(a) * rr, G + 0.15 + h * 6.4 * ws, wz + Math.sin(a) * rr, 0.26 + p3 * 0.3, wk * 0.6 * Math.sin(Math.PI * Math.min(1, h + 0.1)), col);
    }
    fx.wind.commit();

    // ================= sword arc + trail =================
    const sw = SWORDS.find((s) => t > s - 0.07 && t < s + 0.3), ak = sw === undefined ? 0 : 1 - prog(sw + 0.04, sw + 0.3, lin), big = sw === T.crit1 ? 1.25 : 1;
    S.arcs.forEach((m, i) => { m.visible = ak > 0.01; if (!m.visible) return; const k = prog(sw - 0.07, sw + 0.06, lin); m.position.set(-0.7 - i * 0.05, red.root.position.y + 3.6, rz + 0.2); m.rotation.set(-0.2 - 0.9 * k, Math.PI / 2, 0, 'YXZ'); m.rotation.set(0, -Math.PI / 2, -0.55 + (1 - k) * 0.8); m.scale.setScalar(0.92 * big); m.material.opacity = ak * (i ? 0.5 : 0.75) * k; });
    // hammer shock: sparks ring handled by the splash; floor shake below
    // ================= hit splash =================
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ult' || ev[3] === 'ko') ? 1.8 : ev && ev[3] === 'pet' ? 0.5 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || i > fx.splash.count * sn || ending) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the shout =================
    S.rings.forEach((m, i) => { const u = (t - T.shout - i * 0.13) / 0.75; m.visible = u > 0 && u < 1; if (!m.visible) return; m.position.set(0, G + 4.3 - u * 0.6, rz + 1.2 + u * 9.5); m.scale.setScalar(0.4 + u * 3.0); m.material.opacity = 0.85 * (1 - u); });

    // ================= the ultimate: wind bomb =================
    const grow = prog(T.charge + 0.1, 21.3, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 8.9, you.root.position.z - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.0 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, G + 3, -4.8), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 24 : boom ? 110 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 5, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0x7affd0 : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, G + 3, -4.8); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.45 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, G + 0.12, -4.8); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    const smk = prog(T.boom + 0.05, T.boom + 0.4) * (1 - prog(T.reveal - 0.35, T.reveal + 0.5));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.5), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 22.6, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.7, 0.8, 0.78); fx.smoke.set(i, Math.cos(a) * rad, G + 0.4 + p2 * 6.2 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    const dusts = [[2.4, 0], [5.05, -1.5], [6.95, 5.6], [15.25, -1.5], [19.3, 6.8], [22.55, 7.2], [28.05, -1.5], [36.6, -7], [38.65, -1.5], [T.ko, 4.4], [T.koFall, 6.5]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.6 || ending) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, Math.cos(ang) * d, G + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[1] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.3 * (1 - a / 1.6), col);
    }
    fx.dust.commit();
    // speed lines behind the leaping critical slash
    for (let i = 0; i < fx.trail.count; i++) {
      const k = win(18.45, 19.35, 0.15); if (k < 0.01) { fx.trail.hide(i); continue; }
      const [p0, p1, p2] = ph.trail[i], u = (p0 + t * 3) % 1; col.set(p1 < 0.3 ? 0xfff0a0 : p1 < 0.7 ? 0xffa020 : 0xff3a10);
      fx.trail.set(i, (p1 - 0.5) * 1.6, red.root.position.y + 1 + p2 * 4, rz - u * 4.5, 0.6 * (1 - u), k * (1 - u) * 0.8, col);
    }
    fx.trail.commit();

    // ================= bursts, KO stars =================
    const bA = EVENTS.filter(([te, , , k]) => te <= t && (k === 'sword' || k === 'hammer' || k === 'crit' || k === 'ult' || k === 'ko')).pop(), bt = t >= T.win ? [T.win, 'red', 0, 'win'] : bA;
    kit.burstA.update(t, bt && !ending ? bt[0] : null, bt && bt[1] === 'red' ? new V3(rx, G, rz) : new V3(0, G, standing ? yz : 4.4), bt ? { sword: 0x8a3a08, hammer: 0x6a5e40, crit: bt[1] === 'you' ? 0xff7a20 : 0x5affc0, ult: 0x5affc0, ko: 0xffb060, win: 0xff3a3a }[bt[3]] : 0xffffff, bt ? { sword: 0.55, hammer: 0.55, crit: 1.3, ult: 2.2, ko: 1.8, win: 1.1 }[bt[3]] : 1);
    const bB = EVENTS.filter(([te, , , k]) => te <= t && (k === 'earth' || k === 'wind')).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, bB && bB[1] === 'red' ? new V3(rx, G, rz) : new V3(0, G, yz), bB && bB[3] === 'wind' ? 0x2a8a6a : 0x7a5020, 0.6);
    const sk = ending ? 0 : prog(T.koFall, T.koFall + 0.3); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, G + 2.2 + Math.sin(a * 2) * 0.15, yz + 5.0 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * Math.max(1e-3, sk)); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k));
    // [end time, from, to, easing]; a view = [pos, look, fov]. Stone pillars stand at radius 17.4: wide shots look in between them.
    const SHOTS = [
      [2.4, [[-5.0, 8.6, 20.5], [0.5, 3, 0], 50], [[-11.8, 4.0, 5.6], [0, 3.2, 0], 55], inOut],
      [4.45, [[-12.6, 2.4, -1.6], [0, 3.5, 0], 55], [[-11.6, 3.0, 0.2], [0, 3.5, 0.6], 53]],
      [6.6, [[-12.4, 3.8, 2.4], [0, 3.6, 0], 56], [[-11.4, 3.0, 0.8], [0, 3.4, -0.4], 53]],
      [8.95, [[-7.4, 6.6, -14.0], [0.2, 3.2, 2], 48], [[-7.8, 5.2, -11.6], [0, 3.0, 3.0], 47]],
      [10.95, [[-9.2, 5.6, 13.0], [-0.4, 3.0, -2.4], 48], [[-8.0, 4.0, 7.6], [-1.0, 3.2, -4.8], 46]],
      [13.85, [[-9.6, 3.4, 3.4], [-0.2, 3.5, -4.4], 50], [[-7.4, 3.2, 2.6], [-0.2, 3.6, -5.0], 50]],
      [15.6, [[-12.8, 2.2, 1.4], [0, 3.5, 0], 55], [[-11.6, 3.2, -0.8], [0, 3.5, 0], 54]],
      [16.98, [[-7.8, 6.2, -13.2], [0.2, 3.1, 2.4], 48], [[-8.0, 5.2, -11.4], [0, 3.0, 3.2], 47]],
      [18.05, [[-8.8, 5.4, 12.4], [-0.4, 3.0, -2.6], 48], [[-8.2, 4.4, 9.6], [-0.4, 3.0, -4.0], 47]],
      [20.2, [[-10.5, 1.6, -3.0], [0, 4.0, 1.0], 57], [[-9.6, 2.6, 0.6], [0, 3.6, 4.4], 55], A.ease.out],
      [21.45, [[-6.5, 1.4, -4.2], [0, 6.0, 6.6], 52], [[-7.5, 1.0, -5.4], [0, 7.9, 6.6], 56]],
      [22.85, [[-6.6, 10.0, 18.5], [0, 4.2, -2], 50], [[-6.4, 8.2, 16.4], [0, 3.0, -4], 46], A.ease.out],
      [24.85, [[-5.4, 3.0, 2.6], [0, 3.4, -6.6], 47], [[-3.6, 3.4, 0.0], [0, 3.9, -6.6], 44]],
      [25.88, [[-7.8, 4.6, -12.6], [0, 3.1, 2.8], 48], [[-7.4, 4.2, -11.4], [0, 3.0, 3.4], 47]],
      [26.9, [[-8.2, 4.6, 12.2], [-0.2, 3.0, -2.8], 48], [[-8.6, 4.2, 10.0], [-0.2, 3.0, -3.8], 47]],
      [28.9, [[-12.8, 2.0, -1.4], [0, 3.5, 0], 55], [[-11.4, 3.4, 1.4], [0, 3.4, 0], 54]],
      [31.05, [[-6.6, 3.2, 1.8], [0, 4.0, -5.2], 47], [[-4.4, 3.6, 0.2], [0, 4.9, -5.2], 45], inOut],
      [32.05, [[-5.6, 3.0, 6.6], [-0.2, 3.7, -4.6], 50], [[-6.4, 3.6, 9.2], [-0.4, 3.5, -4.2], 50], A.ease.out],
      [35.05, [[-6.0, 3.4, -2.6], [0, 3.4, 5.4], 46], [[-4.0, 3.7, -1.0], [0, 3.8, 5.4], 43]],
      [37.5, [[-11.0, 4.8, 11.0], [0, 3.2, -1.6], 50], [[-9.4, 3.4, 5.6], [0, 3.0, -5.4], 49], A.ease.out],
      [39.05, [[-12.6, 3.6, 1.6], [0, 3.5, 0], 55], [[-11.4, 2.4, -0.8], [0, 3.4, 0], 53]],
      [41.95, [[-14.0, 2.0, 0.6], [0, 3.6, 0], 55], [[-12.2, 1.6, -0.4], [0, 3.6, 0], 53]],
      [T.throwR - 0.05, [[-7.6, 1.6, 3.6], [0, 5.4, -4.2], 58], [[-8.6, 1.2, 4.6], [0, 6.2, -4.2], 60]],
      [T.win - 0.1, [[-14.2, 4.4, -2.0], [0, 4.4, 2.6], 57], [[-11.6, 3.8, 3.0], [0, 3.0, 6.4], 55], A.ease.out],
      [T.end, [[-6.2, 1.9, 5.4], [0, 4.4, -4.4], 48], [[-4.6, 2.8, 4.6], [0, 4.4, -4.4], 46]],
      [99, [[-0.9, 5.4, -8.4], [-0.9, 4.3, 8], 58], [[-0.9, 5.4, -6.9], [-0.9, 4.3, 8], 58]],
    ];
    const si = SHOTS.findIndex(([e]) => t < e), [s1, va, vb, se] = SHOTS[si], s0 = si ? SHOTS[si - 1][0] : 0, ck = prog(s0, Math.min(s1, DURATION), se || lin);
    const cp = c3(va[0], vb[0], ck), cl = c3(va[1], vb[1], ck);
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, k]) => s + (k !== 'ult' && k !== 'ko' ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.012), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(T.ko, 0.6, 0.9) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05 + roarK * 0.14 + win(T.lift, T.throwR, 0.4) * 0.05;
    camera.position.set(cp[0] + Math.sin(t * 61) * sh, cp[1] + Math.cos(t * 53) * sh, cp[2]);
    camera.fov = A.lerp(va[2], vb[2], ck); camera.updateProjectionMatrix(); camera.lookAt(...cl); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = A.lerp(Math.max(hp[who], tr[who]), next, prog(te + 0.3, te + 0.75)); hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1), blink = Math.sin(t * 9) > 0 ? 1 : 0;
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: hp.red < 40 && t < T.win ? blink : 0, used: t > T.shout }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 40 && t < T.win ? blink : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const a = t - n.t, life = n.kind === 'ko' ? 0.7 : n.kind === 'ult' || n.kind === 'crit' ? 1.5 : 0.95;
      if (a < 0 || a > life || ending || (s0 > n.t && t >= s0)) { n.item.set({ opacity: 0 }); continue; }
      v.set(0, G + (n.who === 'you' && !standing ? 3.4 : 5.2), n.who === 'red' ? rz : standing ? yz : bodyZ).project(camera);
      const side = n.who === 'red' ? -1 : 1, x = Math.min(900, Math.max(180, (v.x * 0.5 + 0.5) * 1080 + side * 70)), y = Math.min(1340, Math.max(560, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    }
    const fl = (t0, amp, d) => (t >= t0 ? amp * (1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.crit1, 0.45, 0.14), fl(T.boom, 0.85, 0.3), fl(T.crit2, 0.4, 0.14), fl(T.ko, 0.8, 0.22)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.same, 1.7, 2.8); pop(H.dodge, DODGE + 0.12, 10.9, { rot: -0.06 }); pop(H.crit[0], T.crit1, 20.1, { rot: -0.06 }); pop(H.crit[1], T.crit2, 37.3, { rot: 0.05 }); pop(H.ultT, 21.4, 22.6, { rot: 0.04 });
    pop(H.roarT, T.shout, 31.95, { rot: Math.sin(t * 60) * 0.03 - 0.05 }); pop(H.scaredT, 32.8, 34.8, { rot: Math.sin(t * 45) * 0.012 }); pop(H.duel, 39.2, 41.6); H.duel.set({ scale: H.duel.mesh.scale.x * (1 + 0.05 * Math.sin(t * 12)) });
    pop(H.ko, T.ko + 0.62, T.win - 0.32, { rot: -0.06 }); pop(H.winT, T.win, T.end - 0.3, { rot: -0.04 }); pop(H.left, 46.6 + 1.23, T.end - 0.3, { rot: -0.04 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
