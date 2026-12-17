// Shot 03 (7.60-11.00) "และบางคนก็เป็น... นักฆ่าระดับเอส" : hooded assassin steps out of the shadow, gold S badge
import * as THREE from 'three';
import { createTown } from '../../lib/town.js';
import { createVillager } from '../../lib/villager.js';
import { townLights, camera, kf, XP, makeHud, rankBadge, popScale, glowSprite } from './common.js';
const START = 7.6, L = (g) => g - START, REVEAL = L(9.27);
export default {
  duration: 3.4, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const town = createTown(scene, { sky: 'sunset', lanternLights: 2 });
    townLights(scene, stage, lights, 'sunset', [-5, 0, -40]);
    lights.key.intensity = 1.8; lights.hemi.intensity = 0.8;
    const rimL = new THREE.SpotLight(0xff9a50, 60, 30, 0.5, 0.6, 1.2); rimL.position.set(-12, 9, -50); rimL.target.position.set(-5.5, 3, -42); scene.add(rimL, rimL.target);
    const face = new THREE.PointLight(0xffc89a, 6, 14, 1.6); face.position.set(-3, 6, -36); scene.add(face);
    const as = createVillager({ cls: 'assassin', eye: 0xc02020 }); scene.add(as.root);
    for (const sx of [-0.3, 0.3]) { const e = glowSprite(0xff3020, 0.5); e.position.set(sx, 0.8, 0.8); as.joints.head.add(e); }
    const glints = [glowSprite(0xffffff, 0.1), glowSprite(0xffffff, 0.1)]; glints.forEach((g) => scene.add(g));
    const hud = makeHud(stage);
    const badge = hud.add(rankBadge('S', { size: 150 }), { x: 790, y: 1380, opacity: 0, z: 3 });
    return { town, as, glints, badge, v: new THREE.Vector3() };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { lanternK: 1 });
    const z = kf(t, [[0, -44.5], [1.4, -41.5]]), x = kf(t, [[0, -7.6], [1.4, -5.2]]);
    s.as.root.position.set(x, 0, z); s.as.root.rotation.y = 0.35;
    const walking = t < 1.4 ? 1 : 0;
    s.as.setPose(walking ? A.walk(t, { speed: 0.9 }) : A.addPose(A.poseAt([[1.4, 'relaxed'], [REVEAL - 0.15, 'relaxed'], [REVEAL + 0.1, XP.daggers, (k) => 1 - Math.pow(1 - k, 3)], [3.4, XP.daggers]], t), A.idle(t, 0.5)));
    s.as.setExpression(t > REVEAL ? 'angry' : 'neutral', A.isBlinking(t));
    s.as.prop.forEach((d, i) => { d.children[0].getWorldPosition(s.v); s.glints[i].position.copy(s.v).add(new THREE.Vector3(0, 0.4, 0.3)); const g = Math.max(0, 1 - Math.abs(t - REVEAL - 0.15 - i * 0.08) * 5); s.glints[i].scale.setScalar(0.1 + g * 2.4); s.glints[i].material.opacity = g; });
    const p = popScale(t, REVEAL, { dur: 0.35 }); s.badge.set({ scale: p, opacity: Math.min(1, p * 1.5), rot: (1 - Math.min(1, p)) * 0.6 });
    camera(cam, t, { pos: kf(t, [[0, [-1.0, 4.2, -25]], [3.4, [-2.8, 4.8, -30]]]), look: kf(t, [[0, [-6, 3.8, -42]], [3.4, [-5.2, 4.6, -41.5]]]), fov: 38, shakes: [{ t0: REVEAL, amp: 0.08, dur: 0.3 }] });
  },
};
