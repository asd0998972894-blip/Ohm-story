// s04 Inside the town Ohm notices the huge notice board: over-the-shoulder push-in.
import * as C from './common.js';
import { dur } from './timeline.js';
const STOPZ = -8;
export default {
  duration: dur('s04'), mood: 'sunset', bloom: 0.4,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'sunset', lampLights: [-18, 16] });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.rotation.y = Math.PI;
    const crowd = C.people(ctx.scene, [['townMan', -9, -40, 0.4, 1], ['townWoman', 9, -55, -0.3, 2], ['baker', -7, 2, 1.2, 3]]);
    C.shadowFocus(ctx.lights, 0, -10, town.L);
    return { town, ohm, crowd };
  },
  update(t, { camera, actions: A }, { town, ohm, crowd }) {
    town.tower.setTime(6.85 + t / 3600);
    const walking = 1 - A.progress(t, 3.6, 4.4);
    const z = 14 - Math.min(t, 4.0) * 5.5 + (t > 4 ? -A.progress(t, 4, 4.4) * 0.4 : 0);
    ohm.root.position.set(0.6, 0, Math.max(STOPZ, z));
    let pose = A.blendPose(A.POSES.relaxed, A.walk(t, { speed: 1.0 }), walking);
    pose = A.addPose(pose, A.idle(t, 1 - walking));
    pose = A.addPose(pose, { head: [-0.35 * A.progress(t, 4.2, 5.2), 0, 0] });
    ohm.setPose(pose); ohm.setExpression(t > 4.5 ? 'thinking' : 'serious', A.isBlinking(t));
    crowd.forEach((p, i) => { p.setPose(A.addPose(A.POSES.relaxed, A.idle(t + i * 2))); p.setExpression('neutral', A.isBlinking(t, i)); });
    const oz = ohm.root.position.z;
    C.camTrack(camera, A, [
      [0, [5, 6, oz + 13], [0, 9, -40], 40],
      [4.2, [3.5, 6.5, STOPZ + 9], [0, 11, C.BOARD_Z], 40],
      [dur('s04'), [2.2, 8.0, STOPZ + 4.5], [0, 12.5, C.BOARD_Z], 42],
    ], t, 0.8);
    if (t < 4.2) camera.position.z = oz + 13 - t * 0.3;
  },
};
