// The 60 skills. Each: name (Thai move name), d (seconds), A / B key tracks, hits [time, x, height, strength, kind, colour], snd [[time, sound]], fx(f, env, { a, b, t }).
// kind: hit | block | guardA (A is the one hit) | ground. three.js-free: the sound script reads it too.
import { race } from './race.js';
import { power } from './power.js';
import { weapon } from './weapon.js';
import { pet } from './pet.js';
import { ult } from './ult.js';
import { combo } from './combo.js';
export const SKILLS = {};
for (const [w, set] of Object.entries({ race, power, weapon, pet, ult, combo })) for (const [k, s] of Object.entries(set)) { s.wheel = w; s.label = k; s.hits.sort((a, b) => a[0] - b[0]); s.A.sort((a, b) => a[0] - b[0]); s.B.sort((a, b) => a[0] - b[0]); SKILLS[k] = s; }
