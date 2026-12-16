// s13 Silence: everyone freezes mid-motion, then every head turns to Ohm at once. Light goes cold.
import * as C from './common.js';
import * as R from './restaurant.js';
import * as T from '../../lib/town.js';
import { dur, span } from './timeline.js';
const D = dur('s13'), T0 = span('s13')[0] - span('s11')[0];
export default {
  duration: D, mood: 'interior', bloom: 0.5,
  async setup(ctx) { const set = await R.buildRestaurant(ctx); set.waiter.root.position.set(R.WAITER_SPOT[0], 0, R.WAITER_SPOT[1] + 0.6); set.waiter.root.rotation.y = R.WAITER_FACE - Math.PI; return { set }; },
  update(t, ctx, { set }) {
    const { camera, actions: A } = ctx, FREEZE = 0.25, tt = Math.min(t, FREEZE) + T0;
    const turnK = A.progress(t, 1.3, 2.4, A.ease.inOut);
    R.animateDiners(A, set.diners, tt, { frozen: A.progress(t, FREEZE, FREEZE + 0.1), turnTo: [7.6, 4], turnK });
    set.clocks.forEach((c, i) => { c.setTime(T.tickTime(t + T0, 19.7 + i * 0.001)); c.setPendulum(R.pendulum(t + T0 + i * 0.3)); });
    R.coldShift(ctx, set, A.progress(t, 0.3, 2.6));
    set.waiter.setPose(A.addPose(A.POSES.stand, A.walk(FREEZE + 0.3, { speed: 1.2, amount: 0.6 })));
    set.waiter.setExpression('blank', false);
    const look = Math.sin(A.progress(t, 2.0, 4.4) * Math.PI * 2) * 0.5;
    set.ohm.setPose(A.addPose(C.SIT, { head: [-0.05, look, 0], torso: [-0.05, look * 0.3, 0], shoulderL: [-0.9, 0, 0.1], shoulderR: [-0.9, 0, -0.1] }));
    set.ohm.setExpression(t < 1.0 ? 'neutral' : t < 2.4 ? 'surprised' : 'scared', A.isBlinking(t));
    C.camTrack(camera, A, [[0, [-13, 8.5, 17], [6, 4.8, 4], 44], [D, [-3, 6.6, 10.5], [7.6, 4.9, 4], 38]], t, 0.4);
  },
};
