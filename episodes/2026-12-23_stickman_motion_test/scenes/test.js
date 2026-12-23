/* Motion test for the 16:9 series: ORANGE and CYAN against the villain. Shows the new movement, legs that really step, the words and the big skills. Not an EP. */
(function () {
  'use strict';
  const X = Series, F = X.fx, P = X.pw, U = X.ult, { pr, lerp, clamp, noise1, h, hs, E, env, key } = X;
  const act = X.act, STAGE = { motes: 26 };

  // ============================================================== 0 - 4  ORANGE walks in, stand-off
  const VIEW = [X.curve([[0, -1190], [1.25, -720], [2.35, -50], [4, -30]]), X.curve([[0, -335], [1.25, -345], [2.35, -400], [4, -390]]), X.curve([[0, 1.02], [1.25, 0.98], [2.35, 0.67], [4, 0.72]])];
  X.fight({ id: 'a', t0: 0, t1: 4, stage: STAGE,
    actors: {
      VILLAIN: { foe: 'ORANGE', aura: 1, trail: false, keys: [[0, 'vIdle', 470], [2.7, 'vTilt', 470], [4, 'vTilt', 470]] },
      ORANGE: { foe: 'VILLAIN', trail: false, aura: (t) => 0.5 + 1.2 * pr(t, 2.7, 3), keys: act([[-0.4, 'relaxed', -1500], [1.9, 'relaxed', -560, 0, 0, 'linear', { go: 'walk', far: true }], [2.66, 'relaxed', -560], [2.8, 'aWide', -560, 0, 0, 'snap'], [3.4, 'aWideLow', -560], [4, 'aWideLow', -560]]) },
    },
    cams: [[0, (t) => ({ x: VIEW[0](t), y: VIEW[1](t), z: VIEW[2](t) }), null]],
    sfx: [...[0.35, 0.75, 1.15, 1.55, 1.9].map((t) => [t, 'foot', 0.9]), [1.68, 'growl', 0.8], [2.78, 'ignite', 0.9], [3.4, 'fire', 0.4]],
    says: [[1.7, 2.65, 'VILLAIN', 'BACK FOR MORE?'], [2.8, 3.95, 'ORANGE', 'JUST WARMING UP.', { dx: -60 }]],
  });

  // ============================================================== 4 - 7  dash, combo, heavy punch, long skid
  X.fight({ id: 'b', t0: 4, t1: 7, stage: STAGE,
    actors: {
      VILLAIN: { foe: 'ORANGE', aura: (t) => (t < 0.3 ? 1 : t < 2.4 ? 0.5 : 0.5 + 0.7 * pr(t, 2.4, 2.9)), trail: false, keys: act([[0, 'vTilt', 470], [0.3, 'hGut', 560, 0, 0, 'snap', { drift: 40 }], [0.56, 'hUp', 660, 0, 0, 'snap', { drift: 50 }], [0.83, 'hGut', 830, 0, 0, 'snap', { drift: 70 }], [1.07, 'hDown', 930, 0, 0, 'snap', { drift: 20 }], [1.5, 'hKneel', 975], [1.62, 'hFly', 1060, 90, 0, 'snap'], [1.98, 'hFly', 2050, 130, 14, 'linear'], [2.08, 'vSkid', 2250, 0, 0, 'out'], [2.62, 'vSkid', 2720, 0, 0, 'out', { go: 'skid' }], [3.0, 'vFour', 2740]]) },
      ORANGE: { foe: 'VILLAIN', trail: false, aura: 0.6, keys: act([[0, 'aWideLow', -560], [0.07, 'aFourLow', -560, 0, 0, 'snap'], [0.22, 'aFourLow', -575], [0.3, 'aLunge', 90, 0, 0, 'linear', { go: 'run', n: 1 }], [0.44, 'aUpCoil', 220, 0, 0, 'snap'], [0.56, 'aUpper', 290, 70, 0, 'snap'], [0.7, 'aTuck', 400, 230, -170], [0.83, 'aBackKick', 480, 230, -360, 'snap'], [0.95, 'aSweepCoil', 560, 0, -360, 'snap'], [1.07, 'aSweep', 590, 0, -360, 'snap'], [1.24, 'aBigCoil', 420, 0, -360, 'snap'], [1.62, 'aBig', 600, 120, -360, 'snap'], [1.86, 'aBig', 690, 0, -360, 'in2', { go: 'fly', kick: 0.8, beat: 2.2 }], [2.3, 'aBig', 760, 0, -360, 'out'], [3.0, 'aGuard', 760, 0, -360]]) },
    },
    cams: [[0, { x: -60, y: -400, z: 0.76 }, null], [0.25, X.follow(['ORANGE', 'VILLAIN'], { z: (t) => key(t, [[0.25, 0.82], [0.5, 0.92], [1.2, 0.95], [1.6, 1.06]]), y: -370 }), null], [1.75, X.follow(['VILLAIN'], { z: (t) => key(t, [[1.75, 0.8], [2.2, 0.68]]), y: -380, dx: (t) => key(t, [[1.75, -120], [2.1, -330], [2.7, -60]]), lead: -0.05 }), null]],
    dash: [['ORANGE', 0.22, 0.3]], skid: [['VILLAIN', 2.0, 2.64]],
    sfx: [[0.05, 'dust', 0.7], [0.22, 'dash', 1.1], [0.66, 'whoosh', 0.6], [0.8, 'fire', 0.3], [1.0, 'whoosh', 0.5], [1.24, 'charge', 1], [1.62, 'explode', 0.7], [1.76, 'dash', 0.7], [2.0, 'grind', 1.1]],
    hits: [[0.3, 2, 'ORANGE.hR', 0, 'ORANGE', { dir: 0 }], [0.56, 2, 380, -520, 'ORANGE', { dir: -78 }], [0.83, 2, 'ORANGE.aR', 0, 'ORANGE', { dir: 0 }], [1.07, 1, 'ORANGE.aR', 0, 'ORANGE', { dir: -25 }], [1.62, 4, 'ORANGE.hR', 0, 'ORANGE', { dir: -8, heavy: true, charge: 0.36 }]],
    front: (D, t) => { X.charged(D, 'ORANGE', t, key(t, [[0, 26], [1.24, 28], [1.6, 74], [1.75, 40], [2.2, 24]]), t > 1.2 ? ['hR'] : ['hR', 'hL']); },
    over: (D, t) => { if (t > 1.76 && t < 2.6) F.streaks(D, 0.6 * env(t, 1.76, 2.6, 0.05, 0.5), 1); X.poles(D, env(t, 1.78, 2.6, 0.06, 0.3)); },
  });

  // ============================================================== 7 - 9.2  "NOT BAD." → gone → cuts from every side
  const BLITZ = [[1.5, 24, 'hSpin'], [1.68, 158, 'hGut'], [1.83, 78, 'hUp'], [1.95, 202, 'hDown'], [2.05, -38, 'hArch']];
  X.fight({ id: 'c', t0: 7, t1: 9.2, stage: STAGE,
    actors: {
      VILLAIN: { foe: 'ORANGE', show: [0, 1.27], aura: (t) => 0.9 + 0.9 * pr(t, 0.3, 0.5), trail: false, keys: act([[0, 'vFour', 660], [0.26, 'vFour', 660], [0.4, 'vLoom', 640, 0, 0, 'back'], [1.0, 'vLoom', 640], [1.1, 'vLow', 640, 0, 0, 'snap'], [1.2, 'vLow', 640], [1.27, 'aUpper', 640, 2300, 0, 'in2', { plant: false }]]) },
      ORANGE: { foe: (t) => (t < 1.36 ? 700 : t < 1.46 ? -2000 : 2000), trail: false, aura: 0.6, keys: act([[0, 'aGuard', -560], [1.3, 'aGuard', -560], [1.36, 'aWide', -560, 0, 0, 'snap'], [1.5, 'hSpin', -520, 0, 0, 'snap'], [1.68, 'hGut', -590, 0, 0, 'snap'], [1.83, 'hUp', -540, 30, 0, 'snap'], [1.95, 'hDown', -580, 0, 0, 'snap'], [2.05, 'hArch', -560, 150, 0, 'snap'], [2.2, 'hArch', -560, 210, -20]]) },
    },
    cams: [[0, { x: 60, y: -480, z: 0.7 }, { x: 60, y: -480, z: 0.73 }, 'lin'], [1.3, { x: -560, y: -330, z: 1.0 }, { x: -550, y: -330, z: 1.2 }, 'out']],
    sfx: [[0.36, 'growl', 0.9], [1.2, 'blink', 1.2], [1.3, 'silence', 1], ...BLITZ.map(([t], i) => [t - 0.02, 'slash', 0.9 + 0.08 * i]), [2.03, 'lash', 0.7]],
    says: [[0.42, 1.12, 'VILLAIN', 'NOT BAD.']],
    dims: [[1.34, 2.3, 0.86, '#16000a', 0.1, 0.1]],
    hits: BLITZ.map(([t, a]) => [t, 1, 'ORANGE.C', 0, 'VILLAIN', { dir: a, stop: 0.03, shake: 1.3 }]),
    front: (D, t) => { P.blink(D, 640, t - 1.2, 1.42); BLITZ.forEach(([bt, a], i) => { const J = D.sc.J('ORANGE', bt); U.blitz(D, J.C[0] + hs(i, 3) * 50, J.C[1] + hs(i, 4) * 60, a, t - bt); }); },
  });

  // ============================================================== 9.2 - 11.4  RIFT CLAW
  X.fight({ id: 'd', t0: 9.2, t1: 11.4, stage: STAGE,
    actors: {
      VILLAIN: { foe: (t) => (t < 0.72 ? -2000 : 'ORANGE'), aura: 1.5, trail: false, keys: act([[0, 'vSwingUp', 105], [0.7, 'vCoil', 105], [0.72, 'vCoil', 560, 0, 0, 'cut'], [0.88, 'vSwing', 330, 0, 0, 'snap'], [1.6, 'vSwing', 300], [2.2, 'vLoom', 300]]) },
      ORANGE: { foe: 'VILLAIN', show: [0.72, 9], trail: false, aura: 0.5, keys: act([[0.72, 'hDown', -240], [0.88, 'hFly', -330, 70, 0, 'snap'], [1.02, 'hFly', -420, 120, 0, 'out'], [1.34, 'hArch', -1300, 120, -350, 'linear'], [1.42, 'hSkid', -1480, 0, -360, 'out'], [1.95, 'hSkid', -1850, 0, -360, 'out', { go: 'skid' }], [2.2, 'hKneel', -1860, 0, -360]]) },
    },
    cams: [[0, { x: 0, y: -470, z: 1.0 }, { x: 0, y: -490, z: 1.12 }, 'lin'], [0.72, { x: 20, y: -430, z: 0.78 }, { x: -20, y: -420, z: 0.84 }, 'out'], [1.1, X.follow(['ORANGE'], { z: (t) => key(t, [[1.1, 0.74], [1.5, 0.8], [2.2, 0.9]]), y: -340, dx: (t) => key(t, [[1.1, 260], [1.5, 200], [2.2, 60]]) }), null]],
    titles: [[0, 0.7, 'VILLAIN', 'RIFT CLAW', { gap: 400, dy: -40, hold: 0.3 }]],
    dims: [[0.6, 0.98, 0.9, '#190006', 0.02, 0.1]],
    hits: [[0.88, 4, 'ORANGE.C', 0, 'VILLAIN', { dir: 168, heavy: true, charge: 0.14 }]],
    skid: [['ORANGE', 1.4, 1.98]],
    sfx: [[0, 'titleboom', 0.8], [0.02, 'monster', 0.6], [0.78, 'riftclaw', 1.3], [0.9, 'rip', 0.9], [1.12, 'dash', 0.6], [1.4, 'grind', 0.9]],
    front: (D, t) => { U.claws(D, -120, -430, 152, 4300, pr(t, 0.83, 1.5)); },
    over: (D, t) => { U.tear(D, 152, 7, 120 * env(t, 0.98, 1.34, 0.02, 0.3)); if (t > 1.1) F.streaks(D, 0.6 * env(t, 1.1, 1.8, 0.05, 0.4), -1); X.poles(D, env(t, 1.1, 1.9, 0.05, 0.3)); },
  });

  // ============================================================== 11.4 - 14.1  CYAN drops in, barrage, launch
  const RUSH = [[1.3, 0], [1.5, -14], [1.67, 12], [1.81, -6], [1.93, 10], [2.03, -4]];
  X.fight({ id: 'e', t0: 11.4, t1: 14.1, stage: STAGE,
    actors: {
      ORANGE: { foe: 'VILLAIN', trail: false, aura: 0.4, keys: [[0, 'hKneel', -900], [1.0, 'hKneel', -900], [1.6, 'aGuard', -900], [3, 'aGuard', -900]] },
      VILLAIN: { foe: 'CYAN', aura: (t) => (t < 1.3 ? 1.2 : 0.5), trail: false, keys: act([[0, 'vCoil', 760], [0.14, 'vCoil', 760], [0.24, 'vSwing', 330, 40, 0, 'in2', { go: 'run', n: 1 }], [0.33, 'vCross', 480, 0, 0, 'snap'], [0.7, 'vCross', 760, 0, 0, 'out', { go: 'skid' }], [1.15, 'vLow', 770], [1.3, 'hGut', 850, 0, 0, 'snap', { drift: 40 }], [1.5, 'hUp', 930, 0, 0, 'snap', { drift: 30 }], [1.67, 'hSpin', 990, 0, 0, 'snap', { drift: 20 }], [1.81, 'hGut', 1040, 0, 0, 'snap', { drift: 20 }], [1.93, 'hUp', 1090, 0, 0, 'snap', { drift: 10 }], [2.03, 'hGut', 1130, 0, 0, 'snap', { drift: 20 }], [2.3, 'hUp', 1180, 160, 0, 'snap'], [2.7, 'hArch', 1240, 1700, 70, 'out']]) },
      CYAN: { foe: 'VILLAIN', show: [0.24, 9], aura: (t) => 1 + 0.8 * pr(t, 1, 1.2), trail: false, keys: act([[0.24, 'aLand', -20], [0.95, 'aLand', -20], [1.05, 'aFourLow', -20, 0, 0, 'snap'], [1.22, 'aFourLow', -34], [1.3, 'aLunge', 420, 0, 0, 'linear', { go: 'run', n: 1 }], [1.5, 'aLungeL', 500, 0, 0, 'snap'], [1.67, 'aHook', 560, 0, 0, 'snap'], [1.81, 'aLungeL', 610, 0, 0, 'snap'], [1.93, 'aKnee', 800, 40, 0, 'snap'], [2.03, 'aLunge', 700, 0, 0, 'snap'], [2.16, 'aUpCoil', 760, 0, 0, 'snap'], [2.3, 'aKickHigh', 900, 60, 0, 'snap'], [2.7, 'aKickHigh', 910, 90]]) },
    },
    cams: [[0, { x: -60, y: -400, z: 0.72 }, { x: -40, y: -400, z: 0.78 }, 'lin'], [1.22, X.follow(['CYAN', 'VILLAIN'], { z: (t) => key(t, [[1.22, 0.86], [1.5, 0.95], [2.0, 1.12], [2.28, 1.0], [2.5, 0.66]]), y: (t) => key(t, [[1.22, -390], [2.29, -420], [2.36, -960], [2.45, -1560], [2.55, -1880], [2.7, -2120]]), dx: 20, lead: 0.02 }), null]],
    says: [[0.42, 1.2, 'CYAN', 'MY TURN.', { dx: -120, dy: -20 }]],
    dash: [['CYAN', 1.22, 1.3]], skid: [['VILLAIN', 0.36, 0.72]],
    sfx: [[0.13, 'whoosh', 0.9], [0.2, 'thunder', 1.2], [0.36, 'grind', 0.6], [1.03, 'dust', 0.6], [1.2, 'dash', 1.1], [1.22, 'zap', 0.7], [2.29, 'thunder', 0.7], [2.36, 'whoosh', 0.9]],
    dims: [[0.18, 0.62, 0.6, '#02141a', 0.05, 0.3]],
    hits: [[0.24, 3, -20, -30, 'CYAN', { dir: -90 }], ...RUSH.map(([t, a]) => [t, t > 2 ? 2 : 1, 'CYAN.' + (t === 1.5 || t === 1.81 ? 'hL' : t === 1.93 ? 'kR' : 'hR'), 0, 'CYAN', { dir: a, size: 1.25, stop: 0.03 }]), [2.3, 3, 'CYAN.aR', 0, 'CYAN', { dir: -78 }]],
    front: (D, t) => { U.strike(D, -20, t - 0.22, 210, 'CYAN', 3); if (t > 1.2) X.charged(D, 'CYAN', t, key(t, [[1.2, 30], [2.0, 44], [2.3, 40]]), t > 2.12 ? ['aR'] : ['hR', 'hL']); },
    over: (D, t) => { F.streaks(D, 0.5 * env(t, 1.22, 2.1, 0.05, 0.2), -1, 'rgba(0,150,180,1)'); },
  });

  // ============================================================== 14.1 - 16.7  THUNDERFALL
  X.fight({ id: 'f', t0: 14.1, t1: 16.7, stage: STAGE,
    actors: {
      CYAN: { foe: 'VILLAIN', aura: 2, trail: false, keys: act([[0, 'aLand', -60], [0.12, 'aSky', -60, 0, 0, 'snap'], [0.72, 'aSky', -60], [0.721, 'aSky', -1500, 0, 0, 'cut'], [1.24, 'aSlam', -1500, 0, 0, 'snap'], [2.1, 'aSlam', -1500], [2.6, 'aGuard', -1500]]) },
      VILLAIN: { foe: -3000, show: [0.72, 9], aura: 0.7, trail: false, keys: [[0.72, 'hArch', 60, 1750, 200], [1.2, 'hArch', 20, 1400, 330, 'linear'], [1.27, 'hArch', 0, 190, 368, 'in2'], [2.02, 'hArch', 0, 330, 376, 'linear'], [2.24, 'hKneel', 0, 0, 360, 'in2'], [2.6, 'hKneel', 0, 0, 360]] },
    },
    cams: [[0, { x: 20, y: -430, z: 1.0 }, { x: 10, y: -450, z: 1.14 }, 'lin'], [0.72, { x: -120, y: -1010, z: 0.4 }, { x: -80, y: -980, z: 0.42 }, 'lin'], [1.27, { x: -40, y: -760, z: 0.5 }, { x: -20, y: -640, z: 0.6 }, 'out']],
    titles: [[0.1, 0.7, 'CYAN', 'THUNDERFALL', { dy: -40, hold: 0.3 }]],
    sfx: [[0.1, 'titleboom', 0.9], [0.12, 'aura', 0.8], [0.8, 'thunder', 0.8], [0.9, 'thunder', 0.8], [1.0, 'thunder', 0.9], [1.1, 'thunder', 0.9], [1.26, 'pillarbig', 1.3], [1.28, 'beammax', 0.8], [2.24, 'step', 0.7]],
    dims: [[0.7, 2.35, 0.9, '#04181f', 0.02, 0.4]],
    hits: [[0.82, 2, -1050, -10, 'CYAN', { nofx: true }], [0.92, 2, 980, -10, 'CYAN', { nofx: true }], [1.02, 2, -520, -10, 'CYAN', { nofx: true }], [1.12, 2, 480, -10, 'CYAN', { nofx: true }], [1.27, 4, 0, -60, 'CYAN', { dir: 90, heavy: true, charge: 0.05 }]],
    front: (D, t) => { [[0.82, -1050], [0.92, 980], [1.02, -520], [1.12, 480]].forEach(([q, x], i) => U.strike(D, x, t - q, 190 + 20 * i, 'CYAN', i + 2)); const k = env(t, 1.26, 2.2, 0.03, 0.34); if (k > 0.02) { U.column(D, 0, 1000, 'CYAN', { style: 'bolt', k: k * (Math.floor(D.t * 24) % 2 ? 1 : 0.84) }); if (k > 0.3) U.inside(D, ['VILLAIN']); } U.wave(D, 0, t - 1.27, 2600, 'CYAN'); U.wave(D, 0, t - 1.6, 2400, 'CYAN'); U.wave(D, 0, t - 1.9, 2200, 'CYAN'); F.dust(D, 0, 0, t - 2.22, 14, 300, 5); },
  });

  // ============================================================== 16.7 - 20.5  run-up in three bounds, hand throw → HELLFIRE
  const FIST = (t) => { const u = pr(t, 2.0, 2.28, 'in2'); return [lerp(-1650, 60, u), lerp(-2350, -300, u)]; };
  X.fight({ id: 'g', t0: 16.7, t1: 20.5, stage: STAGE,
    actors: {
      CYAN: { foe: 'ORANGE', show: [0, 1.3], aura: 1, trail: false, keys: act([[0, 'aCup', 0], [0.86, 'aCup', 0], [1.0, 'aThrow', 0, 0, 0, 'snap'], [1.3, 'aThrow', 0]]) },
      ORANGE: { foe: 4000, show: [0, 2.0], aura: (t) => 0.8 + pr(t, 1.2, 1.5), trail: false, keys: act([[-0.12, 'aWideLow', -2650], [0.85, 'aSpring', -205, 104, 0, 'linear', { go: 'run', n: 3 }], [0.95, 'aSpring', -200, 74, 0, 'out'], [1.02, 'aUpper', -160, 420, 0, 'linear'], [1.29, 'aTuck', 260, 1700, 330, 'out'], [1.3, 'aBigCoil', 0, 300, 0, 'cut'], [2.0, 'aBigCoil', 0, 330]]) },
      VILLAIN: { foe: -3000, show: [2.0, 3.45], aura: 0.8, trail: false, keys: act([[2.0, 'hKneel', 180], [2.1, 'vCross', 180, 0, 0, 'snap'], [2.28, 'hArch', 180, 110, 0, 'snap'], [3.45, 'hArch', 180, 420, 14, 'linear']]) },
    },
    cams: [[0, X.follow(['ORANGE'], { z: (t) => key(t, [[0, 0.86], [0.55, 0.82], [0.9, 0.95], [1.3, 0.8]]), lead: 0.02, span: 0.08, dx: (t) => key(t, [[0, 220], [0.5, 280], [0.9, 90], [1.3, 0]]) }), null], [1.3, { x: 20, y: -760, z: 1.0 }, { x: 20, y: -780, z: 1.14 }, 'lin'], [2.0, { x: -160, y: -880, z: 0.44 }, { x: -60, y: -760, z: 0.5 }, 'in2'], [2.28, { x: 60, y: -740, z: 0.5 }, { x: 120, y: -700, z: 0.54 }, 'out']],
    titles: [[1.3, 1.98, 'ORANGE', 'HELLFIRE', { dy: -40, hold: 0.3 }]],
    sfx: [[0, 'dash', 0.6], [0.24, 'step', 0.8], [0.54, 'step', 0.8], [0.85, 'step', 0.8], [0.98, 'jump', 1.2], [1.0, 'fire', 0.7], [1.34, 'titleboom', 0.9], [1.36, 'ignite', 1.1], [1.94, 'fall', 1.1], [2.0, 'dragon', 0.9], [2.28, 'explodebig', 1.3], [2.45, 'beammax', 0.8], [2.5, 'dragon', 0.8]],
    dims: [[1.96, 3.5, 0.9, '#1e0a02', 0.02, 0.6]],
    hits: [[1.0, 2, 'CYAN.hR', 0, 'ORANGE', { dir: -80 }], [2.28, 4, 200, -260, 'ORANGE', { dir: 50, heavy: true, charge: 0.05, size: 1.4 }]],
    front: (D, t) => {
      if (t < 2.0) X.charged(D, 'ORANGE', t, key(t, [[0, 26], [1.3, 60], [1.9, 150]]), ['hR']);
      if (t >= 2.0 && t < 2.36) { const [x, y] = FIST(t); U.fist(D, x, y, 50, 640 * (1 - pr(t, 2.3, 2.36)), 'ORANGE'); }
      U.blast(D, 180, -220, t - 2.29, 900, 'ORANGE', 3); const k = env(t, 2.45, 3.45, 0.06, 0.4); if (k > 0.02) { U.column(D, 180, 1150, 'ORANGE', { style: 'fire', k: k * (0.92 + 0.08 * noise1(D.t * 20, 3)) }); if (k > 0.35) U.inside(D, ['VILLAIN']); } U.wave(D, 180, t - 2.3, 3000, 'ORANGE', { dust: false }); U.wave(D, 180, t - 2.6, 2600, 'ORANGE', { dust: false }); },
  });

  // ============================================================== 20.5 - 23  smoke, silence, two red eyes
  X.fight({ id: 'h', t0: 20.5, t1: 23, stage: STAGE,
    actors: {
      VILLAIN: { foe: 'ORANGE', alpha: 0, noShadow: true, aura: 0, trail: false, keys: [[0, 'vIdle', -780], [3, 'vIdle', -780]] },
      CYAN: { foe: 2000, aura: 0.8, trail: false, keys: act([[0, 'aTuck', -1080, 520, -200], [0.22, 'aLand', -980, 0, 0, 'in2'], [1.06, 'aLand', -980], [1.16, 'aGuard', -1010, 0, 0, 'snap'], [2.5, 'aGuard', -1020]]) },
      ORANGE: { foe: 2000, aura: 0.6, trail: false, keys: act([[0, 'aTuck', -760, 720, -260], [0.34, 'aLand', -560, 0, 0, 'in2'], [1.06, 'aLand', -560], [1.16, 'aWide', -600, 0, 0, 'snap'], [2.5, 'aWideLow', -610]]) },
    },
    cams: [[0, { x: -120, y: -450, z: 0.68 }, { x: -60, y: -460, z: 0.74 }, 'lin'], [1.1, { x: -790, y: -640, z: 0.5 }, { x: -790, y: -660, z: 0.55 }, 'lin']],
    dims: [[1.1, 3, 0.93, '#1c0008', 0.01, 0.1]],
    sfx: [[0.22, 'step', 0.6], [0.34, 'step', 0.7], [1.06, 'silence', 1], [1.14, 'eyes', 1.3], [1.15, 'titleboom', 0.8], [1.42, 'monster', 0.8], [1.76, 'heart', 1.1], [2.2, 'heart', 1.1]],
    says: [[1.38, 2.8, 'VILLAIN', 'IS THAT ALL?', { shout: true, dy: 196 }]],
    back: (D, t) => { if (t >= 1.1) P.bigEyes(D, -790, -1185, 430, pr(t, 1.14, 1.27, 'back') * (1 - 0.9 * env(t, 1.72, 1.86, 0.05, 0.06)), 0); },
    front: (D, t) => { if (t > 1.1) return; F.dust(D, -980, 0, t - 0.22, 12, 240, 3); F.dust(D, -560, 0, t - 0.34, 12, 240, 5); U.bank(D, 660, 1500, 1000, 3 + t, 1, ['#474854', '#646674', '#82859a']); },
  });
})();
