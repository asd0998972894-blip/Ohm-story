// Shot 6 (23.75-29.2s) "จนวันหนึ่ง ของที่ลอยตามมันเยอะ... จนโอมมองไม่เห็นทางข้างหน้าอีกต่อไป"
// More and more things circle around Ohm, the room darkens. High angle -> close on his worried face.
import { setupRoom, tickRoom, makeProps, popScale, I } from './common.js';

const LIST = [['notebook'], ['plate', {}, 1.1], ['shirt'], ['phone', {}, 0.9], ['mug', {}, 1.2], ['book', { color: 0x8c2f39 }, 0.9],
  ['glass', {}, 1.2], ['plate', {}, 1.0], ['shirt', { color: 0x3a6ea5 }], ['pillow', { color: 0xc0683f }, 0.9], ['book', { color: 0x2f4858 }, 0.9],
  ['mug', { color: 0x6a8f6a }, 1.1], ['letter', {}, 1.3], ['shirt', { color: 0xe0b84a }], ['phone', {}, 0.9], ['book', { color: 0xd8a25e }, 0.9]];

export default {
  duration: 5.45, mood: 'interior', bloom: 0.45,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.items = makeProps(ctx.scene, LIST);
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    s.dim(1 - 0.85 * A.progress(t, 0.2, 3.2));
    const ox = 1.5, oz = 3.0;
    s.ohm.root.position.set(ox, 0, oz); s.ohm.root.rotation.y = 0.15;
    const tense = A.progress(t, 1.0, 3.0);
    let pose = A.blendPose(A.POSES.relaxed, A.POSES.shocked, tense * 0.55);
    pose = A.addPose(pose, { head: [-0.25 * Math.sin(t * 0.9), Math.sin(t * 1.4) * 0.5 * tense, 0] });   // looking around
    pose = A.addPose(pose, A.idle(t, 1));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 1.2 ? 'serious' : 'sad', A.isBlinking(t + 4));
    // orbiting items: the ring fills up and tightens
    const R = A.lerp(5.0, 2.7, A.progress(t, 0, 5.45));
    s.items.forEach((it, i) => {
      const n = s.items.length, a = (i / n) * Math.PI * 2 + t * (0.45 + (i % 3) * 0.08) * (i % 2 ? 1 : -1) * 0 + t * 0.5;
      const h = 1.8 + ((i * 7) % 5) * 1.35;
      const r = R + ((i * 3) % 4) * 0.35;
      I.floatProp(it, t, { base: [ox + Math.cos(a) * r, h, oz + Math.sin(a) * r * 0.85], amp: 0.2, spin: 0.6, seed: i });
      const appear = i < 6 ? 1 : popScale(t, 0.25 + (i - 6) * 0.28);
      it.scale.setScalar(it.userData.s * appear);
    });
    // camera: high angle looking down -> slow crane down to a close-up
    const k = A.progress(t, 0.3, 5.2, A.ease.inOut);
    camera.position.set(A.lerp(4, 2.0, k), A.lerp(16, 5.5, k), A.lerp(13, 9.6, k));
    camera.fov = A.lerp(44, 36, k); camera.updateProjectionMatrix();
    camera.lookAt(ox, A.lerp(2.5, 4.9, k), oz);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
  },
};
