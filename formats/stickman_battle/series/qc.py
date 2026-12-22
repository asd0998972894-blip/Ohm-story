#!/usr/bin/env python3
"""QC for the 16:9 / 60 fps stickman series (ohm_qc.py checks 9:16, so the series has its own).

    python3 formats/stickman_battle/series/qc.py <episode>/final.mp4 --seconds 150 --out <episode>/qc_report.txt --sheet <episode>/qc_sheet.jpg
"""
import argparse, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--seconds', type=int, default=150); ap.add_argument('--out', required=True); ap.add_argument('--sheet')
a = ap.parse_args()
run = lambda c: subprocess.run(c, capture_output=True, check=True)
probe = lambda: json.loads(run(['ffprobe', '-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', a.video]).stdout)
gray = lambda: np.frombuffer(run(['ffmpeg', '-v', 'error', '-i', a.video, '-vf', 'scale=160:90:flags=area,format=gray', '-f', 'rawvideo', '-']).stdout, np.uint8).reshape(-1, 90, 160).astype(np.int16)
audio = lambda: run(['ffmpeg', '-hide_banner', '-nostats', '-i', a.video, '-vn', '-af', 'silencedetect=n=-50dB:d=0.5,ebur128=peak=true:framelog=quiet', '-f', 'null', '-']).stderr.decode()
def sheet():
    if a.sheet: run(['ffmpeg', '-y', '-v', 'error', '-i', a.video, '-vf', f'fps=1/{a.seconds / 50},scale=384:-1,tile=5x10:padding=4:color=white', '-frames:v', '1', '-q:v', '3', a.sheet])
with ThreadPoolExecutor(4) as ex: P, G, A, _ = [f.result() for f in (ex.submit(probe), ex.submit(gray), ex.submit(audio), ex.submit(sheet))]

v = next(s for s in P['streams'] if s['codec_type'] == 'video'); s = next(s for s in P['streams'] if s['codec_type'] == 'audio')
n = int(v['nb_read_packets']); D = np.abs(np.diff(G, axis=0)).mean((1, 2)); run_, longest, at = 0, 0, 0
for i, x in enumerate(D):
    run_ = run_ + 1 if x < 0.02 else 0
    if run_ > longest: longest, at = run_, i
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', A)[-1]); TP = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', A)[-1]); sil = re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)', A)
black = int((G.mean((1, 2)) < 6).sum()); persec = [float(D[i * 60:i * 60 + 60].mean()) for i in range(a.seconds)]
R = [('resolution 1920x1080', (v['width'], v['height']) == (1920, 1080), f"{v['width']}x{v['height']}"), ('60 fps constant', v['avg_frame_rate'] == '60/1' == v['r_frame_rate'], v['avg_frame_rate']), (f'{a.seconds * 60} frames', n == a.seconds * 60, str(n)),
     (f'video length {a.seconds} s', abs(float(v['duration']) - a.seconds) < 0.001, v['duration']), ('audio length', abs(float(s['duration']) - a.seconds) < 0.05, s['duration']), ('H.264 yuv420p + AAC 48 kHz', (v['codec_name'], v['pix_fmt'], s['codec_name'], s['sample_rate']) == ('h264', 'yuv420p', 'aac', '48000'), f"{v['codec_name']} {v['pix_fmt']} {s['codec_name']} {s['sample_rate']}"),
     ('no still picture (longest run of identical frames < 6)', longest < 6, f'{longest} frames at {at / 60:.2f}s'), ('every second moves', min(persec) > 0.2, f'calmest second: {int(np.argmin(persec))} ({min(persec):.2f}), median {np.median(persec):.2f}'), ('no black frames', black == 0, str(black)),
     ('loudness -14 LUFS +-1', abs(I + 14) <= 1, f'{I} LUFS'), ('true peak <= -1 dBTP', TP <= -1, f'{TP} dBTP'), ('silence > 0.5 s', len(sil) == 0, ', '.join(f'{x}s for {y}s' for x, y in sil) or 'none')]
txt = '\n'.join(f"{'PASS' if ok else 'CHECK'}  {k}: {d}" for k, ok, d in R) + f"\nsize: {int(P['format']['size']) / 1e6:.1f} MB\n"
open(a.out, 'w').write(txt); print(txt)
