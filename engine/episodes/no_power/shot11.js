// S11 18.33-20.88 "คริสตัล ไม่ส่องแสงเลย" : the crystal goes dark under Ohm's hand, the beam dies.
// Foreshadowing: every plaza lamp blinks off for a second (18.6 -> 19.6), then back on. Ohm looks at his hand.
import * as W from './common.js';
const { C, A } = W;
const OZ = W.PLAZA[1] + 4.4;

export default {
  duration: 2.55, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -98], shadowSize: 22, plazaFocus: [0, -92], plazaLights: 3, lampLights: 1 });
    const ohm = createOhm(); ohm.root.position.set(0.3, W.stepY(4.4), OZ); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const side = [W.createNPC(W.NPC_PRESETS.blaze), W.createNPC(W.NPC_PRESETS.skye), W.createNPC(W.NPC_PRESETS.volt)];
    [[-5.2, -98.6, 1.1], [5.0, -99.4, -1.2], [-2.6, -90.4, 2.6]].forEach(([x, z, r], i) => { side[i].root.position.set(x, W.stepY(W.plazaR(x, z)), z); side[i].root.rotation.y = r; scene.add(side[i].root); });
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    return { city, ohm, side, people };
  },
  update(t, ctx, { city, ohm, side, people }) {
    const T = t + 18.33; city.tick(T);
    // crystal stutters and dies
    const dim = A.progress(t, 0.05, 0.55, A.ease.in);
    const stutter = t < 0.55 ? (W.hash01(Math.floor(t * 20)) > 0.5 ? 1 : 0.6) : 1;
    city.crystal.setIntensity(A.lerp(1, 0.03, dim) * stutter);
    C.setCityPower(W.flick(t, 0.27, 1, 0, 0.2, 2) * (t > 1.27 ? 0 : 1) + W.flick(t, 1.27, 0, 1, 0.3, 5) * (t > 1.27 ? 1 : 0), 'plaza');
    // Ohm: hand stays, then drops; he turns a little toward camera and looks at his palm
    const drop = A.progress(t, 1.35, 1.95, A.ease.inOut), turn = A.progress(t, 1.4, 2.2, A.ease.inOut);
    ohm.root.rotation.y = Math.PI - 0.9 * turn;
    const look = { head: [0.45, -0.3, 0], torso: [0.08, 0, 0], shoulderR: [-1.0, 0.3, -0.05], elbowR: [-1.5, 0, 0], shoulderL: [0.05, 0, 0.08] };
    ohm.setPose(A.addPose(A.blendPose(W.POSE.palmOn, look, drop), A.idle(T, 0.3)));
    ohm.setExpression(t < 0.7 ? 'determined' : t < 1.4 ? 'surprised' : 'sad', A.isBlinking(T));
    const k = A.progress(t, 0, 2.55, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(4.6, 6.0, k), A.lerp(6.0, 7.6, k), A.lerp(-85.5, -79.5, k)], [0.2, A.lerp(7.6, 6.6, k), -101], 42);
    side.forEach((n, i) => { n.setPose(A.addPose(A.POSES.stand, A.idle(T + i, 0.4))); n.setExpression(t < 0.8 ? 'neutral' : 'surprised', A.isBlinking(T, i)); });
    W.idleCrowd(people, T, { poses: ['stand', 'relaxed', 'shocked'], faces: t < 0.8 ? ['neutral'] : ['surprised', 'pity', 'surprised', 'smirk'] });
  },
};
