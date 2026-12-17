# OHM STORY

ระบบผลิตวิดีโอ AI Storytelling สไตล์ Roblox 3D Cinematic สำหรับ YouTube Shorts / TikTok (แนวตั้ง 9:16)

## โครงสร้าง
- `engine/`: ระบบสร้างแอนิเมชัน 3D ของโอมด้วยโค้ด (ดู `engine/README.md`) มีคลิปตัวอย่าง `engine/demo_forest_walk.mp4`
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
| ohm-set-builder | ปั้นฉากและพร็อพ 3D ตามบท (บ้าน ห้อง เฟอร์นิเจอร์ ถนน) ด้วย `engine/lib/architecture.js` | สร้างเองใน repo นี้ |
| huashu-motion | Motion graphics / explainer เป็นโค้ด แก้ทีละเฟรม | https://github.com/alchaincyf/huashu-motion |
| rossark-motion-skill | ทำให้ภาพ/SVG ขยับแบบมีชีวิต (กะพริบตา หายใจ ท่าทาง) | https://github.com/rossark0/rossark-motion-skill |
| take-one | ทีมโปรดักชันจำลอง 12 ตำแหน่ง บท→Storyboard→เพลง→ตัดต่อ→รีวิว | https://github.com/talsiach/take-one |
| reanimate | แกะแอนิเมชันจากต้นแบบทีละเฟรมแล้วเทียบให้เหมือน | https://github.com/NiazMorshed2007/reanimate |
| argo | ทำวิดีโอเดโมจาก Playwright + เสียงพากย์ + overlay | https://github.com/shreyaskarnik/argo |
| explainroo | วิดีโออธิบาย (explainer) ภาพตรงจังหวะคำพูด | https://github.com/vincentsch/explainroo |
| video-director | Claude เป็นผู้กำกับ มีกฎเหล็ก ฮุก 3 วิ ตรวจก่อน-หลัง | https://github.com/win4r/video-director |
| earshot | ให้ AI "ฟัง" เสียง ตรวจเพลง/SFX ว่าตรงจังหวะภาพไหม (รันบน CPU) | https://github.com/Leonxlnx/earshot |
| taste-skill | ช่วยเรื่องรสนิยมงานดีไซน์ ภาพอ้างอิง และตรวจในเบราว์เซอร์ | https://github.com/Leonxlnx/taste-skill |
| make-the-film | หนังสั้นจากโค้ด: ร่างทั้งเรื่องก่อน ทำช็อตยากก่อน วางเสียงตรงจังหวะ ตรวจไฟล์จริง | https://github.com/JamesDimachkie/make-the-film |
| threejs-* (13 ตัว) | ความรู้ three.js: แสง วัสดุ ลวดลายผิว shader ภาพหลังเรนเดอร์ ฯลฯ ใช้ทำฉากหลังให้สวย | https://github.com/cloudai-x/threejs-skills |
| procedural-landscapes | สร้างภูมิประเทศด้วยโค้ด: ภูเขา น้ำ ท้องฟ้า ต้นไม้หญ้า | https://github.com/CK42BB/procedural-landscapes-threejs |
| video-use (+ manim-video) | ตัดต่อวิดีโอคนพูดหน้ากล้องด้วยการคุย: ถอดเสียง ตัดช่วงเงียบ กราฟิก ซับ | https://github.com/browser-use/video-use |
| claude-editing-skills (11 สไตล์) | รีลคนพูดหลายสไตล์: ซับคาราโอเกะ ตัวหนังสือหลังตัวคน แบ่งจอ tier list ฯลฯ | https://github.com/artemnovitckii/claude-editing-skills |

คู่มือการทำงานทั้งหมดอยู่ใน `CLAUDE.md`
