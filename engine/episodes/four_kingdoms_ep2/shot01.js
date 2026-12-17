// HOOK: a black fireball rushes at Ohm, he throws up his hand, white light bursts — flash — title.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, temple, fitWidth, setCam, L3 } from './common.js';
export default {
  duration: dur(1), mood: 'mystery', bloom: 0.55,
  setup({ scene, camera, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 12;
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.5); scene.add(ohm.root);
    const fb = W.fireball(scene, { size: 1.7 });
    const sh = W.shieldBurst(scene, { r: 2.6 }); sh.group.position.set(0.6, 5.0, 0.2);
    const ov = W.screenOverlay(scene, camera);
    const title = fitWidth(W.textPlane('สงครามสี่อาณาจักร', { color: '#ffffff', stroke: '#0a0c22', strokeW: 24, glow: '#000000', sub: 'EP.2  ผลึกแห่งธาตุที่ห้า' }), 1.9);
    title.material.depthTest = false; title.renderOrder = 1000; title.position.set(0, 1.05, -6); camera.add(title);
    const aura = W.haloSprite(0xe8f0ff, 8); aura.position.set(0, 4, -1.4); scene.add(aura);
    return { ...set, ohm, fb, sh, ov, title, aura };
  },
  update(t, { camera, actions: A, lights }, { T, dust, ohm, fb, sh, ov, title, aura }) {
    const fly = A.progress(t, 0, 1.7, A.ease.in);
    fb.group.position.set(A.lerp(1.5, 0.5, fly), A.lerp(6.0, 5.0, fly), A.lerp(16, 0.6, fly));
    const hit = A.progress(t, 1.65, 1.95, A.ease.out);
    fb.update(t, 1 - hit); fb.group.visible = hit < 0.98;
    const raise = A.progress(t, 0.9, 1.5, A.ease.out);
    let pose = A.blendPose(A.POSES.alert, { shoulderL: [-1.6, 0, 0.15], elbowL: [-0.35, 0, 0], head: [0.12, 0.3, 0], torso: [0.05, 0.25, 0], hipL: [-0.2, 0, 0.1], kneeL: [0.25, 0, 0], hipsY: -0.1 }, raise);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 1.6 ? 'scared' : t < 2.8 ? 'surprised' : 'determined', t > 3.6 && t < 3.75);
    sh.update(t, hit, A.progress(t, 2.0, 2.45));
    aura.material.opacity = hit * 0.5;
    dust.update(t, { drift: 0.3 + hit });
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 1 + hit * 3; });
    lights.hemi.intensity = 0.55 + hit * 0.5;
    const k = A.progress(t, 0, 1.9, A.ease.inOut);
    let pos = L3(A, [-4.6, 5.6, -7.5], [-3.8, 5.4, -5.4], k), look = L3(A, [0.6, 5.4, 10], [0.6, 5.2, 4], k);
    if (t > 2.4) { const k2 = A.progress(t, 2.4, dur(1)); pos = L3(A, [2.4, 3.6, 8.5], [1.6, 3.9, 7.4], k2); look = [0, 5.0, -1]; }
    setCam(camera, pos, look, A.lerp(40, 34, k), t, W.shake(t, hit * 0.12 * (1 - A.progress(t, 2.0, 2.6))));
    ov.set(0xffffff, Math.max(0, hit - A.progress(t, 2.15, 2.6)) * 0.95);
    const ti = A.progress(t, 2.2, 2.9, A.ease.out);
    title.material.opacity = ti; title.position.y = 1.05 - (1 - ti) * 0.15;
  },
};
