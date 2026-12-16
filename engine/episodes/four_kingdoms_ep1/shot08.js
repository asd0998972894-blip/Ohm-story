// TURN: Ohm's village; the sky turns violet-black, a dark vortex opens; Ohm looks up, shocked.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
const DAY = { sky: 0x8fc4ff, near: 40, far: 160, hemi: 0xbfe0ff, hi: 0.9, key: 0xfff1d6, ki: 2.6, rim: 0xffffff };
const DARK = { sky: 0x1a0a2a, near: 20, far: 90, hemi: 0x9a6acc, hi: 0.8, key: 0xc0a0ff, ki: 1.8, rim: 0xff3a8a };
export default {
  duration: dur(8), mood: 'day', bloom: 0.5,
  setup({ scene, camera, createOhm, lib, lights }) {
    lights.key.position.set(-6, 14, 12);
    const v = W.village(scene, lib, { seed: 21 });
    const ohm = createOhm(); scene.add(ohm.root);
    const vortex = new THREE.Group(); vortex.position.set(0, 42, -30); scene.add(vortex);
    const r = lib.rng(12), vb = [];
    for (let i = 0; i < 80; i++) { const rad = 2 + r() * 16, a = r() * 6.28; const b = i % 4 === 0 ? new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + r() * 0.6, 0), W.glowMat(0x9a3aff, 1.5)) : W.nature.mesh(W.nature.rockGeo(i), W.nature.envMat('rock', 0x1a0e24, { local: true })); if (i % 4) b.scale.set(1 + r() * 1.5, 0.6, 1 + r()); vortex.add(b); vb.push({ b, rad, a, sp: 0.4 + (16 - rad) * 0.05 }); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 20), W.glowMat(0xc06aff, 2.5)); eye.scale.z = 0.2; vortex.add(eye);
    const ohmVil = [0, 1, 2].map((i) => { const n = W.createVillager(i); n.root.position.set(-7 + i * 7, 0, -8 - (i % 2) * 3); n.root.rotation.y = (i - 1) * 0.3; scene.add(n.root); return n; });
    return { ohm, v, vortex, vb, eye, ohmVil };
  },
  update(t, { scene, camera, actions: A, lights }, { ohm, vortex, vb, eye, ohmVil }) {
    const dk = A.progress(t, 0.2, 2.2, A.ease.inOut);
    W.blendLights(scene, lights, DAY, DARK, dk);
    vb.forEach(({ b, rad, a, sp }) => { const aa = a + t * sp * 1.5; b.position.set(Math.cos(aa) * rad * dk, Math.sin(aa) * rad * 0.35 * dk, Math.sin(aa) * rad * 0.2); b.rotation.z = aa; });
    eye.scale.setScalar(0.01 + dk); vortex.rotation.z = t * 0.2;
    const look = A.progress(t, 0.9, 1.6, A.ease.out), shock = A.progress(t, 2.0, 2.5, A.ease.back);
    let pose = A.blendPose(A.POSES.relaxed, A.POSES.lookUp, look);
    pose = A.blendPose(pose, { ...A.POSES.shocked, head: [-0.5, 0, 0] }, shock * 0.8);
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.root.position.z = -A.progress(t, 2.0, 2.6, A.ease.out) * 0.6;
    ohm.setExpression(t < 1.0 ? 'neutral' : t < 2.0 ? 'surprised' : 'scared', A.isBlinking(t));
    ohmVil.forEach((n, i) => { n.setPose(A.addPose(A.blendPose(A.POSES.stand, A.POSES.lookUp, A.progress(t, 1.2 + i * 0.2, 1.9 + i * 0.2)), A.idle(t + i))); n.setExpression(t > 1.5 ? 'scared' : 'neutral'); });
    const k = A.progress(t, 0, dur(8), A.ease.inOut);
    setCam(camera, L3(A, [2.2, 2.4, 11], [1.0, 3.2, 6.2], k), L3(A, [0, 6.5, -2], [0, 6.8, -2], k), A.lerp(44, 40, k), t);
  },
};
