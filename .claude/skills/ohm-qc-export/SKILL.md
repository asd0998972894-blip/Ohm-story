---
name: ohm-qc-export
description: Export and quality-check OHM STORY videos - 1080x1920 9:16 H.264/AAC for YouTube Shorts and TikTok, optional LUT colour grade, then automatic checks for resolution, loudness, true peak, still "slideshow" shots, black frames and silence, plus a contact sheet for checking Ohm's consistency. Use before delivering any OHM STORY video or when asked to export, render final, or check quality.
---

# OHM QC & Export

## 1. Export
```bash
S=.claude/skills/ohm-qc-export/scripts
python3 $S/ohm_export.py --video edit.mp4 --audio mix.wav --out final.mp4
# options: --fit pad (letterbox instead of crop)  --lut look.cube  --fps 30  --crf 18
```
Output: 1080×1920, H.264 High yuv420p, CFR, AAC 48 kHz 192 kbps, `+faststart`.
`--audio` replaces the clip audio with the finished mix from `ohm-audio-mix`.

## 2. Quality check
```bash
python3 $S/ohm_qc.py final.mp4 --sheet qc_sheet.jpg
```
| Check | Pass rule |
|---|---|
| resolution | 1080×1920 |
| codec | h264, yuv420p |
| frame rate | 24–60 fps |
| loudness | −14 LUFS ± 1 |
| true peak | ≤ −1.0 dBTP |
| still / slideshow shots | no frozen segment ≥ 2.5 s (channel rule: real animation, not slides) |
| black frames | none ≥ 0.3 s (warning) |
| silence | no gap ≥ 1.5 s (warning) |

Exit code 1 = at least one FAIL. Fix and re-run before delivering.

## 3. Human review (always)
Open the contact sheet and check every frame against `characters/ohm/ohm_character_bible.md` section 7:
half-closed ice-blue eyes, fluffy white-lavender hair, black coat with the tall collar over the mouth, plain block hands,
wide black trousers, black boots; watch only if the story uses it. Report the sheet path and the QC results to the user,
and ask for approval before calling the video final.
