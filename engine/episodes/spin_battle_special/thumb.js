// Cover plate of the special episode: Ohm in the fusion form against the viewer with chains, cube and dragon. Text is added in thumbnail/thumb.html.
import { createKit, V, TOP } from './kit.js';
import { createFusion } from './fusion.js';
import { createDragon3 } from './dragon3.js';
import * as THREE from 'three';
export default {
  duration: 1, mood: 'sunset', bloom: 0.3,
  setup(ctx) { const K = createKit(ctx), F = createFusion(ctx.scene, K.ohm), dragon = createDragon3(K.g, { scale: 0.8 }); [[-3, 0xc090ff], [3, 0xe8ecff]].forEach(([x, c]) => { const l = new THREE.PointLight(c, 13, 16, 1.2); l.position.set(x, 7.5, 8); ctx.scene.add(l); }); return { K, F, dragon }; },
  update(t, { camera, lights }, S) {
    const { K, F, dragon } = S, { ohm, waen, fx, chains, cubes } = K; K.arena.update(2); fx.begin(2); chains.begin(2, 0.5); cubes.begin(); K.dim.set(0.35, 0x080616); lights.key.intensity = 2.9; lights.hemi.intensity = 1.5;
    ohm.root.position.set(-2.5, TOP, 1.5); ohm.root.rotation.y = 0.35; ohm.setPose({ shoulderL: [-0.3, 0, 0.6], elbowL: [-0.8, 0, 0], shoulderR: [-0.3, 0, -0.6], elbowR: [-0.8, 0, 0], head: [-0.02, 0.05, 0], hipL: [-0.2, 0, 0.14], hipR: [0.2, 0, -0.14], kneeL: [0.3, 0, 0] }); ohm.setExpression('angry', false); ohm.root.updateMatrixWorld(true); F.set(2, { crown: 1, core: 1, arms: 1, cape: 1, aura: 0.1 });
    waen.root.position.set(2.7, TOP, 1.5); waen.root.rotation.y = -0.35; waen.setPose({ shoulderR: [-1.0, 0, -0.5], elbowR: [-1.4, 0, 0], shoulderL: [-2.6, 0, 0.15], elbowL: [-0.4, 0, 0], openL: [1, 0, 0], head: [0.02, -0.05, 0], hipL: [0.2, 0, 0.14], hipR: [-0.2, 0, -0.14], kneeR: [0.3, 0, 0] }); waen.setExpression('smirk'); waen.root.updateMatrixWorld(true); waen.tag.visible = false;
    dragon.set(2, V(6.0, 0, -7.5), { dir: -1, yaw: 0.9, k: 1, jaw: 0.9, fire: 0.5, reach: 0.2, flap: 0.3 }); const h = K.handW(waen, 'R'); chains.path([h, V(1.0, 2.6, 4.4), V(-0.6, 1.6, 5.2), V(-3.5, 1.0, 5.6), V(-7, 1.4, 5)], 1, { s: 1.6 }); const l = K.handW(waen, 'L'); cubes.put(l.x - 0.5, l.y + 1.7, l.z, 1.7, 0.5, 0.7, 0.1);
    fx.swirl(-2.5, 0, 0.5, { r: 2.6, h: 9, n: 120, col: 0x9a4aff, col2: 0xffffff, size: 0.4, k: 0.7 }); chains.end(); fx.end(); K.tag(camera, false); camera.position.set(0, 3.0, 20.6); camera.fov = 48; camera.updateProjectionMatrix(); camera.lookAt(0, 6.0, 0);
  },
};
