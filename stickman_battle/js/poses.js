/* =========================================================================
 * poses.js : คลังท่าทาง (pose) ของ stickman + ระบบผสมท่า
 *
 * หน่วยเป็น "องศา" (อ่านง่าย) ตัวละครหันขวาเป็นค่าเริ่มต้น
 *   rot  = หมุนทั้งตัว (+ = ตีลังกาไปข้างหน้า, -90 = นอนหงาย)
 *   lean = ลำตัวโน้มไปหน้า (+) / เอนหลัง (-)
 *   head = ก้มหัว (+) / เงยหน้า (-)
 *   sF,eF = ไหล่/ศอก แขนหน้า   (ไหล่ 0 = แขนห้อยลง, 90 = ชี้ไปหน้า, 180 = ชูขึ้น)
 *   sB,eB = ไหล่/ศอก แขนหลัง   (ศอก + = งอแขนขึ้นไปข้างหน้า)
 *   hF,kF = สะโพก/เข่า ขาหน้า   (สะโพก 0 = ขาตรงลง, 90 = เตะไปข้างหน้า)
 *   hB,kB = สะโพก/เข่า ขาหลัง   (เข่า + = งอเข่า)
 *
 * เพิ่มท่าใหม่: เพิ่ม key ใน SB.POSES ได้เลย (ใส่เฉพาะค่าที่ต่างจาก stand ก็พอ)
 * ========================================================================= */
(function (SB) {
  'use strict';

  SB.POSE_FIELDS = ['rot', 'lean', 'head', 'sF', 'eF', 'sB', 'eB', 'hF', 'kF', 'hB', 'kB'];

  const STAND = { rot: 0, lean: 4, head: 0, sF: 18, eF: 22, sB: -14, eB: 24, hF: 9, kF: 5, hB: -9, kB: 7 };

  // ท่าพื้นฐาน (ค่าที่ไม่ระบุจะใช้ของ stand)
  const P = {
    stand: {},
    guard: { lean: 10, head: 6, sF: 52, eF: 98, sB: 38, eB: 112, hF: 24, kF: 26, hB: -20, kB: 18 },
    casual: { lean: -3, head: -4, sF: 6, eF: 38, sB: -6, eB: 42, hF: 10, kF: 4, hB: -9, kB: 6 },
    daggerStance: { lean: 22, head: -4, sF: 40, eF: 62, sB: 18, eB: 92, hF: 38, kF: 46, hB: -28, kB: 30 },
    crouchReady: { lean: 28, head: -10, sF: 30, eF: 80, sB: 10, eB: 90, hF: 55, kF: 85, hB: -20, kB: 70 },

    // ---- หมัด ----
    jabWind: { lean: 6, sF: 40, eF: 125, sB: 40, eB: 110, hF: 26, kF: 28, hB: -22, kB: 18 },
    jab: { lean: 18, head: 4, sF: 90, eF: 2, sB: 34, eB: 118, hF: 34, kF: 22, hB: -28, kB: 10 },
    crossWind: { lean: 0, sF: 60, eF: 100, sB: 10, eB: 130, hF: 22, kF: 24, hB: -20, kB: 22 },
    cross: { lean: 26, head: 6, sF: 30, eF: 110, sB: 92, eB: 0, hF: 40, kF: 28, hB: -32, kB: 6 },
    hookWind: { lean: 2, sF: 70, eF: 120, sB: 40, eB: 110, hF: 24, kF: 30, hB: -20, kB: 20 },
    hook: { lean: 22, head: 8, sF: 100, eF: 55, sB: 30, eB: 120, hF: 36, kF: 24, hB: -30, kB: 14 },
    upperWind: { lean: 24, head: 4, sF: 8, eF: 135, sB: 40, eB: 110, hF: 52, kF: 72, hB: -14, kB: 60 },
    upper: { lean: -12, head: -14, sF: 165, eF: 18, sB: 20, eB: 100, hF: 14, kF: 4, hB: -16, kB: 8 },
    palmStrike: { lean: 20, sF: 88, eF: 0, sB: -30, eB: 30, hF: 36, kF: 24, hB: -30, kB: 8 },

    // ---- เตะ ----
    kickChamber: { lean: -6, sF: 60, eF: 100, sB: 30, eB: 110, hF: 105, kF: 120, hB: -6, kB: 10 },
    kick: { lean: -18, head: 6, sF: 40, eF: 90, sB: -20, eB: 60, hF: 92, kF: 0, hB: -10, kB: 6 },
    highKick: { lean: -34, head: 10, sF: 30, eF: 80, sB: -40, eB: 40, hF: 138, kF: 0, hB: -6, kB: 4 },
    roundWind: { lean: 8, sF: 60, eF: 100, sB: 30, eB: 110, hF: 20, kF: 20, hB: -50, kB: 100 },
    roundhouse: { lean: -28, head: 8, sF: 50, eF: 80, sB: -30, eB: 60, hF: -4, kF: 6, hB: 100, kB: 2 },
    axeUp: { lean: -20, sF: 60, eF: 90, sB: 20, eB: 80, hF: 172, kF: 0, hB: -10, kB: 10 },
    axeDown: { lean: 18, head: 8, sF: 30, eF: 90, sB: -10, eB: 80, hF: 40, kF: 0, hB: -20, kB: 20 },
    knee: { lean: 12, sF: 70, eF: 110, sB: 60, eB: 120, hF: 100, kF: 135, hB: -14, kB: 8 },
    sweep: { lean: 30, sF: 70, eF: 60, sB: 120, eB: 20, hF: 70, kF: 120, hB: 86, kB: 0 },

    // ---- ป้องกัน / หลบ ----
    block: { lean: -2, head: 14, sF: 96, eF: 128, sB: 84, eB: 136, hF: 28, kF: 34, hB: -26, kB: 26 },
    dodgeBack: { lean: -26, head: -10, sF: 40, eF: 100, sB: 20, eB: 100, hF: 34, kF: 40, hB: -14, kB: 50 },
    duck: { lean: 40, head: -16, sF: 50, eF: 110, sB: 40, eB: 120, hF: 66, kF: 110, hB: -36, kB: 110 },
    slip: { lean: 30, head: 10, sF: 50, eF: 110, sB: 40, eB: 120, hF: 40, kF: 60, hB: -24, kB: 40 },

    // ---- โดนตี ----
    hurt: { lean: -24, head: -26, sF: -24, eF: 40, sB: -40, eB: 30, hF: 18, kF: 16, hB: -16, kB: 18 },
    hurtLow: { lean: 40, head: 20, sF: 20, eF: 80, sB: 0, eB: 90, hF: 30, kF: 40, hB: -20, kB: 30 },
    hurtHeavy: { lean: -42, head: -36, sF: -70, eF: 20, sB: -90, eB: 10, hF: 30, kF: 20, hB: -10, kB: 30 },
    fly: { rot: -30, lean: -28, head: -30, sF: -110, eF: 20, sB: -140, eB: 30, hF: 40, kF: 60, hB: 12, kB: 50 },
    tumble: { rot: -60, lean: 30, head: 30, sF: 40, eF: 100, sB: 30, eB: 120, hF: 110, kF: 130, hB: 90, kB: 130 },
    lie: { rot: -90, lean: 0, head: -6, sF: -150, eF: 10, sB: -170, eB: 20, hF: 6, kF: 10, hB: -4, kB: 18 },
    lieFace: { rot: 90, lean: 0, head: 10, sF: 170, eF: 10, sB: 150, eB: 30, hF: -4, kF: 20, hB: -10, kB: 10 },
    kneel: { lean: 30, head: 20, sF: 40, eF: 30, sB: 0, eB: 30, hF: 90, kF: 92, hB: -10, kB: 140 },

    // ---- อากาศ ----
    jumpCrouch: { lean: 26, head: -8, sF: -20, eF: 60, sB: -40, eB: 60, hF: 60, kF: 100, hB: -16, kB: 90 },
    jumpUp: { lean: 2, head: -10, sF: 160, eF: 20, sB: -30, eB: 40, hF: 30, kF: 60, hB: -14, kB: 20 },
    tuck: { lean: 30, head: 20, sF: 60, eF: 120, sB: 50, eB: 120, hF: 120, kF: 140, hB: 100, kB: 140 },
    air: { lean: 6, head: 0, sF: 60, eF: 90, sB: 30, eB: 100, hF: 50, kF: 80, hB: -16, kB: 40 },
    airKick: { lean: -20, sF: 40, eF: 80, sB: -30, eB: 60, hF: 92, kF: 0, hB: 20, kB: 110 },
    diveKick: { rot: 38, lean: -10, sF: -20, eF: 60, sB: -40, eB: 60, hF: 20, kF: 0, hB: -40, kB: 100 },
    land: { lean: 30, head: -8, sF: 40, eF: 80, sB: -20, eB: 60, hF: 64, kF: 108, hB: -24, kB: 96 },
    superLand: { lean: 36, head: -20, sF: 20, eF: 10, sB: -40, eB: 30, hF: 80, kF: 120, hB: -50, kB: 150 },
    float: { lean: 0, head: -4, sF: 10, eF: 40, sB: -8, eB: 46, hF: 14, kF: 26, hB: -4, kB: 40 },

    // ---- วิ่ง ----
    dash: { lean: 40, head: -18, sF: -50, eF: 60, sB: -70, eB: 50, hF: 50, kF: 70, hB: -40, kB: 60 },
    dashStop: { lean: -14, head: -6, sF: 40, eF: 100, sB: 20, eB: 110, hF: 50, kF: 30, hB: -40, kB: 60 },

    // ---- พลัง ----
    charge: { lean: 6, head: -10, sF: 24, eF: 70, sB: -18, eB: 70, hF: 30, kF: 34, hB: -28, kB: 30 },
    powerRoar: { lean: -16, head: -28, sF: -50, eF: 30, sB: -64, eB: 30, hF: 32, kF: 24, hB: -30, kB: 22 },
    castForward: { lean: 12, sF: 90, eF: 0, sB: -24, eB: 40, hF: 30, kF: 24, hB: -26, kB: 16 },
    castTwo: { lean: 14, sF: 92, eF: 4, sB: 86, eB: 10, hF: 32, kF: 26, hB: -28, kB: 16 },
    castUp: { lean: -8, head: -20, sF: 172, eF: 4, sB: -20, eB: 40, hF: 20, kF: 10, hB: -20, kB: 10 },
    pointUp: { lean: -4, head: -8, sF: 135, eF: 30, sB: -10, eB: 40, hF: 14, kF: 6, hB: -12, kB: 6 },
    fingerPoint: { lean: 4, sF: 82, eF: 18, sB: -8, eB: 42, hF: 12, kF: 6, hB: -10, kB: 6 },
    handSign: { lean: 2, head: 4, sF: 118, eF: 135, sB: -8, eB: 40, hF: 12, kF: 6, hB: -12, kB: 6 },
    armsSpread: { lean: -6, head: -12, sF: 100, eF: 8, sB: -100, eB: 8, hF: 22, kF: 10, hB: -22, kB: 10 },
    summon: { lean: -10, head: -14, sF: 140, eF: 20, sB: -60, eB: 20, hF: 26, kF: 18, hB: -24, kB: 12 },
    beamPose: { lean: 18, head: 4, sF: 95, eF: 0, sB: 80, eB: 16, hF: 46, kF: 36, hB: -40, kB: 10 },
    panting: { lean: 30, head: 16, sF: 10, eF: 30, sB: -4, eB: 30, hF: 30, kF: 34, hB: -20, kB: 30 },
    victory: { lean: -4, head: -10, sF: 8, eF: 40, sB: -8, eB: 46, hF: 10, kF: 4, hB: -10, kB: 6 },

    // ---- มีด (กริชคู่) ----
    slashWind: { lean: -4, sF: 150, eF: 60, sB: 20, eB: 100, hF: 30, kF: 34, hB: -26, kB: 24 },
    slashDown: { lean: 30, head: 10, sF: 40, eF: 0, sB: 30, eB: 100, hF: 46, kF: 40, hB: -34, kB: 10 },
    slashBackWind: { lean: 18, sF: -30, eF: 60, sB: 40, eB: 110, hF: 40, kF: 40, hB: -28, kB: 20 },
    slashUp: { lean: -10, head: -6, sF: 150, eF: 10, sB: 20, eB: 100, hF: 34, kF: 20, hB: -28, kB: 10 },
    stab: { lean: 30, head: 6, sF: 30, eF: 110, sB: 94, eB: 0, hF: 46, kF: 34, hB: -36, kB: 4 },
    crossSlashWind: { lean: 0, sF: 150, eF: 40, sB: 150, eB: 40, hF: 30, kF: 30, hB: -24, kB: 20 },
    crossSlash: { lean: 34, sF: 30, eF: 0, sB: 20, eB: 0, hF: 50, kF: 40, hB: -36, kB: 10 },
  };

  SB.POSES = {};
  for (const k in P) SB.POSES[k] = Object.assign({}, STAND, P[k]);

  // คืนค่า pose (object ใหม่) จากชื่อ หรือ object + ค่าที่อยากทับ
  SB.pose = function (p, over) {
    const base = typeof p === 'string' ? SB.POSES[p] : p;
    if (!base) throw new Error('ไม่มีท่าชื่อ ' + p);
    const out = Object.assign({}, STAND, base);
    if (over) Object.assign(out, over);
    return out;
  };

  SB.mixPose = function (a, b, t, out) {
    out = out || {};
    for (const f of SB.POSE_FIELDS) out[f] = a[f] + (b[f] - a[f]) * t;
    return out;
  };

  /* ประเมินท่าจาก keyframe
   * keys = [[เวลา, ท่า, easing?], ...] easing คือ easing ที่ใช้ "เข้า" key นั้น
   * ท่าเป็นชื่อ (string) หรือ object ก็ได้ */
  SB.evalKeys = function (keys, t, out) {
    if (t <= keys[0][0]) return SB.mixPose(resolve(keys[0][1]), resolve(keys[0][1]), 0, out);
    for (let i = 1; i < keys.length; i++) {
      const k1 = keys[i];
      if (t <= k1[0]) {
        const k0 = keys[i - 1];
        const span = k1[0] - k0[0] || 1e-6;
        const e = SB.ease[k1[2] || 'inOutQuad'];
        return SB.mixPose(resolve(k0[1]), resolve(k1[1]), e((t - k0[0]) / span), out);
      }
    }
    const last = resolve(keys[keys.length - 1][1]);
    return SB.mixPose(last, last, 0, out);
  };
  function resolve(p) { return typeof p === 'string' ? SB.POSES[p] || SB.POSES.stand : Object.assign({}, STAND, p); }
  SB.resolvePose = resolve;
})(window.SB);
