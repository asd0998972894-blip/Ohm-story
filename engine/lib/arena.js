// Battle arena for the "spin battle" series, built in the channel's standard Toon World style (lib/toonworld.js):
// a stone fighting ring at dusk with carved rings, stone pillars with fire braziers, pine forest, bushes,
// mountains on the horizon, glowing embers. Reused by every shot of the series so the place stays the same.
// Fighters stand on the ring at y = ARENA_TOP. Call arena.update(t) every frame (sky, fire, embers).
import * as THREE from 'three';
import * as T from './toonworld.js';
import { rng } from './stage.js';

export const ARENA_TOP = 0.3;

export function createArena(scene, { radius = 14, pillars = 10, seed = 6, mode = 'dusk', openFront = false } = {}) {   // openFront: no trees or bushes near the ring on the camera side, for low and moving cameras
  const P = T.PALETTE[mode];
  T.toonSky(scene, { mode, cloudCover: 0.45, swirl: 0.15, swirlDir: [-0.5, 0.5, -0.8] });
  scene.fog = new THREE.FogExp2(P.fog, 0.0055);
  T.mountains(scene, { mode, radius: 400, height: [60, 120], seed: seed + 1 });
  T.toonGround(scene, { mode, seed, flatRadius: 60, hill: 40, size: 900 });

  // the ring: stone side, cobble top with carved rings and spokes, a step around it
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.4, ARENA_TOP, 96), [
    T.stoneMat(P.stoneDark, 30, 1), T.cobbleMat(P.plaza, radius / 1.6, radius / 1.6), T.mat(0x3a3630),
  ]);
  ring.position.y = ARENA_TOP / 2; ring.receiveShadow = true; scene.add(ring);
  const carve = T.mat(P.stoneDark, { rough: 0.9 });
  for (const rr of [0.18, 0.55, 0.92]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(radius * rr - 0.12, radius * rr + 0.12, 96), carve);
    m.rotation.x = -Math.PI / 2; m.position.y = ARENA_TOP + 0.01; scene.add(m);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, radius * 0.35), carve);
    m.rotation.x = -Math.PI / 2; m.rotation.z = -a; m.position.set(Math.sin(a) * radius * 0.37, ARENA_TOP + 0.012, Math.cos(a) * radius * 0.37); scene.add(m);
  }
  const step = new THREE.Mesh(new THREE.CylinderGeometry(radius + 1.4, radius + 1.8, 0.16, 96), T.stoneMat(P.stoneDark, 34, 1));
  step.position.y = 0.08; step.receiveShadow = true; scene.add(step);

  // stone pillars with fire braziers
  const r = rng(seed * 7), braziers = [];
  const iron = T.mat(0x2a2420, { rough: 0.5 });
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2 + Math.PI / pillars, pr = radius + 3.4;
    const x = Math.cos(a) * pr, z = Math.sin(a) * pr, h = 5.5 + r() * 1.2;
    const add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; };
    add(new THREE.CylinderGeometry(1.15, 1.3, 0.8, 10), T.stoneMat(P.stoneDark, 3, 1), 0.4);
    add(new THREE.CylinderGeometry(0.75, 0.85, h, 12), T.stoneMat(P.stone, 2, h / 2), h / 2 + 0.8);
    add(new THREE.CylinderGeometry(1.05, 0.9, 0.5, 10), T.stoneMat(P.stoneDark, 3, 1), h + 1.05);
    add(new THREE.CylinderGeometry(0.95, 0.55, 0.55, 12), iron, h + 1.55);
    const fire = T.toonFire(scene, { x, z, y: h + 1.7, scale: 0.75, seed: seed + i });
    braziers.push({ x, y: h + 2, z, fire });
  }

  // scenery: pine forest beyond a clearing, round trees and bushes nearer, rocks as bushes' cousins
  // keep a clear corridor on the +z side (the usual camera side) so crane moves don't fly through trees
  const lane = (x, z, w) => z > 0 && Math.abs(x) < w;
  const pines = [], round = [], bush = [];
  for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = radius + 26 + r() * 150; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!(lane(x, z, openFront ? 80 : 16) && d < 90)) pines.push([x, z]); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = radius + 12 + r() * 14; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!lane(x, z, 12) && !(openFront && z > 2)) round.push([x, z]); }
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = radius + 5.5 + r() * 18; if (!(openFront && Math.sin(a) > -0.1)) bush.push([Math.cos(a) * d, Math.sin(a) * d]); }
  T.toonTrees(scene, { positions: pines, kind: 'pine', mode, seed: seed + 2, scale: [2.4, 4.2] });
  T.toonTrees(scene, { positions: round, kind: 'autumn', mode, seed: seed + 3, scale: [1.6, 2.4] });
  T.bushes(scene, { positions: bush, mode, seed: seed + 4, scale: [1.2, 2.2] });
  const embers = T.floaters(scene, { area: radius * 3.5, height: 12, color: 0xffa040, size: 0.16, count: 260, rise: 0.5, seed });
  T.groundMist(scene, { mode, radius: 160, opacity: 0.12, y: 0.5 });

  function update(t) {
    T.tick(t);
    for (const b of braziers) b.fire.update(t);
    embers.update(t);
  }
  update(0);
  return { update, land: { pathAt: () => 0, heightAt: () => 0 }, radius, top: ARENA_TOP, braziers };
}
