// WHO IS THE MASTER?: in a dark hall lit by black fire, a hooded figure sits on a throne; black flame curls in his hand;
// at the end two red eyes open in the hood. Slow dolly in.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(20), mood: 'mystery', bloom: 0.55,
  setup({ scene, lib, lights, stage }) {
    stage.sky.visible = false;
    lights.key.castShadow = false; lights.key.intensity = 0.8; lights.hemi.intensity = 0.55; lights.hemi.color.set(0x8a6aaa);
    scene.background.set(0x07050c); scene.fog.color.set(0x07050c); scene.fog.near = 10; scene.fog.far = 60;
    const hall = W.darkHall(scene, {});
    const m = W.createHooded(); m.root.position.set(0, 1.05, -17.4); scene.add(m.root);
    const fl = W.fire(m.hands.R, { y: -0.6, n: 12, size: 0.8, h: 1.6, dark: true, light: 6, seed: 5 });
    const eyeGlow = W.haloSprite(0xff2020, 0.9); eyeGlow.position.set(0, 0.8, 0.95); m.joints.head.add(eyeGlow);
    const fill = new THREE.PointLight(0x9a6aff, 30, 18, 1.4); fill.position.set(0, 7, -11); scene.add(fill);   // review: throne silhouette must read
    const dust = lib.particles(scene, { count: 200, area: 20, height: 12, color: 0x9a7aba, size: 0.05, seed: 2 }); dust.points.position.z = -10;
    return { hall, m, fl, eyeGlow, dust };
  },
  update(t, { camera, actions: A }, { hall, m, fl, eyeGlow, dust }) {
    const D = dur(20), eyes = A.progress(t, 3.6, 4.4);
    m.setPose(A.addPose({ hipL: [-1.5, 0, 0.12], hipR: [-1.5, 0, -0.12], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-0.5, 0, 0.1], elbowL: [-0.6, 0, 0], shoulderR: [-0.9, 0, -0.1], elbowR: [-0.9, 0, 0], head: [0.05, 0, 0] }, A.idle(t, 0.4)));
    fl.update(t); hall.update(t); dust.update(t, { drift: 0.3 });
    eyeGlow.material.opacity = eyes * 0.8; eyeGlow.visible = eyes > 0.01;
    const k0 = A.progress(t, 0, D), k = k0 * 0.5 + A.ease.inOut(k0) * 0.5;   // moving from frame 0 (no dead start)
    setCam(camera, L3(A, [0, 4.0, 8], [0.6, 5.6, -8.5], k), L3(A, [0, 4.6, -17], [0, 5.8, -17.6], k), A.lerp(42, 36, k), t);
  },
};
