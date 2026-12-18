/* =========================================================================
 * battle.js : ตัวควบคุมการต่อสู้ 1 ครั้ง
 *  - ถือทุกอย่าง: ตัวละคร ฉาก เอฟเฟกต์ กล้อง เสียง เวลา
 *  - ระบบ coroutine (generator) สำหรับเขียนท่าต่อสู้เป็นลำดับ อ่านง่าย:
 *        yield 0.3                 รอ 0.3 วินาที
 *        yield () => เงื่อนไข       รอจนเงื่อนไขเป็นจริง
 *        yield* B.attack(A, D, 'jab', 'block')   ต่อยแล้วให้อีกฝ่ายบล็อก
 *        const h = B.run(gen) ; yield h   รันขนานแล้วรอให้จบ
 *  - ผลการโดนตี (hit / block / dodge / launch / knockback / slam)
 *  - hit-stop, slow-motion, impact frame, แฟลช, จอสั่น
 * ========================================================================= */
(function (SB) {
  'use strict';

  const TIER = {
    light: { dmg: 2.2, push: 200, shake: 0.18, stop: 0.03, zoom: 0.02, sfxP: 0.8 },
    medium: { dmg: 3.4, push: 330, shake: 0.32, stop: 0.05, zoom: 0.04, sfxP: 1.0 },
    heavy: { dmg: 5.5, push: 520, shake: 0.55, stop: 0.1, zoom: 0.08, sfxP: 1.3 },
  };
  SB.TIER = TIER;

  class Battle {
    constructor(opts) {
      this.opts = Object.assign({ left: 'gojo', right: 'jinwoo', stage: 'ruins', duration: 90, seed: 7, winner: 'random', hud: false, titles: false, offline: false, music: true, shake: 1, pace: 1.18, waitScale: 0.85 }, opts);
      this.offline = !!this.opts.offline;
      SB.rng.seed(this.opts.seed);
      this.time = 0; this.realTime = 0; this.dt = 1 / 60; this.realDt = 1 / 60;
      this.timeScale = 1; this.slowT = 0; this.hitstop = 0;
      this.paused = false; this.finished = false;
      this.co = [];
      this.extras = [];          // ตัวละครเสริม เช่น ทหารเงา
      this.stage = SB.stages[this.opts.stage].create(this);
      this.fx = new SB.Effects(this);
      this.cam = new SB.Camera(this);
      this.sfx = new SB.Audio(this);
      const dl = SB.characters[this.opts.left], dr = SB.characters[this.opts.right];
      this.L = new SB.Fighter(this, dl, 'L');
      this.R = new SB.Fighter(this, dr, 'R');
      this.fighters = [this.L, this.R];
      // ผู้ชนะ
      let w = this.opts.winner;
      if (w === 'random') w = SB.rng.chance(0.5) ? 'L' : 'R';
      this.winnerSide = w;
      this.cam.x = 0; this.cam.snap();
      this.hud = new SB.HUD(this);
      this.main = this.run(SB.Director.main(this));
    }

    get winner() { return this.winnerSide === 'L' ? this.L : this.R; }
    get loser() { return this.winnerSide === 'L' ? this.R : this.L; }
    foe(f) { return f === this.L ? this.R : this.L; }
    allFighters() { return this.extras.length ? this.fighters.concat(this.extras) : this.fighters; }
    focusFighters() {
      const a = this.fighters.filter((f) => !f.hidden && f.alpha > 0.2 && !f.noFocus);
      return a.length ? a : this.fighters;
    }

    // ---------------- coroutine ----------------
    run(gen) { const c = { gen, wait: 0, cond: null, done: false }; this.co.push(c); this.stepCo(c); return c; }
    stepCo(c) {
      let guard = 0;
      while (!c.done && guard++ < 50) {
        let r;
        try { r = c.gen.next(); } catch (e) { console.error(e); c.done = true; return; }
        if (r.done) { c.done = true; return; }
        const v = r.value;
        if (typeof v === 'number') { if (v > 0) { c.wait = v * this.opts.waitScale; return; } continue; }
        if (typeof v === 'function') { if (!v()) { c.cond = v; return; } continue; }
        if (v && Array.isArray(v)) { const all = () => v.every((h) => h.done); if (!all()) { c.cond = all; return; } continue; }
        if (v && typeof v === 'object' && 'done' in v) { if (!v.done) { c.cond = () => v.done; return; } continue; }
        return; // yield เปล่า = รอเฟรมถัดไป
      }
    }
    runCoroutines(dt) {
      const list = this.co.slice();
      for (const c of list) {
        if (c.done) continue;
        if (c.wait > 0) { c.wait -= dt; if (c.wait > 0) continue; }
        if (c.cond) { if (!c.cond()) continue; c.cond = null; }
        this.stepCo(c);
      }
      this.co = this.co.filter((c) => !c.done);
    }
    *wait(s) { yield s; }
    *waitAction(f) { const a = f.action; yield () => f.action !== a || !f.busy; }

    // ---------------- เวลา ----------------
    step(dt) {
      if (this.paused) return;
      this.realDt = dt; this.realTime += dt;
      if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.timeScale = 1; }
      let gdt;
      if (this.hitstop > 0) { this.hitstop -= dt; gdt = 0; } else gdt = dt * this.timeScale;
      this.dt = gdt;
      if (gdt > 0) {
        this.time += gdt;
        this.runCoroutines(gdt);
        for (const f of this.fighters) if (!f.busy && f.state === 'normal' && !f.lockFacing) f.faceTo(this.foe(f));
        for (const f of this.allFighters()) f.update(gdt);
        this.separate();
        for (let i = this.extras.length - 1; i >= 0; i--) if (this.extras[i].dead) this.extras.splice(i, 1);
        this.fx.update(gdt);
        this.stage.update(gdt);
      } else {
        for (const f of this.allFighters()) f.computeJoints();
      }
      this.fx.endFrame();
      if (!this.intensityLog) this.intensityLog = [];
      while (this.intensityLog.length * 0.25 <= this.realTime) this.intensityLog.push(this.intensity());
      if (!this.phaseAt) this.phaseAt = {};
      if (this.phase && this.phaseAt[this.phase] == null) this.phaseAt[this.phase] = this.realTime; // ใช้วางท่อนเพลง
      this.cam.update(gdt);
      this.hud.update(dt);
      if (this.realTime >= this.opts.duration) this.finished = true;
      this.sfx.tickMusic();
    }

    // กันตัวละครเดินทะลุกัน
    separate() {
      const a = this.L, b = this.R;
      if (a.ghost || b.ghost || a.state !== 'normal' || b.state !== 'normal') return;
      if (Math.abs(a.pos.y - b.pos.y) > 120) return;
      const dx = b.pos.x - a.pos.x, min = 64 * (a.scale + b.scale) / 2;
      if (Math.abs(dx) < min) {
        const push = (min - Math.abs(dx)) / 2 * SB.sign(dx || 1);
        a.pos.x -= push; b.pos.x += push;
      }
    }

    // HP ต่ำสุดตามช่วงเวลา (กันไม่ให้หมดก่อนฉากจบ และให้ฝ่ายชนะเหลือมากกว่า)
    hpFloor(f) {
      const p = SB.clamp(this.realTime / Math.max(10, this.opts.duration - 16), 0, 1);
      return f === this.winner ? 100 - 58 * p : 100 - 82 * p;
    }
    slowmo(scale, realDur) { this.timeScale = scale; this.slowT = realDur; }
    hitStop(s) { this.hitstop = Math.max(this.hitstop, s); }
    flash(color, a) { this.fx.flashColor = color || '#ffffff'; this.fx.flashA = Math.max(this.fx.flashA, a || 0.6); }
    impactFrame(n, style) { this.fx.impact = Math.max(this.fx.impact, n || 2); this.fx.impactStyle = style || 'invert'; }
    speedLines(t, focus, color) { this.fx.speedLines = Math.max(this.fx.speedLines, t); this.fx.speedFocus = focus || null; this.fx.speedColor = color || '#ffffff'; }
    // ความดุเดือดตอนนี้ (0..1) ใช้คุมความหนักของเพลง: นับเสียงปะทะช่วง 1.5 วินาทีล่าสุด
    intensity() {
      if (this.phase === 'intro') return 0.3;
      if (this.phase === 'finale') return 1;
      if (this.phase === 'outro') return 0.2;
      const ev = this.sfx.events;
      let n = 0;
      for (let i = ev.length - 1; i >= 0 && ev[i].t > this.realTime - 1.5; i--) n++;
      return SB.clamp(0.45 + n * 0.05, 0.45, 0.95);
    }
    // ค่าความดุเดือดย้อนหลัง (ใช้ตอนเรนเดอร์เพลงทั้งคลิป) ปรับให้นุ่ม ไม่กระโดด
    intensityAt(t) {
      const log = this.intensityLog, i = Math.min(log.length - 1, Math.max(0, Math.floor(t / 0.25)));
      if (!log.length) return 0.7;
      let a = 0, c = 0;
      for (let k = Math.max(0, i - 6); k <= Math.min(log.length - 1, i + 2); k++) { a += log[k]; c++; }
      return a / c;
    }

    // ---------------- การต่อสู้ ----------------
    dist(a, b) { return Math.abs(a.pos.x - b.pos.x); }

    // เข้าใกล้ศัตรูจนถึงระยะ reach (วิ่ง/เดิน)
    *closeIn(A, D, reach, style) {
      reach = reach || 150;
      A.faceTo(D);
      if (this.dist(A, D) <= reach + 10) return;
      const run = style !== 'walk';
      A.play(run ? 'run' : 'walk', { blend: 0.1 });
      A.running = true;
      const sp = run ? (A.def.runSpeed || 1150) : 260;
      let stepAcc = 0;
      let guard = 0;
      while (this.dist(A, D) > reach && guard++ < 600) {
        A.faceTo(D);
        A.vel.x = A.facing * sp;
        if (run) { stepAcc += this.dt; if (stepAcc > 0.16) { stepAcc = 0; this.fx.dust(A.pos.x, 0, 1, 40, -A.facing, '#6a5f5a'); } }
        yield;
      }
      A.running = false;
      A.vel.x = A.facing * (run ? 220 : 0);
      if (run) { A.play('dashStop', { blend: 0.05 }); this.fx.dust(A.pos.x, 0, 3, 120, A.facing); }
    }

    // พุ่งเข้าหาแบบเร็วมาก (ภาพติดตา + เส้นความเร็ว)
    *dashTo(A, x, speed) {
      A.faceTo({ pos: { x } });
      A.play('run', { blend: 0.05 });
      A.afterT = 0.5;
      A.running = true;
      this.sfx.play('whoosh', { power: 1.2 });
      this.fx.dust(A.pos.x, 0, 5, 200, -A.facing);
      x = SB.clamp(x, -this.stage.half + 40, this.stage.half - 40);   // ห้ามวิ่งออกนอกฉาก
      let guard = 0, stuck = 0, lastX = A.pos.x;
      while (Math.abs(A.pos.x - x) > 30 && guard++ < 300) {
        A.vel.x = SB.sign(x - A.pos.x) * (speed || 2200);
        if (Math.abs(A.pos.x - x) < Math.abs(A.vel.x) * this.dt) { A.pos.x = x; break; }
        yield;
        // ติดอะไรอยู่ (ชนตัวอื่น/ขอบ) ไม่ขยับเลย -> เลิกวิ่ง ไม่ยืนวิ่งค้าง
        if (Math.abs(A.pos.x - lastX) < 2) { if (++stuck > 6) break; } else stuck = 0;
        lastX = A.pos.x;
      }
      A.running = false;
      A.vel.x = A.facing * 150;
      A.play('dashStop', { blend: 0.04 });
    }

    // หายตัวไปโผล่ตำแหน่งใหม่ (teleport)
    // ถอยออกห่างคู่ต่อสู้เพื่อเตรียมปล่อยพลัง: ถ้าข้างหลังติดขอบ ให้วาร์ปไปอีกฝั่งแทน
    *makeRoom(A, D, dist, speed) {
      const lim = this.stage.half - 60;
      const back = SB.sign(A.pos.x - D.pos.x) || -D.facing || 1;
      let x = D.pos.x + back * dist;
      if (Math.abs(x) <= lim) { yield* this.dashTo(A, x, speed); return; }
      const other = D.pos.x - back * dist;
      if (Math.abs(other) <= lim) {
        this.sfx.play('teleport');
        this.blink(A, other, 0);
      } else x = SB.clamp(x, -lim, lim), yield* this.dashTo(A, x, speed);
      A.faceTo(D);
      yield 0.12;
    }

    blink(A, x, y, color) {
      const c = color || A.def.color;
      this.fx.part({ kind: 'dot', x: A.J.chest[0], y: A.J.chest[1], max: 0.25, size: 180, color: c });
      for (let i = 0; i < 10; i++) this.fx.part({ kind: 'spark', x: A.J.chest[0], y: A.J.chest[1], vx: SB.rng.range(-900, 900), vy: SB.rng.range(-900, 900), max: 0.2, size: 3, color: c, drag: 5 });
      A.history.length = 0;
      A.pos.x = x; A.pos.y = y || 0;
      A.vel.x = 0; A.vel.y = 0;
      A.grounded = A.pos.y <= 0.5;
      A.computeJoints();
      this.fx.part({ kind: 'dot', x: A.J.chest[0], y: A.J.chest[1], max: 0.25, size: 200, color: c });
      this.fx.ring(A.J.chest[0], A.J.chest[1], 140, c, 0.25, 8);
      this.sfx.play('teleport');
    }

    /* โจมตี 1 ครั้ง
     * reaction: hit | block | dodge | launch | knockback | slam | none
     * opts: { dmg, power, impact, slow, push, lift } */
    *attack(A, D, move, reaction, opts) {
      opts = opts || {};
      const mv = A.getMove(move);
      A.faceTo(D);
      A.play(move, { speed: opts.speed || this.opts.pace });
      const act = A.action;
      if (mv.power !== 'light') this.sfx.play('whoosh', { power: mv.power === 'heavy' ? 1.3 : 1 });
      const hitT = mv.hit || mv.dur * 0.5;
      // ฝ่ายรับเตรียมตัวก่อนโดน (บล็อก/หลบ ต้องเริ่มก่อนนิดหน่อย)
      if (reaction === 'block' || reaction === 'dodge') {
        yield () => A.action !== act || act.t >= hitT - 0.06;
        if (reaction === 'block') { D.faceTo(A); D.play('block', { blend: 0.04 }); }
        else this.dodge(D, A, mv, opts.dodge);
      }
      yield () => A.action !== act || act.t >= hitT;
      if (A.action === act) this.resolveHit(A, D, mv, reaction, opts);
      yield () => A.action !== act || act.t >= (opts.cancel != null ? opts.cancel : mv.dur);
    }

    *combo(A, D, moves, reactions, opts) {
      for (let i = 0; i < moves.length; i++) {
        const reach = (A.getMove(moves[i]).limb || '').startsWith('foot') ? 175 : 145;
        if (this.dist(A, D) > reach + 40 && A.grounded) yield* this.closeIn(A, D, reach);
        const r = Array.isArray(reactions) ? reactions[i] : reactions;
        yield* this.attack(A, D, moves[i], r, Object.assign({ cancel: A.getMove(moves[i]).dur * 0.78 }, opts));
      }
    }

    dodge(D, A, mv, kind) {
      D.faceTo(A);
      kind = kind || (mv.limb && mv.limb.startsWith('hand') ? SB.rng.pick(['duck', 'slip', 'dodgeBack']) : SB.rng.pick(['dodgeBack', 'dodgeBack', 'duck']));
      if (D.def.dodgeStyle === 'blink' && SB.rng.chance(0.5)) kind = 'blinkBack';
      if (kind === 'blinkBack') { this.blink(D, SB.clamp(D.pos.x - D.facing * 220, -this.stage.half, this.stage.half), 0); D.play('idle'); return; }
      D.play(kind, { blend: 0.04 });
      this.sfx.play('whoosh', { power: 0.8 });
    }

    resolveHit(A, D, mv, reaction, opts) {
      opts = opts || {};
      const power = opts.power || mv.power || 'medium';
      const T = TIER[power];
      const dir = A.facing;
      const lp = A.point(mv.limb || 'handF');
      const bp = D.J.chest;
      const P = [lp[0] * 0.6 + bp[0] * 0.4, lp[1] * 0.7 + bp[1] * 0.3];
      // พลังป้องกันของฝ่ายรับ (เช่น Infinity ของโกโจ)
      if (D.def.onIncoming && reaction !== 'dodge' && reaction !== 'none') {
        const r = D.def.onIncoming(this, D, A, { mv, power, reaction, P, opts });
        if (r === 'handled') return;
        if (r) reaction = r;
      }
      if (reaction === 'none' || reaction === 'dodge') return;
      const hitCol = A.def.hitColor || A.def.color;
      if (reaction === 'block') {
        D.faceTo(A);
        if (!D.is('block') && !D.is('blockHold')) D.play('block', { blend: 0.03 });
        D.vel.x = dir * T.push * 0.7;
        D.hp = Math.max(1, D.hp - T.dmg * 0.15);
        this.fx.blockSpark(P[0], P[1], dir, D.def.color);
        this.sfx.play('block', { power: T.sfxP });
        this.cam.shake(T.shake * 0.5);
        this.hitStop(T.stop * 0.6);
        this.fx.dust(D.pos.x, 0, 2, 60, dir);
        return;
      }
      // โดนจริง
      const dmg = T.dmg * (opts.dmg || 1) * (A.def.dmgMul || 1);
      D.hp = opts.final ? Math.max(0, D.hp - dmg) : Math.max(this.hpFloor(D), D.hp - dmg);
      D.flashT = 0.07;
      this.fx.hitSpark(P[0], P[1], dir, hitCol, power);
      const snd = mv.sfx === 'slash' ? 'slashHit' : (mv.sfx || 'punch');
      this.sfx.play(snd, { power: T.sfxP });
      if (power === 'heavy') this.sfx.play('heavy', { power: 0.7 });
      this.cam.shake(T.shake); this.cam.punch(T.zoom);
      this.hitStop(opts.stop != null ? opts.stop : T.stop);
      if (opts.impact) this.impactFrame(opts.impact, opts.impactStyle);
      if (opts.slow) this.slowmo(0.25, opts.slow);
      if (A.def.onHit) A.def.onHit(this, A, D, P, power);
      D.faceTo(A);
      switch (reaction) {
        case 'launch':
          D.state = 'fly'; D.bounced = true;
          D.play('flyHurt', { blend: 0.04 });
          D.launch(dir * (opts.push || 220), opts.lift || 1250);
          this.speedLines(0.25, P, hitCol);
          break;
        case 'knockback':
          D.state = 'fly'; D.bounced = false;
          D.play('flyHurt', { blend: 0.03 });
          D.launch(dir * (opts.push || 1500), opts.lift || 420);
          this.speedLines(0.35, P, hitCol);
          this.cam.shake(0.25);
          break;
        case 'slam':
          D.state = 'fly'; D.bounced = false;
          D.play('flyHurt', { blend: 0.03 });
          D.launch(dir * (opts.push || 250), -(opts.lift || 2200));
          D.gScale = 1;
          break;
        case 'air': // โดนกลางอากาศ ลอยต่อ
          D.play('hurt', { blend: 0.03 });
          D.vel.x = dir * (opts.push || 260); D.vel.y = opts.lift != null ? opts.lift : 220;
          break;
        default: // hit
          D.play(power === 'heavy' ? 'hurtHeavy' : (mv.limb === 'footB' || mv.limb === 'kneeF') && SB.rng.chance(0.5) ? 'hurtLow' : 'hurt', { blend: 0.03 });
          D.vel.x = dir * (opts.push || T.push);
      }
    }

    // ---------------- เหตุการณ์ทางกายภาพ ----------------
    onWallHit(f, side, speed) {
      this.stage.addWallMark(side, f.pos.y + 110, 70 + speed * 0.02);
      this.fx.debris(f.pos.x, f.pos.y + 100, 14, 1, -side);
      this.fx.dust(f.pos.x, f.pos.y + 60, 8, 300, -side);
      this.fx.shockwave(f.pos.x, f.pos.y + 110, 180, '#ffffff', 0.35);
      this.sfx.play('heavy', { power: 1.2 }); this.sfx.play('crumble');
      this.cam.shake(0.6); this.hitStop(0.08);
      f.play('flyHurt');
    }
    onBodySlam(f, impact) {
      const big = impact > 1300;
      if (impact > 900) this.stage.addCrater(f.pos.x, 50 + Math.min(150, impact * 0.05), f.lastHitColor || '#ff9a50');
      this.fx.dust(f.pos.x, 0, big ? 14 : 7, big ? 380 : 200, 0);
      if (impact > 900) this.fx.debris(f.pos.x, 0, big ? 14 : 6, big ? 1.2 : 0.8);
      if (big) this.fx.ring(f.pos.x, 4, 360, '#ffffff', 0.4, 14, true);
      this.sfx.play(big ? 'heavy' : 'land', { power: big ? 1.2 : 1 });
      if (big) this.sfx.play('crumble');
      this.cam.shake(big ? 0.65 : 0.3);
      if (big) this.hitStop(0.07);
    }
    onHeavyLand(f, impact) {
      this.stage.addCrater(f.pos.x, 90, f.def.color);
      this.fx.dust(f.pos.x, 0, 14, 420, 0);
      this.fx.debris(f.pos.x, 0, 10, 1);
      this.fx.ring(f.pos.x, 4, 420, f.def.color, 0.45, 14, true);
      this.sfx.play('heavy'); this.sfx.play('crumble');
      this.cam.shake(0.55);
      void impact;
    }
    onLandDust(f, impact) {
      this.fx.dust(f.pos.x, 0, impact > 900 ? 6 : 3, 160, 0);
      this.sfx.play('land', { power: Math.min(1.2, impact / 1000) });
    }

    // ---------------- วาด ----------------
    render(ctx, buffer) {
      const W = SB.W, H = SB.H;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      this.stage.drawBack(ctx);
      this.cam.apply(ctx);
      this.fx.drawObjs(ctx, 'bg');
      if (!this.hideGround) this.stage.drawGround(ctx);
      this.fx.drawObjs(ctx, 'ground');
      this.stage.drawAmbient(ctx);
      this.fx.drawParts(ctx, 'back');
      this.fx.drawObjs(ctx, 'back');
      // เงาใต้ตัว
      for (const f of this.allFighters()) {
        if (f.hidden || f.alpha < 0.1) continue;
        const h = Math.max(0, f.pos.y);
        const k = Math.max(0, 1 - h / 700);
        ctx.fillStyle = `rgba(0,0,0,${0.5 * k * f.alpha})`;
        ctx.beginPath(); ctx.ellipse(f.pos.x, 3, 70 * f.scale * (0.5 + k * 0.5), 12 * f.scale, 0, 0, Math.PI * 2); ctx.fill();
      }
      // ตัวละคร: ตัวเสริมก่อน แล้วค่อยตัวหลัก (ตัวที่กำลังโจมตีอยู่หน้า)
      for (const f of this.extras) { f.drawTrails(ctx); f.draw(ctx); }
      const order = this.fighters.slice().sort((a, b) => (a.busy && a.action.mv.hit ? 1 : 0) - (b.busy && b.action.mv.hit ? 1 : 0));
      for (const f of order) f.drawTrails(ctx);
      for (const f of order) f.draw(ctx);
      this.fx.drawObjs(ctx, 'front');
      this.fx.drawParts(ctx, 'front');
      this.stage.drawFront(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.fx.drawScreen(ctx);
      // Impact frame (ภาพขาวดำกลับสีแบบอนิเมะ 1-3 เฟรม)
      if (this.fx.impact > 0 && buffer) {
        const b = buffer.getContext('2d');
        b.setTransform(1, 0, 0, 1, 0, 0); b.filter = 'none';
        b.drawImage(ctx.canvas, 0, 0);
        ctx.save();
        if (this.fx.impactStyle === 'invert' || this.fx.impact % 2 === 0) ctx.filter = 'grayscale(1) contrast(5) invert(1)';
        else ctx.filter = 'grayscale(1) contrast(6) brightness(0.9)';
        ctx.drawImage(buffer, 0, 0);
        ctx.filter = 'none';
        if (this.fx.impactStyle === 'red' && this.fx.impact % 2 === 1) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff2a2a'; ctx.fillRect(0, 0, W, H); }
        ctx.restore();
      }
      if (this.opts.hud) this.hud.draw(ctx);
    }
  }

  SB.Battle = Battle;
})(window.SB);
