// s03 Ohm walks up the road toward the town gate; crane up to the name sign "เดย์ฟอลล์".
import * as C from './common.js';
import * as N from '../../lib/nature.js';
import { dur } from './timeline.js';
const Z0 = 84, SPEED = 3.0;
export default {
  duration: dur('s03'), mood: 'sunset', bloom: 0.45,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'sunset' });
    const r = ctx.lib.rng(9), pos = [];
    for (let i = 0; i < 90; i++) { const x = (r() < 0.5 ? -1 : 1) * (18 + r() * 60), z = 64 + r() * 80; pos.push([x, z]); }
    N.forest(ctx.scene, { positions: pos, seed: 4, kind: 'pine', leaf: 0x2a4a2a, leafVary: 0x4a5a30, variants: 3, scale: [1.2, 2.0] });
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.rotation.y = Math.PI;
    const dust = ctx.lib.particles(ctx.scene, { count: 300, area: 30, height: 10, color: 0xffd0a0, size: 0.07 });
    C.shadowFocus(ctx.lights, 0, 70, town.L);
    return { town, ohm, dust };
  },
  update(t, { camera, actions: A }, { town, ohm, dust }) {
    N.tick(t); dust.update(t, { drift: 0.4 }); dust.points.position.set(0, 0, 70);
    town.tower.setTime(6.8 + t / 3600);
    const z = Z0 - t * SPEED; ohm.root.position.set(0.5, 0, z);
    ohm.setPose(A.addPose(A.walk(t, { speed: 0.95 }), { head: [-0.1 - A.progress(t, 5, 7.5) * 0.25, 0, 0] }));
    ohm.setExpression('serious', A.isBlinking(t));
    C.camTrack(camera, A, [
      [0, [2.6, 2.4, Z0 + 9], [0, 15, 40], 62],
      [4.5, [2.2, 2.6, Z0 - 4.5 * SPEED + 10], [0, 17, 30], 62],
      [dur('s03'), [1.5, 5.5, Z0 - dur('s03') * SPEED + 10], [0, 22.5, 60], 52],
    ], t, 0.7);
  },
};
