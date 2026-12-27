// Cover plate: the lie came true. A dog as big as a house has Mek in its mouth, the sky cracks, and Ohm cannot believe it.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-27_lie_comes_true/thumbnail/plate.jpg --at 0 --cols 1
import * as W from './world.js'; const { rig, LS } = W;
export default { duration: 4, mood: 'day', setup(ctx) { const S = W.createTown(ctx, { people: 0, cars: [] }), O = W.ohmActor(ctx, null), K = W.keeper(ctx.scene, { k: 22, color: 0xfff0dc }), D = LS.giantDog(ctx.scene), M = W.boy(ctx.scene); return { S, O, K, D, M }; },
  update(_, { camera, actions: A }, { S, O, K, D, M }) { const t = 1; S.L.focus(0, -6, 46); S.update(t, { k: 0.25, sky: { grow: 0.5 } }); S.folk(t, () => null);
    D.set(t, { x: 2.2, z: -30, ry: -0.06, phase: 0.2, amp: 0.4, run: 0, jaw: 0.30, tongue: 0.5, head: [0.20, -0.04, 0.05], ear: 0.3 }); LS.hangFrom(M, D, t, { swing: 0.6, dy: -3.4, dz: 9.4 }); M.setPose(W.PANIC(t)); M.setExpression('wow');
    O.place(t, -0.9, 6, 0.10, { ...A.POSES.shocked, head: [-0.02, 0.05, 0.05] }, 'surprised', { blink: false });
    rig(camera, [[0, { p: [-1.7, 3.0, 15.4], l: [-0.1, 10.6, -8], f: 60 }], [9, { p: [-1.7, 3.0, 15.4], l: [-0.1, 10.6, -8], f: 60 }]], 0, { life: 0 }); K.set(O.headAt(), camera, 0.35); } };
