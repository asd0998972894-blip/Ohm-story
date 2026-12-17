// BALANCE BREAKS (infographic, same star field): the centre is empty now; the four orbs drift apart, crack, flicker
// and leak black smoke. Slow push in.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { legendSet, ORBS } from './shot04.js';
import { dur, billboard, setCam, L3 } from './common.js';
export default {
  duration: dur(6), mood: 'mystery', bloom: 0.55, dof: false,
  setup({ scene, lib, stage }) {
    stage.sky.visible = false; const s = legendSet(scene, lib);
    s.core.group.visible = false; s.coreLabel.visible = false; s.beams.forEach((b) => (b.visible = false));
    const socket = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: 0x5a6a8a, transparent: true, opacity: 0.5 }));
    socket.position.set(0, 6, 0); scene.add(socket);
    const smokes = ORBS.map((o, i) => W.smoke(scene, { x: o.pos[0], y: o.pos[1] - 0.5, z: 0.2, n: 10, size: 1.4, h: 5, color: 0x120a18, opacity: 0.7, seed: i + 3, speed: 0.25, spread: 0.8 }));
    return { ...s, socket, smokes };
  },
  update(t, { camera, actions: A }, { stars, orbs, labels, smokes, socket }) {
    const D = dur(6), crack = A.progress(t, 0.8, 5.5), apart = A.progress(t, 0.3, D, A.ease.inOut);
    orbs.forEach((o, i) => {
      const p = ORBS[i].pos, dx = Math.sign(p[0]) * apart * 0.55, dy = (p[1] > 6 ? 1 : -1) * apart * 0.5;
      o.group.position.set(p[0] + dx, p[1] + dy + Math.sin(t * 1.2 + i) * 0.15, 0);
      o.update(t, 1 - crack * 0.55, crack);
      labels[i].position.set(o.group.position.x, o.group.position.y - 2.0, 0.4); labels[i].material.opacity = 1 - crack * 0.5; billboard(labels[i], camera);
      smokes[i].group.position.set(o.group.position.x, o.group.position.y - 0.4, 0.2); smokes[i].update(t, crack);
    });
    socket.material.opacity = 0.45 + 0.2 * Math.sin(t * 2);
    stars.update(t, { drift: 0.4 });
    const k = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [-4, 7.5, 32], [0, 6.5, 26], k), [0, 6, 0], 40, t, W.shake(t, crack * 0.04));
  },
};
