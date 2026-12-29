// Scene 1: the city whose fire never went out, and the man who came to put it out. He has Ohm's face.
import * as W from './world.js'; import { K1 as K } from './times.js'; const { V, rig, ramp, E, WY } = W, shot = W.cut(K.a, K.b, K.c, K.d, K.e), RZ = W.EDGE - 1, RY = W.ridgeY(0, RZ);
const face = (x, y, z, s, k) => ({ p: [x + 0.5 * k, y + 0.1, z + s * (6.2 - 0.9 * k)], l: [x, y - 0.12, z], f: 31 });
export default { duration: K.len, mood: 'night', setup(ctx) { const S = W.createOutside(ctx), O = W.ohmActor(ctx, S), D = W.silver(ctx), L = W.keeper(ctx.scene, { color: 0xffd8b8, k: 20 }); return { S, O, D, L }; },
  update(t, { camera, actions: A }, { S, O, D, L }) { const i = shot(t), en = i === 2 || i === 3 || i === 5; S.update(t, { look: [en ? 'enemy' : 'siege'], back: en, army: { step: 0.3 }, light: i === 0 ? { exp: 1.08 } : {} }); S.guards(t, (j) => { const [x, z] = W.SPOTS[j]; return { x, z, ry: 0.2 * Math.sin(j * 3), pose: A.addPose(W.SPEAR, A.idle(t + j)) }; });
    O.place(t, 0, 2.0, 0, A.addPose({ ...A.POSES.shocked, shoulderL: [-0.2, 0, 0.2], shoulderR: [-0.2, 0, -0.2], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.06, 0, 0] }, A.idle(t, 1.3)), 'surprised', { blink: false }); S.shade(0, 0, 2.0);
    D.hood = 1 - ramp(t, K.hood, K.hood + 0.42); D.place(t, 0, RZ, W.PI, A.addPose({ ...A.POSES.relaxed, head: [0.16 - 0.2 * ramp(t, K.hood, K.hood + 0.5), 0, 0] }, A.idle(t, 1.1)), t > K.d ? 'happy' : 'serious', { y: RY, wind: 0.55, blink: false });
    if (i === 0) { S.L.focus(0, -90, 150); rig(camera, [[0, { p: [-44, 74, 60], l: [6, 40, -140], f: 50 }], [K.a, { p: [-20, 60, 26], l: [8, 48, -190], f: 50 }]], t, { ease: E.out }); }
    if (i === 1) { S.L.focus(0, -120, 120); rig(camera, [[K.a, { p: [20, 78, -66], l: [4, 72, -215], f: 46 }], [K.b, { p: [8, 84, -92], l: [0, 74, -215], f: 46 }]], t, { ease: E.lin }); }
    if (i === 2) { S.L.focus(0, 116, 44, { y: 24, dir: [-20, 30, -34] }); rig(camera, [[K.b, { p: [-9, RY + 9.5, RZ - 25], l: [1, RY + 5.0, RZ + 16], f: 50 }], [K.c, { p: [-2.5, RY + 4.6, RZ - 12.5], l: [0, RY + 4.9, RZ + 8], f: 50 }]], t, { ease: E.out }); L.set(D.headAt(), camera, 0.8); }
    if (i === 3 || i === 5) { S.L.focus(0, RZ, 24, { y: 24, dir: [-20, 30, -34] }); const h = D.headAt(0.7); rig(camera, [[i === 3 ? K.c : K.e, face(0, h.y, h.z, -1, i === 3 ? 0 : 0.5)], [i === 3 ? K.d : K.len, face(0, h.y, h.z, -1, 1.2)]], t); L.set(h, camera, i === 3 ? 0.35 + 0.9 * ramp(t, K.hood, K.hood + 0.4) : 1.2); S.post.dof(6, 0.9); }
    if (i === 4) { S.L.focus(0, 2, 24, { y: WY }); const h = O.headAt(0.7); rig(camera, [[K.d, face(0, h.y, h.z, 1, 0.2)], [K.e, face(0, h.y, h.z, 1, 1.2)]], t); L.set(h, camera, 0.7); S.post.dof(6, 0.9); }
    if (i < 3) S.post.dof(60, 0); } };
void V;
