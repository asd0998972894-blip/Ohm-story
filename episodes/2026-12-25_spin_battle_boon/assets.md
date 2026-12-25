# บุญ VS เรด: แหล่งที่มาและสิทธิ์ของเสียง

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 42 ประโยค (ใหม่ 25 ใช้ซ้ำจาก EP2 17) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้), โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" ใช้ไปประมาณ 410 เครดิต | ✅ แผนเสียเงินของ ElevenLabs อนุญาตให้ใช้เชิงพาณิชย์ |
| เพลงช่วงวงล้อ / ช่วงต่อสู้ | `audio/music_wheel.wav`, `audio/music_fight.wav` | **สร้างเองด้วยโค้ด** `ohm_synth.py` | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (ใหม่: แมวร้อง `meow` ใน `build_audio.py`) | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างเสียงใหม่ทั้งชุด: `python3 episodes/2026-12-25_spin_battle_boon/audio/build_audio.py`
