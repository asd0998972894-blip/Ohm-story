#!/usr/bin/env python3
"""Build the Thai narration with espeak-ng (the user's choice: free robot voice), one clip per line,
so every line's exact start/end time is known.  Outputs:
  audio/narration.wav   (48 kHz mono, lead-in LEAD seconds)
  audio_timing.json     (line id, start, end, subtitle text)
  subs.ass              (Thai subtitles, Kanit font)
Usage: python3 make_narration.py"""
import json, os, subprocess, tempfile, wave

HERE = os.path.dirname(os.path.abspath(__file__))
LEAD = 0.6                       # silence before the first line (the hook's clock "tick... stop")
VOICE, SPEED, PITCH = 'th+m3', 185, 32
RATE = 48000

def lines():
    for raw in open(os.path.join(HERE, 'narration_lines.tsv'), encoding='utf-8'):
        if raw.startswith('#') or not raw.strip():
            continue
        lid, pause, spoken, sub = raw.rstrip('\n').split('\t')
        yield lid, float(pause), spoken, sub

def run(*a):
    subprocess.run(a, check=True)

def dur(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()

def main():
    tmp = tempfile.mkdtemp()
    parts, timing, t = [], [], LEAD
    sil = os.path.join(tmp, 'sil_lead.wav')
    run('ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r={RATE}:cl=mono', '-t', str(LEAD), sil)
    parts.append(sil)
    for lid, pause, spoken, sub in lines():
        raw = os.path.join(tmp, f'{lid}_raw.wav'); clip = os.path.join(tmp, f'{lid}.wav')
        run('espeak-ng', '-v', VOICE, '-s', str(SPEED), '-p', str(PITCH), '-w', raw, spoken)
        # trim espeak's own edge silence, resample, then pad the pause after the line
        run('ffmpeg', '-v', 'error', '-y', '-i', raw, '-af',
            'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
            f'aresample={RATE},apad=pad_dur={pause}', '-ac', '1', clip)
        d = dur(clip)
        timing.append({'id': lid, 'start': round(t, 3), 'end': round(t + d - pause, 3), 'pause_after': pause, 'text': sub})
        parts.append(clip); t += d
    lst = os.path.join(tmp, 'list.txt')
    with open(lst, 'w') as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    os.makedirs(os.path.join(HERE, 'audio'), exist_ok=True)
    dry = os.path.join(tmp, 'dry.wav')
    run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'pcm_s16le', dry)
    # light "storyteller" polish: a little low end, soft room echo, gentle compression
    run('ffmpeg', '-v', 'error', '-y', '-i', dry, '-af',
        'highpass=f=70,lowpass=f=7500,equalizer=f=180:t=q:w=1:g=3,aecho=0.85:0.5:45|90:0.18|0.1,acompressor=threshold=-18dB:ratio=3:attack=5:release=120',
        '-ar', str(RATE), '-ac', '1', os.path.join(HERE, 'audio', 'narration.wav'))
    total = round(t, 3)
    json.dump({'source': 'espeak-ng (generated)', 'voice': VOICE, 'speed': SPEED, 'lead_in': LEAD,
               'duration': total, 'lines': timing}, open(os.path.join(HERE, 'audio_timing.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    write_ass(timing)
    print(f'narration {total:.1f}s, {len(timing)} lines')

def ts(x):
    h, m = int(x // 3600), int(x % 3600 // 60)
    return f'{h}:{m:02d}:{x % 60:05.2f}'

def write_ass(timing):
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Kanit SemiBold,72,&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,0,0,0,0,100,100,0,0,1,5,2,2,90,90,330,1
Style: Quote,Kanit SemiBold,76,&H0080E6FF,&H00FFFFFF,&H00101010,&H90000000,0,0,0,0,100,100,0,0,1,5,2,2,90,90,330,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    for i, l in enumerate(timing):
        end = l['end'] + min(l['pause_after'], 0.6)
        if i + 1 < len(timing):
            end = min(end, timing[i + 1]['start'] - 0.02)
        style = 'Quote' if l['text'].startswith('"') else 'Main'
        text = l['text'].replace('"', '“', 1).replace('"', '”', 1) if style == 'Quote' else l['text']
        rows = wrap(text).split('\\N')
        pages = [rows[k:k + 2] for k in range(0, len(rows), 2)]
        if len(pages) > 1 and len(pages[-1]) == 1 and len(pages[-2]) == 2 and vis(pages[-1][0]) < 8:
            pages[-2].append(pages.pop()[0])      # a short orphan joins the previous page (3 lines max)
        weights = [sum(vis(r) for r in p) for p in pages]
        t0, speech = l['start'], l['end'] - l['start']
        for k, (p, w) in enumerate(zip(pages, weights)):
            t1 = end if k == len(pages) - 1 else t0 + speech * w / sum(weights)
            ev.append(f"Dialogue: 0,{ts(t0)},{ts(t1 - 0.02)},{style},,0,0,0,,{{\\fad(100,100)}}{'\\N'.join(p)}")
            t0 = t1
    open(os.path.join(HERE, 'subs.ass'), 'w', encoding='utf-8').write(head + '\n'.join(ev) + '\n')

COMB = set(chr(c) for c in [0x0E31] + list(range(0x0E34, 0x0E3B)) + list(range(0x0E47, 0x0E4F)))
def vis(s): return sum(1 for ch in s if ch not in COMB)
def wrap(text, limit=19):
    """Thai has no spaces between words: '|' in the subtitle column marks where a line may break
    (no space), a space also allows a break. Pieces are packed greedily into lines of <= limit glyphs."""
    import re
    toks = re.split(r'([ |])', text)
    lines_, cur = [], ''
    i = 0
    while i < len(toks):
        piece = toks[i]; sep = toks[i - 1] if i > 0 else ''
        joined = cur + (' ' if sep == ' ' and cur else '') + piece
        if cur and vis(joined) > limit:
            lines_.append(cur); cur = piece
        else:
            cur = joined
        i += 2
    lines_.append(cur)
    return '\\N'.join(lines_)

if __name__ == '__main__':
    main()
