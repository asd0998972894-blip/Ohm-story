"""Build shots.json for EP2: cut points sit in the breath gaps of audio_timing.json (30 fps)."""
import json
FPS = 30
# (cut_end_sec, key, scene, action, camera, light)
S = [
 (4.68, 'hook', 'วิหาร (ภาพตัวอย่างจากฉากพีค)', 'ไฟดำพุ่งเข้าหาโอม โอมยกมือ แสงขาวระเบิด จอขาว ขึ้นชื่อตอน', 'close-up → push-in → flash', 'danger → white'),
 (10.64, 'glow', 'ภายในวิหาร', 'ผลึกจางหาย เหลือประกายขาวในฝ่ามือ โอมพลิกมือดูอย่างงง', 'insert มือ → tilt up ขึ้นหน้า', 'mystery'),
 (18.44, 'voice', 'ภายในวิหาร', 'โอมหันมองรอบตัวหาที่มาของเสียง ละอองแสงขาววนรอบตัว อักขระบนเสาเรืองแสง', 'slow orbit 120°', 'mystery + ขาว'),
 (31.44, 'five', 'ห้วงอวกาศเหนือวิหาร (infographic 3D)', 'ลูกแก้วธาตุ ไฟ/น้ำ/ลม/ดิน สว่างขึ้นตามคำพูด แล้วลูกแก้วขาวตรงกลางส่งเส้นแสงเชื่อมทั้งสี่', 'crane up + orbit', 'มืดมีดาว'),
 (38.32, 'sealed', 'วิหารในอดีต', 'ผู้ครอบครองคนสุดท้ายในชุดขาวยืนที่แท่นหิน ร่างค่อย ๆ สลายเป็นแสง แล้วรวมตัวเป็นผลึก', 'dolly in', 'ซีเปีย/ทอง'),
 (45.67, 'decay', 'แผนที่ทวีป (จาก EP.1)', 'ลูกแก้วสี่ธาตุเหนือแผนที่มีรอยร้าว แสงหรี่ ฟ้ามืดลงทั่วทวีป', 'aerial drift', 'day → danger'),
 (48.32, 'quake', 'ภายในวิหาร', 'พื้นสั่น ฝุ่นและเศษหินร่วง โอมเซ', 'shake', 'mystery'),
 (53.14, 'army', 'หน้าวิหาร กลางคืน', 'กองทัพชุดดำตาแดงถือคบไฟเดินออกจากป่ามุ่งหน้าวิหาร', 'low angle tracking', 'danger'),
 (57.20, 'leader', 'ประตูวิหาร', 'ผู้นำกองทัพ (ตัวใหม่: สูงกว่า ผ้าคลุมดำ หมวกเขา) ก้าวผ่านประตูเข้ามา เงาทาบพื้น', 'low angle ค่อย ๆ tilt up', 'แสงแดงจากหลัง'),
 (60.16, 'demand', 'ภายในวิหาร', 'มือผู้นำลุกเป็นไฟดำ ชี้มาที่โอม', 'close-up มือ → rack ไปหน้า', 'ม่วงดำ'),
 (63.12, 'cornered', 'ภายในวิหาร', 'โอมถอยหลังจนหลังชนเสา สีหน้าหวาดกลัว', 'dolly back ตาม', 'mystery'),
 (65.48, 'attack', 'ภายในวิหาร', 'ผู้นำขว้างลูกไฟดำพุ่งตรงเข้าหาโอม', 'over-shoulder ผู้นำ → whip', 'ม่วงดำ'),
 (70.20, 'burst', 'ภายในวิหาร', 'โอมยกแขนบังหน้า แสงขาวระเบิดจากฝ่ามือเป็นโล่วงกลม', 'close-up → wide flash', 'ขาวจ้า'),
 (74.44, 'vanish', 'ภายในวิหาร', 'ไฟดำแตกเป็นประกายขาวแล้วหายไป โอมลดแขนลง มองมือตัวเอง', 'slow push', 'ขาว → mystery'),
 (79.07, 'stunned', 'ภายในวิหาร', 'ทหารชะงัก ผู้นำถอยหลังหนึ่งก้าว', 'wide → medium ผู้นำ', 'mystery'),
 (84.95, 'retreat', 'ภายในวิหาร', 'ผู้นำโบกมือสั่งถอย ทหารหันหลังเดินออกประตู', 'medium → wide', 'mystery'),
 (91.87, 'master', 'ประตูวิหาร', 'ผู้นำหยุดที่ประตู หันกลับมา ตาแดงวาบในความมืด แล้วหายไปในควันดำ', 'close-up push', 'มืด ตาแดง'),
 (97.45, 'morning', 'หมู่บ้านที่พังยามเช้า', 'โอมเดินออกจากชายป่าเข้าหมู่บ้านที่ไหม้ ควันลอย', 'tracking ข้าง → wide', 'sunrise ทอง/หม่น'),
 (103.06, 'resolve', 'เนินเขาท้ายหมู่บ้าน', 'โอมมองไปไกล เห็นปราสาทสี่ธาตุที่ขอบฟ้า กำมือ แสงขาวเรืองที่ฝ่ามือ', 'crane up over shoulder', 'sunrise'),
 (108.60, 'who', 'ห้องมืดไม่ทราบที่ตั้ง', 'ร่างคลุมผ้านั่งบนบัลลังก์ หันหลังให้กล้อง ไฟดำลุกในมือ', 'slow dolly in', 'มืด ม่วง'),
 (115.00, 'close', 'หมู่บ้าน', 'โอมยืนในหมู่บ้าน ไกลออกไปมีร่างคลุมผ้ายืนจ้องอยู่ ตาแดงวาบ → ภาพดับ → ติดตามตอนต่อไป EP.3', 'push → fade', 'sunrise → ดำ'),
]
shots = []; t = 0.0
for i, (end, key, scene, action, cam, light) in enumerate(S):
    f0, f1 = round(t * FPS), round(end * FPS)
    shots.append(dict(id=i + 1, key=key, start=round(t, 2), end=end, frames=f1 - f0, scene=scene, action=action, camera=cam, light=light,
                      file=f'engine/episodes/four_kingdoms_ep2/shot{i+1:02d}.js'))
    t = end
json.dump(dict(fps=FPS, total_frames=sum(s['frames'] for s in shots), watch=False, shots=shots), open('shots.json', 'w'), ensure_ascii=False, indent=1)
with open('storyboard.md', 'w') as f:
    f.write('# Storyboard: สงครามสี่อาณาจักร EP.2 "ผลึกแห่งธาตุที่ห้า"\n\n')
    f.write('เวลาผูกกับ `audio_timing.json` (ตัดภาพกลางช่วงหายใจ) · 30fps · 1080×1920 · โอมไม่ใส่นาฬิกา · ช่วง 112.35–115.0 คือการ์ดตอนต่อไป\n\n')
    f.write('| # | เวลา | ฉาก | สิ่งที่เกิดขึ้น | กล้อง | แสง |\n|---|---|---|---|---|---|\n')
    for s in shots: f.write(f"| {s['id']} | {s['start']:.2f}–{s['end']:.2f} | {s['scene']} | {s['action']} | {s['camera']} | {s['light']} |\n")
print([s['frames'] for s in shots], sum(s['frames'] for s in shots))
