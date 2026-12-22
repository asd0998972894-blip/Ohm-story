# แนว 2: Spin Battle (ต่อสู้วงล้อสุ่ม)

ช่องเดียวกับ OHM STORY ใช้**เสียงพากย์และสไตล์การเล่าของช่อง**เหมือนกัน (`characters/ohm/voice/ohm_sound_style.md`)
แต่ตัวละคร กติกา เพลง และฉากของแนวนี้อยู่ในโฟลเดอร์นี้ทั้งหมด

## แนวคิด
หมุนวงล้อสุ่มของให้ทั้งสองฝ่าย (แบ่งจอซ้าย/ขวา) ได้อะไรร่างกายเปลี่ยนทันที แล้วเอามาสู้กันตามกฎที่สมเหตุสมผล
**ผลสุ่มจริง ห้ามสุ่มใหม่** แม้โอมจะแพ้ (ตอบคอมเมนต์ "เจ้าของช่องเลยชนะ")

## ตัวละคร (ล็อกชุดแล้ว)
| ตัวละคร | โทน | โค้ด | คู่มือ |
|---|---|---|---|
| **โอม** | ดำ | `createOhm()` | `characters/ohm/ohm_character_bible.md` |
| **เรด** คู่ปรับ | **ขาว** + แดง | `createRival()` (EP1 ใช้ `{style:'ep1'}`) | `formats/spin_battle/characters/red/red_character_bible.md` |
| **คนดู** ผู้ท้าชิงจากคอมเมนต์ | มืด ฮู้ด + นีออน 1 สี | `createViewer({ name, accent })` | `formats/spin_battle/characters/viewer/viewer_character_bible.md` |
ภาพเทียบสามตัว: `formats/spin_battle/characters/cast_lineup_front.png`

## กติกา v2 (อนุมัติแล้ว)
รายละเอียดเต็ม: `episodes/2026-12-17_spin_battle_ep2/format.md` · โค้ด: `engine/lib/gacha.js`
- 5 วง × 10 ช่อง: **เผ่า · พลัง · อาวุธ · คู่หู · ท่าไม้ตาย**
- โอกาส: ธรรมดา 62% · ดี 26% · แรร์ 10% · ตำนาน 2% (ช่องบนวงล้อกว้างตามโอกาสจริง `engine/lib/wheel_face.js`)
- การันตี: ใครยังไม่ได้แรร์ครบ 4 วง วงที่ 5 หมุนเฉพาะแรร์/ตำนาน
- seed สุ่มจริงจาก crypto บันทึกไว้ ใครรันซ้ำได้ผลเดิม · ไฟต์เฉลี่ย 11 รอบ · ทดสอบความยุติธรรม `engine/sim_gacha.mjs`

## ขั้นตอนผลิตต่อตอน (⏸ = รอผู้ใช้อนุมัติ)
โฟลเดอร์งาน `episodes/<YYYY-MM-DD>_spin_battle_epN/` และโค้ดช็อต `engine/episodes/spin_battle_epN/`
1. **สุ่มจริง** `cd engine && node roll.mjs ../episodes/<ตอน> --names โอม,เรด` → `roll.json` + `roll.txt` (ห้ามสุ่มซ้ำ)
   ทดลองเล่นใช้ `--trial` (ไม่นับเป็นผลจริง)
2. **บท** จากผลสุ่มและบันทึกการต่อสู้ ตามสูตรใน `formats/spin_battle/SOUND.md` → `script.md` ⏸
3. **เสียงพากย์** สกิล `ohm-voice` (บอกเครดิตโดยประมาณก่อน) → `audio/vo/` + `engine/episodes/<ตอน>/vo_cues.js`
4. **ช็อตวงล้อแบบแบ่งจอ** ต้นแบบ `engine/episodes/spin_battle_ep1/wheel_split.js`
   (v2: หน้าวงล้อ 10 ช่องแบบถ่วงน้ำหนัก `drawWeightedFace`, ได้อะไรเปลี่ยนร่างทันที)
5. **ช็อตต่อสู้** ต้นแบบ `fight.js` (v2: มีหลอดเลือด, 50–70 วินาที, เล่นตามบันทึกไฟต์) แล้วฉากปิดท้ายชวนติดตาม
   ฉากลานต่อสู้ใช้ `createArena()` จาก `engine/lib/arena.js` (สไตล์มาตรฐาน Toon World โทนพลบค่ำ) ทุกตอน
   พรีวิว `--sheet` ก่อนเรนเดอร์จริงเสมอ ⏸
6. **ซับ** (แนวนี้ผู้ใช้ขอให้ใส่) `createSubs` วางต่ำ ตัวเล็ก ไม่บังหน้า
7. **เพลง/SFX + มิกซ์** คัดลอก `episodes/2026-12-17_spin_battle_ep1/audio/build_audio.py` แล้วแก้เวลา → `mix.wav` ⏸
8. **QC + export** สกิล `ohm-qc-export` → `final.mp4`
9. **เผยแพร่** `publish.md` (ชื่อคลิป คำบรรยาย แฮชแท็ก **ใส่ seed ในคำบรรยาย**) + ปก `thumbnail/thumb.html` → `cover.jpg`

## ตอนที่ทำแล้ว
| ตอน | สถานะ | โฟลเดอร์ |
|---|---|---|
| EP1 (กติกา v1: 5 วง × 8 ช่อง, เรดชุด ep1) | ✅ เสร็จ `final.mp4` | `episodes/2026-12-17_spin_battle_ep1/` |
| EP2 (กติกา v2, เรดชุดขาว) | กติกาอนุมัติแล้ว รอสุ่มจริง | `episodes/2026-12-17_spin_battle_ep2/` |
| EP3 (กติกา v2, **คนดูชื่อแมน VS เรด**, แมนสีเขียว, แมนชนะ) | ✅ เสร็จ `final.mp4` | `episodes/2026-12-22_spin_battle_ep3/` |
