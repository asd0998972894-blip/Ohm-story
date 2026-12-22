# Spin Battle EP2: แหล่งที่มาและสิทธิ์ของเสียง

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| เสียงบรรยายไทย 38 ประโยค (สร้างใหม่ 30, ใช้ซ้ำจาก EP1 8) | `audio/vo/*.mp3` | ElevenLabs (บัญชีผู้ใช้), โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" ใช้ไปประมาณ 490 เครดิต | ✅ เหมือน EP1 (แผนเสียเงินของ ElevenLabs) |
| เสียงบรรยายที่ตัดเงียบ + เร่ง ×1.12 | `audio/vo_proc/*.wav` (สร้างใหม่ได้ด้วย `ohm_vo_prep.py`) | สร้างจากไฟล์ข้างบนด้วย FFmpeg | ✅ เหมือนต้นฉบับ |
| เพลงช่วงวงล้อ (เกมโชว์ 120 BPM + ช่วงลุ้นการันตี) | `audio/music_wheel.wav` | **สร้างเองด้วยโค้ด** `.claude/skills/ohm-audio-mix/scripts/ohm_synth.py` (ไม่ใช้ sample และไม่ใช้ AI) | ✅ เป็นของช่องเอง |
| เพลงช่วงต่อสู้ (แอ็กชัน 150 BPM เปลี่ยนอารมณ์ตามเรื่อง + ตอนจบอบอุ่น) | `audio/music_fight.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |
| SFX ทั้งหมด (วงล้อ, ดาบ, โล่, สายฟ้า, น้ำ, หมาป่า, นกอินทรี, ระเบิด, ฆ้อง, แตรชัยชนะ ฯลฯ) | `audio/sfx_bed.wav` | สร้างเองด้วยโค้ด | ✅ เป็นของช่องเอง |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างเสียงใหม่ทั้งชุด: `python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-17_spin_battle_ep2/audio` แล้ว `python3 episodes/2026-12-17_spin_battle_ep2/audio/build_audio.py`
  (เวลาเสียงพากย์อยู่ที่ `engine/episodes/spin_battle_ep2/vo_cues.js` เวลาหมัดต่าง ๆ อยู่ที่ `beats.js` ในโฟลเดอร์เดียวกัน)
