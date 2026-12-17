"""Sentence timing for EP2 narration (take B).
Character-level alignment from ElevenLabs (first ~89 s) + ffmpeg silencedetect gaps for the tail.
Each sentence is snapped to the middle of the nearest silence gap so cuts land on breaths."""
import json, ast, re, subprocess
SENT = [
 ("title","สงครามสี่อาณาจักร อีพีสอง ... ผลึกแห่งธาตุที่ห้า"),
 ("glow","แสงจากผลึกค่อย ๆ จางลง เหลือเพียงประกายสีขาวที่ฝังอยู่ในฝ่ามือของโอม"),
 ("voice","เสียงปริศนาดังขึ้นอีกครั้ง \"เจ้าไม่ได้เกิดมาไร้พลัง... เจ้าเกิดมาเพื่อพลังที่ยิ่งใหญ่กว่านั้น\""),
 ("five","เสียงนั้นเล่าว่า เมื่อพันปีก่อน โลกนี้เคยมีห้าธาตุ ไฟ น้ำ ลม ดิน และธาตุที่ห้า ธาตุแห่งความสมดุล ที่คอยยึดทั้งสี่ธาตุไว้ด้วยกัน"),
 ("sealed","แต่ผู้ครอบครองธาตุที่ห้าคนสุดท้ายได้หายสาบสูญไป และพลังของมันถูกผนึกไว้ในผลึกนี้"),
 ("decay","ตั้งแต่วันนั้น สมดุลของโลกก็ค่อย ๆ อ่อนแอลง จนธาตุทั้งสี่เริ่มแตกสลายอย่างที่เกิดขึ้นในวันนี้"),
 ("quake","ทันใดนั้น พื้นวิหารก็สั่นสะเทือน"),
 ("army","กองทัพปริศนาชุดดำตาแดง ได้ตามแสงสว่างของผลึกมาจนถึงวิหาร"),
 ("leader","ผู้นำของพวกมันก้าวออกมา ในมือลุกโชนด้วยเปลวไฟสีดำ \"ส่งผลึกมา แล้วข้าจะไว้ชีวิตเจ้า\""),
 ("cornered","โอมถอยหลังจนติดผนัง ไม่มีทางหนีอีกแล้ว"),
 ("attack","เปลวไฟสีดำพุ่งตรงเข้าหาเขา"),
 ("burst","โอมยกมือขึ้นบังหน้าโดยไม่รู้ตัว และแสงสีขาวก็ระเบิดออกจากฝ่ามือ"),
 ("vanish","เปลวไฟสีดำสลายหายไปกลางอากาศ ราวกับไม่เคยมีอยู่จริง"),
 ("stunned","ทหารทุกคนชะงัก แม้แต่ผู้นำของพวกมันก็ยังถอยหลังด้วยความตกใจ"),
 ("retreat","\"ธาตุที่ห้า... เป็นไปไม่ได้\" มันพูดเสียงสั่น ก่อนจะสั่งให้ทั้งกองทัพถอยกลับ"),
 ("master","แต่ก่อนจะหายไปในความมืด มันหันมาทิ้งท้ายว่า \"นายท่านของข้า ตามหาเจ้ามานานแล้ว\""),
 ("morning","เช้าวันต่อมา โอมเดินออกจากป่า กลับไปยังหมู่บ้านที่เหลือเพียงซากปรักหักพัง"),
 ("resolve","เขารู้แล้วว่า ถ้าอยากหยุดสงครามครั้งนี้ เขาต้องเดินทางไปพบกษัตริย์ทั้งสี่ให้ได้"),
 ("who","แต่สิ่งที่โอมยังไม่รู้ก็คือ ใครคือ \"นายท่าน\" ที่อยู่เบื้องหลังกองทัพปริศนา"),
 ("close","และคนผู้นั้น... อาจอยู่ใกล้ตัวเขามากกว่าที่คิด..."),
]
norm = lambda s: re.sub(r'\[[a-z]+\]|\s', '', s)
tr = json.load(open('audio/stt_raw.json'))[1]          # take B
w = ast.literal_eval(tr['words']) if isinstance(tr['words'], str) else tr['words']
chars = []                                             # (char, start, end) without tags
s = ''.join(x['text'] for x in w); spans = []
for x in w:
    for c in x['text']: chars.append([c, x['start'], x['end']])
txt = ''.join(c[0] for c in chars)
# drop tag characters
for m in reversed(list(re.finditer(r'\[[a-z]+\]', txt))): del chars[m.start():m.end()]
txt = ''.join(c[0] for c in chars)
out = subprocess.run(['ffmpeg','-hide_banner','-i','audio/narration.mp3','-af','silencedetect=noise=-35dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
st = [float(v) for v in re.findall(r'silence_start: ([0-9.]+)', out)]; en = [float(v) for v in re.findall(r'silence_end: ([0-9.]+)', out)]
gaps = list(zip(st, en))
dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','audio/narration.mp3'],capture_output=True,text=True).stdout)
segs = []; pos = 0; tail_blocks = None
for i,(k,t) in enumerate(SENT):
    n = norm(t); j = txt.find(n, pos)
    if j >= 0 and j + len(n) <= len(chars):
        a, b = chars[j][1], chars[j+len(n)-1][2]; pos = j + len(n); src = 'align'
    else:
        a = b = None; src = 'silence'
    segs.append(dict(id=i+1, key=k, start=a, end=b, text=t, src=src))
# tail: sentences without alignment -> speech blocks between the big gaps after last aligned end
last = max(s['end'] for s in segs if s['end'] is not None)
missing = [s for s in segs if s['start'] is None]
big = [g for g in gaps if g[0] > last - 0.05 and g[1]-g[0] >= 0.33]
blocks = []; prev = None
edges = [last] + [x for g in big for x in g] + [dur]
# speech blocks = between silences
starts = [last] + [g[1] for g in big]; ends = [g[0] for g in big] + [dur]
blocks = [(a,b) for a,b in zip(starts, ends) if b - a > 0.4]
print('missing', len(missing), 'blocks', [(round(a,2),round(b,2)) for a,b in blocks])
# merge blocks greedily to match number of missing sentences by character share
if missing:
    # first block may be the remainder of the partly aligned sentence
    tot = sum(len(norm(m['text'])) for m in missing)
    if len(blocks) >= len(missing):
        # choose cut points among block boundaries closest to char-proportional positions
        T0, T1 = blocks[0][0], blocks[-1][1]; acc = 0; bi = 0
        for idx, m in enumerate(missing):
            m['start'] = blocks[bi][0] if idx else T0
            acc += len(norm(m['text'])); target = T0 + (T1-T0)*acc/tot
            if idx == len(missing)-1: bi_end = len(blocks)-1
            else:
                bi_end = min(range(bi, len(blocks)-(len(missing)-idx-1)), key=lambda q: abs(blocks[q][1]-target))
            m['end'] = blocks[bi_end][1]; bi = bi_end + 1
# trim end of final speech (silencedetect end-of-file)
for g in gaps:
    if g[0] >= segs[-1]['start'] and g[1] >= dur - 0.05: segs[-1]['end'] = g[0]
for s_ in segs: s_['start'] = round(s_['start'],2); s_['end'] = round(s_['end'],2)
json.dump(dict(source='audio/narration.mp3', take='ElevenLabs eleven_v4, voice "Ohm - Thai Storyteller", take B', duration=round(dur,2),
  method='ElevenLabs character alignment (first ~89 s) + ffmpeg silencedetect -35dB/0.3s for the tail', segments=segs),
  open('audio_timing.json','w'), ensure_ascii=False, indent=1)
for s_ in segs: print(s_['id'], s_['key'], s_['start'], s_['end'], s_['src'])
