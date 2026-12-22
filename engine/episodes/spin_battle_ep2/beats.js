// Spin Battle EP2 (Nabil vs Red): every beat time in one place. Read by wheel_split.js, fight.js and audio/build_audio.py.
// Results come from episodes/2026-12-17_spin_battle_ep2/roll.json (seed 4587db88cf2fd7d8c42582271b783ea9). Do not change them.
export const ROLL = {                         // slot index in WHEELS_V2[k].slots
  red:   [6, 0, 0, 0, 8],                     // elf, fire, banana, chicken, METEOR (pity)
  nabil: [1, 0, 1, 3, 7],                     // goblin, fire, bat, frog, POWER BLAST (pity)
};
// ---- wheel shot (seconds)
export const W = {
  splitIn: [5.25, 5.65], start: [5.7, 11.1, 19.1, 24.4, 30.6], release: [0.6, 0.6, 0.6, 0.6, 2.75],
  red: [2.53, 2.45, 2.5, 3.63, 4.8], nabil: [4.3, 4.28, 4.03, 5.33, 6.8],
  pity: 2.15, merge: 38.75, fight: 40.0, end: 41.3,
};
// ---- fight shot (seconds)
export const F = {
  ban1: 1.45, bat1: 3.4, fireN1: [4.75, 5.1, 5.5], tongue1: 6.1, fireR1: [7.4, 8.5, 8.95], peck1: [10.1, 11.7],
  bat2: 12.2, ban2: 12.85, fireN2: [13.1, 13.3, 13.55], tongue2: 13.8, fireR2: [13.95, 14.12, 14.35], peck2: [14.4, 14.85],
  dodge: 16.35, ban3: 17.0, toss1: 17.7, land1: 18.4, slip1: 20.4, fall1: 21.6, fireR3: [22.1, 22.75, 23.1], peck3: [23.6, 24.3],
  charge: 27.1, boom: 28.6, redLand: 30.7, ban4: 32.9, toss2: 33.1, land2: 33.6, slip2: 34.3, fall2: 35.25,
  fireR4: [35.7, 36.8, 37.2], ko: 37.2, koLand: 38.4, win: 39.0, look: 40.6, bonk: 43.05, sit: 43.6, outro: 46.6, comment: 46.9, you: 49.9, follow: 51.3, end: 54.4,
};
// HP after every hit, straight from the battle log: [time, who was hit, damage, HP left]
export const MAXHP = { nabil: 145, red: 162 };
export const HITS = [
  [F.ban1, 'nabil', 9, 136], [F.bat1, 'red', 12, 150],
  [F.fireN1[2], 'red', 14, 136], [F.tongue1 + 0.15, 'red', 4, 132], [F.fireR1[2], 'nabil', 24, 112], [10.9, 'nabil', 8, 104],
  [F.bat2, 'red', 11, 121], [F.ban2, 'nabil', 9, 95],
  [F.fireN2[2], 'red', 14, 107], [F.tongue2 + 0.1, 'red', 5, 102], [F.fireR2[2], 'nabil', 23, 72], [14.6, 'nabil', 8, 64],
  [F.ban3, 'nabil', 8, 56], [F.fireR3[2], 'nabil', 24, 32], [23.95, 'nabil', 7, 25],
  [F.boom + 0.12, 'red', 36, 66], [F.ban4, 'nabil', 6, 19], [F.ko, 'nabil', 25, 0],
];
const S = W.start;
export const CUES = {
  wheel_split: [
    { id: 'h0', t: 0.12, d: 3.14, text: 'นาบิ้ล คนดูของช่องนี้... ขอท้าสู้เรด!' },
    { id: 'h1', t: 3.3, d: 2.17, text: 'สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!' },
    { id: 'r1a', t: S[0], d: 1.43, text: 'วงแรก, เผ่า!', noSub: true }, { id: 'r1b', t: S[0] + 1.5, d: 1.6, text: 'เรดได้... เอลฟ์!' }, { id: 'r1c', t: S[0] + 3.2, d: 1.72, text: 'ส่วนนาบิ้ล... ก็อบลิน?' },
    { id: 'r2a', t: S[1], d: 1.45, text: 'วงสอง, พลัง!', noSub: true }, { id: 'r2b', t: S[1] + 1.5, d: 1.54, text: 'เรดได้... ไฟ!' }, { id: 'r2c', t: S[1] + 3.1, d: 1.91, text: 'ส่วนนาบิ้ล... ก็ไฟ!' }, { id: 'r2d', t: S[1] + 5.1, d: 2.78, text: 'เดี๋ยวนะ... เอลฟ์ใช้ไฟแรงกว่านี่หว่า' },
    { id: 'r3a', t: S[2], d: 1.35, text: 'วงสาม, อาวุธ!', noSub: true }, { id: 'r3b', t: S[2] + 1.4, d: 1.48, text: 'เรดได้... กล้วย?' }, { id: 'r3c', t: S[2] + 3.0, d: 1.96, text: 'ส่วนนาบิ้ล... ไม้เบสบอล!' },
    { id: 'r4a', t: S[3], d: 1.59, text: 'วงสี่, คู่หู!', noSub: true }, { id: 'r4b', t: S[3] + 1.6, d: 2.53, text: 'เรดได้... ไก่!' }, { id: 'r4c', t: S[3] + 4.2, d: 1.57, text: 'ส่วนนาบิ้ล... กบ?' },
    { id: 'r5a', t: S[4], d: 2.11, text: 'วงสุดท้าย... ท่าไม้ตาย!', noSub: true }, { id: 'r5p', t: S[4] + 2.15, d: 1.59, text: 'การันตีของแรร์ทั้งคู่!', noSub: true }, { id: 'r5b', t: S[4] + 3.8, d: 1.84, text: 'เรดได้... อุกกาบาต!' }, { id: 'r5c', t: S[4] + 5.7, d: 2.07, text: 'ส่วนนาบิ้ล... ระเบิดพลัง!' },
    { id: 'r5e', t: W.fight, d: 0.64, text: 'สู้!', noSub: true },
  ],
  fight: [
    { id: 'f1', t: 0.3, d: 1.81, text: 'เรดเปิดก่อน... ด้วยกล้วย!' }, { id: 'f2', t: 2.3, d: 1.87, text: 'นาบิ้ลหวดกลับ... เต็ม ๆ!' }, { id: 'f3', t: 4.5, d: 2.62, text: 'นาบิ้ลปล่อยไฟ... กบตวัดลิ้นซ้ำ!' },
    { id: 'f4', t: 7.3, d: 2.32, text: 'แต่ไฟของเอลฟ์... แรงกว่า!' }, { id: 'f5', t: 9.8, d: 1.9, text: 'ไก่ก็จิกไม่หยุด!' }, { id: 'f6', t: 14.9, d: 2.0, text: 'นาบิ้ลหวดอีกที... เรดหลบ!' },
    { id: 'f7', t: 17.1, d: 1.89, text: 'แล้วกล้วยที่ดูไร้ค่า...' }, { id: 'f8', t: 19.1, d: 2.26, text: 'นาบิ้ลเหยียบเปลือกกล้วย!' }, { id: 'f9', t: 22.0, d: 2.11, text: 'ลุกไม่ทัน... โดนไฟเต็ม ๆ!' },
    { id: 'f10', t: 24.5, d: 2.42, text: 'เลือดนาบิ้ล... เหลือนิดเดียว' }, { id: 'f11', t: 27.1, d: 2.03, text: 'ท่าไม้ตาย... ระเบิดพลัง!', noSub: true }, { id: 'f12', t: 29.9, d: 1.81, text: 'เรดกระเด็น... แต่ยังไม่ล้ม!' },
    { id: 'f13', t: 32.0, d: 3.32, text: 'แล้วนาบิ้ลก็... ลื่นกล้วยอีกรอบ!' }, { id: 'f14', t: 35.65, d: 2.02, text: 'ไฟลูกสุดท้าย... ตูม!' }, { id: 'f15', t: F.win, d: 0.94, text: 'เรดชนะ!', noSub: true },
    { id: 'f16', t: 40.6, d: 2.79, text: 'อุกกาบาตยังไม่ทันได้ใช้เลย!' }, { id: 'f17', t: 43.7, d: 2.72, text: 'นาบิ้ลสู้สุดใจ... แต่แพ้กล้วย!' },
    { id: 'e1', t: F.comment, d: 2.73, text: 'ตอนหน้าอยากให้โอมสุ่มได้อะไร คอมเมนต์มาเลย!', noSub: true }, { id: 'e2', t: F.you, d: 3.38, text: 'ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย เดี๋ยวผมทำให้!', noSub: true },
  ],
};
