// Cover plate for SS1 R2M2: ninja against ninja, water and sword against fire and shield, a meteor over both. Text is added in thumbnail/thumb.html.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createFx } from '../../lib/skills/fx.js';
import { createPair, farEmbers, skyRock, makeRock } from './fighters.js';
export default {
  duration: 1, mood: 'sunset', bloom: 0.42,
  setup({ scene, stage, lights }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 2.5; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 1.05; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff); stage.renderer.toneMappingExposure = 0.98;
    const pair = createPair(scene), fx = createFx(scene, { N: 1700, NS: 160 }); [[-3.4, 0xa0d8ff], [3.0, 0xffc090]].forEach(([x, c]) => { const l = new THREE.PointLight(c, 9, 16, 1.3); l.position.set(x, 7.5, 6.5); scene.add(l); }); const w = new THREE.PointLight(0xffe8d0, 7, 16, 1.3); w.position.set(0, 5.5, 8); scene.add(w);
    return { arena, fx, rock: makeRock(scene), ...pair };
  },
  update(t, { camera, actions: A }, S) {
    const [p, b] = S.men, { fx } = S; S.arena.update(t); S.race.forEach((q) => q.set(1, 2, { wind: 0.7 })); S.weapon[0].set(1, 2, { scale: 1.15 }); S.weapon[1].set(1, 2, { scale: 0.85 }); S.pet[0].set(1, 2, { x: -5.0, y: ARENA_TOP, z: 3.4, ry: -0.9 }); S.pet[1].set(1, 2, { x: 5.0, y: ARENA_TOP, z: 3.4, ry: -2.2 }); p.tag.visible = b.tag.visible = false;
    p.root.position.set(-2.4, ARENA_TOP, 2); p.root.rotation.y = 0.3; p.setPose({ shoulderL: [-0.6, 0, 0.45], elbowL: [-1.2, 0, 0], shoulderR: [-2.9, 0, -0.05], elbowR: [-0.15, 0, 0], torso: [0.08, 0.12, 0], head: [0.02, 0.05, -0.05], hipL: [-0.4, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.15], kneeR: [0.2, 0, 0], hipsY: -0.12 }); p.setExpression('angry', false);
    b.root.position.set(2.4, ARENA_TOP, 2); b.root.rotation.y = -0.3; b.setPose({ shoulderR: [-2.7, 0, -0.35], elbowR: [-0.5, 0, 0], shoulderL: [-0.45, 0, 0.35], elbowL: [-1.0, 0, 0], torso: [0.08, -0.12, 0], head: [0.02, -0.05, 0.05], hipL: [0.3, 0, 0.15], kneeL: [0.2, 0, 0], hipR: [-0.4, 0, -0.15], kneeR: [0.4, 0, 0], hipsY: -0.12 }); b.setExpression('determined', false);
    fx.begin(2); fx.swirl(-2.4, ARENA_TOP, 0.2, { r: 2.4, h: 11, n: 170, col: 0x2a8aff, col2: 0xe8fbff, size: 0.5, k: 1 }); for (let q = 0; q < 158; q++) { const u = q / 158, an = u * 11, J = (n) => (fx.rand(q, n) - 0.5) * 1.7, z = 0.14 + 0.5 * fx.rand(q, 1) ** 2; fx.put('blob', -2.8 + Math.cos(an) * (2.4 + u) + J(2), 0.6 + u * 11 + J(3), -1.2 + Math.sin(an) * 1.6 + J(4), z, z, z, 0, 0, 0, q % 3 ? 0x2a94ea : 0xeafcff); }
    fx.swirl(2.6, ARENA_TOP, 0.2, { r: 2.4, h: 11, n: 230, col: 0xff4a08, col2: 0xffc040, size: 0.75, k: 1 }); fx.jet([3.2, 0.3, -1.4], [3.2, 9, -1.8], { n: 240, col: 0xff4a08, col2: 0xffc040, size: 1.2, spread: 2.2, life: 0.6, k: 0.9 });
    skyRock(S.rock, fx, 0, 13.0, -5, 2.7, 2, 1, 260); fx.light(3.4, 8, 3, 0xff7a20, 13); fx.light(-3.4, 8, 3, 0x3aa8ff, 12); fx.end();
    camera.position.set(0, 3.0, 19.5); camera.fov = 48; camera.updateProjectionMatrix(); camera.lookAt(0, 6.6, 0);
  },
};
