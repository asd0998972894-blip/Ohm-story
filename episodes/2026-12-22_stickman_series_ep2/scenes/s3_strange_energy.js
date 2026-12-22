/* 01:10 - 01:50  Dusk. Something of him is still in the crater. RED puts out a hand. */
(function () {
  'use strict';
  const X = Series, EP = window.EP, F = X.fx, P = X.pw, U = X.wu, { pr, lerp, clamp, noise1, h, hs, E, env, key, TAU, rgba, mixc } = X, TEN = EP.TEN, VX = EP.VX;
  const DUSK = EP.light('dusk', 'dusk', 0), PAL = { rock: '#2a2e58', rockEdge: '#0e1130', dust: '#8f8fc8', dustEdge: '#3a3c78' };
  const ST = (o = {}) => Object.assign(EP.wreck({ wind: 0.45, stars: 1, rim: ['#b9b4ff', 0.6, -7, -7, 3], ash: [36, '#8d95d8', 26], pal: PAL }), DUSK, o);
  const veil = (D, a = 0.4) => U.vignette(D, a, '#070822');
  const glowUp = (D, x, y, r, a, col = '#b8102e') => { if (!D.G) U.soft(D.c, x, y, r, r * 0.8, col, a); };
  // the crater floor glows a little under the motes
  const pit = (D, t, k = 1) => glowUp(D, VX, -120, 620, 0.22 * k + 0.05 * Math.sin(t * 2));
  // far camp fires of the others: they sit further back on the field
  const camp = (D, t) => { if (D.G) return; };

  // ============================================================== 70.0 - 74.2  the others rest. RED sees something in the crater.
  {
    const notice = 1.7, x0 = -760, actors = {
      BLUE: { f: -1, idle: 1.4, aura: 0.4, keys: [[0, 'sit', -1560], [9, 'sit', -1560]] }, ORANGE: { f: 1, idle: 1.4, aura: 0.45, keys: [[0, 'sit', -1980], [9, 'sit', -1980]] }, WHITE: { f: -1, idle: 1.4, aura: 0.4, keys: [[0, 'weary', -1230], [2, 'wearyUp', -1230], [9, 'wearyUp', -1230]] },
      RED: { f: -1, idle: 1.3, aura: (t) => 0.45 + 0.1 * noise1(t * 5), keys: [[0, 'wearyUp', x0], [notice, 'wearyUp', x0], [notice + 0.45, 'lookDown', x0, 0, 0, null, { f: 1 }], [2.7, 'wearyUp', x0, 0, 0, null, { f: 1 }], [4.6, 'wearyUp', x0 + 330, 0, 0, 'linear', { f: 1, gait: 'walk' }]] } };
    X.scene({ id: 'c1', t0: 70.0, t1: 74.2, world: 'ruins', order: ['ORANGE', 'BLUE', 'WHITE', 'RED'], actors, hits: [], sfx: [[0, 'windnight', 1], [notice - 0.1, 'motes', 1], [2.9, 'footlight', 0.8], [3.5, 'footlight', 0.8], [4.05, 'footlight', 0.8]],
      cams: [[0, { x: -960, y: -520, z: 0.52 }, { x: -600, y: -430, z: 0.66 }, 'sm']], stage: ST(),
      back: (D, t) => { pit(D, t); EP.swarm(D, VX, -270 - 20 * Math.sin(t), 26, 200, 130, t + 50, { size: 1.2 }); if (!D.G) { const c = D.c; c.save(); c.globalCompositeOperation = 'lighter'; U.soft(c, -1760, -60, 620, 300, '#ff9a4a', 0.4 + 0.06 * noise1(t * 9)); c.restore(); } for (let i = 0; i < 5; i++) F.flame(D, -1760 + 28 * (i - 2), 4, 130 - 26 * Math.abs(i - 2), 46, 'ORANGE', i + 2); },
      front: (D, t) => EP.lens(D, '#0c0e2a', 5, 5, 60), over: (D, t) => { F.flash(D, 0.0, '#000'); veil(D); } });
  }

  // ============================================================== 74.2 - 79.4  down into the crater
  {
    const x0 = -330, x1 = 20, T = 3.7, dip = (t) => 34 * pr(t, 1.4, 2.6, 'sm'), S1 = EP.steps(x0, x1, 0, T, 0.8), actors = { RED: { f: 1, idle: 1.4, aura: (t) => 0.45 + 0.1 * noise1(t * 5), xf: (t) => ({ y: dip(t) }), keys: [[0, 'wearyUp', x0], [T, 'wearyUp', x1, 0, 0, 'linear', { gait: 'sneak' }], [T + 0.7, 'lookDown', x1], [6, 'lookDown', x1]] } };
    X.scene({ id: 'c2', t0: 74.2, t1: 79.4, world: 'ruins', actors, hits: [], sfx: S1.map(([a]) => [a, 'footlight', 0.8]).concat([[0.4, 'motes', 1], [3.4, 'motesnear', 1]]),
      cams: [[0, { x: 60, y: -420, z: 0.72, r: 0.01 }, { x: 130, y: -330, z: 0.98, r: -0.01 }, 'sm']], stage: ST(),
      back: (D, t) => { pit(D, t); EP.swarm(D, VX, -290, 30, lerp(200, 170, pr(t, 3, 5)), 130, t + 54, { size: 1.3 }); }, front: (D, t) => EP.lens(D, '#0c0e2a', 7, 5, 60), over: (D) => veil(D) });
  }

  // ============================================================== 79.4 - 84.2  they are alive: they move the way his hand moves
  const HX = 60; // where RED stands from now on
  {
    const path = (t) => [key(t, [[0, HX + 150], [1.1, HX + 172], [2.0, HX + 150], [3.0, HX + 178], [4.8, HX + 168]]), key(t, [[0, -300], [1.1, -470], [2.0, -250], [3.0, -430], [4.8, -400]])];
    const actors = { RED: { f: 1, idle: 1.2, aura: (t) => 0.45 + 0.1 * noise1(t * 5), reach: [['R', path, (t) => pr(t, 0, 0.5, 'sm')]], keys: [[0, 'wearyUp', HX], [5, 'wearyUp', HX]], xf: () => ({ y: 34 }) } };
    X.scene({ id: 'c3', t0: 79.4, t1: 84.2, world: 'ruins', actors, hits: [], sfx: [[0.3, 'motesnear', 1], [1.5, 'motesnear', 0.8], [2.6, 'motesnear', 0.9], [3.2, 'orbform', 1]],
      cams: [[0, { x: 200, y: -350, z: 1.26, r: 0.015 }, { x: 212, y: -370, z: 1.6, r: -0.015 }, 'sm']], stage: ST({ ash: [20, '#8d95d8', 26] }),
      back: (D, t) => pit(D, t), front: (D, t) => { const p = path(Math.max(0, t - 0.22)), k = pr(t, 3.1, 4.7); EP.swarm(D, p[0] + 125, p[1] - 6, 34, 105, 110, t * 1.3 + 60, { size: 1.05, pull: [p[0] + 112, p[1] - 14, k], r: 22 }); EP.darkOrb(D, p[0] + 112, p[1] - 14, 30 * pr(t, 3.7, 4.7, 'back'), t); }, over: (D) => veil(D, 0.5) });
  }

  // ============================================================== 84.2 - 88.6  the first touch
  const ORB = [HX + 196, -384];
  {
    const touch = 2.85, tip = (t) => { const u = key(t, [[0, 0.2], [1.2, 0.62], [1.7, 0.5], [touch, 1]]); return [lerp(HX + 96, ORB[0] - 24, u), lerp(-352, ORB[1] + 6, u) + 3 * noise1(t * 5)]; };
    const actors = { RED: { f: 1, idle: 0.8, aura: (t) => 0.5 + 0.12 * noise1(t * 6), reach: [['R', tip, () => 1]], keys: [[0, 'wearyUp', HX], [5, 'wearyUp', HX]], xf: () => ({ y: 34 }) } };
    X.scene({ id: 'c4', t0: 84.2, t1: 88.6, world: 'ruins', actors, hits: [], quakes: [[touch, 4.6, 10]], sfx: [[0.2, 'heart', 0.9], [1.15, 'heart', 1], [touch - 0.12, 'silence', 1], [touch, 'touch', 1], [touch + 0.15, 'surge', 1]],
      cams: [[0, { x: ORB[0] - 40, y: ORB[1] - 10, z: 2.0, r: -0.02 }, { x: ORB[0] - 30, y: ORB[1], z: 2.75, r: 0.01 }, 'sm'], [touch + 0.75, { x: 110, y: -420, z: 1.25, r: 0.02 }, { x: 100, y: -400, z: 1.1, r: -0.02 }, 'sm']], stage: ST({ ash: [12, '#8d95d8', 26] }),
      back: (D, t) => pit(D, t), front: (D, t) => { const a = t - touch; EP.swarm(D, ORB[0], ORB[1], 12, 90, 70, t * 1.6 + 60, { size: 0.7, a: 1 - pr(a, 0, 0.4) }); EP.darkOrb(D, ORB[0], ORB[1], (30 + 3 * Math.sin(t * 7)) * (1 - pr(a, 0.35, 0.8)), t * (1 + pr(t, 1.5, touch)), pr(a, -0.05, 0.1)); if (a > 0) { F.shock(D, ORB[0], ORB[1], a, 520, 'RED', { dur: 0.6 }); const A = D.sc.actors.RED, w = X.joints(A, D.sc.warp(t)); EP.armVein(D, w, 'R', pr(a, 0.08, 1.1, 'sm'), t); if (!D.G) for (let i = 0; i < 5; i++) { const fr = Math.floor(t * 20), an = h(fr, i) * TAU; F.bolt(D, ORB[0], ORB[1], ORB[0] + Math.cos(an) * 190, ORB[1] + Math.sin(an) * 190, 6, i % 2 ? 'RED' : 'VBLACK', { seed: i, n: 5 }); } } },
      over: (D, t) => { F.flash(D, 0.85 * env(t, touch, touch + 0.36, 0.01, 0.34), '#ffd9df'); veil(D, 0.5); } });
  }

  // ============================================================== 88.6 - 95.0  it runs into him. The ground answers.
  const f1 = (t) => ({ k: key(t, [[0, 0.5], [0.8, 1.2], [4.3, 1.5], [6.4, 1.15]]), c: clamp(0.36 + 0.34 * noise1(t * 1.7, 4) - 0.1 * Math.sin(t * 6), 0.05, 0.75) });
  const burst = (D, t, k) => { const c = D.c; for (let i = 0; i < 11; i++) { const an = -Math.PI * (0.05 + 0.9 * (i + 0.5) / 11), L = (500 + 380 * h(i, 2)) * k; if (D.G) { c.strokeStyle = `rgba(255,30,70,${0.5 * k})`; c.lineWidth = 30; c.beginPath(); c.moveTo(HX, -300); c.lineTo(HX + Math.cos(an) * L, -300 + Math.sin(an) * L); c.stroke(); } } if (!D.G) { F.crack(c, HX, 34, 1500 * k, 31, 1, 24, '#07030f', 0.15, 15); F.crack(c, HX, 34, 1480 * k, 31, 1, 12, '#ff1744', 0.15, 15); F.crack(c, HX, 34, 1460 * k, 31, 1, 4.5, '#ffd9df', 0.15, 15); } else { c.fillStyle = `rgba(255,23,68,${0.5 * k})`; c.beginPath(); c.ellipse(HX, 40, 1200 * k, 170 * k, 0, 0, TAU); c.fill(); } };
  const lift = (D, t, k, n = 26, w = 1500) => { if (D.G) { for (let i = 0; i < n; i += 2) { const u = pr(k, 0.5 * h(i, 5), 0.5 * h(i, 5) + 0.5, 'out'), x = HX + w * hs(i, 1), y = 30 - u * (120 + 620 * h(i, 2)); D.c.fillStyle = 'rgba(255,23,68,0.4)'; D.c.beginPath(); D.c.arc(x, y, 26 * u, 0, TAU); D.c.fill(); } return; } for (let i = 0; i < n; i++) { const u = pr(k, 0.5 * h(i, 5), 0.5 * h(i, 5) + 0.5, 'out'), x = HX + w * hs(i, 1), y = 30 - u * (120 + 620 * h(i, 2)) + 16 * Math.sin(t * 2.2 + i) * u; F.rock(D.c, x, y, 16 + 40 * h(i, 3), i, i + t * hs(i, 4) * 1.6 * u, '#23264e', u > 0.1 ? '#ff4a66' : '#0e1130'); } };
  {
    const A = EP.awk(f1), actors = { RED: Object.assign({ f: 1, idle: 1, aura: 1.1, keys: [[0, 'stagger', HX], [0.5, 'armShake', HX - 10], [1.6, 'headHold', HX - 20], [2.6, 'armShake', HX - 20, 0, 0, null, { idle: 3 }], [3.3, 'headHoldUp', HX - 10, 0, 0, null, { idle: 3 }], [4.6, 'allOut', HX - 10], [6.6, 'allOut', HX - 10, 0, 0, null, { idle: 3 }]], xf: (t) => ({ y: 34 - 70 * pr(t, 3.6, 4.8, 'sm') + 6 * noise1(t * 22) }) }, A) };
    X.scene({ id: 'c5', t0: 88.6, t1: 95.0, world: 'ruins', actors, hits: [[3.45, 2, HX, -300, 'RED', { nofx: 1, nostop: 1, mute: 1, shake: 1.5 }]], quakes: [[0, 3.4, 9], [3.4, 6.4, 17]], sfx: [[0, 'surgeloop', 1], [0.2, 'quake', 0.7], [1.5, 'glitch', 0.8], [2.7, 'glitch', 0.9], [3.45, 'surgebig', 1], [3.5, 'quake', 1], [5.2, 'glitch', 0.8]],
      cams: [[0, { x: 90, y: -360, z: 1.05, r: 0.015 }, { x: 80, y: -380, z: 0.94, r: -0.015 }, 'sm'], [3.4, { x: 60, y: -470, z: 0.62, r: 0.02 }, { x: 60, y: -560, z: 0.44, r: -0.01 }, 'out']],
      stage: (t) => ST({ red: 0.12 + 0.2 * pr(t, 3.4, 4), ash: [36, '#ff8a9a', -90] }),
      back: (D, t) => { glowUp(D, HX, -300, 1500, 0.3 + 0.2 * pr(t, 3.4, 4)); burst(D, t, pr(t, 0, 0.9, 'out') * 0.5 + 0.5 * pr(t, 3.4, 3.9, 'out')); F.shock(D, HX, 10, t - 3.45, 1700, 'RED', { dur: 0.7, flat: 0.14 }); }, front: (D, t) => { lift(D, t, 0.45 * pr(t, 0.3, 2.4) + 0.55 * pr(t, 3.4, 5)); for (const sg of [-1, 1]) F.dust(D, HX + sg * (240 + 900 * pr(t, 3.45, 4.6, 'out')), 24, t - 3.45, 9, 230, 5 + sg, [74, 72, 128]); }, over: (D, t) => { F.flash(D, 0.5 * env(t, 3.44, 3.75, 0.01, 0.3), '#ffb3bf'); veil(D, 0.4); } });
  }

  // ============================================================== 95.0 - 99.0  the others come running
  {
    const f2 = (t) => ({ k: 1.3 + 0.2 * noise1(t * 3), c: clamp(0.35 + 0.35 * noise1(t * 1.9, 9), 0.05, 0.75) }), run = { ORANGE: [-2150, -620], BLUE: [-1850, -420], WHITE: [-2500, -840], GREEN: [-2750, -1060], CYAN: [2050, 480], PURPLE: [2400, 690], VOID: [2750, 920], YELLOW: [-3050, -1290], MAGENTA: [3050, 1150] }, actors = {};
    Object.keys(run).forEach((id, i) => { const [a, b] = run[id], stop = 1.55 + 0.1 * (i % 5); actors[id] = { foe: HX, lane: i % 2 ? 26 : -14, idle: 1.3, aura: 0.55, keys: [[0, 'stance', a], [stop, 'stance', b, 0, 0, 'linear', { gait: 'run' }], [stop + 0.25, 'land', b + Math.sign(b - a) * 40], [stop + 0.75, i % 3 === 0 ? 'stopSign' : 'guard', b + Math.sign(b - a) * 40], [4.4, i % 3 === 0 ? 'stopSign' : 'guard', b + Math.sign(b - a) * 40]] }; });
    actors.RED = Object.assign({ f: 1, idle: 2, aura: 1.1, keys: [[0, 'allOut', HX - 10], [1.6, 'headHoldUp', HX - 10], [2.4, 'headHold', HX], [3.4, 'stagger', HX], [4.2, 'headHold', HX]], xf: (t) => ({ y: -36 + 70 * pr(t, 1.7, 2.3, 'in2') + 6 * noise1(t * 22) }) }, EP.awk(f2));
    X.scene({ id: 'c6', t0: 95.0, t1: 99.0, world: 'ruins', order: Object.keys(run).concat('RED'), actors, hits: [], quakes: [[0, 4, 9]], sfx: [[0, 'surgeloop', 0.9], [0.1, 'runin', 1], [1.6, 'skid', 0.8], [2.6, 'glitch', 0.8]],
      cams: [[0, { x: 40, y: -560, z: 0.42, r: -0.01 }, { x: 40, y: -430, z: 0.6, r: 0.01 }, 'sm']], stage: ST({ red: 0.26, ash: [36, '#ff8a9a', -90] }), back: (D, t) => { glowUp(D, HX, -300, 1500, 0.45); burst(D, t, 1); }, front: (D, t) => { lift(D, t + 6, 1); }, over: (D) => veil(D, 0.4) });
  }

  // ============================================================== 99.0 - 104.2  he drops to a knee. It goes inside.
  {
    const sink = [0.9, 2.5], f3 = (t) => ({ k: key(t, [[0, 1.3], [sink[0], 1.45], [sink[1], 0.3], [3.2, 0.1], [5.4, 0.1]]) + 0.5 * EP.flick([3.35, 4.3])(t), c: clamp(0.45 + 0.4 * pr(t, 1, 2.6) - 0.85 * EP.flick([3.35, 4.3])(t), 0, 1) }), actors = {}, W8 = { BLUE: [-420, 'stopSign'], ORANGE: [-640, 'guard'], CYAN: [500, 'guard'], PURPLE: [720, 'stance'] };
    for (const id in W8) actors[id] = { foe: HX, lane: -20, idle: 1.4, aura: 0.5, keys: [[0, W8[id][1], W8[id][0]], [2.7, W8[id][1], W8[id][0]], [3.5, 'weary', W8[id][0]], [6, 'weary', W8[id][0]]] };
    actors.RED = Object.assign({ f: 1, idle: 1.3, aura: (t) => key(t, [[0, 1.1], [2.5, 0.6]]), keys: [[0, 'stagger', HX], [0.45, 'oneKnee', HX - 6, 0, 0, 'in2'], [1.6, 'oneKnee', HX - 6, 0, 0, null, { idle: 3 }], [2.7, 'oneKnee', HX - 6], [3.1, 'kneelReach', HX - 6], [5.4, 'kneelReach', HX - 6]], xf: () => ({ y: 34 }), reach: [['R', (t) => [HX + 118 + 6 * noise1(t * 16), -330 + 5 * noise1(t * 18, 3)], (t) => pr(t, 2.8, 3.3, 'sm')]] }, EP.awk(f3));
    X.scene({ id: 'c7', t0: 99.0, t1: 104.2, world: 'ruins', order: ['ORANGE', 'BLUE', 'CYAN', 'PURPLE', 'RED'], actors, hits: [[0.45, 1, HX, 30, 'RED', { nofx: 1, nostop: 1, mute: 1 }]], quakes: [[0, 1.6, 8]], sfx: [[0.42, 'kneedown', 1], [sink[0], 'absorb', 1], [2.6, 'silence', 1], [2.75, 'heart', 1], [3.35, 'glitch', 0.6], [4.3, 'glitch', 0.6]],
      cams: [[0, { x: 60, y: -350, z: 0.84, r: 0.01 }, { x: 70, y: -300, z: 1.06, r: -0.005 }, 'sm'], [2.75, { x: HX + 60, y: -330, z: 1.75, r: -0.02 }, { x: HX + 74, y: -345, z: 2.05, r: 0.01 }, 'sm']],
      stage: (t) => ST({ red: 0.26 * (1 - pr(t, 1, 2.6)), ash: [36, X.mixc('#ff8a9a', '#8d95d8', pr(t, 1, 2.6)), lerp(-90, 26, pr(t, 1, 2.6))] }),
      back: (D, t) => { const k = 1 - pr(t, sink[0], sink[1], 'sm'); glowUp(D, HX, -300, 1500, 0.45 * k); burst(D, t, k); if (t > sink[0] && t < sink[1] + 0.2) { const c = D.c; for (let i = 0; i < 40; i++) { const u = (t * 1.5 + h(i, 1)) % 1, e = u * u, a = h(i, 2) * TAU, d = 900 * (1 - e), px = HX + Math.cos(a) * d, py = -260 + Math.sin(a) * d * 0.6; if (py > 60) continue; EP.mote(D, px, py, 9 * (1 - 0.6 * e) * Math.min(1, u * 4)); } void c; } },
      front: (D, t) => { const k = 1 - pr(t, 1.3, 2.2, 'in2'); if (k > 0.02) lift(D, t + 10, k); else if (!D.G) for (let i = 0; i < 26; i++) F.rock(D.c, HX + 1500 * hs(i, 1), 30, 16 + 40 * h(i, 3), i, i, '#23264e', '#0e1130'); for (const x of [-900, -420, 380, 860]) F.dust(D, HX + x, 24, t - 2.2, 7, 190, 6 + x % 5, [74, 72, 128]); }, over: (D) => veil(D, 0.45) });
  }

  // ============================================================== 104.2 - 110.0  he does not understand it. Not here. He looks at the horizon.
  {
    const f4 = (t) => ({ k: 0.08 + 0.55 * EP.flick([1.15])(t), c: clamp(0.9 - 0.9 * EP.flick([1.15])(t), 0, 1) }), fly = 3.55, actors = {}, W9 = { BLUE: -330, ORANGE: -600, WHITE: -860, GREEN: -1120, CYAN: 640, PURPLE: 900, VOID: 1160, YELLOW: -1380, MAGENTA: 1420 };
    Object.keys(W9).forEach((id, i) => { const x = W9[id]; actors[id] = { f: x < HX ? 1 : -1, lane: i % 2 ? 20 : -16, idle: 1.4, aura: 0.45, keys: [[0, 'weary', x], [2.2 + 0.08 * i, 'wearyUp', x], [2.9 + 0.08 * i, 'tall', x, 0, 0, null, { f: 1 }], [6, 'tall', x, 0, 0, null, { f: 1 }]] }; });
    actors.RED = Object.assign({ f: 1, idle: 1.2, aura: 0.6, keys: [[0, 'oneKnee', HX], [0.8, 'lookHand', HX], [2.0, 'lookHand', HX], [2.6, 'clench', HX], [3.2, 'tall', HX], [6, 'tall', HX]], xf: () => ({ y: 34 }) }, EP.awk(f4));
    X.scene({ id: 'c8', t0: 104.2, t1: 110.0, world: 'ruins', order: Object.keys(W9).concat('RED'), actors, hits: [], sfx: [[1.15, 'glitch', 0.6], [2.6, 'clench', 0.8], [fly, 'flyover', 1]],
      cams: [[0, { x: 100, y: -380, z: 1.0, r: 0 }, { x: 130, y: -430, z: 0.8 }, 'sm'], [2.55, { x: 230, y: -520, z: 0.58 }, (t) => ({ x: 230 + 5200 * pr(t, fly, 5.8, 'in'), y: -520 - 380 * pr(t, fly, 5.8, 'sm'), z: 0.58 * Math.pow(1.5, pr(t, fly, 5.8, 'in2')), r: 0 }), 'lin']],
      stage: ST(), back: (D, t) => { }, front: (D, t) => { if (!D.G) for (let i = 0; i < 26; i++) F.rock(D.c, HX + 1500 * hs(i, 1), 30, 16 + 40 * h(i, 3), i, i, '#23264e', '#0e1130'); EP.lens(D, '#0c0e2a', 9, 5, 60); }, over: (D, t) => { const k = pr(t, fly + 0.4, 5.6, 'in2'); F.streaks(D, k, -1, 'rgba(190,196,255,1)'); veil(D, 0.4); F.flash(D, pr(t, 5.35, 5.8, 'in2'), '#d9ffe6'); } });
  }
})();
