// SS1 R1M3 พอร์ชโตโต้ vs เอวา: the fight as data (three.js-free: picture, subtitles, sound and the check script all read it).
// Every damage number comes from episodes/2026-12-29_spin_battle_viewers8/R1M3/roll.json, in the order of its log.
// The fight is one long chain: mega skills (lib/skills/mega.js) joined by links of continuous brawling (lib/brawl.js).
import { timeWarp } from '../../lib/brawl.js';
import { MEGA, megaWarp } from '../../lib/skills/mega_data.js';
import { SKILLS } from '../../lib/skills/defs.js';
const PI = Math.PI, HP = -PI / 2, on = (p = HP) => ({ pitch: p, air: -1.78 }), S = { stop: 1 }, SL = { slide: 1 }, RUN = { run: 1 }, Y = { yaw: PI };
export const MAX = [232, 232], NAMES = ['พอร์ชโตโต้', 'เอวา'];
// the ultimate that the shield stops: same blast, but the target stands behind the shield, is pushed back and stays up
const NOVA = SKILLS['ระเบิดพลัง']; export const BLOCKED = 'ระเบิดพลัง (โดนกัน)';
SKILLS[BLOCKED] = { ...NOVA, label: BLOCKED, B: [[0, 'guard', 2.8, Y], [0.7, 'load', 3.0], [1.1, 'shieldUp', 3.1], [1.47, 'shieldUp', 3.2], [2.0, 'shieldUp', 5.4, SL], [2.8, 'shieldUp', 5.6]], hits: [[1.47, 0, 4, 2.0], [1.55, 2.4, 4, 1.2, 'block']], faceB: () => 'determined',
  fx(f, E, s) { NOVA.fx(f, E, s); const k = Math.min(1, Math.max(0, (f - 1.05) / 0.2)); E.fx.dome(s.b.x - 0.9, 3.7, 0, 3.0, 0x4ab0ff, 1.5 * k, 0.12); } };
MEGA[BLOCKED] = { c: [0xe0c0ff, 0x9a4aff, 0x4a1ab0], g: [['nova', {}]] };
// ev: [fight time, who is hit (0 พอร์ชโตโต้, 1 เอวา), amount, kind, crit]   hits: [time, x, y, strength, kind]   orbs: [from, to, thrower, kind]   arrows: [shot, lands, blocked]   heals: [time]
const SEG = [
  { id: 'open', end: 2.0, cam: { yaw: 0.25 },
    A: [[0, 'guard', -7], [0.25, 'load', -7.2], [0.9, 'windR', -3.6, RUN], [1.1, 'punchR', -1.5, S], [1.4, 'punchR', -2.4, SL], [2.0, 'guard', -3.2]],
    B: [[0, 'guard', 7, Y], [0.25, 'load', 7.2], [0.9, 'shieldUp', 3.4, RUN], [1.1, 'shieldBash', 1.5, S], [1.4, 'shieldUp', 2.4, SL], [2.0, 'guard', 3.0]],
    hits: [[1.1, 0, 4.2, 1.3, 'clash']], stops: [[1.1, 0.1]] },
  { mega: 'ธนู', who: 0, ev: [['H', 1, -13, 'weapon']] },
  { id: 'lava1', end: 2.9, cam: { yaw: -0.25 },
    B: [[0, 'lie', 5.4, { ...Y, ...on() }], [0.35, 'load', 4.6], [0.7, 'shieldUp', 3.0, RUN], [0.86, 'shieldBash', 1.3, S], [1.2, 'guard', 2.4], [1.55, 'throwUpR', 3.2], [1.72, 'pointR', 3.0, S], [2.3, 'pointR', 3.0], [2.9, 'guard', 3.0]],
    A: [[0, 'bowLoose', -3.4], [0.45, 'guard', -2.6], [0.88, 'hitBody', -2.0, S], [1.15, 'stagger', -3.4, SL], [1.6, 'load', -3.6], [1.95, 'hitHead', -3.7, S], [2.25, 'stagger', -4.7, SL], [2.9, 'guard', -4.0]],
    hits: [[0.87, -0.4, 4, 1.1, 'hit'], [1.94, -3.2, 4, 1.3, 'lava']], stops: [[0.88, 0.07], [1.95, 0.08]], orbs: [[1.72, 1.94, 1, 'lava']], notes: [[2.05, 0, '🔥 ไฟติดตัว!', 1.0]],
    ev: [[0.87, 0, -7, 'weapon'], [1.94, 0, -14, 'lava']] },
  { mega: 'น้ำ', who: 0, ev: [['H', 1, -25, 'water']], notes: [['H0.45', 1, 'แพ้ทาง ×1.95', 1.2]] },
  { id: 'heal1', end: 3.7, cam: { yaw: 0.35 },
    A: [[0, 'cast', -2.6], [0.4, 'guard', -2.8], [0.8, 'hitBody', -3.0], [1.05, 'guard', -2.8], [1.32, 'hitBody', -2.3, S], [1.6, 'stagger', -3.8, SL], [2.1, 'guard', -4.0], [2.6, 'bowAim', -4.2], [2.86, 'bowAim', -4.2], [2.9, 'bowLoose', -4.3, S], [3.2, 'guard', -4.2], [3.7, 'guard', -4.0]],
    B: [[0, 'lie', 5.6, { ...Y, ...on() }], [0.38, 'load', 5.0], [0.72, 'load', 4.4], [1.1, 'shieldUp', 2.6, RUN], [1.3, 'shieldBash', 0.9, S], [1.65, 'guard', 2.4], [2.0, 'liftR', 3.4], [2.7, 'liftR', 3.4], [3.04, 'hitHead', 3.6, S], [3.3, 'stagger', 4.6, SL], [3.7, 'guard', 3.8]],
    hits: [[1.31, -0.8, 4, 0.9, 'hit'], [3.04, 3.0, 4.2, 1.0, 'arrow']], stops: [[1.32, 0.06], [3.05, 0.06]], pets: [[0.42, 0]], heals: [[2.0]], arrows: [[2.88, 3.04]],
    ev: [[0.42, 1, -2, 'pet'], [0.8, 0, -8, 'burn'], [1.31, 0, -6, 'weapon'], [2.0, 1, 42, 'heal'], [3.04, 1, -11, 'weapon'], [3.4, 0, -8, 'burn']] },
  // both let their power go at once: the beams meet, the water eats its way through
  { id: 'beams', end: 2.9, cam: { yaw: -0.12, beams: 1 },
    A: [[0, 'guard', -3.8], [0.25, 'load', -5.4], [0.5, 'cast', -5.4, S], [1.4, 'cast', -5.3], [1.9, 'cast', -5.0], [2.3, 'pointR', -4.8], [2.9, 'guard', -3.8]],
    B: [[0, 'guard', 4.2, Y], [0.25, 'load', 5.6], [0.5, 'cast', 5.6, S], [1.4, 'cast', 5.5], [1.78, 'cast', 5.4], [1.88, 'hitBody', 5.7, S], [2.15, 'stagger', 6.8, SL], [2.55, 'load', 6.0], [2.9, 'guard', 4.6]],
    hits: [[0.72, 0, 4.2, 1.0, 'clash'], [1.87, 5.2, 4.1, 1.4, 'water']], stops: [[1.87, 0.1]], beam: [0.52, 0.72, 1.35, 1.87, 2.1],
    ev: [[1.87, 1, -40, 'water']] },
  { id: 'chase', end: 4.0, cam: { yaw: 0.3 },
    A: [[0, 'guard', -3.8], [0.25, 'bowAim', -4.0], [0.48, 'bowAim', -4.0], [0.52, 'bowLoose', -4.1, S], [0.85, 'guard', -3.4], [1.12, 'hitBody', -2.6, S], [1.4, 'stagger', -4.0, SL], [1.62, 'load', -4.2], [1.8, 'cast', -4.0, S], [2.3, 'cast', -3.8], [2.55, 'bowAim', -4.0], [2.74, 'bowAim', -4.0], [2.78, 'bowLoose', -4.1, S], [3.05, 'guard', -3.0], [3.32, 'hitHead', -2.2, S], [3.6, 'stagger', -4.2, SL], [4.0, 'guard', -4.0]],
    B: [[0, 'guard', 4.6, Y], [0.6, 'guard', 3.4], [0.66, 'hitHead', 3.5, S], [0.82, 'shieldUp', 2.4], [0.98, 'shieldUp', 1.4, RUN], [1.1, 'shieldBash', 0.6, S], [1.5, 'load', 3.4], [1.8, 'cast', 3.8, S], [2.06, 'hitBody', 4.0, S], [2.35, 'stagger', 5.4, SL], [2.7, 'guard', 5.0], [2.94, 'hitBody', 5.0, S], [3.12, 'shieldUp', 2.8, RUN], [3.3, 'shieldBash', 0.6, S], [3.7, 'guard', 2.6], [4.0, 'guard', 3.2]],
    hits: [[0.66, 2.9, 4.3, 1.2, 'arrow'], [1.11, -1.2, 4, 0.9, 'hit'], [1.92, 0.2, 4.2, 1.1, 'clash'], [2.06, 3.4, 4, 1.3, 'water'], [2.94, 4.4, 4.2, 0.9, 'arrow'], [3.31, -1.0, 4.2, 1.2, 'hit']], stops: [[0.67, 0.08], [1.12, 0.05], [2.07, 0.07], [3.32, 0.08]],
    orbs: [[1.8, 1.92, 1, 'lava', 0.42], [1.8, 2.06, 0, 'water']], arrows: [[0.5, 0.66], [2.76, 2.94]],
    ev: [[0.66, 1, -17, 'weapon', 1], [1.11, 0, -6, 'weapon'], [2.06, 1, -35, 'water'], [2.94, 1, -10, 'weapon'], [3.31, 0, -14, 'weapon', 1]] },
  { id: 'pour', end: 1.75, cam: { yaw: -0.3 },
    A: [[0, 'guard', -4.0], [0.5, 'hitBody', -4.2, S], [0.72, 'stagger', -4.8, SL], [0.95, 'load', -4.4], [1.1, 'cast', -3.9, S], [1.75, 'cast', -3.4]],
    B: [[0, 'guard', 3.2, Y], [0.18, 'throwUpR', 3.4], [0.32, 'pointR', 3.1, S], [0.9, 'guard', 3.2], [1.3, 'hitHead', 3.4, S], [1.55, 'stagger', 4.6, SL], [1.75, 'stagger', 4.4]],
    hits: [[0.5, -3.6, 4, 1.1, 'lava'], [1.3, 2.8, 4, 1.4, 'water']], stops: [[0.5, 0.06], [1.31, 0.08]], orbs: [[0.32, 0.5, 1, 'lava'], [1.1, 1.3, 0, 'water']],
    ev: [[0.5, 0, -13, 'lava'], [1.3, 1, -33, 'water']] },
  { mega: 'แมงป่องยักษ์', who: 0, ev: [['H', 1, -3, 'pet'], ['H0.6', 0, -8, 'burn']] },
  { mega: 'ระเบิดพลัง', key: 'nova1', who: 1, ev: [['H', 0, -49, 'ult']] },
  { id: 'answer', end: 2.75, cam: { yaw: 0.45 },
    A: [[0, 'lie', -6.8, on()], [0.45, 'load', -6.0], [0.7, 'bowAim', -5.6], [0.94, 'bowAim', -5.4], [0.98, 'bowLoose', -5.5, S], [1.3, 'hitBody', -5.4], [1.6, 'guard', -4.8], [2.16, 'hitHead', -4.6, S], [2.4, 'stagger', -5.6, SL], [2.75, 'load', -4.6]],
    B: [[0, 'stand', 2.4, Y], [0.5, 'guard', 2.4], [1.14, 'hitBody', 2.6, S], [1.4, 'stagger', 3.4, SL], [1.7, 'load', 3.4], [1.86, 'throwUpR', 3.2], [1.98, 'pointR', 3.0, S], [2.75, 'guard', 3.0]],
    hits: [[1.13, 2.0, 4.2, 1.0, 'arrow'], [2.16, -4.0, 4, 1.2, 'lava']], stops: [[1.14, 0.06], [2.17, 0.07]], arrows: [[0.96, 1.13]], orbs: [[1.98, 2.16, 1, 'lava']],
    ev: [[1.13, 1, -12, 'weapon'], [1.42, 0, -8, 'burn'], [2.16, 0, -14, 'lava']] },
  { mega: BLOCKED, key: 'nova0', who: 0, ev: [], notes: [['H0.35', 1, '🛡️ กันได้!', 1.4]] },
  { id: 'guarded', end: 2.3, cam: { yaw: 0.5, face: 1 },
    B: [[0, 'shieldUp', 5.6, Y], [0.6, 'shieldUp', 5.0], [0.78, 'shieldBash', 4.4, S], [1.3, 'shieldBash', 4.2], [2.3, 'guard', 3.6]],
    A: [[0, 'stand', -2.4], [0.5, 'guard', -2.6], [1.02, 'hitHead', -2.7, S], [1.3, 'stagger', -4.2, SL], [1.72, 'hitBody', -4.2], [2.0, 'stagger', -4.2], [2.3, 'guard', -3.8]],
    hits: [[1.02, -2.2, 4, 1.2, 'force']], stops: [[1.02, 0.07]], orbs: [[0.78, 1.02, 1, 'force']],
    ev: [[1.02, 0, -9, 'reflect'], [1.72, 0, -8, 'burn']] },
  { id: 'grind1', end: 3.2, cam: { yaw: -0.3 },
    A: [[0, 'guard', -3.8], [0.4, 'hitBody', -2.6, S], [0.65, 'stagger', -4.0, SL], [0.8, 'bowAim', -4.2], [0.96, 'bowAim', -4.2], [1.0, 'bowLoose', -4.3, S], [1.4, 'hitBody', -4.2], [1.6, 'guard', -4.0], [2.02, 'hitHead', -4.0, S], [2.3, 'stagger', -5.0, SL], [2.8, 'stagger', -4.8], [3.2, 'load', -4.4]],
    B: [[0, 'guard', 3.6, Y], [0.22, 'shieldUp', 1.6, RUN], [0.38, 'shieldBash', 0.4, S], [0.75, 'guard', 2.4], [1.14, 'hitHead', 2.8, S], [1.4, 'stagger', 3.6, SL], [1.68, 'throwUpR', 3.6], [1.82, 'pointR', 3.4, S], [2.3, 'guard', 3.4], [2.62, 'liftR', 3.4], [3.2, 'liftR', 3.4]],
    hits: [[0.39, -1.2, 4, 0.9, 'hit'], [1.14, 2.2, 4.2, 1.0, 'arrow'], [2.02, -3.5, 4, 1.2, 'lava']], stops: [[0.4, 0.06], [1.15, 0.06], [2.03, 0.07]], arrows: [[0.98, 1.14]], orbs: [[1.82, 2.02, 1, 'lava']], heals: [[2.62]],
    ev: [[0.39, 0, -5, 'weapon'], [1.14, 1, -12, 'weapon'], [1.42, 0, -8, 'burn'], [2.02, 0, -14, 'lava'], [2.62, 1, 42, 'heal']] },
  { id: 'grind2', end: 3.4, cam: { yaw: 0.35 },
    A: [[0, 'load', -4.4], [0.24, 'cast', -4.0, S], [0.75, 'cast', -3.8], [1.12, 'hitBody', -3.8], [1.35, 'guard', -3.8], [1.55, 'bowAim', -4.0], [1.72, 'bowAim', -4.0], [1.76, 'bowLoose', -4.1, S], [2.05, 'guard', -3.2], [2.4, 'hitHead', -2.4, S], [2.7, 'stagger', -4.2, SL], [2.98, 'hitBody', -4.2], [3.4, 'stagger', -4.2]],
    B: [[0, 'liftR', 3.4, Y], [0.3, 'guard', 3.4], [0.46, 'hitBody', 3.6, S], [0.8, 'hitHead', 4.4, S], [1.1, 'stagger', 4.6], [1.5, 'guard', 3.8], [1.92, 'hitBody', 3.8, S], [2.18, 'shieldUp', 2.4, RUN], [2.38, 'shieldBash', 0.6, S], [2.8, 'guard', 2.6], [3.4, 'guard', 3.4]],
    hits: [[0.45, 3.0, 4, 1.2, 'water'], [1.92, 3.2, 4.2, 1.0, 'arrow'], [2.39, -1.2, 4.2, 1.0, 'hit']], stops: [[0.46, 0.07], [1.93, 0.06], [2.4, 0.07]], orbs: [[0.24, 0.45, 0, 'water']], pets: [[0.8, 0]], arrows: [[1.74, 1.92]],
    ev: [[0.45, 1, -29, 'water'], [0.8, 1, -4, 'pet'], [1.12, 0, -8, 'burn'], [1.92, 1, -13, 'weapon'], [2.39, 0, -8, 'weapon'], [2.98, 0, -8, 'burn']] },
  { id: 'beams2', end: 3.4, cam: { yaw: -0.12, beams: 1, flip: 1 },
    A: [[0, 'guard', -4.2], [0.3, 'load', -5.4], [0.55, 'cast', -5.4, S], [1.5, 'cast', -5.3], [2.0, 'cast', -4.9], [2.5, 'pointR', -4.7], [3.4, 'guard', -4.2]],
    B: [[0, 'guard', 3.4, Y], [0.3, 'load', 5.6], [0.55, 'cast', 5.6, S], [1.5, 'cast', 5.5], [1.88, 'cast', 5.4], [1.98, 'hitBody', 5.7, S], [2.3, 'stagger', 7.0, SL], [3.4, 'stagger', 6.6]],
    hits: [[0.78, 0, 4.2, 1.0, 'clash'], [1.97, 5.2, 4.1, 1.6, 'water']], stops: [[1.97, 0.12]], beam: [0.57, 0.78, 1.45, 1.97, 2.2],
    ev: [[1.97, 1, -42, 'water']] },
  // 9 against 13: one more arrow would do... and the shield is there
  { id: 'bash', end: 2.9, cam: { last: 1 },
    A: [[0, 'guard', -4.2], [0.45, 'bowAim', -4.4], [0.95, 'bowAim', -4.4], [1.0, 'bowLoose', -4.5, S], [1.42, 'hitHead', -4.4, S], [1.75, 'stagger', -5.6, SL], [2.4, 'stagger', -5.4], [2.9, 'guard', -3.6]],
    B: [[0, 'stagger', 5.0, Y], [0.5, 'guard', 4.4], [0.95, 'load', 3.8], [1.12, 'shieldUp', 3.5], [1.2, 'shieldBash', 3.3, S], [1.7, 'shieldBash', 3.0], [2.3, 'shieldUp', 2.8], [2.9, 'guard', 2.8]],
    hits: [[1.19, 2.3, 4, 1.1, 'clash'], [1.42, -3.8, 4, 1.3, 'force']], stops: [[1.19, 0.12], [1.42, 0.12]], slow: [[1.0, 1.15, 0.45]], arrows: [[0.98, 1.19, 1]], orbs: [[1.2, 1.42, 1, 'force']], notes: [[1.2, 1, '🛡️ กันได้!', 0.9]],
    ev: [[1.42, 0, -8, 'reflect']] },
  { mega: 'โล่', who: 1, ev: [['H', 0, -7, 'weapon']], notes: [['H0.35', 0, 'ใจสู้! ไม่ยอมล้ม', 1.3]] },
  { id: 'stand', end: 3.5, cam: { low: 1 },
    A: [[0, 'lie', -6.2, on()], [0.6, 'lie', -6.2, on()], [1.1, 'load', -5.6], [1.55, 'load', -5.3], [1.8, 'throwUpR', -5.0], [2.0, 'pointR', -4.6, S], [3.5, 'pointR', -4.3]],
    B: [[0, 'shieldUp', 0.6, Y], [0.4, 'guard', 1.6], [0.7, 'liftR', 2.4], [1.4, 'liftR', 2.6], [1.8, 'guard', 2.6], [2.24, 'hitHead', 2.8, S], [2.6, 'stagger', 4.0, SL], [2.86, 'hitBody', 4.2, S], [3.15, 'stagger', 4.6, SL], [3.5, 'load', 3.8]],
    hits: [[2.24, 2.2, 4.1, 1.5, 'water']], stops: [[2.25, 0.1]], heals: [[0.75]], orbs: [[2.0, 2.24, 0, 'water', 1, 1.6]], pets: [[2.86, 0]],
    ev: [[0.75, 1, 42, 'heal'], [2.24, 1, -34, 'water'], [2.86, 1, -3, 'pet']] },
  { mega: 'ลาวา', who: 1, ev: [['H', 0, -16, 'lava']] },
  { id: 'down', end: 1.6, cam: { down: 1 },
    A: [[0, 'lie', -4.4, on()], [1.6, 'lie', -4.4, on()]],
    B: [[0, 'guard', 2.4, Y], [0.7, 'stand', 2.3], [1.6, 'stand', 2.3]] },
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
// damage numbers with the health left after each one. A heal stops at full health; the first blow that would finish พอร์ชโตโต้ leaves 1 ("ใจสู้", once)
let stood = false;
export const EVENTS = SEGS.flatMap((s) => (s.ev || []).map(([f, who, amt, kind, crit]) => ({ t: s.t0 + s.real(f), who, amt, kind, crit: !!crit }))).sort((a, b) => a.t - b.t)
  .map((e) => { let v = Math.min(MAX[e.who], Math.max(0, hp[e.who] + e.amt)); if (v === 0 && !stood) { stood = true; v = 1; e.stood = true; } hp[e.who] = v; return { ...e, hp: [...hp] }; });
export const KO = at('ลาวา', 'H');
export function hpAt(t) { let h = [...MAX]; for (const e of EVENTS) if (e.t <= t) h = e.hp; return h; }
// พอร์ชโตโต้ is on fire between these times (lava lands -> its last tick)
export const BURN = [[at('lava1', 1.94), at('heal1', 3.4)], [at('pour', 0.5), at('grind2', 2.98)]];
