// S14 27.37-28.84 "บางคนสงสาร" : two people on the sidewalk in front of a shop watch Ohm with pity
// (head tilt, one shakes her head). Ohm walks past in the foreground.
import * as W from './common.js';
const { A } = W;
const CAM = [-2.5, 4.3, -36.8];

export default {
  duration: 1.47, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [8, 0, -41], shadowSize: 18, lampFocus: [10, -41], lampLights: 4 });
    const ohm = createOhm(); ohm.root.rotation.y = 0; scene.add(ohm.root);
    const pair = W.crowd(scene, 2, 170, (i) => { const pos = [12.3 + i * 1.0, 0.35, -40.6 - i * 2.0]; return { pos, rotY: W.yawTo(pos, CAM) + (i ? -0.35 : 0.2) }; },
      { scale: 1 });
    return { city, ohm, pair };
  },
  update(t, ctx, { city, ohm, pair }) {
    const T = t + 27.37; city.tick(T);
    const k = t / 1.47;
    W.cam(ctx, t, [CAM[0], CAM[1], CAM[2] + k * 0.6], [12.6, 4.4, -41.6 + k * 0.3], 40);
    ohm.root.position.set(4.6, 0, A.lerp(-43.2, -35.6, k));
    ohm.setPose(A.addPose(A.walk(T, { speed: 0.75 }), A.POSES.sad)); ohm.setExpression('sad', A.isBlinking(T));
    pair[0].setPose(A.addPose(A.POSES.pity, A.idle(T))); pair[0].setExpression('pity', A.isBlinking(T, 1));
    pair[1].setPose(A.addPose(A.addPose(A.POSES.armsCrossed, { head: [0.12, Math.sin(T * 6) * 0.28, 0] }), A.idle(T + 1))); pair[1].setExpression('sad', A.isBlinking(T, 2));
  },
};
