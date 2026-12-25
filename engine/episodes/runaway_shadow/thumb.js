// Cover plate for this episode: Ohm's own shadow stands up on the wall behind him with glowing eyes, while his hand is turning to glass.
// Render a still: node render_ep.mjs thumb.js ../../../episodes/2026-12-25_runaway_shadow/thumbnail/plate.jpg --at 0 --cols 1
// The title text is added afterwards (episodes/2026-12-25_runaway_shadow/thumbnail/thumb.html).
import { createTown, ohmActor, ohmPuppet, rig, dist, reach, WALL, WALK_Y, V, PI } from './world.js';
import { shade, onWall, fader, bits } from './shadow.js';
export default { duration: 4, mood: 'day', setup(ctx) {
    const W = createTown(ctx, { stall: false }), O = ohmActor(ctx), P = ohmPuppet(ctx), S = shade(ctx, P.group, { res: 1024 }); O.root.traverse((o) => (o.castShadow = false));
    return { W, O, P, S, fade: fader(O.root, { clone: true, joints: O.joints }), B: bits(ctx.scene, 70) }; },
  update(_, { camera, lights, actions: A }, { W, O, P, S, fade, B }) {
    const g = 40, D = W.post, Z = WALL.z; W.L.focus(14, Z, 34, { dir: [-22, 13, 4] }); W.update(g, { tod: 0.95, sunAt: [0.12, 0.24, -1], sunK: 0, clear: [[10, Z, 14]] }); lights.key.intensity *= 0.62; D.u.exposure.value *= 0.80;
    const C = { p: [2.2, 5.0, Z + 0.3], l: [20, 8.0, Z + 0.3], f: 50, r: 0.02 }; rig(camera, [[0, C], [9, C]], 0, { life: 0 });
    P.set({ shoulderL: [0, 0, 2.05], elbowL: [0, 0, 0.55], shoulderR: [0, 0, -2.05], elbowR: [0, 0, -0.55], hipL: [0, 0, 0.16], hipR: [0, 0, -0.16], head: [0, 0, -0.14] }, 0); P.eyes.set(1, -0.25, -1.1, 1.4); S.u.soft.value.set(0.4, 0.9); S.u.wob.value = 0;
    S.set(onWall(S, V(WALL.x - 0.02, WALK_Y, Z + 0.9), V(0, 0, 1), { s: 1.72, tall: 1 }), { t: g, k: 0.95 });
    O.place(g, 10.6, Z - 0.75, -PI / 2 + 0.10, { ...A.POSES.alert, head: [0.02, 0.0, 0.05], torso: [0.05, 0, 0] }, 'surprised', { y: WALK_Y, blink: false });
    reach(O.joints, 'L', V(9.0, 5.35, Z + 1.75), { pole: [-0.1, -0.9, 0.7] });
    fade.set(1, [[O.handL(-1.4), 2.4]], 1); const q = O.handL(-1.2); B.set(g, (i, x, y, z) => V(q.x + (x - 0.5) * 1.5, q.y + (y - 0.5) * 1.8, q.z + (z - 0.5) * 1.8), 0.8, [0, 0, 0], 0.55);
    D.dof(dist(camera, [9, 5, Z]), 0.12, 6, 0.6);
  } };
