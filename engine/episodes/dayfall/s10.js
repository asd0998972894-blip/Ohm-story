// s10 Ohm shrugs the rules off, turns and walks away down the street as the lamps come on.
import * as C from './common.js';
import * as T from '../../lib/town.js';
import { dur } from './timeline.js';
const D = dur('s10');
export default {
  duration: D, mood: 'sunset', bloom: 0.5,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'dusk', lampLights: [16, -1, 33, 50] });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.position.set(0.6, 0, -8); ohm.root.rotation.y = Math.PI;
    C.shadowFocus(ctx.lights, 0, 10, town.L);
    const fill = C.faceLight(ctx.scene, { intensity: 20 }); fill.position.set(-1.5, 7.5, -13.5);
    return { town, ohm, sky: C.findSky(ctx.scene), lights: town.lamps.filter(Boolean).map((l) => [l, l.intensity]) };
  },
  update(t, ctx, { town, ohm, sky, lights }) {
    const { camera, actions: A } = ctx;
    town.tower.setTime(7.1 + t / 3600);
    C.blendTOD(ctx, sky, 'dusk', 'night', 0.4 + A.progress(t, 0, D) * 0.6);
    const on = A.progress(t, 3.2, 4.2, A.ease.out) * (0.85 + 0.15 * Math.sin(t * 40) * (t < 4.2 ? 1 : 0));
    T.MATS.lampGlow().emissiveIntensity = 0.2 + 3 * on; lights.forEach(([l, i]) => { l.intensity = i * on; });
    // shrug, turn, walk away toward +z
    const turnK = A.progress(t, 2.4, 3.3), walkK = A.progress(t, 3.0, 3.5);
    ohm.root.rotation.y = Math.PI - Math.PI * turnK;
    const wz = Math.max(0, t - 3.2) * 2.8; ohm.root.position.z = -8 + wz;
    let pose = A.poseAt([[0, 'relaxed'], [0.5, C.SHRUG], [1.6, C.SHRUG], [2.2, 'relaxed']], t);
    pose = A.blendPose(A.addPose(pose, A.idle(t)), A.walk(t, { speed: 1.0 }), walkK);
    ohm.setPose(pose); ohm.setExpression(t < 2.2 ? 'neutral' : 'serious', A.isBlinking(t));
    C.camTrack(camera, A, [[0, [-2.5, 5.2, -15.5], [0.4, 5.2, -8], 36], [2.6, [-2.2, 5.6, -16.5], [0.5, 5, -6], 38], [D, [-1, 7, -20], [0.6, 4, 12], 40]], t, 0.6);
  },
};
