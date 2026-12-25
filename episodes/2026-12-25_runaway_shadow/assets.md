# วันที่เงาของโอมหนีไป: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 9 ช่วง | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้) เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 ใช้ประมาณ 1,683 เครดิต (อัด 2 รอบ รอบสองลื่นกว่า) | ✅ ตามแผนที่เสียเงินของ ElevenLabs |
| เสียงบรรยายที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | สร้างจากไฟล์ข้างบนด้วย `ohm_vo_prep.py` แล้วตามด้วย `audio/tighten.py` | ✅ เหมือนต้นฉบับ |
| เพลงทั้งเรื่อง (เปลี่ยนอารมณ์ตามฉาก) | `audio/music.wav` (สร้างใหม่ได้) | **แต่งและสังเคราะห์เองด้วยโค้ด** `audio/build_audio.py` ใช้เครื่องดนตรีจาก `extra_synth.py`, `story_synth.py` ของตอนก่อน และ `ohm_synth.py` ของช่อง (numpy ล้วน ไม่มี sample ไม่มีโมเดล AI) | ✅ เป็นของช่องเอง |
| เสียงเอฟเฟกต์ทั้งหมด (เงาไหล โคมเปิดปิด เสียงดูด โคมแตก ฝูงเงา ไฟดับ มือยักษ์ ฯลฯ) | `audio/sfx_bed.wav` (สร้างใหม่ได้) | สังเคราะห์เองด้วยโค้ด (เหมือนข้างบน) | ✅ เป็นของช่องเอง |
| ภาพทั้งหมด: โอม เงา ลุงขายโคมไฟ น้อง ตำรวจ แมว ชาวเมือง ถนน ตรอก โคมไฟ โลก และภาพปก | `engine/episodes/runaway_shadow/` และ `engine/lib/` | สร้างเองด้วยโค้ด three.js (ใบอนุญาต MIT) ไม่ใช้ภาพหรือโมเดลจากที่อื่น | ✅ เป็นของช่องเอง |
| ซับคาราโอเกะ และตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบทของตอนนี้ จับเวลาคำด้วยโค้ดของช่อง (`ohm-subs`) ฟอนต์ Loma (NECTEC) | ✅ ฟอนต์ใช้ใบอนุญาต GPL-2+ with Font exception ใช้ในวิดีโอเชิงพาณิชย์ได้ |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลง ภาพ หรือวิดีโอใด ๆ
- สร้างเสียงใหม่ทั้งชุด: `ohm_vo_prep.py` → `audio/tighten.py` → `python3 episodes/2026-12-25_runaway_shadow/audio/build_audio.py`
- เรนเดอร์ภาพใหม่ทั้งเรื่อง: `cd engine/episodes/runaway_shadow && ./render_parts.sh ../../../episodes/2026-12-25_runaway_shadow/renders/parts 4` แล้วต่อไฟล์ใน `parts/` ตามลำดับ s1–s9 ด้วย FFmpeg (concat) เป็น `renders/edit.mp4` ฝังซับด้วย `ohm_subs.py` เป็น `renders/edit_subs.mp4` และส่งออกด้วย `ohm_export.py --crf 24`
