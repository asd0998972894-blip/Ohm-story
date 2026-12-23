/* EP.3 scene 1 (0 - 30 s): THE INVASION BEGINS. 96 BPM, a bar is 2.5 s.
 *   a 0 - 3.75       the villain watches the ten; the camera draws back past the red warrior, who walks up to him (steps at 2.5 and 3.6)
 *   b 3.75 - 7.5     hood, coat and sword burn away: this is RAVEN
 *   c 7.5 - 11.25    the red gate opens (8.75), RAVEN walks into it
 *   d 11.25 - 12.5   through the whirl
 *   e 12.5 - 16.25   a bright day over the city, at 15.0 the sky goes dark
 *   f 16.25 - 20     fast push into the red explosion (17.5), the blast throws the camera back over the city
 *   g 20 - 23.75     the street: cars brake, people stop and look up, stones float
 *   h 23.75 - 27.5   straight up between the towers: RAVEN comes down, chains open like wings
 *   i 27.5 - 30      he lands in the middle of the city */
(function (G) {
  'use strict';
  const X = G.Series, F = X.fx, U = X.wu, RV = X.rv, EP = G.EP, R = G.StickRig, { W, H, TAU, clamp, lerp, noise1, rgba, mixc, h, hs, pr, E, env, key } = X, RD = '#FF2020', V = '#E0102E', ONE = [[0, { x: 0, y: 0, z: 1 }, null]], LINE = EP.LINE, X1 = LINE.X1[0];
  let VW = null; const live = (t, fps) => { VW = EP.view(297.5 + t, null, EP.team, fps); }, scr = (jump) => (D, r) => EP.holo(D, VW, r.x, r.y, r.w, r.h, D.t, 1, { frame: true, jump });

  // ==================================================================================== a  0 - 3.75
  {
    const ST = [2.5, 3.6], zOf = (t) => -1700 + ST.reduce((a, q) => a + 200 * pr(t, q - 0.6, q, 'io'), 0);
    const eye = (t) => ({ dir: 1, f: 1300, x: key(t, [[0, 400], [0.35, 392], [2.05, -170, 'io'], [3.75, -235]]), y: key(t, [[0, -560], [0.35, -555], [2.05, -395, 'io'], [3.75, -372]]), z: key(t, [[0, -1440], [0.35, -1460], [2.05, -2520, 'io'], [3.75, -2430]]), hor: key(t, [[0, -8], [2.05, 74, 'io'], [3.75, 84]]) });
    const lift = (t) => ST.reduce((a, q) => a + 46 * Math.sin(Math.PI * pr(t, q - 0.6, q + 0.02)), 0), k1 = [[0, 'xBurst', 0], [1.3, 'xBurst', 0], [1.75, 'xSword', 0]]; ST.forEach((q, i) => k1.push([q - 0.6, 'xSword', 0], [q - 0.28, i % 2 ? 'xStepL' : 'xStepR', 0], [q, 'xSword', 0, 0, null, 'in'])); k1.push([5, 'xSword', 0]);
    X.scene({ id: 'a1', t0: 0, t1: 3.75, world: 'hall', order: ['VILLAIN', 'X1'], cams: ONE, hits: [], quakes: ST.map((q) => [q, q + 0.4, 17]),
      actors: {
        VILLAIN: { f: 1, eye: 0, idle: 0.5, xf: EP.stand(eye, 0, 0), aura: 1.9, keys: [[0, 'vIdle', 0], [5, 'vIdle', 0]] },
        X1: { f: 1, rear: true, idle: 0.4, alpha: EP.seen(eye, zOf, 190, 520), aura: (t) => key(t, [[0, 2.5], [1.2, 2.2], [1.9, 1.1]]), swirl: (t) => key(t, [[0, 1.4], [1.9, 0.7]]), wind: (t) => 0.6 + 0.25 * Math.sin(t * 1.7), sword: (t) => ({ a: Math.PI / 2 + 0.03 * Math.sin(t * 1.3), x: 0, y: -365 - 30 * pr(t, 1.4, 1.75) - lift(t), k: 1, hot: key(t, [[0, 1.5], [1.6, 0.5]]) }), keys: k1,
          xf: (t) => { const p = U.hp(eye(t), X1, 0, zOf(t)); let b = 0, r = 0; ST.forEach((q, i) => { const u = pr(t, q - 0.6, q), a = t - q; b -= 30 * Math.sin(Math.PI * u); r += (i % 2 ? -1 : 1) * 0.03 * Math.sin(Math.PI * u); if (a > 0 && a < 0.35) b += 15 * Math.sin(Math.PI * a / 0.35); }); return { x: p.x, y: p.y + b * p.s, s: p.s, r }; } } },
      sfx: [[0, 'hallhum', 1], [0, 'heartfar', 0.8], [0.35, 'camback', 0.8], [1.4, 'swordlift', 0.6], [1.9, 'coatmove', 0.7], [2.5, 'heavystep', 1.1], [2.55, 'floorcrack', 0.9], [3.02, 'coatmove', 0.7], [3.6, 'heavystep', 1.1], [3.62, 'floorcrack', 0.8]],
      stage: (t) => { live(t, 20); return { dark: 1, eye: eye(t), lit: key(t, [[0, 0.82], [1.6, 0.22, 'lin'], [3.75, 0.16, 'lin']]), src: [X1, -420, zOf(t)], scr: scr(0) }; },
      back: (D, t) => { const e = eye(t); EP.inPlace(D, e, 0, 0, 0, () => EP.soak(D, t + 5, 1)); if (!D.G) { const p = U.hp(e, X1, 0, zOf(t)); if (p.d > 300) U.soft(D.c, p.x, p.y, 560 * p.s, 120 * p.s, '#ff2a20', 0.5); } ST.forEach((q, i) => { EP.hallCrack(D, e, X1 + (i ? -60 : 60), -1500 + 200 * i, 520, i + 21, pr(t, q, q + 0.3, 'out'), 15); const b = (t - q) / 0.7; if (b > 0 && b < 1) { const u = U.hp(e, X1, 0, -1500 + 200 * i); F.ring(D, u.x, u.y, 620 * u.s * E.out(b), 26 * u.s * (1 - b), RD, 0.9 * (1 - b), 0.13); } }); },
      front: (D, t) => { const e = eye(t); ST.forEach((q, i) => EP.hallJump(D, e, X1, -1500 + 200 * i, t - q, 1, i)); },
      over: (D, t) => F.flash(D, 1 - pr(t, 0, 0.4), '#000000') });
  }

  // ==================================================================================== b  3.75 - 7.5   the disguise burns away
  {
    const Z1 = -1300, B0 = 1.25, OPEN = 2.5, eye = (t) => ({ dir: -1, f: 1300, x: key(t, [[0, X1 + 90], [2.4, X1 - 10], [3.75, X1 - 40]]), y: key(t, [[0, -300], [2.4, -350], [3.75, -520]]), z: key(t, [[0, 330], [1.2, 190], [2.45, 150], [2.62, 300, 'out'], [3.75, -330, 'io']]), hor: key(t, [[0, 150], [2.4, 190], [3.75, 74]]) }), at = (t) => U.hp(eye(t), X1, 0, Z1);
    const actors = EP.waiting(eye, ['X5', 'X3', 'X2', 'X6', 'X4'], { f: -1, eye: (t) => 0.4 + 0.3 * pr(t, 1.2, 1.5), aura: (t, id) => 0.24 + 0.05 * Math.sin(t * 8 + LINE[id][0]) });
    actors.RAVEN = { f: 1, idle: 0.6, aura: (t) => 0.8 + 1.1 * pr(t, 0.3, 1.2) + 0.7 * env(t, OPEN - 0.03, OPEN + 0.7, 0.05, 0.5) - 0.7 * pr(t, 3, 3.7), cloak: (t) => pr(t, 0.45, 1.85), old: { wind: (t) => 0.6 + pr(t, 0.3, 1.1), eye: (t) => 1.2 * (1 - pr(t, 0.9, 1.15)), swirl: (t) => 0.5 * (1 - pr(t, 0.6, 1.2)), sword: (t) => (t < B0 ? { a: Math.PI / 2, x: 0, y: -365, k: 1, hot: 1.5 * pr(t, 0.1, 1.15) } : { a: 0, x: 0, y: 9000, k: 0.001 }) },
      arm: (t) => E.out(pr(t, 1.75, 2.35)), crest: (t) => E.out(pr(t, 1.35, 2.05)), chains: (t) => pr(t, OPEN - 0.06, OPEN + 0.5), spread: (t) => 1 - 0.55 * pr(t, 3.1, 3.7), core: (t) => 1.6 * pr(t, 0.5, 0.9) + 0.4 * env(t, OPEN - 0.05, OPEN + 0.5, 0.04, 0.4) - 0.5 * pr(t, 3, 3.6), eye: (t) => 1.4 * pr(t, 2.05, 2.2) + 0.5 * env(t, OPEN, OPEN + 0.7, 0.04, 0.6),
      xf: (t) => { const p = at(t); return { x: p.x, y: p.y, s: p.s }; }, keys: [[0, 'xSword', 0], [0.4, 'xSword', 0], [1.05, 'xBurst', 0], [1.9, 'rGather', 0], [OPEN - 0.12, 'rGather', 0], [OPEN, 'rBurst', 0, 0, null, 'out'], [3.0, 'rBurst', 0], [3.6, 'rIdle', 0], [6, 'rIdle', 0]] };
    X.scene({ id: 'a2', t0: 3.75, t1: 7.5, world: 'hall', actors, order: ['X5', 'X3', 'X2', 'X6', 'X4', 'RAVEN'], cams: ONE, hits: [], quakes: [[0.6, B0, 4], [B0, B0 + 0.5, 20], [OPEN, OPEN + 0.7, 34]],
      sfx: [[0, 'hallhum', 0.7], [0.1, 'cloakburn', 1], [B0, 'swordbreak', 1.1], [1.4, 'armorgrow', 0.9], [2.1, 'eyeping', 0.8], [OPEN, 'ravenreveal', 1.2], [OPEN + 0.04, 'chainrattle', 1], [3.0, 'chainrattle', 0.5]],
      stage: (t) => ({ dark: 1, eye: eye(t), lit: 0.16 + 0.5 * pr(t, 0.4, 1.2) + 0.6 * env(t, OPEN - 0.02, OPEN + 0.9, 0.04, 0.7) - 0.2 * pr(t, 3, 3.7), src: [X1, -420, Z1] }),
      back: (D, t) => { const e = eye(t), p = at(t); EP.hallCrack(D, e, X1, Z1, 1100, 9, 0.35 + 0.3 * pr(t, B0, B0 + 0.4, 'out') + 0.35 * pr(t, OPEN, OPEN + 0.4, 'out'), 22); if (!D.G) U.soft(D.c, p.x, p.y, 640 * p.s, 150 * p.s, '#ff2a20', 0.5 + 0.3 * pr(t, 0.5, 1.2)); for (const [q, m] of [[B0, 1], [OPEN, 2.1], [OPEN + 0.12, 1.5]]) { const b = (t - q) / 0.75; if (b > 0 && b < 1) { F.ring(D, p.x, p.y, 1100 * m * p.s * E.out(b), 34 * p.s * (1 - b), q === OPEN ? '#ffc0b0' : RD, 0.95 * (1 - b), 0.14); F.ring(D, p.x, p.y - 420 * p.s, 1000 * m * p.s * E.out(b), 30 * p.s * (1 - b), RD, 0.8 * (1 - b), 1); } } },
      front: (D, t) => { const p = at(t), A = D.sc.actors.RAVEN, w = R.joints(A.trk(t)); EP.hallJump(D, eye(t), X1, Z1, t - B0, 1.2, 5); EP.hallJump(D, eye(t), X1, Z1, t - OPEN, 1.7, 7); D.c.save(); D.c.translate(p.x, p.y); D.c.scale(p.s * 1.24, p.s * 1.24); RV.swordBurst(D, w, 0, -365, Math.PI / 2, t - B0, 1.5); D.c.restore(); },
      over: (D, t) => { EP.flash(D, t, B0, 0.14, 0.5, '#ff6a50'); EP.flash(D, t, OPEN, 0.2, 0.75, '#ff4a34'); if (t >= OPEN && t < OPEN + 0.5) { const p = at(t), q = X.toScreen(D.cam, p.x, p.y - 480 * p.s); F.radial(D, q[0], q[1], 1 - (t - OPEN) / 0.5, '#2a0004', 1); } } });
  }

  // ==================================================================================== c  7.5 - 11.25   the gate
  {
    const GX = 2150, GY = -960, GZ = 640, GR = 980, GO = 1.25, eye = (t) => ({ dir: 1, f: 1300, x: key(t, [[0, 820], [1.2, 900], [3.75, 1240, 'io']]), y: key(t, [[0, -380], [3.75, -470]]), z: key(t, [[0, -2420], [1.2, -2360], [3.75, -1780, 'io']]), hor: key(t, [[0, 80], [3.75, 70]]) });
    const T1 = 3.1, path = (t) => { const u = clamp((t - 0.1) / (T1 - 0.1), 0, 1); return [lerp(560, GX - 60, u), lerp(-760, GZ - 260, u) + 200 * pr(t, T1, 3.7, 'in')]; }, wk = EP.walk(eye, path, 1560, 0.1, T1, ['rIdle', 'rFloat']), gate = (t) => (t < GO ? 0.05 * pr(t, 0.35, 0.8, 'out') : 0.05 + 0.95 * pr(t, GO, GO + 0.75)), into = (t) => pr(t, T1 + 0.1, 3.72, 'in');
    X.scene({ id: 'a3', t0: 7.5, t1: 11.25, world: 'hall', order: ['VILLAIN', 'RAVEN'], cams: ONE, hits: [], quakes: [[0.35, GO, 3], [GO, GO + 0.8, 24], [GO + 0.8, 3.75, 4]],
      actors: { VILLAIN: { f: 1, eye: 0, idle: 0.5, xf: EP.stand(eye, 0, 0), aura: 1.5, keys: [[0, 'vIdle', 0], [5, 'vIdle', 0]] },
        RAVEN: { f: 1, idle: 0.6, aura: (t) => 0.9 + 0.5 * pr(t, GO, GO + 0.3), spread: (t) => 0.45 + 0.35 * pr(t, GO, GO + 0.5), core: 1, eye: (t) => 1 - pr(t, 1.4, 1.9), yaw: (t) => -0.35 - 1.1 * pr(t, 2.5, T1 + 0.1, 'sm'), keys: wk.keys, xf: (t) => { const p = wk.xf(t), k = 1 - 0.55 * into(t); return { x: p.x, y: p.y - 250 * p.s * into(t), s: p.s * k }; }, alpha: (t) => 1 - pr(t, 3.5, 3.7) } },
      sfx: [[0, 'hallhum', 0.7], [0.4, 'gatecrack', 0.8], [GO, 'gateopen', 1.2], [GO + 0.1, 'gateloop', 1], [0.6, 'chainrattle', 0.4], [1.9, 'chainrattle', 0.4], [3.35, 'gateenter', 1]],
      stage: (t) => { live(t + 7.5, 12); const o = pr(t, GO, GO + 0.5); return { dark: 1, eye: eye(t), lit: 0.12 + 0.9 * o, src: [GX, GY, GZ], scr: scr(0) }; },
      back: (D, t) => { const e = eye(t), k = gate(t), p = U.hp(e, GX, GY, GZ), f = U.hp(e, GX, 0, GZ); EP.inPlace(D, e, 0, 0, 0, () => EP.soak(D, t + 12, 0.7)); if (!D.G) { U.soft(D.c, f.x, f.y, 1500 * f.s * k, 260 * f.s * k, '#ff5a3a', 0.85 * k); if (t < GO + 0.1) { const a = env(t, 0.35, GO + 0.1, 0.3, 0.05); F.crack(D.c, p.x, p.y, 620 * p.s * a, 31, a, 12, '#7a0010', 1, 9); F.crack(D.c, p.x, p.y, 620 * p.s * a, 31, a, 5, '#ff6a50', 1, 9); U.soft(D.c, p.x, p.y, 420 * p.s * a, 420 * p.s * a, '#ff3a2a', 0.8 * a); } } RV.gate(D, p.x, p.y, GR * p.s * (1 + 0.012 * Math.sin(t * 5)), k, { lit: 1, spin: 1.4 }); const b = (t - GO) / 0.8; if (b > 0 && b < 1) for (const m of [1, 1.5]) F.ring(D, p.x, p.y, 1900 * m * p.s * E.out(b), 60 * p.s * (1 - b), m > 1 ? RD : '#ffc0b0', 0.9 * (1 - b)); if (!D.G) { const a = into(t); if (a > 0) U.soft(D.c, p.x, p.y, 1100 * p.s * a, 1100 * p.s * a, '#ffd0b8', a); } },
      // the wind of the gate pulls stones and sparks into it
      front: (D, t) => { if (D.G || t < GO) return; const e = eye(t), k = pr(t, GO, GO + 0.6); for (let i = 0; i < 46; i++) { const u = (t * (0.45 + 0.5 * h(i, 1)) + h(i, 2)) % 1, q = E.in2(u), x = lerp(GX + 4200 * hs(i, 3), GX, q), y = lerp(-90 - 1700 * h(i, 4), GY, q), z = lerp(-1300 + 1200 * h(i, 5), GZ, q), p = U.hp(e, x, y, z); if (p.d < 300) continue; const s = p.s * k * (1 - 0.75 * q); if (i % 3 === 0) F.rock(D.c, p.x, p.y, (15 + 28 * h(i, 5)) * s, i, t * 5 + i, '#16040a', '#ff4a3a'); else { const r = U.hp(e, lerp(x, GX, -0.05), lerp(y, GY, -0.05), lerp(z, GZ, -0.05)); D.c.strokeStyle = i % 2 ? '#ff5a48' : '#ffd0c4'; D.c.globalAlpha = k; D.c.lineWidth = 5 * s + 1; D.c.lineCap = 'round'; D.c.beginPath(); D.c.moveTo(p.x, p.y); D.c.lineTo(r.x, r.y); D.c.stroke(); D.c.globalAlpha = 1; } } },
      over: (D, t) => { EP.flash(D, t, GO, 0.18, 0.55, '#ff5a40'); F.flash(D, pr(t, 3.52, 3.75, 'in'), '#ff5a3c'); } });
  }

  // ==================================================================================== d  11.25 - 12.5   through the whirl
  X.scene({ id: 'a4', t0: 11.25, t1: 12.5, world: 'black', order: ['RAVEN'], cams: [[0, (t) => ({ x: 26 * Math.sin(t * 17), y: 20 * Math.sin(t * 13 + 1), z: 1, r: 0.5 * t }), null]], hits: [], quakes: [[0, 1.25, 14]],
    actors: { RAVEN: { f: 1, noShadow: true, aura: 1.5, spread: 1, core: 1.2, eye: 0, yaw: () => -1.2, keys: [[0, 'rFloat', 0], [2, 'rFloat', 0]], xf: (t) => ({ x: 40 * Math.sin(t * 6), y: 330 - 60 * t, s: 0.78 - 0.34 * pr(t, 0, 1.2, 'in'), r: 0.16 * Math.sin(t * 5) }) } }, sfx: [[0, 'gatefly', 1.2]], stage: { dark: 1 },
    back: (D, t) => { const c = D.c; if (!D.G) { U.soft(c, 0, 0, 1500, 1200, '#7a0a14', 1); U.soft(c, 0, 0, 800, 640, '#ff3a24', 0.9); } for (let i = 0; i < 9; i++) { const u = ((i / 9 + t * 1.5) % 1), r = 60 + 1700 * Math.pow(u, 2.2); if (D.G) { c.lineWidth = 60 * u; c.strokeStyle = rgba('#ff2a1c', 0.7 * u); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); continue; } const n = 5; for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 0.9 + t * (3 - 0.1 * i); EP.lens(c, 0, 0, r * (1 + 0.16 * h(i, j)), a, 1.5 + 0.7 * h(j, i), r * (0.05 + 0.07 * h(i, j + 4)), 0.9); c.fillStyle = (i + j) % 3 === 0 ? '#ff5a3c' : (i + j) % 3 === 1 ? '#a30c1c' : '#1c0208'; c.globalAlpha = Math.min(1, u * 3); c.fill(); c.globalAlpha = 1; } } if (!D.G) { const g = pr(t, 0.5, 1.2, 'in'); U.soft(c, 0, 0, 260 + 1500 * g, 230 + 1300 * g, '#ffe6da', 0.9); U.soft(c, 0, 0, 120 + 1100 * g, 110 + 960 * g, '#ffffff', 0.7 + 0.3 * g); } },
    front: (D, t) => { if (D.G) return; for (let i = 0; i < 22; i++) { const u = (t * (1.1 + h(i, 1)) + h(i, 2)) % 1, a = i * 2.4 + t, r = 90 + 1500 * Math.pow(u, 2.4); F.rock(D.c, Math.cos(a) * r, Math.sin(a) * r * 0.8, (12 + 44 * h(i, 3)) * (0.2 + u * 1.4), i, t * 7 + i, '#16040a', '#ff6a48'); } },
    over: (D, t) => { EP.flash(D, t, 0, 0.2, 0.9, '#ff5a3c'); F.flash(D, pr(t, 1.0, 1.25, 'in'), '#f4fbff'); } });

  // ==================================================================================== e  12.5 - 16.25   bright day, then the sky goes dark
  const HOLE = [30, -330];
  {
    const DK = 2.5, dm = (t) => 0.75 * pr(t, DK, DK + 0.32, 'out') + 0.25 * pr(t, DK + 0.3, DK + 0.8);
    X.scene({ id: 'a5', t0: 12.5, t1: 16.25, world: 'skyline', cams: [[0, { x: -90, y: -400, z: 1.0 }, { x: 0, y: -430, z: 1.06 }, 'io']], hits: [], quakes: [[DK, DK + 1.2, 9], [3.2, 3.75, 5]], order: ['RAVEN'],
      actors: { RAVEN: { f: 1, noShadow: true, aura: 1.3, spread: 1, core: 1.2, scale: 1, show: [DK + 0.5, 9], alpha: (t) => pr(t, DK + 0.5, DK + 0.85), keys: [[0, 'rFloat', 0], [6, 'rFloat', 0]], xf: (t) => ({ x: HOLE[0], y: HOLE[1] - 430 + 60 + 14 * Math.sin(t * 2), s: 0.12 }) } },
      sfx: [[0, 'cityday', 1], [0.02, 'dayopen', 0.8], [DK, 'skydark', 1.2], [DK + 0.25, 'thunder', 0.9], [3.0, 'riserred', 1]],
      stage: (t) => ({ doom: dm(t), traffic: 1 - 0.6 * pr(t, DK + 0.4, DK + 1), hole: [HOLE[0], HOLE[1], 330, pr(t, DK + 0.05, DK + 1.1, 'out')], pal: EP.PAL[t < DK + 0.1 ? 'day' : 'doom'] }),
      back: (D, t) => { // white birds over the water, they flee when the sky breaks
        if (D.G) return; const c = D.c; for (let i = 0; i < 9; i++) { const fl = pr(t, DK, DK + 1.2, 'in'), x = -760 + 70 * i + t * 105 + 26 * Math.sin(i * 2.1) - 1500 * fl, y = -330 - 34 * Math.abs(i - 4) + 12 * Math.sin(t * 2 + i) + 130 * fl, w = 15 + 4 * h(i, 2), q = 7 * Math.sin(t * 9 + i * 1.3); c.strokeStyle = dm(t) > 0.5 ? '#2a0610' : '#ffffff'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w, y - q); c.quadraticCurveTo(x - w * 0.4, y - 5 - q * 0.4, x, y); c.quadraticCurveTo(x + w * 0.4, y - 5 - q * 0.4, x + w, y - q); c.stroke(); }
        if (t > DK) { const b = (t - DK) / 1.1, s = [HOLE[0], HOLE[1] - 430]; if (b < 1) U.soft(c, s[0], s[1], 2300 * E.out(b), 1200 * E.out(b), '#12020a', 0.8 * Math.sin(Math.PI * Math.min(1, b * 1.05 + 0.02))); for (const m of [0.12, 0.26, 0.4]) { const u = (b - m) / 0.9; if (u > 0 && u < 1) { c.beginPath(); c.ellipse(s[0], s[1], 1900 * E.out(u), 560 * E.out(u), 0, 0, TAU); c.lineWidth = 26 * (1 - u) + 2; c.strokeStyle = rgba(m > 0.2 ? '#ff4a30' : '#ffb09a', 0.6 * (1 - u)); c.stroke(); } } } },
      over: (D, t) => { F.flash(D, 1 - pr(t, 0, 0.35), '#ffffff'); EP.flash(D, t, DK, 0.2, 0.5, '#3a0010'); EP.flash(D, t, DK + 0.42, 0.12, 0.35, '#ff8a70'); } });
  }

  // ==================================================================================== f  16.25 - 20   into the explosion
  {
    const BM = 1.25, C0 = [HOLE[0], HOLE[1] - 430], hit = (t) => t - BM;
    const cam = (t) => { const u = pr(t, 0, BM + 0.05, 'in'), v = pr(t, BM, BM + 0.75, 'out'), z = lerp(lerp(1.06, 5, u), 0.94, v) + 0.05 * pr(t, BM + 0.75, 3.75), k = clamp((z - 0.94) / (5 - 0.94), 0, 1); return { x: lerp(0, C0[0], Math.pow(k, 0.32)), y: lerp(-430, C0[1] + 8, Math.pow(k, 0.32)), z, r: 0.06 * Math.sin(t * 2.2) * u * (1 - v) }; };
    X.scene({ id: 'a6', t0: 16.25, t1: 20, world: 'skyline', cams: [[0, cam, null]], hits: [], quakes: [[0.6, BM, 8], [BM, BM + 1.1, 44], [BM + 1.1, 3.75, 9]], order: ['RAVEN'],
      actors: { RAVEN: { f: 1, noShadow: true, aura: (t) => 1.4 + 0.8 * pr(t, 0.4, BM), spread: 1, core: (t) => 1.2 + 0.8 * pr(t, 0.4, BM), eye: (t) => 1 + 0.5 * pr(t, 0.6, 0.9), scale: 1, alpha: (t) => 1 - pr(t, BM + 0.02, BM + 0.1), keys: [[0, 'rFloat', 0], [0.35, 'rFloat', 0], [0.85, 'rGather', 0], [BM - 0.06, 'rGather', 0], [BM + 0.04, 'rBurst', 0, 0, null, 'out'], [5, 'rBurst', 0]], xf: (t) => ({ x: C0[0], y: C0[1] + 60 + 8 * Math.sin(t * 2), s: 0.12 }) } },
      sfx: [[0, 'pushin', 1], [BM - 0.35, 'gather', 0.9], [BM, 'skyblast', 1.3], [BM + 0.35, 'blastpass', 0.9], [BM + 0.7, 'quake', 1]],
      stage: (t) => ({ doom: 1, traffic: 0.4 * (1 - pr(t, BM, BM + 0.3)), hole: [HOLE[0], HOLE[1], 330, 1], quake: [2.4 * env(t, BM + 0.1, BM + 2.4, 0.12, 1.4)], dmg: 0.12 * pr(t, BM + 0.3, BM + 1), lamps: 0.68 * (1 - 0.85 * (t > BM && t < BM + 1.6 ? (h(Math.floor(t * 14), 3) > 0.45 ? 1 : 0.2) : 0)), pal: EP.PAL.doom }),
      back: (D, t) => { const a = hit(t), c = D.c, [x, y] = C0; const g = pr(t, 0.4, BM) * (1 - pr(t, BM, BM + 0.05)); if (g > 0) { for (let i = 0; i < 14; i++) { const u = 1 - ((t * 2.1 + h(i, 1)) % 1), an = i * 2.4 + t, r = 250 * u; if (!D.G) { c.strokeStyle = i % 2 ? '#ff6a48' : '#ffd0c0'; c.lineWidth = 3; c.globalAlpha = g * (1 - u); c.beginPath(); c.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); c.lineTo(x + Math.cos(an + 0.1) * (r + 40), y + Math.sin(an + 0.1) * (r + 40)); c.stroke(); c.globalAlpha = 1; } } }
        if (a < 0) return; for (const [q, m, cl] of [[0, 1, '#ffd8c8'], [0.1, 0.86, RD], [0.24, 0.66, '#ff7a58'], [0.42, 0.5, RD]]) { const b = (a - q) / 1.5; if (b > 0 && b < 1) { F.ring(D, x, y, 1900 * m * E.out(b), 70 * (1 - b) + 3, cl, Math.pow(1 - b, 0.7), 0.42); } } EP.nova(D, x, y, a, 420, { dur: 2.3, seed: 5, flat: 0.82 }); if (!D.G && a < 1.4) { U.rays(D, W / 2 + (x - D.cam.x) * D.cam.z, H / 2 + (y - D.cam.y) * D.cam.z, 0, TAU, 22, 1500, '#ff5a3c', 0.7 * (1 - a / 1.4), 3); } },
      // pieces of light rain over the city, the wave runs over the water
      front: (D, t) => { const a = hit(t); if (a < 0) return; if (!D.G) for (let i = 0; i < 26; i++) { const an = i / 26 * TAU + 0.2 * hs(i, 1), v = 520 + 620 * h(i, 2), x = C0[0] + Math.cos(an) * v * a, y = C0[1] + Math.sin(an) * v * a * 0.6 + 240 * a * a, k = 1 - pr(a, 0.9, 1.9); if (k <= 0) continue; const x2 = C0[0] + Math.cos(an) * v * (a - 0.09), y2 = C0[1] + Math.sin(an) * v * (a - 0.09) * 0.6 + 240 * (a - 0.09) * (a - 0.09); D.c.strokeStyle = i % 2 ? '#ff5a3c' : '#ffd0b0'; D.c.globalAlpha = k; D.c.lineWidth = 7 * (1 - 0.5 * h(i, 4)); D.c.lineCap = 'round'; D.c.beginPath(); D.c.moveTo(x2, y2); D.c.lineTo(x, y); D.c.stroke(); D.c.globalAlpha = 1; } const b = (a - 0.42) / 1.3; if (b > 0 && b < 1) { F.ring(D, 0, -60, 2300 * E.out(b), 34 * (1 - b), '#ff8a68', 0.8 * (1 - b), 0.06); } },
      over: (D, t) => { const a = hit(t); if (a < 0) { const q = X.toScreen(D.cam, C0[0], C0[1]); F.radial(D, q[0], q[1], 0.75 * pr(t, 0.5, BM), '#1a0006', 1); } EP.flash(D, t, BM, 0.24, 1, '#ffffff'); EP.flash(D, t, BM + 0.06, 0.55, 0.5, '#ff4a30'); } });
  }

  // ==================================================================================== g  20 - 23.75   the street
  {
    const BR = 0.62, drive = (t) => (t < BR ? t : BR + 0.55 * (1 - Math.pow(1 - clamp((t - BR) / 1.1, 0, 1), 2))), HX = 2600; // clock of the cars: they brake and stand
    const stopped = (t) => pr(t, BR, BR + 0.12), car = (D, x, y, s, v, f, t) => { const d = drive(t), X0 = x + f * 860 * (d - 1.17), k = env(t, BR, BR + 1.35, 0.1, 0.25); X.city.car(D.c, X0, y - 3 * Math.abs(Math.sin(t * 40)) * k, s, v, { f, brake: t > BR ? 1 : 0, roll: d * 860 / 82, tilt: f * 0.028 * k, tint: (a) => mixc(a, '#2a0612', 0.5) && `rgb(${mixc(a, '#2a0612', 0.5).join(',')})` }); if (t > BR && t < BR + 1.5) for (let j = 0; j < 2; j++) F.dust(D, X0 + (j ? 290 : -280) * s - f * 40, y, t - BR, 7, 90 * s, j + v, 'dust'); };
    const P0 = (t, a, b) => (t < 0.35 + a ? undefined : b), run0 = 1.75;
    // everybody keeps his own lane: first they stop, look up and point, at the end they run away from the middle
    const FOLK = (t) => { const L = [[-790, 330, 0, 'point', 1, 1], [-330, 620, 1, 'look', -1, 2], [-20, 380, 2, 'phone', -1, 3], [330, 700, 3, 'look', 1, 4], [1050, 420, 4, 'point', -1, 5], [-1260, 700, 5, 'hug', 1, 6], [760, 1000, 1, 'talk', -1, 7], [1500, 900, 0, 'look', -1, 8]]; return L.map(([x, z, kind, pose, f, sd]) => { const go = 0.32 + 0.12 * (sd % 4), w = 130 + 14 * sd, x1 = HX + x + f * w * Math.min(t, go), ru = run0 + 0.13 * sd; if (t < go) return { x: HX + x, z, f, v: w, kind, seed: sd, t }; if (t < ru) return { x: x1, z, f, pose, kind, seed: sd, up: 1, t }; const g = x < 100 ? -1 : 1; return { x: x1, z, f: g, v: 520 + 0.16 * Math.abs(x), run: true, kind, seed: sd, t: t - ru }; }); };
    X.scene({ id: 'a7', t0: 20, t1: 23.75, world: 'city', cams: [[0, (t) => ({ x: HX - 160 + 90 * t, y: -330 + 14 * t, z: key(t, [[0, 1.16], [BR + 0.1, 1.3, 'io'], [3.75, 1.02, 'io']]), r: 0.012 * Math.sin(t * 1.4) }), null]], hits: [], quakes: [[0, 0.5, 7], [0.5, 1.7, 16], [1.7, 3.75, 6]],
      sfx: [[0, 'streethum', 0.9], [0.08, 'blastpass', 0.7], [BR, 'tyres', 1.1], [BR + 0.05, 'horn', 0.7], [BR + 0.3, 'horn2', 0.5], [0.9, 'quake', 0.9], [1.75, 'crowdrun', 0.9], [1.6, 'gravlift', 0.7]],
      stage: (t) => EP.city({ doom: 1, traffic: 0, dmg: 0.1, float: 0.9 * pr(t, 1.1, 2.6), quake: [1.3 * env(t, 0.1, 2.4, 0.2, 1.2)], folk: FOLK(t), cars: (q) => X.city.cars(t, { drive: 40 + drive(t) }).map((p) => Object.assign(p, { o: { brake: t > BR ? 1 : 0, tilt: p.f * 0.022 * env(t, BR, BR + 1.2, 0.08, 0.3) } })) }),
      front: (D, t) => { if (D.G) return; const c = D.c; car(D, HX + 560, 205, 1.02, 3, -1, t);
        // stones lift from the floor, near ones too
        for (let i = 0; i < 26; i++) { const u = clamp((t - 1.0 - 0.9 * h(i, 1)) / 2.4, 0, 1), x = HX + 1250 * hs(i, 2), y = 150 * h(i, 3) - 40; if (u <= 0) continue; const z = 0.7 + 0.8 * h(i, 3); F.rock(c, x + 30 * Math.sin(t * 1.3 + i), y - (150 + 640 * h(i, 5)) * E.io(u) * z - 10 * Math.sin(t * 2.1 + i), (9 + 26 * Math.pow(h(i, 6), 2)) * z, i, t * (0.6 + h(i, 7)) + i, '#3a0e1c', '#ff6a48'); } },
      over: (D, t) => { EP.wash(D, '#ff5a3c', 0.3 * (1 - pr(t, 0, 0.5))); } });
  }

  // ==================================================================================== h  23.75 - 27.5   down between the towers
  {
    const s = (t) => key(t, [[0, 0.17], [2.4, 0.5, 'sm'], [3.75, 1.02, 'in']]), yy = (t) => key(t, [[0, -60], [2.4, 150, 'sm'], [3.75, 470, 'in']]);
    X.scene({ id: 'a8', t0: 23.75, t1: 27.5, world: 'lookup', cams: [[0, (t) => ({ x: 18 * Math.sin(t * 0.9), y: 10 * Math.sin(t * 0.7), z: 1 + 0.03 * t, r: 0.1 - 0.055 * t }), null]], hits: [], quakes: [[0, 3.75, 3], [2.9, 3.75, 7]], order: ['RAVEN'],
      actors: { RAVEN: { f: 1, noShadow: true, idle: 1.4, aura: 1.5, spread: 1, core: 1.4, eye: (t) => 1.1 + 0.4 * env(t, 1.2, 1.7, 0.05, 0.4), yaw: (t) => 0.95 - 0.55 * pr(t, 0.4, 3), keys: [[0, 'rFloat', 0], [0.7, 'rFloat', 0], [1.5, 'rOpen', 0], [2.9, 'rOpen', 0], [3.6, 'rFloat', 0], [6, 'rFloat', 0]], xf: (t) => ({ x: 14 * Math.sin(t * 1.1), y: yy(t), s: s(t), r: 0.05 * Math.sin(t * 0.8) }) } },
      sfx: [[0, 'windred', 0.9], [0.2, 'chainrattle', 0.6], [1.2, 'eyeping', 0.9], [1.5, 'chainspread', 1], [2.9, 'fallin', 1]],
      stage: () => ({ dark: 1, doom: 1, vy: -170, pal: Object.assign({ add: 1 }, EP.PAL.doom) }),
      // long chains that reach out between the towers
      back: (D, t) => { const w = D.sc.J('RAVEN', t), k = pr(t, 1.45, 2.3, 'out'), q = s(t), ox = 14 * Math.sin(t * 1.1), P = (p) => [ox + p[0] * q, yy(t) + p[1] * q]; if (k > 0) for (let i = 0; i < 6; i++) { const sg = i % 2 ? 1 : -1, r = Math.floor(i / 2), a0 = P(w.S), an = -Math.PI / 2 + sg * (0.55 + 0.5 * r), L = (900 + 160 * r) * q, Q = []; for (let j = 0; j <= 18; j++) { const u = j / 18, an2 = an + sg * 0.5 * u + 0.1 * Math.sin(t * 2.4 - u * 5 + i); Q.push([a0[0] + Math.cos(an2) * L * u, a0[1] + Math.sin(an2) * L * u]); } RV.chain(D, Q, 13 * q * 1.3, k, {}); } if (!D.G) U.soft(D.c, ox, yy(t) - 420 * q, 900 * q, 860 * q, '#ff3a24', 0.4); },
      over: (D, t) => { F.flash(D, 0.55 * (1 - pr(t, 0, 0.2)), '#1a0006'); if (t > 2.9) F.radial(D, W / 2, H * 0.4, 0.8 * pr(t, 2.9, 3.6), '#1a0006', 1); } });
  }

  // ==================================================================================== i  27.5 - 30   the landing
  {
    const FK = (t) => [[-1500, 640, 0, 1], [-1050, 880, 1, 2], [-1900, 420, 2, 3], [1250, 620, 3, 4], [1650, 900, 4, 5], [2050, 460, 5, 6], [860, 1180, 1, 7], [-700, 1230, 3, 8]].map(([x, z, kind, sd]) => ({ x, z, f: Math.sign(x), v: 520 + 34 * sd, run: true, kind, seed: sd, t }));
    X.fight({ id: 'a9', t0: 27.5, t1: 30, world: 'city', order: ['RAVEN'], cams: [[0, (t) => ({ x: key(t, [[0, 40], [2.5, 6]]), y: key(t, [[0, -430], [0.5, -400, 'out'], [2.5, -640, 'io']]), z: key(t, [[0, 0.62], [0.55, 0.68, 'out'], [1.1, 0.74], [2.5, 1.62, 'io']]), r: 0 }), null]],
      actors: { RAVEN: { f: 1, idle: 0.6, aura: (t) => key(t, [[0, 1.9], [1, 1.1], [1.9, 1.2], [2.1, 1.7]]), spread: (t) => key(t, [[0, 1], [0.12, 0.2, 'out'], [1.2, 0.5]]), core: 1.2, eye: (t) => 1 + 0.9 * env(t, 1.92, 2.5, 0.05, 0.4), keys: X.act([[0, 'aLand', 0], [0.42, 'aLand', 0], [1.15, 'rCalm', 0], [1.6, 'rIdle', 0], [4, 'rIdle', 0]]) } },
      hits: [[0.02, 4, 0, 0, 'RAVEN', { dir: -90, nostop: true, heavy: false }]], quakes: [[0, 0.7, 40], [0.7, 1.5, 9]],
      sfx: [[0, 'ravenland', 1.3], [0.05, 'quake', 0.9], [0.1, 'crowdrun', 0.6], [1.15, 'chainrattle', 0.7], [1.92, 'eyeping', 1.1]],
      stage: (t) => EP.city({ doom: 1, traffic: 0, dmg: 0.12 + 0.1 * pr(t, 0, 0.3), float: 0.8, folk: FK(t), craters: [[0, 430, pr(t, 0, 0.12, 'out'), 0.9 - 0.4 * pr(t, 0.6, 2.4)]], cars: (q) => X.city.cars(0, { drive: 41.4 }).map((p) => Object.assign(p, { o: { brake: 1 } })), quake: [1.4 * env(t, 0, 1.4, 0.05, 1)] }),
      back: (D, t) => EP.nova(D, 0, -40, t, 620, { dur: 0.8, flat: 0.55, seed: 9 }), front: (D, t) => { EP.surgeAt(D, 0, t - 0.03, 2500, 400, { dur: 0.95 }); F.debris(D, 0, 0, t, 34, 1.7, 7); },
      over: (D, t) => { EP.flash(D, t, 0, 0.18, 0.9, '#ffe0d4'); if (t < 0.45) F.radial(D, W / 2, H * 0.7, 1 - t / 0.45, '#1a0006', 1); } });
  }
})(typeof window !== 'undefined' ? window : globalThis);
