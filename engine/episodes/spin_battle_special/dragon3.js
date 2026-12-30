// The viewer's pet: a black dragon with three heads. One night dragon with wings, and two more necks that grow out of its shoulders.
import * as THREE from 'three';
import { createNightDragon, NIGHT } from '../../lib/nightdragon.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
export const INKY = { ...NIGHT, skin: 0x2b2c34, skin2: 0x15161b, plate: 0xff8a2a, horn: 0xe6e8f0, spike: 0x8f929f, web: 0x4a4c58, web2: 0x1e1f27, eye: 0xffb42a, mouth: 0x5a1408, rim: 0xc8d2ff };
export function createDragon3(scene, { scale = 0.8 } = {}) {
  const root = new THREE.Group(); scene.add(root); const D = [0, 1, 2].map((i) => { const d = createNightDragon({ colors: INKY, scale: i ? scale * 0.86 : scale }); root.add(d.root); if (i) { d.wings.forEach((w) => { w.b.visible = false; }); d.legs.forEach((l) => { l.h.visible = false; }); } return d; });
  // at = where the chest is, dir = +1 looks to +x, -1 to -x; look = where the heads look; jaw/fire per head; k = how far it has risen (0 = under the floor)
  return { root, D, set(t, at, { dir = -1, yaw = 0, k = 1, jaw = 0, fire = 0, reach = 0, flap = 0.25, wing = 1, bow = 0, only = 3 } = {}) {
    root.visible = k > 0.01; if (!root.visible) return; const S = scale, y = mix(-16 * S, 0, k), c = Math.cos(yaw), s = Math.sin(yaw), P = (f, u, l) => V(at.x + dir * (f * c - l * s) * S, at.y + y + u * S, at.z + (f * s + l * c) * S), b = Math.sin(t * 1.7);
    D.forEach((d, i) => { d.root.visible = i < only; const q = [0, -1, 1][i], a = t * 1.5 + i * 2.1, l = q * 5.4 + 0.5 * Math.sin(a), h = (i ? 8.6 : 12.0) + 0.6 * Math.sin(a * 0.9) - bow * 5, f = (i ? 5.8 : 6.2) + reach * 3 + 0.4 * Math.cos(a), sp = [P(f, h, l), P(f - 2.6, h + 0.9 - reach * 0.6, l * 0.95), P(f - 5.0, h - 1.6, l * 0.72), P(0.4, 6.2, q * 1.5), P(-2.2, 3.8 + 0.2 * b, q * 0.6), P(-6.0, 2.6, 0), P(-10.5, 1.6, q * 0.2), P(-14, 2.0, 1.2), P(-17, 3.4, 0.2)];
      d.pose(t, { spine: i ? [...sp.slice(0, 5), P(-4.0, 3.2, 0), P(-5.0, 2.9, 0), P(-5.8, 2.7, 0)] : sp, wing, flap: flap * Math.sin(t * 2.4) + 0.35, bend: 0.2, legs: 1, jaw: Array.isArray(jaw) ? jaw[i] : jaw, fire: Array.isArray(fire) ? fire[i] : fire, glow: 1, rim: 0.9, lid: 0.12, headR: [0.18 + 0.1 * Math.sin(a), 0.1 * Math.sin(a * 0.7), 0.06 * q] }); }); },
    mouth: (i) => D[i].mouth(5) };
}
