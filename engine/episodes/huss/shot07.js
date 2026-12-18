// Huss — scene 7: "ผมเลย ฮัส ฮัส แล้วก็... ฮัส ใส่ทุกคน" — Ohm Huss-es the water girl, then the flyer (who falls
// out of the sky laughing), then turns to the whole street. A Huss barrage while he spins, everyone laughs and
// rolls on the ground, the camera flies up over the laughing town and fades to black.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, hussFx, hussPose, hussWords, laughPose, floorLaughPose, lieDown, pulse, shake, ROAD } from './common.js';
const H1 = 0.1 + 0.79, H2 = 0.1 + 1.14, H3 = 0.1 + 2.36;
const BAR = Array.from({ length: 8 }, (_, i) => 3.9 + i * 0.18);
const HITS = [H1, H2, H3, ...BAR];
const WATER = [-6.5, 1], FLY = [6.5, 0];
const RY_W = -Math.PI / 2 + 0.5, RY_F = Math.PI / 2 - 0.5;
const ALL = H3 + 0.35, DOWN = 5.3, DUR = 7.2;
function ohmRy(t, A) {
  if (t < 0.98) return RY_W;
  if (t < 1.12) return RY_W + (RY_F - RY_W) * A.ease.inOut((t - 0.98) / 0.14);
  if (t < 2.15) return RY_F;
  if (t < 2.35) return RY_F * (1 - A.ease.inOut((t - 2.15) / 0.2));
  if (t < 3.85) return 0;
  if (t < 5.35) return -2 * Math.PI * A.ease.inOut((t - 3.85) / 1.5);
  return 0;
}
export default {
  duration: DUR, mood: 'day', bloom: 0.3,
  setup(ctx) {
    const crowd = town(ctx, { duration: DUR, extraStanders: [
      { x: -8.5, z: -9, y: ROAD, ry: 0.6, kind: 'look' }, { x: 9.0, z: -11, y: ROAD, ry: -0.5, kind: 'talk' },
      { x: 3.5, z: -17, y: ROAD, ry: 0.2, kind: 'idle' }, { x: -4.0, z: -21, y: ROAD, ry: 0.1, kind: 'phone' },
      { x: -10.0, z: 9, y: ROAD, ry: 2.2, kind: 'look' }, { x: 10.5, z: 7, y: ROAD, ry: -2.4, kind: 'idle' },
    ] });
    const ohm = ctx.createOhm(); ohm.root.position.set(0, ROAD, 0); ctx.scene.add(ohm.root);
    const water = castee(ctx.scene, 'water'), fly = castee(ctx.scene, 'fly');
    const fx = hussFx(ctx.scene);
    const hud = hudFor(ctx);
    // one Huss shot per hit, aimed where Ohm faces at that moment (rings fly out 14 units)
    const A = ctx.actions;
    const mouth = (ry, y = 4.9) => new THREE.Vector3(Math.sin(ry) * 0.9, y, Math.cos(ry) * 0.9);
    const shots = [
      { t0: H1, from: mouth(RY_W), to: new THREE.Vector3(WATER[0], 4.6, WATER[1]), dur: 0.3 },
      { t0: H2, from: mouth(RY_F), to: new THREE.Vector3(FLY[0], 8.0, FLY[1]), dur: 0.3 },
      ...[-0.9, 0.9, 0].map((d) => ({ t0: H3, from: mouth(0), to: new THREE.Vector3(Math.sin(d) * 16, 4.2, Math.cos(d) * 16), dur: 0.4 })),
      ...BAR.map((t0) => { const ry = ohmRy(t0, A); return { t0, from: mouth(ry), to: new THREE.Vector3(Math.sin(ry) * 14, 4.4, Math.cos(ry) * 14), dur: 0.3 }; }),
    ];
    return { crowd, ohm, water, fly, fx, shots, words: hussWords(hud, HITS), caps: createCaptions(hud, capsOf('shot07'), { y: 520 }) };
  },
  update(t, { camera, stage, actions: A, lib }, S) {
    T.tick(t);
    // the street: walkers freeze when the big Huss hits them, everyone laughs, half of them fall and roll
    S.crowd.update(Math.min(t, ALL));
    if (t >= ALL) S.crowd.people.forEach((q, i) => {
      const lk = A.progress(t, ALL + (i % 5) * 0.05, ALL + 0.2 + (i % 5) * 0.05);
      const dn = i % 2 === 0 ? A.progress(t, DOWN + (i % 7) * 0.06, DOWN + 0.4 + (i % 7) * 0.06, A.ease.in) : 0;
      const root = q.p.root;
      root.rotation.x = -Math.PI / 2 * dn; root.rotation.z = dn * Math.sin(t * 9 + i) * 0.3;
      root.position.y = (q.y ?? 0) + 0.75 * dn;
      q.p.setPose(dn > 0.02 ? A.blendPose(laughPose(t + i), floorLaughPose(t + i), dn) : A.blendPose({}, laughPose(t + i), lk));
      q.p.setExpression('laugh', false);
    });
    // Ohm
    const k = Math.max(...HITS.map((h) => pulse(t, h, 0.08, 0.1, 0.15)));
    const end = A.progress(t, 5.45, 5.8);
    S.ohm.root.rotation.y = ohmRy(t, A);
    S.ohm.setPose(A.addPose(A.blendPose(hussPose(k), A.POSES.victory, end * (1 - k)), A.idle(t)));
    S.ohm.setExpression(k > 0.3 ? 'surprised' : t > 5.45 ? 'happy' : 'determined', A.isBlinking(t));
    // water girl: hit at H1+0.3 -> laughs -> falls at 1.95
    const wHit = H1 + 0.3, wDn = A.progress(t, 1.95, 2.3, A.ease.in);
    lieDown(S.water, wDn, t, { x: WATER[0], y: ROAD, z: WATER[1], ry: Math.PI / 2 - 0.8 * (1 - wDn) });
    S.water.setPose(wDn > 0.02 ? A.blendPose(laughPose(t), floorLaughPose(t), wDn) : A.addPose(A.blendPose({}, laughPose(t), A.progress(t, wHit, wHit + 0.15)), A.idle(t)));
    S.water.setExpression(t > wHit ? 'laugh' : 'neutral', false);
    // flyer: hovering, hit at H2+0.3 -> laughs and drops out of the sky -> rolls on the road
    const fHit = H2 + 0.3, drop = A.progress(t, fHit + 0.1, fHit + 0.55, A.ease.in);
    const air = (5.5 + A.floatBob(t, 0.4)) * (1 - drop);
    if (drop < 1) {
      S.fly.holder.position.set(FLY[0], ROAD + air, FLY[1]); S.fly.holder.rotation.set(0, -Math.PI / 2 + 0.55, 0);
      S.fly.root.rotation.set(0, 0, drop * 0.6);
      S.fly.setPose(A.blendPose(A.floatPose(t), laughPose(t), A.progress(t, fHit, fHit + 0.15)));
    } else {
      const fDn = A.progress(t, fHit + 0.55, fHit + 0.7);
      lieDown(S.fly, 0.6 + 0.4 * fDn, t, { x: FLY[0], y: ROAD, z: FLY[1], ry: -Math.PI / 2 + 0.55 });
      S.fly.setPose(floorLaughPose(t));
    }
    S.fly.setExpression(t > fHit ? 'laugh' : 'happy', false);
    S.fx.update(t, S.shots);
    // camera: on the water girl -> whip to the flyer -> Ohm faces us -> orbit during the barrage -> fly up and fade
    if (t < 3.8) {
      lib.cameraAt(camera, [
        [0, { pos: [-1.5, 7.0, 22], look: [-3.4, 3.6, 0], fov: 42 }], [0.98, { pos: [-1.5, 7.0, 22], look: [-3.4, 3.6, 0], fov: 42 }],
        [1.22, { pos: [1.5, 7.5, 22], look: [3.4, 5.6, 0], fov: 42 }], [2.0, { pos: [1.5, 7.0, 22], look: [3.4, 3.2, 0], fov: 42 }],
        [2.4, { pos: [0, 6.5, 17], look: [0, 4.0, 0], fov: 42 }], [3.8, { pos: [0, 6.0, 14], look: [0, 4.0, 0], fov: 42 }],
      ], t);
    } else {
      const o = A.progress(t, 3.8, 5.4, A.ease.inOut), a = o * 1.3, r = 14 + o * 4, h = 6 + o * 2.5;
      const op = [Math.sin(a) * r, h, Math.cos(a) * r];
      const fl = A.progress(t, 5.4, DUR, A.ease.inOut);
      camera.position.set(op[0] + (12 - op[0]) * fl, op[1] + (78 - op[1]) * fl, op[2] + (70 - op[2]) * fl);
      camera.fov = 42 + 8 * fl; camera.updateProjectionMatrix();
      camera.lookAt(0, 4.0 * (1 - fl), -22 * fl);
    }
    shake(camera, t, HITS, 0.3);
    lib.gradeAt(stage, [[0, 'normal']], t, { flash: [[ALL - 0.05, 0.25]], fade: [6.6, DUR] });
    S.words(t); S.caps(t);
  },
};
