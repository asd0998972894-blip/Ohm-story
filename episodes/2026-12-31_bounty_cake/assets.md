# ค่าหัวร้อยล้าน: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 11 ช่วง | `audio/vo/*.mp3` | ElevenLabs เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 สร้าง 2026-12-31 ตอนบัญชีเป็น**แผน Starter (เสียเงิน)** | ✅ ตามเงื่อนไขแผนที่เสียเงินของ ElevenLabs |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | ✅ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งใหม่และสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมดและภาพปก | `engine/episodes/bounty_cake/`, `engine/lib/` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- **เพลงธีม:** กล่องดนตรีของน้องมะลิ (คีย์เมเจอร์ สดใส) กับเพลงไล่ล่าของนักล่า (คีย์ไมเนอร์ เร็ว) เป็นทำนองเดียวกัน เพราะคนตั้งค่าหัวคือน้องมะลิ
- เรนเดอร์ใหม่: `engine/episodes/bounty_cake/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py`
