// Narration cues for Spin Battle EP2 (สปาย vs เรด): the one place that says when each voice line plays.
// Used by the shots (subtitles) and by the audio mix (episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py).
// t = seconds from the start of that shot; d = length of the processed voice file (audio/vo_proc/<id>.wav).
export const CUES = {
  wheel_split: [
    { id: 'h1', t: 0.15, d: 2.24, text: 'คนดูชื่อสปาย... ท้าสู้เรด!' },
    { id: 'h2', t: 2.5, d: 2.17, text: 'สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!' },
    { id: 'r1a', t: 4.8, d: 1.43, text: 'วงแรก, เผ่า!' },
    { id: 'r1b', t: 6.35, d: 1.83, text: 'เรดได้... แวมไพร์!' },
    { id: 'r1c', t: 8.3, d: 1.99, text: 'ส่วนสปาย... มนุษย์หมาป่า!' },
    { id: 'r2a', t: 10.6, d: 1.45, text: 'วงสอง, พลัง!' },
    { id: 'r2b', t: 12.2, d: 1.14, text: 'เรดได้น้ำ!' },
    { id: 'r2c', t: 13.5, d: 1.85, text: 'ส่วนสปาย... สายฟ้า!' },
    { id: 'r2d', t: 15.5, d: 2.88, text: 'เดี๋ยวนะ... สายฟ้าช็อตน้ำนี่หว่า' },
    { id: 'r3a', t: 18.6, d: 1.35, text: 'วงสาม, อาวุธ!' },
    { id: 'r3b', t: 20.1, d: 1.58, text: 'เรดได้... โล่?' },
    { id: 'r3c', t: 21.8, d: 1.47, text: 'ส่วนสปาย... ดาบ!' },
    { id: 'r3d', t: 23.45, d: 1.74, text: 'โล่จะไปทำอะไรได้...' },
    { id: 'r4a', t: 25.4, d: 1.59, text: 'วงสี่, คู่หู!' },
    { id: 'r4b', t: 27.1, d: 1.43, text: 'เรดได้นกอินทรี!' },
    { id: 'r4c', t: 28.65, d: 1.88, text: 'ส่วนสปาย... หมาป่า!' },
    { id: 'r5a', t: 30.8, d: 2.19, text: 'วงสุดท้าย... ท่าไม้ตาย!' },
    { id: 'r5b', t: 33.1, d: 1.99, text: 'เรดได้... กระโดดทุบพื้น!' },
    { id: 'r5c', t: 35.25, d: 2.44, text: 'สปายยังไม่มีของแรร์... การันตี!' },
    { id: 'r5d', t: 38.25, d: 1.87, text: 'สปายได้... ระเบิดพลัง!' },
    { id: 'r5e', t: 41.0, d: 0.64, text: 'สู้!', noSub: true },            // the big "สู้!" title already shows it
  ],
  fight: [
    { id: 'f1', t: 0.25, d: 1.71, text: 'สปายพุ่งฟันก่อนเลย!' },
    { id: 'f2', t: 2.15, d: 2.28, text: 'เรดเอาโล่ฟาดกลับ... คริติคอล!' },
    { id: 'f3', t: 4.6, d: 2.58, text: 'สายฟ้าช็อตน้ำ... แพ้ทางเต็ม ๆ!' },
    { id: 'f4', t: 7.6, d: 3.15, text: 'แต่เรดเป็นแวมไพร์... ตีไป ดูดเลือดไป!' },
    { id: 'f5', t: 13.4, d: 1.65, text: 'สายฟ้า... คริติคอล!' },
    { id: 'f6', t: 15.9, d: 3.49, text: 'นกอินทรีชี้จุดอ่อน... เรดเลยคริติคอลรัว ๆ!' },
    { id: 'f7', t: 21.0, d: 2.25, text: 'เรดจนตรอก... ท่าไม้ตาย!' },
    { id: 'f8', t: 23.35, d: 1.1, text: 'กระโดดทุบพื้น!' },
    { id: 'f9', t: 25.4, d: 2.18, text: 'สปายสวนด้วย... ระเบิดพลัง!' },
    { id: 'f10', t: 29.8, d: 2.29, text: 'เลือดใกล้หมด... หมาป่าคลั่งแล้ว!' },
    { id: 'f11', t: 32.3, d: 2.2, text: 'แต่โล่ที่ดูไร้ค่า... กันไว้ได้!' },
    { id: 'f12', t: 38.9, d: 2.52, text: 'สปายเหลือเลือดแค่... เก้า!' },
    { id: 'f13', t: 41.6, d: 1.6, text: 'รวมพลังครั้งสุดท้าย...' },
    { id: 'f14', t: 43.45, d: 1.2, text: 'สายฟ้าช็อตน้ำ!' },
    { id: 'f15', t: 46.4, d: 1.04, text: 'สปายชนะ!', noSub: true },          // "สปายชนะ!" title already shows it
    { id: 'e1', t: 48.9, d: 2.73, text: 'ตอนหน้าอยากให้โอมสุ่มได้อะไร คอมเมนต์มาเลย!', noSub: true },  // on-screen CTA says it
    { id: 'e2', t: 51.9, d: 3.38, text: 'ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย เดี๋ยวผมทำให้!', noSub: true },
  ],
};
// Subtitle timing: a subtitle leaves the screen before the next line's one appears (they would overlap otherwise).
export const subCues = (shot) => CUES[shot].map((c, i, a) => ({ ...c, d: a[i + 1] ? Math.min(c.d, a[i + 1].t - c.t - 0.33) : c.d }));
