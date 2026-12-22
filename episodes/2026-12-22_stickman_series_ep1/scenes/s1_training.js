/* 00:00 - 00:20  The ten heroes train in the arena. */
(function () {
  'use strict';
  const X = Series, F = X.fx, P = X.pw, { pr, lerp, clamp, noise1 } = X;

  // 0.0 - 3.2  cold open: RED and ORANGE dash in and clash fists
  X.scene({ id: 's1a', t0: 0, t1: 3.2,
    actors: {
      RED: { foe: 'ORANGE', aura: (t) => 1 + 0.5 * X.env(t, 0, 1.0), keys: [[0, 'dashLow', -1500], [0.5, 'dashLow', -420, 0, 0, 'linear'], [0.62, 'cross', -178, 0, 0, 'quick'], [0.84, 'cross', -205],
        [1.02, 'windUp', -230], [1.16, 'hook', -190, 0, 0, 'quick'], [1.3, 'hook', -188], [1.45, 'blockHigh', -230], [1.58, 'blockHigh', -280, 0, 0, 'quick'], [1.74, 'lowGuard', -260], [1.9, 'spinKick', -200, 0, 0, 'quick'], [2.04, 'spinKick', -190], [2.2, 'blockHigh', -250], [2.32, 'flung', -340, 60, 0, 'quick'], [2.52, 'tuck', -520, 230, -200], [2.72, 'landCrouch', -740, 0, -360], [3.2, 'fightIdle', -720]] },
      ORANGE: { foe: 'RED', aura: (t) => 1 + 0.5 * X.env(t, 0, 1.0), keys: [[0, 'dashLow', 1500], [0.5, 'dashLow', 420, 0, 0, 'linear'], [0.62, 'cross', 178, 0, 0, 'quick'], [0.84, 'cross', 205],
        [1.02, 'fightIdle', 230], [1.13, 'landCrouch', 235, 0, 0, 'quick'], [1.32, 'landCrouch', 225], [1.46, 'windupR', 190], [1.58, 'uppercut', 140, 0, 0, 'quick'], [1.74, 'uppercut', 145], [1.88, 'blockHigh', 210], [1.98, 'recoil', 260, 0, 0, 'quick'], [2.16, 'bigWind', 220], [2.32, 'sideKick', 90, 0, 0, 'quick'], [2.5, 'sideKick', 90], [2.75, 'fightIdle', 200], [3.2, 'beckon', 210]] },
    },
    cams: [[0, { x: 0, y: -330, z: 0.62 }, { z: 0.82 }, 'in2'], [0.62, { x: 0, y: -400, z: 1.05 }, { z: 0.8 }, 'out'], [1.5, { x: -40, y: -360, z: 1.12 }, { x: -20 }], [2.32, { x: -200, y: -380, z: 0.62 }, { x: -260, z: 0.7 }]],
    hits: [[0.62, 3, 0, -455, 'RED', { stop: 0.13 }], [1.58, 2, 'ORANGE.hR', 0, 'ORANGE', {}], [1.9, 2, 'RED.aR', 0, 'RED', { dx: 20 }], [2.32, 3, 'ORANGE.aR', 0, 'ORANGE', { noimpact: true }], [2.72, 1, -740, 0, 'RED', {}]],
    sfx: [[0, 'dash', 1], [1.12, 'whoosh', 0.7], [2.4, 'whoosh', 0.8]],
    stage: { motes: 26 },
    front: (D, t) => { F.shock(D, 0, -455, t - 0.66, 620, 'ORANGE', { dur: 0.6 }); if (t > 0.62 && t < 1) for (let i = 0; i < 6; i++) F.flame(D, 40 + i * 34, -430 + 30 * X.hs(i), 260 * (1 - (t - 0.62) / 0.38), 60, 'ORANGE', i, { ang: 1.2 + 0.25 * X.hs(i, 2) }); },
    over: (D, t) => { if (t < 0.62) F.streaks(D, 0.5, t < 0.3 ? 1 : 1); },
  });

  // 3.2 - 6.4  the whole field: five pairs train at the same time
  {
    const pairs = [['RED', 'ORANGE', -2300, 3], ['BLUE', 'GREEN', -1150, 5], ['YELLOW', 'MAGENTA', 0, 8], ['CYAN', 'PURPLE', 1150, 12], ['WHITE', 'VOID', 2300, 17]], actors = {}; let hits = [];
    for (const [a, b, x, s] of pairs) { const q = EP.spar(a, b, x, s, 3.2, { dt: 0.44, hit: { shake: 0.25, size: 0.8 } }); actors[a] = { foe: b, aura: 0.9, keys: q.KA }; actors[b] = { foe: a, aura: 0.9, keys: q.KB }; hits = hits.concat(q.hits); }
    X.scene({ id: 's1b', t0: 3.2, t1: 6.4, actors, hits, cams: [[0, { x: -1700, y: -470, z: 0.56 }, { x: 1500, y: -520, z: 0.47 }, 'sm']], stage: { motes: 40 }, sfx: [[0, 'whoosh', 0.6]] });
  }

  // 6.4 - 9.8  CYAN vs PURPLE: speed against shadow
  X.scene({ id: 's1c', t0: 6.4, t1: 9.8,
    actors: {
      CYAN: { foe: 'PURPLE', aura: 1.2, keys: [[0, 'landCrouch', -900], [0.22, 'dashLow', -860], [0.42, 'dashLow', -140, 0, 0, 'linear'], [0.52, 'jab', 0, 0, 0, 'quick'], [0.68, 'jab', 20], [0.86, 'lookBack', 60], [1.0, 'recoil', 170, 20, 0, 'quick', { f: 1 }], [1.2, 'landCrouch', 420, 0, 0, 'out', { f: -1 }], [1.42, 'dashLow', 380], [1.52, 'cross', 60, 0, 0, 'quick'], [1.62, 'cross', 55], [1.74, 'jab', 40, 0, 0, 'quick'], [1.86, 'kneeUp', 20, 0, 0, 'quick'], [2.0, 'kneeUp', 15], [2.14, 'windupR', 20], [2.3, 'uppercut', -40, 60, 0, 'quick'], [2.5, 'uppercut', -60, 190], [2.78, 'landCrouch', -10, 0], [3.4, 'fightIdle', 0]] },
      PURPLE: { foe: 'CYAN', aura: 1.2, alpha: (t) => (t > 0.4 && t < 0.78 ? 0 : 1), keys: [[0, 'beckon', 260], [0.34, 'fightIdle', 250], [0.46, 'landCrouch', 250], [0.78, 'lowGuard', -180, 0, 0, 'cut'], [0.88, 'windUp', -170], [1.0, 'sideKick', -110, 0, 0, 'quick'], [1.16, 'sideKick', -110], [1.4, 'fightIdle', -200], [1.52, 'parry', -210, 0, 0, 'quick'], [1.64, 'parry', -220], [1.74, 'blockHigh', -230, 0, 0, 'quick'], [1.86, 'hurtBend', -260, 0, 0, 'quick'], [2.02, 'hurtBend', -285], [2.2, 'lowGuard', -280], [2.3, 'flung', -330, 120, 0, 'quick'], [2.56, 'tuck', -560, 330, -230], [2.86, 'landCrouch', -800, 0, -360], [3.4, 'taunt', -790]] },
    },
    cams: [[0, { x: -320, y: -380, z: 0.72 }, { x: -60, z: 0.8 }], [0.78, { x: -20, y: -390, z: 0.98 }, { x: 160, z: 0.9 }], [1.42, { x: -90, y: -380, z: 1.1 }, { x: -140, z: 1.18 }], [2.3, { x: -220, y: -520, z: 0.66 }, { x: -380, y: -400, z: 0.74 }]],
    hits: [[1.0, 2, 'PURPLE.aR', 0, 'PURPLE', { dx: 30 }], [1.52, 1, 'CYAN.hL', 0, 'CYAN', { dx: -20 }], [1.74, 1, 'CYAN.hR', 0, 'CYAN', { dx: -20 }], [1.86, 2, 'CYAN.kR', 0, 'CYAN', { dx: -20 }], [2.3, 3, 'CYAN.hR', 0, 'CYAN', { stop: 0.09 }]],
    sfx: [[0.2, 'zap', 0.8], [0.44, 'shadow', 0.8], [0.8, 'shadow', 0.6], [1.42, 'zap', 0.6], [2.3, 'zap', 1]],
    back: (D, t) => { P.portal(D, 250, 14, 190, X.env(t, 0.28, 0.95, 0.12, 0.2)); P.portal(D, -180, 14, 190, X.env(t, 0.66, 1.3, 0.1, 0.25)); },
    front: (D, t) => { if (t > 0.22 && t < 0.62) for (let i = 0; i < 3; i++) F.bolt(D, -900, -120 - 120 * i, Math.min(20, -900 + (t - 0.22) * 4600), -200 - 100 * i, 9, 'CYAN', { seed: i, n: 12, jit: 0.05 }); if (t > 2.3 && t < 2.62) { F.bolt(D, -60, -640, -140, -2400, 20, 'CYAN', { seed: 2 }); F.bolt(D, -60, -640, 60, -2400, 12, 'CYAN', { seed: 5 }); } },
  });

  // 9.8 - 13.0  BLUE vs GREEN: ice slide against poison
  X.scene({ id: 's1d', t0: 9.8, t1: 13.0,
    actors: {
      BLUE: { foe: 'GREEN', aura: 1.2, keys: [[0, 'dashLow', -1250], [0.55, 'slideKneel', -480, 0, 0, 'linear', { plant: false }], [0.95, 'slideKneel', -60, 0, 0, 'out', { plant: false }], [1.12, 'uppercut', 20, 30, 0, 'quick'], [1.32, 'uppercut', 30, 60], [1.55, 'landCrouch', 10, 0], [1.74, 'throwR', -30, 0, 0, 'quick'], [2.02, 'throwR', -40], [2.24, 'blockHigh', -90], [2.36, 'recoil', -170, 0, 0, 'quick'], [2.7, 'fightIdle', -240], [3.2, 'fightIdle', -235]] },
      GREEN: { foe: 'BLUE', aura: 1.2, keys: [[0, 'fightIdle', 420], [0.3, 'throwR', 400, 0, 0, 'quick'], [0.62, 'throwR', 400], [0.86, 'crouch', 360], [0.98, 'jumpTuck', 330, 60], [1.12, 'recoil', 300, 190, 0, 'quick'], [1.42, 'tuck', 420, 360, -300], [1.68, 'landCrouch', 560, 0, -360], [1.82, 'crouch', 560], [2.02, 'flyKick', 360, 300], [2.36, 'flyKick', 80, 120, null, 'in'], [2.5, 'landCrouch', 130, 0], [2.8, 'fightIdle', 170], [3.2, 'fightIdle', 170]] },
    },
    cams: [[0, { x: -420, y: -330, z: 0.66 }, { x: 60, z: 0.78 }], [1.12, { x: 200, y: -430, z: 0.82 }, { x: 250, z: 0.86 }], [1.74, { x: 170, y: -420, z: 0.64 }, { x: 60, z: 0.72 }], [2.36, { x: -40, y: -380, z: 0.95 }, { x: -60, z: 0.86 }]],
    hits: [[1.12, 2, 'BLUE.hR', 0, 'BLUE', { dx: 20 }], [2.36, 3, 'GREEN.aR', 0, 'GREEN', { dx: -20, noimpact: true }]],
    sfx: [[0, 'ice', 0.7], [0.3, 'poison', 0.8], [1.74, 'ice', 1], [2.02, 'whoosh', 0.7]],
    back: (D, t) => { if (!D.G) { const c = D.c, x = X.key(t, [[0, -1300], [0.55, -480, 'lin'], [0.95, -60, 'out'], [3, -60]]); c.fillStyle = 'rgba(160,230,255,0.8)'; c.beginPath(); c.ellipse((-1500 + x) / 2, 14, (x + 1500) / 2 + 40, 16, 0, 0, 7); c.fill(); c.strokeStyle = '#00507F'; c.lineWidth = 3; c.stroke(); } },
    front: (D, t) => { if (t > 0.3 && t < 0.95) { const u = pr(t, 0.3, 0.9); for (let i = 0; i < 3; i++) F.orb(D, lerp(300, -900, u) + i * 110, -420 - 60 * i + 60 * Math.sin(t * 9 + i), 44, 'GREEN'); } P.gas(D, -760, -200, 260, t - 0.85, 'GREEN', 1.2); P.iceWave(D, 130, 1, 7, t - 1.76, { h: 330, step: 120, fade: 0.75 }); },
  });

  // 13.0 - 16.2  WHITE vs VOID: clash in the sky
  {
    const zz = (s) => [[0, 'crouch', s * 760], [0.2, 'diveKick', s * 700, 160, 0, 'quick'], [0.48, 'cross', s * 170, 760, 0, 'linear'], [0.62, 'cross', s * 190, 770], [0.86, 'airGuard', -s * 620, 1040, 0, 'out'], [1.02, 'airGuard', -s * 640, 1060], [1.22, 'sideKick', -s * 190, 1120, 0, 'linear'], [1.36, 'sideKick', -s * 200, 1125], [1.62, 'airGuard', s * 640, 1180, 0, 'out'], [1.8, 'bigWind', s * 620, 1180]];
    X.scene({ id: 's1e', t0: 13.0, t1: 16.2,
      actors: {
        WHITE: { foe: 'VOID', aura: 1.5, keys: zz(-1).concat([[2.02, 'cross', -170, 1180, 0, 'linear'], [2.3, 'cross', -200, 1190], [2.62, 'tuck', -560, 700, -300], [2.86, 'landCrouch', -720, 0, -360, 'in'], [3.2, 'stance', -720]]) },
        VOID: { foe: 'WHITE', aura: 1.5, keys: zz(1).concat([[2.02, 'cross', 170, 1180, 0, 'linear'], [2.3, 'cross', 200, 1190], [2.62, 'tuck', 560, 700, -300], [2.86, 'landCrouch', 720, 0, -360, 'in'], [3.2, 'stance', 720]]) },
      },
      cams: [[0, { x: 0, y: -520, z: 0.52 }, { y: -1000, z: 0.62 }, 'sm'], [0.9, { x: 0, y: -1330, z: 0.6 }, { z: 0.7 }], [1.8, { x: 0, y: -1500, z: 0.66 }, { z: 0.8 }, 'in2'], [2.3, { x: 0, y: -900, z: 0.4 }, { y: -640, z: 0.46 }]],
      hits: [[0.48, 2, 0, -1200, 'WHITE', { air: 1 }], [1.22, 2, 0, -1420, 'VOID', { air: 1 }], [2.02, 4, 0, -1620, 'WHITE', { air: 1, stop: 0.14 }], [2.86, 2, -720, 0, 'WHITE', { nostop: 1 }], [2.86, 2, 720, 0, 'VOID', { nostop: 1 }]],
      sfx: [[0.15, 'jump', 0.8], [0.7, 'whoosh', 0.8], [1.4, 'whoosh', 0.8], [1.8, 'light', 0.8]],
      front: (D, t) => { if (t > 2.02 && t < 2.5) { const k = 1 - (t - 2.02) / 0.48; F.beam(D, 0, -1620, -1500, -1620 - 140, 130 * k, 'WHITE', { noTip: 1 }); F.beam(D, 0, -1620, 1500, -1620 + 140, 130 * k, 'VOID', { noTip: 1, seed: 4 }); } F.shock(D, 0, -1620, t - 2.1, 1300, 'VOID', { dur: 0.8 }); },
    });
  }

  // 16.2 - 18.1  YELLOW vs MAGENTA: gravity leap into stopped time
  X.scene({ id: 's1f', t0: 16.2, t1: 18.1,
    actors: {
      MAGENTA: { foe: 'YELLOW', aura: 1.3, idle: 0, keys: [[0, 'crouch', -640], [0.14, 'flyKick', -560, 150, 0, 'quick'], [0.42, 'flyKick', -60, 430, 0, 'linear'], [0.98, 'flyKick', -40, 425, 0, 'linear'], [1.06, 'flung', 60, 330, 0, 'quick'], [1.34, 'tuck', 420, 200, -260], [1.56, 'slideKneel', 640, 0, -360], [1.9, 'fightIdle', 660]] },
      YELLOW: { foe: 'MAGENTA', aura: 1.3, keys: [[0, 'fightIdle', 320], [0.3, 'raise', 320, 0, 0, 'quick'], [0.55, 'taunt', 300], [0.8, 'windUp', 90, 0, 0, 'sm', { f: -1 }], [0.98, 'windUp', 20, 0, 0, null, { f: -1 }], [1.06, 'uppercut', -10, 40, 0, 'quick', { f: -1 }], [1.24, 'uppercut', -30, 80, 0, null, { f: 1 }], [1.45, 'landCrouch', -40, 0], [1.9, 'fightIdle', -40]] },
    },
    cams: [[0, { x: -120, y: -470, z: 0.66 }, { x: 40, z: 0.8 }], [1.06, { x: 160, y: -460, z: 0.8 }, { x: 330, z: 0.72 }, 'out']],
    hits: [[1.06, 3, 'YELLOW.hR', 0, 'YELLOW', { noimpact: true }]],
    sfx: [[0.12, 'jump', 1], [0.4, 'timestop', 0.9], [0.98, 'timego', 0.7]],
    stage: (t) => ({ grey: 0.5 * X.env(t, 0.4, 1.0, 0.06, 0.06), motes: 26 }),
    back: (D, t) => P.timeField(D, -20, -640, 620, X.env(t, 0.36, 1.05, 0.12, 0.08), { ang: t < 1 ? 1.2 : t * 9 }),
  });

  // 18.1 - 20.0  all ten land in line, auras ignite
  {
    const actors = {}, order = ['WHITE', 'RED', 'MAGENTA', 'CYAN', 'BLUE', 'YELLOW', 'PURPLE', 'GREEN', 'ORANGE', 'VOID'], pose = ['charge', 'powerup', 'lowGuard', 'chargeUp', 'fightIdle', 'stance', 'lowGuard', 'charge', 'powerup', 'chargeUp'], hits = [];
    order.forEach((id, i) => { const x = -1440 + i * 320, a = 0.16 + 0.045 * Math.abs(i - 4.5) * 1.2, s = i < 5 ? -1 : 1; actors[id] = { f: i < 5 ? 1 : -1, lane: i % 2 ? 26 : -26, aura: (t) => 0.7 + 1.1 * X.env(t, 0.85, 9, 0.12), keys: [[0, 'tuck', x + s * 700, 900 + 40 * i, -300 * 1], [a + 0.2, 'landCrouch', x, 0, -360, 'in'], [a + 0.4, 'landCrouch', x], [0.85, pose[i], x, 0, -360, 'quick'], [2, pose[i], x]] }; hits.push([a + 0.2, 1, x, 0, id, { nostop: 1, shake: 0.7 }]); });
    hits.push([0.86, 3, 0, -200, 'YELLOW', { nostop: 1, noimpact: true, nofx: false }]);
    X.scene({ id: 's1g', t0: 18.1, t1: 20.0, actors, order, hits, cams: [[0, { x: 0, y: -430, z: 0.46 }, { z: 0.54 }, 'out'], [0.86, { x: 0, y: -400, z: 0.6 }, { y: -430, z: 0.52 }, 'out']], sfx: [[0, 'whoosh', 0.7], [0.86, 'aura', 1]], stage: { motes: 26 }, over: (D, t) => { if (t > 0.86) F.radial(D, 960, 560, 0.75 * (1 - pr(t, 0.86, 1.6)), '#000', 0.7); } });
  }
})();
