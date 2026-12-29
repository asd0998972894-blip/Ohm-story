// The two contestants of SS1 R1M1 with everything they rolled. Colours: ภูมิ = cyan, bbkk = orange (red belongs to Red).
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.cyan, VIEWER_ACCENTS.orange], CSS = ['#22d3ff', '#ff8a2a'];
export const makePhum = (name = null) => createViewer({ name, accent: COL[0] });
export const makeBbkk = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['😈', 'ปีศาจ', 'R'], ['☠️', 'พิษ', 'C'], ['⚔️', 'ดาบเพลิง', 'R'], ['🐱', 'แมว', 'C'], ['💨', 'พุ่งชนเต็มแรง', 'C']], [['🗿', 'โกเลม', 'C'], ['☠️', 'พิษ', 'C'], ['🔨', 'ค้อนยักษ์', 'U'], ['🦅', 'นกอินทรี', 'U'], ['🌟', 'ร่างที่สอง', 'L']]];
export function createPair(scene) {
  const men = [makePhum('ภูมิ'), makeBbkk('bbkk')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: [RACES.demon(men[0]), RACES.golem(men[1])], weapon: [WEAPONS.flamesword(men[0]), WEAPONS.hammer(men[1])], pet: [PETS.cat(petG), PETS.eagle(petG)], aura: [createAura(scene, men[0], { count: 170, seed: 4 }), createAura(scene, men[1], { count: 210, seed: 8 })] };
}
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
