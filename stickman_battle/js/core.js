/* =========================================================================
 * core.js : ของพื้นฐานที่ทุกไฟล์ใช้ร่วมกัน
 *  - SB = namespace หลักของโปรเจกต์ (Stickman Battle)
 *  - คณิตศาสตร์, easing, ตัวสุ่มแบบกำหนด seed (ผลเหมือนเดิมทุกครั้ง)
 *  - ทะเบียนตัวละคร / ฉาก (registerCharacter / registerStage)
 * ========================================================================= */
window.SB = window.SB || {};
(function (SB) {
  'use strict';

  SB.W = 1080;            // ความกว้างภาพ (9:16)
  SB.H = 1920;            // ความสูงภาพ
  SB.FPS_SIM = 60;        // จำลองฟิสิกส์ 60 ครั้ง/วินาที
  SB.DEG = Math.PI / 180;

  // ---------- math ----------
  SB.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SB.lerp = (a, b, t) => a + (b - a) * t;
  SB.invLerp = (a, b, v) => SB.clamp((v - a) / (b - a), 0, 1);
  SB.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  SB.sign = (v) => (v < 0 ? -1 : 1);
  // ค่อย ๆ เข้าหาเป้าแบบไม่ขึ้นกับ frame rate
  SB.damp = (a, b, rate, dt) => SB.lerp(a, b, 1 - Math.exp(-rate * dt));

  // ---------- easing ----------
  SB.ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    snap: (t) => (t < 1 ? 0 : 1),
  };

  // ---------- seeded random (mulberry32) ----------
  class RNG {
    constructor(seed) { this.seed(seed); }
    seed(s) { this.s = (s >>> 0) || 1; }
    next() {
      let t = (this.s += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    chance(p) { return this.next() < p; }
    sign() { return this.next() < 0.5 ? -1 : 1; }
  }
  SB.RNG = RNG;
  SB.rng = new RNG(1); // ตัวสุ่มของการจำลอง (ใช้ตอน update เท่านั้น)

  // สุ่มแบบ "hash" สำหรับตอนวาด (ไม่เปลี่ยนสถานะ = วาดซ้ำได้ผลเดิม)
  SB.hash = function (n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  // noise เรียบ 1 มิติ (สำหรับการสั่น การหายใจ)
  SB.noise = function (t) {
    const i = Math.floor(t), f = t - i;
    const u = f * f * (3 - 2 * f);
    return SB.lerp(SB.hash(i), SB.hash(i + 1), u) * 2 - 1;
  };

  // ---------- registry ----------
  SB.characters = {};
  SB.stages = {};
  SB.registerCharacter = function (def) { SB.characters[def.id] = def; };
  SB.registerStage = function (def) { SB.stages[def.id] = def; };

  // ---------- สี ----------
  SB.rgba = function (hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  // sprite แสงเรือง (สร้างครั้งเดียวแล้วใช้ซ้ำ เร็วกว่า shadowBlur มาก)
  const glowCache = {};
  SB.glowSprite = function (color) {
    if (glowCache[color]) return glowCache[color];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, SB.rgba(color, 1));
    grd.addColorStop(0.25, SB.rgba(color, 0.55));
    grd.addColorStop(0.6, SB.rgba(color, 0.15));
    grd.addColorStop(1, SB.rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    glowCache[color] = c;
    return c;
  };
  // วาดแสงเรืองที่ (x,y) รัศมี r (พิกัดที่ ctx ใช้อยู่)
  SB.drawGlow = function (ctx, x, y, r, color, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const prevA = ctx.globalAlpha, prevC = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(SB.glowSprite(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = prevA;
    ctx.globalCompositeOperation = prevC;
  };
})(window.SB);
