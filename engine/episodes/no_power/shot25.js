// S25 54.68-56.64 "และตั้งแต่วันนั้น..." : dark street, high wide. The townspeople back away from Ohm into a half circle.
import * as W from './common.js';
const { THREE, C, F, A } = W;
const OHM = [0.2, 0, -15];

export default {
  duration: 1.96, mood: 'mystery', bloom: 0.5,
  setup(ctx) {
    const { scene, createOhm, lights } = ctx;
    const city = W.buildCity(ctx, { preset: 'night', shadowCenter: [0, 0, -12], shadowSize: 22, lampFocus: [0, -10], lampLights: 2 });
    C.setCityPower(0, 'street'); C.setCityPower(0.15, 'city'); C.setCityPower(0.15, 'plaza');
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const named = ['blaze', 'skye', 'volt', 'pip'];
    const people = [];
    for (let i = 0; i < 12; i++) {
      const a = -1.35 + (i / 11) * 2.7, r = 6.5 + W.hash01(i + 7) * 1.5;
      const npc = i % 3 === 1 && named.length ? W.createNPC(W.NPC_PRESETS[named.shift()]) : W.createNPC(W.randomNPC(400 + i));
      const pos = [OHM[0] + Math.sin(a) * r, 0, OHM[2] + Math.cos(a) * r];
      npc.root.position.set(...pos); npc.root.rotation.y = W.yawTo(pos, OHM); npc.base = { a, r }; scene.add(npc.root); people.push(npc);
    }
    const smoke = F.particles(scene, { count: 160, origin: [0, 0.5, -18], area: [12, 0.1, 10], shape: 'box', height: 10, size: 5, rate: 0.08, spread: 2, converge: 0,
      wind: [0.4, 0, 0], hot: new THREE.Color(0x3a3a44), mid: new THREE.Color(0x2a2a32), cool: new THREE.Color(0x1a1a20), opacity: 0.3, smoke: true, seed: 5 });
    const moon = new THREE.PointLight(0x9fb4ff, 160, 45, 1.2); moon.position.set(-4, 16, -26); scene.add(moon);
    lights.hemi.intensity *= 1.3;
    return { city, ohm, people };
  },
  update(t, ctx, { city, ohm, people }) {
    const T = t + 54.68; city.tick(T);
    ohm.setPose(A.addPose(A.POSES.stand, A.idle(T))); ohm.setExpression('serious', A.isBlinking(T));
    const k = A.progress(t, 0, 1.96, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(-5, -4, k), A.lerp(15, 17, k), A.lerp(-30, -31.5, k)], [0, 1.0, -10], 46);
    people.forEach((n, i) => {
      const back = A.progress(t, 0.05 + (i % 4) * 0.08, 1.4 + (i % 4) * 0.1, A.ease.out), r = n.base.r + back * 3.2;
      n.root.position.set(OHM[0] + Math.sin(n.base.a) * r, 0, OHM[2] + Math.cos(n.base.a) * r);
      n.setPose(A.addPose(A.blendPose(A.POSES.shocked, i % 3 ? A.POSES.stepBack : A.POSES.cower, back), A.idle(T + i)));
      n.setExpression(i % 2 ? 'scared' : 'surprised', A.isBlinking(T, i));
    });
  },
};
