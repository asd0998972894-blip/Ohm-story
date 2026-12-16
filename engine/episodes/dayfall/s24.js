// s24 Ohm asks how to set the town free. The old man lowers his eyes.
import * as H from './hotel.js';
import * as C from './common.js';
import { talkSet, OLD_FACE } from './hotel_talk.js';
import { dur, at } from './timeline.js';
const D = dur('s24'), ANSWER = at('s24', 136.4);
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await talkSet(ctx); C.shadowFocus(ctx.lights, -20, -30, h.town.L); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    const ask = A.progress(t, 0.3, 1.0) * (1 - A.progress(t, 4.8, 5.6));
    h.ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t)), { shoulderR: [-0.9 * ask, 0, -0.4 * ask], elbowR: [-0.8 * ask, 0, 0], torso: [0.08 * ask, 0, 0] }));
    h.ohm.setExpression(t < 5 ? 'determined' : 'serious', A.isBlinking(t));
    const down = A.progress(t, ANSWER - 1.2, ANSWER + 0.2);
    h.old.root.rotation.y = OLD_FACE - down * 0.5;
    h.old.setPose(A.addPose(A.addPose(A.POSES.stand, A.idle(t)), { head: [0.35 * down, 0, 0], torso: [0.08 * down, 0, 0] }));
    h.old.setExpression(t < 3 ? 'serious' : 'sad', A.isBlinking(t, 2));
    C.camTrack(camera, A, [[0, H.W(-4.6, 7.0, -2.4), H.W(9.5, 5.4, 0.5), 36], [D, H.W(-3.6, 6.8, -2.2), H.W(9.5, 5.4, 0.5), 32]], t, 0.5);
  },
};
