// S08 12.90-14.83 "คนข้างหลังผมเรียกสายฟ้าได้" : over Ohm's shoulder. Volt, behind him in the queue,
// clenches her fist and violet lightning crackles round it. Ohm turns to look.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 1.93, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene, createOhm, lights } = ctx;
    const city = W.buildCity(ctx, { preset: 'golden', shadowCenter: [0, 0, -90], shadowSize: 16, plazaFocus: [0, -88], plazaLights: 2, lampLights: 1, crystalColor: W.COL.volt });
    city.crystal.setIntensity(1.4);
    const ohm = createOhm(); ohm.root.position.set(0.3, 0, -90.8); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const volt = W.createNPC(W.NPC_PRESETS.volt); volt.root.position.set(-1.8, 0, -86.8); volt.root.rotation.y = Math.PI + 0.35; scene.add(volt.root);
    const back = W.crowd(scene, 3, 510, (i) => ({ pos: [0.3 - (i % 2) * 0.7, 0, -84.2 + i * 2.4], rotY: Math.PI }));
    const people = W.plazaCrowd(scene, { n: 12, seed: 200 });
    const fx = { aura: F.lightning(scene, { color: W.COL.volt, width: 0.05, branches: 1, rate: 20, light: false }), arc: F.lightning(scene, { color: 0xd9b8ff, width: 0.05, branches: 1, light: false, rate: 14 }) };
    return { city, ohm, volt, back, people, fx };
  },
  update(t, ctx, { city, ohm, volt, back, people, fx }) {
    const T = t + 12.9; city.tick(T);
    const k = A.progress(t, 0, 1.93, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(-8.6, -7.8, k), 6.0, A.lerp(-98.4, -97.4, k)], [-0.3, A.lerp(4.4, 4.6, k), -88.8], 38);
    const look = A.progress(t, 0.35, 0.95, A.ease.inOut);
    ohm.root.rotation.y = Math.PI + 1.25 * look;
    ohm.setPose(A.addPose(A.POSES.stand, A.addPose({ torso: [0, 0.55 * look, 0], head: [-0.08, 0.8 * look, 0] }, A.idle(T))));
    ohm.setExpression(look > 0.3 ? 'surprised' : 'neutral', A.isBlinking(T));
    const fist = A.progress(t, 0.1, 0.45, A.ease.out);
    volt.setPose(A.addPose(A.blendPose(A.POSES.relaxed, A.POSES.fistUp, fist), A.idle(T))); volt.setExpression(fist > 0.5 ? 'smirk' : 'neutral', A.isBlinking(T, 2));
    volt.root.updateMatrixWorld(true);
    const h = volt.handWorld('R');
    fx.aura.update(T, ctx.camera, F.auraPairs(h, 1.1 + fist * 0.4, 5, T), { intensity: fist });
    fx.arc.update(T, ctx.camera, [[h, h.clone().add(new THREE.Vector3(-0.6, 1.8, 0.3))]], { intensity: fist > 0.5 && Math.sin(T * 9) > 0 ? 1 : 0 });
    back.forEach((n, i) => { n.setPose(A.addPose(A.POSES.relaxed, A.idle(T + i))); n.setExpression('surprised', A.isBlinking(T, i)); });
    W.idleCrowd(people, T, { poses: ['relaxed', 'stand'], faces: ['smile', 'neutral'] });
  },
};
