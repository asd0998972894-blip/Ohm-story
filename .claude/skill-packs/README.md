# Skill packs จากภายนอก (ติดตั้ง 2026-12-17)

ตัวสกิลอยู่ใน `.claude/skills/<ชื่อสกิล>/` (Claude Code หาสกิลจากที่นั่น)
โฟลเดอร์นี้เก็บ LICENSE, README ต้นฉบับ และไฟล์ประกอบของแต่ละชุด ทุกชุดเป็น **MIT** ใช้เชิงพาณิชย์ได้

| ชุด | ต้นทาง (commit) | สกิล |
|---|---|---|
| Creator Skills (novincode) | github.com/novincode/creator-skills (`4c4caf9`) | 20: creator, story-craft, hook-craft, script-writing, storyboarding, voice-direction, sound-design, motion-design, art-direction, visual-prompting, prompt-engineering, illustration, typography, color-design, packaging, series-bible, creative-ideation, content-research, human-writing, comedy-writing |
| Vyral Content Skills | github.com/vyralcontent/content-skills (`349e495`) | 7: viral-hooks, viral-short-form, viral-short-form-ideas, viral-tiktok-content, viral-youtube-shorts, viral-instagram-reels, viral-captions-and-ctas |
| Meshcode AI Video Skills | github.com/meshcode-ai/skills-video (`e6a7e82`) | 3: video-script, video-shorts, video-packaging |
| Social Media Skills | github.com/social-media-skills/skills (`f28cef2`) | 106 (กลยุทธ์ เขียน วิดีโอ ดีไซน์ เติบโตรายแพลตฟอร์ม เผยแพร่ วิเคราะห์) |

หมายเหตุการติดตั้ง
- novincode: นำมาเฉพาะ `skills/` (ส่วนที่ผู้ทำตั้งใจแจก) ไม่ได้นำสกิลสำหรับผู้ดูแล repo ต้นทาง (`skill-author`, `skill-evaluator` ฯลฯ) และคลังข้อมูล `bank/` มา
- Social Media Skills: ไฟล์ประกอบ `tools/` อยู่ที่ `social-media-skills/tools/` และแก้ลิงก์ในสกิลให้ชี้มาที่นี่แล้ว
- สกิลที่อ้างถึงบริการเสียเงิน/ต้องมี API key (Kling, Veo, Runway, Luma, HeyGen, Synthesia, Suno, Flux, Ideogram, Nano Banana, Opus Clip, CapCut, Canva, Descript, WoopSocial, yt-dlp) ไม่ได้ติดตั้งอะไรเพิ่ม และห้ามใช้จนกว่าผู้ใช้อนุมัติ (กฎข้อ 8)
