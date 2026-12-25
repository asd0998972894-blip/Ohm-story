// Spin Battle EP3, part 2: the fight + the ending (follows wheel_split.js; both fighters keep what they rolled).
// Every hit, dodge and slip below is the real log in episodes/2026-12-25_spin_battle_ep3/roll.json (seed 62b97fd7...), only timed here.
// Red (z < 0, left on screen): goblin + wind + sword + gold dragon + clones.  Viewer "ปาย" (z > 0, right): demon + wind + banana + phoenix.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs, roundRect, THAI_FONT } from '../../lib/hud.js';
import { CUES, subCues } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 56.4;
export const T = {
  breath: 7.0, burn: 7.67, dodgeA: 9.7, dodgeB: 10.5, peel: 19.05, peelLand: 19.55, slip: 20.4, fall: 21.35, up: 23.75,
  clone: 25.55, guess: 28.35, breath2: 30.85, dodge2: 31.5, crit: 34.1, four: 37.4, stand: 40.46, ko: 42.45, koFall: 43.3, win: 43.9,
  sad: 45.05, hero: 46.75, end: 48.85, you: 51.95, follow: 53.3, make: 54.35,
};
const MAX = { red: 170, you: 260 };
const ROUND_AT = [0.2, 5.3, 11.55, 13.0, 17.15, 21.85, 24.2, 29.45, 38.45];
// [time, who gets it, amount (negative = damage), kind] in the exact order of the log
export const EVENTS = [
  [2.7, 'you', -9, 'sword'], [3.5, 'red', -12, 'banana'],
  [T.burn, 'you', -27, 'crit'],
  [12.1, 'you', -8, 'sword'], [12.6, 'red', -10, 'banana'],
  [13.75, 'you', -13, 'wind'], [14.65, 'you', -16, 'fire'], [15.45, 'red', -21, 'wind'], [16.4, 'red', -18, 'fire'],
  [17.85, 'you', -11, 'sword'], [18.55, 'red', -11, 'banana'],
  [22.5, 'red', -18, 'wind'], [23.3, 'red', -16, 'fire'],
  [T.guess, 'red', -13, 'banana'],
  [30.05, 'you', -12, 'wind'], [32.65, 'red', -20, 'wind'], [T.crit, 'red', -27, 'crit'],
  [39.7, 'you', -9, 'sword'], [T.ko, 'red', -13, 'ko'],
];
// [time, who dodges]
export const DODGES = [[5.9, 'you'], [T.dodgeA, 'red'], [T.dodgeB, 'red'], [T.dodge2, 'you']];
const PEEL_Z = -1.5, HR = 2.55, GOBLIN = 0.82;

const lin = (x) => x, inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
// keyframed number: keys = [[t, v], ...]
function kn(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (t <= t1) return a + (b - a) * e((t - t0) / (t1 - t0)); }
  return keys[keys.length - 1][1];
}
const kv = (t, keys) => [0, 1, 2].map((i) => kn(t, keys.map(([a, p]) => [a, p[i]])));
const RED_Z = [[0, -9], [0.3, -9], [2.2, -1.9], [5.0, -1.9], [5.45, -6], [11.6, -6], [11.95, -1.8], [12.8, -1.8], [13.1, -6], [17.2, -6], [17.6, -1.8], [18.75, -1.8], [19.1, -6.5], [19.6, -6.5], [T.slip, PEEL_Z - 0.3], [24.4, -5], [38.85, -5], [39.55, 1.3], [60, 1.3]];
const YOU_Z = [[0, 9], [0.3, 9], [2.2, 1.9], [5.0, 1.9], [5.45, 6], [11.6, 6], [11.95, 1.8], [12.8, 1.8], [13.1, 6], [17.2, 6], [17.6, 1.8], [18.75, 1.8], [19.1, 5], [27.6, 5], [28.2, -1.6], [28.8, -1.6], [29.2, 5], [60, 5]];
const RED_X = [[0, 0], [9.42, 0], [9.68, 2.8], [10.25, 2.8], [10.6, -1.6], [11.1, -1.6], [11.5, 0], [60, 0]];
const YOU_X = [[0, 0], [5.68, 0], [5.92, 2.9], [6.3, 2.9], [6.6, 0], [60, 0]];
const RUN_R = [[0.3, 2.2], [11.6, 11.97], [17.2, 17.62], [19.6, T.slip], [38.85, 39.57]], RUN_Y = [[0.3, 2.2], [11.6, 11.97], [17.2, 17.62], [27.6, 28.2]];
const HOPS_R = [[5.0, 5.45, 1.4], [9.4, 9.72, 1.0], [10.2, 10.75, 2.6], [12.8, 13.1, 1.1], [18.75, 19.1, 1.3]], HOPS_Y = [[5.0, 5.45, 1.4], [5.66, 5.96, 1.0], [12.8, 13.1, 1.1], [18.75, 19.1, 1.3], [28.8, 29.2, 1.6]];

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
  windUp: { shoulderL: [-2.6, 0, 0.5], shoulderR: [-2.6, 0, -0.5], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], torso: [-0.15, 0, 0], head: [-0.2, 0, 0], ...legsWide },
  brace: { torso: [0.2, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.4, 0, 0.7], shoulderR: [-0.4, 0, -0.7], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0], ...legsWide },
  tired: { torso: [0.55, 0, 0], head: [0.1, 0, 0], shoulderL: [-0.7, 0, 0.05], shoulderR: [-0.7, 0, -0.05], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.6, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.6, 0, 0], hipsY: -0.25 },
  raise: { shoulderR: [-2.9, 0, -0.15], elbowR: [-0.1, 0, 0], head: [-0.15, 0, 0], torso: [-0.05, 0, 0], shoulderL: [-1.0, 0, 0.7], elbowL: [-1.6, 0, 0], ...legsWide },
  rubHead: { shoulderL: [-2.5, 0, 0.35], elbowL: [-1.7, 0, 0], head: [0.15, 0, 0.12], shoulderR: [0, 0, -0.1] },
};
const swing = (t) => [[t - 0.28, P.wind], [t - 0.1, P.wind], [t, P.strike], [t + 0.28, P.strike], [t + 0.55, 'fightReady']];
const cast = (t, hold = 0.5) => [[t - 0.3, P.castW], [t - 0.15, P.castW], [t, P.cast], [t + hold, P.cast], [t + hold + 0.3, 'fightReady']];
const TR = [[0, 'fightReady'], ...swing(2.7), [3.9, 'fightReady'], [4.2, 'shocked'], [4.8, 'shocked'], [5.05, 'fightReady'], ...cast(5.65, 0.35), [6.5, 'fightReady'], [6.8, P.point], [7.6, P.point], [7.9, 'victory'], [8.5, 'victory'], [8.9, 'alert'], [9.4, 'alert'], [9.7, P.brace], [10.2, 'crouch'], [10.45, 'victory'], [10.85, 'crouch'], [11.1, P.shrug], [11.4, P.shrug], [11.6, 'fightReady'],
  ...swing(12.1), [12.9, 'fightReady'], ...cast(13.4, 0.5), [14.35, P.point], [14.75, P.point], [15.1, 'fightReady'], [15.4, 'fightReady'], [15.5, P.blown], [15.9, P.guard], [16.35, P.guard], [16.5, P.blown], [16.95, 'fightReady'], ...swing(17.85), [18.8, 'fightReady'], [19.55, 'fightReady'], [T.slip - 0.02, 'fightReady'], [T.slip + 0.3, P.slip], [T.fall, P.lying], [T.up, P.lying], [24.1, P.tired], [24.9, P.tired], [25.2, P.windUp], [25.9, P.windUp], [26.3, 'armsCrossed'], [28.2, 'armsCrossed'], [28.4, P.blown], [28.8, P.blown], [29.2, 'fightReady'],
  ...cast(29.75, 0.45), [30.7, P.point], [31.4, P.point], [31.8, 'shocked'], [32.4, 'shocked'], [32.7, P.blown], [33.2, P.guard], [34.0, P.guard], [34.2, P.blown], [34.9, P.blown], [35.5, P.tired], [38.4, P.tired], [38.75, 'fightReady'], [39.0, P.raise], [39.55, P.raise], [39.7, P.strike], [40.3, P.strike], [40.9, 'shocked'], [42.3, 'shocked'], [T.ko + 0.05, P.bitten], [T.koFall, P.lying], [60, P.lying]];
const TY = [[0, 'fightReady'], [2.7, 'fightReady'], ...swing(3.5), [4.2, P.hold], [4.8, P.hold], [5.1, 'fightReady'], [5.7, P.brace], [6.4, P.brace], [6.7, 'alert'], [7.35, P.guard], [7.65, P.guard], [7.8, P.blown], [8.3, P.guard], [8.7, 'fightReady'], ...cast(9.45, 0.45), [10.3, P.point], [10.8, P.point], [11.1, 'shocked'], [11.45, 'fightReady'], ...swing(12.6), [13.35, P.guard], [14.0, P.guard], [14.4, P.guard], [14.8, P.guard], ...cast(15.25, 0.6), [16.2, P.point], [16.8, P.point], [17.1, 'fightReady'],
  ...swing(18.55).slice(0, 4), [18.95, P.toss], [19.15, P.tossE], [19.6, 'armsCrossed'], [21.6, 'armsCrossed'], ...cast(22.25, 0.55), [23.15, P.point], [23.7, P.point], [24.2, 'fightReady'], [25.4, 'fightReady'], [25.75, 'shocked'], [26.5, 'shocked'], [26.8, 'thinking'], [27.5, 'thinking'], [28.05, P.raise], [28.2, P.raise], [T.guess, P.strike], [28.75, P.strike], [29.2, 'fightReady'], [29.8, P.guard], [30.4, P.guard], [30.9, 'alert'], [31.2, 'crouch'], [31.45, 'victory'], [32.0, 'victory'], ...cast(32.45, 0.5), [33.3, P.point], [34.3, P.point], [34.7, 'victory'], [35.5, 'victory'], [36.0, 'fightReady'], [39.4, 'fightReady'],
  [39.72, P.brace], [40.3, P.brace], [40.7, 'armsCrossed'], [41.3, 'armsCrossed'], [41.7, P.raise], [T.ko - 0.12, P.raise], [T.ko, P.strike], [43.2, P.strike], [T.win, 'victory'], [45.0, 'victory'], [46.6, P.hold], [48.9, P.hold], [60, P.hold]];
const clean = (tr) => tr.filter((e, i) => i === 0 || e[0] > Math.max(...tr.slice(0, i).map((x) => x[0])) + 1e-3);
const TRc = clean(TR), TYc = clean(TY);
// gold dragon: head positions; phoenix: body positions (world)
const DRAGON = [[0, [2.6, 7.4, -13]], [2.2, [2.8, 6.4, -7]], [5.4, [2.8, 6.4, -9]], [6.7, [1.6, 6.2, -5.5]], [7.0, [0.8, 5.6, -3.4]], [8.2, [0.8, 5.8, -3.4]], [9.2, [2.8, 6.4, -9]], [14.0, [2.4, 6.2, -8]], [14.35, [0.9, 5.8, -4]], [15.0, [0.9, 5.8, -4]], [15.7, [3.0, 6.6, -9]], [30.4, [2.8, 6.4, -9]], [30.85, [0.8, 5.6, -3.2]], [31.8, [0.8, 5.6, -3.2]], [32.6, [3.2, 6.8, -9]], [T.ko, [3.2, 6.6, -9]], [44.9, [2.4, 4.4, -7.0]], [48, [2.4, 4.2, -7.0]]];
const dive = (t, a, z, hit = true) => [[t - 0.75, a], [t - 0.35, [0.6, 8.0, 1]], [t, hit ? [0, 3.6, z + 0.9] : [0.4, 3.6, z]], [t + 0.35, [2.5, 6.8, z - 3.5]], [t + 1.2, a]];
const PH = [2.8, 6.6, 7.6];
const PHOENIX = [[0, [2.8, 7, 12]], [2.2, [2.8, 6.8, 5]], [5.4, PH], ...dive(T.dodgeB, PH, -6, false), ...dive(16.4, PH, -6), ...dive(23.3, PH, -4.4), ...dive(T.crit, PH, -5), [43.8, PH], [44.4, [-3.4, 7.6, 7.6]], [48.8, [-3.2, 7.8, 7.4]]];

const HITCOL = { sword: 0xcfe0ff, banana: 0xffe14a, wind: 0xa8f5e2, fire: 0xff8a2a, crit: 0xff9a2a, ko: 0xffe14a };

// ---- HP panel: name, bar with a pale "just lost" trail, number, the 5 things they rolled. Redrawn on one fixed-size canvas.
function hpPanel(hud, { x, y, name, color, icons, flip, badge }) {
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
      if (badge) { g.font = `bold 27px ${THAI_FONT}`; g.fillStyle = '#ffe27a'; g.textAlign = 'left'; g.fillText(badge, 20, 150); }
      icons.forEach((ic, i) => { const ix = flip ? 474 - 26 - i * 68 : 26 + 26 + i * 68; const dim = i === 4 && !used; g.globalAlpha = dim ? 0.38 : 1; g.fillText(ic, ix, 150); g.globalAlpha = 1; });
      item.mesh.material.map.needsUpdate = true;
    },
  };
}

// see-through blue-white copy materials for the clones
function ghostify(root) {
  root.traverse((o) => { if (!o.isMesh) return; const f = (m) => { const c = m.clone(); c.transparent = true; c.opacity = 0.72; if (c.emissive) { c.emissive.set(0x5ad8ff); c.emissiveIntensity = 0.22; } return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.castShadow = false; });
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
    const you = createViewer({ name: '@ปาย', accent: VIEWER_ACCENTS.purple }); you.root.rotation.y = Math.PI; scene.add(you.root);
    const tagBase = you.tag.scale.clone();
    const ohm = createOhm(); ohm.root.position.set(-0.9, ARENA_TOP, 7.0); ohm.root.rotation.y = Math.PI; ohm.root.visible = false; scene.add(ohm.root);
    const kit = {
      gob: F.goblinKit(red), sword: F.swordKit(red, 'R'), dragon: F.goldDragonKit(scene, { size: 1.15 }), auraR: F.createAura(scene, red, { seed: 8 }),
      demon: F.dragonKit(you, { body: 0x1c0a26, membrane: 0x5a1a9a, horn: 0x3a1650, glow: 0xa060ff }), banY: F.bananaKit(you, 'R'), phoenix: F.phoenixKit(scene, you, { side: 1 }), auraY: F.createAura(scene, you, { seed: 4 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    const nest = new THREE.Group(); scene.add(nest); nest.add(kit.phoenix.group);                    // carries the phoenix around the world
    const clones = [-1, 1].map((s) => { const c = createRival(); F.goblinKit(c).set(1, 0); const sw = F.swordKit(c, 'R'); sw.set(1); ghostify(c.root); c.side = s; c.root.scale.setScalar(GOBLIN); scene.add(c.root); return c; });

    const r = rng(77), mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = { stream: F.createParticles(scene, 420), splash: F.createParticles(scene, 170), dust: F.createParticles(scene, 110, { soft: true }), puff: F.createParticles(scene, 120, { soft: true }) };
    const ph = Object.fromEntries(Object.entries(fx).map(([k, p]) => [k, mkPh(p.count)]));

    const peel = F.bananaPeel(); scene.add(peel);
    const redLight = new THREE.PointLight(0xffd8b8, 0, 9, 1.4); scene.add(redLight);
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
    const hpR = hpPanel(hud, { x: 272, y: 1700, name: 'เรด', color: '#e0402e', icons: ['👺', '🌪️', '🗡️', '🐲', '👥'], flip: false });
    const hpY = hpPanel(hud, { x: 808, y: 1700, name: 'ปาย', color: '#a060ff', icons: ['😈', '🌪️', '🍌', '🐦‍🔥', '🪑'], flip: true, badge: '⚔️+14%' });
    const rounds = ROUND_AT.map((_, i) => hud.add(textCanvas(`รอบ ${i + 1}`, { size: 52, color: '#ffe27a', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 16, radius: 24 }), { x: 540, y: 1545, z: 5, opacity: 0 }));
    const style = { sword: ['#ffffff', 120], banana: ['#ffe14a', 128], wind: ['#b6fff0', 126], fire: ['#ffb45a', 126], crit: ['#ff8a2a', 170], ko: ['#ffe14a', 150] };
    const nums = EVENTS.map(([t, who, amt, kind], i) => { const [color, size] = style[kind]; return { t, who, kind, i, item: hud.add(textCanvas(`${amt}`, { size, color, stroke: '#140606', strokeWidth: size / 8 }), { z: 6, opacity: 0 }) }; });
    const dodges = DODGES.map(([t, who]) => ({ t, who, item: hud.add(textCanvas('หลบ!', { size: 120, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 18 }), { z: 6, opacity: 0 }) }));
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const crits = [T.burn, T.crit].map(() => big('คริติคอล!', { size: 170, color: '#ffe14a', stroke: '#7a1a00', strokeWidth: 24, y: 480 }));
    const slipT = big('ลื่น!', { size: 190, color: '#ffe14a', stroke: '#5a2a00', strokeWidth: 24, y: 480 });
    const cloneT = big('👥 แยกร่าง!', { size: 140, color: '#9ae6ff', stroke: '#04203a', strokeWidth: 22, y: 470 });
    const whoT = big('ตัวไหนตัวจริง?', { size: 96, color: '#ffffff', stroke: '#04203a', strokeWidth: 16, y: 470 });
    const four = big('HP 4', { size: 210, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 470 });
    const standT = big('ไม่ล้ม!', { size: 180, color: '#d0a8ff', stroke: '#160428', strokeWidth: 24, y: 480 });
    const ko = big('K.O.!', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 32, y: 1330 });
    const winT = big('ปายชนะ!', { size: 180, color: '#d0a8ff', stroke: '#160428', strokeWidth: 26, y: 480 });
    const sadT = big('🐲 ตำนาน 2%', { size: 96, color: '#ffd84a', stroke: '#1a0a00', strokeWidth: 14, bg: 'rgba(30,14,50,0.92)', border: '#ffc94a', pad: 26, radius: 34, y: 500 });
    const banT = big('แพ้กล้วย! 🍌', { size: 140, color: '#ffe14a', stroke: '#3a1a00', strokeWidth: 22, y: 490 });
    const cta1 = big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 1700 });
    const cta1b = big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12, y: 1590 });
    const cta2 = big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14, y: 1700 });
    const btn = big('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56, y: 330 });
    const btn2 = big('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, y: 205 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, red, you, ohm, tagBase, kit, nest, clones, fx, ph, peel, redLight, faceLight, stars, ghost, q, spot, col: new THREE.Color(),
      hud: { flash, hpR, hpY, rounds, nums, dodges, crits, slipT, cloneT, whoT, four, standT, ko, winT, sadT, banT, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, subCues(CUES.fight)) } };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, red, you, ohm, kit, fx, ph, col } = S, V3 = THREE.Vector3;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, r = 0.12) => prog(a, a + r, lin) * (1 - prog(b - r, b, lin));
    const running = (list) => list.reduce((m, [a, b]) => Math.max(m, t > a && t < b ? Math.min(1, (t - a) / 0.08, (b - t) / 0.08) : 0), 0);
    const hopY = (list) => list.reduce((s, [a, b, h]) => s + (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) * h : 0), 0);
    const ending = t >= T.end;
    const kick = (who) => EVENTS.reduce((s, [te, w, , kind]) => s + (w === who && t >= te && t < te + 0.6 ? (kind === 'crit' ? 1.4 : 1) * Math.exp(-(t - te) * 7) : 0), 0);
    const kR = kick('red'), kY = kick('you');

    // ================= Red (goblin). Slip and KO spin the body around its middle: th = lean backwards, head toward -z =================
    const FLAT = 0.6;
    let ry = hopY(HOPS_R), rz = kn(t, RED_Z), rx = kn(t, RED_X), th = 0, bodyZ = rz, bodyY = 3;
    const place = (cy, cz) => { ry = cy - HR * Math.cos(th); rz = cz + HR * Math.sin(th); bodyZ = cz; bodyY = cy; };
    const S0 = PEEL_Z - 0.3, SEND = S0 - 1.9, KEND = 1.3 - 6.2;
    if (t >= T.slip && t < T.up) { const k = prog(T.slip, T.fall, lin), s = k * k * (3 - 2 * k); th = s * (Math.PI / 2 + Math.PI * 2); place(A.lerp(HR, FLAT, k * k) + Math.sin(Math.PI * k) * 2.8, S0 + (SEND - S0) * s); }
    else if (t >= T.up && t < 24.2) { const k = prog(T.up, 24.2); th = Math.PI / 2 * (1 - k); place(A.lerp(FLAT, HR, k), A.lerp(SEND, -5, k)); }
    else if (t >= 24.2 && t < 24.45) rz = bodyZ = -5;
    else if (t >= T.ko) { const k = prog(T.ko, T.koFall, lin); th = Math.PI * 2.5 * (k * (2 - k)) ; place(A.lerp(HR, FLAT, k * k) + Math.sin(Math.PI * k) * 3.4, 1.3 + (KEND - 1.3) * (1 - (1 - k) * (1 - k))); }
    const bounce = [T.fall, T.koFall].reduce((s, f) => s + (t > f && t < f + 0.3 ? Math.sin(Math.PI * (t - f) / 0.3) * 0.35 : 0), 0);
    const standR = th < 0.05 && !ending; if (standR) bodyZ = rz;
    red.root.position.set(ending ? 2.6 : rx, ARENA_TOP + (ending ? 0 : ry + bounce), ending ? 9.8 : rz - (standR ? kR * 0.5 : 0)); red.root.rotation.set(ending ? 0 : -th, ending ? Math.PI : 0, 0);
    const shake4 = t > 35.6 && t < 38.4 ? 0.03 : 0;
    let pR = A.blendPose(A.poseAt(TRc, t), A.walk(t, { run: true, speed: 2.4 }), running(RUN_R));
    if (t > 38.85 && t < 39.6) pR = { ...pR, shoulderR: P.raise.shoulderR, elbowR: P.raise.elbowR };                     // charges with the sword up
    if (ending) pR = P.rubHead;
    pR = A.addPose(standR || ending ? A.addPose(pR, A.idle(t + 1.3, t > 35 && t < 38.4 ? 1.8 : 0.7)) : pR, { torso: [-0.35 * kR, 0.25 * kR, Math.sin(t * 50) * shake4], head: [-0.4 * kR, 0, 0.15 * kR] });
    red.setPose(pR);
    const exR = ending ? 'sad' : t < 2.9 ? 'angry' : t < 5.2 ? 'surprised' : t < 6.6 ? 'determined' : t < 8.6 ? 'smirk' : t < 9.8 ? 'surprised' : t < 11.5 ? 'happy' : t < 13 ? 'determined' : t < 15.3 ? 'smirk' : t < 17 ? 'scared' : t < 19.4 ? 'angry' : t < T.slip ? 'determined' : t < T.up ? 'surprised' : t < 25 ? 'sad' : t < 28.3 ? 'smirk' : t < 29.4 ? 'surprised' : t < 31.4 ? 'determined' : t < 35.4 ? 'scared' : t < 38.5 ? 'sad' : t < 40.4 ? 'angry' : 'scared';
    red.setExpression(exR, t > T.koFall && !ending ? true : A.isBlinking(t, 2));
    kit.gob.set(1, t); kit.sword.set(ending || t > T.ko + 0.1 ? 0 : 1);
    kit.auraR.update(t, { wind: ending || !standR ? 0 : 0.4 + 0.6 * Math.max(win(5.4, 6.2), win(13.1, 14), win(25, 26), win(29.5, 30.3)) });

    // ================= clones: step out left and right, copy Red, vanish on the critical hit =================
    const ck = prog(T.clone, T.clone + 0.35, A.ease.back) * (1 - prog(T.crit, T.crit + 0.25)), mix = win(25.9, 27.4, 0.2) * Math.sin((t - 25.9) * 8) * 0.8;
    S.clones.forEach((c) => {
      c.root.visible = ck > 0.02 && !ending; if (!c.root.visible) return;
      c.root.position.set(c.side * 3.0 * ck + mix, ARENA_TOP + Math.abs(mix) * 0.6 + hopY(HOPS_R), -5.3); c.root.scale.setScalar(GOBLIN * Math.max(0.05, Math.min(1.1, ck)));
      c.setPose(A.addPose(A.poseAt(TRc, t > 28.1 && t < 29.3 ? 27 : t), A.idle(t + c.side * 2))); c.setExpression(t > 28.3 && t < 29.4 ? 'surprised' : t > 32 ? 'scared' : 'smirk', A.isBlinking(t, 1));
    });
    if (ck > 0.02 && standR) red.root.position.x += mix;

    // ================= the viewer (demon) =================
    const fly = prog(31.2, 31.5, A.ease.out) * (1 - prog(32.0, 32.4));
    let yz = kn(t, YOU_Z), yx = kn(t, YOU_X);
    const yy = hopY(HOPS_Y) + fly * 3.2;
    you.root.position.set(ending ? -4.4 : yx, ARENA_TOP + (ending ? 0 : yy), ending ? 9.8 : yz + kY * 0.5); you.root.rotation.set(0, Math.PI, 0); you.root.visible = t < T.you + 0.12 && !(t >= 25.4 && t < 27.5);   // 25.4-27.5 is seen from his own eyes
    if (t >= T.you + 0.12) you.root.position.y = -30;
    if (!ending) you.root.rotation.y = Math.PI + 0.55 * prog(T.win - 0.2, T.win + 0.3);
    let pY = A.blendPose(A.poseAt(TYc, t), A.walk(t + 0.2, { run: true, speed: 2.1 }), running(RUN_Y));
    if (t > 26.6 && t < 27.6) pY = A.addPose(pY, { head: [0, Math.sin((t - 26.6) * 9) * 0.45, 0] });                          // which one is real?
    if (t > 46.7 && !ending) pY = A.addPose(pY, { shoulderR: [Math.sin(t * 9) * 0.12, 0, 0], hipsY: Math.abs(Math.sin(t * 5)) * 0.18 });
    if (ending) pY = A.POSES.victory;
    you.setPose(A.addPose(A.addPose(pY, A.idle(t, 0.7)), { torso: [-0.35 * kY, -0.25 * kY, 0], head: [-0.4 * kY, 0, -0.15 * kY] }));
    const exY = ending ? 'happy' : t < 3.4 ? 'determined' : t < 5.2 ? 'happy' : t < 6.6 ? 'surprised' : t < 7.6 ? 'scared' : t < 8.6 ? 'sad' : t < 10.5 ? 'angry' : t < 11.5 ? 'surprised' : t < 13.3 ? 'determined' : t < 15 ? 'serious' : t < 17.1 ? 'angry' : t < 18.9 ? 'determined' : t < 21.8 ? 'smirk' : t < 24 ? 'angry' : t < 25.6 ? 'determined' : t < 26.6 ? 'surprised' : t < 27.6 ? 'thinking' : t < 28.6 ? 'angry' : t < 29.5 ? 'happy' : t < 30.8 ? 'determined' : t < 31.4 ? 'scared' : t < 32.3 ? 'happy' : t < 34.3 ? 'angry' : t < 36 ? 'happy' : t < 39.6 ? 'determined' : t < 40.4 ? 'serious' : t < 41.6 ? 'smirk' : t < 43.3 ? 'angry' : 'happy';
    you.setExpression(exY, A.isBlinking(t));
    kit.demon.set(1, t * (fly > 0.1 ? 2.4 : 1)); kit.banY.set(1);
    you.tag.visible = !ending && (t < 2.2 || (t > 5.3 && t < 6.6)); you.tag.scale.copy(S.tagBase).multiplyScalar(0.55); you.tag.position.y = 8.6;
    kit.auraY.update(t, { wind: ending ? 0.2 : 0.4 + 0.6 * Math.max(win(9.1, 10), win(15, 16), win(22, 23), win(32.2, 33.2)) });
    S.faceLight.position.set(you.root.position.x - 1.8, you.root.position.y + 5.4, you.root.position.z - 3.2); S.faceLight.intensity = ending ? 9 : 8 * A.clamp01((Math.abs(yz - bodyZ) - 2.6) / 2.4);
    if (ending) S.faceLight.position.set(-2.2, 6.2, 3.2);
    S.redLight.position.set(-1.8, 5, bodyZ + 3); S.redLight.intensity = ending ? 0 : 5 * A.clamp01((Math.abs(yz - bodyZ) - 3.6) / 3);

    // ================= pets =================
    const mouth = Math.max(win(T.breath - 0.1, 8.0), win(14.3, 14.85), win(T.breath2 - 0.1, 31.65)), dp = ending ? [3.4, 7.2, 13] : kv(t, DRAGON), sorry = win(44.4, 48.8, 0.5);
    kit.dragon.set(1, t, { pos: dp, yaw: ending ? Math.PI : sorry * -0.5, pitch: ending ? 0.1 : 0.22 * mouth + 0.12 + 0.45 * sorry, mouth });
    const pp = ending ? [-5.2, 7.6, 11.5] : kv(t, PHOENIX), diveK = [T.dodgeB, 16.4, 23.3, T.crit].reduce((m, d) => Math.max(m, win(d - 0.45, d + 0.1, 0.1)), 0);
    S.nest.rotation.y = Math.PI; S.nest.position.set(pp[0] + 2.9, pp[1] - 6.6, pp[2] + 0.8); S.nest.updateMatrixWorld(true); S.nest.visible = !(t >= T.you) && !(t >= 25.4 && t < 27.5);
    kit.phoenix.set(t >= T.you ? 0 : 1, t); kit.phoenix.bird.rotation.x = 0.15 + diveK * 0.85; kit.phoenix.bird.scale.setScalar(1.6 + diveK * 0.7);

    // ================= attack streams: wind tornado beams and dragon fire =================
    red.root.updateMatrixWorld(true); you.root.updateMatrixWorld(true);
    const hR = F.handOf(red, 'L').getWorldPosition(new V3()), hY = F.handOf(you, 'L').getWorldPosition(new V3()), mP = kit.dragon.mouthPos();
    const chR = new V3(standR ? rx : 0, ARENA_TOP + (standR ? 2.9 : 1.0), standR ? rz + 0.4 : bodyZ), chY = new V3(yx, ARENA_TOP + 3.4 + yy, yz - 0.5), at0 = (z, y = 3.2) => new V3(0, ARENA_TOP + y, z);
    const WIND = [0xffffff, 0xa8f5e2, 0x4fd8c0], FIRE = [0xfff2b0, 0xffa020, 0xff3a10];
    const streams = [[5.6, 6.05, hR, at0(9), WIND, 1.1, 1], [T.breath, 7.95, mP, chY, FIRE, 1.5, 0], [9.4, 9.95, hY, at0(-9, 2.8), WIND, 1.1, 1], [13.35, 14.0, hR, chY, WIND, 1.1, 1], [14.4, 14.85, mP, chY, FIRE, 1.2, 0], [15.2, 15.85, hY, chR, WIND, 1.3, 1], [22.2, 22.8, hY, chR, WIND, 1.3, 1], [29.7, 30.25, hR, chY, WIND, 1.1, 1], [T.breath2, 31.65, mP, at0(5.5, 1.5), FIRE, 1.5, 0], [32.4, 33.0, hY, chR, WIND, 1.3, 1]];
    const st = streams.find(([a, b]) => t > a && t < b + 0.15);
    for (let i = 0; i < fx.stream.count; i++) {
      if (!st || ending) { fx.stream.hide(i); continue; }
      const [a, b, from, to, cols, sc, spiral] = st, [p0, p1, p2] = ph.stream[i], u = (t * 2.6 + p0) % 1;
      if (u > (t - a) / 0.3 || u < (t - b) / 0.15) { fx.stream.hide(i); continue; }
      const ang = spiral ? u * 16 - t * 22 + Math.floor(p1 * 3) * 2.09 : p2 * 6.28 + t * 9, rad = (spiral ? 0.25 + u * 1.25 : (0.15 + u * 1.1) * p1) * sc;
      col.set(cols[spiral ? (p2 < 0.3 ? 0 : p2 < 0.7 ? 1 : 2) : u < 0.3 ? (p2 < 0.6 ? 0 : 1) : p2 < 0.55 ? 1 : 2]);
      fx.stream.set(i, A.lerp(from.x, to.x, u) + Math.cos(ang) * rad, A.lerp(from.y, to.y, u) + Math.sin(ang) * rad, A.lerp(from.z, to.z, u), (spiral ? 0.36 + p1 * 0.3 : 0.7 + p1 * 0.9 * (0.5 + u)) * sc, spiral ? 0.75 : 0.5, col);
    }
    fx.stream.commit();
    // splash at each hit
    const ev = EVENTS.filter(([te]) => te <= t).pop(), sa = ev && !ending ? t - ev[0] : 9, sn = ev && (ev[3] === 'crit' || ev[3] === 'ko') ? 1.8 : 1;
    const koAt = new V3(0, ARENA_TOP + 3, 1.6);
    for (let i = 0; i < fx.splash.count; i++) {
      if (sa > 0.75) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], at = ev[3] === 'ko' ? koAt : ev[1] === 'red' ? chR : chY, a = p0 * 6.28, el = (p1 - 0.35) * 2.2, sp = (3 + p2 * 6) * Math.sqrt(sn), d = (1 - Math.exp(-sa * 5)) * sp * 0.55;
      col.set(HITCOL[ev[3]]); if (i % 4 === 0) col.set(0xffffff);
      fx.splash.set(i, at.x + Math.cos(a) * d, at.y + Math.sin(el) * d - sa * sa * 5, at.z + Math.sin(a) * d, 0.34 * (1 - sa / 0.75) * Math.sqrt(sn), 1 - sa / 0.75, col);
    }
    fx.splash.commit();
    // dust: falls and dodge skids
    const dusts = [[5.95, 2.9, 6], [9.7, 2.8, -6], [10.76, -1.6, -6], [T.fall, 0, SEND - 1], [32.4, 0, 5], [T.koFall, 0, KEND]].filter(([d]) => d <= t).pop();
    for (let i = 0; i < fx.dust.count; i++) {
      const a = dusts && !ending ? t - dusts[0] : 9; if (a > 1.8) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.6)) * (1.6 + p1 * 3);
      col.set(0xb09a94); fx.dust.set(i, dusts[1] + Math.cos(ang) * d, ARENA_TOP + 0.25 + p2 * 1.3 * (1 - Math.exp(-a * 3)), dusts[2] + Math.sin(ang) * d, 0.5 + a * 0.7, 0.32 * (1 - a / 1.8), col);
    }
    fx.dust.commit();
    // clone smoke: in at the split, out at the critical hit
    const pt = t >= T.crit ? T.crit : T.clone, pa = t - pt;
    for (let i = 0; i < fx.puff.count; i++) {
      if (pa < 0 || pa > 1.1) { fx.puff.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.puff[i], s = i % 2 ? 1 : -1, ang = p0 * 6.28, d = (0.3 + p1 * 1.3) * (0.5 + pa);
      col.setRGB(0.75, 0.9, 1.0); fx.puff.set(i, s * 3 + Math.cos(ang) * d, ARENA_TOP + p2 * 4.8 + pa * 0.8, -5.3 + Math.sin(ang) * d, 0.8 + p3 * 0.9, 0.35 * (1 - pa / 1.1), col);
    }
    fx.puff.commit();

    // ================= banana peel =================
    S.peel.visible = t >= T.peel && t < T.slip + 1.2;
    if (S.peel.visible) {
      const from = F.handOf(you, 'R').getWorldPosition(new V3());
      if (t < T.peelLand) { const k = prog(T.peel, T.peelLand, lin); S.peel.position.set(A.lerp(from.x, 0, k), A.lerp(from.y, ARENA_TOP + 0.12, k) + Math.sin(Math.PI * k) * 2.4, A.lerp(from.z, PEEL_Z, k)); S.peel.rotation.set(k * 9, k * 4, 0); }
      else if (t < T.slip) { S.peel.position.set(0, ARENA_TOP + 0.12, PEEL_Z); S.peel.rotation.set(0, 0.6, 0); }
      else { const k = prog(T.slip, T.slip + 1.0, A.ease.out); S.peel.position.set(k * -1.2, ARENA_TOP + 0.12 + Math.sin(Math.PI * k) * 1.8, PEEL_Z + k * 4); S.peel.rotation.set(k * 6, 0.6 + k * 8, 0); }
    }

    // ================= bursts, KO stars =================
    const bA = [[2.7, 'you', 0x4a5a7a, 0.45], [3.5, 'red', 0x6a4e10, 0.6], [T.burn, 'you', 0x9a4a10, 0.9], [12.1, 'you', 0x4a5a7a, 0.45], [12.6, 'red', 0x6a4e10, 0.5], [15.45, 'red', 0x3a9a8a, 0.8], [17.85, 'you', 0x4a5a7a, 0.45], [18.55, 'red', 0x6a4e10, 0.5], [22.5, 'red', 0x3a9a8a, 0.7], [T.clone, 'red', 0x5ad8ff, 1.3], [T.guess, 'red', 0xffe14a, 0.9], [32.65, 'red', 0x3a9a8a, 0.8], [T.crit, 'red', 0x9a4a10, 0.8], [39.7, 'you', 0x8aa0d0, 0.8], [T.ko, 'ko', 0x8a6a18, 1.0]].filter(([b]) => b <= t).pop();
    kit.burstA.update(t, bA && !ending ? bA[0] : null, bA && bA[1] === 'ko' ? new V3(0, ARENA_TOP, 1.5) : bA && bA[1] === 'red' ? new V3(0, ARENA_TOP - (standR ? 0 : 1.5), bodyZ) : new V3(yx, ARENA_TOP, yz), bA ? bA[2] : 0xffffff, bA ? bA[3] : 1);
    const bB = [[13.75, 'you', 0x3a9a8a, 0.7], [14.65, 'you', 0xff7a1a, 0.8], [16.4, 'red', 0xff7a1a, 0.9], [23.3, 'red', 0xff7a1a, 0.9], [30.05, 'you', 0x3a9a8a, 0.7], [T.win, 'you', 0xa060ff, 1.1]].filter(([b]) => b <= t).pop();
    kit.burstB.update(t, bB && !ending ? bB[0] : null, bB && bB[1] === 'red' ? new V3(0, ARENA_TOP - (standR ? 0 : 1.5), bodyZ) : new V3(0, ARENA_TOP, yz), bB ? bB[2] : 0xffffff, bB ? bB[3] : 1);
    const sk = ending ? 0 : Math.max(win(T.fall + 0.1, T.up, 0.2), prog(T.koFall, T.koFall + 0.3)); S.stars.forEach((s, i) => { const a = t * 3 + i * Math.PI / 2; s.visible = sk > 0.01; s.position.set(Math.cos(a) * 1.1, ARENA_TOP + 2.0 + Math.sin(a * 2) * 0.15, bodyZ - 2.2 + Math.sin(a) * 1.1); s.scale.setScalar(0.9 * sk); });

    // ================= ending: Ohm asks, the "?" newcomer pops in =================
    ohm.root.visible = ending;
    if (ending) {
      ohm.setPose(A.addPose(A.poseAt([[T.end, 'wave'], [T.end + 0.5, 'wave'], [T.end + 0.9, P.point], [T.you - 0.2, P.point], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.25, 'victory'], [T.make, 'victory'], [T.make + 0.4, P.point]], t), A.idle(t, 0.8)));
      ohm.setExpression('happy', A.isBlinking(t, 1));
    }
    const nk = prog(T.you, T.you + 0.6, lin); S.ghost.root.visible = nk > 0.001; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, nk)))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06); S.spot.intensity = nk * 110;

    // ================= camera: always from the -x side, so Red stays left and the viewer right (matches the HP bars) =================
    const c3 = (a, b, k) => a.map((v, i) => A.lerp(v, b[i], k));
    // [end, from [pos, look, fov], to [pos, look, fov], ease]
    const SHOTS = [
      [2.2, [[-5, 8.6, 20.5], [0.5, 3, 0], 50], [[-11.8, 4, 5.6], [0, 3.4, 0], 55], inOut],
      [5.15, [[-13, 3, 1.2], [0, 3.6, 0], 57], [[-11.8, 3.6, -0.4], [0, 3.7, 0], 56]],
      [6.7, [[-7, 7.0, 17.5], [0.6, 3.2, 0], 53], [[-6.6, 6.2, 16.6], [0.8, 3.3, 0], 52]],
      [7.45, [[-5.6, 4.2, 1.6], [1.0, 5.4, -4.4], 50], [[-4.8, 4.0, 2.6], [0.8, 5.4, -4.2], 47]],
      [8.55, [[-6.4, 4.4, -4.2], [0, 4.0, 5.4], 50], [[-5.4, 4.2, -3.0], [0, 3.7, 5.8], 48]],
      [10.1, [[-8.4, 7.2, 17.4], [0.4, 3.4, 0.4], 54], [[-8.2, 6.4, 16.4], [0.6, 3.4, -0.2], 53]],
      [11.55, [[-8.4, 4.0, 2.8], [0.4, 3.9, -5.6], 58], [[-7.6, 3.6, 2.0], [-0.4, 3.5, -5.9], 53]],
      [13.05, [[-13, 2.4, -1.2], [0, 3.6, 0], 56], [[-12, 2.8, 0.8], [0, 3.6, 0], 55]],
      [14.15, [[-6.6, 7.0, -13.6], [0.2, 3.4, 2], 50], [[-6.6, 6.2, -12.6], [0, 3.4, 3], 49]],
      [15.05, [[-6.8, 4.6, -5.0], [0.2, 4.4, 4.0], 56], [[-6.0, 4.4, -3.8], [0, 4.0, 5], 52]],
      [17.1, [[-9.0, 5.2, 12.5], [0, 3.6, -2.6], 52], [[-8.2, 4.4, 8], [0, 3.8, -5], 52], A.ease.out],
      [18.95, [[-13, 3.0, 1.0], [0, 3.6, 0], 56], [[-12.2, 2.6, -0.4], [0, 3.6, 0], 55]],
      [19.7, [[-11.8, 3.2, 3.2], [0, 3.6, 3.6], 57], [[-7.4, 2.0, -0.6], [0, 1.2, -1.6], 50], inOut],
      [21.8, [[-13, 1.8, -1.0], [0, 3.4, -2.6], 58], [[-12.2, 2.4, -2.0], [0, 2.4, -3.4], 56]],
      [24.0, [[-8.8, 7.0, 16.4], [0, 3.0, -0.2], 53], [[-9.2, 5.6, 14], [0, 2.8, -1.6], 51]],
      [25.4, [[-6.6, 3.2, 3.6], [0.2, 3.7, -5], 50], [[-5.2, 3.0, 2.2], [0.2, 3.8, -5], 47]],
      [27.5, [[-3.4, 4.0, 4.4], [0, 3.1, -5], 60], [[-2.6, 4.2, 5.2], [0, 3.1, -5], 58]],
      [29.4, [[-8.6, 5.2, 6.8], [0, 3.2, -2.6], 56], [[-7.6, 4.4, 4.6], [0, 3.2, -3.8], 56], A.ease.out],
      [30.7, [[-6.0, 11.0, -14.2], [0, 2.6, 2.4], 50], [[-5.8, 10.2, -13], [0, 2.8, 3.2], 49]],
      [32.3, [[-9.6, 3.2, -5.6], [0, 5.0, 3.0], 60], [[-9.2, 2.8, -5.0], [0, 6.0, 4.0], 61]],
      [33.35, [[-8.6, 6.8, 16.8], [0, 3.5, -0.2], 53], [[-8.8, 6.0, 15.4], [0, 3.5, -1], 52]],
      [35.7, [[-6.8, 4.4, 5.8], [0, 3.8, -4.6], 58], [[-5.4, 3.6, 3.6], [0, 3.2, -5.4], 54], A.ease.out],
      [38.45, [[-5.4, 3.2, 4.6], [0.1, 3.5, -5], 50], [[-3.8, 2.9, 2.8], [0.1, 3.6, -5], 47]],
      [40.35, [[-13, 3.4, 0.4], [0, 3.6, 0.8], 60], [[-12.4, 3.0, 2.8], [0, 3.8, 3.4], 58]],
      [41.15, [[-9.2, 3.4, -1.2], [0, 4.2, 4.6], 52], [[-8.4, 3.4, -0.8], [0, 4.4, 4.9], 50]],
      [42.6, [[-13, 2.2, 2.4], [0, 4.0, 3.4], 59], [[-11.8, 2.0, 2.8], [0, 4.1, 3.2], 59]],
      [T.win - 0.1, [[-13, 2.6, 0.6], [0, 3.2, -0.4], 60], [[-12.4, 2.6, -1.6], [0, 2.2, -3.2], 58], A.ease.out],
      [T.sad, [[-5.4, 1.8, -2.6], [0.2, 4.8, 5], 54], [[-4.8, 2.4, -2.2], [0.2, 4.8, 5], 53]],
      [T.hero, [[-8.4, 4.6, 2.2], [0.4, 2.2, -5.4], 52], [[-7.4, 3.8, 0.8], [0.4, 2.2, -5.6], 50]],
      [T.end, [[-5.0, 2.6, -4.6], [0, 5.2, 5], 57], [[-3.8, 3.4, -4.2], [0, 5.4, 5], 55]],
    ];
    let cam, t0 = 0;
    for (const [t1, a, b, e = lin] of SHOTS) { if (t < t1) { const k = prog(t0, t1, e); cam = { pos: c3(a[0], b[0], k), look: c3(a[1], b[1], k), fov: A.lerp(a[2], b[2], k) }; break; } t0 = t1; }
    if (!cam) cam = { pos: [-0.9, 5.4, -8.4 + prog(T.end, DURATION, lin) * 1.5], look: [-0.9, 4.3, 8], fov: 58 };
    const shakeAt = (s0, amp, d = 0.5) => (t > s0 && t < s0 + d ? amp * (1 - (t - s0) / d) : 0);
    const sh = EVENTS.reduce((s, [te, , amt]) => s + shakeAt(te, 0.05 + Math.min(0.25, -amt * 0.012), 0.4), 0) + shakeAt(T.fall, 0.25) + shakeAt(T.koFall, 0.3) + shakeAt(T.ko, 0.3) + win(T.breath, 7.6, 0.2) * 0.06;
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(...cam.look); camera.rotation.z += Math.sin(t * 1.3) * 0.004; camera.updateMatrixWorld(true);

    // ================= HUD =================
    const H = S.hud, hp = { red: MAX.red, you: MAX.you }, tr = { red: MAX.red, you: MAX.you };
    for (const [te, who, amt] of EVENTS) {
      if (te > t) break;
      const next = Math.max(0, hp[who] + amt); tr[who] = Math.max(next, A.lerp(hp[who], next, prog(te + 0.3, te + 0.75))); hp[who] = A.lerp(hp[who], next, prog(te, te + 0.12, lin));
    }
    const barOn = popScale(t, 0.15) * (ending ? 0 : 1);
    H.hpR.draw({ hp: hp.red, trail: tr.red, max: MAX.red, poisoned: false, low: hp.red < 45 && Math.sin(t * 9) > 0 ? 1 : 0, used: t > T.clone }); H.hpR.item.set({ x: 272 + Math.sin(t * 70) * kR * 9, scale: barOn, opacity: 1 });
    H.hpY.draw({ hp: hp.you, trail: tr.you, max: MAX.you, poisoned: false, low: 0, used: false }); H.hpY.item.set({ x: 808 + Math.sin(t * 70) * kY * 9, scale: barOn, opacity: 1 });
    H.rounds.forEach((b, i) => { const a = ROUND_AT[i], z = ROUND_AT[i + 1] ?? T.win - 0.3; b.set({ scale: t >= a && t < z - 0.02 ? popScale(t, a, { dur: 0.25 }) : 0, opacity: ending ? 0 : 1 }); });
    const v = new V3();
    const floatAt = (n, who, life) => {
      const a = t - n.t; if (a < 0 || a > life || ending) { n.item.set({ opacity: 0 }); return; }
      if (who === 'red') v.set(rx, ARENA_TOP + (standR ? 4.6 : 2.8), n.kind === 'ko' ? 1.3 : bodyZ); else v.set(yx, ARENA_TOP + 5.4 + yy, yz); v.project(camera);
      const side = who === 'red' ? -1 : 1, x = Math.min(890, Math.max(190, (v.x * 0.5 + 0.5) * 1080 + side * 70)), y = Math.min(1340, Math.max(560, (v.y * 0.5 + 0.5) * 1920)) + A.ease.out(A.clamp01(a / life)) * 130;
      n.item.set({ x, y, scale: popScale(t, n.t, { dur: 0.22 }), opacity: 1 - A.clamp01((a - life + 0.3) / 0.3), rot: side * -0.08 });
    };
    for (const n of H.nums) floatAt(n, n.who, n.kind === 'crit' || n.kind === 'ko' ? 1.4 : 0.95);
    for (const n of H.dodges) floatAt(n, n.who, 0.8);
    const fl = (t1, amp, d) => (t >= t1 ? amp * (1 - (t - t1) / d) : 0);
    H.flash.set({ opacity: Math.max(0, fl(T.burn, 0.35, 0.14), fl(T.crit, 0.2, 0.14), fl(T.clone, 0.35, 0.2), fl(T.ko, 0.35, 0.16)) });
    const pop = (it, a, b, o = {}) => it.set({ scale: popScale(t, a, { tOut: b }), opacity: t < b + 0.3 ? 1 : 0, ...o });
    pop(H.crits[0], T.burn, 8.4, { rot: -0.06 }); pop(H.crits[1], T.crit - 0.05, 35.4, { rot: -0.06 }); pop(H.slipT, T.slip + 0.15, 21.7, { rot: -0.08 });
    pop(H.cloneT, T.clone, 26.4, { rot: 0.04 }); pop(H.whoT, 26.7, 27.9, { rot: -0.03 }); pop(H.four, T.four, 38.3); H.four.set({ scale: H.four.mesh.scale.x * (1 + 0.05 * Math.sin(t * 16)) });
    pop(H.standT, T.stand, 41.1, { rot: -0.05 }); pop(H.ko, T.ko + 0.1, 43.65, { rot: -0.06 }); pop(H.winT, T.win, T.sad - 0.2, { rot: -0.04 }); pop(H.sadT, T.sad + 0.2, T.hero - 0.2, { rot: 0.03 }); pop(H.banT, T.hero + 0.1, T.end - 0.3, { rot: -0.05 });
    pop(H.cta1, T.end + 0.2, T.you - 0.2); pop(H.cta1b, T.end + 1.95, T.you - 0.2);
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 }); H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.make), opacity: 1 });
    H.subs(t);
  },
};
