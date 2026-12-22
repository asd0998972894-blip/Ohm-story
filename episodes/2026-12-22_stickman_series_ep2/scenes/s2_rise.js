/* 00:35 - 01:10  Golden light through the smoke. RED pulls BLUE up, BLUE pulls GREEN up ... until all ten stand together. */
(function () {
  'use strict';
  const X = Series, EP = window.EP, F = X.fx, P = X.pw, U = X.wu, { pr, lerp, clamp, noise1, h, hs, E, env, key, TAU, rgba } = X, TEN = EP.TEN, VX = EP.VX;
  const ST = (o = {}) => Object.assign(EP.wreck({ wind: 0.6, rim: ['#ffeab4', 0.95, 7, -6, 3.5], ash: [46, '#a5764a', 40], sun: [1480, 250, 84, '#ffd27a', 0.95], rays: [1480, 250, 1.5, 3.3, '#ffe0a0', 0.65, 12] }), EP.light('gold', 'gold', 0), o);
  const air = (D, t, xs = [-2100, -1300, 300, 1500]) => { if (D.G) return; for (const x of xs) for (let k = 0; k < 13; k++) { const u = (t * 0.05 + k / 13 + h(x, 3)) % 1; U.soft(D.c, x + 30 * Math.sin(u * 8 + x) + 300 * u * u, -10 - 900 * u, 60 + 210 * u, 90 + 180 * u, '#fff0d2', 0.3 * Math.min(1, u * 9) * (1 - u)); } };
  const motes = (D, t) => EP.swarm(D, VX, -270, 22, 190, 120, t + 40, { size: 1.05 });
  const up = (id, x, t, y = -400) => [t, 'wake' + id, 0.9];
  // gold dust that hangs in the light
  const gold = (D, t, n = 34) => { if (D.G) return; const z = D.cam.z, w = 2400 / z, hh = 1300 / z; for (let i = 0; i < n; i++) { const x = D.cam.x + (((h(i, 1) * w + t * (14 + 20 * h(i, 5))) % w) + w) % w - w / 2, y = D.cam.y + (((h(i, 2) * hh - t * (12 + 22 * h(i, 6))) % hh) + hh) % hh - hh / 2; U.soft(D.c, x, y, (9 + 9 * h(i, 3)) / Math.sqrt(z), (9 + 9 * h(i, 3)) / Math.sqrt(z), '#fff3cc', 0.5 + 0.4 * Math.sin(t * 1.6 + i)); } };
  const still = (skip) => EP.lying(TEN.filter((id) => !skip.includes(id)));
  const ord = (front) => EP.ORD.filter((i) => !front.includes(i)).concat(front);
  // where they stand once they are up
  const standing = (id, x, f, lvl = 0.5, o = {}) => ({ [id]: Object.assign({ f, idle: 1.3, aura: (t) => lvl * (0.8 + 0.25 * noise1(t * 6, x)), keys: [[0, 'weary', x], [30, 'weary', x]] }, o) });

  // ============================================================== 35.0 - 39.3  RED stands up and limps over to BLUE
  {
    const x0 = -1460, x1 = -770, T0 = 1.15, T1 = 4.0, xOf = (t) => lerp(x0, x1, pr(t, T0, T1)), S1 = EP.steps(x0, x1, T0, T1), actors = still(['RED']);
    actors.RED = { f: 1, idle: 1.6, aura: (t) => 0.42 + 0.1 * noise1(t * 7), lane: 26, xf: EP.limp(xOf, 1.3), keys: [[0, 'oneKnee', x0], [0.2, 'oneKnee', x0], [0.95, 'weary', x0], [T0, 'weary', x0], [T1, 'weary', x1, 0, 0, 'linear', { gait: 'sneak' }], [4.4, 'weary', x1]] };
    X.scene({ id: 'b1', t0: 35.0, t1: 39.3, world: 'ruins', order: ord(['RED']), actors, hits: [], sfx: [[0, 'windwarm', 1], [0.25, 'strain', 0.5]].concat(S1.map(([a], i) => [a, 'footlight', i % 2 ? 0.75 : 1])),
      cams: [[0, { x: -1240, y: -330, z: 0.84, r: -0.01 }, (t) => ({ x: key(t, [[0, -1240], [1.2, -1230], [4.3, -830]]), y: -345, z: key(t, [[0, 0.84], [4.3, 0.98]]), r: 0.008 }), 'lin']], stage: ST(),
      back: (D, t) => { motes(D, t); air(D, t); }, front: (D, t) => { EP.slab(D); for (const [a, x] of S1) F.dust(D, x, 6, t - a, 4, 80, Math.floor(x) & 31, [214, 186, 150]); gold(D, t); EP.lens(D, '#7c5a3c', 5, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 39.3 - 44.0  the first hand
  {
    const x = -1010, t = 0.75, q = EP.helpUp(x, 1, 'deadBack', t, 2.4, { from: 0 }), actors = still(['RED', 'BLUE']);
    actors.RED = Object.assign(q.helper, { idle: 1.3, lane: 12, aura: (s) => 0.42 + 0.1 * noise1(s * 7) + 0.35 * env(s, q.contact, q.contact + 1, 0.1, 0.8) }); actors.RED.keys[0] = [0, 'weary', q.hx]; actors.RED.f = -1;
    actors.BLUE = Object.assign(q.fallen, { idle: 1.2, aura: EP.wake(q.contact + 0.05, 0.6, 0.13, 3) });
    X.scene({ id: 'b2', t0: 39.3, t1: 44.0, world: 'ruins', order: ord(['BLUE', 'RED']), actors, hits: [], sfx: [[0.55, 'eyes', 0.4], [q.contact, 'clasp', 1], [q.contact + 0.15, 'wakeBLUE', 1], [q.contact + 0.9, 'strain', 0.5]],
      cams: [[0, { x: -920, y: -290, z: 1.1, r: 0.01 }, { x: -900, y: -270, z: 1.2 }, 'sm'], [q.contact - 0.28, (s) => { const m = q.M(s); return { x: m[0], y: m[1] - 6, z: 2.7 - 0.25 * pr(s, 0.7, 2.2), r: -0.05 }; }, null], [q.contact + 0.62, { x: -905, y: -330, z: 1.02 }, { x: -905, y: -372, z: 0.92, r: -0.008 }, 'sm']], stage: ST({ sun: [1180, 300, 96, '#ffd27a', 1], rays: [1180, 300, 1.2, 3.6, '#ffe0a0', 0.6, 13] }),
      back: (D, s) => { motes(D, s); air(D, s); const a = s - q.contact, m = q.M(s); if (a > 0 && a < 1.2 && D.G) { D.c.fillStyle = `rgba(255,244,205,${1 - a / 1.2})`; D.c.beginPath(); D.c.arc(m[0], m[1], 90 + 150 * a, 0, TAU); D.c.fill(); } }, front: (D, s) => { EP.slab(D); const a = s - q.contact, m = q.M(s); if (a > 0 && a < 1.2) { const k = 1 - a / 1.2; if (!D.G) for (let i = 0; i < 12; i++) { const g = i * 2.4, d = 30 + 190 * E.out(Math.min(1, a / 0.9)) * (0.5 + 0.5 * h(i, 2)); F.star(D.c, m[0] + Math.cos(g) * d, m[1] + Math.sin(g) * d - 40 * a, 9 * k, 4, i, 0.4, 0.3); D.c.fillStyle = i % 2 ? '#FF1744' : '#00BFFF'; D.c.fill(); } } gold(D, s); EP.lens(D, '#7c5a3c', 9, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 44.0 - 46.3  BLUE pulls GREEN up
  {
    const x = -560, q = EP.helpUp(x, 1, 'deadSide', 0.42, 1.7, { from: 0 }), actors = still(['RED', 'BLUE', 'GREEN']);
    Object.assign(actors, standing('RED', -900, 1, 0.45)); actors.RED.keys = [[0, 'wearyUp', -960], [2.3, 'wearyUp', -860, 0, 0, 'linear', { gait: 'walk' }]]; actors.BLUE = Object.assign(q.helper, { idle: 1.3, lane: 12, aura: (s) => 0.55 + 0.1 * noise1(s * 7) }); actors.BLUE.f = -1; actors.GREEN = Object.assign(q.fallen, { idle: 1.2, aura: EP.wake(q.contact, 0.6, 0.13, 5) });
    X.scene({ id: 'b3', t0: 44.0, t1: 46.3, world: 'ruins', order: ord(['RED', 'GREEN', 'BLUE']), actors, hits: [], sfx: [[q.contact, 'clasp', 0.9], [q.contact + 0.1, 'wakeGREEN', 1]],
      cams: [[0, { x: -520, y: -300, z: 0.98, r: -0.012 }, { x: -470, y: -350, z: 0.9, r: 0.006 }, 'sm']], stage: ST({ sun: [420, 260, 84, '#ffd27a', 0.95], rays: [420, 260, 0, 2.2, '#ffe0a0', 0.6, 13], rim: ['#ffeab4', 0.95, -7, -6, 3.5] }),
      back: (D, s) => { motes(D, s); air(D, s); }, front: (D, s) => { EP.slab(D); gold(D, s); EP.lens(D, '#7c5a3c', 2, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 46.3 - 48.8  MAGENTA lifts the slab off WHITE
  {
    const up1 = 0.35, off = 1.5, actors = still(['MAGENTA', 'WHITE', 'GREEN', 'BLUE', 'RED']), sy = (t) => EP.SLAB[1] - 420 * pr(t, up1, 1.35, 'sm') - 60 * pr(t, 1.35, off) + 1300 * Math.pow(Math.max(0, t - off - 0.12), 2), sx = (t) => EP.SLAB[0] + 520 * Math.max(0, t - off) + 6 * noise1(t * 20) * (t < off ? 1 : 0), sr = (t) => EP.SLAB[2] + 0.25 * Math.sin(t * 3) * pr(t, up1, 1) + 1.6 * Math.max(0, t - off);
    actors.MAGENTA = { f: 1, idle: 1.2, lane: 6, aura: (t) => 0.5 + 0.45 * env(t, 0.1, off + 0.2, 0.3, 0.3), keys: [[0, 'oneKnee', -90], [0.12, 'oneKnee', -90], [0.42, 'palmUp', -90], [off, 'palmUp', -84], [off + 0.14, 'pushBoth', -74, 0, 0, 'quick'], [2.0, 'weary', -74], [2.6, 'weary', -70]] };
    actors.WHITE = { f: -1, idle: 1.2, lane: 10, aura: EP.wake(1.0, 0.7, 0.13, 4), eye: (t) => pr(t, 0.7, 0.85), keys: [[0, 'deadFace', 640], [0.85, 'deadFace', 640], [1.35, 'pushUp', 632], [1.85, 'oneKnee', 612], [2.4, 'weary', 600], [3, 'weary', 600]] };
    X.scene({ id: 'b4', t0: 46.3, t1: 48.8, world: 'ruins', order: ord(['WHITE', 'MAGENTA']), actors, hits: [[off + 0.62, 1, 1130, 0, 'WHITE', { nofx: 1, nostop: 1, mute: 1 }]], quakes: [[up1, off, 3]], sfx: [[0.12, 'wakeMAGENTA', 0.9], [up1, 'gravlift', 0.9], [1.0, 'wakeWHITE', 0.9], [off + 0.6, 'slabdrop', 0.9]],
      cams: [[0, { x: 330, y: -330, z: 0.78, r: 0.01 }, { x: 390, y: -380, z: 0.86, r: -0.008 }, 'sm']], stage: ST({ sun: [1560, 230, 84, '#ffd27a', 0.95], rays: [1560, 230, 1.5, 3.3, '#ffe0a0', 0.6, 13] }),
      back: (D, t) => { motes(D, t); air(D, t); P.gravity(D, 800, 300, 0.9 * env(t, up1 - 0.1, off + 0.2, 0.25, 0.25), -1, 'MAGENTA', -900); },
      front: (D, t) => { const k = env(t, up1 - 0.1, off + 0.15, 0.2, 0.15); EP.slab(D, sx(t), Math.min(-40, sy(t)), sy(t) > -40 ? 0.1 : sr(t), { glow: k > 0 ? rgba('#FF00FF', 0.8 * k) : null }); if (!D.G && k > 0) for (let i = 0; i < 9; i++) F.rock(D.c, 640 + 330 * h(i, 1), -20 - (380 * h(i, 2) + 120 * t) * pr(t, up1, 1.3) + (t > off ? 1300 * (t - off) * (t - off) : 0), 8 + 16 * h(i, 3), i, t * 2 + i); F.dust(D, 1130, 6, t - off - 0.62, 12, 260, 7, [214, 186, 150]); gold(D, t); EP.lens(D, '#7c5a3c', 4, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 48.8 - 50.6  ORANGE and PURPLE   |   50.6 - 52.2  VOID and CYAN
  {
    const x = 1500, q = EP.helpUp(x, -1, 'deadSide', 0.28, 1.35, { from: 0 }), actors = still(['ORANGE', 'PURPLE', 'WHITE', 'MAGENTA', 'GREEN', 'BLUE', 'RED']); actors.ORANGE = Object.assign(q.helper, { idle: 1.3, lane: 12, aura: (s) => 0.6 + 0.12 * noise1(s * 9) }); actors.ORANGE.f = 1; actors.PURPLE = Object.assign(q.fallen, { idle: 1.2, aura: EP.wake(q.contact, 0.6, 0.13, 7) }); Object.assign(actors, standing('WHITE', 760, 1, 0.5)); actors.WHITE.keys = [[0, 'wearyUp', 720], [1.8, 'wearyUp', 850, 0, 0, 'linear', { gait: 'walk' }]];
    X.scene({ id: 'b5', t0: 48.8, t1: 50.6, world: 'ruins', order: ord(['WHITE', 'PURPLE', 'ORANGE']), actors, hits: [], sfx: [[0.05, 'wakeORANGE', 0.8], [q.contact, 'clasp', 0.9], [q.contact + 0.1, 'wakePURPLE', 1]],
      cams: [[0, { x: 1330, y: -300, z: 0.94, r: 0.014 }, { x: 1370, y: -350, z: 0.88, r: -0.006 }, 'sm']], stage: ST({ sun: [1500, 230, 84, '#ffd27a', 0.95] }), back: (D, s) => { motes(D, s); air(D, s); }, front: (D, s) => { gold(D, s); EP.lens(D, '#7c5a3c', 8, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }
  {
    const x = 1960, q = EP.helpUp(x, -1, 'deadBack', 0.25, 1.25, { from: 0 }), actors = { }; actors.VOID = Object.assign(q.helper, { idle: 1.3, lane: 12, aura: (s) => 0.6 + 0.12 * noise1(s * 9) }); actors.VOID.f = 1; actors.CYAN = Object.assign(q.fallen, { idle: 1.2, aura: EP.wake(q.contact, 0.65, 0.13, 7) }); Object.assign(actors, standing('PURPLE', 1330, 1, 0.5));
    X.scene({ id: 'b6', t0: 50.6, t1: 52.2, world: 'ruins', order: ['PURPLE', 'CYAN', 'VOID'], actors, hits: [], sfx: [[0.05, 'wakeVOID', 0.7], [q.contact, 'clasp', 0.9], [q.contact + 0.1, 'wakeCYAN', 1]],
      cams: [[0, { x: 1790, y: -300, z: 0.94, r: -0.014 }, { x: 1840, y: -350, z: 0.88, r: 0.006 }, 'sm']], stage: ST({ sun: [380, 230, 84, '#ffd27a', 0.95], rays: [380, 230, 0, 2.2, '#ffe0a0', 0.6, 13], rim: ['#ffeab4', 0.95, -7, -6, 3.5] }), back: (D, s) => air(D, s, [1300, 2300]), front: (D, s) => { gold(D, s); EP.lens(D, '#7c5a3c', 6, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 52.2 - 54.6  the last one: YELLOW. The clock starts to tick again.
  {
    const x = -2050, q = EP.helpUp(x, 1, 'deadBack', 0.45, 1.75, { from: 0 }), actors = {}; actors.RED = Object.assign(q.helper, { idle: 1.3, lane: 12, aura: (s) => 0.5 + 0.1 * noise1(s * 7) }); actors.RED.f = -1; actors.YELLOW = Object.assign(q.fallen, { idle: 1.2, aura: EP.wake(q.contact, 0.65, 0.13, 9) });
    Object.assign(actors, standing('BLUE', -1420, -1, 0.5), standing('GREEN', -1130, -1, 0.5)); actors.BLUE.keys = [[0, 'wearyUp', -1250], [2.4, 'wearyUp', -1440, 0, 0, 'linear', { gait: 'walk' }]]; actors.GREEN.keys = [[0, 'wearyUp', -960], [2.4, 'wearyUp', -1150, 0, 0, 'linear', { gait: 'walk' }]];
    X.scene({ id: 'b7', t0: 52.2, t1: 54.6, world: 'ruins', order: ['GREEN', 'BLUE', 'YELLOW', 'RED'], actors, hits: [], sfx: [[q.contact, 'clasp', 1], [q.contact + 0.1, 'wakeYELLOW', 1]],
      cams: [[0, { x: -1920, y: -300, z: 0.98, r: 0.012 }, { x: -1780, y: -400, z: 0.76, r: 0 }, 'sm']], stage: ST({ sun: [1300, 260, 90, '#ffd27a', 1], rays: [1300, 260, 1.4, 3.4, '#ffe0a0', 0.65, 13] }), back: (D, s) => { const a = s - q.contact; if (a > 0) X.clock(D, x, -330, 300, 0.75 * pr(a, 0, 0.5) * (1 - 0.6 * pr(a, 1.2, 2)), a * 2, 'YELLOW', 9); air(D, s, [-2500, -1500]); }, front: (D, s) => { gold(D, s); EP.lens(D, '#7c5a3c', 3, 5, 70); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 54.6 - 62.3  ten people in a ring. Nobody speaks.
  const CX = (t) => -1150 + 300 * t / 8, RINGZ = 620, RR = 1240, RDZ = 0.52;
  {
    const T = 7.7, pose = { RED: 'lookHand', BLUE: 'lookHand', CYAN: 'weary', WHITE: 'wearyUp', VOID: 'lookUp', ORANGE: 'exhausted', GREEN: 'weary', PURPLE: 'lookDown', YELLOW: 'lookUp', MAGENTA: 'wearyUp' }, pose2 = { RED: 'lookUp', BLUE: 'wearyUp', CYAN: 'lookHand', WHITE: 'lookUp', VOID: 'weary', ORANGE: 'lookHand', GREEN: 'lookHand', PURPLE: 'wearyUp', YELLOW: 'lookHand', MAGENTA: 'lookDown' };
    const R = EP.ring(TEN, { x: CX, z: RINGZ, r: RR, dz: RDZ, hy: -230, pan: (t) => -0.42 + 0.085 * t, face: (id, t, i) => 0.55 * Math.sin(t * 0.7 + i * 1.7) * pr(t, 0.6, 2), keys: (id, i) => [[0, 'weary', 0], [0.6 + 0.12 * i, 'weary', 0], [1.6 + 0.12 * i, pose[id], 0], [3.7 + 0.1 * (i * 7 % 10), pose[id], 0], [4.6 + 0.1 * (i * 7 % 10), pose2[id], 0], [9, pose2[id], 0]], act: (id, i) => ({ idle: 1.6, aura: (t) => 0.2 + 0.32 * clamp(0.5 + 0.9 * noise1(t * 3.2, i * 3), 0, 1), eye: (t) => 0.75 + 0.25 * noise1(t * 6, i) }) });
    X.scene({ id: 'b8', t0: 54.6, t1: 62.3, world: 'ruins', order: R.order, actors: R.actors, hits: [], sfx: [[0, 'windwarm', 0.9], [2.6, 'cloth', 0.6], [5.2, 'cloth', 0.5]],
      cams: [[0, (t) => ({ x: CX(t), y: -420, z: 0.6 }), (t) => ({ x: CX(t), y: -400, z: 0.7 }), 'sm']], stage: ST({ sun: [1330, 200, 90, '#ffd27a', 1], rays: [1330, 200, 1.3, 3.5, '#ffe0a0', 0.65, 14] }), back: (D, t) => { motes(D, t); air(D, t, [-2300, -1500, -300]); }, front: (D, t) => { gold(D, t, 46); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 62.3 - 65.0  ORANGE looks at the ember in the hand and closes the fist
  const fistCam = (id, z0, z1, dy = 0) => [[0, (t, sc) => { const p = sc.J(id, t).hR; return { x: p[0] - 60, y: p[1] + dy, z: z0, r: -0.03 }; }, (t, sc) => { const p = sc.J(id, t).hR; return { x: p[0] - 50, y: p[1] + dy, z: z1, r: 0.01 }; }, 'sm']];
  {
    const clench = 1.25, actors = { BLUE: { f: 1, idle: 1.2, aura: 0.4, lane: -30, keys: [[0, 'lookHand', -1560], [3, 'lookHand', -1560]] }, ORANGE: { f: 1, idle: 1.2, aura: (t) => 0.3 + 0.2 * noise1(t * 7) + 1.0 * pr(t, clench, clench + 0.25), keys: [[0, 'lookHand', -1100], [clench - 0.1, 'lookHand', -1100], [clench + 0.1, 'clench', -1100, 0, 0, 'quick'], [3, 'clench', -1100]] }, WHITE: { f: -1, idle: 1.2, aura: 0.4, lane: -30, keys: [[0, 'lookDown', -700], [3, 'lookUp', -700]] } };
    X.scene({ id: 'b9', t0: 62.3, t1: 65.0, world: 'ruins', order: ['BLUE', 'WHITE', 'ORANGE'], actors, hits: [[clench + 0.05, 1, 'ORANGE.hR', 0, 'ORANGE', { nofx: 1, nostop: 1, mute: 1 }]], sfx: [[0.1, 'ember', 0.7], [clench, 'ignite', 0.9], [clench, 'clench', 1]],
      cams: [[0, { x: -1000, y: -430, z: 1.6, r: -0.02 }, { x: -985, y: -470, z: 1.9, r: 0.01 }, 'sm'], [clench + 0.45, { x: -1010, y: -440, z: 1.5 }, { x: -1050, y: -430, z: 1.15 }, 'sm']], stage: ST({ sun: [1450, 240, 100, '#ffd27a', 1], rays: [1450, 240, 1.3, 3.5, '#ffe0a0', 0.6, 13] }), back: (D, t) => air(D, t, [-1700, -800]),
      front: (D, t) => { const p = D.sc.J('ORANGE', t).hR; if (t < clench) { const k = 0.6 + 0.4 * noise1(t * 11); F.flame(D, p[0] + 14, p[1] + 10, 70 * k, 30, 'ORANGE', 3); } else { const k = pr(t, clench, clench + 0.18, 'out'); for (let i = -1; i <= 1; i++) F.flame(D, p[0] + 26 * i, p[1] + 36, (190 - 50 * Math.abs(i)) * k, 66, 'ORANGE', i + 6, { ang: i * 0.2 }); F.ring(D, p[0], p[1], 40 + 420 * pr(t, clench, clench + 0.45, 'out'), 26 * (1 - pr(t, clench, clench + 0.45)), '#FF6D00', 1 - pr(t, clench, clench + 0.45)); } gold(D, t); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }

  // ============================================================== 65.0 - 67.0  one fist after another
  [['CYAN', -1700, 1], ['PURPLE', -900, -1], ['RED', -1300, 1], ['VOID', -600, -1]].forEach(([id, x, f], i) => {
    const c0 = 0.16, dt = 0.5; X.scene({ id: 'b10' + i, t0: 65.0 + i * dt, t1: 65.0 + (i + 1) * dt, world: 'ruins', actors: { [id]: { f, idle: 0.6, aura: (t) => 0.4 + 0.95 * pr(t, c0, c0 + 0.16), keys: [[0, 'lookHand', x], [c0 - 0.06, 'lookHand', x], [c0 + 0.05, 'clench', x, 0, 0, 'quick'], [1, 'clench', x]] } }, hits: [[c0 + 0.03, 1, id + '.hR', 0, id, { nofx: 1, nostop: 1, mute: 1 }]], sfx: [[c0, 'clench', 1], [c0, 'wake' + id, 0.7]],
      cams: [[0, { x: x + f * 70, y: -450, z: 1.75, r: f * 0.03 }, { x: x + f * 60, y: -455, z: 1.95, r: 0 }, 'lin']], stage: ST({ sun: [f > 0 ? 1500 : 420, 230, 90, '#ffd27a', 1], rays: [f > 0 ? 1500 : 420, 230, f > 0 ? 1.4 : 0, f > 0 ? 3.4 : 2, '#ffe0a0', 0.6, 13], rim: ['#ffeab4', 0.95, 7 * f, -6, 3.5] }),
      front: (D, t) => { const p = D.sc.J(id, t).hR, k = pr(t, c0, c0 + 0.34, 'out'); if (k > 0) F.ring(D, p[0], p[1], 30 + 330 * k, 22 * (1 - k), EP.colOf(id), 1 - k); gold(D, t, 20); }, over: (D) => U.vignette(D, 0.28, '#5a3412') });
  });

  // ============================================================== 67.0 - 70.0  ten steady lights
  {
    const R = EP.ring(TEN, { x: (t) => -850 + 60 * t, z: RINGZ, r: RR, dz: RDZ, hy: -230, pan: (t) => 0.24 + 0.09 * t, keys: (id, i) => [[0, i % 2 ? 'clench' : 'tall', 0], [0.5, i % 2 ? 'clench' : 'tall', 0], [1.4, i % 3 ? 'tall' : 'clench', 0], [4, i % 3 ? 'tall' : 'clench', 0]], act: (id, i) => ({ idle: 1.2, aura: (t) => 0.35 + 0.75 * pr(t, 0.1 + 0.07 * i, 0.5 + 0.07 * i, 'out') + 0.1 * noise1(t * 3, i) }) });
    X.scene({ id: 'b11', t0: 67.0, t1: 70.0, world: 'ruins', order: R.order, actors: R.actors, hits: [], sfx: [[0.05, 'tenlights', 0.9], [2.0, 'timelapse', 0.8]],
      cams: [[0, (t) => ({ x: -850 + 60 * t, y: -430, z: 0.74 }), (t) => ({ x: -850 + 60 * t, y: -650, z: 0.45 }), 'sm']], stage: (t) => { const q = pr(t, 1.9, 3, 'in2'); return ST(Object.assign(EP.light('gold', 'dusk', 0.75 * q), { sun: [1330, lerp(200, 560, pr(t, 1.6, 3, 'in2')), 90 + 40 * q, X.mixc('#ffd27a', '#ff8a5a', q), 1 - 0.4 * q], rays: [1330, lerp(200, 560, pr(t, 1.6, 3, 'in2')), 1.3 - q, 3.5 + 1.2 * q, '#ffe0a0', 0.65 * (1 - q), 14] })); },
      back: (D, t) => { motes(D, t); air(D, t, [-2300, -1500, -300]); }, front: (D, t) => gold(D, t, 40), over: (D) => U.vignette(D, 0.28, '#5a3412') });
  }
})();
