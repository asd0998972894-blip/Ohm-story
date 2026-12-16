// s14 The waiter slowly turns back... leans in and whispers: "คุณไม่ควรพูดคำนั้น..."
import * as C from './common.js';
import * as R from './restaurant.js';
import * as T from '../../lib/town.js';
import { dur, at, span } from './timeline.js';
const D = dur('s14'), WHISPER = at('s14', 84.3), T0 = span('s14')[0] - span('s11')[0];
export default {
  duration: D, mood: 'interior', bloom: 0.45,
  async setup(ctx) {
    const set = await R.buildRestaurant(ctx); set.waiter.root.position.set(R.WAITER_SPOT[0], 0, R.WAITER_SPOT[1] + 0.6);
    const cold = C.faceLight(ctx.scene, { color: 0xa8b8ff, intensity: 14, distance: 12 }); cold.position.set(6, 7.5, 5);
    return { set };
  },
  update(t, ctx, { set }) {
    const { camera, actions: A } = ctx;
    R.animateDiners(A, set.diners, T0, { frozen: 1, turnTo: [7.6, 4], turnK: 1 });
    set.clocks.forEach((c, i) => { c.setTime(T.tickTime(t + T0, 19.7 + i * 0.001)); c.setPendulum(R.pendulum(t + T0 + i * 0.3)); });
    R.coldShift(ctx, set, 1);
    const headTurn = A.progress(t, 0.4, 2.6, A.ease.inOut), bodyTurn = A.progress(t, 2.0, 3.8, A.ease.inOut);
    set.waiter.root.rotation.y = R.WAITER_FACE - Math.PI + Math.PI * bodyTurn;
    const lean = A.progress(t, WHISPER - 0.8, WHISPER + 0.3);
    let pose = A.addPose(A.POSES.stand, { head: [0, Math.PI * 0.55 * headTurn * (1 - bodyTurn), 0] });
    pose = A.blendPose(pose, C.LEAN_WHISPER, lean);
    set.waiter.setPose(pose);
    set.waiter.setExpression(t > WHISPER - 0.3 ? 'whisper' : 'blank', false);
    
    set.ohm.setPose(A.addPose(C.SIT, { head: [-0.15, 0.75, 0], torso: [0, 0.2, 0] })); set.ohm.setExpression('scared', A.isBlinking(t));
    // Ohm's point of view on the waiter, pushing in as he leans close
    const wh = set.waiter.root.position;
    C.camTrack(camera, A, [[0, [7.2, 7.0, 1.5], [wh.x, 5.4, wh.z], 30], [WHISPER - 0.6, [7.1, 6.9, 1.8], [wh.x, 5.4, wh.z], 27], [D, [6.9, 6.8, 2.3], [wh.x, 5.3, wh.z], 23]], t, 0.4);
    camera.lookAt(wh.x + lean * 0.4, 5.4 - lean * 0.5, wh.z - lean * 0.3);
  },
};
