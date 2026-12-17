/* =========================================================================
 * stage.js : ฐานของฉากหลัง (ใช้ร่วมกันทุกฉาก)
 *  - ชั้นภาพ parallax (ไกล/กลาง/ใกล้ เลื่อนช้าเร็วต่างกัน = มีมิติ)
 *  - รอยเสียหายบนพื้น: หลุมระเบิด รอยแตก รอยไหม้ ร่องลึก รอยกระแทกกำแพง
 *  - แสงจากพลังสะท้อนบนพื้นและฉาก
 *
 * เพิ่มฉากใหม่: สร้างไฟล์ใน js/stages/ แล้วเรียก SB.registerStage({ id, name, create(B) })
 *   create คืน object ที่ extends SB.StageBase และเขียน buildLayers / drawSky / drawWorldBack
 * ========================================================================= */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  class StageBase {
    constructor(B, opts) {
      this.B = B;
      this.half = (opts && opts.half) || 900;   // ครึ่งความกว้างลานต่อสู้
      this.decals = [];
      this.wallMarks = [];
      this.layers = [];
      this.rng = new SB.RNG((opts && opts.seed) || 77);  // ตัวสุ่มของฉาก (แยกจากการต่อสู้)
      this.groundTop = '#2a2328';
      this.groundBottom = '#0b090c';
      this.lineColor = 'rgba(255,200,150,0.18)';
      this.reflect = 1;
    }

    // ---------- สร้างชั้น parallax เป็นภาพล่วงหน้า (เร็ว) ----------
    makeLayer(p, w, h, drawFn) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h, this.rng);
      const L = { p, w, h, canvas: c };
      this.layers.push(L);
      return L;
    }

    drawLayer(ctx, L) {
      const cam = this.B.cam, W = SB.W, H = SB.H;
      const z = cam.z * (0.45 + 0.55 * L.p);
      const gy = H * 0.5 + cam.y * cam.z;                 // เส้นพื้นบนจอ
      const base = H * 0.5 + (gy - H * 0.5) * (0.25 + 0.75 * L.p) - (1 - L.p) * 60;
      const sx = W / 2 - cam.x * L.p * z + cam.sx * L.p;
      ctx.drawImage(L.canvas, sx - (L.w / 2) * z, base - L.h * z + cam.sy * L.p, L.w * z, L.h * z);
    }

    // ---------- ลำดับการวาด ----------
    drawBack(ctx) {      // พิกัดจอ
      const cam = this.B.cam, W = SB.W, H = SB.H;
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.rotate(cam.rot + cam.sr); ctx.translate(-W / 2, -H / 2);
      this.drawSky(ctx);
      for (const L of this.layers) this.drawLayer(ctx, L);
      if (this.drawAtmos) this.drawAtmos(ctx);
      ctx.restore();
    }

    drawGround(ctx) {    // พิกัดโลก (หลัง cam.apply)
      const v = this.B.cam.view();
      if (this.drawWorldBack) this.drawWorldBack(ctx, v);
      // พื้น
      const g = ctx.createLinearGradient(0, 0, 0, 900);
      g.addColorStop(0, this.groundTop); g.addColorStop(1, this.groundBottom);
      ctx.fillStyle = g;
      ctx.fillRect(v.x0, 0, v.x1 - v.x0, 2000);
      ctx.fillStyle = this.lineColor;
      ctx.fillRect(v.x0, 0, v.x1 - v.x0, 3);
      if (this.drawGroundDetail) this.drawGroundDetail(ctx, v);
      this.drawDecals(ctx);
      this.drawLights(ctx);
    }

    drawFront(ctx) { if (this.drawWorldFront) this.drawWorldFront(ctx, this.B.cam.view()); }

    // ---------- แสงจากพลังสะท้อนฉาก ----------
    drawLights(ctx) {
      for (const L of this.B.fx.lights) {
        const h = Math.max(0, L.y);
        const k = Math.max(0, 1 - h / 900) * this.reflect;
        if (k <= 0) continue;
        ctx.save();
        ctx.translate(L.x, 0); ctx.scale(1, 0.22);
        SB.drawGlow(ctx, 0, 0, L.r * 1.4, L.color, L.a * k * 0.9);
        ctx.restore();
        // แสงทาบผิวด้านหน้าพื้น
        ctx.save(); ctx.translate(L.x, 30); ctx.scale(1, 0.5);
        SB.drawGlow(ctx, 0, 0, L.r, L.color, L.a * k * 0.3);
        ctx.restore();
      }
    }
    // แสงพลังทาบฉากหลังทั้งหมด (เรียกก่อนวาดตัวละคร)
    drawAmbient(ctx) {
      for (const L of this.B.fx.lights) SB.drawGlow(ctx, L.x, -L.y, L.r * 2.2, L.color, L.a * 0.25);
    }

    // ---------- รอยเสียหาย ----------
    addCrater(x, r, color) {
      const R = this.rng, cracks = [];
      const n = Math.floor(5 + r / 18);
      for (let i = 0; i < n; i++) {
        const dir = R.sign(), pts = [[x + R.range(-r * 0.6, r * 0.6), 0]];
        let px = pts[0][0], py = 0;
        const segs = R.int(3, 6);
        for (let j = 0; j < segs; j++) { px += dir * R.range(10, r * 0.5); py -= R.range(6, r * 0.25); pts.push([px, py]); }
        cracks.push(pts);
      }
      this.decals.push({ type: 'crater', x, r, color: color || '#ff8a3d', cracks, t: this.B.time, rocks: Array.from({ length: 6 }, () => [R.range(-1, 1), R.range(0.3, 1)]) });
      if (this.decals.length > 40) this.decals.shift();
    }
    addScorch(x, r, color) { this.decals.push({ type: 'scorch', x, r, color: color || '#ff7030', t: this.B.time }); }
    addTrench(x0, x1, color) { this.decals.push({ type: 'trench', x0: Math.min(x0, x1), x1: Math.max(x0, x1), color, t: this.B.time }); }
    addWallMark(side, y, r) {
      const R = this.rng, cracks = [];
      for (let i = 0; i < 9; i++) { const a = R.range(0, TAU); const L = R.range(r * 0.8, r * 2.2); cracks.push([a, L, R.range(-0.4, 0.4)]); }
      this.wallMarks.push({ side, y, r, cracks, t: this.B.time });
    }

    drawDecals(ctx) {
      const now = this.B.time;
      for (const d of this.decals) {
        const age = now - d.t;
        if (d.type === 'scorch') {
          ctx.save(); ctx.translate(d.x, 4); ctx.scale(1, 0.25);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, d.r);
          g.addColorStop(0, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, d.r, 0, TAU); ctx.fill(); ctx.restore();
          continue;
        }
        if (d.type === 'trench') {
          const hot = Math.max(0, 1 - age / 4);
          ctx.fillStyle = 'rgba(5,3,8,0.92)';
          ctx.beginPath(); ctx.moveTo(d.x0, 0);
          ctx.quadraticCurveTo((d.x0 + d.x1) / 2, 70, d.x1, 0);
          ctx.lineTo(d.x1, 0); ctx.closePath(); ctx.fill();
          ctx.fillRect(d.x0, 0, d.x1 - d.x0, 24);
          if (hot > 0) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = SB.rgba(d.color || '#b04dff', hot * 0.9); ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(d.x0, 2); ctx.lineTo(d.x1, 2); ctx.stroke();
            ctx.strokeStyle = SB.rgba(d.color || '#b04dff', hot * 0.5); ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(d.x0, 24); ctx.lineTo(d.x1, 24); ctx.stroke();
            ctx.restore();
          }
          continue;
        }
        // crater
        const hot = Math.max(0, 1 - age / 2.5);
        ctx.save();
        ctx.fillStyle = 'rgba(8,6,9,0.9)';
        ctx.beginPath(); ctx.ellipse(d.x, 2, d.r, d.r * 0.28, 0, 0, Math.PI); ctx.fill();
        // ขอบหลุมนูน
        ctx.fillStyle = '#3a3036';
        for (const rk of d.rocks) { ctx.beginPath(); ctx.ellipse(d.x + rk[0] * d.r * 1.1, -2, 9 * rk[1] + 4, 6 * rk[1] + 2, 0, Math.PI, TAU); ctx.fill(); }
        // รอยแตก
        ctx.lineCap = 'round';
        for (const c of d.cracks) {
          ctx.beginPath(); ctx.moveTo(c[0][0], -c[0][1]);
          for (const p of c) ctx.lineTo(p[0], -p[1]);
          ctx.strokeStyle = 'rgba(5,4,6,0.95)'; ctx.lineWidth = 4; ctx.stroke();
          if (hot > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = SB.rgba(d.color, hot * 0.8); ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
        }
        if (hot > 0) { ctx.save(); ctx.translate(d.x, 4); ctx.scale(1, 0.3); SB.drawGlow(ctx, 0, 0, d.r * 1.3, d.color, hot * 0.7); ctx.restore(); }
        ctx.restore();
      }
    }

    drawWallMarks(ctx, wallX, side) {
      for (const m of this.wallMarks) {
        if (m.side !== side) continue;
        const x = wallX, y = -m.y;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.beginPath(); ctx.ellipse(x, y, m.r * 0.5, m.r, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3;
        for (const c of m.cracks) {
          ctx.beginPath(); ctx.moveTo(x, y);
          const mx = x + Math.cos(c[0]) * c[1] * 0.5 * 0.5, my = y + Math.sin(c[0]) * c[1] * 0.5;
          ctx.lineTo(mx + c[2] * 20, my); ctx.lineTo(x + Math.cos(c[0]) * c[1] * 0.5, y + Math.sin(c[0]) * c[1]);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    update(dt) { void dt; }
  }

  // ---------- ตัวช่วยวาดตึกพัง (ใช้หลายฉาก) ----------
  SB.drawRuinedBuilding = function (g, x, base, w, h, R, col, opts) {
    opts = opts || {};
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, base);
    g.lineTo(x, base - h);
    // หลังคาแตก ๆ
    const n = R.int(3, 7);
    for (let i = 1; i <= n; i++) {
      const px = x + (w * i) / n;
      const drop = R.chance(0.5) ? R.range(0, h * 0.35) : R.range(0, h * 0.08);
      g.lineTo(px - w / n * R.range(0.2, 0.8), base - h + drop + R.range(-10, 10));
      g.lineTo(px, base - h + R.range(0, h * 0.25));
    }
    g.lineTo(x + w, base);
    g.closePath();
    g.fill();
    // หน้าต่าง
    if (opts.windows) {
      const cols = Math.max(2, Math.floor(w / 26)), rows = Math.floor(h * 0.7 / 34);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (R.chance(0.35)) continue;
        const wx = x + 8 + c * (w - 16) / cols, wy = base - h * 0.15 - r * 34 - 30;
        if (wy < base - h * 0.85) continue;
        const lit = R.chance(opts.lit || 0.08);
        g.fillStyle = lit ? opts.litColor || 'rgba(255,170,80,0.85)' : opts.winColor || 'rgba(0,0,0,0.45)';
        g.fillRect(wx, wy, (w - 16) / cols * 0.55, 16);
      }
    }
    // รูโหว่/เหล็กเส้น
    if (opts.holes) for (let i = 0; i < R.int(0, 2); i++) {
      const hx = x + R.range(0.2, 0.8) * w, hy = base - R.range(0.3, 0.7) * h, hr = R.range(14, 40);
      g.fillStyle = opts.holeColor || 'rgba(0,0,0,0.6)';
      g.beginPath(); g.ellipse(hx, hy, hr, hr * 0.7, R.range(0, 3), 0, TAU); g.fill();
      g.strokeStyle = 'rgba(120,90,80,0.5)'; g.lineWidth = 2;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + R.range(-hr, hr) * 1.4, hy + R.range(-hr, hr)); g.stroke(); }
    }
    if (opts.rim) { g.fillStyle = opts.rim; g.fillRect(x, base - h, 3, h); }
  };

  SB.StageBase = StageBase;
})(window.SB);
