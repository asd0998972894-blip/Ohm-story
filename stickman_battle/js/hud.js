/* =========================================================================
 * hud.js : แถบพลังชีวิต + ชื่อ + การ์ด VS ตอนเปิด + ข้อความผู้ชนะ
 * (ไม่มีซับไตเติล ไม่มีบทพูด ตามที่กำหนด)
 * ========================================================================= */
(function (SB) {
  'use strict';

  class HUD {
    constructor(B) {
      this.B = B;
      this.shown = { L: 100, R: 100 };   // ค่าที่แสดง (ไหลลงอย่างนุ่ม)
      this.lag = { L: 100, R: 100 };     // แถบสีขาวที่ตามหลัง
      this.alpha = 0;
      this.banner = null;                // ข้อความใหญ่กลางจอ
    }

    update(dt) {
      const B = this.B;
      for (const s of ['L', 'R']) {
        const f = B[s];
        this.shown[s] = SB.damp(this.shown[s], f.hp, 14, dt);
        this.lag[s] = this.lag[s] > this.shown[s] ? SB.damp(this.lag[s], this.shown[s], 2.5, dt) : this.shown[s];
      }
      this.alpha = SB.damp(this.alpha, this.hideBars ? 0 : 1, 4, dt);
      if (this.banner) this.banner.t += dt;
    }

    showBanner(text, color, sub) { this.banner = { text, color: color || '#ffffff', sub, t: 0 }; }

    draw(ctx) {
      const B = this.B, W = SB.W;
      if (this.alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        const y = 150, bw = 410, bh = 26;
        for (const s of ['L', 'R']) {
          const f = B[s], col = f.def.color;
          const x = s === 'L' ? 70 : W - 70 - bw;
          // กรอบเอียง
          ctx.save();
          ctx.translate(x, y);
          ctx.transform(1, 0, s === 'L' ? -0.25 : 0.25, 1, 0, 0);
          ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(-6, -6, bw + 12, bh + 12);
          const wl = bw * this.lag[s] / 100, ws = bw * this.shown[s] / 100;
          ctx.fillStyle = '#ffffff';
          if (s === 'L') ctx.fillRect(0, 0, wl, bh); else ctx.fillRect(bw - wl, 0, wl, bh);
          const g = ctx.createLinearGradient(0, 0, 0, bh); g.addColorStop(0, SB.rgba(col, 1)); g.addColorStop(1, SB.rgba(col, 0.55));
          ctx.fillStyle = g;
          if (s === 'L') ctx.fillRect(0, 0, ws, bh); else ctx.fillRect(bw - ws, 0, ws, bh);
          ctx.restore();
          ctx.font = '900 38px "Arial Black", Impact, sans-serif';
          ctx.textAlign = s === 'L' ? 'left' : 'right';
          ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
          const nx = s === 'L' ? x - 6 : x + bw + 6;
          ctx.strokeText(f.def.short, nx, y - 18); ctx.fillText(f.def.short, nx, y - 18);
          ctx.fillStyle = col; ctx.fillRect(s === 'L' ? nx : nx - 60, y - 10, 60, 4);
        }
        ctx.restore();
      }
      const bn = this.banner;
      if (bn) {
        const k = Math.min(1, bn.t / 0.25);
        const sc = 1 + (1 - SB.ease.outBack(k)) * 0.6;
        ctx.save();
        ctx.translate(W / 2, SB.H * 0.34);
        ctx.scale(sc, sc);
        ctx.globalAlpha = k;
        ctx.textAlign = 'center';
        ctx.font = '900 150px "Arial Black", Impact, sans-serif';
        ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.strokeText(bn.text, 0, 0);
        ctx.fillStyle = bn.color; ctx.fillText(bn.text, 0, 0);
        if (bn.sub) {
          ctx.font = '900 64px "Arial Black", Impact, sans-serif';
          ctx.lineWidth = 10; ctx.strokeText(bn.sub, 0, 95); ctx.fillStyle = '#ffffff'; ctx.fillText(bn.sub, 0, 95);
        }
        ctx.restore();
      }
    }
  }

  // การ์ด VS ตอนเปิด (วัตถุเอฟเฟกต์ชั้นจอ)
  SB.vsCard = function (B, dur) {
    const L = B.L.def, R = B.R.def, W = SB.W, H = SB.H;
    return B.fx.add({ layer: 'screen', dur, draw: (ctx, B2, o) => {
      const tin = SB.ease.outExpo(Math.min(1, o.t / 0.35));
      const tout = o.t > dur - 0.3 ? SB.ease.inQuad((o.t - (dur - 0.3)) / 0.3) : 0;
      ctx.save();
      const slide = (1 - tin) * W + tout * W;
      // แถบซ้าย
      ctx.fillStyle = SB.rgba(L.color, 0.85);
      ctx.beginPath(); ctx.moveTo(-slide, H * 0.44); ctx.lineTo(W * 0.62 - slide, H * 0.44); ctx.lineTo(W * 0.56 - slide, H * 0.5); ctx.lineTo(-slide, H * 0.5); ctx.fill();
      ctx.fillStyle = SB.rgba(R.color, 0.85);
      ctx.beginPath(); ctx.moveTo(W * 0.44 + slide, H * 0.5); ctx.lineTo(W + slide, H * 0.5); ctx.lineTo(W + slide, H * 0.56); ctx.lineTo(W * 0.38 + slide, H * 0.56); ctx.fill();
      ctx.font = '900 54px "Arial Black", Impact, sans-serif';
      ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
      ctx.textAlign = 'left'; ctx.strokeText(L.name, 40 - slide, H * 0.44 - 20); ctx.fillText(L.name, 40 - slide, H * 0.44 - 20);
      ctx.textAlign = 'right'; ctx.strokeText(R.name, W - 40 + slide, H * 0.56 + 70); ctx.fillText(R.name, W - 40 + slide, H * 0.56 + 70);
      // VS
      const vs = SB.ease.outBack(Math.min(1, Math.max(0, (o.t - 0.15) / 0.3)));
      ctx.globalAlpha = 1 - tout;
      ctx.translate(W / 2, H * 0.5); ctx.scale(vs, vs); ctx.rotate(-0.12);
      ctx.font = 'italic 900 190px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.strokeText('VS', 0, 60);
      const g = ctx.createLinearGradient(-100, -60, 100, 60); g.addColorStop(0, L.color); g.addColorStop(1, R.color);
      ctx.fillStyle = g; ctx.fillText('VS', 0, 60);
      ctx.restore();
    } });
  };

  SB.HUD = HUD;
})(window.SB);
