// s16 Ohm runs back to the hotel through the night street.
import * as C from './common.js';
import { dur } from './timeline.js';
const D = dur('s16');
export default {
  duration: D, mood: 'mystery', bloom: 0.55,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'night', lampLights: [-52, -35, -69, -86] });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root);
    const fill = C.faceLight(ctx.scene, { color: 0xffc080, intensity: 16 });
    C.shadowFocus(ctx.lights, 0, -60, town.L);
    return { town, ohm, fill };
  },
  update(t, { camera, actions: A }, { town, ohm, fill }) {
    town.tower.setTime(19.8);
    const z = -78 + t * 6.5; ohm.root.position.set(-1, 0, z);
    ohm.setPose(A.walk(t, { speed: 1.7, run: true })); ohm.setExpression('scared', A.isBlinking(t));
    fill.position.set(2, 7, z + 4);
    C.camTrack(camera, A, [[0, [2.2, 3.0, z + 9.5], [-1, 4.8, z], 44], [D, [1.6, 3.4, z + 8.2], [-1, 4.8, z], 40]], t, 1.6);
    camera.position.z = z + 9.5 - A.progress(t, 0, D) * 1.3; camera.lookAt(-1, 4.8, z);
  },
};
