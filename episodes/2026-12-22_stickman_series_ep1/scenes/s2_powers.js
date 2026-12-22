/* 00:20 - 00:40  Power showcase: ten heroes, exactly 2 seconds each. */
(function () {
  'use strict';
  const X = Series, F = X.fx, P = X.pw, { pr, lerp, clamp, noise1, h, hs, E } = X;
  const show = (i, id, o) => { const n = i + 1; const sc = Object.assign({ id: 's2_' + id, t0: 20 + i * 2, t1: 22 + i * 2, stage: { motes: 26 } }, o); const ov = o.over; sc.over = (D, t) => { if (ov) ov(D, t); F.nameCard(D, id, n, EP.names[id], t, 0.12, 1.96, i % 2 === 1); }; X.scene(sc); };

  // 1 RED: forms a blood scythe and cuts three dummies in one spin
  show(0, 'RED', {
    actors: { RED: { f: 1, aura: (t) => 1.2 + 0.6 * X.env(t, 0.1, 0.8), keys: [[0, 'chargeUp', -760], [0.34, 'bigWind', -760, 0, 0, 'sm'], [0.56, 'bigWind', -700], [0.72, 'lunge', -120, 0, 0, 'quick'], [0.86, 'lunge', 420, 0, 0, 'linear', { plant: false }], [1.1, 'slideKneel', 680, 0, 0, 'out', { plant: false }], [2, 'slideKneel', 740, 0, 0, 'out', { plant: false }]] } },
    cams: [[0, { x: -640, y: -390, z: 0.86 }, { x: -600, z: 0.98 }], [0.6, { x: 180, y: -400, z: 0.6 }, { x: 330, z: 0.7 }, 'out']],
    hits: [[0.74, 2, -40, -330, 'RED', {}], [0.8, 2, 240, -330, 'RED', { nostop: 1 }], [0.86, 3, 520, -330, 'RED', { noimpact: true }]], sfx: [[0.05, 'blood', 0.9], [0.7, 'slash', 1], [0.8, 'slash', 0.8]],
    back: (D, t) => { [-40, 240, 520].forEach((x, i) => P.dummy(D, x, { cut: t > 0.76 + i * 0.06 ? t - 0.76 - i * 0.06 : -1, dir: 1 })); },
    front: (D, t, sc) => { const J = D.sc.J('RED', t), k = X.env(t, 0.12, 1.75, 0.16, 0.2), a = X.key(t, [[0, -2.2], [0.56, -2.7], [0.72, -0.3, 'in2'], [0.9, 0.9, 'out'], [2, 1.0]]); P.bloodScythe(D, J.hR[0], J.hR[1], a, 400, k, 1); F.crescent(D, 210, -360, 470, 3.5, 6.6, 150, 'RED', pr(t, 0.7, 1.15), { ry: 0.45 }); for (let i = 0; i < 3; i++) P.bloodRain(D, -40 + i * 280, -330, t - 0.76 - i * 0.06, 12); },
  });

  // 2 BLUE: stomps, a wave of ice spikes freezes the field
  show(1, 'BLUE', {
    actors: { BLUE: { f: 1, aura: 1.5, keys: [[0, 'raise', -820], [0.4, 'raise', -820], [0.54, 'palmSlam', -780, 0, 0, 'quick'], [1.2, 'palmSlam', -780], [1.6, 'oneKnee', -780], [2, 'oneKnee', -780]] } },
    cams: [[0, { x: -700, y: -400, z: 0.9 }, { z: 1.0 }], [0.5, { x: -150, y: -430, z: 0.55 }, { x: 220, z: 0.6 }, 'out']],
    hits: [[0.55, 3, -640, -10, 'BLUE', { noimpact: true }]], sfx: [[0.1, 'ice', 0.6], [0.56, 'icebig', 1], [1.3, 'shatter', 0.7]],
    back: (D, t) => { for (const x of [300, 640, 980]) if (t < 0.62 + (x + 560) / 4500) P.dummy(D, x); },
    front: (D, t) => { P.iceWave(D, -560, 1, 13, t - 0.56, { h: 620, w: 140, step: 150, gap: 0.03 }); if (!D.G) for (let i = 0; i < 26; i++) { const u = (t * 0.8 + h(i, 1)) % 1; D.c.fillStyle = 'rgba(120,205,240,0.8)'; D.c.beginPath(); D.c.arc(-700 + 1900 * h(i, 2), -1000 + 1000 * u, 5 + 6 * h(i, 3), 0, 7); if (t > 0.6) D.c.fill(); } },
  });

  // 3 YELLOW: stops a storm of arrows in the air, turns them round and lets time go
  {
    const ar = Array.from({ length: 16 }, (_, i) => ({ x: -260 - 60 * h(i, 1) + (i % 4) * 210, y: -170 - 560 * h(i, 2), d: 0.04 * h(i, 4) }));
    show(2, 'YELLOW', {
      actors: { YELLOW: { f: 1, aura: 1.4, keys: [[0, 'fightIdle', -720], [0.26, 'throwR', -700, 0, 0, 'quick'], [0.7, 'throwR', -700], [0.95, 'taunt', -700], [1.24, 'taunt', -700], [1.32, 'raise', -700, 0, 0, 'quick'], [2, 'raise', -700]] } },
      cams: [[0, { x: -250, y: -430, z: 0.62 }, { x: -200, z: 0.66 }], [0.42, { x: -430, y: -440, z: 0.86 }, { x: -300, z: 0.8 }], [1.25, { x: 40, y: -430, z: 0.6 }, { x: 200, z: 0.64 }, 'out']],
      hits: [[1.44, 2, 900, -330, 'YELLOW', { nostop: 1 }], [1.52, 2, 1100, -330, 'YELLOW', { nostop: 1 }]], sfx: [[0, 'whoosh', 0.7], [0.28, 'timestop', 1], [0.8, 'tick', 0.8], [1.26, 'timego', 1]],
      stage: (t) => ({ motes: 26, grey: 0.55 * X.env(t, 0.28, 1.26, 0.05, 0.06) }),
      back: (D, t) => { P.timeField(D, -180, -430, 640, X.env(t, 0.27, 1.3, 0.12, 0.08), { ang: t < 0.7 ? -1.57 : -1.57 - (t - 0.7) * 6 }); for (const x of [900, 1100]) P.dummy(D, x, { cut: t > 1.46 ? t - 1.46 : -1, dir: 1 }); },
      front: (D, t) => ar.forEach((a, i) => { const f = 0.3 + a.d, x = t < f ? a.x + (f - t) * 4200 : t < 1.27 ? a.x - 4 * (t - f) : a.x + (t - 1.27) * 5200, ang = Math.PI + Math.PI * E.sm(pr(t, 0.72, 1.12)); if (x < 1400 || t < f) P.arrow(D, x, a.y, ang); }),
    });
  }

  // 4 PURPLE: splits into shadow clones, thorns erupt
  show(3, 'PURPLE', {
    actors: Object.assign({ PURPLE: { f: 1, aura: 1.4, alpha: (t) => (t > 0.42 && t < 0.98 ? 0 : 1), keys: [[0, 'charge', -560], [0.36, 'landCrouch', -560], [0.98, 'landCrouch', 860, 0, 0, 'cut', { f: -1 }], [1.12, 'raise', 860, 0, 0, 'quick', { f: -1 }], [2, 'raise', 860, 0, null, null, { f: -1 }]] } },
      Object.fromEntries([0, 1, 2, 3].map((i) => ['C' + i, { as: 'PURPLE', f: i % 2 ? -1 : 1, seed: i + 3, aura: 0.8, alpha: (t) => 0.72 * X.env(t, 0.42 + i * 0.05, 1.05, 0.06, 0.12), keys: [[0, 'lowGuard', [-420, 760, -300, 900][i]], [0.44 + i * 0.06, 'lowGuard', [-420, 760, -300, 900][i]], [0.6 + i * 0.09, ['sideKick', 'cross', 'flyKick', 'uppercut'][i], [40, 330, 20, 420][i], [0, 0, 220, 40][i], 0, 'quick'], [0.78 + i * 0.09, ['sideKick', 'cross', 'flyKick', 'uppercut'][i], [110, 260, 330, 300][i], [0, 0, 180, 90][i]], [1.2, 'lowGuard', [300, 60, 480, 100][i]]] }]))),
    cams: [[0, { x: -480, y: -390, z: 0.9 }, { z: 0.96 }], [0.42, { x: 180, y: -400, z: 0.76 }, { z: 0.84 }], [1.0, { x: 420, y: -430, z: 0.62 }, { x: 330, z: 0.68 }, 'out']],
    hits: [[0.6, 1, 170, -330, 'PURPLE', { nostop: 1 }], [0.69, 1, 170, -420, 'PURPLE', { nostop: 1 }], [0.78, 1, 180, -470, 'PURPLE', { nostop: 1 }], [0.87, 2, 180, -400, 'PURPLE', { nostop: 1 }], [1.14, 3, 180, -200, 'PURPLE', { noimpact: true, nostop: 1 }]], sfx: [[0.3, 'shadow', 1], [1.1, 'thorn', 1]],
    back: (D, t) => { P.portal(D, -560, 14, 230, X.env(t, 0.2, 0.9)); P.portal(D, 860, 14, 230, X.env(t, 0.86, 1.6)); if (t < 1.16) P.dummy(D, 190, { hit: t > 0.6 ? (t - 0.6) % 0.09 : -1 }); },
    front: (D, t) => { P.thorns(D, 560, -1, 8, t - 1.1, { h: 620, step: 125, gap: 0.03 }); },
  });

  // 5 CYAN: becomes lightning, zigzags through the field, then calls down the sky
  {
    const pts = [[-900, -250], [-420, -640], [-60, -180], [330, -700], [660, -220], [980, -560]];
    show(4, 'CYAN', {
      actors: { CYAN: { f: 1, aura: 1.6, alpha: (t) => (t > 0.4 && t < 0.74 ? 0 : 1), keys: [[0, 'chargeUp', -900], [0.36, 'dashLow', -900], [0.74, 'landCrouch', 960, 0, 0, 'cut', { f: -1 }], [0.98, 'landCrouch', 960, 0, null, null, { f: -1 }], [1.1, 'raise', 960, 0, 0, 'quick', { f: -1 }], [2, 'raise', 960, 0, null, null, { f: -1 }]] } },
      cams: [[0, { x: -760, y: -400, z: 0.86 }, { z: 0.96 }], [0.36, { x: 40, y: -430, z: 0.58 }, { x: 80, z: 0.6 }], [1.02, { x: 420, y: -560, z: 0.52 }, { z: 0.57 }]],
      hits: [[0.5, 1, -60, -200, 'CYAN', { nostop: 1 }], [0.6, 1, 330, -400, 'CYAN', { nostop: 1 }], [1.16, 4, 190, -260, 'CYAN', { stop: 0.06 }]], sfx: [[0.1, 'zap', 0.7], [0.4, 'zap', 1], [1.12, 'thunder', 1]],
      back: (D, t) => { for (const x of [-60, 190, 440]) if (t < 1.18) P.dummy(D, x, { hit: t > 0.5 ? t - 0.5 : -1 }); },
      front: (D, t) => { const n = Math.floor(pr(t, 0.4, 0.72) * 5 + 0.999); if (t > 0.4 && t < 1.0) for (let i = 0; i < n; i++) F.bolt(D, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 18 * (1 - pr(t, 0.74, 1.0)) + 2, 'CYAN', { seed: i, n: 8, jit: 0.09 }); if (t > 1.14 && t < 1.7) { const k = 1 - pr(t, 1.2, 1.7); for (const [x, w] of [[190, 44], [-120, 24], [500, 24]]) F.bolt(D, x + 90, -2400, x, 10, w * k + 3, 'CYAN', { seed: x, n: 13, jit: 0.05 }); } if (t > 1.2 && !D.G) F.crack(D.c, 190, 14, 520, 4, pr(t, 1.16, 1.4), 9, '#00637A'); },
    });
  }

  // 6 GREEN: a giant poison serpent swallows the targets
  {
    const path = (u) => [lerp(-900, 1150, u), -120 - 760 * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (0.6 + 0.4 * Math.sin(u * 7)) + 60];
    show(5, 'GREEN', {
      actors: { GREEN: { f: 1, aura: 1.5, keys: [[0, 'charge', -900], [0.3, 'raise', -900], [0.44, 'throwR', -870, 0, 0, 'quick'], [2, 'throwR', -870]] } },
      cams: [[0, { x: -780, y: -400, z: 0.84 }, { z: 0.92 }], [0.42, { x: -60, y: -520, z: 0.52 }, { x: 260, z: 0.58 }, 'sm']],
      hits: [[1.06, 3, 720, -200, 'GREEN', { noimpact: true, nostop: 1 }]], sfx: [[0.1, 'poison', 0.8], [0.42, 'serpent', 1], [1.06, 'poison', 1]],
      back: (D, t) => { for (const x of [560, 820]) P.dummy(D, x, { melt: pr(t, 1.06, 1.5) }); },
      front: (D, t) => { const k = pr(t, 0.4, 1.14); if (k > 0) { D.c.globalAlpha = 1 - pr(t, 1.4, 1.75); P.serpent(D, path, Math.max(0, k - 0.72), k, 62, 'GREEN', { jaw: 0.35 + 0.35 * Math.sin(Math.min(1, k * 1.05) * Math.PI * 2.5) }); D.c.globalAlpha = 1; } P.gas(D, 740, -230, 520, t - 1.04, 'GREEN', 1.5); },
    });
  }

  // 7 WHITE: rises, spears of light rain down, then a pillar from heaven
  show(6, 'WHITE', {
    actors: { WHITE: { f: 1, aura: 1.7, noShadow: false, keys: [[0, 'charge', -720, 40], [0.4, 'raise', -720, 330, 0, 'sm'], [2, 'raise', -720, 390]] } },
    cams: [[0, { x: -640, y: -520, z: 0.8 }, { y: -620, z: 0.84 }], [0.5, { x: -40, y: -560, z: 0.52 }, { x: 120, z: 0.58 }]],
    hits: [0, 1, 2, 3, 4].map((i) => [0.66 + i * 0.07, 1, -60 + i * 190, -20, 'WHITE', { nostop: 1 }]).concat([[1.16, 4, 330, -60, 'WHITE', { stop: 0.05 }]]), sfx: [[0, 'light', 1], [0.55, 'spears', 0.9], [1.12, 'pillar', 1]],
    back: (D, t) => { for (const x of [90, 330, 570]) if (t < 1.18) P.dummy(D, x); },
    front: (D, t) => { for (let i = 0; i < 9; i++) { const a = 0.42 + i * 0.035, tx = -160 + i * 120, u = pr(t, a + 0.12, a + 0.24, 'in2'), sx = -900 + i * 90, sy = -1050 - 60 * (i % 3); if (t > a && t < 1.3) P.spear(D, lerp(sx, tx, u), lerp(sy, -120, u), Math.atan2(-120 - sy, tx - sx), 420, E.back(pr(t, a, a + 0.1))); } P.pillar(D, 330, 420, X.env(t, 1.14, 1.92, 0.07, 0.25)); },
  });

  // 8 VOID: opens a black hole that eats everything
  show(7, 'VOID', {
    actors: { VOID: { f: 1, aura: 1.5, keys: [[0, 'powerup', -820], [0.3, 'throwR', -800, 0, 0, 'quick'], [1.3, 'throwR', -800], [1.42, 'cross', -780, 0, 0, 'quick'], [2, 'cross', -780]] } },
    cams: [[0, { x: -640, y: -420, z: 0.8 }, { x: -520, z: 0.84 }], [0.4, { x: -30, y: -480, z: 0.56 }, { x: 60, z: 0.66 }, 'in2'], [1.42, { x: 100, y: -480, z: 0.6 }, { z: 0.54 }, 'out']],
    hits: [[1.44, 4, 330, -520, 'VOID', { air: 1, stop: 0.08 }]], sfx: [[0.25, 'void', 1], [1.42, 'implode', 1]], quakes: [[0.5, 1.4, 7]],
    back: (D, t) => { for (let i = 0; i < 3; i++) { const u = pr(t, 0.55 + i * 0.12, 1.15 + i * 0.1, 'in2'); if (u >= 1) continue; D.c.save(); const x = 130 + i * 260; D.c.translate(lerp(0, 330 - x, u), lerp(0, -300, u)); D.c.translate(x, -220); D.c.rotate(u * 5 * (i - 1 || 1)); D.c.scale(1 - 0.85 * u, 1 - 0.85 * u); D.c.translate(-x, 220); P.dummy(D, x); D.c.restore(); } },
    front: (D, t) => { const k = t < 1.42 ? E.back(pr(t, 0.32, 0.6)) * (1 + 0.25 * pr(t, 0.6, 1.4)) : 0; P.blackHole(D, 330, -520, 190, k * (1 - pr(t, 1.34, 1.42) * 0.95)); if (!D.G && t > 0.6 && t < 1.42) for (let i = 0; i < 20; i++) { const u = (t * 1.5 + h(i, 1)) % 1, a = h(i, 2) * 6.28 + u * 2, d = 900 * (1 - u); F.rock(D.c, 330 + Math.cos(a) * d, -520 + Math.sin(a) * d * 0.6, 26 * (1 - u) + 3, i, t * 6 + i, '#9aa0ad', '#4B0082'); } F.shock(D, 330, -520, t - 1.48, 1100, 'VOID', { dur: 0.5 }); },
  });

  // 9 ORANGE: fire dragon
  {
    const path = (u) => { const a = -0.4 + u * 7.2, r = lerp(130, 760, Math.min(1, u * 1.35)); return u < 0.7 ? [-620 + Math.cos(a) * r * 0.75, -470 + Math.sin(a) * r * 0.55] : (() => { const v = (u - 0.7) / 0.3, a0 = -0.4 + 0.7 * 7.2, x0 = -620 + Math.cos(a0) * 760 * 0.945 * 0.75, y0 = -470 + Math.sin(a0) * 760 * 0.945 * 0.55; return [lerp(x0, 620, v), lerp(y0, -190, v) - 420 * Math.sin(Math.PI * v)]; })(); };
    show(8, 'ORANGE', {
      actors: { ORANGE: { f: 1, aura: 1.8, keys: [[0, 'chargeUp', -760], [0.3, 'roar', -760, 0, 0, 'quick'], [0.72, 'bigWind', -760], [0.86, 'cross', -700, 0, 0, 'quick'], [2, 'cross', -700]] } },
      cams: [[0, { x: -640, y: -440, z: 0.72 }, { z: 0.66 }], [0.8, { x: -60, y: -480, z: 0.52 }, { x: 260, z: 0.58 }]],
      hits: [[1.26, 4, 640, -160, 'ORANGE', { stop: 0.05 }]], sfx: [[0.05, 'fire', 0.9], [0.5, 'dragon', 1], [1.26, 'explode', 1]],
      back: (D, t) => { for (const x of [470, 660, 850]) if (t < 1.28) P.dummy(D, x); },
      front: (D, t) => { const k = t < 0.8 ? 0.7 * pr(t, 0.16, 0.8) : lerp(0.7, 1, pr(t, 0.8, 1.26, 'in2')); if (t > 0.16 && t < 1.32) P.serpent(D, path, Math.max(0, k - 0.5), k, 58, 'ORANGE', { fire: true, jaw: 0.6 }); F.explode(D, 640, -260, t - 1.26, 560, 'ORANGE', 4, { dur: 0.75, smoke: [90, 84, 88] }); if (t > 1.3) F.fireWall(D, 640, 24, 900, 420 * (1 - pr(t, 1.5, 2) * 0.4), 'ORANGE', 11, 3); },
    });
  }

  // 10 MAGENTA: lifts the arena floor and drops it
  show(9, 'MAGENTA', {
    actors: { MAGENTA: { f: 1, aura: 1.7, keys: [[0, 'charge', -820], [0.24, 'raise', -820, 60, 0, 'sm'], [0.96, 'raise', -820, 130], [1.1, 'palmSlam', -800, 0, 0, 'quick'], [2, 'palmSlam', -800]] } },
    cams: [[0, { x: -520, y: -460, z: 0.66 }, { x: -260, y: -560, z: 0.58 }], [1.04, { x: 0, y: -440, z: 0.54 }, { x: 60, z: 0.58 }, 'out']],
    hits: [[1.18, 4, 330, -40, 'MAGENTA', { stop: 0.06 }]], sfx: [[0.1, 'gravity', 1], [1.14, 'quake', 1]], quakes: [[0.1, 1.1, 8]],
    stage: (t) => ({ motes: 26, craters: t > 0.2 ? [[330, 330, pr(t, 0.2, 0.5)]] : [] }),
    back: (D, t) => { P.gravity(D, 330, 430, X.env(t, 0.12, 1.12), -1); },
    front: (D, t) => { const y = X.key(t, [[0.16, 60], [0.9, -960, 'out'], [1.04, -990], [1.18, -150, 'in2']]); if (t > 0.16 && t < 1.2) { P.chunk(D, 330, y, 300, 6, 0.2 + t * 0.3); for (let i = 0; i < 6; i++) if (!D.G) { D.c.save(); D.c.translate(330 + hs(i, 1) * 420, y * (0.5 + 0.4 * h(i, 2)) - 60); D.c.rotate(t * 2 + i); D.c.scale(0.55, 0.55); P.dummy(D, 0); D.c.restore(); } } P.gravity(D, 330, 520, X.env(t, 1.06, 1.6, 0.04, 0.4), 1); F.debris(D, 330, -120, t - 1.18, 24, 1900, 5, { fill: '#4c4358', edge: '#FF00FF', size: 1.5 }); },
  });
})();
