// Cover plate for the 60-skills clip: Ohm facing the camera with dragon wings and the flame sword, fire dragon coiling behind.
// node render.mjs shots/skills_cover.js plate.png --still 1   (text and small pictures are added in episodes/2026-12-26_spin_battle_skills/thumbnail)
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createOhm } from '../lib/ohm.js';
import { brawlTrack, applyBrawl } from '../lib/brawl.js';
import '../lib/skills/index.js';
import { createFx } from '../lib/skills/fx.js';
import { RACES, WEAPONS, PETS } from '../lib/skills/kits.js';
export default {
  duration: 2, mood: 'sunset', bloom: 0.42,
  setup({ scene, lights }) {
    const arena = createArena(scene, { pillars: 0 }); lights.key.color.set(0xffd8b0); lights.key.position.set(-4, 11, 19); lights.key.intensity = 3.4; lights.hemi.intensity = 1.5; lights.rim.color.set(0xff8a40); lights.rim.position.set(6, 10, -12); lights.rim.intensity = 4;
    const night = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.MeshBasicMaterial({ color: 0x0b0720, transparent: true, opacity: 0.6, depthWrite: false, fog: false })); night.position.set(0, 20, -14.5); night.renderOrder = -1; scene.add(night);
    const A = createOhm(); scene.add(A.root); const g = new THREE.Group(); g.position.y = ARENA_TOP; scene.add(g);
    return { arena, A, fx: createFx(g), wings: RACES.dragon(A), sword: WEAPONS.flamesword(A), pet: PETS.lavadragon(g), tr: brawlTrack([[0, 'liftR', 0], [2, 'liftR', 0]]) };
  },
  update(t, { camera }, { arena, A, fx, wings, sword, pet, tr }) {
    arena.update(t); applyBrawl(A, { ...tr(1), yaw: -Math.PI / 2 + 0.25 }, ARENA_TOP); A.setExpression('angry', false); wings.set(1, t, {}); sword.set(1, t, {});
    fx.begin(t); pet.set(1, t, { x: 2.5, y: 7.3, z: -3.5, ry: Math.PI + 0.5, scale: 1.3, jaw: 1 });
    fx.swirl(0, 0, -4.6, { r: 3.2, r1: 4, h: 9, n: 150, col: 0xff5a10, col2: 0xffc040, size: 0.5, speed: 4, k: 0.8 }); fx.circle(0, 0.08, 0, 4.4, 0xff7a20, 1); fx.end();
    camera.fov = 40; camera.position.set(-1.2, 3.4, 16.4); camera.lookAt(0.1, 4.6, 0); camera.updateProjectionMatrix();
  },
};
