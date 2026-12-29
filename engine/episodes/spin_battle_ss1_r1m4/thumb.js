// Cover plate for SS1 R1M4: goblin against golem, giant hammer against giant hammer, darkness against lightning. Text is added in thumbnail/thumb.html.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createFx } from '../../lib/skills/fx.js';
import { createPair, farEmbers, darkAura } from './fighters.js';
export default {
  duration: 1, mood: 'sunset', bloom: 0.42,
  setup({ scene, stage, lights }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 2.5; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 1.05; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff); stage.renderer.toneMappingExposure = 0.98;
    const pair = createPair(scene), fx = createFx(scene, { N: 1700, NS: 160 }); [[-3.4, 0xb080ff], [3.0, 0xffd890]].forEach(([x, c]) => { const l = new THREE.PointLight(c, 9, 16, 1.3); l.position.set(x, 7.5, 6.5); scene.add(l); }); const w = new THREE.PointLight(0xffe8d0, 7, 16, 1.3); w.position.set(0, 5.5, 8); scene.add(w);
    return { arena, fx, ...pair };
  },
  update(t, { camera, actions: A }, S) {
    const [p, b] = S.men, { fx } = S; S.arena.update(t); S.race[0].set(1, 2, { club: 0 }); S.race[1].set(1, 2, {}); S.weapon.forEach((w) => w.set(1, 2, { scale: 1.15 })); S.petG.visible = false; p.tag.visible = b.tag.visible = false;
    p.root.position.set(-2.4, ARENA_TOP, 2); p.root.rotation.y = 0.3; p.setPose({ shoulderL: [-0.6, 0, 0.45], elbowL: [-1.2, 0, 0], shoulderR: [-2.9, 0, -0.05], elbowR: [-0.15, 0, 0], torso: [0.08, 0.12, 0], head: [0.02, 0.05, -0.05], hipL: [-0.4, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.15], kneeR: [0.2, 0, 0], hipsY: -0.12 }); p.setExpression('angry', false);
    b.root.position.set(2.4, ARENA_TOP, 2); b.root.rotation.y = -0.3; b.setPose({ shoulderR: [-2.9, 0, -0.1], elbowR: [-0.15, 0, 0], shoulderL: [-0.6, 0, 0.45], elbowL: [-1.2, 0, 0], torso: [0.08, -0.12, 0], head: [0.02, -0.05, 0.05], hipL: [0.3, 0, 0.15], kneeL: [0.2, 0, 0], hipR: [-0.4, 0, -0.15], kneeR: [0.4, 0, 0], hipsY: -0.12 }); b.setExpression('determined', false);
    fx.begin(2); darkAura(fx, -2.4, ARENA_TOP, 0.8, 2, 1, 8); fx.swirl(-2.4, ARENA_TOP, 0.2, { r: 2.3, h: 10, n: 170, col: 0x8a2aff, col2: 0xe0b8ff, size: 0.5, k: 1 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.4 + 1.8 * fx.rand(i, 1); fx.soft(-2.6 + Math.cos(a) * r, 2 + fx.rand(i, 2) * 9, -0.6 + Math.sin(a), 2.6, 0.45, i % 2 ? 0x1a0628 : 0x4a1488); }
    for (let i = 0; i < 6; i++) { const x = 1.2 + i * 0.85; fx.bolt([x + 0.6, 15.5, -0.8], [x - 0.2, ARENA_TOP + 0.2, 0.2 - (i % 2)], { col: i % 2 ? 0xffffff : 0xffe84a, w: 0.13, seed: i * 11 + 3, k: 0.8, jag: 1.1 }); } for (let i = 0; i < 7; i++) { const a = i * 0.9; fx.bolt([2.4 + Math.cos(a) * 1.8, 1 + i * 0.5, 3.2], [2.4 + Math.cos(a + 1.2) * 2.6, 1.6 + i * 0.5, 3.2], { col: 0xfff27a, w: 0.08, seed: i * 5, k: 0.8, jag: 0.5 }); } fx.light(3.4, 8, 3, 0xffe24a, 5); fx.light(-3.4, 8, 3, 0x9a4aff, 12); fx.end();
    camera.position.set(0, 3.0, 19.5); camera.fov = 48; camera.updateProjectionMatrix(); camera.lookAt(0, 6.6, 0);
  },
};
