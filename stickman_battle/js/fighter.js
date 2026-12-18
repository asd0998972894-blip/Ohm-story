/* =========================================================================
 * fighter.js : ตัวละคร stickman ตัวหนา 1 ตัว
 *  - โครงกระดูก (skeleton) + คำนวณตำแหน่งข้อต่อจาก pose
 *  - เล่นท่า (action) + ผสมท่าให้ต่อเนื่อง (blending) = การเคลื่อนไหวสมูท
 *  - ฟิสิกส์: แรงโน้มถ่วง กระเด็น กระแทกพื้น/กำแพง
 *  - การวาด: ตัวดำ + เส้นขอบสีประจำตัว + ของประจำตัว (ผม ตา อาวุธ เสื้อคลุม)
 *
 * พิกัดโลก: x ไปขวา, y ขึ้นบน, พื้นอยู่ที่ y = 0 (ตอนวาดจะกลับแกน y เอง)
 * ========================================================================= */
(function (SB) {
  'use strict';
  const D = SB.DEG;
  const GRAVITY = 2600;

  // ทิศทาง "ชี้ลงแล้วหมุนไปข้างหน้า a เรเดียน"
  const down = (a) => [Math.sin(a), -Math.cos(a)];

  const DEFAULT_BUILD = { torso: 84, upperArm: 48, foreArm: 46, thigh: 56, shin: 56, headR: 28, neck: 8, limbW: 25, torsoW: [34, 50], outline: 4.5 };

  class Fighter {
    constructor(B, def, side) {
      this.B = B;
      this.def = def;
      this.side = side;                 // 'L' | 'R'
      this.build = Object.assign({}, DEFAULT_BUILD, def.build || {});
      this.scale = def.scale || 1;
      this.facing = side === 'L' ? 1 : -1;
      this.pos = { x: side === 'L' ? -380 : 380, y: 0 };
      this.vel = { x: 0, y: 0 };
      this.grounded = true;
      this.float = false;               // ลอยตัว (ไม่มีแรงโน้มถ่วง)
      this.gScale = 1;                  // ตัวคูณแรงโน้มถ่วง (สู้กลางอากาศ = ลอยนานขึ้น)
      this.state = 'normal';            // normal | fly | lie
      this.hp = 100;
      this.maxHp = 100;
      this.seedOff = side === 'L' ? 0 : 2.1;

      this.pose = SB.pose(def.stance || 'guard');
      this.blendFrom = SB.pose(this.pose);
      this.blendT = 1; this.blendDur = 0.1;
      this.action = null;
      this.play('idle');

      this.groundOff = this.standOffset();
      this.alpha = 1;                   // ความทึบ (หายตัว)
      this.sink = 0;                    // จมลงพื้น (เงา)
      this.frozen = 0;                  // ถูกหยุดเวลา (วินาที) / Infinity / Domain
      this.flashT = 0;                  // กระพริบขาวตอนโดนตี
      this.tremble = 0;                 // สั่นตอนชาร์จพลัง
      this.glow = 0;                    // แสงรอบตัว
      this.eyeGlow = 0.6;
      this.aura = 0;                    // ความแรงออร่า (effects.js สร้างอนุภาคจากค่านี้)
      this.afterT = 0;                  // เวลาที่ยังมีภาพติดตา
      this.visFlip = false;             // หันหลังชั่วขณะ (ท่าเตะหมุน)
      this.lockFacing = false;
      this.hidden = false;
      this.history = [];                // ภาพติดตา
      this.limbTrail = [];              // เส้นแสงตามมือ/เท้า
      this.mods = {};                   // ค่าพิเศษของตัวละคร (เช่น ผ้าปิดตาเลื่อนลง)
      this.cloth = null;
      if (def.coat) this.initCoat();
      this.computeJoints();
    }

    // ---------------- ท่า ----------------
    stance() { return this.mods.stance || this.def.stance || 'guard'; }

    getMove(name) {
      return (this.def.moves && this.def.moves[name]) || SB.MOVES[name];
    }

    /* เล่นท่า: name = ชื่อท่า, opts = { blend, speed, onEnd } คืนค่าความยาวท่า */
    play(name, opts) {
      opts = opts || {};
      const mv = this.getMove(name);
      if (!mv) throw new Error('ไม่มีท่า ' + name);
      // เก็บท่าปัจจุบันไว้ผสม (ทำให้เปลี่ยนท่าสมูท ไม่กระตุก)
      this.blendFrom = SB.mixPose(this.pose, this.pose, 0);
      this.blendFrom.rot = ((this.blendFrom.rot % 360) + 540) % 360 - 180;
      this.blendT = 0;
      this.blendDur = opts.blend != null ? opts.blend : mv.blend != null ? mv.blend : 0.07;
      this.action = { name, mv, t: 0, speed: opts.speed || 1, onEnd: opts.onEnd, fired: {}, firedHit: false };
      this.visFlip = false;
      if (mv.after) this.afterT = Math.max(this.afterT, (mv.dur || 0.4) / (opts.speed || 1));
      if (mv.trail) this.limbTrail.length = 0;
      return (mv.dur || 0) / (opts.speed || 1);
    }

    is(name) { return this.action && this.action.name === name; }
    get busy() { return this.action && !this.action.mv.loop && this.action.t < this.action.mv.dur; }

    holdPoseOf(poseName, over) { this.holdPose = SB.pose(poseName, over); this.play('hold', { blend: 0.12 }); }

    faceTo(other) {
      if (this.lockFacing || this.state !== 'normal') return;
      const d = other.pos.x - this.pos.x;
      if (Math.abs(d) > 4) this.facing = d > 0 ? 1 : -1;
    }

    // ---------------- ฟิสิกส์ ----------------
    impulse(vx, vy) { // vx = ไปทางที่หัน
      this.vel.x = vx * this.facing;
      if (vy) { this.vel.y = vy; this.grounded = false; }
    }

    launch(vx, vy) { // vx = ทิศโลก (ไม่ขึ้นกับการหัน)
      this.vel.x = vx; this.vel.y = vy;
      if (vy > 0) this.grounded = false;
    }

    update(dt) {
      if (this.frozen > 0) { this.frozen -= dt; this.computeJoints(); this.updateEffects(dt, true); return; }
      const a = this.action;
      if (a) {
        a.t += dt * a.speed;
        const mv = a.mv;
        // impulse ตามเวลา
        if (mv.impulse) for (let i = 0; i < mv.impulse.length; i++) {
          const im = mv.impulse[i];
          if (!a.fired['i' + i] && a.t >= im[0]) { a.fired['i' + i] = true; this.vel.x = im[1] * this.facing; if (im[2]) { this.vel.y = im[2]; this.grounded = false; } }
        }
        if (mv.events) for (let i = 0; i < mv.events.length; i++) {
          const ev = mv.events[i];
          if (!a.fired['e' + i] && a.t >= ev[0]) { a.fired['e' + i] = true; ev[1](this, this.B); }
        }
        if (mv.drive && a.t >= mv.drive[0] && a.t <= mv.drive[1]) this.vel.x = mv.drive[2] * this.facing;
        if (!mv.loop && a.t >= mv.dur) {
          const cb = a.onEnd;
          if (mv.next) this.play(mv.next); else if (!mv.holdEnd) this.play(this.grounded || this.float ? (this.float ? 'float' : 'idle') : 'airIdle', { blend: 0.12 });
          if (cb) cb(this);
        }
      }
      this.evalPose(dt);
      this.physics(dt);
      this.computeJoints();
      this.updateEffects(dt, false);
    }

    evalPose(dt) {
      const a = this.action, mv = a.mv;
      const t = mv.loop ? a.t : Math.min(a.t, mv.dur);
      const target = mv.keys ? SB.evalKeys(mv.keys, mv.loop ? t % (mv.dur || 1) : t) : SB.pose(this.stance());
      if (mv.proc) mv.proc(this, t, target);
      if (this.blendT < 1) {
        this.blendT = Math.min(1, this.blendT + dt / Math.max(0.001, this.blendDur));
        SB.mixPose(this.blendFrom, target, SB.ease.outQuad(this.blendT), this.pose);
      } else {
        Object.assign(this.pose, target);
      }
      if (this.tremble > 0) {
        const tt = this.B.time * 47 + this.seedOff * 10;
        this.pose.lean += SB.noise(tt) * this.tremble * 3;
        this.pose.sF += SB.noise(tt + 5) * this.tremble * 4;
        this.pose.sB += SB.noise(tt + 9) * this.tremble * 4;
      }
    }

    physics(dt) {
      const B = this.B;
      if (this.float) {
        this.vel.x *= Math.exp(-3 * dt); this.vel.y *= Math.exp(-3 * dt);
      } else if (!this.grounded) {
        this.vel.y -= GRAVITY * this.gScale * dt;
      } else {
        const driven = this.action && this.action.mv.drive && this.action.t <= this.action.mv.drive[1];
        if (!driven && !this.running) this.vel.x *= Math.exp(-(this.state === 'lie' ? 6 : 9) * dt);
      }
      this.pos.x += this.vel.x * dt;
      this.pos.y += this.vel.y * dt;

      // พื้น
      if (this.pos.y <= 0 && !this.float) {
        const impact = -this.vel.y;
        this.pos.y = 0;
        if (!this.grounded) { this.grounded = true; this.vel.y = 0; this.onLand(impact); }
      } else if (this.pos.y > 0.5) {
        this.grounded = false;
      }
      if (this.float && this.pos.y < 0) this.pos.y = 0;
      // กันค้าง: ถูกตั้งเป็น "ลอยกระเด็น" ทั้งที่อยู่บนพื้นแล้ว (เช่น ปล่อยจากการลอยตอนแตะพื้น)
      // ถ้าไม่จับตรงนี้ ตัวละครจะค้างท่ากระเด็นบนพื้น และฉากต่อไปต้องรอจนหมดเวลา
      if (this.state === 'fly' && this.grounded && !this.float && this.vel.y <= 0 && this.pos.y <= 0.5) {
        this._flyStuck = (this._flyStuck || 0) + dt;
        if (this._flyStuck > 0.08) { this._flyStuck = 0; this.onLand(0); }
      } else this._flyStuck = 0;

      // กำแพง (ขอบฉาก)
      const half = B.stage.half;
      if (Math.abs(this.pos.x) > half) {
        const s = SB.sign(this.pos.x);
        const sp = Math.abs(this.vel.x);
        this.pos.x = s * half;
        if (sp > 700 && this.state === 'fly') {
          this.vel.x = -s * sp * 0.15;
          this.vel.y = Math.max(this.vel.y, 0) * 0.3;
          B.onWallHit(this, s, sp);
        } else this.vel.x = 0;
      }
    }

    onLand(impact) {
      const B = this.B;
      if (this.state === 'fly') {
        if (impact > 650 && !this.bounced) {
          this.bounced = true;
          this.vel.y = impact * 0.32; this.grounded = false;
          this.vel.x *= 0.6;
          this.play('tumble', { blend: 0.05 });
          B.onBodySlam(this, impact);
        } else {
          this.state = 'lie';
          this.bounced = false;
          this.play('lie', { blend: 0.12 });
          B.onBodySlam(this, impact * 0.6);
        }
      } else {
        this.gScale = 1;
        if (this.action && this.action.mv.air) {
          if (impact > 1400) { this.play('superLand'); B.onHeavyLand(this, impact); }
          else this.play('land', { blend: 0.04 });
        }
        if (impact > 300) B.onLandDust(this, impact);
      }
    }

    knockdownRecover(slow) {
      this.state = 'normal';
      return this.play(slow ? 'getupSlow' : 'getup', { blend: 0.08 });
    }

    // ---------------- โครงกระดูก ----------------
    // คำนวณจุดข้อต่อในพิกัดท้องถิ่น (สะโพก = 0,0, หันขวา)
    localJoints(p, out) {
      const b = this.build, s = this.scale;
      const rot = p.rot * D, lean = p.lean * D;
      const tu = [Math.sin(rot + lean), Math.cos(rot + lean)];
      const hip = [0, 0];
      const neck = [tu[0] * b.torso * s, tu[1] * b.torso * s];
      const hd = rot + lean + p.head * D;
      const headC = [neck[0] + Math.sin(hd) * (b.neck + b.headR) * s, neck[1] + Math.cos(hd) * (b.neck + b.headR) * s];
      const sh = [neck[0] - tu[0] * 8 * s, neck[1] - tu[1] * 8 * s];
      const body = rot + lean;
      const uaF = down(p.sF * D - body), faF = down((p.sF + p.eF) * D - body);
      const uaB = down(p.sB * D - body), faB = down((p.sB + p.eB) * D - body);
      const elbowF = [sh[0] + uaF[0] * b.upperArm * s, sh[1] + uaF[1] * b.upperArm * s];
      const handF = [elbowF[0] + faF[0] * b.foreArm * s, elbowF[1] + faF[1] * b.foreArm * s];
      const elbowB = [sh[0] + uaB[0] * b.upperArm * s, sh[1] + uaB[1] * b.upperArm * s];
      const handB = [elbowB[0] + faB[0] * b.foreArm * s, elbowB[1] + faB[1] * b.foreArm * s];
      const thF = down(p.hF * D - rot), shF = down((p.hF - p.kF) * D - rot);
      const thB = down(p.hB * D - rot), shB = down((p.hB - p.kB) * D - rot);
      const kneeF = [thF[0] * b.thigh * s, thF[1] * b.thigh * s];
      const footF = [kneeF[0] + shF[0] * b.shin * s, kneeF[1] + shF[1] * b.shin * s];
      const kneeB = [thB[0] * b.thigh * s, thB[1] * b.thigh * s];
      const footB = [kneeB[0] + shB[0] * b.shin * s, kneeB[1] + shB[1] * b.shin * s];
      out = out || {};
      Object.assign(out, { hip, neck, headC, sh, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB, tu, faF, faB, shF, shB, hd });
      return out;
    }

    standOffset() {
      const j = this.localJoints(SB.pose('stand'));
      return -Math.min(j.footF[1], j.footB[1]) + this.build.limbW * 0.5 * this.scale;
    }

    computeJoints() {
      const L = this.localJoints(this.pose, this._loc || (this._loc = {}));
      // หาจุดต่ำสุดของตัว เพื่อให้เท้า (หรือหลังตอนนอน) แตะพื้นพอดี
      const r = this.build.headR * this.scale;
      const pts = [L.footF, L.footB, L.kneeF, L.kneeB, L.hip, L.neck, [L.headC[0], L.headC[1] - r + this.build.limbW * 0.5]];
      let minY = Infinity;
      for (const q of pts) if (q[1] < minY) minY = q[1];
      const target = this.grounded && !this.float ? -minY + this.build.limbW * 0.5 * this.scale : this.standOffset();
      if (this._first === undefined) { this._first = true; this.groundOff = target; }
      this.groundOff = SB.damp(this.groundOff, target, this.grounded ? 30 : 10, this.B.dt || 1 / 60);
      const fx = this.facing * (this.visFlip ? -1 : 1);
      const ox = this.pos.x, oy = this.pos.y + this.groundOff - this.sink;
      const W = (q) => [ox + q[0] * fx, oy + q[1]];
      const J = this.J || (this.J = {});
      for (const k of ['hip', 'neck', 'headC', 'sh', 'elbowF', 'handF', 'elbowB', 'handB', 'kneeF', 'footF', 'kneeB', 'footB']) J[k] = W(L[k]);
      J.fx = fx; J.tu = [L.tu[0] * fx, L.tu[1]]; J.hd = L.hd; J.faF = [L.faF[0] * fx, L.faF[1]]; J.faB = [L.faB[0] * fx, L.faB[1]];
      J.shF = [L.shF[0] * fx, L.shF[1]]; J.shB = [L.shB[0] * fx, L.shB[1]];
      J.chest = [(J.neck[0] * 2 + J.hip[0]) / 3, (J.neck[1] * 2 + J.hip[1]) / 3];
      J.center = [(J.neck[0] + J.hip[0]) / 2, (J.neck[1] + J.hip[1]) / 2];
      // ปลายอาวุธ (ถ้ามี)
      if (this.def.weapon) {
        const wl = this.def.weapon.length * this.scale;
        J.weaponF = [J.handF[0] + J.faF[0] * wl, J.handF[1] + J.faF[1] * wl];
        J.weaponB = [J.handB[0] + J.faB[0] * wl, J.handB[1] + J.faB[1] * wl];
      }
      return J;
    }

    point(name) {
      const J = this.J;
      if (name === 'head') return J.headC;
      if (J[name]) return J[name];
      return J.chest;
    }

    // ---------------- เอฟเฟกต์ติดตัว ----------------
    updateEffects(dt, frozen) {
      this.flashT = Math.max(0, this.flashT - dt);
      this.afterT = Math.max(0, this.afterT - dt);
      // ภาพติดตา
      if (this.afterT > 0 || this.forceAfter) {
        if ((this._hcount = (this._hcount || 0) + 1) % 2 === 0) this.history.push(this.snapshot());
      } else if (this.history.length) this.history.shift();
      while (this.history.length > 6) this.history.shift();
      for (const h of this.history) h.age += dt;
      // เส้นแสงตามอวัยวะที่ใช้โจมตี
      const a = this.action;
      if (a && a.mv.trail && a.mv.limb && a.t < (a.mv.hit || 0.3) + 0.12) {
        const pt = this.point(a.mv.limb === 'kneeF' ? 'kneeF' : a.mv.limb);
        this.limbTrail.push([pt[0], pt[1], 0]);
      }
      for (const p of this.limbTrail) p[2] += dt;
      while (this.limbTrail.length && (this.limbTrail[0][2] > 0.14 || this.limbTrail.length > 12)) this.limbTrail.shift();
      if (this.cloth && !frozen) this.updateCoat(dt);
    }

    snapshot() {
      const J = this.J, c = {};
      for (const k of ['hip', 'neck', 'headC', 'elbowF', 'handF', 'elbowB', 'handB', 'kneeF', 'footF', 'kneeB', 'footB', 'sh']) c[k] = J[k].slice();
      c.age = 0;
      return c;
    }

    // ---------------- เสื้อคลุม (ผ้าพลิ้ว) ----------------
    initCoat() {
      const c = this.def.coat;
      this.cloth = [];
      for (let k = 0; k < 2; k++) {
        const chain = [];
        for (let i = 0; i < c.segs; i++) chain.push({ x: this.pos.x - this.facing * i * 6, y: 100 - i * c.len, px: this.pos.x - this.facing * i * 6, py: 100 - i * c.len });
        this.cloth.push(chain);
      }
    }

    updateCoat(dt) {
      const c = this.def.coat, J = this.J;
      const s = this.scale;
      // จุดยึด: ข้างหลังสะโพก/เอว
      const back = [-J.tu[1] * J.fx, J.tu[0] * J.fx]; // ตั้งฉากกับลำตัว
      void back;
      const anchors = [
        [J.hip[0] - J.fx * 10 * s + J.tu[0] * 22 * s, J.hip[1] + J.tu[1] * 22 * s],
        [J.hip[0] - J.fx * 2 * s + J.tu[0] * 18 * s, J.hip[1] + J.tu[1] * 18 * s],
      ];
      const len = c.len * s;
      for (let k = 0; k < 2; k++) {
        const ch = this.cloth[k];
        ch[0].x = anchors[k][0]; ch[0].y = anchors[k][1];
        for (let i = 1; i < ch.length; i++) {
          const p = ch[i];
          const vx = (p.x - p.px) * 0.9, vy = (p.y - p.py) * 0.9;
          p.px = p.x; p.py = p.y;
          const wind = Math.sin(this.B.time * 6 + i + k) * 30 - this.vel.x * 0.15;
          p.x += vx + wind * dt * dt * 60; p.y += vy - 900 * dt * dt;
        }
        for (let it = 0; it < 3; it++) {
          for (let i = 1; i < ch.length; i++) {
            const a = ch[i - 1], b = ch[i];
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
            const L = len * (k === 0 ? 1 : 0.85);
            const diff = (d - L) / d;
            if (i === 1) { b.x -= dx * diff; b.y -= dy * diff; }
            else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
          }
          for (let i = 1; i < ch.length; i++) if (ch[i].y < 2 && this.grounded) ch[i].y = 2;
        }
      }
    }

    // ---------------- การวาด ----------------
    draw(ctx) {
      if (this.hidden || this.alpha <= 0.01) return;
      const def = this.def, b = this.build, s = this.scale, J = this.J;
      ctx.save();
      if (this.sink > 0) { // จมลงพื้น: ตัดส่วนที่อยู่ใต้พื้นออก
        ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 1e5 - 0); ctx.clip();
      }
      ctx.globalAlpha = this.alpha;
      const col = def.color, o = b.outline * s;
      const body = this.flashT > 0 ? '#ffffff' : (def.body || '#07070a');
      const bodyBack = this.flashT > 0 ? '#e8e8e8' : (def.bodyBack || '#17171f');
      const lw = b.limbW * s;

      // แสงรอบตัว
      if (this.glow > 0) SB.drawGlow(ctx, J.chest[0], -J.chest[1], 170 * s * (1 + this.glow * 0.3), def.aura || col, 0.35 * this.glow);

      // เสื้อคลุมอยู่หลังสุด
      if (this.cloth) this.drawCoat(ctx, col, o);

      const limb = (a, m, e, fill, width) => {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(a[0], -a[1]); ctx.lineTo(m[0], -m[1]); ctx.lineTo(e[0], -e[1]);
        ctx.strokeStyle = col; ctx.lineWidth = width + o * 2; ctx.stroke();
        ctx.strokeStyle = fill; ctx.lineWidth = width; ctx.stroke();
      };
      const fist = (p, fill, r) => {
        ctx.beginPath(); ctx.arc(p[0], -p[1], r + o, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.beginPath(); ctx.arc(p[0], -p[1], r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
      };
      const foot = (f, sh, fill) => {
        const fx = J.fx;
        const tip = [f[0] + fx * 15 * s + sh[0] * 2, f[1] + 2];
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(f[0], -f[1]); ctx.lineTo(tip[0], -tip[1]);
        ctx.strokeStyle = col; ctx.lineWidth = lw * 0.85 + o * 2; ctx.stroke();
        ctx.strokeStyle = fill; ctx.lineWidth = lw * 0.85; ctx.stroke();
      };

      // แขนหลัง + อาวุธหลัง
      if (def.weapon) this.drawWeapon(ctx, J.handB, J.faB, false);
      limb(J.sh, J.elbowB, J.handB, bodyBack, lw * 0.95);
      fist(J.handB, bodyBack, lw * 0.62);
      // ขาหลัง
      limb(J.hip, J.kneeB, J.footB, bodyBack, lw * 1.05);
      foot(J.footB, J.shB, bodyBack);
      // ลำตัว (ทรงคางหมู ไหล่กว้าง)
      this.drawTorso(ctx, body, col, o);
      // หัว
      this.drawHead(ctx, body, col, o);
      // ขาหน้า
      limb(J.hip, J.kneeF, J.footF, body, lw * 1.1);
      foot(J.footF, J.shF, body);
      // แขนหน้า + อาวุธหน้า
      limb(J.sh, J.elbowF, J.handF, body, lw);
      fist(J.handF, body, lw * 0.64);
      if (def.weapon) this.drawWeapon(ctx, J.handF, J.faF, true);
      if (def.drawExtra) def.drawExtra(ctx, this, J);
      ctx.restore();
    }

    drawTorso(ctx, fill, col, o) {
      const J = this.J, b = this.build, s = this.scale;
      const tu = J.tu, n = [tu[1], -tu[0]]; // ตั้งฉาก
      const hw = b.torsoW[0] * 0.5 * s, cw = b.torsoW[1] * 0.5 * s;
      const chestP = [J.neck[0] - tu[0] * 14 * s, J.neck[1] - tu[1] * 14 * s];
      const pts = [
        [J.hip[0] + n[0] * hw, J.hip[1] + n[1] * hw],
        [chestP[0] + n[0] * cw, chestP[1] + n[1] * cw],
        [J.neck[0] + n[0] * cw * 0.55, J.neck[1] + n[1] * cw * 0.55],
        [J.neck[0] - n[0] * cw * 0.55, J.neck[1] - n[1] * cw * 0.55],
        [chestP[0] - n[0] * cw, chestP[1] - n[1] * cw],
        [J.hip[0] - n[0] * hw, J.hip[1] - n[1] * hw],
      ];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], -pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], -pts[i][1]);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = col; ctx.lineWidth = 12 * s + o * 2; ctx.stroke();
      ctx.strokeStyle = fill; ctx.lineWidth = 12 * s; ctx.stroke();
      ctx.fillStyle = fill; ctx.fill();
      if (this.def.drawTorsoExtra) this.def.drawTorsoExtra(ctx, this, J, pts);
    }

    drawHead(ctx, fill, col, o) {
      const J = this.J, r = this.build.headR * this.scale;
      const h = J.headC;
      if (this.def.drawHairBack) this.def.drawHairBack(ctx, this, J, r);
      ctx.beginPath(); ctx.arc(h[0], -h[1], r + o, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.arc(h[0], -h[1], r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
      if (this.def.drawHead) this.def.drawHead(ctx, this, J, r);
    }

    // เวกเตอร์ของหัว (ขึ้น, หน้า) ใช้วางผม/ตา
    headFrame() {
      const J = this.J;
      const up = [Math.sin(J.hd) * J.fx, Math.cos(J.hd)];
      const fwd = [up[1] * J.fx, -up[0] * J.fx];
      return { up, fwd, c: J.headC };
    }

    drawWeapon(ctx, hand, fa, front) {
      const w = this.def.weapon, s = this.scale;
      const L = w.length * s;
      const tip = [hand[0] + fa[0] * L, hand[1] + fa[1] * L];
      const n = [fa[1], -fa[0]];
      const base1 = [hand[0] + n[0] * w.width * s, hand[1] + n[1] * w.width * s];
      const base2 = [hand[0] - n[0] * w.width * 0.4 * s, hand[1] - n[1] * w.width * 0.4 * s];
      ctx.save();
      SB.drawGlow(ctx, (hand[0] + tip[0]) / 2, -(hand[1] + tip[1]) / 2, L * 0.8, w.glow, 0.35 + (this.weaponGlow || 0));
      ctx.beginPath();
      ctx.moveTo(base1[0], -base1[1]); ctx.lineTo(tip[0], -tip[1]); ctx.lineTo(base2[0], -base2[1]); ctx.closePath();
      ctx.fillStyle = w.color; ctx.fill();
      ctx.strokeStyle = w.edge; ctx.lineWidth = 2.5 * s; ctx.stroke();
      // ด้ามจับ
      ctx.beginPath(); ctx.moveTo(hand[0] - fa[0] * 10 * s, -(hand[1] - fa[1] * 10 * s)); ctx.lineTo(hand[0] + fa[0] * 4, -(hand[1] + fa[1] * 4));
      ctx.strokeStyle = w.hilt || '#222'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      void front;
    }

    drawCoat(ctx, col, o) {
      const [a, b] = this.cloth;
      ctx.beginPath();
      ctx.moveTo(a[0].x, -a[0].y);
      for (let i = 1; i < a.length; i++) ctx.lineTo(a[i].x, -a[i].y);
      for (let i = b.length - 1; i >= 0; i--) ctx.lineTo(b[i].x, -b[i].y);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = col; ctx.lineWidth = 8 * this.scale + o * 2; ctx.stroke();
      ctx.fillStyle = this.def.coat.color || '#0b0b10'; ctx.strokeStyle = this.def.coat.color || '#0b0b10';
      ctx.lineWidth = 8 * this.scale; ctx.stroke(); ctx.fill();
    }

    // ภาพติดตา + เส้นแสง (วาดก่อนตัวจริง)
    drawTrails(ctx) {
      if (this.hidden) return;
      const col = this.def.trail || this.def.color;
      const lw = this.build.limbW * this.scale;
      const n = this.history.length;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const h = this.history[i];
        const a = ((i + 1) / (n + 1)) * 0.42 * this.alpha;
        ctx.globalAlpha = a;
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
        const seg = (p, q, r) => { ctx.beginPath(); ctx.moveTo(p[0], -p[1]); ctx.lineTo(q[0], -q[1]); if (r) ctx.lineTo(r[0], -r[1]); ctx.stroke(); };
        seg(h.sh, h.elbowB, h.handB); seg(h.hip, h.kneeB, h.footB);
        ctx.lineWidth = lw * 1.6; seg(h.hip, h.neck); ctx.lineWidth = lw;
        seg(h.hip, h.kneeF, h.footF); seg(h.sh, h.elbowF, h.handF);
        ctx.beginPath(); ctx.arc(h.headC[0], -h.headC[1], this.build.headR * this.scale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // เส้นแสงตามหมัด/เท้า
      const T = this.limbTrail;
      if (T.length > 2) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i < T.length; i++) {
          const k = i / T.length;
          ctx.strokeStyle = SB.rgba(col, 0.75 * k);
          ctx.lineWidth = lw * (0.3 + k * 1.1);
          ctx.beginPath(); ctx.moveTo(T[i - 1][0], -T[i - 1][1]); ctx.lineTo(T[i][0], -T[i][1]); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  SB.Fighter = Fighter;
})(window.SB);
