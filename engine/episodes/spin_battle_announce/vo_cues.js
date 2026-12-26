// Spin Battle announcement: one timeline for picture, subtitles and mix. t = seconds on the finished clip.
export const SCENES = [0, 3.3, 9.15, 16.2, 24.3, 29.6];          // scene k runs SCENES[k] .. SCENES[k+1]
export const VO = [
  { id: 'a1', t: 0.15 }, { id: 'a2', t: 3.4 }, { id: 'a3', t: 9.3 },
  { id: 'a4', t: 16.4 }, { id: 'a5', t: 20.7 }, { id: 'a6', t: 24.5 },
];
// knock-outs of the four rounds: 16 -> 8 -> 4 -> 2 -> 1 (picture, counter and SFX)
export const KO = [11.95, 12.38, 12.78, 13.15];
// beats that land on spoken words
export const B = {
  ten1: 1.95, signDrop: 6.15, signLand: 6.6, fix: 7.45,
  ten: 10.24, spin: 10.78, fight: 11.25, rounds: 12.06, one: 13.15, champ: 13.68,
  open: 17.6, tap: 19.72, tuesday: 20.75, post: 21.7, sign: 22.7,
  only: 24.55, who: 25.98, meet: 27.28,
};
export const SUBS = [
  { t: 0.15, d: 1.55, text: 'สปินแบทเทิลกลับมาใหม่' }, { t: 1.6, d: 1.55, text: 'รับแค่สิบหกคนต่อสัปดาห์!' },
  { t: 3.4, d: 1.25, text: 'คนสมัครเยอะมาก' }, { t: 4.75, d: 1.25, text: 'ขอบคุณทุกคนนะครับ' }, { t: 6.1, d: 1.25, text: 'ตอนนี้ขอปิดรับก่อน' }, { t: 7.45, d: 1.55, text: 'ไปปรับวงล้อกับระบบแข่งใหม่' },
  { t: 9.3, d: 0.95, text: 'กติกาใหม่' }, { t: 10.24, d: 1.75, text: 'สิบหกคนสุ่มวงล้อมาสู้กัน' }, { t: 12.06, d: 1.5, text: 'แข่งเป็นรอบ ๆ จนเหลือคนเดียว' }, { t: 13.65, d: 1.3, text: 'เป็นแชมป์ประจำสัปดาห์!' },
  { t: 16.4, d: 0.95, text: 'อยากลงแข่ง' }, { t: 17.45, d: 1.1, text: 'กดเข้ามาหน้าช่อง' }, { t: 18.65, d: 1.6, text: 'แล้วกดตรงคำว่า "โพสต์"' },
  { t: 20.7, d: 0.9, text: 'วันอังคารนี้' }, { t: 21.68, d: 0.95, text: 'ผมโพสต์เมื่อไหร่' }, { t: 22.68, d: 1.25, text: 'มาคอมเมนต์ลงชื่อได้เลย!' },
  { t: 24.5, d: 1.3, text: 'สิบหกคนเท่านั้น' }, { t: 25.98, d: 1.15, text: 'ใครจะได้เป็นแชมป์?' }, { t: 27.28, d: 1.2, text: 'เจอกันในสนามรบ!' },
];
