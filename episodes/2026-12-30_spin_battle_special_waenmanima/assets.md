# ตอนพิเศษ: แหล่งที่มาและสิทธิ์
| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย (ใหม่ 23 ประโยค, ใช้ซ้ำจากตอนก่อน 3) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้), โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" ใช้ไปประมาณ 518 เครดิต | ✅ ตามแผนเสียเงินของ ElevenLabs |
| เพลงทั้งคลิป | `audio/music.wav` | **สร้างเองด้วยโค้ด** `ohm_synth.py` (ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |
| ภาพคอมเมนต์ | `engine/episodes/spin_battle_special/comment.png` | ภาพหน้าจอจากเจ้าของช่อง ตัดเหลือเฉพาะคอมเมนต์ของผู้ขอ | ผู้ใช้ส่งให้ใช้ |
| ตัวคนดู ชุดร่างรวมสิบพลัง มังกร | `waen.js`, `fusion.js`, `dragon3.js` | ปั้นเองด้วยโค้ด ตามภาพอ้างอิงที่ผู้ใช้ส่ง | ✅ โมเดลเป็นของช่องเอง |

- ตรวจข้อมูล: `cd engine && node episodes/spin_battle_special/check.mjs`
- สร้างเสียงใหม่ทั้งชุด: `python3 audio/build_audio.py` · เรนเดอร์ภาพ: `render.sh` · รวมเป็น `final.mp4`: `export.sh`
