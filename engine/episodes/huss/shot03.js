// Huss — scene 3: "บางคนได้น้ำ" — the water girl twirls and water rings swirl around her.
import * as THREE from 'three';
import { T, town, castee, hudFor, createCaptions, capsOf, ROAD } from './common.js';
import { createAura } from '../../lib/forms.js';
const ON = 0.85;
export default {
  duration: 1.7, mood: 'day', bloom: 0.4,
  setup(ctx) {
    const crowd = town(ctx, { duration: 1.7 });
    const dof = T.cinematicDOF(ctx.stage, { focus: 10, aperture: 0.006, maxblur: 0.012 });
    const p = castee(ctx.scene, 'water'); p.holder.position.set(-4, ROAD, -10);
    const aura = createAura(ctx.scene, p, { count: 320, seed: 5 });
    const rings = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * 0.5, 0.16, 10, 48), new THREE.MeshStandardMaterial({ color: 0x5ac8ff, emissive: 0x2a8cff, emissiveIntensity: 0.9, transparent: true, opacity: 0.75, roughness: 0.1 }));
      ctx.scene.add(m); return m;
    });
    return { crowd, dof, p, aura, rings, caps: createCaptions(hudFor(ctx), capsOf('shot03'), { y: 520 }) };
  },
  update(t, { camera, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t);
    const k = A.progress(t, ON - 0.1, ON + 0.3, A.ease.out);
    const sw = Math.sin(t * 6);
    const twirl = { shoulderL: [-0.4, 0, 1.6 + sw * 0.3], elbowL: [-0.5, 0, 0], shoulderR: [-0.4, 0, -1.6 + sw * 0.3], elbowR: [-0.5, 0, 0], torso: [0, sw * 0.25, 0], head: [-0.15, -sw * 0.15, 0] };
    S.p.setPose(A.addPose(A.blendPose({ shoulderR: [-0.6, 0, -0.3], elbowR: [-1.2, 0, 0] }, twirl, k), A.idle(t)));
    S.p.holder.rotation.y = 0.3 + k * Math.sin(t * 2) * 0.4;
    S.p.setExpression(k > 0.4 ? 'happy' : 'smile', A.isBlinking(t, 4));
    S.aura.update(t, { water: k });
    const P = S.p.holder.position;
    S.rings.forEach((m, i) => {
      m.position.set(P.x, P.y + 1.4 + i * 1.5 + Math.sin(t * 3 + i) * 0.2, P.z);
      m.rotation.set(Math.PI / 2 + Math.sin(t * 2 + i) * 0.35, t * (2 + i), 0);
      m.scale.setScalar(Math.max(0.001, k) * (1 + 0.05 * Math.sin(t * 8 + i))); m.visible = k > 0.01;
    });
    lib.cameraAt(camera, [[0, { pos: [2.5, 3.4, 4], look: [-4, 3.8, -10], fov: 38 }], [1.7, { pos: [-0.5, 2.8, 2.5], look: [-4, 4.0, -10], fov: 38 }]], t);
    S.dof.focus = camera.position.distanceTo(P);
    S.caps(t);
  },
};
