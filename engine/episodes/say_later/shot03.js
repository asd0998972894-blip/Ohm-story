// Shot 3 (8.4-13.4s) "เย็นวันหนึ่ง แม่บอกให้โอมทำการบ้าน โอมตอบไปว่า... เดี๋ยวทำ"
// Ohm slumped on the sofa scrolling his phone; at "เดี๋ยวทำ" (local 4.2) a lazy wave without looking up.
import { setupRoom, tickRoom, makeProps, hold, leftHand } from './common.js';

export default {
  duration: 5.0, mood: 'interior', bloom: 0.4,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.seat = s.room.sofa.seats[1];
    s.ohm.root.position.set(...s.seat);
    [s.book, s.phone] = makeProps(ctx.scene, [['notebook'], ['phone', {}, 0.8]]);
    s.book.position.copy(s.room.desk.top); s.book.rotation.y = Math.PI / 2;
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    const P = A.POSES;
    const slump = { ...P.sitLazyWave, shoulderR: [0.05, 0, -0.2], elbowR: [-0.3, 0, 0], shoulderL: [-1.05, 0.15, 0.15], elbowL: [-1.25, 0, 0], head: [0.32, 0.05, 0] };
    const wave = A.progress(t, 3.9, 4.25) * (1 - A.progress(t, 4.8, 5.2));
    let pose = A.blendPose(slump, { ...slump, shoulderR: [-1.0, 0.2, -0.45], elbowR: [-1.5, 0, 0] }, wave);
    pose = A.addPose(pose, { elbowR: [Math.sin(t * 10) * 0.25 * wave, 0, 0], elbowL: [Math.sin(t * 2.3) * 0.03, 0, 0] });
    pose = A.addPose(pose, A.idle(t, 0.6));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t > 3.9 && t < 4.9 ? 'neutral' : 'happy', A.isBlinking(t + 1));
    hold(s.phone, leftHand(s.ohm), { pos: [0.1, -0.55, 0.35], rot: [Math.PI / 2 + 0.3, 0, 0] });
    // camera: slow push in toward Ohm on the sofa
    const k = A.progress(t, 0, 5, A.ease.inOut);
    camera.position.set(A.lerp(-1.5, 0.8, k), A.lerp(6.0, 5.2, k), A.lerp(13, 7.8, k));
    camera.fov = A.lerp(46, 38, k); camera.updateProjectionMatrix();
    camera.lookAt(A.lerp(0.3, 1.2, k), A.lerp(3.8, 3.9, k), -5);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
