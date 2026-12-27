// Cover plate of this episode: the moon behind Ohm is an eye, and it looks at him.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-27_dragon_moon/thumbnail/plate.jpg --at 0 --cols 1
import * as W from './world.js'; const { V, rig, PI } = W;
export default { duration: 4, mood: 'day', setup(ctx) { const S = W.createLake(ctx, { lanterns: 200 }), O = W.ohmActor(ctx, S), K = W.keeper(ctx.scene, { k: 20, color: 0xffe2c0 }), H = W.LW.handLantern(ctx.scene, { scale: 0.62, light: 20, reach: 40 }); return { S, O, K, H }; },
  update(_, { camera, actions: A }, { S, O, K, H }) { const g = 41.6; S.L.set('fest', 'eerie', 0.5); S.L.focus(0, 36, 40); S.sky.set(g, camera, { dark: 0.55, stars: 0.9 }); S.vil.light(g, () => 1); S.pr.light(g, 0.6); S.lan.set(g, { on: 0.8, k: 0.7 });
    S.M.set(g, { size: 3.55, eye: 1, body: 1, look: [-0.06, -0.30], pupil: 0.62, jaw: 0.5, rage: 0.25, bright: 0.92, halo: 0.6 });
    O.place(g, 1.05, 37.6, PI + 0.06, { ...A.POSES.shocked, head: [0.02, 0.06, 0.05], shoulderR: [-0.25, 0, -0.55], elbowR: [-0.5, 0, 0], shoulderL: [-0.25, 0, 0.55], elbowL: [-0.5, 0, 0] }, 'surprised', { blink: false }); H.set(V(0, -50, 0), 0, g, { visible: false });
    S.water.set(g, camera, { amp: 0.8 }); rig(camera, [[0, { p: [1.0, 6.45, 27.2], l: [1.8, 8.6, 38], f: 50 }], [9, { p: [1.0, 6.45, 27.2], l: [1.8, 8.6, 38], f: 50 }]], 0, { life: 0 }); K.set(O.headAt(), camera, 0.8); } };
