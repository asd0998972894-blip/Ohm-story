#!/usr/bin/env python3
"""OHM STORY final export: 9:16 vertical MP4 for YouTube Shorts / TikTok.

  python3 ohm_export.py --video edit.mp4 --out final.mp4
  python3 ohm_export.py --video edit.mp4 --audio mix.wav --out final.mp4
  python3 ohm_export.py --video edit.mp4 --audio mix.wav --lut look.cube --out final.mp4

- Fills 1080x1920 (scale + centre crop; use --fit pad to letterbox instead)
- H.264 High, yuv420p, constant frame rate, AAC 48 kHz 192 kbps, +faststart
- --audio replaces the clip's sound with the finished mix (from ohm-audio-mix)
- --lut applies a .cube colour grade (FFmpeg lut3d)
"""
import argparse
import subprocess


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video", required=True)
    ap.add_argument("--audio", help="finished audio mix to use instead of the video's audio")
    ap.add_argument("--out", required=True)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--fit", choices=["crop", "pad"], default="crop")
    ap.add_argument("--lut", help=".cube LUT file for colour grading")
    ap.add_argument("--crf", type=int, default=18)
    a = ap.parse_args()

    W, H = 1080, 1920
    if a.fit == "crop":
        vf = f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}"
    else:
        vf = (f"scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,"
              f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=black")
    if a.lut:
        vf += f",lut3d=file='{a.lut}'"
    vf += f",fps={a.fps},setsar=1,format=yuv420p"

    cmd = ["ffmpeg", "-y", "-v", "error", "-i", a.video]
    if a.audio:
        cmd += ["-i", a.audio, "-map", "0:v:0", "-map", "1:a:0", "-shortest"]
    else:
        cmd += ["-map", "0:v:0", "-map", "0:a:0?"]
    cmd += ["-vf", vf, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow",
            "-crf", str(a.crf), "-maxrate", "16M", "-bufsize", "32M",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart", a.out]
    subprocess.run(cmd, check=True)
    print(f"OK {a.out}")


if __name__ == "__main__":
    main()
