// OHM: in the burning village villagers fight back with elemental powers; Ohm looks at his own empty hands.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3 } from './common.js';
export default {
  duration: dur(16), mood: 'danger', bloom: 0.55,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(5, 12, 12); lights.key.intensity = 3.0; lights.key.color.set(0xffc8a8); lights.fill.color.set(0x6a4040); lights.fill.intensity = 0.9; scene.fog.far = 90;
    const v = W.village(scene, lib, { burning: true, seed: 33 });
    const ohm = createOhm(); ohm.root.position.set(0, 0, 2); scene.add(ohm.root);
    const pl = new THREE.PointLight(0xffa070, 10, 14, 1.3); pl.position.set(0.5, 3.2, 7); scene.add(pl);
    const vill = [[-6, -5, 0x0, 'fire'], [6, -6, 0x0, 'water']].map(([x, z, _, el], i) => { const n = W.createVillager(i + 1); n.root.position.set(x, 0, z); n.root.rotation.y = Math.PI + (i ? -0.4 : 0.4); scene.add(n.root); return { n, el }; });
    const balls = vill.map(({ n, el }, i) => { const b = new W.THREE.Mesh(new W.THREE.SphereGeometry(0.5, 24, 16), W.glowMat(el === 'fire' ? 0xff6a1a : 0x4ac8ff, 3)); scene.add(b); const h = W.haloSprite(el === 'fire' ? 0xff6a1a : 0x4ac8ff, 3); b.add(h); return b; });
    const embers = lib.particles(scene, { count: 300, area: 30, height: 14, color: 0xff8a3a, size: 0.09, seed: 6 });
    return { v, ohm, vill, balls, embers };
  },
  update(t, { camera, actions: A }, { v, ohm, vill, balls, embers }) {
    v.update(t); embers.update(t, { fall: -1.4, drift: 0.7 });
    vill.forEach(({ n }, i) => {
      const cyc = ((t + i * 0.8) % 1.6) / 1.6;
      const throwK = cyc < 0.3 ? cyc / 0.3 : 1 - (cyc - 0.3) / 0.7;
      n.setPose(A.addPose(A.blendPose(A.POSES.fightReady, { ...A.POSES.pointFwd, shoulderR: [-1.6, 0, -0.1] }, throwK), A.idle(t)));
      n.setExpression('angry');
      const b = balls[i], fly = cyc < 0.3 ? 0 : (cyc - 0.3) / 0.7;
      const hx = n.root.position.x, hz = n.root.position.z;
      b.position.set(hx + (i ? -0.8 : 0.8) * (1 - fly) + (i ? 4 : -4) * fly * 0.3, 4.5 + fly * 1.5, hz - 1.5 - fly * 28);
      b.rotation.set(t * 4, t * 5, 0); b.visible = cyc > 0.25;
    });
    const look = A.progress(t, 2.2, 3.0, A.ease.inOut);
    const turn = A.progress(t, 0.2, 1.0);
    let pose = A.blendPose(A.POSES.alert, { head: [0.5, 0, 0], torso: [0.08, 0, 0], shoulderL: [-1.1, 0, 0.05], shoulderR: [-1.1, 0, -0.05], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0] }, look);
    pose = A.addPose(pose, A.idle(t));
    if (t > 4.2) pose = A.addPose(pose, { elbowL: [Math.sin(t * 2) * 0.1, 0, 0], head: [0, Math.sin(t * 1.3) * 0.05, 0] });
    ohm.setPose(pose);
    ohm.root.rotation.y = A.lerp(-0.6, 0, turn);
    ohm.setExpression(t < 2.2 ? 'scared' : t < 4 ? 'sad' : 'sad', A.isBlinking(t));
    const k = A.progress(t, 0, dur(16), A.ease.inOut);
    const c = A.progress(t, 2.0, 3.4, A.ease.inOut);
    setCam(camera, L3(A, [2.5, 4.4, 14], [1.4, 4.6, 10.4], c), L3(A, [0, 4.4, 0], [0, 4.0, 2], c), A.lerp(42, 38, c), t);
  },
};
