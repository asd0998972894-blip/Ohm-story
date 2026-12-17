// S03 4.76-5.68 "แต่ผม..." : wide, slow push-in. Ohm stands alone in the middle of the street, people fly over him.
import * as W from './common.js';
const { THREE, F, A } = W;
const OHM = [0, 0, -8];

export default {
  duration: 0.92, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, -8], shadowSize: 30, lampFocus: [0, -8], lampLights: 4 });
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const flyers = [0, 1].map((i) => { const n = W.createNPC(W.randomNPC(40 + i, { topColor: [0xc86a2a, 0x7a4a9a][i] })); scene.add(n.root); return n; });
    const trails = flyers.map((_, i) => F.trail(scene, { color: 0x9fdcff, width: 0.24, length: 0.6 }));
    return { city, ohm, flyers, trails };
  },
  update(t, ctx, { city, ohm, flyers, trails }) {
    city.tick(t + 4.76);
    const k = A.progress(t, 0, 0.92, A.ease.linear);
    W.cam(ctx, t, [0.6, 4.6, A.lerp(28, 24.5, k)], [0, 8.0, -14], 44);
    ohm.setPose(A.addPose(A.POSES.stand, A.idle(t + 4.76))); ohm.setExpression('serious', A.isBlinking(t + 4.76));
    const paths = [
      (tt) => new THREE.Vector3(A.lerp(-16, 12, (tt + 0.3) / 1.6), 12.5, -2),
      (tt) => new THREE.Vector3(A.lerp(14, -12, (tt + 0.1) / 1.4), 15, -12),
    ];
    flyers.forEach((f, i) => {
      const p = paths[i](t), d = paths[i](t + 0.05).sub(p);
      W.placeFlyer(f, p, d); f.setExpression('smile', false);
      trails[i].update(t, ctx.camera, (tt) => { const q = paths[i](tt), dd = paths[i](tt + 0.05).sub(q).normalize(); return q.addScaledVector(dd, -f.height * 0.55); });
    });
  },
};
