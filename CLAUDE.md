# OHM STORY: คู่มือหลักสำหรับ Claude

repo นี้คือระบบผลิตวิดีโอของช่อง **OHM STORY** ซึ่งเป็นวิดีโอ AI เล่าเรื่องสำหรับ YouTube Shorts และ TikTok
**ตอบผู้ใช้เป็นภาษาไทย ใช้ภาษาง่าย** ผู้ใช้ไม่ใช่โปรแกรมเมอร์ ถ้ามีศัพท์เทคนิคให้อธิบายสั้น ๆ

## กฎที่ห้ามละเมิด
1. **โอมเป็นตัวละครหลักของทุกเรื่อง** ก่อนทำงานภาพทุกครั้งให้อ่าน `characters/ohm/ohm_character_bible.md`
   และใช้ภาพอ้างอิง `characters/ohm/ohm_reference_turnaround.png`
   - หน้า ทรงผม และชุด **ห้ามเปลี่ยน** ใช้ชุดเดิมทุกเรื่อง
   - นาฬิกาเรืองแสงเป็นของเสริม **ค่าเริ่มต้นคือไม่ใส่** ใส่เฉพาะเรื่องที่พล็อตต้องใช้ และถ้าใส่ต้องใส่ทุกฉากในเรื่องนั้น
2. **สไตล์ภาพ:** Roblox 3D Cinematic (ตัวละครทรงบล็อก เรนเดอร์ 3D) แสงเงามีมิติ องค์ประกอบภาพแบบภาพยนตร์
   ใน prompt ให้ใช้คำบรรยายลักษณะ เช่น `blocky 3D avatar, square head` แทนการพึ่งคำว่า "Roblox" อย่างเดียว
3. **วิดีโอแนวตั้ง 9:16** ขนาด 1080×1920
4. **ต้องเป็นแอนิเมชันที่เคลื่อนไหวจริง** ไม่ใช่ภาพนิ่งต่อกันเป็นสไลด์ ตัวละครต้องแสดงการกระทำ และกล้องต้องเคลื่อนอย่างมีเหตุผล
5. **เสียงบรรยายประจำช่อง (ล็อกแล้ว ห้ามเปลี่ยน):** ใช้เสียง ElevenLabs **"Ohm - Thai Storyteller & Explainer"**
   (`voice_id` `tKtPl8obOBs5uPMei6yN`, โมเดล `eleven_v4`, เร่ง ×1.12) **เท่านั้น** ทุกตอน
   ทำตามสกิล `ohm-voice` และค่าใน `characters/ohm/voice/ohm_voice.json` (มีไฟล์เสียงตัวอย่างอยู่ข้างกัน)
   ห้ามเลือกเสียงอื่น ห้ามออกแบบเสียงใหม่ ห้ามใช้ TTS ของสกิลอื่น เสียงบรรยายเป็นตัวกำหนดจังหวะของทุกฉาก
   บอกจำนวนเครดิตโดยประมาณก่อนสร้างเสียงตอนใหม่ ไม่ทำลิปซิงก์ และไม่ใส่ซับไตเติลยกเว้นผู้ใช้ขอ
   (ถ้าใส่ซับ ให้วางต่ำ ตัวเล็ก ไม่บังหน้า ด้วย `createSubs` ใน `engine/lib/hud.js`)
   **สไตล์การเล่าก็ล็อกด้วย (ใช้ทุกแนว):** ก่อนเขียนบทหรือทำเสียงทุกครั้งให้อ่าน `characters/ohm/voice/ohm_sound_style.md`
   (น้ำเสียงพิธีกร, "..." ก่อนเฉลย, ปูแล้วตบ, หลักการเพลง/SFX) ส่วนเพลง SFX และสูตรบทเฉพาะแนว อยู่ใน FORMAT ของแนวนั้น
6. **ดนตรีและ SFX ต้องช่วยเล่าเรื่อง** เปลี่ยนอารมณ์เพลงตามช่วงของเรื่อง และใส่ SFX เฉพาะจังหวะสำคัญ
   ใช้เฉพาะเสียงที่สร้างเองหรือได้รับอนุญาตใช้เชิงพาณิชย์ **ห้ามใช้ MusicGen** เพราะโมเดลเป็น CC-BY-NC
7. **Infographic ใช้เท่าที่จำเป็น** ต้องสัมพันธ์กับเรื่องและเข้ากับสไตล์ 3D
8. ห้ามติดตั้งของใหม่ หรือทำสิ่งที่มีค่าใช้จ่าย จนกว่าผู้ใช้จะอนุมัติ

## เลือกแนวงาน (ช่องเดียวกัน 2 แนว คู่มือแยกกัน)
| แนว | เรียกใช้ | คู่มือ | สรุป |
|---|---|---|---|
| **1. OHM STORY เล่าเรื่อง** | `/ohm-story` | `formats/story/FORMAT.md` | โอมเป็นตัวเอกของเรื่องเล่า ฉาก Toon World |
| **2. Spin Battle ต่อสู้วงล้อ** | `/spin-battle` | `formats/spin_battle/FORMAT.md` | สุ่มวงล้อ 5 วงให้โอมกับคู่ต่อสู้ (เรด/คนดู) แล้วสู้ตามกฎ |
- **ใช้ร่วมกันทุกแนว:** โอม (`characters/ohm/`), เสียงพากย์และสไตล์การเล่า (`characters/ohm/voice/`), engine, สกิลเสียง/QC
- **ของเฉพาะแนว** (ตัวละครเสริม เพลง SFX กติกา) อยู่ใน `formats/<แนว>/` เท่านั้น อย่าเอาไปปนกับอีกแนว
- เริ่มเซสชันใหม่: ถ้าผู้ใช้ไม่ได้บอกแนว และดูจากข้อความไม่ออก ให้**ถามก่อน**ว่าจะทำแนวไหน แล้วอ่าน FORMAT ของแนวนั้น

## เมื่อผู้ใช้ส่งงานมา (บท และ/หรือ ไฟล์เสียง): ขั้นตอนหลัก (แนว Spin Battle มีขั้นตอนของตัวเองใน FORMAT)
สร้างโฟลเดอร์ `episodes/<YYYY-MM-DD>_<ชื่อสั้นภาษาอังกฤษ>/` แล้วทำตามลำดับนี้
⏸ คือจุดที่ต้อง**หยุดรอผู้ใช้อนุมัติ**

| # | ขั้นตอน | เครื่องมือ | ผลลัพธ์ในโฟลเดอร์ episode | สถานะระบบ |
|---|---|---|---|---|
| 1 | วิเคราะห์บท: โครงเรื่อง, อารมณ์รายช่วง, hook 3 วินาทีแรก (เขียนตาม `ohm_sound_style.md`) | Claude | `script_analysis.md` ⏸ | ✅ พร้อม |
| 2 | เสียงบรรยาย: สร้างทีละประโยคด้วยเสียงประจำช่อง แล้วหาความยาวและจุดเว้น | skill `ohm-voice` (ElevenLabs MCP + `ohm_vo_prep.py`) | `audio/vo/*.mp3` + `vo_cues.js` | ✅ พร้อม |
| 3 | Storyboard: ฉาก, Shot List, มุมกล้อง, action, mood แสง และความยาวช็อตที่ผูกกับ timestamp | Claude | `storyboard.md` + `shots.json` ⏸ | ✅ เขียนได้ |
| 4–6 | สร้างแอนิเมชัน 3D ของโอมและฉากด้วยโค้ด ทีละช็อต (พรีวิว `--sheet` ก่อนเสมอ) | **`engine/`** (three.js) ดู `engine/README.md` | `engine/episodes/<ตอน>/shotNN.js` + `shots/*.mp4` ⏸ ส่ง sheet ให้ผู้ใช้ดู | ✅ พร้อม |
| 7 | เพลงและ SFX | ไฟล์ที่ผู้ใช้ให้ หรือแหล่งที่มีสิทธิ์ใช้ (earshot ช่วยตรวจจังหวะ) | `audio/` + `assets.md` (แหล่งที่มาและสิทธิ์) | ⚠️ ใช้ไฟล์ที่ผู้ใช้ให้ได้ |
| 8 | Infographic / Motion Graphics | HyperFrames skill | `graphics/` | ✅ พร้อม |
| 9 | ตัดต่อ | HyperFrames + FFmpeg | `edit.mp4` ⏸ | ✅ พร้อม |
| 10 | มิกซ์เสียง | skill `ohm-audio-mix` | `mix.wav` ⏸ ให้ผู้ใช้ฟัง | ✅ พร้อม |
| 11 | ตรวจคุณภาพ | skill `ohm-qc-export` (`ohm_qc.py` + contact sheet) | `qc_report.txt`, `qc_sheet.jpg` ⏸ | ✅ พร้อม |
| 12 | Export | skill `ohm-qc-export` (`ohm_export.py`) | `final.mp4` | ✅ พร้อม |

## วิธีผลิตหลัก: ทำทั้งหมดด้วยโค้ด (ผู้ใช้เลือกแล้ว ไม่ใช้ fal.ai หรือ AI สร้างวิดีโอ)
- โอมเป็นโมเดล 3D ใน `engine/lib/ohm.js` ทำให้หน้าตาและชุดเหมือนเดิมทุกฉากโดยอัตโนมัติ
- **สไตล์ฉาก (ผู้ใช้เลือกใหม่ 2026-12-17):** **"Toon World"** โลกของเล่น low-poly สีสด แสงนุ่ม bloom แรง หน้าต่างไฟเหลือง และเอฟเฟกต์เวทมนตร์เรืองแสง
  **เป็นมาตรฐานเดียวของทุกฉาก ทุกแนว** (บ้าน รถ พื้น ถนน ต้นไม้ ภูเขา ปราสาท ลานต่อสู้) โค้ดสร้างฉากแบบเก่า (ฉากสมจริง `nature.js`, บล็อกมีปุ่ม) ลบออกแล้ว ห้ามสร้างฉากสไตล์อื่นเพิ่ม
  คู่มือ `docs/style/toon_world_style.md` · โค้ด `engine/lib/toonworld.js` (ถนนเมือง `street` รถ `car` บ้าน `village` ปราสาท ต้นไม้ ภูเขา ฟ้าเมฆหมุน วงเวท ลำแสง วังวน ประตูมิติ สายฟ้า ไฟ) สเกลโลก `WORLD = 3`
  ตัวอย่าง `engine/shots/test_toon_castle_night.js`, `test_toon_village_day.js`, `test_toon_street_day.js`, `test_toon_arena.js` ใช้สกิล `threejs-*` ช่วยสร้างฉากใหม่ในสไตล์เดียวกัน
- กำหนดแสงตาม mood ของเรื่อง
- ทุกช็อตต้องมีการเคลื่อนไหว: ตัวละครแสดงท่าทาง + กล้องเคลื่อน + idle เวลาโอมยืน
- ถ้าเรื่องต้องการฉากหรือวัตถุที่ยังไม่มีใน `toonworld.js` ให้สร้างเพิ่มเป็นฟังก์ชันใหม่ เพื่อนำกลับมาใช้ซ้ำในตอนต่อ ๆ ไป

ถ้าขั้นไหนยังทำไม่ได้ (⛔) ให้บอกผู้ใช้ตรง ๆ ว่าขาดอะไร ห้ามแต่งผลลัพธ์ปลอม และให้ทำขั้นที่ทำได้ต่อไป

## Skills ใน repo นี้
- `ohm-story` / `spin-battle`: เริ่มงานตามแนวที่เลือก (โหลดคู่มือของแนวนั้น)
- `ohm-voice`: สร้างเสียงบรรยายด้วยเสียงประจำช่อง (ล็อกไว้ ห้ามเปลี่ยน)
- `ohm-audio-mix`: มิกซ์เสียงบรรยาย เพลง และ SFX แบบลดเสียงเพลงอัตโนมัติ (ducking) ที่ −14 LUFS
  มี `ohm_synth.py` สร้างเพลงและ SFX ด้วยโค้ด (เป็นของช่องเอง ใช้เชิงพาณิชย์ได้)
- `ohm-qc-export`: export 9:16 และตรวจคุณภาพ รวมถึงตรวจจับช็อตที่เป็นภาพนิ่ง
- HyperFrames: ตัดต่อ, motion graphics, infographic (HTML → MP4) เรนเดอร์ได้ในเครื่องนี้ด้วย Chromium
- Superpowers (15 สกิล ใน `.claude/skills/` เช่น brainstorming, writing-plans, systematic-debugging, verification-before-completion; MIT จาก obra/superpowers v7.1.0), Impeccable, Task Observer, Find Skills: ตัวช่วยการทำงานทั่วไป
- Skills วิดีโอจากชุด "8 สกิลฟรี": video-director (กำกับ/ตรวจ), take-one (ทีมโปรดักชันจำลอง),
  huashu-motion, rossark-motion-skill (ทำให้ภาพขยับ), explainroo, reanimate, argo, earshot (ฟังและตรวจเสียง), taste-skill, make-the-film (หนังสั้นจากโค้ด)
- Skills ฉาก 3D: `threejs-*` 13 ตัว จาก cloudai-x/threejs-skills (lighting, materials, textures, shaders, postprocessing ฯลฯ) และ `procedural-landscapes` (ภูเขา น้ำ ท้องฟ้า พืชพรรณ)
- Skills ตัดต่อวิดีโอที่ถ่ายจากกล้องจริง (คนพูดหน้ากล้อง) **ไม่ใช่สำหรับแอนิเมชันโอม**: `video-use` (ถอดเสียง ตัดช่วงเงียบ/คำผิด ใส่กราฟิกซ้อนและซับ, browser-use/video-use),
  `manim-video` (แอนิเมชันอธิบายแบบคณิตศาสตร์), และ 11 สไตล์รีลจาก artemnovitckii/claude-editing-skills
  (`trial-reels`, `behind-the-person`, `explainer`, `split-screen`, `ranking-list`, `storytelling`, `shape-shift`, `picture-stack`, `scene-switch`, `visual-notes`, `orbit-reel`; ใช้โค้ดกลางใน `.claude/kit/`)
  - ข้อจำกัด: การถอดเสียงต้องใช้ ElevenLabs (video-use) หรือ Groq (kit) ซึ่งต้องมี API key และเครื่อง cloud นี้ยังเข้า host เหล่านั้นไม่ได้ ต้องขอผู้ใช้ก่อน
  - ภาพตัวอย่างของสไตล์ภาพถ่าย (`assets/style-showcase`) ไม่ได้นำมา เพราะไม่มีสิทธิ์เผยแพร่ ให้ใช้ภาพของผู้ใช้เองหรือภาพที่มีสิทธิ์

- Skills ฉาก 3D สไตล์ toon/low-poly (ใช้ช่วยสร้างฉาก Toon World ใน `engine/lib/toonworld.js`): `generate-low-poly-model`, `procedural-scene-props`, `sky-box`, `world-environment`, `world-lighting`,
  `game-visuals` (บรรยากาศ แสง อนุภาค), `shader-programming` (เอฟเฟกต์ shader), `camera-systems`, `game-feel` (กล้องสั่น hit-stop ให้ฉากต่อสู้มีแรงปะทะ), `roblox` (ไอเดียตัวละคร/พร็อพทรงบล็อก ห้ามรัน setup ของมัน)
- Skills คอนเทนต์และโซเชียล (MIT, ติดตั้ง 2026-12-17 รายละเอียดใน `.claude/skill-packs/README.md`):
  - **Creator Skills (novincode)** 20 ตัว: `creator` (หัวหน้าทีม พาไปทีละขั้น), `story-craft`, `hook-craft`, `script-writing`, `storyboarding`, `voice-direction`, `sound-design`, `motion-design`, `art-direction` ฯลฯ
  - **Vyral Content Skills** 7 ตัว: `viral-hooks`, `viral-short-form`, `viral-youtube-shorts`, `viral-tiktok-content`, `viral-captions-and-ctas` ฯลฯ
  - **Meshcode AI Video Skills** 3 ตัว: `video-script` (บท+จุดรักษาคนดู), `video-shorts`, `video-packaging` (ปก/ชื่อคลิป)
  - **Social Media Skills** 106 ตัว: เช่น `youtube-shorts`, `tiktok-growth`, `caption-writer`, `hashtag-strategy`, `content-calendar`, `thumbnail-design`, `analytics-and-reporting`
  - ใช้ช่วยคิดไอเดีย hook บท ชื่อคลิป แคปชัน และวางแผนโพสต์ **แต่บทต้องผ่านสไตล์ใน `ohm_sound_style.md` เสมอ**
  - สกิลที่พาไปใช้บริการภายนอก (AI video เช่น `kling` `veo-3` `runway` `luma` `heygen` `synthesia`, เพลง AI `suno` `ai-music-and-sound`, รูป AI `flux` `ideogram` `nano-banana`, `ai-voiceover`) **ห้ามใช้แทนวิธีผลิตหลัก** ของช่อง และมีค่าใช้จ่าย ต้องขอผู้ใช้ก่อน
    `voice-direction` / `ai-voiceover` ใช้ได้แค่เป็นแนวคิดการกำกับ ห้ามเปลี่ยนเสียงหรือโมเดลที่ล็อกไว้

> **ลำดับความสำคัญ:** ถ้าวิธีการของ Skill ใดขัดกับ "กฎที่ห้ามละเมิด" ด้านบน ให้ทำตามกฎของ OHM STORY เสมอ
> เช่น take-one, explainroo, argo และ make-the-film สร้างเสียงพากย์ได้ แต่ OHM ใช้**เสียงประจำช่อง "Ohm - Thai Storyteller & Explainer" เท่านั้น** (สกิล `ohm-voice`)
> และไม่ใส่ซับ ยกเว้นผู้ใช้ขอ; Skill ที่ทำ motion graphics แบบเว็บ/แบรนด์ ให้ใช้เป็นส่วนเสริม (infographic, title)
> ไม่ใช่แทนภาพแอนิเมชันตัวละครโอม

## ข้อจำกัดของเครื่อง cloud
- ไม่มี GPU: engine เรนเดอร์ด้วย CPU ประมาณ 0.7 วินาทีต่อเฟรม ให้เรนเดอร์ช็อตแบบขนานในเบื้องหลัง
- เครือข่ายเปิดให้แค่ GitHub, npm และ PyPI
- เซสชันใหม่ต้องรัน `cd engine && npm install` ก่อนเรนเดอร์ครั้งแรก
- ไฟล์ที่ไม่ได้ commit จะหายเมื่อเซสชันจบ: commit งานสำคัญลง repo เสมอ
  ไฟล์วิดีโอใหญ่ไม่ต้อง commit เพราะ `episodes/**/renders/` อยู่ใน .gitignore

## เอกสารอ้างอิง
- รายงานค้นคว้า Skills: `docs/research/2026-12-16_skills_research.md` (มีแผนเฟส 1–3)
