// Shot 9 (37.5-43.1s) "ในเมืองนี้ ไม่มีใครห้ามคุณพูดว่า เดี๋ยว หรอก... แค่อย่าให้มันรอนานเกินไปก็พอ"
// Sunset by the window. One last floating glass of water: Ohm takes it, drinks, smiles. Camera pulls back.
import { setupRoom, tickRoom, makeProps, hold, release, rightHand, I } from './common.js';

export default {
  duration: 5.6, mood: 'interior', bloom: 0.45,
  setup(ctx) {
    const s = setupRoom(ctx);
    [s.glass] = makeProps(ctx.scene, [['glass', {}, 1.2]]);
    s.scene = ctx.scene;
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    const P = A.POSES, ox = -5.2, oz = -4.6;
    s.ohm.root.position.set(ox, 0, oz); s.ohm.root.rotation.y = 0.35;
    const reach = A.progress(t, 0.5, 1.1), drink = A.progress(t, 1.6, 2.2) * (1 - A.progress(t, 3.2, 3.8));
    const reachPose = { ...P.relaxed, shoulderR: [-1.3, 0.3, -0.35], elbowR: [-0.3, 0, 0], head: [0.05, -0.4, 0] };
    const drinkPose = { ...P.relaxed, shoulderR: [-1.55, -0.45, -0.1], elbowR: [-2.0, 0, 0], head: [-0.3, 0, 0], torso: [-0.06, 0, 0] };
    let pose = A.blendPose(P.relaxed, reachPose, reach * (1 - A.progress(t, 1.2, 1.6)));
    pose = A.blendPose(pose, drinkPose, drink);
    pose = A.addPose(pose, A.idle(t, 1));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 3.4 ? 'neutral' : 'happy', A.isBlinking(t + 7));
    if (t < 1.1) { release(s.glass, s.scene); I.floatProp(s.glass, t, { base: [ox - 2.3, 4.6, oz + 1.2], amp: 0.15, spin: 0.2 }); s.glass.scale.setScalar(1.2); }
    else hold(s.glass, rightHand(s.ohm), { pos: [0, -0.75, 0.3], rot: [Math.PI, 0, 0] });
    // camera: slow pull back from a medium shot to reveal the window and the sunset
    const k = A.progress(t, 0, 5.6, A.ease.inOut);
    camera.position.set(A.lerp(-2.6, 0.5, k), A.lerp(5.4, 6.0, k), A.lerp(2.4, 10.5, k));
    camera.fov = A.lerp(38, 46, k); camera.updateProjectionMatrix();
    camera.lookAt(A.lerp(-5.4, -5.0, k), A.lerp(4.7, 4.8, k), oz);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
