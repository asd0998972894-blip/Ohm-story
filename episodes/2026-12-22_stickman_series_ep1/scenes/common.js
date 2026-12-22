/* Episode helpers: sparring generator, common camera shortcuts. */
(function (G) {
  'use strict';
  const X = G.Series, EP = (G.EP = { SPAN: 150 });
  EP.names = { RED: 'BLOOD MANIPULATION', BLUE: 'ICE MANIPULATION', YELLOW: 'TIME MANIPULATION', PURPLE: 'SHADOW MANIPULATION', CYAN: 'LIGHTNING MANIPULATION', GREEN: 'POISON MANIPULATION', WHITE: 'DIVINE LIGHT', VOID: 'VOID MANIPULATION', ORANGE: 'FIRE MANIPULATION', MAGENTA: 'GRAVITY MANIPULATION' };
  /* two fighters trade blows around cx. Every beat one attacks, the other answers (block, dodge, or gets hit). */
  const MOVES = [['jab', 'parry', 'hR', 1], ['cross', 'headSnap', 'hL', 2], ['sideKick', 'blockHigh', 'aR', 1], ['spinKick', 'lowGuard', 'aR', 0], ['hook', 'recoil', 'hR', 1], ['kneeUp', 'hurtBend', 'kR', 2], ['uppercut', 'recoil', 'hR', 1], ['elbow', 'parry', 'eR', 1]];
  EP.spar = (a, b, cx, seed, T, o = {}) => {
    const dt = o.dt || 0.46, g = o.gap || 195, KA = [[0, 'fightIdle', cx - g]], KB = [[0, 'fightIdle', cx + g]], hits = []; let c = cx, i = 0;
    for (let t = o.start || 0.05; t < T - 0.1; t += dt * (0.9 + 0.25 * X.h(seed, i)), i++) {
      const m = MOVES[Math.floor(X.h(seed, i + 3) * MOVES.length)], first = X.h(seed, i + 60) > 0.5, [K1, K2, s, id1] = first ? [KA, KB, 1, a] : [KB, KA, -1, b]; const push = m[3] === 2 ? 70 : 22; c += s * push * 0.6 * (Math.abs(c - cx) > 130 && Math.sign(c - cx) === s ? -0.4 : 1);
      K1.push([t + 0.1, i % 2 ? 'windUp' : 'windupR', c - s * g], [t + 0.2, m[0], c - s * (g - 45), 0, null, 'quick'], [t + 0.29, m[0], c - s * (g - 50)], [t + dt * 0.94, 'fightIdle', c - s * g]);
      K2.push([t + 0.14, 'fightIdle', c + s * (g - 10)], [t + 0.215, m[1], c + s * (g + push * 0.4), 0, null, 'quick'], [t + 0.31, m[1], c + s * (g + push)], [t + dt * 0.96, 'fightIdle', c + s * g]);
      if (m[3]) hits.push([t + 0.2, m[3], `${id1}.${m[2]}`, 0, id1, Object.assign({ dx: s * 24, nostop: true }, o.hit)]);
    }
    return { KA, KB, hits };
  };
  EP.stage = { motes: 26 };
})(window);
/* Where every beaten hero lies (kept the same from shot to shot), and stage damage by episode time. */
(function (G) {
  'use strict';
  const X = G.Series, EP = G.EP;
  EP.DOWN = { RED: [-2070, 'deadBack', 1], BLUE: [-985, 'deadBack', -1], YELLOW: [-2700, 'deadBack', 1], CYAN: [1720, 'deadFace', -1], PURPLE: [1330, 'deadBack', -1], GREEN: [-520, 'deadBack', 1], ORANGE: [930, 'deadSide', -1], VOID: [2130, 'deadBack', -1], MAGENTA: [-90, 'deadFace', 1], WHITE: [560, 'deadBack', -1] };
  EP.down = (ids, o = {}) => Object.fromEntries(ids.map((id, i) => { const d = EP.DOWN[id]; return [id, Object.assign({ f: d[2], aura: 0.16, eye: 0, idle: 0, lane: i % 2 ? 34 : -22, keys: [[0, d[1], d[0]], [30, d[1], d[0]]] }, o)]; }));
  EP.wreck = (extra = {}) => Object.assign({ dmg: 0.62, burn: 1, red: 0.1, craters: [[650, 420, 1, 1]], motes: 34 }, extra);
})(window);
