// look test: goblin viewer (sword, chicken) and skeleton Red (bow, wolf, rocks)
import * as THREE from 'three';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import * as F from '../lib/forms.js';
import * as G from '../lib/forms_more.js';
const AIM = { shoulderR: [-1.5, 0, -0.4], elbowR: [0, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [-2.0, 0, 0], torso: [0, 0.4, 0], head: [0, -0.3, 0] };
export default { duration: 4, mood: 'sunset', bloom: 0.5,
  setup({ scene, lights, stage }) { const arena = createArena(scene); lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-6, 15, 14); lights.hemi.intensity = 1.1; stage.renderer.toneMappingExposure = 1.1;
    const y = createViewer({ name: '@ดีม', accent: VIEWER_ACCENTS.purple }); y.root.position.set(-2.8, ARENA_TOP, 0); scene.add(y.root);
    const r = createRival(); r.root.position.set(2.8, ARENA_TOP, 0); scene.add(r.root);
    return { arena, y, r, a: G.goblinKit(y), b: G.swordKit(y), c: G.chickenKit(y, { pos: [-2, 0, 2], size: 0.9 }), d: G.skeletonKit(r), e: G.bowKit(r), f: F.wolfKit(r, { pos: [2.4, 0, 1.5] }), g: G.rockAura(scene, r), m: G.createMeteor(scene) }; },
  update(t, { camera, actions: A }, S) { S.arena.update(t); S.y.setPose(A.POSES.fightReady); S.r.setPose(t > 1.4 && t < 2.8 ? AIM : A.POSES.relaxed); S.y.setExpression('smirk'); S.r.setExpression('smirk');
    S.a.set(1, t); S.b.set(1); S.c.set(1, t, { flap: t > 2 ? 1 : 0, peck: t > 3 ? 1 : 0 }); S.d.set(1, t); S.e.set(1, { draw: 1, nocked: true }); S.f.set(1, t); S.g.update(t, 1);
    S.m.set(true, new THREE.Vector3(0, 9, -3), new THREE.Vector3(-0.3, -0.9, 0.2).normalize(), 1.2, t);
    const a = t > 1.4 && t < 2.8 ? -1.2 : 0; camera.position.set(Math.sin(a) * 15, 5.5, Math.cos(a) * 15); camera.fov = 55; camera.updateProjectionMatrix(); camera.lookAt(0, 4.5, 0); } };
