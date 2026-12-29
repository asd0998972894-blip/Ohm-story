// SS1 R1M1 ภูมิ vs bbkk: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R1M1/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 };
export const MAX = [260, 232], NAMES = ['ภูมิ', 'bbkk'];
// ev: [fight time, who is hit (0 ภูมิ, 1 bbkk), amount (+ heal), kind, crit]   fx: [name, from, to, ...]   hits: [time, x, y, strength, kind]
const SEG = [
  { id: 'open', end: 2.0, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'cutUpR', -3.7, RUN], [1.1, 'cutDownR', -2.6, S], [1.4, 'cutDownR', -3.4, SL], [1.75, 'guard', -3.6], [2.0, 'guard', -3.4]],
    B: [[0, 'guard', 7, { yaw: PI }], [0.25, 'load', 7.2], [0.88, 'cutUpR', 3.7, RUN], [1.1, 'cutDownR', 2.6, S], [1.4, 'block', 3.5, SL], [2.0, 'guard', 3.2]],
    hits: [[1.1, 0, 4.2, 1.3, 'clash']], stops: [[1.1, 0.1]], cuts: [[0.98, 0], [0.98, 1]] },
  { mega: 'ดาบเพลิง', who: 0, ev: [['H', 1, -25, 'weapon']] },
  { id: 'poisons', end: 2.6, cam: { yaw: -0.25 },
    B: [[0, 'lie', 5.6, { yaw: PI, ...on() }], [0.3, 'load', 4.7], [0.55, 'cutUpR', 3.4, RUN], [0.75, 'cutDownR', 2.0, S], [1.0, 'guard', 2.5], [1.5, 'guard', 3.0], [1.72, 'hitBody', 3.1, S], [1.9, 'stand', 3.1], [2.15, 'roar', 3.1], [2.6, 'guard', 2.8]],
    A: [[0, 'cutSideR', -2.5], [0.4, 'guard', -2.3], [0.77, 'hitBody', -2.6, S], [1.05, 'stagger', -4.3, SL], [1.32, 'throwUpR', -4.3], [1.48, 'pointR', -4.0, S], [1.9, 'pointR', -4.0], [2.3, 'guard', -3.4], [2.6, 'guard', -2.9]],
    hits: [[0.76, -1.6, 4, 1.0, 'hit'], [1.72, 2.6, 4, 0.5, 'poison']], stops: [[0.77, 0.06]], cuts: [[0.62, 1]], orbs: [[1.48, 1.72, 0]], pets: [[2.05, 0]], notes: [[1.9, 1, 'ตัวหิน ไม่ติดพิษ!', 1.1]],
    ev: [[0.76, 0, -21, 'weapon'], [1.72, 1, -13, 'poison'], [2.05, 1, -9, 'pet']] },
  { mega: 'พิษ', who: 1, ev: [['H', 0, -13, 'poison']], poisoned: 1 },
  { id: 'dodge', end: 1.9, cam: { yaw: 0.35 },
    A: [[0, 'stagger', -3.3], [0.35, 'guard', -3.3], [0.52, 'duck', -3.2], [0.68, 'duck', -3.0], [0.9, 'load', -2.6], [1.2, 'cutSideR', -1.5, RUN], [1.4, 'cutAcrossR', -0.9, S], [1.9, 'guard', -2.4]],
    B: [[0, 'fistUp', 2.3, { yaw: PI }], [0.3, 'pointR', 2.4], [0.9, 'guard', 2.7], [1.25, 'block', 2.9], [1.42, 'hitHead', 3.2, S], [1.65, 'stagger', 3.7, SL], [1.9, 'guard', 3.2]],
    hits: [[1.4, 2.3, 4.4, 1.0, 'fire']], stops: [[1.42, 0.06]], cuts: [[1.27, 0]], pets: [[0.6, 1, 'miss']], notes: [[0.6, 0, 'หลบทัน!', 0.8]],
    ev: [[0.95, 0, -10, 'tick'], [1.4, 1, -26, 'weapon']] },
  { mega: 'ทุบนรกแตก', who: 1, ev: [['H', 0, -22, 'combo'], ['H+1.4', 0, -10, 'tick']] },
  { id: 'rally', end: 3.4, cam: { yaw: -0.3 },
    A: [[0, 'lie', -6, on()], [0.3, 'load', -5.6], [0.48, 'throwUpR', -5.4], [0.6, 'pointR', -5.1, S], [0.95, 'guard', -4.7], [1.45, 'hitBody', -4.5, S], [1.7, 'stagger', -5.0, SL], [1.92, 'hitHead', -4.9, S], [2.1, 'load', -4.1], [2.3, 'punchL', -1.7, { run: 1, stop: 1 }], [2.6, 'cutUpR', -2.0], [2.9, 'cutDownR', -1.2, S], [3.4, 'guard', -2.6]],
    B: [[0, 'stand', 1.6, { yaw: PI }], [0.4, 'guard', 2.0], [0.8, 'hitBody', 2.2, S], [1.02, 'hitHead', 2.5, S], [1.22, 'throwUpR', 2.4], [1.32, 'pointR', 2.2, S], [1.8, 'pointR', 2.2], [2.1, 'guard', 2.0], [2.32, 'hitHead', 2.2, S], [2.6, 'stagger', 2.7, SL], [2.92, 'hitBody', 2.9, S], [3.1, 'stagger', 3.6, SL], [3.4, 'guard', 3.0]],
    hits: [[0.8, 1.7, 4, 0.5, 'poison'], [1.45, -4, 4, 0.8, 'poison'], [2.31, 0.3, 4.8, 0.8, 'hit'], [2.91, 1.8, 4.2, 1.2, 'fire']], stops: [[2.31, 0.06], [2.91, 0.07]], cuts: [[2.76, 0]], orbs: [[0.6, 0.8, 0], [1.32, 1.45, 1]], pets: [[1.02, 0], [1.92, 1]], notes: [[2.3, 0, 'สวนกลับ!', 0.7]],
    ev: [[0.8, 1, -13, 'poison'], [1.02, 1, -7, 'pet'], [1.45, 0, -18, 'poison', 1], [1.92, 0, -8, 'pet'], [2.31, 1, -6, 'counter'], [2.55, 0, -10, 'tick'], [2.91, 1, -28, 'weapon']] },
  { mega: 'ค้อนยักษ์', who: 1, ev: [['H', 0, -32, 'weapon', 1], ['H+0.9', 0, -10, 'tick']] },
  { id: 'spit', end: 1.0, cam: { yaw: 0.2 },
    A: [[0, 'load', -4.8], [0.32, 'throwUpR', -4.4], [0.46, 'pointR', -4.1, S], [1.0, 'guard', -3.5]],
    B: [[0, 'stand', 0.2, { yaw: PI }], [0.4, 'guard', 1.4], [0.68, 'hitBody', 1.9, S], [1.0, 'stagger', 2.5, SL]],
    hits: [[0.68, 1.4, 4, 0.7, 'poison']], orbs: [[0.46, 0.68, 0]], ev: [[0.68, 1, -15, 'poison']] },
  { mega: 'แมว', who: 0, ev: [['H', 1, -9, 'pet']] },
  { id: 'still', end: 1.8, cam: { face: 1 },
    A: [[0, 'fistUp', -3.4], [0.6, 'stand', -3.4], [1.2, 'guard', -3.2], [1.8, 'guard', -2.9]],
    B: [[0, 'crouchHug', 3.6, { yaw: PI }], [0.6, 'load', 3.6], [1.35, 'load', 3.5], [1.8, 'roar', 3.2]] },
  { mega: 'ร่างที่สอง', who: 1, ev: [[1.22, 1, 116, 'heal'], ['H+1.0', 0, -10, 'tick']], awaken: 1.22 },
  { id: 'stand', end: 1.45, cam: { yaw: 0.45 },
    A: [[0, 'lie', -7.4, on()], [0.4, 'load', -7.0], [0.8, 'charge', -6.6], [1.45, 'charge', -6.2]],
    B: [[0, 'stand', 0, { yaw: PI }], [0.5, 'guard', 0.8], [1.45, 'guard', 1.6]] },
  { mega: 'พุ่งชนเต็มแรง', who: 0, ev: [['H', 1, -30, 'ult'], ['H+0.4', 0, -6, 'recoil']] },
  { id: 'answer', end: 2.5, cam: { yaw: -0.2 },
    A: [[0, 'stand', 2.4], [0.45, 'guard', 1.2], [0.72, 'hitHead', 0.3, S], [1.0, 'stagger', -2.2, SL], [1.14, 'throwUpR', -2.4], [1.24, 'pointR', -2.2, S], [1.7, 'guard', -2.4], [2.28, 'hitBody', -2.6, S], [2.5, 'stagger', -3.2, SL]],
    B: [[0, 'lie', 8.2, { yaw: PI, ...on() }], [0.3, 'load', 7.4], [0.52, 'cutUpR', 6.2, RUN], [0.7, 'cutDownR', 4.6, S], [1.0, 'guard', 4.3], [1.4, 'hitBody', 4.3, S], [1.72, 'hitHead', 4.5, S], [1.95, 'throwUpR', 4.2], [2.08, 'pointR', 3.9, S], [2.5, 'pointR', 3.4]],
    hits: [[0.71, 1.2, 4.3, 1.1, 'hit'], [1.4, 3.7, 4, 0.5, 'poison'], [2.28, -2.1, 4, 1.0, 'poison']], stops: [[0.71, 0.07]], cuts: [[0.57, 1]], orbs: [[1.24, 1.4, 0], [2.08, 2.28, 1]], pets: [[1.72, 0]],
    ev: [[0.71, 0, -20, 'weapon'], [1.4, 1, -15, 'poison'], [1.72, 1, -9, 'pet'], [2.28, 0, -28, 'poison', 1]] },
  { mega: 'นกอินทรี', who: 1, ev: [['H', 0, -23, 'pet', 1], ['H+1.0', 0, -10, 'tick']] },
  { id: 'final', end: 7.9, cam: { final: 1 },
    A: [[0, 'lie', -1.5, on(PI / 2)], [1.0, 'lie', -1.6, on(PI / 2)], [1.8, 'load', -2.4], [2.4, 'stagger', -2.8], [2.9, 'guard', -3.3], [3.3, 'load', -4.1], [3.82, 'cutSideR', -1.8, RUN], [4.05, 'cutAcrossR', -1.0, S], [4.5, 'cutAcrossR', -1.2], [4.9, 'guard', -1.5], [5.5, 'stagger', -1.6], [5.9, 'block', -1.6], [6.05, 'hitBody', -1.9, S], [6.45, 'limp', -4.2, { air: 1.7, pitch: -0.9 }], [6.95, 'lie', -6.0, { pitch: HP, air: -1.76, stop: 1 }], [7.15, 'lie', -6.5, { pitch: HP, air: -1.5 }], [7.35, 'lie', -6.7, on()], [7.9, 'lie', -6.7, on()]],
    B: [[0, 'fistUp', 3.4, { yaw: PI }], [0.8, 'stand', 3.4], [2.5, 'guard', 3.2], [3.9, 'guard', 2.8], [4.07, 'hitBody', 3.0, S], [4.4, 'stagger', 3.8, SL], [4.9, 'load', 3.9], [5.3, 'highBoth', 3.5], [5.75, 'highBoth', 2.9], [6.0, 'smashBoth', 2.0, S], [6.9, 'smashBoth', 2.0], [7.5, 'stand', 1.9], [7.9, 'stand', 1.9]],
    hits: [[4.06, 1.9, 4.2, 1.3, 'fire'], [6.02, -1.0, 3.6, 2.0, 'final'], [6.95, -6, 0.3, 1.0, 'ground']], stops: [[4.06, 0.08], [6.02, 0.22]], slow: [[5.6, 5.98, 0.4], [6.05, 6.45, 0.45]], cuts: [[3.92, 0], [5.82, 1]],
    ev: [[4.06, 1, -29, 'weapon'], [6.02, 0, -22, 'weapon']] },
];
let T = 0; const hp = [...MAX]; let poisoned = false;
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
  .map((e) => { hp[e.who] = Math.max(0, e.who === 1 && e.amt > 0 ? hp[1] + e.amt : hp[e.who] + e.amt); return { ...e, hp: [...hp] }; });
export const POISONED = at('พิษ', 'H'), AWAKEN = at('ร่างที่สอง', 1.22), KO = at('final', 6.02);
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
