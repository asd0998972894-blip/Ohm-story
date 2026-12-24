---
name: ohm-subs
description: Karaoke subtitles for OHM STORY episodes (required in every episode of format 1) - at most 3 words on screen, each word fills with colour as the narrator says it, low on the screen and never over a face. Times every Thai word from the narration files on this machine, no cloud service and no credits. Use before exporting any OHM STORY episode, or when asked for "ซับ", "ซับคาราโอเกะ", "subtitles".
---

# OHM STORY karaoke subtitles

The user's rule (2026-12-23): **every OHM STORY episode has subtitles, karaoke style, at most 3 words at a time.**
The limit is **only for the text on screen** (user, 2026-12-24): the narration itself flows in long sentences (`ohm_sound_style.md`, section 2.1).
Never shorten or split the script or the voice to suit the subtitles.
Look (keep it the same in every episode): Loma Bold, words not said yet are white, said words are yellow, dark navy outline,
centre of the text at y = 1490 of 1920 (low, but above the buttons and caption of YouTube Shorts / TikTok).

## Steps
1. Narration must be ready: `audio/vo_proc/<id>.wav` (rebuild with `ohm_vo_prep.py`, see `ohm-voice`) and
   `engine/episodes/<ep>/vo_cues.js` with `CUES = [{ id, t, text }]`, `t` on the **final** timeline.
2. Write `episodes/<ep>/subs.txt`, one line per narration passage or line (long is fine). Space = next word, `|` = next group:
   ```
   h1: ทั้ง เมือง | หยุด นิ่ง... | เหลือ โอม | คน เดียว ที่ | ขยับ ได้!
   b2: - สาม! สอง! หนึ่ง!
   ```
   - Count words strictly (`ทั้ง เมือง` = 2, `นับ ถอย หลัง` = 3; `นาฬิกา`, `ปีศาจ`, `ไอติม` = 1). `ๆ` goes with the word before it.
   - Break where the meaning breaks, and always after `...` so the reveal word gets its own group.
   - Start a line with `- ` when big text on screen already shows the same words (`ohm_sound_style.md`, section 2, rule 9).
3. Make the subtitles and burn them into the finished picture, before the export:
   ```bash
   E=episodes/<ep>
   python3 .claude/skills/ohm-subs/scripts/ohm_subs.py $E --cues engine/episodes/<ep>/vo_cues.js \
     --video $E/renders/edit.mp4 --out $E/renders/edit_subs.mp4
   python3 .claude/skills/ohm-qc-export/scripts/ohm_export.py --video $E/renders/edit_subs.mp4 --audio $E/audio/mix.wav --out $E/final.mp4 --crf 24
   ```
   It stops if a group has more than 3 words or the text differs from the script, and lists groups shown for under 0.36 s:
   join those with a neighbour. Without `--video` it only writes `subs.ass` (quick, good for previews).
4. **Look at every group** on a contact sheet before delivering: no face covered, tone marks in place, readable on bright shots.
   If a face sits low in the frame, move the text with `--y` (never above the chin of the speaker).
5. Commit `subs.txt` and `subs.ass`.

## How the timing works
`thai_align.py` turns each word into rough speech sounds and lines them up with the recording, starting from
`ohm_voice_model.npz`, a small model of the channel's locked voice. Checked against joins whose true time is known: median error 15 ms.
On lines it had never heard it gives nearly the same times as a model trained on them (median 5 ms apart, 9 of 10 words within 20 ms).
Long passages work too: 7 passages of 10-18 s with almost no stops, 310 words, median 2 ms from the times found line by line, 9 of 10 words within 23 ms.
A new word that is read wrongly can be added to `SPECIAL` in `thai_align.py`.
