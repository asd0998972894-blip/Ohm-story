"""Build shots.json, storyboard.md and timeline.json for EP3. Cut points sit in the breath gaps of audio_timing.json
(30 fps) and match CUTS in engine/episodes/four_kingdoms_ep3/common.js."""
import json
FPS = 30
# (cut_end_sec, key, scene, action, camera, light)
S = [
 (4.48, 'hook', 'หุบเขาอาณาจักรไฟ (พลบค่ำ)', 'ไฟดำ-ม่วงลุกบนยอดหอคอย กล้องถอยออกเห็นทั้งนคร ครึ่งเมืองไฟเป็นสีดำ + ข้อความ hook ใหญ่', 'close → pull back กว้าง', 'dusk + ไฟม่วง'),
 (9.52, 'title', 'แม่น้ำลาวาหน้าเมือง', 'บินต่ำเหนือแม่น้ำลาวาเข้าหาปราสาทบนภูเขาไฟ + ชื่อตอน "ราชาแห่งเปลวเพลิง"', 'low fly-over', 'dusk'),
 (14.76, 'journey', 'สันเขาเหนือทะเลเมฆ (รุ่งเช้า)', 'โอมเดินข้ามหุบเขาบนสันหญ้า ทะเลเมฆและยอดเขาหิมะ', 'tracking 3/4 ด้านหน้า', 'dawn'),
 (22.70, 'reveal', 'หน้าผาชมวิว', 'โอมเดินถึงขอบผา กล้องเครนขึ้นข้ามไหล่ เห็นนครเปลวเพลิง ปราสาทเจดีย์ ภูเขาไฟ แม่น้ำลาวา', 'crane up over shoulder', 'golden hour'),
 (26.60, 'black', 'ยอดหอคอยรอบนคร', 'กล้องเคลื่อนเลียบยอดหอคอย ไฟครึ่งหนึ่งกลายเป็นสีดำ-ม่วง', 'travelling', 'golden + ม่วง'),
 (33.30, 'gate', 'ประตูเมืองยักษ์', 'โอมเดินขึ้นสะพานสู่ประตูสูง 44 ม. ทหารยามสองคนก้าวมาไขว้หอกขวาง ทหารพูด', 'wide ต่ำ → over-shoulder', 'sunset + คบเพลิง'),
 (39.88, 'palm', 'ประตูเมือง', 'โอมเปิดฝ่ามือ แสงขาววาบ ทหารเซถอยหลัง หอกตก', 'ต่ำ ระหว่างทหาร → push', 'sunset → ขาว'),
 (41.72, 'open', 'ประตูเมือง', 'บานประตูยักษ์เปิดเข้าด้านใน แสงทองทะลักออกมา', 'หลังโอม dolly in', 'ทอง'),
 (46.60, 'hall', 'ท้องพระโรงแห่งไฟ', 'โอมเดินบนพรมแดงผ่านเสา คบเพลิง ทหาร เห็นไฟดำกลางห้องและราชาบนบัลลังก์', 'ต่ำหลังโอม → crane สูง', 'ไฟอุ่น + ม่วง'),
 (49.86, 'king', 'บัลลังก์', 'ราชาแห่งไฟเอนตัวมาข้างหน้า พูด "ธาตุที่ห้า..."', 'low angle close-up push', 'ไฟอุ่น'),
 (54.78, 'point', 'ท้องพระโรง', 'ราชายกแขนชี้ กล้องแพนตามแขนไปที่เปลวไฟศักดิ์สิทธิ์สีดำ', 'ราชา → pan ตามมือ', 'ม่วง'),
 (58.42, 'blackfire', 'กระถางไฟศักดิ์สิทธิ์', 'โคจรรอบเปลวไฟดำขนาดยักษ์', 'orbit', 'ม่วงดำ'),
 (61.24, 'approach', 'กระถางไฟศักดิ์สิทธิ์', 'โอมเดินขึ้นขั้นบันได ยื่นมือเข้าไปในไฟดำ', 'หลังซ้ายโอม dolly', 'ม่วงดำ'),
 (66.10, 'hero', 'กระถางไฟศักดิ์สิทธิ์', 'แสงขาวระเบิด ไฟดำหายไป เปลวทองพุ่งขึ้นถึงเพดาน (HERO)', 'crane ขึ้นและถอยตามเสาไฟ', 'ขาว → ทอง'),
 (69.94, 'rise', 'บัลลังก์', 'ความเงียบ แสงทองส่องหน้าราชา ราชาลุกขึ้นจากบัลลังก์', 'low angle', 'ทอง'),
 (71.72, 'kneel', 'หน้ากระถางไฟ', 'ราชาคุกเข่าข้างเดียวต่อหน้าโอม (cut on action)', 'ด้านข้าง', 'ทอง'),
 (74.82, 'pledge', 'หน้ากระถางไฟ', 'มุมต่ำข้ามไหล่ราชาขึ้นหาโอม ทหารคุกเข่าตามกัน', 'low angle push', 'ทอง'),
 (78.30, 'alarm', 'หอระฆังบนปราสาท (กลางคืน)', 'ระฆังยักษ์เริ่มแกว่ง เสียงเตือนภัย กล้องสั่นตามจังหวะตี', 'push + shake', 'night'),
 (84.10, 'torches', 'สันเขาเหนือนคร', 'คบเพลิงนับพันลุกพร้อมกันจากซ้ายไปขวา แล้วตาแดงนับพันจุด', 'POV จากกำแพง pan ตามแนวไฟ', 'night + คบเพลิง'),
 (87.56, 'master', 'สันเขา', 'ผู้นำยืนหันหลังมองนคร ยกมือถอดผ้าคลุม เห็นผมสีเงิน ไม่เห็นหน้า', 'หลังตัวละคร push', 'night + rim ส้ม'),
 (93.50, 'face', 'กำแพงปราสาท', 'โอมเห็นใบหน้านั้นแล้วตกใจ กล้องพุ่งเข้า → ภาพดับ → ติดตามตอนต่อไป', 'push → snap in → fade', 'night'),
]
shots = []; t = 0.0
for i, (end, key, scene, action, cam, light) in enumerate(S):
    f0, f1 = round(t * FPS), round(end * FPS)
    shots.append(dict(id=i + 1, key=key, start=round(t, 2), end=end, frames=f1 - f0, scene=scene, action=action, camera=cam, light=light,
                      file=f'engine/episodes/four_kingdoms_ep3/shot{i+1:02d}.js'))
    t = end
json.dump(dict(fps=FPS, total_frames=sum(s['frames'] for s in shots), watch=False, shots=shots), open('shots.json', 'w'), ensure_ascii=False, indent=1)
with open('storyboard.md', 'w') as f:
    f.write('# Storyboard: สงครามสี่อาณาจักร EP.3 "ราชาแห่งเปลวเพลิง"\n\n')
    f.write('เวลาผูกกับ `audio_timing.json` (ตัดภาพกลางช่วงหายใจ) · 30fps · 1080×1920 · โอมไม่ใส่นาฬิกา · HERO = แสงขาวระเบิดที่ 61.24 '
            '(ในช่วงเงียบก่อนคำ "แสงขาวระเบิดออก") · 91.25 ภาพดับ · 91.75–93.5 การ์ดตอนต่อไป\n\n')
    f.write('| # | เวลา | ฉาก | สิ่งที่เกิดขึ้น | กล้อง | แสง |\n|---|---|---|---|---|---|\n')
    for s in shots: f.write(f"| {s['id']} | {s['start']:.2f}–{s['end']:.2f} | {s['scene']} | {s['action']} | {s['camera']} | {s['light']} |\n")
tl = dict(
    meta=dict(title='สงครามสี่อาณาจักร EP.3 ราชาแห่งเปลวเพลิง', w=1080, h=1920, fps=30, dur=93.5, clock='voice',
              idea='โอมใช้ธาตุที่ห้ารักษาไฟศักดิ์สิทธิ์ที่กลายเป็นสีดำ จนราชาแห่งไฟคุกเข่ายอมเป็นพันธมิตร แต่กองทัพตาแดงมาถึง และผู้นำของมันคือคนที่โอมรู้จักดีที่สุด'),
    scenes=[dict(id=s['key'], start=s['start'], end=s['end'], what=s['action'], camera=s['camera']) for s in shots],
    cuts=[s['end'] for s in shots[:-1]],
    hero=dict(t=61.24, what='white burst -> the sacred fire turns gold'),
    silences=[dict(start=67.0, end=68.8, what='ทั้งท้องพระโรงเงียบกริบ (music drops out)')],
    terms=['อาณาจักรไฟ', 'ธาตุที่ห้า', 'สงครามสี่อาณาจักร'],
    texts=[dict(id='hook', role='hook', text='อาณาจักรที่ร้อนแรงที่สุดในโลก... กำลังถูกไฟสีดำกลืนกิน', **{'from': 0.1}, size=96)],
)
json.dump(tl, open('timeline.json', 'w'), ensure_ascii=False, indent=1)
print([s['frames'] for s in shots], sum(s['frames'] for s in shots))
