/* EP.3 scene 8 (275 - 300 s): EPISODE ENDING. 96 BPM, a beat is 0.625 s, a bar 2.5 s.
 *   x1 275 - 277.5         the quiet city: RAVEN lies in front, the ten look at him. BLUE walks out of the row
 *   x2 277.5 - 280         BLUE stops beside him, looks down, then up into the clear sky
 *   x3 280 - 283.125       the team stands together, people come back; the picture turns into the energy screen
 *   y1 283.125 - 285.625   out of the screen, over the villain's shoulder
 *   y2 285.625 - 288.125   his face: calm. The other five behind him in the dark. The screen goes out
 *   y3 288.125 - 292.5     the reaper raises his head (289.375 - 290.625), a jade aura begins to glow
 *   z1 292.5 - 300         black. THE FIRST INVADER HAS FALLEN (293.125), THE WAR IS FAR FROM OVER (296.25) */
(function (G) {
  'use strict';
  const X = G.Series, F = X.fx, U = X.wu, EP = G.EP, { W, H, TAU, clamp, lerp, noise1, rgba, mixc, h, hs, pr, E, env, key } = X, act = X.act, TEN = EP.TEN, RVN = EP.RVN, at = EP.stageAt, ONE = [[0, { x: 0, y: 0, z: 1 }, null]], JADE = X.CAST.X3.color, LINE = EP.LINE;
  const gold = (T0, o) => at(T0, (t) => Object.assign({ doom: 1, gold: 1, float: 0, dmg: 0.85, lamps: 0.1, craters: [[1900, 900, 1, 0]] }, typeof o === 'function' ? o(t) : o || {}));
  const rays = (D, u = 0.7, a = 0.5) => { if (!D.G) U.rays(D, W * u, -260, 0.35 * Math.PI, 0.85 * Math.PI, 9, 2100, '#fff0c8', a, 4); };
  // the defeated RAVEN: no armour, no chains, no light
  const body = (x, o) => RVN(Object.assign({ foe: -9000, aura: 0, core: 0, eye: 0, arm: 0, crest: 0, chains: 0, spread: 0, idle: 0, keys: act([[0, 'deadBack', x], [30, 'deadBack', x]]) }, o));
  // the last ash of his armour rises from him and goes out in the light
  const ash = (D, t, x, y, wd, n, sz = 1) => { if (D.G) return; for (let i = 0; i < n; i++) { const u = (t * (0.13 + 0.1 * h(i, 1)) + h(i, 2)) % 1, px = x + wd * hs(i, 3) + 90 * u * (1 + h(i, 4)) + 26 * Math.sin(t * 1.4 + i), py = y - 640 * u * sz; D.c.save(); D.c.globalAlpha = Math.sin(Math.PI * u) * 0.9; D.c.translate(px, py); D.c.rotate(t * (1 + h(i, 5)) + i); D.c.scale(sz, sz); F.poly(D.c, [[-8, -3], [2, -8], [9, 2], [-2, 7]]); D.c.fillStyle = u < 0.22 ? '#e0563c' : i % 2 ? '#4a2430' : '#8a6a70'; D.c.fill(); D.c.restore(); } };
  // what is left of his power: dead pieces of chain and splinters of the armour on the floor. x, y = middle of the body, s = its scale
  const remains = (D, x, y, s) => { if (D.G) return; const c = D.c; for (const [x0, y0, x1, y1, bow, q] of [[-520, 30, -300, 74, 26, 5], [150, 92, 430, 66, -22, 7], [470, -46, 640, -20, 20, 4], [-150, -70, 40, -92, -14, 5]]) { const n = q * 2; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, px = x + lerp(x0, x1, u) * s, py = y + (lerp(y0, y1, u) + bow * Math.sin(Math.PI * u * 1.6)) * s, a = Math.atan2(y1 - y0, x1 - x0) + 0.5 * Math.cos(u * 5) * Math.sign(bow); c.save(); c.translate(px, py); c.rotate(a); c.scale(s, s); c.beginPath(); c.ellipse(0, 0, 16, i % 2 ? 9 : 4, 0, 0, TAU); c.lineWidth = 9; c.strokeStyle = '#7e2a34'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#1a070c'; c.stroke(); c.restore(); } }
    for (let i = 0; i < 9; i++) { const a = hs(i, 41) * 560, b = (i % 2 ? 60 : -52) + 34 * hs(i, 42), r = (15 + 17 * h(i, 43)) * s; c.save(); c.translate(x + a * s, y + b * s); c.rotate(hs(i, 44) * 2); F.poly(c, [[-r * 1.3, r * 0.2], [-r * 0.2, -r * 0.55], [r * 1.5, -r * 0.1], [r * 0.1, r * 0.5]]); c.fillStyle = '#16060b'; c.fill(); c.lineWidth = 3 * s; c.strokeStyle = '#8c2c36'; c.stroke(); c.restore(); } };
  // ghost fire: tongues that wind upwards, very different from the sharp flames of the heroes
  const ghost = (D, x, y, ht, w, sd, a = 1) => { if (ht < 8 || a <= 0) return; const c = D.c, t = D.t, n = 22, tongue = (q, hh) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, cx = x + w * (0.16 + 0.62 * u) * Math.sin(u * 6.4 - t * 5.2 + sd * 2.1) * Math.min(1, u * 3) + w * 0.3 * u * noise1(t * 1.6, sd), r = 0.5 * w * q * Math.pow(Math.sin(Math.PI * (0.24 + 0.76 * u)), 0.85) * (1 + 0.16 * Math.sin(u * 13 - t * 8 + sd)), yy = y - ht * hh * u; A.push([cx - r, yy]); B.push([cx + r, yy]); } F.poly(c, A.concat(B.reverse())); }; c.save(); c.globalAlpha *= a; if (D.G) { tongue(1.25, 1.02); c.fillStyle = rgba(JADE, 0.55); c.fill(); c.restore(); return; } for (const [q, hh, cl] of [[1.18, 1.03, '#04503a'], [1, 1, JADE], [0.6, 0.78, '#7df0cb'], [0.27, 0.5, '#f2fffb']]) { tongue(q, hh); c.fillStyle = cl; c.fill(); } c.restore(); };
  // white birds cross the sky again
  const birds = (D, t, x0, y0, n, v, s) => { if (D.G) return; const c = D.c; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < n; i++) { const x = x0 - 150 * i * s - 70 * hs(i, 1) + v * t, y = y0 + 95 * hs(i, 2) * s - 40 * t + 14 * Math.sin(t * 1.7 + i), q = Math.sin(t * (9 + h(i, 3)) + i * 1.7), w = 46 * s * (0.8 + 0.4 * h(i, 4)); c.beginPath(); c.moveTo(x - w, y - 20 * s * q); c.quadraticCurveTo(x - w * 0.45, y - 26 * s * q - 6 * s, x, y); c.quadraticCurveTo(x + w * 0.45, y - 26 * s * q - 6 * s, x + w, y - 20 * s * q); c.lineWidth = 8 * s; c.strokeStyle = '#ffffff'; c.stroke(); } };
  const warm = (D, t, n, wd) => { if (D.G) return; for (let i = 0; i < n; i++) { const id = TEN[i % 10], u = (t * (0.1 + 0.1 * h(i, 2)) + h(i, 3)) % 1, x = D.cam.x + wd * hs(i, 1), y = 60 - 1000 * u; D.c.globalAlpha = Math.sin(Math.PI * u) * 0.75; D.c.fillStyle = id === 'WHITE' || i % 3 === 0 ? '#fff6dc' : X.AW[id].color; D.c.beginPath(); D.c.arc(x, y, 3.5 + 4.5 * h(i, 4), 0, TAU); D.c.fill(); } D.c.globalAlpha = 1; };

  // ==================================================================================== x1  275 - 277.5   the quiet city
  {
    const P = (id) => { const q = EP.TEAM[id]; return [q[0] * 0.8 - 210, q[1] * 0.75 - 34, q[2] * 0.8]; }, LOOK = ['lookDown', 'weary', 'tall', 'lookDown', 'tall', 'lookDown', 'weary', 'lookDown', 'lookDown', 'tall'], actors = { RAVEN: body(960, { lane: 212, scale: 1.62 }) };
    EP.ROWS.forEach((id, i) => { const [x, lane, scale] = id === 'BLUE' ? [-215, 62, 0.98] : P(id), s0 = i % 3 === 1 ? 'weary' : 'tall'; actors[id] = { foe: 9000, lane, scale, idle: 1, aura: (t) => 0.34 + 0.06 * Math.sin(t * 2 + i), eye: 0.9, keys: act(id === 'BLUE' ? [[0, 'tall', x], [0.9, 'lookDown', x, 0, 0, 'io'], [1.3, 'tall', x, 0, 0, 'io'], [2.7, 'tall', x + 560, 0, 0, 'linear', { go: 'walk' }]] : [[0, s0, x], [0.35 + 0.09 * i, s0, x], [1.0 + 0.09 * i, LOOK[i], x + (i % 2 ? 14 : 0), 0, 0, 'io'], [4, LOOK[i], x + (i % 2 ? 14 : 0)]]) }; });
    X.fight({ id: 'x1', t0: 275, t1: 277.5, world: 'city', awake: 1, order: EP.ROWS.concat('RAVEN'), actors, hits: [], quakes: [], cams: [[0, (t) => ({ x: key(t, [[0, 130], [2.5, 235, 'lin']]), y: key(t, [[0, -350], [2.5, -318]]), z: key(t, [[0, 0.66], [2.5, 0.69]]), r: 0 }), null]],
      sfx: [[0, 'windwarm', 0.9], [0.5, 'birds', 0.8], [0.7, 'cloth', 0.4]], stage: gold(275, () => ({ craters: [[960, 1000, 1, 0]] })),
      back: (D, t) => { rays(D, 0.72, 0.5); birds(D, t, -900, -980, 5, 330, 0.8); remains(D, 960, 200, 1.4); }, front: (D, t) => { ash(D, t + 3, 960, 170, 420, 30, 1.25); warm(D, t, 26, 1300); } });
  }

  // people of the city: every one has a lane of its own, a direction and a speed of its own. [x, z, f, speed, pose, kind, seed]
  const folk = (L, t) => L.map(([x, z, f, v, pose, kind, seed, s]) => ({ x, z, f, v, pose: pose || 'stand', kind, seed, t, s: s || 0.94 }));

  // ==================================================================================== x2  277.5 - 280   BLUE beside him
  {
    const OUT = [[-560, 1330, 1, 78, null, 2, 3], [250, 1290, 1, 0, 'hug', 1, 5], [330, 1290.5, -1, 0, 'hug', 4, 6], [-1010, 1450, 1, 0, 'look', 5, 7], [1010, 1390, -1, 61, null, 0, 14], [470, 1500, -1, 0, 'point', 3, 12]];
    const ST = 1.12, BX = -150, back = { RED: [-640, -96, 0.66], CYAN: [-900, -110, 0.62], WHITE: [-1150, -100, 0.64], GREEN: [640, -112, 0.62], MAGENTA: [890, -98, 0.65] }, actors = { RAVEN: body(60, { lane: 70 }) };
    Object.keys(back).forEach((id, i) => { const [x, lane, scale] = back[id]; actors[id] = { foe: x < 0 ? 9000 : -9000, lane, scale, idle: 1, aura: 0.34, eye: 0.9, keys: act([[0, i % 2 ? 'lookDown' : 'tall', x], [0.6 + 0.2 * i, i % 2 ? 'lookDown' : 'tall', x], [1.3 + 0.2 * i, i % 2 ? 'tall' : 'lookDown', x, 0, 0, 'io'], [4, i % 2 ? 'tall' : 'lookDown', x]]) }; });
    actors.BLUE = { foe: 9000, lane: 0, scale: 1.05, idle: 1, aura: (t) => 0.4 + 0.45 * pr(t, 1.7, 2.4), eye: (t) => 0.9 + 0.3 * pr(t, 1.8, 2.2), keys: act([[0, 'tall', BX - 500], [ST, 'tall', BX, 0, 0, 'linear', { go: 'walk' }], [ST + 0.38, 'lookDown', BX, 0, 0, 'io'], [1.86, 'lookDown', BX], [2.3, 'lookUp', BX, 0, 0, 'io'], [4, 'lookUp', BX]]) };
    X.fight({ id: 'x2', t0: 277.5, t1: 280, world: 'city', awake: 1, order: ['CYAN', 'GREEN', 'WHITE', 'MAGENTA', 'RED', 'BLUE', 'RAVEN'], actors, hits: [], quakes: [], cams: [[0, (t) => ({ x: key(t, [[0, -330], [ST, -90, 'io'], [2.5, -60]]), y: key(t, [[0, -230], [ST, -290, 'io'], [1.8, -310], [2.5, -400, 'io']]), z: key(t, [[0, 1.12], [ST, 1.26, 'io'], [2.5, 1.2]]), r: key(t, [[0, 0.012], [2.5, -0.008]]) }), null]],
      sfx: [[0, 'windwarm', 0.8], [ST + 0.05, 'cloth', 0.6], [1.8, 'cloth', 0.4]], stage: gold(277.5, (t) => ({ craters: [[60, 1000, 1, 0]], folk: folk(OUT, t) })),
      back: (D, t) => { rays(D, 0.62, 0.5); birds(D, t, -1200, -760, 4, 380, 0.55); remains(D, 60, 62, 1); }, front: (D, t) => { ash(D, t + 7, 60, 40, 330, 26, 1); warm(D, t + 4, 18, 900); } });
  }

  // ==================================================================================== x3  280 - 283.125   the team; the picture becomes the energy screen
  let SX;
  {
    const PEOPLE = [[-2020, 640, 1, 0, 'cheer', 0, 4], [-1770, 1160, 1, 46, null, 2, 3], [-1330, 1420, 1, 0, 'look', 5, 7], [-655, 1360, 1, 0, 'hug', 1, 5], [-575, 1360.5, -1, 0, 'hug', 4, 6], [205, 1480, -1, 0, 'point', 2, 12], [960, 1250, -1, 38, null, 0, 14], [1790, 1310, -1, 0, 'cheer', 4, 15], [2130, 1080, -1, 57, null, 1, 17], [2300, 1450, -1, 0, 'talk', 3, 18], [2440, 1450.5, 1, 0, 'talk', 5, 19]];
    const team = EP.teamUp((id, x, i) => { const p = id === 'BLUE' ? 'lookUp' : i % 3 === 1 ? 'weary' : 'tall', q = id === 'BLUE' ? 'show' : EP.SHOW[id]; return { foe: 9000, aura: (t) => 0.4 + 0.55 * pr(t, 0.3 + 0.05 * i, 1.4 + 0.05 * i), eye: 1, keys: act([[0, p, x], [0.25 + 0.05 * i, p, x], [1.05 + 0.05 * i, q, x, 0, 0, 'io'], [30, q, x]]) }; });
    const o = (t1) => ({ id: t1 > 290 ? 'x3s' : 'x3', t0: 280, t1, world: 'city', awake: 1, order: EP.ROWS.concat('RAVEN'), actors: Object.assign({ RAVEN: body(1350, { lane: 108 }) }, EP.teamUp((id) => Object.assign({}, team[id]))), hits: [], quakes: [], cams: [[0, (t) => ({ x: key(t, [[0, 205], [3.1, 215], [9, 225]]), y: key(t, [[0, -400], [3.1, -490], [9, -500]]), z: key(t, [[0, 0.615], [3.1, 0.578], [9, 0.57]]), r: 0 }), null]],
      sfx: [[0, 'windwarm', 0.8], [0.3, 'auraglow', 0.9], [0.5, 'people', 0.7], [2.3, 'screenglitch', 0.9]], stage: gold(280, (t) => ({ folk: folk(PEOPLE, t) })),
      back: (D, t) => { rays(D, 0.7, 0.5); birds(D, t, -300, -1080, 6, 300, 0.8); remains(D, 1350, 100, 0.95); }, front: (D, t) => { ash(D, t + 9, 1350, 64, 360, 20, 1); warm(D, t + 6, 50, 1600); }, over: (D, t) => { if (t1 < 290) EP.scan(D, pr(t, 2.25, 2.72), t); } });
    X.fight(o(283.125)); { const keep = X.scenes; X.scenes = []; SX = X.fight(o(300)); X.scenes = keep; }
  }
  let VW = null; const live = (T, fps) => { VW = EP.view(T, null, SX, fps); }, scr = (jump, a) => (D, r) => EP.holo(D, VW, r.x, r.y, r.w, r.h, D.t, 1, { frame: true, jump, a });

  // ==================================================================================== y1  283.125 - 285.625   out of the screen, over the villain's shoulder
  {
    const T0 = 283.125, eye = (t) => ({ dir: 1, f: 1300, x: key(t, [[0, 0], [0.1, 0], [1.75, 660, 'io'], [2.5, 690]]), y: key(t, [[0, -1150], [0.1, -1150], [1.75, -600, 'io'], [2.5, -585]]), z: key(t, [[0, 297.9], [0.1, 292], [1.75, -1500, 'io'], [2.5, -1570]]), hor: key(t, [[0, 0], [0.1, 0], [1.75, 120, 'io'], [2.5, 124]]) });
    X.scene({ id: 'y1', t0: T0, t1: 285.625, world: 'hall', order: ['VILLAIN'], cams: ONE, hits: [], quakes: [], actors: { VILLAIN: { f: 1, eye: 0, idle: 0.5, xf: EP.stand(eye, 0, 0), alpha: EP.seen(eye, 0), aura: 1.2, keys: [[0, 'vIdle', 0], [5, 'vIdle', 0]] } },
      sfx: [[0, 'hallhum', 1], [0, 'screenpull', 0.9], [0.625, 'heartfar', 0.7], [1.6, 'auraslow', 0.8]], stage: (t) => { live(T0 + t, t < 1.2 ? 60 : 20); return { dark: 1, eye: eye(t), scr: scr(0) }; }, back: (D, t) => EP.inPlace(D, eye(t), 0, 0, 0, () => EP.soak(D, t + 3, 0.35)) });
  }

  // ==================================================================================== y2  285.625 - 288.125   calm
  const REST = ['X5', 'X3', 'X2', 'X6', 'X4'];
  {
    const OFF = 1.56, eye = (t) => ({ dir: -1, f: 1300, x: key(t, [[0, 210], [2.5, 150]]), y: key(t, [[0, -640], [2.5, -660]]), z: key(t, [[0, 960], [2.5, 820]]), hor: key(t, [[0, 118], [2.5, 128]]) }), sh = (t) => (0.8 + 0.12 * noise1(t * 7, 2) + 0.08 * Math.sin(t * 23)) * (1 - pr(t, OFF, OFF + 0.12));
    const actors = EP.waiting(eye, REST, { f: -1, eye: () => 0.3, aura: () => 0.16 }); actors.X3.bow = 1; actors.X3.eye = 0; actors.X3.aura = 0;
    actors.VILLAIN = { f: 1, idle: 0.5, eye: (t) => 1 + 0.15 * Math.sin(t * 2), xf: EP.stand(eye, 0, 0), aura: (t) => 0.9 + 0.1 * Math.sin(t * 1.6), keys: [[0, 'vIdle', 0], [0.9, 'vIdle', 0], [1.5, 'vTilt', 0, 0, 0, 'io'], [5, 'vTilt', 0]] };
    X.scene({ id: 'y2', t0: 285.625, t1: 288.125, world: 'hall', order: REST.concat('VILLAIN'), cams: ONE, hits: [], quakes: [], actors, sfx: [[0, 'hallhum', 0.9], [0.2, 'heartfar', 0.8], [OFF, 'screenoff', 1]],
      stage: (t) => ({ dark: 1, eye: eye(t), lit: 0 }),
      back: (D, t) => EP.inPlace(D, eye(t), 0, 0, 0, () => EP.soak(D, t + 6, 0.5)),
      // the light of the screen lies on him and flickers, then it goes out
      front: (D, t) => { const k = sh(t); if (!D.G && k > 0) U.wash(D, 'screen', (g) => { U.soft(g, W * 0.5, H * 1.04, 1500, 520, '#ff5a50', 0.4 * k); U.soft(g, W * 0.5, H * 0.42, 700, 600, '#ff4a48', 0.22 * k); }); },
      over: (D, t) => { EP.wash(D, '#000000', 0.34 * pr(t, OFF, OFF + 0.14), 'source-over'); } });
  }

  // ==================================================================================== y3  288.125 - 292.5   the reaper raises his head
  {
    const UP = 1.25, ON = 2.5, X3 = LINE.X3, OUT = ON + 0.42, eye = (t) => ({ dir: -1, f: 1300, x: key(t, [[0, 640], [1.35, 1120, 'io'], [ON, 1150], [OUT, 1150], [3.7, 1060, 'io'], [4.375, 1050]]), y: key(t, [[0, -420], [1.35, -560, 'io'], [ON, -640], [OUT, -640], [3.7, -330, 'io'], [4.375, -300]]), z: key(t, [[0, -640], [1.35, -1290, 'io'], [ON, -1500], [OUT, -1520], [3.7, -700, 'io'], [4.375, -760]]), hor: key(t, [[0, 170], [1.35, 170, 'io'], [ON, 120], [OUT, 120], [3.7, 250, 'io'], [4.375, 272]]) });
    const ig = (t) => pr(t, ON, ON + 0.1) * (1 + 0.6 * (1 - pr(t, ON + 0.06, ON + 0.7, 'out'))) + 0.8 * pr(t, ON + 0.4, 4.2);
    const actors = EP.waiting(eye, REST, { f: -1, eye: () => 0.42, aura: (t, id) => 0.2 + 0.03 * Math.sin(t * 5 + LINE[id][0]) });
    actors.X6.xf = EP.stand(eye, 2180, -2760); actors.X6.alpha = EP.seen(eye, -2760);
    Object.assign(actors.X3, { idle: 0.6, bow: (t) => 1 - 1.1 * pr(t, UP, ON, 'io'), eye: (t) => 1.1 * pr(t, ON - 0.04, ON + 0.06) + 0.5 * env(t, ON, ON + 0.8, 0.05, 0.6), aura: (t) => 1.35 * ig(t) });
    const p3 = (t) => U.hp(eye(t), X3[0], 0, X3[1]);
    X.scene({ id: 'y3', t0: 288.125, t1: 292.5, world: 'hall', order: ['X5', 'X2', 'X6', 'X4', 'X3'], cams: ONE, hits: [], quakes: [[ON, ON + 0.4, 12], [OUT, 4.375, 4]], actors, sfx: [[0, 'hallhum', 0.8], [0.3, 'heartfar', 0.8], [UP, 'headup', 1], [UP + 0.1, 'coatmove', 0.5], [ON, 'eyeping', 1], [ON + 0.02, 'auraonX3', 1.2], [OUT, 'ghostfire', 1], [OUT + 0.1, 'riserjade', 1]],
      stage: (t) => ({ dark: 1, eye: eye(t), lit: 0, embers: 0 }),
      back: (D, t) => { const p = p3(t), k = ig(t), q = X.toScreen(D.cam, p.x, p.y - 560 * p.s); if (!D.G) {
          // a dull red glow far behind him: his black hood stands out against it before there is any light of his own
          U.wash(D, 'screen', (g) => U.soft(g, q[0], q[1] - 60, 760, 620, '#a5182c', 0.62 * (1 - 0.8 * pr(t, ON, ON + 0.3))));
          if (k > 0) { U.wash(D, 'screen', (g) => { U.soft(g, q[0], q[1], 1500, 1250, JADE, 0.3 * Math.min(1.4, k)); U.soft(g, q[0], q[1] + 520, 1300, 330, '#8affd8', 0.22 * Math.min(1.4, k)); }); U.soft(D.c, p.x, p.y, 760 * p.s, 170 * p.s, JADE, 0.6 * Math.min(1, k)); } }
        for (const [q, m] of [[ON, 1.5], [ON + 0.14, 1], [ON + 1.25, 1.2]]) { const b = (t - q) / 0.95; if (b > 0 && b < 1) { F.ring(D, p.x, p.y, 1500 * m * p.s * E.out(b), 36 * p.s * (1 - b) + 2, m > 1.3 ? '#c8ffee' : JADE, 0.9 * (1 - b), 0.15); } }
        // ghost fire grows out of the floor behind him
        if (k > 0) for (const j of [0, 12, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6]) { const u = j / 6 - 1, m = 1 - Math.abs(u), g = pr(t, ON + 0.05 + 0.12 * Math.abs(u), ON + 0.7 + 0.35 * Math.abs(u), 'out'); ghost(D, p.x + u * 440 * p.s, p.y + 20 * p.s, (420 + 860 * Math.pow(m, 0.8) + 150 * noise1(t * 3 + j, j)) * g * p.s, (120 + 70 * m) * p.s * (0.5 + 0.5 * g), j + 1, 0.92); } },
      front: (D, t) => { const p = p3(t), k = ig(t); if (k > 0 && !D.G) for (let i = 0; i < 38; i++) { const u = ((t - ON) * (0.28 + 0.3 * h(i, 1)) + h(i, 2) * 0.6) % 1; if (t - ON < 0.3 * h(i, 5)) continue; const x = p.x + 760 * hs(i, 3) * p.s + 30 * Math.sin(t * 2 + i), y = p.y - 1250 * u * p.s; D.c.globalAlpha = Math.sin(Math.PI * u) * Math.min(1, k); D.c.fillStyle = i % 3 ? JADE : '#d6fff2'; D.c.beginPath(); D.c.arc(x, y, (4 + 6 * h(i, 4)) * p.s, 0, TAU); D.c.fill(); } D.c.globalAlpha = 1; },
      over: (D, t) => { F.flash(D, 0.5 * (1 - pr(t, 0, 0.25)), '#000000'); EP.flash(D, t, ON, 0.16, 0.16, JADE); } });
  }

  // ==================================================================================== z1  292.5 - 300   black, two lines
  {
    const A = 0.625, A1 = 3.45, B = 3.75, B1 = 7.12, ONE_ = [['THE FIRST INVADER', -92, 142, 16], ['HAS FALLEN', 92, 142, 44]], TWO = [['THE WAR IS', -92, 142, 44], ['FAR FROM OVER', 92, 142, 24]];
    X.scene({ id: 'z1', t0: 292.5, t1: 300, world: 'black', actors: {}, cams: ONE, hits: [], quakes: [[A, A + 0.5, 22], [B, B + 0.5, 30]], sfx: [[0, 'silence', 1], [A, 'finalboom', 1], [A + 0.04, 'textburn', 0.6], [B, 'finalboom', 1.25], [B + 0.04, 'textburn', 0.8], [B1, 'textout', 0.7]], stage: { dark: 1 },
      back: (D, t) => { for (const [q, e] of [[A, A1], [B, B1]]) { const a = t - q, k = pr(a, 0, 0.1) * (1 - pr(t, e, e + 0.28)); if (a < 0 || k <= 0) continue; if (!D.G) { U.soft(D.c, 0, 0, 1500, 560, '#8a0016', 0.5 * k * (0.8 + 0.2 * Math.sin(t * 3))); for (let i = 0; i < 70; i++) { const u = (a * (0.16 + 0.24 * h(i, 3)) + h(i, 1)) % 1, x = 1000 * hs(i, 2) + 26 * Math.sin(t * 1.3 + i), y = 560 - 1120 * u; D.c.globalAlpha = Math.sin(Math.PI * u) * pr(a, 0, 0.3) * 0.9 * k; D.c.fillStyle = i % 4 ? '#ff2038' : '#ffb0a0'; D.c.beginPath(); D.c.arc(x, y, 1.6 + 3.4 * h(i, 5), 0, TAU); D.c.fill(); } D.c.globalAlpha = 1; } const b = clamp(a / 0.5, 0, 1); if (b < 1) F.ring(D, 0, 0, 1500 * E.out(b), 40 * (1 - b), '#ff2038', 1 - b, 0.32); } },
      front: (D, t) => { EP.blackTitle(D, ONE_, t - A, pr(t, A1, A1 + 0.22)); EP.blackTitle(D, TWO, t - B, pr(t, B1, B1 + 0.5)); }, over: (D, t) => { EP.flash(D, t, A, 0.12, 0.8, '#ff5a6a'); EP.flash(D, t, B, 0.12, 0.9, '#ff5a6a'); } });
  }
})(typeof window !== 'undefined' ? window : globalThis);
