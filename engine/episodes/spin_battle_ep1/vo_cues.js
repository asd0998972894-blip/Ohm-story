// Narration cues for Spin Battle EP1: the one place that says when each voice line plays.
// Used by the shots (subtitles) and by the audio mix (episodes/.../audio/build_mix.py reads vo_cues.json).
// Voice files: episodes/2026-12-17_spin_battle_ep1/audio/vo_proc/<id>.wav (ElevenLabs, trimmed, sped up x1.12).
// t = seconds from the start of that shot; d = length of the processed voice file.
export const CUES = {
  wheel_split: [
    { id: 'h1', t: 0.4, d: 2.17, text: 'สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!' },
    { id: 'r1a', t: 3.05, d: 1.43, text: 'วงแรก, เผ่า!' },
    { id: 'r1b', t: 5.0, d: 1.18, text: 'เรดได้หุ่นยนต์!' },
    { id: 'r1c', t: 6.3, d: 1.71, text: 'ส่วนโอม... มังกร!!' },
    { id: 'r2a', t: 8.35, d: 1.45, text: 'วงสอง, พลัง!' },
    { id: 'r2b', t: 10.3, d: 2.1, text: 'เรดได้น้ำ, โอมได้ไฟ!' },
    { id: 'r2c', t: 12.5, d: 2.55, text: 'เดี๋ยวนะ... น้ำชนะไฟนี่หว่า' },
    { id: 'r3a', t: 15.25, d: 1.35, text: 'วงสาม, อาวุธ!' },
    { id: 'r3b', t: 17.2, d: 1.39, text: 'เรดได้ค้อนยักษ์!' },
    { id: 'r3c', t: 18.65, d: 1.86, text: 'ส่วนโอมได้... กล้วย?' },
    { id: 'r4a', t: 20.85, d: 1.59, text: 'วงสี่, คู่หู!' },
    { id: 'r4b', t: 22.8, d: 1.42, text: 'เรดได้หมาป่า!' },
    { id: 'r4c', t: 24.3, d: 1.59, text: 'โอมได้... ฟีนิกซ์!' },
    { id: 'r5a', t: 26.25, d: 2.02, text: 'วงสุดท้าย... ดวง!' },
    { id: 'r5b', t: 28.6, d: 1.3, text: 'เรดตัวใหญ่ขึ้น!' },
    { id: 'r5c', t: 30.0, d: 2.29, text: 'แต่โอมได้... สลับพลังกับศัตรู!' },
    { id: 'r5d', t: 32.5, d: 3.11, text: 'ตอนนี้โอมมีน้ำ ส่วนหุ่นยนต์เรดได้ไฟ' },
    { id: 'r5e', t: 35.65, d: 0.64, text: 'สู้!', noSub: true },          // the big "สู้!" title already shows it
  ],
  fight: [
    { id: 'f1', t: 0.3, d: 1.9, text: 'เรดพุ่งเข้ามาพร้อมค้อนยักษ์!' },
    { id: 'f2', t: 2.25, d: 1.74, text: 'โอมกางปีก... หลบ!' },
    { id: 'f3', t: 6.6, d: 1.48, text: 'ฟีนิกซ์ปะทะหมาป่า!' },
    { id: 'f4', t: 9.0, d: 2.54, text: 'เรดยิงไฟใส่... แต่โอมมีน้ำ!' },
    { id: 'f5', t: 13.6, d: 1.89, text: 'แล้วกล้วยที่ดูไร้ค่า...' },
    { id: 'f6', t: 16.7, d: 2.17, text: 'เรดเหยียบเปลือกกล้วย!' },
    { id: 'f7', t: 18.9, d: 1.46, text: 'โอมยิงน้ำใส่เต็มๆ!' },
    { id: 'f8', t: 20.4, d: 1.97, text: 'หุ่นยนต์โดนน้ำ... ไฟช็อต!' },
    { id: 'f9', t: 24.9, d: 0.82, text: 'โอมชนะ!', noSub: true },          // "โอมชนะ!" title already shows it
    { id: 'e1', t: 27.2, d: 2.73, text: 'ตอนหน้าอยากให้โอมสุ่มได้อะไร คอมเมนต์มาเลย!', noSub: true },  // on-screen CTA says it
    { id: 'e2', t: 30.1, d: 3.38, text: 'ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย เดี๋ยวผมทำให้!', noSub: true },
  ],
};
