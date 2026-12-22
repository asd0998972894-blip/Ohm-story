/* EP.1 vertical Short, 1080x1920. Re-uses the episode's scenes: picks the best moments and re-frames the camera for 9:16.
 * It stops right before the final blast and sends viewers to the full episode. */
(function () {
  'use strict';
  const X = Series, F = X.fx, { W, H, pr, clamp, lerp } = X, V = 'VILLAIN';
  // [from, to, {f: actors to keep in frame, k: zoom factor, max: widest zoom allowed, dy: move the picture down (px)}]  episode seconds
  const CUT = [
    [46.4, 48.6, { k: 0.8 }], [51.6, 53.6, { f: [V] }],
    [55.6, 58.4, { f: ['RED', V] }], [59.0, 61.8, { f: ['RED', V], min: 0.5 }],
    [62.9, 64.6, { f: ['BLUE', V] }], [65.6, 69.2, { f: ['BLUE', V] }],
    [70.9, 72.4, { f: ['YELLOW', V] }], [75.6, 78.8, { f: ['YELLOW', V], min: 0.5 }],
    [80.9, 82.9, { k: 0.75 }], [87.4, 90.2, { f: ['ORANGE', V] }], [91.4, 94.3, { f: ['MAGENTA', 'VOID', V] }],
    [99.7, 102.0, { k: 0.75 }], [102.0, 104.4, { f: [V] }],
    [110.6, 113.0, { k: 0.8 }], [113.4, 117.6, { f: [V] }], [120.0, 124.6, { k: 0.8 }], [125.0, 126.2, { k: 0.62 }],
    [128.2, 130.0, { f: [V] }], [130.6, 133.4, { k: 0.8 }], [134.6, 136.9, { k: 0.8 }], [136.9, 139.44, { k: 0.8 }],
    [150, 153.96, { k: 1 }],
  ];
  let T = 0; const seg = CUT.map(([a, b, o]) => { const q = { a, b, o, t0: T }; T += b - a; return q; });
  X.SHORT = seg; const at = (t) => { let q = seg[0]; for (const s of seg) if (s.t0 <= t + 1e-6) q = s; return q; }; let cur = seg[0];

  X.reframe = (cam, sc, lt) => {
    const o = cur.o, c = Object.assign({}, cam); c.z *= o.k || 1;
    if (o.f) { // smooth average over half a second, so fast moves do not jerk the camera
      let x = 0, sp = 0, y = 0, n = 0;
      for (let i = -4; i <= 4; i++) { const u = clamp(lt + i * 0.06, Math.max(0, cur.a - sc.t0), Math.min(sc.t1, cur.b) - sc.t0 - 0.001), P = o.f.filter((id) => sc.actors[id]).map((id) => sc.J(id, u).C); if (!P.length) continue; const xs = P.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs); x += (a + b) / 2; sp += b - a; y += Math.min(...P.map((p) => p[1])); n++; }
      if (n) { c.x = x / n + (cam.x - x / n) * (o.f.length > 1 ? 0 : 0.15); c.z = clamp(W / (sp / n + 620), o.min || 0.42, Math.max(0.5, cam.z * 1.05)); }
    }
    c.y -= (o.dy === undefined ? 110 : o.dy) / c.z; return c;
  };
  // screen-space overlays were placed for 16:9
  const radial = F.radial, skill = F.skill;
  F.radial = (D, x, y, ...r) => (x === 960 ? radial(D, W / 2, y + (H - 1080) / 2, ...r) : radial(D, x, y, ...r));
  F.skill = (D, s, t, a, b, o = {}) => skill(D, s, t, a, b, Object.assign({}, o, { x: W / 2, y: 400, size: Math.min(124, 1450 / s.length) }));

  // end card: the villain reaches for the viewer, the fight is not over
  X.scene({ id: 'end', t0: 150, t1: 154, actors: { VILLAIN: { f: -1, aura: 2.2, eye: (t) => 1 + 0.5 * Math.sin(t * 9), keys: [[0, 'vLoom', 0], [0.5, 'vSig', 0, 0, 0, 'quick'], [4, 'vSig', 0]] } }, hits: [], quakes: [[0, 4, 5]], sfx: [[0, 'finale', 1], [0.55, 'titleboom', 1], [1.5, 'heart', 1], [2.4, 'heart', 1], [3.3, 'heart', 1]],
    cams: [[0, { x: 0, y: -330, z: 0.86 }, { y: -350, z: 1.0 }, 'lin']], stage: { dark: 1, red: 1, dmg: 1, burn: 1, motes: 80 }, back: (D) => X.eclipse(D, 0, -640, 480, 1, {}),
    over: (D, t) => { if (D.G) return; X.screen(D, (c) => {
      c.textAlign = 'center'; c.lineJoin = 'round';
      const L = (s, y, size, fill, a, sh = '#E0102E') => { const k = pr(t, a, a + 0.14, 'out5'); if (k <= 0) return; c.save(); c.globalAlpha = k; c.translate(W / 2, y); c.rotate(-0.035); c.transform(1, 0, -0.1, 1, 0, 0); c.scale(2 - k, 2 - k); c.font = `italic 900 ${size}px "Inter Display", Inter, sans-serif`; c.lineWidth = size * 0.2; c.strokeStyle = '#000'; c.strokeText(s, 0, 0); c.fillStyle = sh; c.fillText(s, 6, 7); c.fillStyle = fill; c.fillText(s, 0, 0); c.restore(); };
      L('CAN THEY SURVIVE?', 330, 84, '#fff', 0.2);
      L('WATCH THE', 1270, 92, '#fff', 0.7); L('FULL EPISODE', 1390, 128, '#FFD21E', 0.85); L('ON MY CHANNEL', 1500, 92, '#fff', 1.0);
    }); } });

  X.init(document.getElementById('c'));
  window.DURATION = +T.toFixed(3);
  window.renderFrame = (t) => { cur = at(t); X.render(Math.min(cur.b - 1e-4, cur.a + t - cur.t0)); };
  const all = X.events; X.events = () => { const E = all(), o = []; for (const s of seg) for (const e of E) if (e.t >= s.a - 1e-6 && e.t < s.b) o.push(Object.assign({}, e, { t: +(s.t0 + e.t - s.a).toFixed(3) })); return o; };
})();
