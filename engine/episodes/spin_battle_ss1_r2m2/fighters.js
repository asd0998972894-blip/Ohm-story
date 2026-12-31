// The two contestants of SS1 R2M2 with everything they rolled. Colours stay the ones of round one: พีช = pink, bbkk = orange.
// Both rolled ninja and dog: the ninja cloth takes each fighter's own colour, and พีช has a white dog, bbkk a brown one.
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
import { createMeteor } from '../../lib/skills/epic.js';
export const makeRock = (parent) => createMeteor(parent, 1, { hot: [3.2, 0.9, 0.1], hot2: [1.8, 0.4, 0.04], col: 0x4a2a24 });
export const COL = [VIEWER_ACCENTS.pink, VIEWER_ACCENTS.orange], CSS = ['#ff6fb4', '#ff8a2a'], CLOTH = [0xff3f98, 0xff7a14];
export const makePeach = (name = null) => createViewer({ name, accent: COL[0] });
export const makeBbkk = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['🥷', 'นินจา', 'C'], ['💧', 'น้ำ', 'C'], ['🗡️', 'ดาบ', 'C'], ['🐶', 'หมา', 'C'], ['☄️', 'เรียกอุกกาบาต', 'R']], [['🥷', 'นินจา', 'C'], ['🔥', 'ไฟ', 'C'], ['🛡️', 'โล่', 'C'], ['🐶', 'หมา', 'C'], ['☄️', 'เรียกอุกกาบาต', 'R']]];
const NINJA_RED = 'd01c2c', DOG = [{ d98a3c: 0xf6f0f2, fff0d6: 0xffffff, c8262a: 0xff3f98 }, { c8262a: 0xff7a14 }];
// give the parts that `make` adds under `parent` other colours: { oldHex: newColour }
function recolour(parent, map, make) {
  const old = new Set(); parent.traverse((o) => old.add(o)); const kit = make(parent), done = new Map();
  parent.traverse((o) => { if (old.has(o) || !o.material?.color) return; const to = map[o.material.color.getHexString()]; if (to === undefined) return; let n = done.get(o.material); if (!n) { n = o.material.clone(); n.color.set(to); done.set(o.material, n); } o.material = n; });
  return kit;
}
export const ninja = (man, i) => { let k; recolour(man.root, { [NINJA_RED]: CLOTH[i] }, () => (k = RACES.ninja(man))); return k; };
export const dog = (g, i) => recolour(g, DOG[i], PETS.dog);
// the skills put a red ninja outfit of their own on the fighter: same colour change there
export function tintNinja(man, i) { man.root.traverse((o) => { if (o.material?.color?.getHexString() === NINJA_RED) { o.material = o.material.clone(); o.material.color.set(CLOTH[i]); } }); }
export function createPair(scene) {
  const men = [makePeach('พีช'), makeBbkk('bbkk')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: men.map(ninja), weapon: [WEAPONS.sword(men[0]), WEAPONS.shield(men[1])], pet: [dog(petG, 0), dog(petG, 1)], aura: [createAura(scene, men[0], { count: 150, seed: 4 }), createAura(scene, men[1], { count: 190, seed: 8 })] };
}
// ninja smoke: g = seconds since the puff
export function poof(fx, g, x, y, z, s = 1) {
  if (g < 0 || g > 0.75) return; for (let i = 0; i < 26; i++) { const a = fx.rand(i, 1) * Math.PI * 2, d = (1 - Math.exp(-g * 7)) * 2.1 * s * fx.rand(i, 2); fx.soft(x + Math.cos(a) * d, y + 3 + (fx.rand(i, 3) - 0.5) * 4.4 * (0.6 + g), z + Math.sin(a) * d + 0.5, (1.5 + g * 2) * s, (1 - g / 0.75) * 0.7, i % 3 ? 0x7a7488 : 0x3a3648); }
}
// a burning rock (the called meteor while it still hangs in the sky)
export function skyRock(rock, fx, x, y, z, r, t, k = 1, n = 150) {
  rock.set(k < 0.02 ? 0 : k * r, t, x, y, z); if (k < 0.02) return; const R = r * k; fx.dome(x, y, z, R * 1.18, 0xff6a10, 0.9 * k, 0.05);
  fx.jet([x, y, z], [x - R * 2.4, y + R * 3.4, z - R], { n, col: 0xff4a08, col2: 0xffc040, size: R * 0.75, spread: R * 0.8, life: 0.45, k: 0.75 * k }); fx.glow(x, y, z - 1, R * 5, 0xff5a10, 0.45 * k);
}
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
