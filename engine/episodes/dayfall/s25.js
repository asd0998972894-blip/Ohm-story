// s25 Old man close-up: "ต้องมีใครสักคนยอมอยู่ที่นี่แทนทุกคน"
import * as H from './hotel.js';
import * as C from './common.js';
import { talkSet, OLD, OLD_FACE } from './hotel_talk.js';
import { dur } from './timeline.js';
const D = dur('s25');
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await talkSet(ctx); C.shadowFocus(ctx.lights, -20, -30, h.town.L);
    const f = C.faceLight(h.group, { color: 0xffb070, intensity: 10, distance: 9 }); f.position.set(OLD[0] + 3.0, 6.5, OLD[1] + 0.5); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    const up = A.progress(t, 0.2, 1.0) * (1 - A.progress(t, 3.0, 4.0));
    h.old.setPose(A.addPose(A.addPose(A.POSES.stand, A.idle(t, 0.6)), { head: [0.3 - up * 0.45, 0, 0] }));
    h.old.setExpression('sad', A.isBlinking(t + 1, 2));
    const dx = Math.sin(OLD_FACE), dz = Math.cos(OLD_FACE);
    C.camTrack(camera, A, [[0, H.W(OLD[0] + dx * 7.0, 5.6, OLD[1] + dz * 7.0 + 0.8), H.W(OLD[0], 4.9, OLD[1]), 36], [D, H.W(OLD[0] + dx * 6.0, 5.5, OLD[1] + dz * 6.0 + 0.6), H.W(OLD[0], 4.9, OLD[1]), 34]], t, 0.3);
  },
};
