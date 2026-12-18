// Narration cues for "Huss" (episodes/2026-12-18_huss). One table for shots (captions) and the audio mix.
// Voice: episodes/2026-12-18_huss/audio/vo_proc/<id>.wav (ElevenLabs Ohm voice, trimmed, sped up x1.12).
// t = seconds from the start of that shot; d = length of the processed voice file.
// caps = centre captions (createCaptions) for that line: [start offset in the line, length, text with *key word*].
export const CUES = {
  shot01: [
    { id: 'h1', t: 0.15, d: 3.39, text: 'ในเมืองนี้... ทุกคนเกิดมา จะมีพลังวิเศษตั้งแต่เกิด',
      caps: [[0, 0.9, 'ในเมือง*นี้*'], [0.95, 1.0, 'ทุกคน*เกิดมา*'], [1.95, 0.8, 'มี*พลังวิเศษ*'], [2.75, 0.95, 'ตั้งแต่*เกิด*']] },
  ],
  shot02: [{ id: 'p1', t: 0.15, d: 1.32, text: 'บางคนได้ไฟ', caps: [[0, 1.6, 'บางคนได้*ไฟ*']] }],
  shot03: [{ id: 'p2', t: 0.15, d: 1.14, text: 'บางคนได้น้ำ', caps: [[0, 1.5, 'บางคนได้*น้ำ*']] }],
  shot04: [{ id: 'p3', t: 0.15, d: 1.54, text: 'บางคนได้บินได้', caps: [[0, 1.8, 'บางคนได้*บินได้*']] }],
  // 'ฮัส' starts at 2.07 s into r1
  shot05: [{ id: 'r1', t: 0.15, d: 2.61, text: 'แต่ผม... ได้ ฮัส', caps: [[0, 1.15, 'แต่*ผม*...'], [1.15, 0.9, 'ได้...'], [2.05, 1.1, '*HUSS*']] }],
  // 'ฮัส' at 0.86 s into r2
  shot06: [{ id: 'r2', t: 0.1, d: 3.56, text: 'เวลาผม ฮัส ใส่ใคร คนนั้นจะขำไม่หยุด', caps: [[0, 1.15, 'เวลาผม *HUSS*'], [1.15, 0.95, 'ใส่*ใคร*'], [2.1, 1.75, 'คนนั้นจะ*ขำไม่หยุด*']] }],
  // 'ฮัส' at 0.79, 1.14, 2.36 s into e1; then the Huss barrage (x1 repeated) in the mix
  shot07: [{ id: 'e1', t: 0.1, d: 3.65, text: 'ผมเลย ฮัส ฮัส แล้วก็ ฮัส ใส่ทุกคน!', caps: [[0, 0.75, 'ผม*เลย*'], [1.95, 0.6, 'แล้วก็...'], [2.65, 1.2, 'ใส่*ทุกคน!*']] }],
};
// flatten one shot's cues into caption cues { t, d, text }
export const capsOf = (shot) => CUES[shot].flatMap((c) => c.caps.map(([o, d, text]) => ({ t: c.t + o, d, text })));
