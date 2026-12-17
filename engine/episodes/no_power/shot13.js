// S13 23.90-27.37 "ทุกคนลอยผ่านหัวผมไป บางคนหัวเราะ" : low angle looking up past Ohm. Teens fly low over him;
// one hangs upside down in the air, points at him and laughs. Ohm looks up.
import * as W from './common.js';
const { THREE, F, A } = W;
const OHM = [0, 0, -10];

export default {
  duration: 3.47, mood: 'mystery', bloom: 0.55,
  setup(ctx) {
    const { scene, createOhm } = ctx;
    const city = W.buildCity(ctx, { preset: 'dusk', shadowCenter: [0, 0, -10], shadowSize: 25, lampFocus: [0, -10], lampLights: 4 });
    const ohm = createOhm(); ohm.root.position.set(...OHM); scene.add(ohm.root);
    const mock = W.createNPC(W.randomNPC(150, { hair: 'spiky', hairColor: 0xe0c890, topColor: 0x2f6a4a, top: 'hoodie', expression: 'laugh' })); scene.add(mock.root);
    const flyers = [0, 1, 2].map((i) => { const n = W.createNPC(W.randomNPC(160 + i, { topColor: [0xc86a2a, 0x7a4a9a, 0x3a5a9a][i] })); scene.add(n.root); return n; });
    const trails = flyers.map((_, i) => F.trail(scene, { color: [0xffc890, 0xd8b0ff, 0x9fdcff][i], width: 0.24, length: 0.6 }));
    return { city, ohm, mock, flyers, trails };
  },
  update(t, ctx, { city, ohm, mock, flyers, trails }) {
    const T = t + 23.9; city.tick(T);
    const k = A.progress(t, 0, 3.47, A.ease.inOut);
    W.cam(ctx, t, [A.lerp(3.2, 2.6, k), 1.1, A.lerp(1.5, 0.5, k)], [-0.6, A.lerp(9.5, 10.5, k), -16], 50);
    const up = A.progress(t, 0.1, 0.8);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.sad, A.POSES.lookUp, up), A.idle(T, 0.4))); ohm.setExpression('sad', A.isBlinking(T));
    // upside-down mocker drifts in from the left, hangs over Ohm and laughs
    const hv = A.hover(T, { amp: 0.35, speed: 1.6 });
    const mx = A.lerp(-7, -1.6, A.progress(t, 0, 1.2, A.ease.out));
    mock.root.position.set(mx, 19.2 + hv.y, -15.5);
    mock.root.rotation.set(0, 0.25, Math.PI + hv.sway);
    mock.setPose(A.addPose({ shoulderR: [-2.3, 0, -0.1], elbowR: [-0.1, 0, 0], shoulderL: [-0.4, 0, 0.6], elbowL: [-1.4, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [0.1, 0, -0.1] }, A.laughBounce(T, t > 1.0 ? 1 : 0.3)));
    mock.setExpression('laugh', false);
    const paths = [
      (tt) => new THREE.Vector3(A.lerp(-16, 16, tt / 2.0), 15 + Math.sin(tt * 2) * 0.5, -12),
      (tt) => new THREE.Vector3(A.lerp(15, -15, (tt - 1.0) / 2.0), 17.5, -19),
      (tt) => new THREE.Vector3(3 + Math.sin(tt) * 2, 14, A.lerp(-34, 10, (tt - 1.6) / 1.9)),
    ];
    flyers.forEach((f, i) => {
      const p = paths[i](t), d = paths[i](t + 0.05).sub(p);
      W.placeFlyer(f, p, d, { bank: Math.sin(T * 2 + i) * 0.2 }); f.setExpression(i === 1 ? 'laugh' : 'smile', false);
      trails[i].update(t, ctx.camera, (tt) => { const q = paths[i](tt), dd = paths[i](tt + 0.05).sub(q).normalize(); return q.addScaledVector(dd, -f.height * 0.55); }, { intensity: 0.7 });
    });
  },
};
