"""Cover / thumbnail for เด็กไร้พลัง (1080x1920).
Frame: S22 t=0.6 (Ohm on the purple null-ring, fire dying behind). The frame is shifted down 200 px
so the hook text sits above his head, inside the centre area that TikTok/Shorts grids keep.
Text is rendered with libass (correct Thai mark stacking).  usage: python3 make_cover.py"""
import subprocess, pathlib
EP = pathlib.Path(__file__).resolve().parents[3] / 'episodes' / '2026-12-17_no_power'
OUT = EP / 'publish'
OUT.mkdir(exist_ok=True)
frame = OUT / 'cover_frame.png'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '0.6', '-i', str(EP / 'renders' / 'shot22.mp4'), '-frames:v', '1', str(frame)], check=True)

ass = OUT / 'cover.ass'
ass.write_text(r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Small,Loma,96,&H00FFFFFF,&H00FFFFFF,&H00180A14,&H80000000,-1,0,0,0,100,100,0,0,1,8,4,5,40,40,0,1
Style: Big,Loma,186,&H004DD3FF,&H004DD3FF,&H00401030,&H90000000,-1,0,0,0,100,100,0,0,1,12,6,5,40,40,0,1
Style: Tag,Loma,64,&H00FFFFFF,&H00FFFFFF,&H006A2A5A,&H80000000,-1,0,0,0,100,100,2,0,1,6,2,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.00,0:00:01.00,Small,,0,0,0,,{\pos(540,400)}ทุกคนมีพลังวิเศษ...
Dialogue: 0,0:00:00.00,0:00:01.00,Big,,0,0,0,,{\pos(540,590)}ยกเว้นผม
Dialogue: 0,0:00:00.00,0:00:01.00,Tag,,0,0,0,,{\pos(540,1560)}เด็กไร้พลัง · ภาค 1
""", encoding='utf-8')

a = str(ass).replace(':', r'\:')
vf = ("[0:v]split[a][b];[a]scale=1080:1920,boxblur=30:3,eq=brightness=-0.15[bg];"
      "[b]crop=1080:1720:0:0,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='min(255,Y*255/220)'[fg];"
      "[bg][fg]overlay=0:200,format=rgb24,"
      "eq=contrast=1.08:saturation=1.15,vignette=PI/5,"
      f"ass='{a}'[v]")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', str(frame), '-filter_complex', vf, '-map', '[v]',
                '-frames:v', '1', str(OUT / 'cover.png')], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(OUT / 'cover.png'), '-q:v', '2', str(OUT / 'cover.jpg')], check=True)
frame.unlink(); ass.unlink()
print('OK', OUT / 'cover.png')
