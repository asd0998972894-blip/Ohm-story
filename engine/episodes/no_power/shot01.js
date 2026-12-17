// S01 0.00-3.05 "ในเมืองนี้ ทุกคนจะได้รับพลังวิเศษ" : dusk, crane down over the rooftops toward the street,
// teens fly across, a fireball streaks down the street, lightning crackles on a rooftop. Crystal beam at the end.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 3.05, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, -10], shadowSize: 60, lampFocus: [0, 10], lampLights: 4 });
    const flyers = [0, 1, 2].map((i) => { const n = W.createNPC(W.randomNPC(20 + i, { expression: 'smile', topColor: [0x2a8a8a, 0xd8a83a, 0xb83a3a][i] })); scene.add(n.root); return n; });
    const trails = flyers.map((_, i) => F.trail(scene, { color: [0x9fdcff, 0xffe0a0, 0xffb0a0][i], width: 0.28, length: 0.7 }));
    // lightning teen on a rooftop (left row, near z = -6)
    const b = city.rows.L.reduce((best, x) => (Math.abs(x.z + 6) < Math.abs(best.z + 6) ? x : best));
    const zapper = W.createNPC(W.NPC_PRESETS.volt); zapper.root.position.set(-19, b.h, b.z); zapper.root.rotation.y = 1.1; scene.add(zapper.root);
    const walkers = W.crowd(scene, 8, 60, (i) => ({ pos: [(i % 2 ? 12.6 : -12.8), 0.35, 30 - i * 7], rotY: i % 3 ? Math.PI : 0 }));
    const fx = {
      ball: F.fireball(scene),
      bolt: F.lightning(scene, { color: W.COL.volt, width: 0.16, branches: 2 }),
      sky: F.lightning(scene, { color: 0xd9b8ff, width: 0.22, branches: 3, light: false }),
    };
    return { city, flyers, trails, zapper, walkers, fx };
  },
  update(t, ctx, { city, flyers, trails, zapper, walkers, fx }) {
    city.tick(t);
    const k = A.progress(t, 0, 3.05, A.ease.inOut);
    W.cam(ctx, t, W.mix3([10, 58, 62], [3, 19, 36], k), W.mix3([0, 10, -104], [0, 9, -50], k), A.lerp(46, 40, k));

    const paths = [
      (tt) => new THREE.Vector3(A.lerp(-26, 22, tt / 3.05), 27 + Math.sin(tt * 1.4) * 0.8, 14),
      (tt) => new THREE.Vector3(A.lerp(24, -20, tt / 3.05), 21 + Math.sin(tt * 1.7 + 1) * 0.6, -2),
      (tt) => new THREE.Vector3(4 + Math.sin(tt) * 2, 18, A.lerp(-40, 18, tt / 3.05)),
    ];
    flyers.forEach((f, i) => {
      const p = paths[i](t), d = paths[i](t + 0.05).sub(p);
      W.placeFlyer(f, p, d, { bank: Math.sin(t * 2 + i) * 0.15 }); f.setExpression('smile', false);
      f.root.updateMatrixWorld(true);
      trails[i].update(t, ctx.camera, (tt) => { const q = paths[i](tt), dd = paths[i](tt + 0.05).sub(q).normalize(); return q.addScaledVector(dd, -f.height * 0.55); });
    });
    walkers.forEach((n, i) => {
      const dir = n.base.rotY === 0 ? 1 : -1;
      n.root.position.z = n.base.pos[2] + dir * t * 1.6;
      n.setPose(A.walk(t + i * 0.37, { speed: 0.9 })); n.setExpression('smile', A.isBlinking(t, i));
    });
    zapper.setPose(A.addPose(A.POSES.pointUp, A.idle(t))); zapper.setExpression('smirk', false);
    zapper.root.updateMatrixWorld(true);
    const hand = zapper.handWorld('R');
    const on = (t > 0.6 && t < 1.1) || (t > 1.7 && t < 2.5) ? 1 : 0;
    fx.bolt.update(t, ctx.camera, F.auraPairs(hand, 1.6, 4, t), { intensity: 1 });
    fx.sky.update(t, ctx.camera, [[hand, hand.clone().add(new THREE.Vector3(3, 14, -4))]], { intensity: on });
    fx.ball.update(t, (tt) => new THREE.Vector3(-3 + Math.sin(tt * 3) * 0.6, 4.5 + Math.sin(tt * 5) * 0.4, A.lerp(24, -60, tt / 3.05)));
  },
};
