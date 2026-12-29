// SS1 R1M4 นาย vs อิคคิว: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R1M4/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 }, Y = { yaw: PI };
export const MAX = [216, 232], NAMES = ['นาย', 'อิคคิว'];
// ev: [fight time, who is hit (0 นาย, 1 อิคคิว), amount, kind, crit]   hits: [time, x, y, strength, kind]   orbs: [from, to, thrower, kind, size]   cuts: hammer swings [time, who]
// pets: [strike time, who]   drain: [time] = life flows from อิคคิว to นาย   beam: [start, meet, give, hit, end]
const SEG = [
  { id: 'open', end: 2.0, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'cutUpR', -3.7, RUN], [1.1, 'cutDownR', -2.6, S], [1.4, 'cutDownR', -3.6, SL], [1.75, 'guard', -3.8], [2.0, 'guard', -3.6]],
    B: [[0, 'guard', 7, Y], [0.25, 'load', 7.2], [0.88, 'cutUpR', 3.7, RUN], [1.1, 'cutDownR', 2.6, S], [1.4, 'block', 3.3, SL], [2.0, 'guard', 3.2]],
    hits: [[1.1, 0, 4.2, 1.4, 'clash']], stops: [[1.1, 0.1]], cuts: [[0.98, 0], [0.98, 1]] },
  { mega: 'ค้อนยักษ์', who: 0, ev: [['H', 1, -18, 'weapon']] },
  { id: 'back1', end: 2.4, cam: { yaw: -0.25 },
    B: [[0, 'lie', 5.6, { ...Y, ...on() }], [0.35, 'load', 4.7], [0.85, 'cutUpR', 3.4, RUN], [1.05, 'cutDownR', 1.9, S], [1.4, 'guard', 2.4], [2.4, 'guard', 3.0]],
    A: [[0, 'fistUp', -2.4], [0.5, 'guard', -2.3], [0.9, 'block', -2.5], [1.07, 'hitBody', -2.8, S], [1.35, 'stagger', -4.8, SL], [1.9, 'load', -4.4], [2.4, 'guard', -4.0]],
    hits: [[1.06, -1.7, 4, 1.4, 'hit']], stops: [[1.07, 0.09]], cuts: [[0.92, 1]], ev: [[1.06, 0, -20, 'weapon']] },
  // both let their power go at once: the beams meet, the darkness swallows the lightning
  { id: 'beams', end: 2.9, cam: { yaw: -0.12, beams: 1 },
    A: [[0, 'guard', -4.0], [0.25, 'load', -5.4], [0.5, 'cast', -5.4, S], [1.4, 'cast', -5.3], [1.9, 'cast', -5.0], [2.3, 'pointR', -4.8], [2.9, 'guard', -3.8]],
    B: [[0, 'guard', 3.4, Y], [0.25, 'load', 5.6], [0.5, 'cast', 5.6, S], [1.4, 'cast', 5.5], [1.78, 'cast', 5.4], [1.88, 'hitBody', 5.7, S], [2.15, 'stagger', 6.8, SL], [2.55, 'load', 6.0], [2.9, 'guard', 4.6]],
    hits: [[0.72, 0, 4.2, 1.0, 'clash'], [1.87, 5.2, 4.1, 1.4, 'dark']], stops: [[1.87, 0.1]], beam: [0.52, 0.72, 1.35, 1.87, 2.1],
    ev: [[1.87, 1, -29, 'dark']] },
  { id: 'smack', end: 1.7, cam: { yaw: 0.35 },
    A: [[0, 'guard', -3.8], [0.3, 'load', -3.6], [0.68, 'cutSideR', -2.0, RUN], [0.88, 'cutAcrossR', -1.3, S], [1.25, 'guard', -1.9], [1.7, 'guard', -2.4]],
    B: [[0, 'guard', 4.4, Y], [0.6, 'block', 3.0], [0.9, 'hitHead', 3.0, S], [1.2, 'stagger', 4.4, SL], [1.7, 'guard', 3.8]],
    hits: [[0.89, 2.2, 4.2, 1.3, 'hit']], stops: [[0.9, 0.08]], cuts: [[0.76, 0]], ev: [[0.89, 1, -18, 'weapon']] },
  { mega: 'หมี', who: 0, ev: [['H', 1, -21, 'pet']] },
  { mega: 'ทุบนรกแตก', who: 1, ev: [['H', 0, -30, 'combo']] },
  { id: 'drain1', end: 3.1, cam: { yaw: -0.3 },
    A: [[0, 'lie', -6.2, on()], [0.4, 'load', -5.6], [0.7, 'throwUpR', -5.2], [0.86, 'pointR', -4.8, S], [1.3, 'liftR', -4.6], [2.3, 'liftR', -4.4], [2.7, 'roar', -4.2], [3.1, 'guard', -3.8]],
    B: [[0, 'stand', 2.0, Y], [0.5, 'guard', 2.2], [1.1, 'hitBody', 2.5, S], [1.35, 'grabbed', 2.9], [2.2, 'grabbed', 3.0], [2.5, 'stagger', 3.6, SL], [3.1, 'load', 3.8]],
    hits: [[1.1, 2.0, 4, 1.3, 'dark']], stops: [[1.1, 0.08]], orbs: [[0.86, 1.1, 0, 'dark']], drain: [1.35], notes: [[1.75, 0, 'ดูดเลือด!', 1.0]],
    ev: [[1.1, 1, -20, 'dark'], [1.95, 0, 6, 'heal']] },
  { mega: 'สายฟ้า', who: 1, ev: [['H', 0, -26, 'lightning', 1]] },
  // the scorpion's poison, the goblin's hammer, and the swing that goes over the goblin's head
  { id: 'sting', end: 5.2, cam: { yaw: 0.3 },
    A: [[0, 'lie', -5.8, on()], [0.45, 'load', -5.2], [0.72, 'hitBody', -5.0, S], [1.0, 'stagger', -5.5, SL], [1.35, 'hitHead', -5.3], [1.6, 'load', -4.8], [2.02, 'cutUpR', -2.6, RUN], [2.22, 'cutDownR', -1.4, S], [2.6, 'guard', -1.8], [3.2, 'guard', -2.0], [3.42, 'duck', -2.1], [3.62, 'duck', -2.0], [3.8, 'duck', -2.0], [4.1, 'stand', -2.6], [4.5, 'hitBody', -3.0, S], [4.8, 'stagger', -3.4], [5.2, 'load', -3.4]],
    B: [[0, 'pointR', 3.0, Y], [0.7, 'pointR', 3.0], [1.1, 'guard', 3.0], [1.9, 'guard', 3.0], [2.24, 'hitHead', 3.1, S], [2.55, 'stagger', 4.3, SL], [2.95, 'load', 3.8], [3.36, 'cutSideR', 2.4, RUN], [3.58, 'cutAcrossR', 1.7, S], [3.95, 'cutAcrossR', 1.9], [4.4, 'guard', 2.8], [5.2, 'guard', 3.4]],
    hits: [[2.23, 2.2, 4.4, 1.4, 'hit']], stops: [[2.24, 0.09]], slow: [[3.42, 3.68, 0.45]], cuts: [[2.08, 0], [3.44, 1]], pets: [[0.7, 1]], notes: [[0.95, 0, '☠️ ติดพิษ!', 1.0], [3.6, 0, 'หลบได้!', 1.0]],
    ev: [[0.7, 0, -6, 'pet'], [1.35, 0, -10, 'poison'], [2.23, 1, -22, 'weapon'], [4.5, 0, -10, 'poison']] },
  { id: 'dark2', end: 4.2, cam: { yaw: -0.3 },
    A: [[0, 'load', -3.8], [0.4, 'charge', -4.2], [0.75, 'throwUpR', -4.2], [0.92, 'pointR', -3.8, S], [1.35, 'liftR', -3.8], [2.0, 'liftR', -3.7], [2.3, 'pointR', -3.6], [2.8, 'guard', -3.0], [3.32, 'hitHead', -2.4, S], [3.6, 'stagger', -4.2, SL], [4.2, 'guard', -4.0]],
    B: [[0, 'guard', 3.6, Y], [0.9, 'block', 3.4], [1.14, 'hitBody', 3.6, S], [1.4, 'floatHurt', 4.6, { air: 0.5 }], [1.8, 'stagger', 4.9], [2.2, 'guard', 4.2], [2.52, 'hitHead', 4.2, S], [2.75, 'stagger', 4.6, SL], [3.0, 'windR', 2.2, RUN], [3.3, 'punchR', 0.3, S], [3.7, 'guard', 1.4], [4.2, 'guard', 2.6]],
    hits: [[1.14, 3.0, 4, 1.7, 'dark'], [2.52, 3.8, 4.4, 1.2, 'hit'], [3.31, -1.2, 4.3, 1.1, 'hit']], stops: [[1.14, 0.12], [2.52, 0.07], [3.31, 0.07]], orbs: [[0.92, 1.14, 0, 'dark', 1.6]], drain: [1.4], pets: [[2.52, 0]], notes: [[3.2, 1, 'สวนกลับ!', 0.9]],
    ev: [[1.14, 1, -31, 'dark', 1], [1.8, 0, 9, 'heal'], [2.52, 1, -23, 'pet'], [3.31, 0, -10, 'counter']] },
  { mega: 'ระเบิดพลัง', who: 1, ev: [['H', 0, -62, 'ult']] },
  { id: 'rise', end: 2.7, cam: { low: 1 },
    A: [[0, 'lie', -6.4, on()], [0.8, 'lie', -6.4, on()], [1.35, 'load', -5.8], [2.0, 'load', -5.5], [2.35, 'roar', -5.2], [2.7, 'charge', -5.0]],
    B: [[0, 'stand', 1.6, Y], [0.8, 'stand', 1.8], [1.5, 'stagger', 2.0], [2.1, 'guard', 2.4], [2.7, 'guard', 2.6]] },
  { mega: 'หมัดรัว', who: 0, ev: [[0.67, 1, -9, 'ult'], [1.12, 1, -8, 'ult'], ['H', 1, -9, 'ult']] },
  { id: 'back2', end: 2.7, cam: { yaw: 0.35 },
    A: [[0, 'fistUp', -2.2], [0.6, 'guard', -2.2], [1.15, 'block', -2.4], [1.34, 'hitHead', -2.7, S], [1.62, 'stagger', -5.0, SL], [2.2, 'stagger', -4.9], [2.7, 'load', -4.7]],
    B: [[0, 'lie', 6.0, { ...Y, ...on() }], [0.5, 'load', 5.0], [1.1, 'highBoth', 3.0, RUN], [1.32, 'smashBoth', 1.8, S], [1.8, 'smashBoth', 2.0], [2.2, 'guard', 2.6], [2.7, 'guard', 3.0]],
    hits: [[1.33, -1.7, 4, 1.6, 'hit']], stops: [[1.33, 0.12]], slow: [[1.1, 1.3, 0.6]], cuts: [[1.2, 1]], ev: [[1.33, 0, -22, 'weapon']] },
  // the last clash: nobody gives way for a long time, then the lightning goes dark
  { id: 'beams2', end: 3.9, cam: { yaw: -0.12, beams: 1, flip: 1 },
    A: [[0, 'load', -4.7], [0.35, 'load', -5.4], [0.6, 'cast', -5.4, S], [1.6, 'cast', -5.9], [2.4, 'cast', -5.8], [2.95, 'cast', -5.0], [3.4, 'cast', -4.6], [3.9, 'charge', -4.4]],
    B: [[0, 'guard', 3.0, Y], [0.35, 'load', 5.6], [0.6, 'cast', 5.6, S], [1.6, 'cast', 5.2], [2.4, 'cast', 5.4], [2.92, 'cast', 5.7], [3.02, 'hitBody', 5.8, S], [3.35, 'stagger', 6.8, SL], [3.9, 'stagger', 6.5]],
    hits: [[0.84, 0, 4.2, 1.2, 'clash'], [3.0, 5.2, 4.1, 1.5, 'dark']], stops: [[3.0, 0.1]], beam: [0.62, 0.84, 2.3, 3.0, 3.25], notes: [[3.0, 0, 'ความมืดทะลุ!', 0.9]] },
  { mega: 'ความมืด', who: 0, ev: [['H', 1, -33, 'dark']] },
  { id: 'down', end: 1.7, cam: { down: 1 },
    A: [[0, 'guard', -2.6], [0.7, 'stand', -2.5], [1.7, 'fistUp', -2.5]],
    B: [[0, 'lie', 4.2, { ...Y, ...on() }], [1.7, 'lie', 4.2, { ...Y, ...on() }]] },
];
let T = 0; const hp = [...MAX];
export const SEGS = SEG.map((s) => {
  const o = { ...s, t0: T };
  if (s.mega) { const k = SKILLS[s.mega], W = megaWarp(k); o.W = W; o.skill = k; o.real = (f) => (typeof f === 'string' ? W.real(W.H) + (+f.slice(1) || 0) : W.real(f)); }
  else { const W = timeWarp({ stops: s.stops || [], slow: s.slow || [], end: s.end }); o.W = W; o.real = (f) => W.real(f); }
  o.d = o.W.duration; T += o.d; o.t1 = T; return o;
});
export const DURATION = T;
export const seg = (id) => SEGS.find((s) => s.id === id || s.mega === id);
export const at = (id, f) => { const s = seg(id); return s.t0 + s.real(f); };          // clip time of a fight beat
// damage numbers with the health left after each one
export const EVENTS = SEGS.flatMap((s) => (s.ev || []).map(([f, who, amt, kind, crit]) => ({ t: s.t0 + s.real(f), who, amt, kind, crit: !!crit }))).sort((a, b) => a.t - b.t)
  .map((e) => { hp[e.who] = Math.min(MAX[e.who], Math.max(0, hp[e.who] + e.amt)); return { ...e, hp: [...hp] }; });
export const KO = at('ความมืด', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
// นาย is poisoned between these times (the sting -> its last tick)
export const SICK = [at('sting', 0.7), at('sting', 4.5) + 0.5];
