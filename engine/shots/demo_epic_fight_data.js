// Epic-fight demo: choreography, contacts, time and sound cues (no three.js, the sound script reads it too).
// No real contestants and no result: it only shows the new camera work and the size of the skills.
import { timeWarp } from '../lib/brawl.js';
import '../lib/skills/keys.js';
const PI = Math.PI;
export const A = [   // Ohm
  [0, 'guard', -5.6], [0.22, 'load', -5.8], [0.54, 'windR', -3.0, { run: 1 }], [0.68, 'punchR', -2.0, { stop: 1 }], [0.86, 'windL', -2.2], [0.97, 'punchL', -1.9, { stop: 1 }], [1.1, 'hookR', -1.9], [1.24, 'duck', -2.0], [1.4, 'uwindR', -1.7], [1.54, 'upperR', -1.3, { stop: 1, air: 0.5 }],
  [1.78, 'load', -1.4], [1.95, 'windL', -1.5], [2.08, 'hitBody', -2.0, { stop: 1 }], [2.3, 'hitBody', -4.6, { slide: 1 }], [2.6, 'stagger', -6.8, { slide: 1 }], [3.0, 'guard', -7], [3.7, 'guard', -7], [4.1, 'stagger', -7.2], [4.6, 'guard', -7], [4.95, 'fistUp', -7], [5.18, 'fistUp', -7], [5.32, 'slamR', -6.8, { stop: 1 }],
  [5.85, 'slamR', -6.8], [6.25, 'armsUp', -6.9], [7.4, 'armsUp', -6.9], [7.9, 'guard', -6.9], [8.5, 'liftR', -7.0], [8.95, 'liftR', -7.0], [9.05, 'pointR', -6.7, { stop: 1 }], [10.3, 'pointR', -6.7], [10.5, 'crouchHug', -7.0], [11.3, 'crouchHug', -7.0], [11.8, 'stand', -6.9], [13.2, 'stand', -6.9],
];
export const B = [   // Red
  [0, 'guard', 5.6, { yaw: PI }], [0.22, 'load', 5.8], [0.54, 'windR', 3.0, { run: 1 }], [0.68, 'block', 1.9, { stop: 1 }], [0.98, 'hitHead', 2.2, { stop: 1 }], [1.12, 'windR', 2.2], [1.25, 'hookR', 1.7], [1.42, 'hookR', 1.9], [1.55, 'hitHead', 2.4, { stop: 1, air: 0.4 }], [1.74, 'tuck', 2.7, { air: 0.7 }],
  [1.9, 'chamberR', 2.0], [2.07, 'kickR', 1.6, { stop: 1 }], [2.35, 'guard', 1.8], [2.6, 'load', 2.0], [2.95, 'tuck', 5.6, { air: 4.2 }], [3.3, 'load', 9.4, { stop: 1 }], [3.55, 'fistUp', 9.4], [3.8, 'armsUp', 9.4], [4.7, 'armsUp', 9.4], [4.9, 'cast', 9.2, { stop: 1 }], [6.4, 'cast', 9.2], [7.05, 'stagger', 9.5, { stop: 1 }], [7.5, 'crouchHug', 9.8], [8.2, 'stagger', 9.9], [8.8, 'stagger', 10.4, { slide: 1 }],
  [9.1, 'block', 10.2], [9.35, 'block', 10.4], [10.1, 'crouchHug', 11.3, { slide: 1 }], [10.3, 'hitBody', 11.4, { stop: 1, air: 0.4 }], [10.6, 'limp', 12.6, { air: 5.0, pitch: -1.6 }], [11.0, 'limp', 13.2, { air: 2.4, pitch: -1.2 }], [11.25, 'lie', 13.4, { air: -1.76, pitch: -PI / 2, stop: 1 }], [13.2, 'lie', 13.4, { air: -1.78, pitch: -PI / 2 }],
];
// contacts: [fight time, x, y, strength, kind, z]
export const HITS = [
  [0.68, 0, 4.2, 1.0, 'hit'], [0.98, 0.9, 5, 0.6, 'hit'], [1.55, 1.2, 5.2, 1.1, 'hit'], [2.08, -0.8, 3.5, 1.2, 'hit'], [3.3, 9.4, 0.3, 0.5, 'ground'], [4.9, 9.4, 5, 0.6, 'cast'], [5.32, -5.4, 0.3, 1.2, 'ground'], [5.75, -9, 0.5, 2.2, 'erupt'], [7.05, 1, 38, 3.2, 'meteor'], [8.35, 0, 18, 1.6, 'roar'], [9.12, 0, 18, 1.0, 'breath'], [10.3, 11, 3, 3.6, 'final'], [11.25, 13.4, 0.3, 0.6, 'ground'],
];
export const W = timeWarp({ stops: [[0.68, 0.08], [0.98, 0.05], [1.55, 0.1], [2.08, 0.1], [5.32, 0.08], [7.05, 0.1], [10.3, 0.14]], slow: [[2.08, 2.2, 0.4], [4.9, 5.2, 0.32], [6.8, 7.05, 0.5], [7.05, 7.35, 0.45], [10.3, 10.6, 0.5]], end: 13.2 });
export const NAMES = [{ who: 'B', t0: 3.6, t1: 4.35, big: 'อุกกาบาตล้างโลก', col: '#c25aff' }, { who: 'A', t0: 4.92, t1: 5.7, big: 'ราชันมังกรเพลิง', col: '#ffd23a' }];
export const SND = [[0.3, 'whoosh'], [1.12, 'whoosh'], [1.95, 'whoosh'], [2.7, 'whoosh'], [3.6, 'dark'], [4.2, 'sky'], [4.95, 'charge'], [5.4, 'magic'], [5.75, 'erupt'], [6.1, 'roar'], [7.5, 'flyby'], [8.32, 'bigroar'], [9.1, 'breath'], [12.0, 'growl']];
