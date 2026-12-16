// Character check: three Ohms (front / three-quarter / back) like the reference sheet, with idle motion.
export default {
  duration: 4,
  mood: 'studio',
  setup({ scene, createOhm, lib }) {
    lib.ground(scene, { size: 80, color: 0x1a1c24, studs: false });
    const ohms = [0, -0.9, Math.PI].map((ry, i) => {
      const o = createOhm();
      o.root.position.set((i - 1) * 4.2, 0, 0);
      o.root.rotation.y = ry;
      scene.add(o.root);
      return o;
    });
    return { ohms };
  },
  update(t, { camera, actions, lib }, { ohms }) {
    ohms.forEach((o, i) => {
      o.setPose(actions.addPose(actions.POSES.stand, actions.idle(t + i)));
      o.setExpression('serious', actions.isBlinking(t, i));
    });
    lib.cameraAt(camera, [[0, { pos: [0, 4.2, 26], look: [0, 3.0, 0], fov: 30 }]], t);
  },
};
