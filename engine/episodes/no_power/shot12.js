// S12 20.88-23.90 "ตั้งแต่วันนั้น ผมกลายเป็นคนเดียวในเมือง ที่ไม่มีพลัง" : dusk, high angle looking down,
// slow crane up. Ohm small, walking alone down the street, head down. Flyers cross between him and us.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 3.02, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, -18], shadowSize: 30, lampFocus: [0, -18], lampLights: 4 });
    const ohm = createOhm(); scene.add(ohm.root);
    const flyers = [0, 1, 2].map((i) => { const n = W.createNPC(W.randomNPC(120 + i, { topColor: [0x2a8a8a, 0xb83a3a, 0xd8a83a][i] })); scene.add(n.root); return n; });
    const trails = flyers.map(() => F.trail(scene, { color: 0xffe2b0, width: 0.22, length: 0.6 }));
    const far = W.crowd(scene, 4, 140, (i) => ({ pos: [i % 2 ? 12.8 : -12.8, 0.35, -48 - i * 6], rotY: 0 }));
    return { city, ohm, flyers, trails, far };
  },
  update(t, ctx, { city, ohm, flyers, trails, far }) {
    const T = t + 20.88; city.tick(T);
    const z = -24 + t * 1.5;
    ohm.root.position.set(-1.2, 0, z); ohm.root.rotation.y = 0.05;
    ohm.setPose(A.addPose(A.walk(T, { speed: 0.6, amount: 0.75 }), A.POSES.sad)); ohm.setExpression('sad', A.isBlinking(T));
    const k = A.progress(t, 0, 3.02, A.ease.inOut);
    W.cam(ctx, t, [3.5, A.lerp(19, 27, k), z + A.lerp(17, 21, k)], [-1.2, 2.5, z - 5], 46);
    const paths = [
      (tt) => new THREE.Vector3(A.lerp(-18, 16, (tt + 0.2) / 2.2), 12, z - 1),
      (tt) => new THREE.Vector3(A.lerp(17, -16, (tt - 0.8) / 1.9), 14, z + 4),
      (tt) => new THREE.Vector3(A.lerp(-16, 18, (tt - 1.7) / 1.8), 11, z - 6),
    ];
    flyers.forEach((f, i) => {
      const p = paths[i](t), d = paths[i](t + 0.05).sub(p);
      W.placeFlyer(f, p, d); f.setExpression('smile', false);
      trails[i].update(t, ctx.camera, (tt) => { const q = paths[i](tt), dd = paths[i](tt + 0.05).sub(q).normalize(); return q.addScaledVector(dd, -f.height * 0.55); }, { intensity: 0.6 });
    });
    far.forEach((n, i) => { n.root.position.z = n.base.pos[2] - t * 1.4; n.setPose(A.walk(T + i, { speed: 0.9 })); });
  },
};
