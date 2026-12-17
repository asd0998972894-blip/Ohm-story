/* =========================================================================
 * audio.js : เสียงเอฟเฟกต์ทั้งหมด "สังเคราะห์ด้วยโค้ด" (Web Audio)
 *   ไม่มีไฟล์เสียงภายนอก = ไม่ติดลิขสิทธิ์ ใช้ลงช่องได้
 *   ไม่มีเสียงพูด ไม่มีบรรยาย มีแค่ SFX + เพลงต่อสู้ (เปิด/ปิดได้)
 *
 * ใช้งาน: B.sfx.play('punch', { power: 1 })
 *   - โหมดเล่นสด: เล่นทันทีผ่าน AudioContext
 *   - โหมดเรนเดอร์: บันทึกเวลาไว้ แล้วสังเคราะห์ใหม่ทั้งหมดด้วย OfflineAudioContext
 *
 * เพิ่มเสียงใหม่: SB.SFX.ชื่อเสียง = function (ac, out, t, o) { ... }
 * ========================================================================= */
(function (SB) {
  'use strict';

  const noiseCache = new WeakMap();
  function noise(ac) {
    if (noiseCache.has(ac)) return noiseCache.get(ac);
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    noiseCache.set(ac, buf);
    return buf;
  }

  // ---------- ตัวช่วยสร้างเสียง ----------
  function env(ac, t, a, peak, d, curve) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (curve === 'lin') g.gain.linearRampToValueAtTime(0.0001, t + a + d);
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return g;
  }
  function osc(ac, out, t, type, f0, f1, dur, vol, a) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = env(ac, t, a || 0.004, vol, dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function nz(ac, out, t, dur, vol, ftype, f0, f1, q, a) {
    const src = ac.createBufferSource();
    src.buffer = noise(ac);
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = ftype || 'lowpass';
    f.frequency.setValueAtTime(f0 || 1000, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q || 0.8;
    const g = env(ac, t, a || 0.003, vol, dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, (t * 7.31) % 1.5); src.stop(t + dur + 0.05);
    return src;
  }
  function swell(ac, out, t, dur, vol, ftype, f0, f1, q) { // ค่อย ๆ ดังขึ้นแล้วตัด
    const src = ac.createBufferSource(); src.buffer = noise(ac); src.loop = true;
    const f = ac.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.06);
    src.connect(f); f.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.1);
  }

  // ---------- คลังเสียง ----------
  const S = SB.SFX = {};
  S.whoosh = (ac, out, t, o) => { const p = o.power || 1; nz(ac, out, t, 0.16 + p * 0.05, 0.35 * p, 'bandpass', 500, 2600, 1.4, 0.06); };
  S.whooshBig = (ac, out, t, o) => { nz(ac, out, t, 0.45, 0.6, 'bandpass', 250, 2200, 1.2, 0.2); nz(ac, out, t + 0.05, 0.3, 0.3, 'highpass', 3000, 6000, 0.7, 0.15); void o; };
  S.punch = (ac, out, t, o) => {
    const p = o.power || 1;
    osc(ac, out, t, 'sine', 170 * (1 + p * 0.1), 45, 0.14 + p * 0.06, 0.9 * Math.min(1.3, p));
    nz(ac, out, t, 0.06 + p * 0.03, 0.7 * p, 'bandpass', 1400, 600, 1);
    nz(ac, out, t, 0.02, 0.5, 'highpass', 4000, 4000, 0.7);
  };
  S.kick = (ac, out, t, o) => {
    const p = o.power || 1;
    osc(ac, out, t, 'sine', 120, 38, 0.2 + p * 0.06, 1.0 * Math.min(1.3, p));
    nz(ac, out, t, 0.1 + p * 0.04, 0.6 * p, 'lowpass', 1600, 300, 0.9);
    nz(ac, out, t, 0.025, 0.45, 'highpass', 3500, 3500, 0.7);
  };
  S.heavy = (ac, out, t, o) => {
    const p = o.power || 1;
    osc(ac, out, t, 'sine', 95, 28, 0.6, 1.1 * p);
    osc(ac, out, t, 'triangle', 220, 60, 0.25, 0.4 * p);
    nz(ac, out, t, 0.5, 0.9 * p, 'lowpass', 2400, 180, 0.7);
    nz(ac, out, t, 0.04, 0.7, 'highpass', 2500, 2500, 0.7);
  };
  S.block = (ac, out, t, o) => {
    const p = o.power || 1;
    for (const f of [1750, 2630, 4120]) osc(ac, out, t, 'triangle', f, f * 0.97, 0.18, 0.12 * p);
    nz(ac, out, t, 0.05, 0.5 * p, 'bandpass', 3000, 2000, 2);
    osc(ac, out, t, 'sine', 140, 70, 0.08, 0.4 * p);
  };
  S.slash = (ac, out, t, o) => {
    const p = o.power || 1;
    nz(ac, out, t, 0.14, 0.55 * p, 'highpass', 2500, 7000, 0.8, 0.01);
    osc(ac, out, t + 0.02, 'sine', 4200, 3600, 0.18, 0.1 * p);
    osc(ac, out, t + 0.02, 'sine', 6300, 5900, 0.12, 0.06 * p);
  };
  S.slashHit = (ac, out, t, o) => { S.slash(ac, out, t, o); S.punch(ac, out, t + 0.01, { power: (o.power || 1) * 0.7 }); };
  S.charge = (ac, out, t, o) => {
    const d = o.dur || 1.2, f0 = o.f0 || 70;
    const a = ac.createOscillator(), b = ac.createOscillator();
    a.type = 'sawtooth'; b.type = 'sawtooth';
    a.frequency.setValueAtTime(f0, t); a.frequency.exponentialRampToValueAtTime(f0 * 4, t + d);
    b.frequency.setValueAtTime(f0 * 1.01, t); b.frequency.exponentialRampToValueAtTime(f0 * 4.05, t + d);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3500, t + d); f.Q.value = 6;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * (o.vol || 1), t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.08);
    const lfo = ac.createOscillator(); lfo.frequency.value = 14; const lg = ac.createGain(); lg.gain.value = 0.08;
    lfo.connect(lg); lg.connect(g.gain);
    a.connect(f); b.connect(f); f.connect(g); g.connect(out);
    a.start(t); b.start(t); lfo.start(t); a.stop(t + d + 0.1); b.stop(t + d + 0.1); lfo.stop(t + d + 0.1);
    swell(ac, out, t, d, 0.25 * (o.vol || 1), 'bandpass', 400, 4000, 1.5);
  };
  S.power = (ac, out, t, o) => { // ปลดพลัง
    const p = o.power || 1;
    osc(ac, out, t, 'sine', 60, 30, 1.2, 0.9 * p, 0.01);
    for (const m of [1, 1.5, 2, 3]) osc(ac, out, t, 'sawtooth', 110 * m, 220 * m, 0.7, 0.06 * p, 0.02);
    nz(ac, out, t, 1.0, 0.5 * p, 'lowpass', 6000, 300, 0.6, 0.01);
    nz(ac, out, t, 0.6, 0.15 * p, 'highpass', 6000, 9000, 0.6, 0.05);
  };
  S.explosion = (ac, out, t, o) => {
    const p = o.power || 1;
    osc(ac, out, t, 'sine', 70, 22, 1.6 * p, 1.2 * p, 0.005);
    nz(ac, out, t, 1.8 * p, 1.0 * p, 'lowpass', 2800, 120, 0.6, 0.005);
    nz(ac, out, t, 0.25, 0.6, 'highpass', 2000, 800, 0.6);
    for (let i = 0; i < 6; i++) nz(ac, out, t + 0.1 + i * 0.09 * p, 0.08, 0.25 * p, 'bandpass', 900 + i * 300, 500, 2);
  };
  S.teleport = (ac, out, t, o) => {
    osc(ac, out, t, 'sine', 2200, 180, 0.14, 0.35, 0.002);
    nz(ac, out, t, 0.08, 0.3, 'bandpass', 4000, 800, 2);
    void o;
  };
  S.lightning = (ac, out, t, o) => {
    const p = o.power || 1;
    nz(ac, out, t, 0.35, 0.8 * p, 'highpass', 1500, 400, 0.7, 0.001);
    for (let i = 0; i < 5; i++) nz(ac, out, t + i * 0.03, 0.03, 0.5 * p, 'bandpass', 3000 + i * 400, 3000, 3);
    osc(ac, out, t, 'sine', 80, 35, 0.6, 0.6 * p);
  };
  S.beam = (ac, out, t, o) => {
    const d = o.dur || 1.5, base = o.f0 || 90;
    const mk = (fr, type, v) => {
      const x = ac.createOscillator(); x.type = type; x.frequency.setValueAtTime(fr, t);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.05);
      g.gain.setValueAtTime(v, t + d - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      x.connect(f); f.connect(g); g.connect(out); x.start(t); x.stop(t + d + 0.05);
    };
    mk(base, 'sawtooth', 0.18); mk(base * 1.012, 'sawtooth', 0.18); mk(base * 2.01, 'square', 0.05);
    const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.setValueAtTime(0.5, t + d - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.05);
    osc(ac, out, t, 'sine', 55, 30, d, 0.7, 0.02);
  };
  S.shadow = (ac, out, t, o) => { // เงาลุกขึ้น
    const d = o.dur || 1.2;
    for (const fr of [46, 46.7, 69]) {
      const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.setValueAtTime(fr, t); x.frequency.linearRampToValueAtTime(fr * 1.5, t + d);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(150, t); f.frequency.exponentialRampToValueAtTime(900, t + d); f.Q.value = 4;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + d * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3);
      x.connect(f); f.connect(g); g.connect(out); x.start(t); x.stop(t + d + 0.35);
    }
    swell(ac, out, t, d, 0.35, 'bandpass', 200, 1500, 1);
  };
  S.rumble = (ac, out, t, o) => { nz(ac, out, t, o.dur || 1.5, 0.7 * (o.power || 1), 'lowpass', 160, 90, 1, (o.dur || 1.5) * 0.3); };
  S.crumble = (ac, out, t, o) => { for (let i = 0; i < 7; i++) nz(ac, out, t + i * 0.05 + (i % 3) * 0.02, 0.07, 0.3 * (o.power || 1), 'lowpass', 1200 - i * 80, 300, 1); };
  S.land = (ac, out, t, o) => { const p = o.power || 1; osc(ac, out, t, 'sine', 100, 40, 0.16, 0.6 * p); nz(ac, out, t, 0.12, 0.4 * p, 'lowpass', 700, 200, 0.8); };
  S.shatter = (ac, out, t, o) => {
    nz(ac, out, t, 0.6, 0.6, 'highpass', 3000, 7000, 0.6, 0.002);
    for (let i = 0; i < 14; i++) { const f = 2500 + ((i * 937) % 4000); osc(ac, out, t + i * 0.025, 'sine', f, f * 0.98, 0.25, 0.08); }
    osc(ac, out, t, 'sine', 90, 30, 0.8, 0.8); void o;
  };
  S.ripple = (ac, out, t, o) => { // Infinity: เสียงอากาศสั่นแบบคลื่น
    const x = ac.createOscillator(); x.type = 'sine'; x.frequency.setValueAtTime(820, t); x.frequency.exponentialRampToValueAtTime(380, t + 0.5);
    const v = ac.createOscillator(); v.frequency.value = 22; const vg = ac.createGain(); vg.gain.value = 40; v.connect(vg); vg.connect(x.frequency);
    const g = env(ac, t, 0.01, 0.22, 0.6); x.connect(g); g.connect(out); x.start(t); v.start(t); x.stop(t + 0.7); v.stop(t + 0.7);
    nz(ac, out, t, 0.4, 0.15, 'bandpass', 5000, 2500, 4); void o;
  };
  S.orb = (ac, out, t, o) => { // ลูกพลังหมุน (ฮัม)
    const d = o.dur || 1, fr = o.f0 || 220;
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain();
    c.frequency.setValueAtTime(fr, t); c.frequency.exponentialRampToValueAtTime(fr * (o.bend || 1.5), t + d);
    m.frequency.value = fr * 0.5; mg.gain.value = fr * 0.8; m.connect(mg); mg.connect(c.frequency);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.1); g.gain.setValueAtTime(0.25, t + d - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    c.connect(g); g.connect(out); c.start(t); m.start(t); c.stop(t + d + 0.05); m.stop(t + d + 0.05);
  };
  S.roar = (ac, out, t, o) => { // คำรามสัตว์/มังกร (ไม่ใช่เสียงพูด)
    const d = o.dur || 1.4;
    const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.setValueAtTime(95, t); x.frequency.linearRampToValueAtTime(70, t + d);
    const v = ac.createOscillator(); v.frequency.value = 31; const vg = ac.createGain(); vg.gain.value = 18; v.connect(vg); vg.connect(x.frequency);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 3;
    const g = env(ac, t, 0.12, 0.45, d, 'lin'); x.connect(f); f.connect(g); g.connect(out);
    x.start(t); v.start(t); x.stop(t + d + 0.2); v.stop(t + d + 0.2);
    nz(ac, out, t, d, 0.6, 'bandpass', 500, 300, 1.2, 0.12);
    osc(ac, out, t, 'sine', 50, 30, d, 0.7, 0.1);
  };
  S.domain = (ac, out, t, o) => { // กางอาณาเขต
    const d = o.dur || 2.5;
    swell(ac, out, t, 1.0, 0.5, 'highpass', 1500, 9000, 0.6);
    for (const fr of [55, 82.5, 110, 164.8]) {
      const x = ac.createOscillator(); x.type = 'triangle'; x.frequency.value = fr;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t + 0.9); g.gain.exponentialRampToValueAtTime(0.12, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      x.connect(g); g.connect(out); x.start(t + 0.9); x.stop(t + d + 0.1);
    }
    osc(ac, out, t + 1.0, 'sine', 60, 25, 1.5, 1.0, 0.005);
    for (let i = 0; i < 10; i++) osc(ac, out, t + 1.0 + i * 0.07, 'sine', 3000 + i * 410, 2900 + i * 400, 0.6, 0.05);
  };
  S.boom = (ac, out, t, o) => { osc(ac, out, t, 'sine', 65, 24, 1.2, 1.0 * (o.power || 1), 0.005); nz(ac, out, t, 0.4, 0.4, 'lowpass', 500, 80, 0.7); };
  S.tick = (ac, out, t, o) => { osc(ac, out, t, 'square', 1200, 1200, 0.03, 0.08); void o; };
  S.step = (ac, out, t, o) => { nz(ac, out, t, 0.05, 0.12 * (o.power || 1), 'lowpass', 500, 200, 0.8); };
  S.flick = (ac, out, t, o) => { osc(ac, out, t, 'sine', 900, 300, 0.06, 0.5); nz(ac, out, t, 0.03, 0.5, 'highpass', 3000, 3000, 1); S.heavy(ac, out, t + 0.02, { power: 0.8 }); void o; };

  // ---------- เพลงต่อสู้ (สังเคราะห์) ----------
  // จังหวะ 150 BPM: กลอง + เบส + แพดมืด ๆ (เปิด/ปิดได้)
  SB.scheduleMusic = function (ac, out, t0, t1, intensityAt) {
    const bpm = 150, beat = 60 / bpm, bar = beat * 4;
    const bassNotes = [41.2, 41.2, 49, 36.7]; // E1 E1 G1 D1
    let t = t0;
    let step = 0;
    while (t < t1) {
      const barIdx = Math.floor(step / 16);
      const s16 = step % 16;
      const inten = intensityAt ? intensityAt(t - t0) : 1;
      // kick
      if (s16 % 4 === 0 || (inten > 0.7 && s16 === 10)) osc(ac, out, t, 'sine', 140, 40, 0.18, 0.55);
      // snare
      if (s16 === 4 || s16 === 12) { nz(ac, out, t, 0.14, 0.32, 'bandpass', 1800, 1200, 0.8); osc(ac, out, t, 'triangle', 220, 160, 0.08, 0.15); }
      // hats
      if (inten > 0.3 && s16 % 2 === 0) nz(ac, out, t, 0.03, s16 % 4 === 2 ? 0.1 : 0.05, 'highpass', 8000, 8000, 0.7);
      // bass
      if (s16 % 2 === 0) {
        const n = bassNotes[barIdx % 4] * (s16 % 8 === 6 ? 2 : 1);
        const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = n;
        const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + inten * 400; f.Q.value = 5;
        const g = env(ac, t, 0.005, 0.16, beat * 0.45);
        x.connect(f); f.connect(g); g.connect(out); x.start(t); x.stop(t + beat * 0.5);
      }
      // pad ทุกห้อง
      if (s16 === 0) {
        for (const m of [2, 3, 4.76]) {
          const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = bassNotes[barIdx % 4] * m * 2;
          const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
          const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.025 * inten, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + bar);
          x.connect(f); f.connect(g); g.connect(out); x.start(t); x.stop(t + bar + 0.05);
        }
      }
      t += beat / 4; step++;
    }
  };

  // ---------- เส้นทางสัญญาณ (master) ----------
  function buildMaster(ac) {
    const bus = ac.createGain(); bus.gain.value = 0.8;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    // reverb เล็ก ๆ ให้เสียงมีพื้นที่
    const conv = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 1.6), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 99 + c; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = ((s / 2147483647) * 2 - 1) * Math.pow(1 - i / len, 3); } }
    conv.buffer = ir;
    const wet = ac.createGain(); wet.gain.value = 0.16;
    bus.connect(comp); bus.connect(conv); conv.connect(wet); wet.connect(comp);
    const musicBus = ac.createGain(); musicBus.gain.value = 0.55; musicBus.connect(comp);
    comp.connect(ac.destination);
    return { bus, musicBus, comp };
  }

  class Audio {
    constructor(B) {
      this.B = B;
      this.events = [];
      this.ac = null;
      this.enabled = true;
      this.music = false;
    }
    // ต้องเรียกจากการกดปุ่มของผู้ใช้ (กฎของเบราว์เซอร์)
    attachLive() {
      if (this.ac) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      const m = buildMaster(this.ac);
      this.bus = m.bus; this.musicBus = m.musicBus;
      this.dest = this.ac.createMediaStreamDestination ? this.ac.createMediaStreamDestination() : null;
      if (this.dest) m.comp.connect(this.dest); // ใช้ตอนอัดคลิปในเบราว์เซอร์
    }
    play(name, o) {
      o = o || {};
      this.events.push({ t: this.B.realTime, name, o });
      if (this.ac && this.enabled && !this.B.offline && SB.SFX[name]) {
        if (this.ac.state === 'suspended') this.ac.resume();
        try { SB.SFX[name](this.ac, this.bus, this.ac.currentTime + 0.005, o); } catch (e) { console.warn(e); }
      }
    }
    // เพลงแบบสด: จองเพลงล่วงหน้าทีละ 2 วินาที
    tickMusic() {
      if (!this.ac || !this.music || !this.enabled || this.B.paused) { this._musicUntil = null; return; }
      const now = this.ac.currentTime;
      if (this._musicUntil == null || this._musicUntil < now) this._musicUntil = now + 0.05;
      if (this._musicUntil - now < 1) {
        SB.scheduleMusic(this.ac, this.musicBus, this._musicUntil, this._musicUntil + 2, () => this.B.intensity());
        this._musicUntil += 2;
      }
    }
    setMusic(on) { this.music = on; if (!on && this.musicBus) { /* เพลงที่จองไว้จะจบเองใน 2 วินาที */ } }

    // เรนเดอร์เสียงทั้งคลิปแบบออฟไลน์ -> WAV (base64)
    static async renderOffline(events, duration, withMusic, intensityAt) {
      const sr = 48000;
      const ac = new OfflineAudioContext(2, Math.ceil(sr * (duration + 0.5)), sr);
      const m = buildMaster(ac);
      for (const e of events) if (SB.SFX[e.name] && e.t < duration) SB.SFX[e.name](ac, m.bus, Math.max(0, e.t) + 0.001, e.o || {});
      if (withMusic) SB.scheduleMusic(ac, m.musicBus, 0, duration, intensityAt);
      const buf = await ac.startRendering();
      return wavBase64(buf);
    }
  }

  function wavBase64(buf) {
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    const bytes = new Uint8Array(44 + len * ch * 2);
    const dv = new DataView(bytes.buffer);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); wr(36, 'data'); dv.setUint32(40, len * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    let bin = '';
    const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(bin);
  }

  SB.Audio = Audio;
})(window.SB);
