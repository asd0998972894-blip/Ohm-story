// Cast reference: Ohm (black) | Red (white) | Viewer (dark hoodie + neon accent). Everyone turns slowly:
// t=0 front, t=1 three-quarter, t=2 side, t=4 back. Stills: node render.mjs shots/lineup_cast.js out.png --still 0
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
const ANG = [[0, 0], [1, -0.7], [2, -Math.PI / 2], [4, Math.PI]];
const angAt = (t) => { for (let i = 0; i < ANG.length - 1; i++) { const [t0, a0] = ANG[i], [t1, a1] = ANG[i + 1]; if (t <= t1) return a0 + (a1 - a0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); } return ANG[ANG.length - 1][1]; };
export default {
  duration: 5, mood: 'studio',
  setup({ scene, createOhm, lib }) {
    lib.ground(scene, { size: 80, color: 0x2a2c36, studs: false });
    const ohm = createOhm(); const red = createRival(); const viewer = createViewer({ name: '@ชื่อคนดู', accent: VIEWER_ACCENTS.cyan });
    const cast = [red, ohm, viewer];
    cast.forEach((c, i) => { c.root.position.set((i - 1) * 4.6, 0, 0); scene.add(c.root); });
    return { cast };
  },
  update(t, { camera, actions: A, lib }, { cast }) {
    const ex = ['smirk', 'serious', 'determined'];
    cast.forEach((c, i) => { c.root.rotation.y = angAt(t); c.setPose(A.addPose(A.POSES.stand, A.idle(t + i))); c.setExpression(ex[i], false); });
    lib.cameraAt(camera, [[0, { pos: [0, 4.4, 24], look: [0, 3.6, 0], fov: 34 }]], t);
  },
};
