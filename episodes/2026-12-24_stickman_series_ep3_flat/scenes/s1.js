/* EP.3 — SCENE 1, THE INVASION BEGINS (0 - 30 s, 720 drawings)
 *   watch   (hidden)  the heroes in training, only on the villain's screen
 *   room    290       the dark room: the red warrior kneels, rises, sheds his cloak, walks into the gate
 *   street  150       a calm day in the city, then the sky turns red
 *   sky     110       red explosion above the city, he appears in it
 *   landing 170       he sinks down to the plaza */
(function () {
  'use strict';
  const Q = Flat, { clamp, h, hs, sm } = Q, ramp = (d, a, b) => sm(clamp((d - a) / (b - a), 0, 1));
  const RED = { col: '#c3202e', lit: '#ff8a7d', dark: '#5d0f18' };

  // the picture on the screen: all ten at work, seen from far away
  Q.scene({ id: 'watch', hidden: 1, len: 260, place: 'yard', look: { city: 9000 }, make: (s) => { const K = Q.director(s), P = [['BLUE', 'RED'], ['CYAN', 'GREEN'], ['ORANGE', 'WHITE'], ['PINK', 'VIOLET'], ['PURPLE', 'GOLD']]; P.forEach(([a, b], i) => { const x = -2000 + i * 1000; s.actor(a, { x: x - 260, f: 1, pose: 'guard', awake: 1e9 }); s.actor(b, { x: x + 260, f: -1, pose: 'guard2', awake: 1e9 }); K.foe[a] = b; K.foe[b] = a; K.auto(8 + i * 3, 250, a, b, i + 3, { rate: 6 }); }); s.events = s.events.filter((e) => e.type !== 'spark' || h(e.d, 3) < 0.3).map((e) => Object.assign(e, { sfx: undefined, shake: 0 })); s.cam(0, { x: -300, z: 0.46, fl: 0.8 }); s.cam(4, { x: 300, z: 0.46, fl: 0.8, k: 0.01 }); K.done(); } });

  // ------------------------------------------------------------------ the dark room
  const GX = 1330;
  Q.scene({ id: 'room', len: 290, place: 'dark', fade: [22, 0],
    look: { sx: 60, scr: (d) => 1 - 0.25 * ramp(d, 126, 150), show: (d) => (d < 214 ? ['watch', d] : ['street', Math.max(0, d - 230)]), gate: (d) => ramp(d, 146, 168) * (1 - ramp(d, 226, 240)), gateX: GX, lit: (d) => 0.5 * ramp(d, 126, 132) * (1 - ramp(d, 236, 262)), px: -1050, pgap: 3400 },
    order: ['BRUTE', 'REAPER', 'TWIN', 'WHEEL', 'FOUR', 'VILLAIN', 'RAVEN'],
    make: (s) => {
      ['BRUTE', 'REAPER', 'TWIN', 'WHEEL', 'FOUR'].forEach((n, i) => { const y = n === 'WHEEL' ? 60 : 0, a = s.actor(n, { x: [-1950, -1430, 2080, 2560, 3040][i], f: i < 2 ? 1 : -1, pose: 'standTall', y, q: 0.5, tint: () => ['#1a1014', 0.66] }); for (let k = 1; k < 10; k++) a.to(k * 30 + i * 3, 'standTall', { y: y ? y + 14 * hs(k, i) : 0, e: 'e', add: { n: 4 * hs(k, i + 4), a: 1.5 * hs(k, i + 8) } }); });
      const v = s.actor('VILLAIN', { x: -760, f: 1, pose: 'standTall' }), r = s.actor('RAVEN', { as: 'CLOAK', x: 640, f: -1, pose: 'kneel', shed: 130, show: [0, 234], clip: () => [1, GX], sword: () => ({ a: 0 }) });
      const KN = { set: { R: [62, 0.8] } };
      v.keep(30); v.to(56, 'standTall', { e: 'e', add: { n: -4 } }); v.to(70, 'point', { e: 'e', add: { h: 4 }, set: { r: 50, l: -56, R: [86, 0.96] } }); v.keep(92, { e: 's' }); v.to(108, 'standTall', { e: 'e' }); for (let k = 1; k < 7; k++) v.to(108 + k * 28, 'standTall', { e: 'e', add: { n: k > 3 ? -6 : 4 * hs(k, 2), a: 1.4 * hs(k, 5) } });
      r.to(20, 'kneel', { ...KN, add: { n: 3 }, e: 'e' }); r.to(44, 'kneel', { ...KN, add: { n: -2, a: -2 }, e: 'e' }); r.to(66, 'kneel', { ...KN, add: { n: 5 }, e: 'e' }); r.to(78, 'kneel', { ...KN, add: { n: -22, a: -6 }, e: 'e' });
      r.to(96, 'low', { m: 10, e: 'e', set: { R: [66, 0.7] } }); r.to(108, 'standTall', { m: 0, e: 'e', set: { R: [30, 0.8] } }); r.to(118, 'gather', { m: 0, e: 'e' }); r.to(126, 'gather', { m: 0, add: { h: -22, a: 8 }, e: 's' });
      r.to(130, 'castUp', { m: 0, e: 'q' }); r.to(140, 'cast', { m: 0, e: 's' }); r.to(152, 'standTall', { m: 0, e: 'e' }); r.to(166, 'standTall', { f: 1, m: 0, e: 'e' }); r.walk(174, 4, 7, 236, { a: { add: { h: 4 } } }); r.to(236, 'stepA', { m: 120, e: 'l' });
      s.fx(129, 'shards', { at: 'RAVEN.C', col: '#1d1417', dark: '#140d10', lit: '#4a2026', k: 34, pow: 1.5, z: 1.9, n: 20, spread: 170, hh: 160, shake: 12, sfx: 'cloak' }); s.fx(130, 'aura', { at: 'RAVEN.P', n: 30, pow: 1.15, col: '#8e1420', lit: '#e2434a', dark: '#3a0a10' }); s.fx(130, 'ring', { at: 'RAVEN.P', y: 0, flat: 1, r1: 620, col: '#c3202e' }); s.fx(130, 'dust', { at: 'RAVEN.P', y: 0, pow: 1.6 }); s.fx(130, 'shards', { at: 'RAVEN.hR', col: '#4b3a3e', dark: '#241c1f', lit: '#b3222d', k: 9, pow: 1.1, dir: 60, spread: 60, n: 16 }); s.stop(130, 2);
      s.fx(146, 'sound', { sfx: 'gate', at: [GX, -400] }); s.fx(150, 'shake', { shake: 5 }); s.fx(158, 'shake', { shake: 4 }); s.fx(231, 'sound', { sfx: 'gateout', at: [GX, -400] });
      s.cam(0, { x: 60, z: 1.32, fl: 1.22 }); s.cam(16, { x: -60, z: 0.6, fl: 0.84, k: 0.05, kz: 0.045 }); s.cam(84, { x: 140, z: 0.72, fl: 0.83, k: 0.08, kz: 0.05 }); s.cam(128, { x: 560, z: 0.8, fl: 0.83, k: 0.2, kz: 0.16 }); s.cam(146, { x: 830, z: 0.62, fl: 0.84, k: 0.09, kz: 0.07 }); s.cam(232, { x: -300, z: 0.66, fl: 0.84, k: 0.1, kz: 0.06 }); s.cam(256, { path: (t, p) => { const u = ramp(t, 256, 290), k = Math.pow(u, 1.15), z = Math.exp((1 - k) * Math.log(p.z) + k * Math.log(8.7)), q = (v) => 1 / (1 / v + 0.5), c0 = p.fl * 1080 - 668 * q(p.z); return { x: p.x + (60 - p.x) * ramp(t, 256, 274), z, fl: (c0 + (540 - c0) * u + 668 * q(z)) / 1080 }; } });      // into the screen until it fills the picture
    } });

  // ------------------------------------------------------------------ the street. The first 60 drawings are only seen on the screen
  const T = 60;
  Q.scene({ id: 'street', len: T + 150, from: T, place: 'street',
    look: { day: (d) => 1 - ramp(d, T + 52, T + 78), red: (d) => 0.72 * ramp(d, T + 54, T + 84), lights: (d) => (d < T + 60 ? 0.92 : h(Math.floor(d / 3), 5) > 0.4 ? 0.8 : 0.25), float: (d) => ramp(d, T + 92, T + 126),
      cars: [{ x: -3300, v: 26, col: '#7d8699', stop: T + 68 }, { x: 4100, v: -23, col: '#97745f', far: 1, stop: T + 74 }, { x: -5200, v: 27, col: '#5e7a80', stop: T + 72 }, { x: 2100, v: -24, col: '#76697f', far: 1 }, { x: -1500, v: 25, col: '#8c8f86' }] },
    order: ['c1', 'c5', 'c3', 'c7', 'c0', 'c2', 'c4', 'c6'],
    make: (s) => {
      const st = { A: 'strollA', B: 'strollB' }, W = [[-760, 1, 5, 0], [-1500, -1, 6, 0.34], [330, 0, 0, 0.2], [-300, 1, 6, 0.28], [560, 0, 0, 0.2], [1900, 1, 7, 0.44], [1130, -1, 5, 0], [-1000, -1, 7, 0.5]], q0 = {};      // where each of them stands when the light changes, direction, pace, depth
      W.forEach(([x, dir, q, deep], i) => { const id = 'c' + i, ts = T + 62 + [0, 9, 4, 13, 6, 16, 3, 11][i], a = s.actor(id, { as: 'CIV' + i, x: x - (dir ? dir * 158 * (Q.CAST['CIV' + i].s || 1) * Math.floor((ts - 4 - i % 3) / (2 * q)) : 0), f: dir || (i === 2 ? 1 : -1), pose: dir ? 'strollB' : 'talkA', q: deep, scared: (t) => t > T + 76 }); q0[id] = a; const stop = ts;
        if (dir) { const n = Math.floor((stop - 4 - i % 3) / (2 * q)); a.walk(4 + i % 3, n, q, 158 * a.s, st); } else for (let k = 1; k * 13 < stop - 4; k++) a.to(k * 13 + (i === 4 ? 6 : 0), (k + (i === 4)) % 2 ? 'talkB' : 'talkA', { e: 'e', add: { n: 4 * hs(k, i) } });
        a.to(stop + 6, 'lookUp', { f: 1, m: 0, e: 'e' }); a.to(stop + 20, 'lookUp', { m: 0, e: 's', add: { n: -5, a: -2 } }); a.to(stop + 28, 'gasp', { m: -30, e: 'q' });
        const run = [0, 1, 6, 7].includes(i), t = stop + 34 + (i % 3) * 3; if (run) { a.to(t, 'cower', { f: i === 6 ? 1 : -1, m: 0, e: 'e', turnAt: 0.2 }); a.run(t + 4, 9, 250, { a: { set: { R: [130, 0.7], L: [60, 0.7] } } }); } else { a.to(t, 'gasp', { m: -40, e: 'e', add: { h: -20 } }); a.to(t + 10, 'cower', { m: -20, e: 'e' }); a.to(t + 20, 'cower', { m: -10, add: { h: -14, n: 6 }, e: 'e' }); a.to(t + 32, 'cower', { m: -6, add: { h: 6, n: -8 }, e: 'e' }); } });
      s.fx(T + 54, 'sound', { sfx: 'dark', at: [0, -900] }); for (let i = 0; i < 27; i++) s.fx(T + 66 + i * 3, 'shake', { shake: 4 + 4 * h(i, 2), at: [0, 0], ...(i % 9 === 0 ? { sfx: 'quake', pow: 0.8 + i / 40 } : {}) }); for (const [d, x] of [[T + 68, -200], [T + 72, -900], [T + 74, 900]]) s.fx(d, 'sound', { sfx: 'brake', at: [x, 0] }); s.fx(T + 80, 'sound', { sfx: 'crowd', at: [0, -300] });
      s.cam(0, { x: 0, z: 0.6, fl: 0.8 }); s.cam(T + 6, { x: 140, z: 0.68, fl: 0.81, k: 0.03, kz: 0.02 }); s.cam(T + 74, { x: 160, z: 0.6, fl: 0.84, k: 0.05, kz: 0.05 }); s.cam(T + 134, { x: 160, z: 0.6, fl: 1.9, k: 0.05, kz: 0.05 });
    } });

  // ------------------------------------------------------------------ above the city
  const gateSky = (D, fy) => { const { c, d } = D, z = D.cam.z / 0.5, x = Q.W / 2 - D.cam.x * D.cam.z, y = fy - 960 * D.cam.z; Q.gate(c, x, y, 310 * z, ramp(d, 2, 16) * (1 - ramp(d, 44, 48)), d); for (let i = 0; i < 5; i++) { const t0 = 14 + i * 6, a = d - t0; if (a < 0 || a > 4) continue; let px = x + (i - 2) * 60 * z, py = y; const tx = x + (i - 2) * 430 * z; c.beginPath(); c.moveTo(px, py); for (let j = 1; j <= 7; j++) c.lineTo(px + (tx - px) * j / 7 + 46 * z * hs(j, d * 5 + i), py + (fy - 200 * z - py) * j / 7); c.lineJoin = 'round'; c.lineWidth = 13 * z * (1 - a / 6); c.strokeStyle = '#a81f2c'; c.stroke(); c.lineWidth = 4.5 * z; c.strokeStyle = '#ffd0c8'; c.stroke(); } };
  Q.scene({ id: 'sky', len: 110, place: 'skyline', look: { red: 0.8, sky: gateSky, quake: (d) => (d > 12 ? 3.5 * (d < 80 ? 1 : 0.5) : 0), dmg: (d) => 0.16 * ramp(d, 46, 60), smoke: (d) => 0.3 * ramp(d, 60, 100) },
    make: (s) => {
      const r = s.actor('RAVEN', { s: 0.42, x: 0, f: 1, pose: 'floatWide', y: 640, show: [49, 1e9] }); r.to(52, 'gather', { y: 690, e: 'e', set: { r: [40, 0.7], l: [10, 0.76] } }); r.to(62, 'floatWide', { y: 690, e: 'q', add: { a: -8, n: -10 } }); r.to(80, 'floatWide', { y: 676, e: 'e', add: { n: 4 } }); r.to(98, 'float', { y: 664, e: 'e', add: { n: 12 } }); r.to(112, 'float', { y: 640, e: 'e', add: { n: 16 } });
      s.fx(2, 'sound', { sfx: 'gate', at: [0, -800], pow: 1.2 }); for (let i = 0; i < 5; i++) s.fx(14 + i * 6, 'shake', { at: [(i - 2) * 400, -400], sfx: 'bolt', shake: 5 });
      s.fx(45, 'burst', { at: [0, -900], r1: 500, n: 22, ...RED, smoke: '#4a3338', shake: 26, sfx: 'boom', pow: 1.5 }); s.fx(45, 'ring', { at: [0, -830], r1: 1500, col: '#ffc9c0' }); s.fx(47, 'ring', { at: [0, -830], r1: 2100, col: '#c3202e' }); s.fx(62, 'ring', { at: [0, -800], r1: 420, col: '#c3202e', sfx: 'power' }); s.stop(45, 2);
      s.cam(0, { path: (t) => { const u = ramp(t, 40, 58), v = ramp(t, 58, 112); return { x: 60 * (1 - u), z: 0.44 + 0.03 * ramp(t, 0, 40) + 0.42 * u + 0.12 * v, fl: 0.95 + 0.28 * u + 0.16 * v, r: 0.02 * u * (1 - v) }; } });
    } });

  // ------------------------------------------------------------------ he comes down
  Q.scene({ id: 'landing', len: 170, place: 'plaza', look: { red: 0.72, dmg: (d) => 0.05 + 0.1 * ramp(d, 88, 96), float: (d) => ramp(d, 6, 40) * (1 - 0.6 * ramp(d, 96, 130)), smoke: 0.15 },
    order: ['c0', 'c3', 'c5', 'RAVEN', 'c2', 'c6'],
    make: (s) => {
      const r = s.actor('RAVEN', { x: 0, f: 1, pose: 'floatWide', y: 1560 }); [[16, 1330, -4], [34, 1040, 6], [52, 740, -2], [70, 420, 6]].forEach(([d, y, n], i) => r.to(d, i % 2 ? 'float' : 'floatWide', { y, e: 'l', add: { n, a: i % 2 ? 2 : -3 } })); r.to(84, 'fallLand', { y: 150, e: 'l' }); r.to(90, 'land', { y: 0, e: 'n' }); r.to(98, 'land', { m: 0, add: { h: -20, a: 6 }, e: 's' }); r.to(112, 'land', { m: 0, add: { h: -10, n: 10 }, e: 's' }); r.to(130, 'standTall', { m: 0, e: 'e', add: { n: 14 } }); r.to(146, 'standTall', { m: 0, e: 'e', add: { n: -8 } }); r.to(158, 'cast', { m: 0, e: 'e', add: { h: 40 }, set: { R: [58, 0.9], L: [-58, 0.9] } }); r.to(172, 'cast', { m: 0, e: 's', add: { h: 30 }, set: { R: [64, 0.92], L: [-64, 0.92] } });
      s.fx(90, 'dust', { at: [0, 0], pow: 2.6, shake: 26, sfx: 'slam' }); s.fx(90, 'crack', { at: [0, 40], flat: 1, r1: 420 }); s.fx(90, 'ring', { at: [0, 20], flat: 1, r1: 1100 }); s.fx(90, 'smoke', { at: [0, -60], pow: 1.2 }); s.fx(90, 'shards', { at: [0, -20], col: '#6a6f7d', dark: '#3f434f', lit: '#9aa0af', k: 18, pow: 1.4, spread: 70, n: 20 }); s.stop(90, 3); for (let i = 0; i < 12; i++) s.fx(8 + i * 7, 'shake', { at: [0, 0], shake: 3 + 3 * h(i, 5), ...(i % 5 === 0 ? { sfx: 'quake', pow: 0.6 } : {}) });
      [[0, -1420, 1, 0.34], [3, 640, -1, 0.36], [5, 2050, -1, 0.46], [2, -640, 1, 0], [6, 1160, -1, 0]].forEach(([i, x, f, q], j) => { const a = s.actor('c' + i, { as: 'CIV' + i, x, f, pose: 'lookUp', q, scared: () => 1 }); a.to(12 + j * 2, 'lookUp', { m: 0, e: 'e', add: { n: -4 } }); a.to(34 + j * 3, 'gasp', { m: -40, e: 'e' }); a.to(56 + j * 2, 'gasp', { m: -50, e: 'e', add: { h: -14 } }); a.to(78 + j, 'cower', { m: -30, e: 'e' }); a.to(92, 'cower', { m: -20, y: 0, e: 'q', add: { h: -40 } }); const t = 102 + j * 5; a.to(t, 'runB', { f: -f, m: 0, e: 'e', turnAt: 0.2, set: { r: 40, l: '-.9' } }); a.run(t + 3, 8, 270, { a: { set: { R: [130, 0.7], L: [60, 0.7] } } }); });
      s.fx(100, 'sound', { sfx: 'crowd', at: [600, -300] });
      s.cam(0, { path: (t) => { const u = ramp(t, 60, 96), v = ramp(t, 112, 168); return { x: 0, z: 0.56 + 0.06 * u + 0.4 * v, fl: 0.97 - 0.12 * u - 0.01 * v, r: -0.014 * (1 - u) }; } });
    } });
})();
