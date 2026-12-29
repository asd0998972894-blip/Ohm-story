// Cover plate: the cat-sized giant on Ohm's head, and what it really is, behind them.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-29_cat_size_giant/thumbnail/plate.jpg --at 0 --cols 1 --w 1080 --h 1920
import * as W from './world.js'; const { V, PI, G } = W;
export default { duration: 4, mood: 'day', bloom: 0.3,
  setup(ctx) { return { S: W.createBay(ctx, { sky: 'dark', mochi2: true, miin: false, town: false, boats: false, kdir: [70, 120, 110], seaOpt: { size: 1600, seg: 120 } }) }; },
  update(_, { camera }, { S }) { const t = 1, z = 150, Y = G(0, z); S.update(t, { look: 'dark', L: { exp: 1.1, sat: 1.15 } }); S.sea.set(t, 0, { amp: 1.6, z: -560 });
    S.ohm(t, 0, z, 0, W.addPose(W.POSES.relaxed, { head: [-0.04, 0, 0], shoulderL: [0, 0, 0.12], shoulderR: [0, 0, -0.12] }), 'scared', { blink: false }); S.onHead(t, { arms: 'up', open: 0.5, blink: 0, s: 1.0, ears: 0.6, eyeGlow: 0.8 });
    S.M2.U.darkC.value.setRGB(0.012, 0.045, 0.085); S.M2.set(t, { s: 150, x: -13, z: -200, y: -70, ry: 0, dark: 0.9, eyeGlow: 3.6, blink: 0, arms: 'out', look: [0, -0.7], head: [0.24, 0, 0], open: 0 });
    camera.position.set(0.6, Y + 3.6, z + 11.5); camera.lookAt(0, Y + 5.9, z); camera.fov = 52; camera.updateProjectionMatrix(); S.L.focus(0, z, 26, { y: Y + 4 }); S.light.set(V(0, Y + 5, z), camera, 0.6); S.dof(camera, V(0, Y + 5, z), 0); } };
