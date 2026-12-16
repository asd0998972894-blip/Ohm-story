// Demo: Ohm walks through a night forest, stops, hears something and turns — tracking shot into a push-in.
export default {
  duration: 6,
  mood: 'mystery',
  bloom: 0.5,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-7, 13, -10);   // moonlight from the side Ohm walks toward, so the face is lit at the end
    lights.rim.position.set(6, 6, 10);
    lib.ground(scene, { size: 120, color: 0x24402a, studs: true, studArea: 40 });
    const r = lib.rng(7);
    for (let i = 0; i < 110; i++) {
      const x = (r() - 0.5) * 70, z = r() * 90 - 45;
      if (Math.abs(x) < 7.5) continue;                       // keep the path clear
      lib.tree(scene, x, z, { h: 4 + r() * 5, color: 0x1f4f2e, seed: i });
    }
    for (let i = 0; i < 12; i++) lib.rock(scene, (r() - 0.5) * 30, -r() * 40, { s: 0.5 + r(), seed: i });
    lib.lamp(scene, 3.2, -14, { h: 4.5, color: 0x9ab8ff, intensity: 14 });
    lib.lamp(scene, -3.5, 2, { h: 4.5, color: 0xffc88a, intensity: 10 });
    const dust = lib.particles(scene, { count: 500, area: 40, height: 12, color: 0xbcd0ff, size: 0.07 });
    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, dust };
  },
  update(t, { camera, actions: A, lib }, { ohm, dust }) {
    const walking = 1 - A.progress(t, 3.2, 3.7);           // walk, then stop
    const z = 6 - Math.min(t, 3.45) * 3.2;                  // forward along -z
    ohm.root.position.set(0, 0, z);
    ohm.root.rotation.y = Math.PI + A.lerp(0, -0.25, A.progress(t, 3.9, 4.6, A.ease.out)); // faces -z (toward the end camera)
    let pose = A.blendPose(A.POSES.alert, A.walk(t, { speed: 1.05 }), walking);
    pose = A.addPose(pose, A.idle(t, 1 - walking));
    if (t > 3.9) pose = A.addPose(pose, { head: [-0.08, A.lerp(0, -0.35, A.progress(t, 3.9, 4.3, A.ease.out)), 0] });
    ohm.setPose(pose);
    ohm.setExpression(t < 3.8 ? 'serious' : 'surprised', A.isBlinking(t));
    dust.update(t, { drift: 0.4 });
    // dolly-back tracking shot in front of Ohm (we see the face), then a slow push-in when he stops
    const zc = 6 - Math.min(t, 3.45) * 3.2;
    const push = A.progress(t, 3.6, 6.0, A.ease.inOut);
    const pos = [A.lerp(2.6, 0.9, push), A.lerp(4.3, 5.0, push), zc - A.lerp(12.5, 8.5, push)];
    const look = [0, A.lerp(3.4, 4.9, push), zc];
    camera.fov = A.lerp(38, 30, push); camera.updateProjectionMatrix();
    camera.position.set(...pos); camera.lookAt(...look);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
  },
};
