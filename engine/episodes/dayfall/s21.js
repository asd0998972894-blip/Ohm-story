// s21 The old man tells the truth: "เมืองนี้ติดอยู่ในวันเดิมมานานกว่า 30 ปี"
import * as H from './hotel.js';
import * as C from './common.js';
import { talkSet } from './hotel_talk.js';
import { dur } from './timeline.js';
const D = dur('s21');
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await talkSet(ctx); C.shadowFocus(ctx.lights, -20, -30, h.town.L); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    h.old.setPose(A.addPose(A.poseAt([[0, 'stand'], [1.0, 'thinking'], [3.0, 'thinking'], [3.8, { shoulderR: [-1.3, 0.4, -0.2], elbowR: [-0.3, 0, 0], head: [-0.1, 0.4, 0] }]], t), A.idle(t)));
    h.old.setExpression(t < 2 ? 'sad' : 'serious', A.isBlinking(t, 2));
    h.ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(t))); h.ohm.setExpression('serious', A.isBlinking(t));
    C.camTrack(camera, A, [[0, H.W(12.3, 7.2, -0.6), H.W(-1.5, 5.2, -3.5), 34], [D, H.W(11.6, 7.0, -0.9), H.W(-1.5, 5.1, -3.5), 30]], t, 0.5);
  },
};
