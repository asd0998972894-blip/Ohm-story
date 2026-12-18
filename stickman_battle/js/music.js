/* =========================================================================
 * music.js : เพลงประกอบการต่อสู้ "Clash of Monarchs" (แต่งและสังเคราะห์ด้วยโค้ด)
 *   ของช่องเอง ไม่ใช้ไฟล์ภายนอก จึงใช้เชิงพาณิชย์ได้
 *
 *   แนว anime battle rock/EDM · 150 BPM · E minor · คอร์ด Em–C–G–D
 *   เครื่องดนตรี: กลอง, เบสวิ่ง, กีตาร์ไฟฟ้า (power chord บิดเสียง), อาร์เปจจิโอ,
 *                 ลีดซูเปอร์ซอว์ร้องทำนองฮุก, แพด, เสียงไรเซอร์
 *
 *   ท่อนเพลงวางตามเหตุการณ์ในคลิป (B.phaseAt):
 *     intro (ก่อนเริ่มสู้) -> verse/chorus สลับกันระหว่างสู้ (มี break + build คั่น)
 *     -> build 2 ห้องก่อนท่าไม้ตาย -> final chorus ขึ้นคีย์ (+2) ตอนท่าไม้ตายปะทะ -> outro
 *
 *   แก้ทำนอง: HOOK (ตัวเลข = จำนวนครึ่งเสียงจาก E4) · แก้ลำดับท่อน: FIGHT_FORM
 * ========================================================================= */
(function (SB) {
  'use strict';
  const K = SB.audioKit;
  const BPM = 150, BEAT = 60 / BPM, S16 = BEAT / 4, BAR = BEAT * 4;
  const E1 = 41.2, E4 = 329.63;
  const st = (f, n) => f * Math.pow(2, n / 12);

  // คอร์ด: ราก (ครึ่งเสียงจาก E) และคู่ 3 (3 = ไมเนอร์, 4 = เมเจอร์)
  const CHORDS = [[0, 3], [-4, 4], [3, 4], [-2, 4]];          // Em C G D

  // ทำนองฮุก 4 ห้อง [จังหวะย่อย, โน้ต, ความยาว] ; ห้องที่ 8 ใช้ HOOK_END
  const HOOK = [
    [[0, 7, 3], [3, 7, 3], [6, 12, 4], [10, 10, 2], [12, 7, 4]],
    [[0, 8, 3], [3, 7, 3], [6, 3, 4], [10, 5, 2], [12, 7, 4]],
    [[0, 15, 3], [3, 14, 3], [6, 10, 4], [10, 7, 2], [12, 10, 4]],
    [[0, 14, 3], [3, 12, 3], [6, 10, 6], [12, 9, 2], [14, 10, 2]],
  ];
  const HOOK_END = [[0, 14, 4], [4, 15, 4], [8, 19, 8]];
  // ทำนองรองตอน verse (เบากว่า เว้นช่องให้ SFX)
  const VERSE_LINE = [
    [[0, 0, 2], [2, 3, 2], [4, 7, 4], [12, 5, 2], [14, 3, 2]],
    [[0, 0, 6], [8, -1, 4], [12, 0, 4]],
  ];

  // ลำดับท่อนระหว่างการต่อสู้ (นับเป็นห้อง) วนซ้ำเมื่อหมด
  const FIGHT_FORM = [['verse', 4], ['chorus', 8], ['verse', 8], ['chorus', 8], ['break', 4], ['build', 2], ['chorus', 8], ['verse', 8], ['chorus', 8]];
  const LOOP_FROM = 1;

  function sectionOf(bar, phaseAt) {
    const t = bar * BAR;
    const fightAt = phaseAt.fight != null ? phaseAt.fight : 4.8;
    const fin = phaseAt.finale != null ? phaseAt.finale : Infinity;
    const out = phaseAt.outro != null ? phaseAt.outro : Infinity;
    if (t >= out - 0.2) return { name: 'outro', i: bar - Math.ceil((out - 0.2) / BAR) };
    if (t >= fin - 0.2) return { name: 'final', i: bar - Math.ceil((fin - 0.2) / BAR) };
    if (t + 2 * BAR > fin - 0.2) return { name: 'build', i: bar - (Math.ceil((fin - 0.2) / BAR) - 2) };
    const firstFight = Math.ceil((fightAt - 0.3) / BAR);
    if (bar < firstFight) return { name: 'intro', i: bar, left: firstFight - bar };
    let n = bar - firstFight, k = 0;
    for (;;) {
      const [name, len] = FIGHT_FORM[k];
      if (n < len) return { name, i: n, len, start: n === 0 };
      n -= len; k++; if (k >= FIGHT_FORM.length) k = LOOP_FROM;
    }
  }

  // ---------- บัสเครื่องดนตรี (สร้างครั้งเดียวต่อปลายทาง) ----------
  function buses(ac, out) {
    if (out._song) return out._song;
    const g = (v, to) => { const x = ac.createGain(); x.gain.value = v; x.connect(to || out); return x; };
    // กีตาร์: บิดเสียงด้วย WaveShaper แล้วกรอง
    const shaper = ac.createWaveShaper();
    const n = 2048, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(x * 9) * 0.8; }
    shaper.curve = curve; shaper.oversample = '2x';
    const glp = ac.createBiquadFilter(); glp.type = 'lowpass'; glp.frequency.value = 3400; glp.Q.value = 0.9;
    const ghp = ac.createBiquadFilter(); ghp.type = 'highpass'; ghp.frequency.value = 110;
    const gOut = g(0.22);
    const gtr = ac.createGain(); gtr.gain.value = 1;
    gtr.connect(shaper); shaper.connect(ghp); ghp.connect(glp); glp.connect(gOut);
    // ลีด: มีดีเลย์ 3/16 (ก้องแบบเพลงอนิเมะ)
    const lead = g(1);
    const dl = ac.createDelay(1); dl.delayTime.value = S16 * 3;
    const fb = ac.createGain(); fb.gain.value = 0.32;
    const dlv = g(0.28);
    lead.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dlv);
    out._song = { gtr, lead, drums: g(1), bass: g(1), syn: g(1) };
    return out._song;
  }

  // ---------- เครื่องดนตรี ----------
  function kick(ac, o, t, v) { K.osc(ac, o, t, 'sine', 165, 44, 0.24, 0.9 * v, 0.002); K.nz(ac, o, t, 0.01, 0.25 * v, 'highpass', 2500, 2500, 0.7); }
  function snare(ac, o, t, v) { K.nz(ac, o, t, 0.17, 0.42 * v, 'bandpass', 1900, 1200, 0.6); K.osc(ac, o, t, 'triangle', 240, 160, 0.08, 0.28 * v); }
  function hat(ac, o, t, v, open) { K.nz(ac, o, t, open ? 0.16 : 0.03, 0.1 * v, 'highpass', 8500, 8500, 0.7); }
  function crash(ac, o, t, v) { K.nz(ac, o, t, 1.8, 0.22 * v, 'highpass', 5200, 3000, 0.5); }
  function tom(ac, o, t, f, v) { K.osc(ac, o, t, 'sine', f, f * 0.55, 0.18, 0.45 * v, 0.002); }
  function impact(ac, o, t, v) { K.osc(ac, o, t, 'sine', 70, 28, 1.4, 0.6 * v, 0.003); K.nz(ac, o, t, 0.5, 0.2 * v, 'lowpass', 900, 100, 0.7); }
  function riser(ac, o, t, dur, v) { // เสียงลมดูดขึ้นก่อนเข้าท่อน
    const src = ac.createBufferSource(); src.buffer = K.noise(ac); src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.03);
    src.connect(f); f.connect(g); g.connect(o); src.start(t); src.stop(t + dur + 0.05);
  }

  function bass(ac, o, t, f, len, v) {
    const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f * 2;
    const s = ac.createOscillator(); s.type = 'sine'; s.frequency.value = f;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 5;
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + len);
    const g = K.env(ac, t, 0.003, 0.16 * v, len);
    const gs = K.env(ac, t, 0.003, 0.32 * v, len);
    x.connect(lp); lp.connect(g); g.connect(o); s.connect(gs); gs.connect(o);
    x.start(t); s.start(t); x.stop(t + len + 0.05); s.stop(t + len + 0.05);
  }

  // power chord: ราก + คู่ 5 + ออกเทฟ (mute = ดีดอุดสาย สั้น ๆ)
  function power(ac, o, t, f, len, v, mute) {
    for (const [n, d] of [[0, 1], [0, 1.004], [7, 1], [12, 0.997]]) {
      const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = st(f, n) * d;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3 * v, t + 0.004);
      if (mute) g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      else { g.gain.setValueAtTime(0.3 * v, t + len * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + len); }
      x.connect(g); g.connect(o); x.start(t); x.stop(t + len + 0.05);
    }
  }

  // ลีดซูเปอร์ซอว์ (5 เสียงเพี้ยนกันนิด ๆ + vibrato)
  function lead(ac, o, t, f, len, v, bright) {
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = bright ? 5200 : 3000; lp.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 * v, t + 0.012);
    g.gain.setValueAtTime(0.05 * v, t + Math.max(0.02, len - 0.06)); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.08);
    lp.connect(g); g.connect(o);
    const vib = ac.createOscillator(); vib.frequency.value = 5.5;
    const vg = ac.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(len, 0.35));
    vib.connect(vg); vib.start(t); vib.stop(t + len + 0.1);
    for (const c of [-14, -6, 0, 6, 14]) {
      const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f; x.detune.value = c;
      vg.connect(x.frequency); x.connect(lp); x.start(t); x.stop(t + len + 0.1);
    }
    const sq = ac.createOscillator(); sq.type = 'square'; sq.frequency.value = f / 2;
    const sg = ac.createGain(); sg.gain.value = 0.35; sq.connect(sg); sg.connect(lp); sq.start(t); sq.stop(t + len + 0.1);
  }
  function bell(ac, o, t, f, v) { K.osc(ac, o, t, 'sine', f, f, 0.9, 0.09 * v, 0.003); K.osc(ac, o, t, 'triangle', f * 2, f * 2, 0.35, 0.03 * v, 0.003); }
  function arp(ac, o, t, f, v, cut) {
    const x = ac.createOscillator(); x.type = 'square'; x.frequency.value = f;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut;
    const g = K.env(ac, t, 0.002, 0.035 * v, S16 * 1.5);
    x.connect(lp); lp.connect(g); g.connect(o); x.start(t); x.stop(t + S16 * 2);
  }
  function pad(ac, o, t, root, third, len, v) {
    for (const n of [0, third, 7, 12]) for (const d of [-8, 8]) {
      const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = st(E4 / 2, root + n); x.detune.value = d;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.014 * v, t + 0.3); g.gain.setValueAtTime(0.014 * v, t + len - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.1);
      x.connect(lp); lp.connect(g); g.connect(o); x.start(t); x.stop(t + len + 0.15);
    }
  }

  const ARP = [0, 7, 12, 'T', 19, 'T', 12, 7];

  // ---------- ตัวจัดตารางโน้ต ----------
  // phaseAt = { intro, fight, finale, outro } (วินาที) ; คืนค่า step ถัดไป (ใช้ต่อเพลงแบบสด)
  SB.scheduleSong = function (ac, out, t0, t1, phaseAt, startStep, timeOffset) {
    const B = buses(ac, out);
    const off = timeOffset || 0;               // เวลาเพลงจริง = เวลา context - off
    let step = startStep != null ? startStep : Math.max(0, Math.ceil((t0 - off) / S16 - 1e-6));
    for (;;) {
      const t = off + step * S16;
      if (t >= t1) break;
      if (t < t0 - 1e-6) { step++; continue; }
      const bar = Math.floor(step / 16), i = step % 16;
      const sec = sectionOf(bar, phaseAt);
      const name = sec.name;
      const key = name === 'final' ? 2 : 0;
      const ci = bar % 4;
      const [cr, third] = CHORDS[ci];
      const root = cr + key;
      const full = name === 'chorus' || name === 'final';
      const v = name === 'final' ? 1.1 : 1;

      // ---- กลอง ----
      if (name === 'intro') {
        if (sec.left <= 1 && i >= 8) snare(ac, B.drums, t, 0.25 + (i - 8) * 0.07);
        if (sec.left <= 1 && i % 2 === 0 && i >= 8) tom(ac, B.drums, t, 200 - (i - 8) * 12, 0.6);
      } else if (name === 'build') {
        const roll = sec.i === 0 ? (i % 2 === 0) : true;
        if (roll) snare(ac, B.drums, t, 0.3 + (sec.i * 16 + i) / 32 * 0.7);
        if (i % 4 === 0) kick(ac, B.drums, t, 0.9);
      } else if (name === 'break') {
        if (i === 0) kick(ac, B.drums, t, 0.8);
        if (i === 8 && sec.i % 2 === 1) kick(ac, B.drums, t, 0.6);
        if (sec.i === 3 && i >= 8) snare(ac, B.drums, t, 0.2 + (i - 8) * 0.08);
      } else if (name === 'outro') {
        if (sec.i === 0 && i === 0) { kick(ac, B.drums, t, 1); crash(ac, B.drums, t, 1); }
      } else {
        // verse = ร็อกเดินหน้า ; chorus/final = กระเดื่องทุกจังหวะ + ไฮแฮตถี่
        const kk = full ? (i % 4 === 0 || i === 14) : (i === 0 || i === 6 || i === 8 || i === 11);
        if (kk) kick(ac, B.drums, t, v);
        if (i === 4 || i === 12) snare(ac, B.drums, t, v);
        if (full) { if (i % 2 === 1) hat(ac, B.drums, t, 1, i === 2 || i === 10); else hat(ac, B.drums, t, 0.6); }
        else if (i % 2 === 0) hat(ac, B.drums, t, i % 4 === 2 ? 1 : 0.6);
        if (name === 'final' && i % 2 === 1) hat(ac, B.drums, t, 0.5);
        const last = sec.len && sec.i === sec.len - 1;
        if (last && i >= 12) tom(ac, B.drums, t, 210 - (i - 12) * 30, 0.8);
      }
      // ต้นท่อน: ฉาบ + ตูม
      if (i === 0 && (sec.start || (name === 'final' && sec.i % 4 === 0) || (name === 'chorus' && sec.i === 4))) {
        crash(ac, B.drums, t, 1);
        if (name === 'final' && sec.i === 0) impact(ac, B.drums, t, 1);
      }
      if (name === 'build' && sec.i === 1 && i === 0) riser(ac, B.syn, t, BAR, 1.2);
      if (name === 'break' && sec.i === 2 && i === 0) riser(ac, B.syn, t, BAR * 2, 0.9);
      if (name === 'intro' && sec.left === 2 && i === 0) riser(ac, B.syn, t, BAR * 2, 0.8);

      // ---- เบส ----
      const bf = st(E1, root < -2 ? root + 12 : root);
      if (name === 'verse' || full) {
        const gal = full ? [1, 0, 1, 1] : [1, 0, 1, 0];
        if (gal[i % 4]) bass(ac, B.bass, t, (i === 14 && full) ? bf * 2 : bf, S16 * 1.6, v);
      } else if (name === 'build') {
        if (i % 2 === 0) bass(ac, B.bass, t, bf, S16 * 1.6, 0.6 + sec.i * 0.3);
      } else if ((name === 'break' || name === 'intro' || name === 'outro') && i === 0) {
        bass(ac, B.bass, t, bf, BAR * 0.95, 0.7);
      }

      // ---- กีตาร์ ----
      const gf = st(E1 * 2, root < -2 ? root + 12 : root);
      if (name === 'verse' && i % 2 === 0) power(ac, B.gtr, t, gf, S16 * 1.3, 0.8, true);
      if (full) {
        if (i === 0 || i === 6 || i === 12) power(ac, B.gtr, t, gf, i === 12 ? BEAT : S16 * 5.6, 1, false);
        if (i === 10) power(ac, B.gtr, t, gf, S16 * 1.2, 0.8, true);
      }
      if (name === 'build' && i % 2 === 0) power(ac, B.gtr, t, gf, S16 * 1.3, 0.6 + sec.i * 0.3, true);
      if (name === 'break' && i === 0 && sec.i % 2 === 0) power(ac, B.gtr, t, gf, BAR * 1.9, 0.5, false);

      // ---- อาร์เปจจิโอ ----
      if (name === 'verse' || name === 'break' || name === 'final' || (name === 'intro' && bar >= 0)) {
        const a = ARP[i % 8], n = a === 'T' ? third + 12 : a;
        const cut = name === 'intro' ? 900 + sec.i * 500 : name === 'break' ? 1400 : 2600;
        arp(ac, B.syn, t, st(E4 / 2, root + n), name === 'final' ? 0.7 : 1, cut);
      }

      // ---- แพด ----
      if (i === 0 && name !== 'build') pad(ac, B.syn, t, root, third, BAR, full ? 0.7 : 1);

      // ---- ทำนอง ----
      if (full) {
        const phrase = (sec.i % 8 === 7) ? HOOK_END : HOOK[sec.i % 4];
        for (const [s, n, len] of phrase) if (s === i) {
          lead(ac, B.lead, t, st(E4, n + key), len * S16, v, name === 'final');
          if (name === 'final') lead(ac, B.lead, t, st(E4, n + key + 12), len * S16, 0.45, true);
        }
      } else if (name === 'verse' && sec.i >= 4) {
        for (const [s, n, len] of VERSE_LINE[sec.i % 2]) if (s === i) lead(ac, B.lead, t, st(E4, n + 7 + key), len * S16, 0.55, false);
      } else if (name === 'intro' || name === 'outro') {
        const ph = HOOK[(name === 'outro' ? sec.i : bar) % 4];
        for (const [s, n] of ph) if (s === i) bell(ac, B.syn, t, st(E4, n), name === 'outro' ? 0.8 : 0.6 + sec.i * 0.1);
      }
      step++;
    }
    return step;
  };
  SB.SONG = { BPM, BAR, sectionOf };
})(window.SB);
