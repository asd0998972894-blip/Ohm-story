// Cover plate for this episode: Ohm with the glowing sword, and what he has not looked at yet standing right behind him.
//   node render.mjs episodes/sword_in_stone/thumb.js plate.png --still 0       (the title is added in episodes/.../thumbnail/thumb.html)
import episode from './episode.js';
import * as T from '../../lib/toonworld.js';
import { A, V, DRAGON, THREE } from './kit.js';

export default {
  ...episode,
  update(time, ctx, { k }) {
    const now = 70.4; T.tick(now); k.start(now, 70, 71); k.reset(); const { c, w, fx } = k;
    k.light('storm'); k.face = 1.05; w.sign.visible = false; w.hill.hide(); w.shadow(0, 18, 26);
    k.dragon({ ...DRAGON.stand, y: 8.6, pitch: 0.04, head: [1.75, 12.2, 17], hr: [0.32, -0.12, 0.04], tilt: 0.75, pupil: 0.06, glow: 0.9, wing: 1, lift: 0.42, jaw: 0.66, ear: -0.4 }, { x: 0.2, z: -1.5 });
    const x = -0.05, z = 25, g = V(x - 1.95, 4.75, z + 0.75); c.put(c.ohm, x, z, { ry: 0.08, pose: { ...A.POSES.relaxed, torso: [-0.03, 0, 0.03], head: [0.0, 0.1, 0.07], shoulderL: [-0.35, 0, 0.55], elbowL: [-1.0, 0, 0] }, expr: 'surprised', t: now, idle: 0 });
    w.sword.at(g, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0.45, 0.1))); c.reach(c.ohm, 'R', g);
    fx.ray(g.x - 0.25, g.y + 2.6, g.z - 1.0, 8, 0.3, 0.3, 0x9fdcff); fx.star(now - 0.16, g.x - 0.42, g.y + 4.6, g.z + 0.6, { size: 2.6, life: 0.5 });
    k.cam([[0, [0.2, 3.2, 38.6], [0.1, 10.6, 18], 47.5], [9, [0.2, 3.2, 38.6], [0.1, 10.6, 18], 47.5]], { hand: 0 });
    k.fx.end();
  },
};
