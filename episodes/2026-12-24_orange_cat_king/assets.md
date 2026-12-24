# แมวส้มครองเมือง: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 9 ช่วง (A–I) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้) เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 ใช้ประมาณ 750 เครดิต | ✅ ตามแผนที่เสียเงินของ ElevenLabs |
| เสียงบรรยายที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | สร้างจากไฟล์ข้างบนด้วย `ohm_vo_prep.py` แล้ว `audio/tighten.py --write` (ย่อช่วงหายใจ 19 จุด ไม่ได้ตัดคำ) | ✅ เหมือนต้นฉบับ |
| เพลงทั้งเรื่อง (ทำนองเดียว เปลี่ยนอารมณ์ตามฉาก) | `audio/music.wav` (สร้างใหม่ได้) | **แต่งและสังเคราะห์เองด้วยโค้ด** `audio/build_audio.py` + เครื่องดนตรีจากโค้ดของช่อง (`extra_synth.py`, `story_synth.py`, `ohm_synth.py`; numpy ล้วน ไม่มี sample ไม่มีโมเดล AI) | ✅ เป็นของช่องเอง |
| เสียงเอฟเฟกต์ทั้งหมด (กระดิ่ง แมวร้อง ขู่ กรน ประตู ลูกบอล ฝีเท้า ระฆัง ฯลฯ) | `audio/sfx_bed.wav` (สร้างใหม่ได้) | สังเคราะห์เองด้วยโค้ด `audio/cat_synth.py` และไฟล์ข้างบน | ✅ เป็นของช่องเอง |
| ภาพทั้งหมด: โอม น้องสาว ชาวเมือง แมวส้ม เมือง บ้านเก่า และภาพปก | `engine/episodes/orange_cat_king/`, `engine/lib/cat.js`, `engine/lib/catworld.js` และ `engine/lib/` | สร้างเองด้วยโค้ด three.js (ใบอนุญาต MIT) ไม่ใช้ภาพหรือโมเดลจากที่อื่น | ✅ เป็นของช่องเอง |
| ซับคาราโอเกะ และตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบทของตอนนี้ จับเวลาคำด้วยโค้ดของช่อง (`ohm-subs`) ฟอนต์ Loma (NECTEC) | ✅ ฟอนต์ใช้ใบอนุญาต GPL-2+ with Font exception ใช้ในวิดีโอเชิงพาณิชย์ได้ |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลง ภาพ หรือวิดีโอใด ๆ
- สร้างเสียงใหม่ทั้งชุด: `python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-24_orange_cat_king/audio`, `python3 episodes/2026-12-24_orange_cat_king/audio/tighten.py --write` แล้ว `python3 episodes/2026-12-24_orange_cat_king/audio/build_audio.py`
- เรนเดอร์ภาพใหม่ทั้งเรื่อง: `cd engine/episodes/orange_cat_king && ./render_parts.sh ../../../episodes/2026-12-24_orange_cat_king/renders/parts 4` แล้วต่อไฟล์ใน `parts/` ตามลำดับ s1 s2a s2b s3 s4a s4b s5a s5b s6a s6b s6c s6d s7a s7b s8a s8b s9 ด้วย FFmpeg (concat) เป็น `renders/edit.mp4` ฝังซับด้วย `ohm_subs.py` เป็น `renders/edit_subs.mp4` และส่งออกด้วย `ohm_export.py --crf 24`
