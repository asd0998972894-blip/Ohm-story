// The two contestants of SS1 R1M2 with everything they rolled. Colours: เหนือ = green, พีช = pink (red belongs to Red; match 1 used cyan and orange).
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.green, VIEWER_ACCENTS.pink], CSS = ['#39ff88', '#ff6fb4'];
export const makeNuea = (name = null) => createViewer({ name, accent: COL[0] });
export const makePeach = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['💀', 'โครงกระดูก', 'C'], ['☠️', 'พิษ', 'C'], ['🌙', 'เคียวยมทูต', 'U'], ['🐶', 'หมา', 'C'], ['💣', 'ระเบิดพลัง', 'R']], [['🗿', 'โกเลม', 'C'], ['❄️', 'น้ำแข็ง', 'C'], ['🌙', 'เคียวยมทูต', 'U'], ['🦅', 'นกอินทรี', 'U'], ['💣', 'ระเบิดพลัง', 'R']]];
export function createPair(scene) {
  const men = [makeNuea('เหนือ'), makePeach('พีช')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: [RACES.skeleton(men[0]), RACES.golem(men[1])], weapon: [WEAPONS.scythe(men[0]), WEAPONS.scythe(men[1])], pet: [PETS.dog(petG), PETS.eagle(petG)], aura: [createAura(scene, men[0], { count: 170, seed: 4 }), createAura(scene, men[1], { count: 170, seed: 8 })] };
}
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
