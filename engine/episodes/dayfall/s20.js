// s20 The door creaks open: an old man walks in from the dark corridor. Ohm turns from the window.
import * as C from './common.js';
import * as H from './hotel.js';
import { dur } from './timeline.js';
const D = dur('s20'), END = [-1.5, -3.5];
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await H.buildHotel(ctx, { crowd: false }); C.shadowFocus(ctx.lights, -20, -30, h.town.L); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    h.hinge.rotation.y = -1.7 * A.progress(t, 0.3, 1.6, A.ease.out);
    const k = A.progress(t, 1.2, 5.2, A.ease.inOut);
    const sx = H.DOOR[0], sz = -13.5;
    h.old.root.position.set(sx + (END[0] - sx) * k, 0, sz + (END[1] - sz) * k);
    h.old.root.rotation.y = Math.atan2(END[0] - sx, END[1] - sz);
    h.old.setPose(A.blendPose(A.addPose(A.POSES.stand, A.idle(t)), A.walk(t, { speed: 0.7, amount: 0.6 }), k > 0 && k < 1 ? 1 : 0));
    h.old.setExpression('sad', A.isBlinking(t, 2));
    const turn = A.progress(t, 0.8, 2.0);
    let d = Math.atan2(END[0] - 10.5, END[1]) - Math.PI / 2; d = Math.atan2(Math.sin(d), Math.cos(d));
    h.ohm.root.rotation.y = Math.PI / 2 + d * turn;
    h.ohm.setPose(A.addPose(A.POSES.alert, A.idle(t))); h.ohm.setExpression(turn > 0.5 ? 'surprised' : 'scared', A.isBlinking(t));
    C.camTrack(camera, A, [[0, H.W(11, 7.5, 7), H.W(-5, 4.5, -11), 44], [D, H.W(10, 7, 6), H.W(0, 4.8, -6), 42]], t, 0.5);
  },
};
