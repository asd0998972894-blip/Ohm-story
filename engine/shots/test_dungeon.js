// Test: dungeon gate (t<2) is a separate test; this one: dungeon hall + golem + slime + bat.
import * as T from '../lib/toonworld.js';
import { golem, slime, bat } from '../lib/monsters.js';
export default {
  duration: 4, mood: 'mystery', bloom: 0.7,
  setup({ scene, stage, lights, createOhm }) {
    T.toonLighting(stage, lights, 'dungeon');
    const Hh = T.dungeonHall(scene);
    const Gm = golem(scene, { scale: 1.6 }); Gm.root.position.set(0, 0, -20);
    const S = slime(scene, { color: 0x5aff8a, scale: 1.5 }); S.root.position.set(-14, 0, 0);
    const Bt = bat(scene, { scale: 1.5 }); Bt.root.position.set(12, 8, 0);
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.set(0, 0, 14); ohm.root.rotation.y = Math.PI;
    return { Hh, Gm, S, Bt, ohm };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.Hh.tick(t); s.Gm.update(t, { core: 1, smash: A.progress(t, 1, 2) }); s.S.update(t, { hop: 1 }); s.Bt.update(t, { flap: 1 });
    s.ohm.setPose(A.addPose(A.POSES.fightReady, A.idle(t)));
    lib.cameraAt(camera, [[0, { pos: [10, 10, 44], look: [0, 10, -10], fov: 50 }], [4, { pos: [-10, 12, 40], look: [0, 10, -10], fov: 50 }]], t);
  },
};
