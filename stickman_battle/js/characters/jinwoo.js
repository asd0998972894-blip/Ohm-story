/* =========================================================================
 * ตัวละคร: SUNG JIN-WOO (stickman ตัวดำ เส้นขอบม่วง ตาเรืองม่วง เสื้อโค้ทยาว กริชคู่)
 * พลัง:
 *   Dagger Combat       ฟันกริชคู่รวดเร็ว (Dagger Rush ฟันไขว้ทีเดียวหลายแผล)
 *   Shadow Step         จมลงเงา แล้วโผล่ข้างหลังศัตรู
 *   ARISE / Shadow Army ปลุกทหารเงาขึ้นจากพื้น (Shadow Extraction)
 *   Ruler's Authority   พลังจิตยกศัตรูขึ้นแล้วทุ่มลงพื้น ขว้างหิน
 *   Dragon's Fear       คำรามคลื่นความกลัว (ทำลายอาณาเขตได้)
 *   Monarch's Army      (ท่าไม้ตาย) กองทัพเงา + มังกรเงา บุกถล่ม
 * ========================================================================= */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;
  const PUR = '#8b5cff', PUR2 = '#b48cff', DARK = '#0b0614';

  // ---------- ทหารเงา (ตัวประกอบ ไม่ได้อยู่ในรายชื่อให้เลือก) ----------
  const soldier = {
    id: 'shadowSoldier', hidden: true, name: 'SHADOW SOLDIER', short: '',
    color: '#6a3dff', aura: '#5a2dff', auraStyle: 'smoke', auraDark: '#07030d',
    body: '#030205', bodyBack: '#0c0814', scale: 0.88, stance: 'guard',
    build: { limbW: 20, torsoW: [30, 46] },
    weapon: { length: 64, width: 6, color: '#120a1e', edge: '#9a6bff', glow: '#6b3cff', hilt: '#1d1430' },
    drawHead(ctx, f, J, r) {
      const H = f.headFrame(), c = H.c, up = H.up, fw = H.fwd;
      const P = (u, v) => [c[0] + up[0] * u + fw[0] * v, -(c[1] + up[1] * u + fw[1] * v)];
      // หมวกเกราะมีครีบ
      const a = P(r * 0.95, -r * 0.6), b = P(r * 1.5, -r * 0.1), d = P(r * 0.9, r * 0.5);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
      ctx.fillStyle = '#05030a'; ctx.fill(); ctx.strokeStyle = f.def.color; ctx.lineWidth = 3; ctx.stroke();
      if (f.mods.plume) { // ขนนกแดงของผู้บัญชาการ
        const p0 = P(r * 1.2, -r * 0.3), p1 = P(r * 1.4 + Math.sin(f.B.time * 7) * 6, -r * 2.2), p2 = P(r * 0.6, -r * 1.8);
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.lineWidth = 12; ctx.strokeStyle = '#d0202a'; ctx.lineCap = 'round'; ctx.stroke();
      }
      const e = P(0.12 * r, r * 0.55);
      const g = f.eyeGlow;
      SB.drawGlow(ctx, e[0], e[1], 40 * g, '#a070ff', 0.9 * g);
      ctx.fillStyle = SB.rgba('#e9dcff', g); ctx.beginPath(); ctx.ellipse(e[0], e[1], 7, 3.5, 0, 0, TAU); ctx.fill();
    },
  };
  SB.registerCharacter(soldier);

  const def = {
    id: 'jinwoo',
    name: 'SUNG JIN-WOO',
    short: 'JIN-WOO',
    color: PUR,
    aura: '#7b4dff', auraStyle: 'smoke', auraDark: '#0b0416',
    hitColor: PUR2, trail: '#a07bff',
    body: '#040306', bodyBack: '#110d1b',
    scale: 1.0,
    build: { torsoW: [30, 46] },
    stance: 'daggerStance',
    runSpeed: 1450,
    victoryPose: 'stand',
    weapon: { length: 50, width: 7, color: '#1a1030', edge: '#d2b6ff', glow: PUR, hilt: '#2a2036' },
    coat: { segs: 6, len: 17, color: '#07060b' },
    combos: [
      ['slashA', 'slashB', 'kick'],
      ['stab', 'slashA', 'roundhouse'],
      ['xslash', 'knee', 'slashB'],
      ['slashA', 'slashB', 'spinKick'],
    ],
    moves: {
      slashA: { dur: 0.32, hit: 0.12, limb: 'weaponF', power: 'light', sfx: 'slash', trail: true,
        keys: [[0, 'daggerStance'], [0.07, 'slashWind', 'outQuad'], [0.12, 'slashDown', 'outExpo'], [0.32, 'daggerStance']], impulse: [[0.06, 300, 0]] },
      slashB: { dur: 0.36, hit: 0.14, limb: 'weaponF', power: 'medium', sfx: 'slash', trail: true,
        keys: [[0, 'daggerStance'], [0.08, 'slashBackWind', 'outQuad'], [0.14, 'slashUp', 'outExpo'], [0.36, 'daggerStance']], impulse: [[0.07, 320, 0]] },
      stab: { dur: 0.4, hit: 0.16, limb: 'weaponB', power: 'medium', sfx: 'slash', trail: true, after: true,
        keys: [[0, 'daggerStance'], [0.09, 'crossWind', 'outQuad'], [0.16, 'stab', 'outExpo'], [0.4, 'daggerStance']], impulse: [[0.08, 520, 0]] },
      xslash: { dur: 0.5, hit: 0.22, limb: 'weaponF', power: 'heavy', sfx: 'slash', trail: true, after: true,
        keys: [[0, 'daggerStance'], [0.13, 'crossSlashWind', 'outCubic'], [0.22, 'crossSlash', 'outExpo'], [0.5, 'daggerStance']], impulse: [[0.12, 420, 0]] },
      crouchSet: { loop: true, dur: 1, keys: [[0, { ...SB.POSES.crouchReady, sF: -30, eF: 40, sB: -50, eB: 40 }]], proc(f, t, p) { p.lean += SB.noise(t * 20) * 1.5; } },
      rushEnd: { dur: 0.9, keys: [[0, { ...SB.POSES.crossSlash, hF: 70, kF: 100, hB: -40, kB: 80 }], [0.7, { ...SB.POSES.crossSlash, hF: 70, kF: 100, hB: -40, kB: 80 }], [0.9, 'daggerStance']] },
      grip: { loop: true, dur: 1, keys: [[0, { ...SB.POSES.castForward, sF: 95, eF: 0, lean: 6 }]], proc(f, t, p) { p.sF += SB.noise(t * 25) * 3; p.lean += SB.noise(t * 20 + 2) * 1; } },
      gripSlam: { dur: 0.5, keys: [[0, { ...SB.POSES.castUp }], [0.12, { ...SB.POSES.castUp, sF: 170 }, 'outQuad'], [0.24, { ...SB.POSES.slashDown, sF: 30, eF: 0 }, 'inExpo'], [0.5, { ...SB.POSES.slashDown, sF: 30, eF: 0 }]] },
      summonHold: { loop: true, dur: 1, keys: [[0, 'summon']], proc(f, t, p) { p.sF += Math.sin(t * 3) * 3; p.head += Math.sin(t * 2) * 2; } },
      dashThrust: { loop: true, dur: 1, keys: [[0, { ...SB.POSES.stab, lean: 40, hF: 60, kF: 40, hB: -60, kB: 50 }]], proc(f, t, p) { p.hF += Math.sin(t * 30) * 8; p.hB -= Math.sin(t * 30) * 8; } },
    },

    drawHead(ctx, f, J, r) {
      const H = f.headFrame(), c = H.c, up = H.up, fw = H.fwd;
      const P = (u, v) => [c[0] + up[0] * u + fw[0] * v, -(c[1] + up[1] * u + fw[1] * v)];
      // ผมสั้นยุ่ง ปัดไปข้างหน้า
      const sp = [[-140, 12], [-110, 16], [-80, 18], [-50, 20], [-20, 22], [10, 22], [38, 20], [62, 18]];
      ctx.beginPath();
      for (let i = 0; i < sp.length; i++) {
        const a = (sp[i][0] * Math.PI) / 180, len = sp[i][1] * f.scale;
        const b0 = P(Math.cos(a - 0.22) * r * 0.95, Math.sin(a - 0.22) * r * 0.95);
        const tip = P(Math.cos(a) * (r + len) - 4, Math.sin(a) * (r + len) + 10);
        const b1 = P(Math.cos(a + 0.22) * r * 0.95, Math.sin(a + 0.22) * r * 0.95);
        if (i === 0) ctx.moveTo(b0[0], b0[1]); else ctx.lineTo(b0[0], b0[1]);
        ctx.lineTo(tip[0], tip[1]); ctx.lineTo(b1[0], b1[1]);
      }
      const z = P(0, 0); ctx.lineTo(z[0], z[1]); ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PUR; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#0a0812'; ctx.fill();
      // ตาเรืองแสง
      const e = P(0.02 * r, r * 0.6);
      const g = f.eyeGlow * (f.mods.monarch ? 1.6 : 1);
      SB.drawGlow(ctx, e[0], e[1], 55 * g, '#8f6bff', 0.95);
      ctx.fillStyle = '#f0e6ff'; ctx.beginPath(); ctx.ellipse(e[0], e[1], 8, 4, 0, 0, TAU); ctx.fill();
      if (f.mods.monarch) { // เปลวตาลากยาว
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(160,120,255,0.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - fw[0] * 40 - f.vel.x * 0.03, e[1] + 4 + Math.sin(f.B.time * 20) * 3); ctx.stroke();
        ctx.restore();
      }
    },

    // ฟันโดนแล้วเกิดรอยฟันโค้งสีม่วง
    onHit(B, A, D, P, power) {
      const mv = A.action && A.action.mv;
      if (mv && mv.sfx === 'slash') B.fx.slash(P[0], P[1], SB.rng.range(-0.8, 0.8), power === 'heavy' ? 120 : 85, PUR2, A.facing, 2.4, 0.22);
    },

    // ทำลาย Domain ด้วยการคำราม (ถูกเรียกจาก Domain ของฝ่ายตรงข้าม)
    *domainCounter(B, me, foe, room) {
      me.frozen = 0;
      me.mods.monarch = true;
      B.cam.setShot({ track: me, zoom: 1.9, rate: 4, offsetY: 60 });
      me.tremble = 1.5; me.play('charge');
      me.aura = 1; me.eyeGlow = 1.2;
      B.sfx.play('shadow', { dur: 0.8 });
      yield 0.6;
      me.tremble = 0;
      me.play('roar');
      B.sfx.play('roar', { dur: 1.2 });
      for (let i = 0; i < 4; i++) B.fx.ring(me.J.headC[0], me.J.headC[1], 500 + i * 200, i % 2 ? PUR : '#1a0730', 0.5 + i * 0.1, 30);
      B.flash(PUR, 0.6); B.impactFrame(3, 'red');
      B.cam.shake(1);
      room.closing = true;
      SB.shatter(B, PUR2);
      B.hideGround = false;
      foe.lastHitColor = PUR;
      B.resolveHit(me, foe, { power: 'heavy', limb: 'head', sfx: 'punch' }, 'knockback', { pierce: true, push: 1500, lift: 380, stop: 0.1 });
      yield 0.8;
      me.aura = 0.4;
    },
  };

  // ---------- ตัวช่วย: ปลุกทหารเงา ----------
  SB.JinWoo = {
    raise(B, owner, x, opts) {
      opts = opts || {};
      const s = new SB.Fighter(B, SB.characters.shadowSoldier, owner.side);
      s.pos.x = x; s.pos.y = 0;
      s.scale = opts.scale || SB.rng.range(0.82, 0.95);
      s.facing = owner.facing;
      s.sink = 230 * s.scale; s.eyeGlow = 0; s.aura = 0.25;
      s.noFocus = true;
      if (opts.plume) s.mods.plume = true;
      s.lockFacing = true;
      s.owner = owner;
      s.cloth = null;
      s.computeJoints();
      B.extras.push(s);
      const pool = SB.shadowPool(B, x, 90 * s.scale, PUR, opts.poolDur || 1.6);
      B.fx.smoke(x, 0, 6, '#140825', 1.6);
      B.run((function* () {
        yield opts.delay || 0;
        let t = 0;
        while (t < 0.7) { t += B.dt; s.sink = 230 * s.scale * (1 - SB.ease.outCubic(t / 0.7)); if (SB.rng.chance(0.3)) B.fx.smoke(x, 0, 1, '#140825', 1.2); yield; }
        s.sink = 0;
        yield 0.1;
        s.eyeGlow = 1;
        B.fx.part({ kind: 'dot', x: s.J.headC[0], y: s.J.headC[1], max: 0.3, size: 70, color: '#b08bff' });
        void pool;
      })());
      return s;
    },
    // ทหารสลายเป็นควัน
    dissolve(B, s) {
      if (s.dead) return;
      B.fx.smoke(s.J.center[0], s.J.center[1] - 40, 10, '#120722', 1.5);
      for (let i = 0; i < 8; i++) B.fx.part({ kind: 'dot', x: s.J.center[0] + SB.rng.range(-40, 40), y: s.J.center[1] + SB.rng.range(-60, 60), vx: SB.rng.range(-100, 100), vy: SB.rng.range(80, 300), max: 0.6, size: 20, color: PUR });
      s.dead = true;
    },
    // ทหารวิ่งเข้าใส่เป้าหมาย
    *charge(B, s, target, reach) {
      s.lockFacing = false; s.faceTo(target); s.lockFacing = true;
      s.play('run'); s.running = true;
      let g = 0;
      while (Math.abs(s.pos.x - target.pos.x) > (reach || 150) && g++ < 400 && !s.dead) { s.vel.x = s.facing * 950; yield; }
      s.running = false;
    },
  };

  // =====================================================================
  //   ท่าพิเศษ
  // =====================================================================
  def.specials = [
    // --- Dagger Rush: หายตัวฟันไขว้หลายแผล แล้วแผลค่อยระเบิดทีหลัง ---
    { id: 'daggerRush', tier: 1, est: 3.6, *run(B, me, foe) {
      if (B.dist(me, foe) < 350) yield* B.makeRoom(me, foe, 420, 1600);
      me.faceTo(foe);
      B.cam.setShot({ track: [me, foe], zoom: 1.5, rate: 4 });
      me.play('crouchSet', { blend: 0.1 });
      me.mods.monarch = true; me.weaponGlow = 0.8;
      B.sfx.play('charge', { dur: 0.4, f0: 140, vol: 0.5 });
      yield 0.45;
      const side = SB.sign(foe.pos.x - me.pos.x);
      me.hidden = true;
      B.sfx.play('teleport');
      const c = foe.J.chest;
      for (let i = 0; i < 5; i++) {
        const a = SB.rng.range(-0.9, 0.9) + (i % 2 ? Math.PI : 0);
        const L = 260;
        B.fx.slashLine(c[0] - Math.cos(a) * L, c[1] - Math.sin(a) * L, c[0] + Math.cos(a) * L, c[1] + Math.sin(a) * L, i % 2 ? '#ffffff' : PUR2, 0.5);
        B.sfx.play('slash', { power: 0.9 });
        yield 0.06;
      }
      me.hidden = false;
      me.pos.x = foe.pos.x + side * 170; me.facing = side; me.lockFacing = true;
      me.history.length = 0;
      me.play('rushEnd', { blend: 0.02 });
      B.speedLines(0.4, foe.J.chest, PUR2);
      B.slowmo(0.35, 0.5);
      yield 0.45;
      // แผลระเบิดภายหลัง
      for (let i = 0; i < 3; i++) {
        const p = [foe.J.chest[0] + SB.rng.range(-30, 30), foe.J.chest[1] + SB.rng.range(-40, 40)];
        B.fx.hitSpark(p[0], p[1], -side, PUR2, i === 2 ? 'heavy' : 'medium');
        B.fx.slash(p[0], p[1], SB.rng.range(-1, 1), 110, PUR2, 1, 2.6, 0.25);
        B.sfx.play('slashHit', { power: 1 });
        foe.flashT = 0.06; foe.play('hurt');
        foe.hp = Math.max(4, foe.hp - 2);
        B.cam.shake(0.3); B.hitStop(0.05);
        yield 0.12;
      }
      me.lockFacing = false;
      B.resolveHit({ facing: -side, pos: me.pos, point: () => foe.J.chest, def: def, action: null }, foe, { power: 'heavy', limb: 'chest', sfx: 'slash' }, 'knockback', { pierce: true, push: 1300, lift: 450, impact: 1 });
      me.weaponGlow = 0;
      yield 0.6;
      me.mods.monarch = false;
      B.cam.release();
    } },

    // --- Shadow Step: จมลงเงา โผล่ข้างหลัง อัปเปอร์คัต + คอมโบกลางอากาศ ---
    { id: 'shadowStep', tier: 1, est: 4.6, *run(B, me, foe) {
      me.faceTo(foe);
      const pool = SB.shadowPool(B, me.pos.x, 110, PUR, 2.2);
      B.sfx.play('shadow', { dur: 0.6 });
      me.play('crouchSet', { blend: 0.1 });
      let t = 0;
      while (t < 0.35) { t += B.dt; me.sink = 300 * SB.ease.inCubic(t / 0.35); yield; }
      me.hidden = true; me.ghost = true;
      // แอ่งเงาเลื่อนไปใต้หลังศัตรู
      const side = SB.sign(foe.pos.x - me.pos.x);
      const tx = foe.pos.x + side * 130;
      const x0 = pool.x;
      t = 0;
      while (t < 0.35) { t += B.dt; pool.x = SB.lerp(x0, tx, SB.ease.inOutQuad(Math.min(1, t / 0.35))); yield; }
      me.pos.x = tx; me.facing = -side; me.lockFacing = true;
      me.hidden = false;
      me.play('upper', { blend: 0.02 });
      B.sfx.play('whooshBig');
      t = 0;
      while (t < 0.12) { t += B.dt; me.sink = 300 * (1 - SB.ease.outCubic(t / 0.12)); yield; }
      me.sink = 0;
      me.lockFacing = false;
      B.resolveHit(me, foe, me.getMove('upper'), 'launch', { pierce: true, lift: 1500, push: 150 });
      B.fx.smoke(tx, 0, 8, '#120722', 1.5);
      yield 0.25;
      // กระโดดตาม
      me.ghost = true;
      me.play('jumpCrouch'); yield 0.1;
      me.play('jump'); me.launch(SB.sign(foe.pos.x - me.pos.x) * 200, 1650); me.gScale = 0.85;
      B.sfx.play('whoosh');
      yield () => me.vel.y < 250 || me.pos.y > foe.pos.y - 40;
      me.float = true; foe.float = true; foe.vel.y = 0; me.vel.x *= 0.2; me.vel.y = 0;
      yield* B.attack(me, foe, 'airCross', 'air', { pierce: true, push: 60, lift: 0 });
      yield* B.attack(me, foe, 'slashA', 'air', { pierce: true, push: 60, lift: 0 });
      foe.float = false;
      yield* B.attack(me, foe, 'airSmash', 'slam', { pierce: true, impact: 2, lift: 2500, stop: 0.12 });
      me.float = false; me.ghost = false; me.gScale = 1;
      yield () => me.grounded && foe.grounded;
      yield 0.5;
    } },

    // --- ARISE: ปลุกกองทัพเงา ---
    { id: 'arise', tier: 2, est: 4.8, *run(B, me, foe) {
      if (B.dist(me, foe) < 500) yield* B.makeRoom(me, foe, 600, 1800);
      me.faceTo(foe);
      const dir = me.facing;
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: me, zoom: 1.6, rate: 3, offsetX: dir * 120 });
      me.play('summonHold', { blend: 0.2 });
      me.aura = 1; me.eyeGlow = 1.3; me.mods.monarch = true;
      B.sfx.play('shadow', { dur: 1.6 }); B.sfx.play('rumble', { dur: 1.8 });
      B.cam.shake(0.2);
      const xs = [me.pos.x + dir * 140, me.pos.x + dir * 250, me.pos.x - dir * 120, me.pos.x + dir * 360];
      const army = xs.map((x, i) => SB.JinWoo.raise(B, me, x, { delay: i * 0.18, plume: i === 1, scale: i === 1 ? 1.0 : undefined }));
      foe.faceTo(me); foe.play('charge', { blend: 0.2 }); foe.aura = 0.6;   // อีกฝ่ายตั้งท่ารับ ไม่ยืนเฉย
      yield 1.1;
      foe.aura = 0; foe.play('idle', { blend: 0.2 });
      me.play('castForward', { blend: 0.15 });                            // สั่งทหารบุก
      B.cam.setShot({ track: [me, foe], rate: 2.5, zoom: 0.95 });
      B.fx.barsTarget = 0;
      me.aura = 0.5;
      // ทหารบุก
      if (foe.def.vsArmy) {
        yield* foe.def.vsArmy(B, foe, me, army);
      } else {
        for (let i = 0; i < army.length; i++) {
          const s = army[i];
          B.run(SB.JinWoo.charge(B, s, foe, 150));
          yield 0.35;
        }
        for (const s of army) {
          yield () => s.dead || Math.abs(s.pos.x - foe.pos.x) < 170;
          if (s.dead) continue;
          s.play('roundhouse');
          yield* B.attack(foe, s, SB.rng.pick(['highKick', 'roundhouse', 'cross']), 'knockback', { push: 1200, lift: 400 });
          B.run((function* () { yield 0.4; SB.JinWoo.dissolve(B, s); })());
        }
      }
      for (const s of army) if (!s.dead) { B.run((function* () { yield SB.rng.range(0.2, 0.6); SB.JinWoo.dissolve(B, s); })()); }
      me.aura = 0; me.mods.monarch = false;
      yield 0.6;
      B.cam.release();
    } },

    // --- Ruler's Authority: พลังจิตยก-ทุ่ม-ขว้างหิน ---
    { id: 'rulers', tier: 2, est: 5.6, *run(B, me, foe) {
      if (B.dist(me, foe) < 380) yield* B.makeRoom(me, foe, 460, 1700);
      me.faceTo(foe); me.lockFacing = true;
      me.play('grip', { blend: 0.12 });
      me.eyeGlow = 1.3;
      B.sfx.play('charge', { dur: 0.6, f0: 60, vol: 0.6 });
      B.cam.setShot({ track: [me, foe], rate: 3, zoom: 1.2 });
      // มือที่มองไม่เห็นจับศัตรู
      const grip = B.fx.add({ layer: 'front', dur: 2.3, draw(ctx, B2, o) {
        const c = foe.J.center, k = Math.min(1, o.t / 0.3) * (o.t > 2.0 ? 1 - (o.t - 2.0) / 0.3 : 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = SB.rgba(PUR, 0.5 * k); ctx.lineWidth = 6 - i * 1.5;
          ctx.beginPath(); ctx.ellipse(c[0], -c[1], 110 + i * 25 + Math.sin(B2.time * 10 + i) * 8, 170 + i * 25, 0, 0, TAU); ctx.stroke();
        }
        // นิ้วมือพลังจิต
        for (let i = 0; i < 4; i++) {
          const a = -1.2 + i * 0.5 + Math.sin(B2.time * 3) * 0.05;
          ctx.strokeStyle = SB.rgba(PUR2, 0.45 * k); ctx.lineWidth = 26; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(c[0] - me.facing * 150 * Math.cos(a), -c[1] - 150 * Math.sin(a)); ctx.lineTo(c[0] - me.facing * 70 * Math.cos(a), -c[1] - 70 * Math.sin(a)); ctx.stroke();
        }
        ctx.restore();
        SB.drawGlow(ctx, c[0], -c[1], 260, PUR, 0.3 * k);
      } });
      void grip;
      foe.state = 'fly'; foe.float = true; foe.play('flyHurt', { blend: 0.1 }); foe.tremble = 1;
      B.sfx.play('rumble', { dur: 1.2 });
      let t = 0; const y0 = foe.pos.y;
      while (t < 0.9) { t += B.dt; foe.pos.y = SB.lerp(y0, 420, SB.ease.inOutCubic(t / 0.9)); foe.vel.x = 0; B.cam.shake(0.03); yield; }
      me.play('gripSlam');
      yield 0.22;
      foe.float = false; foe.tremble = 0;
      foe.lastHitColor = PUR;
      B.resolveHit(me, foe, { power: 'heavy', limb: 'chest', sfx: 'punch' }, 'slam', { pierce: true, lift: 3000, push: 100, stop: 0.05 });
      yield () => foe.grounded;
      SB.groundSmash(B, foe.pos.x, 150, PUR);
      B.impactFrame(2);
      // ขว้างก้อนหิน
      me.play('grip', { blend: 0.15 });
      const rocks = [];
      for (let i = 0; i < 4; i++) {
        const rx = me.pos.x + SB.rng.range(-260, 120) * me.facing;
        const r = { x: rx, y: 0, ty: 260 + i * 70, size: SB.rng.range(30, 46), rot: SB.rng.range(0, 3) };
        rocks.push(r);
        B.fx.debris(rx, 0, 3, 0.6);
      }
      const rockObj = B.fx.add({ layer: 'front', dur: 3, draw(ctx) {
        for (const r of rocks) if (!r.gone) {
          ctx.save(); ctx.translate(r.x, -r.y); ctx.rotate(r.rot);
          SB.drawGlow(ctx, 0, 0, r.size * 2.2, PUR, 0.4);
          ctx.fillStyle = '#2c2430'; ctx.beginPath(); ctx.moveTo(-r.size, -r.size * 0.4); ctx.lineTo(-r.size * 0.3, -r.size); ctx.lineTo(r.size * 0.8, -r.size * 0.6); ctx.lineTo(r.size, r.size * 0.4); ctx.lineTo(-r.size * 0.2, r.size * 0.9); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = PUR2; ctx.lineWidth = 3; ctx.stroke();
          ctx.restore();
        }
      } });
      t = 0;
      while (t < 0.6) { t += B.dt; for (const r of rocks) { r.y = SB.damp(r.y, r.ty, 5, B.dt); r.rot += B.dt * 2; } yield; }
      if (foe.state === 'lie') foe.knockdownRecover(true);
      yield 0.25;
      for (const r of rocks) {
        const sx = r.x, sy = r.y;
        const tx = foe.J.chest[0], ty = foe.J.chest[1];
        B.sfx.play('whoosh', { power: 1.2 });
        let k = 0;
        while (k < 1) { k = Math.min(1, k + B.dt / 0.16); r.x = SB.lerp(sx, tx, k); r.y = SB.lerp(sy, ty, k); r.rot += B.dt * 10; yield; }
        r.gone = true;
        if (foe.def.onIncoming && !foe.mods.noInfinity && SB.rng.chance(0.5)) {
          SB.Gojo && SB.Gojo.infinityRipple ? SB.Gojo.infinityRipple(B, foe, [tx - me.facing * 60, ty]) : 0;
          B.fx.debris(tx - me.facing * 60, ty, 6, 0.5);
          B.sfx.play('crumble');
        } else {
          B.fx.explosion(tx, ty, 40, PUR, '#e6dbff');
          B.fx.debris(tx, ty, 8, 0.8);
          B.sfx.play('heavy'); B.sfx.play('crumble');
          foe.play('hurt'); foe.vel.x = me.facing * 260; foe.flashT = 0.06; foe.hp = Math.max(4, foe.hp - 2);
          B.cam.shake(0.3);
        }
        yield 0.12;
      }
      rockObj.dead = true;
      me.lockFacing = false; me.eyeGlow = 0.6;
      // ปิดท้าย: พุ่งเข้าไปฟันซ้ำ ไม่ยืนค้างท่าพลังจิต
      if (foe.state === 'normal') {
        yield* B.closeIn(me, foe, 160);
        yield* B.attack(me, foe, 'xslash', 'knockback', { push: 1400, lift: 450, impact: 1 });
      }
      yield 0.3;
      B.cam.release();
    } },

    // --- Dragon's Fear: คำรามคลื่นความกลัว แล้วบุกด้วยกริช ---
    { id: 'fear', tier: 3, est: 4.1, *run(B, me, foe) {
      if (B.dist(me, foe) < 350) yield* B.makeRoom(me, foe, 420, 1700);
      me.faceTo(foe);
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: me, zoom: 1.8, rate: 3, offsetY: 60 });
      me.play('charge'); me.tremble = 1.2; me.aura = 1;
      B.sfx.play('shadow', { dur: 0.9 });
      yield 0.8;
      me.tremble = 0;
      me.play('roar');
      me.mods.monarch = true; me.eyeGlow = 1.4;
      B.sfx.play('roar', { dur: 1.3 });
      B.cam.setShot({ track: [me, foe], rate: 3, zoom: 1.0 });
      for (let i = 0; i < 5; i++) { B.fx.ring(me.J.headC[0], me.J.headC[1], 450 + i * 220, i % 2 ? PUR : '#24093f', 0.55 + i * 0.12, 34); }
      B.fx.dust(me.pos.x, 0, 16, 700, 0, '#2a1a3a');
      B.fx.debris(me.pos.x, 0, 12, 1.2);
      B.cam.shake(0.9); B.flash(PUR, 0.4);
      // ศัตรูถูกคลื่นกดดัน
      foe.lastHitColor = PUR;
      foe.play('stagger'); foe.vel.x = me.facing * 700;
      B.fx.barsTarget = 0;
      yield 0.9;
      me.aura = 0.8; me.weaponGlow = 1;
      yield* B.combo(me, foe, ['xslash', 'slashA', 'stab'], ['block', 'hit', 'knockback'], { pierce: true });
      me.aura = 0; me.weaponGlow = 0; me.mods.monarch = false;
      yield 0.5;
      B.cam.release();
    } },
  ];

  // =====================================================================
  //   ท่าไม้ตาย: SHADOW MONARCH - กองทัพเงา + มังกรเงา
  // =====================================================================
  def.ultimate = {
    name: "MONARCH'S ARMY",
    color: PUR,
    *charge(B, me, foe) {
      me.faceTo(foe); me.lockFacing = true;
      const dir = me.facing;
      me.play('charge'); me.tremble = 1;
      B.cam.setShot({ track: me, zoom: 2.4, rate: 3, offsetY: 150 });
      me.mods.monarch = true; me.eyeGlow = 1.6;
      B.sfx.play('shadow', { dur: 1.2 });
      yield 0.6;
      // อาณาเขตของราชันเงา: เงาแผ่ไปทั่วพื้น
      const dom = B.fx.add({ layer: 'ground', w: 0, update(dt, B2, s) { s.w = SB.damp(s.w, 1500, 1.5, dt); }, draw(ctx, B2, s) {
        ctx.save(); ctx.translate(me.pos.x - dir * 300, 2);
        ctx.fillStyle = 'rgba(5,1,12,0.92)'; ctx.beginPath(); ctx.ellipse(0, 0, s.w, 26, 0, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 18; i++) { const x = (SB.hash(i) * 2 - 1) * s.w; ctx.strokeStyle = SB.rgba(PUR, 0.4 + 0.3 * Math.sin(B2.time * 3 + i)); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30, 60); ctx.lineTo(x - 10, 140); ctx.stroke(); }
        ctx.restore();
      } });
      me.ultDom = dom;
      me.play('summonHold', { blend: 0.2 }); me.tremble = 0; me.aura = 1.2;
      B.sfx.play('rumble', { dur: 3 }); B.sfx.play('shadow', { dur: 2.4 });
      B.cam.setShot({ track: me, zoom: 1.2, rate: 2.2, offsetX: -dir * 220 });
      const army = [];
      for (let i = 0; i < 7; i++) {
        const x = me.pos.x - dir * (110 + i * 95) + SB.rng.range(-20, 20);
        army.push(SB.JinWoo.raise(B, me, x, { delay: i * 0.12, scale: i === 2 ? 1.05 : SB.rng.range(0.8, 0.95), plume: i === 2, poolDur: 1.4 }));
      }
      const giant = SB.JinWoo.raise(B, me, me.pos.x - dir * 420, { delay: 0.6, scale: 1.7, poolDur: 2 });
      army.push(giant);
      me.ultArmy = army;
      // มังกรเงาขึ้นจากพื้นด้านหลัง
      const dragon = B.fx.add({ layer: 'back', rise: 0, update(dt, B2, s) { s.rise = SB.damp(s.rise, 1, 1.2, dt); }, draw(ctx, B2, s) {
        const bx = me.pos.x - dir * 520, by = -(-500 + s.rise * 950);
        ctx.save(); ctx.translate(bx, by); ctx.scale(dir, 1);
        const t = B2.time, flap = Math.sin(t * 2.5) * 0.15;
        SB.drawGlow(ctx, 0, 0, 900, '#3a1670', 0.5 * s.rise);
        ctx.fillStyle = 'rgba(4,1,10,0.95)';
        // ปีก
        for (const sgn of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(0, 40);
          ctx.quadraticCurveTo(sgn * 420, -260 - flap * 300, sgn * 760, -120 + flap * 200);
          ctx.lineTo(sgn * 600, -40); ctx.lineTo(sgn * 520, 60); ctx.lineTo(sgn * 380, 30); ctx.lineTo(sgn * 260, 120); ctx.closePath(); ctx.fill();
        }
        // ลำตัว+คอ+หัว
        ctx.beginPath(); ctx.moveTo(-90, 400); ctx.quadraticCurveTo(-40, 80, 60, -80); ctx.quadraticCurveTo(150, -230, 300, -200);
        ctx.lineTo(420, -160); ctx.lineTo(330, -140); ctx.lineTo(400, -100); ctx.lineTo(280, -110); ctx.quadraticCurveTo(180, -60, 120, 60); ctx.quadraticCurveTo(80, 250, 90, 400); ctx.closePath(); ctx.fill();
        // เขา
        ctx.beginPath(); ctx.moveTo(260, -205); ctx.lineTo(200, -300); ctx.lineTo(290, -215); ctx.fill();
        // ตา
        SB.drawGlow(ctx, 330, -170, 60, '#c09bff', s.rise);
        ctx.fillStyle = '#f3ebff'; ctx.beginPath(); ctx.ellipse(330, -170, 14, 5, 0.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = SB.rgba(PUR, 0.6 * s.rise); ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      } });
      me.ultDragon = dragon;
      yield 1.6;
      B.sfx.play('roar', { dur: 1.6 });
      B.cam.shake(0.8); B.flash(PUR, 0.4);
      B.cam.setShot({ track: me, zoom: 0.75, rate: 2, offsetX: -dir * 300, offsetY: 250 });
      me.weaponGlow = 1.2;
      yield 1.0;
    },
    launch(B, me, foe) {
      const dir = me.facing;
      me.play('dashThrust', { blend: 0.08 });
      me.forceAfter = true; me.ghost = true;
      B.sfx.play('beam', { dur: 4.5, f0: 55 }); B.sfx.play('whooshBig');
      for (const s of me.ultArmy) if (!s.dead) { s.play('run'); s.running = true; s.lockFacing = true; s.facing = dir; }
      const wave = B.fx.add({ layer: 'front', x: me.pos.x + dir * 120, draw(ctx, B2, s) {
        // คลื่นเงาด้านหน้า (เปลวไฟดำม่วง)
        const t = B2.time;
        ctx.save(); ctx.translate(s.x, 0); ctx.scale(dir, 1);
        SB.drawGlow(ctx, 0, -200, 420, PUR, 0.6);
        ctx.fillStyle = 'rgba(6,2,14,0.92)';
        ctx.beginPath(); ctx.moveTo(-500, 10);
        for (let i = 0; i <= 12; i++) { const y = -i * 50; const x = Math.sin(i * 1.3 + t * 14) * 25 + Math.sin(i * 0.5) * 60 - i * 4; ctx.lineTo(x, y); }
        ctx.lineTo(-500, -620); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = SB.rgba(PUR2, 0.8); ctx.lineWidth = 8;
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) { const y = -i * 50; const x = Math.sin(i * 1.3 + t * 14) * 25 + Math.sin(i * 0.5) * 60 - i * 4; ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.restore();
      } });
      return {
        color: PUR, dir, obj: wave,
        get front() { return wave.x; },
        setFront(x) {
          wave.x = x;
          me.pos.x = x - dir * 90;
          me.vel.x = 0;
          me.ultArmy.forEach((s, i) => { if (!s.dead) { s.pos.x = x - dir * (170 + i * 70); s.vel.x = 0; } });
        },
        tick(dt) { if (SB.rng.chance(0.5)) B.fx.smoke(wave.x - dir * 60, SB.rng.range(0, 300), 1, '#140825', 1); },
        lose() {
          wave.dead = true;
          for (const s of me.ultArmy) SB.JinWoo.dissolve(B, s);
          me.forceAfter = false; me.ghost = false;
          if (me.ultDragon) me.ultDragon.dead = true;
          if (me.ultDom) me.ultDom.dead = true;
        },
        win() {},
        end() {
          wave.dead = true;
          for (const s of me.ultArmy) if (!s.dead) { s.running = false; s.vel.x = 0; s.play('idle'); }
          me.forceAfter = false; me.ghost = false;
          if (me.ultDragon) me.ultDragon.dead = true;
        },
      };
    },
  };

  soldier.moves = def.moves;   // ทหารเงาใช้ท่าฟันชุดเดียวกับจินอู
  SB.registerCharacter(def);
})(window.SB);
