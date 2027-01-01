# The Untouchable: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| บทต้นฉบับ 10 ฉาก | `source/OHM_STORY_The_Untouchable.pdf` | ผู้ใช้ให้มา 2027-01-01 | ✅ ของช่อง |
| ภาพอ้างอิงปีศาจ | `formats/story/characters/demon_king/demon_reference_sheet.png` | ผู้ใช้ให้มา 2027-01-01 (ใช้เป็นแบบเท่านั้น ไม่ได้อยู่ในคลิป) | ผู้ใช้เป็นผู้ตรวจสิทธิ์ |
| เสียงบรรยาย 13 ช่วง (ราว 1,450 เครดิต) | `audio/vo/*.mp3` | ElevenLabs เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 | ✅ ตามเงื่อนไขแผนที่เสียเงินของ ElevenLabs |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py`, `audio/tighten.py`, `audio/make_cues.py` | ✅ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งใหม่และสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมดและภาพปก | `engine/episodes/the_untouchable/`, `engine/lib/demons.js`, `engine/lib/limitless.js` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ ของช่องเอง |
| ซับ ตัวหนังสือบนปก และชื่อเรื่องตอนจบ | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- **ข้อควรรู้:** หน้าตาโอมชุดใหม่และพลังแนว "แตะไม่โดน / ฟ้า / แดง / ม่วง" ได้แรงบันดาลใจจากอนิเมะ คลิปนี้ไม่ใช้ชื่อ เสียง เพลง หรือภาพจากเรื่องนั้น
- เรนเดอร์ใหม่: `engine/episodes/the_untouchable/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py`
