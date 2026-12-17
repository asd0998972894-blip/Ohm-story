// Shot 22 (82.90-90.90) "โอมได้รับฉายาใหม่... / ราชันแห่งเสียง... ฮัส! / ตั้งแต่นั้นมา ไม่มีใครกล้าดูถูกคลาสของเขาอีก"
// sunset: Ohm walks back into town, title ribbon, townspeople cheer then bow
import { createTown } from '../../lib/town.js';
import { createCrowd } from '../../lib/villager.js';
import { townLights, camera, kf, XP, walkAlong, makeHud, systemWindow, ribbon, popScale, laughBounce, faceLight, motes } from './common.js';
const START = 82.9, L = (g) => g - START, NEW = L(83.3), TITLE = L(86.43), BOW = L(87.6);
export default {
  duration: 8.0, mood: 'sunset', bloom: 0.45,
  setup({ scene, stage, lights, createOhm }) {
    const town = createTown(scene, { sky: 'sunset', lanternLights: 2 });
    townLights(scene, stage, lights, 'sunset', [0, 0, 14]);
    const ohm = createOhm(); scene.add(ohm.root);
    const pos = [];
    for (let i = 0; i < 7; i++) { const z = 4 + i * 3.1; pos.push([-4.3 - (i % 2) * 1.3, z, Math.PI / 2 + 0.25], [4.3 + ((i + 1) % 2) * 1.3, z + 1.2, -Math.PI / 2 - 0.25]); }
    const crowd = createCrowd(scene, pos, { seed: 61 });
    const fl = faceLight(scene, { color: 0xffd6b0, intensity: 10, distance: 14 });
    const glow = motes(scene, 120, { color: 0xffd880, seed: 6 });
    const hud = makeHud(stage);
    const win = hud.add(systemWindow({ title: 'SYSTEM', lines: [{ text: 'ได้รับฉายาใหม่!', size: 96, color: '#ffd84a' }], gold: true }), { x: 540, y: 1600, opacity: 0, z: 3 });
    const rc = ribbon('ราชันแห่งเสียง HUSS', { size: 90 }); const rib = hud.add(rc, { x: 540, y: 1580, opacity: 0, z: 4 }); rib.fit = Math.min(1, 1040 / rc.width);
    return { town, ohm, crowd, fl, glow, win, rib };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.town.update(t, { runeGlow: 0.5, lanternK: 1 });
    const moving = walkAlong(s.ohm, t, A, { from: [0, 22], to: [0, 10], t0: 0, t1: 6.2, speed: 0.95, base: A.POSES.victory });
    if (moving) s.ohm.setPose(A.addPose(A.walk(t, { speed: 0.95 }), { torso: [-0.06, 0, 0], head: [-0.1, 0, 0] }));
    s.ohm.setExpression(t > TITLE ? 'happy' : 'determined', A.isBlinking(t));
    const oz = s.ohm.root.position.z;
    s.fl.position.set(1.5, 5, oz - 4);
    s.glow.update(t, { k: kf(t, [[TITLE - 0.2, 0], [TITLE + 0.5, 1]]), mode: 'aura', center: [0, 3.4, oz], radius: 2.4, height: 7, size: 0.18 });
    s.crowd.forEach((v, i) => {
      const myT = BOW + (i % 5) * 0.08;
      let P;
      if (t < TITLE) P = A.addPose(A.POSES.relaxed, A.idle(t + v.phase));
      else if (t < myT) P = A.addPose(A.POSES.victory, laughBounce(t, v.phase, 1));
      else P = A.blendPose(A.POSES.victory, XP.bow, kf(t, [[myT, 0], [myT + 0.45, 1]]));
      v.setPose(P); v.setExpression(t < TITLE ? 'surprised' : t < myT ? 'laugh' : 'bow');
      v.root.rotation.y = v.root.rotation.y; // keep facing the street
    });
    const p1 = popScale(t, NEW, { dur: 0.3, tOut: TITLE - 0.2, outDur: 0.18 }); s.win.set({ scale: p1, opacity: Math.min(1, p1 * 2) });
    const p2 = popScale(t, TITLE, { dur: 0.4 }); s.rib.set({ scale: s.rib.fit * p2 * (1 + 0.01 * Math.sin(t * 6)), opacity: Math.min(1, p2 * 2) });
    camera(cam, t, { pos: [kf(t, [[0, 2.2], [8, 1.4]]), kf(t, [[0, 1.6], [8, 3.4]]), oz - kf(t, [[0, 15], [8, 13]])], look: [0, kf(t, [[0, 5.4], [8, 4.8]]), oz], fov: 50,
      shakes: [{ t0: TITLE, amp: 0.05, dur: 0.3 }] });
  },
};
