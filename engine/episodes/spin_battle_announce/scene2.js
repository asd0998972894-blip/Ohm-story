// Scene 2: thanks to everyone, the "closed for now" sign drops, Ohm repairs the wheel.
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V2 } from '../../lib/gacha.js';
import * as F from '../../lib/forms.js';
import { softBurst, base, big, pop, shake, waving, viewers, hangingSign, ARENA_TOP } from './common.js';
import { SCENES, B } from './vo_cues.js';
// crowd: [x0, z0, x1, z1] walk from-to during the scene (equal = stands and waves); different lanes so nobody walks through another
const CROWD = [[-4.4, -4.2, -4.4, -4.2], [5.0, -5.4, 5.0, -5.4], [-8.5, -8.2, -5.0, -8.6], [9, -9.2, 4.2, -9.6], [-1.6, -7.2, -1.6, -7.2], [-7.5, -12, -2.0, -11.6], [2.0, -12.4, 7.0, -12.8], [1.4, -8.0, 1.4, -8.0]];
export default {
  duration: SCENES[2] - SCENES[1], mood: 'sunset', bloom: 0.3,
  setup(ctx) {
    const S = base(ctx, 1), { scene, createOhm } = ctx;
    const wheel = createWheel({ radius: 2.4, standHeight: 3.9, weighted: true, faces: WHEELS_V2 }); wheel.root.position.set(1.2, ARENA_TOP, -1.6); scene.add(wheel.root);
    const ohm = createOhm(); scene.add(ohm.root);
    const sign = hangingSign(['ปิดรับสมัคร', 'ชั่วคราว']); scene.add(sign);
    return { ...S, wheel, ohm, sign, crowd: viewers(scene, CROWD.length), hammer: F.hammerKit(ohm, 'R'), burst: softBurst(scene, { seed: 9, count: 70 }),
      thanks: big(S.hud, 'ขอบคุณทุกคน!', { size: 130 }, { y: 1620 }) };
  },
  update(tt, { camera, actions: A, lib, THREE }, S) {
    const t = tt + S.T0; S.arena.update(t);
    const HIT = [B.fix + 0.35, B.fix + 0.85, B.fix + 1.35], last = HIT.filter((h) => h <= t).pop();
    const wob = last ? Math.sin((t - last) * 38) * 0.12 * Math.exp(-(t - last) * 7) : 0;
    S.wheel.update(t, { angle: -t * 0.7 + (last ? HIT.indexOf(last) * -0.5 : 0) + wob, speed: 0.7, face: 0 }); S.wheel.root.rotation.z = wob * 0.25;
    CROWD.forEach(([x0, z0, x1, z1], i) => {
      const v = S.crowd[i], d = Math.hypot(x1 - x0, z1 - z0), a = SCENES[1] - 0.3 + i * 0.12, b = a + d / (1.5 + (i % 3) * 0.4), k = d ? A.clamp01((t - a) / (b - a)) : 1, go = d > 0 && k < 1;
      v.root.position.set(A.lerp(x0, x1, k), z0 ** 2 + x0 ** 2 < 190 ? ARENA_TOP : 0.16, A.lerp(z0, z1, k));
      const face = Math.atan2(camera.position.x * 0.3 - v.root.position.x, 9 - v.root.position.z) * 0.6, dir = Math.atan2(x1 - x0, z1 - z0);
      const tr = d ? A.progress(t, b, b + 0.4) : 1; v.root.rotation.y = d ? A.lerp(dir, face, tr) : face;
      const w = i % 3 === 1 && t > B.signLand ? A.POSES.shocked : t > B.signLand + 0.2 ? A.POSES.relaxed : waving(t, i * 1.7);
      v.setPose(go ? A.walk(t, { speed: 1.0 + (i % 3) * 0.12 }) : A.addPose(w, A.idle(t + i, 1.5))); v.setExpression(t < B.signDrop + 0.3 ? 'happy' : t < B.fix + 0.4 ? 'surprised' : 'happy', A.isBlinking(t, i));
    });
    // Ohm: waves in the middle, then steps to the wheel and hammers it
    const mv = A.progress(t, 6.95, 7.55); S.ohm.root.position.set(A.lerp(-0.9, -2.6, mv), ARENA_TOP, A.lerp(2.6, -0.7, mv)); S.ohm.root.rotation.y = A.lerp(0, 1.55, mv);
    S.hammer.set(A.progress(t, 6.9, 7.3));
    let pose;
    if (t < 6.1) pose = waving(t); else if (t < 6.95) pose = A.poseAt([[6.1, waving(6.1)], [6.35, 'lookUp']], t); else if (mv < 1) pose = A.walk(t, { speed: 1.6 });
    else { const up = { shoulderR: [-2.25, 0, -0.1], elbowR: [-0.5, 0, 0], torso: [-0.1, 0, 0] }, dn = { shoulderR: [-1.3, 0, 0.05], elbowR: [-0.05, 0, 0], torso: [0.25, 0, 0] }; const tr = [[7.55, up]]; HIT.forEach((h) => tr.push([h - 0.12, up], [h, dn], [h + 0.1, dn], [h + 0.3, up])); pose = A.poseAt(tr, t); }
    S.ohm.setPose(A.addPose(pose, A.idle(t))); S.ohm.setExpression(t < 6.1 ? 'happy' : t < 7 ? 'neutral' : 'determined', A.isBlinking(t, 2));
    // sign: falls, bounces on its chains
    const f = A.clamp01((t - B.signDrop) / (B.signLand - B.signDrop)), q = Math.max(0, t - B.signLand);
    S.sign.position.set(0.4, 9.7 + (1 - f * f) * 14 - (f >= 1 ? Math.sin(q * 14) * 0.6 * Math.exp(-q * 4) : 0), -0.8); S.sign.rotation.z = f >= 1 ? Math.sin(q * 6) * 0.07 * Math.exp(-q * 1.2) : 0.05;
    S.burst.update(t, last || (t > B.signLand && t < 7.4 ? B.signLand : null), last ? new THREE.Vector3(-0.3, 1.4, -0.6) : new THREE.Vector3(0.6, 6, 0), 0xffc83a, last ? 0.45 : 0.8);
    lib.cameraAt(camera, [[3.3, { pos: [-2.2, 7.5, 20], look: [-0.2, 4.8, 0], fov: 42 }], [5.9, { pos: [1.2, 8.8, 22], look: [0, 5, 0], fov: 42 }, A.ease.linear], [6.5, { pos: [0.6, 6.4, 22.5], look: [0, 6.6, 0], fov: 42 }], [7.4, { pos: [-0.4, 5.4, 21], look: [0, 6, -1], fov: 42 }], [9.2, { pos: [-1.6, 4.8, 19], look: [0, 6, -1], fov: 42 }]], t);
    shake(camera, t, B.signLand, 0.3); HIT.forEach((h) => shake(camera, t, h, 0.1, 0.25));
    pop(S.thanks, t, 4.7, 5.95, -0.03); S.subs(t);
  },
};
