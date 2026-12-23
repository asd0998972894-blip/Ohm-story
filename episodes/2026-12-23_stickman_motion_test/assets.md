# ที่มาของภาพและเสียง: คลิปทดสอบการเคลื่อนไหว (21 วินาที)

| รายการ | ที่มา | สิทธิ์ |
|---|---|---|
| ตัวละคร ฉาก ท่าทาง เอฟเฟกต์ | วาดด้วยโค้ดใน `formats/stickman_battle/` | ของช่องเอง |
| ตัวร้าย | วาดด้วยโค้ดตามแบบที่ผู้ใช้ส่งมา | แบบจากผู้ใช้ |
| หลักการเคลื่อนไหว | ศึกษาจากคลิปที่ผู้ใช้ส่งมา ไม่ได้ใช้ภาพ เสียง ตัวละคร หรือบทพูดจากคลิปนั้น | - |
| เพลงและ SFX | `audio/build_audio.py` + `ohm_synth.py` (ไม่มีแซมเปิล ไม่ใช้โมเดล AI) | ของช่องเอง ใช้เชิงพาณิชย์ได้ |
| ฟอนต์ | Inter / Inter Display | SIL Open Font License |

คำพูดและชื่อท่า THUNDERFALL กับ HELLFIRE เป็นคำชั่วคราวสำหรับทดสอบ (RIFT CLAW เป็นชื่อเดิมจาก EP.1)
ไม่มีเสียงบรรยาย ไม่ได้ใช้เครดิต ElevenLabs

ทำคลิปซ้ำ (จากโฟลเดอร์หลักของ repo):
```
D=episodes/2026-12-23_stickman_motion_test; S=formats/stickman_battle/series
node $S/render.mjs $D/episode.html --events $D/audio/events.json && python3 $D/audio/build_audio.py
node $S/render.mjs $D/episode.html --out $D/renders/edit.mp4
$S/export.sh $D/renders/edit.mp4 $D/audio/mix.wav $D/renders/motion_test.mp4 21 12000
```
