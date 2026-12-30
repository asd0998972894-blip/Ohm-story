// The two contestants of SS1 R2M1 with everything they rolled. Colours stay the ones of round one: นาย = green, เอวา = yellow.
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.green, VIEWER_ACCENTS.yellow], CSS = ['#4dff9a', '#ffd84a'];
export const makeNai = (name = null) => createViewer({ name, accent: COL[0] });
export const makeEva = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['🧛', 'แวมไพร์', 'R'], ['💧', 'น้ำ', 'C'], ['🔨', 'ค้อนยักษ์', 'U'], ['🐱', 'แมว', 'C'], ['🌀', 'พายุดาบ', 'U']], [['😈', 'ปีศาจ', 'R'], ['🧲', 'แรงโน้มถ่วง', 'U'], ['🏹', 'ธนู', 'C'], ['🐱', 'แมว', 'C'], ['🌀', 'พายุดาบ', 'U']]];
// both rolled a cat: นาย has the orange one, เอวา a black one with yellow stripes
export function blackCat(parent) {
  const old = new Set(); parent.traverse((o) => old.add(o)); const kit = PETS.cat(parent), done = new Map(), TO = { f09a3a: 0x2c2638, c8641a: 0xffc83a, fff2dc: 0x5a5068 };
  parent.traverse((o) => { if (old.has(o) || !o.material?.color) return; const to = TO[o.material.color.getHexString()]; if (to === undefined) return; let n = done.get(o.material); if (!n) { n = o.material.clone(); n.color.set(to); done.set(o.material, n); } o.material = n; });
  return kit;
}
export function createPair(scene) {
  const men = [makeNai('นาย'), makeEva('เอวา')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: [RACES.vampire(men[0]), RACES.demon(men[1])], weapon: [WEAPONS.hammer(men[0]), WEAPONS.bow(men[1])], pet: [PETS.cat(petG), blackCat(petG)], aura: [createAura(scene, men[0], { count: 150, seed: 4 }), createAura(scene, men[1], { count: 150, seed: 8 })] };
}
// what "gravity" looks like on a body (k = 0..1): stones that float up around it, slow purple rings, a glow at the feet
export function gravAura(fx, x, y, z, t, k = 1, h = 6) {
  if (k < 0.01) return; fx.swirl(x, y, z, { r: 1.7, h, n: Math.round(46 * k), col: 0x9a5aff, col2: 0xe0c8ff, k: 0.7 * k, size: 0.28, speed: 2.4 });
  for (let i = 0; i < 9; i++) { const u = (t * 0.22 + fx.rand(i, 1)) % 1, a = i * 2.4 + t * 0.5, s = (0.13 + 0.16 * fx.rand(i, 2)) * k * Math.min(1, u * 6, (1 - u) * 6); fx.put('rock', x + Math.cos(a) * (1.7 + 0.5 * fx.rand(i, 3)), y + 0.4 + u * h * 0.85, z + Math.sin(a) * 1.4, s, s, s, t + i, t * 0.7, 0, 0x8a78b0); }
  for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i / 2) % 1; fx.ring(0.08, x, y + u * h * 0.8, z, { col: 0xb48aff, r: 3.4, flat: true, k: 0.45 * k * Math.sin(u * Math.PI) }); }
  fx.light(x, y + 3, z + 1.5, 0x9a5aff, 5 * k);
}
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
