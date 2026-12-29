// Cover plate for SS1 R1M2: skeleton against golem, both with the reaper's scythe. Text is added in thumbnail/thumb.html.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createFx } from '../../lib/skills/fx.js';
import { createPair, farEmbers } from './fighters.js';
export default {
  duration: 1, mood: 'sunset', bloom: 0.42,
  setup({ scene, stage, lights }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 2.3; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 0.95; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff); stage.renderer.toneMappingExposure = 0.95;
    const pair = createPair(scene), fx = createFx(scene, { N: 1500, NS: 60 }); [[-3.4, 0x50ff9a], [3.6, 0xff70b8]].forEach(([x, c]) => { const l = new THREE.PointLight(c, 9, 16, 1.3); l.position.set(x, 6, 6.5); scene.add(l); }); const w = new THREE.PointLight(0xffe8d0, 6, 16, 1.3); w.position.set(0, 5.5, 8); scene.add(w);
    return { arena, fx, ...pair };
  },
  update(t, { camera, actions: A }, S) {
    const [p, b] = S.men, { fx } = S; S.arena.update(t); S.race[0].set(1, 2); S.race[1].set(1, 2, {}); S.weapon[0].set(1, 2, { tilt: 0.25 }); S.weapon[1].set(1, 2, { tilt: 0.25 }); S.petG.visible = false; p.tag.visible = b.tag.visible = false;
    p.root.position.set(-2.15, ARENA_TOP, 2); p.root.rotation.y = 0.42; p.setPose({ shoulderR: [-2.95, 0, 0.12], elbowR: [-0.1, 0, 0], shoulderL: [-0.6, 0, 0.75], elbowL: [-1.3, 0, 0], torso: [0.08, 0.12, 0], head: [0.02, 0.05, -0.05], hipL: [-0.4, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.15], kneeR: [0.2, 0, 0], hipsY: -0.12 }); p.setExpression('angry', false);
    b.root.position.set(2.15, ARENA_TOP, 2); b.root.rotation.y = -0.42; b.setPose({ shoulderR: [-3.0, 0, 0.15], elbowR: [-0.1, 0, 0], shoulderL: [-0.5, 0, 0.7], elbowL: [-1.0, 0, 0], torso: [0.08, -0.12, 0], head: [0.02, -0.05, 0.05], hipL: [0.3, 0, 0.15], kneeL: [0.2, 0, 0], hipR: [-0.4, 0, -0.15], kneeR: [0.4, 0, 0], hipsY: -0.12 }); b.setExpression('determined', false);
    fx.begin(2); fx.swirl(-2.15, ARENA_TOP, 0.2, { r: 2.1, h: 9, n: 80, col: 0x39ff88, col2: 0xe0ffe8, size: 0.42, k: 0.9 }); fx.swirl(2.15, ARENA_TOP, 0.2, { r: 2.2, h: 9, n: 80, col: 0xff4fa3, col2: 0xffd0e8, size: 0.42, k: 0.9 }); fx.burst(0.32, 0, 4.4, 1, { n: 60, col: 0xffd070, col2: 0xffffff, sp: 14, life: 0.9, size: 0.3 }); fx.glow(0, 4.4, -1, 8, 0xffb050, 0.35); fx.end();
    camera.position.set(0, 3.0, 19.5); camera.fov = 48; camera.updateProjectionMatrix(); camera.lookAt(0, 6.6, 0);
  },
};
