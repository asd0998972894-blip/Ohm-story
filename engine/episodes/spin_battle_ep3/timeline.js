// Spin Battle EP3 (แมน VS เรด): the one place that says WHEN things happen.
// The shots (picture, subtitles, HP bars) and the audio build (via export_beats.mjs -> audio/beats.json) both read it.
// Voice: episodes/2026-12-22_spin_battle_ep3/audio/vo_proc/<id>.wav (trimmed, x1.12). d = its length, gap = silence after it,
// r = when the key word after the "..." starts inside the line (measured from the voice files).
import { LOG, MAX } from './fight_log.js';
export { LOG, MAX };

const SCENES = {
  s1: { lead: 0.4, lines: [
    ['h1', 2.17, 0.15, 1.10, 'อยากเข้าคลิป... ต้องรอดจากเรด!'],
    ['h2', 3.13, 0.35, 1.26, 'คนดูชื่อแมน... สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!'],
  ] },
  s2: { lead: 0.0, lines: [
    ['r1a', 1.43, 0.5, 0.80, 'วงแรก, เผ่า!'],
    ['r1b', 1.68, 0.2, 1.08, 'เรดได้... ปีศาจ!'],
    ['r1c', 1.68, 0.45, 0.96, 'ส่วนแมน... สไลม์?'],
    ['r2a', 1.45, 0.5, 0.84, 'วงสอง, พลัง!'],
    ['r2b', 2.11, 0.15, 0.58, 'เรดได้ไฟ, แมนได้ดิน!', 1.62],
    ['r2c', 2.63, 0.3, 1.30, 'เดี๋ยวนะ... สไลม์แพ้ไฟนี่หว่า'],
    ['r3a', 1.35, 0.5, 0.96, 'วงสาม, อาวุธ!'],
    ['r3b', 1.50, 0.1, 0.65, 'เรดได้ไม้เบสบอล!'],
    ['r3c', 1.63, 0.4, 0.96, 'ส่วนแมน... ธนู!'],
    ['r4a', 1.59, 0.5, 0.88, 'วงสี่, คู่หู!'],
    ['r4b', 1.13, 0.1, 0.74, 'เรดได้กบ!'],
    ['r4c', 1.72, 0.15, 1.18, 'ส่วนแมนได้... แมว?'],
    ['r4d', 2.61, 0.35, 1.72, 'แมวตัวแค่นี้... จะช่วยอะไรได้?'],
    ['r5a', 2.12, 0.4, 1.14, 'วงสุดท้าย... ท่าไม้ตาย!'],
    ['r5b', 1.92, 0.2, 1.02, 'เรดได้... ตะโกนขู่?'],
    ['r5c', 1.64, 0.1, 0, 'แมนยังไม่ได้แรร์เลย...'],
    ['r5d', 0.92, 0.9, 0, 'การันตี!'],
    ['r5e', 2.32, 0.8, 1.30, 'ระดับตำนาน... ร่างที่สอง!!'],
    ['r5f', 0.64, 0.7, 0, 'สู้!', null, true],
  ] },
  s3: { lead: 0.1, lines: [
    ['f1', 2.22, 0.5, 1.38, 'เรดเร็วกว่า... หวดก่อนเลย!'],
    ['f2', 1.23, 0.6, 0.3, 'แมนยิงธนูสวน!'],
    ['f3', 2.10, 0.6, 1.0, 'แถมสไลม์... แผลหายเองได้!'],
    ['f4', 2.50, 1.0, 1.58, 'แต่เรดพ่นไฟ... สไลม์ระเหย!'],
    ['f5', 2.74, 2.7, 0.86, 'โดนหวด โดนเผา... กบยังมาซ้ำ!', 1.92],
  ] },
  s4: { lead: 0.1, lines: [
    ['f6', 1.95, 0.6, 1.36, 'เรดหวดเต็มแรง... คริติคอล!'],
    ['f7', 2.51, 0.6, 1.44, 'แย่แล้ว... แมนจะไม่ไหวแล้ว!'],
    ['f8', 1.87, 1.2, 0.98, 'แมนปล่อย... ร่างที่สอง!'],
    ['f9', 1.75, 0.6, 0.84, 'เลือดฟื้น แถมแรงขึ้นอีก!'],
    ['f10', 2.03, 4.0, 1.26, 'เลือดเท่ากันเป๊ะ... ผลัดกันตี!'],
    ['f11', 2.53, 1.0, 1.38, 'เรดจนมุม... เลยตะโกนขู่!'],
    ['f12', 3.16, 0.6, 2.10, 'แมนกลัวจน... ตีเบาลงเฉย!'],
    ['f13', 2.41, 1.3, 1.10, 'เรดหวดมา... แมวเตือน หลบทัน!', 1.84],
  ] },
  s5: { lead: 0.1, lines: [
    ['f14', 1.76, 2.8, 1.06, 'เรดอัดไฟ... คริติคอล!'],
    ['f15', 2.23, 0.6, 1.52, 'เลือดใกล้หมด... ทั้งคู่!'],
    ['f16', 2.62, 0.6, 1.38, 'แมนซัดหิน... เรดเหลือเลือดแค่เจ็ด!'],
    ['f17', 1.85, 0.6, 0, 'แล้วแมวที่ดูไร้ค่า...'],
    ['f18', 1.79, 0.8, 0.32, 'ข่วนคริติคอล! เรดล้ม!', 1.20],
    ['f19', 0.88, 1.7, 0, 'แมนชนะ!', null, true],
  ] },
  s6: { lead: 0.35, lines: [
    ['e1', 2.73, 0.3, 1.90, 'ตอนหน้าอยากให้โอมสุ่มได้อะไร คอมเมนต์มาเลย!', null, true],
    ['e2', 3.38, 1.2, 1.64, 'ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย เดี๋ยวผมทำให้!', 2.48, true],
  ] },
};

// CUES[scene] = [{ id, t (from the start of that scene), d, r, r2, text, noSub }], LEN[scene], START[scene] (in the whole clip)
export const CUES = {}, LEN = {}, START = {};
const r2 = (x) => Math.round(x * 1000) / 1000;
let total = 0;
for (const [k, s] of Object.entries(SCENES)) {
  let t = s.lead; START[k] = r2(total);
  CUES[k] = s.lines.map(([id, d, gap, r, text, rr = null, noSub = false]) => { const c = { id, t: r2(t), d, r, r2: rr, text, noSub }; t += d + gap; return c; });
  LEN[k] = r2(Math.round(t * 30) / 30); total += LEN[k];
}
export const TOTAL = r2(total);
// the same lines for the subtitles: a line leaves the screen before the next one comes in (createSubs keeps each one 0.25 s longer)
export const SUBS = Object.fromEntries(Object.entries(CUES).map(([k, list]) => { const s = list.filter((c) => !c.noSub); return [k, s.map((c, i) => ({ ...c, d: s[i + 1] ? Math.min(c.d, r2(s[i + 1].t - c.t - 0.3)) : c.d }))]; }));
const cue = {}; for (const list of Object.values(CUES)) for (const c of list) cue[c.id] = c;
export const T0 = (id) => cue[id].t;                              // line starts (scene time)
export const REV = (id) => r2(cue[id].t + cue[id].r);             // the key word starts
export const REV2 = (id) => r2(cue[id].t + cue[id].r2);           // the second key word
export const T1 = (id) => r2(cue[id].t + cue[id].d);              // line ends

// ---------------------------------------------------------------- scene 2: the wheels
// Each round: banner + wheel released while the voice names it -> Red stops on Red's word -> แมน stops on แมน's word.
export const WHEEL = {
  splitIn: [0.0, 0.42],
  start: ['r1a', 'r2a', 'r3a', 'r4a', 'r5a'].map((id) => T0(id)),
  release: 0.62,
  stopRed: [REV('r1b'), REV('r2b'), REV('r3b'), REV('r4b'), REV('r5b')],
  stopMan: [REV('r1c'), REV2('r2b'), REV('r3c'), REV('r4c'), REV('r5e')],
  pity: T0('r5d'), manRelease5: r2(T1('r5d') - 0.05),              // แมน's last wheel only spins after "การันตี!"
  merge: r2(T1('r5e') + 0.35), fight: T0('r5f'),
};

// ---------------------------------------------------------------- scenes 3-5: when every event of the real log lands
export const HITS = {
  s3: [
    [REV('f1') + 0.18, 'R1.bat'], [T0('f2') + 0.86, 'R1.bow'], [REV('f3') + 0.1, 'R1.regen'],
    [REV('f4') - 0.05, 'R2.fire'], [T1('f4') + 0.1, 'R2.frog'], [T1('f4') + 0.38, 'R2.rock'], [T1('f4') + 0.62, 'R2.cat'], [T1('f4') + 0.82, 'R2.regen'],
    [T0('f5') + 0.28, 'R3.bat'], [T0('f5') + 0.58, 'R3.bow'], [T0('f5') + 0.72, 'R3.regen'],
    [REV('f5') + 0.12, 'R4.fire'], [REV2('f5') + 0.22, 'R4.frog'],
    [T1('f5') + 0.18, 'R4.rock'], [T1('f5') + 0.4, 'R4.cat'], [T1('f5') + 0.52, 'R4.regen'],
    [T1('f5') + 0.82, 'R5.bat'], [T1('f5') + 1.14, 'R5.bow'], [T1('f5') + 1.26, 'R5.regen'],
    [T1('f5') + 1.56, 'R6.fire'], [T1('f5') + 1.8, 'R6.frog'], [T1('f5') + 2.1, 'R6.rock'], [T1('f5') + 2.34, 'R6.cat'], [T1('f5') + 2.5, 'R6.regen'],
  ],
  s4: [
    [REV('f6') + 0.12, 'R7.bat'], [REV('f8') + 0.05, 'R7.ult'], [T0('f9') + 0.1, 'R7.awaken'], [T0('f9') + 1.45, 'R7.regen'],
    [T1('f10') + 0.2, 'R8.fire'], [T1('f10') + 0.42, 'R8.frog'], [T1('f10') + 0.72, 'R8.rock'], [T1('f10') + 0.95, 'R8.cat'], [T1('f10') + 1.08, 'R8.regen'],
    [T1('f10') + 1.3, 'R9.bat'], [T1('f10') + 1.62, 'R9.bow'], [T1('f10') + 1.74, 'R9.regen'],
    [T1('f10') + 2.05, 'R10.fire'], [T1('f10') + 2.28, 'R10.frog'], [T1('f10') + 2.6, 'R10.rock'], [T1('f10') + 2.82, 'R10.cat'], [T1('f10') + 2.95, 'R10.regen'],
    [T1('f10') + 3.2, 'R11.bat'], [T1('f10') + 3.56, 'R11.bow'], [T1('f10') + 3.72, 'R11.regen'],
    [REV('f11') + 0.38, 'R12.ult'], [REV('f11') + 0.75, 'R12.scared'],
    [T1('f12') - 0.2, 'R12.rock'], [T1('f12') + 0.12, 'R12.cat'], [T1('f12') + 0.32, 'R12.regen'],
    [REV2('f13') + 0.05, 'R13.dodge'], [T1('f13') + 0.62, 'R13.bow'], [T1('f13') + 0.92, 'R13.regen'],
  ],
  s5: [
    [REV('f14') + 0.05, 'R14.fire'], [T1('f14') + 0.35, 'R14.frog'], [T1('f14') + 0.62, 'R14.rock'], [T1('f14') + 0.86, 'R14.cat'], [T1('f14') + 1.0, 'R14.regen'],
    [T1('f14') + 1.25, 'R15.bat'], [T1('f14') + 1.58, 'R15.bow'], [T1('f14') + 1.72, 'R15.regen'],
    [T1('f14') + 2.05, 'R16.fire'], [T1('f14') + 2.38, 'R16.frog'],
    [T0('f16') + 0.72, 'R16.rock'], [T0('f18') + 0.12, 'R16.cat'], [REV2('f18') + 0.2, 'R16.ko'],
  ],
};
for (const k of Object.keys(HITS)) HITS[k] = HITS[k].map(([t, id]) => ({ t: r2(t), id, ...LOG[id] }));
export const hitTime = (scene, id) => HITS[scene].find((h) => h.id === id).t;

// HP and round number at time t of a scene
const BEFORE = { s3: { man: MAX.man, red: MAX.red, r: 1 } };
BEFORE.s4 = last('s3'); BEFORE.s5 = last('s4');
function last(k) { const h = HITS[k][HITS[k].length - 1]; return { man: h.man, red: h.red, r: h.r }; }
export function hpAt(scene, t) {
  let s = BEFORE[scene];
  for (const h of HITS[scene]) { if (h.t <= t) s = h; else break; }
  return { man: s.man, red: s.red, r: s.r };
}
