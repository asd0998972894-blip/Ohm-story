// Demo: a fight with film cameras and RPG-size skills (giant meteor against a giant dragon). Beats in demo_epic_fight_data.js
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createOhm } from '../lib/ohm.js';
import { createRival } from '../lib/rival.js';
import { brawlTrack, applyBrawl } from '../lib/brawl.js';
import { createHud, textCanvas } from '../lib/hud.js';
import { setViews } from '../lib/stage.js';
import { trail } from '../lib/nightdragon.js';
import { createFx } from '../lib/skills/fx.js';
import { createGiantDragon, createBlades, createBreath, createColumn, createWetFloor, createImpact, createMeteor, createDim, createCrater, PAL } from '../lib/skills/epic.js';
import { createDirector, dolly, orbit, mix3, E } from '../lib/skills/director.js';
import { A as KA, B as KB, HITS, W, NAMES } from './demo_epic_fight_data.js';
const PI = Math.PI, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), w = (f, a, b) => cl((f - a) / (b - a)), on = (f, a, b, e = 0.12) => cl((f - a) / e) * cl((b - f) / e), sm = (x) => x * x * (3 - 2 * x), V = (...a) => new THREE.Vector3(...a);
const tA = brawlTrack(KA, { seed: 1 }), tB = brawlTrack(KB, { seed: 2 }), HOLE = [-9, -9];
const onFloor = (s) => ({ ...s, air: Math.max(s.air, -1.78 * Math.abs(Math.sin(s.pitch))) });

// ---------- where the giants are ----------
const rockAt = (f) => { const u = w(f, 3.9, 7.05); return mix3([4, 60, -22], [1, 40, -12], u * 0.55 + u * u * 0.45); };
const PATH = new THREE.CatmullRomCurve3([V(-9, -100, -9), V(-9, -50, -9), V(-9, 0, -9), V(-9, 18, -10), V(-4, 34, -12), V(6, 48, -14), V(20, 56, -26), V(30, 44, -46), V(16, 30, -58), V(-10, 24, -52), V(-28, 22, -36), V(-27, 25, -18), V(-14, 23, -9), V(-5, 19.5, -5)], false, 'centripetal'); PATH.arcLengthDivisions = 600;
const LEN = PATH.getLength(), near = (p) => { let b = 0, bd = 1e9; for (let i = 0; i <= 500; i++) { const d = PATH.getPointAt(i / 500).distanceTo(p); if (d < bd) { bd = d; b = i / 500 * LEN; } } return b; }, D0 = near(V(-9, -8, -9)), D1 = near(V(1, 41, -13));
const flyAt = (f) => (f < 5.7 ? D0 - 12 : f < 7.05 ? D0 + (D1 - 6 - D0) * (0.75 * w(f, 5.7, 7.05) + 0.25 * w(f, 5.7, 7.05) ** 2) : D1 - 6 + (LEN - D1 + 6) * sm(w(f, 7.05, 8.4)) ** 0.8);
const headPos = (f) => PATH.getPointAt(cl(flyAt(f) / LEN));

// ---------- the shots ----------
const a3 = (f, y = 3.5) => { const s = tA(f); return [s.x, y + Math.max(0, s.air), 0]; }, b3 = (f, y = 3.5) => { const s = tB(f); return [s.x, y + Math.max(0, s.air), 0]; };
const SHOTS = [
  { t0: 0, cam: (u, f) => { const p = a3(f); return { pos: [p[0] - 5.5 + u * 1.5, 1.5 + u, 6.5 - u * 1.5], look: [p[0] + 4 - u * 1.5, 3.9, 0], fov: 64, roll: 0.08 }; } },              // low, running with Ohm
  { t0: 0.66, cam: orbit([0.2, 3.7, 0], 12.5, 11, 0.75, -0.35, 2.2, 3.2, { fov: 58, roll: -0.05 }, E.lin) },                                                                    // circling the exchange
  { t0: 1.4, cam: dolly({ pos: [-3.4, 0.9, 9], look: [0.4, 4.4, 0], fov: 62, roll: 0.14 }, { pos: [-2.2, 0.8, 9.8], look: [0.6, 5.4, 0], fov: 60, roll: 0.05 }, E.out) },         // from the floor: uppercut
  { t0: 1.9, cam: (u, f) => { const p = a3(f); return { pos: [3.4 - u * 2.5, 2.2 - u * 0.9, 12.5 - u], look: [Math.min(-0.4, p[0] * 0.8), 3.6, 0], fov: 60 - u * 4, roll: -0.09 }; } },            // past Red: kick, Ohm slides away
  { t0: 2.62, cam: (u, f) => { const p = b3(f, 3.2); return { pos: [6.2, 1.3, 13], look: [p[0] - 0.5, p[1], 0], fov: 62, roll: 0.1 - u * 0.1 }; } },                              // whip pan after the leap
  { t0: 3.45, cam: dolly({ pos: [1.5, 0.9, 10], look: [9, 5, 0], fov: 60, roll: -0.1 }, { pos: [3.4, 0.9, 10.5], look: [9.2, 6.6, 0], fov: 66, roll: -0.04 }) },                // Red as a giant: low, push in
  { t0: 4.35, cam: dolly({ pos: [-11.5, 1.5, 11], look: [-3, 21, -12], fov: 78, roll: 0.06 }, { pos: [-10.5, 1.2, 12], look: [-2, 22, -12], fov: 84, roll: 0 }, E.lin) },          // Ohm tiny under the falling rock
  { t0: 4.9, cam: dolly({ pos: [-2.4, 4.6, 3.4], look: [-6.9, 5.1, 0], fov: 50, roll: 0.06 }, { pos: [-3.0, 4.9, 2.8], look: [-6.9, 5.3, 0], fov: 44, roll: 0.02 }, E.out) },      // his face
  { t0: 5.24, cam: dolly({ pos: [-2, 20, 13], look: [-7.5, 0, -2], fov: 58, roll: 0.25 }, { pos: [-3, 32, 17], look: [-7, 0, -4], fov: 62, roll: 0.05 }, E.out) },                  // from above: the seal spreads
  { t0: 5.68, cam: (u, f) => { const h = headPos(f); return { pos: [-3 + u * 2, 1.0, 11.5], look: [-8 + u * 1.5, 7 + (Math.max(8, h.y) - 8) * 0.62, -7], fov: 80, roll: -0.06 }; } },   // tilt up with the dragon
  { t0: 6.5, shake: 0.8, cam: (u, f) => { const h = headPos(f), r = rockAt(f), c = [(h.x + r[0]) / 2, (h.y + r[1]) / 2, -12]; return { pos: [c[0] - 20 + u * 6, Math.max(3, c[1] - 14), 28 - u * 4], look: c, fov: 66 - u * 6, roll: 0.16 }; } },   // dragon against rock
  { t0: 7.05, shake: 0.7, cam: dolly({ pos: [0, 8, 41], look: [0, 33, -12], fov: 72, roll: 0.02 }, { pos: [1, 6, 44], look: [1, 31, -12], fov: 78, roll: -0.05 }, E.out) },        // the rock bursts
  { t0: 7.78, cam: dolly({ pos: [17.5, 2.2, 7.5], look: [2, 10, -4], fov: 66, roll: 0.05 }, { pos: [15.6, 2.6, 6.2], look: [1, 11.5, -4], fov: 62, roll: 0 }, E.io) },               // behind Red: the head comes down
  { t0: 9.05, cam: dolly({ pos: [9, 5, 29], look: [2.6, 10.5, -2], fov: 62, roll: -0.06 }, { pos: [3, 3.5, 27], look: [3.6, 9.8, -2], fov: 60, roll: 0.04 }, E.lin) },               // breath from the side
  { t0: 9.72, cam: dolly({ pos: [17.5, 1.2, 9], look: [8, 7, -1], fov: 66, roll: 0.12 }, { pos: [18, 1.0, 10], look: [8.4, 7.4, -1], fov: 70, roll: 0.05 }, E.lin) },                // inside the heat with Red
  { t0: 10.28, shake: 0.8, cam: dolly({ pos: [3, 5, 31], look: [6, 13, 0], fov: 66, roll: -0.04 }, { pos: [2, 9, 40], look: [5, 16, 0], fov: 74, roll: 0.03 }, E.out) },              // everything goes up
  { t0: 11.6, cam: dolly({ pos: [1.5, 1.2, 9], look: [-6.4, 5.6, -1], fov: 58, roll: 0.05 }, { pos: [3.4, 1.0, 13], look: [-5, 11, -4], fov: 74, roll: 0 }, E.io) },                 // hero shot: Ohm, then what stands behind him
];
const IMPACTS = [[2.08, 0.07, 0.42, 0.42, { a: 0xd01818, b: 0xff6a4a, d: 0x1c0204, body: 0x000000 }], [7.05, 0.13, 0.5, 0.5, { a: 0xf04a08, b: 0xffb010, d: 0x3a0406, body: 0x080002 }], [10.3, 0.16, 0.62, 0.3, { a: 0xf85a04, b: 0xffc010, d: 0x480402, body: 0x0c0002 }]];   // [fight time, seconds, centre x, y, colours]

function nameCard({ big, col }) {   // skill name as in a game: slanted band, big slanted letters
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1300; c.height = 420; g.translate(650, 210); g.transform(1, -0.1, -0.18, 1, 0, 0);
  const b = g.createLinearGradient(-650, 0, 650, 0); b.addColorStop(0, 'rgba(10,4,16,0)'); b.addColorStop(0.18, 'rgba(10,4,16,0.86)'); b.addColorStop(0.82, 'rgba(10,4,16,0.86)'); b.addColorStop(1, 'rgba(10,4,16,0)'); g.fillStyle = b; g.fillRect(-650, -105, 1300, 210);
  g.fillStyle = col; for (const y of [-112, 104]) { const l = g.createLinearGradient(-600, 0, 600, 0); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, col); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(-600, y, 1200, 8); }
  const t = textCanvas(big, { size: 150, color: '#ffffff', stroke: col, strokeWidth: 20 }), t2 = textCanvas(big, { size: 150, color: '#fffbe8', stroke: '#3a0a08', strokeWidth: 8, shadow: false }), k = Math.min(1, 900 / t.width); g.drawImage(t, -t.width * k / 2, -t.height * k / 2, t.width * k, t.height * k); g.drawImage(t2, -t2.width * k / 2, -t2.height * k / 2, t2.width * k, t2.height * k); return c;
}
function speedLines() {   // manga rays, clear in the middle
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1920; g.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { const q = Math.sin(i * 12.99) * 43758.5, r = q - Math.floor(q), a = i / 110 * PI * 2 + r * 0.05, d = 560 + r * 260, wd = 0.006 + r * 0.012; g.beginPath(); g.moveTo(540 + Math.cos(a) * d * 0.72, 960 + Math.sin(a) * d * 1.15); g.lineTo(540 + Math.cos(a - wd) * 1600, 960 + Math.sin(a - wd) * 1600); g.lineTo(540 + Math.cos(a + wd) * 1600, 960 + Math.sin(a + wd) * 1600); g.fill(); } return c;
}

export default {
  duration: W.duration, mood: 'sunset', bloom: 0.26,
  setup({ scene, stage, lights, camera }) {
    const arena = createArena(scene, { pillars: 0, mode: 'night' });
    lights.key.color.set(0xc8d0ff); lights.key.position.set(-5, 23, 19); Object.assign(lights.key.shadow.camera, { left: -26, right: 26, top: 30, bottom: -22, far: 110 }); lights.key.shadow.camera.updateProjectionMatrix(); lights.rim.color.set(0xb890ff); lights.rim.position.set(9, 11, -13); lights.hemi.color.set(0x8a94e8); lights.hemi.groundColor.set(0x2a2440);
    const men = [createOhm(), createRival()]; men.forEach((m) => scene.add(m.root)); const g = new THREE.Group(); g.position.y = ARENA_TOP; scene.add(g);
    const big = new THREE.PointLight(0xff7a20, 0, 90, 0.9); scene.add(big); const hud = createHud(1080, 1920), mid = { x: 540, y: 960, opacity: 0 };
    const rays = hud.add(speedLines(), { ...mid, z: 1 }), white = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xfff0d0, opacity: 0, z: 8 }), cards = NAMES.map((n) => ({ n, it: hud.add(nameCard(n), { x: 540, y: 400, opacity: 0, z: 5 }) }));
    const rock = createMeteor(scene, 11, { hot: [2.4, 0.5, 3.2], hot2: [0.8, 0.15, 1.8], col: 0x3a2c4a }), dragon = createGiantDragon(scene, { kind: 'fire', scale: 2.2 }), impact = createImpact(scene, [men[0].root, men[1].root, rock.mesh, dragon.root]), main = { camera, rect: [0, 0, 1, 1] };
    setViews(stage, [impact.view, main, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { stage, arena, men, fx: createFx(g, { N: 5200, NS: 700 }), blades: createBlades(scene, 1800), column: createColumn(scene), wet: createWetFloor(scene), impact, main, breath: createBreath(scene), rock, dragon, dim: createDim(scene, 110), crater: createCrater(scene), dir: createDirector(SHOTS, W, HITS), lights, big, rays, white, cards };
  },
  update(t, { camera }, S) {
    const f = W.fight(t), { fx, blades, men, lights } = S, a = onFloor(tA(f)), b = onFloor(tB(f)), O = men[0], Rd = men[1]; S.arena.update(t);
    applyBrawl(O, a, ARENA_TOP); applyBrawl(Rd, b, ARENA_TOP); men.forEach((m) => m.root.updateMatrixWorld(true));
    O.setExpression(f > 2.05 && f < 2.6 ? 'scared' : f > 3.9 && f < 4.7 ? 'surprised' : 'angry', false); Rd.setExpression((f > 0.96 && f < 1.2) || (f > 1.52 && f < 1.85) || (f > 7.05 && f < 7.8) ? 'surprised' : f > 7.8 && f < 11 ? 'scared' : f > 11 ? 'sad' : 'determined', f > 11.1);
    fx.begin(f); blades.begin(); S.impact.set(false);

    // ---- melee: sweeping light on the fast hands and feet, sparks, speed
    [[0.66, 0, 4.2, -2.4], [0.95, 0.4, 4.7, 2.4], [1.24, 0, 4.8, 3.0], [1.5, 0.6, 4.2, -3.2], [2.03, -0.6, 3.4, 3.2]].forEach(([q, x, y, sw], i) => fx.cut(f - q, x, y, 0.5, { r: 2.9 + (i > 2 ? 1.2 : 0), rz: i * 0.9, rx: 0.3, from: 1.2, sweep: sw, col: i === 2 || i === 4 ? 0xff5a4a : 0x8ad0ff, dur: 0.26, wid: 0.3 }));
    HITS.filter((h) => h[4] === 'hit').forEach(([q, x, y, k]) => { const g = f - q; if (g < 0 || g > 0.8) return; fx.burst(g, x, y, 0.6, { n: 60 + 60 * k, col: 0xffc060, col2: 0xffffff, sp: 11 + 9 * k, size: 0.3, life: 0.5, seed: Math.round(q * 50) }); fx.ring(g, x, y, 0.4, { col: 0xffe8c0, r: 5.5 * k, dur: 0.38 }); fx.ring(g - 0.05, x, 0.12, 0, { col: 0xffe8c0, r: 7 * k, dur: 0.5, flat: true, k: 0.5 }); fx.glow(x, y, 0.9, 5 * k + g * 20, 0xffe0a0, 0.6 * cl(1 - g / 0.13)); fx.light(x, y, 2, 0xffd0a0, (1 - cl(g / 0.16)) * 12 * k); fx.dust(g, x, 0, { r: 4 * k, n: 30 }); });
    if (f > 2.1 && f < 2.8) for (let i = 0; i < 26; i++) { const q = f - (i / 26) * 0.4; if (q > 2.1) fx.soft(tA(q).x + 0.6, 0.3 + i * 0.06, Math.sin(i * 7) * 0.9, 1 + i * 0.09, (1 - i / 26) * 0.45, 0xd8c8c0); }
    HITS.filter((h) => h[4] === 'ground').forEach(([q, x, , k]) => { fx.dust(f - q, x, 0, { r: 2 + 4 * k, n: 50, k: 0.5 }); fx.debris(f - q, x, 0, { n: Math.round(26 * k), sp: 5 + 5 * k, seed: 3 }); fx.ring(f - q, x, 0.1, 0, { col: 0xffd0a0, r: 6 * k, flat: true, dur: 0.4 }); });

    // sharp sparks on every blow, aura blades on both fighters
    HITS.filter((h) => h[4] === 'hit').forEach(([q, x, y, k]) => blades.burst(f - q, x, y, 0.5, 5.5 + 3.5 * k, { n: Math.round(50 + 40 * k), pal: PAL.white, dur: 0.42, wid: 0.02, seed: Math.round(q * 40) }));
    const aura = (p, r, H, pal, k, seed) => blades.fire(f, p.x, ARENA_TOP + Math.max(0, p.air), 0, 0.9, r, H, { pal, n: 70, k, seed, lean: 0.12, life: 0.3, back: true });

    // ---- Red calls the rock (everything he does is violet)
    const call = on(f, 3.45, 5.1, 0.15), V1 = 0xb04aff, V2 = 0xf08aff; aura(b, 1.9, 5.5, PAL.violet, 0.65 * call, 40); blades.burst(f - 3.5, b.x, 2.5, -2, 17, { pal: PAL.violet, n: 90, half: true, dur: 0.7, wid: 0.016 }); fx.circle(9.4, 0.14, 0, 5.5 * E.out(w(f, 3.5, 3.8)), V1, call); fx.circle(9.4, 7, -6, 9 * E.out(w(f, 3.5, 3.9)), V2, call * 0.8, { face: true, spin: 0.9 }); fx.circle(9.4, 7, -6.3, 14 * E.out(w(f, 3.6, 4.1)), V1, call * 0.8, { face: true, spin: -0.6 }); fx.light(9.4, 3, 1.5, 0xc060ff, 14 * call);
    for (let i = 0; i < 3; i++) if (call > 0.3) { const q = Math.floor(f * 14) + i * 7; fx.bolt([9.4 + (fx.rand(q, 41) - 0.5) * 14, 26, -5], [9.4 + (fx.rand(q, 42) - 0.5) * 5, 0.2, (fx.rand(q, 43) - 0.5) * 5], { col: V2, w: 0.1, seed: i, seg: 12, jag: 1.6, k: 1.8 }); }
    S.column.set(0, 0); if (call > 0) S.column.set(call * 0.4, f, 9.4, 0.3, 0, 3.2, 60, V1);
    const R = rockAt(f), alive = f > 3.9 && f < 7.05; S.rock.set(alive ? E.out(w(f, 3.9, 4.3)) : 0, f, ...R);
    if (alive) { const d = [0.2, 0.93, -0.3]; blades.trail(f, R[0], R[1], R[2], 11.5, d, 46, { pal: PAL.violet, n: 420, k: 0.6 }); fx.dome(R[0], R[1], R[2], 13, V1, 1.1, 0.04); fx.glow(R[0], R[1] - 2, R[2] + 8, 60, V1, 0.45); for (let i = 0; i < 3; i++) fx.circle(5 + i, 66 - i * 9, -22 + i * 3, 34 - i * 8, i % 2 ? V2 : V1, on(f, 3.7, 6.6, 0.3), { spin: i % 2 ? -0.9 : 0.9 }); for (let i = 0; i < 4; i++) { const q = Math.floor(f * 16) + i * 11, r = (n) => fx.rand(q, n) - 0.5; fx.bolt([R[0] + r(1) * 18, R[1] - 6, R[2] + 9], [R[0] + r(2) * 40, Math.max(0, R[1] - 34), R[2] + 9 + r(3) * 20], { col: V2, w: 0.2, seed: i, seg: 12, jag: 2.4, k: 1.8 }); } }

    // ---- Ohm calls the dragon (everything he does is gold and orange): a seal over the whole ring, then it breaks through
    const seal = E.out(w(f, 5.32, 5.62)), sk = on(f, 5.32, 7.6, 0.12); aura(a, 1.9, 6, PAL.fire, 0.6 * on(f, 4.75, 8, 0.15), 50); fx.pull(a.x, 3.6, 0, { r: 7, n: 160, col: 0xffa030, size: 0.36, k: on(f, 4.75, 5.3) }); blades.burst(f - 5.32, a.x + 1, 0.4, 0, 20, { n: 170, half: true, dur: 0.8, wid: 0.014 }); fx.circle(-6, 0.14, -3, 17 * seal, 0xff7a1a, sk * 1.1, { spin: 1.6 }); fx.circle(-6, 0.18, -3, 9 * seal, 0xffd050, sk, { spin: -2.4 });
    const er = f - 5.72; blades.burst(er, HOLE[0], 0.5, HOLE[1], 36, { n: 260, half: true, dur: 0.95, wid: 0.018 }); blades.fire(f, HOLE[0], ARENA_TOP, HOLE[1], 3, 7, 10, { n: 170, k: 0.75 * on(f, 5.7, 7.3, 0.12), seed: 60, lean: 0.5 }); fx.debris(er, HOLE[0], HOLE[1], { n: 70, sp: 20, size: 1.2, dur: 1.4, col: 0x4a4258 }); for (let i = 0; i < 3; i++) fx.ring(er - i * 0.09, HOLE[0], 0.2 + i * 5, HOLE[1], { col: 0xffc060, r: 30 - i * 7, dur: 0.8, flat: true });
    if (er > 0 && f < 7.2) S.column.set(0.75 * on(f, 5.72, 7.2, 0.15), f, HOLE[0], 0.3, HOLE[1], 9, 90, 0xff8a1a);
    const dr = S.dragon, show = f > 5.68; dr.root.visible = show; let mouth = null;
    if (show) {
      const hov = sm(w(f, 7.9, 8.5)), roar = on(f, 8.2, 8.95, 0.15), fire = on(f, 9.05, 10.35, 0.12), rest = w(f, 11.2, 11.8), d = flyAt(f), sp = trail(PATH, d, 82, { n: 15, wave: 1.6, t: f });
      if (hov > 0) { sp[0].add(V(1.0 * fire - 1.5 * roar, -1.5 * hov + Math.sin(f * 2.2) * 0.5 + 1.8 * roar - 2.5 * rest, 1.5 * rest)); sp[1].add(V(-1.5 * hov, 2.2 * hov + Math.sin(f * 2.2 - 0.5) * 0.4, 0)); }   // hovering: neck high, looking down at the target
      dr.pose(f, { spine: sp, wing: f < 6.2 ? 0.25 + 0.75 * w(f, 5.9, 6.3) : 1 - 0.8 * on(f, 6.5, 7.65, 0.25), flap: 0.15 + 0.45 * Math.sin(f * 7.5) * (1 - hov * 0.45), bend: 0.3, legs: 0.1, jaw: Math.max(roar, fire, on(f, 5.8, 7.1), 0.12 + 0.1 * Math.sin(f * 3)), lid: 0.3, glow: 1.4 + fire, rim: 1.1, fire, headR: [0.42 * hov - 0.45 * roar - 0.3 * rest, 0.12 * hov, 0] });
      mouth = dr.mouth(4);
      for (let i = 0; i < 260; i++) { const s = 0.02 + (i / 260) * 0.9, q = dr.frameAt(s), ph = f / 0.28 + fx.rand(i, 51), u = ph % 1, j = i + Math.floor(ph) * 19, side = (fx.rand(j, 52) - 0.5) * 1.5, D = V().copy(q.F).multiplyScalar(-1.5).addScaledVector(q.Y, 1).addScaledVector(q.X, side), L = q.r * (1.2 + 1.6 * fx.rand(j, 53)) * Math.sin(PI * Math.min(1, u + 0.1)), P = q.p.clone().addScaledVector(q.Y, q.r * 0.75).addScaledVector(q.X, side * q.r * 0.6); if (P.y > 0) blades.put(P.x, P.y, P.z, D.x, D.y, D.z, L, q.r * 0.13, PAL.fire[1 + j % 3], 0.6 * (1 - u * 0.6)); }   // a burning mane all along its back
      if (roar > 0) { for (let i = 0; i < 4; i++) { const g = (f * 2.6 + i / 4) % 1; fx.dome(mouth.x, mouth.y - ARENA_TOP, mouth.z, 3 + g * 30, 0xff9a40, 0.28 * roar * (1 - g), 0); } blades.burst(f - 8.25, mouth.x, mouth.y, mouth.z, 34, { n: 150, dur: 0.75, wid: 0.01, k: 0.7 }); }
    }

    // ---- the rock is smashed
    const cr = f - 7.05; blades.burst(cr, 1, 40, -12, 74, { n: 420, dur: 1.15, wid: 0.017 }); blades.burst(cr, 1, 40, -12, 50, { n: 160, pal: PAL.violet, dur: 0.9, wid: 0.02, seed: 30 });
    if (cr > 0 && cr < 1.6) { for (let i = 0; i < 60; i++) { const an = fx.rand(i, 1) * PI * 2, v = fx.rand(i, 2) * 2 - 1, q = Math.sqrt(1 - v * v), sp = 24 + fx.rand(i, 3) * 38, e = (1 - Math.exp(-cr * 2.4)) / 2.4, s = (0.8 + fx.rand(i, 4) * 2.4) * (1 - cl(cr - 1.1) * 2); if (s > 0) { const p = [1 + Math.cos(an) * q * sp * e, 40 + v * sp * e - 14 * cr * cr, -12 + Math.sin(an) * q * sp * e]; fx.put('rock', ...p, s, s, s, cr * 5 + i, i, cr * 3, 0x4a3a5a); if (i < 24) blades.trail(f, p[0], p[1] + ARENA_TOP, p[2], s, [-Math.cos(an) * q, -v + 0.3, -Math.sin(an) * q], 12, { n: 8, seed: i, pal: PAL.violet }); } } for (let i = 0; i < 2; i++) { const g = cl((cr - i * 0.1) / 0.8); if (g > 0 && g < 1) { fx.ring(cr - i * 0.1, 1, 40, -12, { col: i ? V2 : 0xffd080, r: 70, dur: 0.8, rx: -1.15, ry: 0.2 }); } } fx.glow(1, 40, 0, 110, 0xffd890, 0.6 * cl(1 - cr / 0.22)); }
    for (let i = 0; i < 16; i++) { const q = 7.6 + i * 0.06, x = -12 + fx.rand(i, 11) * 24, z = -9 + fx.rand(i, 12) * 14, g = f - q; if (g > -0.5 && g < 0) { fx.put('rock', x + g * 6, -g * 60, z, 0.7, 0.7, 0.7, f * 7, i, 0, 0x4a3a5a); blades.trail(f, x + g * 6, -g * 60, z, 0.8, [-0.1, 1, 0], 9, { n: 9, seed: i, pal: PAL.violet }); } blades.burst(g, x, 0.4, z, 6, { n: 16, half: true, dur: 0.5, seed: i, pal: PAL.violet }); }   // burning rubble rains down

    // ---- dragon breath: a hose of blades around a burning core
    const br = on(f, 9.08, 10.34, 0.08), T = [b.x - 0.4, ARENA_TOP + 0.8, 0]; let hot = 0;
    if (mouth && br > 0) { const reach = w(f, 9.08, 9.26), q = mouth.toArray(), dir = T.map((v, i) => v - q[i]), len = Math.hypot(...dir), n = dir.map((v) => v / len); S.breath.set(br * 0.4, f, q, T, 1.4, 5.2, reach);
      for (let i = 0; i < 340; i++) { const ph = f / 0.2 + fx.rand(i, 21), u = ph % 1, j = i + Math.floor(ph) * 23; if (u > reach) continue; const an = fx.rand(j, 22) * PI * 2, c = Math.cos(an), s = Math.sin(an), rr = (0.8 + 4.6 * u) * Math.sqrt(fx.rand(j, 23)); blades.put(q[0] + dir[0] * u - n[1] * c * rr, q[1] + dir[1] * u + n[0] * c * rr, q[2] + dir[2] * u + s * rr, n[0] - n[1] * c * 0.22, n[1] + n[0] * c * 0.22, n[2] + s * 0.22, Math.min(len * (1 - u) + 1.5, 3 + 6 * fx.rand(j, 24)), 0.16 + 0.3 * u, PAL.fire[j % 4], 0.6 * br); }
      if (reach >= 1) { blades.burst((f * 3.1) % 1 * 0.5, T[0], 0.4, 0, 15, { n: 90, half: true, dur: 0.5, wid: 0.03, seed: Math.floor(f * 3.1) % 9 }); blades.burst((f * 3.1 + 0.5) % 1 * 0.5, T[0], 0.4, 0, 15, { n: 90, half: true, dur: 0.5, wid: 0.03, seed: 20 + Math.floor(f * 3.1 + 0.5) % 9 }); blades.fire(f, T[0], ARENA_TOP, 0, 1, 9, 7, { n: 170, k: 0.7 * br, seed: 70 }); fx.glow(T[0], 2, 2, 22, 0xff7a20, 0.25 * br); } hot = br * reach; } else S.breath.set(0, f, [0, 0, 0], [0, 1, 0]);

    // ---- the last explosion: blades, a pillar into the sky, rings climbing it
    const g = f - 10.3; blades.burst(g, 10, 0.5, 0, 62, { n: 520, half: true, dur: 1.25, wid: 0.017, k: 0.85 }); blades.fire(f, 10, ARENA_TOP, 0, 2, 13, 15, { n: 330, k: 0.7 * on(f, 10.32, 11.5, 0.2), seed: 80, lean: 0.6 });
    if (g > 0 && g < 1.5) { S.column.set(0.75 * on(f, 10.3, 11.6, 0.12), f, 10, 0.2, 0, 9 * E.out(cl(g / 0.25)) * (1 - 0.5 * cl(g - 0.8)), 100, 0xff9a20); for (let i = 0; i < 5; i++) fx.ring(g - i * 0.1, 10, 0.3 + i * 8, 0, { col: i % 2 ? 0xffffff : 0xffc860, r: 34 - i * 4, dur: 0.85, flat: true }); }
    fx.debris(g, 10, 0, { n: 80, sp: 24, size: 1.2, dur: 1.3, col: 0x4a4258 }); fx.dust(g, 10, 0, { n: 60, r: 16, dur: 1.4, col: 0x8a5a40, k: 0.4 }); S.crater.set(w(f, 9.3, 9.8), 10, 0, 6 + 5 * E.out(w(f, 10.3, 10.6)), 1 - 0.5 * w(f, 11.5, 13));
    if (f > 10.9) for (let i = 0; i < 70; i++) { const u = (f / 2.6 + fx.rand(i, 31)) % 1, an = Math.sin(f * 3 + i * 2) * 1.2 + i, x = -14 + fx.rand(i, 32) * 32 + Math.sin(f * 2 + i) * 0.8; blades.put(x, (1 - u) * 24, -8 + fx.rand(i, 33) * 20, Math.cos(an), Math.sin(an) * 0.6, 0.2, 1.1, 0.09, PAL.fire[i % 3], 0.9 * Math.sin(u * PI)); }   // glowing scraps drift down
    fx.end(); blades.end(); S.wet.set(true, t);

    // ---- light: one colour owns the picture at a time
    const vio = on(f, 3.45, 5.3, 0.25) + 0.5 * on(f, 5.3, 7.05, 0.2), gold = on(f, 4.95, 13.4, 0.3), dark = 0.25 + 0.4 * Math.max(vio, gold); S.dim.set(dark, gold > 0.5 ? 0x1c0806 : vio > 0.3 ? 0x140424 : 0x080818); lights.key.intensity = 2.6 - 1.2 * Math.max(vio, gold); lights.hemi.intensity = 1.7 - 0.6 * Math.max(vio, gold); lights.hemi.color.setRGB(0.5 + 0.35 * vio * (1 - gold) + 0.45 * gold, 0.55 - 0.2 * vio * (1 - gold) - 0.1 * gold, 0.9 + 0.1 * vio - 0.6 * gold); lights.rim.intensity = 3.2; lights.rim.color.set(gold > 0.5 ? 0xff8a3a : vio > 0.3 ? 0xc060ff : 0x8a9cff);
    const B = S.big; B.color.set(0xff7a28); B.position.set(-6, 9, 8); B.intensity = 18 * on(f, 5.3, 8.6, 0.2) + 13 * on(f, 8.5, 13.4, 0.3); if (alive && f < 5.3) { B.color.set(0xb050ff); B.position.set(R[0] * 0.5, 18, 6); B.intensity = 24 * w(f, 3.6, 4.2); } if (hot > 0) { B.position.set(T[0] - 3, 8, 7); B.intensity = 32 * hot * (0.9 + 0.1 * Math.sin(f * 60)); } if (g > 0 && g < 1.4) { B.position.set(8, 14, 12); B.intensity = 60 * (1 - g / 1.4) + 14; }

    // ---- camera and screen effects
    S.dir.apply(camera, t); let fl = 0; for (const [q, , , k, kind] of HITS) { const s = t - W.real(q); if (f >= q && s < 0.3 && k >= 1.1 && kind !== 'roar') fl = Math.max(fl, Math.min(0.6, k * 0.17) * (1 - Math.max(0, s) / (k > 3 ? 0.3 : 0.12))); } const im = IMPACTS.find(([q, d]) => f >= q && t - W.real(q) >= -1e-6 && t - W.real(q) < d); S.main.overlay = !!im; S.stage.bloomPass.strength = im ? 0 : 0.26; if (im) { S.impact.set(true, { x: im[2], y: im[3], seed: Math.floor((t - W.real(im[0])) * 30 / 2), ...im[4] }); fl = 0; } S.white.set({ opacity: cl(fl) });
    const ray = Math.max(on(f, 3.6, 4.35, 0.1), on(f, 4.92, 5.24, 0.05), on(f, 0.05, 0.64, 0.1) * 0.7, on(f, 8.25, 8.9, 0.1) * 0.8); S.rays.set({ opacity: ray * 0.42, rot: Math.floor(t * 20) % 2 ? 0 : 0.03, scale: 1.02 + (Math.floor(t * 20) % 3) * 0.04 });
    for (const { n, it } of S.cards) { const s = t - W.real(n.t0), e = W.real(n.t1) - W.real(n.t0), show2 = s >= 0 && s < e, u = cl(s / 0.16), out = cl((s - e + 0.14) / 0.14); it.set({ opacity: show2 ? (1 - out) : 0, scale: 0.92 * (1 + 1.1 * (1 - E.out(u)) + out * 0.2), x: 540 + (1 - E.out(u)) * 500 * (n.who === 'A' ? -1 : 1) + s * 14 }); }
  },
};
