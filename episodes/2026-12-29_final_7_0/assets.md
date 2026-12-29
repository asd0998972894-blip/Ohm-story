# นัดชิงของโอม (เป็ดย่าง 7–0 ผีดุ): แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 11 ช่วง | `audio/vo/*.mp3` | ElevenLabs แผน **Starter** (แผนเสียเงิน) เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 ใช้ 870 เครดิต (p1–p10 สร้างใหม่ ส่วน p11 ใช้ไฟล์เดิมจาก `2026-12-29_ghost_final`) | ✅ ตามเงื่อนไขของแผนเสียเงิน |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | ✅ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งและสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมดและภาพปก | `engine/episodes/final_7_0/`, `engine/lib/stadium.js`, `engine/lib/football.js` | สร้างเองด้วยโค้ด three.js (MIT) ตราทีมวาดเอง ไม่ใช้โลโก้สโมสรจริง | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- เรนเดอร์ใหม่: `engine/episodes/final_7_0/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py --crf 24`
- ตรวจคนเดินทะลุกัน: `node engine/episodes/final_7_0/check_crowd.mjs s3.js`
