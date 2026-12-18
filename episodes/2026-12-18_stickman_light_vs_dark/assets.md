# สติกแมน แสง vs มืด: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| ภาพทั้งหมด (สติกแมน 2D ฉาก เอฟเฟกต์) | `engine/episodes/stickman_light_vs_dark/stickfight.js` | วาดด้วยโค้ดของช่อง (Canvas 2D) เรนเดอร์ด้วย `render_stick.mjs` | ✅ เป็นของช่องเอง |
| เพลง (โดรนมืด, ตึงเครียด, ต่อสู้ 150 BPM, ลุกขึ้น, ปะทะ 160 BPM, ตอนจบอบอุ่น) | `audio/music.wav` (สร้างใหม่ได้) | สร้างเองด้วย `ohm_synth.py` (numpy ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (ตูม หมัด วูบ ลม คำราม หนวดเงา หัวใจ ลำแสง ระเบิด ระฆัง) | `audio/sfx_bed.wav` (สร้างใหม่ได้) | สร้างเองด้วย `ohm_synth.py` | ✅ เป็นของช่องเอง |

- ไม่มีเสียงบรรยาย (ผู้ใช้เลือก) จึงไม่ได้ใช้เครดิต ElevenLabs
- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างใหม่ทั้งหมด: เรนเดอร์ภาพด้วย `node engine/episodes/stickman_light_vs_dark/render_stick.mjs --out <dir> --worker i --workers 4`
  แล้ว `python3 episodes/2026-12-18_stickman_light_vs_dark/audio/build_audio.py` และ export ด้วยสกิล `ohm-qc-export`
