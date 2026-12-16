#!/usr/bin/env python3
"""OHM STORY quality check for a finished (or draft) video.

  python3 ohm_qc.py final.mp4                    # report to stdout
  python3 ohm_qc.py final.mp4 --sheet sheet.jpg  # also a contact sheet for human review

Checks (FFmpeg only):
  format      1080x1920 (9:16), H.264, yuv420p, fps, AAC 48 kHz
  loudness    integrated LUFS (target -14 +/- 1), true peak (<= -1.0 dBTP)
  freeze      still segments >= 2.5 s  (catches "slideshow" shots, a channel rule)
  black       black frames >= 0.3 s
  silence     audio gaps >= 1.5 s
Exit code 1 if any FAIL.
"""
import argparse
import json
import re
import subprocess
import sys


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    out = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path]).stdout
    return json.loads(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--sheet", help="write a contact sheet image (frames every N seconds)")
    ap.add_argument("--every", type=float, default=2.0, help="contact sheet interval in seconds")
    ap.add_argument("--freeze-sec", type=float, default=2.5)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    info = probe(a.video)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"]["duration"])
    results = []

    def add(name, ok, detail, warn=False):
        results.append({"check": name, "status": "PASS" if ok else ("WARN" if warn else "FAIL"), "detail": detail})

    if v is None:
        add("video stream", False, "no video stream")
    else:
        w, h = v["width"], v["height"]
        num, den = (int(x) for x in v.get("avg_frame_rate", "0/1").split("/"))
        fps = num / den if den else 0
        add("resolution 9:16", (w, h) == (1080, 1920), f"{w}x{h}", warn=abs(w / h - 9 / 16) < 0.01)
        add("codec", v["codec_name"] == "h264" and v.get("pix_fmt") == "yuv420p",
            f"{v['codec_name']} {v.get('pix_fmt')}")
        add("frame rate", 23.9 <= fps <= 60.1, f"{fps:.2f} fps")
    add("duration", dur >= 1, f"{dur:.2f} s")

    if au is None:
        add("audio stream", False, "no audio stream")
    else:
        add("audio format", au["codec_name"] == "aac" and au.get("sample_rate") == "48000",
            f"{au['codec_name']} {au.get('sample_rate')} Hz", warn=True)
        err = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-map", "0:a:0",
                   "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
        summary = err[err.rfind("Summary:"):]
        i_m = re.search(r"I:\s+(-?[\d.]+) LUFS", summary)
        tp_m = re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary)
        if i_m:
            lufs = float(i_m.group(1))
            add("loudness", abs(lufs + 14) <= 1.0, f"{lufs} LUFS (target -14)", warn=abs(lufs + 14) <= 3)
        if tp_m:
            tp = float(tp_m.group(1))
            add("true peak", tp <= -1.0, f"{tp} dBTP (max -1.0)")
        err = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-map", "0:a:0",
                   "-af", "silencedetect=n=-45dB:d=1.5", "-f", "null", "-"]).stderr
        gaps = re.findall(r"silence_start: (-?[\d.]+)", err)
        add("silence gaps", not gaps, f"{len(gaps)} gap(s) >= 1.5 s at {', '.join(gaps[:8])}" if gaps else "none",
            warn=True)

    if v is not None:
        err = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-map", "0:v:0",
                   "-vf", f"freezedetect=n=0.003:d={a.freeze_sec},blackdetect=d=0.3:pix_th=0.08",
                   "-f", "null", "-"]).stderr
        freezes = re.findall(r"freeze_start: ([\d.]+)", err)
        blacks = re.findall(r"black_start:([\d.]+)", err)
        add("no still/slideshow shots", not freezes,
            f"{len(freezes)} still segment(s) >= {a.freeze_sec}s at {', '.join(freezes[:8])}" if freezes else "none")
        add("black frames", not blacks, f"at {', '.join(blacks[:8])}" if blacks else "none", warn=True)

    if a.sheet and v is not None:
        n = max(1, int(dur / a.every))
        cols = 6
        rows = (n + cols - 1) // cols
        run(["ffmpeg", "-y", "-v", "error", "-i", a.video, "-vf",
             f"fps=1/{a.every},scale=270:-1,drawtext=text='%{{pts\\:hms}}':x=6:y=6:fontsize=20:"
             f"fontcolor=white:box=1:boxcolor=black@0.6,tile={cols}x{rows}",
             "-frames:v", "1", a.sheet])

    if a.json:
        print(json.dumps(results, ensure_ascii=False, indent=1))
    else:
        for r in results:
            print(f"[{r['status']}] {r['check']}: {r['detail']}")
        if a.sheet:
            print(f"contact sheet: {a.sheet}  (check Ohm's face, hair, outfit in every frame)")
    sys.exit(1 if any(r["status"] == "FAIL" for r in results) else 0)


if __name__ == "__main__":
    main()
