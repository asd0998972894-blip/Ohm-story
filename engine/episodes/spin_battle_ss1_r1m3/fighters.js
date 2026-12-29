// The two contestants of SS1 R1M3 with everything they rolled. Colours: พอร์ชโตโต้ = purple, เอวา = yellow (red belongs to Red; matches 1-2 used cyan, orange, green, pink).
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.purple, VIEWER_ACCENTS.yellow], CSS = ['#b48aff', '#ffd84a'];
export const makePorsche = (name = null) => createViewer({ name, accent: COL[0] });
export const makeEva = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['🗿', 'โกเลม', 'C'], ['💧', 'น้ำ', 'C'], ['🏹', 'ธนู', 'C'], ['🦂', 'แมงป่องยักษ์', 'C'], ['💣', 'ระเบิดพลัง', 'R']], [['🗿', 'โกเลม', 'C'], ['🌋', 'ลาวา', 'U'], ['🛡️', 'โล่', 'C'], ['🦄', 'ยูนิคอร์น', 'R'], ['💣', 'ระเบิดพลัง', 'R']]];
// both are golems: the glowing stones and the rock wear the owner's colour, so that nobody mixes them up
function golem(m, i) {
  const old = new Set(); m.root.traverse((o) => old.add(o)); const kit = RACES.golem(m), done = new Map();
  m.root.traverse((o) => { if (old.has(o) || !o.material) return; let n = done.get(o.material); if (!n) { n = o.material.clone(); if (n.emissive?.getHex()) n.emissive.set([0xa050ff, 0xffc020][i]); else if (n.color.g < n.color.b * 1.3) n.color.lerp(new THREE.Color([0x7a50d0, 0xe8a828][i]), i ? 0.62 : 0.34); done.set(o.material, n); } o.material = n; });
  return kit;
}
export function createPair(scene) {
  const men = [makePorsche('พอร์ชโตโต้'), makeEva('เอวา')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: men.map(golem), weapon: [WEAPONS.bow(men[0]), WEAPONS.shield(men[1])], pet: [PETS.scorpion(petG), PETS.unicorn(petG)], aura: [createAura(scene, men[0], { count: 170, seed: 4 }), createAura(scene, men[1], { count: 170, seed: 8 })] };
}
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
