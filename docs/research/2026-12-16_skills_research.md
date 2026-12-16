# OHM STORY: รายงานค้นคว้า Claude Code Skills สำหรับผลิตวิดีโอ

**วันที่:** 16 ธ.ค. 2026 · **ประเภท:** Research only ไม่ได้ติดตั้งอะไรจากรายงานนี้
**วิธีตรวจ:** โคลน repo จาก GitHub จริงทุกตัว แล้วอ่าน `SKILL.md`, README และ LICENSE ด้วยตัวเอง
วันที่ในตารางคือวันที่ commit ล่าสุด ณ วันที่ตรวจ

> **ข้อจำกัดของการตรวจ:** เซสชันนี้เรียก GitHub API ของ repo คนอื่นไม่ได้ เลย**ไม่ได้ตรวจจำนวนดาว (stars)**
> ส่วนข้อมูลราคาและคุณภาพผลลัพธ์จริง ยังไม่ได้ทดสอบ ข้อไหนยืนยันไม่ได้จะเขียนกำกับไว้ว่า "ยังไม่ยืนยัน"

---

## สรุปสั้น (อ่านตรงนี้ก่อน)

1. **ไม่มี Skill ตัวไหนทำวิดีโอสไตล์ Roblox ให้ได้ทันที** คุณภาพภาพขึ้นอยู่กับ**โมเดลสร้างวิดีโอ** เช่น Kling, Seedance, LTX
   Skill เป็นแค่ตัวช่วยวางแผน เขียน prompt สั่งงาน และตัดต่อ
2. **ชุดที่เหมาะที่สุดมี 3 ชุดหลัก**
   - **fal-ai-community/skills:** ภาพ วิดีโอ ตัวละคร และ storyboard
   - **heygen-com/hyperframes:** ตัดต่อ, Motion Graphics และ Infographic
   - **elevenlabs/skills:** ถอดเสียงพร้อม timestamp, เพลง และ Sound Effects
3. **งานมิกซ์เสียงและตัดต่อพื้นฐานทำได้แล้ววันนี้ ไม่ต้องติดตั้งอะไร** เพราะเครื่องนี้มี FFmpeg 6.1 ที่มีฟิลเตอร์
   `loudnorm`, `sidechaincompress` (ลดเสียงเพลงอัตโนมัติตอนมีเสียงบรรยาย), `xfade`, `lut3d` และ `zoompan` ครบ
4. **สิ่งที่ขวางอยู่ไม่ใช่ Skill** แต่เป็น **API key และเครือข่าย** ตอนนี้เครื่อง cloud นี้ต่อกับ fal.ai, ElevenLabs
   และ Hugging Face ไม่ได้ ต้องเปิดสิทธิ์ก่อน และบริการพวกนี้คิดเงินตามการใช้งาน
5. **ควรสร้าง Skill เฉพาะของ OHM STORY เอง 3–4 ตัว** เช่น ตรวจความเหมือนของโอม, แปลงบทไทยเป็น Shot List
   และสูตรมิกซ์เสียง เพราะไม่มีของสำเร็จรูปที่ตรงกับงานนี้

---

## ส่วนที่ 6: ระบบปัจจุบัน (ตรวจก่อนเสนอ)

| ประเภท | มีอยู่แล้ว | หมายเหตุ |
|---|---|---|
| Skills ใน repo | Superpowers, Impeccable, Task Observer, Find Skills | ติดตั้งแล้วตามคลิป ใช้กับงานทั่วไป ไม่ใช่งานวิดีโอ |
| Skills ในตัว Claude | skill-creator, dataviz, pdf, docx, pptx, xlsx | **skill-creator** ใช้สร้าง Skill เฉพาะของ OHM ได้เลย |
| เครื่องมือในเครื่อง | FFmpeg 6.1.1, Python 3.13, Node 22, ImageMagick, Chromium + Playwright | พอสำหรับตัดต่อ มิกซ์เสียง และเรนเดอร์ HTML เป็นวิดีโอ |
| Python libs | numpy, Pillow | **ยังไม่มี** whisper, librosa, moviepy, opencv และ torch |
| ฮาร์ดแวร์ | CPU 4 คอร์, RAM 15 GB, **ไม่มี GPU** | รันโมเดลสร้างภาพหรือวิดีโอในเครื่องไม่ได้ |
| เครือข่าย | GitHub, npm, PyPI | **ต่อไม่ได้:** fal.ai, ElevenLabs, Hugging Face, Kling, Modal |
| ข้อมูลโปรเจกต์ | ภาพอ้างอิงและเอกสารประจำตัวโอม | อยู่ที่ `characters/ohm/` |

---

## ส่วนที่ 1: Skills และเครื่องมือที่ค้นพบ

### 1.1 Claude/Agent Skills (ติดตั้งเป็น Skill ได้โดยตรง)

| Repo | Skills ที่เกี่ยวข้อง | อัปเดต | License | ต้องใช้ |
|---|---|---|---|---|
| [fal-ai-community/skills](https://github.com/fal-ai-community/skills) | character-design, character-sheet, storytelling, cinematography, fal-shot-craft, fal-video-generation, storyboard-to-short-film, fal-audio-generation, fal-motion-graphics, video-compositing, h3-cinematic-prompter (รวม 36 skills) | 2026-12-03 | MIT | บัญชีและ API key ของ fal.ai (จ่ายตามใช้) |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | hyperframes, motion-doctrine, media-use, captions-overlay, style-sampling, reverse-any-video | 2026-12-16 | Apache-2.0 | Node ≥ 22.19 และ Chrome; บางฟีเจอร์ของ media-use ใช้ HeyGen แต่มีทางเลือกที่เป็นเครื่องมือฟรีในเครื่อง |
| [elevenlabs/skills](https://github.com/elevenlabs/skills) | speech-to-text (Scribe v3), music, sound-effects, text-to-speech | 2026-12-15 | MIT | API key ของ ElevenLabs |
| [browser-use/video-use](https://github.com/browser-use/video-use) | video-use (ตัดต่อด้วยการคุย), manim-video | 2026-10-08 | MIT | ElevenLabs API key, FFmpeg |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | ระบบผลิตวิดีโอครบวงจร มีกว่า 100 skills เช่น character-animation-qa, kling-official, seedance, music-to-video, ffmpeg, comfyui และมี storyboard ให้อนุมัติทีละฉาก | 2026-12-15 | **AGPL-3.0** | Python 3.10+ และ API key หลายเจ้า; ระบบใหญ่และหนัก |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | remotion-best-practices, remotion-render, remotion-captions, remotion-multimedia | 2026-12-14 | ดู [Remotion License](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md): ฟรีสำหรับบุคคลและบริษัทเล็ก | Node, React |
| [digitalsamba/claude-code-video-toolkit](https://github.com/digitalsamba/claude-code-video-toolkit) | ffmpeg, video-design (กฎดีไซน์ 9:16 และ contact sheet), acestep (เพลง), ltx2 (วิดีโอ), blender, moviepy | 2026-12-16 | MIT | GPU บน cloud ผ่าน Modal หรือ RunPod สำหรับโมเดล AI |
| [anthropics/skills](https://github.com/anthropics/skills) | skill-creator, canvas-design, algorithmic-art | 2026-12-04 | Apache-2.0 (บาง skill เป็น source-available) | **ซ้ำกับของที่มีแล้ว** (skill-creator) |

### 1.2 เครื่องมือ Open Source (ใช้เป็น Tool ใน pipeline)

| หมวด | Repo | อัปเดต | License | ใช้ทำอะไรกับ OHM STORY |
|---|---|---|---|---|
| ถอดเสียงไทย | [biodatlab/thonburian-whisper](https://github.com/biodatlab/thonburian-whisper) | 2026-04-02 | MIT | Whisper ที่ปรับมาเพื่อภาษาไทยโดยเฉพาะ (WER 7.42% สำหรับรุ่น medium บน CommonVoice 13 ตามที่ README ระบุ) ใช้ฟรีในเครื่อง |
| ถอดเสียง | [SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper) | 2026-11-12 | MIT | รัน Whisper เร็วขึ้นบน CPU ได้ |
| Timestamp ระดับคำ | [m-bain/whisperX](https://github.com/m-bain/whisperX) | 2026-11-21 | BSD-2 | ⚠️ ในโค้ดไม่พบโมเดล alignment ภาษาไทยแบบตั้งค่าไว้ให้ ต้องหามาใส่เอง |
| ตัดประโยคไทย | [PyThaiNLP/pythainlp](https://github.com/PyThaiNLP/pythainlp) | 2026-12-16 | Apache-2.0 | ตัดคำและตัดประโยคไทยจากบท เพื่อใช้แบ่งฉาก |
| จังหวะเพลง | [librosa/librosa](https://github.com/librosa/librosa) | 2026-12-14 | ISC | หา beat และ tempo เพื่อตัดภาพให้ตรงจังหวะเพลง |
| ระดับเสียง | [slhck/ffmpeg-normalize](https://github.com/slhck/ffmpeg-normalize) | 2026-12-15 | MIT | ปรับความดังให้ได้มาตรฐานแพลตฟอร์ม (ใช้ `loudnorm` ของ FFmpeg ที่มีอยู่แล้วแทนได้) |
| ตรวจคุณภาพ | [Breakthrough/PySceneDetect](https://github.com/Breakthrough/PySceneDetect) | 2026-12-05 | BSD-3 | ตรวจจุดเปลี่ยนฉากและความยาวช็อต ใช้ในขั้น QC |
| ตัดต่อด้วยโค้ด | [Zulko/moviepy](https://github.com/Zulko/moviepy) | 2026-08-26 | MIT | ประกอบคลิปด้วย Python |
| Infographic/Diagram | [ManimCommunity/manim](https://github.com/ManimCommunity/manim) | 2026-11-30 | MIT | แผนภาพ คณิต และกระบวนการ เหมาะกับเรื่องให้ความรู้ |
| วิดีโอ AI (open) | [Lightricks/LTX-Video](https://github.com/Lightricks/LTX-Video), [Wan-Video/Wan2.2](https://github.com/Wan-Video/Wan2.2), [Tencent-Hunyuan/HunyuanVideo](https://github.com/Tencent-Hunyuan/HunyuanVideo) | 2026-09 ถึง 2026-11 | Apache-2.0 / ดู repo | ต้องมี GPU แรง ใช้เป็นตัวทดลองเท่านั้น |
| Workflow ภาพ/วิดีโอ | [comfyanonymous/ComfyUI](https://github.com/comfyanonymous/ComfyUI) | 2026-12-15 | GPL-3.0 | ต้องมี GPU |
| เพลง AI (open) | [Stability-AI/stable-audio-tools](https://github.com/Stability-AI/stable-audio-tools) | 2026-05-26 | MIT (โค้ด) | น้ำหนักโมเดลต้องยอมรับเงื่อนไขบน Hugging Face; ยังไม่ได้ตรวจสิทธิ์เชิงพาณิชย์ |
| เพลง AI (open) | [facebookresearch/audiocraft](https://github.com/facebookresearch/audiocraft) | 2025-03-13 | MIT (โค้ด) | ⛔ **น้ำหนักโมเดลเป็น CC-BY-NC 4.0 ห้ามใช้เชิงพาณิชย์** ไม่เหมาะกับช่องที่สร้างรายได้ |
| ความเหมือนตัวละคร (เก่า) | [HVision-NKU/StoryDiffusion](https://github.com/HVision-NKU/StoryDiffusion), [ToTheBeginning/PuLID](https://github.com/ToTheBeginning/PuLID), [tencent-ailab/IP-Adapter](https://github.com/tencent-ailab/IP-Adapter) | 2024–2025 | Apache-2.0 | เน้นหน้าคนจริง ไม่ใช่ตัวทรงบล็อก และต้องใช้ GPU |
| สร้างคลิปสั้นอัตโนมัติ | [harry0703/MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo), [RayVentura/ShortGPT](https://github.com/RayVentura/ShortGPT), [gyoridavid/short-video-maker](https://github.com/gyoridavid/short-video-maker), [SamurAIGPT/AI-Youtube-Shorts-Generator](https://github.com/SamurAIGPT/AI-Youtube-Shorts-Generator) | หลากหลาย | MIT | ใช้ภาพสต็อกหรือตัดคลิปจากวิดีโอยาว **ไม่ตรงกับงานแอนิเมชันตัวละคร** |

> repo ที่ค้นแล้ว**ไม่พบ:** `replicate/replicate-mcp-server` จึงตัดออกจากรายงาน

---

## ส่วนที่ 7: จัดกลุ่มและให้คะแนน

เกณฑ์ให้คะแนน (เต็ม 10): ประโยชน์ต่อ OHM, ความน่าเชื่อถือ, เข้ากับระบบ, ใช้ง่าย และความคุ้มค่า

### A: Essential (จำเป็น)
| Skill/Tool | คะแนน | เหตุผล |
|---|---|---|
| fal-ai-community/skills (เลือกบางตัว) | **9** | ครอบคลุมหมวด A, B, C, D, I ในชุดเดียว มีทั้งการทำ character sheet, การรักษาความต่อเนื่องของตัวละคร และ storyboard ไปถึงหนังสั้น |
| heygen-com/hyperframes | **9** | ตัดต่อ, motion graphics, infographic, Apache-2.0; มี motion-doctrine ที่ทำให้หลายฉากต่อกันเหมือนกล้องเคลื่อนต่อเนื่อง ซึ่งตรงกับข้อ "ห้ามดูเหมือนสไลด์" |
| elevenlabs/skills (speech-to-text, music, sound-effects) | **8.5** | ครอบคลุมหมวด E และ F; ทางการ (official); ต้องตรวจว่าแผนที่จ่ายอนุญาตใช้เชิงพาณิชย์ |
| FFmpeg (มีอยู่แล้ว) | **9** | มิกซ์เสียง, ducking, transition, color LUT, export 9:16 ไม่ต้องติดตั้งเพิ่ม |
| Thonburian Whisper + faster-whisper | **7.5** | ถอดเสียงไทยฟรีในเครื่อง ใช้แทนหรือใช้คู่กับ ElevenLabs ได้ |

### B: Quality Enhancement (ยกระดับคุณภาพ)
| Skill/Tool | คะแนน | เหตุผล |
|---|---|---|
| browser-use/video-use | 7.5 | ตัดต่อด้วยการคุย มี color grade อัตโนมัติ แต่ทับซ้อนกับ HyperFrames |
| calesthio/OpenMontage | 7.5 | สถาปัตยกรรมดีที่สุด มี storyboard ให้อนุมัติ และ character-animation-qa แต่เป็น AGPL ระบบใหญ่ และมี skill ที่ซ้ำกับ HyperFrames/Remotion |
| digitalsamba/claude-code-video-toolkit (video-design) | 7 | กฎดีไซน์ 9:16 และวิธีวิจารณ์งานด้วย contact sheet |
| PyThaiNLP | 7 | ตัดประโยคไทยเพื่อแบ่งฉาก |
| librosa | 6.5 | ตัดภาพตามจังหวะเพลง |
| remotion-dev/skills | 7 | ทางเลือกแทน HyperFrames **ควรเลือกใช้แค่อย่างเดียว** |
| PySceneDetect | 6 | ใช้ในขั้น QC |

### C: Experimental (ทดลองในอนาคต)
| Skill/Tool | คะแนน | เหตุผล |
|---|---|---|
| LTX-Video / Wan2.2 / HunyuanVideo | 5 | ฟรีแต่ต้องมี GPU (เช่นเช่าผ่าน Modal) ยังไม่ทราบว่าทำสไตล์บล็อก 3D ได้ดีแค่ไหน |
| ACE-Step (ผ่าน digitalsamba) | 5.5 | เพลงจากโมเดล open ยังไม่ได้ตรวจ license ของโมเดล |
| Manim | 5.5 | แผนภาพดี แต่สไตล์ไม่เข้ากับ Roblox 3D |
| ComfyUI | 4.5 | ทรงพลังแต่ต้องใช้ GPU และต้องดูแลเยอะ |
| StoryDiffusion / PuLID / IP-Adapter | 3 | เก่า เน้นหน้าคนจริง |
| MoneyPrinterTurbo / ShortGPT / short-video-maker | 2 | ไม่ตรงงาน |
| audiocraft (MusicGen) | 2 | ⛔ ห้ามใช้เชิงพาณิชย์ |

---

## ส่วนที่ 7.2: 10 อันดับที่เหมาะกับ OHM STORY ที่สุด

| # | Skill/Tool | ใช้ในขั้น | คะแนน |
|---|---|---|---|
| 1 | fal: **character-sheet + character-design** | ออกแบบโอมและล็อกความเหมือน | 9 |
| 2 | **HyperFrames** (hyperframes + motion-doctrine) | ตัดต่อ, motion graphics | 9 |
| 3 | fal: **storytelling + cinematography + fal-shot-craft** | Storyboard, prompt รายช็อต | 9 |
| 4 | fal: **fal-video-generation** (image-to-video) | สร้างคลิปแอนิเมชัน | 8.5 |
| 5 | ElevenLabs: **speech-to-text** | Timestamp ของเสียงบรรยาย | 8.5 |
| 6 | ElevenLabs: **music + sound-effects** | ดนตรีและ SFX | 8.5 |
| 7 | **FFmpeg** (loudnorm, sidechaincompress, xfade, lut3d) | มิกซ์เสียง, color, export | 9 |
| 8 | **Thonburian Whisper** | ถอดเสียงไทยฟรี (สำรอง) | 7.5 |
| 9 | HyperFrames: **media-use** | จัดการสื่อ, color grade, วางเสียง | 7.5 |
| 10 | OpenMontage: แนวคิด **character-animation-qa** และ storyboard approval gate | QC และจุดที่มนุษย์ตรวจ | 7.5 |

## ส่วนที่ 7.3–7.8: แยกตามหัวข้อ

**3. แก้ปัญหาคุณภาพวิดีโอโดยตรง**
- fal character-design ใช้รักษาหน้าตาเดิม (identity-preserving edits) และพาตัวละครจากภาพไปเป็นวิดีโอ
- fal-shot-craft ใช้เขียน action ทางกายภาพ กล้องที่เคลื่อนอย่างมีเหตุผล และจุดยึดความต่อเนื่อง (continuity anchors)
- HyperFrames motion-doctrine ทำให้ไม่ดูเหมือนสไลด์

**4. เพลงและ Sound Design**
- ElevenLabs music และ sound-effects
- fal-audio-generation
- FFmpeg `sidechaincompress` ลดเสียงเพลงอัตโนมัติตอนมีเสียงบรรยาย และ `loudnorm` ปรับความดังให้ได้มาตรฐาน
- ACE-Step (ทดลอง)
- ⚠️ ตรวจสิทธิ์เชิงพาณิชย์ของทุกแหล่งก่อนใช้ และไม่ใช้ MusicGen

**5. Infographic และ Motion Graphics**
- HyperFrames รองรับชาร์ต แผนที่ title card และ overlay
- fal-motion-graphics
- Remotion (ทางเลือก)
- Manim สำหรับแผนภาพ

**6. ตัดต่อแบบมืออาชีพ**
- HyperFrames
- video-use ตัดต่อจาก transcript และทำ color grade
- digitalsamba video-design วิจารณ์งานด้วย contact sheet
- FFmpeg

**7. ทำงานอัตโนมัติ**
- OpenMontage เป็น pipeline ครบวงจร
- fal storyboard-to-short-film เรนเดอร์ทุกช็อต ประกอบภาพกับเสียง และตรวจตัวสุดท้าย

**8. ซ้ำกับระบบปัจจุบัน**
- anthropics/skill-creator มีอยู่แล้วในตัว
- OpenMontage มี hyperframes, remotion และ ffmpeg ฉบับของตัวเองอยู่ข้างใน ถ้าลงคู่กับ HyperFrames จะซ้ำ
- digitalsamba มี remotion-official ซ้ำกับ remotion-dev/skills
- fal video-compositing ทับซ้อนกับ HyperFrames
- **ข้อแนะนำ:** เลือกตัวเรนเดอร์เพียงตัวเดียวคือ HyperFrames

---

## ส่วนที่ 7.9: ข้อจำกัดและสิ่งที่ยังทำไม่ได้

1. **ไม่มี GPU** ในเครื่อง cloud นี้ สร้างภาพหรือวิดีโอได้ผ่านบริการภายนอกเท่านั้น
2. **เครือข่ายถูกจำกัด** ต้องเปิดโดเมนของ fal.ai, ElevenLabs และ Hugging Face ก่อน
3. **มีค่าใช้จ่าย** fal และ ElevenLabs คิดเงินตามการใช้ ราคายังไม่ได้ตรวจ
4. **คำว่า "Roblox" ใน prompt** บางโมเดลอาจกรองหรือไม่เข้าใจ (ยังไม่ยืนยัน) ควรใช้คำบรรยายแทน เช่น
   `blocky 3D avatar, square head` ซึ่งเอกสารประจำตัวโอมใช้อยู่แล้ว
5. **Timestamp ระดับคำภาษาไทย** whisperX ไม่มีโมเดลไทยให้ตั้งแต่แรก ต้องใช้ ElevenLabs Scribe
   หรือใช้ timestamp ระดับประโยคแทน (ยังไม่ได้ทดสอบความแม่นของภาษาไทย)
6. **ความเหมือนของตัวละครทรงบล็อก** ทุกวิธีเป็นการ "ช่วย" ไม่ใช่ "รับประกัน" ยังต้องให้มนุษย์ตรวจทุกช็อต
7. **ไม่ได้ตรวจ stars** และไม่ได้ทดสอบรันจริง

## ส่วนที่ 7.10: ข้อเสนอแนะ

1. สร้าง **`CLAUDE.md`** ใน repo ให้เป็นคู่มือหลักของ pipeline: กฎของโอม, 9:16, ไม่ใส่ซับ และจุดที่ต้องหยุดให้ตรวจ
2. สร้าง **Skill เฉพาะ OHM** ด้วย skill-creator ที่มีอยู่แล้ว
   - `ohm-storyboard`: บทหรือเสียงภาษาไทย → ฉาก → Shot List → prompt ที่ผูกกับเอกสารประจำตัวโอม
   - `ohm-character-check`: เทียบเฟรมกับภาพอ้างอิงโอมตาม checklist
   - `ohm-audio-mix`: สูตร FFmpeg สำหรับเสียงบรรยาย + เพลง + SFX แบบ ducking และปรับความดังตามมาตรฐาน
   - `ohm-qc-export`: ตรวจความยาว ความละเอียด เสียงพีค และ export 9:16
3. ทำ **"ภาพเริ่มต้นรายช็อต" (start frame)** จากภาพอ้างอิงโอมก่อนทุกครั้ง แล้วค่อยทำ image-to-video
   วิธีนี้คุมความเหมือนได้ดีกว่าสร้างวิดีโอจากข้อความอย่างเดียว

---

## ส่วนที่ 8: Production Pipeline ที่เสนอ

| # | ขั้นตอน | Skill / Tool | รับเข้า | ส่งออก | ส่งต่อ | มนุษย์ตรวจ | ใช้ร่วมกันได้จริง? |
|---|---|---|---|---|---|---|---|
| 1 | Script Analysis | Claude + PyThaiNLP + fal storytelling | บทไทย (.txt) | โครงเรื่อง, อารมณ์รายช่วง (JSON) | 3 | ✅ อนุมัติโครง | ✅ ข้อความล้วน |
| 2 | Audio Analysis | ElevenLabs speech-to-text หรือ Thonburian Whisper + FFmpeg `silencedetect` | ไฟล์เสียงบรรยาย (.wav/.mp3) | Transcript + timestamp | 3, 9 | – | ✅ ต้องทดสอบความแม่นภาษาไทย |
| 3 | Storyboard | fal storytelling + cinematography + fal-shot-craft | 1 + 2 + เอกสารประจำตัวโอม | Shot List (ความยาวช็อตตรงกับ timestamp), prompt รายช็อต | 4, 5, 6 | ✅ **จุดสำคัญ** | ✅ |
| 4 | Character Design | fal character-sheet / character-design | ภาพอ้างอิงโอม | ภาพโอมตามท่าทางและมุมที่ต้องใช้ | 6 | ✅ ตรวจหน้าและชุด | ⚠️ ต้องใช้ FAL_KEY |
| 5 | Scene Design | fal cinematography | Shot List | ภาพฉากและแสง | 6 | ✅ | ⚠️ FAL_KEY |
| 6 | Image/Video Generation | fal-video-generation (image-to-video) | start frame + prompt | คลิป MP4 รายช็อต | 9 | ✅ ตรวจทุกคลิป | ⚠️ FAL_KEY และมีค่าใช้จ่าย |
| 7 | Music & SFX | ElevenLabs music + sound-effects | อารมณ์รายช่วง (1) + timestamp | เพลง + SFX (.mp3) | 10 | ✅ ฟังและตรวจสิทธิ์ | ⚠️ ELEVENLABS key |
| 8 | Infographic | HyperFrames | ข้อมูลที่ควรแสดง (จาก 1) | overlay และคลิปกราฟิก | 9 | ✅ | ✅ Node + Chromium มีแล้ว |
| 9 | Professional Editing | HyperFrames (+ FFmpeg) | คลิป 6, 8 + timestamp 2 | วิดีโอตัดต่อ (ยังไม่มิกซ์เสียง) | 10 | ✅ ดูจังหวะ | ✅ |
| 10 | Audio Mixing | FFmpeg `sidechaincompress` + `loudnorm` | เสียงบรรยาย + เพลง + SFX | เสียงมิกซ์เสร็จ | 11 | ✅ ฟัง | ✅ มีแล้วในเครื่อง |
| 11 | Quality Control | ffprobe + PySceneDetect + contact sheet + checklist โอม | วิดีโอ + เสียง | รายงาน QC | 12 | ✅ **อนุมัติขั้นสุดท้าย** | ✅ |
| 12 | Final Export | FFmpeg | วิดีโอ + เสียง | MP4 แนวตั้ง 9:16 1080×1920 H.264/AAC | เผยแพร่ | – | ✅ |

**จุดที่ต้องตรวจว่าต่อกันได้จริง:** รูปแบบ Shot List (ขั้น 3) ต้องกำหนดเป็น JSON schema เดียวที่ทุกขั้นอ่านได้
ส่วนนี้ไม่มี Skill ไหนทำให้ ต้องเขียนเองใน `ohm-storyboard`

---

## ส่วนที่ 9: ชุดที่แนะนำ และแผนติดตั้งเป็นเฟส (ยังไม่ติดตั้ง)

### ชุดที่แนะนำให้ติดตั้งเป็นลำดับแรก
1. `heygen-com/hyperframes`: ติดตั้งได้ทันที ไม่ต้องใช้ key
2. `fal-ai-community/skills`: เลือกเฉพาะ character-sheet, character-design, storytelling, cinematography, fal-shot-craft, fal-video-generation
3. `elevenlabs/skills`: เลือกเฉพาะ speech-to-text, music, sound-effects

### แผนเป็นเฟส
| เฟส | ทำอะไร | ค่าใช้จ่าย | ต้องการจากคุณ |
|---|---|---|---|
| **0 (ทำได้เลย)** | `CLAUDE.md`, Skill `ohm-audio-mix` และ `ohm-qc-export` ด้วย FFmpeg, ติดตั้ง HyperFrames | ฟรี | อนุมัติ |
| **1** | ติดตั้ง fal skills และ ElevenLabs skills ที่เลือกไว้ + Skill `ohm-storyboard` | จ่ายตามใช้ | สมัครบัญชี fal.ai และ ElevenLabs, ใส่ API key, อนุญาตโดเมน |
| **2** | ทดลองทำ 1 เรื่องเต็มกับไฟล์เสียงจริง แล้วสร้าง `ohm-character-check` | ตามการใช้ | ไฟล์เสียงบรรยายตัวอย่าง 1 ไฟล์ |
| **3 (ทดลอง)** | ลองโมเดล open (LTX-2, ACE-Step) ผ่าน GPU บน cloud และเลือกบางส่วนจาก OpenMontage | มีค่า GPU | บัญชี Modal หรือ RunPod |

### สิ่งที่ควรทำก่อน เพื่อให้คุณภาพดีขึ้นชัดเจน
1. **ล็อกโอมด้วยชุดภาพมาตรฐาน:** มุมหน้า ข้าง หลัง และสีหน้าหลักประมาณ 6 แบบ ไว้เป็นต้นทางของทุก start frame
2. **ใช้ Shot List ที่ผูกกับ timestamp เสียง** เพื่อให้ภาพเปลี่ยนตรงกับเสียงบรรยาย
3. **ใช้สูตรมิกซ์เสียงมาตรฐาน** (ducking และปรับความดัง) เพื่อให้ทุกคลิปฟังเป็นมืออาชีพเท่ากัน
