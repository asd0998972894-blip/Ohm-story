// s15 Every clock in the room stops at the same moment (pendulums freeze mid-swing).
import * as C from './common.js';
import * as R from './restaurant.js';
import * as T from '../../lib/town.js';
import { dur, at, span } from './timeline.js';
const D = dur('s15'), STOP = at('s15', 90.2), T0 = span('s15')[0] - span('s11')[0];
export default {
  duration: D, mood: 'interior', bloom: 0.45,
  async setup(ctx) { const set = await R.buildRestaurant(ctx); const f = C.faceLight(ctx.scene, { color: 0xc0c8ff, intensity: 10, distance: 16 }); f.position.set(4, 12, -9); return { set }; },
  update(t, ctx, { set }) {
    const { camera, actions: A } = ctx;
    R.animateDiners(A, set.diners, T0, { frozen: 1, turnTo: [7.6, 4], turnK: 1 });
    R.coldShift(ctx, set, 1);
    set.clocks.forEach((c, i) => { c.setTime(T.tickTime(t + T0, 19.7 + i * 0.001, STOP + T0)); c.setPendulum(R.pendulum(t + T0 + i * 0.3, STOP + T0 + i * 0.3)); });
    set.ohm.setPose(C.SIT); set.waiter.setPose(C.LEAN_WHISPER);
    C.camTrack(camera, A, [[0, [-3.5, 10.5, -10], [-2, 10.5, -16.6], 36], [2.4, [3.5, 11.2, -9.5], [6, 11, -16.6], 36], [D, [5.2, 11.2, -11.6], [6, 11, -16.6], 32]], t, 0.25);
  },
};
