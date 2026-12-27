# โกหกแล้วเป็นจริง: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 10 ช่วง | `audio/vo/*.mp3` | ElevenLabs **แผนฟรี** เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 | ❌ ใช้ได้แบบไม่สร้างรายได้ และต้องใส่เครดิต ElevenLabs |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | ❌ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งใหม่และสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมด รูปถ่ายในเรื่อง และภาพปก | `engine/episodes/lie_comes_true/`, `engine/lib/liescape.js` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- เรนเดอร์ใหม่: `engine/episodes/lie_comes_true/render_parts.sh <OUT> 4` ต่อไฟล์ตามลำดับ s1a s1b s2 s3a s3b s4 s5 s6 s7a s7b s7c s8 s9 s10 แล้วฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py --crf 24`
