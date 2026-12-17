// JOURNEY: three days later, morning. Ohm walks along a high mountain ridge above a sea of clouds,
// peaks rising out of the clouds, sun low ahead (9.52-14.76). Side tracking shot, then the camera lifts.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3, applyLook } from './common.js';
export default {
  duration: dur(3), mood: 'day', bloom: 0.5, aperture: 0.0004,
  setup({ stage, scene, createOhm, lib, lights }) {
    applyLook(stage, scene, lights, 'dawn');
    // the ridge: long narrow rocky crest along x
    W.nature.mound(scene, { x: 0, z: 0, w: 220, d: 16, h: 2.5, kind: 'grass', color: 0x6a8a4a, seed: 3 });
    W.nature.mound(scene, { x: 0, z: 0, w: 230, d: 34, h: 1.0, y: -3, kind: 'rock', color: 0x7a6a5a, seed: 6 });
    const rr = W.nature.rand(4);
    for (let i = 0; i < 24; i++) { const rk = W.nature.rockMesh(0x8a7a6a, i + 2); rk.scale.setScalar(0.6 + rr() * 1.6); rk.position.set(-100 + i * 9 + rr() * 4, 1.4, (rr() < 0.5 ? -1 : 1) * (4.5 + rr() * 3)); scene.add(rk); }
    W.nature.grassTufts(scene, { area: 120, count: 1800, color: 0x7a9a4a, seed: 2, keepOut: (x, z) => Math.abs(z) > 6.5, height: () => 2.4 });
    // sea of clouds below + peaks poking through
    const cl = [];
    for (let i = 0; i < 70; i++) { const c = W.nature.cloud(scene, { x: -320 + (i % 14) * 48 + rr() * 20, y: -34 - rr() * 8, z: -30 - Math.floor(i / 14) * 70 + rr() * 25, s: 30 + rr() * 16, seed: i, opacity: 0.95 }); cl.push(c); }
    
    const peaks = [[-160, -220, 90], [-60, -300, 130], [70, -260, 110], [190, -200, 80], [-240, -120, 60], [250, -330, 140]];
    peaks.forEach(([x, z, h], i) => W.mountain(scene, x, z, { h: h + 20, w: h * 1.1, color: 0x6a5a6a, snow: 0xf4f0f0, seed: i + 3 }).position.y = -45);
    const sun = W.haloSprite(0xfff0d0, 200); sun.position.set(-260, 40, -380); sun.material.opacity = 0.7; scene.add(sun);
    const sunCore = W.haloSprite(0xffffff, 40); sunCore.position.set(-260, 40, -380); scene.add(sunCore);
    const ohm = createOhm(); ohm.root.position.set(20, 2.4, 0); ohm.root.rotation.y = -Math.PI / 2; scene.add(ohm.root);
    lights.key.castShadow = true;
    return { ohm, cl };
  },
  update(t, { camera, actions: A }, { ohm, cl }) {
    const x = 20 - t * 2.6; ohm.root.position.x = x;
    ohm.setPose(A.addPose(A.walk(t, { speed: 1.05 }), A.idle(t, 0.4))); ohm.setExpression('determined', A.isBlinking(t));
    cl.forEach((c, i) => { c.position.x += Math.sin(t * 0.2 + i) * 0.01; });
    const k = A.progress(t, 0, dur(3), A.ease.inOut);
    setCam(camera, [x + A.lerp(-10, -6, k), A.lerp(4.8, 10, k), A.lerp(11, 24, k)], [x + A.lerp(0, 1.5, k), A.lerp(4.4, 3, k), A.lerp(-2, -20, k)], A.lerp(40, 44, k), t);
  },
};
