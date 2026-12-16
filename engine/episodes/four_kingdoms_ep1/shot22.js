// FORESHADOW: a pillar of white light bursts from the temple into the night sky; on a ridge the red-eyed army turns toward it.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(22), mood: 'mystery', bloom: 0.6,
  setup({ scene, lib, lights }) {
    lights.key.intensity = 1.8; scene.fog.far = 220;
    W.forest(scene, lib, { seed: 22, zMin: -60, zMax: 60, path: 12, n: 220 });
    const T = W.temple(scene, { x: 0, z: 0 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3, 300, 3), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.set(0, 150, -1); scene.add(beam);
    const halo = W.haloSprite(0xdde8ff, 40); halo.position.set(0, 12, 0); scene.add(halo);
    const ridge = W.box(40, 4, 10, W.mat(0x1a2420), 0.4); ridge.position.set(0, 1, 90); scene.add(ridge);
    const soldiers = [-6, -2, 2, 6].map((x, i) => { const s = W.createSoldier(i); s.root.position.set(x, 3, 90 - Math.abs(x) * 0.2); s.root.rotation.y = Math.PI; scene.add(s.root); const sp = W.spear(6.5); sp.position.y = -0.4; s.hands.R.add(sp); return s; });
    const red = new THREE.PointLight(0xdde8ff, 0, 60); red.position.set(0, 14, 70); scene.add(red);
    return { T, beam, halo, soldiers, red };
  },
  update(t, { camera, actions: A }, { T, beam, halo, soldiers, red }) {
    const shoot = A.progress(t, 0.2, 1.2, A.ease.out);
    beam.scale.set(0.6 + Math.sin(t * 6) * 0.05, Math.max(0.001, shoot), 0.6 + Math.sin(t * 6) * 0.05); beam.position.y = 150 * shoot;
    halo.material.opacity = 0.4 + shoot * 0.5; halo.scale.setScalar(30 + shoot * 20 + Math.sin(t * 3) * 2);
    T.door.material.emissiveIntensity = 1 + shoot * 3;
    const turn = A.progress(t, 5.2, 6.4, A.ease.inOut);
    soldiers.forEach((s, i) => {
      s.setPose(A.addPose({ shoulderR: [-0.5, 0, -0.1], elbowR: [-1.2, 0, 0], head: [A.lerp(0.35, -0.35, A.progress(t, 5.0 + i * 0.15, 5.6 + i * 0.15, A.ease.back)), Math.sin(t + i) * 0.1 * (1 - turn), 0], torso: [-0.05 * turn, 0, 0] }, A.idle(t + i)));
    });
    red.intensity = 10 + turn * 40;
    let pos, look, fov;
    if (t < 4.0) { const k = A.progress(t, 0, 4.0, A.ease.inOut); pos = L3(A, [0, 7, 30], [0, 34, 78], k); look = L3(A, [0, 9, 0], [0, 22, 0], k); fov = A.lerp(44, 50, k); }
    else { const k = A.progress(t, 4.0, dur(22), A.ease.inOut); pos = L3(A, [13, 5, 75], [9, 5.5, 79], k); look = L3(A, [0, 6.5, 90], [0, 6.8, 90], k); fov = 44; }
    setCam(camera, pos, look, fov, t);
  },
};
