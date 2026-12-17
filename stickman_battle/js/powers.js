/* =========================================================================
 * powers.js : ชิ้นส่วนเอฟเฟกต์พลังที่ตัวละครหลายตัวใช้ร่วมกันได้
 *   SB.makeOrb      ลูกพลังเรืองแสง (ดูด/ผลัก/หมุน) ใช้กับ Blue, Red, Purple ...
 *   SB.shadowPool   แอ่งเงาบนพื้น
 *   SB.groundSmash  ทุบพื้นแตก
 *   SB.shatter      จอแตกเป็นเศษกระจก
 * ========================================================================= */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  /* ลูกพลัง
   * o = { x, y, r, color, core, mode: 'in'|'out'|'swirl', follow: () => [x,y], lightning, stripes:[c1,c2] } */
  SB.makeOrb = function (B, o) {
    const orb = B.fx.add(Object.assign({
      layer: 'front', r: 20, tr: null, alive: true, spin: 0, mode: 'in', move: null, pulse: 0,
      light: (s) => (s.alive ? { x: s.x, y: s.y, r: s.r * 6 + 80, color: s.color, a: 0.9 } : null),
      update(dt, B2, s) {
        if (s.follow) { const p = s.follow(); s.x = p[0]; s.y = p[1]; }
        if (s.move) {
          s.move.t += dt;
          const k = Math.min(1, s.move.t / s.move.dur), e = SB.ease[s.move.ease || 'outCubic'](k);
          s.x = SB.lerp(s.move.x0, s.move.x1, e); s.y = SB.lerp(s.move.y0, s.move.y1, e);
          if (k >= 1) { const cb = s.move.done; s.move = null; if (cb) cb(); }
        }
        if (s.tr != null) s.r = SB.damp(s.r, s.tr, s.trRate || 6, dt);
        s.spin += dt * (s.mode === 'out' ? -9 : 9);
        s.pulse += dt;
        if (!s.alive) { s.fade = (s.fade || 1) - dt * 4; if (s.fade <= 0) s.dead = true; return; }
        // อนุภาค
        s.acc = (s.acc || 0) + dt * (30 + s.r * 0.8);
        const R = SB.rng;
        while (s.acc > 1) {
          s.acc--;
          const a = R.range(0, TAU);
          if (s.mode === 'in') {
            const d = s.r * R.range(2.5, 4.5);
            B2.fx.part({ kind: 'spark', x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, vx: -Math.cos(a + 0.5) * d * 3, vy: -Math.sin(a + 0.5) * d * 3, max: 0.3, size: R.range(2, 4), color: R.chance(0.3) ? '#ffffff' : s.color });
          } else if (s.mode === 'out') {
            const v = R.range(200, 600);
            B2.fx.part({ kind: 'spark', x: s.x + Math.cos(a) * s.r, y: s.y + Math.sin(a) * s.r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: 0.25, size: R.range(2, 4), color: R.chance(0.3) ? '#ffffff' : s.color, drag: 3 });
          } else {
            B2.fx.part({ kind: 'dot', x: s.x + Math.cos(a) * s.r * 1.3, y: s.y + Math.sin(a) * s.r * 1.3, vx: -Math.sin(a) * 300, vy: Math.cos(a) * 300, max: 0.3, size: R.range(8, 16), color: R.chance(0.5) ? s.color : (s.stripes ? s.stripes[R.int(0, 1)] : '#ffffff') });
          }
        }
      },
      draw(ctx, B2, s) {
        const f = s.alive ? 1 : Math.max(0, s.fade);
        const pr = s.r * (1 + Math.sin(s.pulse * 18) * 0.04);
        SB.drawGlow(ctx, s.x, -s.y, pr * 5.5, s.color, 0.75 * f);
        SB.drawGlow(ctx, s.x, -s.y, pr * 2.4, s.color, 0.9 * f);
        ctx.save();
        ctx.translate(s.x, -s.y);
        // วงแหวนหมุน
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          ctx.rotate(s.spin * (0.6 + i * 0.25) + i);
          ctx.strokeStyle = SB.rgba(s.stripes ? s.stripes[i % 2] : s.color, 0.8 * f);
          ctx.lineWidth = Math.max(2, pr * 0.12);
          ctx.beginPath(); ctx.ellipse(0, 0, pr * (1.35 + i * 0.2), pr * (0.45 + i * 0.1), 0, 0, TAU * 0.7); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // แกนกลาง
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, pr);
        g.addColorStop(0, SB.rgba('#ffffff', f)); g.addColorStop(0.45, SB.rgba(s.core || '#ffffff', f)); g.addColorStop(1, SB.rgba(s.color, 0.2 * f));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.fill();
        if (s.darkCore) { ctx.fillStyle = SB.rgba('#05010a', 0.85 * f); ctx.beginPath(); ctx.arc(0, 0, pr * 0.42, 0, TAU); ctx.fill(); }
        ctx.restore();
        if (s.lightning && s.alive) {
          const fr = Math.floor(B2.time * 24);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          for (let i = 0; i < s.lightning; i++) {
            const a = SB.hash(fr * 3.7 + i) * TAU, L = pr * (1.6 + SB.hash(fr + i * 9) * 1.6);
            const pts = SB.boltPoints(s.x + Math.cos(a) * pr * 0.8, s.y + Math.sin(a) * pr * 0.8, s.x + Math.cos(a) * L, s.y + Math.sin(a) * L, fr + i * 31, 6);
            ctx.beginPath(); ctx.moveTo(pts[0][0], -pts[0][1]); for (const p of pts) ctx.lineTo(p[0], -p[1]);
            ctx.strokeStyle = SB.rgba(i % 2 ? '#ffffff' : s.color, 0.85); ctx.lineWidth = 3; ctx.stroke();
          }
          ctx.restore();
        }
      },
      moveTo(x, y, dur, ease, done) { this.follow = null; this.move = { t: 0, dur, x0: this.x, y0: this.y, x1: x, y1: y, ease, done }; },
      kill() { this.alive = false; },
    }, o));
    if (orb.follow) { const p = orb.follow(); orb.x = p[0]; orb.y = p[1]; }
    return orb;
  };

  // แอ่งเงาบนพื้น (ใช้ตอนจมลงเงา / เรียกทหาร)
  SB.shadowPool = function (B, x, r, color, dur) {
    return B.fx.add({ layer: 'ground', x, r: 0, tr: r, dur, color, update(dt, B2, s) {
      const end = s.dur ? s.dur - 0.4 : 1e9;
      s.r = SB.damp(s.r, s.t > end ? 0 : s.tr, 8, dt);
    }, draw(ctx, B2, s) {
      ctx.save(); ctx.translate(s.x, 2); ctx.scale(1, 0.16);
      ctx.fillStyle = 'rgba(4,1,10,0.95)'; ctx.beginPath(); ctx.arc(0, 0, s.r, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = SB.rgba(s.color, 0.8); ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, 0, s.r, 0, TAU); ctx.stroke();
      SB.drawGlow(ctx, 0, 0, s.r * 1.4, s.color, 0.35);
      ctx.restore();
    } });
  };

  SB.groundSmash = function (B, x, size, color) {
    B.stage.addCrater(x, size, color);
    B.fx.debris(x, 0, Math.floor(size / 8), 1.3);
    B.fx.dust(x, 0, Math.floor(size / 7), 500, 0);
    B.fx.ring(x, 4, size * 4, color || '#ffffff', 0.5, 18, true);
    B.sfx.play('heavy', { power: 1.2 }); B.sfx.play('crumble', { power: 1.2 });
    B.cam.shake(0.7);
  };

  // จอแตกเป็นเศษกระจก (ใช้ตอน Domain แตก)
  SB.shatter = function (B, color) {
    const R = SB.rng, W = SB.W, H = SB.H, shards = [];
    for (let i = 0; i < 46; i++) {
      const cx = R.range(0, W), cy = R.range(0, H);
      const pts = []; const n = R.int(3, 5);
      for (let k = 0; k < n; k++) { const a = k / n * TAU + R.range(-0.3, 0.3); const r = R.range(60, 170); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      shards.push({ x: cx, y: cy, vx: (cx - W / 2) * R.range(1.5, 4), vy: (cy - H / 2) * R.range(1.5, 4) - 300, r: 0, vr: R.range(-6, 6), pts });
    }
    B.sfx.play('shatter');
    return B.fx.add({ layer: 'screen', dur: 0.9, update(dt) { for (const s of shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 1800 * dt; s.r += s.vr * dt; } }, draw(ctx, B2, o) {
      const k = o.t / 0.9;
      for (const s of shards) {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r);
        ctx.beginPath(); ctx.moveTo(s.pts[0][0], s.pts[0][1]); for (const p of s.pts) ctx.lineTo(p[0], p[1]); ctx.closePath();
        ctx.fillStyle = `rgba(10,12,30,${0.85 * (1 - k)})`; ctx.fill();
        ctx.strokeStyle = SB.rgba(color || '#bfe9ff', 1 - k); ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
    } });
  };
})(window.SB);
