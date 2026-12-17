// Shot 16 (55.75-59.25) "เขาก็พบกับ... บอสยักษ์ ที่มีพลังระดับเอส" : the giant rises, eyes ignite, tilt up feet -> head, S RANK
import { createDungeon } from '../../lib/dungeon.js';
import { createBoss } from '../../lib/monsters.js';
import { caveLights, camera, kf, makeHud, rankBadge, popScale, faceLight } from './common.js';
import { CROUCH } from './shot15.js';
const START = 55.75, L = (g) => g - START, EYES = L(56.99);
export default {
  duration: 3.5, mood: 'danger', bloom: 0.6,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 4]);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 15); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const boss = createBoss(); boss.root.position.set(0, 0, -8); scene.add(boss.root);
    const bl = faceLight(scene, { color: 0xff7a4a, intensity: 30, distance: 30 }); bl.position.set(0, 7, 4);
    const hud = makeHud(stage);
    const badge = hud.add(rankBadge('S', { size: 210, color: '#ff6a4a', ring: '#ff3a1a', sub: 'RANK' }), { x: 790, y: 1600, opacity: 0, z: 3 });
    return { d, ohm, boss, badge };
  },
  update(t, { camera: cam, actions: A }, s) {
    const up = kf(t, [[0, 0], [1.3, 1]]);
    const P = A.blendPose(CROUCH, { shoulderL: [-0.1, 0, 0.25], shoulderR: [-0.1, 0, -0.25], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.05, 0, 0], torso: [0.05, 0, 0] }, up);
    s.boss.setPose(A.addPose(P, { torso: [Math.sin(t * 1.5) * 0.015, 0, 0] }));
    const ek = kf(t, [[EYES - 0.05, 0.03], [EYES + 0.18, 1]]); s.boss.setEyes(ek, t);
    s.d.update(t, { lavaK: 0.35 + ek * 0.65, dustFall: 0.25 });
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [EYES, 'alert']], t), A.idle(t)));
    s.ohm.setExpression(t > EYES ? 'scared' : 'serious', A.isBlinking(t));
    const p = popScale(t, EYES + 0.08, { dur: 0.35 }); s.badge.set({ scale: p, opacity: Math.min(1, p * 2) });
    camera(cam, t, { pos: kf(t, [[0, [3.5, 2.0, 25]], [3.5, [3.0, 3.5, 23]]]), look: kf(t, [[0, [0, 2.5, -8]], [1.6, [0, 14, -8]], [3.5, [0, 15, -8]]]), fov: 50,
      shakes: [{ t0: EYES, amp: 0.1, dur: 0.4 }] });
  },
};
