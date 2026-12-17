"""Build subtitles.ass (Thai, Loma Bold) from subs_cues.py.
Long lines are broken by hand at phrase boundaries (Thai has no spaces for libass to wrap on).
usage: python3 make_subs.py <out.ass>"""
import sys
from PIL import ImageFont
from subs_cues import CUES, BAND_Y

FONT = "/usr/share/fonts/opentype/tlwg/Loma-Bold.otf"
SIZE = 84
MAXW = 860  # px; keeps clear of the right-edge buttons on TikTok/Shorts
# manual break points for long cues ("|" = line break)
BREAKS = {
    "ทุกคนต้องไปแตะคริสตัลกลางเมือง": "ทุกคนต้องไปแตะ|คริสตัลกลางเมือง",
    "คนข้างหลังผมเรียกสายฟ้าได้": "คนข้างหลังผม|เรียกสายฟ้าได้",
    "ผมกลายเป็นคนเดียวในเมือง": "ผมกลายเป็น|คนเดียวในเมือง",
    "แล้วเรียนรู้ที่จะใช้ชีวิต": "แล้วเรียนรู้|ที่จะใช้ชีวิต",
    "พลังไฟของเด็กคนหนึ่ง ควบคุมไม่ได้": "พลังไฟของเด็กคนหนึ่ง|ควบคุมไม่ได้",
    "คนที่มีพลังทุกคนพยายามหยุดมัน": "คนที่มีพลังทุกคน|พยายามหยุดมัน",
    "และทุกที่ที่ผมเดินผ่าน": "และทุกที่|ที่ผมเดินผ่าน",
    "คือ ทำให้พลังของทุกคน": "คือ ทำให้|พลังของทุกคน",
}
font = ImageFont.truetype(FONT, SIZE)

def ts(t):
    cs = int(round(t * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"

head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Loma,132,&H00FFFFFF,&H00FFFFFF,&H00401A2A,&H00000000,-1,0,0,0,100,100,2,0,1,7,0,5,60,60,0,1
Style: Sub,Loma,{SIZE},&H00FFFFFF,&H00FFFFFF,&H00141018,&H96000000,-1,0,0,0,100,100,0,0,1,6,3,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
rows = []
for a, b, text, pos in CUES:
    t = BREAKS.get(text, text)
    for line in t.split("|"):
        w = font.getlength(line)
        if w > MAXW:
            sys.exit(f"too wide ({w:.0f}px): {line}")
    y = BAND_Y[pos]
    # fade + small pop so each line lands gently
    fx = r"{\an5\pos(540,%d)\fad(70,90)\fscx92\fscy92\t(0,120,\fscx100\fscy100)}" % y
    rows.append(f"Dialogue: 0,{ts(a)},{ts(b)},Sub,,0,0,0,,{fx}{t.replace('|', chr(92) + 'N')}")
# end title (S26 tail): series name, lower band over the collar so the eyes and brows stay clear
TITLE = (58.85, 60.0)
rows.append(f"Dialogue: 1,{ts(TITLE[0])},{ts(TITLE[1])},Title,,0,0,0,,"
            r"{\an5\pos(540,1330)\fad(250,0)\blur1.5\3c&H7A2C5A&\fscx88\fscy88\t(0,500,\fscx100\fscy100)}เด็กไร้พลัง"
            r"{\fs64\3c&H401A2A&}\N· ภาค 1 ·")
open(sys.argv[1], "w", encoding="utf-8").write(head + "\n".join(rows) + "\n")
print(len(rows), "cues")
