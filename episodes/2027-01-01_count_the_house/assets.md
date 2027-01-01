# บ้านที่มีคนเกิน: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 10 ช่วง (2,067 เครดิต) | `audio/vo/*.mp3` | ElevenLabs เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 สร้าง 2027-01-01 | ✅ ตามเงื่อนไขแผนที่เสียเงินของ ElevenLabs |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | ✅ เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งใหม่และสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มีโมเดล AI | ✅ ของช่องเอง |
| ภาพทั้งหมด รูปในกรอบ และภาพปก | `engine/episodes/count_the_house/`, `engine/lib/` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- **ทำนองประจำเรื่อง "นับคน":** โน้ตหนึ่งตัวต่อคนหนึ่งคน คนที่ 5 (ฉาก 1) และเลข 7 (ฉาก 10) เป็นโน้ตที่ผิดคีย์ แล้วเพลงหยุด เสียงระฆังตั้งเป็นโน้ตเดียวกับเพลง
- เวลาของภาพและเสียงใช้ตารางเดียวกัน: `engine/episodes/count_the_house/times.js`
- เรนเดอร์ใหม่: `engine/episodes/count_the_house/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py`
