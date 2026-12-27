// Cover plate: the substitute, and what he has been hiding. Night over the stadium, the owl opens its wings behind him.
// node render_ep.mjs thumb.js ../../../episodes/2026-12-27_giant_football/thumbnail/plate.jpg --at 0 --cols 1
import * as W from './world.js'; const { V, PI, rig } = W;
export default { duration: 4, mood: 'day', bloom: 0.2,
  setup(ctx) { const sc = ctx.scene, M = W.createMatch(ctx, { dur: 4, ballAt: () => [0, -74], kdir: [-46, 60, -60], sky: { cover: 0.5 } }), owl = W.FB.nightOwl(sc), dust = W.starDust(sc, { count: 300, box: [120, 60, 60], size: 0.5 }), light = W.keeper(sc, { k: 60, color: 0xffb878 }); return { M, owl, dust, light }; },
  update(_, { camera }, { M, owl, dust, light }) { const t = 1; M.update(t, { look: 'night', sky: { dark: 0.96, sun: 0 }, night: 1, crowd: { cheer: 0.3, speed: 3, arms: 0.3 }, score: [3, 2, '', 0], L: { exp: 0.9 } });
    M.teams(t, () => ({ hide: true })); M.star(60, 0, 0, W.POSES.relaxed, 'neutral'); M.keep(60, 60, 0, W.POSES.relaxed, 'neutral'); M.G.root.visible = false; M.gkOwn = true; M.refAt = [60, 40, 0, W.POSES.relaxed, 'neutral'];
    M.ohm(t, 0, -66, PI, { torso: [0.02, 0, 0], head: [0.03, 0, 0], shoulderL: [-0.12, 0, 0.42], shoulderR: [-0.12, 0, -0.42], elbowL: [-0.75, 0, 0], elbowR: [-0.75, 0, 0], hipL: [0, 0, 0.14], hipR: [-0.75, 0, -0.06], kneeR: [1.0, 0, 0], kneeL: [0, 0, 0] }, 'determined', { blink: false }); M.B.set(t, () => V(-0.95, 0.8, -68.6), { scale: 1.12, trail: 0 });
    owl.set(t, { x: 0, y: -15.6, z: -46, ry: PI, s: 0.86, spread: 1, flap: 0.62, wrap: 0.25, look: [0.18, 0, 0.05], eyes: 1, glow: 1.1, light: 10 }); dust.set(t, 0.8, 0, 0, -50); light.set(V(0, 4, -66), camera, 0.15);
    rig(camera, [[0, { p: [0.8, 4.0, -77.6], l: [0, 6.2, -64], f: 50 }], [9, { p: [0.8, 4.0, -77.6], l: [0, 6.2, -64], f: 50 }]], 0, { life: 0 }); M.L.focus(0, -64, 24); } };
