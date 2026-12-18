// Huss — scene 4: "บางคนได้บินได้" — the flyer jumps and floats up into the sky, low camera looking up.
import { T, town, castee, hudFor, createCaptions, capsOf, ROAD } from './common.js';
import { createBurst } from '../../lib/forms.js';
const UP = 0.55;
export default {
  duration: 2.0, mood: 'day', bloom: 0.35,
  setup(ctx) {
    const crowd = town(ctx, { duration: 2.0 });
    const dof = T.cinematicDOF(ctx.stage, { focus: 10, aperture: 0.004, maxblur: 0.01 });
    const p = castee(ctx.scene, 'fly'); p.holder.position.set(3, ROAD, -8);
    const burst = createBurst(ctx.scene, { seed: 9 });
    const wind = T.floaters(ctx.scene, { count: 120, center: [3, 0, -8], area: 6, height: 14, color: 0xeaf6ff, size: 0.3, seed: 4, rise: 3 });
    return { crowd, dof, p, burst, wind, caps: createCaptions(hudFor(ctx), capsOf('shot04'), { y: 520 }) };
  },
  update(t, { camera, actions: A, lib }, S) {
    T.tick(t); S.crowd.update(t); S.wind.update(t);
    const k = A.progress(t, UP, 1.9, A.ease.inOut);
    const crouch = A.progress(t, 0.2, UP, A.ease.out) * (1 - A.progress(t, UP, UP + 0.15));
    S.p.holder.position.y = ROAD + k * 9 + (k > 0 ? A.floatBob(t, 0.25) * k : 0);
    const ground = A.addPose(A.blendPose({}, A.POSES.crouch, crouch * 0.5), A.idle(t));
    S.p.setPose(k > 0.02 ? A.floatPose(t) : ground);
    S.p.setExpression(k > 0.1 ? 'happy' : 'determined', A.isBlinking(t, 6));
    S.burst.update(t, UP, { x: 3, y: ROAD, z: -8 }, 0xeaf6ff, 0.7);
    lib.cameraAt(camera, [[0, { pos: [5.5, 1.0, 3], look: [3, 4.5, -8], fov: 44 }], [2.0, { pos: [5.0, 1.2, 2.5], look: [3, 11.5, -8], fov: 46 }]], t);
    S.dof.focus = camera.position.distanceTo(S.p.holder.position);
    S.caps(t);
  },
};
