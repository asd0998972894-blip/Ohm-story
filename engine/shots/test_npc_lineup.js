// Character lineup (render landscape to check designs): node render.mjs shots/test_npc_lineup.js out.png --still 1 --w 1920 --h 1080
// Ohm in the middle, the four named NPCs and a few random crowd members around him.
import * as C from '../lib/city.js';
import { createNPC, randomNPC, NPC_PRESETS } from '../lib/npc.js';

export default {
  duration: 2,
  mood: 'mystery',
  bloom: 0.35,
  setup({ scene, stage, createOhm, lights }) {
    C.cityAtmosphere(stage, lights, { preset: 'golden', sunDir: [0.6, 0.35, 1], shadowCenter: [0, 0, 0], shadowSize: 25 });
    C.cobbleStreet(scene, { zFrom: 40, zTo: -60 });
    const b = C.createBatch();
    C.cityRow(b, scene, { side: 1, x: 15, zFrom: 30, zTo: -60, seed: 2 }); C.cityRow(b, scene, { side: -1, x: 15, zFrom: 30, zTo: -60, seed: 5 });
    b.flush(scene);
    const list = [createNPC(randomNPC(3)), createNPC(NPC_PRESETS.volt), createNPC(NPC_PRESETS.blaze), createOhm(), createNPC(NPC_PRESETS.skye), createNPC(NPC_PRESETS.pip), createNPC(randomNPC(11))];
    const faces = ['smile', 'smirk', 'smile', 'serious', 'smile', 'neutral', 'happy'];
    list.forEach((c, i) => { c.root.position.set((i - 3) * 3.6, 0, i === 3 ? 0.8 : 0); c.root.rotation.y = (i - 3) * -0.08; c.setExpression(faces[i]); scene.add(c.root); });
    return { list };
  },
  update(t, { camera, actions: A }, { list }) {
    list.forEach((c, i) => c.setPose(A.addPose(A.POSES.relaxed, A.idle(t + i))));
    camera.position.set(0, 4.2, 27); camera.fov = 30; camera.updateProjectionMatrix(); camera.lookAt(0, 3.4, 0);
  },
};
