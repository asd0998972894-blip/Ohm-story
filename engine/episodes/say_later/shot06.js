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
    s.dim(1 - 0.7 * A.progress(t, 0.2, 3.2));
    const ox = -2.4, oz = 0.2;
    s.ohm.root.position.set(ox, 0, oz); s.ohm.root.rotation.y = 0.15;
    const tense = A.progress(t, 1.0, 3.0);
    let pose = A.blendPose(A.POSES.relaxed, A.POSES.shocked, tense * 0.55);
    pose = A.addPose(pose, { head: [-0.25 * Math.sin(t * 0.9), Math.sin(t * 1.4) * 0.5 * tense, 0] });   // looking around
    pose = A.addPose(pose, A.idle(t, 1));
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 1.2 ? 'serious' : 'sad', A.isBlinking(t + 4));
    // orbiting items: a tilted ring swirling around Ohm, facing the camera, filling up and tightening
    const R = A.lerp(5.0, 3.0, A.progress(t, 0, 5.45));
    s.items.forEach((it, i) => {
      const n = s.items.length, a = (i / n) * Math.PI * 2 + t * 0.55;
      const r = R * (1 + ((i * 3) % 4) * 0.08);
      const rx = r * 0.62, ry = Math.min(r * 0.9, 3.1);
      const depth = Math.sin(a) * 0.9 + (((i * 5) % 3) - 1) * 0.7;
      I.floatProp(it, t, { base: [ox + Math.cos(a) * rx, 4.5 + Math.sin(a) * ry, oz + depth], amp: 0.2, spin: 0.6, seed: i });
      const appear = i < 6 ? 1 : popScale(t, 0.25 + (i - 6) * 0.28);
      it.scale.setScalar(it.userData.s * appear);
    });
    // camera: low front-side angle (floor and the items' shadows visible below them), slow orbit, push to a medium shot
    const k = A.progress(t, 0.2, 5.3, A.ease.inOut);
    const ang = A.lerp(0.35, 0.08, k), d = A.lerp(13.0, 9.6, k);
    camera.position.set(ox + Math.sin(ang) * d, A.lerp(3.8, 4.8, k), oz + Math.cos(ang) * d);
    camera.fov = A.lerp(56, 48, k); camera.updateProjectionMatrix();
    camera.lookAt(ox, A.lerp(4.6, 4.9, k), oz);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
  },
};
