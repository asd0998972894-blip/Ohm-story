// Test: the townsfolk (lib/villager.js): knight, strongman (before / after his trousers rip), wizard (before / after the fire) and 13 villagers.
import * as T from '../lib/toonworld.js';
import { createVillager, createKnight, createStrongman, createWizard, TOWNSFOLK, VILLAGER_EXPRESSIONS } from '../lib/villager.js';
export default {
  duration: 6, mood: 'day', bloom: 0.35,
  setup({ scene, stage, createOhm, lights }) {
    T.toonLighting(stage, lights, 'day'); T.toonSky(scene, { mode: 'day' }); T.toonGround(scene, { mode: 'day' });
    const all = [createKnight(), createStrongman(), createStrongman(), createWizard(), createWizard(), ...TOWNSFOLK.map((o) => createVillager(o))];
    all[2].rip(true); all[4].burn(true);
    all.forEach((v, i) => { v.root.position.set(((i % 6) - 2.5) * 5.2, 0, -Math.floor(i / 6) * 8); v.root.rotation.y = 0.25; scene.add(v.root); });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 7); scene.add(ohm.root);
    return { all, ohm };
  },
  update(t, { camera, actions: A }, { all, ohm }) {
    T.tick(t); const poses = ['relaxed', 'victory', 'wave', 'shocked', 'thinking', 'pointFwd'];
    all.forEach((v, i) => { v.setPose(A.addPose(t < 3 ? A.POSES[poses[(i + Math.floor(t)) % 6]] : A.walk(t + i, { run: t > 4 }), A.idle(t + i))); v.setExpression(VILLAGER_EXPRESSIONS[(i + Math.floor(t * 2)) % 9]); });
    ohm.setPose(A.POSES.relaxed); ohm.setExpression('neutral');
    const a = [[-9, 7, 26, -9, 3, 0], [9, 7, 26, 9, 3, 0], [0, 9, 20, 0, 3, -8], [0, 9, 14, 0, 3, -16], [-14, 5, 14, -8, 3, 0], [0, 14, 40, 0, 2, -6]][Math.floor(t)];
    camera.fov = 38; camera.position.set(a[0], a[1], a[2]); camera.lookAt(a[3], a[4], a[5]); camera.updateProjectionMatrix();
  },
};
