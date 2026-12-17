// Shot 7 (29.2-32.2s) "โอมเลยหยิบของชิ้นแรกลงมา... แล้วลงมือทำ"
// Ohm reaches up and grabs the notebook (0.3-0.75), steps to the desk stool, sits and starts writing (2.0).
import { setupRoom, tickRoom, makeProps, hold, release, rightHand, I } from './common.js';

const LIST = [['plate', {}, 1.1], ['shirt'], ['phone', {}, 0.9], ['mug', {}, 1.2], ['book', { color: 0x8c2f39 }, 0.9], ['glass', {}, 1.2], ['pillow', { color: 0xc0683f }, 0.9], ['letter', {}, 1.3]];

export default {
  duration: 3.0, mood: 'interior', bloom: 0.45,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.items = makeProps(ctx.scene, LIST);
    [s.book] = makeProps(ctx.scene, [['notebook']]);
    s.scene = ctx.scene;
    s.seat = s.room.desk.seat; s.top = s.room.desk.top;
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    s.dim(0.15 + 0.1 * A.progress(t, 1.5, 3));
    const P = A.POSES;
    // position: beside the stool (z + 1.9), then side-step onto it and sit
    const step = A.progress(t, 1.0, 1.6), sit = A.progress(t, 1.5, 2.1);
    const sx = s.seat.x, sz = s.seat.z;
    s.ohm.root.position.set(sx + 2.2 * (1 - step), 0, sz + 0.1 * (1 - sit));
    s.ohm.root.rotation.y = s.room.desk.seatRotY;
    const reach = A.progress(t, 0.15, 0.6) * (1 - A.progress(t, 0.75, 1.2));
    let pose = A.blendPose(P.relaxed, { ...P.relaxed, shoulderR: [-2.6, 0, -0.1], elbowR: [-0.2, 0, 0], head: [-0.35, 0, 0] }, reach);
    pose = A.blendPose(pose, A.addPose(P.relaxed, A.walk(t, { speed: 1.4, amount: 0.5 })), step * (1 - step) * 3.5 > 1 ? 1 : step * (1 - step) * 3.5);
    const writing = A.progress(t, 2.0, 2.3);
    const seated = { ...P.sitSofa, torso: [0.18, 0, 0], head: [0.4, 0, 0], shoulderL: [-1.05, 0, 0.12], elbowL: [-0.9, 0, 0], shoulderR: [-1.0, 0, -0.1], elbowR: [-0.95, 0, 0] };
    pose = A.blendPose(pose, seated, sit);
    pose = A.addPose(pose, { elbowR: [Math.sin(t * 14) * 0.08 * writing, Math.sin(t * 7) * 0.12 * writing, 0] });
    pose = A.addPose(pose, A.idle(t, 0.5));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 0.5 ? 'sad' : 'determined', A.isBlinking(t + 5));
    // notebook: hovering above -> in hand (0.6) -> laid open on the desk (1.9)
    if (t < 0.6) { release(s.book, s.scene); I.floatProp(s.book, t, { base: [sx + 2.0, 7.6, sz + 0.4], amp: 0.12, spin: 0.1, tilt: 0.9 }); }
    else if (t < 1.9) hold(s.book, rightHand(s.ohm), { pos: [0, -0.5, 0.2], rot: [0, 0, Math.PI / 2] });
    else { release(s.book, s.scene); s.book.position.set(s.top.x, s.top.y, s.top.z + 0.3); s.book.rotation.set(0, 0, 0); }
    // the rest still circle (dim)
    s.items.forEach((it, i) => {
      const a = (i / s.items.length) * Math.PI * 2 + t * 0.4;
      I.floatProp(it, t, { base: [sx + 0.8 + Math.cos(a) * 3.6, 5.0 + (i % 3) * 1.4, sz - 0.5 + Math.sin(a) * 2.6], amp: 0.2, spin: 0.5, seed: i });
    });
    // camera: eye level, slow push in
    const k = A.progress(t, 0, 3, A.ease.inOut);
    camera.position.set(sx + A.lerp(3.5, 1.2, k), A.lerp(6.0, 5.4, k), sz + A.lerp(12, 9.5, k));
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.lookAt(sx + A.lerp(1.4, 0.2, k), A.lerp(5.2, 4.4, k), sz);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
