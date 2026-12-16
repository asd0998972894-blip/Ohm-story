// s11 Night, the restaurant: warm light, diners, Ohm eating; the waiter comes over to his table.
import * as C from './common.js';
import * as R from './restaurant.js';
import * as T from '../../lib/town.js';
import { dur } from './timeline.js';
const D = dur('s11');
export default {
  duration: D, mood: 'interior', bloom: 0.5,
  async setup(ctx) { const set = await R.buildRestaurant(ctx); return { set }; },
  update(t, ctx, { set }) {
    const { camera, actions: A } = ctx;
    R.animateDiners(A, set.diners, t);
    set.clocks.forEach((c, i) => { c.setTime(T.tickTime(t, 19.7 + i * 0.001)); c.setPendulum(R.pendulum(t + i * 0.3)); });
    // Ohm eating
    const eat = Math.max(0, Math.sin(t * 1.8));
    set.ohm.setPose(A.addPose(C.SIT, { elbowR: [-0.5 - eat * 0.9, 0, 0], head: [0.15 + Math.sin(t * 0.9) * 0.05, A.progress(t, 5.6, 6.6) * 0.7, 0] }));
    set.ohm.setExpression(t > 6 ? 'happy' : 'neutral', A.isBlinking(t));
    // waiter walks over from the counter
    const k = A.progress(t, 1.5, 6.2, A.ease.inOut), sx = -6, sz = -12, [ex, ez] = R.WAITER_SPOT;
    const x = sx + (ex - sx) * k, z = sz + (ez - sz) * k; set.waiter.root.position.set(x, 0, z);
    set.waiter.root.rotation.y = k < 0.98 ? Math.atan2(ex - sx, ez - sz) : Math.atan2(ex - sx, ez - sz) + (R.WAITER_FACE - Math.atan2(ex - sx, ez - sz)) * A.progress(t, 6.2, 6.8);
    const walking = k > 0.01 && k < 0.99 ? 1 : 0;
    set.waiter.setPose(A.blendPose(A.addPose(A.POSES.relaxed, A.idle(t)), A.walk(t, { speed: 1.2 }), walking));
    set.waiter.setExpression('happy', A.isBlinking(t, 3));
    C.camTrack(camera, A, [[0, [-17, 11.5, 25], [2, 4, 0], 46], [D, [-9, 8.5, 20], [4, 4, 3], 42]], t, 0.6);
  },
};
