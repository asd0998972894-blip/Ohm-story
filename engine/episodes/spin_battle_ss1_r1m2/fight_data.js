// SS1 R1M2 เหนือ vs พีช: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R1M2/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 };
export const MAX = [212, 232], NAMES = ['เหนือ', 'พีช'];
// ev: [fight time, who is hit (0 เหนือ, 1 พีช), amount, kind, crit]   fx: [name, from, to, ...]   hits: [time, x, y, strength, kind]
const SEG = [
  { id: 'open', end: 2.0, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'cutUpR', -3.7, RUN], [1.1, 'cutDownR', -2.6, S], [1.4, 'cutDownR', -3.4, SL], [1.75, 'guard', -3.6], [2.0, 'guard', -3.2]],
    B: [[0, 'guard', 7, { yaw: PI }], [0.25, 'load', 7.2], [0.88, 'cutUpR', 3.7, RUN], [1.1, 'cutDownR', 2.6, S], [1.4, 'block', 3.5, SL], [2.0, 'guard', 3.0]],
    hits: [[1.1, 0, 4.2, 1.3, 'clash']], stops: [[1.1, 0.1]], cuts: [[0.98, 0], [0.98, 1]] },
  { mega: 'เคียวยมทูต', who: 0, ev: [['H', 1, -15, 'weapon']] },
  { id: 'riposte', end: 1.7, cam: { yaw: -0.25 },
    B: [[0, 'lie', 4.6, { yaw: PI, ...on() }], [0.3, 'load', 4.2], [0.62, 'cutUpR', 3.4, RUN], [0.84, 'cutDownR', 2.0, S], [1.2, 'cutDownR', 2.1], [1.7, 'guard', 2.6]],
    A: [[0, 'cutSideR', -1.4], [0.4, 'guard', -1.8], [0.86, 'hitHead', -2.2, S], [1.15, 'stagger', -4.0, SL], [1.5, 'load', -3.6], [1.7, 'guard', -3.0]],
    hits: [[0.85, -1.2, 4.2, 1.3, 'hit']], stops: [[0.86, 0.09]], cuts: [[0.7, 1]],
    ev: [[0.85, 0, -24, 'weapon', 1]] },
  { mega: 'พิษ', who: 0, ev: [['H', 1, -23, 'poison', 1]] },
  { id: 'frost', end: 2.2, cam: { yaw: 0.35 },
    A: [[0, 'pointR', -2.6], [0.5, 'pointR', -2.8], [0.9, 'guard', -3.2], [1.58, 'hitBody', -3.4, S], [1.85, 'stagger', -4.4, SL], [2.2, 'guard', -4.0]],
    B: [[0, 'stagger', 3.2, { yaw: PI }], [0.36, 'hitBody', 3.4, S], [0.62, 'stagger', 3.8, SL], [0.95, 'load', 3.8], [1.22, 'throwUpR', 3.6], [1.36, 'pointR', 3.3, S], [1.8, 'pointR', 3.3], [2.2, 'guard', 3.0]],
    hits: [[1.58, -2.8, 4, 1.0, 'ice']], stops: [[1.58, 0.06]], orbs: [[1.36, 1.58, 1]], pets: [[0.35, 0]], notes: [[0.55, 1, 'ตัวหิน ไม่ติดพิษ!', 1.1]],
    ev: [[0.35, 1, -7, 'pet'], [1.58, 0, -14, 'ice']] },
  { mega: 'นกอินทรี', who: 1, ev: [['H', 0, -10, 'pet']] },
  { id: 'blades', end: 2.35, cam: { yaw: -0.3 },
    A: [[0, 'lie', -1.4, on(PI / 2)], [0.3, 'load', -2.4], [0.6, 'cutUpR', -2.6], [0.92, 'cutDownR', -2.2, S], [1.12, 'cutSideR', -2.3], [1.38, 'cutAcrossR', -1.7, S], [1.62, 'guard', -2.0], [1.86, 'hitBody', -2.5, S], [2.1, 'stagger', -3.8, SL], [2.35, 'guard', -4.2]],
    B: [[0, 'guard', 3.2, { yaw: PI }], [0.4, 'load', 3.2], [0.72, 'cutUpR', 2.7, RUN], [0.92, 'cutDownR', 2.2, S], [1.2, 'block', 2.3], [1.4, 'hitBody', 2.5, S], [1.62, 'cutSideR', 2.4], [1.84, 'cutAcrossR', 1.7, S], [2.35, 'guard', 3.4]],
    hits: [[0.92, 0, 4.2, 1.3, 'clash'], [1.38, 1.6, 4.2, 1.0, 'soul'], [1.84, -1.5, 4.2, 1.1, 'hit']], stops: [[0.92, 0.1], [1.4, 0.06], [1.85, 0.07]], cuts: [[0.78, 0], [0.78, 1], [1.24, 0], [1.7, 1]], notes: [[0.95, 0, 'เคียวชนเคียว!', 0.8]],
    ev: [[1.38, 1, -16, 'weapon'], [1.84, 0, -16, 'weapon']] },
  // both let their power go at once: the beams meet, the ice eats its way through
  { id: 'beams', end: 2.9, cam: { yaw: 0.12, beams: 1 },
    A: [[0, 'guard', -4.6], [0.25, 'load', -5.6], [0.5, 'cast', -5.6, S], [1.4, 'cast', -5.5], [1.78, 'cast', -5.4], [1.88, 'hitBody', -5.7, S], [2.15, 'stagger', -6.8, SL], [2.55, 'load', -6.2], [2.9, 'guard', -4.8]],
    B: [[0, 'guard', 3.8, { yaw: PI }], [0.25, 'load', 5.4], [0.5, 'cast', 5.4, S], [1.4, 'cast', 5.3], [1.9, 'cast', 5.0], [2.3, 'pointR', 4.8], [2.9, 'guard', 3.8]],
    hits: [[0.72, 0, 4.2, 1.0, 'clash'], [1.87, -5.2, 4.1, 1.4, 'ice']], stops: [[1.87, 0.1]], beam: [0.52, 0.72, 1.35, 1.87, 2.1],
    ev: [[1.87, 0, -20, 'ice']] },
  { mega: 'ยมทูตเก็บวิญญาณ', who: 0, ev: [['H', 1, -47, 'combo', 1]] },
  { id: 'rally', end: 3.75, cam: { yaw: -0.3 },
    A: [[0, 'pointR', -2.4], [0.5, 'guard', -2.2], [1.0, 'hitHead', -2.3, S], [1.25, 'stagger', -3.7, SL], [1.42, 'throwUpR', -3.8], [1.54, 'pointR', -3.6, S], [1.95, 'pointR', -3.4], [2.25, 'cutUpR', -2.4, RUN], [2.42, 'hitBody', -2.0, S], [2.7, 'stagger', -3.6, SL], [3.02, 'hitBody', -4.0, S], [3.25, 'stagger', -4.4, SL], [3.46, 'hitHead', -4.4, S], [3.75, 'guard', -3.4]],
    B: [[0, 'lie', 4.4, { yaw: PI, ...on() }], [0.35, 'load', 4.0], [0.78, 'cutUpR', 3.2, RUN], [0.98, 'cutDownR', 1.9, S], [1.35, 'guard', 2.4], [1.7, 'hitBody', 2.7, S], [1.98, 'hitHead', 3.0, S], [2.2, 'block', 2.4], [2.4, 'punchL', 1.6, S], [2.7, 'throwUpR', 2.2], [2.84, 'pointR', 2.3, S], [3.4, 'pointR', 2.4], [3.75, 'guard', 2.8]],
    hits: [[0.99, -1.3, 4.3, 1.1, 'hit'], [1.7, 2.1, 4, 0.7, 'poison'], [2.41, -1.0, 4.4, 0.9, 'hit'], [3.02, -3.4, 4, 0.9, 'ice']], stops: [[0.99, 0.07], [2.41, 0.07]], cuts: [[0.85, 1]], orbs: [[1.54, 1.7, 0], [2.84, 3.02, 1]], pets: [[1.98, 0], [3.46, 1]], notes: [[2.4, 1, 'สวนกลับ!', 0.8]],
    ev: [[0.99, 0, -17, 'weapon'], [1.7, 1, -13, 'poison'], [1.98, 1, -8, 'pet'], [2.41, 0, -5, 'counter'], [3.02, 0, -14, 'ice'], [3.46, 0, -8, 'pet']] },
  { mega: 'ระเบิดพลัง', key: 'nova0', who: 0, ev: [['H', 1, -54, 'ult']] },
  { id: 'rise', end: 1.35, cam: { yaw: 0.6, face: 1 },
    A: [[0, 'stand', -2.4], [0.6, 'guard', -2.6], [1.35, 'guard', -2.8]],
    B: [[0, 'lie', 7.4, { yaw: PI, ...on() }], [0.4, 'load', 6.6], [0.75, 'load', 5.8], [1.0, 'fistUp', 5.2, S], [1.35, 'fistUp', 5.0]] },
  { mega: 'ระเบิดพลัง', key: 'nova1', who: 1, ev: [['H', 0, -60, 'ult']] },
  { id: 'gasp', end: 2.4, cam: { low: 1 },
    A: [[0, 'lie', -7.4, on()], [0.55, 'lie', -7.4, on()], [1.0, 'load', -6.8], [1.35, 'throwUpR', -6.2], [1.55, 'pointR', -5.7, S], [2.4, 'pointR', -5.4]],
    B: [[0, 'stand', 2.4, { yaw: PI }], [0.9, 'guard', 2.4], [1.55, 'guard', 1.4], [1.76, 'hitHead', 1.3, S], [2.05, 'stagger', 2.2, SL], [2.4, 'stagger', 2.7]],
    hits: [[1.75, 0.8, 4.2, 1.3, 'poison']], stops: [[1.75, 0.08]], orbs: [[1.55, 1.75, 0]], ev: [[1.75, 1, -23, 'poison', 1]] },
  { mega: 'หมา', who: 0, ev: [['H', 1, -7, 'pet']] },
  { id: 'last', end: 2.6, cam: { last: 1 },
    A: [[0, 'fistUp', -3.4], [0.4, 'guard', -3.8], [0.9, 'load', -4.6], [1.45, 'cutUpR', -2.2, RUN], [1.72, 'cutDownR', -0.9], [1.84, 'hitBody', -1.0, S], [2.15, 'stagger', -2.6, SL], [2.6, 'stagger', -3.0]],
    B: [[0, 'lie', 5.9, { yaw: PI, ...on() }], [0.6, 'load', 5.0], [1.1, 'guard', 4.0], [1.5, 'duck', 3.0], [1.82, 'bodyR', 2.3, S], [2.2, 'bodyR', 2.4], [2.6, 'guard', 2.7]],
    hits: [[1.83, -0.2, 3.6, 1.3, 'hit']], stops: [[1.83, 0.16]], slow: [[1.45, 1.8, 0.45]], cuts: [[1.62, 0]], notes: [[1.85, 1, 'สวนกลับ!', 0.9]],
    ev: [[1.83, 0, -8, 'counter']] },
  { mega: 'น้ำแข็ง', who: 1, ev: [['H', 0, -30, 'ice', 1]] },
  { id: 'down', end: 1.6, cam: { down: 1 },
    A: [[0, 'lie', -6.2, on()], [1.6, 'lie', -6.2, on()]],
    B: [[0, 'guard', 0.6, { yaw: PI }], [0.7, 'stand', 0.5], [1.6, 'stand', 0.5]] },
];
let T = 0; const hp = [...MAX];
export const SEGS = SEG.map((s) => {
  const o = { ...s, t0: T };
  if (s.mega) { const k = SKILLS[s.mega], W = megaWarp(k); o.W = W; o.skill = k; o.real = (f) => (typeof f === 'string' ? W.real(W.H) + (+f.slice(1) || 0) : W.real(f)); }
  else { const W = timeWarp({ stops: s.stops || [], slow: s.slow || [], end: s.end }); o.W = W; o.real = (f) => W.real(f); }
  o.d = o.W.duration; T += o.d; o.t1 = T; return o;
});
export const DURATION = T;
export const seg = (id) => SEGS.find((s) => s.id === id || s.key === id || (s.mega === id && !s.key));
export const at = (id, f) => { const s = seg(id); return s.t0 + s.real(f); };          // clip time of a fight beat
// damage numbers with the health left after each one
export const EVENTS = SEGS.flatMap((s) => (s.ev || []).map(([f, who, amt, kind, crit]) => ({ t: s.t0 + s.real(f), who, amt, kind, crit: !!crit }))).sort((a, b) => a.t - b.t)
  .map((e) => { hp[e.who] = Math.max(0, hp[e.who] + e.amt); return { ...e, hp: [...hp] }; });
export const KO = at('น้ำแข็ง', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
