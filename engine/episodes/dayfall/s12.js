// s12 Ohm casually tells the waiter: "พรุ่งนี้ผมคงต้องเดินทางต่อ" (no lip-sync: three-quarter angle)
import * as C from './common.js';
import * as R from './restaurant.js';
import * as T from '../../lib/town.js';
import { dur, span } from './timeline.js';
const D = dur('s12'), T0 = span('s12')[0] - span('s11')[0];
export default {
  duration: D, mood: 'interior', bloom: 0.5,
  async setup(ctx) { const set = await R.buildRestaurant(ctx); set.waiter.root.position.set(R.WAITER_SPOT[0], 0, R.WAITER_SPOT[1]); return { set }; },
  update(t, ctx, { set }) {
    const { camera, actions: A } = ctx, tt = t + T0;
    R.animateDiners(A, set.diners, tt);
    set.clocks.forEach((c, i) => { c.setTime(T.tickTime(tt, 19.7 + i * 0.001)); c.setPendulum(R.pendulum(tt + i * 0.3)); });
    const gest = A.progress(t, 0.2, 0.8) * (1 - A.progress(t, 2.6, 3.3));
    set.ohm.setPose(A.addPose(C.SIT, { shoulderR: [-0.5 * gest, 0, -0.5 * gest], elbowR: [-0.6 * gest, 0, 0], head: [-0.12, 0.7, 0.05 * Math.sin(t * 3)], torso: [0, 0.15, 0] }));
    set.ohm.setExpression(t < 2.8 ? 'happy' : 'neutral', A.isBlinking(t));
    // the waiter nods, then turns to leave
    const turn = A.progress(t, 2.6, 3.6);
    set.waiter.root.rotation.y = R.WAITER_FACE + (R.WAITER_FACE - Math.PI - R.WAITER_FACE) * turn;
    set.waiter.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t)), { head: [Math.max(0, Math.sin(t * 4)) * 0.15 * (1 - turn), 0, 0] }));
    set.waiter.setExpression('happy', A.isBlinking(t, 3));
    C.camTrack(camera, A, [[0, [-0.5, 6.4, 1.2], [7.4, 4.9, 4.4], 40], [D, [0.6, 6.1, 1.8], [7.5, 5.0, 4.4], 36]], t, 0.6);
  },
};
