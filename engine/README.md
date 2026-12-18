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
ความเร็วบนเครื่อง cloud (CPU) ประมาณ 0.7 วินาทีต่อเฟรม: คลิป 6 วินาที (30fps) ใช้เวลาประมาณ 2 นาที
คลิป 2 นาทีใช้เวลาประมาณ 40 นาที วิธีเร่ง: เรนเดอร์ทีละช็อตแบบขนานในเบื้องหลัง หรือใช้ `--fps 24`

## โครงสร้าง
| ไฟล์ | หน้าที่ |
|---|---|
| `lib/ohm.js` | โมเดลโอม (ชุดล็อกตาม character bible), rig ข้อต่อ, สีหน้า 9 แบบ, นาฬิกาเป็นตัวเลือก (`createOhm({ watch: true })`) |
| `lib/actions.js` | ท่าทาง (`POSES`), การเดินและวิ่ง (`walk`), การหายใจ (`idle`), กะพริบตา, easing, keyframe |
| `lib/stage.js` | renderer, mood แสง (`mystery`, `day`, `sunset`, `danger`, `interior`, `studio`), พื้นเรียบสำหรับช็อตทดสอบ/ไลน์อัป (`ground`), กล้อง (`cameraAt`, `SHOTS`), bloom, vignette |
| `lib/toonworld.js` | **ฉากมาตรฐานของช่อง: Toon World** (ใช้กับทุกฉาก ดู `docs/style/toon_world_style.md`) สเกลโลก `WORLD = 3` (ประตูสูงกว่าตัวละครนิดหน่อยแบบ Roblox): แสง `toonLighting` (night/day/dusk), ฟ้า `toonSky`, พื้น `toonGround`, ภูเขา `mountains`, ถนนเมือง `street` (ถนนยางมะตอย เส้นจราจร ทางม้าลาย ทางเท้า บ้านสองฝั่ง รถจอด), รถ `car` (sedan/hatch/pickup/van/taxi/police), ปราสาท `castle`, เมือง `village`, ลาน `plaza`, ถนนหิน `roads`, เสาไฟ `lampPosts`, ต้นไม้ `toonTrees`, พุ่มไม้ `bushes`, ฉากสำเร็จรูป `kingdom`, วัสดุ `stoneMat` `roofMat` `cobbleMat`, บรรยากาศ `groundMist` `floaters` `cinematicDOF`, เอฟเฟกต์ `magicCircle` `energyBeam` `vortex` `rift` `lightning` `toonFire` `glowSprite`; ต้องเรียก `tick(t)` ทุกเฟรม ตัวอย่าง: `shots/test_toon_castle_night.js`, `shots/test_toon_village_day.js`, `shots/test_toon_street_day.js`, `shots/test_toon_arena.js` |
| `lib/rival.js` | **เรด** คู่แข่งประจำซีรีส์ "สุ่มสู้" (`createRival()`) ใช้ข้อต่อชื่อเดียวกับโอม ท่าใน `actions.js` จึงใช้กับเรดได้ทั้งหมด มีสีหน้าเพิ่มคือ `smirk` |
| `lib/wheel.js` | **วงล้อสุ่ม 3D** 8 ช่อง (`createWheel`) มีภาษาไทย + อีโมจิ ช่องหายากสีทอง ไฟรอบวง และเข็มที่กระดิกเมื่อผ่านหมุด; วงทั้ง 5 ของซีรีส์อยู่ใน `BATTLE_WHEELS`; ใช้ `stopAngle()` + `spinAngle()` กำหนดว่าจะหยุดที่ช่องไหน |
| `lib/forms.js` | **ชุดแปลงร่าง** (เพิ่มชิ้นส่วนอย่างเดียว ไม่แตะหน้า ผม หรือชุดของโอม): `dragonKit` (เขา ปีก หาง), `robotKit`, `createAura` (ไฟ/น้ำที่มือและเท้า), `bananaKit`, `hammerKit`, `phoenixKit`, `wolfKit`, `createBurst` (แฟลชตอนแปลงร่าง), `createOrb`, `createParticles` |
| `lib/arena.js` | ลานต่อสู้หินตอนพลบค่ำ สไตล์ Toon World (สร้างจาก `toonworld.js`) มีเสาและคบไฟ ป่าสน ภูเขา (`createArena`) ใช้ซ้ำทุกตอนของซีรีส์ |
| `lib/hud.js` | ตัวอักษรบนจอ เช่น ป้ายชื่อ ผลการสุ่ม และหัวข้อวง (ฟอนต์ไทย Loma), ข้อความกลางจอทีละวลี `createCaptions` (คำสำคัญใน `*ดอกจัน*` เป็นสีเหลือง), ป้ายระดับ `rarityBadge` |
| `lib/stage.js` → สีภาพ/กล้อง | สีภาพตามอารมณ์ `gradeAt` / `colorGrade` (`normal` `bw` `fail` `success` `flashback` + แฟลชขาว + มืดลง), วาด HUD หลังเกรดสี `addHudPass`, ท่ากล้อง `MOVES` (`heroWalk` `followBehind` `pairWalk` `tiltReveal` `droneOut` `droneIn`) + `setCam` |
| `lib/actions.js` → เดินแบบบล็อก | `walkBlocky(t, { style: 'blocky' \| 'swagger' \| 'slow', phase })`, ลอย `floatPose` + `floatBob` ตัวอย่างรวม: `shots/test_reference_techniques.js` |
| `lib/stage.js` → `setViews()` | **แบ่งจอ**: เรนเดอร์หลายกล้องในเฟรมเดียว และขยับขนาดแต่ละช่องได้ทุกเฟรม |
| `render.mjs` | เรนเดอร์ shot เป็น MP4 / ภาพพรีวิว |
| `episodes/spin_battle_ep1/wheel_split.js` | สุ่มสู้ EP.1 ช่วงหมุนวงล้อ 5 วงแบบแบ่งจอ (ตัวอย่างการใช้ทุกอย่างข้างบนรวมกัน) |
| `shots/` | `test_wheel.js`, `test_forms.js` (ดูชุดแปลงร่างทั้งหมด) และตัวอย่างเดิม: `test_turnaround.js` (เทียบกับภาพอ้างอิง), `test_portrait.js` (สีหน้า); ฉาก Toon World: `test_toon_castle_night.js`, `test_toon_village_day.js`, `test_toon_street_day.js`, `test_toon_arena.js` |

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
- ใช้ `idle()` ทุกครั้งที่โอมยืน เพื่อไม่ให้เป็นภาพนิ่ง และกล้องควรเคลื่อนเสมอ
- เช็กด้วย `--sheet` ก่อนเรนเดอร์จริงทุกครั้ง: ดูว่าหน้าโอมได้แสงไหม กล้องติดวัตถุไหม และฉากหลังมีอะไรหรือเปล่า

- `lib/rival.js`: เรด `createRival({ style })` ค่าเริ่มต้น `'white'` (ชุดขาว ล็อกแล้ว), `'ep1'` ชุดแจ็กเก็ตแดงของ EP1
- `lib/townsfolk.js`: ตัวประกอบทั่วไปของแนวเล่าเรื่อง `createTownsperson({ shirt, pants, skin, hair, hairStyle })` (สีหน้ามี `laugh` ขำ) และฝูงคน `createCrowd()` เดินเป็นธรรมชาติตามกฎข้อ 9 (คนละเลน คนละทิศ คนละความเร็ว ยืนคุย/มองของ ข้ามถนน)
- `lib/monster.js`: มอนสเตอร์ยักษ์ทรงบล็อกสไตล์ Toon World `createMonster({ size })` (ข้อต่อชื่อเดียวกับโอม + หาง, `setSize()` ย่อ/ขยายได้, สีหน้า angry roar eat chew happy relaxed laugh surprised dizzy) และท่า `monsterWalk` `monsterRoar` `monsterLaugh` `monsterIdle`
- `lib/viewer.js`: คนดู `createViewer({ name, accent, skin, hair })` ฮู้ดคลุมหัว + สีนีออนประจำตัว + ป้ายชื่อ
- `shots/lineup_cast.js`, `shots/lineup_viewers.js`: ภาพอ้างอิงตัวละคร (โอม/เรด/คนดู) และคนดูหลายสี
