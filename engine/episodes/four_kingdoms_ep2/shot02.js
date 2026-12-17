// GLOW: the crystal's light fades; only a white spark stays in Ohm's palm. Insert on the hand, tilt up to his face.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, temple, palmMark, setCam, L3 } from './common.js';
export default {
  duration: dur(2), mood: 'mystery', bloom: 0.5,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, { door: false });
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.5); scene.add(ohm.root);
    const mark = palmMark(ohm);
    const aura = W.haloSprite(0xe8f0ff, 10); aura.position.set(0, 4.2, -1.2); scene.add(aura);
    const motes = lib.particles(scene, { count: 120, area: 4, height: 8, color: 0xffffff, size: 0.08, seed: 2 }); motes.points.position.set(0, 0, -1.5);
    return { ...set, ohm, mark, aura, motes };
  },
  update(t, { camera, actions: A, lights }, { T, dust, ohm, mark, aura, motes }) {
    const fade = A.progress(t, 0, 2.6, A.ease.out);
    aura.material.opacity = 0.7 * (1 - fade); aura.scale.setScalar(10 - fade * 4);
    motes.update(t, { fall: 1.2, drift: 0.2 }); motes.points.material.opacity = 0.8 * (1 - fade);
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 3 - fade * 2; });
    lights.hemi.intensity = 0.9 - fade * 0.35;
    const lift = A.progress(t, 0.3, 1.4, A.ease.inOut), turn = A.progress(t, 2.6, 3.6, A.ease.inOut);
    let pose = A.blendPose(A.POSES.relaxed, { shoulderL: [-0.8, -0.45, 0.1], elbowL: [-1.1, 0, 0], head: [0.4, 0.12, 0], torso: [0.06, 0, 0] }, lift);
    pose = A.addPose(pose, { elbowL: [0, Math.sin(t * 0.9) * 0.0, -turn * 0.6] });   // turn the palm to look at it
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 3 ? 'surprised' : 'thinking', A.isBlinking(t));
    mark.set(0.6 + fade * 0.4, t); dust.update(t, { drift: 0.3 });
    const k = A.progress(t, 0, dur(2), A.ease.inOut), up = A.progress(t, 2.2, 5.2, A.ease.inOut);
    setCam(camera, L3(A, [0.9, 4.5, 4.8], [0.4, 5.3, 5.0], up), L3(A, [0.5, 4.2, -1.0], [0.1, 5.0, -1.5], up), A.lerp(28, 32, up), t);
  },
};
