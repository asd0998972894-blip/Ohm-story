// SS1 R3M1 (the final) เอวา vs พีช: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R3M1/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 }, Y = { yaw: PI }, L = { ...Y, ...on() };
export const MAX = [228, 228], NAMES = ['เอวา', 'พีช'];
// ev: [fight time, who is hit (0 เอวา, 1 พีช), amount, kind, crit]   hits: [time, x, y, strength, kind]
// orbs: [from, to, thrower, kind, size, 'block']   pets: [bite time, whose cat, 'block']   whips: [thrown, arrives, 'miss'] = พีช's chain
// cut (on a mega skill): the picture leaves the skill at its big hit, the next link shows what the blast did   hold: the blast against the shield starts at once
const SEG = [
  { id: 'open', end: 4.5, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'shieldUp', -3.6, RUN], [1.1, 'shieldBash', -1.9, S], [1.5, 'shieldUp', -2.0], [2.2, 'guard', -2.0], [2.62, 'hitBody', -2.3, S], [2.95, 'stagger', -3.4, SL], [3.3, 'load', -3.2], [3.68, 'shieldBash', -1.6, { ...S, ...RUN }], [4.1, 'shieldUp', -2.6, SL], [4.5, 'guard', -3.0]],
    B: [[0, 'guard', 7, Y], [0.25, 'load', 7.2], [0.86, 'windR', 3.4, RUN], [1.1, 'hitHead', 2.0, S], [1.4, 'stagger', 3.8, SL], [1.8, 'load', 4.0], [2.2, 'throwUpR', 4.4], [2.45, 'punchR', 4.0, S], [2.8, 'punchR', 3.8], [3.2, 'windL', 3.6], [3.68, 'punchL', 2.0, { ...S, ...RUN }], [4.1, 'stagger', 3.2, SL], [4.5, 'guard', 3.8]],
    hits: [[1.1, 0.1, 4.1, 1.3, 'bash'], [2.62, -1.5, 4.0, 1.2, 'blade'], [3.68, 0.2, 4.1, 1.3, 'clash']], stops: [[1.1, 0.09], [2.62, 0.08], [3.68, 0.1]], whips: [[2.45, 2.62]], ev: [[1.1, 1, -7, 'weapon'], [2.62, 0, -11, 'weapon']] },
  // fire against the shield, the bash, the white cat
  { id: 'block', end: 4.3, cam: { yaw: -0.27 },
    A: [[0, 'guard', -3.2], [0.6, 'shieldUp', -3.2], [1.15, 'shieldUp', -3.5, S], [1.5, 'load', -3.2], [1.95, 'shieldBash', 0.2, { ...S, ...RUN }], [2.4, 'shieldUp', -0.4], [2.75, 'guard', -0.8], [2.96, 'hitHead', -1.1, S], [3.3, 'stagger', -1.9, SL], [3.7, 'load', -2.4], [4.3, 'guard', -2.8]],
    B: [[0, 'guard', 4.0, Y], [0.3, 'charge', 4.2], [0.8, 'throwUpR', 4.2], [0.95, 'pointR', 3.9, S], [1.4, 'guard', 3.8], [1.8, 'block', 3.8], [1.96, 'hitBody', 4.0, S], [2.3, 'floatHurt', 5.0, { air: 0.7 }], [2.65, 'pointR', 5.6], [3.3, 'pointR', 5.4], [3.8, 'load', 4.8], [4.3, 'guard', 4.2]],
    hits: [[1.95, 2.0, 4, 1.4, 'bash']], stops: [[1.15, 0.08], [1.95, 0.1], [2.96, 0.05]], orbs: [[0.95, 1.15, 1, 'fire', 1.6, 'block']], pets: [[2.96, 1]], notes: [[1.17, 0, '🛡️ กันได้!', 0.8]], ev: [[1.95, 1, -9, 'reflect'], [2.96, 0, -4, 'pet']] },
  { mega: 'น้ำ', key: 'wave1', who: 0, ev: [['H', 1, -54, 'water', true]] },
  // the black cat, the shield, and พีช answers with the chain
  { id: 'trade', end: 4.3, cam: { yaw: 0.28 },
    A: [[0, 'guard', -2.8], [0.4, 'pointR', -2.8], [0.95, 'guard', -2.4], [1.25, 'shieldUp', -0.6, RUN], [1.5, 'shieldBash', 1.0, S], [1.95, 'shieldUp', 0.2], [2.5, 'guard', -0.6], [2.97, 'hitBody', -1.0, S], [3.25, 'floatHurt', -2.2, { air: 0.7 }], [3.65, 'stagger', -3.0], [4.3, 'stagger', -3.2]],
    B: [[0, 'lie', 5.6, L], [0.4, 'load', 5.2], [0.8, 'hitHead', 5.0, S], [1.1, 'stagger', 5.2], [1.35, 'block', 4.9], [1.5, 'hitBody', 4.9, S], [1.8, 'stagger', 6.2, SL], [2.1, 'load', 6.2], [2.5, 'throwUpR', 5.4], [2.8, 'punchR', 4.6, S], [3.2, 'punchR', 4.4], [3.7, 'charge', 4.2], [4.3, 'charge', 4.0]],
    hits: [[1.5, 2.9, 4, 1.2, 'bash'], [2.97, -0.2, 4, 1.4, 'blade']], stops: [[0.8, 0.05], [1.5, 0.08], [2.97, 0.1]], pets: [[0.8, 0]], whips: [[2.8, 2.97]], notes: [[2.98, 1, 'สวนกลับ!', 0.8]], ev: [[0.8, 1, -4, 'pet'], [1.5, 1, -7, 'weapon'], [2.97, 0, -13, 'weapon']] },
  { mega: 'ไฟ', who: 1, ev: [['H', 0, -17, 'fire']] },
  // the shield stops the cat, bash, water, black cat: down to 95
  { id: 'wet', end: 5.9, cam: { yaw: -0.26 },
    A: [[0, 'lie', -5.4, on()], [0.45, 'load', -5.0], [0.85, 'shieldUp', -4.6], [1.25, 'shieldUp', -4.8, S], [1.55, 'load', -4.4], [1.95, 'shieldBash', -1.2, { ...S, ...RUN }], [2.4, 'guard', -1.8], [2.8, 'throwUpR', -2.2], [3.0, 'pointR', -1.9, S], [3.6, 'liftR', -1.9], [4.1, 'pointR', -2.0], [4.8, 'guard', -2.4], [5.9, 'guard', -3.0]],
    B: [[0, 'stand', 2.6, Y], [0.5, 'pointR', 2.6], [1.3, 'pointR', 2.6], [1.7, 'block', 2.5], [1.96, 'hitBody', 2.6, S], [2.3, 'stagger', 3.9, SL], [2.8, 'load', 4.0], [3.05, 'block', 4.0], [3.2, 'hitBody', 4.2, S], [3.5, 'floatHurt', 5.4, { air: 1.0 }], [3.9, 'stagger', 6.0], [4.32, 'hitHead', 5.9, S], [4.7, 'stagger', 6.4, SL], [5.3, 'stagger', 6.0], [5.9, 'load', 5.4]],
    hits: [[1.95, 0.6, 4, 1.3, 'bash'], [3.19, 3.5, 4, 1.6, 'water']], stops: [[1.25, 0.08], [1.95, 0.08], [3.19, 0.1], [4.32, 0.06]], orbs: [[3.0, 3.19, 0, 'water', 1.7]], pets: [[1.25, 1, 'block'], [4.32, 0]], notes: [[1.27, 0, '🛡️ กันได้อีก!', 0.8]],
    ev: [[1.95, 1, -9, 'reflect'], [3.19, 1, -38, 'water'], [4.32, 1, -5, 'pet']] },
  // เอวา slides under the chain
  { id: 'dodge', end: 2.3, cam: { yaw: 0.3 },
    A: [[0, 'guard', -3.2], [0.6, 'guard', -3.4], [0.88, 'slide', -2.6, S], [1.3, 'slide', -1.4, SL], [1.65, 'guard', -1.4], [2.3, 'guard', -2.6]],
    B: [[0, 'load', 5.0, Y], [0.45, 'throwUpR', 4.8], [0.75, 'punchR', 4.4, S], [1.3, 'punchR', 4.3], [1.7, 'windR', 4.0], [2.3, 'guard', 3.4]],
    stops: [[0.92, 0.12]], slow: [[0.8, 1.15, 0.5]], whips: [[0.75, 0.98, 'miss']], notes: [[0.95, 0, 'หลบได้!', 0.8]] },
  { mega: 'โซ่ตะขอ', who: 1, ev: [['H', 0, -7, 'hook', true]] },
  { id: 'answer', end: 2.2, cam: { yaw: -0.3 },
    A: [[0, 'lie', -4.6, on()], [0.4, 'load', -4.2], [0.8, 'shieldUp', -2.0, RUN], [1.1, 'shieldBash', -0.6, S], [1.6, 'guard', -1.6], [2.2, 'guard', -3.0]],
    B: [[0, 'stand', 2.6, Y], [0.7, 'guard', 2.8], [1.0, 'block', 3.0], [1.12, 'hitBody', 3.3, S], [1.45, 'stagger', 4.6, SL], [1.8, 'load', 4.0], [2.2, 'load', 3.0]],
    hits: [[1.1, 1.3, 4, 1.3, 'bash']], stops: [[1.1, 0.1]], ev: [[1.1, 1, -8, 'weapon']] },
  { mega: 'ระเบิดพลัง', who: 1, cut: true },
  // the blast rolls over the shield, and the shield is still there
  { id: 'hold', end: 3.5, cam: { yaw: 0.35, hold: 1 }, hold: 1,
    A: [[0, 'crouchHug', -3.2], [0.12, 'shieldUp', -3.3, S], [1.3, 'shieldUp', -4.3, SL], [1.7, 'shieldUp', -4.3], [2.4, 'guard', -4.2], [2.9, 'load', -4.0], [3.5, 'guard', -3.4]],
    B: [[0, 'roar', 2.4, { ...Y, air: 2.0 }], [0.7, 'roar', 2.4, { air: 1.7 }], [1.1, 'load', 2.4], [1.8, 'stagger', 2.6], [2.6, 'stagger', 2.7], [3.5, 'guard', 2.8]],
    notes: [[1.45, 0, '🛡️ กันท่าไม้ตายได้!', 1.5]] },
  { mega: 'โล่', who: 0, ev: [['H', 1, -9, 'reflect']] },
  // water and cat again: 34 left
  { id: 'soak', end: 4.2, cam: { yaw: -0.28 },
    A: [[0, 'shieldUp', -2.0], [0.45, 'throwUpR', -2.4], [0.85, 'pointR', -2.0, S], [1.5, 'liftR', -2.0], [2.0, 'pointR', -2.1], [2.8, 'guard', -2.4], [4.2, 'guard', -2.8]],
    B: [[0, 'lie', 5.0, L], [0.4, 'load', 4.6], [0.85, 'stagger', 4.4], [1.04, 'hitBody', 4.6, S], [1.4, 'floatHurt', 5.8, { air: 1.2 }], [1.8, 'stagger', 6.4], [2.2, 'hitHead', 6.3, S], [2.6, 'stagger', 6.8, SL], [3.3, 'load', 6.4], [4.2, 'load', 6.0]],
    hits: [[1.03, 3.8, 4, 1.7, 'water']], stops: [[1.03, 0.1], [2.2, 0.06]], orbs: [[0.85, 1.03, 0, 'water', 1.8]], pets: [[2.2, 0]], ev: [[1.03, 1, -39, 'water'], [2.2, 1, -5, 'pet']] },
  { id: 'last', end: 4.2, cam: { yaw: 0.27 },
    A: [[0, 'guard', -2.8], [0.7, 'guard', -2.8], [1.12, 'hitBody', -3.0, S], [1.45, 'stagger', -4.2, SL], [1.8, 'load', -4.0], [2.3, 'shieldBash', 0.3, { ...S, ...RUN }], [2.8, 'shieldUp', -0.6], [4.2, 'guard', -2.4]],
    B: [[0, 'load', 5.6, Y], [0.5, 'throwUpR', 4.8, RUN], [0.95, 'punchR', 3.8, S], [1.5, 'punchR', 3.7], [1.9, 'windL', 3.7], [2.2, 'block', 3.9], [2.31, 'hitBody', 4.1, S], [2.7, 'stagger', 5.6, SL], [3.4, 'stagger', 5.8], [4.2, 'stagger', 5.7]],
    hits: [[1.12, -2.2, 4, 1.4, 'blade'], [2.3, 2.1, 4, 1.3, 'bash']], stops: [[1.12, 0.09], [2.3, 0.1]], whips: [[0.95, 1.12]], ev: [[1.12, 0, -12, 'weapon'], [2.3, 1, -7, 'weapon']] },
  // the last fire goes in, but the shield answers once more: 18
  { id: 'ember', end: 6.2, cam: { yaw: -0.24, low: 1.7 },
    A: [[0, 'guard', -3.4], [1.4, 'guard', -3.4], [2.3, 'block', -3.4], [2.49, 'hitBody', -3.7, S], [2.8, 'floatHurt', -4.8, { air: 0.9 }], [3.2, 'stagger', -5.2], [3.5, 'shieldUp', -5.0], [3.85, 'shieldUp', -5.1, S], [4.15, 'load', -4.6], [4.65, 'shieldBash', 0.2, { ...S, ...RUN }], [5.2, 'shieldUp', -0.6], [6.2, 'guard', -2.4]],
    B: [[0, 'stagger', 4.4, Y], [0.9, 'stagger', 4.4], [1.3, 'charge', 4.3], [2.0, 'throwUpR', 4.2], [2.3, 'pointR', 3.9, S], [2.9, 'liftR', 3.8], [3.3, 'pointR', 3.8], [4.2, 'stagger', 3.8], [4.66, 'hitBody', 4.0, S], [5.0, 'floatHurt', 5.2, { air: 0.8 }], [5.4, 'stagger', 5.8], [6.2, 'stagger', 5.4]],
    hits: [[2.48, -3.0, 4, 1.7, 'fire'], [4.65, 2.0, 4, 1.4, 'bash']], stops: [[2.48, 0.1], [3.85, 0.08], [4.65, 0.11]], orbs: [[2.3, 2.48, 1, 'fire', 2.1]], pets: [[3.85, 1, 'block']], ev: [[2.48, 0, -16, 'fire'], [4.65, 1, -9, 'reflect']] },
  { mega: 'น้ำ', key: 'wave2', who: 0, ev: [['H', 1, -40, 'water']] },
  { id: 'down', end: 1.7, cam: { down: 1 },
    A: [[0, 'guard', -2.6], [0.7, 'stand', -2.5], [1.7, 'fistUp', -2.5]],
    B: [[0, 'lie', 4.2, L], [1.7, 'lie', 4.2, L]] },
];
let T = 0; const hp = [...MAX];
export const SEGS = SEG.map((s) => {
  const o = { ...s, t0: T };
  if (s.mega) { const k = SKILLS[s.mega], W = megaWarp(k); o.W = W; o.skill = k; o.real = (f) => (typeof f === 'string' ? W.real(W.H) + (+f.slice(1) || 0) : W.real(f)); }
  else { const W = timeWarp({ stops: s.stops || [], slow: s.slow || [], end: s.end }); o.W = W; o.real = (f) => W.real(f); }
  o.d = s.cut ? o.real('H') - 0.02 : o.W.duration; T += o.d; o.t1 = T; return o;
});
export const DURATION = T;
export const seg = (id) => SEGS.find((s) => s.key === id) || SEGS.find((s) => s.id === id || s.mega === id);
export const at = (id, f) => { const s = seg(id); return s.t0 + s.real(f); };          // clip time of a fight beat
// damage numbers with the health left after each one
export const EVENTS = SEGS.flatMap((s) => (s.ev || []).map(([f, who, amt, kind, crit]) => ({ t: s.t0 + s.real(f), who, amt, kind, crit: !!crit }))).sort((a, b) => a.t - b.t)
  .map((e) => { hp[e.who] = Math.min(MAX[e.who], Math.max(0, hp[e.who] + e.amt)); return { ...e, hp: [...hp] }; });
export const KO = at('wave2', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
