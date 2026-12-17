#!/usr/bin/env python3
"""OHM STORY audio mixer: narration + background music (auto-ducked) + sound effects.

Uses only FFmpeg filters (no Python packages needed).

Examples
  python3 ohm_mix.py --narration voice.wav --out mix.wav
  python3 ohm_mix.py --narration voice.wav --music bgm.mp3 --sfx sfx.csv --out mix.wav

Music can also be a list of cues (music changes mood during the story):
  --music-cues cues.csv      columns: start_sec,end_sec,file,volume_db[,fade_in,fade_out]
                             (optional fades in seconds; e.g. fade_out 0.05 = hard cut on a story hit)

SFX CSV columns: time_sec,file,volume_db   (lines starting with # are ignored)
"""
import argparse
import csv
import json
import os
import subprocess
import sys
import tempfile


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return float(out)


def read_csv(path):
    rows = []
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.reader(f):
            if not row or row[0].strip().startswith("#"):
                continue
            rows.append([c.strip() for c in row])
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--narration", required=True, help="Thai narration audio (the timing master)")
    ap.add_argument("--music", help="one background music file for the whole clip")
    ap.add_argument("--music-cues", help="CSV start_sec,end_sec,file,volume_db (mood changes)")
    ap.add_argument("--sfx", help="CSV time_sec,file,volume_db")
    ap.add_argument("--music-db", type=float, default=-18.0, help="music level before ducking (default -18 dB)")
    ap.add_argument("--duck", type=float, default=20.0, help="sidechain ratio while narration speaks (default 20 = strong ducking)")
    ap.add_argument("--tail", type=float, default=1.5, help="seconds of music after narration ends")
    ap.add_argument("--lufs", type=float, default=-14.0, help="final integrated loudness (default -14 LUFS)")
    ap.add_argument("--tp", type=float, default=-1.5, help="final true peak (default -1.5 dBTP)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--dry-run", action="store_true", help="print the ffmpeg command only")
    a = ap.parse_args()

    if a.music and a.music_cues:
        sys.exit("use --music OR --music-cues, not both")

    total = probe_duration(a.narration) + a.tail
    inputs = ["-i", a.narration]
    chains = []
    idx = 1

    # Narration: clean up, keep it mono-centred, pad to total length.
    chains.append(
        f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,"
        f"highpass=f=70,apad=whole_dur={total:.3f}[narr]"
    )
    chains.append("[narr]asplit=2[narr_mix][narr_key]")
    mix_labels = ["[narr_mix]"]

    # Music bed.
    music_parts = []
    if a.music:
        music_parts.append((0.0, total, a.music, a.music_db, None, None))
    if a.music_cues:
        for r in read_csv(a.music_cues):
            fi = float(r[4]) if len(r) > 4 and r[4] else None
            fo = float(r[5]) if len(r) > 5 and r[5] else None
            music_parts.append((float(r[0]), float(r[1]), r[2], float(r[3]) if len(r) > 3 else a.music_db, fi, fo))

    if music_parts:
        labels = []
        for n, (start, end, path, db, fi, fo) in enumerate(music_parts):
            inputs += ["-stream_loop", "-1", "-i", path]
            dur = max(0.1, end - start)
            fade = min(1.5, dur / 4)
            fi = fade if fi is None else min(fi, dur / 2)
            fo = fade if fo is None else min(fo, dur / 2)
            chains.append(
                f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"atrim=0:{dur:.3f},asetpts=PTS-STARTPTS,volume={db}dB,"
                f"afade=t=in:d={fi:.3f},afade=t=out:st={dur - fo:.3f}:d={fo:.3f},"
                f"adelay={int(start * 1000)}:all=1[m{n}]"
            )
            labels.append(f"[m{n}]")
            idx += 1
        if len(labels) > 1:
            chains.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=longest[musicraw]")
        else:
            chains.append(f"{labels[0]}anull[musicraw]")
        chains.append(f"[musicraw]apad=whole_dur={total:.3f},atrim=0:{total:.3f}[musicpad]")
        # Duck music under narration.
        chains.append(
            f"[musicpad][narr_key]sidechaincompress=threshold=0.015:ratio={a.duck}:"
            f"attack=15:release=350:makeup=1[music]"
        )
        mix_labels.append("[music]")
    else:
        chains.append("[narr_key]anullsink")

    # Sound effects at exact times.
    if a.sfx:
        for n, r in enumerate(read_csv(a.sfx)):
            t, path = float(r[0]), r[1]
            db = float(r[2]) if len(r) > 2 else -6.0
            inputs += ["-i", path]
            chains.append(
                f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"volume={db}dB,adelay={int(t * 1000)}:all=1[s{n}]"
            )
            mix_labels.append(f"[s{n}]")
            idx += 1

    chains.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:normalize=0:duration=first,"
        f"atrim=0:{total:.3f},aresample=48000[out]"
    )

    pre = ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(chains),
           "-map", "[out]", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le"]
    if a.dry_run:
        print(json.dumps(pre + ["premix.wav"], ensure_ascii=False, indent=1))
        return

    with tempfile.TemporaryDirectory() as tmp:
        premix = os.path.join(tmp, "premix.wav")
        subprocess.run(pre + [premix], check=True)

        # Two-pass loudnorm in linear mode, so the ducking and dynamics are kept.
        target = f"I={a.lufs}:TP={a.tp}:LRA=20"
        err = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", premix, "-af", f"loudnorm={target}:print_format=json",
             "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
        m = json.loads(err[err.rindex("{"):err.rindex("}") + 1])
        af = (f"loudnorm={target}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},"
              f"alimiter=limit={10 ** (a.tp / 20):.4f}:level=disabled,aresample=48000")
        enc = ["-c:a", "pcm_s16le"] if a.out.lower().endswith(".wav") else ["-c:a", "aac", "-b:a", "192k"]
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", premix, "-af", af,
                        "-ac", "2", "-ar", "48000", *enc, a.out], check=True)
    print(f"OK {a.out}  ({total:.2f}s, target {a.lufs} LUFS / {a.tp} dBTP)")


if __name__ == "__main__":
    main()
