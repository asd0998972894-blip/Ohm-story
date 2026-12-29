// Battle arena for the "spin battle" series, built in the channel's standard Toon World style (lib/toonworld.js):
// a fighting ring at dusk paved with real stones (dark rings and spokes, a kerb and a step), stacked stone pillars with
// fire braziers, grass, pine forest, bushes, rocks, mountains on the horizon, glowing embers. Reused by every shot of the series so the place stays the same.
// Fighters stand on the ring at y = ARENA_TOP. Call arena.update(t) every frame (sky, fire, embers).
import * as THREE from 'three';
import * as T from './toonworld.js';
import { rng } from './stage.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Painter, paveRing, paveArc, kerbRing, stonePillar, stoneTint } from './masonry.js';

const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const STONE = { day: [0xd2b684, 0x8f8678], dusk: [0xb9a878, 0x6f6a68], night: [0xa39db0, 0x625f78] };   // warm tops, cool dark accents

export const ARENA_TOP = 0.3;

export function createArena(scene, { radius = 14, pillars = 10, seed = 6, mode = 'dusk', openFront = false } = {}) {   // openFront: no trees or bushes near the ring on the camera side, for low and moving cameras
  const P = T.PALETTE[mode], [warm, cool] = STONE[mode] || STONE.dusk, R = radius, Y = ARENA_TOP;
  T.toonSky(scene, { mode, cloudCover: 0.45, swirl: 0.15, swirlDir: [-0.5, 0.5, -0.8] });
  scene.fog = new THREE.FogExp2(P.fog, 0.0024);
  T.mountains(scene, { mode, radius: 400, height: [60, 120], seed: seed + 1 });
  const ground = T.toonGround(scene, { mode, seed, flatRadius: 60, hill: 40, size: 900 });

  // ---- the ring: real stones. No stone is higher than ARENA_TOP, because cracks, glows and shadows lie just above it ----
  const S = new Painter(16384), q = rng(seed * 17 + 3), lay = { y: Y - 0.016, h: 0.10, gap: 0.030, bevel: 0.045, color: warm, spread: 0.13, wobble: 0.005 };
  const flat = (rad, y, m) => { const o = new THREE.Mesh(new THREE.CircleGeometry(rad, 72), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; scene.add(o); }, joint = T.mat(0x2c2724, { rough: 0.95 });
  flat(R * 0.94, Y - 0.085, joint); flat(R + 1.2, 0.03, joint);
  paveRing(S, { ...lay, r1: R * 0.18, size: R * 0.062, seed });                                       // the middle
  paveRing(S, { ...lay, r0: R * 0.18, r1: R * 0.215, size: R * 0.035, color: cool, seed: seed + 1 });  // three dark rings and eight spokes, like the old carving
  paveRing(S, { ...lay, r0: R * 0.53, r1: R * 0.57, size: R * 0.04, color: cool, seed: seed + 2 });
  const rows = Math.max(2, Math.round(R * 0.315 / 1.12)), t = R * 0.315 / rows, wide = 0.20;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (d, e) => [c * d - s * e, s * d + c * e];
    for (let j = 0; j < 3; j++) { const d0 = R * mix(0.215, 0.53, j / 3) + 0.03, d1 = R * mix(0.215, 0.53, (j + 1) / 3) - 0.03, [hex, v] = stoneTint(cool, q); S.slab([at(d0, -wide), at(d1, -wide), at(d1, wide), at(d0, wide)], Y - 0.12, Y - 0.018, 0.04, hex, { v }); }
    for (let k = 0; k < rows; k++) { const r0 = R * 0.215 + k * t, off = (wide + 0.02) / (r0 + t / 2); paveArc(S, { ...lay, r0, r1: r0 + t, a0: a + off, a1: a + Math.PI / 4 - off, size: t, long: 1.45, seed: seed + 5 + i * 7 + k }); }
  }
  paveRing(S, { ...lay, r0: R * 0.57, r1: R * 0.92, size: 1.28, seed: seed + 3 });
  kerbRing(S, { r: R * 0.96, w: R * 0.08 - 0.05, y0: 0.05, y1: Y - 0.016, block: 2.1, bevel: 0.075, color: cool, seed: seed + 4 });
  kerbRing(S, { r: R + 0.72, w: 1.36, y0: -0.12, y1: 0.145, block: 2.5, bevel: 0.075, color: warm, seed: seed + 5 });

  // ---- stone pillars with fire braziers ----
  const r = rng(seed * 7), braziers = [], feet = [], coals = [];
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2 + Math.PI / pillars, pr = radius + 3.4;
    const x = Math.cos(a) * pr, z = Math.sin(a) * pr, h = 5.5 + r() * 1.2, top = h + 1.28;
    stonePillar(S, { x, z, y: -0.1, h: top + 0.17, w: 1.42, ry: -a, color: warm, dark: cool, seed: seed + i }); feet.push([x, z, 1.05, 2.7]);
    S.lathe([[0.30, 0], [0.42, 0.06], [0.40, 0.14], [0.66, 0.26], [0.92, 0.46], [1.0, 0.50], [1.0, 0.60], [0.86, 0.60], [0.74, 0.44], [0, 0.38]], 14, 0x4a3c34, x, top, z);
    for (let k = 0; k < 9; k++) { const g = new THREE.DodecahedronGeometry(0.17 + q() * 0.10, 0), b = q() * 6.28, d = Math.sqrt(q()) * 0.58; g.rotateY(b).translate(x + Math.cos(b * 3) * d, top + 0.50 + q() * 0.08, z + Math.sin(b * 3) * d); coals.push(g); }
    const fire = T.toonFire(scene, { x, z, y: h + 1.7, scale: 0.75, seed: seed + i });
    braziers.push({ x, y: h + 2, z, fire });
  }
  S.build(scene); if (coals.length) scene.add(new THREE.Mesh(mergeGeometries(coals), T.mat(0x3a1206, { emissive: 0xff5a14, ei: 1.7 })));

  // scenery: pine forest beyond a clearing, round trees and bushes nearer, a few rocks, real grass
  // keep a clear corridor on the +z side (the usual camera side) so crane moves don't fly through trees
  const lane = (x, z, w) => z > 0 && Math.abs(x) < w;
  const pines = [], round = [], bush = [];
  for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = radius + 26 + r() * 150; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!(lane(x, z, openFront ? 80 : 16) && d < 90)) pines.push([x, z]); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = radius + 12 + r() * 14; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!lane(x, z, 12) && !(openFront && z > 2)) round.push([x, z]); }
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = radius + 5.5 + r() * 18; if (!(openFront && Math.sin(a) > -0.1)) bush.push([Math.cos(a) * d, Math.sin(a) * d]); }
  T.toonTrees(scene, { positions: pines, kind: 'pine', mode, seed: seed + 2, scale: [2.4, 4.2] });
  T.toonTrees(scene, { positions: round, kind: 'autumn', mode, seed: seed + 3, scale: [1.6, 2.4] });
  T.bushes(scene, { positions: bush, mode, seed: seed + 4, scale: [1.2, 2.2] });
  const stones = []; for (let i = 0; i < 26; i++) { const a = q() * 6.28, d = radius + 5.2 + q() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!lane(x, z, 9) && !(openFront && z > 2)) stones.push([x, z]); }
  T.rocks(scene, { positions: stones, mode, seed: seed + 8, scale: [0.5, 1.5], color: cool });
  const lawn = T.grassField(scene, { mode, region: [0, 0, 240], height: ground.userData.heightAt, mask: (x, z) => smooth(R + 1.45, R + 2.5, Math.hypot(x, z)), discs: [...feet, ...round.map(([x, z]) => [x, z, 0.9, 3.4]), ...bush.map(([x, z]) => [x, z, 0.9, 2.6]), ...stones.map(([x, z]) => [x, z, 0.6, 2.0])] }); lawn.shade(ground);
  const embers = T.floaters(scene, { area: radius * 3.5, height: 12, color: 0xffa040, size: 0.16, count: 260, rise: 0.5, seed });
  T.groundMist(scene, { mode, radius: 160, opacity: 0.12, y: 0.5 });

  function update(t) {
    T.tick(t);
    for (const b of braziers) b.fire.update(t);
    embers.update(t);
  }
  update(0);
  return { update, land: { pathAt: () => 0, heightAt: () => 0 }, radius, top: ARENA_TOP, braziers, lawn };
}
