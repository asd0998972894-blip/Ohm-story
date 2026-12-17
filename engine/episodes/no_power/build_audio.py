"""Music + SFX placement for เด็กไร้พลัง, then the ohm-audio-mix skill.
All music/SFX: ElevenLabs (flow ph3LxoSE02Rm3Gxtui0h), Starter plan = commercial use allowed. See assets.md.
SFX times are the moment the sound should HIT; each file's own onset (lead-in) is measured
and subtracted so the hit lands on the picture event.
usage: python3 build_audio.py            -> episodes/.../audio/mix.wav"""
import subprocess, os, sys
import numpy as np

EP = "/home/user/Ohm-story/episodes/2026-12-17_no_power"
A = f"{EP}/audio"
MIX = "/home/user/Ohm-story/.claude/skills/ohm-audio-mix/scripts/ohm_mix.py"
DER = f"{A}/derived"
# narration: Ohm's voice = take 2 run through ElevenLabs Voice Changer (timing identical to take 2).
# choose with  NARR=<file> python3 build_audio.py   (default: "Ohm - Thai Storyteller & Explainer", user-chosen)
NARR = os.environ.get("NARR", f"{A}/narration_ohm_voice.mp3")
os.makedirs(DER, exist_ok=True)

def run(*c):
    subprocess.run(c, check=True)

def load(f):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32)

def onset(f, rel_db=12):
    """first moment the 10 ms envelope comes within rel_db of its peak"""
    x = load(f); n = 160
    e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) + 1e-9 for i in range(0, len(x) - n, n)])
    db = 20 * np.log10(e)
    return float(np.argmax(db > db.max() - rel_db)) * 0.01

def derive(name, src, af):
    out = f"{DER}/{name}.wav"
    run("ffmpeg", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000", out)
    return out

S = lambda n: f"{A}/sfx/{n}.mp3"
M = lambda n: f"{A}/music/{n}.mp3"

def lufs(f):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float([l for l in err.splitlines() if l.strip().startswith("I:")][-1].split()[1])

# narration level-matched to take 2 (-24.6 LUFS), the level the music/SFX balance was tuned against
REF_LUFS = -24.6
NARR_SRC = NARR
NARR = derive("narration_leveled", NARR_SRC, f"volume={REF_LUFS - lufs(NARR_SRC):.2f}dB")

# derived edits
roar_muffled = derive("fire_roar_muffled", S("fire_roar_v2"), "lowpass=f=500,atrim=0:2.95,afade=t=in:d=0.05,afade=t=out:st=2.3:d=0.6")
heart_3s = derive("heartbeat_3s", S("heartbeat_v2"), "atrim=0:3.0,afade=t=out:st=2.7:d=0.3")
roar_main = derive("fire_roar_main", S("fire_roar_v2"), "afade=t=in:d=0.8,afade=t=out:st=7.85:d=0.08")  # 36.6 -> stops dead at the 44.5 cut
cheer = derive("cheer_short", S("cheer_v3"), "afade=t=out:st=1.8:d=1.2")
murmur = derive("murmur_bed", S("murmur_v4"), "afade=t=in:d=0.6,afade=t=out:st=2.8:d=1.2")
bassdrop = derive("bassdrop_sub", M("M5_v2"), "lowpass=f=200,lowpass=f=200,lowpass=f=200")          # sub-bass drop under ไฟก็ดับลง (47.5)
piano_low = M("M6_v1")         # single low piano note + decay, S26

# ---- music cues: start, end, file, dB, fade_in, fade_out
CUES = [
    (0.00, 5.68, M("M1_v1"), -15, 0.3, 0.05),    # hook: magical shimmer, hard cut to silence on "ไม่มี"
    (6.80, 18.33, M("M2_v4"), -17, 0.4, 0.06),   # ceremony: grand, cut as Ohm's hand lands
    (18.33, 20.88, M("M6_v4"), -13, 0.2, 0.4),   # crystal stays dark: low drone
    (20.88, 33.67, M("M3_v3"), -15, 0.2, 0.3),   # powerless: sad piano -> hopeful
    (33.67, 44.53, M("M4_v3"), -16, 0.05, 0.05), # crisis: taiko, cut dead on the explosion tail
    (47.50, 54.68, M("M5_v1"), -16, 0.3, 0.05),  # realisation: hero swell, cut on "หายไป"
    (54.68, 60.00, M("M6_v3"), -13, 0.1, 0.9),   # ending: dark drone
]

# ---- SFX: hit time, file, dB
SFX = [
    # S01-S03 hook
    (0.45, S("whoosh_v4"), -17), (1.70, S("whoosh_v4"), -15), (0.62, S("zap_v4"), -24), (0.20, S("fire_whoomp_v2"), -18),
    (3.15, S("whoosh_v2"), -20), (4.85, S("whoosh_v1"), -24),
    # 5.68 "ไม่มี": deliberately NOTHING - music cuts to silence so the word lands alone
    # S05-S10 ceremony
    (6.80, murmur, -14),
    (10.02, S("crystal_chime_v2"), -13), (10.45, S("fire_whoomp_v2"), -9), (10.60, cheer, -15),
    (11.70, S("crystal_chime_v2"), -12), (11.75, S("whoosh_v4"), -14),
    (13.00, S("crystal_chime_v2"), -13), (13.35, S("zap_v4"), -11), (14.00, S("zap_v1"), -16),
    (14.90, S("stone_steps_v4"), -12),
    # S11 crystal fails
    (18.60, S("power_down_v1"), -11), (18.40, S("lamp_flicker_v1"), -2), (18.35, S("gasp_v3"), -15), (19.60, S("lamp_flicker_v4"), -4),
    # S13 flyers + laugh, S15 lamp, S16 punches
    (24.10, S("whoosh_v4"), -19), (25.10, S("whoosh_v2"), -17), (26.00, S("whoosh_v4"), -16), (26.45, S("mock_laugh_v2"), -12),
    (28.90, S("lamp_flicker_v1"), -6),
    (30.70, S("whoosh_v1"), -17), (31.35, S("whoosh_v1"), -18), (32.10, S("whoosh_v1"), -17),
    # S17-S20 crisis
    (33.70, S("gasp_v3"), -13), (33.87, S("fire_whoomp_v3"), -7),
    (36.60, roar_main, -17), (37.00, S("fire_whoomp_v2"), -10), (37.50, S("fire_whoomp_v3"), -11),
    (39.00, S("zap_v3"), -15), (39.20, S("fire_whoomp_v2"), -15), (40.15, S("wind_v1"), -15), (40.40, S("fire_whoomp_v3"), -15),
    (41.00, S("fire_whoomp_v2"), -13), (41.50, S("fire_whoomp_v3"), -15),
    (42.93, S("explosion_v1"), -6),
    # S21-S24 climax
    (44.53, heart_3s, -13), (44.53, roar_muffled, -20),
    (47.30, S("snuff_v1"), -6), (47.50, bassdrop, -4),
    (49.10, S("whoosh_v2"), -18),
    (51.40, S("pulse_v4"), -6), (52.50, S("breakers_v2"), -18), (53.00, S("breakers_v3"), -17),
    # S25-S26 ending
    (54.80, S("backing_steps_v2"), -9), (54.75, murmur, -19),
    (56.64, piano_low, -15), (57.80, S("lamp_flicker_v1"), -9),
]

# snuff: align its loudest point (end of the 'suck') to the hit rather than its lead-in
def peak_t(f):
    x = load(f); n = 160
    e = [np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)]
    return float(np.argmax(e)) * 0.01

ALIGN_PEAK = {S("snuff_v1")}
BEDS = {roar_main, roar_muffled, heart_3s, murmur}   # long beds start exactly on their time
rows = []
cache = {}
for t, f, db in SFX:
    if f not in cache:
        cache[f] = 0.0 if f in BEDS else peak_t(f) if f in ALIGN_PEAK else onset(f)
    rows.append((max(0.0, t - cache[f]), f, db))

with open(f"{A}/cues.csv", "w") as fh:
    fh.write("# start,end,file,dB,fade_in,fade_out\n")
    for c in CUES:
        fh.write(",".join(str(v) for v in c) + "\n")
with open(f"{A}/sfx.csv", "w") as fh:
    fh.write("# time (onset-compensated),file,dB\n")
    for t, f, db in sorted(rows):
        fh.write(f"{t:.3f},{f},{db}\n")
print("onsets:", {os.path.basename(k): round(v, 2) for k, v in cache.items()})

# narration ~58.9 s + tail = 60.00 s = picture length
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", NARR],
                           capture_output=True, text=True).stdout)
run("python3", MIX, "--narration", NARR, "--music-cues", f"{A}/cues.csv",
    "--sfx", f"{A}/sfx.csv", "--tail", f"{60.0 - dur:.3f}", "--out", f"{A}/mix.wav")
