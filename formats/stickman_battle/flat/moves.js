/* FLAT STYLE — moves: writes a fight in short lines. Load after powers.js.
 *   const K = Flat.director(s);              inside make(s). At the end: K.done()
 *   K.k(id, d, 'pose', {...})                 a key that must be there (options as in actor.to)
 *   K.duel(d, 'BLUE', 'RAVEN', 'jab:block 4 cross:slip 5 <upper:lean 4 low:hit*1.2')     → drawing of the last contact
 *        move:answer, number = drawings to the next contact, < = the second one attacks, *1.2 = power. First contact is on drawing d
 *   K.ex(d, attacker, move, defender, answer, { pow, stop, col, gap, dy, wind: 0, aft: 0, fx: 0 })
 *   K.both(d, a, move, b, move, who)          two attack from both sides, he blocks both
 *   K.fly(id, d, { m, h, how: 'skid' | 'slam' | 'flip' | 'roll', up })       what happens to a body that was hit at d      → drawing on which he stands again
 *   K.dash(id, d0, d1, { to, gap | m })       K.jump(id, d0, d1, { to, gap | m, h, mid, end })       K.rise(id, d, from)       K.go(id, d0, d1, m)  walks
 *   K.foe[id] = who he looks at while he waits (heroes: RAVEN)
 * Wind-up, follow-through and guard come by themselves and give way when there is no time. Nobody ever stands still: waiting fighters shift their weight. */
(function (G) {
  'use strict';
  const Q = G.Flat, { B, RAD, clamp } = Q, S = (a) => Math.sin(a * RAD);
  // how far in front of the origin a joint is in a pose
  const fwd = (name, j, add = {}) => { const p = Object.assign({}, Q.POSES[name]); for (const k in add) if (typeof add[k] === 'number') p[k] = (p[k] || 0) + add[k]; const hip = p.hx || 0, c = hip + S(p.a) * B.T1, s = c + S(p.a + p.c) * B.T2; if (j === 'P') return hip; if (j === 'C') return c; if (j === 'S') return s; if (j === 'H') return s + S(p.a + p.c + p.n) * (B.NECK + B.HR); const arm = 'he'.includes(j[0]), v = arm ? p[j[1]] : Array.isArray(p.r) ? p.r : p.l; if (!Array.isArray(v)) return s + 150; const [u, w] = arm ? [B.UA, B.FA] : [B.TH, B.SH], o = arm ? s : hip; if (j[0] === 'h' || j[0] === 'a') return o + S(v[0]) * v[1] * (u + w); const g = Math.min(u + w - 1, v[1] * (u + w)), r = Q.ik(S(v[0]) * g, Math.cos(v[0] * RAD) * g, u, w, arm ? v[2] || 1 : -(v[2] || 1)); return o + S(r[0]) * u; };
  Q.fwd = fwd;

  const MV = {
    cross: { w: 'wCross', s: 'cross', f: 'fCross', by: 'hL', to: 'H', add: { h: 24, a: -7 }, fadd: { h: 30, a: -8 } },
    low: { w: 'wCrossLow', s: 'gutPunch', f: 'fCross', by: 'hL', to: 'C', add: { h: 20, a: -4 }, fadd: { h: 20 } },
    jab: { w: 'wJab', s: 'jab', f: 'guard', by: 'hR', to: 'H', lead: 2, step: 44 },
    body: { w: 'wJab', s: 'jab', f: 'guard2', by: 'hR', to: 'C', lead: 2, step: 44, add: { h: -40, a: 14 } },
    upper: { w: 'wUpper', s: 'upper', f: 'fUpper', by: 'hL', to: 'H', add: { a: 8 }, step: 60, dy: 40 },
    over: { w: 'wOver', s: 'over', f: 'fOver', by: 'hL', to: 'H', add: { h: 40, a: -14 } },
    hammer: { w: 'wHammer', s: 'hammer', f: 'fOver', by: 'hR', to: 'H', lead: 4, add: { h: 36, a: -10 }, dy: -40 },
    back: { w: 'wBack', s: 'backfist', f: 'guard2', by: 'hR', to: 'H', step: 60 },
    elbow: { w: 'wElbow', s: 'elbowUp', f: 'guard', by: 'eR', to: 'H', lead: 2, step: 60 },
    palms: { w: 'wPalms', s: 'palms', f: 'brace', by: 'hR', to: 'C' },
    ram: { w: 'low', s: 'shoulder', f: 'fCross', by: 'S', to: 'C', step: 150, gap: 70 },
    head: { w: 'wHead', s: 'headbutt', f: 'guard2', by: 'H', to: 'C', gap: 88, step: 60 },
    bash: { w: 'shield', s: 'bash', f: 'shield', by: 'hR', to: 'C', gap: 74, step: 90 },
    front: { w: 'chamber', s: 'frontKick', f: 'chamber', by: 'aR', to: 'C', kick: 1, step: 50 },
    side: { w: 'chamber', s: 'sideKick', f: 'chamber', by: 'aR', to: 'C', kick: 1, step: 50 },
    high: { w: 'chamber', s: 'highKick', f: 'fHighKick', by: 'aR', to: 'H', kick: 1, step: 50 },
    shin: { w: 'chamber', s: 'lowKick', f: 'guard', by: 'aR', to: 'kR', kick: 1, step: 40, gap: 34 },
    knee: { w: 'wElbow', s: 'knee', f: 'guard', by: 'kR', to: 'C', kick: 1, step: 80 },
    spin: { w: 'wBack', s: 'sideKick', f: 'chamber', by: 'aR', to: 'C', kick: 1, step: 60, turn: 1, wadd: { h: -30 } },
    spinh: { w: 'wBack', s: 'highKick', f: 'fHighKick', by: 'aR', to: 'H', kick: 1, step: 60, turn: 1 },
    sweep: { w: 'wSweep', s: 'sweep', f: 'fSweep', by: 'aR', to: 'aR', kick: 1, step: 60, gap: 40, dy: -8 },
    axe: { w: 'wAxe', s: 'axe', f: 'low', by: 'aR', to: 'H', kick: 1, step: 60, lead: 4 },
    fly: { w: 'leap', s: 'jumpKick', f: 'fallLand', by: 'aR', to: 'H', kick: 1, step: 200, y: 160, wy: 90, fy: 60 },
    drop: { w: 'leap', s: 'dropKick', f: 'hFly', by: 'aR', to: 'C', kick: 1, step: 220, y: 60, wy: 60, fy: 30 },
    superman: { w: 'leap', s: 'divePunch', f: 'fallLand', by: 'hL', to: 'H', step: 240, y: 120, wy: 110, fy: 50 },
    slash: { w: 'wSlash', s: 'slash', f: 'fSlash', by: 'hR', to: 'S', gap: 205, dy: -20, blade: 1, step: 90 },
    cut: { w: 'wCut', s: 'cut', f: 'fCut', by: 'hR', to: 'C', gap: 215, dy: -10, blade: 1, step: 90 },
    rise: { w: 'wRise', s: 'riseCut', f: 'fRise', by: 'hR', to: 'H', gap: 200, blade: 1, step: 70 },
    xcut: { w: 'wX', s: 'xCut', f: 'fSlash', by: 'hR', to: 'C', gap: 200, dy: -20, blade: 1, step: 100 },
    stab: { w: 'wCut', s: 'stab', f: 'fSlash', by: 'hR', to: 'C', gap: 225, blade: 1, step: 120 },
  };
  Q.MV = MV;
  const STANCE = ['guard', 'guard2', 'guard', 'low'], REACH = (m, s) => fwd(m.s, m.by === 'S' ? 'S' : m.by, m.add) * s;

  Q.director = (s) => {
    const L = {}, K = { L, foe: {}, stance: {}, still: {}, gap: {} }, A = (id) => s.actors[id], abs = (d) => s.base + d;
    const put = (id, d, pose, o, x = {}) => { if (!A(id)) throw new Error('no fighter ' + id); (L[id] = L[id] || []).push(Object.assign({ t: abs(d), pose, o: o || {} }, x)); };
    K.k = (id, d, pose, o, x) => { put(id, d, pose, o, x); return K; };
    const col = (id) => (Q.COL[id] ? Q.COL[id].col : '#c9ccd6');
    const PF = { BLUE: 1, ORANGE: 1 };

    K.ex = (d, att, move, def, ans, o = {}) => {
      const m = Object.assign({}, MV[move], o.mv), a = A(att), t = A(def), p = o.pow || 1; if (!MV[move]) throw new Error('no move ' + move); const heavy = p >= 1.2, blade = m.blade, by = m.by === 'aR' ? 'aK' : m.by === 'kR' ? 'kK' : m.by, pt = `${att}.${by}`, kick = m.kick, e = kick ? 'xk' : 'x', to = o.to || m.to; K.foe[att] = def; K.foe[def] = o.keepFoe ? K.foe[def] : att;
      const strike = Object.assign({ e, face: def }, m.add ? { add: m.add } : {}, m.y ? { y: m.y } : {}, m.turn ? { turnAt: 0.3 } : {}, o.a), D = { face: att }, ax = {}, dx = { after: [] };
      const reach = REACH(m, a.s); let gap = m.gap === undefined ? undefined : m.gap, cg = gap === undefined ? (to === 'H' ? B.HR * t.s : B.TW / 2 * t.s) + 18 * a.s : gap, dy = m.dy || 0, dp = 'guard', near = 0;
      const land = () => { s.fx(d, 'thud', { at: `${def}.${to === 'aR' ? 'aR' : to}`, dir: 0, pow: (kick ? 1.05 : 1) * p, col: o.col || col(att), shake: 9 * p * p, sfx: o.sfx || (blade ? 'blade' : p >= 1.45 ? 'huge' : heavy ? 'heavy' : 'hit'), dirOf: att, dy: to === 'aR' ? -20 : 0 }); const st = o.stop === undefined ? (p >= 1.45 ? 3 : heavy ? 2 : 0) : o.stop; if (st) s.stop(d, st); };
      const spark = (at, k = 1) => { s.fx(d, 'spark', { at, dir: -70, pow: k * p, shake: 5 * p, sfx: o.sfx || (blade ? 'blade' : p >= 1.35 ? 'clash' : 'block') }); if (o.stop || p >= 1.35) s.stop(d, o.stop || 2); };
      const miss = () => s.fx(d, 'sound', { at: `${att}.${by}`, pow: 1.1 * p, sfx: 'swing' });
      const base = { m: -10 };
      switch (ans) {
        case 'block': {
          if (blade) { gap = to === 'H' ? 200 : 205; dy = to === 'H' ? -60 : dy; dp = to === 'H' || move === 'slash' ? 'cross2' : 'shell'; Object.assign(D, base, { R: { block: `${att}.bR`, at: 0.85 }, L: { block: `${att}.${move === 'xcut' ? 'bL' : 'bR'}`, at: 0.72 } }); spark(`${att}.bR`, 1.1); break; }
          if (move === 'shin') { dp = 'chamber'; Object.assign(D, base); spark(`${def}.kR`, 0.9); break; }
          if (to === 'H') { gap = (move === 'over' || move === 'hammer' || move === 'axe' ? 44 : 104) * (t.s > 1.05 ? 1 : 0.95); if (move === 'over' || move === 'hammer' || move === 'axe') { dy = -92; dp = 'cross2'; Object.assign(D, base, { R: { block: pt, at: 0.8 }, L: { block: pt, at: 0.7 } }); spark(pt, 1.15); s.fx(d, 'dust', { at: `${def}.P`, y: 0, pow: 0.9 }); } else { dp = move === 'back' ? 'blockMid' : 'blockHigh'; Object.assign(D, base, move === 'elbow' || move === 'head' ? { R: { to: pt, dx: 24, dy: -20 }, L: { to: pt, dx: 30, dy: 26 } } : kick ? { R: { block: pt, at: 0.7 }, L: { block: pt, at: 0.6 } } : { R: { block: pt, at: 0.7 } }); if (move === 'upper') { dp = 'blockLow'; gap = 90; D.R = undefined; delete D.R; D.L = { block: pt, at: 0.6 }; D.add = { h: 20 }; dy = 120; } spark(pt); } break; }
          gap = kick ? 118 : move === 'ram' ? 96 : move === 'palms' || move === 'bash' ? 104 : 90; dp = kick || move === 'ram' || move === 'palms' || move === 'bash' ? 'shell' : 'blockLow'; Object.assign(D, { m: kick || p > 1.1 ? -26 : -14 }, dp === 'shell' ? { R: { block: move === 'ram' ? `${att}.H` : pt, at: 0.6 }, L: { block: move === 'ram' ? `${att}.H` : pt, at: 0.55 } } : { L: { block: pt, at: 0.6 } }); spark(pt, kick ? 1.1 : 1); if (dp === 'shell') dx.after.push([3, 'shellPush', { m: -70 * p, slide: 1, e: 'q' }]); break; }
        case 'cross': gap = 40; dy = -92; dp = 'cross2'; Object.assign(D, { m: -6, R: { block: pt, at: 0.8 }, L: { block: pt, at: 0.7 } }); spark(pt, 1.25); s.fx(d, 'dust', { at: `${def}.P`, y: 0, pow: 1.1 }); break;
        case 'parry': gap = to === 'H' ? 120 : 110; dp = 'blockMid'; Object.assign(D, { m: 14, L: { block: pt, at: 0.7 } }); spark(pt, 0.85); break;
        case 'catch': gap = 104; dp = 'grab'; Object.assign(D, { m: -10, e: 'q', R: '@' + pt, L: '@' + pt }); spark(pt, 1); break;
        case 'palm': gap = 96; dp = 'grab'; Object.assign(D, { m: -6, e: 'q', R: '@' + pt, set: { L: [-20, 0.9] }, add: { h: 40, a: -10 } }); spark(pt, 1.1); break;      // one hand is enough
        case 'slip': cg = -60; strike.hit = { by: m.by, to: `${def}.S`, gap: -60, dy: -118 }; dp = 'slip'; Object.assign(D, { m: 20, e: 'q', add: { a: 12, h: -16 } }); miss(); break;
        case 'duck': dp = o.deep ? 'duckLow' : 'duck'; Object.assign(D, { m: 0, e: 'q' }); near = fwd('guard', 'H') * t.s + reach - 30; miss(); break;
        case 'lean': dp = 'lean'; Object.assign(D, { m: -96, e: 'q' }); near = fwd('guard', 'H') * t.s + reach + 74; miss(); break;
        case 'limbo': dp = 'limbo'; Object.assign(D, { m: -20, e: 'q' }); near = fwd('guard', 'H') * t.s + reach - 20; miss(); break;
        case 'back': dp = 'backHop'; Object.assign(D, { m: -190, y: 60, e: 'u' }); near = fwd('guard', 'H') * t.s + reach + 20; dx.after.push([4, 'guard2', { m: -60, e: 'n' }]); miss(); break;
        case 'hop': dp = 'hop'; Object.assign(D, { m: 0, y: 170, e: 'u' }); near = reach + 20; dx.after.push([4, 'fallLand', { m: 10, y: 70, e: 'l' }], [7, 'low', { m: 10, e: 'n' }]); miss(); break;
        case 'over': dp = 'tuck'; Object.assign(D, { m: 260, y: 430, rot: 170, e: 'u' }); near = fwd('guard', 'H') * t.s + reach + 10; miss(); break;      // somersault over him; land with K.k
        case 'hit': { const H = to === 'H'; if (move === 'upper') { dp = 'hUp'; Object.assign(D, { m: -20, y: 50, e: 'q' }); dx.after.push([4, 'hHead2', { m: -60, e: 'n' }], [9, 'stagger', { m: -30 }]); } else if (H && (move === 'back' || move === 'spinh')) { dp = 'hTurn'; Object.assign(D, { m: -6, e: 'q', add: { a: -30 } }); dx.after.push([3, 'hTurn', { m: -30, e: 'h', add: { a: 6 } }], [8, 'stagger2', { m: -30 }]); } else if (H) { dp = 'hHead'; Object.assign(D, { m: -8, e: 'q', add: { a: 10, n: 8 } }); dx.after.push([3, 'hHead2', { m: -46, e: 'h' }], [8, 'stagger', { m: -30 }]); } else if (to === 'aR' || to === 'kR') { dp = 'hTurn'; Object.assign(D, { m: 0, e: 'q', add: { a: -16 } }); dx.after.push([4, 'stagger2', { m: -10 }]); } else { dp = 'hGut2'; Object.assign(D, { m: -12, e: 'q', add: { h: 24 } }); dx.after.push([3, 'hGut2', { m: -60, e: 'h' }], [9, 'stagger2', { m: -30 }]); } land(); break; }
        case 'gut': dp = 'hGut'; Object.assign(D, { m: -14, y: 30, e: 'q' }); land(); break;      // lifted off his feet: K.fly comes next
        case 'air': near = reach + 60; dp = null; miss(); break;
        default: throw new Error('no answer ' + ans);
      }
      if (near) strike.near = { to: def, gap: near }; else if (!strike.hit) strike.hit = { by: m.by, to: `${def}.${to}`, dy: o.dy === undefined ? dy : o.dy, gap: o.gap === undefined ? gap : o.gap };
      const goal = near ? near + (m.step || 80) : reach + (o.gap === undefined ? (gap === undefined ? cg : Math.max(gap, 0)) : o.gap) + (dp ? fwd(dp, 'PCSH'.includes(to) ? to : 'P') : 0) * t.s + (m.step === undefined ? 80 : m.step);
      if (o.wind !== 0) ax.wind = { pose: m.w, lead: o.lead || m.lead || 3, o: Object.assign({ face: def, near: { to: def, gap: goal, back: 46 } }, m.wadd ? { add: m.wadd } : {}, m.wy ? { y: m.wy, e: 'u' } : {}), turn: m.turn };
      if (o.aft !== 0) ax.after = m.fy ? [[4, m.f, { m: 60, y: m.fy, e: 'l' }], [8, 'land', { m: 40, e: 'n' }], [12, 'low', { m: 0 }]] : [[3, m.f, Object.assign({ m: 14 }, m.fadd ? { add: m.fadd } : {})], [7, 'guard', { m: -10 }]];
      if (m.y || m.fy) ax.air = 1; put(att, d, m.s, strike, ax);
      if (dp) { if (o.d) Object.assign(D, o.d); if (D.R === undefined) delete D.R; const w = ans === 'hop' || ans === 'over' ? { pose: 'crouch', lead: 3, o: {} } : null; if (!'gut over'.includes(ans) && o.daft !== 0 && !dx.after.some((q) => q[0] > 5)) dx.after.push([ans === 'back' ? 9 : ans === 'hop' ? 11 : 5, 'guard', { m: 6 }]); put(def, d, o.dp || dp, D, Object.assign(dx, w ? { wind: w } : {}, 'gut over'.includes(ans) ? { air: 1 } : {})); }
      return d;
    };
    K.duel = (d, a, b, str, o = {}) => { let t = d, last = d; for (const w of str.trim().split(/\s+/)) { if (/^\d+$/.test(w)) { t += +w; continue; } const sw = w[0] === '<', [mv, r] = w.replace('<', '').split(':'), [an, p] = r.split('*'); K.ex(t, sw ? b : a, mv, sw ? a : b, an, Object.assign({}, o, p ? { pow: +p } : {})); last = t; } return last; };
    // two at once from both sides. He looks at the first one
    K.both = (d, a, ma, b, mb, who, o = {}) => { const W = A(who), one = (id, mv, gap, sd) => { const m = MV[mv], bl = m.blade, hit = { by: m.by, to: `${who}.S`, gap: bl ? 230 : gap, dy: o['dy' + sd] === undefined ? (bl ? -10 : -40) : o['dy' + sd] }; put(id, d, m.s, { e: m.kick ? 'xk' : 'x', face: who, add: m.add, hit }, { wind: { pose: m.w, lead: m.lead || 3, o: { face: who, near: { to: who, gap: REACH(m, A(id).s) + (bl ? 230 : gap) + 90, back: 40 } } }, after: [[3, m.f, { m: 6 }], [7, 'guard', { m: -14 }]] }); K.foe[id] = who; return `${id}.${bl ? 'bR' : m.by === 'aR' ? 'aK' : m.by}`; }; const p = one(a, ma, 150, 'a'), q = one(b, mb, 150, 'b'); void W; put(who, d, o.pose || 'wide', { face: a, m: 0, R: { block: p, at: 0.75 }, L: { block: q, at: 0.8, s: -1 } }, { after: [[4, 'wide', { m: 0, add: { h: 20 }, set: { R: [70, 0.6], L: [-90, 0.6] } }]] }); s.fx(d, 'spark', { at: p, dir: -110, pow: 1.1, shake: 6, sfx: MV[ma].blade ? 'blade' : 'block' }); s.fx(d, 'spark', { at: q, dir: -70, pow: 1.1, sfx: MV[mb].blade ? 'blade' : 'block' }); if (o.stop) s.stop(d, o.stop); return d; };

    K.fly = (id, d, o = {}) => { const m = o.m === undefined ? -700 : o.m, y = o.h === undefined ? 120 : o.h, how = o.how || 'skid', P = (dt, pose, q, x) => put(id, d + dt, pose, q, Object.assign({ air: 1 }, x)); const f = o.f ? { f: o.f } : {};
      if (how === 'skid') { P(3, 'hBow', { ...f, m: m * 0.3, y, e: 'l' }); P(6, 'hFly', { m: m * 0.3, y: y * 0.5, e: 'l' }); P(9, 'skid', { m: m * 0.18, e: 'n' }); s.fx(d + 9, 'dust', { at: `${id}.P`, y: 0, pow: 1.1 }); put(id, d + 18, 'skid2', { m: m * 0.22, slide: 1, e: 'k' }, { after: o.stay ? [] : [[6, 'low', { m: 0, e: 'e' }], [13, 'guard', { m: 10, e: 'e' }]], hold: o.stay }); return d + 24; }
      if (how === 'flip') { P(3, 'hBow', { ...f, m: m * 0.3, y, e: 'l' }); P(8, 'tuck', { m: m * 0.4, y: y * 1.5 + 60, rot: -190, e: 'u' }); put(id, d + 13, 'land', { m: m * 0.3, rot: -360, e: 'n' }, { after: [[5, 'low', { m: 0 }], [11, 'guard', { m: 10 }]] }); s.fx(d + 13, 'dust', { at: `${id}.P`, y: 0, pow: 1 }); return d + 18; }
      if (how === 'roll') { P(3, 'hFly', { ...f, m: m * 0.3, y, e: 'l' }); P(6, 'slam', { m: m * 0.2, e: 'n' }); s.fx(d + 6, 'dust', { at: `${id}.S`, y: 0, pow: 1.4, shake: 7, sfx: 'thump' }); P(10, 'tuck', { m: m * 0.28, y: 30, rot: -200, e: 'l' }); put(id, d + 15, 'land', { m: m * 0.22, rot: -360, e: 'n' }, { after: [[6, 'low', { m: 0 }], [12, 'guard', { m: 10 }]] }); return d + 21; }
      P(3, 'hFly', { ...f, m: m * 0.34, y, e: 'l' }); P(7, 'hFly2', { m: m * 0.36, y: y * 0.62, e: 'l' }); P(10, 'slam', { m: m * 0.2, e: 'n' }); s.fx(d + 10, 'dust', { at: `${id}.S`, y: 0, pow: 1.8, shake: 12, sfx: 'slam' }); s.fx(d + 10, 'crack', { at: `${id}.S`, y: 34, flat: 1, r1: 170 }); P(13, 'bounce', { m: m * 0.06, y: 46, e: 'k' }); P(17, 'back', { m: m * 0.04, e: 'n' }); const u = o.up === undefined ? 26 : o.up; if (u) return K.rise(id, d + u, 'back'); P(40, 'back', { m: 0, e: 's', add: { n: 6 } }); return d + 17; };
    // grabs both feet of a body in the air (he was hit upwards), swings it over his head and beats it into the floor on the other side. d = the grip, d + 7 = the blow       → d + 7
    K.over = (d, att, def, o = {}) => { const P = (id, t, p, q, x) => put(id, d + t, p, q, Object.assign({ air: 1 }, x)), hand = `${att}.hR`; P(att, -2, 'grab', { m: 20, face: def, R: [80, 0.9], L: [60, 0.6] }); P(att, 0, 'grab', { m: 16, add: { a: 8 }, R: { to: `${def}.aR` }, L: { to: `${def}.aL` } }); P(def, 0, 'hBow', { m: -14, y: 120, e: 'n' }); s.fx(d, 'sound', { sfx: 'grab', at: `${def}.aR` }); P(att, 3, 'swingUp', { m: 10, add: { h: -30 } }); P(def, 3, 'limp', { rot: -46, pin: { j: 'aR', to: hand } }); P(att, 5, 'swingUp', { turn: 1, m: 10, set: { r: 60, l: -90 } }); P(def, 5, 'limp', { rot: 8, e: 'l', pin: { j: 'aR', to: hand } }); s.fx(d + 5, 'sound', { sfx: 'swing', at: `${def}.H`, pow: 1.4 }); P(att, 7, 'swingDown', { m: 24, e: 'x' }, { after: [[4, 'swingDown', { m: 0, add: { h: -10 }, e: 's' }], [10, 'guard2', { m: 20 }]] }); P(def, 7, 'limp', { rot: 90, e: 'l', set: { R: [150, 0.95], L: [170, 0.95] }, pin: { j: 'aR', to: hand, dy: 40 } });
      const at = `${def}.S`; s.fx(d + 7, 'thud', { at, dir: -90, pow: 1.35, col: col(att), shake: 24, sfx: 'slam' }); s.fx(d + 7, 'dust', { at, dy: 30, pow: 2.3 }); s.fx(d + 7, 'ring', { at, dy: 40, flat: 1, r1: 560 }); s.fx(d + 7, 'smoke', { at, pow: 0.9 }); s.fx(d + 7, 'crack', { at, y: 52, flat: 1, r1: 300 }); s.stop(d + 7, 3); P(def, 10, 'bounce', { turn: 1, rot: 0, m: 0, y: 74, turnAt: 0.1 }); P(def, 14, 'back', { m: -40, e: 'n' }); if (o.up) K.rise(def, d + o.up, 'back'); return d + 7; };
    // holds his fist, turns under it and throws him over the shoulder to the other side. d = the pull, d + 6 = the blow on the floor      → d + 6
    K.toss = (d, att, def, o = {}) => { const P = (id, t, p, q, x) => put(id, d + t, p, q, Object.assign({ air: 1 }, x)), pin = { j: 'hL', to: `${att}.hR` }; P(att, 0, 'yank', { turn: 1, m: 0, set: { R: [-104, 0.9], L: [-70, 0.7] } }); P(def, 0, 'held', { rot: 46, pin, m: 0 }); P(att, 2, 'swingUp', { m: 10, set: { R: [-176, 0.95], L: [150, 0.8] } }); P(def, 2, 'stretch', { rot: 140, e: 'l', pin }); s.fx(d + 1, 'sound', { sfx: 'swing', at: `${def}.H`, pow: 1.4 }); P(att, 4, 'swingUp', { m: 10, add: { a: 24, h: -40 }, set: { R: [128, 0.96], L: [110, 0.8] }, e: 'l' }); P(def, 4, 'stretch', { rot: 222, e: 'l', pin }); P(att, 6, 'swingDown', { m: 40, e: 'x', set: { R: [58, 0.98] } }, { after: [[4, 'swingDown', { m: 0, add: { h: -10 }, e: 's' }], [10, 'guard2', { m: 20 }]] }); P(def, 6, 'stretch', { rot: 268, e: 'l', pin: Object.assign({ dy: 60 }, pin) });
      const at = `${def}.P`; s.fx(d + 6, 'thud', { at, dir: -90, pow: 1.35, col: col(att), shake: 22, sfx: 'slam' }); s.fx(d + 6, 'dust', { at, y: 0, pow: 2.2 }); s.fx(d + 6, 'crack', { at, y: 40, flat: 1, r1: 280 }); s.stop(d + 6, 2); P(def, 9, 'bounce', { rot: 360, m: 0, y: 70 }); P(def, 13, 'back', { m: 0, e: 'n' }); if (o.up) K.rise(def, d + o.up, 'back'); return d + 6; };
    // training: plausible exchanges by chance (always the same ones for the same seed)
    K.auto = (d0, d1, a, b, seed, o = {}) => { const R = (n) => Q.h(seed * 3.1 + n * 1.7, seed), T = (o.moves || 'jab:block cross:slip low:block <jab:parry <cross:duck back:duck side:block <spin:block upper:lean <knee:block high:duck <low:block elbow:block <sweep:hop front:block <high:lean').split(' '); let t = d0, i = Math.floor(R(0) * T.length), n = 0; while (t < d1) { const w = T[(i + n) % T.length], sw = (w[0] === '<') !== (R(n + 40) < 0.2), [mv, an] = w.replace('<', '').split(':'); K.ex(t, sw ? b : a, mv, sw ? a : b, an, Object.assign({ pow: 0.72, stop: 0 }, o.ex)); t += (o.rate || 6) + Math.round(3 * R(n + 80)) + (an === 'hop' ? 4 : 0); n++; } return t; };
    K.rise = (id, d, from) => { put(id, d, 'back', { m: 0, e: 's', add: { h: 2 } }, { air: 1 }); put(id, d + 7, 'kneelHand', { m: 60, e: 'e', turnAt: 0.1 }, { air: 1 }); put(id, d + 15, 'kneel', { m: 0, e: 'e' }, { after: [[8, 'low', { m: 0, e: 'e' }], [15, 'guard', { m: 14, e: 'e' }]] }); void from; return d + 23; };
    K.dash = (id, d0, d1, o = {}) => { const w = o.to ? { face: o.to, near: { to: o.to, gap: o.gap || 560 } } : { m: o.m || 800 }; if (o.wind !== 0) put(id, d0, 'lowOpen', { m: -16, e: 'e', ...(o.f ? { f: o.f } : {}), ...(o.to ? { face: o.to } : {}) }); put(id, d0 + 2, 'dash', o.to ? { face: o.to, near: { to: o.to, gap: o.gap || 560, u: 0.14 }, e: 'u' } : { m: (o.m || 800) * 0.14, e: 'u' }, { air: 1 }); put(id, d1, 'dashLow', Object.assign({ e: 'l' }, o.to ? w : { m: (o.m || 800) * 0.86 }), { after: [[3, 'brake', { m: 60, slide: 1, e: 'q' }], [8, 'guard2', { m: 0 }]] }); s.fx(d0 + 1, 'dust', { at: `${id}.P`, y: 0, pow: 0.9, sfx: 'dash' }); return d1; };
    K.jump = (id, d0, d1, o = {}) => { const n = d1 - d0, h = o.h || 420, half = d0 + Math.round(n * 0.5), q = (u) => (o.to ? { face: o.to, near: { to: o.to, gap: o.gap === undefined ? 520 : o.gap, u } } : { m: (o.m || 0) * u }); put(id, d0 - 3, 'crouch', { m: 0, e: 'e' }); put(id, d0 + 1, 'leap', Object.assign({ y: h * 0.25, e: 'u' }, o.to ? q(0.16) : { m: (o.m || 0) * 0.16 }), { air: 1 }); put(id, half, o.mid || 'rise', Object.assign({ y: h, e: 'u', rot: o.rot ? o.rot / 2 : undefined }, o.to ? q(0.42) : { m: (o.m || 0) * 0.36 }), { air: 1 }); if (o.end !== 0) { put(id, d1, o.end || 'land', Object.assign({ e: 'n', rot: o.rot }, o.to ? q(1) : { m: (o.m || 0) * 0.48 }), { after: [[5, 'low', { m: 0 }], [10, 'guard', { m: 6 }]] }); s.fx(d1, 'dust', { at: `${id}.P`, y: 0, pow: 1.1, sfx: 'thump' }); } s.fx(d0 - 1, 'sound', { sfx: 'jump', at: `${id}.P` }); return d1; };
    K.go = (id, d0, d1, m, o = {}) => { const n = Math.max(1, Math.round(Math.abs(m) / (210 * A(id).s))), q = Math.max(3, Math.round((d1 - d0) / (2 * n))), w = m / (2 * n); for (let i = 0; i < n; i++) { put(id, d0 + (2 * i + 1) * q, o.A || 'stepA', Object.assign({ m: w, sw: i % 2, e: 'l' }, o.o), { air: 1 }); put(id, d0 + (2 * i + 2) * q, o.B || 'stepB', Object.assign({ m: w, sw: i % 2, e: 'l' }, o.o), i === n - 1 ? { after: [[6, o.end || 'guard', { m: 30, e: 'e' }]] } : { air: 1 }); } return d0 + 2 * n * q; };
    K.run = (id, d0, d1, m, o = {}) => { const n = Math.max(1, Math.round((d1 - d0) / 4)), w = m / (2 * n); for (let i = 0; i < n; i++) { const g = (i + (o.w || 0)) % 2; /* w: 1 = he is already running: begins with the other leg */ put(id, d0 + i * 4 + 2, 'runA', Object.assign({ m: w, sw: g, lw: g, e: 'l' }, o.o), { air: 1 }); put(id, d0 + i * 4 + 4, 'runB', Object.assign({ m: w, sw: g, lw: g, e: 'l' }, o.o), i === n - 1 && o.end !== 0 ? { after: [[4, o.end || 'brake', { m: 90, slide: 1, e: 'q' }], [10, 'guard2', { m: 0 }]] } : { air: 1 }); } return d0 + n * 4; };

    // everything in the order of time; soft keys only where there is room
    K.done = () => { const b0 = s.base; s.base = 0; const end = s.len + 4; for (const id in L) { const a = A(id), E = L[id].sort((p, q) => p.t - q.t); let seed = id.length * 7 + id.charCodeAt(0), nk = 0; const to = (t, pose, o) => { const pr = a.keys[a.keys.length - 1]; if (pr && t <= pr.d) { if (s.debug) console.log('skipped', id, pose, t); return; } a.to(t, pose, o); };
        const idle = (t, lim) => { const ST = K.stance[id] || STANCE; while (t <= lim) { const p = ST[(seed + nk++) % ST.length], j = Q.hs(seed, nk); to(t, p, { m: Math.round(14 * j), e: 'e', ...(K.foe[id] ? { face: K.foe[id], ...(K.gap[id] === 0 ? {} : { near: { to: K.foe[id], gap: K.gap[id] || 560, apart: 1, max: 60 } }) } : {}) }); t += 8 + Math.round(3 * Q.h(seed, nk + 9)); } };
        if (a.keys.length && E.length && !K.still[id]) { const g = E[0], w = g.wind ? Math.min(g.wind.lead, 6) : 0; idle(a.keys[a.keys.length - 1].d + 9, g.t - w - 5); }
        E.forEach((e, i) => { const n = E[i + 1], lim0 = n ? n.t : end; if (e.wind && e.wind.first) void 0; if (i === 0 && e.wind) { const pr = a.keys[a.keys.length - 1], g = pr ? e.t - pr.d : 99; if (g >= 4) to(e.t - Math.min(e.wind.lead, g - 2), e.wind.pose, turned(e.wind)); }
          to(e.t, e.pose, e.o); let tw = null; if (n && n.wind) { const g = n.t - e.t; if (g >= 4) tw = n.t - Math.min(n.wind.lead, g - 2); } const lim = (tw === null ? lim0 : tw) - 2; let last = e.t; for (const q of e.after || []) if (e.t + q[0] <= lim) { to(e.t + q[0], q[1], Object.assign({}, K.foe[id] && !q[2].f ? { face: K.foe[id] } : {}, q[2])); last = e.t + q[0]; } if (!e.hold && !K.still[id] && !(e.air && last === e.t)) idle(last + 9, lim - 3); if (tw !== null) to(tw, n.wind.pose, turned(n.wind)); }); }
      s.base = b0; };
    const turned = (w) => { if (!w.turn) return w.o; const o = Object.assign({}, w.o); o.away = 1; return o; };
    return K;
  };
})(typeof window !== 'undefined' ? window : globalThis);
