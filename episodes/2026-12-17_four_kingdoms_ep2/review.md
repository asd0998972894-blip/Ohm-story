# EP2 review (video-director skill)

## 1. Automated QA (`qa_video.py`, voice clock, edit v1 → v2)
| check | v1 | v2 |
|---|---|---|
| size / fps / length vs plan | PASS 1080×1920, 30 fps, 115 s | PASS |
| cuts vs plan | PASS, max error 0.51 frame | PASS |
| loudness / true peak | −14.6 LUFS / −1.3 dBTP | −14.7 LUFS / −1.3 dBTP |
| loudest non-voice sound | quake at 47.9 s (wrong) | burst at 68.93 s (quake −4 dB, burst +4 dB with a low boom) |
| dead air | 18.8–20.8 s black star void | orbs are in frame from the first frame of shot 4 |
| frozen 1.0–1.5 s | 4 stretches | 3 left, all designed holds (orbit before "ไฟ", balance before it cracks, throne dolly) |
| pops | 90.33 s | 90.23–90.33 s: the commander starts to dissolve into smoke (designed) |

## 2. Independent critic: clean-context agent, frames only, default reject
Verdict on v1: **one more pass**, three P0 defects. One fix round followed:

| # | critic finding | fix | shot |
|---|---|---|---|
| P0 | hero burst whited out the frame for about 1 s and the light was off the palm | shield now grows from the palm; flash ≤ 0.3 s; Ohm readable from 69.0 s | 13 |
| P0 | payoff was not the loudest moment | mix levels (see above) | audio |
| P0 | the "นายท่าน" line played over black; a stray white square | key + red rim light on the commander; near-camera dust removed | 17 |
| P1 | hook title had low contrast | dark stroke and halo on the title | 1 |
| P1 | 2.5 s black void | crane starts with the orbs in frame | 4 |
| P1 | back of Ohm's head filled the frame; the village looked intact | front 3/4 on his face, then crane back onto two burnt, roofless, smoking houses | 18 |
| P1 | throne hall too dark; dead start | exposure lifted; dolly moves from frame 0 | 20 |
| P2 | subtitles sat on the focal points | subs at the top in the legend shots (4, 6) and lower in shots 11 and 13 | subs |

## 3. Not fixed (reported)
- Shot 6 shows the orbs cracking apart rather than the continent map in the storyboard. The meaning holds (balance breaking), but the map was not built.
- Every seam is a hard cut (chosen style). The 4.68 s cut is face → chest on the same axis.
- The narration is fixed, so the payoff hit cannot sit in a pause before the line; it lands on "ระเบิดออก".
- QC warns of dark frames at 91.1, 103.1 and 113.4 s: the commander vanishing, the start of the dark hall and the fade before the EP.3 card. These are designed.
