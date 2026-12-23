/* EP.3 scene 3 (60 - 95 s): RAVEN ATTACKS THE CITY. 144 BPM: beat B = 0.41667 s, bar 1.66667 s. RAVEN stands at x = 0, the heroes come from the left.
 *   e1 60 - 62.5       he stands in the middle of the city and gathers power
 *   e2 62.5 - 64.17    the crimson shock wave
 *   e3 64.17 - 65      it races towards the people, a white light falls
 *   e4 65 - 68.33      WHITE: CELESTIAL GUARD. The others land
 *   e5 68.33 - 71.67   BLUE charges, is blocked and thrown back
 *   e6 71.67 - 74.17   RED from the side, blocked, caught by the red chain
 *   e7 74.17 - 76.67   the chain whips him through the plaza
 *   e8 76.67 - 80      CYAN circles around RAVEN
 *   e9 80 - 83.33      RAVEN turns: the energy blast
 *   e10 83.33 - 86.67  all shoot at once
 *   e11 86.67 - 90     he walks out of the smoke, unhurt
 *   e12 90 - 95        the heroes understand; he fills the sky with red balls */
(function (G) {
  'use strict';
  const X = G.Series, F = X.fx, U = X.wu, UL = X.ult, RV = X.rv, EP = G.EP, { W, H, TAU, clamp, lerp, noise1, rgba, mixc, h, hs, pr, E, env, key } = X, act = X.act, B = EP.B, HY = X.city.HY, TEN = EP.TEN;
  const town = (T0, o = {}) => (t) => EP.town(T0 + t, typeof o === 'function' ? o(t) : o), RVN = (o) => Object.assign({ aura: 1, core: 1, spread: 0 }, o);

  // ==================================================================================== e1  60 - 62.5   he gathers power
  {
    const run = (L, a) => (t) => L.map(([x, z, kind, sd, dl]) => { const f = Math.sign(x) || 1, q = t + a - dl; return q < 0 ? { x, z, f, pose: sd % 2 ? 'look' : 'hug', kind, seed: sd, up: 1, t } : { x, z, f, v: 500 + 30 * sd, run: true, kind, seed: sd, t: q }; });
    const FAR = run([[-1300, 700, 0, 1, 0], [-820, 980, 1, 2, 0.3], [1180, 640, 2, 3, 0.2], [1560, 1000, 3, 4, 0], [-1800, 460, 4, 5, 0.5], [820, 1200, 5, 6, 0.6]], 0.3), NEAR = run([[-760, -560, 3, 7, 0.1], [-1700, -420, 1, 8, 0], [640, -500, 0, 9, 0.35]], 0.2);
    X.fight({ id: 'e1', t0: 60, t1: 62.5, world: 'city', order: ['RAVEN'], cams: [[0, (t) => ({ x: key(t, [[0, -620], [1.15, -120, 'out'], [2.5, 0]]), y: key(t, [[0, -270], [1.15, -400, 'out'], [2.5, -520, 'in']]), z: key(t, [[0, 0.56], [1.15, 0.64, 'out'], [1.4, 0.66], [2.5, 1.16, 'in']]), r: key(t, [[0, -0.05], [1.3, 0.01], [2.5, 0]]) }), null]],
      actors: { RAVEN: RVN({ f: -1, idle: 0.8, aura: (t) => key(t, [[0, 1.1], [1.3, 1.3], [2.5, 2.1]]), core: (t) => key(t, [[0, 1], [1.3, 1.3], [2.5, 2.4]]), spread: (t) => pr(t, 0.4, 1.1), eye: (t) => 1 + 0.9 * pr(t, 1.4, 2.4), keys: act([[0, 'rIdle', 0], [0.4, 'rIdle', 0], [1.05, 'rOpen', 0, 0, 0, 'out'], [1.25, 'rOpen', 0], [1.46, 'rGather', 0, 0, 0, 'snap'], [2.6, 'rGather', 0]]) }) },
      hits: [], quakes: [[0.4, 1.4, 3], [1.4, 2.5, 12]], sfx: [[0, 'windred', 1], [0.02, 'boomdeep', 0.7], [0.4, 'chainspread', 0.9], [0.5, 'crowdrun', 0.8], [1.44, 'gather', 1.2], [1.5, 'quake', 0.7]],
      stage: town(60, (t) => ({ folk: FAR(t), float: 0.25 + 0.6 * pr(t, 1.4, 2.4), craters: [[0, 430, 1, 0.35 + 0.6 * pr(t, 1.4, 2.4)]], quake: [1.2 * pr(t, 1.5, 2.4)] })),
      back: (D, t) => EP.pull(D, 0, -640, 1500, pr(t, 1.42, 1.9), { sp: 1.7, n: 44 }),
      front: (D, t) => { X.city.folk(D, NEAR(t), HY, t, { doom: 1 }); if (t > 1.5 && !D.G) for (let i = 0; i < 16; i++) { const u = clamp((t - 1.5 - 0.4 * h(i, 1)) / 1.1, 0, 1), a = i * 2.4; if (u > 0) F.rock(D.c, Math.cos(a) * (240 + 560 * h(i, 2)) * (1 - 0.4 * u), 20 - 620 * E.in2(u) * h(i, 3), 10 + 24 * h(i, 4), i, t * 3 + i, '#3a0e1c', '#ff6a48'); } },
      over: (D, t) => { EP.flash(D, t, 0, 0.14, 0.5, '#ff5a48'); if (t > 1.5) { const p = X.toScreen(D.cam, 0, -640); F.radial(D, p[0], p[1], 0.75 * pr(t, 1.6, 2.4), '#1a0006', 1); } } });
  }

  // ==================================================================================== e2  62.5 - 64.17   the crimson shock wave
  {
    const L = [[-1500, 820, 0, 1], [-2150, 520, 1, 2], [1400, 760, 2, 3], [2050, 560, 3, 4], [-900, 1180, 4, 5]], FOLK = (t) => L.map(([x, z, kind, sd]) => { const hitAt = 0.06 + Math.abs(x) / 2700, f = Math.sign(x); return t < hitAt ? { x, z, f, v: 540, run: true, kind, seed: sd, t } : { x: x + f * (540 * hitAt + 60 * pr(t, hitAt, hitAt + 0.2, 'out')), z, f, pose: 'cower', kind, seed: sd, t }; });
    X.fight({ id: 'e2', t0: 62.5, t1: 64 + 1 / 6, world: 'city', order: ['RAVEN'], cams: [[0, (t) => ({ x: key(t, [[0, 0], [1.67, -260, 'io']]), y: key(t, [[0, -520], [0.8, -470, 'out']]), z: key(t, [[0, 1.02], [0.12, 0.8, 'out'], [0.95, 0.4, 'out'], [1.67, 0.36]]) }), null]],
      actors: { RAVEN: RVN({ f: -1, aura: 2.1, core: 2.4, spread: 1, eye: 1.8, keys: act([[0, 'rGather', 0], [0.045, 'rBurst', 0, 0, 0, 'snap'], [1.2, 'rBurst', 0], [2, 'rOpen', 0]]) }) },
      hits: [[0.02, 4, 0, -500, 'RAVEN', { dir: -90, heavy: true, charge: 0.02, nostop: true, shake: 1.3, air: true, size: 0.8 }]], quakes: [[0, 1.67, 24]], sfx: [[0, 'surgewave', 1.4], [0.02, 'explodebig', 0.9], [0.3, 'glassfall', 0.9], [0.45, 'carcrash', 0.9], [0.8, 'carcrash', 0.7]],
      stage: town(62.5, (t) => ({ folk: FOLK(t), float: 0.85 - 0.5 * pr(t, 0.1, 0.8), craters: [[0, 430 + 130 * pr(t, 0.02, 0.2, 'out'), 1, 1]], quake: [2.6 * env(t, 0.02, 1.6, 0.05, 0.9)] })),
      back: (D, t) => EP.nova(D, 0, -120, t - 0.02, 940, { dur: 0.95, flat: 0.7, seed: 4 }),
      front: (D, t) => { EP.surgeAt(D, 0, t - 0.04, 4300, 720, { dur: 1.7, lin: 1, len: 900 }); EP.surgeAt(D, 0, t - 0.3, 3300, 420, { dur: 1.4, lin: 1, len: 600 }); F.debris(D, 0, 0, t - 0.03, 40, 2100, 7, { size: 1.3 }); if (!D.G) for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x0 = s * (300 + 1900 * h(i, 1)), a = t - 0.05 - Math.abs(x0) / 2650; if (a < 0 || a > 0.9) continue; F.rock(D.c, x0 + s * (500 + 500 * h(i, 2)) * a, 10 - (700 + 700 * h(i, 3)) * a + 1500 * a * a, 14 + 34 * h(i, 4), i, a * 9 + i, '#3a0e1c', '#ff6a48'); } },
      over: (D, t) => { EP.flash(D, t, 0.02, 0.2, 0.9, '#ffd8cc'); } });
  }

  // ==================================================================================== e3  64.17 - 65   the wave and the people
  const CROWD = [[-2920, 330, 0, 1, 'hug', 1], [-2660, 70, 5, 2, 'cower', 1], [-2400, 420, 1, 3, 'look', 1], [-2190, 90, 3, 4, 'stop', 1], [-1900, 380, 4, 5, 'cower', 1]], STOP = { lean: -14, curl: 0, armR: [92, 104], armL: [70, 96], legR: [22, 6], legL: [-26, -14], hands: { R: 'open', L: 'open' } };
  const crowd = (t, pose) => CROWD.map(([x, z, kind, sd, p, f]) => { const q = pose ? pose(sd) : p; return { x, z, f, kind, seed: sd, pose: q === 'stop' ? STOP : q, t }; }), DX = -2300, DR = 830, WX = -1690;
  {
    X.scene({ id: 'e3', t0: 64 + 1 / 6, t1: 65, world: 'city', actors: {}, cams: [[0, { x: -2060, y: -330, z: 0.96 }, { x: -2140, y: -320, z: 1.08 }, 'lin']], hits: [], quakes: [[0, 0.83, 20]], sfx: [[0, 'surgenear', 1.2], [0.3, 'comet', 1]],
      stage: town(64 + 1 / 6, (t) => ({ folk: crowd(t), float: 0.5, quake: [1.6] })),
      front: (D, t) => { EP.surge(D, 0, lerp(520, 1330, t / 0.833), 980, 1, { side: -1, len: 1100 }); if (!D.G) for (let i = 0; i < 18; i++) { const u = (t * 2.2 + h(i, 1)) % 1, x = -lerp(700, 2700, u) - 200 * h(i, 2); F.rock(D.c, x, -40 - 700 * h(i, 3) - 160 * Math.sin(Math.PI * u), 8 + 20 * h(i, 4), i, t * 11 + i, '#3a0e1c', '#ff6a48'); }
        // WHITE comes down from the sky
        const L = []; for (let j = 0; j < 26; j++) { const q = clamp((t - j * 0.012 - 0.22) / 0.6, 0, 1); L.push([lerp(-2700, WX, E.in2(q)), lerp(-1900, -120, E.in2(q))]); } if (t > 0.22) { EP.streak(D, 'WHITE', L, 90, 1); EP.comet(D, 'WHITE', L[0][0], L[0][1], 46); EP.glare(D, L[0][0], L[0][1], 700, '#cfdcff', 0.8); } },
      over: (D, t) => { EP.wash(D, '#ff3a20', 0.2 + 0.16 * pr(t, 0.2, 0.8)); if (t > 0.74) F.flash(D, 0.9 * pr(t, 0.74, 0.833), '#ffffff'); } });
  }

  // ==================================================================================== e4  65 - 68.33   CELESTIAL GUARD
  {
    const HIT = 0.42, END = 2.05, LD = [['BLUE', -1000, 2.42], ['ORANGE', -1390, 2.5], ['GREEN', -610, 2.58], ['VOID', -2230, 2.62], ['CYAN', -1190, 2.7], ['MAGENTA', -2010, 2.75], ['YELLOW', -1590, 2.8], ['PURPLE', -2500, 2.85], ['RED', -360, 2.9]], LN = { ORANGE: 34, CYAN: -40, YELLOW: -46, VOID: -30, MAGENTA: 30, PURPLE: 20, GREEN: 24, RED: 36, BLUE: 48 };
    const actors = { WHITE: { foe: 0, aura: (t) => 1.1 + 0.8 * env(t, 0, 2.4, 0.05, 0.4), fx: { hL: (t) => 1.2 * env(t, 0.02, 2.4, 0.05, 0.3) }, keys: act([[0, 'aSlamUp', WX, 210], [0.05, 'wPlant', WX, 0, 0, 'snap'], [HIT, 'wPlant', WX], [HIT + 0.07, 'wPlant', WX - 26, 0, 0, 'snap'], [END, 'wPlant', WX - 96, 0, 0, 'linear', { go: 'skid' }], [END + 0.14, 'rGather', WX - 90], [END + 0.24, 'wHigh', WX - 80, 0, 0, 'snap'], [2.8, 'wGuard', WX - 80], [4, 'wGuard', WX - 80]]) } };
    LD.forEach(([id, x, q]) => { actors[id] = { foe: 0, lane: LN[id], show: [q, 99], aura: (t) => 1 + 0.9 * env(t, q, q + 0.4, 0.02, 0.35), keys: act([[q - 0.02, 'aSlamUp', x - 40, 620], [q + 0.06, 'aLand', x, 0, 0, 'linear'], [q + 0.3, 'aLand', x], [q + 0.5, id === 'BLUE' ? 'aWideLow' : EP.SHOW[id], x], [5, id === 'BLUE' ? 'aWideLow' : EP.SHOW[id], x]]) }; });
    X.fight({ id: 'e4', t0: 65, t1: 68 + 1 / 3, world: 'city', awake: 1, order: ['CYAN', 'YELLOW', 'VOID', 'PURPLE', 'MAGENTA', 'ORANGE', 'GREEN', 'RED', 'WHITE', 'BLUE'], actors,
      cams: [[0, (t) => ({ x: key(t, [[0, -1900], [HIT, -1860], [1.9, -1610, 'io'], [2.3, -1600], [3.33, -1390, 'io']]), y: key(t, [[0, -420], [HIT, -430], [1.9, -380, 'io'], [3.33, -450, 'io']]), z: key(t, [[0, 0.78], [HIT, 0.7], [HIT + 0.1, 0.76, 'out'], [1.9, 1.26, 'io'], [2.2, 1.2], [3.33, 0.62, 'io']]), r: key(t, [[0, 0], [1.9, 0.03], [2.4, 0]]) }), null]],
      hits: [[0.05, 3, WX, 0, 'WHITE_A', { dir: -90, nostop: true }], [HIT, 4, DX + DR + 10, -300, 'RAVEN', { dir: 180, heavy: true, charge: 0.1, nostop: true, air: true }]], quakes: [[0.05, HIT, 8], [HIT, END, 13], [END + 0.24, END + 0.7, 14]],
      sfx: [[0.03, 'heroland', 0.9], [0.06, 'domeup', 1.2], [HIT, 'domehit', 1.4], [HIT + 0.3, 'surgeloop', 1], [END + 0.22, 'shieldblast', 1.2]].concat(LD.map(([, , q], i) => [q, 'heroland', 0.55 + 0.05 * i])),
      stage: town(65, (t) => ({ folk: crowd(t, (sd) => (t < 2.3 + 0.05 * sd ? CROWD[sd - 1][4] : sd % 3 === 0 ? 'cheer' : 'look')), float: 0.4, quake: [env(t, HIT, END, 0.05, 0.4)], dim: undefined })), dims: [[0.5, 1.95, 0.3, '#14020c', 0.3, 0.3]],
      back: (D, t) => { shield(D, t); LD.forEach(([id, x, q], i) => { if (t > q - 0.02) { UL.strike(D, x, t - q, 74, id + '_A', i + 2); EP.rise(D, [[x, LN[id] + 6, id, 0.75 * (1 - pr(t, q + 0.1, q + 0.6)), 190]]); } }); },
      front: (D, t) => { // the defensive wave: white light pushes the rest of the red away
        const a = t - END - 0.24; if (a > 0) EP.surgeAt(D, WX, a, 2300, 360, { dur: 0.8, side: 1, cols: EP.four('WHITE'), len: 520 }); },
      over: (D, t) => { EP.flash(D, t, 0, 0.16, 0.9, '#ffffff'); EP.wash(D, '#ff3a20', 0.1 * env(t, HIT, END, 0.1, 0.3)); } });
    // dome, stream and wave: behind WHITE, so the shield bearer stands out
    function shield(D, t) { const k = pr(t, 0.06, 0.32), out = 1 - pr(t, END + 0.3, END + 0.75), T = t - HIT;
        if (t < END) EP.surge(D, 0, Math.min(-(DX + DR) - 30, lerp(1130, 1440, t / HIT)), 980 * (1 - 0.8 * pr(t, 1.5, END)), t < HIT ? 1 : 1 - pr(t, 1.6, END), { side: -1, len: 1000 });
        EP.dome(D, DX, 8, DR, k * (out > 0 ? 1 : 0), { a: out, hits: [[T, DX + DR * 0.92, -240, 0.9], [T - 0.35, DX + DR * 0.86, -420, 0.7], [T - 0.75, DX + DR * 0.9, -300, 0.8], [T - 1.15, DX + DR * 0.8, -480, 0.7]], crack: 0.35 * env(t, 0.9, END, 0.4, 0.2) });
        EP.split(D, DX, 8, DR * 1.01, 0.92, pr(t, HIT, HIT + 0.6), 1 - pr(t, END - 0.3, END + 0.1), { w: 0.36 });
        if (T > 0 && t < END) EP.glare(D, DX + DR, -260, 620, '#ff8a60', 0.55); }
  }

  // ==================================================================================== e5  68.33 - 71.67   BLUE
  {
    const HX = [B, 2 * B, 3 * B, 5 * B], THROW = 2.5; // three blows are blocked, the fourth fist is caught, then the throw back
    const M = [EP.meet('rBlock', 'hR', 6, 'aLunge', 'hR', 1), EP.meet('rBlock2', 'hR', 22, 'aUpper', 'hR', 1), EP.meet('rPalmUp', 'hR', 34, 'aAxe', 'aR', 1), EP.meet('rPalmLow', 'hR', 40, 'aRise', 'hR', 1)];
    X.fight({ id: 'e5', t0: 68 + 1 / 3, t1: 71 + 2 / 3, world: 'city', awake: 1, order: ['RAVEN', 'BLUE'],
      actors: {
        RAVEN: RVN({ foe: 'BLUE', aura: (t) => 1 + 0.8 * env(t, 2.1, 3.0, 0.3, 0.3), core: (t) => 1 + 1.2 * env(t, 2.1, 2.9, 0.3, 0.3), spread: (t) => 0.4 * env(t, 2.1, 3.0, 0.3, 0.3), keys: act([[0, 'rIdle', 0], [HX[0] - 0.05, 'rIdle', 0], [HX[0], 'rBlock', 6, 0, 0, 'snap'], [HX[1] - 0.06, 'rBlock', 10], [HX[1], 'rBlock2', 22, 0, 0, 'snap'], [HX[2] - 0.06, 'rBlock2', 24], [HX[2], 'rPalmUp', 34, 0, 0, 'snap'], [1.62, 'rIdle', 36], [HX[3] - 0.05, 'rIdle', 36], [HX[3], 'rPalmLow', 40, 0, 0, 'snap'], [2.42, 'rPalmLow', 36], [THROW, 'rBeam', 0, 0, 0, 'snap'], [2.95, 'rBeam', 0], [3.3, 'rIdle', 0]]) }),
        BLUE: { foeAt: (t) => (t < THROW ? 'RAVEN' : 0), aura: (t) => 1.1 + 0.7 * env(t, 1.5, HX[3], 0.3, 0.1), fx: { hR: (t) => 1.4 * env(t, 1.45, THROW, 0.4, 0.1) }, keys: act([[0, 'aFourLow', -1240], [0.22, 'aFourLow', -1260], [0.3, 'aDash', -980, 120, 0, 'linear'], [HX[0], 'aLunge', M[0][0], M[0][1], 0, 'linear'], [0.52, 'aLunge', M[0][0] - 10, M[0][1] - 40], [0.7, 'aUpCoil', M[1][0] - 120, 0], [HX[1], 'aUpper', M[1][0], M[1][1], 0, 'snap'], [0.94, 'aUpper', M[1][0] - 10, M[1][1] + 120], [1.1, 'aTuck', M[2][0] + 40, 620, -200], [HX[2], 'aAxe', M[2][0], M[2][1], -360, 'snap'], [1.34, 'aAxe', M[2][0] - 20, M[2][1] - 40, -360], [1.56, 'aLand', M[3][0] - 210, 0, -360, 'in2'], [1.7, 'bluCharge', M[3][0] - 230, 0, -360], [HX[3] - 0.12, 'aRiseCoil', M[3][0] - 240, 0, -360], [HX[3], 'aRise', M[3][0], M[3][1], -360, 'snap'], [2.42, 'aRise', M[3][0] + 4, M[3][1], -360], [THROW, 'hGut', M[3][0] - 40, 210, -360, 'snap'], [THROW + 0.06, 'hFly', M[3][0] - 220, 340, -350, 'snap'], [2.86, 'hFly', -2100, 260, -346, 'linear'], [2.95, 'hSkid', -2300, 0, -360, 'out'], [3.3, 'hSkid', -2620, 0, -360, 'out', { go: 'skid' }], [3.6, 'hKneel', -2640, 0, -360]]) },
      },
      cams: [[0, { x: -780, y: -430, z: 0.68 }, null], [0.24, X.follow(['BLUE', 'RAVEN'], { z: (t) => key(t, [[0.24, 0.7], [0.45, 0.9, 'out'], [1.0, 0.86], [1.25, 0.8], [1.6, 0.86], [HX[3] - 0.05, 0.9], [HX[3] + 0.03, 1.22, 'out'], [2.45, 1.34]]), y: (t) => key(t, [[0.24, -430], [0.45, -500], [1.1, -620], [1.35, -600], [1.7, -470], [2.45, -480]]), dx: 30 }), null], [THROW, X.follow(['BLUE'], { z: (t) => key(t, [[THROW, 0.9], [2.62, 0.62, 'out'], [3.33, 0.82]]), y: -400, dx: (t) => key(t, [[THROW, 260], [2.7, 460], [3.33, 60]]) }), null]],
      dash: [['BLUE', 0.22, HX[0]]], skid: [['BLUE', 2.9, 3.3]],
      hits: [[HX[0], 2, 'BLUE.hR', 0, 'BLUE_A', { dir: 0, air: true }], [HX[1], 2, 'BLUE.hR', 0, 'BLUE_A', { dir: -80, air: true }], [HX[2], 3, 'BLUE.aR', 0, 'BLUE_A', { dir: 80, air: true }], [HX[3], 3, 'BLUE.hR', 0, 'BLUE_A', { dir: -20, air: true }], [THROW, 4, 'BLUE.C', 0, 'RAVEN', { dir: 180, heavy: true, charge: 0.12 }]], quakes: [[1.5, HX[3], 4]],
      sfx: [[0.2, 'dash', 1.1], [HX[0], 'clash', 0.9], [HX[1], 'clash', 0.7], [0.95, 'whoosh', 0.5], [HX[2], 'clash', 1], [1.6, 'charge', 1], [HX[3], 'palmcatch', 1.1], [2.44, 'gather', 0.5], [THROW, 'beamraven', 0.9], [2.6, 'dash', 0.6], [2.92, 'grind', 1]],
      stage: town(68 + 1 / 3),
      front: (D, t) => { const w = D.sc.J('RAVEN', t), b = D.sc.J('BLUE', t); HX.slice(0, 3).forEach((q, i) => { if (t >= q - 0.02 && t < q + 0.32) RV.wall(D, M[i][2] + 26, M[i][3], 215, env(t, q - 0.02, q + 0.32, 0.03, 0.14), { hit: t - q, x: M[i][2], y: M[i][3] }); });
        if (t > HX[3] && t < THROW) { const k = (t - HX[3]) / (THROW - HX[3]), x = M[3][2], y = M[3][3]; F.ring(D, x, y, 60 + 760 * E.out(k), 26 * (1 - k) + 2, '#3a9cff', 1 - k, 1); F.ring(D, x, y, 40 + 520 * E.out(k), 18 * (1 - k) + 2, '#ff3a28', 1 - k, 1); EP.pull(D, w.hR[0], w.hR[1], 420, pr(t, HX[3] + 0.1, THROW), { n: 20, sp: 2.4 }); }
        if (t > 1.7 && t < THROW) for (let i = 0; i < 4; i++) { const a = h(Math.floor(t * 20), i) * TAU, l = 120 + 160 * h(Math.floor(t * 20), i + 4); F.bolt(D, b.hR[0], b.hR[1], b.hR[0] + Math.cos(a) * l, b.hR[1] + Math.sin(a) * l, 5, 'BLUE_A', { seed: i, n: 6, jit: 0.22 }); }
        if (t >= THROW && t < 2.95) { const k = 1 - pr(t, 2.72, 2.95); F.beam(D, w.hR[0] - 30, w.hR[1], Math.max(-3000, w.hR[0] - 7400 * (t - THROW)), w.hR[1] + 40, 230 * k, 'RAVEN'); UL.inside(D, ['BLUE'], '#0a0210'); } },
      over: (D, t) => { if (t > 2.56 && t < 3.3) { F.streaks(D, 0.6 * env(t, 2.56, 3.3, 0.05, 0.4), -1, '#ffb0a0'); X.poles(D, 0.8 * env(t, 2.56, 3.2, 0.05, 0.3)); } } });
  }

  // ==================================================================================== e6  71.67 - 74.17   RED from the side
  {
    const HT = [B, 2 * B, 3 * B, 4.5 * B], CH = 2.1, M = [EP.meet('rPalmUp', 'hR', -6, 'aSlam', 'hR', -1), EP.meet('rBlock', 'hR', -16, 'aHook', 'hR', -1), EP.meet('rBlock2', 'hR', -34, 'aBackKick', 'aR', -1), EP.meet('rPalmLow', 'hR', -48, 'aRise', 'hR', -1)];
    X.fight({ id: 'e6', t0: 71 + 2 / 3, t1: 74 + 1 / 6, world: 'city', awake: 1, order: (t) => (t < CH ? ['RAVEN', 'RED'] : ['RED', 'RAVEN']),
      actors: {
        RAVEN: RVN({ foeAt: (t) => (t < HT[0] - 0.12 ? -3000 : 'RED'), aura: (t) => 1 + 0.7 * pr(t, 1.9, 2.2), core: (t) => 1 + pr(t, 1.9, 2.2), spread: (t) => pr(t, 1.9, 2.15), keys: act([[0, 'rIdle', 0], [HT[0] - 0.1, 'rTurn', 0, 0, 0, 'snap'], [HT[0], 'rPalmUp', -6, 0, 0, 'snap'], [HT[1] - 0.06, 'rPalmUp', -8], [HT[1], 'rBlock', -16, 0, 0, 'snap'], [HT[2] - 0.06, 'rBlock', -18], [HT[2], 'rBlock2', -34, 0, 0, 'snap'], [HT[3] - 0.06, 'rBlock2', -36], [HT[3], 'rPalmLow', -48, 0, 0, 'snap'], [CH - 0.06, 'rPalmLow', -50], [CH + 0.02, 'rPull', -56, 0, 0, 'snap'], [3, 'rPull', -60]]) }),
        RED: { foe: 'RAVEN', aura: (t) => 1.1 + 0.7 * env(t, 1.45, 2.05, 0.3, 0.1), fx: { hR: (t) => 1.5 * env(t, 1.4, CH, 0.3, 0.1), hL: (t) => env(t, 0, HT[0] + 0.1, 0.1, 0.1) }, eye: (t) => 1 + 0.5 * env(t, 1.4, CH, 0.2, 0.1), keys: act([[0, 'aSlamUp', 1260, 1060], [HT[0] - 0.12, 'aSlamUp', 760, 1120, 0, 'linear'], [HT[0], 'aSlam', M[0][0], M[0][1], 0, 'snap'], [0.54, 'aSlam', M[0][0] + 10, M[0][1] - 40], [0.7, 'aHookCoil', M[1][0] + 40, 520], [HT[1], 'aHook', M[1][0], M[1][1], 0, 'snap'], [0.93, 'aHook', M[1][0] + 6, M[1][1] - 6], [1.08, 'aTuck', M[2][0] + 40, 520, 180], [HT[2], 'aBackKick', M[2][0], M[2][1], 360, 'snap'], [1.34, 'aBackKick', M[2][0] + 10, M[2][1] - 30, 360], [1.54, 'aRiseCoil', M[3][0] + 190, 0, 360, 'in2'], [HT[3] - 0.1, 'aRiseCoil', M[3][0] + 220, 0, 360], [HT[3], 'aRise', M[3][0], M[3][1], 360, 'snap'], [CH - 0.02, 'aRise', M[3][0] - 8, M[3][1], 360], [CH + 0.08, 'choke', 350, 60, 360, 'snap'], [2.5, 'choke', 330, 130, 366]]) },
      },
      cams: [[0, { x: 480, y: -720, z: 0.66, r: 0.05 }, null], [HT[0] - 0.14, (t) => ({ x: key(t, [[0.27, 300], [0.5, 190, 'out'], [2.0, 140], [2.5, 130]]), y: key(t, [[0.27, -680], [0.5, -640, 'out'], [1.3, -580], [1.6, -480], [2.5, -480]]), z: key(t, [[0.27, 0.74], [0.45, 0.88, 'out'], [1.3, 0.92], [1.6, 0.98], [HT[3], 1.04], [HT[3] + 0.06, 1.26, 'out'], [CH, 1.2], [2.5, 1.02]]), r: key(t, [[0.27, 0.04], [1.2, -0.02], [2.5, 0]]) }), null]],
      dash: [['RED', HT[0] - 0.12, HT[0]]],
      hits: [[HT[0], 3, 'RED.hR', 0, 'RED_A', { dir: 100, size: 1.1 }], [HT[1], 2, 'RED.hR', 0, 'RED_A', { dir: 180, air: true }], [HT[2], 2, 'RED.aR', 0, 'RED_A', { dir: 180, air: true }], [HT[3], 4, 'RED.hR', 0, 'RED_A', { dir: 200, air: true }]], quakes: [[HT[3], CH, 9]],
      sfx: [[0, 'dive', 1], [HT[0], 'clash', 0.9], [HT[0] + 0.03, 'quake', 0.5], [HT[1], 'clash', 0.8], [HT[2], 'clash', 0.9], [1.42, 'charge', 1], [HT[3], 'explode', 0.7], [1.9, 'chainspread', 0.8], [CH, 'chainthrow', 1.2]],
      stage: town(71 + 2 / 3, (t) => ({ craters: [[0, 560 + 60 * pr(t, HT[0], HT[0] + 0.1), 1, 0.4 + 0.5 * env(t, HT[0], 1.2, 0.02, 0.6)]] })),
      back: (D, t) => { if (t > HT[0] && t < HT[0] + 0.6) UL.wave(D, 0, t - HT[0], 1300, 'RED_A'); },
      front: (D, t) => { const w = D.sc.J('RAVEN', t), r = D.sc.J('RED', t); HT.forEach((q, i) => { const e = i === 3 ? 0.4 : 0.3; if (t >= q - 0.02 && t < q + e) RV.wall(D, M[i][2] - 26, M[i][3], i === 3 ? 300 : 215, env(t, q - 0.02, q + e, 0.03, 0.14), { hit: t - q, x: M[i][2], y: M[i][3] }); });
        if (t > 1.4 && t < CH) for (let j = 0; j < 3; j++) F.flame(D, r.hR[0], r.hR[1], (170 + 90 * j) * pr(t, 1.4, 1.8), 80, 'RED_A', j + 2, { ang: t < HT[3] ? -0.5 + 0.4 * j : 1.2 + 0.4 * j });
        // the chain shoots out of his back, goes around RED and closes
        const k = pr(t, CH - 0.03, CH + 0.09, 'out'); if (k > 0) { RV.throwChain(D, w.S[0] - 30, w.S[1] + 20, lerp(w.S[0], r.C[0] + 20, k), lerp(w.S[1] - 260, r.C[1], k), 1, { w: 20, seed: 3, sway: 0.42 * (1 - 0.6 * k), tip: k < 1 ? 1.25 : 0 }); RV.throwChain(D, w.hL[0], w.hL[1], lerp(w.S[0], r.S[0], k), lerp(w.hL[1] + 90, r.S[1] + 40, k), 1, { w: 17, seed: 6, sway: 0.2, tip: k < 1 ? 1.25 : 0 }); EP.coil(D, r.S, r.P, 56, 3.2, pr(t, CH + 0.05, CH + 0.2), { q: null, w: 15, ph: t * 2 }); } },
      over: (D, t) => EP.flash(D, t, HT[3], 0.1, 0.35, '#ffd0c8') });
  }

  // ==================================================================================== e7  74.17 - 76.67   the chain
  {
    const S1 = 2 * B, S2 = 4 * B, OUT = 4.6 * B, P = [[0, 330, 90], [0.2, 420, 420], [0.44, 160, 1050], [0.64, -420, 900], [S1, -900, 0], [S1 + 0.12, -930, 40], [1.14, -640, 620], [1.36, 120, 1080], [1.52, 640, 760], [S2, 960, 0], [S2 + 0.08, 980, 40]], px = X.curve(P.map((q) => [q[0], q[1]])), pa = X.curve(P.map((q) => [q[0], Math.max(0, q[2])]));
    const rk = []; for (let i = 0; i <= 34; i++) { const t = i / 34 * (S2 + 0.08); if (Math.abs(t - S1) < 0.03 || Math.abs(t - S2) < 0.03) continue; rk.push([t, t < S1 - 0.1 ? 'hArch' : t < S1 + 0.12 ? 'hDown' : t < S2 - 0.1 ? 'hArch' : 'hDown', px(t), Math.max(0, pa(t)), t < S1 ? -400 * (t / S1) : -400 + 360 * clamp((t - S1) / (S2 - S1), 0, 1), 'linear']); }
    rk.push([S1, 'hDown', -900, 0, -360, 'linear'], [S2, 'hDown', 960, 0, 0, 'linear']); rk.sort((a, b) => a[0] - b[0]);
    X.fight({ id: 'e7', t0: 74 + 1 / 6, t1: 76 + 2 / 3, world: 'city', awake: 1, order: ['RED', 'RAVEN'],
      actors: { RAVEN: RVN({ foeAt: (t) => (t < 0.5 ? 1 : t < 1.3 ? -3000 : t < 1.85 ? 3000 : -3000), aura: 1.4, core: 1.5, spread: 0.7, keys: act([[0, 'rPull', -60], [0.2, 'rPull', -60], [0.46, 'rWhipUp', -20, 0, 0, 'snap'], [S1 - 0.14, 'rWhipUp', 0], [S1, 'rWhip', -20, 0, 0, 'snap'], [1.02, 'rPull', 0], [1.34, 'rWhipUp', 10, 0, 0, 'snap'], [S2 - 0.12, 'rWhipUp', 10], [S2, 'rWhip', 30, 0, 0, 'snap'], [1.82, 'rPull', 10], [OUT, 'rWhip', -20, 0, 0, 'snap'], [2.3, 'rIdle', -10], [3, 'rIdle', -10]]) }),
        RED: { foe: 'RAVEN', aura: 0.8, keys: act(rk.concat([[1.86, 'hSpin', 900, 80, 40], [OUT, 'hFly', 420, 420, 200, 'linear'], [2.2, 'hFly', -1500, 260, 560, 'linear'], [2.28, 'hSkid', -1760, 0, 720, 'out'], [2.6, 'hSkid', -2040, 0, 720, 'out', { go: 'skid' }]])) } },
      cams: [[0, (t) => ({ x: key(t, [[0, 120], [0.5, -40], [S1, -420, 'out'], [1.2, -240], [S2, 420, 'out'], [OUT, 260], [2.2, -900, 'out'], [2.5, -1250]]), y: key(t, [[0, -480], [0.45, -640], [S1, -430, 'out'], [1.34, -640], [S2, -430, 'out'], [2.5, -400]]), z: key(t, [[0, 0.98], [0.4, 0.56, 'out'], [S1, 0.66], [1.3, 0.54], [S2, 0.66], [2.2, 0.6], [2.5, 0.7]]), r: 0.035 * Math.sin(t * 3.1) }), null]],
      skid: [['RED', 2.26, 2.56]], hits: [[S1, 4, -900, 0, 'RAVEN', { dir: -90, heavy: true, charge: 0.1 }], [S2, 3, 960, 0, 'RAVEN', { dir: -90 }]], quakes: [[S1, S1 + 0.6, 12], [S2, S2 + 0.5, 12]],
      sfx: [[0.1, 'chainwhip', 1], [S1, 'explode', 0.8], [S1 + 0.02, 'rockbreak', 0.8], [1.1, 'chainwhip', 0.9], [S2, 'rockbreak', 1], [OUT, 'chainwhip', 1], [2.26, 'grind', 1]],
      stage: town(74 + 1 / 6, (t) => ({ craters: [[0, 620, 1, 0.4], [-900, 300, pr(t, S1, S1 + 0.08, 'out'), 0.8 * (1 - 0.6 * pr(t, S1, 2.4))], [960, 260, pr(t, S2, S2 + 0.08, 'out'), 0.8]] })),
      front: (D, t) => { const w = D.sc.J('RAVEN', t), r = D.sc.J('RED', t), a = t < OUT ? 1 : 0; if (a) { RV.throwChain(D, w.hR[0], w.hR[1], r.C[0], r.C[1], 1, { w: 21, seed: 3, sway: 0.18 + 0.12 * Math.sin(t * 5), tip: 0 }); RV.throwChain(D, w.S[0], w.S[1], r.S[0], r.S[1], 1, { w: 15, seed: 8, sway: 0.26, tip: 0 }); EP.coil(D, r.S, r.P, 54, 3.2, 1, { q: null, w: 14, ph: t * 3 }); } else EP.links(D, w.hR[0], w.hR[1], 420, -420, t - OUT, { q: { edge: '#4a0004', color: '#ff2020' }, n: 14, seed: 5 }); },
      over: (D, t) => { if (t > OUT) F.streaks(D, 0.55 * env(t, OUT, 2.5, 0.05, 0.3), -1, '#ffb0a0'); } });
  }

  // ==================================================================================== e8  76.67 - 80   CYAN
  {
    const T = 10 / 3, IN = 0.34, ANG = X.curve([[IN, -Math.PI], [1.0, -Math.PI + 5], [2.0, -Math.PI + 17.5], [2.9, -Math.PI + 33]].map((q) => q)), an = (t) => ANG(clamp(t, IN, 2.9)), RR = (t) => 520 + 60 * Math.sin(t * 3), CUTS = [B * 2, B * 3, B * 4, B * 4.5, B * 5, B * 5.5, B * 6, B * 6.5];
    const pos = (t) => { if (t < IN) { const u = t / IN; return { x: lerp(-3300, -RR(IN), u), y: -14, s: 1, yaw: 0 }; } const a = an(t), r = RR(t); return { x: Math.cos(a) * r, y: 12 + 54 * Math.sin(a), s: 1 + 0.15 * Math.sin(a), yaw: Math.atan2(Math.cos(a), -Math.sin(a)), z: Math.sin(a) }; };
    const RUN = X.fight({ id: 'e8', t0: 76 + 2 / 3, t1: 80, world: 'city', awake: 1, order: (t) => ((pos(t).z || 0) > 0 ? ['RAVEN', 'CYAN'] : ['CYAN', 'RAVEN']),
      actors: { RAVEN: RVN({ foeAt: (t) => (t < 0.9 ? -3000 : t < 1.6 ? 3000 : t < 2.1 ? -3000 : t < 2.55 ? 3000 : -3000), aura: (t) => 1 + 0.9 * pr(t, 2.6, 3.1), core: (t) => 1 + 1.6 * pr(t, 2.6, 3.2), eye: (t) => 1 + 1.1 * env(t, 2.45, 3.4, 0.08, 0.2), keys: act([[0, 'rIdle', 0], ...CUTS.flatMap((q, i) => [[q - 0.05, i % 2 ? 'rBlock' : 'rIdle', 0], [q, i % 2 ? 'rBlock2' : 'rBlock', 8 * (i % 2 ? 1 : -1), 0, 0, 'snap']]), [2.62, 'rCalm', 0, 0, 0, 'out'], [3.0, 'rCalm', 0], [3.14, 'rTurn', 0, 0, 0, 'snap'], [3.5, 'rTurn', 0]]) }),
        CYAN: { f: 1, aura: 1.2, xf: (t) => { const p = pos(t); return { x: p.x, y: p.y, s: p.s }; }, yaw: (t) => pos(t).yaw, alpha: (t) => 1, keys: [[0, 'aDash', 0], [1, 'aDash', 0], [4, 'aDash', 0]] } },
      cams: [[0, (t) => ({ x: key(t, [[0, -900], [IN, -200, 'out'], [1.2, 0], [T, 0]]), y: key(t, [[0, -380], [1.2, -430], [2.6, -480], [T, -590, 'io']]), z: key(t, [[0, 0.62], [IN, 0.78], [2.4, 0.94], [2.62, 0.98], [T, 1.75, 'io']]), r: 0.09 * Math.sin(t * 1.7) * (1 - pr(t, 2.5, 2.9)) }), null]],
      hits: CUTS.map((q, i) => [q, 1, 60 * hs(i, 3), -560 + 90 * hs(i, 4), 'CYAN_A', { dir: 40 + 97 * i, nostop: true, shake: 0.8 }]), quakes: [[2.6, T, 5]],
      sfx: [[0, 'dash', 1.1], [0.4, 'speedloop', 1], ...CUTS.map((q, i) => [q - 0.01, 'slash', 0.7 + 0.04 * i]), [2.6, 'timeslow', 1], [2.95, 'eyeping', 1], [3.12, 'gather', 0.9]],
      stage: town(76 + 2 / 3, (t) => ({ craters: [[0, 620, 1, 0.35], [-900, 300, 1, 0.3], [960, 260, 1, 0.4]] })), dims: [[2.5, 3.6, 0.45, '#04101a', 0.25, 0.1]],
      back: (D, t) => ringOf(D, t, false), front: (D, t) => { ringOf(D, t, true); CUTS.forEach((q, i) => { const a = 40 + 97 * i; F.cut(D, 50 * hs(i, 3), -540 + 80 * hs(i, 4), a, 1500, 60, t - q, 'CYAN_A', 0.2); }); if (t > 2.95) { const w = D.sc.J('RAVEN', t); EP.pull(D, w.hR[0], w.hR[1], 300, pr(t, 3.0, 3.3), { n: 18, sp: 2.6 }); } },
      over: (D, t) => { F.streaks(D, 0.7 * (1 - pr(t, 0.1, 0.5)), 1, '#9af6ff'); } });
    EP.sprint(RUN.actors.CYAN, (t) => 1 - pr(t, 2.78, 2.95));
    // the trail on the floor and the after-images: the far half behind RAVEN, the near half in front of him
    const ringOf = (D, t, front) => { if (t < 0.05) return; const L = []; for (let i = 0; i < 46; i++) { const q = t - i * (t > 2.6 ? 0.012 : 0.009); if (q < 0.02) break; const p = pos(q); L.push([p.x, p.y - 210 * p.s, (p.z || 0) > 0]); } let run = []; const out = () => { if (run.length > 2) { EP.streak(D, 'CYAN', run.map((p) => [p[0], p[1]]), 96, 0.55); EP.streak(D, 'CYAN', run.map((p) => [p[0], p[1] + 190]), 40, 0.8); } run = []; }; for (const p of L) { if (p[2] === front) run.push(p); else out(); } out();
      const n = Math.round(lerp(3, 9, pr(t, 0.5, 2.2))), dl = []; for (let i = 1; i <= n; i++) { const q = t - i * 0.026; if (q > 0.05 && ((pos(q).z || 0) > 0) === front) dl.push(i * 0.026); } EP.echo(D, 'CYAN', t, dl, ['#00E5FF', '#7ff3ff'], 0.62); };
  }

  // ==================================================================================== e9  80 - 83.33   the blast
  {
    const GO = 0.42, W0 = 430;
    X.fight({ id: 'e9', t0: 80, t1: 83 + 1 / 3, world: 'city', awake: 1, order: (t) => (t < 1.2 ? ['CYAN', 'RAVEN'] : ['BLUE', 'RED', 'CYAN', 'RAVEN']),
      actors: { RAVEN: RVN({ foe: -5000, aura: 1.9, core: (t) => 2.4 - 1.2 * pr(t, 1.2, 1.8), spread: (t) => 1 - pr(t, 1.3, 2), eye: 1.6, keys: act([[0, 'rTurn', 0], [0.2, 'rPalm', -10], [GO, 'rBeam', -26, 0, 0, 'snap'], [1.3, 'rBeam', 40, 0, 0, 'linear', { go: 'skid' }], [1.7, 'rIdle', 30], [4, 'rIdle', 30]]) }),
        CYAN: { foeAt: (t) => (t < GO ? 'RAVEN' : 0), aura: (t) => (t < GO ? 1.3 : 0.7), keys: act([[0, 'aHookCoil', -560, 330, 20], [GO - 0.04, 'aHookCoil', -500, 290, 30, 'linear'], [GO, 'hGut', -620, 250, 20, 'snap'], [0.52, 'hFly', -900, 280, 10, 'linear'], [1.15, 'hFly', -3150, 330, 24, 'linear'], [1.2, 'hArch', -3260, 420, -120, 'linear'], [1.62, 'hFly', -3980, 40, -330, 'linear'], [1.72, 'hSkid', -4080, 0, -360, 'out'], [2.2, 'hSkid', -4420, 0, -360, 'out', { go: 'skid' }], [2.6, 'hKneel', -4430, 0, -360], [4, 'hKneel', -4430, 0, -360]]) },
        BLUE: { foe: 9000, show: [1.2, 9], aura: 0.8, keys: act([[1.2, 'aFourLow', -4950], [1.95, 'aFourLow', -4950], [2.42, 'helpHand', -4640, 0, 0, 'linear', { go: 'run', n: 1 }], [4, 'helpHand', -4636]]) }, RED: { foe: 9000, show: [1.2, 9], aura: 0.8, lane: -36, keys: act([[1.2, 'hKneel', -5060], [2.3, 'hKneel', -5060], [2.7, 'aGuard', -5030], [4, 'aGuard', -5030]]) } },
      cams: [[0, { x: -170, y: -640, z: 1.32 }, { x: -190, y: -640, z: 1.46 }, 'lin'], [GO, (t) => ({ x: key(t, [[GO, -420], [1.15, -1750, 'io']]), y: -470, z: key(t, [[GO, 0.8], [0.6, 0.46, 'out'], [1.15, 0.42]]) }), null], [1.2, (t) => ({ x: key(t, [[1.2, -3500], [1.75, -4180, 'out'], [3.33, -4620, 'io']]), y: key(t, [[1.2, -420], [3.33, -380]]), z: key(t, [[1.2, 0.72], [3.33, 0.95, 'io']]) }), null]],
      hits: [[GO, 4, -420, -560, 'RAVEN', { dir: 180, heavy: true, charge: 0.18, shake: 1.3 }]], skid: [['CYAN', 1.7, 2.2], ['RAVEN', 0.45, 1.3]], quakes: [[GO, 1.2, 24], [1.2, 1.7, 10]],
      sfx: [[0, 'timeslow', 0.6], [0.1, 'gather', 1.1], [GO, 'beamraven', 1.4], [GO + 0.02, 'explodebig', 1], [0.72, 'towerfall', 1], [1.66, 'fall', 0.8], [1.74, 'grind', 1]],
      stage: town(80, (t) => ({ craters: [[0, 620, 1, 0.35], [-900, 300, 1, 0.3], [960, 260, 1, 0.4]], quake: [2.2 * env(t, GO, 1.6, 0.05, 0.6)] })),
      back: (D, t) => { if (t > GO && t < 1.2) { EP.nova(D, -2500, -760, t - 0.62, 640, { dur: 1.1, seed: 6 }); EP.nova(D, -3250, -520, t - 0.74, 480, { dur: 1, seed: 11 }); } },
      front: (D, t) => { const w = D.sc.J('RAVEN', t); if (t < GO) { const k = pr(t, 0, GO); EP.pull(D, w.hR[0] - 40, w.hR[1], 460, 1, { sp: 2.6, n: 26 }); EP.ball(D, w.hR[0] - 56, w.hR[1], 26 + 54 * k, 180, { tail: 0 }); return; }
        if (t < 1.2) { const k = env(t, GO, 1.2, 0.04, 0.2), x1 = Math.max(-5200, w.hR[0] - 9000 * (t - GO)); F.beam(D, w.hR[0] - 40, w.hR[1] + 6, x1, w.hR[1] + 40, W0 * k, 'RAVEN'); EP.glare(D, w.hR[0] - 60, w.hR[1], 900, '#ff5a30', 0.7 * k); UL.inside(D, ['CYAN'], '#12000a'); if (!D.G) for (let i = 0; i < 22; i++) { const u = (t * 3 + h(i, 1)) % 1, x = -300 - 4200 * u; F.rock(D.c, x, 10 - 300 * h(i, 2) * u * k, 14 + 26 * h(i, 3), i, t * 9 + i, '#3a0e1c', '#ff6a48'); } } },
      over: (D, t) => { EP.flash(D, t, GO, 0.16, 0.8, '#ffd8cc'); if (t > GO && t < 1.2) F.streaks(D, 0.7, -1, '#ffd0c0'); if (t > 1.2 && t < 2.1) { F.streaks(D, 0.6 * env(t, 1.2, 2.0, 0.02, 0.4), -1, '#ffb0a0'); X.poles(D, 0.7 * env(t, 1.2, 1.7, 0.02, 0.2)); } } });
  }

  // ==================================================================================== e10  83.33 - 86.67   all at once
  {
    const S0 = [['ORANGE', -1120, 40, 'fire', 'aLunge', 72], ['GREEN', -1420, 36, 'blade', 'grSlash', 90], ['BLUE', -880, 54, 'bolt', 'bluFire', 60], ['PURPLE', -1720, -50, 'orb', 'pushOn', 50], ['MAGENTA', -1310, -58, 'orb', 'pinkPush', 46], ['VOID', -1960, 30, 'spear', 'chainThrow', 48], ['YELLOW', -1010, -62, 'orb', 'goldDown', 50], ['WHITE', -2180, -40, 'orb', 'wGuard', 40]], SH = S0.map((q, i) => 0.84 + i * B / 4), ARR = 0.42, BOOM = 5 * B, actors = { RAVEN: RVN({ foe: -5000, aura: 1, keys: act([[0, 'rIdle', 0], [1.05, 'rIdle', 0], [1.2, 'rCalm', 0], [4, 'rCalm', 0]]) }) };
    S0.forEach(([id, x, lane, , pose], i) => { actors[id] = { foe: 0, lane, scale: lane < 0 ? 0.94 : 1, aura: (t) => 1.1 + 0.8 * env(t, 0.2, SH[i] + 0.3, 0.4, 0.2), fx: { hR: (t) => 1.3 * env(t, 0.2, SH[i], 0.3, 0.05) }, keys: act([[0, 'aGuard', x - 60], [0.3, 'aGuard', x - 40], [SH[i] - 0.2, i % 2 ? 'aCoil' : 'aBigCoil', x - 20], [SH[i] - 0.02, pose, x + 50, 0, 0, 'snap'], [SH[i] + 0.5, pose, x + 54], [2.6, 'aWideLow', x + 40], [4, 'aWideLow', x + 36]]) }; });
    X.fight({ id: 'e10', t0: 83 + 1 / 3, t1: 86 + 2 / 3, world: 'city', awake: 1, actors, order: ['RAVEN', 'YELLOW', 'MAGENTA', 'PURPLE', 'WHITE', 'VOID', 'GREEN', 'ORANGE', 'BLUE'],
      cams: [[0, (t) => ({ x: key(t, [[0, -1640], [0.8, -1420, 'io'], [1.6, -640, 'io'], [2.1, -140, 'out'], [3.33, -60]]), y: key(t, [[0, -380], [1.4, -430], [3.33, -470]]), z: key(t, [[0, 0.82], [0.8, 0.7], [1.6, 0.6], [2.08, 0.72], [2.2, 0.62, 'out'], [3.33, 0.74]]) }), null]],
      hits: SH.map((q, i) => [q + ARR, i === 7 ? 3 : 2, -60 + 50 * hs(i, 2), -520 + 180 * hs(i, 5), S0[i][0] + '_A', { dir: -20 - 24 * i, nostop: true, shake: 0.9, size: 1.2 }]).concat([[BOOM, 4, 0, -260, 'WHITE_A', { dir: -90, nostop: true }]]), quakes: [[1.2, BOOM, 12], [BOOM, 3.0, 26]],
      sfx: [[0.15, 'allcharge', 1], ...SH.map((q, i) => [q, ['firepunch', 'slash', 'zap', 'orbblast', 'whoosh', 'lash', 'orbblast', 'shield'][i], 0.8]), [BOOM, 'explodebig', 1.2], [BOOM + 0.1, 'megablast', 0.7]],
      stage: town(83 + 1 / 3, (t) => ({ craters: [[0, 620 + 80 * pr(t, BOOM, BOOM + 0.1), 1, 0.35 + 0.6 * pr(t, BOOM, BOOM + 0.1)], [-900, 300, 1, 0.3], [960, 260, 1, 0.4]] })),
      back: (D, t) => EP.nova(D, 0, -420, t - BOOM, 880, { dur: 1.3, seed: 3, cols: ['#26407a', '#54b4ff', '#ffe9a8', '#ffffff'] }),
      front: (D, t) => { S0.forEach(([id, , , kind, , size], i) => { const w = D.sc.J(id, SH[i] + 0.02), u = (t - SH[i]) / ARR; if (u >= 0 && u < 1) EP.shot(D, id, [w.hR[0] + 60, w.hR[1], 60 + 160 * h(i, 3)], [-40 + 40 * hs(i, 2), -540 + 160 * hs(i, 5)], E.in(u) * 0.55 + u * 0.45, size, kind, i + 2); });
        S0.forEach(([id], i) => EP.nova(D, 60 * hs(i, 7), -470 + 170 * hs(i, 5), t - SH[i] - ARR, 330, { dur: 0.6, seed: i + 5, cols: EP.four(id), smoke: 0 })); smokeOf(D, t - BOOM - 0.12, 1); },
      over: (D, t) => { EP.flash(D, t, BOOM, 0.2, 0.9, '#ffffff'); } });
  }
  // the smoke after the common shot. a = seconds, open 1 → 0 when he blows it away
  function smokeOf(D, a, k) { if (a <= 0 || k <= 0 || D.G) return; const g = pr(a, 0, 0.5, 'out'), c = D.c; UL.bank(D, 0, 2100 * g, 1560 * g, D.t * 0.8, k, ['#1e0810', '#34111a', '#4a1a24']); UL.bank(D, 40, 1500 * g, 1240 * g, D.t * 0.6 + 7, k, ['#260a14', '#421620', '#5c222c']); UL.bank(D, -60, 1900 * g, 560 * g, D.t * 0.7 + 3, k, ['#300e18', '#541c26', '#743038']); void c; }

  // ==================================================================================== e11  86.67 - 90   he walks out of the smoke
  {
    const EY = 0.42, SW = 4 * B, WK = [1.95, 2.35, 2.75, 3.15];
    X.fight({ id: 'e11', t0: 86 + 2 / 3, t1: 90, world: 'city', order: ['RAVEN'],
      actors: { RAVEN: RVN({ foe: -5000, aura: (t) => key(t, [[0, 0.5], [SW - 0.2, 0.8], [SW, 2], [2.4, 1.2]]), core: (t) => key(t, [[0, 0.8], [SW, 2.2], [2.6, 1.2]]), spread: (t) => key(t, [[0, 0], [SW - 0.3, 0.2], [SW, 1, 'out'], [2.3, 0.3]]), eye: (t) => 1.2 + 0.6 * env(t, SW - 0.1, 2.4, 0.05, 0.3), keys: act([[0, 'rCalm', 0], [SW - 0.3, 'rGather', 0], [SW, 'rOpen', 0, 0, 0, 'snap'], [WK[0], 'rIdle', 0], [WK[3], 'rIdle', -540, 0, 0, 'linear', { go: 'walk', far: true, n: 3 }], [4, 'rIdle', -640, 0, 0, 'linear', { go: 'walk' }]]) }) },
      cams: [[0, (t) => ({ x: key(t, [[0, 0], [SW, -40], [3.33, -420, 'io']]), y: key(t, [[0, -520], [SW - 0.05, -600], [SW + 0.2, -470, 'out'], [3.33, -540]]), z: key(t, [[0, 0.8], [SW - 0.05, 1.12, 'io'], [SW + 0.2, 0.66, 'out'], [3.33, 1.0, 'io']]) }), null]],
      hits: [[SW, 3, 0, -40, 'RAVEN', { dir: -90, nostop: true, air: true }]], quakes: [[SW, SW + 0.6, 18]].concat(WK.map((q) => [q + 0.3, q + 0.6, 6])),
      sfx: [[0, 'windcold', 0.8], [EY, 'eyeping', 1.1], [0.84, 'heart', 0.9], [1.25, 'heart', 1], [SW, 'smokeclear', 1.2], [SW + 0.02, 'chainwhip', 0.8]].concat(WK.map((q) => [q + 0.36, 'heavystep', 0.9])),
      stage: town(86 + 2 / 3, (t) => ({ craters: [[0, 700, 1, 0.8 - 0.4 * pr(t, 0, 2)], [-900, 300, 1, 0.3], [960, 260, 1, 0.4]] })),
      front: (D, t) => { const k = 1 - pr(t, SW, SW + 0.3), w = D.sc.J('RAVEN', t); smokeOf(D, t + 1.12, k * (1 - 0.15 * pr(t, 0, SW))); if (k > 0) EP.redEyes(D, w, pr(t, EY, EY + 0.12) * k * (0.85 + 0.15 * Math.sin(t * 17)), 1.5);
        const a = t - SW; if (a > 0 && a < 0.7) { for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, an = -0.35 - 0.42 * (i >> 1), L = 1900 * E.out(clamp(a / 0.3, 0, 1)); RV.throwChain(D, w.S[0], w.S[1], w.S[0] + s * Math.cos(an) * L, w.S[1] + Math.sin(an) * L * 0.8 + 200, 1 - pr(a, 0.4, 0.7), { w: 18, seed: i + 2, sway: 0.2 }); } if (!D.G) for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (260 + 2600 * a * (0.5 + h(i, 1))), r = (120 + 170 * h(i, 2)) * (1 - a / 0.7); U.soft(D.c, x, -60 - 760 * h(i, 3), r * 1.7, r * 1.2, '#5a202c', 0.85 * (1 - a / 0.7)); } } },
      over: (D, t) => { EP.flash(D, t, SW, 0.12, 0.4, '#ff8a70'); } });
  }

  // ==================================================================================== e12  90 - 95   what now?
  {
    // 90 - 91.67: the faces of the heroes. They step back while he comes closer
    const ROW = [['VOID', -2090, -56], ['MAGENTA', -1700, -60], ['CYAN', -1310, -54], ['PURPLE', -920, -60], ['YELLOW', -530, -56], ['GREEN', -1890, 40], ['RED', -1500, 46], ['WHITE', -1110, 40], ['ORANGE', -720, 44], ['BLUE', -300, 56]], actors = {};
    ROW.forEach(([id, x, lane], i) => { const q = 0.42 + 0.06 * i; actors[id] = { foe: 5000, lane, scale: lane < 0 ? 0.94 : 1.03, aura: 1, eye: (t) => 1 + 0.25 * Math.sin(t * 9 + i), keys: act([[0, 'aGuard', x], [q, 'aGuard', x], [q + 0.4, i % 2 ? 'aGuard' : 'aWideLow', x - 90, 0, 0, 'linear', { go: 'step' }], [3, i % 2 ? 'aGuard' : 'aWideLow', x - 96]]) }; });
    X.fight({ id: 'e12', t0: 90, t1: 91 + 2 / 3, world: 'city', awake: 1, actors, order: ROW.map((q) => q[0]), cams: [[0, { x: -1640, y: -430, z: 0.92 }, { x: -640, y: -470, z: 1.18 }, 'io']], hits: [], quakes: [[0.3, 0.6, 5], [1.12, 1.4, 6]], sfx: [[0.33, 'heavystep', 1], [1.15, 'heavystep', 1.1], [0, 'windred', 0.9], [0.5, 'heart', 0.8]],
      stage: town(90), dims: [[-1, 9, 0.18, '#14020c']], over: (D, t) => { EP.wash(D, '#ff3a20', 0.05 + 0.05 * Math.sin(t * 5)); } });
    // 91.67 - 95: the sky fills with red balls
    const N = 52, ORB = (i, t) => { const q = 0.35 + 1.5 * h(i, 1), u = pr(t, q, q + 0.7, 'out'), a = i * 2.399, r = 340 + 1650 * Math.sqrt((i + 1) / N), x1 = Math.cos(a) * r * 1.18, y1 = -1130 + Math.sin(a) * r * 0.42; return u <= 0 ? null : [lerp(x1 * 0.5, x1, u) + 12 * Math.sin(t * 2 + i), lerp(20, y1, u) + 14 * Math.sin(t * 2.6 + i * 1.7), (46 + 74 * h(i, 4)) * u * (1 + 0.08 * Math.sin(t * 12 + i))]; };
    X.fight({ id: 'e13', t0: 91 + 2 / 3, t1: 95, world: 'city', awake: 1, order: ['RAVEN', 'WHITE', 'BLUE', 'RED'],
      actors: { RAVEN: RVN({ foe: -5000, aura: (t) => 1.2 + 0.9 * pr(t, 0.3, 1.4), core: (t) => 1.2 + 1.2 * pr(t, 0.3, 1.4), spread: (t) => pr(t, 0.3, 1.0), eye: 1.6, keys: act([[0, 'rIdle', 0], [0.25, 'rIdle', 0], [0.9, 'rOpen', 0, 60, 0, 'out'], [1.6, 'rOpen', 0, 150], [2.5, 'rWhipUp', 0, 190, 0, 'out'], [2.95, 'rWhipUp', 0, 200], [3.05, 'rWhip', 0, 180, 0, 'snap'], [3.5, 'rWhip', 0, 170]]) }),
        BLUE: { foe: 0, lane: 60, aura: 1, keys: act([[0, 'aGuard', -1500], [1.2, 'lookUp', -1500], [2.9, 'lookUp', -1500], [3.1, 'aWideLow', -1500, 0, 0, 'snap'], [4, 'aWideLow', -1500]]) }, RED: { foe: 0, lane: 40, aura: 1, keys: act([[0, 'aGuard', -1900], [1.4, 'lookUp', -1900], [4, 'lookUp', -1900]]) }, WHITE: { foe: 0, lane: 30, aura: 1, keys: act([[0, 'wGuard', -1180], [1.3, 'lookUp', -1180], [2.6, 'wGuard', -1180], [4, 'wHigh', -1180]]) } },
      cams: [[0, (t) => ({ x: key(t, [[0, 0], [1.0, -60], [2.6, -420, 'io'], [3.33, -440]]), y: key(t, [[0, -560], [1.0, -640], [2.6, -760, 'io'], [3.33, -780]]), z: key(t, [[0, 1.06], [0.9, 0.86], [2.6, 0.4, 'io'], [3.0, 0.395], [3.33, 0.43, 'in']]) }), null]],
      hits: [], quakes: [[0.3, 3.0, 6], [3.03, 3.33, 16]], sfx: [[0.2, 'chainspread', 0.8], [0.35, 'orbrise', 1.3], [0.4, 'riserred', 0.9], [3.03, 'whoosh', 1.2], [3.05, 'orbfall', 1]],
      stage: town(91 + 2 / 3, (t) => ({ craters: [[0, 700, 1, 0.5 + 0.5 * pr(t, 0.3, 1.2)], [-900, 300, 1, 0.3], [960, 260, 1, 0.4]], float: 0.25 + 0.6 * pr(t, 0.4, 1.6) })),
      back: (D, t) => { for (let i = 0; i < N; i++) { const p = ORB(i, t); if (!p) continue; const dv = pr(t, 3.04, 3.5, 'in'); EP.ball(D, p[0] - 420 * dv, p[1] + 520 * dv, p[2], 118, { tail: dv > 0 ? 4.2 * dv : 0 }); } EP.pull(D, 0, -760, 1300, 0.7 * env(t, 0.4, 2.6, 0.4, 0.5), { sp: -1.1, n: 26, ring: 0 }); },
      over: (D, t) => { EP.wash(D, '#ff2a14', 0.1 * pr(t, 0.6, 2)); if (t > 3.03) F.radial(D, W * 0.56, H * 0.3, 0.8 * pr(t, 3.03, 3.33), '#1a0006', 1); } });
  }
})(typeof window !== 'undefined' ? window : globalThis);
