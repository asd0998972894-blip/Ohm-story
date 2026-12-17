// Shot 2 (3.5-8.4s) "เพราะถ้าพูดว่า เดี๋ยว กับอะไร... สิ่งนั้นจะหยุดรอคุณจริง ๆ"
// Things wait in mid-air along the street (a coffee cup, an umbrella, a letter). Ohm walks past and looks up.
import * as S from '../../lib/street.js';
import * as I from '../../lib/interior.js';

export default {
  duration: 4.9, mood: 'day', bloom: 0.3,
  setup({ scene, stage, createOhm, lib, lights }) {
    const st = S.cityStreet(scene, { lights, stage, time: 'morning', signAt: [4, -1.0], treeClear: [-16, 34] });
    const ohm = createOhm(); scene.add(ohm.root);
    const mug = I.prop('mug', { color: 0xf2f0ea }); mug.scale.setScalar(1.4);
    const umb = I.prop('umbrella', { color: 0xd04a3a }); umb.scale.setScalar(1.3);
    const let1 = I.prop('letter'); let1.scale.setScalar(1.5);
    scene.add(mug, umb, let1);
    const dust = lib.particles(scene, { count: 300, area: 30, height: 12, color: 0xfff0d0, size: 0.05 });
    dust.points.position.x = 12;
    return { st, ohm, mug, umb, let1, dust };
  },
  update(t, { camera, actions: A }, s) {
    s.st.tick(t); s.dust.update(t, { drift: 0.3 });
    const x = 2 + t * 2.3;
    s.ohm.root.position.set(x, s.st.sidewalkY, s.st.walkZ);
    s.ohm.root.rotation.y = Math.PI / 2 - 0.2;
    const look = A.progress(t, 1.6, 2.4, A.ease.out);
    let pose = A.walk(t + 3.5, { speed: 1.0 });
    pose = A.addPose(pose, { head: [-0.45 * look, 0.5 * look, 0] });
    s.ohm.setPose(pose);
    s.ohm.setExpression(t < 1.8 ? 'neutral' : 'thinking', A.isBlinking(t + 3.5));
    // waiting objects: hover in place, very calm (they are "waiting")
    I.floatProp(s.mug, t, { base: [10, 8.6, -4.6], amp: 0.12, spin: 0.1, seed: 1 });
    I.floatProp(s.umb, t, { base: [14.5, 9.5, -5.2], amp: 0.15, spin: 0.15, seed: 2 });
    I.floatProp(s.let1, t, { base: [8.2, 6.6, -2.2], amp: 0.1, spin: 0.2, seed: 3, tilt: 1.1 });
    // camera: low side tracking, a little ahead of Ohm
    const cx = x + 1.0;
    camera.position.set(cx, 4.2, 11.5);
    camera.fov = 46; camera.updateProjectionMatrix();
    camera.lookAt(cx + 0.6, 6.2, -3.6);
    camera.rotation.z += Math.sin(t * 1.3) * 0.002;
  },
};
