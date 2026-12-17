// Shot 4 (13.4-17.2s) "สมุดการบ้านลอยขึ้นจากโต๊ะ แล้วลอยตามโอมไปทุกที่"
// The notebook lifts off the desk (0.3), Ohm startles (0.8), stands (1.2-1.9), walks off to the right, the notebook follows.
import { setupRoom, tickRoom, makeProps, I } from './common.js';

export default {
  duration: 3.8, mood: 'interior', bloom: 0.4,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.seat = s.room.sofa.seats[1];
    [s.book, s.phone] = makeProps(ctx.scene, [['notebook'], ['phone', {}, 0.8]]);
    s.phone.position.set(s.seat[0] - 2.3, 1.18, s.seat[2] + 0.3); s.phone.rotation.y = 0.5;
    s.desk = s.room.desk.top.toArray();
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    const P = A.POSES, [sx, , sz] = s.seat;
    const stand = A.progress(t, 1.2, 1.9);
    const walkK = A.progress(t, 1.9, 2.3);
    const wx = t > 1.9 ? (t - 1.9) * 2.2 : 0;
    s.ohm.root.position.set(sx + wx, 0, sz + 1.0 * stand + 1.4 * walkK);
    s.ohm.root.rotation.y = A.lerp(0, Math.PI / 2 - 0.4, walkK);
    const startle = A.progress(t, 0.7, 1.0, A.ease.out);
    let pose = A.blendPose(P.sitSofa, P.shocked, startle * 0.6);
    pose = A.blendPose(pose, P.relaxed, stand);
    pose = A.blendPose(pose, A.walk(t, { speed: 1.1 }), walkK);
    pose = A.addPose(pose, { head: [-0.2 * startle * (1 - walkK), -0.5 * startle * (1 - walkK * 0.5), 0] });
    pose = A.addPose(pose, A.idle(t, 0.5));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 0.75 ? 'neutral' : 'surprised', A.isBlinking(t + 2));
    // notebook: desk -> hover above Ohm's left, then trails behind him
    const rise = A.progress(t, 0.3, 1.5, A.ease.inOut);
    const ox = s.ohm.root.position.x, oz = s.ohm.root.position.z;
    const hover = [sx - 2.6, 6.4, sz + 2.2];
    const trail = [ox - 2.6, 6.6, oz + 0.2];
    const tk = A.progress(t, 1.9, 2.6);
    const base = hover.map((v, i) => A.lerp(v, trail[i], tk));
    I.floatProp(s.book, t, { from: s.desk, base, rise, amp: 0.15, spin: 0.15, seed: 1, tilt: 0.9 });
    // camera: wide, pans right with Ohm
    const pk = A.progress(t, 1.6, 3.8);
    camera.position.set(A.lerp(-2, 3, pk), 6.4, 14);
    camera.fov = 50; camera.updateProjectionMatrix();
    camera.lookAt(A.lerp(-1.5, 4.5, pk), 4.0, -2);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
