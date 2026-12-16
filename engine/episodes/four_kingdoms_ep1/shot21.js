// THE FIFTH ELEMENT: the crystal flows into Ohm's chest; he rises off the floor in a white aura, determined.
import * as W from '../../lib/world.js';
import { templeSet } from './shot19.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(21), mood: 'mystery', bloom: 0.6,
  setup({ scene, createOhm, lib, lights }) {
    const set = templeSet(scene, lib, lights);
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.9); scene.add(ohm.root);
    const aura = W.haloSprite(0xe8f0ff, 10); aura.position.set(0, 4, -2.8); scene.add(aura);
    const motes = lib.particles(scene, { count: 160, area: 5, height: 9, color: 0xffffff, size: 0.1, seed: 21 });
    motes.points.position.set(0, 0, -1.9);
    return { ...set, ohm, aura, motes };
  },
  update(t, { camera, actions: A, lights }, { T, cr, ohm, aura, motes, dust }) {
    const absorb = A.progress(t, 0, 1.4, A.ease.in);
    cr.update(t, 1.5);
    cr.group.position.set(0, A.lerp(5.6, 4.4, absorb), A.lerp(-6, -2.0, absorb));
    cr.group.scale.setScalar(Math.max(0.01, 1 - absorb));
    const rise = A.progress(t, 1.0, 3.2, A.ease.inOut);
    ohm.root.position.y = rise * 0.9 + Math.sin(t * 2) * 0.08 * rise;
    let pose = A.blendPose(A.POSES.shocked, { shoulderL: [0, 0, 0.55], shoulderR: [0, 0, -0.55], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], head: [-0.05, 0, 0], kneeL: [0.25, 0, 0], kneeR: [0.15, 0, 0], footL: [0.3, 0, 0], footR: [0.3, 0, 0] }, rise);
    ohm.setPose(A.addPose(pose, A.idle(t, 0.5)));
    ohm.setExpression(rise > 0.6 ? 'determined' : 'surprised', A.isBlinking(t));
    aura.material.opacity = 0.2 + rise * 0.6; aura.scale.setScalar(6 + rise * 5 + Math.sin(t * 3) * 0.4); aura.position.y = 4 + rise * 0.9;
    motes.update(t, { fall: -1.5 * rise, drift: 0.3 }); motes.points.visible = rise > 0.05; dust.update(t, { drift: 0.4 });
    T.glyphs.forEach((g, i) => { g.material.emissiveIntensity = 1 + rise * (2 + Math.sin(t * 4 + i)); });
    lights.hemi.intensity = 0.55 + rise * 0.4;
    const k = A.progress(t, 0, dur(21), A.ease.inOut);
    setCam(camera, L3(A, [1.5, 2.4, 9], [0.8, 3.2, 5.6], k), L3(A, [0, 5.2, -2], [0, 5.8, -2], k), A.lerp(40, 34, k), t);
  },
};
