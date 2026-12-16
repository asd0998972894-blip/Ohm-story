# Assets: แหล่งที่มาและสิทธิ์ใช้งาน (Dayfall)

| ไฟล์ | ที่มา | สิทธิ์ |
|---|---|---|
| `audio/narration.wav` | สร้างด้วย espeak-ng (เสียงหุ่นยนต์ภาษาไทย) จาก `narration_lines.tsv` โดย `make_narration.py` ผู้ใช้เลือกใช้แทนเสียงอัดจริง | espeak-ng เป็น GPLv3 (ตัวโปรแกรม) เสียงที่สร้างออกมาใช้งานได้รวมถึงเชิงพาณิชย์ |
| `audio/music/score.wav` | สังเคราะห์เองทั้งหมดด้วย numpy (`make_audio.py`) ไม่ใช้ sample หรือโมเดล AI | สร้างเอง เป็นของช่อง |
| `audio/sfx/*.wav` | สังเคราะห์เองทั้งหมดด้วย numpy (`make_audio.py`) | สร้างเอง เป็นของช่อง |
| ฟอนต์ Kanit (ซับไตเติล) | Google Fonts / Cadson Demak (`engine/assets/fonts/Kanit-*.ttf`) | SIL Open Font License 1.1 (ใช้เชิงพาณิชย์ได้) ไฟล์สัญญา `OFL_Kanit.txt` |
| ฟอนต์ Chonburi (ป้ายกฎ, ป้ายเมือง, สมุด) | Google Fonts / Cadson Demak (`engine/assets/fonts/Chonburi-Regular.ttf`) | SIL Open Font License 1.1 ไฟล์สัญญา `OFL_Chonburi.txt` |
| ภาพทั้งหมด | เรนเดอร์จากโค้ด three.js ใน `engine/` (โอม, ชาวเมือง, เมือง, ห้อง) | สร้างเอง |

ไม่ได้ใช้ MusicGen หรือไฟล์ที่ไม่มีสิทธิ์ใช้เชิงพาณิชย์
