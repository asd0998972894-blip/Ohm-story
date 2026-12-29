# SS1 R1M3: แหล่งที่มาและสิทธิ์ของเสียง
| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 43 ไฟล์ (ใหม่ 32, ใช้ซ้ำจาก R1M1–R1M2 11) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้), โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" ใช้ไปประมาณ 660 เครดิต | ✅ ตามแผนเสียเงินของ ElevenLabs |
| เพลงทั้งคลิป | `audio/music.wav` | **สร้างเองด้วยโค้ด** `ohm_synth.py` (ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |

- สร้างเสียงใหม่ทั้งชุด: `python3 episodes/2026-12-29_spin_battle_viewers8/R1M3/audio/build_audio.py` · เรนเดอร์ภาพใหม่: `render.sh`
