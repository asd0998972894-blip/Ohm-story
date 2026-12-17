// STUNNED: the soldiers freeze; even the commander steps back in shock. Wide over Ohm's shoulder, push to the commander.
import * as W from '../../lib/world.js';
import { dur, temple, army, palmMark, commanderWithFlame, HOLD, setCam, L3 } from './common.js';
export default {
  duration: dur(15), mood: 'mystery', bloom: 0.5,
  focusOn(t, ctx, s) { return s.hp; },
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, {});
    set.doorLight.intensity = 12;
    const { c, flame } = commanderWithFlame(scene, { z: 8.5 }); flame.update(0, 0);
    const a = army(scene, { rows: 2, cols: 3, z0: 10.5, dx: 4.2, dz: 3.2, torchIdx: [0, 5] });
    const ohm = createOhm(); ohm.root.position.set(0, 0, -3.7); scene.add(ohm.root);
    const mark = palmMark(ohm);
    return { ...set, c, a, ohm, mark, hp: new W.THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { dust, c, a, ohm, mark, hp }) {
    const freeze = A.progress(t, 0.8, 1.1, A.ease.out), step = A.progress(t, 1.4, 2.2, A.ease.inOut);
    a.list.forEach(({ s }, i) => { s.setPose(A.addPose(A.blendPose(HOLD, { ...HOLD, head: [-0.1, 0, 0], torso: [-0.12, 0, 0] }, freeze), A.idle(t + i, 1 - freeze * 0.8))); s.setExpression(freeze > 0.5 ? 'shocked' : 'angry'); });
    a.torches.forEach((f) => f.update(t));
    c.root.position.z = 8.5 + step * 1.3;
    c.setPose(A.addPose(A.blendPose(A.POSES.stand, { ...A.POSES.shocked, hipR: [0.4, 0, 0], kneeR: [0.2, 0, 0] }, step), { ...A.idle(t, 0.5), capeSway: step * 0.15 }));
    c.setExpression('shocked'); c.joints.head.getWorldPosition(hp);
    ohm.setPose(A.addPose({ shoulderL: [-0.9, -0.4, 0.1], elbowL: [-1.2, 0, 0], head: [-0.05, 0, 0] }, A.idle(t))); ohm.setExpression('determined', A.isBlinking(t)); mark.set(1.2, t);
    dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, dur(15), A.ease.inOut);
    setCam(camera, L3(A, [-3.4, 6.4, -8.5], [-1.8, 7.2, -1.0], k), L3(A, [0.5, 5.2, 9], [0, 7.4, 9.5], k), A.lerp(44, 34, k), t);
  },
};
