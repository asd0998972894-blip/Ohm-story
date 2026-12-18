/* =========================================================================
 * main.js : หน้าจอควบคุม + ลูปแอนิเมชัน
 *  - เลือกตัวละคร ฉาก ความยาว ผู้ชนะ แล้วกดเริ่ม
 *  - หยุด/เล่นต่อ, เริ่มใหม่, เปิด/ปิดเสียง, เปิด/ปิดเพลง, ดูตัวอย่าง, อัดคลิป (.webm)
 *  - โหมดเรนเดอร์วิดีโอ (ใช้โดย tools/render.mjs): SB.RenderAPI
 * ========================================================================= */
(function (SB) {
  'use strict';
  const STEP = 1 / 60;

  const App = SB.App = {
    canvas: null, ctx: null, buffer: null, B: null,
    running: false, acc: 0, last: 0, soundOn: true, musicOn: true, hudOn: false, recorder: null,

    init() {
      this.canvas = document.getElementById('stage');
      this.canvas.width = SB.W; this.canvas.height = SB.H;
      this.ctx = this.canvas.getContext('2d');
      this.buffer = document.createElement('canvas');
      this.buffer.width = SB.W; this.buffer.height = SB.H;
      if (!document.getElementById('ui')) return; // โหมดเรนเดอร์ ไม่มี UI
      this.fillSelects();
      this.bind();
      this.fit();
      window.addEventListener('resize', () => this.fit());
      this.newBattle();       // เตรียมภาพแรก
      this.drawOnce();
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    },

    fillSelects() {
      const chars = Object.values(SB.characters).filter((c) => !c.hidden);
      for (const id of ['selL', 'selR']) {
        const s = document.getElementById(id);
        s.innerHTML = chars.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
      }
      document.getElementById('selL').value = 'gojo';
      document.getElementById('selR').value = 'jinwoo';
      document.getElementById('selStage').innerHTML = Object.values(SB.stages).map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
    },

    opts(extra) {
      const v = (id) => document.getElementById(id).value;
      return Object.assign({
        left: v('selL'), right: v('selR'), stage: v('selStage'),
        duration: parseFloat(v('selDur')), winner: v('selWin'), seed: parseInt(v('seed'), 10) || 1,
        hud: this.hudOn, music: this.musicOn,
      }, extra || {});
    },

    newBattle(extra) {
      this.B = new SB.Battle(this.opts(extra));
      this.B.sfx.enabled = this.soundOn;
      this.B.sfx.music = this.musicOn;
      if (this.ac) this.shareAudio();
      this.acc = 0;
      this.updateBar();
    },
    shareAudio() { // ใช้ AudioContext ตัวเดิม (เบราว์เซอร์จำกัดจำนวน)
      const a = this.B.sfx;
      a.ac = this.ac.ac; a.bus = this.ac.bus; a.musicBus = this.ac.musicBus; a.dest = this.ac.dest;
    },
    ensureAudio() {
      if (this.ac) return;
      this.B.sfx.attachLive();
      this.ac = { ac: this.B.sfx.ac, bus: this.B.sfx.bus, musicBus: this.B.sfx.musicBus, dest: this.B.sfx.dest };
    },

    bind() {
      const $ = (id) => document.getElementById(id);
      $('btnStart').onclick = () => { this.ensureAudio(); this.newBattle(); this.running = true; this.updateBar(); };
      $('btnPause').onclick = () => { if (!this.B) return; this.running = !this.running; this.updateBar(); };
      $('btnRestart').onclick = () => { this.ensureAudio(); this.newBattle(); this.running = true; this.updateBar(); };
      $('btnPreview').onclick = () => { this.ensureAudio(); this.newBattle({ duration: 30 }); this.running = true; this.updateBar(); };
      $('btnSound').onclick = () => { this.soundOn = !this.soundOn; this.B.sfx.enabled = this.soundOn; this.updateBar(); };
      $('btnMusic').onclick = () => { this.ensureAudio(); this.musicOn = !this.musicOn; this.B.sfx.music = this.musicOn; this.updateBar(); };
      $('btnHud').onclick = () => { this.hudOn = !this.hudOn; this.B.opts.hud = this.hudOn; this.updateBar(); if (!this.running) this.drawOnce(); };
      $('btnRec').onclick = () => this.toggleRecord();
      $('btnRandSeed').onclick = () => { $('seed').value = Math.floor(Math.random() * 9999) + 1; };
      $('btnPanel').onclick = () => document.body.classList.toggle('panel-hidden');
      for (const id of ['selL', 'selR', 'selStage', 'seed', 'selWin']) $(id).onchange = () => { if (!this.running) { this.newBattle(); this.drawOnce(); } };
      this.canvas.onclick = () => document.body.classList.toggle('panel-hidden');
    },

    updateBar() {
      const $ = (id) => document.getElementById(id);
      $('btnPause').textContent = this.running ? '⏸ หยุด' : '▶ เล่นต่อ';
      $('btnSound').textContent = this.soundOn ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
      $('btnMusic').textContent = this.musicOn ? '🎵 เพลง: เปิด' : '🎵 เพลง: ปิด';
      $('btnHud').textContent = this.hudOn ? '❤ แถบพลัง: เปิด' : '❤ แถบพลัง: ปิด';
      $('btnRec').textContent = this.recorder ? '⏺ กำลังอัด… (กดเพื่อหยุด)' : '⏺ อัดคลิป (.webm)';
    },

    fit() {
      const wrap = document.getElementById('wrap');
      const W = wrap.clientWidth, H = wrap.clientHeight;
      const s = Math.min(W / SB.W, H / SB.H);
      this.canvas.style.width = SB.W * s + 'px';
      this.canvas.style.height = SB.H * s + 'px';
    },

    loop(ts) {
      requestAnimationFrame(this.loop);
      const dt = Math.min(0.1, (ts - (this.last || ts)) / 1000);
      this.last = ts;
      if (!this.running || !this.B) return;
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n++ < 6) { this.B.step(STEP); this.acc -= STEP; }
      this.B.render(this.ctx, this.buffer);
      document.getElementById('time').textContent = `${this.B.realTime.toFixed(1)} / ${this.B.opts.duration}s`;
      if (this.B.finished) {
        this.running = false; this.updateBar();
        if (this.recorder) this.toggleRecord();
      }
    },

    drawOnce() { if (this.B) { this.B.step(STEP); this.B.render(this.ctx, this.buffer); } },

    // อัดคลิปในเบราว์เซอร์ (ภาพ + เสียง) แล้วดาวน์โหลดเป็น .webm
    toggleRecord() {
      if (this.recorder) { this.recorder.stop(); return; }
      this.ensureAudio();
      const stream = this.canvas.captureStream(60);
      if (this.ac && this.ac.dest) for (const tr of this.ac.dest.stream.getAudioTracks()) stream.addTrack(tr);
      const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      if (!type) { alert('เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ใช้ tools/render.mjs แทน'); return; }
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 16e6 });
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `battle_${this.B.opts.left}_vs_${this.B.opts.right}.webm`;
        a.click();
        this.recorder = null; this.updateBar();
      };
      rec.start();
      this.recorder = rec;
      this.newBattle(); this.running = true;
      this.updateBar();
    },
  };

  // ---------------- โหมดเรนเดอร์วิดีโอ (เรียกจาก Node/Playwright) ----------------
  SB.RenderAPI = {
    init(opts) {
      App.init();
      App.B = new SB.Battle(Object.assign({ offline: true }, opts));
      this.fps = opts.fps || 60;
      this.frame = 0;
      return { duration: App.B.opts.duration, winner: App.B.winnerSide };
    },
    // ข้ามไปเฟรมที่ n โดยไม่วาด (ใช้ตอนแบ่งเรนเดอร์หลายตัวพร้อมกัน)
    skipTo(n) {
      const B = App.B, sub = Math.round(60 / this.fps);
      while (this.frame < n) { for (let i = 0; i < sub; i++) B.step(1 / 60); this.frame++; }
    },
    next(quality) {
      const B = App.B, sub = Math.round(60 / this.fps);
      for (let i = 0; i < sub; i++) B.step(1 / 60);
      this.frame++;
      B.render(App.ctx, App.buffer);
      return App.canvas.toDataURL('image/jpeg', quality || 0.92);
    },
    events() { return App.B.sfx.events; },
    async audio(withMusic) {
      const B = App.B;
      return SB.Audio.renderOffline(B.sfx.events, B.opts.duration, withMusic, (t) => B.intensityAt(t), B.phaseAt || {});
    },
  };

  window.addEventListener('DOMContentLoaded', () => { if (!/render=1/.test(location.search)) App.init(); });
})(window.SB);
