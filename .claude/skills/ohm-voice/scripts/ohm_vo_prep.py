"""Channel voice post-processing: vo/<id>.mp3 (raw ElevenLabs) -> vo_proc/<id>.wav, and print each line's length.

    python3 .claude/skills/ohm-voice/scripts/ohm_vo_prep.py episodes/<ep>/audio

Same chain for every episode (see characters/ohm/voice/ohm_voice.json): trim silence at both ends,
speed up x1.12 (pitch kept), 48 kHz mono WAV. Also prints internal pauses ("..." in the script), which
tell you where the reveal word starts so a visual beat can land on it.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
CFG = json.loads((ROOT / 'characters/ohm/voice/ohm_voice.json').read_text())
pp = CFG['post_processing']
AF = (f"silenceremove=start_periods=1:start_threshold={pp['trim_silence_db']}dB:start_silence=0.02,areverse,"
      f"silenceremove=start_periods=1:start_threshold={pp['trim_silence_db']}dB:start_silence=0.05,areverse,atempo={pp['atempo']}")


def main(audio_dir):
    src, dst = Path(audio_dir) / 'vo', Path(audio_dir) / 'vo_proc'
    dst.mkdir(exist_ok=True)
    for mp3 in sorted(src.glob('*.mp3')):
        wav = dst / (mp3.stem + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-af', AF, '-ar', str(pp['sample_rate']),
                        '-ac', str(pp['channels']), str(wav)], check=True)
        dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(wav)]))
        log = subprocess.run(['ffmpeg', '-i', str(wav), '-af', 'silencedetect=n=-38dB:d=0.08', '-f', 'null', '-'],
                             capture_output=True, text=True).stderr
        pauses = re.findall(r'silence_end: ([0-9.]+)', log)
        print(f"{mp3.stem:6s} {dur:5.2f}s  pauses end at: {', '.join(f'{float(p):.2f}' for p in pauses) or '-'}")


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
