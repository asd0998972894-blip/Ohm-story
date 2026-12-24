// Narration cue table for "the last Christmas gift" (seconds on the final timeline).
// t = when the line starts, d = its length after ohm_vo_prep.py, r = when the reveal word lands (seconds after t).
// The picture is timed from this table, audio/build_audio.py places every line from it, and ohm_subs.py times the subtitles from it.
export const DURATION = 92.4;

// scene start times: s1 crash, s2 the silent bell, s3 snowstorm, s4 flight, s5 the last house, s6 Santa was faking
export const SCENES = { s1: 0, s2: 4.2, s3: 21.9, s4: 44.4, s5: 56.4, s6: 79.4, end: DURATION };

export const CUES = [
  // 1 hook
  { id: 'h1', t: 0.25, d: 2.71, r: 1.14, text: 'คืนคริสต์มาส... ซานต้าตกลงมาตรงหน้าโอม!' },
  // 2 beside the sleigh
  { id: 'a1', t: 4.45, d: 2.90, r: 1.91, text: 'ซานต้าเจ็บขา... ไปต่อไม่ไหว' },
  { id: 'a2', t: 7.60, d: 2.39, r: 1.33, text: 'แต่ของขวัญ... ยังเหลืออีกหนึ่งชิ้น' },
  { id: 'a3', t: 10.20, d: 2.40, r: 1.35, text: 'ต้องส่งให้ถึง... ก่อนพระอาทิตย์ขึ้น!' },
  { id: 'a4', t: 12.90, d: 3.27, r: 1.86, text: 'ซานต้าให้กระดิ่งมา... แล้วบอกว่ามันจะช่วย' },
  { id: 'a5', t: 16.75, d: 1.71, r: 1.03, text: 'แต่พอเขย่า... ไม่มีเสียง?' },
  { id: 'a6', t: 19.35, d: 1.87, r: 0.70, text: 'ของเสียชัด ๆ เลยนี่หว่า' },
  // 3 the snowstorm
  { id: 'b1', t: 22.20, d: 3.07, r: 1.70, text: 'โอมออกเดิน... แล้วพายุหิมะก็มา' },
  { id: 'b2', t: 25.60, d: 2.84, r: 1.83, text: 'มองไม่เห็นทาง... เวลาก็ใกล้หมด' },
  { id: 'b3', t: 28.85, d: 2.27, r: 0.97, text: 'เดี๋ยวนะ... มีอะไรขยับอยู่ในหิมะ' },
  { id: 'b4', t: 31.45, d: 2.68, r: 1.48, text: 'ลูกกวางตัวหนึ่ง... กำลังจะแข็งตาย' },
  { id: 'b5', t: 34.55, d: 2.60, r: 1.38, text: 'ถ้าหยุดช่วย... ก็ส่งของไม่ทันนะ' },
  { id: 'b6', t: 37.65, d: 1.75, r: 0.98, text: 'แต่โอม... เลือกช่วย' },
  { id: 'b7', t: 41.05, d: 1.98, r: 1.09, text: 'แล้วกระดิ่ง... ก็ดังขึ้นมาเอง!' },
  // 4 the flight
  { id: 'c1', t: 44.65, d: 3.05, r: 1.45, text: 'กระดิ่งไม่ได้เสีย... มันดังเมื่อมีคนทำดี!' },
  { id: 'c2', t: 48.05, d: 2.12, r: 1.35, text: 'แล้วลูกกวางตัวนี้... ก็บินได้!' },
  { id: 'c3', t: 50.60, d: 0.70, r: 0.00, text: 'ไปเลย!' },
  // 5 the last house
  { id: 'd1', t: 56.75, d: 2.34, r: 1.47, text: 'แล้วก็ถึง... บ้านหลังสุดท้าย' },
  { id: 'd2', t: 59.45, d: 2.26, r: 0.98, text: 'เดี๋ยวนะ... นี่มันบ้านโอมนี่หว่า' },
  { id: 'd3', t: 62.15, d: 2.24, r: 1.54, text: 'บนกล่องเขียนว่า... ถึงโอม' },
  { id: 'd4', t: 64.95, d: 2.91, r: 1.62, text: 'ข้างในมีแค่... จดหมายเก่าใบเดียว' },
  { id: 'd5', t: 68.25, d: 3.00, r: 1.55, text: 'จดหมายที่โอม... เขียนถึงซานต้าตอนเด็ก' },
  { id: 'd6', t: 71.75, d: 2.66, r: 1.90, text: 'ปีนี้ผมขอแค่... เพื่อนสักคน' },
  { id: 'd7', t: 75.05, d: 2.41, r: 1.46, text: 'แล้วเพื่อนคนนั้น... ก็อยู่ตรงนี้แล้ว' },
  // 6 Santa was faking
  { id: 'e1', t: 79.70, d: 3.27, r: 2.10, text: 'ส่วนซานต้า... ขาไม่ได้เจ็บสักหน่อย!' },
  { id: 'e2', t: 85.00, d: 1.39, r: 0.00, text: 'สุขสันต์วันคริสต์มาส!' },
  { id: 'e3', t: 86.80, d: 2.64, r: 1.92, text: 'ถ้าขอซานต้าได้หนึ่งอย่าง... จะขออะไร?' },
  { id: 'e4', t: 89.70, d: 1.02, r: 0.00, text: 'คอมเมนต์มาเลย!' },
];
const byId = Object.fromEntries(CUES.map((c) => [c.id, c]));
export const at = (id) => byId[id].t;
export const hit = (id) => byId[id].t + (byId[id].r ?? 0);
