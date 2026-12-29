// Cover plate for SS1 R1M3: golem against golem, water and bow against lava and shield. Text is added in thumbnail/thumb.html.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createFx } from '../../lib/skills/fx.js';
import { createPair, farEmbers } from './fighters.js';
export default {
  duration: 1, mood: 'sunset', bloom: 0.42,
  setup({ scene, stage, lights }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 2.3; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 0.95; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff); stage.renderer.toneMappingExposure = 0.95;
    const pair = createPair(scene), fx = createFx(scene, { N: 1500, NS: 60 }); [[-3.4, 0x6ab0ff], [1.0, 0xff9a40]].forEach(([x, c]) => { const l = new THREE.PointLight(c, 9, 16, 1.3); l.position.set(x, 7.5, 6.5); scene.add(l); }); const w = new THREE.PointLight(0xffe8d0, 6, 16, 1.3); w.position.set(0, 5.5, 8); scene.add(w);
    pair.men[1].root.traverse((o) => { const c = o.material?.color?.getHex(); if (c === 0x2a6fd8 || c === 0xf2c14a) { o.material.metalness = 0; o.material.roughness = 0.95; o.material.color.multiplyScalar(0.4); } });   // no glare on the shield
    return { arena, fx, ...pair };
  },
  update(t, { camera, actions: A }, S) {
    const [p, b] = S.men, { fx } = S; S.arena.update(t); S.race[0].set(1, 2); S.race[1].set(1, 2, {}); S.weapon[0].set(1, 2, { pull: 0.1 }); S.weapon[1].set(1, 2, {}); S.petG.visible = false; p.tag.visible = b.tag.visible = false;
    p.root.position.set(-2.3, ARENA_TOP, 2); p.root.rotation.y = 0.3; p.setPose({ shoulderL: [-0.35, 0, 0.35], elbowL: [-0.6, 0, 0], shoulderR: [-2.9, 0, -0.05], elbowR: [-0.15, 0, 0], torso: [0.08, 0.12, 0], head: [0.02, 0.05, -0.05], hipL: [-0.4, 0, 0.15], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.15], kneeR: [0.2, 0, 0], hipsY: -0.12 }); p.setExpression('angry', false);
    b.root.position.set(2.3, ARENA_TOP, 2); b.root.rotation.y = -0.3; b.setPose({ shoulderR: [-2.9, 0, -0.1], elbowR: [-0.15, 0, 0], shoulderL: [-1.05, 0, 0.15], elbowL: [-0.75, 0, 0], torso: [0.08, -0.12, 0], head: [0.02, -0.05, 0.05], hipL: [0.3, 0, 0.15], kneeL: [0.2, 0, 0], hipR: [-0.4, 0, -0.15], kneeR: [0.4, 0, 0], hipsY: -0.12 }); b.setExpression('determined', false);
    fx.begin(2); fx.swirl(-2.3, ARENA_TOP, 0.2, { r: 2.2, h: 9, n: 130, col: 0x2a9aff, col2: 0xd8f6ff, size: 0.46, k: 0.9 }); for (let i = 0; i < 9; i++) { const an = i * 0.7; fx.jet([2.3 + Math.cos(an) * 2.0, ARENA_TOP, 1 + Math.sin(an) * 1.6], [2.3 + Math.cos(an) * 2.2, 4.5 + 2 * Math.sin(i * 3), 0.6 + Math.sin(an) * 1.6], { n: 26, col: 0xff4a08, col2: 0xffc040, size: 0.8, spread: 0.5, life: 0.5, seed: i * 9 }); }
    for (let i = 0; i < 90; i++) { const v = fx.rand(i, 1) * 2 - 1, a = i * 2.4, q = Math.sqrt(1 - v * v), r = 1.15 + 0.25 * fx.rand(i, 2), k = 0.3 + 0.3 * fx.rand(i, 3); fx.put('blob', -2.9 + Math.cos(a) * q * r, 9.5 + v * r, 2.4 + Math.sin(a) * q * r, k, k, k, 0, i, 0, i % 3 ? 0x2a8aff : 0xc0ecff); }
    fx.swirl(-2.9, 8.2, 2.4, { r: 1.9, h: 2.6, n: 90, col: 0x3aa0ff, col2: 0xffffff, size: 0.32, k: 1 }); fx.burst(0.35, -2.9, 9.5, 2.4, { n: 70, col: 0x5ac0ff, col2: 0xffffff, sp: 6, life: 0.9, size: 0.34 });
    for (let i = 0; i < 60; i++) { const v = fx.rand(i, 4) * 2 - 1, a = i * 2.4, q = Math.sqrt(1 - v * v), r = 1.1, k = 0.3 + 0.25 * fx.rand(i, 5); fx.put('rock', 1.35 + Math.cos(a) * q * r, 9.5 + v * r, 2.4 + Math.sin(a) * q * r, k, k, k, i, i, 0, i % 3 ? 0xff5a10 : 0x4a2018, i % 3 ? 1.6 : 1); }
    for (let i = 0; i < 7; i++) fx.jet([1.35 + (i - 3) * 0.36, 9.6, 2.6], [1.35 + (i - 3) * 0.45, 12.4 - Math.abs(i - 3) * 0.4, 2.2], { n: 34, col: 0xff4a08, col2: 0xffc040, size: 0.7, spread: 0.45, life: 0.5, seed: i * 13 }); fx.end();
    camera.position.set(0, 3.0, 19.5); camera.fov = 48; camera.updateProjectionMatrix(); camera.lookAt(0, 6.6, 0);
  },
};
