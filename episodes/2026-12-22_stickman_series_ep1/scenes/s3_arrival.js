/* 00:40 - 00:55  Something is wrong in the arena. The villain arrives. */
(function () {
  'use strict';
  const X = Series, F = X.fx, P = X.pw, { pr, lerp, clamp, noise1, h, hs, E, env, key } = X;
  const LINE = [['GREEN', -1720], ['WHITE', -1450], ['ORANGE', -1210], ['VOID', -960], ['BLUE', -720], ['RED', -450], ['YELLOW', -210], ['CYAN', 40], ['MAGENTA', 290], ['PURPLE', 540]];

  // 40.0 - 42.6  resting; then the wind dies, pebbles rise, everyone looks up
  {
    const p0 = ['shrug', 'relaxed', 'flex', 'relaxed', 'taunt', 'flex', 'relaxed', 'beckon', 'shrug', 'relaxed'], actors = {};
    LINE.forEach(([id, x], i) => { const d = 0.09 * h(i, 2); actors[id] = { f: i % 2 ? -1 : 1, lane: i % 2 ? 30 : -24, aura: (t) => 0.8 - 0.55 * pr(t, 1.0, 1.5) + 0.12 * noise1(t * 22, i) * pr(t, 1, 1.4), keys: [[0, p0[i], x], [0.5, i % 3 ? p0[i] : 'relaxed', x], [1.05 + d, p0[(i + 4) % 10], x], [1.22 + d, 'recoil', x - 10, 0, 0, 'quick', { f: 1 }], [1.6 + d, 'lookBack', x - 14, 0, 0, null, { f: 1 }], [2.6, i % 2 ? 'lowGuard' : 'fightIdle', x - 20, 0, 0, null, { f: 1 }]] }; });
    X.scene({ id: 's3a', t0: 40, t1: 42.6, actors, order: LINE.map((q) => q[0]), hits: [[1.12, 2, -400, 60, 'VBLACK', { nofx: 1, nostop: 1, shake: 1.3, mute: 1 }]], quakes: [[1.1, 2.6, 9]], sfx: [[1.1, 'quakelow', 1], [1.12, 'musicstop', 1]],
      cams: [[0, { x: -560, y: -420, z: 0.56 }, { z: 0.62 }], [1.12, { x: -560, y: -470, z: 0.66 }, { y: -560, z: 0.56 }]],
      stage: (t) => ({ motes: 26, wind: 1, red: 0.4 * pr(t, 1.1, 2.6), burn: 0 }),
      front: (D, t) => { if (!D.G && t > 1.2) for (let i = 0; i < 46; i++) { const x = -2100 + 3100 * h(i, 1), u = pr(t, 1.2 + 0.4 * h(i, 2), 3.4, 'in2'); F.rock(D.c, x, 40 + 60 * h(i, 3) - (260 + 520 * h(i, 4)) * u, 7 + 16 * h(i, 5), i, t * 2 + i, '#8e94a2', '#43303a'); } } });
  }

  // 42.6 - 45.2  the white sky cracks open, banners burn
  {
    const actors = {}; LINE.forEach(([id, x], i) => { actors[id] = { f: 1, lane: i % 2 ? 30 : -24, aura: 0.35, keys: [[0, 'fightIdle', x], [0.3 + 0.1 * h(i, 1), 'recoil', x - 40, 0, 0, 'quick'], [1.2, 'lowGuard', x - 60], [2.6, 'lowGuard', x - 70]] }; });
    X.scene({ id: 's3b', t0: 42.6, t1: 45.2, actors, hits: [[0.12, 3, 420, -1650, 'VILLAIN', { air: 1, nostop: 1, noimpact: true }], [0.95, 2, 420, -1500, 'VILLAIN', { air: 1, nostop: 1, size: 1.6 }], [1.7, 3, 420, -1500, 'VILLAIN', { air: 1, nostop: 1 }]], quakes: [[0, 2.6, 7]], sfx: [[0.1, 'skycrack', 1], [0.95, 'skycrack', 0.8], [1.7, 'skycrack', 1], [1.9, 'burn', 0.8]],
      cams: [[0, { x: 420, y: -1500, z: 0.62 }, { z: 0.54 }], [0.95, { x: 100, y: -1120, z: 0.42 }, { y: -1060, z: 0.39 }]],
      stage: (t) => ({ motes: 34, red: 0.4 + 0.2 * pr(t, 0, 2), burn: pr(t, 1.2, 2.5), dmg: 0.12 }),
      back: (D, t) => P.skyRift(D, 420, -1500, 900, 1700, key(t, [[0.1, 0], [0.22, 0.4, 'out'], [0.93, 0.44], [1.02, 0.74, 'out'], [1.68, 0.78], [1.8, 1, 'out']]), 0.05 * pr(t, 1.8, 2.6)) });
  }

  // 45.2 - 47.6  two colossal claws tear the rift open; eyes behind it
  {
    const actors = {}; LINE.forEach(([id, x], i) => { actors[id] = { f: 1, lane: i % 2 ? 30 : -24, aura: 0.35, keys: [[0, 'lowGuard', x - 70], [0.9, 'recoil', x - 110, 0, 0, 'quick'], [2.4, 'fightIdle', x - 130]] }; });
    const op = (t) => key(t, [[0.5, 0.05], [0.8, 0.2, 'out'], [1.1, 0.24], [1.5, 1, 'back']]);
    X.scene({ id: 's3c', t0: 45.2, t1: 47.6, actors, hits: [[0.42, 2, 180, -1500, 'VILLAIN', { air: 1, nostop: 1 }], [0.62, 2, 660, -1500, 'VILLAIN', { air: 1, nostop: 1 }], [1.14, 4, 420, -1500, 'VILLAIN', { air: 1, nostop: 1, noimpact: true }]], quakes: [[0, 2.4, 12]], sfx: [[0.4, 'claw', 1], [0.6, 'claw', 0.9], [1.1, 'rip', 1], [1.75, 'eyes', 1], [1.8, 'monster', 1]],
      cams: [[0, { x: 420, y: -1480, z: 0.7 }, { z: 0.62 }], [1.1, { x: 250, y: -1060, z: 0.4 }, { x: 330, y: -1180, z: 0.46 }]],
      stage: (t) => ({ motes: 40, red: 0.6, burn: 1, dmg: 0.12 }),
      back: (D, t) => { P.skyRift(D, 420, -1500, 900, 1700, 1, op(t)); if (t > 1.72) P.bigEyes(D, 420, -1690, 165, E.back(pr(t, 1.72, 1.86)), 0.6 * Math.sin((t - 1.9) * 3)); },
      front: (D, t) => { const o = op(t) * 450 * 0.95; if (t > 0.3) { P.titanHand(D, 420 - o - 620 * (1 - E.out(pr(t, 0.3, 0.42))), -1500 - 60, 150, 0.06, 0.25, 0.001 + 0, {}); for (const s of [-1, 1]) { const k = pr(t, s < 0 ? 0.3 : 0.5, s < 0 ? 0.42 : 0.62, 'out'); if (k > 0) { D.c.save(); D.c.translate(420 + s * (o + 10), -1480 + s * 60); D.c.scale(-s, 1); const f = (g) => { X.claw(D.c, 60 - 200 * (1 - k), 0, Math.PI, 250 * k, 0.45, g, 1); }; if (D.G) { D.c.fillStyle = 'rgba(224,16,46,0.8)'; f(40); } else { D.c.fillStyle = '#E0102E'; f(14); D.c.fillStyle = '#060002'; f(0); } D.c.restore(); } } } } });
  }

  // 47.6 - 50.2  he falls like a black star: impact, all ten are thrown back
  {
    const actors = { VILLAIN: { f: -1, show: [0.12, 0.72], aura: 2, keys: [[0, 'diveKick', 560, 1700], [0.68, 'diveKick', 650, 0, 0, 'in']] } }, T = 0.66;
    LINE.forEach(([id, x], i) => { const d = T + 0.02 + (650 - x) / 9000, x1 = x - 130; actors[id] = { foe: 650, lane: i % 2 ? 30 : -24, aura: 0.5, keys: [[0, 'recoil', x1], [d - 0.02, 'blockHigh', x1 - 10], [d + 0.06, 'flung', x1 - 120, 90 + 130 * h(i, 3), 0, 'quick'], [d + 0.36, 'tuck', x1 - 520, 200 + 160 * h(i, 4), -270 - 0], [d + 0.62, i % 2 ? 'slideKneel' : 'landCrouch', x1 - 780, 0, -360], [d + 1.0, i % 2 ? 'slideKneel' : 'landCrouch', x1 - 860, 0, -360, 'out', { plant: false }], [2.6, 'fightIdle', x1 - 860]] }; });
    X.scene({ id: 's3d', t0: 47.6, t1: 50.2, actors, order: LINE.map((q) => q[0]).concat('VILLAIN'), hits: [[T, 4, 650, -40, 'VILLAIN', { stop: 0.1 }]], sfx: [[0, 'fall', 1], [T, 'meteor', 1]], quakes: [[0, 0.6, 8], [T + 0.3, 1.8, 12]],
      cams: [[0, { x: 560, y: -900, z: 0.46 }, { y: -500, z: 0.52 }, 'in2'], [T - 0.02, { x: -150, y: -480, z: 0.46 }, { x: -450, y: -430, z: 0.42 }, 'out'], [1.55, { x: -1300, y: -330, z: 0.62 }, { x: -1240, z: 0.68 }]],
      stage: (t) => ({ motes: 46, red: 0.6 - 0.35 * pr(t, T, 2.6), burn: 1, dmg: t < T ? 0.12 : 0.62, craters: t > T ? [[650, 420, E.out(pr(t, T, T + 0.2)), 1]] : [] }),
      back: (D, t) => { P.skyRift(D, 420, -1500, 900, 1700, 1 - pr(t, 0.8, 1.6), 1 - pr(t, 0.3, 1.2)); if (t > T) { for (let i = 0; i < 9; i++) F.debris(D, 650 + (i - 4) * 60, 0, t - T - i * 0.012, 5, 1900 + 240 * i, i + 3, { size: 1.7, fill: '#2a1016', edge: '#E0102E' }); F.smoke(D, 650, -160, t - T - 0.1, 30, 760, 5, [34, 14, 22], 2.4); } },
      front: (D, t) => { if (t < T) { const u = pr(t, 0, T, 'in'), x = lerp(560, 650, u), y = lerp(-2100, -200, u); for (let i = 0; i < 5; i++) F.flame(D, x + hs(i) * 90, y + 60, 900 + 500 * h(i, 2), 190, i % 2 ? 'VBLACK' : 'VILLAIN', i); F.orb(D, x, y, 150, 'VILLAIN'); } F.shock(D, 650, 0, t - T - 0.05, 2600, 'VILLAIN', { dur: 1.0, flat: 0.14 }); if (t > T && t < T + 0.7) P.pillar(D, 650, 520 * (1 - pr(t, T, T + 0.7)), 1, 'VILLAIN'); } });
  }

  // 50.2 - 53.2  out of the smoke: footsteps, eyes, tendrils, the eclipse behind him
  X.scene({ id: 's3e', t0: 50.2, t1: 53.2,
    actors: { VILLAIN: { f: -1, aura: (t) => 0.5 + 1.2 * pr(t, 1.7, 2.1), eye: (t) => (t < 0.7 ? 0 : 1 + 0.6 * env(t, 0.7, 1.0, 0.04, 0.25)), halo: (t) => E.out(pr(t, 2.0, 2.35)), keys: [[0, 'vIdle', 760], [0.5, 'vIdle', 760], [1.75, 'vLoom', 330, 0, 0, 'linear', { gait: 'walk' }], [2.0, 'vLoom', 300], [2.12, 'vSig', 300, 0, 0, 'quick'], [3, 'vSig', 296]] } },
    cams: [[0, { x: 520, y: -560, z: 0.78 }, { x: 420, y: -600, z: 0.92 }], [1.98, { x: 300, y: -620, z: 0.72 }, { y: -590, z: 0.62 }, 'out']],
    hits: [[0.98, 1, 560, 0, 'VILLAIN', { nostop: 1, shake: 2, mute: 1 }], [1.56, 1, 400, 0, 'VILLAIN', { nostop: 1, shake: 2, mute: 1 }], [2.1, 4, 300, -640, 'VILLAIN', { nostop: 1, air: 1 }]],
    sfx: [[0.7, 'eyes', 1], [0.98, 'step', 1], [1.56, 'step', 1], [2.08, 'eclipse', 1]], quakes: [[2.1, 3, 5]],
    stage: (t) => EP.wreck({ red: 0.2 + 0.25 * pr(t, 2, 2.3) }),
    back: (D, t) => { for (let i = 0; i < 4; i++) F.smoke(D, 760 - 180 * i, -240, t * 0.5 + 0.15 + i * 0.1, 18, 560, i, [30, 10, 18], 2.0); },
    front: (D, t) => { for (let i = 0; i < 3; i++) F.smoke(D, 260 + 380 * i, 20, t * 0.62 + 0.1 + i * 0.12, 10, 330, i + 9, [52, 32, 40], 1.5); if (!D.G) for (const [a, x] of [[0.98, 560], [1.56, 400]]) if (t > a) F.crack(D.c, x, 16, 330, Math.floor(x), pr(t, a, a + 0.15, 'out'), 9, '#E0102E'); } });

  // 53.2 - 55.0  close on the eyes, then the stand-off
  X.scene({ id: 's3f', t0: 53.2, t1: 54.0, actors: { VILLAIN: { f: -1, aura: 1.6, halo: 1, eye: (t) => 0.55 + 1.0 * pr(t, 0.12, 0.3), keys: [[0, 'vLoom', 300], [1, 'vLoom', 292]] } }, cams: [[0, { x: 180, y: -880, z: 2.1 }, { z: 2.6 }]], sfx: [[0.12, 'eyes', 0.9]], stage: EP.wreck({ red: 0.45 }), over: (D, t) => F.radial(D, 960, 560, 0.55, '#000', 0.6) });
  {
    const actors = { VILLAIN: { f: -1, aura: 1.3, halo: (t) => 1 - pr(t, 0.7, 1.0), keys: [[0, 'vIdle', 420], [0.35, 'vIdle', 420], [0.5, 'vSig', 420, 0, 0, 'quick'], [0.66, 'vCatch', 420, 0, 0, 'quick'], [0.8, 'vSig', 420, 0, 0, 'quick'], [1.1, 'vBack', 420]] } };
    ['GREEN', 'WHITE', 'VOID', 'ORANGE', 'PURPLE', 'MAGENTA', 'CYAN', 'YELLOW', 'BLUE', 'RED'].forEach((id, i) => { actors[id] = { foe: 'VILLAIN', lane: i % 2 ? 32 : -26, aura: (t) => 0.5 + 0.8 * pr(t, 0.05 + i * 0.03, 0.2 + i * 0.03), keys: [[0, 'landCrouch', -2230 + i * 185], [0.12 + i * 0.03, ['guard', 'stance', 'lowGuard', 'fightIdle'][i % 4], -2230 + i * 185, 0, 0, 'quick'], [1, ['guard', 'stance', 'lowGuard', 'fightIdle'][i % 4], -2215 + i * 185]] }; });
    X.scene({ id: 's3g', t0: 54.0, t1: 55.0, actors, cams: [[0, { x: -640, y: -470, z: 0.5 }, { x: -560, z: 0.53 }]], sfx: [[0.05, 'aura', 0.9], [0.5, 'whoosh', 0.5]], stage: EP.wreck() });
  }
})();
