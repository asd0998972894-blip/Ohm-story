/* =========================================================================
 * camera.js : กล้อง
 *  - Tracking: ติดตามกึ่งกลางระหว่างตัวละคร ซูมตามระยะห่าง
 *  - Zoom punch: ซูมเข้าชั่วขณะตอนโจมตี
 *  - Shake: สั่นแบบ trauma (แรงกระแทกมาก สั่นมาก แล้วค่อย ๆ หาย)
 *  - Shot: ระบบสั่งมุมกล้องแบบหนัง (ใช้ตอนท่าไม้ตาย) setShot / release
 * ========================================================================= */
(function (SB) {
  'use strict';

  class Camera {
    constructor(B) {
      this.B = B;
      this.x = 0; this.y = 300; this.zoom = 1.1; this.rot = 0;
      this.trauma = 0;
      this.kickZ = 0;          // ซูมกระแทกชั่วขณะ
      this.shot = null;        // มุมกล้องที่สั่งเอง
      this.rate = 4;           // ความไวในการตามเป้า
      this.sx = 0; this.sy = 0; this.sr = 0;
      this.groundRatio = 0.7;  // พื้นอยู่ที่ 70% ของความสูงจอ
    }

    // ---- คำสั่งที่ระบบต่อสู้เรียกใช้ ----
    shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }
    punch(amount) { this.kickZ = Math.max(this.kickZ, amount); }
    /* setShot({ x, y, zoom, rot, track: fighter|[f1,f2], rate, offsetX, offsetY }) */
    setShot(s) { this.shot = Object.assign({ rate: 3 }, s); }
    release(rate) { this.shot = null; this.rate = rate || 3; }
    snap() { this._snap = true; }

    target() {
      const B = this.B, s = this.shot;
      const W = SB.W, H = SB.H;
      let tx, ty, tz, tr = 0, rate = this.rate;
      const fs = s && s.track ? (Array.isArray(s.track) ? s.track : [s.track]) : B.focusFighters();
      // กรอบที่ต้องเห็น
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const f of fs) {
        const c = f.J.center;
        minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
        minY = Math.min(minY, f.pos.y); maxY = Math.max(maxY, f.J.headC[1]);
      }
      const spanX = maxX - minX, spanY = maxY - minY;
      tx = (minX + maxX) / 2;
      // ซูมให้เห็นทั้งคู่ (จอแนวตั้ง: ความกว้างจำกัด)
      tz = Math.min(W / (spanX + 430), H * 0.5 / (spanY + 300));
      tz = SB.clamp(tz, 0.68, 1.8);
      if (s) {
        if (s.zoom) tz = s.zoom;
        if (s.x !== undefined) tx = s.x;
        tx += s.offsetX || 0;
        tr = s.rot || 0;
        rate = s.rate;
      }
      // แกน y: ให้พื้นอยู่ประมาณ 70% ของจอ ถ้าตัวละครอยู่สูงให้กล้องเงยตาม
      const lock = (this.groundRatio - 0.5) * H / tz;
      const midY = (minY + maxY) / 2;
      ty = Math.max(lock, midY + (s && s.offsetY ? s.offsetY : 0) - 40);
      if (s && s.y !== undefined) ty = s.y;
      return { tx, ty, tz, tr, rate };
    }

    update(dt) {
      const t = this.target();
      const rdt = this.B.realDt; // กล้องขยับตามเวลาจริง (ระหว่าง slow-mo ก็ยังลื่น)
      if (this._snap) { this.x = t.tx; this.y = t.ty; this.zoom = t.tz; this.rot = t.tr; this._snap = false; }
      this.x = SB.damp(this.x, t.tx, t.rate * 1.2, rdt);
      this.y = SB.damp(this.y, t.ty, t.rate, rdt);
      this.zoom = SB.damp(this.zoom, t.tz, t.rate * 0.8, rdt);
      this.rot = SB.damp(this.rot, t.tr, 3, rdt);
      this.kickZ = SB.damp(this.kickZ, 0, 7, rdt);
      // shake แบบ trauma (ใช้ noise ให้สั่นนุ่ม ไม่สุ่มกระตุก)
      this.trauma = Math.max(0, this.trauma - rdt * 1.5);
      const sh = this.trauma * this.trauma * (this.B.opts.shake != null ? this.B.opts.shake : 1);
      const tt = this.B.realTime * 32;
      this.sx = SB.noise(tt) * 60 * sh;
      this.sy = SB.noise(tt + 50) * 60 * sh;
      this.sr = SB.noise(tt + 100) * 0.05 * sh;
      void dt;
    }

    get z() { return this.zoom * (1 + this.kickZ); }

    apply(ctx) {
      const W = SB.W, H = SB.H, z = this.z;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(W / 2 + this.sx, H / 2 + this.sy);
      ctx.rotate(this.rot + this.sr);
      ctx.scale(z, z);
      ctx.translate(-this.x, this.y);
    }

    // พิกัดโลก -> พิกัดจอ
    toScreen(wx, wy) {
      const z = this.z, W = SB.W, H = SB.H;
      const dx = (wx - this.x) * z, dy = (-wy + this.y) * z;
      const c = Math.cos(this.rot + this.sr), s = Math.sin(this.rot + this.sr);
      return [W / 2 + this.sx + dx * c - dy * s, H / 2 + this.sy + dx * s + dy * c];
    }

    // ขอบเขตที่มองเห็นในพิกัดโลก
    view() {
      const z = this.z, hw = SB.W / 2 / z, hh = SB.H / 2 / z;
      return { x0: this.x - hw * 1.2, x1: this.x + hw * 1.2, y0: this.y - hh * 1.2, y1: this.y + hh * 1.2 };
    }
  }

  SB.Camera = Camera;
})(window.SB);
