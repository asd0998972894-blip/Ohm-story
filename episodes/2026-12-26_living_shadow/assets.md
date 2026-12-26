# เงาของโอมขยับเอง: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 3 ช่วง | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้) เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" โมเดล eleven_v4 ใช้ประมาณ 225 เครดิต | ตามแผนของบัญชี ElevenLabs |
| เสียงที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | `ohm_vo_prep.py` แล้ว `audio/tighten.py` | เหมือนต้นฉบับ |
| เพลงและ SFX ทั้งหมด | `audio/music.wav`, `audio/sfx_bed.wav` (สร้างใหม่ได้) | สังเคราะห์เองด้วยโค้ด `audio/build_audio.py` (numpy ล้วน ไม่มี sample ไม่มีโมเดล AI) | ✅ เป็นของช่องเอง |
| ภาพทั้งหมด | `engine/episodes/living_shadow/`, `engine/lib/livingshadow.js` | สร้างเองด้วยโค้ด three.js (MIT) | ✅ เป็นของช่องเอง |
| ซับคาราโอเกะ | `subs.txt`, `subs.ass` | สกิล `ohm-subs` ฟอนต์ Loma (GPL-2+ with Font exception) | ✅ |

สร้างใหม่ทั้งตอน: `ohm_vo_prep.py` → `audio/tighten.py` → `audio/build_audio.py` → `engine/episodes/living_shadow/render_parts.sh` → ต่อไฟล์เป็น `renders/edit.mp4` → `ohm_subs.py` → `ohm_export.py --crf 24`
