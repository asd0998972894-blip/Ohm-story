#!/usr/bin/env python3
"""วางเสียงบรรยาย (vo/narration.mp3) และเสียงยักษ์ (vo/giant.mp3) ลงไทม์ไลน์ของวิดีโอ → vo_track.wav
ช่วงเสียงหาได้จาก ffmpeg silencedetect (noise=-38dB, d=0.35)"""
import subprocess
TOTAL = 89.0
SEG = [(0, 3.0, 0.8), (3.54, 5.97, 4.3), (6.54, 8.34, 8.0), (8.92, 10.34, 10.6), (10.85, 14.27, 13.0),
       (15.17, 15.79, 18.6), (16.75, 17.31, 21.0), (18.13, 19.18, 23.0), (19.54, 21.53, 24.2),
       (22.0, 23.37, 29.5), (23.83, 24.34, 31.3), (25.16, 26.09, 35.0), (26.64, 29.48, 41.5),
       (29.9, 30.9, 45.5), (31.34, 32.04, 47.2), (32.69, 34.85, 53.5), (35.28, 37.96, 56.3),
       (38.39, 41.14, 59.8), (41.86, 42.78, 64.2), (43.16, 44.38, 67.0), (44.98, 46.97, 71.0),
       (47.38, 48.02, 73.4), (48.61, 50.68, 80.0), (51.13, 52.96, 82.6)]
PRE, POST = 0.06, 0.18
parts, labels = [], []
for i, (a, b, at) in enumerate(SEG):
    s, e = max(0, a - PRE), b + POST
    parts.append(f"[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={e-s-0.08}:d=0.08,"
                 f"aformat=sample_rates=48000:channel_layouts=mono,adelay={int((at-(a-s))*1000)}[s{i}]")
    labels.append(f"[s{i}]")
# giant line: pitched down a touch + a little room
parts.append("[1:a]aformat=sample_rates=48000:channel_layouts=mono,asetrate=48000*0.9,aresample=48000,"
             "aecho=0.8:0.6:60:0.25,volume=1.1,adelay=49000[g]")
labels.append("[g]")
fc = ";".join(parts) + ";" + "".join(labels) + f"amix=inputs={len(labels)}:normalize=0,apad=whole_dur={TOTAL},atrim=0:{TOTAL}[out]"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "vo/narration.mp3", "-i", "vo/giant.mp3",
                "-filter_complex", fc, "-map", "[out]", "-ac", "1", "-ar", "48000", "vo_track.wav"], check=True)
print("OK vo_track.wav")
