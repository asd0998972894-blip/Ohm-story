// Narration cue table for "countdown time stop" (seconds on the final timeline).
// t = when the line starts, d = its length after ohm_vo_prep.py, r = when the reveal word lands (seconds after t).
// The picture is timed from this table, and audio/build_audio.py places every line from it.
export const DURATION = 128.6;

// The New Year wishes (scene file s7w.js) were added at 97.2 s and are 8.0 s long = 4 bars of the party music.
// Everything after them runs WISH.len later than the clock inside its own scene file: shots d and e of s7.js, and all of s8.js.
export const WISH = { at: 97.2, len: 8.0 };

// scene start times (s1 = hook ... s8 = epilogue)
export const SCENES = { s1: 0, s2: 4.1, s3: 21.6, s4: 41.8, s5: 57.4, s6: 66.8, s7: 91.2, wish: 97.2, s7b: 105.2, s8: 109.9, end: DURATION };

export const CUES = [
  // 1 hook
  { id: 'h1', t: 0.35, d: 2.95, r: 1.25, text: 'ทั้งเมืองหยุดนิ่ง... เหลือโอมคนเดียวที่ขยับได้!' },
  // 2 the stranger and the watch
  { id: 'a1', t: 4.3, d: 1.71, text: 'ย้อนไปสิบนาทีก่อนหน้านั้น...' },
  { id: 'a2', t: 6.25, d: 2.49, r: 1.22, text: 'คืนเคานต์ดาวน์ คนมารอกันทั้งเมือง' },
  { id: 'a3', t: 9.15, d: 3.10, r: 1.84, text: 'แล้วลุงแปลกหน้าคนหนึ่ง... ก็เดินเข้ามาหาโอม' },
  { id: 'a4', t: 12.6, d: 2.21, text: 'ลุงใส่นาฬิกาให้ แล้วบอกว่า...' },
  { id: 'a5', t: 15.05, d: 1.49, r: 0.90, text: 'ห้ามถอด... เด็ดขาด!' },
  { id: 'a6', t: 17.15, d: 1.81, r: 1.19, text: 'แต่เข็มมันเดิน... ถอยหลัง?' },
  { id: 'a7', t: 19.35, d: 1.89, text: 'ของเสียชัด ๆ เลยนี่หว่า' },
  // 3 countdown, then time stops
  { id: 'b1', t: 21.9, d: 2.19, r: 1.15, text: 'แล้วก็ถึงเวลา... นับถอยหลัง!' },
  { id: 'b2', t: 24.6, d: 1.90, r: 0.71, text: 'สาม! สอง! หนึ่ง!' },
  { id: 'b3', t: 28.4, d: 1.90, r: 0.99, text: 'เดี๋ยวนะ... ทำไมเงียบจัง' },
  { id: 'b4', t: 30.65, d: 1.84, r: 0.78, text: 'พลุ... ค้างอยู่กลางฟ้า' },
  { id: 'b5', t: 32.8, d: 1.96, r: 1.09, text: 'คนทั้งเมือง... แข็งเป็นหุ่น!' },
  { id: 'b6', t: 35.15, d: 3.07, r: 1.69, text: 'ไอติมที่กำลังหล่น... ก็ลอยค้างอยู่อย่างนั้น' },
  { id: 'b7', t: 38.55, d: 2.36, r: 1.25, text: 'โอมเลย... ขอชิมซะหน่อย' },
  // 4 the Time Eater
  { id: 'c1', t: 42.6, d: 2.15, r: 0.88, text: 'แต่แล้ว... มีอะไรบางอย่างขยับ' },
  { id: 'c2', t: 45.2, d: 2.25, r: 1.07, text: 'มันคือ... ปีศาจกินเวลา!' },
  { id: 'c3', t: 48.0, d: 2.36, r: 1.34, text: 'มันดูดเวลา... ออกจากตัวทุกคน' },
  { id: 'c4', t: 50.75, d: 2.88, r: 1.71, text: 'ใครโดนดูดจนหมด... จะไม่ตื่นอีกเลย' },
  { id: 'c5', t: 54.1, d: 2.21, r: 1.22, text: 'แล้วมัน... ก็หันมาทางโอม' },
  { id: 'c6', t: 56.65, d: 0.66, text: 'วิ่ง!' },
  // 5 the chase
  { id: 'd1', t: 58.0, d: 2.69, r: 1.41, text: 'โอมวิ่งหนีสุดชีวิต... ขึ้นไปบนหอนาฬิกา!' },
  { id: 'd2', t: 62.7, d: 3.66, r: 2.08, text: 'ถ้าเข็มนาฬิกาไม่เดินต่อ... ปีใหม่จะไม่มีวันมาถึง!' },
  // 6 the gear room
  { id: 'e1', t: 67.45, d: 2.29, r: 1.05, text: 'แต่ฟันเฟือง... หายไปหนึ่งชิ้น!' },
  { id: 'e2', t: 70.05, d: 2.43, r: 0.97, text: 'ช่องนั้น... เท่านาฬิกาโอมเป๊ะเลย!' },
  { id: 'e3', t: 72.85, d: 2.77, r: 1.31, text: 'แต่ถ้าถอด... โอมก็จะแข็งไปด้วยนี่หว่า' },
  { id: 'e4', t: 76.35, d: 2.21, r: 1.25, text: 'ปีศาจพุ่งเข้ามา... ไม่มีเวลาแล้ว!' },
  { id: 'e5', t: 78.9, d: 1.55, r: 0.82, text: 'งั้นก็... ไม่ต้องถอด!' },
  { id: 'e6', t: 82.0, d: 3.01, r: 2.02, text: 'นาฬิกาที่เดินถอยหลัง... มันไม่ได้เสีย' },
  { id: 'e7', t: 85.3, d: 1.75, r: 0.75, text: 'แต่มัน... ย้อนเวลาได้!' },
  { id: 'e8', t: 88.2, d: 1.97, r: 1.19, text: 'ปีศาจโดนดูดกลับ... เต็ม ๆ!' },
  // 7 happy new year
  { id: 'f1', t: 91.8, d: 1.95, r: 1.06, text: 'แล้วเวลา... ก็เดินต่อ!' },
  { id: 'f2', t: 94.4, d: 1.49, text: 'สวัสดีปีใหม่!' },
  // New Year wishes to the viewer
  { id: 'w1', t: 96.35, d: 2.80, text: 'ปีใหม่นี้... ขอให้ทุกคนสุขภาพแข็งแรง!' },
  { id: 'w2', t: 99.30, d: 2.13, text: 'เงินทองไหลมา... ไม่มีหยุด!' },
  { id: 'w3', t: 101.65, d: 3.08, text: 'ส่วนเวลาดี ๆ... ขอให้หยุดอยู่กับเรานาน ๆ!' },
  { id: 'f3', t: 105.3, d: 3.91, r: 2.12, text: 'ส่วนน้องคนนั้น... ไอติมหายไปครึ่งลูก' },
  // 8 who was the old man
  { id: 'g1', t: 110.4, d: 3.08, r: 2.03, text: 'โอมรีบกลับไปหาลุง... แต่ลุงหายไปแล้ว' },
  { id: 'g2', t: 113.95, d: 2.54, r: 1.30, text: 'เหลือไว้แค่... สร้อยเก่า ๆ เส้นหนึ่ง' },
  { id: 'g3', t: 116.95, d: 2.30, r: 0.96, text: 'เดี๋ยวนะ... นี่มันสร้อยของโอมนี่หว่า' },
  { id: 'g4', t: 119.7, d: 2.18, r: 1.04, text: 'ลุงคนนั้น... คือโอมในอนาคต!' },
  { id: 'g5', t: 123.4, d: 2.52, r: 1.47, text: 'ถ้าหยุดเวลาได้... จะทำอะไรเป็นอย่างแรก?' },
  { id: 'g6', t: 126.15, d: 1.03, text: 'คอมเมนต์มาเลย!' },
];
const byId = Object.fromEntries(CUES.map((c) => [c.id, c]));
// at('b2') = when a line starts; hit('b2') = when its reveal word lands
export const at = (id) => byId[id].t;
export const hit = (id) => byId[id].t + (byId[id].r ?? 0);
