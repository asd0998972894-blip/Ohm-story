/* FLAT STYLE — the other eight heroes in their approved awakened forms, drawn flat (BLUE, GREEN and RAVEN are in cast.js).
 *   RED     horns, torn cape, shoulder spikes, markings on the arms          CYAN    hair and scarf that stream back, bands on the legs, fins on the forearms
 *   PURPLE  ring behind the back, floating plates, marked arms               VIOLET  a chain on each wrist (rope 0 = right, 1 = left: throw them with a.lash)
 *   GOLD    crown, ring around the chest, cape, shoulder pads                PINK    halo, ribbons around the arms
 *   WHITE   white mane, shoulder guard, shield on the leading arm            ORANGE  flame hair, gauntlets, flames around the shins
 * Before the moment `awake` (option of the actor) everybody is the plain figure with bands in his colour. Load after cast.js. */
(function (G) {
  'use strict';
  const Q = G.Flat, { B, RAD, TAU, clamp, lerp, h, hs, noise1, CAST } = Q, { poly, line, fill, bone, headF, chestF, chest, spike, spikes, locks, slim, strip, bands, chain, cuff, scarf, back, away, wide, tail } = Q.draw;
  const INK = '#0c0b0e', hip = (x, y) => (J) => { const a = Math.atan2(J.C[1] - J.P[1], J.C[0] - J.P[0]) + Math.PI / 2, u = x * J.f * J.s, v = y * J.s; return [J.P[0] + u * Math.cos(a) - v * Math.sin(a), J.P[1] + u * Math.sin(a) + v * Math.cos(a)]; };
  // slanted stripe across a limb (ribbon, spiral)
  const stripes = (c, p, q, f, s, L, w, sl, col) => bone(c, p, q, f, s, (c, len) => { c.beginPath(); for (const [a, b] of L) { c.moveTo(len * a - sl, -w); c.lineTo(len * b - sl, -w); c.lineTo(len * b + sl, w); c.lineTo(len * a + sl, w); c.closePath(); } c.fillStyle = col; c.fill(); });
  const zig = (c, p, q, f, s, P, w, col) => bone(c, p, q, f, s, (c, len) => line(c, P.map(([u, v]) => [len * u, v]), w, col));
  // a loose thing that follows the chest a little late
  const late = (A, d, j, n = 4) => { let x = 0, y = 0, k = 0; for (let i = 0; i < n; i++) { const J = A.F[Math.max(0, d - i)]; x += J[j][0]; y += J[j][1]; k++; } return [x / k, y / k]; };
  Q.draw.late = late; Q.draw.stripes = stripes; Q.draw.hip = hip;

  // ================================================================ RED
  const RD = { col: '#ee3b45', lit: '#ffc4bb', dark: '#9a1320' };
  const horn = (c, x, y, a, l, w, b) => { c.beginPath(); spike(c, x, y, a, l, w, b); c.fillStyle = RD.col; c.fill(); c.beginPath(); spike(c, x + 2, y - l * 0.14, a, l * 0.72, w * 0.36, b * 0.72); c.fillStyle = RD.lit; c.fill(); };
  CAST.RED = { body: INK, eye: '#ffe6e2', ...RD, trace: { h: RD.col },
    ropes: [{ n: 9, len: 250, at: back(-24, 4), dir: away(60), stiff: 0.25, g: 1.15, wave: 1.6, seed: 11, back: 26 }, { n: 9, len: 300, at: back(-28, 0), dir: away(38), stiff: 0.25, g: 0.95, wave: 1.9, seed: 14, back: 36 }, { n: 9, len: 262, at: back(-26, -8), dir: away(14), stiff: 0.3, g: 0.62, wave: 2.2, seed: 17, back: 48 }],
    behind: (c, I) => { strip(c, I.R[0], wide(30 * I.s), '#6d0c17', { torn: 1 }); strip(c, I.R[1], wide(32 * I.s), RD.dark, { torn: 1 }); strip(c, I.R[2], wide(19 * I.s), RD.col, { torn: 1 }); },
    hairBack: (c, I) => headF(c, I.J, () => { horn(c, 36, -42, -Math.PI / 2 + 0.62, 112, 28, -40); spikes(c, locks(I.A, I.d, [[18, 118, 34, 0.2, 48, 14], [46, 126, 34, 0.2, 48, 18], [76, 96, 30, 0.16, 48, 16]]), RD.dark); }),
    head: (c, I) => { headF(c, I.J, () => { spikes(c, locks(I.A, I.d, [[-34, 46, 32, 0.12, 48, -4], [-8, 74, 42, 0.18, 48, 4], [18, 96, 46, 0.22, 48, 14], [44, 104, 46, 0.24, 48, 20], [70, 92, 42, 0.22, 48, 20], [96, 70, 34, 0.18, 48, 14], [120, 46, 26, 0.12, 48, 6]]), INK); horn(c, 0, -52, -Math.PI / 2 + 0.36, 132, 32, -46); }); scarf(c, I.J, RD.col, RD.dark); },
    chest: (c, I) => chestF(c, I.J, () => spikes(c, [[-22, 8, -2.35, 62, 26, -8], [-28, 24, -2.85, 56, 24, -8], [26, 6, -0.72, 54, 24, 8]], RD.col)),
    arm: (c, I, q) => { const { J } = I, e = J['e' + q], w = J['h' + q]; zig(c, J.A, e, J.f, J.s, [[0.42, -12], [0.6, 10], [0.74, -9], [0.92, 6]], 7, RD.col); bone(c, e, w, J.f, J.s, (c, L) => { c.beginPath(); spike(c, L * 0.42, 18, Math.PI - 0.6, 46, 22, -8); c.fillStyle = RD.col; c.fill(); }); zig(c, e, w, J.f, J.s, [[0.08, 10], [0.24, -12], [0.38, 11], [0.52, -8]], 7, RD.col); cuff(c, I, q, { col: RD.col, lit: RD.lit, dark: RD.dark, from: 0.56, z: 0.96 }); } };

  // ================================================================ CYAN
  const CY = { col: '#17bdd2', lit: '#c8f8ff', dark: '#0a6f82' };
  CAST.CYAN = { body: INK, eye: '#e2fbff', ...CY, trace: { h: CY.col, a: CY.col },
    ropes: [{ n: 10, len: 300, at: back(-26, -4), dir: away(34), stiff: 0.25, g: 0.8, wave: 2.0, seed: 21, back: 40 }, { n: 10, len: 350, at: back(-28, -12), dir: away(10), stiff: 0.3, g: 0.5, wave: 2.3, seed: 24, back: 52 }],
    behind: (c, I) => { strip(c, I.R[0], tail(21 * I.s), CY.dark, {}); strip(c, I.R[1], tail(24 * I.s), CY.col, {}); },
    hairBack: (c, I) => headF(c, I.J, () => { const L = locks(I.A, I.d, [[4, 104, 34, 0.24, 46, 50], [26, 150, 40, 0.22, 46, 46], [50, 172, 40, 0.2, 46, 36], [76, 146, 36, 0.16, 46, 22], [102, 98, 28, 0.12, 46, 6]]); spikes(c, L, CY.col); spikes(c, slim(L, 0.8, 0.36), CY.lit); }),
    head: (c, I) => scarf(c, I.J, CY.col, CY.dark),
    leg: (c, I, q) => { const { J, s } = I; bands(c, J['k' + q], J['a' + q], [[0.2, 0.3], [0.44, 0.54], [0.68, 0.8]], (B.LW + 3) * s, CY.col); bands(c, J.P, J['k' + q], [[0.62, 0.71]], (B.LW + 3) * s, CY.col); },
    arm: (c, I, q) => { const { J } = I; bone(c, J['e' + q], J['h' + q], J.f, J.s, (c, L) => { c.beginPath(); spike(c, L * 0.66, 14, Math.PI - 0.34, 142, 30, -26); c.fillStyle = CY.col; c.fill(); c.beginPath(); spike(c, L * 0.56, 18, Math.PI - 0.34, 108, 12, -18); c.fillStyle = CY.lit; c.fill(); }); cuff(c, I, q, { col: CY.col, lit: CY.lit, dark: CY.dark, from: 0.5, z: 0.94 }); } };

  // ================================================================ PURPLE
  const PU = { col: '#9a3ce2', lit: '#e8c8ff', dark: '#511986' };
  const plates = (I) => { const { A, d, s } = I, p = late(A, d, 'S', 6), t = d + 40 * h(A.id.length, 3), L = []; for (let i = 0; i < 5; i++) { const a = (i * 72 + t * 1.5) * RAD, r = 1 + 0.08 * Math.sin(t / 11 + i * 2); L.push({ x: p[0] + Math.cos(a) * 214 * r * s, y: Math.min(-40, p[1] - 14 * s + Math.sin(a) * 66 * s - 46 * Math.cos(i * 2.4) * s + 7 * Math.sin(t / 13 + i)), z: Math.sin(a), r: 0.4 * Math.sin(t / 19 + i * 1.7) + 0.2 * hs(i, 2), k: (0.86 + 0.22 * Math.sin(a)) * s }); } return L; };
  const plateQ = (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(p.k, p.k); c.beginPath(); c.rect(-20, -27, 40, 54); c.fillStyle = '#1b0f26'; c.fill(); c.lineWidth = 7; c.lineJoin = 'miter'; c.strokeStyle = PU.col; c.stroke(); c.beginPath(); c.moveTo(0, -13); c.lineTo(4, -4); c.lineTo(11, 0); c.lineTo(4, 4); c.lineTo(0, 13); c.lineTo(-4, 4); c.lineTo(-11, 0); c.lineTo(-4, -4); c.closePath(); c.fillStyle = PU.lit; c.fill(); c.restore(); };
  CAST.PURPLE = { body: INK, eye: '#f3e2ff', ...PU, trace: { h: PU.col },
    ropes: [{ n: 8, len: 214, at: hip(-16, -6), dir: away(54), stiff: 0.25, g: 1.1, wave: 1.5, seed: 31, back: 22 }, { n: 8, len: 190, at: hip(-12, 0), dir: away(76), stiff: 0.25, g: 1.25, wave: 1.3, seed: 34, back: 14 }],
    behind: (c, I) => { if (!I.A.o.bare) { const p = late(I.A, I.d, 'S', 5), s = I.s, r = 172 * s; c.save(); c.translate(p[0] - I.f * 14 * s, p[1] + 4 * s); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = 9 * s; c.strokeStyle = PU.col; c.stroke(); c.beginPath(); c.arc(0, 0, r - 15 * s, 0, TAU); c.lineWidth = 3 * s; c.strokeStyle = PU.dark; c.stroke(); c.beginPath(); for (let i = 0; i < 9; i++) spike(c, Math.cos((i * 40 + I.d * 0.8) * RAD) * r, Math.sin((i * 40 + I.d * 0.8) * RAD) * r, (i * 40 + I.d * 0.8) * RAD, 30 * s, 13 * s, 0); c.fillStyle = PU.col; c.fill(); c.restore(); for (const q of plates(I)) if (q.z < 0) plateQ(c, q); }
      strip(c, I.R[0], wide(26 * I.s), PU.dark, { torn: 1 }); strip(c, I.R[1], wide(24 * I.s), PU.col, { torn: 1 }); },
    head: (c, I) => { headF(c, I.J, () => { spikes(c, locks(I.A, I.d, [[-44, 44, 34, 0.1, 48, -8], [-18, 66, 42, 0.12, 48, -4], [8, 84, 46, 0.16, 48, 4], [34, 90, 46, 0.18, 48, 10], [60, 78, 42, 0.18, 48, 12], [88, 58, 34, 0.14, 48, 8]]), INK); spikes(c, locks(I.A, I.d, [[8, 58, 15, 0.16, 54, 4], [34, 62, 15, 0.18, 54, 10], [60, 52, 14, 0.18, 54, 12]]), PU.col); }); chestF(c, I.J, () => { poly(c, [[-40, 14], [-46, -40], [-24, -26], [6, -20], [40, -40], [44, 4], [4, 26]]); c.fillStyle = PU.dark; c.fill(); poly(c, [[2, 26], [6, -20], [40, -40], [44, 4]]); c.fillStyle = PU.col; c.fill(); }); },
    arm: (c, I, q) => { const { J } = I; zig(c, J.A, J['e' + q], J.f, J.s, [[0.3, 8], [0.52, -8], [0.62, 10], [0.9, -4]], 6, PU.col); zig(c, J['e' + q], J['h' + q], J.f, J.s, [[0.06, -8], [0.24, 10], [0.36, -8], [0.5, 4]], 6, PU.col); cuff(c, I, q, { col: PU.col, lit: PU.lit, dark: PU.dark, from: 0.56, z: 0.94 }); },
    front: (c, I) => { if (!I.A.o.bare) for (const q of plates(I)) if (q.z >= 0) plateQ(c, q); } };

  // ================================================================ VIOLET
  const VI = { col: '#6d5df4', lit: '#d8d3ff', dark: '#382f9c' };
  const wrist = (q) => (J) => J['h' + q];
  CAST.VIOLET = { body: INK, eye: '#e9e6ff', ...VI, trace: { h: VI.col },
    ropes: [{ n: 12, len: 330, at: wrist('R'), dir: () => 90, stiff: 0, g: 1.7, drag: 0.95, wave: 0.7, seed: 41 }, { n: 12, len: 330, at: wrist('L'), dir: () => 90, stiff: 0, g: 1.7, drag: 0.95, wave: 0.7, seed: 44 }, { n: 8, len: 190, at: back(-26, -4), dir: away(26), stiff: 0.25, g: 0.8, wave: 1.9, seed: 47, back: 40 }],
    behind: (c, I) => { chain(c, I.R[1], 9 * I.s, VI.dark, '#231c6e', 1); strip(c, I.R[2], tail(22 * I.s), VI.col, {}); },
    hairBack: (c, I) => headF(c, I.J, () => { const L = locks(I.A, I.d, [[22, 82, 28, 0.2, 50, 34], [46, 104, 32, 0.2, 50, 30], [72, 88, 28, 0.16, 50, 20]]); spikes(c, L, VI.col); spikes(c, slim(L, 0.76, 0.36), VI.lit); }),
    head: (c, I) => scarf(c, I.J, VI.col, VI.dark),
    arm: (c, I, q) => cuff(c, I, q, { col: VI.col, lit: VI.lit, dark: VI.dark, from: 0.4, fin: [[0.76, 46, 20], [0.5, 40, 18]] }),
    front: (c, I) => chain(c, I.R[0], 9.5 * I.s, VI.col, VI.dark, 1) };

  // ================================================================ GOLD
  const GD = { col: '#e2a617', lit: '#fff0b4', dark: '#835b07' };
  const halo = (c, I, front) => { const p = late(I.A, I.d, 'S', 4), s = I.s, J = I.J, a = (Math.atan2(J.S[1] - J.C[1], J.S[0] - J.C[0]) + Math.PI / 2) * 0.4; c.save(); c.translate(p[0], p[1] + 26 * s); c.rotate(a + 0.06 * Math.sin(I.d / 17)); const rx = 140 * s, ry = 32 * s; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.lineWidth = 10 * s; c.strokeStyle = front ? GD.col : GD.dark; c.stroke(); if (front) { c.beginPath(); c.ellipse(0, -1.5 * s, rx, ry, 0, 0.25, Math.PI - 0.25); c.lineWidth = 3 * s; c.strokeStyle = GD.lit; c.stroke(); } c.beginPath(); for (let i = 0; i < 12; i++) { const an = i * 30 * RAD + I.d * 0.012, z = Math.sin(an); if (front !== z >= 0) continue; spike(c, Math.cos(an) * rx, z * ry, Math.atan2(z * 0.5, Math.cos(an)), 24 * s, 11 * s, 0); } c.fillStyle = front ? GD.col : GD.dark; c.fill(); c.restore(); };
  CAST.GOLD = { body: INK, eye: '#fff5cf', ...GD, trace: { h: GD.col },
    ropes: [{ n: 9, len: 262, at: back(-22, 4), dir: away(66), stiff: 0.25, g: 1.25, wave: 1.3, seed: 51, back: 24 }, { n: 9, len: 280, at: back(-28, 0), dir: away(48), stiff: 0.25, g: 1.1, wave: 1.5, seed: 54, back: 34 }],
    behind: (c, I) => { halo(c, I, false); strip(c, I.R[0], wide(34 * I.s), GD.dark, { torn: 1 }); strip(c, I.R[1], wide(33 * I.s), '#c08a10', { torn: 1 }); },
    head: (c, I) => { headF(c, I.J, () => { const w = I.A.sway[I.d], y = -76 + 6 * w[1]; c.save(); c.translate(-4 - 3 * w[0] * I.f, y); c.rotate(-0.1); poly(c, [[-46, 0], [-52, -38], [-30, -20], [-22, -54], [-6, -24], [4, -66], [14, -24], [30, -54], [36, -20], [56, -38], [48, 0]]); c.fillStyle = GD.col; c.fill(); poly(c, [[-46, 0], [-48, -13], [50, -13], [48, 0]]); c.fillStyle = GD.dark; c.fill(); c.fillStyle = GD.lit; for (const x of [-26, 1, 28]) { c.beginPath(); c.arc(x, -6.5, 4.2, 0, TAU); c.fill(); } c.restore(); }); scarf(c, I.J, GD.col, GD.dark); },
    chest: (c, I) => chestF(c, I.J, () => { c.beginPath(); c.ellipse(-20, 14, 30, 20, -0.35, 0, TAU); c.fillStyle = GD.dark; c.fill(); c.beginPath(); c.ellipse(16, 14, 32, 22, 0.3, 0, TAU); c.fillStyle = GD.col; c.fill(); c.beginPath(); c.ellipse(20, 6, 18, 6, 0.3, 0, TAU); c.fillStyle = GD.lit; c.fill(); }),
    arm: (c, I, q) => cuff(c, I, q, { col: GD.col, lit: GD.lit, dark: GD.dark, from: 0.38 }),
    front: (c, I) => halo(c, I, true) };

  // ================================================================ PINK
  const PK = { col: '#ec4a9f', lit: '#ffd6eb', dark: '#9b2061' };
  CAST.PINK = { body: INK, eye: '#ffe6f3', ...PK, trace: { h: PK.col, a: PK.col },
    ropes: [{ n: 10, len: 270, at: (J) => J.eL, dir: away(20), stiff: 0.1, g: 0.5, wave: 2.5, seed: 61 }, { n: 10, len: 270, at: (J) => J.eR, dir: away(12), stiff: 0.1, g: 0.5, wave: 2.5, seed: 64 }, { n: 8, len: 190, at: hip(-16, -4), dir: away(50), stiff: 0.25, g: 0.9, wave: 1.8, seed: 67, back: 20 }],
    behind: (c, I) => { strip(c, I.R[2], tail(18 * I.s), PK.dark, {}); strip(c, I.R[0], tail(14 * I.s), PK.dark, {}); },
    hairBack: (c, I) => headF(c, I.J, () => { const w = I.A.sway[I.d], cres = (r, t, col) => { c.beginPath(); c.arc(-6 + 3 * w[0] * I.f, -22 + 5 * w[1], r, -3.5, -0.42); c.arc(-6 + 3 * w[0] * I.f, -22 + 5 * w[1] + t * 0.9, r - t * 0.12, -0.5, -3.42, true); c.closePath(); c.fillStyle = col; c.fill(); }; cres(94, 24, PK.col); cres(90, 9, PK.lit); spikes(c, locks(I.A, I.d, [[52, 74, 26, 0.16, 50, 30], [78, 88, 26, 0.14, 50, 22], [104, 66, 22, 0.1, 50, 8]]), PK.col); }),
    head: (c, I) => scarf(c, I.J, PK.col, PK.dark),
    chest: (c, I) => { chestF(c, I.J, () => { spikes(c, [[-20, 6, -2.45, 42, 20, -10], [24, 4, -0.7, 42, 20, 10]], PK.lit); spikes(c, [[-24, 18, -2.9, 38, 18, -8]], PK.col); }); const J = I.J, s = I.s, a = Math.atan2(J.C[1] - J.P[1], J.C[0] - J.P[0]), ux = Math.cos(a), uy = Math.sin(a), bx = J.P[0] + ux * 14 * s, by = J.P[1] + uy * 14 * s; line(c, [[bx - uy * 24 * s, by + ux * 24 * s], [bx + uy * 24 * s, by - ux * 24 * s]], 14 * s, PK.col); },
    arm: (c, I, q) => { const { J } = I, w = B.LW * 0.94 / 2 + 2; stripes(c, J.A, J['e' + q], J.f, J.s, [[0.36, 0.48], [0.7, 0.82]], w, 11, q === 'R' ? PK.col : PK.dark); stripes(c, J['e' + q], J['h' + q], J.f, J.s, [[0.1, 0.22], [0.36, 0.48], [0.62, 0.86]], w, 11, q === 'R' ? PK.col : PK.dark); if (q === 'R') strip(c, I.R[1], tail(15 * I.s), PK.col, {}); } };

  // ================================================================ WHITE
  const WH = { col: '#e9edf8', lit: '#ffffff', dark: '#8b98bb' };
  // the shield: a tall six-sided plate in front of the leading forearm, seen a little from the side
  const shield = (c, I) => { const { J, s, f } = I, e = J.eR, w = J.hR, x = lerp(e[0], w[0], 0.62) + f * 26 * s, y = lerp(e[1], w[1], 0.62), a = (J.st ? 0 : 0) + clamp((Math.atan2(J.S[1] - J.P[1], J.S[0] - J.P[0]) + Math.PI / 2) * 0.55, -0.7, 0.7); c.save(); c.translate(x, y); c.rotate(a); c.scale(f * s, s); const hx = (k) => { c.beginPath(); c.moveTo(4 * k, -112 * k); c.lineTo(46 * k, -66 * k); c.lineTo(50 * k, 44 * k); c.lineTo(8 * k, 112 * k); c.lineTo(-36 * k, 62 * k); c.lineTo(-40 * k, -50 * k); c.closePath(); }; hx(1); c.fillStyle = 'rgba(226,234,252,0.72)'; c.fill(); c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = '#ffffff'; c.stroke(); hx(0.66); c.lineWidth = 4; c.strokeStyle = WH.dark; c.stroke(); c.beginPath(); c.moveTo(5, -40); c.lineTo(12, -8); c.lineTo(28, 0); c.lineTo(12, 8); c.lineTo(5, 40); c.lineTo(-2, 8); c.lineTo(-18, 0); c.lineTo(-2, -8); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.restore(); };
  CAST.WHITE = { body: INK, eye: '#ffffff', ...WH, trace: { h: '#ffffff' },
    ropes: [{ n: 8, len: 214, at: hip(-16, -6), dir: away(50), stiff: 0.25, g: 1.1, wave: 1.5, seed: 71, back: 22 }, { n: 8, len: 190, at: hip(-12, 0), dir: away(74), stiff: 0.25, g: 1.25, wave: 1.3, seed: 74, back: 14 }],
    behind: (c, I) => { strip(c, I.R[0], wide(27 * I.s), WH.dark, { torn: 1 }); strip(c, I.R[1], wide(25 * I.s), WH.col, { torn: 1 }); },
    hairBack: (c, I) => headF(c, I.J, () => { const L = locks(I.A, I.d, [[-14, 116, 40, 0.12, 46, 8], [12, 152, 48, 0.16, 46, 18], [38, 176, 50, 0.18, 46, 24], [64, 168, 48, 0.18, 46, 26], [90, 134, 40, 0.14, 46, 20], [114, 92, 32, 0.1, 46, 8]]); spikes(c, L, WH.dark); spikes(c, slim(L, 0.95, 0.62), WH.col); }),
    head: (c, I) => { headF(c, I.J, () => spikes(c, locks(I.A, I.d, [[-40, 44, 32, 0.12, 48, -4], [-14, 74, 42, 0.18, 48, 6], [12, 102, 48, 0.2, 48, 18], [38, 116, 48, 0.22, 48, 24], [64, 108, 44, 0.22, 48, 26], [90, 84, 38, 0.18, 48, 20], [114, 56, 28, 0.12, 48, 8]]), INK)); scarf(c, I.J, '#23252e', '#15161c'); },
    leg: (c, I, q) => { const { J, s } = I; line(c, [[lerp(J.P[0], J['k' + q][0], 0.3), lerp(J.P[1], J['k' + q][1], 0.3)], J['k' + q], [lerp(J['k' + q][0], J['a' + q][0], 0.8), lerp(J['k' + q][1], J['a' + q][1], 0.8)]], 7 * s, q === 'R' ? WH.col : WH.dark); },
    chest: (c, I) => { const { J, s } = I; line(c, [[lerp(J.S[0], J.C[0], 0.3), lerp(J.S[1], J.C[1], 0.3)], J.C, [lerp(J.C[0], J.P[0], 0.7), lerp(J.C[1], J.P[1], 0.7)]], 7 * s, WH.col); },
    arm: (c, I, q) => { cuff(c, I, q, { col: q === 'R' ? WH.col : WH.dark, lit: WH.lit, dark: WH.dark, from: 0.46, z: 0.96 }); if (q === 'R') chestF(c, I.J, () => { c.beginPath(); c.moveTo(-34, 26); c.quadraticCurveTo(-44, -14, -4, -22); c.quadraticCurveTo(40, -20, 46, 14); c.quadraticCurveTo(36, 34, 22, 40); c.quadraticCurveTo(-4, 22, -34, 26); c.closePath(); c.fillStyle = WH.col; c.fill(); c.beginPath(); c.moveTo(-34, 26); c.quadraticCurveTo(-4, 22, 22, 40); c.quadraticCurveTo(34, 34, 44, 18); c.quadraticCurveTo(6, 6, -36, 14); c.closePath(); c.fillStyle = WH.dark; c.fill(); }); },
    front: (c, I) => { if (!I.A.o.noShield) shield(c, I); } };
  Q.draw.shield = shield;

  // ================================================================ ORANGE
  const OR = { col: '#f57a1a', lit: '#ffdd9a', dark: '#a93f05' };
  // flame hair: the same tongues, a new length on every second drawing
  const fire = (A, d, m, n) => { const t = Math.floor(d / 2); return locks(A, d, [[-58, 54, 32, 0.1, 44, 4], [-34, 86, 40, 0.14, 44, 8], [-8, 122, 46, 0.18, 44, 14], [18, 142, 50, 0.2, 44, 20], [44, 134, 48, 0.22, 44, 26], [70, 108, 42, 0.2, 44, 28], [96, 76, 34, 0.14, 44, 18]].map((b, i) => [b[0] + 4 * noise1(t / 2.5, i + 7), b[1] * m * (1 + 0.24 * noise1(t / 1.6, i)), b[2] * n, b[3] * (1 + 0.9 * noise1(t / 2, i + 20)), b[4], b[5]])); };
  CAST.ORANGE = { body: INK, eye: '#fff0d6', ...OR, trace: { h: OR.col },
    ropes: [{ n: 9, len: 236, at: back(-26, -4), dir: away(22), stiff: 0.25, g: 0.7, wave: 2.1, seed: 81, back: 42 }, { n: 9, len: 200, at: back(-26, 2), dir: away(44), stiff: 0.25, g: 0.95, wave: 1.8, seed: 84, back: 32 }],
    behind: (c, I) => { strip(c, I.R[1], wide(20 * I.s), OR.dark, { torn: 1 }); strip(c, I.R[0], wide(23 * I.s), OR.col, { torn: 1 }); },
    hairBack: (c, I) => headF(c, I.J, () => { spikes(c, fire(I.A, I.d, 1, 1), OR.col); }),
    head: (c, I) => { headF(c, I.J, () => { spikes(c, fire(I.A, I.d, 0.66, 0.62), OR.lit); c.beginPath(); c.arc(0, 0, B.HR, 0, TAU); c.fillStyle = INK; c.fill(); }); scarf(c, I.J, OR.col, OR.dark); },
    leg: (c, I, q) => { const { J, s, f } = I, w = B.LW / 2 + 3; stripes(c, J['k' + q], J['a' + q], f, s, [[0.24, 0.35], [0.5, 0.61], [0.76, 0.9]], w, 10, q === 'R' ? OR.col : OR.dark); },
    arm: (c, I, q) => cuff(c, I, q, { col: OR.col, lit: OR.lit, dark: OR.dark, from: 0.2, fin: [[0.78, 50, 24], [0.52, 58, 26], [0.28, 46, 22]] }) };
  Q.HEROES = ['BLUE', 'RED', 'CYAN', 'PURPLE', 'VIOLET', 'GOLD', 'GREEN', 'PINK', 'WHITE', 'ORANGE'];
})(typeof window !== 'undefined' ? window : globalThis);
