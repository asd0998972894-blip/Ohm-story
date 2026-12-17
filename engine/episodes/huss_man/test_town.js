import { createTown } from '../../lib/town.js';
import { createVillager, createCrowd } from '../../lib/villager.js';
export default {
  duration: 4, mood: 'day', bloom: 0.3,
  setup({ scene, createOhm, lights }) {
    const town = createTown(scene, {});
    lights.key.position.set(14, 22, 12);
    const ohm = createOhm(); ohm.root.position.set(0, 0.5, 0); scene.add(ohm.root);
    const sw = createVillager({ cls: 'sword', shirt: 0x2f5d8a }); sw.root.position.set(-4, 0, 5); scene.add(sw.root);
    const mg = createVillager({ cls: 'mage', shirt: 0x5a3a8a }); mg.root.position.set(4, 0, 5); scene.add(mg.root);
    const as = createVillager({ cls: 'assassin' }); as.root.position.set(7, 0, 2); scene.add(as.root);
    const crowd = createCrowd(scene, [[-7, 8, 0.4], [-9, 3, 0.9], [8, 9, -0.4]], { seed: 3 });
    return { town, ohm, sw, mg, as, crowd };
  },
  update(t, { camera, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.8 });
    s.ohm.setPose(A.addPose(A.POSES.relaxed, A.idle(t)));
    s.sw.setExpression('laugh'); s.mg.setExpression('happy');
    camera.position.set(3, 6, 24 - t); camera.lookAt(0, 3.5, 0); camera.fov = 40; camera.updateProjectionMatrix();
  },
};
