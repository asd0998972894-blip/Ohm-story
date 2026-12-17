// Shot 8 (32.2-37.5s) "ทำเสร็จหนึ่งอย่าง ของหนึ่งชิ้นก็หายไป ทีละชิ้น... ทีละชิ้น"
// Ohm writes at the desk; floating things vanish in sparkles one by one, the room warms back up.
import { setupRoom, tickRoom, makeProps, I } from './common.js';

const LIST = [['plate', {}, 1.1], ['shirt'], ['phone', {}, 0.9], ['mug', {}, 1.2], ['book', { color: 0x8c2f39 }, 0.9], ['pillow', { color: 0xc0683f }, 0.9]];
const VANISH = [1.43, 2.5, 3.17, 3.7, 4.2, 4.6];   // first at "หายไป" (33.63), then "ทีละชิ้น" (35.37 / 36.40)

export default {
  duration: 5.3, mood: 'interior', bloom: 0.45,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.items = makeProps(ctx.scene, LIST);
    s.spark = LIST.map((_, i) => I.sparkles(ctx.scene, { count: 110, size: 0.13, seed: 30 + i }));
    [s.book] = makeProps(ctx.scene, [['notebook']]);
    s.seat = s.room.desk.seat; s.top = s.room.desk.top;
    s.book.position.set(s.top.x, s.top.y, s.top.z + 0.3);
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    s.dim(0.25 + 0.75 * A.progress(t, 1.2, 5.0));
    const P = A.POSES, sx = s.seat.x, sz = s.seat.z;
    s.ohm.root.position.set(sx, 0, sz); s.ohm.root.rotation.y = s.room.desk.seatRotY;
    const seated = { ...P.sitSofa, torso: [0.18, 0, 0], head: [0.4, 0, 0], shoulderL: [-1.05, 0, 0.12], elbowL: [-0.9, 0, 0], shoulderR: [-1.0, 0, -0.1], elbowR: [-0.95, 0, 0] };
    // writes, glances up at each vanish with a growing smile
    let glance = 0; for (const v of VANISH.slice(0, 3)) glance = Math.max(glance, A.progress(t, v - 0.1, v + 0.2) * (1 - A.progress(t, v + 0.6, v + 0.9)));
    let pose = A.addPose(seated, { elbowR: [Math.sin(t * 14) * 0.08 * (1 - glance), Math.sin(t * 7) * 0.12 * (1 - glance), 0], head: [-0.5 * glance, 0.35 * glance, 0] });
    pose = A.addPose(pose, A.idle(t, 0.5));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 2.4 ? 'determined' : 'happy', A.isBlinking(t + 6));
    s.items.forEach((it, i) => {
      const a = (i / s.items.length) * Math.PI * 2 + t * 0.3;
      const p = [sx + 0.5 + Math.cos(a) * 3.4, 5.4 + (i % 3) * 1.3, sz - 0.6 + Math.sin(a) * 2.4];
      I.floatProp(it, t, { base: p, amp: 0.2, spin: 0.4, seed: i });
      const v = VANISH[i], k = A.progress(t, v - 0.05, v + 0.25, A.ease.in);
      it.visible = k < 1; it.scale.setScalar(it.userData.s * (1 - k) * (1 + 0.3 * Math.sin(k * Math.PI)));
      s.spark[i].update(t, v, [it.position.x, it.position.y, it.position.z], 1.3);
    });
    // camera: slow arc around the desk, from the side to 3/4 front
    const a = A.lerp(0.25, 0.75, A.progress(t, 0, 5.3, A.ease.inOut));
    camera.position.set(sx + Math.sin(a - 0.5) * 9.5, A.lerp(6.6, 5.6, a), sz + Math.cos(a - 0.5) * 9.5);
    camera.fov = 44; camera.updateProjectionMatrix();
    camera.lookAt(sx, 4.8, sz);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
