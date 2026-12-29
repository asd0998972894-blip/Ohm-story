# ผู้กล้าคนที่ 100 ตอนที่ 1: รายการฉากและ prompt

บทเต็มอยู่ใน `script_analysis.md` · ทั้งหมด 19 ช็อต แนวตั้ง 9:16

> **อัปเดต:** ผู้ใช้สร้างแค่ภาพต้นแบบ 5 ภาพใน `image_prompts.md` ไฟล์นี้ใช้เป็นรายการช็อตตอนทำแอนิเมชัน

## วิธีใช้
1. สร้าง**ภาพต้นแบบ A-D** ก่อน แล้วเก็บไว้แนบทุกช็อต หน้าตัวละครจะได้เหมือนกันทั้งเรื่อง
2. โอมใช้ภาพ `characters/ohm/ohm_reference_turnaround.png` แนบทุกช็อตที่มีโอม (ในภาพมีนาฬิกา แต่เรื่องนี้**ไม่ใส่นาฬิกา** ถ้าหลุดมาให้สร้างใหม่)
3. แต่ละช็อตมี 2 กล่อง: **ภาพ** ใช้สร้างภาพนิ่ง แล้วเอาภาพนั้นไปใส่กล่อง **ขยับ** เพื่อทำเป็นวิดีโอ (ถ้าเครื่องมือสร้างวิดีโอได้เลย ให้วาง 2 กล่องต่อกัน)
4. ปิดเสียงและเพลงของเครื่องมือ เพราะจะใส่เสียงบรรยายของช่องทับ
5. ความยาวเป็นค่าประมาณ ทำเกินไว้ 1-2 วินาทีได้ ตัดทีหลังง่ายกว่า

**Negative prompt** (ใส่ถ้าเครื่องมือมีช่องให้)
```
realistic human proportions, different hairstyle, hood up, different outfit, missing backpack, wristwatch, watch, extra fingers, extra limbs, 2D anime, text, subtitles, watermark, blood, blurry
```

## ภาพต้นแบบ (สร้างก่อน)

### A. พี่ภูผา
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. PHUPHA: tall blocky young man, short chestnut brown hair, kind eyes, small scar on left cheek, silver knight armor, long green scarf. Full body, front view, standing calmly with a warm smile, plain dark blue background. No text, no subtitles, no logo, no blood, no wristwatch.
```

### B. ขิม
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. KHIM: blocky teenage girl, long chestnut ponytail tied with a green ribbon, cream dress, brown vest and boots. Full body, front view, worried but brave face, plain dark blue background. No text, no subtitles, no logo, no blood, no wristwatch.
```

### C. ราชาปีศาจ
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. DEMON KING: very tall blocky figure in heavy black spiked armor, full black horned mask hiding the whole face, two glowing red eyes, torn black cape, floating black spiky crown with one red diamond-shaped gem. Full body, front view, menacing, plain dark blue background with red rim light. No text, no subtitles, no logo, no blood, no wristwatch.
```

### D. ดาบกับมงกุฎ
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. Next to it, a black spiky crown with the same red diamond-shaped gem. Both floating, plain dark blue background. No text, no subtitles, no logo, no blood, no wristwatch.
```

## ช็อต

### ช็อต 1: เปิดเรื่อง: โอมหน้าปราสาท
เสียงช่วง p1 · ประมาณ 8 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Night. Low angle from behind Ohm, holding the holy sword, at the foot of an endless stone stairway. A gigantic black castle on a mountain peak above him, red windows, red vortex clouds, purple-blue sky. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Camera rises slowly from behind Ohm's shoes up to the castle. His jacket flutters, he tightens his grip on the sword and takes one step forward. Lightning flashes behind the castle.
```

### ช็อต 2: กำแพงผลึกกลางเมือง
เสียงช่วง p2 · ประมาณ 10 วินาที · แนบภาพ: โอม, B

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Night town square with cozy toy houses and yellow windows. A tall stone wall filled with rows of dead grey crystals. Only one crystal in the center glows red. Ohm and Khim stand in front of it, seen from behind, red light on them. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. KHIM: blocky teenage girl, long chestnut ponytail tied with a green ribbon, cream dress, brown vest and boots. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Camera pushes slowly between Ohm and Khim toward the glowing red crystal. The light pulses. Khim steps closer and raises her hand toward it.
```

### ช็อต 3: ผลึกร้าว
เสียงช่วง p2 · ประมาณ 10 วินาที · แนบภาพ: โอม

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Extreme close-up of one glowing red crystal with thin cracks spreading over it. Ohm's worried face is reflected on its surface. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
A new crack runs across the crystal, tiny glowing dust falls, the light flickers. In the reflection Ohm's eyes widen.
```

### ช็อต 4: ดาบลอยมาเลือกโอม
เสียงช่วง p3 · ประมาณ 7 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Night town square, about ten blocky townsfolk standing well apart, all looking up. The holy sword floats in the air above them with a trail of golden light, pointing toward Ohm, who stands alone at the far end. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The sword glides over the townsfolk and stops right in front of Ohm's face. People turn their heads at different moments, some step back. Ohm flinches, then stares at the sword.
```

### ช็อต 5: จับดาบ และสัญญากับขิม
เสียงช่วง p3 · ประมาณ 7 วินาที · แนบภาพ: โอม, B, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Medium shot. Ohm holds the holy sword in one hand, a warm glow leaking between his fingers. Khim stands beside him, holding his jacket sleeve with teary eyes. Warm yellow window light. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. KHIM: blocky teenage girl, long chestnut ponytail tied with a green ribbon, cream dress, brown vest and boots. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm looks at his hand on the grip, surprised, then turns to Khim and gives a small firm nod. She slowly lets go of his sleeve. Gentle camera push in.
```

### ช็อต 6: บันไดรูปปั้น
เสียงช่วง p4 · ประมาณ 8 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Misty stone stairway up the mountain at night, lined on both sides with many grey stone statues of blocky knights. Every statue faces downhill and raises one open palm forward, as if saying stop. Ohm walks up between them, small in frame. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm climbs step by step, turning his head left and right, pointing at the statues as he counts. Camera tracks backward in front of him. Mist drifts across the steps.
```

### ช็อต 7: หันกลับมาเห็นทั้งหมด
เสียงช่วง p4 · ประมาณ 8 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. High angle from the top of the stairway. Ohm stands beside the last statue and looks back down. Rows and rows of stone knights with raised palms stretch down into the mist, tiny town lights far below. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm stops, slowly turns around and freezes. Camera cranes up and back to reveal the huge number of statues. A cold wind blows his hair and jacket.
```

### ช็อต 8: รูปปั้นคือผู้กล้าตัวจริง
เสียงช่วง p5 · ประมาณ 6 วินาที · แนบภาพ: โอม

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Close shot of a grey stone knight's face with one stone tear, raised palm in the foreground. Ohm stands close and touches the stone hand, shocked. Cold moonlight. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Camera slides from the stone tear to Ohm's face. His fingers touch the stone palm, his eyes widen and he pulls his hand back.
```

### ช็อต 9: วิ่งเข้าปราสาท
เสียงช่วง p5 · ประมาณ 6 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Ohm runs up the last steps toward a giant black castle gate glowing red, the holy sword trailing golden light, stone knights on both sides. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm clenches his jaw and sprints up the steps into the red light. Camera chases low behind his sneakers. The gate slowly opens.
```

### ช็อต 10: ฟันครั้งแรก โดนปัดกระเด็น
เสียงช่วง p6 · ประมาณ 7 วินาที · แนบภาพ: โอม, C, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Vast dark throne hall with tall pillars and black flames edged with red. Ohm leaps through the air swinging the holy sword at the Demon King, who stands still and raises only one hand. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. DEMON KING: very tall blocky figure in heavy black spiked armor, full black horned mask hiding the whole face, two glowing red eyes, torn black cape, floating black spiky crown with one red diamond-shaped gem. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm leaps and swings. The Demon King swats the blade aside with one hand, a shockwave bursts, Ohm flies backward and slams into a pillar. Black fire spreads over the floor. Camera shakes on impact.
```

### ช็อต 11: มันหยุดมือ แล้วเปิดประตูให้
เสียงช่วง p6 · ประมาณ 7 วินาที · แนบภาพ: โอม, C

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Ohm sits against a cracked pillar, eyes shut, arms raised. The Demon King looms over him but has turned away, one armored hand pushing open a huge door, moonlight pouring in. A small torn strip of green cloth is tied around the king's wrist. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. DEMON KING: very tall blocky figure in heavy black spiked armor, full black horned mask hiding the whole face, two glowing red eyes, torn black cape, floating black spiky crown with one red diamond-shaped gem. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The Demon King raises his fist, stops, his hand trembles and lowers. He turns and pushes the door open. Moonlight sweeps across Ohm, who slowly opens his eyes in confusion.
```

### ช็อต 12: แสงแดงใกล้ดับ
เสียงช่วง p7 · ประมาณ 6 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Ohm stands at a tall castle window, seen from the side. Far below is the tiny town with one weak red light blinking in its center. Cool moonlight from an open door behind him. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The red light far below blinks weaker and weaker. Ohm touches the window, then turns his head toward the open door. Slow camera push in.
```

### ช็อต 13: โอมปิดประตูเอง
เสียงช่วง p7 · ประมาณ 6 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Ohm stands in front of a huge wide open door full of cool moonlight, the dark throne hall behind him, his long shadow on the floor. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm puts his hand on the door and pushes it shut. The moonlight narrows to a thin line and disappears. He turns around with determined eyes.
```

### ช็อต 14: ฟันครั้งเดียวล้ม
เสียงช่วง p8 · ประมาณ 5 วินาที · แนบภาพ: โอม, C, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Side view in the throne hall. Ohm dashes past the Demon King with a bright arc of light from the holy sword. The Demon King stands with both arms lowered, not defending himself. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. DEMON KING: very tall blocky figure in heavy black spiked armor, full black horned mask hiding the whole face, two glowing red eyes, torn black cape, floating black spiky crown with one red diamond-shaped gem. HOLY SWORD: long silver blade, black grip, one red diamond-shaped gem in the guard. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Ohm dashes forward and slashes once, a bright arc of light crosses the frame, short slow motion. The Demon King does not dodge, sways and drops to his knees. The black flames shrink.
```

### ช็อต 15: หน้ากากแตก
เสียงช่วง p8 · ประมาณ 5 วินาที · แนบภาพ: A, C

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Close-up of the kneeling armored figure. The black horned mask is breaking apart, half of it gone, revealing Phupha's gentle tired face with tears. The other half of the mask still has one fading red eye. PHUPHA: tall blocky young man, short chestnut brown hair, kind eyes, small scar on left cheek, wearing heavy black spiked armor, a torn strip of green cloth tied around his wrist. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The mask cracks from the top, pieces fall in slow motion and reveal Phupha's face. The red glow fades and his kind brown eyes open. Slow camera push in.
```

### ช็อต 16: พี่ภูผากลายเป็นหิน
เสียงช่วง p9 · ประมาณ 7 วินาที · แนบภาพ: โอม, A

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Phupha kneels, smiling sadly, raising one open palm toward Ohm. Grey stone is spreading from his knees up to his chest. Ohm reaches out to him, shocked. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. PHUPHA: tall blocky young man, short chestnut brown hair, kind eyes, small scar on left cheek, wearing heavy black spiked armor, a torn strip of green cloth tied around his wrist. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Stone spreads up Phupha's body to his raised hand and smiling face until he is completely grey and still. Ohm runs forward, reaches for his hand, then stops and drops to his knees.
```

### ช็อต 17: ผลึกแตกต่อหน้าขิม
เสียงช่วง p9 · ประมาณ 7 วินาที · แนบภาพ: B

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Night town square. The last red crystal on the stone wall explodes into glowing shards. Khim stands right in front of it, hands over her mouth, red light on her tearful face. KHIM: blocky teenage girl, long chestnut ponytail tied with a green ribbon, cream dress, brown vest and boots. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The crystal flashes, then shatters. Red shards drift past Khim in slow motion and go dark. The whole wall turns black. She lowers her hands and her fists slowly clench.
```

### ช็อต 18: มงกุฎกับเงาที่มีเขา
เสียงช่วง p10 · ประมาณ 8 วินาที · แนบภาพ: โอม, D

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Dark throne hall. Ohm stands with his normal face, hair and clothes. A black spiky crown with a red diamond-shaped gem floats above his head without touching him. His giant shadow on the wall behind him has two long curved horns. OHM (match the reference image exactly): blocky avatar boy, small square head attached to the neck, messy layered dark brown almost black hair with bangs, sharp brown eyes, serious frown, black oversized jacket with rolled light grey cuffs, light grey hoodie, silver dog-tag necklace, black backpack, wide black cargo pants with silver buckle straps, chunky black-and-white high-top sneakers, bare wrists. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
The crown rises from the floor, spins and stops above Ohm's head. He turns to look at the wall. Two horns slowly grow out of his shadow only, while his real head never changes. Red light pulses.
```

### ช็อต 19: รูปปั้นตัวที่ 99
เสียงช่วง p10 · ประมาณ 8 วินาที · แนบภาพ: -

**ภาพ**
```
Stylized 3D cinematic animation, blocky toy-like avatar characters with square heads and block hands, low-poly toy fantasy world, vivid colors, soft light, strong bloom glow, dramatic film composition, vertical 9:16. Misty stone stairway at night with rows of grey stone knights raising their palms. In the center stands one different statue in the same raised-palm pose, but wearing a hooded stone cloak, its face hidden in deep shadow. No text, no subtitles, no logo, no blood, no wristwatch.
```
**ขยับ**
```
Camera glides slowly past the knights and pushes in on the hooded statue. Mist swirls. At the very end a faint red glint appears inside the dark hood.
```
