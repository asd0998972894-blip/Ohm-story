# OHM engine: แอนิเมชัน 3D ของโอมด้วยโค้ด

สร้างวิดีโอ OHM STORY ด้วยโค้ดล้วน: three.js → Chromium แบบ headless → FFmpeg
ไม่ต้องใช้ API key, GPU หรือบริการเสียเงิน และ**โอมหน้าตาเหมือนเดิมทุกเฟรม** เพราะเป็นโมเดลเดียวกัน

## คำสั่ง
```bash
cd engine && npm install            # ครั้งแรกครั้งเดียว (ติดตั้ง three.js)
node render.mjs <shot.js> out.mp4 [--fps 30]       # เรนเดอร์ 1080x1920
node render.mjs <shot.js> sheet.png --sheet 6      # พรีวิวเร็ว 6 เฟรม (ใช้เช็กมุมกล้องและแสงก่อนเรนเดอร์จริง)
node render.mjs <shot.js> still.png --still 2.5    # ภาพนิ่ง ณ วินาทีที่ 2.5
node render.mjs <shot.js> check.png --check-world 12   # ตรวจว่าโลกไม่ขาด (บังคับทุกช็อต ต้องได้ PASS)
```
`--check-world` เรนเดอร์ N เฟรมโดยซ่อนท้องฟ้า แล้วระบายสีชมพูตรงที่กล้องมองต่ำกว่าเส้นขอบฟ้าแต่ไม่เจออะไรเลย
(คือเห็นขอบโลก) ถ้าเจอจะบอกทิศที่ขาดและจบด้วย FAIL ส่วนภาพ `check.png` แสดงจุดที่ขาดเป็นสีชมพู
ความเร็วบนเครื่อง cloud (CPU) ประมาณ 0.7 วินาทีต่อเฟรม: คลิป 6 วินาที (30fps) ใช้เวลาประมาณ 2 นาที
คลิป 2 นาทีใช้เวลาประมาณ 40 นาที วิธีเร่ง: เรนเดอร์ทีละช็อตแบบขนานในเบื้องหลัง หรือใช้ `--fps 24`

## โครงสร้าง
| ไฟล์ | หน้าที่ |
|---|---|
| `lib/ohm.js` | โมเดลโอม (ชุดล็อกตาม character bible), rig ข้อต่อ, สีหน้า 9 แบบ, นาฬิกาเป็นตัวเลือก (`createOhm({ watch: true })`) |
| `lib/actions.js` | ท่าทาง (`POSES`), การเดินและวิ่ง (`walk`), การหายใจ (`idle`), กะพริบตา, easing, keyframe |
| `lib/stage.js` | renderer (กล้องมองไกลได้ 4 กม.), mood แสง (`mystery`, `day`, `sunset`, `danger`, `interior`, `studio`), พื้นแบบ baseplate, ต้นไม้, ตึก, หิน, ไฟถนน, ฝุ่นลอย, กล้อง (`cameraAt`, `SHOTS`), bloom, vignette |
| `lib/nature.js` | **ฉากธรรมชาติแบบสมจริง (ไม่ใช่บล็อก)**: ท้องฟ้าไล่สี+ดวงอาทิตย์ (`sky`), พื้นดินเป็นเนินพร้อมทางเดิน (`terrain` → `heightAt`, `pathAt`, `isPath`), ป่าต้นไม้ใบกลม/สน (`forest`), หญ้าไหวตามลม (`grassField`), ดอกไม้ (`flowers`), หินมีมอส (`rocks`), ลำแสง (`lightShafts`) ต้องเรียก `tick(t)` ทุกเฟรมเพื่อให้ลมพัด ตัวอย่าง: `shots/test_nature_forest.js`<br>**โลกไม่ขาด:** `terrain()` สร้างพื้นไกลต่อไปถึงเนินและภูเขาที่ขอบฟ้าให้เอง (`farLand`, ปรับได้ด้วย `horizon: {...}`) และคืน `heightAt` ที่ใช้ได้ทุกระยะ, `wildForest()` ป่าทั้งผืนถึงขอบฟ้าด้วยต้นไม้แบบเดียวกับต้นใกล้ ความหนาแน่นเท่ากัน (ลดเหลี่ยมตามระยะ และแบ่งเป็นแปลงให้วาดเฉพาะแปลงที่กล้องเห็น), `undergrowth()` พุ่มไม้และกอหญ้าทั่วพื้น, ภูเขาไกลมียอดไม้และลายหินบนผิว, `HAZE`/`hazeFog()` หมอกระยะไกลบาง ๆ (`farForest()` เลิกใช้: ต้นไม้หยาบ), ท้องฟ้าเลื่อนตามกล้องเสมอ ตัวอย่างทดสอบ 360°: `shots/test_horizon_360.js` |
| `render.mjs` | เรนเดอร์ shot เป็น MP4 / ภาพพรีวิว |
| `shots/` | ตัวอย่าง: `test_turnaround.js` (เทียบกับภาพอ้างอิง), `test_portrait.js` (สีหน้า), `demo_forest_walk.js` (เดินในป่ากลางคืน) |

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
- **โลกต้องไม่ขาด:** ทุกช็อตต้องผ่าน `--check-world` และดูจาก sheet ว่าระยะไกลไม่โล่ง (มีต้นไม้ เนิน ภูเขา หรือสิ่งของต่อเนื่องถึงขอบฟ้า)
- **ไกลละเอียดเท่าใกล้:** ระยะไกลใช้ของชิ้นเดียวกับระยะใกล้ (ต้นไม้แบบเดียวกัน ความหนาแน่นเท่ากัน) ห้ามใช้ของหยาบแทน
  ความเร็ว: ฉากป่าเต็มผืน (~9 หมื่นต้น) เรนเดอร์ประมาณ 2 วินาทีต่อเฟรมบนเครื่อง cloud
  ฉากใหม่ที่เพิ่มเข้าไป (เมือง ทะเล ทะเลทราย ฯลฯ) ต้องมีส่วน "ระยะไกล" ของตัวเองเสมอ เหมือน `farLand` + `farForest`
