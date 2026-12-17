// ALARM: night. The great bronze bell on the palace mesa starts to swing - the alarm rings across the city
// (bell word 75.92 = local 1.1). All city fires are golden now (74.82-78.30).
import * as THREE from 'three';
import * as F from '../../lib/fireland.js';
import { dur, setCam, L3, applyLook, fireValley, armyRidge } from './common.js';
export default {
  duration: dur(18), mood: 'night', bloom: 0.7, aperture: 0.0003,
  setup({ stage, scene, lib, lights }) {
    applyLook(stage, scene, lights, 'night');
    const V = fireValley(scene, lib, { night: true, darkTowers: [] }); armyRidge(scene);
    const B = F.bellTower(scene, { x: -20, z: -128, h: 26 }); B.group.position.y = 17.5;
    const bl = new THREE.PointLight(0xffa050, 30, 40, 1.4); bl.position.set(-14, 50, -118); scene.add(bl);
    return { V, B };
  },
  update(t, { camera, actions: A }, { V, B }) {
    V.update(t + 20, 1);
    const sw = A.progress(t, 0.9, 1.6, A.ease.out); B.update(t - 0.9, sw);
    const hit = sw > 0 ? Math.pow(Math.max(0, Math.cos((t - 0.9) * 5.2)), 24) : 0;
    const k = A.progress(t, 0, dur(18), A.ease.inOut), sh = hit * 0.35;
    const pos = L3(A, [-2, 42, -93], [-7, 45, -103], k);
    setCam(camera, [pos[0] + Math.sin(t * 53) * sh, pos[1] + Math.cos(t * 47) * sh, pos[2]], L3(A, [-15, 47, -133], [-18, 49.5, -131], k), 44, t);
  },
  focusOn() { return new THREE.Vector3(-20, 50, -128); },
};
