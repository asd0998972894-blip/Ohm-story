// THE TOUCH: Ohm's hand meets the crystal, a burst of white light fills the temple; he clutches his head as a voice speaks.
import * as W from '../../lib/world.js';
import { templeSet } from './shot19.js';
import { dur, setCam, L3 } from './common.js';
const HEAD = { shoulderL: [-2.7, 0, 0.75], shoulderR: [-2.7, 0, -0.75], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0], head: [0.15, 0, 0], torso: [0.1, 0, 0] };
export default {
  duration: dur(20), mood: 'mystery', bloom: 0.4,
  setup({ scene, camera, createOhm, lib, lights }) {
    const set = templeSet(scene, lib, lights);
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.9); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const beams = W.lightBeams(set.cr.group, { n: 14, len: 22 });
    const ov = W.screenOverlay(scene, camera);
    return { ...set, ohm, beams, ov };
  },
  update(t, { camera, actions: A, lights }, { T, cr, dust, ohm, beams, ov }) {
    const reach = A.progress(t, 0, 0.9, A.ease.inOut);
    const touch = 0.95, burst = A.progress(t, touch, touch + 0.5, A.ease.out), settle = A.progress(t, 3.0, 4.5);
    const hold = A.progress(t, 3.9, 4.6, A.ease.inOut);
    let pose = A.blendPose(A.POSES.alert, { ...A.POSES.pointFwd, shoulderR: [-1.25, 0, -0.02], torso: [0.08, 0, 0], head: [-0.05, 0.05, 0] }, reach);
    pose = A.blendPose(pose, { ...A.POSES.shocked, shoulderR: [-1.4, 0, -0.3] }, burst * (1 - hold));
    pose = A.blendPose(pose, HEAD, hold);
    pose = A.addPose(pose, A.idle(t));
    if (t > 4.6) pose = A.addPose(pose, { head: [Math.sin(t * 3) * 0.05, Math.sin(t * 2.1) * 0.12, 0] });
    ohm.setPose(pose);
    ohm.setExpression(t < touch ? 'determined' : t < 3.9 ? 'surprised' : 'scared', t > 4.6 && t < 4.75);
    const power = 0.3 + burst * 1.8 * (1 - settle * 0.7);
    cr.update(t, power); beams.update(t, burst * (1 - settle * 0.4)); dust.update(t, { drift: 0.3 + burst });
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 1 + burst * 2.5 * (1 - settle * 0.6); });
    lights.hemi.intensity = 0.55 + burst * 0.6 * (1 - settle * 0.7);
    ov.set(0xffffff, Math.max(0, burst - A.progress(t, touch + 0.3, touch + 1.4)) * 0.9);
    // camera: 3 set-ups inside one shot — hand close-up, wide flash, slow push on Ohm's face
    let pos, look, fov;
    if (t < 2.4) { const k = A.progress(t, 0, 2.4); pos = L3(A, [4.2, 6.0, -1.6], [4.6, 6.2, -2.4], k); look = L3(A, [0.2, 5.0, -4.0], [0.1, 5.1, -4.3], k); fov = 34; }
    else if (t < 3.9) { const k = A.progress(t, 2.4, 3.9); pos = L3(A, [-7, 9, 8], [-6, 8.5, 6.5], k); look = [0, 4.5, -3]; fov = 46; }
    else { const k = A.progress(t, 3.9, dur(20), A.ease.inOut); pos = L3(A, [4.2, 5.6, -7.6], [3.0, 5.4, -6.2], k); look = L3(A, [0, 5.0, -2], [0, 5.1, -2], k); fov = A.lerp(36, 30, k); }
    setCam(camera, pos, look, fov, t, W.shake(t, burst * 0.08 * (1 - settle)));
  },
};
