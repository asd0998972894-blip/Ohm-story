# Stickman Battle EP2 (TIME vs GRAVITY): แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| ภาพและแอนิเมชันทั้งหมด | `battle.html` + `formats/stickman_battle/lib/*` | **วาดด้วยโค้ด** (HTML canvas) เรนเดอร์ด้วย Chromium ในเครื่อง ไม่ใช้ AI สร้างภาพ/วิดีโอ | ✅ เป็นของช่องเอง |
| ตัวละคร YELLOW, MAGENTA (และตาของอีก 8 ตัวตอนจบ) | `formats/stickman_battle/OHMSTORY_CHARACTERS/` | ออกแบบตามสเปกของผู้ใช้ วาดด้วยโค้ด | ✅ เป็นของช่องเอง |
| เอฟเฟกต์ใหม่ (นาฬิกา หลุมดำ หิน เสาแรงโน้มถ่วง หยุดเวลา) | ต่อท้าย `lib/stickman.js`, `lib/effects.js` | เขียนโค้ดเอง | ✅ เป็นของช่องเอง |
| ฟอนต์ | Inter Display (อังกฤษ/เลขโรมันบนนาฬิกา), Loma (ไทย) | ฟอนต์ในเครื่อง: Inter = SIL Open Font License, Loma = TLWG (GPL + font exception) | ✅ ใช้ในวิดีโอได้ |
| เพลงทั้งคลิป | `audio/music.wav` | **สร้างเองด้วยโค้ด** `ohm_synth.py` (numpy สังเคราะห์ ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (รวมเสียงติ๊กนาฬิกา ดีดนิ้ว) | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด (`build_audio.py` + `ohm_synth.py`) | ✅ เป็นของช่องเอง |
| เสียงบรรยาย | ไม่มี | แนวนี้เป็นแอ็กชันล้วน ไม่ได้ใช้เครดิต ElevenLabs | - |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างใหม่ทั้งหมด: `node formats/stickman_battle/lib/render.mjs episodes/2026-12-18_stickman_ep2_time_vs_gravity/battle.html --out episodes/2026-12-18_stickman_ep2_time_vs_gravity/renders/edit.mp4`
  แล้ว `python3 episodes/2026-12-18_stickman_ep2_time_vs_gravity/audio/build_audio.py`
- มิกซ์ตั้ง true peak −4 dBTP เหมือน EP1 (ลอง −3 แล้วไฟล์สุดท้ายได้ −0.4 dBTP ไม่ผ่านเกณฑ์ −1.0)
