/* ฉาก: เมืองร้างยามพลบค่ำ (ตึกพัง ถนนแตก ควันไฟ ฟ้าแดงดรามาติก) */
(function (SB) {
  'use strict';
  const TAU = Math.PI * 2;

  class Ruins extends SB.StageBase {
    constructor(B) {
      super(B, { half: 900, seed: 1203 });
      this.groundTop = '#2b2329'; this.groundBottom = '#0a080b';
      this.lineColor = 'rgba(255,160,110,0.28)';
      const R = this.rng;
      // ชั้นไกลมาก: เส้นขอบฟ้า
      this.makeLayer(0.1, 5200, 900, (g, w, h) => {
        let x = 0;
        while (x < w) { const bw = R.range(70, 190), bh = R.range(180, 560); SB.drawRuinedBuilding(g, x, h, bw, bh, R, '#3a1d33', {}); x += bw + R.range(-20, 10); }
        const fog = g.createLinearGradient(0, h - 300, 0, h); fog.addColorStop(0, 'rgba(255,110,80,0)'); fog.addColorStop(1, 'rgba(255,110,80,0.25)');
        g.fillStyle = fog; g.fillRect(0, 0, w, h);
      });
      // ชั้นกลาง: ตึกมีหน้าต่าง
      this.makeLayer(0.32, 5200, 1300, (g, w, h) => {
        let x = 0;
        while (x < w) {
          const bw = R.range(120, 260), bh = R.range(380, 1050);
          SB.drawRuinedBuilding(g, x, h, bw, bh, R, '#1c1020', { windows: true, lit: 0.07, holes: true, winColor: 'rgba(255,120,90,0.08)', rim: 'rgba(255,120,80,0.25)' });
          x += bw + R.range(10, 70);
        }
      });
      // ชั้นใกล้: ซากตึกใหญ่ สีเข้ม
      this.makeLayer(0.62, 5600, 1500, (g, w, h) => {
        let x = 0;
        while (x < w) {
          const bw = R.range(200, 420), bh = R.range(300, 1300);
          if (R.chance(0.75)) SB.drawRuinedBuilding(g, x, h, bw, bh, R, '#0f0910', { windows: true, lit: 0.03, holes: true, winColor: 'rgba(0,0,0,0.5)', rim: 'rgba(255,100,70,0.35)' });
          x += bw + R.range(60, 260);
        }
      });
      // ควันไฟลอยขึ้น (ตำแหน่งคงที่)
      this.smokes = Array.from({ length: 7 }, () => ({ x: R.range(-2400, 2400), p: R.range(0.15, 0.5), s: R.range(0.6, 1.4) }));
      // เศษซากบนพื้น
      this.rubble = Array.from({ length: 26 }, () => ({ x: R.range(-1600, 1600), w: R.range(20, 90), h: R.range(10, 40), c: R.pick(['#231c21', '#2e252a', '#1b1519']) }));
      this.cars = [{ x: -720, flip: 1, tilt: 0.12 }, { x: 1180, flip: -1, tilt: -0.06 }, { x: 640, flip: -1, tilt: 0.0, far: true }];
      this.lamps = [-1050, -300, 420, 1250];
    }

    drawSky(ctx) {
      const W = SB.W, H = SB.H, t = this.B.time;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0d0716'); g.addColorStop(0.35, '#3a1230'); g.addColorStop(0.6, '#8f2a2c'); g.addColorStop(0.75, '#e0603a'); g.addColorStop(1, '#2a0f14');
      ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
      // ดวงอาทิตย์สีเลือด
      const cam = this.B.cam;
      const sx = W * 0.62 - cam.x * 0.03, sy = H * 0.5 + cam.y * cam.z * 0.18 - 80;
      SB.drawGlow(ctx, sx, sy, 520, '#ff6a3a', 0.55);
      ctx.fillStyle = '#ffb07a'; ctx.beginPath(); ctx.arc(sx, sy, 95, 0, TAU); ctx.fill();
      // เมฆเป็นแถบ ๆ เลื่อนช้า
      for (let i = 0; i < 9; i++) {
        const y = 120 + i * 95 + Math.sin(i * 3.1) * 30;
        const x = ((i * 523 + t * (8 + i * 2) - cam.x * 0.05) % (W + 1200)) - 600;
        ctx.fillStyle = i % 2 ? 'rgba(30,10,30,0.55)' : 'rgba(60,18,40,0.45)';
        ctx.beginPath(); ctx.ellipse(x, y, 520 + i * 30, 34 + (i % 3) * 10, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + 700, y + 20, 380, 26, 0, 0, TAU); ctx.fill();
      }
    }

    drawAtmos(ctx) {
      const W = SB.W, H = SB.H, t = this.B.time, cam = this.B.cam;
      // ควันดำลอยเป็นเสา
      for (const s of this.smokes) {
        const bx = W / 2 + (s.x - cam.x * s.p) * cam.z * (0.45 + 0.55 * s.p);
        if (bx < -400 || bx > W + 400) continue;
        const gy = H * 0.5 + cam.y * cam.z * (0.25 + 0.75 * s.p);
        for (let k = 0; k < 9; k++) {
          const ph = (t * 0.12 * s.s + k / 9) % 1;
          const y = gy - 200 - ph * 1100;
          const r = (60 + ph * 220) * s.s;
          ctx.fillStyle = `rgba(20,10,18,${0.35 * (1 - ph)})`;
          ctx.beginPath(); ctx.arc(bx + Math.sin(ph * 6 + s.x) * 60 + ph * 160, y, r, 0, TAU); ctx.fill();
        }
      }
      // หมอกแดงใกล้พื้น
      const gy = H * 0.5 + cam.y * cam.z;
      const fog = ctx.createLinearGradient(0, gy - 500, 0, gy);
      fog.addColorStop(0, 'rgba(255,90,60,0)'); fog.addColorStop(1, 'rgba(255,90,60,0.18)');
      ctx.fillStyle = fog; ctx.fillRect(-200, gy - 500, W + 400, 500);
      // เถ้าลอย
      for (let i = 0; i < 40; i++) {
        const h1 = SB.hash(i * 1.7), h2 = SB.hash(i * 4.3);
        const x = ((h1 * W * 1.5 + t * (20 + h2 * 40)) % (W + 100)) - 50;
        const y = ((h2 * H - t * (30 + h1 * 50)) % H + H) % H;
        ctx.fillStyle = `rgba(255,${140 + h1 * 80 | 0},90,${0.3 + h2 * 0.5})`;
        ctx.fillRect(x, y, 3 + h1 * 3, 3 + h1 * 3);
      }
    }

    drawWorldBack(ctx, v) {
      // กำแพงตึกพังที่ขอบลาน (โดนกระแทกได้)
      for (const side of [-1, 1]) {
        const wx = side * (this.half + 70);
        if ((side < 0 && v.x0 > wx + 400) || (side > 0 && v.x1 < wx - 400)) continue;
        const x0 = side < 0 ? wx - 700 : wx;
        ctx.fillStyle = '#140d13';
        ctx.beginPath();
        ctx.moveTo(x0, 0); ctx.lineTo(x0, -1500);
        ctx.lineTo(x0 + 700, -1200 - (side < 0 ? 220 : 0)); ctx.lineTo(x0 + 700, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,110,70,0.25)'; ctx.fillRect(side < 0 ? wx - 4 : wx, -1300, 4, 1300);
        for (let r = 0; r < 14; r++) for (let c = 0; c < 6; c++) {
          if (SB.hash(r * 7 + c * 13 + side) < 0.3) continue;
          ctx.fillStyle = SB.hash(r * 3 + c + side * 9) < 0.06 ? 'rgba(255,160,80,0.7)' : 'rgba(0,0,0,0.5)';
          ctx.fillRect(x0 + 60 + c * 105, -140 - r * 85, 50, 40);
        }
        this.drawWallMarks(ctx, wx, side);
      }
      // เสาไฟงอ ๆ
      for (const lx of this.lamps) {
        if (lx < v.x0 - 100 || lx > v.x1 + 100) continue;
        ctx.strokeStyle = '#120c11'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, -330); ctx.quadraticCurveTo(lx + 10, -380, lx + 70, -370); ctx.stroke();
        const fl = 0.5 + 0.5 * SB.noise(this.B.time * 9 + lx);
        if (fl > 0.25) SB.drawGlow(ctx, lx + 72, -362, 80, '#ffb070', 0.5 * fl);
      }
      // รถพัง
      for (const c of this.cars) {
        if (c.x < v.x0 - 300 || c.x > v.x1 + 300) continue;
        ctx.save(); ctx.translate(c.x, 0); ctx.rotate(c.tilt); ctx.scale(c.flip * (c.far ? 0.8 : 1), c.far ? 0.8 : 1);
        ctx.fillStyle = c.far ? '#1a1218' : '#100b0f';
        ctx.beginPath(); ctx.moveTo(-120, -12); ctx.lineTo(-115, -60); ctx.lineTo(-60, -65); ctx.lineTo(-30, -105); ctx.lineTo(55, -105); ctx.lineTo(85, -62); ctx.lineTo(125, -55); ctx.lineTo(125, -12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,120,80,0.2)'; ctx.fillRect(-25, -98, 70, 30);
        ctx.fillStyle = '#060406'; ctx.beginPath(); ctx.arc(-70, -12, 22, 0, TAU); ctx.arc(75, -12, 22, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    drawGroundDetail(ctx, v) {
      // เส้นแบ่งเลน (ขาดเป็นช่วง ๆ เพราะถนนพัง)
      ctx.fillStyle = 'rgba(230,200,150,0.18)';
      for (let x = Math.floor(v.x0 / 160) * 160; x < v.x1; x += 160) {
        if (SB.hash(x * 0.013) < 0.3) continue;
        ctx.fillRect(x, 70, 80, 8);
      }
      // ขอบฟุตบาท
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(v.x0, 18, v.x1 - v.x0, 6);
      // รอยแตกเดิมของถนน
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3;
      for (let x = Math.floor(v.x0 / 230) * 230; x < v.x1; x += 230) {
        const h = SB.hash(x * 0.07);
        if (h < 0.4) continue;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30 * h, 40); ctx.lineTo(x - 10, 90); ctx.lineTo(x + 40, 140); ctx.stroke();
      }
      // แอ่งน้ำสะท้อนฟ้า
      for (const px of [-500, 300, 980]) {
        if (px < v.x0 - 200 || px > v.x1 + 200) continue;
        ctx.fillStyle = 'rgba(255,110,80,0.14)';
        ctx.beginPath(); ctx.ellipse(px, 110, 130, 14, 0, 0, TAU); ctx.fill();
      }
      for (const r of this.rubble) {
        if (r.x < v.x0 - 100 || r.x > v.x1 + 100) continue;
        ctx.fillStyle = r.c;
        ctx.beginPath(); ctx.moveTo(r.x - r.w / 2, 1); ctx.lineTo(r.x - r.w * 0.2, -r.h); ctx.lineTo(r.x + r.w * 0.15, -r.h * 0.7); ctx.lineTo(r.x + r.w / 2, 1); ctx.fill();
      }
    }

    drawWorldFront(ctx, v) {
      // เศษหินหน้ากล้องเบลอ ๆ (ให้มีมิติ)
      ctx.fillStyle = '#050305';
      for (let i = 0; i < 6; i++) {
        const x = -1500 + i * 610 + SB.hash(i) * 200;
        if (x < v.x0 - 300 || x > v.x1 + 300) continue;
        ctx.beginPath(); ctx.moveTo(x - 140, 400); ctx.lineTo(x - 90, 210); ctx.lineTo(x - 20, 230); ctx.lineTo(x + 40, 180); ctx.lineTo(x + 130, 400); ctx.fill();
      }
    }
  }

  SB.registerStage({ id: 'ruins', name: 'เมืองร้าง (Ruined City)', create: (B) => new Ruins(B) });
})(window.SB);
