# Spin Battle EP3 (แมน VS เรด): แหล่งที่มาและสิทธิ์ของเสียง

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 42 ประโยค (สร้างใหม่ 35, ใช้ซ้ำจาก EP1 7) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้), โมเดล eleven_v4, เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" ใช้ 538 เครดิต | ✅ แผนเสียเงินของ ElevenLabs อนุญาตให้ใช้เชิงพาณิชย์ |
| เสียงบรรยายที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้) | สร้างจากไฟล์ข้างบนด้วย FFmpeg | ✅ เหมือนต้นฉบับ |
| เพลงทั้งคลิป (เกมโชว์ 120 BPM → แอ็กชัน 150 BPM → อบอุ่น) | `audio/music.wav` (สร้างใหม่ได้) | **สร้างเองด้วยโค้ด** `audio/build_audio.py` + `.claude/skills/ohm-audio-mix/scripts/ohm_synth.py` (ไม่ใช้ sample ไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (วงล้อ, แปลงร่าง, แมว, กบ, เมือก, ไม้, ธนู, หิน, ไฟ, ตะโกน, แตรชัยชนะ ฯลฯ) | `audio/sfx_bed.wav` (สร้างใหม่ได้) | สร้างเองด้วยโค้ด `ohm_synth.py` + `formats/spin_battle/sound/battle_sfx.py` | ✅ เป็นของช่องเอง |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างเสียงใหม่ทั้งชุด: `node engine/episodes/spin_battle_ep3/export_beats.mjs` แล้ว `python3 episodes/2026-12-22_spin_battle_ep3/audio/build_audio.py`
  (เวลาของภาพและเสียงมาจากไฟล์เดียวกัน คือ `engine/episodes/spin_battle_ep3/timeline.js`)
- เรนเดอร์ภาพใหม่: `cd engine && node render_parallel.mjs --out ../episodes/2026-12-22_spin_battle_ep3/renders episodes/spin_battle_ep3/s{1_hook,2_wheels,3_fight,4_fight,5_fight,6_outro}.js`
