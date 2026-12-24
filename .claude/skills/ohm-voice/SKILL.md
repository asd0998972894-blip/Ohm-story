---
name: ohm-voice
description: Make OHM STORY narration with the channel's one locked voice (ElevenLabs "Ohm - Thai Storyteller & Explainer", eleven_v4), in long flowing passages (line by line only for Spin Battle), check that it is smooth, then trim and speed it up the same way every time. Use whenever an OHM STORY episode needs Thai narration. Never use any other voice.
---

# OHM channel voice (LOCKED)

The channel has **one narration voice**. Never pick, design or suggest another voice, model or speed.
All settings live in `characters/ohm/voice/ohm_voice.json`; reference samples sit next to it.

| setting | value |
|---|---|
| provider | ElevenLabs, the user's own account (paid plan: commercial use OK) |
| voice | **Ohm - Thai Storyteller & Explainer**, `voice_id` `tKtPl8obOBs5uPMei6yN` |
| model | `eleven_v4` (emotion tags like `[excited]`, `[nervous]`, `[surprised]`, `[shouting]`, `[laughs]`, `[warmly]`) |
| takes | `generations_count: 1`, never re-run a call to retry (each call spends credits) |
| after | trim silence, speed x1.12, 48 kHz mono (`scripts/ohm_vo_prep.py`) |

## Steps
0. **Read `characters/ohm/voice/ohm_sound_style.md` first**: the locked delivery, line-writing rules, emotion tags,
   and general music/SFX principles. Then read the chosen format's guide (`formats/story/FORMAT.md` or
   `formats/spin_battle/FORMAT.md` + `SOUND.md`) for that format's ending lines, music and SFX.
1. **Script first.**
   - **OHM STORY: the voice must flow** (user's rule, 2026-12-24; style file, section 2.1). Write paragraphs, then cut them at scene changes into
     **passages of 2-5 sentences, about 8-20 s (100-250 letters)**. At most 3 `...` in the whole story: every one is a long stop.
     The 3-word limit belongs to the subtitles on screen, never to the script or the voice.
   - **Spin Battle:** short lines, one per visual beat (a wheel stop, a hit, a reveal), with `...` before a reveal word:
     the pause shows where the reveal starts, so the visual can land on it.
   Give each passage or line an id (`h1`, `r1a`, `f3`, `e1`...).
2. **Ask before spending credits** for a new episode: tell the user roughly how many characters (~1 credit per character)
   and check the balance with `account_get_usage`.
3. **Generate** with the ElevenLabs MCP: create one flow for the episode (`creative_create_flow`), then for every passage (or line)
   `creative_generate_speech` with `voice_id`, `model_id: eleven_v4`, `flow_id`, `generations_count: 1`.
   All of them can be started in parallel. An emotion tag holds until the next one, so inside a passage add a tag only where the feeling changes.
4. **Download**: poll `creative_get_flow_run_status`, then fetch each file's **`fallback_download_url`**
   (storage.googleapis.com; the main elevenlabsusercontent.com host is blocked in the cloud machine) with `curl -sSf`
   into `episodes/<ep>/audio/vo/<id>.mp3`. Match files to passages or lines by the `prompt` text in `generations`.
5. **Process**: `python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/<ep>/audio`
   prints each passage's length and the pause points.
   **OHM STORY: then check that it flows**, before building any picture on it, and once more on the finished narration track:
   `python3 .claude/skills/ohm-voice/scripts/ohm_smooth.py episodes/<ep>/audio/vo_proc/*.wav` must say `[PASS]`.
   On `[FAIL]` rewrite the script with fewer stops, and ask the user before generating again (it spends credits).
6. **Time the shot to the voice**: write a cue table (`engine/episodes/<ep>/vo_cues.js`, see spin_battle_ep1)
   with `t` (start in the shot) and `d` (length), then move the shot's beats so reveals land on the words.
   For passages, write `subs.txt` now and run `ohm_subs.py` without `--video`: `subs.ass` then has the start of every word
   (`\k` = wait, `\kf` = one word, in 1/100 s from the start of the event). The picture follows the voice: never cut or pad the voice to fit a shot.
   The same table drives subtitles (skill `ohm-subs` for OHM STORY, `createSubs` in `engine/lib/hud.js` for other formats) and the mix.
7. Commit `audio/vo/*.mp3` (they cost credits). Processed WAVs are rebuilt, not committed.

## Only this voice
The user locked this voice for the whole channel ("ห้ามเปลี่ยนเสียง ใช้เสียงนี้เท่านั้น").
Do not use another ElevenLabs voice, a designed voice, a skill's own TTS, or a recording, unless the user
clearly says so again for that specific episode. Never mix two narration voices in one episode.
