# OHM STORY

ระบบผลิตวิดีโอ AI Storytelling สไตล์ Roblox 3D Cinematic สำหรับ YouTube Shorts / TikTok (แนวตั้ง 9:16)

## โครงสร้าง
- `characters/ohm/`: ตัวละครหลัก "โอม" (ใช้ทุกเรื่อง)
  - `ohm_reference_turnaround.png`: ภาพอ้างอิงหลัก
  - `ohm_character_bible.md`: กฎและรายละเอียดตัวละคร

## Skills ที่ติดตั้งไว้ (โหลดอัตโนมัติเมื่อเปิดเซสชันกับ repo นี้)
ตั้งค่าไว้ใน `.claude/settings.json` (plugins) และ `.claude/skills/`

| Skill | หน้าที่ | ที่มา |
|---|---|---|
| Superpowers | บังคับวางแผนก่อนลงมือ, ตรวจงานก่อนบอกว่าเสร็จ | https://github.com/obra/superpowers |
| Impeccable | งานดีไซน์หน้าเว็บ/UI ให้สวยและไม่ซ้ำแบบ | https://github.com/pbakaus/impeccable |
| Task Observer | สังเกตการแก้งานซ้ำๆ แล้วเสนอปรับปรุง Skill (ต้องอนุมัติก่อน) | https://github.com/rebelytics/one-skill-to-rule-them-all |
| Find Skills | ช่วยค้นหาและติดตั้ง Skill ใหม่ | https://github.com/vercel-labs/skills |
| HyperFrames | ตัดต่อ, Motion Graphics, Infographic (HTML → MP4) | https://github.com/heygen-com/hyperframes |
| ohm-audio-mix | มิกซ์เสียงบรรยาย + เพลง (ducking อัตโนมัติ) + SFX ที่ −14 LUFS | สร้างเองใน repo นี้ |
| ohm-qc-export | Export 9:16 + ตรวจคุณภาพ + contact sheet ตรวจโอม | สร้างเองใน repo นี้ |

คู่มือการทำงานทั้งหมดอยู่ใน `CLAUDE.md`
