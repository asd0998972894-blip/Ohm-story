// Spin Battle EP2 (Nabil vs Red): every beat time in one place. Read by wheel_split.js, fight.js and audio/build_audio.py.
import { LOG } from './log.js';
export const ROLL = {                         // slot index in WHEELS_V2[k].slots (from roll.json)
  red:   [2, 9, 5, 1, 7],                     // slime, TIME STOP (legendary), giant hammer, cat, power blast
  nabil: [7, 2, 1, 5, 2],                     // VAMPIRE (rare), wind, bat, eagle, chair throw
};
// ---- wheel shot (seconds)
export const W = {
  splitIn: [5.25, 5.65], start: [5.7, 12.4, 21.9, 27.5, 33.2], release: 0.6,
  red: [3.25, 2.4, 2.32, 2.53, 3.05], nabil: [5.4, 8.3, 4.18, 4.25, 6.2],
  merge: 40.9, fight: 42.1, end: 43.4,
};
// ---- fight shot (seconds)
export const F = {
  bat1: 1.5, clock: 2.85, freeze: 3.5, bolt2: 5.0, cat2: 5.55, ham3: 6.45, resume: 7.7, dodge4: 8.15, eagle4: 8.9, dodge4b: 9.75, cat4: 10.2,
  montA: [10.75, 18.0], wind12: 18.2, eagle12: 18.5, bombUp: 18.9, bombThrow: 21.45, boom: 21.95, land: 22.95, bat13: 23.45, ham13: 23.95,
  chairUp: 24.3, chairThrow: 25.55, chair: 26.05, bolt14: 29.75, cat14: 30.0, montB: [30.2, 32.9], close: 33.0, windUp: 34.7, wind18: 36.15, diveUp: 37.2, ko: 38.75, koLand: 39.7,
  win: 40.5, sit: 41.8, outro: 45.9, comment: 46.1, you: 49.1, follow: 50.5, end: 53.4,
};
// attacks inside each round (times of every hit and dodge, in log order)
const T = {
  1: [F.bat1], 2: [F.bolt2, F.cat2], 3: [F.ham3], 4: [F.dodge4, F.eagle4, F.dodge4b, F.cat4],
  5: [11.05, 11.6], 6: [12.2, 12.55, 13.05, 13.45], 7: [14.1, 14.6], 8: [15.1, 15.3, 15.55, 15.8], 9: [16.15, 16.5], 10: [16.85, 17.05, 17.25, 17.45], 11: [17.7, 17.95],
  12: [F.wind12, F.eagle12, F.boom], 13: [F.bat13, F.ham13], 14: [F.chair, F.bolt14, F.cat14], 15: [30.45, 30.75], 16: [31.1, 31.3, 31.55, 31.75], 17: [32.15, 32.55], 18: [F.wind18, F.ko],
};
// round labels on screen (round number, start time)
export const ROUNDS = [[1, 0.2], [2, 4.3], [3, 5.95], [4, 7.75], [5, 10.7], [6, 11.9], [7, 13.75], [8, 14.85], [9, 15.95], [10, 16.7], [11, 17.58], [12, 18.05], [13, 23.1], [14, 24.2], [15, 30.25], [16, 30.95], [17, 31.95], [18, 34.6]];
export const MAXHP = { nabil: 196, red: 196 };
// EV: every attack [{ t, r, who, to, kind, el, dmg, crit, dodged }]; HP: every HP change [{ t, who, d, hp }], computed from the log
const KIND = { nabil: { weapon: 'bat', power: 'wind', pet: 'eagle', ult: 'chair' }, red: { weapon: 'hammer', power: 'bolt', pet: 'cat', ult: 'bomb' } };
// a dodge entry only names who dodged; the attack that missed follows from the round (checked against roll.txt)
const DODGED = { 4: ['bat', 'hammer'], 8: ['eagle'], 11: ['hammer'], 12: ['bomb'], 15: ['bat'] };
export const EV = [], HP = [];
{
  const hp = { ...MAXHP };
  LOG.forEach((round, i) => {
    const r = i + 1, times = [...T[r]], dod = [...(DODGED[r] || [])]; let last = 0;
    for (const [who, kind, a, b, left] of round) {
      const other = who === 'nabil' ? 'red' : 'nabil';
      if (KIND[who][kind] && a != null) { last = times.shift(); hp[other] = left; EV.push({ t: last, r, who, to: other, kind: KIND[who][kind], dmg: a, crit: !!b }); HP.push({ t: last, who: other, d: -a, hp: left, crit: !!b }); }
      else if (kind === 'dodge') { last = times.shift(); EV.push({ t: last, r, who: other, to: who, kind: dod.shift(), dodged: true }); }
      else if (kind === 'heal') { const v = Math.min(MAXHP[who], hp[who] + a), t = last + (b === 'regen' ? 0.22 : 0.1); if (v !== hp[who]) HP.push({ t, who, d: v - hp[who], hp: v, why: b }); hp[who] = v; }
    }
    if (times.length) throw new Error(`round ${r}: ${times.length} beats left over`);
  });
  HP.sort((x, y) => x.t - y.t);
}
const S = W.start;
export const CUES = {
  wheel_split: [
    { id: 'h0', t: 0.12, d: 3.14, text: 'นาบิ้ล คนดูของช่องนี้... ขอท้าสู้เรด!' }, { id: 'h1', t: 3.3, d: 2.17, text: 'สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!' },
    { id: 'r1a', t: S[0], d: 1.43, text: 'วงแรก, เผ่า!', noSub: true }, { id: 'r1b', t: S[0] + 1.45, d: 2.71, text: 'เรดได้... สไลม์!' }, { id: 'r1c', t: S[0] + 4.25, d: 2.02, text: 'ส่วนนาบิ้ล... แวมไพร์!' },
    { id: 'r2a', t: S[1], d: 1.45, text: 'วงสอง, พลัง!', noSub: true }, { id: 'r2b', t: S[1] + 1.5, d: 2.86, text: 'เรดได้... หยุดเวลา! ของตำนาน!' }, { id: 'r2d', t: S[1] + 4.4, d: 2.5, text: 'เดี๋ยวนะ... อันนี้โหดเกินไปแล้ว!' }, { id: 'r2c', t: S[1] + 6.95, d: 1.92, text: 'ส่วนนาบิ้ล... ลม?' },
    { id: 'r3a', t: S[2], d: 1.35, text: 'วงสาม, อาวุธ!', noSub: true }, { id: 'r3b', t: S[2] + 1.4, d: 1.67, text: 'เรดได้... ค้อนยักษ์!' }, { id: 'r3c', t: S[2] + 3.15, d: 1.96, text: 'ส่วนนาบิ้ล... ไม้เบสบอล!' },
    { id: 'r4a', t: S[3], d: 1.59, text: 'วงสี่, คู่หู!', noSub: true }, { id: 'r4b', t: S[3] + 1.6, d: 1.56, text: 'เรดได้... แมว?' }, { id: 'r4c', t: S[3] + 3.25, d: 2.0, text: 'ส่วนนาบิ้ล... นกอินทรี!' },
    { id: 'r5a', t: S[4], d: 2.11, text: 'วงสุดท้าย... ท่าไม้ตาย!', noSub: true }, { id: 'r5b', t: S[4] + 2.15, d: 1.83, text: 'เรดได้... ระเบิดพลัง!' }, { id: 'r5c', t: S[4] + 4.05, d: 2.82, text: 'ส่วนนาบิ้ล... ปาเก้าอี้?' },
    { id: 'r5e', t: W.fight, d: 0.64, text: 'สู้!', noSub: true },
  ],
  fight: [
    { id: 'g1', t: 0.22, d: 2.2, text: 'นาบิ้ลเปิดก่อน... หวดเต็ม ๆ!' }, { id: 'g2', t: 2.6, d: 1.57, text: 'แต่เรด... หยุดเวลา!' }, { id: 'g3', t: 4.4, d: 3.04, text: 'นาบิ้ลขยับไม่ได้... โดนฟรีสองรอบ!' }, { id: 'g4', t: 7.65, d: 2.44, text: 'เวลาเดินต่อ... นกอินทรีโฉบเลย!' },
    { id: 'g5', t: 10.7, d: 3.25, text: 'แวมไพร์ดูดเลือด... สไลม์ก็งอกเลือด!' }, { id: 'g6', t: 14.3, d: 2.78, text: 'สู้กันเป็นสิบรอบ... ยังไม่มีใครล้ม!' }, { id: 'g7', t: 18.4, d: 2.71, text: 'เรดใช้ท่าไม้ตาย... ระเบิดพลัง!' }, { id: 'g8', t: 21.3, d: 1.66, text: 'แต่นาบิ้ล... หลบได้!' },
    { id: 'g9', t: 24.15, d: 2.32, text: 'ถึงตานาบิ้ลบ้าง... ปาเก้าอี้!' }, { id: 'g10', t: 26.55, d: 3.38, text: 'เก้าอี้ธรรมดา... แต่เข้าเต็มหัว!' }, { id: 'g11', t: 32.45, d: 2.16, text: 'เลือดเรด... เหลือนิดเดียว!' }, { id: 'g12', t: 34.95, d: 2.2, text: 'ลมซัดเข้าไป... เหลือเลือดแค่หนึ่ง!' },
    { id: 'g13', t: 37.4, d: 2.16, text: 'แล้วนกอินทรี... ก็ปิดเกม!' }, { id: 'g14', t: F.win, d: 1.08, text: 'นาบิ้ลชนะ!', noSub: true }, { id: 'g15', t: 41.9, d: 3.82, text: 'มีพลังระดับตำนาน... แต่แพ้คนปาเก้าอี้!' },
    { id: 'e1', t: F.comment, d: 2.73, text: 'ตอนหน้าอยากให้โอมสุ่มได้อะไร คอมเมนต์มาเลย!', noSub: true }, { id: 'e2', t: F.you, d: 3.38, text: 'ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย เดี๋ยวผมทำให้!', noSub: true },
  ],
};
