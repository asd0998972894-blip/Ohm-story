import { createDungeon } from '../../lib/dungeon.js';
import { createSlime, createBoss } from '../../lib/monsters.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, XP } from './common.js';
const KIND = 'entrance';
export default {
  duration: 3, mood: KIND === 'chamber' ? 'danger' : 'mystery', bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const d = createDungeon(scene, { kind: KIND });
    caveLights(scene, stage, lights, KIND);
    const ohm = createOhm(); scene.add(ohm.root);
    const slime = createSlime(); slime.root.position.set(3, 0, -5); scene.add(slime.root);
    let boss = null; if (KIND === 'chamber') { boss = createBoss(); boss.root.position.set(0, 0, -16); scene.add(boss.root); }
    const waves = createSoundWaves(scene);
    ohm.root.rotation.y = KIND === 'entrance' ? Math.PI : 0;
    return { d, ohm, slime, boss, waves };
  },
  update(t, { camera, actions: A }, s) {
    s.d.update(t);
    s.ohm.setPose(A.addPose(XP.shoutPower, A.idle(t))); s.ohm.setExpression('shout');
    s.slime.set({ wobbleT: t });
    if (s.boss) { s.boss.setJaw(0.6); s.boss.setEyes(1, t); }
    s.waves.update(t, [{ t0: 0.8, pos: [0, 5.2, 0.9], dir: [0.3, 0, -1], power: 1 }]);
    if (KIND === 'entrance') { camera.position.set(2, 4, 14); camera.lookAt(0, 4, -8); }
    else if (KIND === 'tunnel') { camera.position.set(3, 4, 10); camera.lookAt(0, 4, -6); }
    else { camera.position.set(4, 5, 16); camera.lookAt(0, 8, -12); }
    camera.fov = 45; camera.updateProjectionMatrix();
  },
};
