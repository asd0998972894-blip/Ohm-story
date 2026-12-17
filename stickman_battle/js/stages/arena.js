/* ฉาก: ลานประลองโบราณยามค่ำคืน (โคลอสเซียม คบเพลิง พื้นหิน) */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  class Arena extends SB.StageBase {
    constructor(B) {
      super(B, { half: 900, seed: 909 });
      this.groundTop = '#4a3a2c'; this.groundBottom = '#120d09';
      this.lineColor = 'rgba(255,210,150,0.35)';
      const R = this.rng;
      this.makeLayer(0.14, 5200, 900, (g, w, h) => {
        g.fillStyle = '#1b1a2c';
        for (let x = 0; x < w; x += 260) { const bh = R.range(120, 320); g.beginPath(); g.moveTo(x, h); g.lineTo(x + 130, h - bh); g.lineTo(x + 260, h); g.fill(); }
      });
      // ผนังโคลอสเซียมมีซุ้มโค้ง
      this.makeLayer(0.38, 5200, 1000, (g, w, h) => {
        g.fillStyle = '#2a2230'; g.fillRect(0, h - 760, w, 760);
        for (let row = 0; row < 3; row++) {
          const y = h - 140 - row * 220;
          for (let x = 40; x < w; x += 150) {
            if (row === 2 && R.chance(0.3)) continue;
            g.fillStyle = '#0d0a10';
            g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 110); g.arc(x + 45, y - 110, 45, Math.PI, 0); g.lineTo(x + 90, y); g.fill();
          }
          g.fillStyle = '#3b3140'; g.fillRect(0, y + 2, w, 16);
        }
        for (let x = 0; x < w; x += 300) { if (R.chance(0.4)) { g.fillStyle = '#05040a'; g.beginPath(); g.moveTo(x, h - 760); g.lineTo(x + 40, h - 560); g.lineTo(x + 140, h - 700); g.lineTo(x + 160, h - 760); g.fill(); } }
      });
      this.torches = [-820, -420, 0, 420, 820].map((x) => ({ x }));
    }

    drawSky(ctx) {
      const W = SB.W, H = SB.H, t = this.B.time;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#04060f'); g.addColorStop(0.5, '#141a35'); g.addColorStop(0.8, '#2b2a4a'); g.addColorStop(1, '#0a0a14');
      ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
      for (let i = 0; i < 120; i++) {
        const x = SB.hash(i * 1.9) * W, y = SB.hash(i * 7.3) * H * 0.55;
        ctx.fillStyle = `rgba(220,230,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))})`; ctx.fillRect(x, y, 2, 2);
      }
      SB.drawGlow(ctx, W * 0.72, H * 0.16, 380, '#9fb8ff', 0.4);
      ctx.fillStyle = '#e8eeff'; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.16, 85, 0, TAU); ctx.fill();
    }

    drawWorldBack(ctx, v) {
      const t = this.B.time;
      for (const tc of this.torches) {
        if (tc.x < v.x0 - 200 || tc.x > v.x1 + 200) continue;
        ctx.fillStyle = '#1a130f'; ctx.fillRect(tc.x - 8, -260, 16, 260);
        ctx.fillStyle = '#2b2018'; ctx.fillRect(tc.x - 22, -275, 44, 20);
        const fl = 0.8 + 0.2 * SB.noise(t * 12 + tc.x);
        SB.drawGlow(ctx, tc.x, -300, 200 * fl, '#ff9a40', 0.55);
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath(); ctx.moveTo(tc.x - 14, -275); ctx.quadraticCurveTo(tc.x + SB.noise(t * 8 + tc.x) * 10, -340 * fl, tc.x + 14, -275); ctx.fill();
      }
      for (const side of [-1, 1]) {
        const wx = side * (this.half + 70);
        if ((side < 0 && v.x0 > wx + 400) || (side > 0 && v.x1 < wx - 400)) continue;
        const x0 = side < 0 ? wx - 600 : wx;
        ctx.fillStyle = '#231b20'; ctx.fillRect(x0, -900, 600, 900);
        ctx.fillStyle = '#2e2429'; for (let y = -900; y < 0; y += 60) ctx.fillRect(x0, y, 600, 4);
        this.drawWallMarks(ctx, wx, side);
      }
    }

    drawGroundDetail(ctx, v) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
      for (let x = Math.floor(v.x0 / 120) * 120; x < v.x1; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 40, 200); ctx.stroke(); }
      for (let y = 40; y < 300; y += 60) { ctx.beginPath(); ctx.moveTo(v.x0, y); ctx.lineTo(v.x1, y); ctx.stroke(); }
    }
  }

  SB.registerStage({ id: 'arena', name: 'ลานประลอง (Arena)', create: (B) => new Arena(B) });
})(window.SB);
