#!/usr/bin/env python3
"""Subtitles of this episode: the channel's own tool (skill ohm-subs) with one correction, same options.

  python3 episodes/2026-12-24_christmas_last_gift/make_subs.py episodes/2026-12-24_christmas_last_gift \
    --cues engine/episodes/christmas_last_gift/vo_cues.js --video .../renders/edit.mp4 --out .../renders/edit_subs.mp4

In two lines the narrator draws out the word before the pause ("ของขวัญ...", "เขย่า...") and the tool took that long tail for the next word,
so the next group came up about half a second too early. Here those two lines are cut in the silence and each half is timed on its own.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / '.claude/skills/ohm-subs/scripts'))
import ohm_subs as tool
from thai_align import SR, Line, Model, load

CUT = {'a2': 1.25, 'a5': 0.96}      # seconds inside the line, just before the voice comes back


def timing(ep, groups, cues):
    parts = []
    for c in cues:
        ws = [w for g in groups[c['id']] for w in g]; x = load(ep / 'audio/vo_proc' / f"{c['id']}.wav"); cut = CUT.get(c['id'])
        if cut is None: parts.append((c, 0, Line(ws, x, c['id']))); continue
        k = next(i for i, w in enumerate(ws) if w.endswith('...')) + 1; n = int(cut * SR)
        parts += [(c, 0, Line(ws[:k], x[:n], c['id'] + ' before')), (c, cut, Line(ws[k:], x[n:], c['id'] + ' after'))]
    m = Model([l for *_, l in parts], 1).adapt(tool.HERE / 'ohm_voice_model.npz'); out = {}
    for c, off, l in parts: out.setdefault(c['id'], []).extend((c['t'] + off + a, c['t'] + off + b) for _, a, b in m.words(l))
    return out


tool.timing = timing
if __name__ == '__main__':
    tool.main()
