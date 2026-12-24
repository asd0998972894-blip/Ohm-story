#!/usr/bin/env python3
"""OHM STORY karaoke subtitles: at most 3 words on screen, each word fills with colour as the narrator says it.

  # 1) check subs.txt, time every word, write <episode>/subs.ass
  python3 .claude/skills/ohm-subs/scripts/ohm_subs.py episodes/<ep> --cues engine/episodes/<ep>/vo_cues.js
  # 2) the same, and burn them into the finished picture (then export edit_subs.mp4 with ohm_export.py)
  python3 .claude/skills/ohm-subs/scripts/ohm_subs.py episodes/<ep> --cues ... --video episodes/<ep>/renders/edit.mp4 --out episodes/<ep>/renders/edit_subs.mp4

Needs: <episode>/subs.txt (words and groups), <episode>/audio/vo_proc/<id>.wav, and CUES = [{ id, t, text }] with t on the final timeline.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
from PIL import ImageFont

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from thai_align import Line, Model, load, read_subs

MAX_WORDS = 3
FONT, FONT_FILE = 'Loma', '/usr/share/fonts/opentype/tlwg/Loma-Bold.otf'
SAID, UNSAID, EDGE = '&H0030D6FF', '&H00FFFFFF', '&H00260E14'          # yellow, white, dark navy (ASS colours are BGR)
LEAD, HOLD, BRIDGE, SHORT = 0.08, 0.30, 0.75, 0.42   # show a group a little early; keep the last one a moment; stay through pauses up to this long


def merge_yamok(ws):
    """'ๆ' belongs to the word before it."""
    out = []
    for w in ws:
        if w.startswith('ๆ') and out: out[-1].append(w)
        else: out.append([w])
    return out


def check(groups, hidden, cues):
    bad = []
    for c in cues:
        if c['id'] not in groups: bad.append(f"{c['id']}: no line in subs.txt"); continue
        flat = ''.join(w for g in groups[c['id']] for w in g)
        if flat != c['text'].replace(' ', ''): bad.append(f"{c['id']}: text is not the same as the script: {flat}")
        if c['id'] in hidden: continue
        for g in groups[c['id']]:
            if len(merge_yamok(g)) > MAX_WORDS: bad.append(f"{c['id']}: more than {MAX_WORDS} words: {' '.join(g)}")
    if bad: sys.exit('subs.txt needs fixing:\n  ' + '\n  '.join(bad))


def timing(ep, groups, cues, fixed={}):
    """seconds on the final timeline for every word: {id: [(start, end)]}"""
    lines = [Line([w for g in groups[c['id']] for w in g], load(ep / 'audio/vo_proc' / f"{c['id']}.wav"), c['id']) for c in cues]
    m = Model(lines, 1); saved = HERE / 'ohm_voice_model.npz'
    m = m.adapt(saved) if saved.exists() else m.train()
    out = {}
    for l, c in zip(lines, cues):
        ws = [[a, b] for _, a, b in m.words(l)]
        for i, s in fixed.get(l.key, {}).items():                       # a start time set by hand in subs.txt
            ws[i][0] = s
            if i: ws[i - 1][1] = min(ws[i - 1][1], s)
        out[l.key] = [(c['t'] + a, c['t'] + b) for a, b in ws]
    return out


def events(groups, hidden, cues, tm):
    """one entry per group: when it shows, when it goes, and its words"""
    ev = []
    for c in cues:
        if c['id'] in hidden: continue
        i = 0
        for g in groups[c['id']]:
            ws = []
            for part in merge_yamok(g):
                ws.append((' '.join(part), tm[c['id']][i][0], tm[c['id']][i + len(part) - 1][1])); i += len(part)
            ev.append({'id': c['id'], 'on': max(0, ws[0][1] - LEAD), 'words': ws})
    for a, b in zip(ev, ev[1:]):                                        # a quick group keeps the screen until the next word really starts
        b['on'] = min(max(b['on'], a['on'] + SHORT), max(b['on'], b['words'][0][1] - 0.01))
    for a, b in zip(ev, ev[1:] + [None]):
        end = a['words'][-1][2]; a['off'] = end + HOLD
        if b and b['on'] - end < BRIDGE: a['off'] = b['on']
    return ev


def stamp(t):
    cs = round(t * 100); return f'{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}'


def ass(ev, size, y):
    # Spacing must stay 0 in the styles: any letter spacing makes Thai tone marks float too high
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: glow,{FONT},{size},&H90000000,&H90000000,&H90000000,&HFF000000,-1,0,0,0,100,100,0,0,1,15,0,5,40,40,0,1
Style: karaoke,{FONT},{size},{SAID},{UNSAID},{EDGE},&H80000000,-1,0,0,0,100,100,0,0,1,6,3,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    out = []
    for e in ev:
        pop = r'\fscx86\fscy86\t(0,70,\fscx104\fscy104)\t(70,130,\fscx100\fscy100)'; soft = e['off'] - e['words'][-1][2] > HOLD - 0.01
        tag = rf'{{\an5\pos(540,{y}){pop}\fad(40,{90 if soft else 0})'
        at, text = round(e['on'] * 100), ''
        for i, (w, a, b) in enumerate(e['words']):
            a, b = round(a * 100), round(b * 100)
            if a > at: text += rf'{{\k{a - at}}}'
            letters, dots = re.fullmatch(r'(.*?)(\.{2,})?', w).groups()
            text += rf'{{\kf{b - max(a, at)}}}{letters}'; at = b
            if dots:                                                    # the letters follow the voice, the dots fill during the pause
                nxt = round((e['words'][i + 1][1] if i + 1 < len(e['words']) else e['off']) * 100); d = max(1, min(30, nxt - b))
                text += rf'{{\kf{d}}}{dots}'; at = b + d
        t = f"{stamp(e['on'])},{stamp(e['off'])}"
        out.append(f"Dialogue: 0,{t},glow,{e['id']},0,0,0,,{tag}\\blur12}}{''.join(w for w, _, _ in e['words'])}")
        out.append(f"Dialogue: 1,{t},karaoke,{e['id']},0,0,0,,{tag}}}{text}")
    return head + '\n'.join(out) + '\n'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('episode', type=Path); ap.add_argument('--cues', type=Path, required=True)
    ap.add_argument('--video'); ap.add_argument('--out')
    ap.add_argument('--size', type=int, default=132); ap.add_argument('--y', type=int, default=1490, help='centre of the text, pixels from the top')
    a = ap.parse_args()
    cues = json.loads(subprocess.check_output(['node', '-e', f"import({json.dumps(str(a.cues.resolve()))}).then(m=>console.log(JSON.stringify(m.CUES)))"]))
    if not isinstance(cues, list): sys.exit('CUES must be one list with times on the final timeline')
    groups, hidden, fixed = read_subs(a.episode / 'subs.txt'); check(groups, hidden, cues)
    ev = events(groups, hidden, cues, timing(a.episode, groups, cues, fixed)); (a.episode / 'subs.ass').write_text(ass(ev, a.size, a.y), encoding='utf8')
    f = ImageFont.truetype(FONT_FILE, 100); short = [(e['id'], ''.join(w for w, _, _ in e['words']), round(e['off'] - e['on'], 2)) for e in ev if e['off'] - e['on'] < 0.36]
    wide = max(ev, key=lambda e: f.getlength(''.join(w for w, _, _ in e['words'])))
    print(f"{a.episode / 'subs.ass'}: {len(ev)} groups, {sum(len(e['words']) for e in ev)} words, no group over {MAX_WORDS} words, text same as the script")
    print('hidden (big text already on screen):', ', '.join(sorted(hidden)) or 'none'); print('shown under 0.36 s:', short or 'none'); print('widest:', ''.join(w for w, _, _ in wide['words']))
    if a.video:
        # nearly lossless middle copy; ohm_export.py makes the final file from it
        sub = str((a.episode / 'subs.ass').resolve()).replace('\\', '/').replace(':', r'\:')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', a.video, '-vf', f"ass='{sub}':shaping=complex", '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '14', '-pix_fmt', 'yuv420p', a.out], check=True); print('OK', a.out)


if __name__ == '__main__':
    main()
