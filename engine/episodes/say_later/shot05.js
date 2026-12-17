// Shot 5 (17.2-23.75s) "เดี๋ยวล้างจาน เดี๋ยวเก็บห้อง เดี๋ยวตอบข้อความ ... ก็มีของลอยตามมาเพิ่มอีกหนึ่งชิ้น"
// Ohm walks across the room; each "เดี๋ยว..." pops a new item into the floating train behind him.
import { setupRoom, tickRoom, makeProps, popScale, I } from './common.js';

// local pop times: plate 0.21 (17.41), shirt 1.18 (18.38), phone 2.07 (19.27), mug 3.6, book 4.6
const POPS = [-1, 0.21, 1.18, 2.07, 3.6, 4.6];

export default {
  duration: 6.55, mood: 'interior', bloom: 0.4,
  setup(ctx) {
    const s = setupRoom(ctx);
    s.items = makeProps(ctx.scene, [['notebook'], ['plate', {}, 1.1], ['shirt'], ['phone', {}, 0.9], ['mug', {}, 1.2], ['book', { color: 0x8c2f39 }, 0.9]]);
    s.spark = POPS.map((_, i) => I.sparkles(ctx.scene, { count: 60, size: 0.1, seed: 10 + i }));
    return s;
  },
  update(t, { camera, actions: A }, s) {
    tickRoom(s, t);
    const x = -7.0 + t * 1.1, z = 2.6;
    s.ohm.root.position.set(x, 0, z);
    s.ohm.root.rotation.y = Math.PI / 2 - 0.25;
    // glances back at each new item
    let glance = 0; for (const p of POPS) if (p > 0) glance = Math.max(glance, A.progress(t, p, p + 0.25) * (1 - A.progress(t, p + 0.6, p + 0.9)));
    let pose = A.walk(t, { speed: 0.95 });
    pose = A.addPose(pose, { head: [-0.1 * glance, -0.9 * glance, 0], torso: [0, -0.25 * glance, 0] });
    s.ohm.setPose(pose);
    s.ohm.setExpression(glance > 0.3 ? 'surprised' : (t > 3 ? 'sad' : 'serious'), A.isBlinking(t + 3));
    // the train: each item trails behind Ohm along his path, gently bobbing
    s.items.forEach((it, i) => {
      const lag = 1.9 + i * 1.55;
      const px = x - lag, py = 6.2 + (i % 2) * 0.9, pz = z - 0.4 - (i % 3) * 0.5;
      I.floatProp(it, t, { base: [px, py, pz], amp: 0.18, spin: 0.35, seed: i * 1.3, tilt: i === 0 ? 0.9 : 0.4 });
      const sc = POPS[i] < 0 ? 1 : popScale(t, POPS[i]);
      it.scale.setScalar(it.userData.s * sc);
      if (POPS[i] > 0) s.spark[i].update(t, POPS[i], [px, py, pz], 0.9);
    });
    // camera: side tracking, slightly behind so the train fills the frame
    // ahead of Ohm, looking back along his path so the train recedes behind him
    camera.position.set(x + 3.5, 8.8, 13.4);
    camera.fov = 52; camera.updateProjectionMatrix();
    camera.lookAt(x - 3.2, 4.6, 1.6);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
