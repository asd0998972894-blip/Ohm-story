// s22 Time loop: the same day spins past the clock tower again and again... then everything stops.
import * as C from './common.js';
import { dur, at } from './timeline.js';
const D = dur('s22'), STOP = at('s22', 124.3);
const CYCLE = ['dawn', 'morning', 'sunset', 'night'];
export default {
  duration: D, mood: 'sunset', bloom: 0.5,
  async setup(ctx) { const town = await C.buildTown(ctx, { tod: 'morning', board: false, gate: false }); C.shadowFocus(ctx.lights, 0, -130, town.L); return { town, sky: C.findSky(ctx.scene) }; },
  update(t, ctx, { town, sky }) {
    const { camera, actions: A } = ctx;
    // speed ramps up, then freezes at STOP on a grey "frozen" night
    const tt = Math.min(t, STOP), phase = tt * tt * 0.22 + tt * 0.25;
    const f = phase % 1 * CYCLE.length, i = Math.floor(f), k = f - i;
    C.blendTOD(ctx, sky, CYCLE[i], CYCLE[(i + 1) % CYCLE.length], k);
    if (t > STOP) C.blendTOD(ctx, sky, 'night', 'frozen', A.progress(t, STOP, STOP + 0.4));
    town.tower.setTime(6 + phase * 24);
    C.camTrack(camera, A, [[0, [5, 20, -84], [0, 50, -150], 46], [D, [3, 24, -96], [0, 52, -150], 42]], t, 0.2);
  },
};
