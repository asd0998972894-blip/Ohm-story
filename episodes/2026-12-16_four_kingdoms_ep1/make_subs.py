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
    words = text.replace('"', '').split()
    out, cur = [], ''
    for w in words:
        cand = (cur + ' ' + w).strip()
        if cur and vis_len(cand) > MAXC: out.append(cur); cur = w
        else: cur = cand
    if cur: out.append(cur)
    return out

# two-line breaks at Thai word boundaries (Thai has no spaces between words, so they are set by hand)
BREAKS = '''ในโลกที่ถูกแบ่ง|ออกเป็นสี่อาณาจักร
แต่ละอาณาจักร|ต่างมีพลังธาตุเป็นของตัวเอง
ผู้ควบคุม|เปลวเพลิงอันร้อนแรง
ผู้ควบคุม|สายน้ำและมหาสมุทร
ผู้ควบคุม|ผืนพิภพและภูเขา
ทั้งสี่อาณาจักร|ต่างอยู่ร่วมกันอย่างสงบสุข
ภายใต้สนธิสัญญา|ที่ห้ามไม่ให้ใครเปิดสงคราม
เหตุการณ์ประหลาด|ก็เกิดขึ้นพร้อมกันทั่วทั้งโลก
เปลวไฟสีดำ|ปรากฏขึ้นในอาณาจักรไฟ
แม่น้ำทั่วอาณาจักรน้ำ|หยุดไหล
พายุขนาดมหึมา|พัดถล่มอาณาจักรลม
และแผ่นดินในอาณาจักรดิน|เริ่มแตกร้าวอย่างรุนแรง
กษัตริย์ทั้งสี่ก็ได้รับสารลึกลับ|ที่มีข้อความเหมือนกัน
จงส่งมอบ|แก่นธาตุทั้งสี่
มิฉะนั้นอาณาจักรของพวกเจ้า|จะถูกทำลาย
ในขณะที่กษัตริย์|กำลังหาคำตอบ
กองทัพปริศนา|ก็เริ่มบุกโจมตีหมู่บ้านชายแดน
หนึ่งในนั้น|คือหมู่บ้านของโอม
เด็กหนุ่มธรรมดาที่เกิดมา|โดยไม่มีพลังธาตุเหมือนคนอื่น
ระหว่างหลบหนี|จากการโจมตี
โอมได้พลัดหลง|เข้าไปในป่าโบราณ
และพบกับวิหารลึกลับ|ที่ไม่มีใครเคยค้นพบมาก่อน
ภายในวิหาร|มีผลึกสีขาวลอยอยู่กลางแท่นหิน
แสงประหลาด|ก็ส่องสว่างไปทั่วทั้งวิหาร
พร้อมกับเสียงปริศนา|ที่ดังขึ้นในหัวของเขา
ผู้ครอบครองธาตุที่ห้า|ก็ปรากฏตัวแล้ว
แต่สิ่งที่โอม|ยังไม่รู้ก็คือ
อาจเป็นจุดเริ่มต้นของสงคราม|ครั้งใหญ่ที่สุดในประวัติศาสตร์
และความลับ|ของธาตุที่ห้า
กำลังจะเปลี่ยนชะตากรรม|ของทั้งสี่อาณาจักรไปตลอดกาล...'''.split('\n')
BMAP = {b.replace('|', ''): b for b in BREAKS}
def lines(c):
    if c in BMAP: return BMAP[c].split('|')
    if ' ' in c and vis_len(c) > 16: a, b = c.split(' ', 1); return [a, b]
    return [c]

events = []
for s in seg:
    if s['key'] == 'title':      # the title card is already on screen
        continue
    quote = s['text'].startswith('"')
    cs = cards(s['text']); L = [vis_len(c) for c in cs]; tot = sum(L)
    t, bounds = s['start'], [s['start']]
    for l in L[:-1]:
        t += (s['end'] - s['start']) * l / tot
        near = [p for p in pauses if s['start'] + 0.3 < p < s['end'] - 0.3 and abs(p - t) < 0.7]
        bounds.append(min(near, key=lambda p: abs(p - t)) if near else t)
    bounds.append(s['end'] + 0.25)
    for i, c in enumerate(cs):
        events.append((bounds[i], bounds[i + 1] - 0.02, c, quote))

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
Style: Sub,Loma,94,&H00FFFFFF,&H00FFFFFF,&H48000000,&H48000000,1,0,0,0,100,100,0,0,3,12,0,2,50,50,540,222
Style: Quote,Loma,96,&H0060E8FF,&H0060E8FF,&H48000000,&H48000000,1,0,0,0,100,100,0,0,3,12,0,2,50,50,540,222

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
NL = chr(92) + 'N'
for a, b, c, q in events:
    ass += f'Dialogue: 0,{ts_ass(a)},{ts_ass(b)},{"Quote" if q else "Sub"},,0,0,0,,{{\\fad(80,60)}}{NL.join(lines(c))}\n'
open(os.path.join(HERE, 'subs.ass'), 'w').write(ass)
with open(os.path.join(HERE, 'subs.srt'), 'w') as f:
    for i, (a, b, c, q) in enumerate(events, 1): f.write(f'{i}\n{ts_srt(a)} --> {ts_srt(b)}\n' + '\n'.join(lines(c)) + '\n\n')
print(len(events), 'cards')
for a, b, c, q in events: print(f'{a:6.2f}-{b:6.2f} ' + ' / '.join(lines(c)))
