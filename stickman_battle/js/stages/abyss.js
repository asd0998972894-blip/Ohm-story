/* ฉาก: มิติแห่งความมืด (เกาะหินลอย หมอกม่วง พื้นหินดำมีรอยแสง) */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  class Abyss extends SB.StageBase {
    constructor(B) {
      super(B, { half: 900, seed: 4411 });
      this.groundTop = '#1a1224'; this.groundBottom = '#050308';
      this.lineColor = 'rgba(170,110,255,0.45)';
      const R = this.rng;
      this.makeLayer(0.12, 5200, 1000, (g, w, h) => {
        for (let i = 0; i < 26; i++) {
          const x = R.range(0, w), bh = R.range(300, 900), bw = R.range(40, 120);
          g.fillStyle = '#1d1030';
          g.beginPath(); g.moveTo(x - bw, h); g.lineTo(x - bw * 0.2, h - bh); g.lineTo(x + bw * 0.1, h - bh * 0.92); g.lineTo(x + bw, h); g.fill();
        }
      });
      this.makeLayer(0.4, 5200, 1300, (g, w, h) => {
        for (let i = 0; i < 18; i++) {
          const x = R.range(0, w), bh = R.range(400, 1200), bw = R.range(60, 160);
          g.fillStyle = '#0f0819';
          g.beginPath(); g.moveTo(x - bw, h); g.lineTo(x - bw * 0.3, h - bh); g.lineTo(x + bw * 0.2, h - bh * 0.85); g.lineTo(x + bw, h); g.fill();
          g.strokeStyle = 'rgba(160,90,255,0.35)'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - bw * 0.3, h - bh); g.lineTo(x - bw * 0.1, h - bh * 0.5); g.lineTo(x - bw * 0.4, h - bh * 0.2); g.stroke();
        }
      });
      this.rocks = Array.from({ length: 9 }, (_, i) => ({ x: R.range(-2200, 2200), y: R.range(500, 1300), s: R.range(0.5, 1.5), p: R.range(0.2, 0.6), ph: i * 1.3 }));
      this.veins = Array.from({ length: 30 }, () => ({ x: R.range(-1800, 1800), l: R.range(60, 200), d: R.sign() }));
    }

    drawSky(ctx) {
      const W = SB.W, H = SB.H, t = this.B.time, cam = this.B.cam;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#030107'); g.addColorStop(0.5, '#1a0b2e'); g.addColorStop(0.8, '#3b1660'); g.addColorStop(1, '#0a0410');
      ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
      // ดวงจันทร์ม่วง
      const mx = W * 0.3 - cam.x * 0.02, my = H * 0.22;
      SB.drawGlow(ctx, mx, my, 460, '#8a3cff', 0.45);
      ctx.fillStyle = '#c7a6ff'; ctx.beginPath(); ctx.arc(mx, my, 110, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a0b2e'; ctx.beginPath(); ctx.arc(mx + 40, my - 20, 100, 0, TAU); ctx.fill();
      // ดาว
      for (let i = 0; i < 90; i++) {
        const x = SB.hash(i * 2.3) * W, y = SB.hash(i * 5.1) * H * 0.6;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(210,180,255,${0.6 * tw})`; ctx.fillRect(x, y, 2, 2);
      }
      // เกาะหินลอย
      for (const r of this.rocks) {
        const x = W / 2 + (r.x - cam.x * r.p) * cam.z * (0.45 + 0.55 * r.p);
        const y = H * 0.5 - r.y * 0.5 + Math.sin(t * 0.8 + r.ph) * 18 + cam.y * cam.z * r.p * 0.5;
        ctx.save(); ctx.translate(x, y); ctx.scale(r.s, r.s);
        ctx.fillStyle = '#120a1e';
        ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(40, 60); ctx.lineTo(10, 130); ctx.lineTo(-30, 70); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(170,110,255,0.35)'; ctx.fillRect(-90, -3, 180, 4);
        ctx.restore();
      }
    }

    drawAtmos(ctx) {
      const W = SB.W, H = SB.H, t = this.B.time, cam = this.B.cam;
      const gy = H * 0.5 + cam.y * cam.z;
      for (let i = 0; i < 5; i++) {
        const y = gy - 120 - i * 130;
        const off = ((t * (15 + i * 6)) % 800);
        ctx.fillStyle = `rgba(120,60,200,${0.07 + i * 0.015})`;
        for (let k = -1; k < 3; k++) { ctx.beginPath(); ctx.ellipse(k * 800 + off - 200, y, 520, 60, 0, 0, TAU); ctx.fill(); }
      }
      for (let i = 0; i < 45; i++) {
        const h1 = SB.hash(i * 9.7), h2 = SB.hash(i * 3.3);
        const x = h1 * W, y = H - ((t * (40 + h2 * 60) + h2 * H) % H);
        SB.drawGlow(ctx, x + Math.sin(t + i) * 20, y, 10 + h1 * 10, '#a46bff', 0.5);
      }
    }

    drawWorldBack(ctx, v) {
      for (const side of [-1, 1]) {
        const wx = side * (this.half + 70);
        if ((side < 0 && v.x0 > wx + 400) || (side > 0 && v.x1 < wx - 400)) continue;
        const x0 = side < 0 ? wx - 600 : wx;
        ctx.fillStyle = '#0b0614';
        ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + (side < 0 ? 0 : 0), -1600); ctx.lineTo(x0 + 600, -1700); ctx.lineTo(x0 + 600, 0); ctx.fill();
        ctx.fillStyle = 'rgba(160,90,255,0.4)'; ctx.fillRect(side < 0 ? wx - 4 : wx, -1500, 4, 1500);
        this.drawWallMarks(ctx, wx, side);
      }
    }

    drawGroundDetail(ctx, v) {
      const t = this.B.time;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const vn of this.veins) {
        if (vn.x < v.x0 - 200 || vn.x > v.x1 + 200) continue;
        const a = 0.25 + 0.2 * Math.sin(t * 2 + vn.x);
        ctx.strokeStyle = `rgba(160,90,255,${a})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(vn.x, 4); ctx.lineTo(vn.x + vn.d * vn.l * 0.4, 40); ctx.lineTo(vn.x + vn.d * vn.l * 0.2, 90); ctx.lineTo(vn.x + vn.d * vn.l, 150); ctx.stroke();
      }
      ctx.restore();
    }
  }

  SB.registerStage({ id: 'abyss', name: 'มิติแห่งความมืด (Shadow Realm)', create: (B) => new Abyss(B) });
})(window.SB);
