// Shot 13 (41.75-45.70) "สไลม์ถูกกำจัด และโอมได้รับอีเอ็กซ์พี... จำนวนมหาศาล!" : slime pops, EXP streams into Ohm
import * as THREE from 'three';
import { createDungeon } from '../../lib/dungeon.js';
import { createSlime } from '../../lib/monsters.js';
import { createBurst } from '../../lib/forms.js';
import { caveLights, camera, kf, XP, makeHud, comicText, popScale, motes } from './common.js';
const START = 41.75, L = (g) => g - START, POP = L(41.9), EXP = L(42.96);
export default {
  duration: 3.95, mood: 'mystery', bloom: 0.6,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'tunnel', torchLights: 4 });
    caveLights(scene, stage, lights, 'tunnel', [0, 0, 2]);
    const ohm = createOhm(); ohm.root.position.set(-1.2, 0, 6); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const slime = createSlime(); slime.root.position.set(0.8, 0, -2); scene.add(slime.root);
    const burst = createBurst(scene, { seed: 12 }), orbs = motes(scene, 150, { color: 0x7affb0, seed: 3 }), glow = motes(scene, 120, { color: 0xffe080, seed: 9 });
    const hud = makeHud(stage);
    const txt = hud.add(comicText('+999,999 EXP', { size: 110, color: '#ffe27a', stroke: '#3a1800', burst: null }), { x: 540, y: 1560, opacity: 0, z: 3 });
    return { d, ohm, slime, burst, orbs, glow, txt };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t);
    s.slime.set({ freeze: 1, eyes: 'shock', squash: kf(t, [[0, 0.3], [POP, 0.7]]), opacity: t < POP ? 1 : 0 });
    s.burst.update(t, POP, new THREE.Vector3(0.8, -1.5, -2), 0x7affb0, 0.8);
    const flow = kf(t, [[POP + 0.15, 0], [POP + 0.5, 1], [3.2, 1], [3.8, 0]]);
    s.orbs.update(t, { k: flow, mode: 'stream', src: [0.8, 1.4, -2], dst: [-1.2, 4.2, 6], size: 0.24 });
    s.glow.update(t, { k: kf(t, [[POP + 0.6, 0], [EXP, 1]]), mode: 'aura', center: [-1.2, 3.2, 6], radius: 1.9, height: 6, size: 0.18 });
    s.ohm.setPose(A.addPose(A.poseAt([[0, XP.shoutPower], [POP + 0.4, 'relaxed'], [EXP, 'shocked'], [3.95, 'shocked']], t), A.idle(t)));
    s.ohm.setExpression(t > EXP ? 'surprised' : 'serious', A.isBlinking(t));
    const p = popScale(t, EXP, { dur: 0.3 }); s.txt.set({ scale: p, opacity: Math.min(1, p * 2), y: 1560 + Math.max(0, t - EXP) * 20 });
    camera(cam, t, { pos: kf(t, [[0, [3.6, 4.0, -8]], [3.95, [2.8, 4.6, -5.5]]]), look: kf(t, [[0, [-0.6, 3.2, 4]], [3.95, [-1.0, 4.0, 5]]]), fov: 42, shakes: [{ t0: POP, amp: 0.1, dur: 0.3 }] });
  },
};
