// OHM STORY: สติกแมน 2D เส้นหนา — โอม (พลังแสง) vs เงามืด (พลังความมืด)
// ทุกเฟรมคำนวณจากเวลา t อย่างเดียว (deterministic) ใช้ร่วมกับ render_stick.mjs
//   window.STICK.render(ctx2d, t)   ขนาดภาพ 1080x1920, ยาว 60 วินาที
// เวลาของจังหวะสำคัญ (ปะทะ ระเบิด ฯลฯ) ต้องตรงกับ episodes/2026-12-18_stickman_light_vs_dark/audio/build_audio.py
(function () {
  const W = 1080, H = 1920, G = 1390, DUR = 60;
  const LW = 26;
  const LEN = { torso: 150, neck: 12, headR: 40, ua: 95, fa: 90, th: 112, sh: 112 };
  const D2R = Math.PI / 180;

  // ---------------------------------------------------------------- utils
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, s) => a + (b - a) * s;
  const ramp = (t, a, b) => { const s = clamp((t - a) / (b - a), 0, 1); return s * s * (3 - 2 * s); };
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const EASE = {
    lin: (s) => s,
    io: (s) => s * s * (3 - 2 * s),
    out: (s) => 1 - (1 - s) ** 3,
    in: (s) => s * s,
    snap: (s) => 1 - (1 - s) ** 5,
    step: (s) => (s < 1 ? 0 : 1),
  };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, s) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], s))).join(',')})`; };
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  // numeric track [[t,v],...] smooth between keys
  function num(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
      if (t < tb) return lerp(va, vb, EASE.io((t - ta) / (tb - ta)));
    }
    return keys[keys.length - 1][1];
  }

  // ---------------------------------------------------------------- poses
  // มุมแขน/ขา วัดจากแนวดิ่งลง บวก = ไปข้างหน้า (ทิศที่หัน) ; ข้อที่สองบวกต่อจากข้อแรก
  // lean = ลำตัวเอนไปข้างหน้า, rot = หมุนทั้งตัวรอบสะโพก (บวก = ล้มไปข้างหน้า), spread 1 = หันหน้าเข้ากล้อง
  const DEF = { lean: 0, head: 0, ba: [0, 0], fa: [0, 0], bl: [0, 0], fl: [0, 0], rot: 0, spread: 0 };
  const P = {
    stand: { lean: 2, ba: [-10, 15], fa: [10, 15], bl: [-7, -3], fl: [7, -3] },
    guard: { lean: 10, head: -5, ba: [35, 110], fa: [55, 95], bl: [-28, -12], fl: [26, -14] },
    stance: { lean: 14, head: -6, ba: [40, 105], fa: [70, 80], bl: [-38, -16], fl: [34, -22] },
    punch: { lean: 20, head: -8, ba: [20, 120], fa: [90, 0], bl: [-38, -8], fl: [40, -20] },
    punch2: { lean: 18, head: -8, ba: [90, 0], fa: [40, 110], bl: [-34, -8], fl: [36, -20] },
    uppercut: { lean: 5, head: -15, ba: [10, 110], fa: [150, 25], bl: [-20, -10], fl: [25, -22] },
    kick: { lean: -25, head: 10, ba: [-40, 40], fa: [40, 70], bl: [-8, -4], fl: [100, -5] },
    skick: { lean: -40, head: 15, ba: [-70, 30], fa: [60, 60], bl: [20, -100], fl: [118, -5] },
    flykick: { lean: -20, head: 5, ba: [-60, 40], fa: [30, 60], bl: [20, -110], fl: [80, 0] },
    block: { lean: -5, head: 5, ba: [70, 120], fa: [80, 110], bl: [-25, -12], fl: [22, -14] },
    hit: { lean: -28, head: -25, ba: [-60, 30], fa: [40, 50], bl: [-18, -5], fl: [22, -30] },
    hitFwd: { lean: 35, head: 25, ba: [-70, 20], fa: [-40, 30], bl: [-35, -20], fl: [20, -10] },
    crouch: { lean: 30, head: -15, ba: [-45, 20], fa: [50, 30], bl: [40, -120], fl: [75, -125] },
    descend: { lean: 0, head: -5, ba: [-28, 10], fa: [28, 10], bl: [-5, -12], fl: [8, -18] },
    dive: { lean: 5, head: 10, ba: [-150, -10], fa: [160, 10], bl: [-10, -30], fl: [15, -40] },
    tuck: { lean: 15, head: 0, ba: [-30, 60], fa: [60, 80], bl: [60, -130], fl: [90, -130] },
    dash: { lean: 40, head: -30, ba: [-70, 20], fa: [-50, 30], bl: [-50, -60], fl: [60, -50] },
    point: { lean: -5, head: 5, ba: [-20, -100], fa: [95, -5], bl: [-12, -3], fl: [14, -3] },
    laugh: { lean: -14, head: -22, ba: [20, 100], fa: [30, 95], bl: [-12, -3], fl: [12, -4] },
    laugh2: { lean: -6, head: -10, ba: [25, 105], fa: [35, 100], bl: [-12, -3], fl: [12, -4] },
    rage: { lean: 12, head: 12, ba: [-28, -15], fa: [28, -20], bl: [-30, -8], fl: [30, -10] },
    cast: { lean: 8, head: -5, ba: [-30, 40], fa: [95, -10], bl: [-30, -6], fl: [28, -12] },
    castUp: { lean: -8, head: -15, ba: [-30, 40], fa: [160, -10], bl: [-30, -6], fl: [28, -12] },
    castDown: { lean: 20, head: 5, ba: [-30, 40], fa: [40, -10], bl: [-34, -8], fl: [32, -18] },
    walkA: { lean: 6, ba: [25, 20], fa: [-25, 15], bl: [-22, -5], fl: [25, -10] },
    walkB: { lean: 6, ba: [-25, 15], fa: [25, 20], bl: [25, -10], fl: [-22, -5] },
    charge: { lean: 0, head: -12, ba: [35, -10], fa: [35, -10], bl: [16, -3], fl: [16, -3], spread: 1 },
    beam: { lean: 15, head: -5, ba: [86, 0], fa: [92, 0], bl: [-40, -5], fl: [35, -25] },
    beamBrace: { lean: -10, head: 5, ba: [84, 5], fa: [88, 5], bl: [-45, -10], fl: [45, -5] },
    kneel: { lean: 35, head: -20, ba: [10, 20], fa: [55, 20], bl: [10, -110], fl: [85, -90] },
    lieBack: { lean: 0, head: 5, ba: [-20, 10], fa: [15, 10], bl: [-4, 0], fl: [6, -6], rot: -90 },
    lieFront: { lean: 0, head: -5, ba: [-20, 10], fa: [15, 10], bl: [-4, 0], fl: [6, -6], rot: 90 },
    pushup: { lean: 0, head: -25, ba: [-50, 10], fa: [-40, 10], bl: [0, 0], fl: [10, -20], rot: 55 },
    struggle: { lean: 0, head: 20, ba: [-40, 60], fa: [60, 70], bl: [-10, -25], fl: [15, -35] },
    front: { lean: 0, head: 0, ba: [12, 8], fa: [12, 8], bl: [6, 0], fl: [6, 0], spread: 1 },
  };
  const mkPose = (name, o) => Object.assign({}, DEF, P[name], o || {});
  function lerpPose(a, b, s) {
    const r = {};
    for (const k in DEF) r[k] = Array.isArray(DEF[k]) ? [lerp(a[k][0], b[k][0], s), lerp(a[k][1], b[k][1], s)] : lerp(a[k], b[k], s);
    return r;
  }

  // ---------------------------------------------------------------- tracks
  function prep(keys) {
    let prev = { x: 0, air: 0, f: 1 };
    return keys.map((k) => {
      const r = Object.assign({}, prev, k);
      r.P = mkPose(k.p, k.o);
      prev = { x: r.x, air: 0, f: r.f };
      if (k.air !== undefined) prev.air = k.air; else prev.air = r.air;
      return r;
    });
  }
  function walk(t0, t1, x0, x1, step) {
    const out = []; const n = Math.max(1, Math.round((t1 - t0) / step));
    for (let i = 1; i <= n; i++) out.push({ t: t0 + i * (t1 - t0) / n, p: i % 2 ? 'walkA' : 'walkB', x: lerp(x0, x1, i / n), e: 'lin' });
    return out;
  }
  function evalTrack(keys, t) {
    let a = keys[0], b = keys[0], u = 0;
    if (t >= keys[keys.length - 1].t) { a = b = keys[keys.length - 1]; }
    else if (t > keys[0].t) {
      for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; u = (t - a.t) / (b.t - a.t); break; }
    }
    const s = a === b ? 0 : EASE[b.e || 'io'](u);
    return {
      pose: a === b ? a.P : lerpPose(a.P, b.P, s),
      x: lerp(a.x, b.x, s),
      air: lerp(a.air, b.air, s) + (a === b ? 0 : (b.arc || 0) * 4 * u * (1 - u)),
      f: a === b ? a.f : (b.e === 'step' ? (u < 1 ? a.f : b.f) : (u < 0.5 ? a.f : b.f)),
    };
  }

  // ---------------------------------------------------------------- choreography
  const O_KEYS = prep([
    // ฉาก 1: ลงมาในลำแสง
    { t: 0, p: 'descend', x: 230, air: 1300, f: 1 },
    { t: 2.45, p: 'descend', air: 1100 },
    { t: 3.0, p: 'crouch', air: 0, e: 'in' },
    { t: 3.9, p: 'stand' },
    // ฉาก 2: เผชิญหน้า
    { t: 6.5, p: 'stand', x: 232, o: { head: -4 } },
    { t: 8.0, p: 'stand', o: { head: 3 } },
    { t: 9.3, p: 'stand' },
    { t: 10.0, p: 'stance', x: 220 },
    { t: 11.6, p: 'stance', x: 232 },
    { t: 13.2, p: 'stance', x: 222 },
    { t: 14.0, p: 'stance', x: 220 },
    // ฉาก 3: ประมือ
    { t: 14.3, p: 'dash', x: 290 },
    { t: 14.55, p: 'punch', x: 312, e: 'snap' },
    { t: 14.9, p: 'guard', x: 262, e: 'out' },
    { t: 15.32, p: 'block', x: 282, e: 'snap' },
    { t: 15.6, p: 'block', x: 255, e: 'out' },
    { t: 15.85, p: 'guard', x: 270 },
    { t: 16.1, p: 'punch', x: 305, e: 'snap' },
    { t: 16.45, p: 'guard', x: 295 },
    { t: 16.78, p: 'crouch', x: 290, e: 'snap' },
    { t: 17.08, p: 'crouch', x: 300 },
    { t: 17.35, p: 'uppercut', x: 340, e: 'snap' },
    { t: 17.75, p: 'guard', x: 330 },
    { t: 18.8, p: 'guard', x: 332 },
    { t: 18.9, p: 'block', x: 330, e: 'snap' },
    { t: 19.15, p: 'block', x: 270, e: 'out' },
    { t: 19.45, p: 'guard', x: 300 },
    { t: 19.75, p: 'tuck', x: 330, air: 170, e: 'out' },
    { t: 20.0, p: 'skick', x: 350, air: 70, e: 'snap' },
    { t: 20.3, p: 'guard', x: 335, air: 0, e: 'in' },
    { t: 20.6, p: 'punch', x: 340, e: 'snap' },
    { t: 20.78, p: 'guard', x: 335 },
    { t: 20.9, p: 'block', x: 332, e: 'snap' },
    { t: 21.05, p: 'guard', x: 335 },
    { t: 21.2, p: 'punch2', x: 342, e: 'snap' },
    { t: 21.38, p: 'guard', x: 335 },
    { t: 21.5, p: 'block', x: 330, e: 'snap' },
    { t: 21.75, p: 'guard', x: 335 },
    { t: 22.0, p: 'guard', x: 330 },
    { t: 22.25, p: 'kick', x: 350, e: 'snap' },
    { t: 22.6, p: 'guard', x: 340 },
    { t: 23.9, p: 'guard', x: 340, o: { head: -6 } },
    { t: 24.3, p: 'guard', x: 340, o: { head: 6, lean: 0 } },
    { t: 24.62, p: 'guard', x: 340, o: { head: -4 } },
    { t: 24.8, p: 'hitFwd', x: 360, e: 'snap' },
    { t: 25.6, p: 'tuck', x: 640, air: 0, arc: 170, e: 'lin', o: { rot: 400 } },
    { t: 25.9, p: 'lieFront', x: 690, e: 'out', o: { rot: 450 } },
    // ฉาก 4: เพลี่ยงพล้ำ
    { t: 26.0, p: 'lieFront', x: 690, e: 'step' },
    { t: 26.6, p: 'pushup', x: 690 },
    { t: 27.3, p: 'pushup', x: 690 },
    { t: 27.6, p: 'struggle', x: 660, air: 120, e: 'out' },
    { t: 28.6, p: 'struggle', x: 640, air: 360 },
    { t: 29.25, p: 'lieBack', x: 620, air: 0, e: 'in' },
    { t: 29.7, p: 'lieBack', x: 620 },
    { t: 30.15, p: 'struggle', x: 600, air: 300, e: 'out' },
    { t: 30.55, p: 'lieBack', x: 590, air: 0, e: 'in' },
    { t: 30.9, p: 'lieBack' },
    { t: 31.15, p: 'struggle', x: 610, air: 120, e: 'out' },
    { t: 31.85, p: 'lieBack', x: 900, air: 0, arc: 260, e: 'lin' },
    { t: 32.1, p: 'lieBack', x: 905, e: 'out' },
    // ฉาก 5: ลุกขึ้น
    { t: 36.5, p: 'lieBack', x: 905 },
    { t: 36.75, p: 'lieBack', x: 905, o: { fa: [55, 30] } },
    { t: 37.05, p: 'lieBack', x: 905 },
    { t: 37.1, p: 'lieFront', x: 905, f: -1, e: 'step' },
    { t: 37.7, p: 'pushup', x: 905 },
    { t: 38.2, p: 'kneel', x: 900 },
    { t: 39.4, p: 'stand', o: { head: 28, lean: 12 } },
    { t: 39.8, p: 'stand', o: { head: -8 }, e: 'snap' },
    { t: 40.4, p: 'charge' },
    { t: 42.6, p: 'charge', x: 905 },
    { t: 43.3, p: 'beam', x: 920 },
    // ฉาก 6: ปะทะลำแสง
    { t: 47.0, p: 'beam', x: 920 },
    { t: 49.0, p: 'beamBrace', x: 950 },
    { t: 49.8, p: 'beam', x: 935, e: 'snap', o: { lean: 25 } },
    { t: 52.0, p: 'beam', x: 925 },
    // ฉาก 7: จบ
    { t: 53.2, p: 'stand', x: 925, o: { head: 5 } },
    { t: 55.8, p: 'stand', x: 925 },
    { t: 57.0, p: 'front', x: 925 },
    { t: 60, p: 'front', x: 925 },
  ]);

  const laughKeys = []; for (let i = 0; i < 18; i++) laughKeys.push({ t: 35.2 + i * 0.2, p: i % 2 ? 'laugh2' : 'laugh', x: 480 });
  const D_KEYS = prep([
    // ฉาก 1: พุ่งลงกระแทกพื้น
    { t: 0, p: 'dive', x: 850, air: 950, f: -1 },
    { t: 0.5, p: 'dive', air: 800 },
    { t: 1.2, p: 'crouch', air: 0, e: 'in' },
    { t: 2.2, p: 'stand', x: 850, o: { lean: 6, head: 6 } },
    { t: 4.5, p: 'stand', x: 850, o: { lean: 4 } },
    // ฉาก 2
    { t: 6.0, p: 'guard', x: 855 },
    { t: 8.0, p: 'guard', x: 850 },
    { t: 8.5, p: 'point', x: 845, e: 'out' },
    { t: 9.7, p: 'point', x: 845 },
    { t: 10.2, p: 'guard', x: 850 },
    { t: 11.8, p: 'guard', x: 840 },
    { t: 13.0, p: 'guard', x: 852 },
    { t: 14.0, p: 'guard', x: 860 },
    // ฉาก 3
    { t: 14.3, p: 'dash', x: 790 },
    { t: 14.55, p: 'punch', x: 768, e: 'snap' },
    { t: 14.9, p: 'guard', x: 815, e: 'out' },
    { t: 15.1, p: 'dash', x: 700 },
    { t: 15.32, p: 'punch', x: 515, e: 'snap' },
    { t: 15.7, p: 'guard', x: 540 },
    { t: 16.1, p: 'hit', x: 560, e: 'snap' },
    { t: 16.45, p: 'guard', x: 570 },
    { t: 16.78, p: 'kick', x: 560, e: 'snap' },
    { t: 17.08, p: 'guard', x: 565 },
    { t: 17.38, p: 'hit', x: 580, air: 20, e: 'snap' },
    { t: 17.9, p: 'hit', x: 660, air: 170, e: 'out', o: { rot: -30 } },
    { t: 18.3, p: 'crouch', x: 700, air: 0, e: 'in' },
    { t: 18.55, p: 'dash', x: 640 },
    { t: 18.9, p: 'flykick', x: 540, air: 110, e: 'out' },
    { t: 19.25, p: 'guard', x: 575, air: 0, e: 'in' },
    { t: 19.95, p: 'block', x: 580, e: 'snap' },
    { t: 20.25, p: 'block', x: 600 },
    { t: 20.45, p: 'guard', x: 572 },
    { t: 20.6, p: 'block', x: 570, e: 'snap' },
    { t: 20.78, p: 'guard', x: 570 },
    { t: 20.9, p: 'punch2', x: 565, e: 'snap' },
    { t: 21.05, p: 'guard', x: 570 },
    { t: 21.2, p: 'block', x: 572, e: 'snap' },
    { t: 21.38, p: 'guard', x: 570 },
    { t: 21.5, p: 'punch', x: 565, e: 'snap' },
    { t: 21.75, p: 'guard', x: 570 },
    { t: 22.0, p: 'guard', x: 568 },
    { t: 22.3, p: 'hit', x: 600, e: 'snap' },
    { t: 22.75, p: 'hit', x: 720, e: 'out', o: { lean: -15 } },
    { t: 23.1, p: 'guard', x: 720 },
    { t: 23.45, p: 'rage', x: 720 },
    { t: 23.9, p: 'rage', x: 720 },
    { t: 24.05, p: 'crouch', x: 720 },
    { t: 24.3, p: 'crouch', x: 100, f: 1, e: 'step' },
    { t: 24.45, p: 'guard', x: 100 },
    { t: 24.78, p: 'punch', x: 115, e: 'snap' },
    { t: 25.2, p: 'guard', x: 110 },
    // ฉาก 4: หนวดเงา
    { t: 26.6, p: 'guard', x: 110 },
    { t: 27.0, p: 'cast', x: 115, e: 'out' },
    { t: 28.0, p: 'cast', x: 115 },
    { t: 28.6, p: 'castUp', x: 115 },
    { t: 29.25, p: 'castDown', x: 118, e: 'in' },
    { t: 29.7, p: 'cast', x: 115 },
    { t: 30.15, p: 'castUp', x: 115 },
    { t: 30.55, p: 'castDown', x: 118, e: 'in' },
    { t: 30.9, p: 'cast', x: 115 },
    { t: 31.15, p: 'castUp', x: 115 },
    { t: 31.85, p: 'cast', x: 120, e: 'snap', o: { lean: 25 } },
    { t: 32.0, p: 'stand', x: 115 },
    ...walk(32.0, 35.0, 115, 480, 0.5),
    ...laughKeys,
    // ฉาก 5
    { t: 38.8, p: 'guard', x: 480 },
    { t: 40.8, p: 'guard', x: 480 },
    { t: 41.5, p: 'block', x: 300, e: 'out' },
    { t: 42.3, p: 'block', x: 290 },
    { t: 42.9, p: 'tuck', x: 150, arc: 120, e: 'io' },
    { t: 43.3, p: 'beam', x: 150 },
    // ฉาก 6
    { t: 47.0, p: 'beam', x: 150 },
    { t: 49.0, p: 'beam', x: 140, o: { lean: 25 } },
    { t: 50.0, p: 'beamBrace', x: 130 },
    { t: 51.8, p: 'beamBrace', x: 110 },
    { t: 52.1, p: 'hit', x: 100, air: 60, e: 'snap' },
    { t: 52.9, p: 'kneel', x: 70, air: 0, e: 'in' },
    { t: 60, p: 'kneel', x: 70 },
  ]);

  const OHM = { line: '#101014', glow: '#ffd76a', eye: '#ffffff', eyeGlow: '#ffe27a' };
  const DARK = { line: '#08060c', glow: '#9b3cff', eye: '#ff2a3a', eyeGlow: '#ff2a3a' };

  const O_AURA = [[0, 0], [2.5, 0.6], [3.2, 1.0], [5, 0.6], [8, 0.8], [10, 1.0], [14, 0.7], [26, 0.7], [27.4, 0.6], [31.8, 0.12], [39.6, 0.12], [39.9, 0.6], [42.5, 1.6], [44, 1.4], [49.4, 1.1], [49.8, 2.0], [52.3, 1.6], [57, 0.35], [60, 0.3]];
  const D_AURA = [[0, 0.8], [6, 0.7], [10, 1.0], [23.3, 0.8], [23.5, 1.8], [24.5, 1.0], [26, 1.2], [31, 1.4], [36, 1.2], [41.3, 1.2], [41.6, 0.7], [43, 1.4], [49.5, 1.5], [52, 1.0], [52.2, 0.3], [56, 0]];
  const O_EYE = [[0, 0], [39.7, 0], [39.85, 1], [52, 1], [57, 0.2], [60, 0.2]];
  function oAlpha(t) { return ramp(t, 2.45, 2.6); }
  function dAlpha(t) {
    if (t >= 24.05 && t < 24.4) return t < 24.1 ? 1 - (t - 24.05) / 0.05 : t < 24.35 ? 0 : (t - 24.35) / 0.05;
    return 1 - ramp(t, 53.4, 56.6);
  }

  // ---------------------------------------------------------------- skeleton
  function rot2(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }
  function skeleton(st, t, seed) {
    const p = st.pose, f = st.f;
    const sb = f * (1 - 2 * p.spread);
    const br = Math.sin(t * 3.1 + seed) * 1.6; // หายใจ
    const lean = p.lean + br;
    const dir = (a, sg) => [Math.sin(a * D2R) * sg, Math.cos(a * D2R)];
    const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];
    const hip = [0, 0];
    const up = [Math.sin(lean * D2R) * f, -Math.cos(lean * D2R)];
    const sh = add(hip, up, LEN.torso);
    const hd = lean + p.head;
    const hup = [Math.sin(hd * D2R) * f, -Math.cos(hd * D2R)];
    const neck = add(sh, hup, LEN.neck);
    const head = add(sh, hup, LEN.neck + LEN.headR);
    const armB = Math.sin(t * 3.1 + seed + 1) * 3;
    const limb = (root, a, l1, l2, sg) => { const m = add(root, dir(a[0], sg), l1); return [m, add(m, dir(a[0] + a[1], sg), l2)]; };
    const J = {
      hip, sh, neck, head,
      bA: limb(sh, [p.ba[0] + armB, p.ba[1]], LEN.ua, LEN.fa, sb),
      fA: limb(sh, [p.fa[0] - armB, p.fa[1]], LEN.ua, LEN.fa, f),
      bL: limb(hip, p.bl, LEN.th, LEN.sh, sb),
      fL: limb(hip, p.fl, LEN.th, LEN.sh, f),
    };
    const rv = p.rot * f * D2R;
    const pts = ['sh', 'neck', 'head'];
    for (const k of pts) J[k] = rot2(J[k], rv);
    for (const k of ['bA', 'fA', 'bL', 'fL']) J[k] = J[k].map((q) => rot2(q, rv));
    J.headAng = hd * f * D2R + rv; J.f = f; J.spread = p.spread;
    // วางบนพื้น
    let maxY = J.head[1] + LEN.headR - LW / 2;
    for (const k of ['bA', 'fA', 'bL', 'fL']) for (const q of J[k]) maxY = Math.max(maxY, q[1]);
    maxY = Math.max(maxY, J.sh[1], 0);
    const ox = st.x, oy = G - LW / 2 - maxY - st.air;
    const mv = (q) => [q[0] + ox, q[1] + oy];
    J.hip = mv(J.hip); for (const k of pts) J[k] = mv(J[k]);
    for (const k of ['bA', 'fA', 'bL', 'fL']) J[k] = J[k].map(mv);
    J.chest = [lerp(J.hip[0], J.sh[0], 0.6), lerp(J.hip[1], J.sh[1], 0.6)];
    return J;
  }
  const oJ = (t) => skeleton(evalTrack(O_KEYS, t), t, 0);
  const dJ = (t) => skeleton(evalTrack(D_KEYS, t), t, 2.1);

  // ---------------------------------------------------------------- figure drawing
  const HAIR = [[-1.05, 0.3], [-1.38, 0.08], [-1.12, -0.18], [-1.45, -0.5], [-1.02, -0.66], [-1.18, -1.02], [-0.66, -1.0], [-0.62, -1.4], [-0.22, -1.12], [0.08, -1.46], [0.34, -1.06], [0.78, -1.28], [0.8, -0.88], [1.28, -0.78], [1.02, -0.5], [1.2, -0.22], [0.92, -0.18], [0.86, 0.12], [0.62, -0.2], [0.48, 0.02], [0.32, -0.3], [-0.1, -0.55], [-0.6, -0.4], [-0.95, 0.05]];
  const HAIR_F = [[-1.1, 0.25], [-1.42, -0.15], [-1.15, -0.45], [-1.3, -0.85], [-0.8, -1.05], [-0.62, -1.42], [-0.2, -1.15], [0.12, -1.48], [0.38, -1.1], [0.8, -1.3], [0.85, -0.92], [1.35, -0.8], [1.12, -0.42], [1.4, -0.12], [1.08, 0.25], [0.9, -0.15], [0.62, 0.0], [0.45, -0.28], [0.15, 0.05], [-0.1, -0.3], [-0.38, 0.02], [-0.6, -0.28], [-0.88, 0.0]];
  function drawHair(c, J) {
    const R = LEN.headR, front = J.spread > 0.5;
    const pts = front ? HAIR_F : HAIR;
    c.save(); c.translate(J.head[0], J.head[1]); c.rotate(J.headAng); c.scale(front ? 1 : J.f, 1);
    c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0] * R, q[1] * R) : c.moveTo(q[0] * R, q[1] * R))); c.closePath();
    c.fillStyle = '#3b2416'; c.fill();
    c.lineWidth = 5; c.strokeStyle = '#0d0806'; c.lineJoin = 'round'; c.stroke();
    // ไฮไลต์ผม
    c.strokeStyle = 'rgba(150,100,70,0.55)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-0.7 * R, -0.75 * R); c.quadraticCurveTo(-0.2 * R, -1.05 * R, 0.4 * R, -0.85 * R); c.stroke();
    c.restore();
  }
  function drawEyes(c, J, who, glow) {
    const R = LEN.headR, front = J.spread > 0.5;
    c.save(); c.translate(J.head[0], J.head[1]); c.rotate(J.headAng); c.scale(front ? 1 : J.f, 1);
    const eyes = front ? [[-0.38, 0.12], [0.38, 0.12]] : [[0.55, 0.12]];
    const col = who === 'O' ? (glow > 0.5 ? OHM.eyeGlow : OHM.eye) : DARK.eye;
    if (who === 'D' || glow > 0.05) {
      c.globalCompositeOperation = 'lighter';
      for (const e of eyes) {
        const g = c.createRadialGradient(e[0] * R, e[1] * R, 0, e[0] * R, e[1] * R, R * (who === 'D' ? 0.9 : 1.3 * glow));
        g.addColorStop(0, rgba(who === 'D' ? '#ff2a3a' : '#ffe27a', 0.85)); g.addColorStop(1, rgba(who === 'D' ? '#ff2a3a' : '#ffe27a', 0));
        c.fillStyle = g; c.fillRect(-2 * R, -2 * R, 4 * R, 4 * R);
      }
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = col;
    for (const e of eyes) {
      const sx = front && e[0] < 0 ? -1 : 1;
      c.save(); c.translate(e[0] * R, e[1] * R); c.scale(sx, 1); c.rotate(who === 'D' ? 0.35 : 0.22);
      c.beginPath(); c.ellipse(0, 0, R * 0.22, R * (who === 'D' ? 0.09 : 0.11), 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.restore();
  }
  function drawTag(c, J) {
    const ang = Math.atan2(J.sh[1] - J.hip[1], J.sh[0] - J.hip[0]) + Math.PI / 2;
    c.save(); c.translate(J.sh[0], J.sh[1]); c.rotate(ang);
    const fx = J.spread > 0.5 ? 0 : J.f * 14;
    c.strokeStyle = '#c9ced8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-12, -2); c.quadraticCurveTo(fx, 26, fx, 34); c.moveTo(12, -2); c.quadraticCurveTo(fx, 26, fx, 34); c.stroke();
    c.fillStyle = '#dfe3ea'; c.strokeStyle = '#5c6270'; c.lineWidth = 2;
    c.beginPath(); c.rect(fx - 7, 33, 14, 21); c.fill(); c.stroke();
    c.restore();
  }
  function drawFig(c, J, who, o) {
    const ch = who === 'O' ? OHM : DARK;
    c.save(); c.globalAlpha = o.alpha;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = LW; c.strokeStyle = ch.line; c.fillStyle = ch.line;
    if (o.glow > 0) { c.shadowColor = ch.glow; c.shadowBlur = 18 + 34 * Math.min(o.glow, 2); }
    if (o.dash > 0) { const g = 2 + o.dash * 46; c.setLineDash([Math.max(2, 40 - o.dash * 36), g]); }
    const seg = (a) => { c.beginPath(); c.moveTo(a[0][0], a[0][1]); for (let i = 1; i < a.length; i++) c.lineTo(a[i][0], a[i][1]); c.stroke(); };
    seg([J.sh, J.bA[0], J.bA[1]]);
    seg([J.hip, J.bL[0], J.bL[1]]);
    seg([J.hip, J.fL[0], J.fL[1]]);
    seg([J.hip, J.sh, J.neck]);
    c.setLineDash([]);
    c.beginPath(); c.arc(J.head[0], J.head[1], LEN.headR * (1 - 0.6 * (o.dash || 0)), 0, Math.PI * 2); c.fill();
    if (o.dash > 0) { const g = 2 + o.dash * 46; c.setLineDash([Math.max(2, 40 - o.dash * 36), g]); }
    seg([J.sh, J.fA[0], J.fA[1]]);
    c.setLineDash([]);
    c.shadowBlur = 0;
    if (!o.ghost) {
      if (who === 'O') { drawTag(c, J); drawHair(c, J); }
      drawEyes(c, J, who, o.eye || 0);
    }
    c.restore();
  }

  // ---------------------------------------------------------------- effects data (เวลาตรงกับเสียง)
  const IMP = [
    [1.2, 850, G, 'D', 2.0], [3.0, 230, G, 'L', 1.3], [14.55, 540, 1035, 'W', 1.6], [15.32, 335, 1010, 'D', 0.8],
    [16.1, 548, 1060, 'L', 1.0], [17.38, 560, 975, 'L', 1.1], [18.9, 370, 1030, 'D', 1.0], [20.0, 568, 1000, 'L', 0.9],
    [20.6, 452, 1035, 'W', 0.6], [20.9, 448, 1035, 'W', 0.6], [21.2, 452, 1035, 'W', 0.6], [21.5, 448, 1035, 'W', 0.6],
    [22.27, 572, 1090, 'L', 1.0], [23.5, 720, 1090, 'D', 1.6], [24.8, 335, 1060, 'D', 1.3],
    [29.25, 620, G, 'D', 1.4], [30.55, 590, G, 'D', 1.4], [31.85, 900, G, 'D', 1.0],
    [40.4, 905, G, 'L', 1.8], [44.3, 535, 1040, 'W', 1.8], [49.8, 920, 1080, 'L', 1.6], [52.0, 150, 1080, 'W', 3.2],
  ];
  const DUST = [[1.2, 850, 1.6], [3.0, 230, 1.0], [14.3, 290, 0.6], [14.3, 790, 0.6], [15.6, 255, 0.6], [18.3, 700, 0.8], [19.15, 270, 0.8], [20.3, 335, 0.6], [22.75, 720, 0.8], [25.9, 690, 1.2], [29.25, 620, 1.4], [30.55, 590, 1.4], [31.85, 900, 1.2], [41.5, 300, 0.8], [43.3, 150, 0.8], [49.0, 950, 0.8], [52.9, 70, 1.0]];
  const SMOKE = [[1.2, 850, G - 40, 1.6], [24.05, 720, 1080, 1.2], [24.32, 100, 1080, 1.2], [52.0, 150, 1050, 2.0]];
  const CRACK = [[1.2, 850, 'D', 1.4, 1], [29.25, 620, 'D', 0.9, 2], [30.55, 590, 'D', 0.9, 3], [40.4, 905, 'L', 1.6, 4]];
  const FLASH = [[1.2, 0.5, '#b080ff', 0.25], [2.55, 0.9, '#fff8e0', 0.35], [3.0, 0.4, '#fff0c0', 0.3], [14.55, 0.45, '#ffffff', 0.15], [24.8, 0.3, '#c090ff', 0.15], [39.8, 0.5, '#ffe9a0', 0.3], [40.4, 0.6, '#fff3c0', 0.4], [44.3, 0.6, '#ffffff', 0.25], [49.8, 0.55, '#fff3c0', 0.3], [52.0, 1.0, '#ffffff', 0.9]];
  const SHAKE = [[1.2, 40], [3.0, 14], [14.55, 26], [15.32, 10], [16.1, 12], [17.38, 16], [18.9, 12], [20.0, 10], [20.6, 5], [20.9, 5], [21.2, 5], [21.5, 5], [22.27, 14], [23.5, 18], [24.8, 20], [25.9, 14], [29.25, 34], [30.55, 34], [31.85, 22], [39.8, 8], [40.4, 22], [44.3, 26], [49.8, 24], [52.0, 55]];
  const IMPC = { L: ['#fff6c8', '#ffcf4a'], D: ['#e2b8ff', '#9b3cff'], W: ['#ffffff', '#bfe2ff'] };
  const MOOD = [[0, '#1a2042', '#463a6c', 0.3], [2.4, '#1a2042', '#463a6c', 0.28], [3.2, '#26315c', '#75669a', 0.1], [26, '#26315c', '#75669a', 0.12], [28.5, '#150f2a', '#43255a', 0.4], [39.7, '#150f2a', '#43255a', 0.42], [42.5, '#2a3262', '#a98660', 0.06], [52, '#2a3262', '#a98660', 0.04], [53.2, '#3d5585', '#e0a47e', 0], [60, '#5677aa', '#f2b98d', 0]];
  const CLASH = [[44.0, 535], [44.35, 535], [45.5, 560], [46.5, 515], [47.2, 545], [49.0, 640], [49.8, 630], [50.5, 560], [51.3, 450], [51.8, 385], [52.0, 330]];

  function moodAt(t) {
    if (t <= MOOD[0][0]) return MOOD[0];
    for (let i = 0; i < MOOD.length - 1; i++) {
      const a = MOOD[i], b = MOOD[i + 1];
      if (t < b[0]) { const s = EASE.io((t - a[0]) / (b[0] - a[0])); return [t, mixHex(a[1], b[1], s), mixHex(a[2], b[2], s), lerp(a[3], b[3], s)]; }
    }
    const l = MOOD[MOOD.length - 1]; return [t, mixHex(l[1], l[1], 0), mixHex(l[2], l[2], 0), l[3]];
  }

  // ---------------------------------------------------------------- camera
  const CAM = [
    [0, 760, 950, 1.0], [1.15, 830, 1080, 1.1, 'in'], [2.25, 830, 1090, 1.14], [2.8, 260, 1060, 1.1], [3.7, 250, 1070, 1.14],
    [5.3, 540, 1130, 1.1], [11.95, 540, 1140, 1.32],
    [12.0, 'O', 0, 2.5, 'step'], [12.85, 'O', 0, 2.7], [12.9, 'D', 0, 2.5, 'step'], [13.75, 'D', 0, 2.7],
    [13.8, 540, 1130, 1.2, 'step'], [14.2, 'M', 1140, 1.42], [24.0, 'M', 1140, 1.42], [24.4, 'M', 1130, 1.3],
    [25.2, 420, 1100, 1.05], [26.2, 420, 1080, 1.0], [27.3, 400, 1040, 0.98], [31.0, 450, 1040, 0.98],
    [32.0, 800, 1250, 1.45], [35.5, 680, 1120, 1.05],
    [36.0, 880, 1260, 1.8, 'step'], [38.0, 880, 1230, 1.7], [39.5, 890, 1150, 1.5], [39.75, 'O', 0, 2.8, 'step'], [40.15, 'O', 0, 2.9],
    [40.25, 700, 1200, 0.95, 'step'], [42.8, 690, 1120, 1.08], [43.4, 535, 1100, 1.0], [47.0, 540, 1100, 1.02], [47.6, 620, 1080, 1.5],
    [49.3, 640, 1080, 1.55], [49.5, 'O', 0, 2.4, 'step'], [50.0, 'O', 0, 2.5], [50.1, 540, 1100, 1.0, 'step'], [51.6, 450, 1100, 1.05],
    [52.2, 230, 1120, 1.15], [55.0, 160, 1180, 1.45], [56.6, 900, 1100, 1.55], [58.0, 905, 1080, 1.65], [60, 780, 1050, 1.12],
  ];
  function camPoint(k, t) {
    if (k[1] === 'O' || k[1] === 'D') { const J = k[1] === 'O' ? oJ(t) : dJ(t); return [J.head[0], J.head[1] + 70, k[3]]; }
    if (k[1] === 'M') {
      let mx = 0; for (let i = 0; i < 5; i++) { const tt = t - i * 0.05; mx += (evalTrack(O_KEYS, tt).x + evalTrack(D_KEYS, tt).x) / 2; }
      return [mx / 5, k[2], k[3]];
    }
    return [k[1], k[2], k[3]];
  }
  function camera(t) {
    let a = CAM[0], b = CAM[0], u = 0;
    if (t >= CAM[CAM.length - 1][0]) a = b = CAM[CAM.length - 1];
    else for (let i = 0; i < CAM.length - 1; i++) if (t < CAM[i + 1][0]) { a = CAM[i]; b = CAM[i + 1]; u = (t - a[0]) / (b[0] - a[0]); break; }
    const s = a === b ? 0 : EASE[b[4] || 'io'](u);
    const A = camPoint(a, t), B = camPoint(b, t);
    let x = lerp(A[0], B[0], s), y = lerp(A[1], B[1], s), z = lerp(A[2], B[2], s);
    let tr = 0; for (const [te, amp] of SHAKE) if (t >= te) tr += amp * Math.exp(-(t - te) / 0.22);
    if (t > 40.4 && t < 43.3) tr += 4;
    if (t > 44.3 && t < 52) tr += 6 + (t > 49.8 ? 5 : 0);
    x += tr * (Math.sin(t * 71.3) + 0.5 * Math.sin(t * 113.7)) / 1.5;
    y += tr * (Math.cos(t * 67.1) + 0.5 * Math.sin(t * 97.3)) / 1.5;
    return { x, y, z, r: tr * 0.0007 * Math.sin(t * 91) };
  }

  // ---------------------------------------------------------------- background
  function drawSky(c, t, m, cam) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, m[1]); g.addColorStop(0.75, m[2]); g.addColorStop(1, m[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const night = clamp(m[3] * 2.5, 0, 1);
    // ดาว
    for (let i = 0; i < 90; i++) {
      const x = hash(i) * W - (cam.x - 540) * 0.05, y = hash(i + 50) * H * 0.55;
      const a = (0.25 + 0.75 * night) * (0.5 + 0.5 * Math.sin(t * (1 + hash(i + 9) * 3) + i)) * (1 - ramp(t, 52, 58));
      c.fillStyle = `rgba(255,255,255,${a * 0.8})`; c.fillRect(((x % W) + W) % W, y, 3, 3);
    }
    // ดวงจันทร์ / แสงรุ่งตอนจบ
    const mx = 830 - (cam.x - 540) * 0.08, my = 360;
    let gg = c.createRadialGradient(mx, my, 40, mx, my, 360);
    gg.addColorStop(0, 'rgba(240,230,255,0.35)'); gg.addColorStop(1, 'rgba(240,230,255,0)');
    c.fillStyle = gg; c.fillRect(0, 0, W, H);
    const moonA = 1 - 0.65 * ramp(t, 52.5, 60); c.globalAlpha = moonA;
    c.fillStyle = '#efe8d6'; c.beginPath(); c.arc(mx, my, 88, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(180,170,160,0.35)';
    [[-25, -18, 18], [22, 20, 13], [30, -30, 9]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(mx + dx, my + dy, r, 0, Math.PI * 2); c.fill(); });
    c.globalAlpha = 1;
    const dawn = ramp(t, 52.5, 60);
    if (dawn > 0) {
      gg = c.createRadialGradient(W * 0.5, H * 0.72, 0, W * 0.5, H * 0.72, 900);
      gg.addColorStop(0, `rgba(255,210,150,${0.6 * dawn})`); gg.addColorStop(1, 'rgba(255,210,150,0)');
      c.fillStyle = gg; c.fillRect(0, 0, W, H);
    }
    // เมฆเลื่อน
    for (let i = 0; i < 7; i++) {
      const sp = 10 + hash(i + 3) * 14, w = 380 + hash(i + 4) * 300;
      const x = ((hash(i + 1) * 2400 + t * sp - (cam.x - 540) * 0.15) % 2400) - 600;
      const y = 180 + hash(i + 2) * 700;
      c.fillStyle = `rgba(${night > 0.6 ? '70,60,110' : '200,190,230'},${0.10 + 0.06 * hash(i + 6)})`;
      c.beginPath(); c.ellipse(x, y, w / 2, 34 + hash(i + 7) * 24, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(x + w * 0.15, y - 22, w / 3.2, 30, 0, 0, Math.PI * 2); c.fill();
    }
  }
  function parallax(c, cam, k, fn) {
    c.save();
    const z = 1 + (cam.z - 1) * k;
    c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2 - (cam.x - 540) * k, -H / 2 - (cam.y - 1100) * k * 0.6);
    fn(); c.restore();
  }
  function mountains(c, m, t) {
    const far = mixHex(m[2].startsWith('rgb') ? '#555577' : m[2], '#1a1530', 0.5);
    const layer = (seed, baseY, amp, col, step) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(-1500, H + 600);
      for (let x = -1500; x <= 2600; x += step) c.lineTo(x, baseY - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + seed) * hash(Math.floor(x / step) + seed)) - amp * 0.3 * Math.sin(x * 0.0013 + seed * 2));
      c.lineTo(2600, H + 600); c.closePath(); c.fill();
    };
    layer(1, 1180, 330, 'rgba(40,36,72,0.55)', 90);
    layer(5, 1260, 220, 'rgba(26,22,48,0.8)', 70);
    void far; void t;
  }
  function ruins(c) {
    // เสาหินพัง ๆ รอบลาน (ตกแต่งฉาก)
    c.fillStyle = '#2a2740';
    [[-260, 520], [-60, 380], [1120, 440], [1330, 600], [1560, 330]].forEach(([x, h], i) => {
      c.fillRect(x, G - h, 70, h);
      c.fillRect(x - 12, G - h, 94, 22);
      c.beginPath(); c.moveTo(x, G - h); c.lineTo(x + 30, G - h - 30 - 20 * hash(i)); c.lineTo(x + 70, G - h); c.fill();
    });
  }
  function ground(c, m, t) {
    const g = c.createLinearGradient(0, G, 0, G + 700);
    g.addColorStop(0, '#7b7f95'); g.addColorStop(0.08, '#5d6075'); g.addColorStop(1, '#2b2c3a');
    c.fillStyle = g; c.fillRect(-1600, G, 4400, 900);
    c.fillStyle = '#9a9eb4'; c.fillRect(-1600, G - 4, 4400, 10);
    c.strokeStyle = 'rgba(30,30,45,0.55)'; c.lineWidth = 4;
    for (let x = -1600; x < 2800; x += 150) { c.beginPath(); c.moveTo(x, G + 6); c.lineTo(540 + (x - 540) * 1.6, G + 700); c.stroke(); }
    for (const yy of [G + 60, G + 160, G + 300]) { c.beginPath(); c.moveTo(-1600, yy); c.lineTo(2800, yy); c.stroke(); }
    // หินเล็ก ๆ หญ้า
    for (let i = 0; i < 26; i++) {
      const x = -900 + hash(i + 30) * 2900, s = 6 + hash(i + 31) * 14;
      c.fillStyle = '#4a4c60'; c.beginPath(); c.ellipse(x, G - s * 0.3, s, s * 0.6, 0, Math.PI, 0); c.fill();
    }
    c.strokeStyle = '#3c5a45'; c.lineWidth = 4;
    for (let i = 0; i < 40; i++) {
      const x = -1200 + hash(i + 80) * 3400; if (x > 0 && x < 1080 && hash(i + 81) < 0.7) continue;
      const sw = Math.sin(t * 2 + i) * 4;
      c.beginPath(); c.moveTo(x, G); c.lineTo(x - 6 + sw, G - 26); c.moveTo(x, G); c.lineTo(x + 7 + sw, G - 20); c.stroke();
    }
    void m;
  }
  function cracks(c, t) {
    for (const [te, x0, kind, s, seed] of CRACK) {
      if (t < te) continue;
      const age = t - te, grow = clamp(age / 0.18, 0, 1);
      let glow = Math.exp(-age / 1.2);
      if (kind === 'L') glow = Math.max(glow, num(O_AURA, t) > 1 ? 0.8 : 0.3 * Math.exp(-(t - 44) / 3));
      const col = kind === 'L' ? '#ffd76a' : '#b05bff';
      const keep = kind === 'L' ? 1 - ramp(t, 52, 56) : 1 - ramp(age, 3, 6);
      if (keep <= 0) continue;
      c.save(); c.globalAlpha = keep;
      for (let b = 0; b < 6; b++) {
        const dirx = b % 2 ? 1 : -1;
        const len = (120 + hash(seed * 10 + b) * 220) * s * grow;
        let x = x0, y = G + 2;
        c.beginPath(); c.moveTo(x, y);
        const n = 7;
        for (let i = 1; i <= n; i++) {
          x += dirx * len / n; y += (6 + hash(seed * 31 + b * 7 + i) * 18) * (b < 2 ? 0.4 : 1.2);
          y += (hash(seed * 13 + b * 5 + i) - 0.5) * 16; c.lineTo(x, y);
        }
        c.lineCap = 'round'; c.lineJoin = 'round';
        if (glow > 0.02) { c.strokeStyle = rgba(col, 0.5 * glow); c.lineWidth = 18; c.stroke(); }
        c.strokeStyle = glow > 0.05 ? rgba(kind === 'L' ? '#fff6d0' : '#e7c6ff', Math.min(1, glow + 0.2)) : 'rgba(20,18,30,0.8)';
        c.lineWidth = 6; c.stroke();
      }
      c.restore();
    }
  }

  // ---------------------------------------------------------------- particle FX (stateless)
  function aura(c, J, who, a, t) {
    if (a <= 0.01) return;
    const col = who === 'O' ? '#ffd76a' : '#9b3cff';
    const cx = J.chest[0], cy = J.chest[1];
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(cx, cy, 10, cx, cy, 160 + 170 * a);
    g.addColorStop(0, rgba(col, 0.32 * Math.min(a, 1.5))); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(cx - 400, cy - 400, 800, 800);
    c.restore();
    const n = Math.round(14 + 24 * Math.min(a, 2));
    const footY = Math.max(J.bL[1][1], J.fL[1][1]);
    for (let i = 0; i < n; i++) {
      const per = who === 'O' ? 1.1 : 1.5, ph = hash(i * 3.3 + (who === 'O' ? 0 : 50));
      const age = ((t / per + ph) % 1);
      const x = J.hip[0] + (hash(i + 7.7) - 0.5) * 150 + Math.sin(t * 3 + i) * 12;
      const y = footY - age * (380 + 160 * a);
      if (who === 'O') {
        c.save(); c.globalCompositeOperation = 'lighter';
        const s = (1 - age) * (5 + 7 * Math.min(a, 2));
        c.fillStyle = rgba(i % 3 ? '#ffe08a' : '#ffffff', 0.85 * (1 - age));
        c.beginPath(); c.moveTo(x, y - s * 1.8); c.lineTo(x + s * 0.5, y); c.lineTo(x, y + s * 1.8); c.lineTo(x - s * 0.5, y); c.fill();
        c.restore();
      } else {
        const s = (0.4 + age) * (18 + 12 * Math.min(a, 2));
        c.fillStyle = `rgba(${i % 2 ? '30,8,50' : '12,4,22'},${0.5 * (1 - age)})`;
        c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
        if (i % 3 === 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(150,60,255,${0.25 * (1 - age)})`; c.beginPath(); c.arc(x, y, s * 0.6, 0, Math.PI * 2); c.fill(); c.restore(); }
      }
    }
  }
  function impacts(c, t) {
    for (const [te, x, y, k, s] of IMP) {
      const a = t - te; if (a < 0 || a > 0.55) continue;
      const [c0, c1] = IMPC[k], life = 1 - a / 0.55;
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 0, x, y, s * 90 * (1 + a * 3));
      g.addColorStop(0, rgba(c0, 0.9 * life * life)); g.addColorStop(1, rgba(c1, 0));
      c.fillStyle = g; c.fillRect(x - 600, y - 600, 1200, 1200);
      c.strokeStyle = rgba(c1, 0.9 * life); c.lineWidth = 16 * life * s;
      c.beginPath(); c.ellipse(x, y, s * (40 + a * 700), s * (40 + a * 700) * (y >= G - 5 ? 0.25 : 1), 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = rgba(c0, life); c.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const ang = hash(te * 10 + i) * Math.PI * 2, r0 = s * (30 + a * 500), r1 = r0 + s * 90 * life;
        if (y >= G - 5 && Math.sin(ang) > 0) continue;
        c.lineWidth = 7 * life * s; c.beginPath(); c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); c.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); c.stroke();
      }
      c.restore();
    }
  }
  function dust(c, t) {
    for (const [te, x0, s] of DUST) {
      const a = t - te; if (a < 0 || a > 1.0) continue;
      for (let i = 0; i < 14; i++) {
        const d = (i % 2 ? 1 : -1) * (0.3 + hash(te + i) * 0.7);
        const x = x0 + d * s * 260 * (1 - Math.exp(-a * 4)), y = G - 10 - hash(te * 2 + i) * 40 * s - a * 30;
        c.fillStyle = `rgba(190,180,200,${0.35 * (1 - a)})`;
        c.beginPath(); c.arc(x, y, (14 + a * 50) * s * (0.6 + hash(i + te) * 0.6), 0, Math.PI * 2); c.fill();
      }
    }
  }
  function smoke(c, t) {
    for (const [te, x0, y0, s] of SMOKE) {
      const a = t - te; if (a < 0 || a > 1.4) continue;
      for (let i = 0; i < 18; i++) {
        const ang = hash(te * 3 + i) * Math.PI * 2, r = s * 200 * (1 - Math.exp(-a * 3)) * (0.4 + hash(i + te) * 0.6);
        const x = x0 + Math.cos(ang) * r, y = y0 + Math.sin(ang) * r * 0.7 - a * 60;
        c.fillStyle = `rgba(${i % 2 ? '40,10,70' : '15,5,25'},${0.6 * (1 - a / 1.4)})`;
        c.beginPath(); c.arc(x, y, (30 + a * 60) * s * 0.6, 0, Math.PI * 2); c.fill();
      }
    }
  }
  function lightPillar(c, t) {
    const env = ramp(t, 2.3, 2.55) * (1 - ramp(t, 3.1, 3.7));
    if (env <= 0) return;
    const x = 230;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(x - 120, 0, x + 120, 0);
    g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(0.5, `rgba(255,248,215,${0.85 * env})`); g.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = g; c.fillRect(x - 120, -1500, 240, G + 1500);
    for (let i = 0; i < 30; i++) {
      const yy = ((hash(i) * 3000 + t * 1400) % 3000) - 1500;
      c.fillStyle = `rgba(255,240,190,${0.8 * env})`;
      c.fillRect(x + (hash(i + 4) - 0.5) * 200, yy, 4, 30);
    }
    c.restore();
  }
  function diveTrail(c, t, J) {
    if (t < 0.3 || t > 1.5) return;
    const env = 1 - ramp(t, 1.2, 1.5);
    for (let i = 0; i < 16; i++) {
      const yy = J.hip[1] - i * 70 - 60, r = 34 + i * 4;
      c.fillStyle = `rgba(${i % 2 ? '45,12,80' : '15,5,30'},${0.45 * env * (1 - i / 16)})`;
      c.beginPath(); c.arc(J.hip[0] + Math.sin(i * 1.7 + t * 10) * 18, yy, r, 0, Math.PI * 2); c.fill();
    }
  }
  function tendrils(c, t, d, o) {
    if (t < 27.0 || t > 31.6) return;
    const ext = ramp(t, 27.0, 27.4) * (1 - ramp(t, 31.2, 31.55));
    const h = d.fA[1], tg = o.chest;
    c.save(); c.lineCap = 'round'; c.shadowColor = '#9b3cff'; c.shadowBlur = 26;
    for (let k = 0; k < 3; k++) {
      const steps = 28; c.beginPath(); c.moveTo(h[0], h[1]);
      for (let i = 1; i <= steps; i++) {
        const u = (i / steps) * ext;
        const x = lerp(h[0], tg[0], u), y = lerp(h[1], tg[1], u) - Math.sin(u * Math.PI) * (60 + k * 40);
        const wob = Math.sin(u * 12 + t * 9 + k * 2) * 26 * Math.sin(u * Math.PI);
        c.lineTo(x, y + wob);
      }
      c.strokeStyle = k === 1 ? '#1a0830' : '#0c0414'; c.lineWidth = 20 - k * 4; c.stroke();
    }
    if (ext > 0.95) {
      c.strokeStyle = '#120520'; c.lineWidth = 12;
      for (let r = 0; r < 2; r++) { c.beginPath(); c.ellipse(tg[0], tg[1] + r * 30 - 15, 46, 16, Math.sin(t * 4 + r) * 0.3, 0, Math.PI * 2); c.stroke(); }
    }
    c.restore();
  }
  function beams(c, t, o, d) {
    if (t < 44.0 || t > 52.2) return;
    const ho = o.fA[1], hd = d.fA[1];
    const cx = num(CLASH, t), cy = (ho[1] + hd[1]) / 2;
    const ext = ramp(t, 44.0, 44.3);
    const end = 1 - ramp(t, 52.0, 52.2);
    const wob = 1 + 0.08 * Math.sin(t * 40);
    const pd = [lerp(hd[0], cx, ext), lerp(hd[1], cy, ext)], po = [lerp(ho[0], cx, ext), lerp(ho[1], cy, ext)];
    c.save(); c.lineCap = 'round';
    // มืด
    c.globalAlpha = end;
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(123,44,255,0.35)'; c.lineWidth = 120 * wob; c.beginPath(); c.moveTo(hd[0], hd[1]); c.lineTo(pd[0], pd[1]); c.stroke();
    c.strokeStyle = 'rgba(150,70,255,0.6)'; c.lineWidth = 74 * wob; c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#13001f'; c.lineWidth = 40 * wob; c.stroke();
    // แสง
    c.globalCompositeOperation = 'lighter';
    c.beginPath(); c.moveTo(ho[0], ho[1]); c.lineTo(po[0], po[1]);
    c.strokeStyle = 'rgba(255,200,80,0.35)'; c.lineWidth = 130 * wob; c.stroke();
    c.strokeStyle = 'rgba(255,215,110,0.7)'; c.lineWidth = 78 * wob; c.stroke();
    c.strokeStyle = 'rgba(255,248,220,0.95)'; c.lineWidth = 38 * wob; c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.stroke();
    if (ext >= 1) {
      // ลูกพลังตรงจุดปะทะ
      const R = 80 + 16 * Math.sin(t * 31) + (t > 49.8 ? 30 : 0);
      let g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 2.6);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,230,160,0.8)'); g.addColorStop(0.6, 'rgba(160,80,255,0.4)'); g.addColorStop(1, 'rgba(120,40,255,0)');
      c.fillStyle = g; c.fillRect(cx - R * 3, cy - R * 3, R * 6, R * 6);
      for (let i = 0; i < 26; i++) {
        const per = 0.45, age = ((t / per + hash(i)) % 1), ang = hash(i + 3 + Math.floor(t / per + hash(i))) * Math.PI * 2;
        const r = R * 0.6 + age * 380;
        c.fillStyle = rgba(i % 2 ? '#ffe08a' : '#c690ff', 1 - age);
        c.beginPath(); c.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 7 * (1 - age) + 2, 0, Math.PI * 2); c.fill();
      }
      // สายฟ้าแลบ
      const sd = Math.floor(t * 15);
      c.lineWidth = 5; c.lineJoin = 'round';
      for (let k = 0; k < 4; k++) {
        c.strokeStyle = k % 2 ? 'rgba(255,240,180,0.9)' : 'rgba(200,140,255,0.9)';
        let x = cx, y = cy; const ang = hash(sd * 7 + k) * Math.PI * 2;
        c.beginPath(); c.moveTo(x, y);
        for (let i = 0; i < 6; i++) { x += Math.cos(ang) * 40 + (hash(sd + k * 9 + i) - 0.5) * 60; y += Math.sin(ang) * 40 + (hash(sd * 3 + k + i) - 0.5) * 60; c.lineTo(x, y); }
        c.stroke();
      }
    }
    c.restore();
  }
  function explosion(c, t) {
    const a = t - 52.0; if (a < 0 || a > 1.6) return;
    const x = 150, y = 1080;
    c.save(); c.globalCompositeOperation = 'lighter';
    const R = 120 + 1100 * (1 - Math.exp(-a * 4));
    const g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(255,255,255,${1 - a / 1.6})`); g.addColorStop(0.5, `rgba(255,225,150,${0.7 * (1 - a / 1.6)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R);
    c.restore();
  }
  function floatingRocks(c, t) {
    const env = ramp(t, 40.4, 41.2) * (1 - ramp(t, 43.2, 44.0));
    if (env <= 0) return;
    for (let i = 0; i < 16; i++) {
      const x = 905 + (hash(i + 200) - 0.5) * 520, rise = ((t - 40.4) * (60 + hash(i + 201) * 80));
      const y = G - 10 - rise - Math.sin(t * 2 + i) * 10, s = 8 + hash(i + 202) * 16;
      c.save(); c.globalAlpha = env; c.translate(x, y); c.rotate(t * (hash(i) - 0.5) * 3);
      c.fillStyle = '#4e5064'; c.strokeStyle = 'rgba(255,215,110,0.8)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(-s * 0.2, -s); c.lineTo(s, -s * 0.3); c.lineTo(s * 0.6, s * 0.7); c.lineTo(-s * 0.7, s * 0.6); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
  }
  function wind(c, t) {
    const env = ramp(t, 6, 7) * (1 - ramp(t, 13, 14)) + ramp(t, 40.4, 41) * (1 - ramp(t, 43.5, 44.5)) * 0.8;
    if (env <= 0) return;
    c.strokeStyle = `rgba(220,215,240,${0.35 * env})`; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const y = 700 + hash(i + 300) * 700, sp = 500 + hash(i + 301) * 500;
      const x = ((hash(i + 302) * 1600 + t * sp) % 1600) - 260, l = 60 + hash(i + 303) * 120;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + Math.sin(t + i) * 4); c.stroke();
    }
  }
  function motes(c, t) {
    for (let i = 0; i < 26; i++) {
      const x = ((hash(i + 400) * 1400 + t * (8 + hash(i + 401) * 14)) % 1400) - 160;
      const y = 600 + hash(i + 402) * 800 + Math.sin(t * 0.7 + i) * 30;
      c.fillStyle = `rgba(255,255,255,${0.12 + 0.1 * Math.sin(t * 2 + i)})`;
      c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill();
    }
  }

  // ---------------------------------------------------------------- frame
  function drawCharacter(c, t, who) {
    const Jf = who === 'O' ? oJ : dJ;
    const alpha = who === 'O' ? oAlpha(t) : dAlpha(t);
    if (alpha <= 0.001) return null;
    const J = Jf(t);
    const a = num(who === 'O' ? O_AURA : D_AURA, t);
    aura(c, J, who, a * alpha, t);
    // ภาพซ้อนตอนเคลื่อนเร็ว
    const Jp = Jf(t - 1 / 30);
    const sp = Math.hypot(J.hip[0] - Jp.hip[0], J.hip[1] - Jp.hip[1]) + Math.hypot(J.fA[1][0] - Jp.fA[1][0], J.fA[1][1] - Jp.fA[1][1]) * 0.5;
    if (sp > 14) {
      for (let k = 3; k >= 1; k--) drawFig(c, Jf(t - k * 0.03), who, { alpha: alpha * 0.12 * (4 - k) * Math.min(1, (sp - 14) / 20), glow: 0, ghost: true });
    }
    const dash = who === 'D' ? ramp(t, 53.3, 56.6) : 0;
    drawFig(c, J, who, { alpha, glow: Math.max(0.35, a), eye: who === 'O' ? num(O_EYE, t) : 1, dash });
    if (who === 'D' && dash > 0) {
      // สลายเป็นควัน
      for (let i = 0; i < 30; i++) {
        const per = 1.2, age = ((t / per + hash(i + 500)) % 1);
        const x = J.hip[0] + (hash(i + 501) - 0.5) * 140, y = J.head[1] + 260 - age * 520;
        c.fillStyle = `rgba(${i % 2 ? '40,10,70' : '10,4,20'},${0.55 * (1 - age) * Math.min(1, dash * 2) * (1 - ramp(t, 57, 59))})`;
        c.beginPath(); c.arc(x + Math.sin(t * 2 + i) * 20, y, 16 + age * 30, 0, Math.PI * 2); c.fill();
      }
    }
    return J;
  }

  function render(c, t) {
    t = clamp(t, 0, DUR - 1e-4);
    const m = moodAt(t), cam = camera(t);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    drawSky(c, t, m, cam);
    parallax(c, cam, 0.25, () => mountains(c, m, t));
    // world
    c.save();
    c.translate(W / 2, H / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    ruins(c);
    ground(c, m, t);
    c.restore();
    // ความมืดตามอารมณ์ฉาก (เฉพาะฉากหลัง)
    if (m[3] > 0) { c.fillStyle = `rgba(8,4,20,${m[3]})`; c.fillRect(0, 0, W, H); }
    c.save();
    c.translate(W / 2, H / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    cracks(c, t);
    motes(c, t);
    lightPillar(c, t);
    floatingRocks(c, t);
    const dj0 = dJ(t);
    diveTrail(c, t, dj0);
    const D = drawCharacter(c, t, 'D');
    const O = drawCharacter(c, t, 'O');
    if (D && O) { tendrils(c, t, D, O); beams(c, t, O, D); }
    else if (O && t >= 44) beams(c, t, O, dj0);
    dust(c, t);
    smoke(c, t);
    impacts(c, t);
    explosion(c, t);
    wind(c, t);
    c.restore();
    // แฟลช
    for (const [te, amp, col, dec] of FLASH) {
      if (t < te) continue; const a = amp * Math.exp(-(t - te) / dec); if (a < 0.01) continue;
      c.fillStyle = rgba(col, a); c.fillRect(0, 0, W, H);
    }
    // vignette
    const vg = c.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 0.75);
    const vs = 0.35 + m[3] * 0.8;
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${vs})`);
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // เปิด/ปิด
    const fade = ramp(t, 59.4, 60);
    if (fade > 0) { c.fillStyle = `rgba(0,0,0,${fade})`; c.fillRect(0, 0, W, H); }
  }

  window.STICK = { render, W, H, DUR };
})();
