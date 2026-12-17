# แหล่งที่มาของเสียงและสิทธิ์การใช้

## เสียงบรรยาย
| ไฟล์ | แหล่งที่มา | รายละเอียด | สิทธิ์ |
|---|---|---|---|
| `audio/narration_take1.mp3` (58.2 วิ) | ElevenLabs (ผู้ใช้ขอให้สร้างแทนการอัดเอง) | โมเดล `eleven_v4`, เสียง "Fee - Warm Thai Storyteller" (`b4vqHPFcFt5Q1FqfFhVe`), บทจาก `script.md` | แพ็กเกจ Starter แบบเสียเงิน อนุญาตให้ใช้เชิงพาณิชย์ |
| `audio/narration_take2.mp3` (58.9 วิ) | ElevenLabs | สร้างจากบทและเสียงเดียวกัน แต่จังหวะการพูดต่างกัน | เหมือนเทค 1 |

ค่าใช้จ่าย: ประมาณ 396 เครดิตต่อเทค รวมประมาณ 793 เครดิต

### เสียงโอม (ผู้ใช้ขอให้เปลี่ยนเสียงบรรยายเป็นเสียงโอม)
ใช้ ElevenLabs **Voice Changer** (`eleven_voice_changer_v2`) แปลงเทค 2 (generation `FofMeLfnOxuSMbtFfxWC`, flow `92ei9bYA76ORXIS7DCFH`)
เป็นเสียงใหม่ จังหวะพูดเหมือนเทค 2 ทุกประการ (คลาดไม่เกิน ±0.05 วิ) จึงไม่ต้องตัดภาพหรือซับใหม่
(การออกแบบเสียงใหม่ด้วย Voice Design ถูกระบบ ElevenLabs ปฏิเสธ เพราะขอเสียงเด็กอายุ 15 จึงเลือกจากคลังเสียงแทน)

| ไฟล์ | เสียงจากคลัง ElevenLabs | ความสูงเสียงเฉลี่ย |
|---|---|---|
| `audio/narration_ohm_voice.mp3` (**ใช้ในฉบับจริง ผู้ใช้เลือก**) | **Ohm - Thai Storyteller & Explainer** (`tKtPl8obOBs5uPMei6yN`) | 119 Hz |
| `audio/narration_ohmA_manoon.mp3` (ตัวเลือก) | Manoon - Stable Neutral (`WCHVWs3r01wsWsx6kpey`) | 158 Hz |
| `audio/narration_ohmB_jjstyle.mp3` | JJStyle - Thai Friendly (`6DkDUtuKZc2pLzQEnMQi`) | 144 Hz |
| `audio/narration_ohmC_tinnapob.mp3` | Tinnapob - Calm (`nfciuQZRcRZPE4LdmCw4`) | 120 Hz |

**เสียงโอมประจำช่อง:** ใช้ voice id `tKtPl8obOBs5uPMei6yN` ทุกตอนต่อไป · เสียงเดิม (Fee) 120 Hz · ค่าใช้จ่ายประมาณ 476 เครดิตต่อเสียง รวม 4 เสียงประมาณ 1,900 เครดิต · สิทธิ์: แพ็กเกจ Starter ใช้เชิงพาณิชย์ได้

## เพลงและเอฟเฟกต์เสียง (SFX)
ทุกไฟล์สร้างด้วย **ElevenLabs** ในบัญชีของผู้ใช้ (แพ็กเกจ Starter แบบเสียเงิน **อนุญาตให้ใช้เชิงพาณิชย์**)
อยู่ใน flow `ph3LxoSE02Rm3Gxtui0h` ("OHM no_power - music + sfx") สร้างเมื่อ 2026-12-17 แต่ละเสียงมี 4 แบบให้เลือก (`_v1`–`_v4`)
**ไม่ได้ใช้ MusicGen** และไม่มีเพลงหรือเสียงจากแหล่งอื่น

### เพลง (`audio/music/`, โมเดล `eleven_music_v2_5`, instrumental)
| คิว | ช่วงในคลิป | แบบที่ใช้ | อารมณ์ |
|---|---|---|---|
| M1 | 0.00–5.68 | `M1_v1` | ประกายเวทมนตร์ (celesta/harp) ค่อย ๆ ขึ้น แล้วตัดเงียบทันทีตอน "ไม่มี" |
| M2 | 6.80–18.33 | `M2_v4` | พิธีใหญ่ (brass/timpani) ตัดตอนมือโอมแตะคริสตัล |
| (drone) | 18.33–20.88 | `M6_v4` | เสียงต่ำนิ่ง ๆ ตอนคริสตัลไม่ส่องแสง |
| M3 | 20.88–33.67 | `M3_v3` | เปียโนเศร้า แล้วค่อย ๆ มีความหวัง |
| M4 | 33.67–44.53 | `M4_v3` | กลองไทโกะตึงเครียด ไต่ระดับจนระเบิด |
| M5 | 47.50–54.68 | `M5_v1` | เสียงฮีโร่ค่อย ๆ ดังขึ้น ตัดตอน "หายไป" |
| M6 | 54.68–60.00 | `M6_v3` (+ `M6_v1` โน้ตเปียโนต่ำที่ 56.64) | มืด เงียบ น่ากลัว |
| bass drop | 47.50 | `M5_v2` (กรองเหลือแต่เสียงต่ำ) | จังหวะไฟดับ |

### SFX (`audio/sfx/`, โมเดล `eleven_text_to_sound_v3`)
whoosh, fire_whoomp, crystal_chime, zap, power_down, lamp_flicker, cheer, murmur, mock_laugh, fire_roar,
explosion, heartbeat, snuff, pulse, breakers, backing_steps, wind, stone_steps, gasp
ตำแหน่งและความดังของทุกเสียงอยู่ใน `engine/episodes/no_power/build_audio.py` (สร้าง `audio/cues.csv`, `audio/sfx.csv`)

ค่าใช้จ่าย: เพลงประมาณ 1,660 เครดิต + SFX ประมาณ 344 เครดิต รวมประมาณ 2,000 เครดิต

## ซับไตเติล
ผู้ใช้ขอให้ใส่ซับ ใช้ข้อความจาก `audio_timing.json` (ไม่ได้ใช้ STT) จับเวลาจากช่วงหยุดหายใจในเสียงบรรยาย
ฟอนต์ **Loma Bold** (ชุด TLWG ของ Linux, สัญญาอนุญาต GPL พร้อมข้อยกเว้นเรื่องฟอนต์ ฝังในวิดีโอได้)
ไฟล์ `subtitles.ass` สร้างจาก `engine/episodes/no_power/make_subs.py` + `subs_cues.py`
