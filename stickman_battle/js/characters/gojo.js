/* =========================================================================
 * ตัวละคร: GOJO SATORU (stickman ตัวดำ เส้นขอบฟ้าอ่อน ผมขาวตั้ง ผ้าปิดตา)
 * พลัง:
 *   Infinity        การโจมตีหยุดค้างก่อนถึงตัว (คลื่นอากาศสั่น)
 *   Blue (Lapse)    ลูกพลังสีน้ำเงิน "ดูด" ศัตรูและเศษหินเข้าหา
 *   Red (Reversal)  ลูกพลังสีแดง "ผลัก" ระเบิดศัตรูกระเด็นไกล
 *   Teleport        หายตัวโผล่รอบตัวศัตรู
 *   Domain Expansion: Unlimited Void  กางอาณาเขต ศัตรูหยุดนิ่ง
 *   Hollow Purple   (ท่าไม้ตาย) รวม Blue + Red เป็นลูกพลังสีม่วงลบทุกสิ่ง
 * ========================================================================= */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;
  const BLUE = '#3d8bff', RED = '#ff3040', PURPLE = '#b04dff';

  const def = {
    id: 'gojo',
    name: 'GOJO SATORU',
    short: 'GOJO',
    color: '#59d2ff',        // สีเส้นขอบตัว (แยกตัวละคร)
    aura: '#8fdcff',
    hitColor: '#8fe3ff',
    trail: '#9fe6ff',
    body: '#05060a', bodyBack: '#121722',
    scale: 1.06,
    build: { torso: 88, thigh: 58, shin: 58, upperArm: 50, foreArm: 48 },
    stance: 'casual',        // ท่ายืนสบาย ๆ มือห้อย (มั่นใจในตัวเอง)
    runSpeed: 1350,
    dodgeStyle: 'blink',
    victoryPose: 'casual',
    combos: [
      ['jab', 'cross', 'highKick'],
      ['kick', 'spinKick', 'palm'],
      ['jab', 'hook', 'roundhouse'],
      ['palm', 'knee', 'axeKick'],
    ],
    moves: {
      flick: { dur: 0.5, hit: 0.14, limb: 'handF', power: 'heavy', sfx: 'punch',
        keys: [[0, 'casual'], [0.08, { ...SB.POSES.fingerPoint, sF: 60, eF: 60 }, 'outQuad'], [0.14, 'fingerPoint', 'outExpo'], [0.5, 'fingerPoint']] },
      point: { dur: 0.4, loop: true, keys: [[0, 'fingerPoint']], proc(f, t, p) { p.sF += Math.sin(t * 3) * 1.5; } },
      redCharge: { loop: true, dur: 1, keys: [[0, { ...SB.POSES.castForward, sF: 80, eF: 10, lean: 4, hF: 34, kF: 30, hB: -30, kB: 22 }]], proc(f, t, p) { p.sF += SB.noise(t * 30) * 2; } },
      redFire: { dur: 0.5, keys: [[0, { ...SB.POSES.castForward, sF: 80 }], [0.06, { ...SB.POSES.castForward, sF: 96, lean: -6, hF: 40, kF: 20, hB: -36, kB: 30 }, 'outExpo'], [0.5, 'castForward']], impulse: [[0, -260, 0]] },
      handSign: { loop: true, dur: 1, keys: [[0, 'handSign']], proc(f, t, p) { p.head += Math.sin(t * 2) * 1; } },
      spread: { loop: true, dur: 1, keys: [[0, 'armsSpread']], proc(f, t, p) { p.sF += SB.noise(t * 20) * 2; p.sB += SB.noise(t * 22 + 3) * 2; } },
      purpleJoin: { dur: 0.6, holdEnd: true, keys: [[0, 'armsSpread'], [0.6, { ...SB.POSES.castTwo, lean: 6 }, 'inOutCubic']] },
      purpleFire: { dur: 0.8, holdEnd: true, keys: [[0, 'castTwo'], [0.1, { ...SB.POSES.fingerPoint, sF: 90, eF: 0, lean: 10, hF: 34, kF: 26, hB: -30, kB: 16 }, 'outExpo'], [0.8, { ...SB.POSES.fingerPoint, sF: 90, eF: 0 }]] },
    },

    // ---------- การวาด: ผมขาวตั้ง + ผ้าปิดตา / ตาสีฟ้า ----------
    drawHead(ctx, f, J, r) {
      const H = f.headFrame(), c = H.c, up = H.up, fw = H.fwd;
      const P = (u, v) => [c[0] + up[0] * u + fw[0] * v, -(c[1] + up[1] * u + fw[1] * v)];
      // ผม (หนามแหลมชี้ขึ้น/ไปหลัง)
      const spikes = [[-120, 30], [-92, 40], [-62, 46], [-30, 50], [0, 52], [28, 46], [55, 34], [78, 22]];
      ctx.beginPath();
      const flutter = Math.sin(f.B.time * 9) * 0.04;
      for (let i = 0; i < spikes.length; i++) {
        const [ang, len] = spikes[i];
        const a = (ang * Math.PI) / 180 + flutter * (i % 2 ? 1 : -1);
        const a0 = a - 0.2, a1 = a + 0.2;
        const base0 = P(Math.cos(a0) * r * 0.92, Math.sin(a0) * r * 0.92);
        const tip = P(Math.cos(a) * (r + len * f.scale), Math.sin(a) * (r + len * f.scale) - 6);
        if (i === 0) ctx.moveTo(base0[0], base0[1]); else ctx.lineTo(base0[0], base0[1]);
        ctx.lineTo(tip[0], tip[1]);
        const base1 = P(Math.cos(a1) * r * 0.92, Math.sin(a1) * r * 0.92);
        ctx.lineTo(base1[0], base1[1]);
      }
      const hb = P(-r * 0.1, -r * 0.9), hf = P(-r * 0.05, r * 0.85);
      ctx.lineTo(hf[0], hf[1]); ctx.lineTo(hb[0], hb[1]);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = def.color; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#f2f7ff'; ctx.fill();
      if (!f.mods.eyesOpen) {
        // ผ้าปิดตา (แถบดำมีขอบเทา)
        const a = P(0.05 * r, -r * 1.02), b = P(0.05 * r, r * 1.02), a2 = P(-0.32 * r, -r * 1.02), b2 = P(-0.32 * r, r * 1.02);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(a2[0], a2[1]); ctx.closePath();
        ctx.fillStyle = '#10131c'; ctx.fill();
        ctx.strokeStyle = '#7f8aa3'; ctx.lineWidth = 2; ctx.stroke();
        // ปลายผ้าพลิ้วด้านหลัง
        const t0 = P(-0.12 * r, -r * 0.95), sw = Math.sin(f.B.time * 8) * 6;
        const t1 = P(-0.05 * r + sw * 0.3, -r * 1.7), t2 = P(-0.45 * r + sw, -r * 1.55);
        ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        // ตาสีฟ้า Six Eyes เรืองแสง
        const e = P(-0.12 * r, r * 0.55);
        SB.drawGlow(ctx, e[0], e[1], 60, '#6fe3ff', 0.9);
        ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.ellipse(e[0], e[1], 9, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2fb7ff'; ctx.beginPath(); ctx.arc(e[0] + fw[0] * 2, e[1], 3.5, 0, TAU); ctx.fill();
      }
    },

    // ---------- Infinity: การโจมตีหยุดก่อนถึงตัว ----------
    onIncoming(B, me, A, info) {
      if (me.mods.noInfinity || info.opts.pierce) return null;
      const force = me.mods.infForce;
      if (!force && !(info.reaction === 'hit' && SB.rng.chance(me.mods.infChance || 0))) return null;
      A.frozen = 0.5;
      A.vel.x = -A.facing * 120;
      const P = [me.J.chest[0] - A.facing * 80, info.P[1]];
      SB.Gojo.infinityRipple(B, me, P);
      B.hitStop(0.03);
      return 'handled';
    },
  };

  // ---------- รับมือกองทัพ (ถูกเรียกจากท่า ARISE ของฝ่ายตรงข้าม) ----------
  // Infinity หยุดทหารทุกตัวไว้กลางอากาศ แล้วใช้ Blue บีบอัดทั้งหมด
  def.vsArmy = function* (B, me, foe, army) {
    for (let i = 0; i < army.length; i++) { B.run(SB.JinWoo.charge(B, army[i], me, 190 + i * 30)); yield 0.25; }
    for (const s of army) {
      yield () => s.dead || Math.abs(s.pos.x - me.pos.x) < 230 + army.indexOf(s) * 30;
      if (s.dead) continue;
      s.play('slashA');
      yield 0.1;
      s.frozen = 3; s.vel.x = 0;
      SB.Gojo.infinityRipple(B, me, [me.J.chest[0] + SB.sign(s.pos.x - me.pos.x) * 90, s.J.chest[1]]);
    }
    yield 0.4;
    me.play('point', { blend: 0.12 });
    const cx = army.reduce((a, s) => a + s.pos.x, 0) / army.length;
    const orb = SB.makeOrb(B, { color: BLUE, core: '#cfe6ff', r: 6, tr: 60, mode: 'in', lightning: 2, x: cx, y: 200 });
    orb.x = cx; orb.y = 200;
    B.sfx.play('orb', { dur: 1.2, f0: 160, bend: 0.5 });
    let t = 0;
    while (t < 0.9) {
      t += B.dt;
      for (const s of army) if (!s.dead) { s.frozen = 1; s.pos.x = SB.damp(s.pos.x, cx, 5, B.dt); s.pos.y = SB.damp(s.pos.y, 120, 5, B.dt); s.grounded = false; }
      B.cam.shake(0.05);
      yield;
    }
    for (const s of army) SB.JinWoo.dissolve(B, s);
    orb.kill();
    B.fx.explosion(cx, 200, 90, BLUE, '#e0f0ff');
    B.sfx.play('explosion', { power: 0.9 });
    B.cam.shake(0.6);
    me.play('idle');
    yield 0.4;
  };

  // ---------- ตัวช่วย ----------
  SB.Gojo = {
    infinityRipple(B, me, P) {
      B.sfx.play('ripple');
      for (let i = 0; i < 3; i++) {
        B.fx.add({ layer: 'front', dur: 0.6, delay: i * 0.1, draw(ctx, B2, o) {
          const t = o.t - o.delay; if (t < 0) return;
          const k = t / (0.6 - o.delay);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = SB.rgba('#bff0ff', (1 - k) * 0.9); ctx.lineWidth = 4 * (1 - k) + 1;
          ctx.beginPath(); ctx.ellipse(P[0], -P[1], 20 + k * 90, 40 + k * 160, 0, 0, TAU); ctx.stroke();
          ctx.restore();
        } });
      }
      // เปลือกทรงกลมโปร่งรอบตัว
      B.fx.add({ layer: 'front', dur: 0.5, draw(ctx, B2, o) {
        const k = o.t / 0.5, c = me.J.center;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = SB.rgba('#8fe3ff', 0.5 * (1 - k)); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(c[0], -c[1], 150 * me.scale, 0, TAU); ctx.stroke();
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(c[0], -c[1], 150 * me.scale, i + B2.time * 3, i + B2.time * 3 + 0.3); ctx.lineWidth = 6; ctx.stroke(); }
        ctx.restore();
      } });
      B.fx.part({ kind: 'dot', x: P[0], y: P[1], max: 0.3, size: 140, color: '#8fe3ff' });
    },

    // ห้องดำของ Unlimited Void (วาดแทนฉากหลัง)
    voidOverlay(B, cx, cy) {
      const stars = Array.from({ length: 160 }, (_, i) => [SB.hash(i * 3.3) * 2 - 1, SB.hash(i * 7.7) * 2 - 1, SB.hash(i * 1.1)]);
      return B.fx.add({ layer: 'bg', open: 0, closing: false, update(dt, B2, s) { s.open = SB.damp(s.open, s.closing ? 0 : 1, s.closing ? 10 : 3.2, dt); if (s.closing && s.open < 0.01) s.dead = true; }, draw(ctx, B2, s) {
        const v = B2.cam.view();
        const R = Math.max(v.x1 - v.x0, v.y1 - v.y0) * 1.3 * SB.ease.outCubic(s.open);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, -cy, R, 0, TAU); ctx.clip();
        ctx.fillStyle = '#02030a'; ctx.fillRect(v.x0 - 500, -v.y1 - 500, v.x1 - v.x0 + 1000, v.y1 - v.y0 + 1500);
        // กาแล็กซีหมุน
        const t = B2.time;
        ctx.globalCompositeOperation = 'lighter';
        for (let arm = 0; arm < 4; arm++) {
          for (let i = 0; i < 40; i++) {
            const d = i * 26, a = arm * TAU / 4 + i * 0.16 + t * 0.4;
            SB.drawGlow(ctx, cx + Math.cos(a) * d, -cy + Math.sin(a) * d * 0.55, 40 + i, i % 3 ? '#5a7dff' : '#c58bff', 0.22);
          }
        }
        for (const st of stars) {
          const x = cx + st[0] * 1400, y = -cy + st[1] * 1600;
          const tw = 0.5 + 0.5 * Math.sin(t * 4 + st[2] * 40);
          ctx.fillStyle = `rgba(220,235,255,${tw})`; ctx.fillRect(x, y, 3, 3);
        }
        // ลำแสงข้อมูลไหลเข้าหาศูนย์กลาง
        for (let i = 0; i < 30; i++) {
          const a = SB.hash(i * 5.1) * TAU, ph = (t * 0.8 + SB.hash(i * 2.2)) % 1;
          const r0 = 1600 * (1 - ph), r1 = r0 - 220;
          ctx.strokeStyle = `rgba(160,210,255,${0.5 * ph})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, -cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, -cy + Math.sin(a) * r1); ctx.stroke();
        }
        // พื้นสะท้อน
        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createLinearGradient(0, 0, 0, 500);
        g.addColorStop(0, 'rgba(120,160,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(v.x0 - 500, 0, v.x1 - v.x0 + 1000, 500);
        ctx.fillStyle = 'rgba(200,220,255,0.7)'; ctx.fillRect(v.x0 - 500, 0, v.x1 - v.x0 + 1000, 2);
        ctx.restore();
      } });
    },
  };

  // =====================================================================
  //   ท่าพิเศษ (เขียนเป็นลำดับเหตุการณ์ อ่านจากบนลงล่าง)
  // =====================================================================
  def.specials = [
    // --- Infinity: ปล่อยให้ศัตรูตีจนหยุดค้าง แล้วดีดหน้าผากให้กระเด็น ---
    { id: 'infinity', tier: 1, est: 4.7, *run(B, me, foe) {
      B.cam.setShot({ track: [me, foe], zoom: 1.55, rate: 3.5 });
      me.play('idle');
      yield* B.closeIn(foe, me, 160);
      me.mods.infForce = true;
      const moves = SB.rng.pick(foe.def.combos || SB.DEFAULT_COMBOS).slice(0, 3);
      for (const m of moves) yield* B.attack(foe, me, m, 'hit', { cancel: foe.getMove(m).dur * 0.9 });
      me.mods.infForce = false;
      yield 0.15;
      me.faceTo(foe);
      yield* B.attack(me, foe, 'flick', 'knockback', { power: 'heavy', push: 1900, lift: 520, impact: 2, stop: 0.12 });
      B.sfx.play('flick');
      yield 0.5;
      B.cam.release();
    } },

    // --- Teleport combo: โผล่หลัง/บนหัว ---
    { id: 'blinkCombo', tier: 1, est: 4.0, *run(B, me, foe) {
      yield* B.closeIn(me, foe, 320, 'walk');
      B.blink(me, foe.pos.x - foe.facing * 135, 0);
      me.faceTo(foe);
      yield 0.05;
      yield* B.attack(me, foe, 'spinKick', 'hit', { impact: 1 });
      B.blink(me, foe.pos.x + (me.pos.x > foe.pos.x ? -135 : 135), 0);
      me.faceTo(foe);
      yield 0.04;
      yield* B.attack(me, foe, 'upper', 'launch', { lift: 1400, push: 120 });
      yield 0.32;
      me.float = true; me.ghost = true;
      B.blink(me, foe.pos.x - SB.sign(foe.vel.x || 1) * 90, foe.pos.y + 160);
      me.faceTo(foe); me.play('airIdle');
      yield* B.attack(me, foe, 'airSmash', 'slam', { impact: 2, lift: 2600, stop: 0.12 });
      me.float = false; me.ghost = false;
      yield () => foe.grounded;
      yield 0.4;
    } },

    // --- Blue: ดูดศัตรู + เศษหิน แล้วทุบ ---
    { id: 'blue', tier: 2, est: 4.4, *run(B, me, foe) {
      if (B.dist(me, foe) < 380) yield* B.makeRoom(me, foe, 450);
      me.faceTo(foe);
      B.cam.setShot({ track: [me, foe], rate: 3 });
      me.play('point', { blend: 0.12 });
      const orb = SB.makeOrb(B, { color: BLUE, core: '#cfe6ff', r: 6, tr: 20, mode: 'in', follow: () => [me.J.handF[0] + me.facing * 18, me.J.handF[1] + 6] });
      B.sfx.play('charge', { dur: 0.7, f0: 120, vol: 0.7 });
      me.aura = 0.5;
      yield 0.7;
      const side = SB.sign(foe.pos.x - me.pos.x);
      const tx = foe.pos.x + side * 170, ty = 230;
      B.sfx.play('whooshBig');
      orb.moveTo(tx, ty, 0.22, 'outExpo');
      yield 0.22;
      orb.tr = 75; orb.lightning = 3;
      B.sfx.play('orb', { dur: 1.6, f0: 160, bend: 0.5 });
      B.cam.shake(0.3);
      // ดูด
      foe.state = 'fly'; foe.float = true; foe.play('flyHurt', { blend: 0.1 });
      let t = 0;
      while (t < 1.2) {
        t += B.dt;
        foe.pos.x = SB.damp(foe.pos.x, tx - side * 40, 3.5, B.dt);
        foe.pos.y = SB.damp(foe.pos.y, ty - 110, 3.5, B.dt);
        if (SB.rng.chance(0.5)) B.fx.part({ kind: 'rock', layer: 'front', x: tx + SB.rng.range(-500, 500), y: 5, vx: 0, vy: SB.rng.range(100, 400), max: 1.4, size: SB.rng.range(8, 20), rot: 0, vr: SB.rng.range(-8, 8), verts: [1, 0.7, 0.9, 0.8, 1], color: '#3b3430', pull: { x: tx, y: ty, str: 2600 } });
        if (SB.rng.chance(0.3)) B.fx.dust(tx + SB.rng.range(-300, 300), 0, 1, 50, 0);
        B.cam.shake(0.04);
        yield;
      }
      // โกโจหายตัวมาทุบ
      me.float = true; me.ghost = true;
      B.blink(me, foe.pos.x - side * 130, foe.pos.y + 40);
      me.faceTo(foe);
      foe.float = false;
      yield* B.attack(me, foe, 'airSmash', 'slam', { power: 'heavy', impact: 2, lift: 2400, stop: 0.12 });
      orb.tr = 0; orb.trRate = 14;
      B.fx.ring(tx, ty, 420, BLUE, 0.35, 20);
      B.fx.explosion(tx, ty, 70, BLUE, '#e0f0ff');
      B.sfx.play('explosion', { power: 0.8 });
      orb.kill();
      me.aura = 0; me.float = false; me.ghost = false;
      yield () => foe.grounded;
      yield 0.5;
      B.cam.release();
    } },

    // --- Red: ลูกพลังแดงพุ่งระเบิด ---
    { id: 'red', tier: 2, est: 3.2, *run(B, me, foe) {
      if (B.dist(me, foe) < 420) { B.blink(me, SB.clamp(me.pos.x - SB.sign(foe.pos.x - me.pos.x) * 320, -B.stage.half + 80, B.stage.half - 80), 0); yield 0.1; }
      me.faceTo(foe); me.lockFacing = true;
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: me, zoom: 1.7, rate: 3, offsetX: me.facing * 80 });
      me.play('redCharge', { blend: 0.12 });
      const orb = SB.makeOrb(B, { color: RED, core: '#ffd0d0', r: 4, tr: 26, mode: 'out', follow: () => [me.J.handF[0] + me.facing * 22, me.J.handF[1] + 4] });
      B.sfx.play('charge', { dur: 0.95, f0: 90 });
      me.aura = 0.6; me.glow = 0.6;
      // อีกฝ่ายวิ่งเข้ามาหวังขัดจังหวะ (แล้วโดน Red เต็ม ๆ) ไม่ยืนรอเฉย ๆ
      const rush = foe.state === 'normal' && !foe.busy;
      if (rush) { foe.faceTo(me); foe.play('run', { blend: 0.1 }); foe.running = true; }
      let t = 0;
      while (t < 0.95) {
        t += B.dt; if (SB.rng.chance(0.4)) B.fx.chargeIn(orb.x, orb.y, RED, 1, 160);
        if (rush && foe.running) {
          if (B.dist(me, foe) > 330) foe.vel.x = SB.sign(me.pos.x - foe.pos.x) * 700;
          else { foe.running = false; foe.vel.x = 0; foe.play('dashStop', { blend: 0.05 }); }   // ถึงแล้วหยุด ไม่วิ่งอยู่กับที่
        }
        yield;
      }
      if (rush && foe.running) { foe.running = false; foe.play('idle', { blend: 0.1 }); }
      B.cam.setShot({ track: [me, foe], rate: 5 });
      me.play('redFire');
      B.sfx.play('whooshBig'); B.sfx.play('boom', { power: 0.6 });
      B.fx.shockwave(orb.x, orb.y, 160, RED, 0.3);
      const fx0 = orb.x, fy0 = orb.y;
      orb.moveTo(foe.J.chest[0], foe.J.chest[1], Math.max(0.12, B.dist(me, foe) / 3800), 'linear');
      orb.tr = 34;
      B.fx.add({ layer: 'back', dur: 0.5, draw(ctx, B2, o) { // เส้นทางพุ่ง
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = SB.rgba(RED, 0.6 * (1 - o.t / 0.5)); ctx.lineWidth = 40 * (1 - o.t / 0.5);
        ctx.beginPath(); ctx.moveTo(fx0, -fy0); ctx.lineTo(orb.x, -orb.y); ctx.stroke(); ctx.restore();
      } });
      yield () => !orb.move;
      orb.kill();
      B.fx.explosion(orb.x, orb.y, 110, RED, '#ffe0d0');
      B.sfx.play('explosion', { power: 1.1 });
      B.stage.addScorch(foe.pos.x, 260, RED);
      foe.lastHitColor = RED;
      B.resolveHit(me, foe, { power: 'heavy', limb: 'handF', sfx: 'punch' }, 'knockback', { push: 2300, lift: 600, impact: 3, impactStyle: 'red', dmg: 1.4, stop: 0.14 });
      B.slowmo(0.3, 0.45);
      me.aura = 0; me.glow = 0; me.lockFacing = false;
      B.fx.barsTarget = 0;
      yield 0.4;
      yield () => foe.state !== 'fly';
      yield 0.3;
      B.cam.release();
    } },

    // --- Domain Expansion: Unlimited Void ---
    { id: 'domain', tier: 3, est: 6.6, *run(B, me, foe) {
      if (B.dist(me, foe) < 300) yield* B.makeRoom(me, foe, 360, 1800);
      me.faceTo(foe);
      B.fx.barsTarget = 1;
      B.cam.setShot({ track: me, zoom: 2.0, rate: 2.5, offsetY: 80 });
      me.play('handSign', { blend: 0.2 });
      me.aura = 0.8; me.glow = 0.8;
      B.sfx.play('domain', { dur: 3.5 });
      yield 0.9;
      B.flash('#ffffff', 1);
      B.impactFrame(2);
      const room = SB.Gojo.voidOverlay(B, me.J.chest[0], me.J.chest[1]);
      B.hideGround = true;
      B.cam.shake(0.5);
      foe.frozen = 2.4; foe.tremble = 1;
      // ข้อมูลไม่สิ้นสุดไหลเข้าหัวศัตรู
      const info = B.fx.add({ layer: 'front', dur: 3.4, draw(ctx, B2, o) {
        const h = foe.J.headC, fr = Math.floor(B2.time * 30);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) {
          const a = SB.hash(i + fr * 0.13) * TAU, d = 60 + SB.hash(i * 3 + fr) * 260;
          ctx.strokeStyle = `rgba(190,220,255,${0.7 * (1 - o.t / 3.4)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(h[0] + Math.cos(a) * d, -h[1] + Math.sin(a) * d); ctx.lineTo(h[0] + Math.cos(a) * 30, -h[1] + Math.sin(a) * 30); ctx.stroke();
        }
        ctx.restore();
      } });
      yield 0.5;
      B.cam.setShot({ track: [me, foe], zoom: 1.4, rate: 2 });
      me.aura = 0.3; me.glow = 0;
      yield* B.closeIn(me, foe, 150, 'walk');
      foe.frozen = 0;
      let broken = false;
      const hits = ['jab', 'cross', 'hook', 'jab', 'cross'];
      for (let i = 0; i < hits.length; i++) {
        yield* B.attack(me, foe, hits[i], 'hit', { pierce: true, push: 40, cancel: 0.2, stop: 0.06, impact: i === 4 ? 1 : 0 });
        foe.pos.x = me.pos.x + me.facing * 125;
        if (i === 2 && foe.def.domainCounter) { broken = true; info.dead = true; yield* foe.def.domainCounter(B, foe, me, room); break; }
      }
      if (!broken) {
        yield* B.attack(me, foe, 'roundhouse', 'knockback', { pierce: true, push: 1800, impact: 2, stop: 0.12 });
        yield 0.5;
        room.closing = true;
        SB.shatter(B, '#bfe9ff');
      }
      B.hideGround = false;
      foe.tremble = 0;
      me.aura = 0;
      B.fx.barsTarget = 0;
      yield 0.5;
      B.cam.release();
    } },
  ];

  // =====================================================================
  //   ท่าไม้ตาย: HOLLOW PURPLE
  // =====================================================================
  def.ultimate = {
    name: 'HOLLOW PURPLE',
    color: PURPLE,
    // ชาร์จ (ภาพยนตร์): เปิดตา -> Blue มือหลัง + Red มือหน้า -> รวมเป็นม่วง
    *charge(B, me, foe) {
      me.faceTo(foe); me.lockFacing = true;
      me.play('idle');
      B.cam.setShot({ track: me, zoom: 2.6, rate: 3, offsetY: 150 });
      yield 0.5;
      me.mods.eyesOpen = true;
      B.flash('#8fe3ff', 0.6);
      B.sfx.play('power', { power: 0.8 });
      B.fx.part({ kind: 'dot', x: me.J.headC[0], y: me.J.headC[1], max: 0.6, size: 220, color: '#6fe3ff' });
      yield 0.6;
      B.cam.setShot({ track: me, zoom: 1.5, rate: 2.5, offsetY: 60 });
      me.play('spread', { blend: 0.25 });
      me.aura = 1; me.glow = 1;
      const blue = SB.makeOrb(B, { color: BLUE, core: '#d0e6ff', r: 4, tr: 34, mode: 'in', follow: () => [me.J.handB[0], me.J.handB[1] + 10] });
      yield 0.25;
      const red = SB.makeOrb(B, { color: RED, core: '#ffd0d0', r: 4, tr: 34, mode: 'out', follow: () => [me.J.handF[0], me.J.handF[1] + 10] });
      B.sfx.play('orb', { dur: 1.4, f0: 140 }); B.sfx.play('orb', { dur: 1.4, f0: 330, bend: 0.8 });
      B.sfx.play('charge', { dur: 1.6, f0: 60 });
      yield 0.9;
      me.play('purpleJoin');
      yield 0.6;
      blue.kill(); red.kill();
      const hp = [me.J.handF[0] + me.facing * 50, me.J.handF[1] + 20];
      B.flash('#d9a6ff', 1);
      B.impactFrame(2);
      B.fx.shockwave(hp[0], hp[1], 380, PURPLE, 0.6);
      B.sfx.play('power', { power: 1.3 }); B.sfx.play('lightning');
      B.cam.shake(0.6);
      const purple = SB.makeOrb(B, { color: PURPLE, core: '#f0d8ff', r: 20, tr: 95, trRate: 3, mode: 'swirl', stripes: [BLUE, RED], lightning: 4, follow() { return [me.J.handF[0] + me.facing * (60 + this.r), me.J.handF[1] + 20]; } });
      me.ultObj = purple;
      B.cam.setShot({ track: me, zoom: 1.15, rate: 2, offsetX: me.facing * 160 });
      for (let i = 0; i < 6; i++) { B.fx.lightning(purple.x, purple.y, purple.x + SB.rng.range(-400, 400), SB.rng.range(0, 30), PURPLE, 0.2, 5); yield 0.18; }
    },
    // ปล่อย: คืนวัตถุ "แรงปะทะ" ที่เคลื่อนไปข้างหน้า (ใช้ในฉากปะทะสุดท้าย)
    launch(B, me, foe) {
      const orb = me.ultObj;
      me.play('purpleFire');
      B.sfx.play('beam', { dur: 4.5, f0: 70 }); B.sfx.play('explosion', { power: 0.7 });
      orb.follow = null;
      orb.tr = 150; orb.trRate = 4;
      const dir = me.facing;
      let lastTrench = orb.x;
      return {
        color: PURPLE, dir, obj: orb,
        get front() { return orb.x + dir * orb.r; },
        setFront(x) { orb.x = x - dir * orb.r; orb.y = SB.damp(orb.y, 150, 4, B.dt); if (Math.abs(orb.x - lastTrench) > 30) { B.stage.addTrench(lastTrench, orb.x, PURPLE); lastTrench = orb.x; } },
        tick(dt) { if (SB.rng.chance(0.4)) B.fx.debris(orb.x + SB.rng.range(-80, 80), 0, 1, 0.6); },
        lose() { orb.kill(); B.fx.explosion(orb.x, orb.y, 160, PURPLE, '#ffffff'); },
        win() { },
        end() { orb.kill(); },
      };
    },
  };

  SB.registerCharacter(def);
})(window.SB);
