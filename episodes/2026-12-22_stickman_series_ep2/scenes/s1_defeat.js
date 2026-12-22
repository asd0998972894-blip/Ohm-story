/* 00:00 - 00:35  After the defeat. He walks past all of them and leaves. Silence. One pair of eyes comes back on. */
(function () {
  'use strict';
  const X = Series, EP = window.EP, F = X.fx, P = X.pw, U = X.wu, { pr, lerp, clamp, noise1, h, hs, E, env, key, TAU } = X, TEN = EP.TEN, VX = EP.VX;
  const RY = (t) => -660 + 16 * Math.sin(t * 1.5), RED0 = { red: 0.55, motes: 44, wind: 0.45 };
  const st = (o) => EP.wreck(Object.assign({}, RED0, o));
  const rock = (D, y) => { const c = D.c; c.save(); c.beginPath(); c.rect(VX - 900, -3000, 1800, 3012); c.clip(); rock0(D, y); c.restore(); };
  const rock0 = (D, y) => { const c = D.c, p = [[-420, 0], [-300, -34], [-90, -26], [120, -40], [330, -20], [430, 14], [250, 170], [90, 330], [-40, 400], [-170, 250], [-330, 130]].map((q) => [VX + q[0], y + 26 + q[1]]); if (D.G) { c.lineWidth = 60; c.strokeStyle = 'rgba(224,16,46,0.6)'; F.poly(c, p); c.stroke(); return; } F.poly(c, p); F.cel(c, '#1a1016', '#E0102E', 9); c.fillStyle = '#34202a'; F.poly(c, [p[0], p[1], p[2], p[3], p[4], p[5], [VX + 300, y + 62], [VX - 300, y + 70]]); c.fill(); F.crack(c, VX, y + 110, 220, 6, 1, 8, '#E0102E'); };
  const sky = (D, t, k = 1) => { X.eclipse(D, VX, -1290 + 12 * Math.sin(t * 1.2), 520 + 14 * Math.sin(t * 2.4), k, {}); if (!D.G) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.24, d = 900 + 240 * h(i, 2); F.rock(D.c, VX + Math.cos(a) * d, -1150 + Math.sin(a) * d * 0.5 + (1 - k) * 1300, 18 + 40 * h(i, 4), i, t * 0.5 + i, '#1a1016', '#E0102E'); } };
  // ash in slow motion
  const ash = (D, t, n, x0, x1, a = 1) => { if (D.G) return; for (let i = 0; i < n; i++) { const s = 5 + 10 * h(i, 4); D.c.save(); D.c.globalAlpha = a; D.c.translate(lerp(x0, x1, h(i, 1)) + 60 * Math.sin(t * 0.5 + i), -1700 + ((h(i, 2) * 1800 + t * (46 + 46 * h(i, 3))) % 1800)); D.c.rotate(t * 0.6 + i); D.c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))); D.c.fillStyle = i % 4 ? 'rgba(70,72,84,0.72)' : 'rgba(224,16,46,0.78)'; D.c.fillRect(-s, -s / 2, s * 2, s); D.c.restore(); } };
  const smoke = (D, t, xs, col = '#5a4650', a = 0.5) => { if (D.G) return; for (const x of xs) for (let k = 0; k < 17; k++) { const u = (t * 0.06 + k / 17 + h(x, 3)) % 1; U.soft(D.c, x + 26 * Math.sin(u * 9 + x - t * 0.5) + 240 * u * u, -10 - 980 * u, 46 + 190 * u, 80 + 170 * u, col, a * 0.5 * Math.min(1, u * 9) * Math.pow(1 - u, 0.9)); } };
  // every step of his leaves a burning crack
  const burnt = (D, t, L) => { if (D.G) { for (const [a, x] of L) { const k = pr(t, a, a + 0.12); if (k > 0) { D.c.fillStyle = `rgba(224,16,46,${0.55 * k * (1 - 0.75 * pr(t, a + 0.3, a + 1.6))})`; D.c.beginPath(); D.c.ellipse(x, 6, 150 * k, 34, 0, 0, TAU); D.c.fill(); } } return; } for (const [a, x] of L) { const k = pr(t, a, a + 0.16, 'out'); if (k <= 0) continue; F.crack(D.c, x, 10, 210, Math.floor(x * 7) & 63, k, 11, '#3c0610', 0.17, 8); F.crack(D.c, x, 10, 200, Math.floor(x * 7) & 63, k, 6, X.rgba('#ff2c4a', 1 - 0.55 * pr(t, a + 0.4, a + 2)), 0.17, 8); F.dust(D, x, 4, t - a, 6, 120, Math.floor(x) & 31, [96, 78, 86]); } };
  const walkHits = (L) => L.map(([a, x]) => [a, 1, x, 0, 'VILLAIN', { nofx: 1, nostop: 1, shake: 0.62, mute: 1 }]), walkSfx = (L, g = 1) => L.map(([a]) => [a, 'step', g]);

  // ============================================================== 0.0 - 2.9  the last picture of EP.1
  X.scene({ id: 'a1', t0: 0, t1: 2.9, world: 'ruins', order: EP.ORD.concat('VILLAIN'), hits: [], sfx: [[0, 'windred', 1], [0.2, 'boomdeep', 0.7]],
    actors: Object.assign(EP.lying(TEN), { VILLAIN: { f: -1, aura: 1.3, noShadow: true, keys: Array.from({ length: 10 }, (_, i) => [i * 0.4, 'vIdle', VX, -RY(i * 0.4 + 5) + 8]) } }),
    cams: [[0, { x: 160, y: -840, z: 0.514, r: -0.012 }, { x: 214, y: -930, z: 0.66, r: 0.01 }, 'sm']], stage: st({}),
    back: (D, t) => { sky(D, t + 5); rock(D, RY(t + 5)); }, front: (D, t) => { ash(D, t + 6, 150, -2600, 3000); smoke(D, t, [-1300, -700, 700, 1500, 2100]); },
    over: (D, t) => { EP.fade(D, 1 - pr(t, 0.05, 1.3, 'sm')); U.vignette(D, 0.4, '#1a0006'); } });

  // ============================================================== 2.9 - 8.0  low and slow past the ten
  X.scene({ id: 'a2', t0: 2.9, t1: 8.0, world: 'ruins', order: EP.ORD.concat('VILLAIN'), hits: [], sfx: [[0.2, 'cloth', 0.6], [2.8, 'cloth', 0.6]],
    actors: Object.assign(EP.lying(TEN), { VILLAIN: { f: -1, aura: 1.2, noShadow: true, keys: Array.from({ length: 16 }, (_, i) => [i * 0.4, 'vIdle', VX, -RY(i * 0.4 + 8) + 8]) } }),
    cams: [[0, { x: 2330, y: -262, z: 0.94, r: -0.02 }, { x: 1010, y: -238, z: 1.0, r: 0.012 }, 'lin'], [2.55, { x: 70, y: -330, z: 0.9, r: 0.02 }, { x: -1390, y: -226, z: 1.06, r: -0.012 }, 'lin']], stage: st({}),
    back: (D, t) => { sky(D, t + 8); rock(D, RY(t + 8)); smoke(D, t, [2200, 1700, 1250, 760, -300, -820, -1250]); },
    front: (D, t) => { ash(D, t + 9, 170, -2300, 3000); EP.lens(D, '#170a10', 3, 6, 40); }, over: (D) => U.vignette(D, 0.45, '#1a0006') });

  // ============================================================== 8.0 - 12.3  the rock comes down. He steps off and walks.
  {
    const land = 1.25, V = 330, A = [1.55, 2.85], ry = (t) => key(t, [[0, RY(8)], [0.12, RY(8) + 10], [land, -150, 'in2'], [9, -150]]), xs = [[A[1] + 0.12, VX - 430], [4.6, VX - 430 - V * (4.6 - A[1] - 0.12)]];
    const S1 = EP.steps(xs[0][1], xs[1][1], xs[0][0], xs[1][0], 1.42), actors = EP.lying(TEN);
    actors.VILLAIN = { f: -1, aura: (t) => 1.2 - 0.2 * pr(t, 1, 2), noShadow: true, lane: -24, xf: (t) => ({ y: key(t, [[0, ry(0) + 6], [0.12, ry(0.12) + 6], [land, -150 + 6, 'in2'], [A[1] - 0.05, -150 + 6], [A[1] + 0.14, 24, 'in2'], [9, 24]]) }), keys: [[0, 'vIdle', VX], [A[0], 'vIdle', VX], [A[1], 'vLoom', VX - 420, 0, 0, 'linear', { gait: 'walk' }], [A[1] + 0.12, 'vLoom', VX - 430, 0, 0, 'linear'], [4.6, 'vLoom', xs[1][1], 0, 0, 'linear', { gait: 'walk' }]] };
    X.scene({ id: 'a3', t0: 8.0, t1: 12.3, world: 'ruins', order: EP.ORD.concat('VILLAIN'), actors,
      cams: [[0, { x: 130, y: -640, z: 0.5 }, { x: 60, y: -480, z: 0.66 }, 'sm'], [1.95, (t, sc) => { const x = sc.J('VILLAIN', t).P[0]; return { x: x - 170 - 150 * pr(t, 2, 4), y: -452, z: 0.86, r: 0.012 * Math.sin(t * 2.4) }; }, null]],
      hits: [[land, 2, VX, 10, 'VILLAIN', { nofx: 1, nostop: 1, shake: 1.3, mute: 1 }]].concat(walkHits(S1)), quakes: [[0.3, land, 4]], sfx: [[0.1, 'rumblelow', 0.8], [land, 'quake', 0.9]].concat(walkSfx(S1)),
      stage: (t) => st({ motes: 40 }), back: (D, t) => { sky(D, t + 13); rock(D, ry(t)); if (!D.G && t > land) { F.crack(D.c, VX, 16, 760, 12, pr(t, land, land + 0.2, 'out'), 15, '#2a060d', 0.13, 12); F.crack(D.c, VX, 16, 740, 12, pr(t, land, land + 0.2, 'out'), 7, '#ff2c4a', 0.13, 12); } },
      front: (D, t) => { burnt(D, t, S1); { const u = pr(t, land, land + 0.75); if (u > 0) { EP.slab(D, lerp(560, EP.SLAB[0], u), EP.SLAB[1] + (1 - u) * 60 - 900 * u * (1 - u), EP.SLAB[2] - 5.2 * (1 - u)); F.dust(D, EP.SLAB[0], 0, t - land - 0.75, 10, 260, 8, [120, 96, 104]); } } F.dust(D, VX, 10, t - land, 26, 620, 4, [120, 96, 104]); F.debris(D, VX, 0, t - land, 14, 900, 6); ash(D, t + 14, 120, -2300, 2400); EP.lens(D, '#170a10', 3, 6, 60); }, over: (D) => U.vignette(D, 0.45, '#1a0006') });
  }

  // ============================================================== 12.3 - 15.3  past BLUE, past RED. He does not even look.
  {
    const x0 = -800, x1 = -1820, S1 = EP.steps(x0, x1, 0, 3, 1.42), actors = EP.lying(TEN); actors.RED.lane = 40; actors.VILLAIN = { f: -1, aura: 1, lane: -30, keys: [[0, 'vLoom', x0], [3, 'vLoom', x1, 0, 0, 'linear', { gait: 'walk' }]] };
    const order = EP.ORD.filter((id) => id !== 'RED').concat('VILLAIN', 'RED');
    X.scene({ id: 'a4', t0: 12.3, t1: 15.3, world: 'ruins', order, actors, cams: [[0, { x: -1230, y: -262, z: 1.06, r: -0.02 }, { x: -1372, y: -196, z: 1.42, r: 0.014 }, 'sm']],
      hits: walkHits(S1), sfx: walkSfx(S1), stage: st({ motes: 40 }), back: (D, t) => { sky(D, t + 17); smoke(D, t, [-900, -1700]); }, front: (D, t) => { burnt(D, t, S1); ash(D, t + 18, 90, -2300, -300); EP.lens(D, '#170a10', 5, 6, 40); }, over: (D) => U.vignette(D, 0.5, '#1a0006') });
  }

  // ============================================================== 15.3 - 21.0  the air tears open, he leaves, the red light dies
  {
    const RX = -2640, open = (t) => pr(t, 0.75, 1.7, 'out') * (1 - pr(t, 4.0, 4.32, 'in2')), crk = (t) => pr(t, 0.35, 0.8, 'out') * (1 - pr(t, 4.25, 4.45)), off = (t) => pr(t, 4.3, 5.35, 'sm');
    const S1 = EP.steps(-1900, -2300, 0, 1.3, 1.42).concat(EP.steps(-2300, -2640, 2.35, 3.45, 1.42)), actors = EP.lying(TEN); actors.VILLAIN = { f: -1, aura: (t) => 1 + 0.4 * pr(t, 2, 3), alpha: (t) => 1 - pr(t, 3.12, 3.5), keys: [[0, 'vLoom', -1900], [1.3, 'vLoom', -2300, 0, 0, 'linear', { gait: 'walk' }], [1.55, 'vIdle', -2310], [2.35, 'vIdle', -2310], [3.45, 'vLoom', -2640, 0, 0, 'linear', { gait: 'walk' }], [6, 'vLoom', -2650]] };
    X.scene({ id: 'a5', t0: 15.3, t1: 21.0, world: 'ruins', order: EP.ORD.concat('VILLAIN'), actors,
      cams: [[0, { x: -2130, y: -560, z: 0.6 }, (t) => ({ x: key(t, [[0, -2130], [2, -2280], [4.2, -2460], [5.7, -2430]]), y: -580, z: key(t, [[0, 0.6], [2, 0.64], [4.2, 0.9], [5.7, 0.82]]), r: 0 }), 'sm']],
      hits: walkHits(S1).concat([[4.32, 3, RX, -640, 'VILLAIN', { nofx: 1, nostop: 1, noimpact: 1, mute: 1 }]]), quakes: [[0.5, 4.2, 6]], sfx: walkSfx(S1).concat([[0.4, 'skycrack', 0.8], [0.8, 'riftwind', 1], [4.05, 'implode', 1], [4.35, 'lightdie', 1]]),
      stage: (t) => { const q = off(t); return Object.assign(EP.wreck({ red: 0.55 * (1 - q), motes: Math.round(40 * (1 - q)), wind: 0.6 + 2 * open(t), rim: ['#dfe6f2', 0.5 * q, -5, -6, 3], ash: [Math.round(60 * q), '#6d7484', 70] }), EP.light('red', 'grey', q)); },
      back: (D, t) => { sky(D, t + 20, 1 - off(t)); const k = crk(t), o = open(t); if (k > 0) P.skyRift(D, RX, -690, 620, 1330, k, o); if (o > 0 && !D.G) { U.soft(D.c, RX, -660, 900 * o, 900 * o, '#E0102E', 0.35 * o); } },
      front: (D, t) => { burnt(D, t, S1); const o = open(t), c = D.c; if (o > 0.02 && !D.G) { c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const u = (t * (0.5 + 0.5 * h(i, 3)) + h(i, 1)) % 1, e = u * u, a = -0.95 + 1.9 * h(i, 2) + (h(i, 7) > 0.72 ? Math.PI : 0), R0 = 1500 + 900 * h(i, 4), d = R0 * (1 - e), d2 = R0 * (1 - Math.pow(Math.min(1, u + 0.03), 2)), sw = 0.9 * e, px = RX + Math.cos(a + sw) * d, py = -620 + Math.sin(a + sw) * d * 0.62; if (py > 60) continue; c.globalAlpha = o * Math.sin(Math.PI * u); c.strokeStyle = i % 4 ? '#4a4450' : '#E0102E'; c.lineWidth = 3 + 7 * h(i, 5) * (1 - e); c.beginPath(); c.moveTo(px, py); c.lineTo(RX + Math.cos(a + sw * 1.05) * d2, -620 + Math.sin(a + sw * 1.05) * d2 * 0.62); c.stroke(); } c.globalAlpha = 1; } F.shock(D, RX, -640, t - 4.32, 1300, 'VILLAIN', { dur: 0.7 }); ash(D, t + 22, Math.round(100 * (1 - off(t))), -3400, -700); EP.lens(D, '#150b12', 7, 6, 60); },
      over: (D, t) => { F.flash(D, 0.55 * env(t, 4.3, 4.6, 0.02, 0.24), '#ffd9de'); U.vignette(D, 0.45, '#12060c'); } });
  }

  // ============================================================== 21.0 - 27.0  silence. Something black is still in the air. RED's hand moves.
  {
    const actors = EP.lying(TEN), dF = Stickman.POSES.deadFace, tw = Object.assign({}, dF, { armR: [112, 108], hands: { R: 'fist', L: 'open' } }), tw2 = Object.assign({}, dF, { armR: [104, 128], hands: { R: 'fist', L: 'open' } });
    actors.RED = { f: 1, idle: 0, lane: 30, aura: (t) => 0.08 + 0.5 * pr(t, 5.15, 5.9) * (0.7 + 0.3 * noise1(t * 14)), eye: (t) => (t < 5.05 ? 0 : clamp(1.1 * pr(t, 5.05, 5.15) * (t > 5.24 && t < 5.36 ? 0.15 : 1) * (0.85 + 0.15 * noise1(t * 20)), 0, 1.1)), keys: [[0, 'deadFace', -1520], [4.2, 'deadFace', -1520], [4.28, tw, -1520], [4.4, 'deadFace', -1520], [4.62, 'deadFace', -1520], [4.72, tw, -1520], [4.98, tw2, -1520], [6.2, tw2, -1520]] };
    X.scene({ id: 'a6', t0: 21.0, t1: 27.0, world: 'ruins', order: EP.ORD.filter((i) => i !== 'RED').concat('RED'), actors, hits: [], sfx: [[0, 'silence', 1], [0.05, 'windcold', 1], [2.7, 'motes', 0.8], [4.28, 'twitch', 0.7], [4.72, 'twitch', 1], [5.06, 'eyes', 0.55], [5.1, 'heart', 1]],
      cams: [[0, { x: 330, y: -760, z: 0.3 }, (t) => { const q = Math.max(0, (pr(t, -0.9, 4.6, 'sm') - 0.0716) / 0.9284); return { x: lerp(330, 236, q), y: lerp(-760, -296, Math.pow(q, 0.8)), z: 0.3 * Math.pow(3.75, q), r: 0 }; }, 'lin'], [4.0, { x: -1300, y: -150, z: 1.5, r: -0.015 }, { x: -1262, y: -110, z: 2.15, r: 0.01 }, 'sm']],
      stage: Object.assign(EP.wreck({ red: 0, wind: 0.5, rim: ['#dfe6f2', 0.5, -5, -6, 3], ash: [80, '#6d7484', 70] }), EP.light('grey', 'grey', 0)),
      back: (D, t) => EP.swarm(D, VX, -270, 26, 190, 120, t + 2, { size: 1.15 }),
      front: (D, t) => { EP.slab(D); smoke(D, t, [-1800, -800, 800, 1700, 2300], '#8a93a4', 0.4); if (!D.G) { for (let i = 0; i < 20; i++) { const sp = 520 + 520 * h(i, 13), R = 240 + 300 * h(i, 14); U.soft(D.c, -3600 + ((h(i, 11) * 7200 + t * sp) % 7200), -30 - 230 * h(i, 12) + 24 * Math.sin(t * 1.3 + i), R, R * 0.36, i % 3 ? '#e9eef7' : '#6f788b', (0.2 + 0.14 * h(i, 15)) * key(t, [[0, 2], [2.4, 1.5], [4, 0.3]])); } D.c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const sp = 700 + 700 * h(i, 3), x = -3200 + ((h(i, 1) * 6800 + t * sp) % 6800), y = -60 - 900 * h(i, 2) + 30 * Math.sin(t + i); D.c.strokeStyle = 'rgba(235,240,248,0.4)'; D.c.lineWidth = 3; D.c.beginPath(); D.c.moveTo(x, y); D.c.quadraticCurveTo(x - 120, y + 18, x - 260 - 200 * h(i, 5), y); D.c.stroke(); } } EP.lens(D, '#3a4250', 5, 5, 60); },
      over: (D) => U.vignette(D, 0.42, '#1c222e') });
  }

  // ============================================================== 27.0 - 35.0  he gets up, falls, gets up again. Then he sees what is left.
  {
    const X0 = -1520, fall = 1.86, gold = (t) => pr(t, 5.4, 8.2, 'sm'), actors = EP.lying(TEN);
    actors.RED = { f: 1, idle: 1.4, lane: 24, aura: (t) => 0.4 + 0.12 * noise1(t * 9) - 0.25 * env(t, fall, 2.9, 0.05, 0.6), eye: (t) => (t > fall && t < 2.55 ? 0.25 : 1), keys: [[0, 'deadFace', X0], [0.25, 'deadFace', X0], [1.0, 'pushUp', X0 + 14], [1.6, 'pushUp', X0 + 18, 0, 0, null, { idle: 3.5 }], [fall, 'deadFace', X0 + 10, 0, 0, 'in2'], [2.55, 'deadFace', X0 + 10, 0, 0, null, { idle: 0 }], [3.25, 'pushUp', X0 + 24, 0, 0, null, { idle: 3 }], [3.9, 'oneKnee', X0 + 60], [4.6, 'oneKnee', X0 + 60, 0, 0, null, { idle: 2 }], [5.1, 'oneKnee', X0 + 60, 0, 0, null, { f: 1 }], [9, 'oneKnee', X0 + 60, 0, 0, null, { idle: 1.6 }]] };
    X.scene({ id: 'a7', t0: 27.0, t1: 35.0, world: 'ruins', order: EP.ORD.filter((i) => i !== 'RED').concat('RED'), actors, hits: [[fall, 1, X0 + 150, -6, 'RED', { nofx: 1, nostop: 1, mute: 1 }]], sfx: [[0.3, 'strain', 0.7], [fall, 'bodyfall', 1], [2.6, 'strain', 0.8], [3.9, 'kneedown', 0.7], [5.0, 'windcold', 0.9]],
      cams: [[0, { x: X0 + 70, y: -236, z: 1.22, r: 0.012 }, { x: X0 + 60, y: -256, z: 1.36, r: -0.01 }, 'sm'], [3.75, { x: X0 + 190, y: -330, z: 1.12 }, (t) => ({ x: key(t, [[3.75, X0 + 190], [4.6, X0 + 180], [8, -60, 'io']]), y: key(t, [[3.75, -330], [4.6, -340], [8, -1330, 'io']]), z: Math.exp(key(t, [[3.75, Math.log(1.12)], [4.6, Math.log(1.06)], [8, Math.log(0.215), 'io']])), r: 0 }), 'lin']],
      stage: (t) => { const g = gold(t); return Object.assign(EP.wreck({ wind: 0.5, rim: [X.mixc('#dfe6f2', '#ffe7ae', g), 0.55 + 0.35 * g, lerp(-5, 7, g), -6, 3.5], ash: [80, X.wu.mx('#6d7484', '#a5764a', g), 60], sun: [1500, 210, 80, '#ffd27a', 0.9 * g], rays: [1500, 210, 1.5, 3.3, '#ffe0a0', 0.75 * g, 13] }), EP.light('grey', 'gold', g)); },
      back: (D, t) => { EP.swarm(D, VX, -270, 26, 190, 120, t + 8, { size: 1.15 }); smoke(D, t, [-1900, -900, 900, 1700], '#8a93a4', 0.4); },
      front: (D, t) => { EP.slab(D); F.dust(D, X0 + 160, 6, t - fall, 12, 230, 5, [150, 156, 170]); if (!D.G) for (let i = 0; i < 8; i++) { const a = t - 0.9 - i * 0.22; if (a > 0 && a < 0.5) { D.c.fillStyle = 'rgba(90,96,112,0.8)'; D.c.fillRect(X0 + 250 + 26 * hs(i, 1), -20 - 40 * a + 260 * a * a, 9, 9); } } EP.lens(D, '#3a4250', 5, 5, 70); },
      over: (D, t) => U.vignette(D, 0.42 - 0.2 * gold(t), '#1c222e') });
  }
})();
