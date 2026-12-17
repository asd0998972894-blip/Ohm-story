// Shot 02 (4.45-7.60) "บางคนเป็นนักดาบ / บางคนเป็นนักเวท" : truck right past a swordsman (swing) and a mage (spell)
import * as THREE from 'three';
import { createTown } from '../../lib/town.js';
import { createVillager, createCrowd } from '../../lib/villager.js';
import { createBurst } from '../../lib/forms.js';
import { townLights, camera, kf, XP, iconSprite, motes, glowSprite } from './common.js';
const START = 4.45, L = (g) => g - START, SWING = L(4.6), CAST = L(6.1);
export default {
  duration: 3.15, mood: 'day', bloom: 0.45,
  setup({ scene, stage, lights }) {
    const town = createTown(scene, { sky: 'day', lanternLights: 0 });
    townLights(scene, stage, lights, 'day', [1, 0, 4]);
    const sw = createVillager({ cls: 'sword', shirt: 0x2f5d8a, hair: 0x6a3a1a, hairStyle: 1 }); sw.root.position.set(-3, 0, 4); sw.root.rotation.y = 0.5; scene.add(sw.root);
    const mg = createVillager({ cls: 'mage', shirt: 0x4a2a7a, hair: 0x8a8a8a, hairStyle: 2, skin: 0xe0a47e }); mg.root.position.set(5, 0, 3); mg.root.rotation.y = -0.4; scene.add(mg.root);
    for (const [v, e] of [[sw, '⚔️'], [mg, '🔮']]) { const ic = iconSprite(e, { size: 1.3 }); ic.position.y = 7.6; v.root.add(ic); }
    const crowd = createCrowd(scene, [[-8, -4, 0.6], [9, -6, -0.5], [1, -10, 0], [-5, -14, 0.3]], { seed: 21 });
    const burst = createBurst(scene, { seed: 4 }); const trail = glowSprite(0xfff0c0, 1); scene.add(trail);
    const magic = motes(scene, 120, { color: 0x6ad0ff });
    return { town, sw, mg, crowd, burst, trail, magic, tip: new THREE.Vector3(), orbW: new THREE.Vector3() };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t);
    s.sw.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [SWING - 0.35, XP.swordSwing0], [SWING + 0.15, XP.swordSwing1, (x) => 1 - Math.pow(1 - x, 4)], [2.6, XP.swordSwing1], [3.15, 'fightReady']], t), A.idle(t, 0.6)));
    s.sw.setExpression(t > SWING - 0.4 ? 'angry' : 'neutral', A.isBlinking(t));
    s.sw.prop.children[0].getWorldPosition(s.tip);
    const tr = Math.max(0, 1 - Math.abs(t - SWING) * 4); s.trail.position.copy(s.tip); s.trail.scale.setScalar(0.2 + tr * 2.2); s.trail.material.opacity = tr;
    s.mg.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [CAST - 0.4, 'relaxed'], [CAST, XP.staffUp, (x) => 1 - Math.pow(1 - x, 3)], [3.15, XP.staffUp]], t), A.idle(t, 0.6)));
    s.mg.setExpression(t > CAST ? 'happy' : 'neutral', A.isBlinking(t, 2));
    s.mg.orb.getWorldPosition(s.orbW);
    s.mg.orb.material.emissiveIntensity = 2 + (t > CAST ? 4 * Math.max(0, 1 - (t - CAST) * 1.5) : 0);
    s.burst.update(t, CAST + 0.05, s.orbW.clone().setY(s.orbW.y - 1.5), 0x6ad0ff, 0.5);
    s.magic.update(t, { k: t > CAST ? 1 : 0, mode: 'aura', center: s.orbW.toArray(), radius: 1.2, height: 3, size: 0.18 });
    s.crowd.forEach((v, i) => { v.setPose(A.addPose(A.POSES.relaxed, A.idle(t + i))); v.setExpression('neutral', A.isBlinking(t, i + 4)); });
    camera(cam, t, { pos: kf(t, [[0, [-6.5, 4.6, 15]], [3.15, [7.5, 5.0, 15]]], (x) => x), look: kf(t, [[0, [-3, 4.2, 3]], [3.15, [5, 5.0, 2.5]]], (x) => x), fov: 40 });
  },
};
