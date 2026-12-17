#!/usr/bin/env python3
"""Burned-in Thai subtitles from the measured word times. The hook line (0–3.7 s) and the last line (43–45 s)
are already on screen as big type, and the element names are labelled in the picture, so those get no card."""
CARDS = [  # start, end, text, quote(commander)
    (3.81, 5.06, 'แต่เมื่อคืนนี้…', 0), (5.12, 8.75, 'ผลึกโบราณ ได้ทิ้งประกายสีขาว\\Nไว้ในฝ่ามือของโอม', 0),
    (8.96, 11.62, 'ตำนานเล่าว่า\\Nโลกนี้มีห้าธาตุ', 0), (14.24, 16.74, 'และธาตุที่ห้า\\Nธาตุแห่งความสมดุล', 0), (16.76, 18.55, 'ที่หายไปเมื่อพันปีก่อน', 0),
    (18.86, 22.25, 'คืนนี้ กองทัพตาแดง\\Nตามแสงนั้นมาจนถึงวิหาร', 0), (22.44, 23.7, 'ส่งผลึกมา…', 1), (23.72, 25.66, 'แล้วข้าจะไว้ชีวิตเจ้า', 1),
    (25.74, 26.86, 'โอมไม่มีทางหนี', 0), (26.88, 28.46, 'เปลวไฟสีดำพุ่งเข้ามา', 0), (28.48, 29.96, 'เขายกมือขึ้นบังหน้า…', 0),
    (29.98, 32.46, 'และแสงสีขาว\\Nก็ระเบิดออกจากฝ่ามือ!', 0), (32.75, 34.98, 'ไฟดำ\\Nสลายหายไปกลางอากาศ', 0), (35.04, 37.32, 'ธาตุที่ห้า…\\Nเป็นไปไม่ได้', 1),
    (37.36, 39.62, 'ก่อนจากไป\\Nมันหันมาทิ้งท้าย', 0), (39.68, 41.24, 'นายท่านของข้า…', 1), (41.28, 43.1, 'ตามหาเจ้ามานานแล้ว', 1),
]
def ts(x): return f'0:{int(x // 60):02d}:{x % 60:05.2f}'
ass = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Loma,80,&H00FFFFFF,&H00FFFFFF,&H00100508,&H00000000,1,0,0,0,100,100,0,0,1,7,0,2,60,60,330,222
Style: Quote,Loma,84,&H008080FF,&H008080FF,&H00100508,&H00000000,1,0,0,0,100,100,0,0,1,7,0,2,60,60,330,222

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
srt = []
for i, (a, b, txt, q) in enumerate(CARDS, 1):
    ass += f'Dialogue: 0,{ts(a)},{ts(b)},{"Quote" if q else "Sub"},,0,0,0,,{{\\fad(60,60)}}{txt}\n'
    f = lambda x: f'00:{int(x // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)):03d}'
    srt.append(f'{i}\n{f(a)} --> {f(b)}\n{txt.replace(chr(92) + "N", chr(10))}\n')
open('subs.ass', 'w').write(ass); open('subs.srt', 'w').write('\n'.join(srt)); print(len(CARDS), 'cards')
