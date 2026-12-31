# จะเกิดอะไรขึ้นถ้าโลกหยุดหมุน: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยาย 11 ช่วง | `audio/vo/*.mp3` | ElevenLabs เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" (`eleven_v4`) ใช้ประมาณ 978 เครดิต | ตามแพ็กเกจ ElevenLabs ของผู้ใช้ |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | เหมือนต้นฉบับ |
| เพลงและเสียงเอฟเฟกต์ | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | แต่งและสังเคราะห์เองด้วยโค้ด `audio/build_audio.py` ไม่มี sample ไม่มี AI เพลง | ✅ ของช่องเอง |
| ภาพทั้งหมดและภาพปก | `engine/episodes/earth_stops/`, `engine/lib/earthworld.js` | สร้างเองด้วยโค้ด three.js (MIT) แผนที่โลกวาดเป็นรูปทรงง่าย ๆ ด้วยโค้ด | ✅ ของช่องเอง |
| ซับและตัวหนังสือบนปก | `subs.txt`, `subs.ass`, `thumbnail/thumb.html` | ข้อความจากบท ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

- เรนเดอร์ใหม่: `engine/episodes/earth_stops/render_parts.sh <OUT> 4` แล้ว `render_parts.sh <OUT> join <ไฟล์.mp4>` จากนั้นฝังซับด้วย `ohm_subs.py` และส่งออกด้วย `ohm_export.py`
- **ของใหม่ในคลัง (ใช้ซ้ำได้):** `engine/lib/earthworld.js` มีลูกโลก โลกตัดครึ่ง ขั้วโลกใต้ กำแพงน้ำ เรือยาง เครื่องบิน จักรยาน ประตูบานเดียว พายุฝุ่น และเส้นลม
