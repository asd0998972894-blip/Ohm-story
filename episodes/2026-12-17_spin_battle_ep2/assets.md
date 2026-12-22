# Spin Battle EP2: แหล่งที่มาและสิทธิ์ของเสียง

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 36 ประโยค | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้, แผน Starter), โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" | ✅ แผนเสียเงินอนุญาตให้ใช้เชิงพาณิชย์ |
| เสียงที่ทำไว้แต่ไม่ได้ใช้ (บทชุดเก่า) | `audio/vo_unused/*.mp3` | เหมือนข้างบน | ✅ เก็บไว้ใช้ซ้ำได้ |
| เพลงช่วงวงล้อและช่วงต่อสู้ | `audio/music_*.wav` | **สร้างเองด้วยโค้ด** (`ohm_synth.py` สังเคราะห์คลื่นเสียง ไม่ใช้ sample และไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (ติ๊กวงล้อ, นาฬิกา, หยุดเวลา, ลม, ไม้เบสบอล, ค้อน, แมว, นกอินทรี, ระเบิด, เก้าอี้ ฯลฯ) | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างเสียงใหม่ทั้งชุด: รัน `python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-17_spin_battle_ep2/audio` แล้วตามด้วย `python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py`
- เวลาทุกจังหวะอยู่ที่ `engine/episodes/spin_battle_ep2/beats.js`
