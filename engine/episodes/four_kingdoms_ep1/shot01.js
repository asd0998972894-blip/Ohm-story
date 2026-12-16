// HOOK: dark temple, Ohm reaches for the white crystal, push-in, white flash + title.
import * as W from '../../lib/world.js';
import { dur, fitWidth, setCam, L3 } from './common.js';
export default {
  duration: dur(1), mood: 'mystery', bloom: 0.45,
  setup({ scene, camera, createOhm, lib, lights }) {
    lights.key.castShadow = false; lights.key.intensity = 0.6; lights.hemi.intensity = 0.5;
    const T = W.templeInterior(scene, {});
    const cr = W.crystal(scene, { x: -1.3, y: 5.2, z: -5.6, size: 0.5 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.2); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const dust = lib.particles(scene, { count: 300, area: 16, height: 12, color: 0xcfe0ff, size: 0.05 });
    const ov = W.screenOverlay(scene, camera);
    const title = fitWidth(W.textPlane('สงครามสี่อาณาจักร', { color: '#ffffff', stroke: '#1a2050', strokeW: 14, glow: '#9ab8ff', sub: 'EP.1  วันที่ธาตุทั้งสี่แตกสลาย' }), 1.9);
    title.material.depthTest = false; title.renderOrder = 1000; title.position.set(0, 1.05, -6); camera.add(title);
    return { ohm, cr, dust, ov, title, T };
  },
  update(t, { camera, actions: A }, { ohm, cr, dust, ov, title, T }) {
    const reach = A.progress(t, 0.6, 3.6, A.ease.inOut);
    let pose = A.blendPose(A.POSES.alert, { shoulderL: [-1.35, 0, 0.05], elbowL: [-0.05, 0, 0], head: [-0.05, 0.12, 0], torso: [0.06, 0.12, 0] }, reach);
    pose = A.addPose(pose, A.idle(t));
    ohm.setPose(pose);
    ohm.root.position.z = -1.2 - reach * 0.9;
    ohm.setExpression(t < 4.1 ? (t < 1.5 ? 'serious' : 'determined') : 'surprised', A.isBlinking(t));
    cr.update(t, 0.4 + reach * 0.5 + A.progress(t, 4.0, 4.8) * 2);
    dust.update(t, { drift: 0.3 });
    T.glyphs.forEach((g, i) => { g.material.emissiveIntensity = 1 + A.progress(t, 3.5, 4.5) * 3; });
    const k = A.progress(t, 0, dur(1), A.ease.inOut);
    const pan = A.progress(t, 2.6, 4.4, A.ease.inOut);
    setCam(camera, L3(A, [3.0, 6.2, -11.5], [2.4, 5.9, -9.6], k), L3(A, [0.1, 5.2, -2.3], [-0.8, 5.1, -4.6], pan), A.lerp(36, 34, k), t);
    ov.set(0xffffff, A.progress(t, 4.55, 5.3, A.ease.in));
    const ti = A.progress(t, 0.4, 1.3, A.ease.out);
    title.material.opacity = ti * (1 - A.progress(t, 4.2, 4.8));
    title.position.y = 1.05 - (1 - ti) * 0.15;
  },
};
