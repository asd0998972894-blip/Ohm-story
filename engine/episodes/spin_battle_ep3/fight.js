// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, block, dodge, freeze and heal is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed bbd48671...), only timed here.
// Red (z < 0, left on screen): robot + ice + hammer + unicorn.  Viewer (z > 0, right): goblin + wind + shield + cat.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 73.9;
export const T = { charge: 33.9, throwB: 35.35, boom: 35.75, reveal: 37.6, six: 48.35, iceball: 58.0, ko: 59.9, koFall: 60.75, win: 61.6, up: 63.3, respect: 65.1, end: 66.4, you: 69.45, follow: 70.8, make: 71.9 };
const MAX = { red: 250, you: 170 };
const ROUND_AT = [0.2, 8.2, 14.9, 20.3, 21.4, 22.2, 23.5, 24.3, 25.4, 26.5, 30.85, 33.8, 40.75, 41.95, 44.2, 46.2, 49.0, 50.7, 52.7, 55.3];
// [time, who gets it, amount (0 = dodged / blocked, negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [3.4, 'red', -4, 'shield'], [7.3, 'you', -18, 'hammer'],
  [9.1, 'red', -13, 'wind'], [11.2, 'red', -2, 'cat'], [13.95, 'you', 0, 'ice', 'dodge'],
  [15.35, 'red', -4, 'shield'], [16.6, 'you', 0, 'hammer', 'block'], [19.0, 'red', 18, 'heal'],
  [20.6, 'red', -12, 'wind'], [20.85, 'red', -5, 'cat'], [21.2, 'you', -12, 'ice'],
  [21.65, 'red', -4, 'shield'], [22.05, 'you', -14, 'hammer'],
  [22.5, 'red', -11, 'wind'], [22.75, 'red', -3, 'cat'], [23.05, 'you', 0, 'ice', 'dodge'], [23.3, 'red', 18, 'heal'],
  [23.75, 'red', -5, 'shield'], [24.12, 'you', 0, 'hammer', 'dodge'],
  [24.6, 'red', -11, 'wind'], [24.85, 'red', -3, 'cat'], [25.2, 'you', -14, 'ice'],
  [25.65, 'red', -4, 'shield'], [26.02, 'you', -18, 'hammer'], [26.38, 'red', 18, 'heal'],
  [27.05, 'red', -14, 'wind'], [27.45, 'red', -3, 'cat'], [28.35, 'you', -15, 'ice', 'freeze'],
  [32.45, 'you', -15, 'hammer'],
  [35.75, 'red', -29, 'ult'], [39.75, 'you', -12, 'ice'], [40.35, 'red', 18, 'heal'],
  [41.1, 'red', -2, 'shield'], [41.6, 'you', -16, 'hammer'],
  [42.3, 'red', -13, 'wind'], [42.6, 'red', -4, 'cat'], [43.15, 'you', -16, 'ice', 'freeze'],
  [45.0, 'you', 0, 'hammer', 'block'], [45.85, 'red', 18, 'heal'],
  [46.6, 'red', -11, 'wind'], [46.95, 'red', -4, 'cat'], [47.6, 'you', -14, 'ice'],
  [49.45, 'red', -3, 'shield'], [50.2, 'you', 0, 'hammer', 'dodge'],
  [51.05, 'red', -9, 'wind'], [51.35, 'red', -4, 'cat'], [51.95, 'you', 0, 'ice', 'dodge'], [52.45, 'red', 18, 'heal'],
  [53.1, 'red', -11, 'crit'], [54.3, 'you', 0, 'hammer', 'block'],
  [56.75, 'red', -10, 'wind'], [57.3, 'red', -3, 'cat'], [59.9, 'you', -12, 'ice', 'ko'],
];
const by = (...k) => EVENTS.filter((e) => k.includes(e[3]));
const FROZEN = [[28.35, 32.45], [43.15, 45.0]];
const DODGES = EVENTS.filter((e) => e[4] === 'dodge'), BLOCKS = EVENTS.filter((e) => e[4] === 'block');

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
// where they stand: odd rounds are close combat, even rounds are fought at range; while the viewer is frozen Red walks up to them
const M = 1.75, L = 5;
const RED_Z = [[0, -9], [0.3, -9], [2.5, -M], [8.15, -M], [8.5, -L], [14.85, -L], [15.15, -M], [17.55, -M], [17.95, -L], [21.35, -L], [21.55, -M], [22.2, -M], [22.38, -L], [23.45, -L], [23.65, -M], [24.3, -M], [24.48, -L], [25.35, -L], [25.55, -M], [26.15, -M], [26.32, -L], [30.9, -L], [31.7, 1.5], [33.3, 1.5], [33.8, -L], [35.75, -L], [36.2, -L - 1.8], [38.6, -L - 1.8], [39.2, -L], [40.7, -L], [41.0, -M], [41.85, -M], [42.1, -L], [44.15, -L], [44.7, 1.5], [45.35, 1.5], [45.7, -L], [49.0, -L], [49.3, -M], [50.6, -M], [50.85, -L], [52.7, -L], [52.95, -M], [55.0, -M], [55.4, -L], [63.0, -L], [64.3, 0.7], [90, 0.7]];
const YOU_Z = [[0, 9], [0.3, 9], [2.5, M], [8.15, M], [8.5, L], [14.85, L], [15.15, M], [17.55, M], [17.95, L], [21.35, L], [21.55, M], [22.2, M], [22.38, L], [23.45, L], [23.65, M], [24.3, M], [24.48, L], [25.35, L], [25.55, M], [26.15, M], [26.32, L], [40.7, L], [41.0, M], [41.85, M], [42.1, L], [49.0, L], [49.3, M], [50.6, M], [50.85, L], [52.7, L], [52.95, M], [55.0, M], [55.4, L], [90, L]];
const moves = (keys) => { const run = [], hop = []; for (let i = 0; i < keys.length - 1; i++) { const [a, z0] = keys[i], [b, z1] = keys[i + 1]; if (z0 === z1) continue; (Math.abs(z1) < Math.abs(z0) || z1 > 0 !== z0 > 0 && b - a > 0.55 ? run : hop).push([a, b, Math.min(1.5, (b - a) * 3.4)]); } return { run, hop }; };
const MR = moves(RED_Z), MY = moves(YOU_Z);

// ---- poses
const legsWide = { hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
const P = {
  ready: { torso: [0.1, 0.25, 0], head: [0, -0.2, 0], shoulderL: [-1.0, 0, 0.3], elbowL: [-0.75, 0, 0], shoulderR: [-0.45, 0, -0.3], elbowR: [-1.1, 0, 0], hipL: [-0.3, 0, 0.08], kneeL: [0.4, 0, 0], hipR: [0.2, 0, -0.08], kneeR: [0.2, 0, 0] },
  bashW: { shoulderL: [0.1, 0, 0.5], elbowL: [-1.2, 0, 0], torso: [0, -0.55, 0], head: [0, 0.45, 0], shoulderR: [-0.7, 0, -0.3], ...legsWide },
  bash: { shoulderL: [-1.5, 0, -0.1], elbowL: [0, 0, 0], torso: [0.3, 0.5, 0], head: [-0.15, -0.4, 0], shoulderR: [0.5, 0, -0.4], ...legsWide },
  guard: { shoulderL: [-1.55, 0, -0.35], elbowL: [-0.35, 0, 0], torso: [0.3, 0.1, 0], head: [0.2, 0, 0], shoulderR: [-1.4, 0.5, 0], elbowR: [-1.0, 0, 0], ...legsWide },
  castW: { shoulderR: [0.6, 0, -0.55], elbowR: [-0.5, 0, 0], torso: [0, 0.4, 0], head: [0, -0.3, 0], shoulderL: [-0.6, 0, 0.4], elbowL: [-0.5, 0, 0], ...legsWide },
  cast: { shoulderR: [-1.5, 0, -0.05], elbowR: [0, 0, 0], torso: [0.12, -0.25, 0], head: [0, 0.05, 0], shoulderL: [-0.2, 0, 0.6], elbowL: [-0.5, 0, 0], ...legsWide },
  lean: { torso: [-0.2, 0, 0.4], head: [0, 0, -0.3], shoulderL: [-0.5, 0, 0.9], elbowL: [-0.5, 0, 0], shoulderR: [-0.3, 0, -1.2], hipR: [-0.4, 0, -0.35], kneeR: [0.5, 0, 0], hipL: [-0.1, 0, 0.1], kneeL: [0.6, 0, 0] },
  frozen: { shoulderL: [-0.45, 0, 0.45], elbowL: [-0.5, 0, 0], shoulderR: [-0.2, 0, -0.08], elbowR: [-0.9, 0, 0], torso: [0.05, 0, 0], head: [-0.1, 0, 0.08], hipL: [-0.15, 0, 0.04], kneeL: [0.25, 0, 0] },
  tired: { torso: [0.5, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.2, 0, 0], shoulderR: [-0.7, 0, -0.1], elbowR: [-0.2, 0, 0], hipL: [-0.4, 0, 0.12], kneeL: [0.6, 0, 0], hipR: [-0.4, 0, -0.12], kneeR: [0.6, 0, 0], hipsY: -0.15 },
  hamW: { shoulderR: [-2.95, 0, -0.25], elbowR: [-0.35, 0, 0], shoulderL: [-2.3, 0, 0.1], elbowL: [-0.6, 0, 0], torso: [-0.2, -0.2, 0], head: [0.05, 0.1, 0], ...legsWide },
  ham: { shoulderR: [-1.0, 0, 0.15], elbowR: [0, 0, 0], shoulderL: [-0.6, 0, 0.3], torso: [0.42, 0.15, 0], head: [-0.25, 0, 0], ...legsWide },
  iceW: { shoulderL: [0.6, 0, 0.55], elbowL: [-0.5, 0, 0], torso: [0, -0.4, 0], head: [0, 0.3, 0], shoulderR: [-0.3, 0, -0.3], ...legsWide },
  ice: { shoulderL: [-1.5, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0, -0.05, 0], shoulderR: [-0.1, 0, -0.4], ...legsWide },
  iceUp: { shoulderL: [-2.8, 0, 0.15], elbowL: [-0.1, 0, 0], torso: [-0.12, -0.15, 0], head: [-0.25, 0.1, 0], shoulderR: [-0.3, 0, -0.45], ...legsWide },
  rest: { shoulderR: [-0.25, 0, -0.25], elbowR: [-0.2, 0, 0], shoulderL: [0, 0, 0.12], torso: [0, -0.1, 0] },
  look: { shoulderR: [-0.25, 0, -0.25], elbowR: [-0.2, 0, 0], shoulderL: [-0.8, -0.35, 0.1], elbowL: [-1.5, 0, 0], head: [0.4, 0, 0], torso: [0.1, 0, 0] },
  charge: { shoulderL: [-2.85, 0, 0.2], shoulderR: [-2.85, 0, -0.2], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [0.2, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.35, 0, 0] },
  hurl: { shoulderL: [-1.3, 0, 0.05], shoulderR: [-1.3, 0, -0.05], torso: [0.5, 0, 0], head: [-0.4, 0, 0], hipL: [0.3, 0, 0.08], kneeL: [0.6, 0, 0], kneeR: [0.4, 0, 0] },
  brace: { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], ...legsWide },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
  thumbs: { shoulderL: [-1.35, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.25, 0, -0.25], elbowR: [-0.2, 0, 0], head: [0.12, 0, 0] },
  rubHead: { shoulderR: [-2.5, 0, -0.35], elbowR: [-1.7, 0, 0], head: [0.15, 0, -0.12], shoulderL: [-0.3, 0, 0.2], elbowL: [-0.4, 0, 0] },
};
// pose tracks are built from the event list: a = wind-up time, b = recovery time (longer when there is room for it)
const clean = (tr) => tr.sort((a, b) => a[0] - b[0]).filter((e, i, arr) => i === 0 || e[0] > arr[i - 1][0] + 1e-3);
function track(base, items) {
  const tr = [[0, base]]; items.sort((a, b) => a[0] - b[0]);
  items.forEach(([t, w, h, room], i) => {
    const prev = i ? items[i - 1][0] : -9, a = Math.min(room, (t - prev) * 0.45), next = items[i + 1]?.[0] ?? 999, b = Math.min(0.5, (next - t) * 0.5);
    if (t - prev > 1.0) tr.push([t - a - 0.12, base]);
    tr.push([t - a * 0.55, w], [t - Math.min(0.09, a * 0.3), w], [t, h], [t + b * 0.45, h], [t + b, base]);
  });
  return tr;
}
const cut = (tr, a, b, keys) => tr.filter(([t]) => t < a || t > b).concat(keys);
let TY = track(P.ready, [...by('shield', 'crit').map((e) => [e[0], P.bashW, P.bash, e[0] < 4 ? 0.7 : 0.35]), ...by('wind').map((e) => [e[0] - 0.2, P.castW, P.cast, 0.5]), ...BLOCKS.map((e) => [e[0] - 0.12, P.guard, P.guard, 0.5]), ...DODGES.map((e) => [e[0] - 0.05, P.ready, P.lean, 0.2])]);
TY = cut(TY, 28.4, 32.5, [[28.5, P.frozen], [32.42, P.frozen], [32.6, 'shocked'], [33.2, P.ready]]);
TY = cut(TY, 33.6, 36.4, [[33.7, P.ready], [34.15, P.charge], [35.2, P.charge], [35.42, P.hurl], [35.9, P.hurl], [36.3, P.ready]]);
TY = cut(TY, 36.9, 39.6, [[37.7, P.ready], [38.0, 'shocked'], [39.3, 'shocked'], [39.6, P.ready]]);
TY = cut(TY, 43.2, 45.1, [[43.3, P.frozen], [44.9, P.frozen], [45.05, P.guard], [45.3, P.guard]]);
TY = cut(TY, 47.7, 49.1, [[47.9, P.tired], [48.95, P.tired], [49.15, P.ready]]);
TY = cut(TY, 55.2, 56.2, [[55.45, P.tired], [56.1, P.tired], [56.25, P.ready]]);
TY = cut(TY, 57.6, 99, [[58.2, P.tired], [59.0, P.tired], [59.4, P.guard], [T.ko, P.guard], [T.koFall, P.lying], [T.up, P.lying], [64.1, P.tired], [64.7, P.tired], [T.respect, 'victory'], [66.4, 'victory']]);
TY = clean(TY);
let TR = track('fightReady', [...by('hammer').map((e) => [e[0], P.hamW, P.ham, e[0] < 8 || Math.abs(e[0] - 32.45) < 0.1 ? 0.9 : 0.55]), ...by('ice').filter((e) => e[4] !== 'ko').map((e) => [e[0] - 0.4, P.iceW, P.ice, 0.4])]);
TR = cut(TR, 3.6, 6.2, [[4.1, 'fightReady'], [4.45, P.look], [5.6, P.look], [5.95, 'fightReady'], [6.35, P.hamW]]);
TR = cut(TR, 11.6, 12.9, [[11.7, 'fightReady'], [12.0, P.look], [12.7, P.look], [12.95, 'fightReady']]);
TR = cut(TR, 18.1, 19.9, [[18.2, 'fightReady'], [18.6, 'victory'], [19.6, 'victory'], [19.95, 'fightReady']]);
TR = cut(TR, 34.6, 38.9, [[34.7, 'fightReady'], [35.2, 'alert'], [35.65, P.brace], [36.7, P.brace], [37.3, P.rest], [38.7, P.rest], [38.95, 'fightReady']]);
TR = cut(TR, 57.7, 99, [[57.8, 'fightReady'], [58.2, P.iceUp], [59.35, P.iceUp], [59.55, P.ice], [60.2, P.ice], [60.8, P.rest], [T.win - 0.1, P.rest], [T.win + 0.2, 'victory'], [62.7, 'victory'], [63.1, P.rest], [64.5, P.rest], [64.9, P.thumbs], [90, P.thumbs]]);
TR = clean(TR);

const HITCOL = { shield: 0xffd23a, crit: 0xffe14a, wind: 0x9affda, cat: 0xffb060, hammer: 0xff8a5a, ice: 0x9ae4ff, ult: 0xffc040 };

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
function hpPanel(hud, { x, y, name, color, icons, flip, bonus = null }) {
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
      if (bonus) { g.font = `bold 27px ${THAI_FONT}`; g.fillStyle = '#ffe14a'; g.textAlign = 'center'; g.fillText(bonus, 205, 39); }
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
    const you = createViewer({ name: '@ปองคุณ', accent: VIEWER_ACCENTS.yellow }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      robot: F.robotKit(red), hammer: F.hammerKit(red, 'R'), uni: F.unicornKit(red), auraR: F.createAura(scene, red, { seed: 8 }),
      goblin: F.goblinKit(you), shield: F.shieldKit(you), cat: F.catKit(you, { size: 1.0 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }), block: F.iceBlock(scene, { w: 3.5, h: 6.7, d: 2.7 }),
    };
    scene.attach(kit.uni.group); scene.attach(kit.cat.group);                                    // pets run around on their own

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 340), frost: F.createParticles(scene, 200), heal: F.createParticles(scene, 170), splash: F.createParticles(scene, 170), smoke: F.createParticles(scene, 200, { soft: true }), dust: F.createParticles(scene, 110, { soft: true }), pull: F.createParticles(scene, 150) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    // flying icicles (a volley of 7; the last one of the fight is a giant one)
    const mIce = new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x4ab0f0, emissiveIntensity: 0.7, roughness: 0.15 });
    const spikes = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.7, 6), mIce); m.castShadow = true; scene.add(m); return { m, o: [(r() - 0.5) * 1.6, (r() - 0.5) * 2.2, i * 0.045] }; });
    const giant = new THREE.Group(); { const c = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.2, 7), mIce); c.rotation.x = Math.PI / 2; giant.add(c); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 5), mIce), a = i / 9 * 6.283; s.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, -1.4); s.rotation.set(1.1 * Math.sin(a) + 0.5, 0, -1.1 * Math.cos(a)); giant.add(s); } giant.add(F.glowSprite(0x6ac8ff, 4)); } scene.add(giant);
    const iceLight = new THREE.PointLight(0x7ad0ff, 0, 24, 1.3); scene.add(iceLight);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d5a5c, roughness: 0.95 });
    const mkDebris = (n, mat, sp) => Array.from({ length: n }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.3 + r() * 0.5, 0.3 + r() * 0.35, 0.3 + r() * 0.5, 1, 0.05), mat); m.castShadow = true; m.visible = false; scene.add(m); return { m, v: [(r() - 0.5) * sp, 5 + r() * 8, (r() - 0.5) * sp], y0: r() * 5, spin: [r() * 9, r() * 9, r() * 9] }; });
    const debris = mkDebris(20, debrisMat, 13), shards = mkDebris(26, mIce, 11);
    const crackMat = new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), crackMat); crack.rotation.x = -Math.PI / 2; crack.position.set(0, ARENA_TOP + 0.02, -5); crack.renderOrder = 2; scene.add(crack);
    // the power bomb and its explosion shell
    const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd86a).multiplyScalar(1.3) })), F.glowSprite(0xffa020, 3.2)); scene.add(bomb);
    const bombLight = new THREE.PointLight(0xffb040, 0, 30, 1.2); scene.add(bombLight);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb040).multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(shell);
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); wave.rotation.x = -Math.PI / 2; scene.add(wave);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['🤖', '❄️', '🔨', '🦄', '👊'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ปองคุณ', color: '#ffd23a', icons: ['👺', '🌪️', '🛡️', '🐱', '💣'], flip: true, bonus: 'ตีแรง +14%' });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(i === 19 ? 'รอบสุดท้าย! 20' : `รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: i === 19 ? 'rgba(150,16,20,0.95)' : 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { shield: ['#ffe27a', 116], hammer: ['#ff9a7a', 138], wind: ['#a8ffe0', 122], cat: ['#ffd08a', 92], ice: ['#a8e8ff', 130], crit: ['#ffe14a', 160], ult: ['#ffd86a', 200], heal: ['#ff9ae0', 104] };
    const nums = EVENTS.map(([t, who, amt, kind, how], i) => {
      const [color, size] = style[kind], miss = amt === 0;
      const s = how === 'dodge' ? 'หลบ!' : how === 'block' ? 'กันได้!' : kind === 'heal' ? `+${amt}` : `${amt}`;
      return { t, who, kind, how, i, item: hud.add(textCanvas(s, { size: miss ? 124 : size, color: how === 'block' ? '#ffd23a' : miss ? '#ffffff' : color, stroke: '#140606', strokeWidth: (miss ? 124 : size) / 8 }), { z: 6, opacity: 0 }) };
    });
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crit = big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 });
    const ultT = big('💣 ระเบิดพลัง!', { size: 140, color: '#ffe08a', stroke: '#3a1a00', strokeWidth: 22, y: 470 });
    const iceT = [0, 1].map(() => big('❄️ โดนแช่แข็ง!', { size: 120, color: '#c8f2ff', stroke: '#06283a', strokeWidth: 20, y: 470 }));
    const left = big('เหลือ 177', { size: 170, color: '#ffffff', stroke: '#7a0a0a', strokeWidth: 26, y: 470 });
    const six = big('HP 6', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const last = big('รอบสุดท้าย!', { size: 160, color: '#ffe14a', stroke: '#5a0a0a', strokeWidth: 24, y: 470 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('เรดชนะ!', { size: 180, color: '#ff6a5a', stroke: '#2a0404', strokeWidth: 26, y: 1490 });
    const heart = big('ใจโคตรสู้!', { size: 170, color: '#ffe14a', stroke: '#2a1a00', strokeWidth: 26, y: 480 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, fx, ph, spikes, giant, iceLight, debris, shards, crack, bomb, bombLight, shell, wave, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, crit, ultT, iceT, left, six, last, ko, winT, heart, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    const HK = { shield: 0.45, crit: 0.9, cat: 0.35, wind: 0.8, hammer: 1.3, ice: 1, ult: 0.5 };
    const kick = (who) => EVENTS.reduce((s, [te, w, amt, kind]) => s + (w === who && amt < 0 && t >= te && t < te + 0.6 ? HK[kind] * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you'), pushB = BLOCKS.reduce((s, [te]) => s + (t >= te && t < te + 0.6 ? Math.exp(-(t - te) * 7) : 0), 0);
    const frozen = FROZEN.some(([a, b]) => t >= a + 0.1 && t < b);

    // ================= Red =================
    const rz = kn(t, RED_Z) - kR * 0.5 - pushB * 0.4;
    red.root.position.set(ending ? 2.6 : 0, ARENA_TOP + hopY(MR.hop), ending ? 9.8 : rz); red.root.rotation.set(0, ending ? Math.PI : -0.5 * win(T.win - 0.3, 63.2, 0.4) - 0.7 * prog(64.6, 65.0), 0);
    let pR = A.blendPose(A.poseAt(TR, t), A.walk(t, { run: t < 60, speed: 2.1 }), running(MR.run));
    if (ending) pR = P.rest;
    pR = A.addPose(A.addPose(pR, A.idle(t + 1.3, 0.7)), { torso: [-0.35 * kR, 0.25 * kR, 0], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    red.setExpression(ending ? 'smirk' : t < 3.3 ? 'determined' : t < 5.8 ? 'smirk' : t < 8.2 ? 'angry' : t < 11.0 ? 'surprised' : t < 12.9 ? 'smirk' : t < 14.0 ? 'determined' : t < 15 ? 'surprised' : t < 16.7 ? 'angry' : t < 17.8 ? 'surprised' : t < 20.2 ? 'happy' : t < 28.4 ? 'angry' : t < 30.9 ? 'smirk' : t < 33.8 ? 'angry' : t < 36.8 ? 'surprised' : t < 39.2 ? 'smirk' : t < 45.0 ? 'angry' : t < 46.2 ? 'surprised' : t < 48.9 ? 'smirk' : t < 50.2 ? 'angry' : t < 50.9 ? 'surprised' : t < 51.95 ? 'angry' : t < 55.3 ? 'surprised' : t < T.win ? 'determined' : 'happy', A.isBlinking(t, 2));
    kit.robot.set(1, t); kit.hammer.set(1);
    kit.auraR.update(t, { ice: ending ? 0.25 : 0.4 + 0.6 * Math.max(0, ...by('ice').map(([te]) => win(te - 0.8, te + 0.2)), win(T.iceball, 59.8)) });

    // ================= the viewer =================
    const HALF = 3.1, FLAT = 0.68, dz = DODGES.filter((e) => e[3] === 'hammer'), dx = DODGES.filter((e) => e[3] === 'ice');
    const side = (list, a, b) => list.reduce((m, [te]) => Math.max(m, prog(te - a, te, A.ease.out) * (1 - prog(te + b, te + b + 0.25))), 0);
    const dodgeZ = side(dz, 0.16, 0.18), dodgeX = side(dx, 0.2, 0.15);
    let yy = hopY(MY.hop) + Math.sin(Math.PI * Math.min(1, Math.max(dodgeZ, dodgeX))) * 0.8, yz = kn(t, YOU_Z) + dodgeZ * 2.6, yx = dodgeX * -2.3, th = 0;
    const up = prog(T.charge, 34.7) * (1 - prog(35.8, 36.4, (x) => x * x)); yy += up * (2.6 + Math.sin(t * 5) * 0.12);
    if (t >= T.ko && t < T.up) { const k = prog(T.ko, T.koFall, lin); th = Math.PI / 2 * k * k; const cy = A.lerp(HALF, FLAT, k * k) + Math.sin(Math.PI * k) * 1.8, cz = 5 + k * 2.2; yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    else if (t >= T.up && t < 64.2) { const k = prog(T.up, 64.1); th = Math.PI / 2 * (1 - k); const cy = A.lerp(FLAT, HALF, k), cz = A.lerp(7.2, L, k); yy = cy - HALF * Math.cos(th); yz = cz - HALF * Math.sin(th); }
    yy += t > T.koFall && t < T.koFall + 0.3 ? Math.sin(Math.PI * (t - T.koFall) / 0.3) * 0.35 : 0;
    if (ending) { yy = 0; yz = 9.8; yx = -4.4; th = 0; }
    const standing = th < 0.05;
    you.root.position.set(yx, ARENA_TOP + yy, yz + (standing && !frozen ? kY * 0.6 + pushB * 0.5 : 0)); you.root.rotation.set(th, Math.PI + (ending ? 0 : 0.8 * prog(64.6, 65.1)), 0); you.root.visible = t < T.you + 0.12; if (t >= T.you + 0.12) you.root.position.y = -30;
    let pY = A.blendPose(A.poseAt(TY, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(MY.run));
    if (ending) pY = P.rubHead;
    const shiver = frozen ? 0.012 : (t > 47.7 && t < 49) || (t > 57.7 && t < 59.3) ? 0.03 : 0;
    pY = A.addPose(standing && !frozen ? A.addPose(pY, A.idle(t, (t > 47.7 && t < 49) || (t > 57.7 && t < 59.4) ? 2 : 0.7)) : pY, { torso: frozen ? [0, 0, Math.sin(t * 55) * shiver] : [-0.35 * kY, -0.25 * kY, Math.sin(t * 55) * shiver], head: frozen ? [0, 0, 0] : [-0.4 * kY, 0, -0.15 * kY] });
    you.setPose(pY);
    you.setExpression(ending ? 'happy' : t < 3.4 ? 'angry' : t < 5.8 ? 'surprised' : t < 8.2 ? (t < 7.2 ? 'scared' : 'sad') : t < 11.1 ? 'determined' : t < 13 ? 'surprised' : t < 13.9 ? 'scared' : t < 14.9 ? 'happy' : t < 16.5 ? 'determined' : t < 17.8 ? 'happy' : t < 20.2 ? 'surprised' : t < 28.3 ? 'angry' : t < 33.4 ? 'scared' : t < 36.4 ? 'angry' : t < 37.6 ? 'happy' : t < 39.8 ? 'scared' : t < 43.1 ? 'determined' : t < 45 ? 'scared' : t < 47.5 ? 'determined' : t < 49 ? 'sad' : t < 50.1 ? 'determined' : t < 52.6 ? 'happy' : t < 54 ? 'angry' : t < 55.3 ? 'happy' : t < 58.2 ? 'determined' : t < T.koFall ? 'scared' : t < 64.6 ? 'sad' : 'happy', t > T.koFall && t < 63.2 ? true : frozen ? false : A.isBlinking(t));
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + (standing ? 5.4 : 3), you.root.position.z - 3.0); S.faceLight.intensity = 7 * A.clamp01((Math.abs(yz - rz) - 3) / 3);
    if (ending) { S.faceLight.position.set(-2.2, 6.2, 3.2); S.faceLight.intensity = 9; }
    kit.goblin.set(1, frozen ? 0 : t); kit.shield.set(you.root.visible ? 1 : 0, { push: pushB * -0.2 });
    you.tag.visible = standing && !ending && !frozen && (t < 1.1 || (t > 12.9 && t < 14.8) || t > 64.2); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55);
    kit.auraY.update(t, { wind: ending ? 0.2 : !standing || frozen ? 0 : 0.4 + 0.6 * Math.max(0, ...by('wind').map(([te]) => win(te - 0.6, te + 0.5)), win(T.charge, 35.8)) });

    // ice block around the frozen viewer; it shatters on the hammer blow
    const fk = Math.max(0, ...FROZEN.map(([a, b]) => (t < b ? prog(a, a + 0.35, lin) : 0))); kit.block.set(fk); kit.block.group.position.set(0, ARENA_TOP, L);
    const shat = FROZEN.map(([, b]) => b).concat([T.ko]).filter((b) => b <= t).pop();
    S.shards.forEach(({ m, v, y0, spin }) => { const a = shat ? t - shat : 9, on = a < 1.5 && !ending; m.visible = on; if (!on) return; m.position.set(v[0] * a * 0.7, ARENA_TOP + Math.max(0.12, y0 + v[1] * a * 0.6 - 9.8 * a * a), L + v[2] * a * 0.7); m.rotation.set(spin[0] * a, spin[1] * a, spin[2] * a); m.scale.setScalar(1 - prog(shat + 1.1, shat + 1.5)); });

    // ================= pets =================
    let ux = 3.0, uz = rz - 1.4, uy = 0; const healK = Math.max(0, ...by('heal').map(([te]) => win(te - (te < 20 ? 1.1 : 0.3), te + 0.6, 0.2))); let uRun = running(MR.run);
    if (t > T.win && !ending) uy = Math.abs(Math.sin((t - T.win) * 5)) * 0.35 * (1 - prog(62.8, 63.1));
    if (ending) { ux = 0.95; uz = 13.0; uRun = 0; }
    kit.uni.group.position.set(ux, ARENA_TOP + uy, uz); kit.uni.group.rotation.set(0, ending ? Math.PI : -0.5 * (healK > 0 ? 1 : 0.2), 0); kit.uni.set(1, t, { run: uRun, heal: healK });
    // cat: beside its owner; dashes at Red, leaps, scratches, comes back
    const sit = prog(60.0, 60.7), home = [t >= T.ko ? A.lerp(-2.2, 2.1, sit) : -2.2 - dodgeX * 2.2, t >= T.ko ? A.lerp(5.6, 7.6, sit) : yz + 0.6 + dodgeX * 1.2]; let cx = home[0], cz = home[1], cy = 0, cRun = t < T.ko ? running(MY.run) : win(60.0, 60.7), pounce = 0, cYaw = Math.PI;
    for (const [te] of by('cat')) {
      const slow = te === 11.2, a = te - (slow ? 0.75 : 0.32), b = te + (slow ? 0.5 : 0.12), c = b + (slow ? 0.8 : 0.3); if (t < a || t > c) continue;
      const k = t < te ? prog(a, te, (x) => x * x * 0.4 + x * 0.6) : t < b ? 1 : 1 - prog(b, c); cx = A.lerp(home[0], -0.5, k); cz = A.lerp(home[1], rz + 1.7, k); cRun = 1; cYaw = t > b ? 0 : Math.PI;
      const j = t < te ? prog(te - (slow ? 0.35 : 0.2), te, A.ease.out) : 1 - prog(b, b + 0.2, (x) => x * x); cy = j * 2.3; pounce = j;
    }
    if (ending) { cx = -2.9; cz = 5.4; cy = 0; cRun = 0; cYaw = Math.PI; }
    kit.cat.group.position.set(cx, ARENA_TOP + cy, cz); kit.cat.group.rotation.set(0, t > 60.6 && !ending ? -1.9 : cYaw, 0); kit.cat.set(1, t, { run: cRun, pounce });

    // ================= wind stream: a spinning tornado from the viewer's right hand =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'R').getWorldPosition(new V3());
    const chR = new V3(0, ARENA_TOP + 3.6, rz + 0.5), chY = new V3(yx, you.root.position.y + (standing ? 3.4 : 1.6), yz - 0.5);
    const wd = by('wind').map(([te]) => [te - 0.25, te + (te === 9.1 ? 0.7 : 0.3)]).find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!wd) { fx.stream.hide(i); continue; }
      const [a, b] = wd, [p0, p1, p2] = ph.stream[i], u = (t * 2.4 + p0) % 1;
      if (u > (t - a) / 0.25 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const ang = t * 26 + u * 14 + p1 * 6.28, rad = (0.25 + u * 1.9) * (0.75 + 0.25 * p2); col.set(p2 < 0.3 ? 0xffffff : p2 < 0.7 ? 0xbffff0 : 0x62e8c4);
      fx.stream.set(i, A.lerp(hY.x, 0, u) + Math.cos(ang) * rad, A.lerp(hY.y, chR.y, u) + Math.sin(ang) * rad, A.lerp(hY.z, chR.z, u), 0.3 + p2 * 0.35, 0.6, col);
    }
    fx.stream.commit();

    // ================= ice volley: icicles from Red's left hand =================
    const vol = by('ice').filter((e) => e[4] !== 'ko' && t > e[0] - 0.42 && t < e[0] + 0.3).pop();
    S.spikes.forEach(({ m, o }) => {
      if (!vol) { m.visible = false; return; }
      const miss = vol[4] === 'dodge', u = (t - (vol[0] - 0.4) - o[2]) / 0.34; m.visible = u > 0 && u < (miss ? 1.7 : 1); if (!m.visible) return;
      m.position.set(A.lerp(hR.x, o[0], u), A.lerp(hR.y, ARENA_TOP + 3.3 + o[1], u) + Math.sin(Math.PI * Math.min(1, u)) * 0.3, A.lerp(hR.z, L, u)); m.rotation.set(Math.PI / 2, 0, 0); m.scale.setScalar(Math.min(1, u * 5));
    });
    const gk = prog(T.iceball, 59.2, A.ease.out), gu = prog(59.5, T.ko, (x) => x * x); S.giant.visible = t > T.iceball && t < T.ko;
    if (S.giant.visible) { S.giant.position.set(A.lerp(hR.x, 0, gu), A.lerp(hR.y + 2.2, ARENA_TOP + 3.6, gu), A.lerp(hR.z, L - 1, gu)); S.giant.scale.setScalar(Math.max(1e-3, gk * (1 + Math.sin(t * 24) * 0.03))); S.giant.rotation.set(0.15 * (1 - gu), 0, t * 5); }
    const ia = EVENTS.filter((e) => e[3] === 'ice' && e[0] <= t && e[1] === 'you' && e[2] < 0).pop(), ib = ia ? t - ia[0] : 9;
    S.iceLight.position.set(S.giant.visible ? -2 : chY.x - 1, S.giant.visible ? S.giant.position.y : 4, S.giant.visible ? S.giant.position.z + 1 : chY.z - 2.5); S.iceLight.intensity = S.giant.visible ? gk * 18 : Math.max(50 * Math.exp(-ib * 6), fk * 8);
    // frost: sucked into the giant icicle, trails the volley, drifts off the ice block
    for (let i = 0; i < fx.frost.count; i++) {
      const [p0, p1, p2, p3] = ph.frost[i]; col.set(p3 < 0.4 ? 0xffffff : p3 < 0.75 ? 0xa8ecff : 0x58b8ff);
      if (S.giant.visible) { const u = (t * 1.5 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 5.5 * (1 - u) + 0.5, k = gk * (1 - gu * 0.5); fx.frost.set(i, S.giant.position.x + Math.cos(a) * rr, S.giant.position.y + (p2 - 0.5) * 6 * (1 - u), S.giant.position.z + Math.sin(a) * rr, 0.3, k * u, col); }
      else if (vol && t < vol[0]) { const u = (t - vol[0] + 0.4) / 0.4 * p0; fx.frost.set(i, A.lerp(hR.x, 0, u) + (p1 - 0.5) * 1.6, A.lerp(hR.y, 3.8, u) + (p2 - 0.5) * 1.6, A.lerp(hR.z, L, u), 0.3 + p3 * 0.3, 0.7, col); }
      else if (fk > 0.05) { const u = (t * 0.5 + p0) % 1, a = p1 * 6.28; fx.frost.set(i, Math.cos(a) * (1.8 + p2), ARENA_TOP + p2 * 6.5 * fk - u * 0.6, L + Math.sin(a) * (1.5 + p2), 0.2 + p3 * 0.15, 0.8 * Math.sin(Math.PI * u), col); }
      else fx.frost.hide(i);
    }
    fx.frost.commit();

    // ================= unicorn heal: rainbow sparkles arc from the horn and spiral up around Red =================
    const RB = [0xff5a7a, 0xffa03c, 0xffe04a, 0x5ae08a, 0x4ab8ff, 0xd070ff], horn = kit.uni.horn.getWorldPosition(new V3());
    for (let i = 0; i < fx.heal.count; i++) {
      if (healK < 0.01 || ending) { fx.heal.hide(i); continue; }
      const [p0, p1, p2] = ph.heal[i]; col.set(RB[i % 6]);
      if (p2 < 0.35) { const u = (t * 1.8 + p0) % 1; fx.heal.set(i, A.lerp(horn.x, 0, u) + (p1 - 0.5) * 0.4, A.lerp(horn.y, 4.2, u) + Math.sin(Math.PI * u) * 1.4, A.lerp(horn.z, rz, u), 0.4, healK, col); }
      else { const u = (t * 0.9 + p0) % 1, a = p1 * 6.28 + u * 7; fx.heal.set(i, Math.cos(a) * 1.7, ARENA_TOP + u * 7, rz + Math.sin(a) * 1.7, 0.42 * (1 - u * 0.5), healK * Math.sin(Math.PI * u), col); }
    }
    fx.heal.commit();

    // splash at each hit; a block throws golden sparks off the shield
    const ev = EVENTS.filter(([te, , amt, , how]) => (amt < 0 || how === 'block') && te <= t).pop(), sa = ev ? t - ev[0] : 9, SN = { cat: 0.4, shield: 0.6, crit: 1.7, ult: 1.8, hammer: 1.2 }, sn = ev ? SN[ev[3]] ?? 1 : 1;
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75 || ending || i > fx.splash.count * sn) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], bl = ev[4] === 'block', at = ev[1] === 'red' ? chR : bl ? new V3(0, chY.y + 0.4, yz - 1.5) : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(bl ? 0xffd23a : HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();

    // ================= the ultimate: power bomb =================
    const grow = prog(T.charge + 0.1, 35.1, A.ease.out), fly = prog(T.throwB, T.boom, (x) => x * x), top = new V3(0, you.root.position.y + 9.2, yz - 0.4);
    S.bomb.visible = t > T.charge + 0.1 && t < T.boom; S.bomb.scale.setScalar(Math.max(1e-3, grow * 3.1 * (1 + Math.sin(t * 24) * 0.04)));
    S.bomb.position.lerpVectors(top, new V3(0, ARENA_TOP + 3, -5), fly); S.bombLight.position.copy(S.bomb.position); S.bombLight.position.x -= 2.5;
    const ba = t - T.boom, boom = ba > 0 && ba < 1.4;
    S.bombLight.intensity = S.bomb.visible ? grow * 26 : boom ? 120 * Math.exp(-ba * 5) : 0;
    for (let i = 0; i < fx.pull.count; i++) {
      const k = win(T.charge, T.throwB, 0.2); if (k < 0.01) { fx.pull.hide(i); continue; }
      const [p0, p1, p2] = ph.pull[i], u = (t * 1.6 + p0) % 1, a = p1 * 6.28 + u * 3, rr = 7 * (1 - u) + 0.8, y = (p2 - 0.6) * 9 * (1 - u);
      col.set(i % 3 ? 0xffc040 : 0xffffff); fx.pull.set(i, S.bomb.position.x + Math.cos(a) * rr, S.bomb.position.y + y, S.bomb.position.z + Math.sin(a) * rr, 0.3, k * u, col);
    }
    fx.pull.commit();
    S.shell.visible = S.wave.visible = boom; const bs = A.ease.out(A.clamp01(ba / 0.8));
    S.shell.position.set(0, ARENA_TOP + 3, -5); S.shell.scale.setScalar(1 + bs * 7); S.shell.material.opacity = 0.5 * (1 - A.clamp01(ba / 0.8));
    S.wave.position.set(0, ARENA_TOP + 0.12, -5); S.wave.scale.setScalar(1 + bs * 14); S.wave.material.opacity = 0.9 * (1 - A.clamp01(ba / 0.9));
    S.crack.material.opacity = ba > 0 && !ending ? Math.min(1, ba * 8) : 0;
    S.debris.forEach(({ m, v, spin }) => { const on = ba > 0 && ba < 1.9; m.visible = on; if (!on) return; const y = Math.max(0, v[1] * ba - 9.8 * ba * ba); m.position.set(v[0] * ba * 0.6, ARENA_TOP + 0.15 + y, -5 + v[2] * ba * 0.6); m.rotation.set(spin[0] * ba, spin[1] * ba, spin[2] * ba); });
    const smk = prog(T.boom + 0.05, T.boom + 0.5) * (1 - prog(T.reveal - 0.15, T.reveal + 0.9));
    for (let i = 0; i < fx.smoke.count; i++) {
      if (smk < 0.01) { fx.smoke.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.smoke[i], open = prog(T.reveal - 0.4, T.reveal + 0.6), rad = (0.4 + p0 * 5) * (0.5 + 0.5 * prog(T.boom, 36.8, A.ease.out)) + open * 4, a = p1 * 6.28 + t * 0.15 * (p2 - 0.5);
      col.setRGB(0.8, 0.72, 0.62); fx.smoke.set(i, Math.cos(a) * rad, ARENA_TOP + 0.4 + p2 * 6.6 + Math.sin(t * 0.7 + p3 * 6) * 0.3, -6 + Math.sin(a) * rad, 2 + p3 * 1.8, smk * 0.2, col);
    }
    fx.smoke.commit();
    // dust: hammer blows and the final fall
    const dusts = [...by('hammer').map((e) => [e[0], 0, e[0] === 32.45 || e[0] === 45.0 ? 4 : 1.4]), [T.koFall, 0, 7]].sort((a, b) => a[0] - b[0]).filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts ? t - dusts[0] : 9; if (a > 1.4 || ending) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.8 + p1 * 3.4);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.28 * (1 - a / 1.4), col);
    }
    fx.dust.commit();

    // ================= bursts, KO stars =================
    const BC = { shield: [0x6a5010, 0.4], hammer: [0x8a3010, 0.65], wind: [0x2a7a60, 0.55], ice: [0x2a70a0, 0.65], crit: [0xffd23a, 1.0], ult: [0xffb040, 2.2], heal: [0xa040a0, 0.55], cat: [0x6a4010, 0.3] };
    const upd = (b, who) => { const e = EVENTS.filter((e) => e[1] === who && e[0] <= t && !(e[4] === 'dodge')).pop(); if (!e || ending) return b.update(t, null, chR); const c = e[4] === 'ko' ? [0x9ae4ff, 1.4] : e[4] === 'block' ? [0xa08020, 0.6] : BC[e[3]]; b.update(t, e[0], new V3(0, ARENA_TOP, who === 'red' ? rz : e[4] === 'ko' ? 5 : yz), c[0], c[1]); };
    upd(kit.burstA, 'red'); upd(kit.burstB, 'you');
    const sk = prog(T.koFall, T.koFall + 0.3) * (1 - prog(T.up, T.up + 0.2)); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.2, ARENA_TOP + 2.3 + Math.sin(a * 2) * 0.15, yz + 5.4 + Math.sin(a) * 1.2); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k)), C = (pos, look, fov) => ({ pos, look, fov });
    const SIDE = [C([-13, 3.0, 1.0], [0, 3.8, 0], 56), C([-12, 3.4, -0.6], [0, 3.8, 0], 55)], LOW = [C([-12.6, 1.6, -1.2], [0, 4.0, 0], 57), C([-11.8, 2.0, 0.8], [0, 4.0, 0], 56)];
    const BY = [C([-6.0, 7.6, 15.5], [0, 3.1, -1.5], 47), C([-6.0, 6.8, 14.2], [0, 3.1, -1.8], 46)], BR = [C([-5.2, 7.8, -15.4], [0.2, 3.1, 1.0], 47), C([-5.2, 7.0, -14.4], [0.2, 3.1, 1.4], 46)];
    const FRZ = [C([-6.8, 3.2, -4.4], [0, 3.6, 5], 46), C([-5.4, 4.0, -3.6], [0, 3.8, 5], 44)];
    const CAMS = [
      [0, C([-5.0, 8.6, 20.5], [0.5, 3, 0], 50), C([-11.8, 4.0, 5.6], [0, 3.4, 0], 55), inOut], [2.45, ...SIDE],
      [5.65, C([-11.4, 1.6, 3.4], [0, 4.4, 0], 57), C([-11.8, 2.4, 1.6], [0, 3.6, 0.4], 56)], [8.2, ...BY],
      [10.0, C([-9.4, 2.6, 1.6], [0, 3.5, -4.0], 52), C([-8.2, 3.2, 2.0], [0, 4.0, -5.0], 50)], [12.9, ...BR], [14.8, ...LOW],
      [17.55, C([-7.6, 4.4, 4.6], [0.9, 3.5, -5.4], 50), C([-6.2, 4.2, 3.2], [0.9, 3.7, -5.6], 49)],
      [20.25, ...BY], [21.4, ...SIDE], [22.25, ...BR], [23.5, ...LOW], [24.35, ...BY], [25.4, ...SIDE], [26.4, ...BR], [28.6, ...FRZ],
      [30.85, C([-12.4, 2.4, -0.6], [0, 3.6, 0.6], 57), C([-11.2, 2.0, 1.6], [0, 4.0, 3.2], 56)],
      [33.8, C([-6.5, 1.4, -5.0], [0, 6.0, 4.8], 52), C([-7.5, 1.0, -6.4], [0, 8.2, 4.8], 56)], [35.35, C([-6.6, 10.5, 19], [0, 4.4, -2], 50), C([-6.4, 8.6, 17], [0, 3.2, -4], 46), A.ease.out],
      [36.95, C([-4.4, 3.0, 4.4], [0, 4.0, -6.6], 47), C([-3.4, 3.4, 2.0], [0, 4.4, -6.8], 44)], [39.25, ...BR], [40.75, ...SIDE], [41.95, ...BR], [43.25, ...FRZ],
      [44.15, C([-12.2, 2.2, 0.4], [0, 3.8, 2.0], 57), C([-11.4, 2.4, 2.4], [0, 3.8, 2.6], 56)], [45.55, C([-7.4, 4.4, 4.6], [0.9, 3.5, -5.4], 50), C([-6.6, 4.2, 4.0], [0.9, 3.6, -5.6], 49)],
      [46.25, ...BR], [47.85, C([-6.4, 3.6, -4.6], [0, 3.6, 4.6], 45), C([-5.2, 3.8, -3.4], [0, 3.8, 4.6], 43)], [49.0, ...LOW], [50.75, ...BR], [52.7, ...SIDE],
      [55.3, C([-6.2, 6.4, 16.5], [0, 3.2, -1.5], 48), C([-5.6, 4.6, 14.6], [0, 3.4, -2], 46)],
      [57.85, C([-6.0, 1.6, 1.8], [0, 5.0, -5], 52), C([-5.0, 1.2, 0.6], [0, 5.8, -5], 54)], [59.42, C([-12.0, 3.2, -0.6], [0, 3.8, 1.2], 58), C([-12.4, 3.4, 4.2], [0, 2.6, 6.2], 56), A.ease.out],
      [T.win - 0.1, C([-6.4, 2.0, 5.2], [-0.4, 4.7, -5], 50), C([-5.6, 2.4, 4.6], [-0.4, 4.7, -5], 49)], [62.9, C([-14.2, 3.4, 4.4], [0, 3.3, 3.6], 58), C([-13.4, 3.8, 2.6], [0, 3.7, 3.0], 57)],
    ];
    let ci = CAMS.findIndex((c, i) => t >= c[0] && (i === CAMS.length - 1 || t < CAMS[i + 1][0])), cam;
    { const [t0, a, b, e] = CAMS[ci], k = prog(t0, CAMS[ci + 1]?.[0] ?? T.end, e ?? lin); cam = C(c3(a.pos, b.pos, k), c3(a.look, b.look, k), A.lerp(a.fov, b.fov, k)); }
    if (ending) cam = C([-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], [-0.9, 4.3, 8], 58);
    const shakeAt = (t0, amp, d = 0.5) => (t > t0 && t < t0 + d ? amp * (1 - (t - t0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt, kind, how]) => s + (kind === 'ult' ? 0 : how === 'block' ? shakeAt(te, 0.22, 0.4) : amt < 0 ? shakeAt(te, 0.05 + Math.min(0.24, -amt * 0.013), 0.4) : 0), 0) + shakeAt(T.boom, 0.6, 1.0) + shakeAt(T.ko, 0.35) + shakeAt(T.koFall, 0.2) + win(T.charge, T.throwB, 0.5) * 0.05 + win(T.iceball, 59.5, 0.5) * 0.04;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break; if (!amt) continue;
      const next = Math.max(0, Math.min(MAX[who], hp[who] + amt)); tr[who] = Math.max(next, amt < 0 ? A.lerp(hp[who], next, prog(te + 0.3, te + 0.75)) : tr[who]);
      hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, low: 0, used: false }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, low: hp.you < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.throwB }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const t0 = ROUND_AT[i], t1 = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= t0 && t < t1 - 0.02 ? popScale(t, t0, { dur: 0.2 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    for (const n of H.nums) {
      const next = EVENTS.find((e) => e[0] > n.t && e[1] === n.who)?.[0] ?? 99, life = Math.min(n.kind === 'ult' || n.kind === 'crit' ? 1.4 : n.how === 'block' ? 1.1 : 1.0, Math.max(0.42, next - n.t)), a = t - n.t;
      if (a < 0 || a > life || ending || n.how === 'ko' && a > 1.2) { n.item.set({ opacity: 0 }); continue; }
      v.set(n.who === 'you' ? yx : 0, ARENA_TOP + 5.6, n.who === 'red' ? rz : standing ? yz : 5).project(camera);
      const sd = n.who === 'red' ? -1 : 1, heal = n.kind === 'heal', cat = n.kind === 'cat';
      const x = Math.min(880, Math.max(200, (v.x * 0.5 + 0.5) * 1080 + sd * (cat ? -20 : 60))), y = Math.min(1340, Math.max(520, (v.y * 0.5 + 0.5) * 1920 + (cat ? -150 : 0))) + A.ease.out(A.clamp01(a / life)) * 110;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.2 }), opacity: 1 - A.clamp01((a - life + 0.2) / 0.2), rot: heal ? 0 : sd * -0.08 });
    }
    const fl = (t0, amp, d) => amp * (t >= t0 ? Math.max(0, 1 - (t - t0) / d) : 0);
    H.flash.set({ opacity: Math.max(fl(53.1, 0.4, 0.14), fl(T.boom, 0.9, 0.3), fl(T.ko, 0.6, 0.16), fl(32.45, 0.35, 0.12)) });
    const pop = (it, t0, t1, o = {}) => it.set({ scale: popScale(t, t0, { tOut: t1 }), opacity: t < t1 + 0.3 ? 1 : 0, ...o });
    pop(H.iceT[0], 28.75, 30.6, { rot: -0.04 }); pop(H.iceT[1], 43.35, 44.5, { rot: 0.04 }); pop(H.crit, 53.1, 54.05, { rot: -0.06 }); pop(H.ultT, 35.0, 36.4, { rot: 0.04 });
    pop(H.left, 38.05, 39.1, { rot: -0.03 }); pop(H.last, 56.85, 57.75, { rot: -0.04 });
    pop(H.six, T.six, 48.95); H.six.set({ scale: H.six.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) }); pop(H.ko, T.ko + 0.1, 61.3, { rot: -0.06 });
    pop(H.winT, T.win, 62.75, { rot: -0.04 }); pop(H.heart, T.respect + 0.1, T.end - 0.15, { rot: -0.05 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
