// s26 Ohm at the window looks at the frozen town... closes his eyes... and nods. (seen from outside the glass)
import * as H from './hotel.js';
import * as C from './common.js';
import { dur } from './timeline.js';
const D = dur('s26');
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await H.buildHotel(ctx, { oldMan: false }); h.ohm.root.position.set(10.6, 0, 1.9); C.shadowFocus(ctx.lights, -10, -40, h.town.L);
    const f = C.faceLight(h.group, { color: 0xa8bcff, intensity: 7, distance: 10 }); f.position.set(14.5, 7, 3.0); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    h.frozen.forEach((p) => { p.setPose(C.STIFF); p.setExpression('blank'); });
    const nod = Math.sin(A.progress(t, 1.7, 2.4) * Math.PI) * 0.28;
    h.ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t)), { head: [0.15 + nod, 0, 0] }));
    const closed = t > 0.7 && t < 1.8;
    h.ohm.setExpression(t < 0.7 ? 'sad' : 'determined', closed || A.isBlinking(t));
    C.camTrack(camera, A, [[0, H.W(16.8, 5.6, 2.6), H.W(10.6, 5.3, 1.9), 34], [D, H.W(15.6, 5.5, 2.2), H.W(10.6, 5.3, 1.9), 30]], t, 0.3);
  },
};
