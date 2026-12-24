/* TEST FIGHT for the flat style: BLUE and GREEN against RAVEN on the terrace of the city. One take.
 * Moves, order and place are our own (only the PRINCIPLES come from the reference clip). Times are drawings (24 per second). */
(function () {
  'use strict';
  const BC = '#2f7df0', GC = '#27b84a', RC = '#d02a38';
  Flat.scene({
    id: 'test', len: 604, place: 'colonnade', order: ['GREEN', 'RAVEN', 'BLUE'],
    make: (s) => {
      const b = s.actor('BLUE', { x: -560, f: 1, pose: 'stand' }), r = s.actor('RAVEN', { x: 470, f: -1, pose: 'standTall' }), g = s.actor('GREEN', { x: 3560, f: -1, pose: 'runB', d: 217, show: [218, 1e9] });
      // a blow that lands / a blow that is blocked / a blow into the air
      const land = (d, at, dir, pow, col, o = {}) => { s.fx(d, 'thud', Object.assign({ at, dir, pow, col, shake: 9 * pow * pow, sfx: 'hit' }, o)); };
      const block = (d, at, dir, pow = 1, o = {}) => { s.fx(d, 'spark', Object.assign({ at, dir, pow, shake: 5 * pow, sfx: 'block' }, o)); };
      const miss = (d, at, pow = 1) => s.fx(d, 'sound', { at, pow, sfx: 'swing' });

      // ============================================================ 0  two figures, breathing. BLUE sinks into his stance
      s.cam(0, { on: ['BLUE', 'RAVEN'], z: 0.52, fl: 0.74, k: 0.1 });
      b.keep(9); b.to(16, 'nod', { e: 'e' }); b.to(24, 'guard2', { m: 30, e: 'e' }); b.to(31, 'lowOpen', { m: 30, e: 'e' });
      r.keep(10); r.to(17, 'standTall', { e: 's', add: { n: 10, a: 2 } }); r.to(25, 'ready', { m: 0, e: 'e' }); r.to(32, 'guard', { m: 20, e: 'e' });
      s.cam(20, { on: ['BLUE', 'RAVEN'], z: 0.7, k: 0.12, kz: 0.045 });

      // ============================================================ 1  BLUE rushes in: cross, claw, body blow, jab, back fist, turning kick
      s.beat(33);
      b.to(1, 'lowOpen', { m: -34, add: { h: -20, a: 6 }, e: 'e' }); b.to(4, 'dash', { m: 210, e: 'u' }); b.to(7, 'dashLow', { m: 250, e: 'l' });
      s.fx(2, 'flecks', { at: [-520, -190], dir: 0, pow: 1, sfx: 'dash' }); s.fx(2, 'dust', { at: [-560, 0], dir: -1, pow: 0.9 });
      r.to(7, 'guard2', { m: -10 });
      b.to(10, 'wCross', { m: 60, add: { h: -40, a: 14 } }); r.to(10, 'guard2', { m: 6, add: { h: -8 }, e: 's' });
      r.to(12, 'slip', { m: 30, add: { a: 16, h: -16 }, e: 'q' }); b.to(12, 'cross', { e: 'x', add: { h: 20, a: -6 }, hit: { by: 'hL', to: 'RAVEN.S', gap: -60, dy: -118 } }); miss(12, 'BLUE.hL');
      b.to(15, 'fCross', { m: 14, add: { h: 34, a: -10 } }); r.to(15, 'wUpper', { m: 6 });
      b.to(18, 'lean', { m: -96 }); r.to(18, 'upper', { m: 24, e: 'x', add: { a: 12 } }); miss(18, 'RAVEN.hL', 1.1); r.to(20, 'fUpper', { m: 4, add: { a: 8 } });
      b.to(21, 'wCrossLow', { m: 20 }); r.to(23, 'guard', { m: -14 });
      b.to(24, 'gutPunch', { e: 'x', hit: { by: 'hL', to: 'RAVEN.C', gap: 92 } }); r.to(24, 'blockLow', { m: -14, L: { block: 'BLUE.hL', at: 0.6 } }); block(24, 'BLUE.hL', -60);
      b.to(27, 'wJab', { m: -6 }); r.to(27, 'blockMid', { m: -10 });
      b.to(29, 'jab', { e: 'x', hit: { by: 'hR', to: 'RAVEN.H', gap: 104 } }); r.to(29, 'blockHigh', { m: -10, R: { block: 'BLUE.hR', at: 0.7 } }); block(29, 'BLUE.hR', -70);
      r.to(32, 'wBack', { m: 14 }); b.to(32, 'guard', { m: -16 });
      r.to(35, 'backfist', { m: 40, e: 'x' }); b.to(35, 'duck', { m: -10, e: 'q' }); miss(35, 'RAVEN.hR', 1.2);
      b.to(38, 'wBack', { f: -1, m: 40, add: { h: -30 } }); r.to(38, 'guard', { m: -16 });
      r.to(41, 'shell', { m: -6 }); b.to(41, 'sideKick', { f: 1, e: 'xk', hit: { by: 'aR', to: 'RAVEN.C' }, turnAt: 0.3 }); land(41, 'RAVEN.C', 0, 1.15, BC, { shake: 16, sfx: 'heavy' }); s.stop(41, 2);
      r.to(44, 'shellPush', { m: -210, slide: 1, e: 'q' }); r.to(51, 'skid2', { m: -330, slide: 1, e: 'k' });
      b.to(43, 'sideKick', { m: 14, add: { h: 6 }, e: 's' }); b.to(46, 'chamber', { m: 16 }); b.to(51, 'guard', { m: 60 });
      s.cam(10, { on: ['BLUE', 'RAVEN'], z: 0.74, k: 0.16 }); s.cam(41, { on: ['BLUE', 'RAVEN'], z: 0.66, k: 0.2 });

      // ============================================================ 2  RAVEN answers: claw from above, knee, throw over his head, stomp, heel drop
      s.beat(55);
      s.cam(-2, { on: ['BLUE', 'RAVEN'], z: 0.68, k: 0.15 });
      r.to(1, 'four', { m: -10, add: { h: 40 }, e: 'e' }); b.to(2, 'guard2', { m: -6, e: 's' });
      r.to(4, 'dash', { m: 260, e: 'u' }); s.fx(2, 'flecks', { at: [960, -190], dir: 180, pow: 1.1, sfx: 'dash' }); s.fx(2, 'dust', { at: [980, 0], dir: 1, pow: 1 });
      r.to(7, 'dashLow', { x: 560, e: 'l' }); b.to(8, 'guard2', { m: -20, add: { h: -20 } }); r.to(9, 'wOver', { x: 470, add: { h: -20 } });
      b.to(12, 'cross2', { m: -6, R: { block: 'RAVEN.hL', at: 0.8 }, L: { block: 'RAVEN.hL', at: 0.7 } }); r.to(12, 'over', { e: 'x', add: { h: 40, a: -14 }, hit: { by: 'hL', to: 'BLUE.H', gap: 40, dy: -92 } });
      block(12, 'RAVEN.hL', -90, 1.45, { shake: 14, sfx: 'clash' }); s.fx(12, 'dust', { at: [70, 0], pow: 1.2 }); s.stop(12, 2);
      b.to(17, 'cross2', { m: -12, add: { h: -46, a: 6 }, set: { l: [-52, 0.8] }, e: 's' }); r.to(17, 'over', { m: 6, add: { h: 14, a: 4 }, e: 's' });
      r.to(19, 'wPalms', { m: 90, add: { h: 30 } }); b.to(20, 'cross2', { m: -4, add: { h: -30 }, e: 's' });
      b.to(22, 'hGut', { m: -20, y: 26, e: 'q' }); r.to(22, 'knee', { e: 'xk', add: { a: 8 }, hit: { by: 'kR', to: 'BLUE.C' } }); land(22, 'BLUE.C', -118, 1.15, RC, { shake: 14, sfx: 'heavy' }); s.stop(22, 2);
      b.to(26, 'hBow', { m: -50, y: 150 }); r.to(25, 'grab', { m: 20, R: [80, 0.9], L: [60, 0.6] });
      r.to(28, 'grab', { m: 16, add: { a: 8 }, R: { to: 'BLUE.aR' }, L: { to: 'BLUE.aL' } }); b.to(28, 'hBow', { m: -14, y: 120, e: 'n' }); s.fx(28, 'sound', { sfx: 'grab', at: 'BLUE.aR' });
      r.to(31, 'swingUp', { m: 10, add: { h: -30 } }); b.to(31, 'limp', { rot: -46, pin: { j: 'aR', to: 'RAVEN.hR' } });
      r.to(33, 'swingUp', { f: 1, m: 10, set: { r: 60, l: -90 } }); b.to(33, 'limp', { rot: 8, e: 'l', pin: { j: 'aR', to: 'RAVEN.hR' } }); miss(33, 'BLUE.H', 1.4);
      r.to(35, 'swingDown', { m: 24, e: 'x' }); b.to(35, 'limp', { rot: 90, e: 'l', set: { R: [150, 0.95], L: [170, 0.95] }, pin: { j: 'aR', to: 'RAVEN.hR', dy: 40 } });
      land(35, 'BLUE.S', -90, 1.35, RC, { shake: 24, sfx: 'slam' }); s.fx(35, 'dust', { at: 'BLUE.S', dy: 30, pow: 2.3 }); s.fx(35, 'ring', { at: 'BLUE.S', dy: 40, flat: 1, r1: 560 }); s.fx(35, 'smoke', { at: 'BLUE.S', pow: 0.9 }); s.fx(35, 'crack', { at: 'BLUE.S', y: 52, flat: 1, r1: 300 }); s.stop(35, 3);
      b.to(38, 'bounce', { f: -1, rot: 0, m: 0, y: 74, turnAt: 0.1 }); r.to(39, 'swingDown', { m: 0, add: { h: -10 }, e: 's' });
      b.to(42, 'back', { m: -40, e: 'n' }); r.to(43, 'wStomp', { m: 330 });
      b.to(46, 'tuck', { m: -250, y: 40, rot: -150 }); r.to(46, 'stomp', { m: 60, e: 'xk' }); s.fx(46, 'dust', { at: 'RAVEN.aR', pow: 1.5, shake: 12, sfx: 'stomp' }); s.fx(46, 'crack', { at: 'RAVEN.aR', y: 44, flat: 1, r1: 200 });
      b.to(50, 'land', { m: -200, rot: -360 }); r.to(50, 'stomp', { m: 0, add: { h: -10 }, e: 's' });
      b.to(53, 'wSweep', { m: 60 }); r.to(53, 'guard2', { m: 10 });
      b.to(56, 'sweep', { m: 130, e: 'xk' }); r.to(56, 'hop', { m: 10, y: 170, e: 'u' }); miss(56, 'BLUE.aR', 1.2); s.fx(56, 'dust', { at: 'BLUE.aR', dir: -1, pow: 0.8 });
      b.to(59, 'fSweep', { m: -20 }); r.to(59, 'wAxe', { m: 40, y: 150, set: { l: [-10, 0.7] }, e: 'l' });
      b.to(62, 'backHop', { m: -160, y: 60 }); r.to(62, 'axe', { m: 50, e: 'xk' }); s.fx(62, 'dust', { at: 'RAVEN.aR', pow: 1.7, shake: 14, sfx: 'stomp' }); s.fx(62, 'crack', { at: 'RAVEN.aR', y: 48, flat: 1, r1: 230 });
      b.to(66, 'guard2', { m: -150 }); r.to(66, 'guard', { m: 0 });

      // ============================================================ 3  fist against fist, then hand to hand: a blow every four or five drawings
      s.beat(66);
      s.cam(2, { on: ['BLUE', 'RAVEN'], z: 0.74, k: 0.16 });
      b.to(4, 'wCross', { m: 10, add: { h: -20 }, e: 'e' }); r.to(4, 'wCross', { m: 0, add: { h: -20 }, e: 'e' });
      r.to(8, 'cross', { m: 60, e: 'x' }); b.to(8, 'cross', { e: 'x', hit: { by: 'hL', to: 'RAVEN.hL', gap: 44 } });
      block(8, 'RAVEN.hL', -90, 1.7, { dx: 26, shake: 18, sfx: 'clash' }); s.fx(8, 'ring', { at: 'RAVEN.hL', dx: 26, r1: 460 }); s.fx(8, 'smoke', { at: 'RAVEN.hL', pow: 0.8 }); s.stop(8, 3);
      b.to(11, 'brake', { m: -130, slide: 1, e: 'q' }); r.to(11, 'brake', { m: -130, slide: 1, e: 'q' }); b.to(15, 'low', { m: 20 }); r.to(15, 'low', { m: 30 });
      b.to(18, 'wJab', { m: 340, e: 'u' }); r.to(18, 'guard', { m: 60 });
      b.to(20, 'jab', { e: 'x', hit: { by: 'hR', to: 'RAVEN.H', gap: 104 } }); r.to(20, 'blockHigh', { m: -6, R: { block: 'BLUE.hR', at: 0.7 } }); block(20, 'BLUE.hR', -110, 0.9);
      r.to(23, 'wCross', { m: -6, add: { h: 10 } }); b.to(23, 'guard', { m: -10 });
      r.to(25, 'cross', { e: 'x', hit: { by: 'hL', to: 'BLUE.S', gap: -60, dy: -112 }, add: { h: 26, a: -8 } }); b.to(25, 'slip', { m: 14, e: 'q', add: { h: -18, a: 8 } }); miss(25, 'RAVEN.hL', 1.1);
      b.to(29, 'gutPunch', { e: 'x', hit: { by: 'hL', to: 'RAVEN.C', gap: 86 } }); r.to(29, 'blockLow', { m: -20, L: { block: 'BLUE.hL', at: 0.6 } }); block(29, 'BLUE.hL', -120, 1);
      r.to(31, 'wElbow', { m: 130, add: { h: -20 } }); b.to(31, 'guard', { m: -14 });
      r.to(33, 'elbowUp', { e: 'x', hit: { by: 'eR', to: 'BLUE.H', gap: 96 } }); b.to(33, 'blockHigh', { m: -10, R: { to: 'RAVEN.eR', dx: 24, dy: -20 }, L: { to: 'RAVEN.eR', dx: 30, dy: 26 } }); block(33, 'RAVEN.eR', -60, 1.1);
      b.to(36, 'wUpper', { m: 12, add: { h: 20 } }); r.to(36, 'guard', { m: -30 });
      b.to(38, 'upper', { m: 34, e: 'x' }); r.to(38, 'lean', { m: -120 }); miss(38, 'BLUE.hL', 1);
      b.to(40, 'fUpper', { m: 0 }); r.to(41, 'wBack', { m: -20 });
      r.to(43, 'backfist', { e: 'x', hit: { by: 'hR', to: 'BLUE.H', gap: 96, dy: 10 } }); b.to(43, 'blockMid', { m: -14, R: { block: 'RAVEN.hR', at: 0.75 } }); block(43, 'RAVEN.hR', -40, 1.1, { shake: 8 });
      b.to(46, 'chamber', { m: -10 }); r.to(46, 'guard', { m: -8 });
      b.to(48, 'lowKick', { m: 40, e: 'xk', hit: { by: 'aR', to: 'RAVEN.kR', gap: 34 } }); r.to(48, 'chamber', { m: -10 }); block(48, 'RAVEN.kR', -120, 0.9);
      b.to(51, 'wCross', { m: 30 }); r.to(51, 'guard', { m: 0, add: { h: 12 } });
      b.to(53, 'cross', { e: 'x', add: { h: 30, a: -8 }, hit: { by: 'hL', to: 'RAVEN.H' } }); r.to(53, 'hHead', { m: -8, e: 'q', add: { a: 10, n: 8 } }); land(53, 'RAVEN.H', 180, 1.05, BC, { shake: 12, sfx: 'hit' }); s.stop(53, 2);
      r.to(56, 'hHead2', { m: -40, e: 'h' }); b.to(56, 'fCross', { m: 20, add: { h: 20 } });
      b.to(59, 'chamber', { m: 10 }); r.to(59, 'stagger', { m: -30 });
      b.to(62, 'highKick', { e: 'xk', hit: { by: 'aR', to: 'RAVEN.H', gap: 100, dy: 40 } }); r.to(62, 'grab', { m: -10, e: 'q', R: '@BLUE.aK', L: '@BLUE.aK' }); block(62, 'BLUE.aK', 60, 1, { sfx: 'grab', shake: 8 });
      r.to(67, 'grab', { m: 0, add: { h: -14 }, R: '@BLUE.aK', L: '@BLUE.aK', e: 's' }); b.to(67, 'highKick', { m: 6, add: { a: 6, n: -10, h: -10 }, e: 's' });
      r.to(69, 'wCross', { m: 10, R: '@BLUE.aK' }); b.to(69, 'highKick', { m: 14, add: { a: 14 }, e: 's' });
      r.to(71, 'gutPunch', { e: 'x', add: { h: 40, a: -10 }, hit: { by: 'hL', to: 'BLUE.C' } }); b.to(71, 'hGut', { m: -10, y: 30, e: 'q' }); land(71, 'BLUE.C', 0, 1.4, RC, { shake: 20, sfx: 'heavy' }); s.fx(71, 'smoke', { at: 'BLUE.C', pow: 0.7 }); s.stop(71, 3);
      b.to(74, 'hBow', { m: -260, y: 130, e: 'l' }); r.to(74, 'fCross', { m: 14 });
      b.to(78, 'hFly', { m: -360, y: 40, e: 'l' }); r.to(80, 'guard', { m: 0 });
      b.to(81, 'skid', { m: -190, e: 'n' }); b.to(90, 'skid2', { m: -340, slide: 1, e: 'k' }); r.to(84, 'ready', { m: 0 });
      s.cam(70, { on: ['BLUE', 'RAVEN'], z: 0.62, k: 0.2 });

      // ============================================================ 4  GREEN jumps over BLUE: blade from above, low cut, rising cut, double cut. RAVEN throws his chains
      s.beat(78);
      g.run(-13, 3, 300); g.to(1, 'leap', { m: 170, y: 100, e: 'u' }); s.fx(-1, 'sound', { sfx: 'jump', at: 'GREEN.P' });
      g.to(5, 'rise', { m: 300, y: 430, e: 'u' }); g.to(9, 'wSlash', { m: 340, y: 440, e: 'l' }); r.to(9, 'guard2', { m: 0, add: { n: -20 } });
      s.cam(-2, { on: ['RAVEN', 'GREEN', 'BLUE'], z: 0.56, k: 0.26 }); s.cam(9, { on: ['RAVEN', 'GREEN'], z: 0.66, k: 0.34 });
      r.to(13, 'cross2', { m: -6, R: { block: 'GREEN.bR', at: 0.85 }, L: { block: 'GREEN.bR', at: 0.7 } }); g.to(13, 'slash', { y: 150, e: 'x', add: { a: 10 }, hit: { by: 'hR', to: 'RAVEN.H', gap: 190, dy: -60 } });
      block(13, 'GREEN.bR', -90, 1.4, { shake: 14, sfx: 'blade' }); s.fx(13, 'dust', { at: 'RAVEN.P', y: 0, pow: 1.1 }); s.stop(13, 2);
      r.to(17, 'cross2', { m: -14, add: { h: -20 }, e: 's' }); g.to(17, 'land', { m: 30, e: 'n' });
      g.to(19, 'wCut', { m: 20, add: { h: -60 } }); g.to(21, 'cut', { m: 90, e: 'x', add: { h: -50, a: 6 }, set: { R: [66, 1] } }); r.to(21, 'hop', { m: -30, y: 170, e: 'u' }); miss(21, 'GREEN.tR', 1.2);
      g.to(24, 'wRise', { m: 40 }); r.to(24, 'fallLand', { m: -40, y: 90, e: 'l' });
      g.to(26, 'riseCut', { m: 70, e: 'x' }); r.to(26, 'lean', { m: -80, e: 'n' }); miss(26, 'GREEN.tR', 1.2);
      g.to(29, 'wX', { m: 60 }); r.to(29, 'guard', { m: -20 });
      g.to(32, 'xCut', { e: 'x', hit: { by: 'hR', to: 'RAVEN.C', gap: 200, dy: -20 } }); r.to(32, 'shell', { m: 0, R: { block: 'GREEN.bR', at: 0.85 }, L: { block: 'GREEN.bL', at: 0.85 } }); block(32, 'GREEN.bR', -120, 1.6, { shake: 16, sfx: 'blade' }); s.stop(32, 2);
      r.to(35, 'shellPush', { m: -210, slide: 1, e: 'q' }); r.to(40, 'low', { m: -170, slide: 1 }); g.to(35, 'fSlash', { m: 10 }); g.to(39, 'guard2', { m: 20 });
      // the chains: three are knocked away, the fourth holds his arm - and he uses the pull
      r.to(43, 'palms', { m: 30, e: 'x' }); r.lash(45, 0, { to: 'GREEN.bR', up: 260 }); g.to(45, 'blockHigh', { m: -20, e: 'q', set: { R: [118, 0.86] } }); block(45, 'GREEN.bR', -30, 1, { sfx: 'chain' });
      r.lash(49, 1, { to: 'GREEN.bR', up: 90 }); g.to(47, 'wCut', { m: 0 }); g.to(49, 'slash', { m: 10, e: 'x' }); block(49, 'GREEN.bR', 20, 1, { sfx: 'chain' }); r.to(49, 'palms', { m: 10, sw: 1, add: { h: 14 } });
      r.lash(53, 2, { to: 'GREEN.bR', up: 330 }); g.to(51, 'wRise', { m: -10 }); g.to(53, 'riseCut', { m: 0, e: 'x' }); block(53, 'GREEN.bR', -80, 1, { sfx: 'chain' });
      r.lash(58, 3, { to: 'GREEN.hR', up: 120, n: 9, follow: 1 }); r.to(56, 'palms', { m: 0, add: { h: -8 } }); g.to(56, 'fRise', { m: -20 }); g.to(58, 'guard', { m: 0, set: { R: [92, 0.9] } }); s.fx(58, 'sound', { sfx: 'grab', at: 'GREEN.hR' });
      r.to(61, 'yank', { m: -40 }); g.to(61, 'stagger2', { m: 60, set: { R: [100, 1] } }); g.to(64, 'leap', { m: 330, y: 130, e: 'u', set: { R: [96, 1] } });
      r.to(67, 'hHead', { m: -10, e: 'q', add: { a: 6 } }); g.to(67, 'jumpKick', { y: 250, e: 'xk', hit: { by: 'aR', to: 'RAVEN.H' } }); land(67, 'RAVEN.H', 180, 1.25, GC, { shake: 16, sfx: 'heavy' }); s.stop(67, 3);
      r.to(70, 'hHead2', { m: -60, e: 'h' }); g.to(70, 'tuck', { x: 300, y: 480, rot: 120, e: 'u' }); g.to(74, 'tuck', { x: -220, y: 400, rot: 300, e: 'l' }); g.to(78, 'land', { f: 1, x: -700, rot: 0, e: 'n', turnAt: 0.2 });
      r.to(75, 'stagger', { m: -20 }); r.to(79, 'wide', { m: 0 });
      s.cam(40, { on: ['RAVEN', 'GREEN'], z: 0.64, k: 0.3 });
      // BLUE meanwhile: up again, and back into the fight
      b.keep(24); b.to(34, 'kneel', { m: 10, e: 'e' }); b.to(46, 'low', { m: 0, e: 'e' }); b.to(60, 'lowOpen', { m: -20, e: 'e' }); b.to(64, 'dash', { m: 300, e: 'u' }); s.fx(63, 'dust', { at: 'BLUE.P', y: 0, dir: 1, pow: 0.9, sfx: 'dash' }); b.to(70, 'dashLow', { x: 1320, e: 'l' });
      s.cam(73, { on: ['RAVEN', 'GREEN', 'BLUE'], z: 0.62, k: 0.26, w: { RAVEN: 2 } });

      // ============================================================ 5  two against one: both sides at once, back fist, the thrown friend comes back as a kick
      s.beat(76);
      b.to(0, 'wCross', { x: 730, add: { h: -20 }, e: 'n' }); b.to(5, 'wCross', { m: 20, add: { h: -34, a: 4 }, e: 's' }); g.to(5, 'wCut', { m: 60 });
      r.to(6, 'wide', { m: 0, set: { R: [80, 0.6], L: [-80, 0.6] } });
      r.to(8, 'wide', { m: 0, R: { block: 'BLUE.hL', at: 0.75 }, L: { block: 'GREEN.bR', at: 0.8, s: -1 } }); b.to(8, 'cross', { e: 'x', add: { h: 24 }, hit: { by: 'hL', to: 'RAVEN.S', gap: 150, dy: -50 } }); g.to(8, 'cut', { e: 'x', hit: { by: 'hR', to: 'RAVEN.S', gap: 230, dy: -10 } });
      block(8, 'BLUE.hL', -120, 1.1, { sfx: 'block' }); block(8, 'GREEN.bR', -60, 1.1, { sfx: 'blade' }); s.stop(8, 2);
      b.to(11, 'wJab', { m: -20 }); g.to(11, 'wSlash', { m: -30 }); r.to(11, 'wide', { m: 0, add: { h: 20 }, set: { R: [70, 0.6], L: [-100, 0.6] } });
      r.to(14, 'horse', { m: 0, R: { block: 'BLUE.hL', at: 0.75 }, L: { block: 'GREEN.bR', at: 0.8, s: -1 } }); b.to(14, 'gutPunch', { e: 'x', add: { h: 20 }, hit: { by: 'hL', to: 'RAVEN.C', gap: 150 } }); g.to(14, 'slash', { e: 'x', add: { a: -8 }, hit: { by: 'hR', to: 'RAVEN.S', gap: 220, dy: 30 } });
      block(14, 'BLUE.hL', -120, 1.1, { sfx: 'block' }); block(14, 'GREEN.bR', -60, 1.1, { sfx: 'blade' });
      r.to(17, 'wBack', { f: 1, m: 0, add: { h: -30 } }); b.to(17, 'guard', { m: -30 }); g.to(17, 'guard', { m: 10 });
      r.to(20, 'backfist', { f: -1, m: 0, e: 'x', turnAt: 0.3, hit: { by: 'hR', to: 'GREEN.H' } }); g.to(20, 'hTurn', { m: 0, e: 'q', add: { a: -30 } }); land(20, 'GREEN.H', 180, 1.15, RC, { shake: 14 }); s.stop(20, 2);
      g.to(24, 'hFly2', { m: -430, y: 110, e: 'l' }); g.to(28, 'bounce', { m: -360, y: 0, e: 'n' }); s.fx(28, 'dust', { at: 'GREEN.C', y: 0, dir: -1, pow: 1.1, sfx: 'thump' });
      b.to(20, 'chamber', { m: 30 }); b.to(24, 'jumpKick', { y: 150, e: 'xk', hit: { by: 'aR', to: 'RAVEN.S', gap: 70 } }); r.to(24, 'grab', { f: 1, m: 0, e: 'q', turnAt: 0.2, R: '@BLUE.aK', L: '@BLUE.aK' }); block(24, 'BLUE.aK', -60, 1.1, { sfx: 'grab', shake: 9 });
      r.to(27, 'swingUp', { m: 10, add: { h: -50 }, set: { R: [110, 0.9], L: [96, 0.9] } }); b.to(27, 'limp', { rot: -76, pin: { j: 'aR', to: 'RAVEN.hR' } });
      r.to(30, 'swingUp', { m: 0 }); b.to(30, 'limp', { rot: -14, e: 'l', pin: { j: 'aR', to: 'RAVEN.hR' } }); miss(30, 'BLUE.H', 1.4);
      r.to(32, 'swingUp', { f: -1, m: 0, set: { R: [130, 0.95], L: [120, 0.9] } }); b.to(32, 'limp', { rot: 44, e: 'l', pin: { j: 'aR', to: 'RAVEN.hR' } });
      r.to(35, 'swingDown', { m: 40, e: 'x' }); b.to(35, 'stretch', { x: -800, y: 400, rot: 84, e: 'l' });
      s.cam(27, { on: ['RAVEN', 'GREEN', 'BLUE'], z: 0.56, k: 0.3, w: { GREEN: 2 } });
      // GREEN is up again, catches his hands, turns with the weight and sends him back
      g.to(32, 'tuck', { m: -120, y: 60, rot: -200 }); g.to(35, 'low', { m: -30, rot: -360 }); g.to(39, 'swingUp', { m: -20, set: { R: [150, 0.96], L: [120, 0.8] } });
      b.to(39, 'stretch', { rot: 98, e: 'l', pin: { j: 'hR', to: 'GREEN.hR' } }); s.fx(39, 'sound', { sfx: 'grab', at: 'GREEN.hR' });
      g.to(42, 'swingUp', { m: -10 }); b.to(42, 'stretch', { rot: 176, e: 'l', pin: { j: 'hR', to: 'GREEN.hR' } });
      g.to(45, 'grab', { f: -1, m: 0, add: { h: -20, a: 10 }, set: { R: [96, 0.96], L: [86, 0.9] } }); b.to(45, 'stretch', { rot: 254, pin: { j: 'hR', to: 'GREEN.hR' } });
      g.to(48, 'grab', { m: -20, add: { h: -46, a: -10 }, set: { R: [88, 0.96], L: [78, 0.9] }, e: 's' }); b.to(48, 'stretch', { rot: 264, e: 's', pin: { j: 'hR', to: 'GREEN.hR' } });
      g.to(51, 'swingUp', { f: 1, m: 10 }); b.to(51, 'stretch', { rot: 186, e: 'n', pin: { j: 'hR', to: 'GREEN.hR' } }); miss(51, 'BLUE.aR', 1.5);
      g.to(53, 'over', { m: 60, e: 'x' }); b.to(53, 'dropKick', { f: 1, x: -1180, y: 360, rot: 0, e: 'l', turnAt: 0.1 }); s.fx(53, 'flecks', { at: 'BLUE.C', dir: 0, pow: 1.1, sfx: 'dash' });
      r.to(39, 'guard', { m: -10 }); r.to(50, 'guard2', { m: 0 }); r.to(58, 'shell', { m: -10 });
      b.to(58, 'dropKick', { y: 190, e: 'l', hit: { by: 'aR', to: 'RAVEN.S', gap: 60, dy: 20 } }); land(58, 'RAVEN.S', 0, 1.75, BC, { shake: 28, sfx: 'huge' }); s.fx(58, 'shaft', { at: 'RAVEN.S', dir: -38 }); s.fx(58, 'smoke', { at: 'RAVEN.S', pow: 1.1 }); s.fx(58, 'ring', { at: 'RAVEN.S', r1: 520 }); s.stop(58, 4);
      r.to(62, 'hFly', { m: -360, y: 170, e: 'l' }); r.to(66, 'hFly2', { m: -330, y: 60, e: 'l' }); r.to(69, 'slam', { m: -170, e: 'n' }); s.fx(69, 'dust', { at: 'RAVEN.C', y: 0, pow: 2, dir: 1, shake: 16, sfx: 'slam' }); s.fx(69, 'crack', { at: 'RAVEN.C', y: 50, flat: 1, r1: 260 });
      r.to(73, 'bounce', { m: -150, y: 60 }); r.to(77, 'back', { m: -110, e: 'n' }); s.fx(77, 'dust', { at: 'RAVEN.C', y: 0, pow: 1.2, dir: 1, sfx: 'thump' }); r.to(82, 'back', { m: -70, slide: 1 });
      b.to(62, 'backHop', { m: -120, y: 170 }); b.to(67, 'land', { m: -60, e: 'n' }); b.to(74, 'guard2', { m: 20, e: 'e' });
      g.to(58, 'fOver', { m: 20 }); g.to(63, 'low', { m: 40 }); g.to(73, 'guard2', { m: 20, e: 'e' }); g.run(78, 6, 260);
      s.cam(46, { on: ['RAVEN', 'GREEN', 'BLUE'], z: 0.58, k: 0.2 }); s.cam(59, { on: ['RAVEN', 'BLUE'], z: 0.62, k: 0.3, dx: 60 });

      // ============================================================ 6  RAVEN gets up. GREEN is thrown back, BLUE takes the beating, gets up once more: one fist
      s.beat(84);
      r.to(4, 'fSweep', { m: 0, e: 'e' }); r.to(9, 'kneelHand', { m: -20, e: 'e' }); r.to(16, 'ready', { m: 10, e: 'e' });
      b.to(0, 'guard2', { m: 0, add: { h: -8, a: 2 }, e: 's' }); b.to(10, 'guard2', { m: 0, add: { h: 4, a: -2 }, e: 's' }); b.walk(15, 1, 5, 240); b.to(25, 'guard2', { m: 110, e: 'l' });
      s.cam(0, { on: ['RAVEN', 'BLUE', 'GREEN'], z: 0.62, k: 0.16 });
      s.fx(17, 'dust', { at: 'GREEN.P', y: 0, dir: -1, pow: 1, sfx: 'dash' }); s.fx(17, 'flecks', { at: 'GREEN.C', dir: 0, pow: 1 }); g.to(19, 'dashLow', { x: 330, e: 'l' });
      g.to(22, 'wCut', { x: 440 }); r.to(22, 'guard', { m: 10 }); g.to(24, 'cut', { e: 'x', add: { h: 30, a: -8 }, hit: { by: 'hR', to: 'RAVEN.S', gap: 40, dy: -130 } }); r.to(24, 'duck', { m: 10, e: 'q' }); miss(24, 'GREEN.tR', 1.3);
      g.to(27, 'fCut', { m: 20 }); r.to(27, 'wPalms', { m: 0, add: { h: -20 } });
      r.to(29, 'palms', { e: 'x', hit: { by: 'hR', to: 'GREEN.C' } }); g.to(29, 'hGut', { m: -20, y: 20, e: 'q' }); land(29, 'GREEN.C', 180, 1.4, RC, { shake: 20, sfx: 'heavy' }); s.fx(29, 'smoke', { at: 'GREEN.C', pow: 0.8 }); s.stop(29, 3);
      g.to(33, 'hFly', { m: -540, y: 260, e: 'l' }); g.to(37, 'hFly2', { m: -580, y: 170, e: 'l' }); g.to(41, 'slam', { m: -480, e: 'n' }); s.fx(41, 'dust', { at: 'GREEN.C', y: 0, dir: -1, pow: 1.6, sfx: 'thump' }); g.to(47, 'back', { m: -260, slide: 1 });
      b.to(28, 'lowOpen', { m: 60 }); b.to(31, 'dash', { m: 230, e: 'u' }); s.fx(29, 'dust', { at: 'BLUE.P', y: 0, dir: -1, pow: 0.9, sfx: 'dash' }); b.to(34, 'dashLow', { m: 300, e: 'l', add: { h: -10 } }); r.to(33, 'palms', { m: 0, e: 's' });
      b.to(37, 'wCross', { x: 440, add: { h: -20 } }); r.to(37, 'guard', { m: -10 });
      s.cam(32, { on: ['RAVEN', 'BLUE'], z: 0.74, k: 0.26 });
      b.to(39, 'cross', { e: 'x', add: { h: 26 }, hit: { by: 'hL', to: 'RAVEN.H', gap: 108 } }); r.to(39, 'blockHigh', { m: -10, R: { block: 'BLUE.hL', at: 0.7 } }); block(39, 'BLUE.hL', -70, 1.1);
      r.to(41, 'wCross', { m: 50, add: { h: 14 } }); b.to(42, 'guard', { m: -14 });
      r.to(43, 'cross', { e: 'x', add: { h: 24 }, hit: { by: 'hL', to: 'BLUE.H' } }); b.to(43, 'hHead', { m: -4, e: 'q', add: { a: 14, n: 16 } }); land(43, 'BLUE.H', 180, 0.85, RC, { shake: 8 });
      b.to(46, 'blockMid', { m: -40 }); r.to(46, 'wBack', { m: 50 });
      r.to(48, 'backfist', { e: 'x', hit: { by: 'hR', to: 'BLUE.H', gap: 100, dy: 14 } }); b.to(48, 'blockHigh', { m: -10, R: { block: 'RAVEN.hR', at: 0.75 } }); block(48, 'RAVEN.hR', -120, 1.1);
      r.to(50, 'wCrossLow', { m: -90, add: { h: 20 } }); b.to(50, 'guard', { m: -10 });
      r.to(52, 'gutPunch', { e: 'x', add: { h: 30 }, hit: { by: 'hL', to: 'BLUE.C' } }); b.to(52, 'hGut2', { m: 0, e: 'q', add: { h: 50, a: -10 } }); land(52, 'BLUE.C', 180, 0.95, RC, { shake: 10 });
      r.to(55, 'wElbow', { m: 260 }); b.to(55, 'hGut2', { m: -30, add: { h: 30 }, e: 's' });
      r.to(57, 'elbowUp', { e: 'x', hit: { by: 'eR', to: 'BLUE.H', gap: 86 } }); b.to(57, 'hHead', { m: -10, e: 'q', add: { a: 6 } }); land(57, 'BLUE.H', -150, 0.95, RC, { shake: 10 });
      r.to(60, 'wUpper', { m: 60 }); b.to(60, 'stagger', { m: -20 });
      r.to(62, 'upper', { e: 'x', set: { L: [138, 0.97] }, add: { a: 8 }, hit: { by: 'hL', to: 'BLUE.H', dy: 20 } }); b.to(62, 'hUp', { m: 0, y: 30, e: 'q', add: { a: 10, c: 8 } }); land(62, 'BLUE.H', -110, 1.4, RC, { shake: 20, sfx: 'heavy' }); s.stop(62, 3);
      b.to(65, 'hUp', { m: -150, y: 330, rot: -34, e: 'l' }); b.to(70, 'hFly2', { m: -150, y: 560, rot: -10, e: 'u' }); r.to(65, 'crouch', { m: -10 }); r.to(68, 'leap', { m: 0, y: 260, e: 'u' });
      s.cam(63, { on: ['RAVEN', 'BLUE'], z: 0.58, k: 0.24, kz: 0.14 });
      r.to(71, 'wHammer', { m: 0, y: 580, e: 'u' }); b.to(74, 'hFly2', { m: -20, y: 540, rot: -4, e: 'l' });
      r.to(74, 'hammer', { y: 520, e: 'x', hit: { by: 'hR', to: 'BLUE.C' } }); land(74, 'BLUE.C', 100, 1.3, RC, { shake: 16, sfx: 'heavy' }); s.stop(74, 2);
      b.to(77, 'slam', { m: -70, y: 0, rot: 0, e: 'l' }); s.fx(77, 'thud', { at: 'BLUE.C', dir: -90, pow: 1.3, col: RC, shake: 28, sfx: 'slam' }); s.fx(77, 'dust', { at: 'BLUE.C', y: 0, pow: 2.5 }); s.fx(77, 'ring', { at: 'BLUE.C', y: -4, flat: 1, r1: 640 }); s.fx(77, 'smoke', { at: 'BLUE.C', pow: 1.1 }); s.fx(77, 'crack', { at: 'BLUE.C', y: 50, flat: 1, r1: 330 }); s.stop(77, 3);
      b.to(81, 'bounce', { m: -200, y: 100 }); b.to(85, 'back', { m: -170, e: 'n' }); s.fx(85, 'dust', { at: 'BLUE.C', y: 0, dir: -1, pow: 1, sfx: 'thump' }); b.to(90, 'back', { m: -90, slide: 1 });
      r.to(79, 'fallLand', { m: -150, y: 270, e: 'l' }); r.to(84, 'land', { m: -310, e: 'n' }); r.to(92, 'standTall', { m: 0, e: 'e', add: { n: 8 } });
      // he walks closer without hurry
      s.cam(80, { on: ['RAVEN', 'BLUE'], z: 0.72, k: 0.14 });
      r.to(98, 'stepA', { m: 126, e: 'l', add: { a: -8 } }); r.to(104, 'stepB', { m: 126, e: 'l', add: { a: -8 } }); r.to(110, 'guard', { m: 0 });
      b.to(97, 'fSweep', { m: 10, e: 'e' }); b.to(103, 'kneelHand', { m: 40, e: 'e' }); b.to(111, 'guard2', { m: 20, e: 'e' });
      s.fx(102, 'flame', { at: 'BLUE.hL', n: 28, pow: 1.5, sfx: 'power' }); r.to(114, 'low', { m: 0 });
      s.cam(100, { on: ['RAVEN', 'BLUE'], z: 0.84, k: 0.14 });
      b.to(116, 'wCrossLow', { m: -40, add: { h: -10 }, e: 'e' }); r.to(117, 'dash', { m: 130, e: 'u' }); s.fx(115, 'dust', { at: 'RAVEN.P', y: 0, dir: 1, pow: 1, sfx: 'dash' });
      r.to(120, 'wOver', { m: 110, add: { h: -30 } }); b.to(120, 'wCrossLow', { m: 10, add: { h: -16, a: 4 }, e: 's' });
      r.to(123, 'over', { m: 90, e: 'x', add: { h: 50, a: -10 }, set: { L: [100, 1] } }); b.to(123, 'cross', { e: 'x', add: { h: -14, a: 10 }, hit: { by: 'hL', to: 'RAVEN.C', gap: 58 } });
      s.fx(123, 'neg', { col: '#6fb0ff' }); land(123, 'RAVEN.C', 0, 2.1, BC, { shake: 34, sfx: 'huge' }); s.fx(123, 'ring', { at: 'RAVEN.C', r1: 760 }); s.fx(123, 'ring', { at: 'RAVEN.C', y: -4, flat: 1, r1: 900 }); s.fx(123, 'shaft', { at: 'RAVEN.C', dir: -30, pow: 1.3 }); s.fx(123, 'smoke', { at: 'RAVEN.C', pow: 1.6 }); s.stop(123, 6);
      r.to(126, 'hGut', { m: -200, y: 60, e: 'l' }); r.to(130, 'hGut', { m: -260, y: 20, e: 'l' }); r.to(133, 'hGut2', { m: -170, slide: 1, e: 'l' }); r.to(144, 'skid2', { m: -330, slide: 1 });
      b.to(126, 'fCross', { m: 40, add: { h: -6 } }); b.to(137, 'fCross', { m: 4, add: { h: -12 }, e: 's' }); b.to(148, 'guard', { m: 0, e: 'e' });
      s.cam(124, { on: ['RAVEN', 'BLUE'], z: 0.62, k: 0.22 }); s.cam(139, { on: ['RAVEN', 'BLUE', 'GREEN'], z: 0.6, k: 0.09, kz: 0.05 });
      g.to(108, 'kneel', { m: 160, e: 'e' }); g.to(120, 'low', { m: 60, e: 'e' }); g.run(128, 2, 200); g.to(136, 'stepA', { m: 90 }); g.to(141, 'guard', { m: 40 }); g.keep(152);
      r.to(154, 'kneel', { m: 0, e: 'e' }); r.to(166, 'ready', { m: 10, e: 'e' }); r.to(178, 'standTall', { m: 0, e: 'e', add: { n: 6 } });
      b.keep(160); b.keep(182); g.keep(164); g.keep(184); r.keep(192);
    },
  });
})();
