"""สติกแมน แสง vs มืด: สร้างเพลงและ SFX ด้วยโค้ดของช่อง (ohm_synth.py) แล้วมิกซ์ด้วย ohm_mix.py

    python3 episodes/2026-12-18_stickman_light_vs_dark/audio/build_audio.py

ไม่มีเสียงบรรยาย (ผู้ใช้เลือก) จึงใช้ไฟล์เงียบเป็น narration ให้ ohm_mix
เวลาของจังหวะด้านล่างตรงกับ engine/episodes/stickman_light_vs_dark/stickfight.js (IMP, FLASH ฯลฯ) ถ้าแก้ต้องแก้คู่กัน
Outputs: audio/music.wav, audio/sfx_bed.wav, audio/silence.wav, audio/mix.wav
"""
import subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
AUD = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '.claude/skills/ohm-audio-mix/scripts'))
import ohm_synth as S  # noqa: E402

TOTAL = 60.0
N = int(TOTAL * S.SR)
blank = lambda: np.zeros(N, dtype=np.float32)


def seq(t0, t1, bpm, fn, spb=4):
    dt = 60 / bpm / spb; i = 0
    while t0 + i * dt < t1 - 1e-6:
        fn(i, t0 + i * dt); i += 1


def music():
    out = blank(); P = lambda x, t, g=1.0: S.place(out, x, t, g)
    K, Sn, H = S.kick(0.4, 150, 40), S.snare(), S.hat()
    # 0-6 เปิดเรื่อง: โดรนมืด + กลองต่ำ แล้วคอร์ดสว่างตอนโอมลงมา
    P(S.pad([33, 40, 45], 2.6, 500) * 0.9, 0.0)
    for k in range(3): P(S.kick(0.6, 90, 35), 0.1 + k * 0.38, 0.7)
    P(S.pad([57, 61, 64, 69], 3.6, 2200) * 0.7, 2.4)                 # A major สว่าง
    P(S.pad([45, 52, 57, 60], 3.0, 900) * 0.6, 4.4)
    # 6-14 เผชิญหน้า: แพดตึง + หัวใจเต้นเร็วขึ้น + ไต่ระดับ
    P(S.pad([38, 45, 50, 53], 4.0, 800) * 0.7, 6.0)
    P(S.pad([40, 47, 52, 55], 4.2, 1000) * 0.7, 10.0)
    t = 6.3; gap = 0.9
    while t < 13.6:
        P(S.kick(0.3, 80, 40), t, 0.6); P(S.kick(0.3, 80, 40), t + 0.18, 0.4); t += gap; gap = max(0.42, gap * 0.92)
    P(S.whoosh(2.0, 150, 5000, 3) * 0.6, 12.0)
    for j in range(16): P(S.tom(100 + j * 6, 0.2), 13.0 + j * 1.0 / 16, 0.25 + 0.03 * j)
    # 14-25.8 ต่อสู้ 150 BPM  Am - F - G - E
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]

    def fight(i, tt):
        bar, s = i // 16, i % 16; root, ch = prog[bar % 4]
        if s % 4 == 0: P(K, tt, 0.85)
        if s == 10: P(K, tt, 0.55)
        if s in (4, 12): P(Sn, tt, 0.55)
        P(H, tt, 0.22 if s % 2 else 0.12)
        if s % 2 == 0: P(S.bass(root + (12 if s % 8 == 6 else 0), 0.18, 900, 2.2), tt, 0.5)
        if s == 0: P(S.brass(ch, 0.4, 2200), tt, 0.3)
        if s in (14, 15): P(S.tom(90 + 15 * (s - 14), 0.2), tt, 0.3)
    seq(14.0, 25.75, 150, fight)
    # 26-36 เพลี่ยงพล้ำ: เพลงหยุด เหลือโดรนต่ำหลอน + ระฆังทุ้ม
    P(S.pad([33, 34, 40], 5.2, 380) * 0.9, 26.0)
    P(S.pad([33, 36, 40, 41], 5.2, 420) * 0.9, 31.0)
    for k in range(4): P(S.bell(110, 2.2), 26.4 + k * 2.4, 0.35)
    # 36-37.5 เงียบ (มีแค่เสียงหัวใจใน SFX)
    # 37.5-44 ลุกขึ้น: แพดไต่ C - G - Am - F สว่างขึ้นเรื่อย ๆ + ทิมปานีรัว
    for k, ch in enumerate([[48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 65]]):
        P(S.pad(ch, 1.9, 900 + k * 500) * (0.5 + 0.12 * k), 37.6 + k * 1.6)
    for j in range(40): P(S.tom(70 + j * 2, 0.18), 41.0 + j * 3.0 / 40, 0.15 + 0.012 * j)
    P(S.rumble_rise(1.5) * 0.5, 42.5)
    # 44-52 ปะทะลำแสง 160 BPM  Am - F - C - G
    prog2 = [(45, [57, 60, 64, 69]), (41, [53, 57, 60, 65]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]

    def epic(i, tt, hard):
        bar, s = i // 16, i % 16; root, ch = prog2[bar % 4]
        if s % 4 == 0 or (hard and s in (3, 11)): P(K, tt, 0.9)
        if s in (4, 12): P(Sn, tt, 0.6)
        P(H, tt, 0.2)
        if s % 2 == 0: P(S.bass(root, 0.17, 1000, 2.4), tt, 0.5)
        if s in (0, 8): P(S.brass(ch, 0.7, 2600), tt, 0.32 if hard else 0.25)
    seq(44.0, 49.3, 160, lambda i, tt: epic(i, tt, False))
    P(S.pad([45, 52, 57, 60], 0.6, 800) * 0.6, 49.2)
    seq(49.8, 51.95, 160, lambda i, tt: epic(i, tt, True))
    # 52.6-60 จบ: อบอุ่น C - G - Am - F
    for k, ch in enumerate([[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]):
        tt = 52.8 + k * 1.75
        P(S.pad(ch, 2.1, 1500) * 0.45, tt)
        for q in range(7): P(S.pluck(ch[q % 3] + 12, 0.3, 2000), tt + q * 0.25, 0.1)
    P(S.pad([48, 60, 64, 67, 72], 3.0, 1600) * 0.5, 59.8 - 3.0 + 0.4)
    return S.norm(out, 0.8)


def sfx():
    out = blank()
    P = lambda x, t, db: S.place(out, x, t, 10 ** (db / 20))
    hit = lambda t, db=-4: (P(S.thud(), t, db), P(S.crunch(2), t, db - 6))
    swing = lambda t, db=-14: P(S.whoosh(0.25, 500, 3200, 2), t - 0.18, db)
    # ฉาก 1
    P(S.whoosh(0.8, 2500, 200, 2), 0.35, -8)
    P(S.impact(2.0, 1.2), 1.2, 0)
    P(S.magic_sweep(1.0), 2.3, -6)
    P(S.shimmer(1.5, 2400), 2.5, -9)
    P(S.impact(1.2, 0.4), 3.0, -8)
    # ฉาก 2: ลม, เงามืดท้า, ซูมหน้า
    wind = S.fade(S.bandpass(S.noise(8.0), 600, 0.7) * 0.5, 1.0, 1.0); P(wind, 6.0, -16)
    P(S.growl(0.9), 8.5, -9)
    P(S.whoosh(0.4, 400, 4000, 2), 11.85, -10); P(S.whoosh(0.4, 400, 4000, 2), 12.75, -10)
    # ฉาก 3: ประมือ
    P(S.whoosh(0.4, 300, 3000, 1.5), 14.1, -9)
    P(S.impact(1.2, 0.8), 14.55, -2)
    for tt in (15.32, 16.1, 17.38, 18.9, 20.0, 22.27):
        swing(tt); hit(tt)
    for tt in (20.6, 20.9, 21.2, 21.5):
        swing(tt, -18); hit(tt, -9)
    P(S.whoosh(0.35, 800, 2500, 2), 16.6, -10)          # เตะพลาด
    P(S.whoosh(0.4, 300, 2500, 2), 19.6, -12)           # กระโดด
    P(S.growl(0.8), 23.3, -7); P(S.rumble_rise(0.6), 23.0, -10)
    P(S.hiss(0.6), 24.0, -10); P(S.hiss(0.5), 24.3, -12)
    P(S.impact(1.0, 0.7), 24.8, -3)
    P(S.whoosh(0.7, 2000, 300, 2), 24.9, -10)
    P(S.thud(), 25.9, -6)
    # ฉาก 4: หนวดเงา
    P(S.hiss(1.2), 26.95, -9); P(S.whoosh(0.5, 200, 1500, 2), 27.0, -9)
    for tt in (29.25, 30.55): P(S.impact(1.5, 1.0), tt, -2)
    P(S.whoosh(0.6, 300, 2000, 2), 28.9, -12); P(S.whoosh(0.6, 300, 2000, 2), 30.2, -12)
    P(S.whoosh(0.7, 2000, 300, 2), 31.2, -10); P(S.thud(), 31.85, -5)
    for k in range(8): P(S.thud(0.3), 32.25 + k * 0.5, -18)   # ฝีเท้าเงามืด
    # ฉาก 5: หัวใจ แล้วพลังฟื้น
    for k in range(5):
        tt = 36.0 + k * 0.85; P(S.kick(0.35, 70, 35), tt, -6); P(S.kick(0.35, 70, 35), tt + 0.22, -10)
    P(S.shimmer(1.4, 2600), 39.75, -6); P(S.magic_sweep(1.2), 39.7, -7)
    P(S.impact(1.6, 0.9), 40.4, -2)
    rum = S.fade(S.lowpass(S.noise(3.0), 160) * 1.5, 0.3, 0.6); P(rum, 40.4, -8)
    P(S.whoosh(0.5, 400, 2500, 2), 42.85, -12)
    # ฉาก 6: ลำแสง
    P(S.roar(8.0), 44.0, -10); P(S.lowpass(S.zap(8.0, 5), 2500), 44.0, -16)
    P(S.impact(1.4, 1.0), 44.3, -2)
    P(S.rumble_rise(0.8), 49.0, -8); P(S.impact(1.2, 0.8), 49.8, -4); P(S.magic_sweep(1.0), 49.7, -8)
    P(S.impact(2.5, 1.5), 52.0, 0); P(S.gong(2.5), 52.0, -6)
    # ฉาก 7
    P(S.hiss(2.5), 53.5, -14)
    P(S.bell(1320, 2.0), 57.0, -12)
    # ตัดความถี่สูงจัด ๆ ออก กัน AAC ทำพีคเกิน
    return S.norm(S.lowpass(out, 11000), 0.9)


def main():
    S.write(AUD / 'music.wav', music())
    S.write(AUD / 'sfx_bed.wav', sfx())
    S.write(AUD / 'silence.wav', np.zeros(int(58.5 * S.SR), dtype=np.float32))
    (AUD / 'music_cues.csv').write_text(f'# start,end,file,volume_db (self-made with ohm_synth.py)\n0,{TOTAL},{AUD / "music.wav"},-12\n')
    (AUD / 'sfx.csv').write_text(f'# time,file,volume_db\n0,{AUD / "sfx_bed.wav"},-4\n')
    mix = ROOT / '.claude/skills/ohm-audio-mix/scripts/ohm_mix.py'
    subprocess.run([sys.executable, str(mix), '--narration', str(AUD / 'silence.wav'), '--music-cues', str(AUD / 'music_cues.csv'),
                    '--sfx', str(AUD / 'sfx.csv'), '--tp', '-4', '--out', str(AUD / 'mix_raw.wav')], check=True)
    # ชั้นจำกัดพีคเพิ่ม (oversample 4x) เพราะ alimiter ใน ohm_mix ปล่อยพีคหลุด (mix ออกมา -0.8 dBFS ทั้งที่ตั้ง -4)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(AUD / 'mix_raw.wav'), '-af',
                    'volume=2dB,aresample=192000,alimiter=limit=0.63:attack=0.5:release=40:level=disabled,aresample=48000',
                    '-c:a', 'pcm_s16le', str(AUD / 'mix.wav')], check=True)
    print('OK', AUD / 'mix.wav')


if __name__ == '__main__':
    main()
