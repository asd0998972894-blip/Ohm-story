#!/usr/bin/env python3
"""Karaoke subtitles: at most three words on screen, and a gold colour that wipes across each word while it is spoken.

    python3 episodes/2026-12-22_sword_in_stone/subs/build_subs.py      ->  subs.ass  (burned in with the ffmpeg `ass` filter)

Word times come from ../audio/vo_cues.json (the voice engine's own alignment, already scaled to the final speed).
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIZE, Y = 164, 1470                                  # font size and vertical centre on the 1080x1920 picture (above the app buttons)
SUNG, WAIT, EDGE = '&H002FC8FF', '&H00FFFFFF', '&H00140A06'      # ASS colours are BBGGRR: gold, white, near-black outline
REGROUP = {'s01b': [3, 1, 3], 's03f': [3, 2, 3, 2], 's08a': [2, 3, 1]}      # words per subtitle where the phrase split would flash by too fast to read
LOWER = {'s07c': 1604}                              # lines whose shot has Ohm's face low in the frame: subtitle goes under his chin
HEAD = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Karaoke,Loma,{SIZE},{SUNG},{WAIT},{EDGE},&H78000000,-1,0,0,0,100,100,0,0,1,9,5,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def ts(t):
    c = max(0, round(t * 100)); return f'{c // 360000}:{c // 6000 % 60:02d}:{c // 100 % 60:02d}.{c % 100:02d}'


def main():
    cues = json.loads((HERE / '../audio/vo_cues.json').read_text()); items, ys = [], []
    for line in cues['lines']:
        groups = line['chunks']
        if line['id'] in REGROUP:
            flat = [i for g in groups for i in g]; assert sum(REGROUP[line['id']]) == len(flat); groups = [[flat.pop(0) for _ in range(n)] for n in REGROUP[line['id']]]
        for ch in groups:
            assert 1 <= len(ch) <= 3, (line['id'], ch)
            items.append([(line['words'][i]['w'], line['t'] + line['words'][i]['s'], line['t'] + line['words'][i]['e']) for i in ch]); ys.append(LOWER.get(line['id'], Y))
    out, show = [], []
    for k, ws in enumerate(items):                                                 # when each one appears: a touch early, and up to a quarter second early if it would be too brief to read
        nxt = items[k + 1][0][1] if k + 1 < len(items) else 1e9; early = min(.25, max(.05, .52 - (nxt - ws[0][1]))); show.append(max(ws[0][1] - early, items[k - 1][-1][2] if k else 0))
    for k, ws in enumerate(items):
        a = show[k]; b = min([ws[-1][2] + 0.28] + show[k + 1:k + 2])               # stays a moment after the last word, never two subtitles at once
        text = f'{{\\pos(540,{ys[k]})\\fscx84\\fscy84\\t(0,80,\\fscx104\\fscy104)\\t(80,150,\\fscx100\\fscy100)}}'; now = a
        for j, (w, s, e) in enumerate(ws):
            w += ' ' if w.endswith('ๆ') and j + 1 < len(ws) else ''                  # Thai writes a space after the repeat mark
            gap = round((s - now) * 100); text += (f'{{\\k{gap}}}' if gap > 0 else '') + f'{{\\kf{max(4, round((e - max(s, now)) * 100))}}}{w}'; now = max(now + max(0, gap) / 100, s) + max(4, round((e - max(s, now)) * 100)) / 100
        out.append(f'Dialogue: 0,{ts(a)},{ts(b)},Karaoke,,0,0,0,,{text}')
    (HERE / 'subs.ass').write_text(HEAD + '\n'.join(out) + '\n'); print(f'{len(out)} subtitles, longest {max(len(i) for i in items)} words')


if __name__ == '__main__':
    main()
