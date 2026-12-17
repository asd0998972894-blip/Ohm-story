// Thumbnail still for the episode: Ohm surprised, the floating "later" things in an arc above him.
// Leaves the top third clear for the title text. Render with --still 1.0
import { setupRoom, tickRoom, makeProps, I } from './common.js';

const LIST = [['notebook'], ['plate', {}, 1.1], ['shirt'], ['phone', {}, 1.0], ['mug', {}, 1.3], ['book', { color: 0x8c2f39 }, 1.0], ['glass', {}, 1.3], ['letter', {}, 1.5]];

export default {
  duration: 2, mood: 'interior', bloom: 0.45,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.items = makeProps(ctx.scene, LIST);
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    const ox = -2.5, oz = 0.2;
    s.ohm.root.position.set(ox, 0, oz); s.ohm.root.rotation.y = 0.12;
    let pose = A.blendPose(A.POSES.relaxed, A.POSES.shocked, 0.8);
    pose = A.addPose(pose, { head: [-0.18, 0.15, 0.05] });
    s.ohm.setPose(pose);
    s.ohm.setExpression('surprised', false);
    s.items.forEach((it, i) => {
      const a = Math.PI * (0.08 + 0.84 * (i / (s.items.length - 1)));   // arc from right to left above him
      const r = 3.5 + (i % 2) * 0.6;
      I.floatProp(it, 0.7 + i, { base: [ox + Math.cos(a) * r * 0.75, 4.4 + Math.sin(a) * r * 0.85, oz + 0.6 - (i % 3) * 0.5], amp: 0, spin: 0.5, seed: i * 1.7, tilt: i === 0 ? 0.9 : 0.4 });
    });
    camera.position.set(ox + 0.8, 4.4, oz + 12.6);
    camera.fov = 50; camera.updateProjectionMatrix();
    camera.lookAt(ox, 5.4, oz);
  },
};
