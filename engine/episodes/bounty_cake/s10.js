// Scene 10: ten seconds to midnight, an empty box, one strawberry, and a dark house. (The clock is s10a.js, the room is s10b.js, all on the same clock.)
import * as W from './world.js'; import { K10 as K } from './times.js';
const { V, rig, E, PI, addPose, clamp01, ramp, blendPose, steps, mix, reach } = { ...W, ...W.C }, shot = W.cut(2, K.dark - 0.06, K.push - 0.05);
export const BOX = { shoulderL: [-0.62, 0, 0.16], elbowL: [-1.05, 0, 0], openL: 1, shoulderR: [-0.7, 0, -0.10], elbowR: [-1.15, 0, 0], openR: 1 };
export default { duration: K.len, mood: 'night', setup(ctx) { const S = W.createHill(ctx, {}), O = W.ohmActor(ctx, S), k = W.keeper(ctx.scene, { k: 24 }), ck = W.cake(ctx.scene, { s: 0.8 }), b = W.berry(ctx.scene, 1.7); return { S, O, k, ck, b }; },
 update(t, { camera }, { S, O, k, ck, b }) { const i = shot(t), gy = (z) => S.groundAt(0, z) + 0.2; let z, ry = PI, p, ex = 'sad', x = 0;
  if (i === 0) { const d = 19 * t; z = 44 - d; p = { ...steps(d, { run: true }), ...W.LOW, shoulderR: [-0.9, 0, 0], elbowR: [-1.2, 0, 0] }; ex = 'determined'; }
  if (i === 1) { z = 9.5; ry = PI; const s = ramp(t, 3.7, 4.1); p = addPose({ ...W.POSES.relaxed, ...BOX, head: [0.24, mix(0.45, -0.38, s), 0] }, W.idle(t, 1.6)); ex = 'sad'; }
  if (i === 2) { const d = 3.6 * (t - 5.2); z = 13 - d; p = { ...steps(d, {}), ...BOX, head: [0.05, 0, 0] }; }
  if (i === 3) { z = 1.9; x = -0.7; const u = ramp(t, K.push, K.push + 0.35); p = blendPose(addPose({ ...W.POSES.relaxed, ...BOX }, W.idle(t, 1)), { ...W.POSES.relaxed, ...BOX, shoulderR: [-1.35, 0, 0.0], elbowR: [-0.45, 0, 0] }, u); ex = 'serious'; }
  O.place(t, x, z, ry, p, ex, { y: i === 3 ? 0.5 : gy(z) }); O.carry(ck); ck.state({ t, empty: true }); const h = O.handR(-1.22, 0.32); b.position.copy(h).add(V(0, i === 3 ? 0 : 0.26, 0)); b.rotation.set(0.1, t * 0.2, 0.1); b.visible = i !== 3; if (i === 3) { b.visible = true; b.position.copy(ck.root.position).add(V(0, 0.5, 0)); } if (i === 0) { b.visible = false; }
  S.L.focus(0, z, 30); S.update(t, { lights: 0, look2: 'dread', k: i === 0 ? 0.25 : i === 1 ? 0.35 : i === 2 ? 0.5 : 0.25 });
  if (i === 0) rig(camera, [[0, { p: [5.4, gy(z) + 5.4, z + 15], l: [0, 6.2, 2], f: 54 }], [1.22, { p: [3.2, gy(z) + 4.2, z + 11.5], l: [0, 6.4, 0], f: 52 }]], t, { ease: E.lin, shake: 0.06 });
  if (i === 1) { const y = gy(9.5); rig(camera, [[2.95, { p: [1.6, y + 5.6, 1.4], l: [0.4, y + 3.8, 9.5], f: 44 }], [5.19, { p: [-0.8, y + 5.4, 2.6], l: [-0.1, y + 3.9, 9.5], f: 38 }]], t); void y; }
  if (i === 2) rig(camera, [[5.19, { p: [4.2, 3.4, 33], l: [0, 7.4, 0], f: 48 }], [6.15, { p: [3.4, 3.4, 29.5], l: [0, 7.4, 0], f: 48 }]], t);
  if (i === 3) rig(camera, [[6.15, { p: [2.0, 6.2, 12.4], l: [0.2, 4.2, 0], f: 34 }], [7.0, { p: [1.6, 5.8, 10.6], l: [0.2, 4.2, 0], f: 34 }]], t);
  k.set(O.headAt(), camera, i === 1 ? 1.2 : 0.8); void clamp01; void reach; } };
