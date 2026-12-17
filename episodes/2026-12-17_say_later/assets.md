# Assets: ในเมืองนี้... ห้ามพูดคำว่า "เดี๋ยว"

| ไฟล์ | แหล่งที่มา | สิทธิ์ใช้งาน |
|---|---|---|
| `audio/narration_take1.mp3`, `audio/narration_take2.mp3` (เสียง Fee เวอร์ชันแรก ไม่ได้ใช้แล้ว) | ElevenLabs Text to Speech, โมเดล eleven_v4, เสียง "Fee - Warm Thai Storyteller" สร้างด้วยบัญชี ElevenLabs ของผู้ใช้ (ผู้ใช้อนุมัติแล้ว) ใช้ 2 เทค เทคละประมาณ 347 เครดิต | ใช้เชิงพาณิชย์ได้ตามเงื่อนไขแพ็กเกจ ElevenLabs ของผู้ใช้ (แพ็กเกจฟรีต้องให้เครดิต ElevenLabs ควรตรวจแพ็กเกจก่อนลงช่อง) |
| `audio/narration_ohm_take1.mp3` (ใช้จริง), `audio/narration_ohm_take2.mp3` (สำรอง) | ElevenLabs Text to Speech, โมเดล eleven_v4, เสียง "Ohm - Thai Storyteller & Explainer" (ผู้ใช้เลือกให้เป็นเสียงโอม) 2 เทค เทคละประมาณ 347 เครดิต | ใช้เชิงพาณิชย์ได้ตามเงื่อนไขแพ็กเกจ ElevenLabs ของผู้ใช้ |
| `audio/music_bed_ohm.wav` | `music_bed.wav` ที่ยืด/หดเวลาทีละช่วงให้ตรงกับเสียงโอม (FFmpeg atempo) | เป็นของช่องเอง |
| `audio/music_bed.wav` | สร้างเองด้วยโค้ด `audio/make_music_sfx.py` (numpy สังเคราะห์เสียง ไม่ใช้ไฟล์ตัวอย่างหรือโมเดล AI) | เป็นของช่องเอง ใช้เชิงพาณิชย์ได้ |
| `audio/sfx/*.wav` (whoosh, magic rise, pop, tension swell, grab, chime) | สร้างเองด้วยโค้ดเดียวกัน | เป็นของช่องเอง ใช้เชิงพาณิชย์ได้ |
| ฟอนต์ซับไตเติล Loma (TLWG) | ฟอนต์ไทยที่มากับระบบ | GPL พร้อมข้อยกเว้นเรื่องฟอนต์ ใช้ฝังในวิดีโอได้ |
| ภาพทั้งหมด (โอม, ฉากถนน, ห้องนั่งเล่น, ของลอย) | สร้างด้วยโค้ดใน `engine/` | เป็นของช่องเอง |
