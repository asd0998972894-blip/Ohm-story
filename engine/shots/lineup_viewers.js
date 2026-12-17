// Viewer variants: one template, each real viewer gets their own accent colour, skin, hair and @name tag.
import { createViewer, VIEWER_ACCENTS as A, VIEWER_SKINS as S } from '../lib/viewer.js';
export default {
  duration: 2, mood: 'studio',
  setup({ scene, lib }) {
    lib.ground(scene, { size: 80, color: 0x2a2c36, studs: false });
    const vs = [
      createViewer({ name: '@mint', accent: A.green, skin: S.light, hair: 0x2a1a12 }),
      createViewer({ name: '@ploy', accent: A.pink, skin: S.medium, hair: 0x5a3020 }),
      createViewer({ name: '@boss', accent: A.yellow, skin: S.tan, hair: 0x101010 }),
      createViewer({ name: '@nine', accent: A.purple, skin: S.light, hair: 0xb8b0a8 }),
    ];
    vs.forEach((v, i) => { v.root.position.set((i - 1.5) * 4.2, 0, 0); v.root.rotation.y = (i - 1.5) * -0.12; scene.add(v.root); });
    return { vs };
  },
  update(t, { camera, actions: Ac, lib }, { vs }) {
    const ex = ['happy', 'determined', 'smirk', 'surprised'];
    vs.forEach((v, i) => { v.setPose(Ac.addPose(Ac.POSES.stand, Ac.idle(t + i))); v.setExpression(ex[i]); });
    lib.cameraAt(camera, [[0, { pos: [0, 4.6, 27], look: [0, 3.8, 0], fov: 34 }]], t);
  },
};
