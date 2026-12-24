// Scene 2, first part (4.3 - 6.45 s): an ordinary evening in the square, until a cat jumps onto the fountain and its bell rings.
import { V, PI, CAT, blendCat, catPose, walkCat, createTown, strollers, strollAt, createCat, chime, cam, ramp, pick, wob, E, dist, clamp01, num } from './world.js';
import { soundRings } from '../../lib/catworld.js';
const T0 = 4.3;
export default { duration: 2.15, mood: 'mystery', setup(ctx) { const W = createTown(ctx, { list: strollers({ n: 28, dur: 2.6, keep: [[0, 0, 13], [-3, 33, 5]], R: 44 }) }), cat = createCat(); ctx.scene.add(cat.group); return { W, cat, R: soundRings(ctx.scene) }; },
  update(t, { camera }, { W, cat, R }) {
    const g = T0 + t, cut = pick([[0, 'a'], [5.22, 'b']], g), P = W.post, c = chime(g, [[5.42, 0.8], [5.84, 1], [6.2, 0.9]]); W.update(g, { clock: [22, 59, 40 + t], warmK: g > 5.22 ? 0.25 : 1 }); W.folk.clear([[-6, 34, 0, 0, 3.2]]); W.crowd(t, (p) => strollAt(p, t));
    const u = clamp01((g - 4.52) / 0.5), a = V(-7.4, 2.9, 6.2), b = V(0, W.F.seat, 0.1), cr = ramp(g, 4.3, 4.5) * (1 - ramp(g, 4.52, 4.6)), land = g > 5.02 ? Math.exp(-(g - 5.02) * 9) : 0, p = a.clone().lerp(b, u); p.y += 4 * 4.6 * u * (1 - u); const air = u > 0 && u < 1;
    cat.place(p.x, p.y, p.z, air || u === 0 ? Math.atan2(b.x - a.x, b.z - a.z) : num([[5.02, Math.atan2(b.x - a.x, b.z - a.z)], [5.2, 0.1]], g), air ? -0.5 + u * 0.9 : 0);
    cat.set(air ? catPose(CAT.stand, { F: [-1.0 + u * 0.5, -1.0 + u * 0.5], B: [0.9 - u * 0.6, 0.9 - u * 0.6], tail: [0.4, 0.05, 0, 0, 0] }) : u === 0 ? blendCat(CAT.stand, CAT.crouch, cr) : blendCat({ ...CAT.stand, sq: 1 - 0.25 * land }, { ...CAT.sit, tail: [-0.1, 0.02, 0.35, 0.42, wob(g, 0.7) * 0.1] }, ramp(g, 5.04, 5.24)), { lid: g > 5.2 ? 0.4 : 0, pupil: 0.4 }); cat.ring(c.k * (cut === 'b' ? 0.5 : 1), c.sw);
    if (cut === 'a') { cam(camera, g, [[4.3, [-8.5, 4.2, 30], [-3, 9.5, 0], 50], [5.22, [-5.2, 4.6, 27], [0, 11.2, -2], 48, E.out]]); W.L.focus(0, 10, 38); P.dof(dist(camera, [0, 8, 2]), 0.15); }
    else { const q = cat.bellAt(); cam(camera, g, [[5.22, [1.2, q.y + 0.1, 7.6], [0, q.y + 0.35, 0], 30], [6.45, [0.5, q.y, 6.2], [0, q.y + 0.3, 0], 28, E.out]], { shake: 0.02 * c.k }); W.L.focus(0, 0, 12, 9); P.dof(dist(camera, [q.x, q.y, q.z]), 0.9); }
    R.update(cat.bellAt(), camera, c.rings.map((r) => [...r, cut === 'a' ? 1 : 0.34])); P.flash(0);
  } };
