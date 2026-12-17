#!/usr/bin/env python3
"""Thai subtitles from audio_timing.json -> subs.ass (burned in, styled) + subs.srt (for upload).
Each sentence is split at the script's spaces into short cards; card boundaries are spread by text length and
snapped to the nearest short pause in the narration (ffmpeg silencedetect d=0.12)."""
import json, os, re, subprocess, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
seg = json.load(open(os.path.join(HERE, 'audio_timing.json')))['segments']
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', os.path.join(HERE, 'audio/narration.mp3'), '-af',
                      'silencedetect=noise=-33dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
pauses = [(a + b) / 2 for a, b in zip(st, en)]

def vis_len(s):  # count only characters that take horizontal space (Thai vowels/tones above/below don't)
    return sum(1 for c in s if not unicodedata.category(c).startswith('M') and c != ' ')

MAXC = 26
def cards(text):
    """split at spaces into cards of <= MAXC visible chars; a quoted part always starts a new card.
    returns [(card_text, is_quote)]"""
    out, cur, curq, q = [], '', None, False
    for w in text.replace(' ๆ', 'ๆ').split():
        wq = q or w.startswith('"')
        if w.startswith('"'): q = True
        if w.endswith('"'): q = False
        w = w.replace('"', '')
        cand = (cur + ' ' + w).strip()
        if cur and (vis_len(cand) > MAXC or wq != curq): out.append((cur, curq)); cur = w
        else: cur = cand
        curq = wq
    if cur: out.append((cur, curq))
    return out

# two-line breaks at Thai word boundaries (set by hand)
BREAKS = '''แสงจากผลึก|ค่อยๆ จางลง
เหลือเพียงประกายสีขาว|ที่ฝังอยู่ในฝ่ามือของโอม
เสียงปริศนา|ดังขึ้นอีกครั้ง
เจ้าไม่ได้เกิดมา|ไร้พลัง...
เจ้าเกิดมาเพื่อพลัง|ที่ยิ่งใหญ่กว่านั้น
ที่คอยยึดทั้งสี่ธาตุ|ไว้ด้วยกัน
แต่ผู้ครอบครองธาตุที่ห้า|คนสุดท้ายได้หายสาบสูญไป
และพลังของมัน|ถูกผนึกไว้ในผลึกนี้
ตั้งแต่วันนั้น|สมดุลของโลกก็ค่อยๆ อ่อนแอลง
จนธาตุทั้งสี่เริ่มแตกสลาย|อย่างที่เกิดขึ้นในวันนี้
กองทัพปริศนา|ชุดดำตาแดง
ได้ตามแสงสว่างของผลึก|มาจนถึงวิหาร
ผู้นำของพวกมัน|ก้าวออกมา
ในมือลุกโชน|ด้วยเปลวไฟสีดำ
โอมถอยหลัง|จนติดผนัง
เปลวไฟสีดำ|พุ่งตรงเข้าหาเขา
โอมยกมือขึ้นบังหน้า|โดยไม่รู้ตัว
และแสงสีขาว|ก็ระเบิดออกจากฝ่ามือ
เปลวไฟสีดำ|สลายหายไปกลางอากาศ
ราวกับ|ไม่เคยมีอยู่จริง
แม้แต่ผู้นำของพวกมัน|ก็ยังถอยหลังด้วยความตกใจ
ก่อนจะสั่งให้|ทั้งกองทัพถอยกลับ
แต่ก่อนจะหายไป|ในความมืด
มันหันมา|ทิ้งท้ายว่า
ตามหาเจ้า|มานานแล้ว
กลับไปยังหมู่บ้าน|ที่เหลือเพียงซากปรักหักพัง
ถ้าอยากหยุด|สงครามครั้งนี้
เขาต้องเดินทาง|ไปพบกษัตริย์ทั้งสี่ให้ได้
แต่สิ่งที่โอม|ยังไม่รู้ก็คือ ใครคือ
ที่อยู่เบื้องหลัง|กองทัพปริศนา
อาจอยู่ใกล้ตัวเขา|มากกว่าที่คิด...'''.split('\n')
BMAP = {b.replace('|', ''): b for b in BREAKS}
def lines(c):
    if c in BMAP: return BMAP[c].split('|')
    if ' ' in c and vis_len(c) > 16: a, b = c.split(' ', 1); return [a, b]
    return [c]

events = []
for s in seg:
    if s['key'] == 'title':      # the title card is already on screen
        continue
    cq = cards(s['text']); cs = [c for c, _ in cq]; L = [vis_len(c) for c in cs]; tot = sum(L)
    t, bounds = s['start'], [s['start']]
    for l in L[:-1]:
        t += (s['end'] - s['start']) * l / tot
        near = [p for p in pauses if s['start'] + 0.3 < p < s['end'] - 0.3 and abs(p - t) < 0.7]
        bounds.append(min(near, key=lambda p: abs(p - t)) if near else t)
    bounds.append(s['end'] + 0.25)
    for i, c in enumerate(cs):
        events.append((bounds[i], bounds[i + 1] - 0.02, c, cq[i][1]))

for i in range(len(events) - 1):   # never overlap the next card
    a, b, c, q = events[i]
    if b > events[i + 1][0] - 0.02: events[i] = (a, events[i + 1][0] - 0.02, c, q)

# shots 04 and 06 (the five-element legend): subtitles at the top, clear of the orb labels
TOP = [(18.44, 31.44), (38.32, 45.67)]
# shots 11 and 13: the glowing palm / shield sit where the subs normally go, so drop the subs lower
LOW = [(60.16, 63.12), (65.48, 70.2)]
def ts_ass(x): h = int(x // 3600); m = int(x % 3600 // 60); return f'{h}:{m:02d}:{x % 60:05.2f}'
def ts_srt(x): ms = int(round(x * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

ass = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Loma,94,&H00FFFFFF,&H00FFFFFF,&H48000000,&H30000000,1,0,0,0,100,100,0,0,3,12,0,2,50,50,540,222
Style: Quote,Loma,96,&H0060E8FF,&H0060E8FF,&H48000000,&H30000000,1,0,0,0,100,100,0,0,3,12,0,2,50,50,540,222

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
NL = chr(92) + 'N'
for a, b, c, q in events:
    top = any(lo <= a < hi for lo, hi in TOP)  # legend shots: orbs + labels fill the lower-middle, so subs go up top
    pos = '\\an8' if top else ''
    ass += f'Dialogue: 0,{ts_ass(a)},{ts_ass(b)},{"Quote" if q else "Sub"},,0,0,{330 if top else (300 if any(lo <= a < hi for lo, hi in LOW) else 0)},,{{\\fad(80,60){pos}}}{NL.join(lines(c))}\n'
open(os.path.join(HERE, 'subs.ass'), 'w').write(ass)
with open(os.path.join(HERE, 'subs.srt'), 'w') as f:
    for i, (a, b, c, q) in enumerate(events, 1): f.write(f'{i}\n{ts_srt(a)} --> {ts_srt(b)}\n' + '\n'.join(lines(c)) + '\n\n')
print(len(events), 'cards')
for a, b, c, q in events: print(f'{a:6.2f}-{b:6.2f} ' + ' / '.join(lines(c)))
