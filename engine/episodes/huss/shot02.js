// Huss — scene 2: "บางคนได้ไฟ" — the fire guy looks at his palm, then fire bursts out of both hands.
import { T, town, castee, hudFor, createCaptions, capsOf, ROAD } from './common.js';
import * as THREE from 'three';
import { createAura, createBurst, handOf } from '../../lib/forms.js';
const ON = 0.95;                         // fire lights up on 'ไฟ'
export default {
  duration: 1.8, mood: 'day', bloom: 0.2,
  setup(ctx) {
    const crowd = town(ctx, { duration: 1.8 });
    const dof = T.cinematicDOF(ctx.stage, { focus: 9, aperture: 0.006, maxblur: 0.012 });
    const p = castee(ctx.scene, 'fire'); p.holder.position.set(0, ROAD, -6);
    const aura = createAura(ctx.scene, p, { count: 300 }), burst = createBurst(ctx.scene, { seed: 3 });
    const fires = ['L', 'R'].map((sd, i) => ({ sd, f: T.toonFire(ctx.scene, { scale: 0.45, seed: 2 + i }) }));
    return { crowd, dof, p, aura, burst, fires, v: new THREE.Vector3(), caps: createCaptions(hudFor(ctx), capsOf('shot02'), { y: 520 }) };
  },
  update(t, { camera, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t);
    const k = A.progress(t, ON - 0.05, ON + 0.25, A.ease.out);
    const look = { shoulderR: [-1.3, 0.3, -0.2], elbowR: [-0.9, 0, 0], head: [0.35, -0.2, 0] };
    const power = { shoulderR: [-1.25, 0.25, -0.35], elbowR: [-0.9, 0, 0], shoulderL: [-1.25, -0.25, 0.35], elbowL: [-0.9, 0, 0], torso: [-0.12, 0, 0], head: [-0.1, 0, 0], hipL: [0, 0, 0.12], hipR: [0, 0, -0.12] };
    S.p.setPose(A.addPose(A.blendPose(look, power, k), A.idle(t)));
    S.p.setExpression(k > 0.5 ? 'proud' : 'surprised', A.isBlinking(t, 2));
    S.aura.update(t, { fire: k * 0.6 });
    S.p.root.updateMatrixWorld(true);
    for (const { sd, f } of S.fires) {               // real flames sitting on each palm
      handOf(S.p, sd).localToWorld(S.v.set(0, -0.35, 0));
      f.group.position.copy(S.v); f.group.scale.setScalar(Math.max(0.001, 0.45 * k)); f.group.visible = k > 0.02; f.update(t);
    }
    S.burst.update(t, ON, S.p.holder.position, 0xff7a2a, 0.8);
    lib.cameraAt(camera, [[0, { pos: [2.6, 1.6, 7.5], look: [0, 4.4, -6], fov: 44 }], [1.8, { pos: [2.0, 1.8, 5.0], look: [0, 4.7, -6], fov: 44 }]], t);
    S.dof.focus = camera.position.distanceTo(S.p.holder.position);
    S.caps(t);
  },
};
