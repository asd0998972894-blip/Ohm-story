// Scene 10 (the dragon wakes): the volcano behind the castle town erupts and the ancient black dragon climbs out,
// spreads its wings over the sky and flies over the burning town. People in the plaza look up in fear and run.
// VO: s10a "แต่ในวันที่มังกรโบราณ... ตื่นจากการหลับใหล"  s10b "เมืองทั้งเมืองกลับตกอยู่ในอันตราย"  s10c "และไม่มีใคร... หยุดมันได้"
// A  wide from the town edge: the dragon rises from the glowing crater, wings open, roar
// B  low in the plaza looking up: townsfolk freeze / run (rule 9 spacing), the dragon passes overhead, fires
// C  high wide over the burning town: the dragon flies straight at us and roars
import * as T from '../../lib/toonworld.js';
import { dragon } from '../../lib/monsters.js';
import { createNPC, crowd } from '../../lib/npc.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, cue } from './common.js';

const C = CUES.shot10, D = DUR.shot10;
const CUT1 = cue(C, 's10b').t - 0.2, CUT2 = cue(C, 's10c').t - 0.15;

export default {
  duration: D, mood: 'danger', bloom: 0.75,
  setup({ scene, stage, lights, camera }) {
    T.toonLighting(stage, lights, 'storm');
    T.toonSky(scene, { mode: 'storm', swirl: 0.7, swirlDir: [0, 0.6, -1], cloudCover: 0.62, speed: 1.6, stars: false });
    const K = T.kingdom(scene, { mode: 'night', sky: false, seed: 2, mist: false });
    const V = T.volcano(scene, { x: 0, z: -330 });
    const Dg = dragon(scene, { scale: 10 }); Dg.root.rotation.order = 'YXZ';
    // fires on houses near the plaza and along the avenue
    const spots = K.town.spots.filter(([x, z]) => Math.hypot(x, z) < 70 && Math.hypot(x, z) > 24).filter((_, i) => i % 3 === 0).slice(0, 14);
    const fires = spots.map(([x, z], i) => T.toonFire(scene, { x: x * 3, z: z * 3, y: 4, scale: 5 + (i % 3), seed: i + 4 }));
    const folk = crowd(scene, createNPC, { count: 14, center: [0, 8], area: [80, 60], dur: D, seed: 31, minGap: 4.5, walkFrac: 0.55, kinds: ['villager', 'villager', 'warrior', 'adventurer', 'mage'] });
    const { subs } = hudFor(stage, camera, C);
    return { K, V, Dg, fires, folk, subs };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.V.update(t, { erupt: A.progress(t, 0, 1.2) });
    s.fires.forEach((f, i) => { f.update(t + i); f.group.visible = t > CUT1 - 0.5; });
    const lookUp = { head: [-0.5, 0, 0], torso: [-0.1, 0, 0], shoulderL: [-0.4, 0, 0.3], shoulderR: [-0.4, 0, -0.3], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0] };
    s.folk.update(t, A, { expr: 'scared', over: lookUp, run: true });
    const Dg = s.Dg;
    if (t < CUT1) {
      const rise = A.progress(t, 0.1, 2.4, A.ease.out);
      Dg.root.scale.setScalar(10);
      Dg.root.position.set(0, 270 + rise * 95, -990); Dg.root.rotation.set(-0.15 * (1 - rise), 0, 0);
      Dg.update(t, { spread: A.progress(t, 1.0, 2.6, A.ease.out), flap: 0.4 * A.progress(t, 1.6, 2.4), roar: A.progress(t, 2.3, 2.7) * (1 - A.progress(t, 3.3, 3.8)), core: 0.25, look: Math.sin(t * 0.5) * 0.1 });
      lib.cameraAt(camera, [[0, { pos: [40, 70, 300], look: [0, 330, -990], fov: 42 }], [CUT1, { pos: [36, 66, 250], look: [0, 350, -990], fov: 42 }]], t, A.ease.linear);
    } else if (t < CUT2) {
      const u = (t - CUT1) / (CUT2 - CUT1);
      Dg.root.scale.setScalar(4.5);
      Dg.root.position.set(-160 + 320 * u, 115, -70 + 20 * u); Dg.root.rotation.set(0.55, Math.PI / 2, 0.1);
      Dg.update(t, { spread: 1, flap: 1, roar: 0, core: 0.25, look: -0.2 });
      lib.cameraAt(camera, [[CUT1, { pos: [4, 5, 50], look: [-10, 34, -40], fov: 62 }], [CUT2, { pos: [-2, 5, 46], look: [12, 36, -40], fov: 62 }]], t, A.ease.linear);
    } else {
      const u = (t - CUT2) / (D - CUT2);
      Dg.root.scale.setScalar(5);
      Dg.root.position.set(-20 + 20 * u, 120 - 15 * u, -420 + 330 * u); Dg.root.rotation.set(0.6, 0, 0);
      Dg.update(t, { spread: 1, flap: 1 - 0.6 * A.progress(t, CUT2 + 1.4, CUT2 + 2.0), roar: A.progress(t, CUT2 + 1.4, CUT2 + 1.8), breath: A.progress(t, CUT2 + 1.6, CUT2 + 2.2) * 0.8, core: 0.25 });
      lib.cameraAt(camera, [[CUT2, { pos: [30, 70, 210], look: [0, 50, -150], fov: 48 }], [D, { pos: [26, 64, 190], look: [0, 75, -120], fov: 48 }]], t, A.ease.linear);
    }
    const roarShake = t > CUT2 + 1.4 ? 0.8 : t > 2.4 && t < CUT1 ? 0.6 : 0;
    camera.position.x += Math.sin(t * 61) * roarShake; camera.position.y += Math.cos(t * 47) * roarShake * 0.7;
    s.subs(t);
  },
};
