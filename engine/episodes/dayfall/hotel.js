// Hotel room on the 2nd floor of the left row of houses, looking out over the street (night).
// Room-local coordinates: window wall at local x = +13 (world x = -16), door on the back wall.
import * as THREE from 'three';
import * as T from '../../lib/town.js';
import { createNPC } from '../../lib/npc.js';
import * as C from './common.js';

export const ROOM_POS = [-29, 11.5, -30];
export const W = (x, y, z) => [x + ROOM_POS[0], y + ROOM_POS[1], z + ROOM_POS[2]];
export const DOOR = [-5, -10.8];

export async function buildHotel(ctx, { tod = 'frozen', crowd = true, lampLights = [-24, -41, -58], oldMan = true } = {}) {
  const town = await C.buildTown(ctx, { tod, lampLights, skipLeft: [[-46, -14]], gate: false, lampIntensity: 70 });
  const { scene } = ctx, B = new T.Batcher();
  const group = new THREE.Group(); group.position.set(...ROOM_POS); scene.add(group);
  T.room(group, B, { w: 26, d: 22, h: 15, wall: 0x9a8a72, wainscot: 0x3a2818, floor: 0x4a3020, windowWall: 2 });
  T.windowFrame(B, { x: 13, y: 7.5, z: 0, ry: -Math.PI / 2, w: 8, h: 9, wall: 0x9a8a72, wallW: 22, wallH: 15, glass: true });
  T.curtains(B, { x: 12.6, y: 7.5, z: 0, ry: -Math.PI / 2, w: 8, h: 10, color: 0x4a2030 });
  T.bed(B, -6, 4, { ry: Math.PI / 2 });
  const tb = T.table(B, 6, -7, { w: 6, d: 4, h: 2.6, cloth: null });
  B.add(new THREE.CylinderGeometry(0.25, 0.25, 1.0, 10), new THREE.MeshStandardMaterial({ color: 0xf2e8c8, emissive: 0xffaa55, emissiveIntensity: 0.6 }), { pos: [8.2, tb.top + 0.5, -8.4] });
  // outside shell below/above the window so the room reads as part of a house from the window side
  B.add(T.boxGeo(0.6, 11.5, 22, 4), T.MATS.plaster(0xd9c7a4), { pos: [13.3, -5.75, 0] });
  B.add(T.boxGeo(26.6, 0.6, 22.6, 4), T.MATS.wood(0x3a2818), { pos: [0, -0.3, 0] });
  // doorway on the back wall: dark opening + hinged door
  B.add(new THREE.PlaneGeometry(4.2, 8.2).translate(0, 4.1, 0), T.MATS.dark(), { pos: [DOOR[0], 0, -10.95] });
  B.add(T.boxGeo(5.2, 0.6, 0.6, 3), T.MATS.wood(0x2a1a10), { pos: [DOOR[0], 8.4, -10.8] });
  B.flush(group);
  const hinge = new THREE.Group(); hinge.position.set(DOOR[0] - 2.1, 0, -10.8); group.add(hinge);
  const door = new THREE.Mesh(T.boxGeo(4.2, 8.2, 0.3, 3), T.MATS.wood(0x4a2a18)); door.position.set(2.1, 4.1, 0); door.castShadow = true; hinge.add(door);
  // light: candle on the table, and cold moonlight through the window
  const candle = new THREE.PointLight(0xffa850, 26, 26, 1.4); candle.position.set(8.2, tb.top + 1.6, -8.4); group.add(candle);
  const moon = new THREE.SpotLight(0x9ab4ff, 220, 60, 0.5, 0.6, 1.2); moon.position.set(...W(24, 16, 4)); moon.target.position.set(...W(2, 0, -1));
  scene.add(moon, moon.target);
  ctx.stage.renderer.toneMappingExposure *= 1.25;
  const amb = new THREE.PointLight(0x8a90c0, 10, 30, 1.2); amb.position.set(0, 13, 2); group.add(amb);
  const ohm = ctx.createOhm(); group.add(ohm.root); ohm.root.position.set(10.5, 0, 0); ohm.root.rotation.y = Math.PI / 2;
  let old = null;
  if (oldMan) { old = createNPC({ preset: 'oldMan', seed: 3 }); group.add(old.root); old.root.position.set(DOOR[0], 0, -14); }
  const frozen = crowd ? C.people(scene, C.FROZEN_CROWD) : [];
  return { town, group, hinge, ohm, old, frozen, candle, moon };
}
