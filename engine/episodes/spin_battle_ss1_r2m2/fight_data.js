// SS1 R2M2 (semi-final) พีช vs bbkk: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R2M2/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 }, Y = { yaw: PI }, L = { ...Y, ...on() };
const JR = { yaw: PI, slide: 1 }, JL = { yaw: 0, slide: 1 };                          // unseen jump to the right side (facing left) / to the left side (facing right)
export const MAX = [212, 212], NAMES = ['พีช', 'bbkk'];
// ev: [fight time, who is hit (0 พีช, 1 bbkk), amount, kind, crit]   hits: [time, x, y, strength, kind]   orbs: [from, to, thrower, kind, size]   cuts: sword swings [time, who]
// gone: [who, out, back] = the ninja is invisible between two puffs of smoke   pets: [bite time, who, 'block']   beam: [start, meet, give, hit, end]
// sky: [who called it, appears, size at the start, size at the end] = the meteor that hangs over the arena and has not fallen yet
const SEG = [
  { id: 'open', end: 4.3, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'cutUpR', -3.8, RUN], [1.1, 'cutDownR', -1.9, S], [1.5, 'guard', -2.8, SL], [2.2, 'guard', -2.8], [2.5, 'hitBody', -2.4, S], [2.75, 'stagger', -1.2, SL], [3.0, 'load', -1.2, Y], [3.2, 'cutUpR', -1.6], [3.36, 'cutDownR', -2.2, S], [3.75, 'guard', -2.4], [4.3, 'guard', -3.0, { yaw: 0 }]],
    B: [[0, 'guard', 7, Y], [0.25, 'load', 7.2], [0.86, 'load', 3.6, RUN], [1.1, 'shieldUp', 1.9, S], [1.5, 'guard', 3.0, SL], [1.75, 'crouchHug', 3.0], [1.95, 'load', 3.0], [2.1, 'load', -7.0, JL], [2.24, 'shieldUp', -6.8], [2.5, 'shieldBash', -5.3, S], [2.9, 'guard', -5.6], [3.36, 'hitHead', -6.0, S], [3.6, 'stagger', -6.9, SL], [3.85, 'load', -6.9], [4.0, 'load', 3.6, JR], [4.3, 'guard', 3.6]],
    hits: [[1.1, 0, 4.2, 1.4, 'clash'], [2.5, -3.3, 4.0, 1.2, 'bash'], [3.36, -5.2, 4.4, 1.1, 'blade']], stops: [[1.1, 0.1], [2.5, 0.08], [3.36, 0.07]], cuts: [[0.98, 0], [3.25, 0]], gone: [[1, 1.9, 2.22], [1, 3.86, 4.06]], ev: [[2.5, 0, -18, 'weapon'], [3.36, 1, -15, 'weapon']] },
  // water against fire: the beams meet, water puts the fire out
  { id: 'beams', end: 2.9, cam: { yaw: -0.12, beams: 1 },
    A: [[0, 'guard', -3.0], [0.25, 'load', -5.6], [0.5, 'cast', -5.6, S], [1.4, 'cast', -5.5], [1.9, 'cast', -5.0], [2.3, 'pointR', -4.8], [2.9, 'guard', -4.6]],
    B: [[0, 'guard', 3.6, Y], [0.25, 'load', 5.4], [0.5, 'cast', 5.4, S], [1.4, 'cast', 5.3], [1.78, 'cast', 5.2], [1.88, 'hitBody', 5.6, S], [2.15, 'stagger', 6.8, SL], [2.55, 'load', 6.0], [2.9, 'guard', 4.8]],
    hits: [[0.72, 0, 4.2, 1.0, 'clash'], [1.87, 5.0, 4.1, 1.5, 'water']], stops: [[1.87, 0.1]], beam: [0.52, 0.72, 1.35, 1.87, 2.1], ev: [[1.87, 1, -35, 'water']] },
  { mega: 'นินจา', who: 0, ev: [['H', 1, -24, 'weapon']] },
  { id: 'reply', end: 2.3, cam: { yaw: 0.3 },
    A: [[0, 'guard', -3.6], [0.6, 'load', -3.4], [1.0, 'cutUpR', -2.6], [1.2, 'hitBody', -2.4, S], [1.5, 'stagger', -3.4, SL], [1.9, 'load', -3.4], [2.3, 'charge', -3.4]],
    B: [[0, 'lie', 3.6, L], [0.4, 'load', 3.4], [0.85, 'shieldUp', 2.4], [1.2, 'shieldBash', 0.6, { ...S, ...RUN }], [1.6, 'guard', 1.0], [2.3, 'guard', 1.8]],
    hits: [[1.2, -1.5, 4, 1.1, 'bash']], stops: [[1.2, 0.08]], notes: [[1.2, 1, 'โล่สวน!', 0.8]], ev: [[1.2, 0, -10, 'weapon']] },
  { mega: 'น้ำ', who: 0, ev: [['H', 1, -24, 'water']] },
  // dog, fire, dog
  { id: 'bites', end: 3.3, cam: { yaw: -0.27 },
    A: [[0, 'guard', -2.5], [0.4, 'pointR', -2.7], [1.0, 'pointR', -2.8], [1.6, 'guard', -3.0], [1.85, 'block', -3.1], [1.97, 'hitBody', -3.3, S], [2.25, 'floatHurt', -4.0, { air: 0.6 }], [2.6, 'stagger', -4.4], [2.82, 'hitBody', -4.5, S], [3.1, 'stagger', -4.8, SL], [3.3, 'load', -4.6]],
    B: [[0, 'lie', 5.4, L], [0.35, 'load', 5.2], [0.76, 'hitHead', 5.0, S], [1.05, 'stagger', 5.4], [1.35, 'load', 5.2], [1.6, 'throwUpR', 5.0], [1.78, 'pointR', 4.7, S], [2.2, 'liftR', 4.5], [2.8, 'pointR', 4.3], [3.3, 'guard', 4.0]],
    hits: [[1.96, -2.7, 4, 1.4, 'fire']], stops: [[0.76, 0.06], [1.97, 0.08], [2.82, 0.06]], orbs: [[1.78, 1.96, 1, 'fire', 1.5]], pets: [[0.76, 0], [2.82, 1]],
    ev: [[0.76, 1, -8, 'pet'], [1.96, 0, -20, 'fire'], [2.82, 0, -8, 'pet']] },
  { id: 'counter', end: 2.5, cam: { yaw: 0.3 },
    A: [[0, 'load', -4.6], [0.45, 'cutUpR', -1.0, RUN], [0.65, 'cutDownR', 0.2, S], [1.0, 'guard', -0.4], [1.45, 'cutUpR', -0.8], [1.72, 'hitBody', -1.2, S], [2.0, 'stagger', -2.4, SL], [2.5, 'load', -2.6]],
    B: [[0, 'guard', 4.0, Y], [0.5, 'block', 3.9], [0.66, 'hitHead', 4.1, S], [0.95, 'stagger', 5.0, SL], [1.25, 'load', 4.4], [1.5, 'shieldUp', 3.0], [1.72, 'shieldBash', 1.9, S], [2.1, 'guard', 2.2], [2.5, 'guard', 2.6]],
    hits: [[0.66, 3.2, 4.4, 1.2, 'blade'], [1.72, -0.2, 4, 1.1, 'bash']], stops: [[0.66, 0.08], [1.72, 0.08]], cuts: [[0.53, 0]], notes: [[0.66, 0, 'สวนกลับ!', 0.8]], ev: [[0.66, 1, -8, 'counter'], [1.72, 0, -9, 'weapon']] },
  { mega: 'นักฆ่าเงา', who: 0, ev: [['H', 1, -24, 'combo']] },
  // bbkk calls the meteor; it only hangs there, so พีช hits first
  { id: 'call1', end: 5.2, cam: { yaw: -0.25, sky: [1.1, 3.3] }, sky: [1, 1.6, 1.6, 2.4],
    A: [[0, 'stand', -3.2], [0.6, 'guard', -3.4], [1.7, 'guard', -3.6], [2.0, 'stagger', -3.9], [2.9, 'stagger', -4.0], [3.4, 'charge', -4.2], [3.85, 'throwUpR', -3.8], [4.05, 'pointR', -3.5, S], [4.6, 'liftR', -3.4], [5.2, 'guard', -3.2]],
    B: [[0, 'lie', 3.6, L], [0.5, 'load', 3.6], [1.0, 'roar', 3.7], [1.5, 'armsUp', 3.8], [3.6, 'armsUp', 4.0], [4.12, 'armsUp', 4.0], [4.25, 'hitBody', 4.4, S], [4.5, 'floatHurt', 5.4, { air: 0.7 }], [4.85, 'stagger', 5.8], [5.2, 'guard', 5.4]],
    hits: [[4.24, 3.7, 4, 1.5, 'water']], stops: [[4.25, 0.1]], orbs: [[4.05, 4.24, 0, 'water', 1.6]], notes: [[2.3, 1, 'กำลังตกลงมา...', 1.1]], ev: [[4.24, 1, -23, 'water']] },
  // the shield stops the dog and strikes back
  { id: 'shield', end: 3.2, cam: { yaw: 0.27 }, sky: [1, -1, 2.4, 3.0],
    A: [[0, 'load', -3.4], [0.5, 'guard', -3.2], [0.9, 'pointR', -3.0], [1.6, 'pointR', -3.0], [1.95, 'guard', -2.6], [2.15, 'hitBody', -2.8, S], [2.4, 'floatHurt', -3.8, { air: 0.7 }], [2.8, 'stagger', -4.6], [3.2, 'load', -4.4]],
    B: [[0, 'guard', 4.8, Y], [0.9, 'shieldUp', 4.2], [1.35, 'shieldUp', 4.4, S], [1.6, 'load', 3.8], [1.92, 'shieldUp', 1.4, RUN], [2.15, 'shieldBash', 0.2, S], [2.6, 'guard', 0.8], [3.2, 'guard', 1.8]],
    hits: [[1.35, 3.0, 3.9, 0.9, 'bash'], [2.15, -1.9, 4, 1.4, 'bash']], stops: [[1.35, 0.08], [2.15, 0.1]], pets: [[1.35, 0, 'block']], notes: [[1.35, 1, '🛡️ กันได้!', 0.7]], ev: [[2.15, 0, -9, 'reflect']] },
  { id: 'behind', end: 3.0, cam: { yaw: -0.3 }, sky: [1, -1, 3.0, 4.2],
    A: [[0, 'load', -4.4], [0.45, 'crouchHug', -4.4], [0.6, 'load', -4.4], [0.75, 'load', 6.6, JR], [0.92, 'cutUpR', 6.2], [1.15, 'cutDownR', 5.5, S], [1.6, 'guard', 5.4], [2.0, 'load', 5.4], [2.15, 'load', -4.4, JL], [2.5, 'guard', -4.2], [3.0, 'stagger', -4.2]],
    B: [[0, 'guard', 2.0, Y], [0.6, 'stagger', 2.0], [1.15, 'hitBody', 1.6, S], [1.5, 'stagger', 0.4, SL], [1.9, 'load', 0.5], [2.4, 'armsUp', 0.9], [3.0, 'armsUp', 1.0]],
    hits: [[1.15, 2.6, 4.2, 1.4, 'blade']], stops: [[1.15, 0.1]], cuts: [[1.03, 0]], gone: [[0, 0.5, 0.82], [0, 2.02, 2.24]], ev: [[1.15, 1, -24, 'weapon']] },
  { mega: 'เรียกอุกกาบาต', key: 'meteor1', who: 1, ev: [['H', 0, -71, 'ult']] },
  // shield, fire, dog: down to 26
  { id: 'press', end: 4.2, cam: { yaw: 0.28 },
    A: [[0, 'lie', -5.0, on()], [0.5, 'load', -4.6], [0.8, 'guard', -4.2], [1.0, 'hitBody', -4.2, S], [1.3, 'stagger', -5.2, SL], [1.7, 'block', -5.2], [2.02, 'hitBody', -5.3, S], [2.3, 'floatHurt', -6.0, { air: 0.6 }], [2.65, 'stagger', -6.2], [2.92, 'hitBody', -6.3, S], [3.25, 'stagger', -6.9, SL], [4.2, 'stagger', -6.9]],
    B: [[0, 'stand', 1.0, Y], [0.4, 'load', 0.6], [0.8, 'shieldUp', -0.2, RUN], [1.0, 'shieldBash', -1.3, S], [1.35, 'guard', -0.6], [1.65, 'throwUpR', -0.2], [1.84, 'pointR', -0.5, S], [2.3, 'liftR', -0.4], [2.9, 'pointR', -0.4], [3.4, 'guard', 0], [4.2, 'guard', 0.6]],
    hits: [[1.0, -3.3, 4, 1.2, 'bash'], [2.01, -4.7, 4, 1.4, 'fire']], stops: [[1.0, 0.08], [2.02, 0.08], [2.92, 0.06]], orbs: [[1.84, 2.01, 1, 'fire', 1.4]], pets: [[2.92, 1]],
    ev: [[1.0, 0, -11, 'weapon'], [2.01, 0, -18, 'fire'], [2.92, 0, -12, 'pet']] },
  // 26 against 27: quiet, one knee, then both arms go up
  { id: 'calm', end: 4.2, cam: { low: 1.9, sky: [2.1, 9] }, sky: [0, 2.6, 1.8, 2.8],
    A: [[0, 'stagger', -5.6], [1.2, 'stagger', -5.6], [1.8, 'load', -5.4], [2.4, 'roar', -5.2], [2.8, 'armsUp', -5.0], [4.2, 'armsUp', -5.0]],
    B: [[0, 'guard', 3.0, Y], [1.6, 'guard', 3.2], [2.6, 'guard', 3.4], [3.0, 'stagger', 3.8], [4.2, 'stagger', 4.0]] },
  // bbkk comes from behind once more: five points left
  { id: 'last', end: 4.3, cam: { yaw: -0.24, sky: [3.0, 9] }, sky: [0, -1, 2.8, 4.4],
    A: [[0, 'armsUp', -2.6], [0.95, 'armsUp', -2.6], [1.3, 'hitBody', -2.2, S], [1.58, 'limp', -1.2, { air: 1.0, pitch: 0.9 }], [1.88, 'lie', -0.4, { pitch: PI / 2, air: -1.76, stop: 1 }], [2.7, 'lie', -0.4, on(PI / 2)], [3.3, 'load', -0.8], [3.7, 'stagger', -1.0], [4.05, 'fistUp', -1.0], [4.3, 'fistUp', -1.0]],
    B: [[0, 'guard', 3.6, Y], [0.45, 'crouchHug', 3.6], [0.6, 'load', 3.6], [0.8, 'load', -6.8, JL], [1.0, 'shieldUp', -6.6], [1.3, 'shieldBash', -5.1, S], [1.8, 'guard', -5.0], [2.6, 'guard', -4.8], [3.0, 'load', -4.8], [3.15, 'load', 4.6, JR], [3.5, 'guard', 4.4], [4.3, 'stagger', 4.6]],
    hits: [[1.3, -3.1, 4, 1.6, 'bash'], [1.88, -0.6, 0.3, 0.7, 'ground']], stops: [[1.3, 0.12]], slow: [[1.12, 1.28, 0.6]], gone: [[1, 0.5, 0.94], [1, 3.02, 3.24]], ev: [[1.3, 0, -21, 'weapon']] },
  { mega: 'เรียกอุกกาบาต', key: 'meteor0', who: 0, ev: [['H', 1, -78, 'ult']] },
  { id: 'down', end: 1.7, cam: { down: 1 },
    A: [[0, 'guard', -2.6], [0.7, 'stand', -2.5], [1.7, 'fistUp', -2.5]],
    B: [[0, 'lie', 4.2, L], [1.7, 'lie', 4.2, L]] },
];
let T = 0; const hp = [...MAX];
export const SEGS = SEG.map((s) => {
  const o = { ...s, t0: T };
  if (s.mega) { const k = SKILLS[s.mega], W = megaWarp(k); o.W = W; o.skill = k; o.real = (f) => (typeof f === 'string' ? W.real(W.H) + (+f.slice(1) || 0) : W.real(f)); }
  else { const W = timeWarp({ stops: s.stops || [], slow: s.slow || [], end: s.end }); o.W = W; o.real = (f) => W.real(f); }
  o.d = o.W.duration; T += o.d; o.t1 = T; return o;
});
export const DURATION = T;
export const seg = (id) => SEGS.find((s) => s.key === id) || SEGS.find((s) => s.id === id || s.mega === id);
export const at = (id, f) => { const s = seg(id); return s.t0 + s.real(f); };          // clip time of a fight beat
// damage numbers with the health left after each one
export const EVENTS = SEGS.flatMap((s) => (s.ev || []).map(([f, who, amt, kind, crit]) => ({ t: s.t0 + s.real(f), who, amt, kind, crit: !!crit }))).sort((a, b) => a.t - b.t)
  .map((e) => { hp[e.who] = Math.min(MAX[e.who], Math.max(0, hp[e.who] + e.amt)); return { ...e, hp: [...hp] }; });
export const KO = at('meteor0', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
