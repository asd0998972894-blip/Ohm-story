# รายชื่อ Skills ทั้งหมดของ OHM STORY

อัปเดต 2026-12-17 · ใช้ประกอบกฎ "การเลือกใช้ Skills" ใน `CLAUDE.md`
สัญลักษณ์: ⭐ ใช้บ่อยในงานโอม · 🔸 ใช้เสริมบางตอน · ⚪ ตัวช่วยทั่วไป / ไม่ใช้กับแอนิเมชันโอม

## 1. สกิลของ OHM เอง (เขียนสำหรับช่องนี้)
| สกิล | ใช้ทำอะไร | ขั้น |
|---|---|---|
| ⭐ `ohm-audio-mix` | มิกซ์เสียงบรรยาย + เพลง + SFX ลดเสียงเพลงอัตโนมัติ (ducking) ที่ −14 LUFS | 10 |
| ⭐ `ohm-qc-export` | ตรวจคุณภาพ ตรวจช็อตที่เป็นภาพนิ่ง และ export 1080×1920 | 11–12 |
| ⭐ `engine/` (ไม่ใช่สกิล แต่เป็นเครื่องมือหลัก) | สร้างโอมและฉาก 3D ด้วย three.js | 4–6 |

## 2. ฉาก 3D (ใช้คู่กับ engine)
| สกิล | ใช้ทำอะไร |
|---|---|
| ⭐ `threejs-lighting` | แสงตาม mood เงา |
| ⭐ `threejs-materials`, `threejs-textures` | พื้นผิววัสดุของฉาก |
| ⭐ `threejs-animation` | ท่าทางและการเคลื่อนไหวของโอม |
| ⭐ `threejs-postprocessing` | bloom ชัดลึก (depth of field) ปรับสี |
| 🔸 `threejs-fundamentals`, `threejs-geometry`, `threejs-shaders`, `threejs-performance` | สร้างวัตถุใหม่ เอฟเฟกต์ น้ำ ไฟ เร่งความเร็วเรนเดอร์ |
| 🔸 `threejs-loaders`, `threejs-asset-pipeline` | โหลดโมเดล 3D จากไฟล์ |
| ⚪ `threejs-interaction`, `threejs-react-three-fiber` | สำหรับเว็บโต้ตอบได้ ไม่ค่อยใช้กับวิดีโอ |
| ⭐ `procedural-landscapes` | ภูเขา น้ำ ท้องฟ้า พืชพรรณ |

## 3. กำกับ วางเรื่อง และตรวจงาน
| สกิล | ใช้ทำอะไร |
|---|---|
| ⭐ `video-director` | วางจังหวะ กำกับ และตรวจวิดีโอที่ทำด้วยโค้ด |
| 🔸 `make-the-film` | วิธีคิดหนังสั้นทั้งเรื่อง (ภาพ + เสียง) |
| 🔸 `take-one` | ทีมโปรดักชันจำลอง 12 ตำแหน่ง (ปิดส่วนเสียงพากย์) |
| 🔸 `taste-skill`, `impeccable` | ตรวจรสนิยมงานดีไซน์ ไม่ให้ดูเป็นงาน AI ทั่วไป |
| ⭐ `earshot`, `real-sound` | ฟังและตรวจเสียง จังหวะดนตรี ความดัง |

## 4. ภาพเคลื่อนไหว / infographic / title
| สกิล | ใช้ทำอะไร |
|---|---|
| ⭐ `hyperframes` (+ `hyperframes-cli`, `hyperframes-registry`, `media-use`, `style-sampling`, `slideshow`, `reverse-any-video`, `figma`, `agent-wrapped`, `remotion-to-hyperframes`) | ตัดต่อ, title, infographic เป็น HTML → MP4 |
| ⭐ `gsap-core`, `gsap-timeline` | ควบคุมจังหวะการเคลื่อนไหวของกราฟิกแบบละเอียด |
| 🔸 `gsap-plugins`, `gsap-utils`, `gsap-performance` | เอฟเฟกต์ตัวหนังสือ วาดเส้น SVG ความลื่น |
| ⚪ `gsap-react`, `gsap-frameworks`, `gsap-scrolltrigger` | สำหรับเว็บ |
| 🔸 `lemo-opuscar` | คลัง 99 สไตล์ เหมาะกับ `brick-toy`, `iso-infographic`, `map-explainer`, `tilt-shift`, `lowpoly-island`, `hd-2d`, `dark-documentary` (ห้ามใช้ TTS / ซับ) |
| 🔸 `remotion-*` (14 ตัว: best-practices, create, render, studio, markup, maps, elements ฯลฯ) | ทำวิดีโอด้วย React ทางเลือกของ HyperFrames (ห้ามซื้อ license, ห้ามซับถ้าไม่ได้ขอ) |
| 🔸 `huashu-motion` | motion graphics / วิดีโออธิบาย |
| 🔸 `rossark-motion-skill` | ทำให้สิ่งของ ธรรมชาติ ไฟ ควัน น้ำ ดูมีชีวิต |
| 🔸 `explainroo`, `argo-guide` | วิดีโออธิบาย (ปิดส่วนเสียงพากย์) |
| 🔸 `reanimate` | ลอกจังหวะ animation จากคลิปตัวอย่าง |
| 🔸 `manim-video` | แอนิเมชันอธิบายแบบคณิตศาสตร์ / กราฟ |
| 🔸 `dataviz` | กราฟและข้อมูลตัวเลข |

## 5. ตัดต่อคลิปคนพูดหน้ากล้อง (ไม่ใช้กับแอนิเมชันโอม)
⚪ `video-use`, `trial-reels`, `behind-the-person`, `explainer`, `split-screen`, `ranking-list`, `storytelling`, `shape-shift`, `picture-stack`, `scene-switch`, `visual-notes`, `orbit-reel`

## 6. ตัวช่วยการทำงานทั่วไป
⚪ `superpowers` (brainstorming, writing-plans, systematic-debugging, verification-before-completion ฯลฯ), `task-observer`, `find-skills`

## ยังไม่ได้ติดตั้ง
Whisper (ต้องโหลดโมเดลจาก host ที่ยังเข้าไม่ได้), ElevenLabs (เสียเงิน), React Bits / Motion Primitives (หน้าเว็บ), Lottie / Anime.js / Motion Canvas / Tone.js (ติดตั้งเมื่อมีงานต้องใช้)
