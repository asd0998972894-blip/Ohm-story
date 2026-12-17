/* =========================================================================
 * effects.js : ระบบเอฟเฟกต์ทั้งหมด
 *   อนุภาค: ประกายโดนตี ฝุ่น เศษหิน ควัน เปลวออร่า จุดแสง
 *   วัตถุเอฟเฟกต์: คลื่นกระแทก ระเบิด สายฟ้า รอยฟัน ลำแสง ลูกพลัง ฯลฯ
 *   เอฟเฟกต์หน้าจอ: แฟลช, Impact Frame, เส้นความเร็ว, ย้อมสี, แถบดำแบบหนัง
 *
 * วัตถุเอฟเฟกต์ใหม่: B.fx.add({ layer, dur, update(dt,B), draw(ctx,B) })
 *   layer = 'bg' (หลังฉาก) | 'back' (หลังตัวละคร) | 'front' (หน้าตัวละคร) | 'screen' (พิกัดจอ)
 * ========================================================================= */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  class Effects {
    constructor(B) {
      this.B = B;
      this.parts = [];
      this.objs = [];
      this.flashA = 0; this.flashColor = '#ffffff';
      this.impact = 0;            // จำนวนเฟรม Impact Frame ที่เหลือ
      this.impactStyle = 'invert';
      this.speedLines = 0; this.speedFocus = null; this.speedColor = '#ffffff';
      this.tint = { color: '#000000', a: 0, target: 0 };
      this.bars = 0; this.barsTarget = 0;   // แถบดำบน-ล่าง (cinematic)
      this.lights = [];
    }

    add(o) { o.t = 0; o.layer = o.layer || 'front'; this.objs.push(o); return o; }

    // ---------------- update ----------------
    update(dt) {
      const B = this.B;
      // ออร่าของตัวละคร
      for (const f of B.allFighters()) {
        if (f.aura > 0 && !f.hidden && f.alpha > 0.3) this.emitAura(f, dt);
      }
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life += dt;
        if (p.life >= p.max) { this.parts.splice(i, 1); continue; }
        p.vy -= (p.g || 0) * dt;
        const dr = Math.exp(-(p.drag || 0) * dt);
        p.vx *= dr; p.vy *= dr;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.rot !== undefined) p.rot += (p.vr || 0) * dt;
        if (p.kind === 'rock' && p.y < p.size * 0.4) {
          p.y = p.size * 0.4;
          if (p.vy < -80) { p.vy = -p.vy * 0.32; p.vx *= 0.6; p.vr *= 0.6; } else { p.vy = 0; p.vx *= 0.85; p.vr *= 0.8; }
        }
        if (p.pull) { // ถูกดูดเข้าหาจุด (ลูกพลัง Blue)
          const dx = p.pull.x - p.x, dy = p.pull.y - p.y, d = Math.hypot(dx, dy) || 1;
          const s = p.pull.str / Math.max(60, d) * 60;
          p.vx += dx / d * s * dt; p.vy += dy / d * s * dt;
          if (d < 25) p.life = p.max;
        }
      }
      for (let i = this.objs.length - 1; i >= 0; i--) {
        const o = this.objs[i];
        o.t += dt;
        if (o.update) o.update(dt, B, o);
        if (o.dead || (o.dur && o.t >= o.dur)) this.objs.splice(i, 1);
      }
      this.flashA = Math.max(0, this.flashA - dt * 5);
      this.speedLines = Math.max(0, this.speedLines - dt);
      this.tint.a = SB.damp(this.tint.a, this.tint.target, 4, dt);
      this.bars = SB.damp(this.bars, this.barsTarget, 5, dt);
      // แสงจากพลัง (ให้ฉากสะท้อนแสง)
      this.lights.length = 0;
      for (const o of this.objs) if (o.light) {
        const L = typeof o.light === 'function' ? o.light(o) : o.light;
        if (L) this.lights.push(L);
      }
      for (const f of B.allFighters()) if (f.aura > 0.1 && !f.hidden) {
        this.lights.push({ x: f.J.chest[0], y: f.J.chest[1], r: 260 * f.aura + 120, color: f.def.aura || f.def.color, a: 0.35 * f.aura });
      }
    }

    endFrame() { if (this.impact > 0) this.impact--; }

    // ---------------- spawn: อนุภาค ----------------
    part(o) { this.parts.push(Object.assign({ life: 0, vx: 0, vy: 0, layer: 'front' }, o)); }

    hitSpark(x, y, dir, color, power) {
      const R = SB.rng, n = power === 'heavy' ? 22 : power === 'medium' ? 14 : 9;
      const sp = power === 'heavy' ? 1500 : 1000;
      for (let i = 0; i < n; i++) {
        const a = (dir > 0 ? 0 : Math.PI) + R.range(-1.0, 1.0);
        const v = R.range(0.35, 1) * sp;
        this.part({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: R.range(0.12, 0.3), size: R.range(3, 6), color: i % 3 === 0 ? '#ffffff' : color, drag: 6, g: 600 });
      }
      this.part({ kind: 'dot', x, y, max: 0.16, size: power === 'heavy' ? 190 : 120, color: '#ffffff' });
      this.part({ kind: 'dot', x, y, max: 0.25, size: power === 'heavy' ? 260 : 160, color });
      this.add({ layer: 'front', dur: 0.18, draw: (ctx, B, o) => this.drawStar(ctx, x, y, (power === 'heavy' ? 120 : 75) * (0.6 + o.t / 0.18), color, 1 - o.t / 0.18, dir) });
      if (power !== 'light') this.ring(x, y, power === 'heavy' ? 170 : 110, color, 0.22, 10);
    }

    blockSpark(x, y, dir, color) {
      const R = SB.rng;
      for (let i = 0; i < 10; i++) {
        const a = (dir > 0 ? Math.PI : 0) + R.range(-1.2, 1.2);
        const v = R.range(400, 900);
        this.part({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 200, max: R.range(0.15, 0.3), size: 3, color: i % 2 ? '#ffffff' : color, drag: 5, g: 1200 });
      }
      this.part({ kind: 'dot', x, y, max: 0.14, size: 120, color });
      this.add({ layer: 'front', dur: 0.16, draw: (ctx, B, o) => this.drawHex(ctx, x, y, 46 + o.t * 160, color, 1 - o.t / 0.16) });
    }

    dust(x, y, n, spread, dirX, color) {
      const R = SB.rng;
      for (let i = 0; i < n; i++) {
        const vx = (dirX || 0) * R.range(100, 500) + R.range(-1, 1) * spread;
        this.part({ kind: 'dust', layer: R.chance(0.5) ? 'front' : 'back', x: x + R.range(-20, 20), y: y + R.range(0, 15), vx, vy: R.range(20, 160), max: R.range(0.6, 1.3), size: R.range(20, 44), grow: R.range(60, 120), color: color || '#8a7f78', drag: 2.5 });
      }
    }

    debris(x, y, n, power, dirX) {
      const R = SB.rng;
      for (let i = 0; i < n; i++) {
        const verts = [];
        const k = R.int(5, 7);
        for (let j = 0; j < k; j++) verts.push(R.range(0.6, 1));
        const sz = R.range(6, 18) * (power > 1.5 ? 1.4 : 1);
        this.part({ kind: 'rock', layer: R.chance(0.7) ? 'front' : 'back', x: x + R.range(-20, 20), y: y + 6, vx: (dirX || R.sign()) * R.range(80, 600) * power * (dirX ? 1 : R.range(0.2, 1)), vy: R.range(400, 1100) * power, g: 2400, max: R.range(1.2, 2.2), size: sz, rot: R.range(0, TAU), vr: R.range(-14, 14), verts, color: R.pick(['#3b3430', '#4a403a', '#2b2522', '#5a4d44']) });
      }
    }

    smoke(x, y, n, color, rise) {
      const R = SB.rng;
      for (let i = 0; i < n; i++) {
        this.part({ kind: 'smoke', layer: R.chance(0.5) ? 'front' : 'back', x: x + R.range(-30, 30), y: y + R.range(-10, 30), vx: R.range(-60, 60), vy: R.range(30, 140) * (rise || 1), max: R.range(0.8, 1.6), size: R.range(24, 50), grow: R.range(40, 90), color: color || '#1a1020', drag: 1.5 });
      }
    }

    emitAura(f, dt) {
      const R = SB.rng, J = f.J, col = f.def.aura || f.def.color;
      const rate = 60 * f.aura;
      f._auraAcc = (f._auraAcc || 0) + rate * dt;
      while (f._auraAcc > 1) {
        f._auraAcc -= 1;
        const pts = [J.hip, J.chest, J.headC, J.footF, J.footB, J.handF, J.handB, J.neck];
        const p = R.pick(pts);
        const style = f.def.auraStyle || 'flame';
        if (style === 'smoke') {
          this.part({ kind: 'smoke', layer: R.chance(0.6) ? 'back' : 'front', x: p[0] + R.range(-22, 22), y: p[1] + R.range(-10, 10), vx: R.range(-40, 40), vy: R.range(120, 300) * f.aura, max: R.range(0.5, 0.9), size: R.range(14, 26), grow: 30, color: R.chance(0.3) ? col : (f.def.auraDark || '#120820'), drag: 1, add: false });
          if (R.chance(0.4)) this.part({ kind: 'dot', layer: 'front', x: p[0] + R.range(-25, 25), y: p[1], vx: 0, vy: R.range(150, 350), max: R.range(0.3, 0.6), size: R.range(10, 22), color: col });
        } else {
          this.part({ kind: 'flame', layer: R.chance(0.5) ? 'back' : 'front', x: p[0] + R.range(-24, 24), y: p[1] + R.range(-8, 8), vx: R.range(-30, 30), vy: R.range(200, 420) * (0.5 + f.aura * 0.5), max: R.range(0.3, 0.6), size: R.range(16, 30), color: col, drag: 1 });
        }
      }
    }

    // อนุภาคพุ่งเข้าหาจุด (ชาร์จพลัง)
    chargeIn(x, y, color, n, radius) {
      const R = SB.rng;
      for (let i = 0; i < n; i++) {
        const a = R.range(0, TAU), r = R.range(radius * 0.6, radius);
        const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r;
        const t = R.range(0.25, 0.45);
        this.part({ kind: 'spark', x: sx, y: sy, vx: (x - sx) / t, vy: (y - sy) / t, max: t, size: R.range(2, 4), color });
      }
    }

    embers(x, y, n, color) {
      const R = SB.rng;
      for (let i = 0; i < n; i++) this.part({ kind: 'dot', x: x + R.range(-40, 40), y: y + R.range(-20, 20), vx: R.range(-200, 200), vy: R.range(100, 600), g: 300, drag: 1.5, max: R.range(0.5, 1.2), size: R.range(8, 18), color });
    }

    // ---------------- spawn: วัตถุ ----------------
    ring(x, y, r, color, dur, width, flat) {
      return this.add({ layer: 'front', dur, draw: (ctx, B, o) => {
        const k = SB.ease.outCubic(o.t / dur);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = SB.rgba(color, (1 - k) * 0.9);
        ctx.lineWidth = width * (1 - k) + 1;
        ctx.beginPath();
        if (flat) ctx.ellipse(x, -y, r * k, r * k * 0.18, 0, 0, TAU); else ctx.arc(x, -y, r * k, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } });
    }

    shockwave(x, y, r, color, dur) {
      this.ring(x, y, r, color, dur || 0.5, 26);
      this.ring(x, y, r * 0.7, '#ffffff', (dur || 0.5) * 0.7, 12);
      this.ring(x, Math.max(4, y * 0.1), r * 1.6, color, (dur || 0.5) * 1.2, 18, true);
    }

    explosion(x, y, size, color, color2) {
      const B = this.B, R = SB.rng;
      color2 = color2 || '#ffffff';
      this.add({ layer: 'front', dur: 0.9, light: (o) => ({ x, y, r: size * 3, color, a: 1 - o.t / 0.9 }), draw: (ctx, B2, o) => {
        const k = o.t / 0.9;
        const r = size * (0.4 + SB.ease.outExpo(Math.min(1, o.t / 0.35)) * 0.9);
        SB.drawGlow(ctx, x, -y, r * 2.8, color, (1 - k) * 0.9);
        SB.drawGlow(ctx, x, -y, r * 1.5, color2, (1 - k) * (1 - k));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = SB.rgba(color2, Math.max(0, 0.9 - k * 1.6));
        ctx.beginPath(); ctx.arc(x, -y, r * 0.7, 0, TAU); ctx.fill();
        ctx.restore();
      } });
      this.shockwave(x, y, size * 2.2, color, 0.6);
      for (let i = 0; i < 26; i++) {
        const a = R.range(0, TAU), v = R.range(300, 1400);
        this.part({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: R.range(0.2, 0.5), size: R.range(3, 7), color: i % 2 ? color : color2, drag: 4 });
      }
      this.smoke(x, y, 10, '#2a2228', 1.4);
      if (y < 120) { this.debris(x, 0, 16, 1.3); this.dust(x, 0, 14, 400); }
      B.flash(color2, 0.5);
    }

    lightning(x1, y1, x2, y2, color, dur, width) {
      const R = SB.rng;
      const seed = R.range(0, 1000);
      return this.add({ layer: 'front', dur: dur || 0.25, light: { x: (x1 + x2) / 2, y: (y1 + y2) / 2, r: 300, color, a: 0.6 }, draw: (ctx, B, o) => {
        const k = 1 - o.t / (dur || 0.25);
        const frame = Math.floor(B.time * 30);
        const pts = SB.boltPoints(x1, y1, x2, y2, seed + frame * 7.3, 10);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], -pts[0][1]); for (const p of pts) ctx.lineTo(p[0], -p[1]); };
        path(); ctx.strokeStyle = SB.rgba(color, 0.35 * k); ctx.lineWidth = (width || 6) * 4; ctx.stroke();
        path(); ctx.strokeStyle = SB.rgba(color, 0.9 * k); ctx.lineWidth = (width || 6) * 1.6; ctx.stroke();
        path(); ctx.strokeStyle = SB.rgba('#ffffff', k); ctx.lineWidth = (width || 6) * 0.6; ctx.stroke();
        // กิ่งย่อย
        const mid = pts[Math.floor(pts.length / 2)];
        const br = SB.boltPoints(mid[0], mid[1], mid[0] + (SB.hash(seed + frame) - 0.5) * 200, mid[1] + (SB.hash(seed + frame + 3) - 0.5) * 200, seed + frame, 5);
        ctx.beginPath(); ctx.moveTo(br[0][0], -br[0][1]); for (const p of br) ctx.lineTo(p[0], -p[1]);
        ctx.strokeStyle = SB.rgba(color, 0.7 * k); ctx.lineWidth = (width || 6) * 0.7; ctx.stroke();
        ctx.restore();
      } });
    }

    // รอยฟันโค้ง (crescent)
    slash(x, y, angle, radius, color, dir, sweep, dur) {
      dur = dur || 0.22; sweep = sweep || 2.2;
      return this.add({ layer: 'front', dur, draw: (ctx, B, o) => {
        const k = o.t / dur;
        const grow = SB.ease.outExpo(Math.min(1, k * 2.5));
        const a0 = -angle - sweep / 2 * dir, a1 = a0 + sweep * grow * dir;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let w = 0; w < 3; w++) {
          ctx.beginPath();
          ctx.arc(x, -y, radius - w * 6, Math.min(a0, a1), Math.max(a0, a1));
          ctx.strokeStyle = w === 2 ? SB.rgba('#ffffff', 1 - k) : SB.rgba(color, (1 - k) * (0.5 + w * 0.2));
          ctx.lineWidth = (w === 0 ? 26 : w === 1 ? 14 : 5) * (1 - k * 0.6);
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      } });
    }

    // เส้นตรงฟันผ่าน (ฟันเร็ว)
    slashLine(x1, y1, x2, y2, color, dur) {
      dur = dur || 0.25;
      return this.add({ layer: 'front', dur, draw: (ctx, B, o) => {
        const k = o.t / dur;
        const g = SB.ease.outExpo(Math.min(1, k * 3));
        const ex = x1 + (x2 - x1) * g, ey = y1 + (y2 - y1) * g;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.strokeStyle = SB.rgba(color, 0.6 * (1 - k)); ctx.lineWidth = 22 * (1 - k);
        ctx.beginPath(); ctx.moveTo(x1, -y1); ctx.lineTo(ex, -ey); ctx.stroke();
        ctx.strokeStyle = SB.rgba('#ffffff', 1 - k); ctx.lineWidth = 5 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(x1, -y1); ctx.lineTo(ex, -ey); ctx.stroke();
        ctx.restore();
      } });
    }

    // ---------------- helpers การวาด ----------------
    drawStar(ctx, x, y, r, color, a, dir) {
      if (a <= 0) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.translate(x, -y); ctx.rotate(dir > 0 ? 0 : Math.PI);
      const n = 8;
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const ang = (i / (n * 2)) * TAU;
        const rr = i % 2 === 0 ? r * (i % 4 === 0 ? 1 : 0.6) : r * 0.16;
        ctx.lineTo(Math.cos(ang) * rr * (Math.cos(ang) > 0 ? 1.4 : 0.8), Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = SB.rgba(color, a * 0.8); ctx.fill();
      ctx.scale(0.5, 0.5); ctx.fillStyle = SB.rgba('#ffffff', a); ctx.fill();
      ctx.restore();
    }

    drawHex(ctx, x, y, r, color, a) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = SB.rgba(color, a); ctx.lineWidth = 6;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const an = i / 6 * TAU + 0.5; ctx.lineTo(x + Math.cos(an) * r, -y + Math.sin(an) * r); }
      ctx.stroke(); ctx.restore();
    }

    drawParts(ctx, layer) {
      for (const p of this.parts) {
        if (p.layer !== layer) continue;
        const k = p.life / p.max;
        switch (p.kind) {
          case 'spark': {
            const len = Math.min(80, Math.hypot(p.vx, p.vy) * 0.035) + 4;
            const sp = Math.hypot(p.vx, p.vy) || 1;
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            ctx.strokeStyle = SB.rgba(p.color, 1 - k); ctx.lineWidth = p.size * (1 - k * 0.5);
            ctx.beginPath(); ctx.moveTo(p.x, -p.y); ctx.lineTo(p.x - p.vx / sp * len, -(p.y - p.vy / sp * len)); ctx.stroke();
            ctx.restore();
            break;
          }
          case 'dot':
            SB.drawGlow(ctx, p.x, -p.y, p.size * (1 - k * 0.5), p.color, 1 - k);
            break;
          case 'flame':
            SB.drawGlow(ctx, p.x, -p.y, p.size * (1.2 - k), p.color, (1 - k) * 0.8);
            break;
          case 'dust':
          case 'smoke': {
            const r = p.size + p.grow * k;
            ctx.fillStyle = SB.rgba(p.color, (p.kind === 'dust' ? 0.45 : 0.7) * (1 - k) * Math.min(1, k * 8));
            ctx.beginPath(); ctx.arc(p.x, -p.y, r, 0, TAU); ctx.fill();
            break;
          }
          case 'rock': {
            ctx.save(); ctx.translate(p.x, -p.y); ctx.rotate(p.rot);
            ctx.globalAlpha = Math.min(1, (1 - k) * 3);
            ctx.beginPath();
            const n = p.verts.length;
            for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.lineTo(Math.cos(a) * p.size * p.verts[i], Math.sin(a) * p.size * p.verts[i]); }
            ctx.closePath(); ctx.fillStyle = p.color; ctx.fill();
            ctx.strokeStyle = 'rgba(255,190,140,0.25)'; ctx.lineWidth = 2; ctx.stroke();
            ctx.restore();
            break;
          }
        }
      }
    }

    drawObjs(ctx, layer) {
      for (const o of this.objs) if (o.layer === layer && o.draw) o.draw(ctx, this.B, o);
    }

    // เอฟเฟกต์ระดับจอ (เรียกหลังวาดโลกเสร็จ, พิกัดจอ)
    drawScreen(ctx) {
      const W = SB.W, H = SB.H, B = this.B;
      this.drawObjs(ctx, 'screen');
      if (this.tint.a > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = SB.rgba(this.tint.color, this.tint.a); ctx.fillRect(0, 0, W, H); ctx.restore();
      }
      if (this.speedLines > 0) this.drawSpeedLines(ctx);
      // vignette
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (this.bars > 0.002) {
        const h = this.bars * H * 0.11;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
      }
      if (this.flashA > 0.01) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = SB.rgba(this.flashColor, Math.min(1, this.flashA)); ctx.fillRect(0, 0, W, H); ctx.restore();
      }
      void B;
    }

    drawSpeedLines(ctx) {
      const W = SB.W, H = SB.H, B = this.B;
      const f = this.speedFocus ? B.cam.toScreen(this.speedFocus[0], this.speedFocus[1]) : [W / 2, H / 2];
      const frame = Math.floor(B.time * 30);
      const a = Math.min(1, this.speedLines * 3);
      ctx.save();
      ctx.fillStyle = SB.rgba(this.speedColor, 0.5 * a);
      for (let i = 0; i < 70; i++) {
        const h1 = SB.hash(i * 3.1 + frame * 0.77), h2 = SB.hash(i * 7.7 + frame * 1.31);
        const ang = (i / 70) * TAU + h1 * 0.08;
        const r0 = 330 + h2 * 260, r1 = 1500;
        const wd = 0.004 + h1 * 0.01;
        ctx.beginPath();
        ctx.moveTo(f[0] + Math.cos(ang) * r0, f[1] + Math.sin(ang) * r0);
        ctx.lineTo(f[0] + Math.cos(ang - wd) * r1, f[1] + Math.sin(ang - wd) * r1);
        ctx.lineTo(f[0] + Math.cos(ang + wd) * r1, f[1] + Math.sin(ang + wd) * r1);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // จุดของสายฟ้า (ซิกแซก)
  SB.boltPoints = function (x1, y1, x2, y2, seed, n) {
    const pts = [[x1, y1]];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const off = (SB.hash(seed + i * 13.37) - 0.5) * L * 0.22;
      pts.push([x1 + dx * t + nx * off, y1 + dy * t + ny * off]);
    }
    pts.push([x2, y2]);
    return pts;
  };

  SB.Effects = Effects;
})(window.SB);
