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

MAXC = 24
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

# two-line breaks at Thai word boundaries (set by hand; others split at the first space)
BREAKS = """สามวันต่อมา|โอมเดินทางข้ามหุบเขา
นครแห่งเปลวเพลิง|ก็ปรากฏตรงหน้า
ปราสาทยักษ์ตั้งตระหง่าน|บนภูเขาไฟ
ล้อมรอบด้วย|แม่น้ำลาวา
แต่ไฟบนหอคอยครึ่งเมือง...|กลายเป็นสีดำไปแล้ว
ทหารยาม|ยกหอกขวางเขาไว้
เด็กไร้พลังอย่างเจ้า|ไม่มีสิทธิ์เข้าเฝ้าราชา
เขาแค่|เปิดฝ่ามือออก
จนทหารทุกคน|ต้องถอยหลัง
ในท้องพระโรง|ที่ลุกโชนด้วยไฟ
ราชาแห่งไฟ|จ้องมองเขาจากบัลลังก์
ธาตุที่ห้า...|ข้านึกว่ามันเป็นแค่ตำนาน
ราชาชี้ไปที่|เปลวไฟศักดิ์สิทธิ์กลางห้อง
ไฟที่ไม่เคยดับ|มาพันปี
ตอนนี้|กลายเป็นสีดำ
และไม่มีพลังใด|ดับมันได้
แล้ววางมือลง|บนเปลวไฟดำ...
และไฟดำก็กลับกลายเป็น|เปลวเพลิงสีทองดังเดิม
ทั้งท้องพระโรง|เงียบกริบ
ก่อนที่ราชาแห่งไฟ|จะลุกขึ้น
แล้วคุกเข่าลง|ต่อหน้าเด็กหนุ่ม
อาณาจักรไฟ...|ขอยืนเคียงข้างเจ้า
ระฆังเตือนภัย|ก็ดังก้องไปทั้งเมือง
คบไฟนับพันดวง|ลุกขึ้นพร้อมกัน
กองทัพตาแดง|มาถึงแล้ว
และคนที่ยืน|นำหน้าพวกมัน
และคนที่ยืน|นำหน้าพวกมัน
ค่อยๆ|ถอดผ้าคลุมออก...
เป็นใบหน้า|ที่โอมจำได้ดีที่สุด""".split('\n')
BMAP = {b.replace('|', ''): b for b in BREAKS}
def lines(c):
    if c in BMAP: return BMAP[c].split('|')
    if ' ' in c and vis_len(c) > 15: a, b = c.split(' ', 1); return [a, b]
    return [c]

events = []
for s in seg:
    if s['key'] in ('hook', 'title'):      # the hook line and the title are big on-screen text of their own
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
for i in range(len(events) - 1):   # a dangling "ค่อยๆ" belongs with the verb on the next card
    a_, b_, c_, q_ = events[i]
    if c_.endswith(' ค่อยๆ'):
        events[i] = (a_, b_, c_[:-6], q_); n = events[i + 1]; events[i + 1] = (n[0], n[1], 'ค่อยๆ ' + n[2], n[3])
for i in range(len(events) - 1):   # never overlap the next card
    a, b, c, q = events[i]
    if b > events[i + 1][0] - 0.02: events[i] = (a, events[i + 1][0] - 0.02, c, q)

# Placement per shot so the subs never cover the subject (checked on the shot stills):
#  default = low, 260 px above the bottom (clear of the platform caption/buttons band, over feet/floor/body)
#  TOP: shot 04 (Ohm fills the lower frame, sky above), shot 06 (guards low in frame), shot 16 (full-figure kneel)
TOP = [(14.76, 22.70), (26.60, 33.30), (69.94, 71.72)]
def ts_ass(x): h = int(x // 3600); m = int(x % 3600 // 60); return f'{h}:{m:02d}:{x % 60:05.2f}'
def ts_srt(x): ms = int(round(x * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'

# subtitle size: EP2 used 94 px; the user asked for a bit smaller but still easy to read -> 76 px (box outline 9)
ass = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Loma,76,&H00FFFFFF,&H00FFFFFF,&H50000000,&H30000000,1,0,0,0,100,100,0,0,3,9,0,2,60,60,540,260
Style: Quote,Loma,78,&H0060E8FF,&H0060E8FF,&H50000000,&H30000000,1,0,0,0,100,100,0,0,3,9,0,2,60,60,540,260
Style: Hook,Loma,96,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,1,0,0,0,100,100,0,0,1,7,4,8,50,50,540,300
Style: HookRed,Loma,104,&H006A50FF,&H006A50FF,&H00000000,&H90000000,1,0,0,0,100,100,0,0,1,7,4,8,50,50,540,300
Style: TitleS,Loma,64,&H00F0F0F0,&H00F0F0F0,&H00000000,&H90000000,1,0,0,0,100,100,6,0,1,5,3,8,50,50,540,330
Style: Title,Loma,128,&H0040C8FF,&H0040C8FF,&H00102040,&H90000000,1,0,0,0,100,100,2,0,1,8,5,8,40,40,540,420
Style: EndCard,Loma,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,1,0,0,0,100,100,2,0,1,5,0,5,50,50,540,0

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
NL = chr(92) + 'N'
# hook (0-4.4): the spoken hook line as big text in the sky above the black-fire tower; red on "ไฟสีดำ"
ass += f'Dialogue: 1,{ts_ass(0.10)},{ts_ass(4.38)},Hook,,0,0,0,,{{\\fad(150,120)}}อาณาจักรที่ร้อนแรง{NL}ที่สุดในโลก...\n'
ass += f'Dialogue: 1,{ts_ass(1.90)},{ts_ass(4.38)},HookRed,,0,0,560,,{{\\fad(200,120)}}กำลังถูกไฟสีดำ{NL}กลืนกิน\n'
# title (shot 02)
ass += f'Dialogue: 1,{ts_ass(4.70)},{ts_ass(9.35)},TitleS,,0,0,0,,{{\\fad(300,250)}}สงครามสี่อาณาจักร  EP.3\n'
ass += f'Dialogue: 1,{ts_ass(4.85)},{ts_ass(9.35)},Title,,0,0,0,,{{\\fad(400,250)\\t(0,600,\\fscx100\\fscy100)\\fscx112\\fscy112}}ราชาแห่ง{NL}เปลวเพลิง\n'
# end card over the fade to black
ass += f'Dialogue: 1,{ts_ass(91.75)},{ts_ass(93.50)},EndCard,,0,0,0,,{{\\fad(300,0)}}ติดตามตอนต่อไป...\n'
for a, b, c, q in events:
    top = any(lo <= a < hi for lo, hi in TOP)
    pos = '\\an8' if top else ''
    ass += f'Dialogue: 0,{ts_ass(a)},{ts_ass(b)},{"Quote" if q else "Sub"},,0,0,{300 if top else 0},,{{\\fad(80,60){pos}}}{NL.join(lines(c))}\n'
open(os.path.join(HERE, 'subs.ass'), 'w').write(ass)
with open(os.path.join(HERE, 'subs.srt'), 'w') as f:
    for i, (a, b, c, q) in enumerate(events, 1): f.write(f'{i}\n{ts_srt(a)} --> {ts_srt(b)}\n' + '\n'.join(lines(c)) + '\n\n')
print(len(events), 'cards')
for a, b, c, q in events: print(f'{a:6.2f}-{b:6.2f} {"Q" if q else " "} ' + ' / '.join(lines(c)))
