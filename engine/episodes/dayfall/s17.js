// s17 Hotel room: Ohm at the window, breathing hard; push in over his shoulder toward the street.
import * as C from './common.js';
import * as H from './hotel.js';
import { dur } from './timeline.js';
const D = dur('s17');
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await H.buildHotel(ctx, { oldMan: false }); C.shadowFocus(ctx.lights, -10, -45, h.town.L); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    h.town.tower.setTime(19.8);
    h.frozen.forEach((p) => { p.setPose(C.STIFF); p.setExpression('blank'); });
    h.ohm.setPose(A.addPose(A.addPose(A.POSES.alert, A.idle(t * 2.2, 1.8)), { head: [0.12, 0, 0] })); h.ohm.setExpression('scared', A.isBlinking(t));
    C.camTrack(camera, A, [[0, H.W(-1, 7.5, 4.5), H.W(13, 6, -1), 44], [D, H.W(5.5, 9.8, 4.2), H.W(22, 3.0, -6), 44]], t, 0.6);
  },
};
