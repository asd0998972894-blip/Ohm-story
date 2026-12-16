// s27 Dawn: the tower clock jerks back to life and starts moving again.
import * as C from './common.js';
import * as T from '../../lib/town.js';
import { dur, at } from './timeline.js';
const D = dur('s27'), GO = at('s27', 146.6);
export default {
  duration: D, mood: 'sunset', bloom: 0.55,
  async setup(ctx) { const town = await C.buildTown(ctx, { tod: 'dawn', board: false, gate: false }); C.shadowFocus(ctx.lights, 0, -130, town.L); return { town, sky: C.findSky(ctx.scene) }; },
  update(t, ctx, { town, sky }) {
    const { camera, actions: A } = ctx;
    C.blendTOD(ctx, sky, 'frozen', 'dawn', A.progress(t, 0, GO + 0.8));
    town.tower.setTime(t < GO ? 6 + 47 / 60 : T.tickTime(t - GO, 6 + 47 / 60));
    town.tower.clocks[0].setGlow(0.15);
    const cz = C.TOWER_Z + 7.4;
    C.camTrack(camera, A, [[0, [3, 38, cz + 26], [0, 50, cz], 40], [D, [1.5, 50, cz + 19], [0, 52.5, cz], 40]], t, 0.3);
  },
};
