// Narration cues for "Huss" (episodes/2026-12-18_huss). One table for shots (captions) and the audio mix.
// Voice: episodes/2026-12-18_huss/audio/vo_proc/<id>.wav (ElevenLabs Ohm voice, trimmed, sped up x1.12).
// t = seconds from the start of that shot; d = length of the processed voice file.
// caps = centre captions (createCaptions) for that line: [start offset in the line, length, text with *key word*].
export const CUES = {
  shot01: [
    { id: 'h1', t: 0.15, d: 3.39, text: 'ในเมืองนี้... ทุกคนเกิดมา จะมีพลังวิเศษตั้งแต่เกิด',
      caps: [[0, 0.9, 'ในเมือง*นี้*'], [0.95, 1.0, 'ทุกคน*เกิดมา*'], [1.95, 0.8, 'มี*พลังวิเศษ*'], [2.75, 0.95, 'ตั้งแต่*เกิด*']] },
  ],
  // later shots (timings set when each scene is built): p1 1.32 · p2 1.14 · p3 1.54 · r1 2.61 · r2 3.56 · e1 3.65 · x1 0.59 (Huss sound)
};
// flatten one shot's cues into caption cues { t, d, text }
export const capsOf = (shot) => CUES[shot].flatMap((c) => c.caps.map(([o, d, text]) => ({ t: c.t + o, d, text })));
