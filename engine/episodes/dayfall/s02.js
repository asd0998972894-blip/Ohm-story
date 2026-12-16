// s02 Aerial over the rooftops at sunset, drifting down toward the street.
import * as C from './common.js';
import * as T from '../../lib/town.js';
import { dur } from './timeline.js';
export default {
  duration: dur('s02'), mood: 'sunset', bloom: 0.45,
  async setup(ctx) { const town = await C.buildTown(ctx, { tod: 'sunset' }); C.shadowFocus(ctx.lights, 0, -30, town.L); return { town }; },
  update(t, { camera, actions: A }, { town }) {
    town.tower.setTime(6.8 + t / 3600);
    C.camTrack(camera, A, [[0, [46, 78, 70], [0, 30, -90], 40], [dur('s02'), [22, 44, 44], [0, 24, -80], 40]], t, 0.3);
  },
};
