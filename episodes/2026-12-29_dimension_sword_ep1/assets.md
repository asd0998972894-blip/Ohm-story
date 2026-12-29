# ผู้ใช้ดาบมิติ ตอนที่ 1: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 10 ช่วง | `audio/vo/*.mp3` | ElevenLabs แผน Starter (เสียเงิน) เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 | ✅ |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | ✅ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งใหม่และสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมดและภาพปก | `engine/episodes/dimension_sword_ep1/`, `engine/lib/riftworld.js` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- เพลงประจำซีรีส์มี 2 ทำนอง: ทำนองดาบ (A minor) และทำนองร้านบะหมี่ (C major) ใช้ต่อในตอน 2 และ 3 ได้
- เรนเดอร์ใหม่: `engine/episodes/dimension_sword_ep1/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py --crf 24`
