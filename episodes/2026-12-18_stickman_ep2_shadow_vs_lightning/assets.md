# Stickman Battle EP2 (SHADOW vs LIGHTNING): แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| ภาพและแอนิเมชันทั้งหมด | `battle.html` + `formats/stickman_battle/lib/*` (รวม `motion.js` การขยับ และ `powers.js` พลังเงา/สายฟ้า ที่เพิ่มในตอนนี้) | **วาดด้วยโค้ด** (HTML canvas) เรนเดอร์ด้วย Chromium ในเครื่อง ไม่ใช้ AI สร้างภาพ/วิดีโอ | ✅ เป็นของช่องเอง |
| ตัวละคร PURPLE, CYAN (และตาของอีก 8 ตัวตอนจบ) | `formats/stickman_battle/OHMSTORY_CHARACTERS/` | ออกแบบตามสเปกของผู้ใช้ วาดด้วยโค้ด | ✅ เป็นของช่องเอง |
| ฟอนต์ | Inter Display (หัวข้อภาษาอังกฤษ), Loma (ภาษาไทย) | ฟอนต์ในเครื่อง: Inter = SIL Open Font License, Loma = ชุดฟอนต์ไทย TLWG (GPL + font exception) | ✅ ใช้ในวิดีโอได้ |
| เพลงทั้งคลิป | `audio/music.wav` | **สร้างเองด้วยโค้ด** `.claude/skills/ohm-audio-mix/scripts/ohm_synth.py` (numpy สังเคราะห์ ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด (เหมือนข้างบน) | ✅ เป็นของช่องเอง |
| เสียงบรรยาย | ไม่มี | แนวนี้เป็นแอ็กชันล้วน ไม่ได้ใช้เครดิต ElevenLabs | - |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างใหม่ทั้งหมด: `node formats/stickman_battle/lib/render.mjs episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/battle.html --out episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/renders/edit.mp4`
  แล้ว `python3 episodes/2026-12-18_stickman_ep2_shadow_vs_lightning/audio/build_audio.py`
