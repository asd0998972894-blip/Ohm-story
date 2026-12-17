// Shot 11 (35.25-38.00) "โอมตะโกน... ฮัส! / สไลม์หยุดนิ่งทันที" : first HUSS ring, the slime freezes stiff
import { createDungeon } from '../../lib/dungeon.js';
import { createSlime } from '../../lib/monsters.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, camera, kf, XP, makeHud, comicText, popScale, motes } from './common.js';
const START = 35.25, L = (g) => g - START, HUSS = L(35.4), FREEZE = L(36.35);
export default {
  duration: 2.75, mood: 'mystery', bloom: 0.55,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'tunnel', torchLights: 4 });
    caveLights(scene, stage, lights, 'tunnel', [0, 0, 2]);
    const ohm = createOhm(); ohm.root.position.set(-1.2, 0, 6); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const slime = createSlime(); slime.root.position.set(0.8, 0, -2); scene.add(slime.root);
    const waves = createSoundWaves(scene), frost = motes(scene, 90, { color: 0xcfeeff, seed: 7 });
    const hud = makeHud(stage);
    const txt = hud.add(comicText('HUSS!', { size: 170 }), { x: 560, y: 1680, opacity: 0, z: 3 });
    return { d, ohm, slime, waves, frost, txt };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t);
    s.ohm.setPose(A.addPose(A.poseAt([[0, 'alert'], [HUSS - 0.12, XP.shoutPower, (x) => 1 - Math.pow(1 - x, 3)], [HUSS + 0.8, XP.shoutPower], [1.6, 'alert'], [2.75, 'alert']], t), A.idle(t, 0.5)));
    s.ohm.setExpression(t > HUSS - 0.1 && t < HUSS + 0.8 ? 'shout' : t > 1.6 ? 'surprised' : 'determined', A.isBlinking(t));
    s.waves.update(t, [{ t0: HUSS, pos: [-1.0, 5.3, 5.0], dir: [0.25, -0.35, -1], power: 0.8 }]);
    const fz = kf(t, [[FREEZE - 0.05, 0], [FREEZE + 0.2, 1]]);
    s.slime.set({ wobbleT: t, freeze: fz, eyes: t > HUSS + 0.3 ? 'shock' : 'normal', squash: t > HUSS + 0.25 && t < HUSS + 0.6 ? 0.25 * Math.sin((t - HUSS - 0.25) * 9) : 0 });
    s.frost.update(t, { k: fz * kf(t, [[FREEZE, 1], [2.75, 0.4]]), mode: 'aura', center: [0.8, 1.5, -2], radius: 2.0, height: 3, size: 0.14 });
    const p = popScale(t, HUSS, { dur: 0.2, tOut: HUSS + 0.75, outDur: 0.2 }); s.txt.set({ scale: p, opacity: Math.min(1, p * 2), rot: -0.12 });
    const whip = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);
    camera(cam, t, { pos: kf(t, [[0, [2.6, 5.0, -0.6]], [0.85, [2.4, 5.0, 0.0]], [FREEZE - 0.05, [4.8, 3.4, 7.2], whip], [2.75, [4.4, 3.2, 6.4]]]),
      look: kf(t, [[0, [-1.2, 4.9, 6]], [0.85, [-1.2, 5.0, 6]], [FREEZE - 0.05, [0.8, 1.6, -2], whip]]), fov: kf(t, [[0, 40], [FREEZE, 38]]), shakes: [{ t0: HUSS, amp: 0.1, dur: 0.35 }, { t0: FREEZE, amp: 0.05, dur: 0.25 }] });
  },
};
