# ดาบที่ไม่มีใครดึงออก: แหล่งที่มาและสิทธิ์

| ส่วน | ไฟล์ | ที่มา | สิทธิ์ใช้เชิงพาณิชย์ |
|---|---|---|---|
| ภาพและแอนิเมชันทั้งหมด | `engine/episodes/sword_in_stone/`, `engine/lib/dragon.js`, `engine/lib/villager.js` | **สร้างด้วยโค้ด** (three.js สไตล์ Toon World) ไม่ใช้ AI สร้างภาพหรือวิดีโอ | ✅ เป็นของช่องเอง |
| เสียงบรรยาย 40 ประโยค | `audio/vo/*.mp3` | ElevenLabs เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" (`tKtPl8obOBs5uPMei6yN`, โมเดล `eleven_v4`, เร่ง ×1.12) ใช้ไป 724 เครดิต | ตามแพ็กเกจ ElevenLabs ของช่อง |
| เพลงทั้งเรื่อง | `audio/music.py` + `audio/orchestra.py` | **แต่งและสังเคราะห์เองด้วยโค้ด** (numpy ไม่ใช้ sample ไม่ใช้ AI) เปลี่ยนอารมณ์ตามฉาก | ✅ เป็นของช่องเอง |
| เสียงเอฟเฟกต์ทั้งหมด | `audio/sfx.py` (ใช้ `ohm_synth.py` ของช่องร่วมด้วย) | สังเคราะห์เองด้วยโค้ด | ✅ เป็นของช่องเอง |
| ฟอนต์ซับและป้ายในเรื่อง | Loma | ฟอนต์ไทยชุด TLWG ในเครื่อง (GPL + font exception) | ✅ ใช้ในวิดีโอได้ |

- ไม่ได้ใช้ MusicGen หรือโมเดลสร้างเพลงใด ๆ
- สร้างใหม่ทั้งหมด (จากโฟลเดอร์หลักของ repo):
  1. `python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/2026-12-22_sword_in_stone/audio`
  2. `python3 episodes/2026-12-22_sword_in_stone/audio/build_audio.py` ได้ `mix.wav`
  3. `python3 episodes/2026-12-22_sword_in_stone/subs/build_subs.py` ได้ `subs.ass`
  4. `bash episodes/2026-12-22_sword_in_stone/build_final.sh` เรนเดอร์ภาพ ใส่ซับ และ export เป็น `final.mp4`
