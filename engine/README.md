# OHM engine: แอนิเมชัน 3D ของโอมด้วยโค้ด

สร้างวิดีโอ OHM STORY ด้วยโค้ดล้วน: three.js → Chromium แบบ headless → FFmpeg
ไม่ต้องใช้ API key, GPU หรือบริการเสียเงิน และ**โอมหน้าตาเหมือนเดิมทุกเฟรม** เพราะเป็นโมเดลเดียวกัน

## คำสั่ง
```bash
cd engine && npm install            # ครั้งแรกครั้งเดียว (ติดตั้ง three.js)
node render.mjs <shot.js> out.mp4 [--fps 30]       # เรนเดอร์ 1080x1920
node render.mjs <shot.js> sheet.png --sheet 6      # พรีวิวเร็ว 6 เฟรม (ใช้เช็กมุมกล้องและแสงก่อนเรนเดอร์จริง)
node render.mjs <shot.js> still.png --still 2.5    # ภาพนิ่ง ณ วินาทีที่ 2.5
```
ความเร็วบนเครื่อง cloud (CPU) ที่ 1080×1920 (วัด 2026-12-29 หลังเพิ่มรายละเอียดฉาก): ฉากใหญ่กลางแจ้งประมาณ 1.7–3 วินาทีต่อเฟรมต่อหนึ่งงานเรนเดอร์
**ให้รัน 3 งานพร้อมกันเสมอ** (คนละช็อต หรือแบ่งช็อตเดียวด้วย `--from` `--to`) จะเฉลี่ยเหลือประมาณ 0.7 วินาทีต่อเฟรม: คลิปทุ่งหญ้า 9 วินาที (270 เฟรม) ใช้ 3 นาที
คลิป 2 นาทีจึงใช้ประมาณ 40–60 นาที วิธีเร่งอื่น: ลองมุมกล้องด้วย `--sheet` หรือภาพเล็ก (`--w 540 --h 960`) หรือใช้ `--fps 24`

## โครงสร้าง
| ไฟล์ | หน้าที่ |
|---|---|
| `lib/ohm.js` | โมเดลโอม (ชุดล็อกตาม character bible), rig ข้อต่อ, สีหน้า 9 แบบ, ตาเรืองแสง (`face.glow(0..1)`), นาฬิกาเป็นตัวเลือก (`createOhm({ watch: true })`) ผ้าอยู่ใน `lib/ohm_coat.js` หน้าอยู่ใน `lib/ohm_face.js` |
| `lib/sculpt.js` | เครื่องมือปั้น: ผ้ามีรอยพับ (`loft`, `folds`), ช่อผม (`lock`), ตะเข็บ (`stitches`, `seam`), กล่องขอบมน (`rbox`), แสงเงาที่ระบายลงบนผิว (`shade`, `occlude`) **สีอยู่ใน attribute `color` ของ geometry ห้ามลบทิ้ง ไม่งั้นชิ้นนั้นจะดำ** |
| `lib/bodykit.js` | ชิ้นส่วนที่ทุกตัวละครใช้ร่วมกัน: หัวขอบมน, หน้าและสีหน้า (`createFace`), ผม (`messyHair`, `spikyHair`, `dyeHair`), มือมีนิ้ว (`fist`), แขนขา รองเท้า |
| `lib/actions.js` | ท่าทาง (`POSES`), การเดินและวิ่ง (`walk` ก้าวครบรอบ = เดินไป 3.7 หน่วย เท้าจะไม่ไถล), การหายใจ (`idle`), กะพริบตา, easing, keyframe **มือในท่า:** `openR`/`openL: [0..1, หมุนฝ่ามือ, งอข้อมือ]` = แบมือ, `pointR`/`pointL` = ชี้นิ้ว (มือที่ถือของอยู่จะกำเสมอ) |
| `lib/stage.js` | renderer, mood แสง (`mystery`, `day`, `sunset`, `danger`, `interior`, `studio`), พื้นเรียบสำหรับช็อตทดสอบ/ไลน์อัป (`ground`), กล้อง (`cameraAt`, `SHOTS`), bloom, vignette |
| `lib/toonworld.js` | **ฉากมาตรฐานของช่อง: Toon World** (ใช้กับทุกฉาก ดู `docs/style/toon_world_style.md`) สเกลโลก `WORLD = 3` (ประตูสูงกว่าตัวละครนิดหน่อยแบบ Roblox): แสง `toonLighting` (night/day/dusk), ฟ้า `toonSky`, พื้น `toonGround`, ภูเขา `mountains`, ถนนเมือง `street` (ถนนยางมะตอย เส้นจราจร ทางม้าลาย ทางเท้า บ้านสองฝั่ง รถจอด), รถ `car` (sedan/hatch/pickup/van/taxi/police), ปราสาท `castle`, เมือง `village`, ลาน `plaza`, ถนนหิน `roads`, เสาไฟ `lampPosts`, ต้นไม้ `toonTrees`, พุ่มไม้ `bushes`, ฉากสำเร็จรูป `kingdom`, วัสดุ `stoneMat` `roofMat` `cobbleMat`, บรรยากาศ `groundMist` `floaters` `cinematicDOF`, เอฟเฟกต์ `magicCircle` `energyBeam` `vortex` `rift` `lightning` `toonFire` `glowSprite`; ต้องเรียก `tick(t)` ทุกเฟรม ตัวอย่าง: `shots/test_toon_castle_night.js`, `shots/test_toon_village_day.js`, `shots/test_toon_street_day.js`, `shots/test_toon_meadow.js`, `shots/test_toon_arena.js` |
| `lib/flora.js` `lib/masonry.js` `lib/buildings.js` `lib/cars.js` | ข้างในของ `toonworld.js` (import จาก `toonworld.js` ได้เลย): หญ้าเป็นใบ `grassField` ต้นไม้ พุ่มไม้ หิน ภูเขา / งานหินทีละก้อน `Painter` `paveRect` `paveRing` `stoneArch` `stonePillar` / บ้าน ปราสาท ถนน ลาน / รถ 6 แบบ บ้านกับปราสาทเป็นวัตถุ `Detail`: แบบละเอียดสร้างเมื่อกล้องเข้าใกล้ ถ้าจะหยิบ geometry ของมันไปแปลงเอง ให้เรียก `settle()` ก่อน |
| `lib/townsfolk.js` | ชาวเมือง (`createPerson`) งานปั้นแบบเดียวกับโอม: ผม 9 ทรง หมวก (`beanie` `cap` `party` `top` `helmet`) เสื้อผ้าหลายแบบ, `looseHands: 'R'|'L'|'LR'` = แยกมือเป็นชิ้นของตัวเอง, `hairGeometry(...)` = เอาเฉพาะผมไปใช้ |
| `lib/heroes.js` | **ฮีโร่ 10 คน** (`createHero('red')` ฯลฯ รายชื่อใน `HERO_IDS`) เป็นคนจริง หน้าคนแบบเดียวกับโอม ผมและเสื้อผ้าคนละแบบ `update(t, { form, wind })` ทุกเฟรม: `form` 0 = คนธรรมดา, 1 = แปลงร่างแล้ว, ค่าระหว่างนั้น = กำลังแปลงร่าง (หน้าคนเห็นตลอด) ดูด้วย `shots/lineup_heroes.js`, `lineup_knights.js` |
| `lib/awakened.js` | **ราชาปีศาจ** (`createDemonKing`, ท่า `KING_POSE` / `KING_CAST`) ต้องเรียก `update(t, { wind, power })` ทุกเฟรม และชุดแปลงร่างของฮีโร่ (`createSuit` ใช้ผ่าน `heroes.js`) ภาพอ้างอิงใน `characters/awakened/` ดูด้วย `shots/lineup_king.js` |
| `lib/demons.js` | **ปีศาจชุด The Untouchable** 7 แบบ (`createDemon`) และกองทัพ (`createArmy`) ดูด้วย `shots/test_demons.js` คู่มือใน `formats/story/characters/demon_king/README.md` |
| `lib/limitless.js` | พลังพื้นที่ไร้ขีดจำกัดของโอม: สนามรอบตัว ลูกพลังฟ้า/แดง/ม่วง คลื่น และรอยไหม้ (กติกาใน `formats/story/ZERO_DOMAIN.md` หัวข้อ 6) |
| `lib/rival.js` | **เรด** คู่แข่งประจำซีรีส์ "สุ่มสู้" (`createRival()`) ใช้ข้อต่อชื่อเดียวกับโอม ท่าใน `actions.js` จึงใช้กับเรดได้ทั้งหมด มีสีหน้าเพิ่มคือ `smirk` |
| `lib/wheel.js` | **วงล้อสุ่ม 3D** 8 ช่อง (`createWheel`) มีภาษาไทย + อีโมจิ ช่องหายากสีทอง ไฟรอบวง และเข็มที่กระดิกเมื่อผ่านหมุด; วงทั้ง 5 ของซีรีส์อยู่ใน `BATTLE_WHEELS`; ใช้ `stopAngle()` + `spinAngle()` กำหนดว่าจะหยุดที่ช่องไหน |
| `lib/forms.js` | **ชุดแปลงร่าง** (เพิ่มชิ้นส่วนอย่างเดียว ไม่แตะหน้า ผม หรือชุดของโอม ใช้ `fit(joint)` วัดผิวเสื้อ/ผมจริงของตัวนั้น เพื่อวางของให้พอดี ไม่จม): `dragonKit` (เขา ปีก หาง), `robotKit`, `createAura` (ไฟ/น้ำที่มือและเท้า), `bananaKit`, `hammerKit`, `phoenixKit`, `wolfKit`, `createBurst` (แฟลชตอนแปลงร่าง), `createOrb`, `createParticles` |
| `lib/arena.js` | ลานต่อสู้หินตอนพลบค่ำ สไตล์ Toon World (สร้างจาก `toonworld.js`) มีเสาและคบไฟ ป่าสน ภูเขา (`createArena`) ใช้ซ้ำทุกตอนของซีรีส์ |
| `lib/hud.js` | ตัวอักษรบนจอ เช่น ป้ายชื่อ ผลการสุ่ม และหัวข้อวง (ฟอนต์ไทย Loma) |
| `lib/stage.js` (ส่วนบนสุด) | แก้ **จุดขาวในภาพซูม**: สีที่ระบายบนสามเหลี่ยมบางมาก (ปลายผม ตะเข็บ) เคยอ่านค่าผิดเป็นพันเท่าแล้วเรืองเป็นจุด ตอนนี้อ่านในสามเหลี่ยมเท่านั้นและจำกัดค่าไว้ที่ 0–4 |
| `lib/stage.js` → `setViews()` | **แบ่งจอ**: เรนเดอร์หลายกล้องในเฟรมเดียว และขยับขนาดแต่ละช่องได้ทุกเฟรม |
| `render.mjs` | เรนเดอร์ shot เป็น MP4 / ภาพพรีวิว |
| `episodes/spin_battle_ep1/wheel_split.js` | สุ่มสู้ EP.1 ช่วงหมุนวงล้อ 5 วงแบบแบ่งจอ (ตัวอย่างการใช้ทุกอย่างข้างบนรวมกัน) |
| `shots/` | `test_wheel.js`, `test_forms.js` (ดูชุดแปลงร่างทั้งหมด) และตัวอย่างเดิม: `test_turnaround.js` (เทียบกับภาพอ้างอิง), `test_portrait.js` (สีหน้า); ฉาก Toon World: `test_toon_castle_night.js`, `test_toon_village_day.js`, `test_toon_street_day.js`, `test_toon_meadow.js` (ทุ่งหญ้า ซุ้มหินเก่า ภูเขา), `test_toon_arena.js` |

## เขียนช็อตใหม่
หนึ่งช็อตคือหนึ่งไฟล์ JS ที่ export `duration`, `mood`, `setup()` และ `update(t)`
ทุกอย่างต้องคำนวณจากเวลา `t` เท่านั้น (deterministic) ห้ามใช้ `Math.random()` ให้ใช้ `lib.rng(seed)` แทน
```js
export default {
  duration: 5, mood: 'sunset',
  setup({ scene, createOhm, lib, lights }) {
    lib.ground(scene, { color: 0x6a5a3a });
    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm };
  },
  update(t, { camera, actions: A, lib }, { ohm }) {
    ohm.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [2, 'pointFwd'], [4, 'victory']], t), A.idle(t)));
    ohm.setExpression(t < 2 ? 'serious' : 'happy', A.isBlinking(t));
    lib.cameraAt(camera, [[0, lib.SHOTS.full()], [5, lib.SHOTS.medium()]], t);
  },
};
```
เก็บช็อตของแต่ละตอนไว้ที่ `engine/episodes/<ตอน>/shotNN.js` แล้วเรนเดอร์ทีละช็อต
จากนั้นตัดต่อด้วย FFmpeg/HyperFrames → มิกซ์เสียงด้วย `ohm-audio-mix` → export และตรวจด้วย `ohm-qc-export`

## กฎ
- ห้ามแก้สีหรือชิ้นส่วนชุดของโอมใน `lib/ohm.js` เพราะเป็นชุดที่ล็อกไว้
  ถ้าจะปรับรูปทรงให้เหมือนภาพอ้างอิงมากขึ้น ต้องเรนเดอร์ `test_turnaround.js` ให้ผู้ใช้ดูก่อน
- หน้าของตัวละครพิเศษปรับด้วย `face.style({ iris, brow, eh, lid, slant, mouths, ... })` และ `faces: { happy: { mouth: 'calm', ... } }` = แก้เฉพาะสีหน้านั้น
- ใช้ `idle()` ทุกครั้งที่โอมยืน เพื่อไม่ให้เป็นภาพนิ่ง และกล้องควรเคลื่อนเสมอ
- เช็กด้วย `--sheet` ก่อนเรนเดอร์จริงทุกครั้ง: ดูว่าหน้าโอมได้แสงไหม กล้องติดวัตถุไหม และฉากหลังมีอะไรหรือเปล่า

- `lib/rival.js`: เรด `createRival({ style })` ค่าเริ่มต้น `'white'` (ชุดขาว ล็อกแล้ว), `'ep1'` ชุดแจ็กเก็ตแดงของ EP1
- `lib/viewer.js`: คนดู `createViewer({ name, accent, skin, hair })` ฮู้ดคลุมหัว + สีนีออนประจำตัว + ป้ายชื่อ
- `shots/lineup_cast.js`, `shots/lineup_viewers.js`: ภาพอ้างอิงตัวละคร (โอม/เรด/คนดู) และคนดูหลายสี
