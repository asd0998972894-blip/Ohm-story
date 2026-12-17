// FACE: Ohm on the palace wall at night, lit by the distant torches - he recognises the face (knows 88.96 = local 1.4):
// shock, and the camera snaps in. Fade to black is done in the edit (87.56-93.50).
import * as THREE from 'three';
import { dur, setCam, L3, applyLook, fireValley, WALLTOP } from './common.js';
export default {
  duration: dur(21), mood: 'night', bloom: 0.7, aperture: 0.0016,
  setup({ stage, scene, lib, lights, createOhm }) {
    applyLook(stage, scene, lights, 'night');
    const V = fireValley(scene, lib, { night: true, darkTowers: [] });
    const ohm = createOhm(); ohm.root.position.copy(WALLTOP); scene.add(ohm.root);
    const warm = new THREE.PointLight(0xff7a40, 40, 26, 1.4); warm.position.set(WALLTOP.x - 3, WALLTOP.y + 6, WALLTOP.z + 9); scene.add(warm);
    return { V, ohm, hp: new THREE.Vector3() };
  },
  update(t, { camera, actions: A }, { V, ohm, hp }) {
    V.update(t + 33, 1);
    const sh = A.progress(t, 1.35, 1.75, A.ease.out);
    ohm.setPose(A.addPose(A.blendPose(A.POSES.alert, A.POSES.shocked, sh), A.idle(t, 0.4)));
    ohm.setExpression(t < 1.35 ? 'surprised' : 'scared', t > 3.2 ? false : A.isBlinking(t + 0.3));
    ohm.joints.head.getWorldPosition(hp);
    const k = A.progress(t, 0, 1.35, A.ease.inOut), snap = A.progress(t, 1.4, 2.1, A.ease.out), drift = A.progress(t, 2.1, dur(21), A.ease.inOut);
    let pos = L3(A, [1.6, hp.y - 0.6, hp.z + 9.5], [1.2, hp.y - 0.4, hp.z + 8.0], k);
    pos = L3(A, pos, [0.5, hp.y - 0.3, hp.z + 6.0], snap); pos = L3(A, pos, [0.4, hp.y - 0.2, hp.z + 5.4], drift);
    setCam(camera, [pos[0], pos[1] + 0.5, pos[2]], [hp.x, hp.y + 0.6, hp.z], A.lerp(34, 30, snap), t);
  },
};
