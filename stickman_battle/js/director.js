/* =========================================================================
 * director.js : "ผู้กำกับคิวบู๊" อัตโนมัติ
 *   วางลำดับการต่อสู้ให้พอดีกับความยาวคลิปที่เลือก:
 *     1. เปิดเรื่อง (การ์ด VS + ปล่อยออร่า + ปะทะหมัดกลางจอ = hook 3 วินาทีแรก)
 *     2. ช่วงต่อสู้: สลับฉากต่อสู้ทั่วไป กับท่าพิเศษของตัวละคร ไล่ระดับความแรง 1 → 2 → 3
 *     3. ท่าไม้ตายปะทะกัน (ชาร์จแบบหนัง → ยิงเข้าหากัน → ดันกัน → ฝ่ายชนะทะลวง)
 *     4. ปิดเรื่อง (ผู้ชนะยืน ฝุ่นจาง)
 *
 * เพิ่มฉากต่อสู้ทั่วไปใหม่: เพิ่มฟังก์ชันใน SB.Beats แล้วใส่ชื่อในแผน (plan)
 * ========================================================================= */
(function (SB) {
  'use strict';
  const FINALE_LEN = 16.5;   // วินาทีที่กันไว้ให้ท่าไม้ตาย + ฉากจบ
  const INTRO_LEN = 2.6;

  // ---------------- ฉากต่อสู้ทั่วไป (ใช้ได้กับทุกตัวละคร) ----------------
  const Beats = SB.Beats = {
    // รัวหมัดใส่กัน: ต่อย-บล็อกสลับกันเร็วมาก หมัดชนหมัด แล้วฝ่ายหนึ่งทะลวงอัปเปอร์คัต
    flurry: { est: 6.2, *run(B, A, D) {
      yield* B.closeIn(A, D, 140);
      B.cam.setShot({ track: [A, D], zoom: 1.65, rate: 6 });
      const seq = ['jab', 'cross', 'hook', 'jab', 'cross', 'jab', 'hook', 'cross', 'jab'];
      for (let i = 0; i < seq.length; i++) {
        const [a, d] = i % 2 ? [D, A] : [A, D];
        if (B.dist(a, d) > 190) yield* B.closeIn(a, d, 145);
        if (i % 3 === 2) { yield* Beats.miniClash(B, a, d); continue; }
        yield* B.attack(a, d, seq[i], SB.rng.chance(0.75) ? 'block' : 'dodge', { speed: 1.9, cancel: 0.16, stop: 0.025 });
      }
      B.speedLines(0.5, A.J.chest, A.def.color);
      yield* B.attack(A, D, 'upper', 'launch', { lift: 1450, push: 130, impact: 2 });
      B.cam.release(4);
      yield* Beats.airFollow(B, A, D);
    } },
    // (ตัวช่วย) หมัดชนหมัดเล็ก ๆ ระหว่างรัว
    *miniClash(B, a, d) {
      a.faceTo(d); d.faceTo(a);
      a.play('cross', { speed: 1.8 }); d.play('cross', { speed: 1.8 });
      yield 0.08;
      const pa = a.J.handB, pd = d.J.handB, x = (pa[0] + pd[0]) / 2, y = (pa[1] + pd[1]) / 2;
      B.fx.hitSpark(x, y, 1, a.def.color, 'medium'); B.fx.hitSpark(x, y, -1, d.def.color, 'medium');
      B.fx.ring(x, y, 160, '#ffffff', 0.2, 10);
      B.sfx.play('punch', { power: 1.2 }); B.sfx.play('block', { power: 0.8 });
      B.cam.shake(0.3); B.cam.punch(0.04); B.hitStop(0.05);
      a.vel.x = -a.facing * 260; d.vel.x = -d.facing * 260;
      yield 0.12;
    },

    // สวนกันไปมา: ต่างฝ่ายบุก-หลบ-สวน หลายรอบ
    trade: { est: 4.1, *run(B, A, D) {
      let a = A, d = D;
      for (let r = 0; r < 4; r++) {
        if (B.dist(a, d) > 175) yield* B.closeIn(a, d, 150);
        const c = SB.rng.pick(a.def.combos || SB.DEFAULT_COMBOS);
        yield* B.combo(a, d, [c[0], c[1]], [SB.rng.pick(['block', 'dodge']), r === 3 ? 'hit' : SB.rng.pick(['block', 'dodge', 'hit'])], { speed: 1.35 });
        [a, d] = [d, a];
      }
      const c = SB.rng.pick(a.def.combos || SB.DEFAULT_COMBOS);
      yield* B.attack(a, d, c[2], 'knockback', { push: 1500, lift: 450, impact: 1 });
    } },

    // ไล่ตามกลางอากาศ: เตะกระเด็นแล้วพุ่งไปดักหน้า เตะกลับไปมา
    chase: { est: 4.8, *run(B, A, D) {
      yield* B.closeIn(A, D, 150);
      yield* B.combo(A, D, ['jab', 'cross'], ['hit', 'hit'], { speed: 1.4 });
      yield* B.attack(A, D, SB.rng.pick(['roundhouse', 'highKick']), 'knockback', { push: 1500, lift: 750, impact: 1 });
      A.ghost = true; A.float = true;
      for (let k = 0; k < 2; k++) {
        yield 0.16;
        const dir = SB.sign(D.vel.x || 1);
        const tx = SB.clamp(D.pos.x + dir * 190, -B.stage.half + 40, B.stage.half - 40);
        yield* Beats.zip(B, A, tx, Math.max(60, D.pos.y + 20), 0.1);
        A.faceTo(D);
        D.gScale = 0.35;
        yield* B.attack(A, D, k ? 'airSpin' : 'airKick', 'knockback', { push: 1400, lift: 500, stop: 0.08 });
        D.state = 'fly';
      }
      yield 0.12;
      yield* Beats.zip(B, A, D.pos.x - SB.sign(D.vel.x || 1) * 110, D.pos.y + 90, 0.1);
      A.faceTo(D);
      D.gScale = 1;
      yield* B.attack(A, D, 'airSmash', 'slam', { impact: 2, lift: 2600, stop: 0.12 });
      A.float = false;
      yield () => A.grounded;
      A.ghost = false;
    } },
    // (ตัวช่วย) พุ่งไปจุดหมายเร็วมาก (เหลือภาพติดตา)
    *zip(B, A, x, y, dur) {
      const x0 = A.pos.x, y0 = A.pos.y;
      A.afterT = 0.4; A.play('airIdle', { blend: 0.04 });
      A.faceTo({ pos: { x } });
      B.sfx.play('whoosh', { power: 1.3 });
      let t = 0;
      while (t < dur) { t += B.dt; const k = SB.ease.outCubic(Math.min(1, t / dur)); A.pos.x = SB.lerp(x0, x, k); A.pos.y = SB.lerp(y0, y, k); A.vel.x = 0; A.vel.y = 0; A.grounded = A.pos.y <= 0.5; yield; }
    },

    // แลกหมัด: A บุก D ตั้งรับ แล้ว D สวนกลับ
    exchange: { est: 3.3, *run(B, A, D) {
      yield* B.closeIn(A, D, 150);
      const combo = SB.rng.pick(A.def.combos || SB.DEFAULT_COMBOS);
      const rx = [SB.rng.pick(['block', 'dodge']), SB.rng.pick(['block', 'hit']), 'hit'];
      yield* B.combo(A, D, combo, rx);
      yield 0.08;
      const c2 = SB.rng.pick(D.def.combos || SB.DEFAULT_COMBOS);
      yield* B.combo(D, A, [c2[0], c2[2]], ['block', SB.rng.pick(['hit', 'knockback'])], { push: 1300 });
    } },

    // สวนกลับ + ไล่ต่อยกลางอากาศ + ทุบลงพื้น
    counter: { est: 5.2, *run(B, A, D) {
      yield* B.closeIn(A, D, 165);
      yield* B.attack(A, D, SB.rng.pick(['roundhouse', 'highKick', 'spinKick']), 'dodge', { dodge: 'duck' });
      yield* B.attack(D, A, 'upper', 'launch', { lift: 1350, push: 140, impact: 1 });
      yield* Beats.airFollow(B, D, A);
    } },
    // (ตัวช่วย) กระโดดตามไปคอมโบกลางอากาศ
    *airFollow(B, P, T) {
      P.play('jumpCrouch'); yield 0.1;
      P.play('jump'); P.launch(SB.sign(T.pos.x - P.pos.x) * 260, 1700); P.ghost = true;
      B.sfx.play('whoosh');
      yield () => P.vel.y < 300 || P.pos.y > T.pos.y;
      P.gScale = 0.12; T.gScale = 0.12; P.vel.y = 120; T.vel.y = Math.max(T.vel.y, 60);
      for (const [m, r] of [['airPunch', 'air'], ['airCross', 'air'], ['airKick', 'air']]) {
        yield* Beats.airChase(B, P, T, 120);
        yield* B.attack(P, T, m, r, { push: 160, lift: 60 });
      }
      yield* Beats.airChase(B, P, T, 110);
      yield* B.attack(P, T, 'airSmash', 'slam', { impact: 2, lift: 2600, stop: 0.12 });
      P.gScale = 1; T.gScale = 1;
      yield () => P.grounded;
      P.ghost = false;
    },
    // (ตัวช่วย) พุ่งตามเป้าหมายกลางอากาศ
    *airChase(B, P, T, gap) {
      let g = 0;
      while (Math.abs(P.pos.x - T.pos.x) > gap + 10 && g++ < 30) {
        P.faceTo(T);
        P.vel.x = SB.sign(T.pos.x - P.pos.x) * 1900;
        P.vel.y = (T.pos.y - P.pos.y) * 6;
        P.afterT = 0.2;
        yield;
      }
      P.vel.x *= 0.2;
    },

    // สู้กลางอากาศ: กระโดดปะทะหมัดกลางฟ้า
    air: { est: 5.1, *run(B, A, D) {
      if (B.dist(A, D) < 500) {
        const mid = (A.pos.x + D.pos.x) / 2, s = SB.sign(A.pos.x - D.pos.x);
        B.run(B.dashTo(A, mid + s * 320, 1800));
        yield* B.dashTo(D, mid - s * 320, 1800);
        yield 0.15;
      }
      A.faceTo(D); D.faceTo(A);
      A.play('jumpCrouch'); D.play('jumpCrouch');
      yield 0.12;
      for (const f of [A, D]) { f.play('jump'); f.launch(f.facing * 520, 1800); f.gScale = 0.55; f.ghost = true; }
      B.sfx.play('whooshBig');
      B.fx.dust(A.pos.x, 0, 6, 200, 0); B.fx.dust(D.pos.x, 0, 6, 200, 0);
      yield () => B.dist(A, D) < 190 || A.vel.y < -200;
      // ปะทะหมัดกลางอากาศ
      for (const f of [A, D]) { f.vel.y = 120; f.gScale = 0.1; }
      A.play('airPunch'); D.play('airPunch');
      yield 0.12;
      yield* Beats.clashFx(B, A, D, 0.9);
      A.vel.x = -A.facing * 700; D.vel.x = -D.facing * 700;
      A.play('backflip'); D.play('backflip');
      yield 0.45;
      // ไล่ต่อยกลางฟ้า
      yield* Beats.airChase(B, A, D, 130);
      yield* B.attack(A, D, 'airKick', 'block');
      D.vel.y = 100;
      yield* Beats.airChase(B, D, A, 130);
      yield* B.attack(D, A, 'airSpin', 'air', { push: 400, lift: 80 });
      yield* Beats.airChase(B, D, A, 120);
      yield* B.attack(D, A, 'airSmash', 'slam', { impact: 2, lift: 2600, stop: 0.12 });
      A.gScale = 1; D.gScale = 1;
      yield () => D.grounded;
      A.ghost = false; D.ghost = false;
    } },

    // อัดเข้ากำแพง
    wall: { est: 5.2, *run(B, A, D) {
      yield* B.closeIn(A, D, 150);
      yield* B.combo(A, D, ['jab', 'cross'], ['block', 'hit']);
      yield* B.attack(A, D, SB.rng.pick(['roundhouse', 'palm', 'spinKick']), 'knockback', { push: 2700, lift: 650, impact: 2, slow: 0.25 });
      yield () => D.state !== 'fly';
      const wallSide = SB.sign(D.pos.x);
      yield* B.dashTo(A, D.pos.x - wallSide * 200, 2400);
      yield 0.1;
      D.knockdownRecover();
      yield 0.35;
      yield* B.attack(A, D, 'knee', 'block');
      // หลบข้ามหัว แล้วสวน
      D.play('flip'); D.launch(-wallSide * 520, 1150); D.ghost = true;
      B.sfx.play('whoosh');
      yield () => D.grounded && D.vel.y <= 0 && D.pos.y <= 0.5;
      D.ghost = false;
      yield 0.05;
      yield* B.attack(D, A, SB.rng.pick(['highKick', 'roundhouse']), 'knockback', { push: 1500, lift: 420, impact: 1 });
    } },

    // พักหายใจ: แยกกัน ชาร์จออร่า แล้วพุ่งปะทะ
    standoff: { est: 3.6, *run(B, A, D) {
      const mid = SB.clamp((A.pos.x + D.pos.x) / 2, -B.stage.half + 420, B.stage.half - 420);
      const s = SB.sign(A.pos.x - D.pos.x) || 1;
      A.faceTo(D); D.faceTo(A);
      A.play('backflip'); A.launch(s * 420, 900);
      D.play('backflip'); D.launch(-s * 420, 900);
      yield () => A.grounded && D.grounded;
      yield 0.15;
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: [A, D], rate: 1.5, zoom: 0.95 });
      A.play('charge'); D.play('charge');
      A.aura = 1; D.aura = 1; A.tremble = 0.6; D.tremble = 0.6;
      B.sfx.play('charge', { dur: 1.3, f0: 60 });
      B.sfx.play('rumble', { dur: 1.4 });
      let t = 0;
      while (t < 1.3) {
        t += B.dt;
        if (SB.rng.chance(0.25)) B.fx.part({ kind: 'rock', layer: SB.rng.chance(0.5) ? 'back' : 'front', x: mid + SB.rng.range(-600, 600), y: 4, vx: 0, vy: SB.rng.range(40, 160), g: -40, max: 1.6, size: SB.rng.range(5, 14), rot: 0, vr: SB.rng.range(-2, 2), verts: [1, 0.7, 0.9, 0.8, 1], color: '#3b3430' });
        if (SB.rng.chance(0.06)) { const f = SB.rng.pick([A, D]); B.fx.lightning(f.pos.x + SB.rng.range(-80, 80), 0, f.J.chest[0], f.J.chest[1] + 40, f.def.aura || f.def.color, 0.15, 3); }
        B.cam.shake(0.02);
        yield;
      }
      A.tremble = 0; D.tremble = 0;
      B.fx.barsTarget = 0;
      B.cam.release();
      yield* Beats.fistClash(B, A, D);
      A.aura = 0; D.aura = 0;
    } },

    // พุ่งเข้าหากันแล้วหมัดชนหมัด
    *fistClash(B, A, D) {
      A.faceTo(D); D.faceTo(A);
      const mid = (A.pos.x + D.pos.x) / 2;
      const h = B.run(B.dashTo(A, mid - A.facing * 105, 2300));
      yield* B.dashTo(D, mid - D.facing * 105, 2300);
      yield h;
      A.play('cross'); D.play('cross');
      yield 0.15;
      yield* Beats.clashFx(B, A, D, 1.2);
      A.vel.x = -A.facing * 950; D.vel.x = -D.facing * 950;
      A.play('dashStop'); D.play('dashStop');
      B.fx.dust(A.pos.x, 0, 6, 200, -A.facing); B.fx.dust(D.pos.x, 0, 6, 200, -D.facing);
      yield 0.5;
    },
    // เอฟเฟกต์ตอนพลังสองฝ่ายชนกัน
    *clashFx(B, A, D, power) {
      const pa = A.point(A.action.mv.limb || 'handF'), pd = D.point(D.action.mv.limb || 'handF');
      const x = (pa[0] + pd[0]) / 2, y = (pa[1] + pd[1]) / 2;
      B.fx.shockwave(x, y, 260 * power, A.def.color, 0.5);
      B.fx.ring(x, y, 360 * power, D.def.color, 0.6, 18);
      B.fx.hitSpark(x, y, 1, A.def.color, 'heavy'); B.fx.hitSpark(x, y, -1, D.def.color, 'heavy');
      for (let i = 0; i < 4; i++) B.fx.lightning(x, y, x + SB.rng.range(-350, 350), y + SB.rng.range(-300, 300), i % 2 ? A.def.color : D.def.color, 0.3, 4);
      B.flash('#ffffff', 0.7); B.impactFrame(2);
      B.sfx.play('heavy', { power: 1.4 }); B.sfx.play('lightning', { power: 0.6 });
      B.cam.shake(0.8 * power); B.cam.punch(0.1);
      B.hitStop(0.16);
      if (y < 160) { B.stage.addCrater(x, 90 * power, '#ffffff'); B.fx.debris(x, 0, 12, 1.1); B.fx.dust(x, 0, 12, 500, 0); }
      yield 0.02;
    },
  };

  // ---------------- ผู้กำกับหลัก ----------------
  const Dir = SB.Director = {
    *main(B) {
      yield* Dir.intro(B);
      const plan = Dir.plan(B);
      let i = 0;
      while (i < plan.length) {
        const left = B.opts.duration - FINALE_LEN - B.realTime;
        const item = plan[i++];
        if (left < 2) break;
        if (item.est > left + 1.5) continue;
        const t0 = B.realTime;
        yield* Dir.runItem(B, item);
        yield* Dir.reset(B);
        if (B.opts.debug) console.log(`[beat] ${item.label} est=${item.est} real=${(B.realTime - t0).toFixed(2)} t=${B.realTime.toFixed(2)}`);
      }
      // เวลาเหลือ: เติมด้วยฉากต่อสู้ทั่วไปที่ยาวพอดี
      let guard = 0, last = '';
      while (guard++ < 20) {
        const left = B.opts.duration - FINALE_LEN - B.realTime;
        const opts = ['flurry', 'trade', 'chase', 'exchange', 'counter', 'air', 'wall'].filter((n) => n !== last && Beats[n].est + 0.6 < left);
        if (!opts.length) break;
        last = SB.rng.pick(opts);
        const A = SB.rng.pick([B.L, B.R]);
        const t0 = B.realTime;
        yield* Beats[last].run(B, A, B.foe(A));
        yield* Dir.reset(B);
        if (B.opts.debug) console.log(`[fill] ${last} real=${(B.realTime - t0).toFixed(2)} t=${B.realTime.toFixed(2)}`);
      }
      const pad = B.opts.duration - FINALE_LEN - B.realTime;
      if (pad > 0) { B.L.play('idle'); B.R.play('idle'); yield pad * Math.max(0.2, B.timeScale); }
      if (B.opts.debug) console.log(`[finale] start t=${B.realTime.toFixed(2)}`);
      yield* Dir.finale(B);
      if (B.opts.debug) console.log(`[outro] start t=${B.realTime.toFixed(2)}`);
      yield* Dir.outro(B);
    },

    // สร้างแผนการต่อสู้ (ไล่ความแรง) แล้วตัดให้พอดีเวลา
    plan(B) {
      const W = B.winner, Lo = B.loser;
      const sp = (f, tier) => (f.def.specials || []).filter((s) => s.tier === tier);
      const S = (f, tier, idx) => { const l = sp(f, tier); return l[idx] ? { kind: 'special', f, s: l[idx], est: l[idx].est, label: `${f.def.short}:${l[idx].id}`, prio: tier + 1 } : null; };
      const G = (name, A) => ({ kind: 'beat', name, A, est: Beats[name].est, label: `${name}(${A.def.short})`, prio: 0 });
      const budget = B.opts.duration - FINALE_LEN - INTRO_LEN - 1.8;
      const cost = (p) => p.est + 0.4;
      // 1) ท่าพลังทั้งหมด เรียงจากเบาไปแรง สลับฝ่าย
      let specials = [S(Lo, 1, 0), S(W, 1, 0), S(Lo, 1, 1), S(W, 1, 1), S(Lo, 2, 0), S(W, 2, 0), S(Lo, 2, 1), S(W, 2, 1), S(Lo, 3, 0), S(W, 3, 0)].filter(Boolean);
      const sum = (l) => l.reduce((x, p) => x + cost(p), 0);
      // คลิปสั้น: ตัดท่าระดับต่ำออกจนพอดี (เหลือเวลาให้บู๊มือเปล่าอย่างน้อยสัก 2 ฉาก)
      const minFight = Math.min(10, budget * 0.3);
      for (const tier of [2, 3]) {
        while (sum(specials) > budget - minFight) { const i = specials.findIndex((p) => p.prio === tier); if (i < 0) break; specials.splice(i, 1); }
      }
      // 2) เวลาที่เหลือ = ฉากบู๊มือเปล่า กระจายแทรกระหว่างท่าพลังเท่า ๆ กัน
      const pool = ['flurry', 'trade', 'chase', 'counter', 'air', 'exchange', 'wall', 'flurry', 'trade', 'chase'];
      let left = budget - sum(specials);
      const fights = [];
      let pi = 0;
      while (true) {
        const name = pool[pi % pool.length];
        const g = G(name, pi % 2 ? Lo : W);
        if (cost(g) > left) { if (pi > pool.length) break; pi++; continue; }
        fights.push(g); left -= cost(g); pi++;
      }
      const plan = [];
      let fi = 0;
      if (fights.length) plan.push(fights[fi++]);          // เปิดด้วยบู๊มือเปล่าเสมอ
      const rest = fights.length - fi, gaps = specials.length;
      for (let k = 0; k < gaps; k++) {
        if (k < specials.length) plan.push(specials[k]);
        const want = Math.round(((k + 1) * rest) / gaps) - Math.round((k * rest) / gaps);
        for (let j = 0; j < want && fi < fights.length; j++) plan.push(fights[fi++]);
      }
      const total = () => sum(plan);
      if (B.opts.debug) console.log('[plan]', plan.map((p) => p.label).join(' > '), 'total', total().toFixed(1), 'budget', budget.toFixed(1));
      return plan;
    },

    *runItem(B, item) {
      if (item.kind === 'beat') yield* Beats[item.name].run(B, item.A, B.foe(item.A));
      else yield* item.s.run(B, item.f, B.foe(item.f));
    },

    // คืนสภาพให้พร้อมฉากถัดไป
    *reset(B) {
      for (const f of B.fighters) { f.float = false; f.gScale = 1; f.frozen = Math.min(f.frozen, 0.1); }
      let g = 0;
      yield () => B.fighters.every((f) => f.state !== 'fly') || g++ > 150;
      for (const f of B.fighters) if (f.state === 'lie') { yield 0.25; f.knockdownRecover(f.hp < 40 && SB.rng.chance(0.4)); }
      g = 0;
      yield () => B.fighters.every((f) => !f.busy && f.grounded) || g++ > 120;
      for (const f of B.fighters) {
        Object.assign(f, { ghost: false, hidden: false, alpha: 1, sink: 0, lockFacing: false, aura: 0, tremble: 0, glow: 0, running: false, weaponGlow: 0 });
        f.mods.infForce = false;
        if (f.pos.y > 1) f.grounded = false;
        // ท่าค้าง (ท่ารวมพลัง/ชี้/ยกมือ) ที่ยังวนอยู่ -> กลับท่ายืนปกติ ไม่ให้ค้างไปฉากถัดไป
        if (f.state === 'normal' && f.action && f.action.mv.loop && !['idle', 'walk', 'run'].includes(f.action.name)) f.play('idle', { blend: 0.2 });
      }
      B.fx.barsTarget = 0;
      B.cam.release();
      for (const s of B.extras) SB.JinWoo ? SB.JinWoo.dissolve(B, s) : (s.dead = true);
      yield 0.12;
    },

    // ---------------- เปิดเรื่อง ----------------
    *intro(B) {
      const L = B.L, R = B.R;
      L.pos.x = -430; R.pos.x = 430; L.facing = 1; R.facing = -1;
      B.cam.setShot({ track: [L, R], zoom: 0.85, rate: 1.5 });
      B.cam.snap();
      B.phase = 'intro';
      if (B.opts.titles) SB.vsCard(B, 1.5);
      B.sfx.play('power', { power: 0.8 });
      B.flash('#ffffff', 0.5);
      L.aura = 0.8; R.aura = 0.8;
      L.play('charge'); R.play('charge');
      B.fx.dust(L.pos.x, 0, 8, 300, 0); B.fx.dust(R.pos.x, 0, 8, 300, 0);
      B.cam.shake(0.3);
      yield 0.9;
      B.cam.release(3);
      L.aura = 0.3; R.aura = 0.3;
      yield* Beats.fistClash(B, L, R);
      L.aura = 0; R.aura = 0;
      B.phase = 'fight';
      // ปรับ Infinity ให้สมดุลตามผลแพ้ชนะ
      for (const f of B.fighters) if (f.def.id === 'gojo') f.mods.infChance = f === B.winner ? 0.4 : 0.22;
    },

    // ---------------- ท่าไม้ตายปะทะ ----------------
    *finale(B) {
      const W = B.winner, Lo = B.loser, L = B.L, R = B.R;
      B.phase = 'finale';
      B.cam.release(2);
      // แยกไปคนละฝั่ง
      const xs = { L: -560, R: 560 };
      for (const f of [L, R]) { f.faceTo(B.foe(f)); }
      const h1 = B.run(B.dashTo(L, xs.L, 2000));
      yield* B.dashTo(R, xs.R, 2000);
      yield h1;
      L.facing = 1; R.facing = -1;
      yield 0.2;
      B.fx.barsTarget = 1;
      B.sfx.play('rumble', { dur: 2 });
      // ฝ่ายแพ้ชาร์จก่อน แล้วฝ่ายชนะชาร์จ (ตัดสลับแบบหนัง)
      yield* Lo.def.ultimate.charge(B, Lo, W);
      yield* W.def.ultimate.charge(B, W, Lo);
      B.cam.setShot({ x: 0, track: [L, R], zoom: 0.62, rate: 2.5 });
      yield 0.35;
      // ยิง!
      const fL = Lo.def.ultimate.launch(B, Lo, W);
      const fW = W.def.ultimate.launch(B, W, Lo);
      B.flash('#ffffff', 0.6);
      B.cam.shake(0.6);
      let g = 0;
      while ((fW.front - fL.front) * fW.dir < 0 && g++ < 300) {
        fW.setFront(fW.front + fW.dir * 1500 * B.dt);
        fL.setFront(fL.front + fL.dir * 1500 * B.dt);
        fW.tick(B.dt); fL.tick(B.dt);
        yield;
      }
      // ปะทะ! ดันกัน
      const cx = (fW.front + fL.front) / 2;
      B.flash('#ffffff', 1); B.impactFrame(3); B.hitStop(0.2);
      B.sfx.play('explosion', { power: 1.3 }); B.sfx.play('lightning', { power: 1 });
      B.sfx.play('rumble', { dur: 3, power: 1.2 });
      B.cam.setShot({ x: cx, track: [L, R], zoom: 0.85, rate: 3, offsetY: 120 });
      B.slowmo(0.5, 0.6);
      const clash = B.fx.add({ layer: 'front', x: cx, y: 160, light: (o) => ({ x: o.x, y: o.y, r: 700, color: '#ffffff', a: 0.6 }), draw(ctx, B2, o) {
        SB.drawGlow(ctx, o.x, -o.y, 520 + Math.sin(B2.time * 30) * 40, fW.color, 0.6);
        SB.drawGlow(ctx, o.x, -o.y, 380, fL.color, 0.6);
        SB.drawGlow(ctx, o.x, -o.y, 200, '#ffffff', 0.9);
      } });
      B.stage.addCrater(cx, 160, '#ffffff');
      let t = 0;
      const dur = 2.6;
      let nextBolt = 0;
      while (t < dur) {
        t += B.dt;
        const push = t > dur * 0.6 ? SB.ease.inQuad((t - dur * 0.6) / (dur * 0.4)) * 150 : 0;
        const x = cx + Math.sin(t * 4) * 35 + SB.noise(t * 6) * 20 + fW.dir * push;
        clash.x = x;
        fW.setFront(x); fL.setFront(x);
        fW.tick(B.dt); fL.tick(B.dt);
        B.cam.shake(0.08);
        if (t > nextBolt) {
          nextBolt = t + 0.12;
          B.fx.lightning(x, 160, x + SB.rng.range(-600, 600), SB.rng.range(0, 700), SB.rng.pick([fW.color, fL.color, '#ffffff']), 0.18, 5);
          B.fx.debris(x + SB.rng.range(-300, 300), 0, 2, 1.1);
          if (SB.rng.chance(0.4)) B.sfx.play('lightning', { power: 0.5 });
          B.fx.embers(x, 160, 4, SB.rng.pick([fW.color, fL.color]));
        }
        if (SB.rng.chance(0.08)) B.fx.ring(x, 160, 500, SB.rng.pick([fW.color, fL.color]), 0.4, 14);
        yield;
      }
      clash.dead = true;
      // ฝ่ายชนะทะลวง
      fL.lose();
      B.flash('#ffffff', 1); B.impactFrame(3, 'red'); B.hitStop(0.18);
      B.sfx.play('explosion', { power: 1.6 }); B.sfx.play('boom', { power: 1.3 });
      B.cam.shake(1);
      B.fx.explosion(clash.x, 160, 200, fW.color, '#ffffff');
      Lo.ghost = true;
      g = 0;
      while (Math.abs(fW.front - Lo.J.chest[0]) > 60 && (Lo.J.chest[0] - fW.front) * fW.dir > 0 && g++ < 200) {
        fW.setFront(fW.front + fW.dir * 2400 * B.dt);
        fW.tick(B.dt);
        yield;
      }
      Lo.lastHitColor = fW.color;
      B.fx.explosion(Lo.J.chest[0], Lo.J.chest[1], 260, fW.color, '#ffffff');
      B.stage.addCrater(Lo.pos.x, 180, fW.color);
      B.resolveHit({ facing: fW.dir, pos: { x: Lo.pos.x - fW.dir * 100 }, point: () => Lo.J.chest, def: W.def, action: null }, Lo, { power: 'heavy', limb: 'chest', sfx: 'punch' }, 'knockback', { pierce: true, final: true, dmg: 99, push: 2400, lift: 900, impact: 3, stop: 0.2 });
      B.slowmo(0.25, 1.0);
      B.speedLines(0.8, Lo.J.chest, fW.color);
      yield 0.25;
      fW.end();
      Lo.ghost = false;
      if (W.ultObj) { W.ultObj.kill(); W.ultObj = null; }
      g = 0;
      yield () => Lo.state === 'lie' || g++ > 200;
    },

    // ---------------- ฉากจบ ----------------
    *outro(B) {
      const W = B.winner, Lo = B.loser;
      B.phase = 'outro';
      W.lockFacing = false; W.aura = 0.4; W.glow = 0; W.forceAfter = false;
      W.faceTo(Lo);
      W.play('victory', { blend: 0.4 });
      W.mods.eyesOpen = W.mods.eyesOpen && W.def.id === 'gojo';
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: W, zoom: 1.45, rate: 1.2, offsetY: 60 });
      B.hud.hideBars = false;
      let bannered = false;
      while (true) {
        const left = B.opts.duration - B.realTime;
        if (B.opts.titles && !bannered && left < 3.2) { bannered = true; B.hud.showBanner(W.def.short, W.def.color, 'WINS'); B.sfx.play('boom', { power: 0.7 }); }
        if (SB.rng.chance(0.08)) B.fx.smoke(SB.rng.range(-700, 700), 0, 1, '#2a2228', 0.5);
        W.aura = Math.max(0, W.aura - B.dt * 0.1);
        yield;
      }
    },
  };
})(window.SB);
