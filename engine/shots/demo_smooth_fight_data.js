// Choreography of the smooth-fight demo (no real contestants, no result). Shared by the picture and the sound.
import { timeWarp } from '../lib/brawl.js';
const PI = Math.PI;
export const A = [   // Ohm, fire
  [0, 'guard', -3.3], [0.2, 'load', -3.6], [0.5, 'windR', -2.6], [0.64, 'punchR', -1.65, { stop: 1 }],
  [0.8, 'windL', -1.9], [0.92, 'punchL', -1.6, { stop: 1 }], [1.02, 'windR', -1.5], [1.12, 'punchR', -1.3], [1.26, 'duck', -1.35], [1.4, 'bodyR', -1.0, { stop: 1 }], [1.54, 'punchL', -0.7, { stop: 1 }], [1.68, 'windR', -0.7],
  [1.84, 'hitBody', -1.5], [2.1, 'hitBody', -3.4, { slide: 1 }], [2.26, 'load', -3.4], [2.46, 'slide', -2.0, { slide: 1 }], [2.74, 'slide', 0.9, { slide: 1 }], [2.95, 'load', 1.6, { yaw: PI, slide: 1 }],
  [3.2, 'windR', -0.6, { run: 1 }], [3.3, 'uwindR', -1.1], [3.44, 'upperR', -1.5, { stop: 1 }], [3.6, 'load', -1.6], [3.8, 'airPunchL', -2.1, { air: 2.9 }], [3.92, 'airPunchR', -2.4, { air: 3.4 }], [4.03, 'airPunchL', -2.6, { air: 3.6 }],
  [4.2, 'axeUp', -2.8, { air: 3.9, pitch: 0 }], [4.34, 'axeDown', -2.9, { air: 3.5, stop: 1 }], [4.62, 'tuck', -2.6, { air: 1.0 }], [4.76, 'load', -2.4], [4.98, 'charge', -1.8], [5.16, 'charge', -1.7], [5.24, 'cast', -1.9, { stop: 1 }], [5.44, 'cast', -1.7, { slide: 1 }],
  [5.76, 'windR', -3.3, { run: 1 }], [5.86, 'punchR', -3.6], [5.96, 'punchL', -3.65], [6.06, 'punchR', -3.7], [6.16, 'punchL', -3.7], [6.26, 'punchR', -3.75], [6.36, 'punchL', -3.75],
  [6.5, 'windR', -3.6], [6.6, 'hitHead', -3.1], [6.74, 'block', -2.7, { slide: 1 }], [6.88, 'hitHead', -2.2], [7.08, 'stagger', -1.7], [7.24, 'slip', -1.2], [7.36, 'uwindR', -1.4], [7.52, 'punchR', -2.2, { stop: 1 }],
  [7.85, 'punchR', -2.9, { slide: 1 }], [8.25, 'guard', -3.6], [8.7, 'stand', -4.2, { yaw: PI * 1.4 }], [9.05, 'fistUp', -4.2], [9.6, 'fistUp', -4.2],
];
export const B = [   // Red, water
  [0, 'guard', 3.3, { yaw: PI }], [0.2, 'load', 3.6], [0.5, 'windR', 2.6], [0.64, 'punchR', 1.65, { stop: 1 }],
  [0.8, 'guard', 1.9], [0.92, 'block', 1.75, { stop: 1 }], [1.12, 'slip', 1.95], [1.26, 'hookR', 1.55], [1.42, 'hitBody', 1.95, { stop: 1 }], [1.56, 'hitHead', 2.3, { stop: 1 }], [1.7, 'chamberR', 1.9], [1.8, 'kickR', 1.6, { stop: 1 }],
  [1.98, 'guard', 1.2], [2.2, 'load', -0.1, { run: 1 }], [2.44, 'flyKick', -1.5, { air: 2.9 }], [2.62, 'flyKick', -3.0, { air: 2.9 }], [2.84, 'tuck', -4.6, { air: 1.2 }], [2.98, 'load', -5.1, { yaw: 2 * PI }],
  [3.14, 'windR', -4.9], [3.28, 'hookR', -4.4], [3.38, 'hookR', -4.3], [3.46, 'hitHead', -4.5, { air: 0.6 }], [3.68, 'limp', -5.0, { air: 2.8, pitch: -0.5 }], [3.82, 'hitHead', -5.2, { air: 3.3, pitch: -0.25 }], [3.93, 'hitBody', -5.4, { air: 3.6, pitch: 0.1 }], [4.04, 'hitHead', -5.6, { air: 3.7, pitch: -0.3 }],
  [4.2, 'block', -5.4, { air: 3.6 }], [4.35, 'hitBody', -5.4, { air: 3.1, pitch: -0.3 }], [4.5, 'limp', -5.7, { air: -1.7, pitch: -PI / 2, stop: 1 }], [4.6, 'limp', -6.1, { air: -1.1, pitch: -2.2 }], [4.78, 'ball', -6.8, { air: -0.9, pitch: -4.2 }], [4.95, 'load', -7.3, { pitch: -2 * PI, air: 0 }],
  [5.1, 'charge', -7.3, { pitch: -2 * PI }], [5.16, 'charge', -7.3, { pitch: -2 * PI }], [5.24, 'cast', -7.1, { pitch: -2 * PI, stop: 1 }], [5.44, 'cast', -7.3, { pitch: -2 * PI, slide: 1 }],
  [5.76, 'windL', -6.9, { pitch: -2 * PI }], [5.86, 'punchL', -6.7, { pitch: -2 * PI }], [5.96, 'punchR', -6.75, { pitch: -2 * PI }], [6.06, 'punchL', -6.8, { pitch: -2 * PI }], [6.16, 'punchR', -6.8, { pitch: -2 * PI }], [6.26, 'punchL', -6.85, { pitch: -2 * PI }], [6.36, 'punchR', -6.8, { pitch: -2 * PI }],
  [6.48, 'windL', -6.6, { pitch: -2 * PI }], [6.57, 'punchL', -6.3, { pitch: -2 * PI, stop: 1 }], [6.72, 'windR', -5.9, { pitch: -2 * PI }], [6.84, 'punchR', -5.4, { pitch: -2 * PI, stop: 1 }], [7.02, 'windL', -5.4, { pitch: -2 * PI }], [7.24, 'punchL', -4.9, { pitch: -2 * PI }], [7.42, 'punchL', -5.2, { pitch: -2 * PI }],
  [7.55, 'hitHead', -6.0, { pitch: -2 * PI, air: 0.3 }], [7.85, 'limp', -7.6, { pitch: -2 * PI - 0.9, air: 1.7 }], [8.15, 'lie', -8.4, { pitch: -2.5 * PI, air: -1.75, stop: 1 }], [8.3, 'lie', -8.8, { pitch: -2.5 * PI, air: -1.45 }], [8.45, 'lie', -9.1, { pitch: -2.5 * PI, air: -1.78 }], [9.6, 'lie', -9.2, { pitch: -2.5 * PI, air: -1.8 }],
];
// keep them an arm's length apart (they swap sides at ~2.5 s); fists meeting fists need more room
const gap = (t) => (t < 0.55 ? 0 : t < 1.0 ? 0.6 : t > 5.7 && t < 6.45 ? 0.75 : t > 8.2 ? 0 : 0.4), side = (t) => (t < 2.3 ? -1 : t > 2.7 ? 1 : 0);
A.forEach((k) => { k[2] += side(k[0]) * gap(k[0]); }); B.forEach((k) => { k[2] -= side(k[0]) * gap(k[0]); });
// contacts: [time, x, height, strength, kind]
export const HITS = [
  [0.64, 0, 4.2, 1.0, 'clash'], [0.92, 0.5, 4.2, 0.4, 'block'], [1.4, 1.2, 3.4, 0.6, 'hit'], [1.54, 1.6, 5, 0.6, 'hit'], [1.8, -0.8, 3.4, 0.9, 'hit'], [3.44, -4, 5, 1.0, 'hit'],
  [3.8, -4.7, 7.6, 0.5, 'hit'], [3.92, -5, 7.8, 0.5, 'hit'], [4.03, -5.1, 8.4, 0.6, 'hit'], [4.34, -5.1, 7, 0.9, 'hit'], [4.5, -5.8, 0.4, 1.3, 'ground'], [5.4, -4.5, 3.8, 1.6, 'boom'],
  [5.86, -5.15, 4.2, 0.4, 'clash'], [5.96, -5.2, 4.2, 0.4, 'clash'], [6.06, -5.25, 4.2, 0.4, 'clash'], [6.16, -5.25, 4.2, 0.4, 'clash'], [6.26, -5.3, 4.2, 0.4, 'clash'], [6.36, -5.3, 4.2, 0.5, 'clash'],
  [6.57, -3.4, 5, 0.7, 'hit'], [6.84, -2.6, 5, 0.8, 'hit'], [7.52, -5.8, 5, 2.0, 'final'], [8.15, -9, 0.4, 1.0, 'ground'],
];
export const W = timeWarp({ stops: [[0.64, 0.07], [1.54, 0.04], [1.8, 0.06], [3.44, 0.08], [4.34, 0.07], [5.4, 0.05], [6.84, 0.06], [7.52, 0.24]], slow: [[7.1, 7.44, 0.35], [7.52, 7.7, 0.4]], end: 9.6 });
