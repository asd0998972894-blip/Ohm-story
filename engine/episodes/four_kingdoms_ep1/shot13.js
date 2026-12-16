import * as THREE from 'three';
// THE MESSAGE: dark throne room; the Fire King on his throne; a black scroll trailing dark smoke floats in.
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export const SIT = { hipL: [-1.5, 0, 0.08], hipR: [-1.5, 0, -0.08], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-0.5, 0, 0.25], shoulderR: [-0.5, 0, -0.25], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0] };
export function throneRoom(scene, lib, lights) {
  lights.key.castShadow = true; lights.key.intensity = 1.6; lights.hemi.intensity = 0.6; lights.key.position.set(4, 14, 10);
  scene.background.set(0x0c0806); scene.fog.color.set(0x0c0806);
  W.ground2(scene, { color: 0x3a3234, kind: 'tiles', hills: 0 });
  const carpet = W.nature.mesh(new THREE.BoxGeometry(5, 0.08, 40), W.nature.envMat('fabric', 0x5a0e0a)); carpet.position.set(0, 0.05, 4); scene.add(carpet);
  W.throne(scene, { x: 0, z: -6 });
  const wallM = W.nature.envMat('brick', 0x4a3a36);
  const back = W.nature.mesh(new THREE.BoxGeometry(26, 20, 1), wallM); back.position.set(0, 10, -11); scene.add(back);
  for (const s of [-1, 1]) { const side = W.nature.mesh(new THREE.BoxGeometry(1, 20, 50), wallM); side.position.set(s * 11, 10, 8); scene.add(side); }
  const torches = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = -8 + i * 8; const p = W.nature.column(14, 0.9, { color: 0x4a4044, kind: 'marble' }); p.position.set(s * 8, 0, z); scene.add(p);
    torches.push(W.fire(scene, { x: s * 6.9, y: 5.5, z, n: 10, size: 0.6, h: 1.6, light: 6, seed: i * 2 + (s > 0) }));
  }
  const ban = W.nature.mesh(new THREE.PlaneGeometry(4, 7), W.nature.envMat('fabric', 0x8a1a10, { emissive: 0x3a0800, ei: 0.4 })); ban.position.set(0, 9, -9.5); scene.add(ban);
  const king = W.createKing('fire'); king.root.position.set(0, 1, -5.9); scene.add(king.root);
  const pl = new THREE.PointLight(0xffa060, 14, 18, 1.4); pl.position.set(0, 7, 0); scene.add(pl);
  return { torches, king };
}
export default {
  duration: dur(13), mood: 'interior', bloom: 0.55,
  setup({ scene, lib, lights }) {
    const room = throneRoom(scene, lib, lights);
    const sc = W.scroll({ lines: ['', ''], w: 1.6, h: 2.2, paper: '#1a1014', ink: '#ff2020' });
    scene.add(sc.group); sc.open(0.02);
    const smoke = W.fire(sc.group, { n: 18, size: 0.5, h: 2, spread: 0.4, light: 4, seed: 7, dark: true });
    smoke.group.rotation.x = Math.PI / 2;
    return { ...room, sc, smoke };
  },
  update(t, { camera, actions: A }, { torches, king, sc, smoke }) {
    torches.forEach((f) => f.update(t));
    const arrive = A.progress(t, 0.4, 3.6, A.ease.inOut);
    sc.group.position.set(Math.sin(t * 1.3) * 0.6 * (1 - arrive), 4.6 + Math.sin(t * 2) * 0.25, A.lerp(18, -2.2, arrive));
    sc.group.rotation.set(0, Math.sin(t) * 0.4 * (1 - arrive) + t * 0.6 * (1 - arrive), 0.2 * Math.sin(t * 1.7));
    smoke.update(t);
    const notice = A.progress(t, 1.8, 2.6);
    const pose = A.blendPose(SIT, { ...SIT, torso: [-0.08, 0, 0], head: [-0.05, 0, 0], shoulderR: [-1.2, 0, -0.2], elbowR: [-0.3, 0, 0] }, notice * 0.6);
    king.setPose(A.addPose(pose, A.idle(t, 0.6)));
    king.setExpression(notice > 0.5 ? 'stern' : 'neutral', A.isBlinking(t, 1));
    const k = A.progress(t, 0, dur(13), A.ease.inOut);
    setCam(camera, L3(A, [3, 5.5, 22], [1.5, 5.6, 8], k), L3(A, [0, 4.6, -4], [0, 5.2, -5], k), A.lerp(40, 36, k), t);
  },
};
