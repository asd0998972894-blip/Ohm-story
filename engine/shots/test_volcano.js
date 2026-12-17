import * as T from '../lib/toonworld.js';
export default {
  duration: 4, mood: 'danger', bloom: 0.7,
  setup({ scene, stage, lights }) {
    T.toonLighting(stage, lights, 'storm');
    T.toonSky(scene, { mode: 'storm', swirl: 0.6, cloudCover: 0.6, stars: false });
    const K = T.kingdom(scene, { mode: 'night', sky: false, houses: 260, trees: 250 });
    const V = T.volcano(scene, { x: 0, z: -330 });
    return { K, V };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.V.update(t, { erupt: 0.5 });
    lib.cameraAt(camera, [[0, { pos: [0, 40, 420], look: [0, 200, -900], fov: 55 }], [4, { pos: [0, 50, 380], look: [0, 210, -900], fov: 55 }]], t);
  },
};
