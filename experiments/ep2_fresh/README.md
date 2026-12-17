# EP2 fresh experiment ("as if first prompt")

A test version of Four Kingdoms EP.2 that does not use the OHM STORY pipeline, engine, rules or assets.
It was built with the make-the-film skill. Checks used video-director QA, ohm-audio-mix and ohm-qc-export.

- Story: condensed to 45 s of narration (`script.txt`), with a hook question on screen from frame 0. The ending sinks to black so it loops back into the black fire.
- Look: a 2D canvas shadow theatre (`film/film.js`). Light carries the meaning: white = fifth element / Ohm, red = enemy, violet-black = black fire.
- Voice: ElevenLabs eleven_v4, voice "Ham - Thai Deep voice Storyteller". It cost 322 credits, and transcription for word timings cost 0.
- Music/SFX: synthesised from scratch with numpy (`audio/make_audio.py`). No samples, no MusicGen.

Rebuild:
```
./render_all.sh                      # picture -> renders/picture.mp4 (~5 min CPU)
(cd audio && python3 make_audio.py)  # music + sfx
python3 ../../.claude/skills/ohm-audio-mix/scripts/ohm_mix.py --narration audio/narration.mp3 --music audio/music.wav --sfx audio/sfx.csv --tail 2.25 --out renders/mix.wav
ffmpeg -i renders/mix.wav -af "volume=0.6dB,alimiter=limit=0.76:attack=1:release=60:level=disabled" -ar 48000 renders/mix_final.wav
./make_edit.sh
python3 ../../.claude/skills/ohm-qc-export/scripts/ohm_export.py --video renders/edit.mp4 --audio renders/mix_final.wav --crf 20 --out final.mp4
```
QC results: `qc_report.txt` shows all PASS. One WARN is the designed dark smoke-exit at 42.1 s.
