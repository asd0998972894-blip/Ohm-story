// Shot 10 (33.00-35.25) "เขาพบกับ... สไลม์ตัวหนึ่ง" : a slime bounces out of the dark and lands in front of Ohm
import { createDungeon } from '../../lib/dungeon.js';
import { createSlime } from '../../lib/monsters.js';
import { caveLights, camera, kf } from './common.js';
const START = 33.0, L = (g) => g - START, LAND = L(34.05);
// hop arcs: [t0, t1, z0, z1, height]
const HOPS = [[0.0, 0.45, -22, -15, 2.5], [0.45, 0.95, -15, -8, 3.0], [LAND - 0.55, LAND, -8, -2, 3.6]];
export function slimeHop(t) {
  for (const [t0, t1, z0, z1, h] of HOPS) if (t >= t0 && t < t1) { const k = (t - t0) / (t1 - t0); return { z: z0 + (z1 - z0) * k, y: 4 * h * k * (1 - k), sq: -0.25 * Math.sin(Math.PI * k) }; }
  const after = t - LAND; return { z: -2, y: 0, sq: after >= 0 && after < 0.5 ? 0.6 * Math.exp(-after * 6) * Math.cos(after * 22) : 0 };
}
export default {
  duration: 2.25, mood: 'mystery', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'tunnel', torchLights: 4 });
    caveLights(scene, stage, lights, 'tunnel', [0, 0, 0]);
    const ohm = createOhm(); ohm.root.position.set(-2.4, 0, 7); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const slime = createSlime(); scene.add(slime.root);
    return { d, ohm, slime };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t);
    const h = slimeHop(t); s.slime.root.position.set(0.8, 0, h.z); s.slime.set({ y: h.y, squash: h.sq, wobbleT: t });
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [LAND - 0.1, 'relaxed'], [LAND + 0.15, 'alert']], t), A.idle(t)));
    s.ohm.setExpression(t > LAND ? 'surprised' : 'serious', A.isBlinking(t));
    camera(cam, t, { pos: kf(t, [[0, [2.6, 2.8, 14]], [2.25, [2.4, 2.5, 13]]]), look: kf(t, [[0, [0.5, 2.6, -10]], [LAND, [0.6, 1.8, -2]], [2.25, [0.6, 1.9, -2]]]), fov: 44, shakes: [{ t0: LAND, amp: 0.06, dur: 0.3 }] });
  },
};
