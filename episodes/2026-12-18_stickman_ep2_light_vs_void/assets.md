# Stickman Battle EP2 (LIGHT vs VOID): แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| ภาพและแอนิเมชันทั้งหมด | `battle.html` + `formats/stickman_battle/lib/*` | **วาดด้วยโค้ด** (HTML canvas) เรนเดอร์ด้วย Chromium ในเครื่อง ไม่ใช้ AI สร้างภาพ/วิดีโอ | ✅ เป็นของช่องเอง |
| ตัวละคร WHITE, VOID | `formats/stickman_battle/OHMSTORY_CHARACTERS/` | ออกแบบตามสเปกของผู้ใช้ วาดด้วยโค้ด | ✅ เป็นของช่องเอง |
| ฟอนต์ | Inter Display (หัวข้อภาษาอังกฤษ) | ฟอนต์ในเครื่อง: SIL Open Font License | ✅ ใช้ในวิดีโอได้ |
| เพลงทั้งคลิป | `audio/music.wav` | **สร้างเองด้วยโค้ด** `.claude/skills/ohm-audio-mix/scripts/ohm_synth.py` (numpy สังเคราะห์ ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (240 จังหวะ เวลามาจาก `battle.html` ผ่าน `audio/events.json`) | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด (เหมือนข้างบน) | ✅ เป็นของช่องเอง |
| เสียงบรรยาย | ไม่มี | แนวนี้เป็นแอ็กชันล้วน ไม่ได้ใช้เครดิต ElevenLabs | - |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างใหม่ทั้งหมด:
  1. `node formats/stickman_battle/lib/render.mjs episodes/2026-12-18_stickman_ep2_light_vs_void/battle.html --out episodes/2026-12-18_stickman_ep2_light_vs_void/renders/edit.mp4`
  2. `node episodes/2026-12-18_stickman_ep2_light_vs_void/audio/dump_events.mjs` (ดึงเวลาเสียงจากภาพ)
  3. `python3 episodes/2026-12-18_stickman_ep2_light_vs_void/audio/build_audio.py`
