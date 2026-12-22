// Test: the house-sized dragon (lib/dragon.js) in all its states: asleep as rock, awake, roar, bow, open mouth, cry, sit, fly.
import * as T from '../lib/toonworld.js';
import { createDragon, DRAGON, mixState } from '../lib/dragon.js';

const LIST = [
  ['sleep', {}], ['crouch', {}], ['stand', {}], ['roar', {}], ['bow', { jaw: 0.9, tilt: 0.3 }], ['bow', { tilt: -0.9, wet: 1, smile: 0.35 }],
  ['sit', { smile: 0.6 }], ['fly', {}], ['stand', { hr: [0.1, 1.1, 0] }], ['sleep', { crust: 0.5, lid: 0.3 }], ['fly', {}], ['sit', { lid: 0.9 }],
];
const CAM = [
  [[14, 9, 52], [3, 4, 4]], [[24, 12, 46], [0, 6, 4]], [[30, 14, 52], [0, 12, 0]], [[10, 6, 62], [0, 18, 0]], [[7, 4, 48], [0, 5, 18]], [[5, 5, 42], [0, 4.6, 20]],
  [[26, 14, 50], [0, 12, 0]], [[30, 34, 62], [0, 20, -4]], [[46, 14, 14], [0, 12, 2]], [[24, 5, 30], [14, 3, 13]], [[16, 46, -62], [0, 20, -8]], [[-52, 14, 2], [0, 10, 0]],
];
export default {
  duration: LIST.length, mood: 'day', bloom: 0.35,
  setup({ scene, stage, createOhm, lights }) {
    T.toonLighting(stage, lights, 'day'); T.toonSky(scene, { mode: 'day', cloudCover: 0.38 }); T.toonGround(scene, { mode: 'day' });
    const d = createDragon(); scene.add(d.root, d.tears);
    const ohm = createOhm(); ohm.root.position.set(-9, 0, 24); scene.add(ohm.root);
    return { d, ohm };
  },
  update(t, { camera }, { d, ohm }) {
    T.tick(t); const i = Math.min(LIST.length - 1, Math.floor(t)), [name, o] = LIST[i];
    d.root.position.set(0, name === 'fly' ? 20 : 0, 0);
    d.set({ ...DRAGON[name], ...o }, t); d.cry(o.wet ? 1 : 0, t);
    ohm.setPose({}); ohm.setExpression('surprised');
    camera.fov = 40; camera.position.set(...CAM[i][0]); camera.lookAt(...CAM[i][1]); camera.updateProjectionMatrix();
  },
};
