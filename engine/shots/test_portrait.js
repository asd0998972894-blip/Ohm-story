// Close-up check of Ohm's face, hair and expressions (cycles every 0.8 s).
export default {
  duration: 7.2,
  mood: 'studio',
  setup({ scene, createOhm, lib }) {
    lib.ground(scene, { size: 80, color: 0x2a2c34, studs: false });
    const o = createOhm(); o.root.rotation.y = -0.35; scene.add(o.root);
    return { o };
  },
  update(t, { camera, actions, lib }, { o }) {
    o.setPose(actions.addPose(actions.POSES.relaxed, actions.idle(t)));
    o.setExpression(o.expressions[Math.floor(t / 0.8) % o.expressions.length], false);
    lib.cameraAt(camera, [[0, { pos: [1.2, 5.3, 5.4], look: [0, 5.1, 0], fov: 32 }]], t);
  },
};
