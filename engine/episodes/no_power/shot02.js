// S02 3.05-4.76 "ตอนอายุสิบห้า..." : medium, low lateral dolly. A teen lifts off in the foreground,
// a girl juggles a flame in her palm, a boy sparks lightning between his hands.
import * as W from './common.js';
const { THREE, F, A } = W;

export default {
  duration: 1.71, mood: 'mystery', bloom: 0.6,
  setup(ctx) {
    const { scene } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, 0], shadowSize: 25, lampFocus: [0, 0], lampLights: 4, plaza: true });
    const lifter = W.createNPC(W.randomNPC(31, { hair: 'long', hairColor: 0x1e1410, topColor: 0x2a8a8a, bottom: 'skirt', expression: 'happy' }));
    const flame = W.createNPC(W.randomNPC(32, { hair: 'long', hairColor: 0x4a2c1a, topColor: 0xd8a83a, top: 'jacket', bottom: 'pants', bottomColor: 0x2a3550, glasses: false, lashes: true, expression: 'smile' }));
    const spark = W.createNPC(W.randomNPC(33, { hair: 'spiky', hairColor: 0x2a2a2a, topColor: 0x3a5a9a, top: 'hoodie', expression: 'determined' }));
    lifter.root.position.set(-3.4, 0, 0.5); lifter.root.rotation.y = 0.3;
    flame.root.position.set(0.2, 0, 4.5); flame.root.rotation.y = 0.1;
    spark.root.position.set(3.6, 0, -3.5); spark.root.rotation.y = -0.45;
    [lifter, flame, spark].forEach((n) => scene.add(n.root));
    const bg = W.crowd(scene, 5, 80, (i) => ({ pos: [-8 + i * 4, 0, -16 - (i % 2) * 3], rotY: 0.2 * (i - 2) }));
    const fx = {
      lev: F.levitateFx(scene, { color: 0xbfeaff }),
      palm: F.fire(scene, { size: 1.15, height: 1.5, radius: 0.22, count: 240, opacity: 0.6 }),
      zap: F.lightning(scene, { color: 0x9fd0ff, width: 0.05, branches: 1, rate: 22 }),
    };
    return { city, lifter, flame, spark, bg, fx };
  },
  update(t, ctx, { city, lifter, flame, spark, bg, fx }) {
    city.tick(t + 3.05);
    const k = t / 1.71;
    W.cam(ctx, t, [A.lerp(-1.8, 1.4, k), 2.8, 19.5], [A.lerp(-0.6, 0.8, k), 5.2, 0], 46);

    const up = A.progress(t, 0.15, 1.71, A.ease.inOut) * 3.2;
    const hv = A.hover(t, { amp: 0.15 });
    lifter.root.position.y = up + hv.y * (up > 0.2 ? 1 : 0); lifter.root.rotation.z = hv.sway;
    lifter.setPose(A.blendPose(A.POSES.stand, A.POSES.levitate, A.progress(t, 0, 0.6))); lifter.setExpression('happy', false);
    flame.setPose(A.addPose(A.POSES.palmUp, A.addPose({ head: [-0.3, 0, 0] }, A.idle(t + 1)))); flame.setExpression('smile', A.isBlinking(t + 3.05, 2));
    spark.setPose(A.addPose(A.POSES.castFire, { shoulderL: [0.35, 0.35, 0], shoulderR: [0.35, -0.35, 0], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], head: [0.25, 0, 0] })); spark.setExpression('determined', false);
    bg.forEach((n, i) => { n.setPose(A.addPose(A.POSES.relaxed, A.idle(t + i))); n.setExpression(i % 2 ? 'smile' : 'neutral', A.isBlinking(t, i)); });

    [lifter, flame, spark].forEach((n) => n.root.updateMatrixWorld(true));
    fx.lev.update(t, lifter.root.position, A.progress(t, 0.1, 0.5));
    const h = flame.handWorld('R');
    fx.palm.update({ origin: h.clone().add(new THREE.Vector3(0, 0.35 + Math.abs(Math.sin(t * 5.5)) * 0.9, 0)) });
    const a = spark.handWorld('L'), b = spark.handWorld('R');
    fx.zap.update(t, ctx.camera, [[a, b], [a.clone().lerp(b, 0.5), a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.6, 0.2))]], { intensity: 1 });
  },
};
