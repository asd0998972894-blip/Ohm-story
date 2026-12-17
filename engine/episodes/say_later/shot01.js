// Shot 1 (0.0-3.5s) "ในเมืองนี้... ห้ามพูดคำว่า เดี๋ยว"
// Morning street. Open close on the crossed-out sign, pull back and pan to Ohm walking along the sidewalk.
import * as S from '../../lib/street.js';

export default {
  duration: 3.5, mood: 'day', bloom: 0.3,
  setup({ scene, stage, createOhm, lib, lights }) {
    const st = S.cityStreet(scene, { lights, stage, time: 'morning', signAt: [4, -1.0], treeClear: [-16, 34] });
    const ohm = createOhm(); scene.add(ohm.root);
    const dust = lib.particles(scene, { count: 300, area: 30, height: 12, color: 0xfff0d0, size: 0.05 });
    return { st, ohm, dust };
  },
  update(t, { camera, actions: A }, s) {
    s.st.tick(t); s.dust.update(t, { drift: 0.3 });
    // Ohm walks toward +x along the sidewalk, toward the sign
    const x = -9 + t * 2.6;
    s.ohm.root.position.set(x, s.st.sidewalkY, s.st.walkZ);
    s.ohm.root.rotation.y = Math.PI / 2 - 0.35;
    s.ohm.setPose(A.addPose(A.walk(t, { speed: 1.0 }), { head: [0, 0.2, 0] }));
    s.ohm.setExpression('neutral', A.isBlinking(t));
    // camera: start tight on the sign (title beat), ease back + left to reveal the street and Ohm
    const k = A.progress(t, 0.6, 3.5, A.ease.inOut);
    camera.position.set(A.lerp(5.0, 13.5, k), A.lerp(7.6, 5.6, k), A.lerp(4.8, 11.5, k));
    camera.fov = A.lerp(34, 46, k); camera.updateProjectionMatrix();
    camera.lookAt(A.lerp(4.0, -3.0, k), A.lerp(7.3, 5.4, k), A.lerp(-1.0, -4.0, k));
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
