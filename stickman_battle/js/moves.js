/* =========================================================================
 * moves.js : คลังท่าเคลื่อนไหวกลาง (ใช้ได้ทุกตัวละคร)
 *
 * รูปแบบของ 1 ท่า:
 *   dur      ความยาวท่า (วินาที)
 *   keys     [[เวลา, ชื่อท่า/pose, easing], ...]  (ดู poses.js)
 *   hit      เวลาที่ "ปะทะ" (ระบบต่อสู้จะใส่ผลโดน/บล็อก/หลบตรงนี้)
 *   limb     อวัยวะที่ใช้ตี: handF handB footF footB weaponF weaponB
 *   power    light | medium | heavy  (กำหนดความแรง เสียง เอฟเฟกต์)
 *   sfx      เสียงตอนปะทะ: punch kick slash
 *   impulse  [[เวลา, ความเร็วแนวนอน(ไปทางที่หัน), ความเร็วแนวตั้ง], ...]
 *   drive    [เริ่ม, จบ, ความเร็ว] ขับตัวไปข้างหน้าต่อเนื่อง
 *   loop     ท่าวนซ้ำ (idle, run ...) / proc = ฟังก์ชันขยับเพิ่มแบบโค้ด
 *   air      true = ท่ากลางอากาศ (ไม่บังคับให้ยืนพื้น)
 *   trail    true = มีเส้นแสงตามมือ/เท้า, after = มีภาพติดตา (afterimage)
 *
 * เพิ่มท่าใหม่: เพิ่ม SB.MOVES.ชื่อท่า = {...} หรือใส่ใน moves ของตัวละคร
 * ========================================================================= */
(function (SB) {
  'use strict';
  const D = SB.DEG;

  SB.MOVES = {
    // ---------------- ท่าวน ----------------
    idle: {
      loop: true, dur: 1,
      proc(f, t, p) {
        const base = SB.POSES[f.stance()];
        Object.assign(p, base);
        const b = Math.sin(t * 2.6 + f.seedOff);
        p.lean += b * 1.6; p.head += Math.sin(t * 2.6 + 0.6 + f.seedOff) * 1.5;
        p.sF += b * 3; p.sB -= b * 3; p.eF += b * 2;
        p.kF += 2 + b * 2.2; p.kB += 2 + b * 2.2; p.hF += b * 1.1; p.hB -= b * 0.6;
        if (f.def.idleBounce) { // นักสู้บางคนเด้งเท้าเบา ๆ
          const s = Math.abs(Math.sin(t * 5 + f.seedOff));
          p.kF += s * 8; p.kB += s * 8; p.hF += s * 4;
        }
      },
    },
    walk: {
      loop: true, dur: 1,
      proc(f, t, p) {
        Object.assign(p, SB.POSES[f.stance()]);
        const ph = t * 7;
        p.hF = 14 + 24 * Math.sin(ph); p.hB = -14 - 24 * Math.sin(ph);
        p.kF = 14 + 26 * Math.max(0, Math.sin(ph - 1.4)); p.kB = 14 + 26 * Math.max(0, Math.sin(ph + Math.PI - 1.4));
        p.lean += 4 + Math.sin(ph * 2) * 1.5;
      },
    },
    run: {
      loop: true, dur: 1,
      proc(f, t, p) {
        Object.assign(p, SB.POSES.dash);
        const ph = t * 13;
        p.hF = 18 + 58 * Math.sin(ph); p.hB = 18 + 58 * Math.sin(ph + Math.PI);
        p.kF = 30 + 70 * (0.5 + 0.5 * Math.sin(ph - 1.6)); p.kB = 30 + 70 * (0.5 + 0.5 * Math.sin(ph + Math.PI - 1.6));
        p.sF = -10 - 60 * Math.sin(ph); p.sB = -10 - 60 * Math.sin(ph + Math.PI);
        p.eF = 80; p.eB = 80;
        p.lean = 36 + Math.sin(ph * 2) * 3;
      },
    },
    float: {
      loop: true, dur: 1, air: true,
      proc(f, t, p) {
        Object.assign(p, SB.POSES.float);
        const b = Math.sin(t * 2 + f.seedOff);
        p.kF += b * 6; p.kB += b * 8; p.sF += b * 4; p.lean += b * 2;
      },
    },
    flyHurt: { loop: true, dur: 1, air: true, keys: [[0, 'fly']], proc(f, t, p) { p.sF += Math.sin(t * 20) * 10; p.hF += Math.sin(t * 17) * 8; } },
    lie: { loop: true, dur: 1, keys: [[0, 'lie']], proc(f, t, p) { p.lean += Math.sin(t * 3) * 1.5; } },
    charge: {
      loop: true, dur: 1,
      proc(f, t, p) {
        Object.assign(p, SB.POSES.charge);
        p.lean += SB.noise(t * 30) * 2; p.head += SB.noise(t * 25 + 4) * 2;
        p.sF += SB.noise(t * 28 + 2) * 3; p.sB += SB.noise(t * 31 + 9) * 3;
      },
    },
    panting: {
      loop: true, dur: 1,
      proc(f, t, p) { Object.assign(p, SB.POSES.panting); const b = Math.sin(t * 6); p.lean += b * 4; p.head += b * 4; p.sF += b * 3; },
    },
    victory: {
      loop: true, dur: 1,
      proc(f, t, p) { Object.assign(p, SB.POSES[f.def.victoryPose || 'victory']); const b = Math.sin(t * 2); p.lean += b * 1; p.head += b; },
    },
    hold: { loop: true, dur: 1, proc(f, t, p) { Object.assign(p, f.holdPose || SB.POSES.stand); } },

    // ---------------- หมัด ----------------
    jab: { dur: 0.3, hit: 0.12, limb: 'handF', power: 'light', sfx: 'punch', trail: true,
      keys: [[0, 'guard'], [0.06, 'jabWind', 'outQuad'], [0.12, 'jab', 'outExpo'], [0.3, 'guard']], impulse: [[0.06, 260, 0]] },
    cross: { dur: 0.36, hit: 0.15, limb: 'handB', power: 'medium', sfx: 'punch', trail: true,
      keys: [[0, 'guard'], [0.08, 'crossWind', 'outQuad'], [0.15, 'cross', 'outExpo'], [0.36, 'guard']], impulse: [[0.08, 360, 0]] },
    hook: { dur: 0.4, hit: 0.17, limb: 'handF', power: 'medium', sfx: 'punch', trail: true,
      keys: [[0, 'guard'], [0.09, 'hookWind', 'outQuad'], [0.17, 'hook', 'outExpo'], [0.4, 'guard']], impulse: [[0.09, 300, 0]] },
    upper: { dur: 0.5, hit: 0.2, limb: 'handF', power: 'heavy', sfx: 'punch', trail: true, after: true,
      keys: [[0, 'guard'], [0.12, 'upperWind', 'outQuad'], [0.2, 'upper', 'outExpo'], [0.5, 'guard']], impulse: [[0.12, 280, 120]] },
    palm: { dur: 0.42, hit: 0.16, limb: 'handF', power: 'heavy', sfx: 'punch', trail: true,
      keys: [[0, 'guard'], [0.1, 'crossWind', 'outQuad'], [0.16, 'palmStrike', 'outExpo'], [0.42, 'guard']], impulse: [[0.1, 380, 0]] },

    // ---------------- เตะ ----------------
    kick: { dur: 0.42, hit: 0.18, limb: 'footF', power: 'medium', sfx: 'kick', trail: true,
      keys: [[0, 'guard'], [0.1, 'kickChamber', 'outQuad'], [0.18, 'kick', 'outExpo'], [0.3, 'kickChamber'], [0.42, 'guard']], impulse: [[0.1, 220, 0]] },
    highKick: { dur: 0.46, hit: 0.2, limb: 'footF', power: 'heavy', sfx: 'kick', trail: true,
      keys: [[0, 'guard'], [0.1, 'kickChamber', 'outQuad'], [0.2, 'highKick', 'outExpo'], [0.33, 'kickChamber'], [0.46, 'guard']], impulse: [[0.1, 200, 0]] },
    roundhouse: { dur: 0.5, hit: 0.22, limb: 'footB', power: 'heavy', sfx: 'kick', trail: true, after: true,
      keys: [[0, 'guard'], [0.12, 'roundWind', 'outQuad'], [0.22, 'roundhouse', 'outExpo'], [0.5, 'guard']], impulse: [[0.12, 300, 0]] },
    spinKick: { dur: 0.55, hit: 0.3, limb: 'footB', power: 'heavy', sfx: 'kick', trail: true, after: true,
      keys: [[0, 'guard'], [0.12, { ...SB.POSES.roundWind, rot: 0 }, 'inQuad'], [0.3, { ...SB.POSES.roundhouse, rot: 0, lean: -40 }, 'outCubic'], [0.55, 'guard']],
      impulse: [[0.12, 320, 0]], events: [[0.1, (f) => { f.visFlip = true; }], [0.22, (f) => { f.visFlip = false; }]] },
    axeKick: { dur: 0.55, hit: 0.32, limb: 'footF', power: 'heavy', sfx: 'kick', trail: true, after: true,
      keys: [[0, 'guard'], [0.2, 'axeUp', 'outCubic'], [0.32, 'axeDown', 'inExpo'], [0.55, 'guard']], impulse: [[0.05, 180, 0]] },
    knee: { dur: 0.4, hit: 0.15, limb: 'kneeF', power: 'medium', sfx: 'kick',
      keys: [[0, 'guard'], [0.15, 'knee', 'outExpo'], [0.4, 'guard']], impulse: [[0.04, 300, 60]] },
    sweep: { dur: 0.5, hit: 0.2, limb: 'footB', power: 'medium', sfx: 'kick', trail: true,
      keys: [[0, 'guard'], [0.1, 'crouchReady', 'outQuad'], [0.2, 'sweep', 'outExpo'], [0.5, 'guard']] },

    // ---------------- ป้องกัน / หลบ ----------------
    block: { dur: 0.36, keys: [[0, 'block', 'outExpo'], [0.05, 'block', 'outExpo'], [0.28, 'block'], [0.36, 'guard']] },
    blockHold: { loop: true, dur: 1, keys: [[0, 'block']], proc(f, t, p) { p.head += Math.sin(t * 30) * 0.5; } },
    dodgeBack: { dur: 0.4, after: true, keys: [[0, 'guard'], [0.08, 'dodgeBack', 'outExpo'], [0.3, 'dodgeBack'], [0.4, 'guard']], impulse: [[0.02, -650, 0]] },
    duck: { dur: 0.45, keys: [[0, 'guard'], [0.07, 'duck', 'outExpo'], [0.32, 'duck'], [0.45, 'guard']] },
    slip: { dur: 0.36, after: true, keys: [[0, 'guard'], [0.07, 'slip', 'outExpo'], [0.26, 'slip'], [0.36, 'guard']], impulse: [[0.02, 120, 0]] },

    // ---------------- โดนตี ----------------
    hurt: { dur: 0.36, keys: [[0, 'hurt', 'outExpo'], [0.05, 'hurt'], [0.36, 'guard', 'inOutQuad']] },
    hurtLow: { dur: 0.45, keys: [[0, 'hurtLow', 'outExpo'], [0.1, 'hurtLow'], [0.45, 'guard']] },
    hurtHeavy: { dur: 0.6, keys: [[0, 'hurtHeavy', 'outExpo'], [0.15, 'hurtHeavy'], [0.6, 'guard']] },
    stagger: { dur: 0.9, keys: [[0, 'hurtHeavy', 'outExpo'], [0.3, 'panting'], [0.9, 'guard']] },
    tumble: { dur: 0.5, air: true, keys: [[0, 'tumble'], [0.5, { ...SB.POSES.tumble, rot: -400 }, 'linear']] },
    getup: { dur: 0.6, keys: [[0, 'lie'], [0.18, { ...SB.POSES.tuck, rot: -110 }, 'outQuad'], [0.4, { ...SB.POSES.land, rot: 0 }, 'outBack'], [0.6, 'guard']], impulse: [[0.15, 0, 520]] },
    getupSlow: { dur: 1.2, keys: [[0, 'lie'], [0.4, { ...SB.POSES.kneel, rot: -30 }, 'inOutQuad'], [0.8, 'kneel'], [1.2, 'guard', 'inOutCubic']] },

    // ---------------- อากาศ ----------------
    jumpCrouch: { dur: 0.14, keys: [[0, 'guard'], [0.14, 'jumpCrouch', 'outQuad']] },
    jump: { dur: 0.5, air: true, keys: [[0, 'jumpUp', 'outExpo'], [0.5, 'air']] },
    flip: { dur: 0.5, air: true, after: true, keys: [[0, { ...SB.POSES.tuck, rot: 0 }, 'outQuad'], [0.42, { ...SB.POSES.tuck, rot: 360 }, 'inOutQuad'], [0.5, { ...SB.POSES.air, rot: 360 }]] },
    backflip: { dur: 0.55, air: true, after: true, keys: [[0, { ...SB.POSES.tuck, rot: 0 }, 'outQuad'], [0.45, { ...SB.POSES.tuck, rot: -360 }, 'inOutQuad'], [0.55, { ...SB.POSES.air, rot: -360 }]] },
    airIdle: { loop: true, dur: 1, air: true, keys: [[0, 'air']], proc(f, t, p) { p.kF += Math.sin(t * 4) * 6; p.sF += Math.sin(t * 3) * 6; } },
    airPunch: { dur: 0.32, air: true, hit: 0.12, limb: 'handF', power: 'medium', sfx: 'punch', trail: true,
      keys: [[0, 'air'], [0.06, { ...SB.POSES.jabWind, hF: 60, kF: 90, hB: -10, kB: 60 }, 'outQuad'], [0.12, { ...SB.POSES.jab, hF: 50, kF: 70, hB: -30, kB: 40 }, 'outExpo'], [0.32, 'air']] },
    airCross: { dur: 0.34, air: true, hit: 0.13, limb: 'handB', power: 'medium', sfx: 'punch', trail: true,
      keys: [[0, 'air'], [0.06, { ...SB.POSES.crossWind, hF: 60, kF: 90 }, 'outQuad'], [0.13, { ...SB.POSES.cross, hF: 40, kF: 60, hB: -30, kB: 50 }, 'outExpo'], [0.34, 'air']] },
    airKick: { dur: 0.38, air: true, hit: 0.15, limb: 'footF', power: 'heavy', sfx: 'kick', trail: true,
      keys: [[0, 'air'], [0.07, 'tuck', 'outQuad'], [0.15, 'airKick', 'outExpo'], [0.38, 'air']] },
    airSpin: { dur: 0.45, air: true, hit: 0.28, limb: 'footB', power: 'heavy', sfx: 'kick', trail: true, after: true,
      keys: [[0, { ...SB.POSES.tuck, rot: 0 }], [0.22, { ...SB.POSES.tuck, rot: 300 }, 'inQuad'], [0.28, { ...SB.POSES.roundhouse, rot: 360 }, 'outExpo'], [0.45, { ...SB.POSES.air, rot: 360 }]] },
    airSmash: { dur: 0.48, air: true, hit: 0.26, limb: 'handF', power: 'heavy', sfx: 'punch', trail: true, after: true,
      keys: [[0, 'air'], [0.16, { ...SB.POSES.slashWind, hF: 60, kF: 100, hB: 20, kB: 100 }, 'outCubic'], [0.26, { ...SB.POSES.axeDown, sF: 40, eF: 0, hF: 40, kF: 60 }, 'inExpo'], [0.48, 'air']] },
    diveKick: { loop: true, dur: 1, air: true, keys: [[0, 'diveKick']] },
    land: { dur: 0.3, keys: [[0, 'land', 'outExpo'], [0.3, 'guard']] },
    superLand: { dur: 0.7, keys: [[0, 'superLand', 'outExpo'], [0.45, 'superLand'], [0.7, 'guard', 'inOutCubic']] },

    // ---------------- วิ่ง / พุ่ง ----------------
    dashStop: { dur: 0.3, keys: [[0, 'dashStop', 'outExpo'], [0.3, 'guard']] },

    // ---------------- พลัง ----------------
    powerUp: { dur: 0.8, keys: [[0, 'guard'], [0.35, 'charge', 'outQuad'], [0.55, 'powerRoar', 'outExpo'], [0.8, 'powerRoar']] },
    roar: { dur: 1.0, keys: [[0, 'charge'], [0.2, 'powerRoar', 'outExpo'], [0.85, 'powerRoar'], [1.0, 'guard']], proc(f, t, p) { if (t > 0.2 && t < 0.85) { p.head += SB.noise(t * 40) * 4; p.lean += SB.noise(t * 37 + 3) * 2; } } },
    castForward: { dur: 0.5, hit: 0.14, limb: 'handF', keys: [[0, 'guard'], [0.08, { ...SB.POSES.castForward, sF: 60, eF: 70 }, 'outQuad'], [0.14, 'castForward', 'outExpo'], [0.5, 'castForward']] },
    castTwo: { dur: 0.6, hit: 0.18, limb: 'handF', keys: [[0, 'guard'], [0.1, { ...SB.POSES.castTwo, sF: 40, eF: 100, sB: 40, eB: 100 }, 'outQuad'], [0.18, 'castTwo', 'outExpo'], [0.6, 'castTwo']] },
    castUp: { dur: 0.6, hit: 0.2, limb: 'handF', keys: [[0, 'guard'], [0.2, 'castUp', 'outBack'], [0.6, 'castUp']] },
    summon: { dur: 0.8, hit: 0.3, limb: 'handF', keys: [[0, 'guard'], [0.12, 'charge', 'outQuad'], [0.3, 'summon', 'outExpo'], [0.8, 'summon']] },
  };

  // ชุดท่าคอมโบมาตรฐาน (ระบบต่อสู้สุ่มเลือก) ตัวละครเปลี่ยนเองได้ใน def.combos
  SB.DEFAULT_COMBOS = [
    ['jab', 'cross', 'hook'],
    ['jab', 'jab', 'roundhouse'],
    ['cross', 'kick', 'spinKick'],
    ['jab', 'hook', 'upper'],
    ['kick', 'cross', 'highKick'],
    ['jab', 'knee', 'axeKick'],
  ];
  void D;
})(window.SB);
