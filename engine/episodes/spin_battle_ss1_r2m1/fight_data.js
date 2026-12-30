// SS1 R2M1 (semi-final) นาย vs เอวา: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R2M1/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 }, Y = { yaw: PI }, L = { ...Y, ...on() };
export const MAX = [230, 260], NAMES = ['นาย', 'เอวา'];
// ev: [fight time, who is hit (0 นาย, 1 เอวา), amount, kind, crit]   hits: [time, x, y, strength, kind]   orbs: [from, to, thrower, kind, size]   cuts: swings [time, who]
// arrows: [loose, land] (always เอวา)   pets: [strike time, who]   drain: [time] = life flows from เอวา to นาย   beam: [start, meet, give, hit, end]   pin: [from, to] = held down by gravity
// the ten blades of the sword storm: nine quick ones, then the big one at H; one of them is dodged
const blade = (i) => 1.175 + i * 0.09;
const SEG = [
  { id: 'open', end: 2.9, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.88, 'cutUpR', -3.7, RUN], [1.1, 'cutDownR', -2.4, S], [1.45, 'guard', -3.4, SL], [1.9, 'load', -3.8], [2.25, 'hitBody', -4.0, S], [2.55, 'stagger', -5.0, SL], [2.9, 'load', -4.7]],
    B: [[0, 'guard', 7, Y], [0.25, 'load', 7.2], [0.86, 'windR', 3.6, RUN], [1.1, 'punchR', 2.2, S], [1.38, 'tuck', 3.8, { air: 1.7 }], [1.68, 'bowAim', 5.3], [2.06, 'bowAim', 5.3], [2.1, 'bowLoose', 5.4, S], [2.5, 'bowLoose', 5.5], [2.9, 'guard', 5.2]],
    hits: [[1.1, 0, 4.2, 1.4, 'clash'], [2.25, -3.4, 4.3, 1.0, 'arrow']], stops: [[1.1, 0.1], [2.25, 0.07]], cuts: [[0.98, 0]], arrows: [[2.1, 2.25]], ev: [[2.25, 0, -17, 'weapon']] },
  // the hammer lands, the vampire drinks, the demon's claw answers
  { id: 'drink', end: 3.3, cam: { yaw: -0.28 },
    A: [[0, 'load', -4.7], [0.65, 'cutUpR', -1.2, RUN], [0.88, 'cutDownR', 0.1, S], [1.2, 'guard', -0.6], [1.6, 'liftR', -1.0], [2.05, 'liftR', -1.2], [2.42, 'hitHead', -1.7, S], [2.75, 'stagger', -3.6, SL], [3.3, 'guard', -4.0]],
    B: [[0, 'guard', 5.2, Y], [0.6, 'block', 4.1], [0.9, 'hitHead', 3.8, S], [1.25, 'stagger', 5.0, SL], [1.8, 'load', 4.6], [2.2, 'windR', 3.2, RUN], [2.4, 'punchR', 2.0, S], [2.8, 'guard', 2.8], [3.3, 'guard', 3.4]],
    hits: [[0.89, 3.0, 4.4, 1.4, 'hit'], [2.41, -0.6, 4.4, 1.1, 'claw']], stops: [[0.9, 0.09], [2.42, 0.07]], cuts: [[0.75, 0], [2.3, 1]], drain: [1.15], notes: [[1.45, 0, '🧛 ดูดเลือด!', 0.9], [2.4, 1, 'สวนกลับ!', 0.9]],
    ev: [[0.89, 1, -22, 'weapon'], [1.72, 0, 4, 'heal'], [2.41, 0, -10, 'counter']] },
  // water against gravity: the beams meet, gravity crushes the water
  { id: 'beams', end: 2.9, cam: { yaw: -0.12, beams: 1 },
    A: [[0, 'guard', -4.0], [0.25, 'load', -5.6], [0.5, 'cast', -5.6, S], [1.4, 'cast', -5.5], [1.78, 'cast', -5.4], [1.88, 'hitBody', -5.7, S], [2.15, 'stagger', -6.8, SL], [2.55, 'load', -6.0], [2.9, 'guard', -4.8]],
    B: [[0, 'guard', 3.4, Y], [0.25, 'load', 5.4], [0.5, 'cast', 5.4, S], [1.4, 'cast', 5.3], [1.9, 'cast', 5.0], [2.3, 'pointR', 4.8], [2.9, 'guard', 4.6]],
    hits: [[0.72, 0, 4.2, 1.0, 'clash'], [1.87, -5.2, 4.1, 1.4, 'gravity']], stops: [[1.87, 0.1]], beam: [0.52, 0.72, 1.35, 1.87, 2.1], ev: [[1.87, 0, -25, 'gravity']] },
  { id: 'trade', end: 3.5, cam: { yaw: 0.32 },
    A: [[0, 'guard', -4.8], [0.3, 'load', -4.6], [0.74, 'hitBody', -4.1, S], [1.0, 'load', -4.0], [1.45, 'cutUpR', -1.2, RUN], [1.68, 'cutDownR', 0.1, S], [2.05, 'guard', -0.6], [2.45, 'liftR', -1.0], [2.95, 'guard', -1.4], [3.5, 'guard', -2.4]],
    B: [[0, 'guard', 4.6, Y], [0.22, 'bowAim', 5.2], [0.54, 'bowAim', 5.2], [0.58, 'bowLoose', 5.3, S], [0.95, 'bowLoose', 5.1], [1.4, 'block', 4.2], [1.7, 'hitHead', 3.8, S], [2.0, 'stagger', 5.2, SL], [2.6, 'guard', 4.6], [3.1, 'load', 3.8], [3.5, 'charge', 3.2]],
    hits: [[0.73, -3.5, 4.3, 1.0, 'arrow'], [1.69, 3.0, 4.4, 1.4, 'hit']], stops: [[0.74, 0.06], [1.7, 0.09]], cuts: [[1.55, 0]], arrows: [[0.58, 0.73]], drain: [1.9],
    ev: [[0.73, 0, -17, 'weapon'], [1.69, 1, -21, 'weapon'], [2.47, 0, 4, 'heal']] },
  { mega: 'แรงโน้มถ่วง', who: 1, ev: [['H', 0, -19, 'gravity']] },
  { id: 'pinned', end: 3.3, cam: { yaw: -0.3 },
    A: [[0, 'lie', -3.0, on()], [1.75, 'lie', -3.0, on()], [2.2, 'load', -3.6], [2.56, 'hitBody', -3.9, S], [2.85, 'stagger', -4.7, SL], [3.3, 'load', -4.2]],
    B: [[0, 'stand', 2.6, Y], [0.35, 'pointR', 2.8], [1.5, 'pointR', 3.0], [1.95, 'bowAim', 4.4], [2.36, 'bowAim', 4.6], [2.4, 'bowLoose', 4.7, S], [2.8, 'bowLoose', 4.7], [3.3, 'guard', 4.2]],
    hits: [[2.55, -3.3, 4.3, 1.0, 'arrow']], stops: [[2.56, 0.07]], pets: [[0.95, 1, 1]], arrows: [[2.4, 2.55]], pin: [0, 1.75], notes: [[0.15, 0, 'ขยับไม่ได้!', 1.2]],
    ev: [[0.95, 0, -10, 'pet'], [2.55, 0, -18, 'weapon']] },
  { mega: 'ค้อนยักษ์', who: 0, ev: [['H', 1, -32, 'weapon', 1], ['H0.75', 0, 6, 'heal']] },
  { id: 'press', end: 2.9, cam: { yaw: 0.3 },
    A: [[0, 'stand', 0.1], [0.4, 'guard', -0.8], [0.9, 'block', -1.6], [1.1, 'hitBody', -2.0, S], [1.35, 'floatHurt', -3.0, { air: 0.8 }], [1.7, 'stagger', -3.8], [2.05, 'hitHead', -4.0, S], [2.35, 'stagger', -4.8, SL], [2.9, 'load', -4.2]],
    B: [[0, 'lie', 4.7, L], [0.4, 'load', 4.6], [0.72, 'throwUpR', 4.4], [0.9, 'pointR', 4.2, S], [1.4, 'liftR', 4.0], [2.0, 'pointR', 3.8], [2.9, 'guard', 3.6]],
    hits: [[1.09, -1.5, 4, 1.5, 'gravity']], stops: [[1.1, 0.1]], orbs: [[0.9, 1.09, 1, 'gravity', 1.4]], pets: [[2.05, 1]],
    ev: [[1.09, 0, -22, 'gravity'], [2.05, 0, -8, 'pet']] },
  { mega: 'น้ำ', who: 0, ev: [['H', 1, -16, 'water'], ['H0.75', 0, 3, 'heal']] },
  { id: 'claws', end: 2.7, cam: { yaw: -0.25 },
    A: [[0, 'guard', -2.5], [0.4, 'liftR', -3.2], [1.0, 'liftR', -3.2], [1.5, 'guard', -3.0], [2.17, 'hitBody', -3.1, S], [2.45, 'stagger', -3.9, SL], [2.7, 'load', -3.6]],
    B: [[0, 'lie', 6.2, L], [0.4, 'load', 5.4], [0.75, 'hitHead', 5.0, S], [1.05, 'stagger', 5.5], [1.35, 'load', 5.4], [1.65, 'bowAim', 5.3], [1.98, 'bowAim', 5.3], [2.02, 'bowLoose', 5.4, S], [2.7, 'bowLoose', 5.3]],
    hits: [[2.16, -2.5, 4.3, 1.0, 'arrow']], stops: [[0.75, 0.05], [2.17, 0.07]], pets: [[0.75, 0]], arrows: [[2.02, 2.16]],
    ev: [[0.75, 1, -9, 'pet'], [1.2, 0, 2, 'heal'], [2.16, 0, -19, 'weapon']] },
  { mega: 'พายุดาบ', key: 'storm0', who: 0, notes: [[blade(8), 1, 'หลบ 1 เล่ม!', 0.45], ['H0.12', 1, 'รวม −42', 1.1]],
    ev: [...[5, 3, 3, 4, 3, 5, 9, 5].flatMap((d, i) => [[blade(i), 1, -d, 'ult', d === 9 ? 1 : 0], [blade(i) + 0.045, 0, d === 9 ? 2 : 1, 'heal']]), ['H', 1, -5, 'ult'], ['H0.6', 0, 1, 'heal']] },
  { id: 'press2', end: 2.5, cam: { yaw: 0.28 },
    A: [[0, 'stand', -2.6], [0.6, 'guard', -2.6], [0.95, 'block', -2.8], [1.1, 'hitBody', -3.0, S], [1.35, 'floatHurt', -3.8, { air: 0.7 }], [1.68, 'stagger', -4.4], [1.95, 'hitHead', -4.5, S], [2.2, 'stagger', -5.0, SL], [2.5, 'load', -4.6]],
    B: [[0, 'lie', 6.2, L], [0.4, 'load', 5.4], [0.72, 'throwUpR', 5.0], [0.9, 'pointR', 4.8, S], [1.4, 'liftR', 4.5], [2.0, 'pointR', 4.3], [2.5, 'guard', 4.0]],
    hits: [[1.09, -2.5, 4, 1.5, 'gravity']], stops: [[1.1, 0.1]], orbs: [[0.9, 1.09, 1, 'gravity', 1.5]], pets: [[1.95, 1]],
    ev: [[1.09, 0, -18, 'gravity'], [1.95, 0, -9, 'pet']] },
  { id: 'splash', end: 2.5, cam: { yaw: -0.3 },
    A: [[0, 'load', -4.6], [0.35, 'charge', -4.6], [0.66, 'throwUpR', -4.4], [0.82, 'pointR', -4.1, S], [1.25, 'liftR', -4.0], [1.9, 'liftR', -3.8], [2.5, 'guard', -3.4]],
    B: [[0, 'guard', 4.0, Y], [0.85, 'block', 3.8], [1.02, 'hitBody', 4.1, S], [1.3, 'floatHurt', 5.2, { air: 0.7 }], [1.65, 'stagger', 5.6], [2.5, 'guard', 4.2]],
    hits: [[1.01, 3.4, 4, 1.5, 'water']], stops: [[1.02, 0.1]], orbs: [[0.82, 1.01, 0, 'water', 1.6]], drain: [1.2],
    ev: [[1.01, 1, -19, 'water'], [1.78, 0, 4, 'heal']] },
  { mega: 'แมว', who: 0, ev: [['H', 1, -8, 'pet'], ['H0.6', 0, 2, 'heal']] },
  { mega: 'พายุดาบ', key: 'storm1', who: 1, notes: [[blade(6), 0, 'หลบ 1 เล่ม!', 0.5], ['H0.12', 0, 'รวม −48', 1.1]],
    ev: [...[5, 6, 6, 6, 5, 4, 0, 5, 6].flatMap((d, i) => (d ? [[blade(i), 0, -d, 'ult']] : [])), ['H', 0, -5, 'ult']] },
  // down to 25, and still he gets up for one more swing
  { id: 'rise', end: 4.3, cam: { low: 2.0 },
    A: [[0, 'lie', -6.0, on()], [0.7, 'lie', -6.0, on()], [1.3, 'load', -5.6], [1.85, 'roar', -5.2], [2.2, 'load', -4.8], [2.8, 'highBoth', -1.4, RUN], [3.02, 'smashBoth', -0.2, S], [3.4, 'smashBoth', -0.3], [3.85, 'liftR', -0.9], [4.3, 'guard', -1.8]],
    B: [[0, 'stand', 2.6, Y], [1.2, 'stand', 2.8], [1.9, 'stagger', 3.0], [2.7, 'block', 3.4], [3.03, 'hitHead', 3.7, S], [3.35, 'stagger', 5.2, SL], [4.3, 'load', 4.8]],
    hits: [[3.02, 2.9, 4.2, 1.7, 'hit']], stops: [[3.02, 0.12]], slow: [[2.82, 3.0, 0.6]], cuts: [[2.88, 0]], drain: [3.2],
    ev: [[3.02, 1, -23, 'weapon'], [3.78, 0, 5, 'heal']] },
  // the last clash: nobody gives way for a long time, then gravity breaks through again
  { id: 'beams2', end: 4.2, cam: { yaw: -0.12, beams: 1, flip: 1 },
    A: [[0, 'load', -2.6], [0.35, 'load', -5.6], [0.6, 'cast', -5.6, S], [1.6, 'cast', -5.2], [2.4, 'cast', -5.4], [2.92, 'cast', -5.7], [3.02, 'hitBody', -5.8, S], [3.3, 'limp', -6.5, { air: 1.0, pitch: -0.9 }], [3.62, 'lie', -7.0, on()], [4.2, 'lie', -7.0, on()]],
    B: [[0, 'load', 4.8, Y], [0.35, 'load', 5.4], [0.6, 'cast', 5.4, S], [1.6, 'cast', 5.9], [2.4, 'cast', 5.8], [2.95, 'cast', 5.0], [3.4, 'cast', 4.6], [4.2, 'stand', 4.4]],
    hits: [[0.84, 0, 4.2, 1.2, 'clash'], [3.0, -5.2, 4.1, 1.6, 'gravity']], stops: [[3.0, 0.1]], beam: [0.62, 0.84, 2.3, 3.0, 3.25], ev: [[3.0, 0, -26, 'gravity']] },
  // four points of health: quiet, one knee, the bow comes up
  { id: 'four', end: 3.0, cam: { low: 9 },
    A: [[0, 'lie', -6.4, on()], [0.9, 'lie', -6.4, on()], [1.7, 'load', -6.0], [2.3, 'stagger', -5.8], [3.0, 'stagger', -5.7]],
    B: [[0, 'stand', 3.6, Y], [1.4, 'stand', 3.8], [2.2, 'bowAim', 4.0], [3.0, 'bowAim', 4.0]] },
  { mega: 'ธนู', who: 1, ev: [['H', 0, -18, 'weapon']] },
  { id: 'down', end: 1.7, cam: { down: 1 },
    A: [[0, 'lie', -4.2, on()], [1.7, 'lie', -4.2, on()]],
    B: [[0, 'guard', 2.6, Y], [0.7, 'stand', 2.5], [1.7, 'fistUp', 2.5]] },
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
export const KO = at('ธนู', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
