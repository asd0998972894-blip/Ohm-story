---
name: ohm-audio-mix
description: Mix OHM STORY audio - Thai narration plus background music that ducks automatically under the voice, mood-change music cues, and timed sound effects - normalised to -14 LUFS for Shorts/TikTok. Use when combining narration, music and SFX for an OHM STORY video, or when music drowns the narration.
---

# OHM Audio Mix

The Thai narration is the timing master. Music and SFX are placed around it; nothing ever drowns the voice.

## Script
`scripts/ohm_mix.py` (FFmpeg only, no Python packages).

```bash
S=.claude/skills/ohm-audio-mix/scripts/ohm_mix.py

# narration only (normalise)
python3 $S --narration voice.wav --out mix.wav

# one music bed + SFX
python3 $S --narration voice.wav --music bgm.mp3 --sfx sfx.csv --out mix.wav

# music changes mood during the story
python3 $S --narration voice.wav --music-cues cues.csv --sfx sfx.csv --out mix.wav
```

### Cue files (CSV, `#` lines are comments)
`cues.csv` → `start_sec,end_sec,file,volume_db[,fade_in,fade_out]` (fades optional, seconds; a tiny fade_out such as 0.05 makes a hard cut on a story hit)
```
0,18.5,music/mystery.mp3,-18
18.5,52,music/tension.mp3,-17
52,75,music/warm_ending.mp3,-19
```
`sfx.csv` → `time_sec,file,volume_db`
```
3.2,sfx/whoosh.wav,-8
18.5,sfx/impact.wav,-4
```

## What it does
1. Narration: high-pass 70 Hz, padded to full length (+1.5 s tail).
2. Music: looped/trimmed per cue, fade in/out, then **sidechain-ducked** by the narration
   (ratio 20 ≈ 14 dB lower while the voice speaks, returns in ~350 ms).
3. SFX at exact timestamps.
4. Two-pass **linear** loudnorm to −14 LUFS, true peak −1.5 dBTP, then a limiter.

Tuning: `--music-db` (bed level, default −18), `--duck` (1–20), `--tail`, `--lufs`, `--tp`.

## Rules (from the channel brief)
- Pick music by **story mood per section** (mystery, tension, sad, warm, adventure, fight). Change cues at story beats, not one track for the whole clip.
- SFX only at meaningful moments: scene changes, key events, twists.
- **Every music/SFX file must be self-made or licensed for commercial use.** Record the source and licence of each file in the episode's `assets.md`. Never use MusicGen (audiocraft) weights: CC-BY-NC.
- Always listen to the result (human check) before final export.
