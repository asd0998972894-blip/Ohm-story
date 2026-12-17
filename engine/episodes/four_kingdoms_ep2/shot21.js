// CLOSER THAN HE THINKS: Ohm stands in the ruined village looking at his palm; far behind him, between the burnt
// houses, a hooded figure watches — red eyes flash. Push in, fade to black, "next episode" card (EP.3).
import * as W from '../../lib/world.js';
import { dur, palmMark, fitWidth, setCam, L3 } from './common.js';
export default {
  duration: dur(21), mood: 'sunset', bloom: 0.45, aperture: 0.0012,
  focusOn(t, ctx, s) { return t < 2.3 ? null : s.hp; },
  setup({ scene, camera, createOhm, lib, lights }) {
    lights.key.position.set(-14, 6, -10); lights.key.intensity = 2.0; lights.key.color.set(0xffb878); lights.hemi.intensity = 0.65;
    scene.background.set(0xd89070); scene.fog.color.set(0xc08a74); scene.fog.near = 30; scene.fog.far = 140;
    const v = W.ruinedVillage(scene, lib, { seed: 41 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 2); ohm.root.rotation.y = Math.PI * 0.12; scene.add(ohm.root);
    const mark = palmMark(ohm);
    const h = W.createHooded({ robe: 0x16121a }); h.root.position.set(-7, 0, -20); h.root.rotation.y = 0.3; scene.add(h.root);
    const eyes = W.haloSprite(0xff2020, 0.8); eyes.position.set(0, 0.8, 0.95); h.joints.head.add(eyes);
    const ov = W.screenOverlay(scene, camera);
    const txt = fitWidth(W.textPlane('ติดตามตอนต่อไป', { color: '#ffffff', stroke: '#1a2050', strokeW: 12, glow: '#9ab8ff', sub: 'EP.3' }), 1.5);
    txt.material.depthTest = false; txt.renderOrder = 1001; txt.position.set(0, 0, -6); camera.add(txt);
    const ash = lib.particles(scene, { count: 300, area: 40, height: 14, color: 0x9a8a80, size: 0.08, seed: 3 });
    return { v, ohm, mark, h, eyes, ov, txt, ash, hp: new W.THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { v, ohm, mark, h, eyes, ov, txt, ash, hp }) {
    h.joints.head.getWorldPosition(hp);
    const look = A.progress(t, 0.2, 1.0, A.ease.out);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.relaxed, { shoulderL: [-0.9, -0.4, 0.1], elbowL: [-1.2, 0, 0], head: [0.4, 0.1, 0], torso: [0.06, 0, 0] }, look), A.idle(t)));
    ohm.setExpression('thinking', A.isBlinking(t)); mark.set(1, t);
    h.setPose(A.addPose(A.POSES.stand, A.idle(t, 0.3)));
    eyes.material.opacity = A.progress(t, 3.0, 3.3) * (1 - A.progress(t, 4.0, 4.4)) * 0.9;
    v.update(t); ash.update(t, { fall: 0.6, drift: 0.8 });
    if (t < 2.3) { const k = A.progress(t, 0, 2.3, A.ease.inOut); setCam(camera, L3(A, [2.4, 5.4, 9.5], [1.4, 5.3, 7.0], k), L3(A, [0, 4.8, 1.5], [0, 4.9, 1.8], k), A.lerp(36, 32, k), t); }
    else { const k = A.progress(t, 2.3, 4.6, A.ease.inOut); setCam(camera, L3(A, [-2.0, 5.4, 6.5], [-2.2, 5.5, 5.5], k), L3(A, [-6.8, 4.4, -20], [-7.0, 5.0, -20], k), t > 4.95 ? 34 : A.lerp(24, 15, k), t); }
    ov.set(0x000000, A.progress(t, 4.3, 4.9));
    txt.material.opacity = A.progress(t, 5.0, 5.4) * (1 - A.progress(t, 6.2, dur(21)));
  },
};
