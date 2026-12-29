// The two contestants of SS1 R1M4 with everything they rolled. Colours: นาย = green, อิคคิว = orange (red belongs to Red).
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { RACES, WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.green, VIEWER_ACCENTS.orange], CSS = ['#4dff9a', '#ff9a3a'];
export const makeNai = (name = null) => createViewer({ name, accent: COL[0] });
export const makeIkkyu = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['👺', 'ก็อบลิน', 'C'], ['🌘', 'ความมืด', 'R'], ['🔨', 'ค้อนยักษ์', 'U'], ['🐻', 'หมี', 'U'], ['👊', 'หมัดรัว', 'C']], [['🗿', 'โกเลม', 'C'], ['⚡', 'สายฟ้า', 'U'], ['🔨', 'ค้อนยักษ์', 'U'], ['🦂', 'แมงป่องยักษ์', 'C'], ['💣', 'ระเบิดพลัง', 'R']]];
// the golem's stones and glow wear อิคคิว's orange
function golem(m) {
  const old = new Set(); m.root.traverse((o) => old.add(o)); const kit = RACES.golem(m), done = new Map();
  m.root.traverse((o) => { if (old.has(o) || !o.material) return; let n = done.get(o.material); if (!n) { n = o.material.clone(); if (n.emissive?.getHex()) n.emissive.set(0xff7a10); else if (n.color.g < n.color.b * 1.3) n.color.lerp(new THREE.Color(0xf09408), 0.6); done.set(o.material, n); } o.material = n; });
  return kit;
}
// the secret skill puts on its own golem: same orange stones there
export const tintGolem = (m) => m.root.traverse((o) => { const c = o.material?.color, x = c?.getHex(); if (x === 0x8d8796 || x === 0x6d6878) c.lerp(new THREE.Color(0xf09408), 0.6); });
export function createPair(scene) {
  const men = [makeNai('นาย'), makeIkkyu('อิคคิว')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: [RACES.goblin(men[0]), golem(men[1])], weapon: [WEAPONS.hammer(men[0]), WEAPONS.hammer(men[1])], pet: [PETS.bear(petG), PETS.scorpion(petG)], aura: [createAura(scene, men[0], { count: 150, seed: 4 }), createAura(scene, men[1], { count: 150, seed: 8 })] };
}
// what "darkness" and "lightning" look like on a body (k = 0..1): shadow smoke with purple sparks, and short electric arcs
export function darkAura(fx, x, y, z, t, k = 1, h = 6) { if (k < 0.01) return; fx.swirl(x, y, z, { r: 1.7, h, n: Math.round(60 * k), col: 0x8a2aff, col2: 0xd9a0ff, k: 0.75 * k, size: 0.32, speed: 5 }); for (let i = 0; i < 12; i++) { const u = (t * 0.55 + fx.rand(i, 1)) % 1, a = i * 2.4 + t; fx.soft(x + Math.cos(a) * 1.5, y + 0.3 + u * h * 0.75, z + Math.sin(a) * 1.1 - 0.4, 1.3 + u, 0.34 * k * Math.sin(u * Math.PI), i % 2 ? 0x1a0628 : 0x3a0e5a); } fx.light(x, y + 3, z + 1.5, 0x9a4aff, 5 * k); }
export function boltAura(fx, x, y, z, t, k = 1, h = 6) { if (k < 0.01) return; const q = Math.floor(t * 14); for (let i = 0; i < 4; i++) { if (fx.rand(q, i) > 0.35 + 0.5 * k) continue; const a = fx.rand(q, i + 5) * 6.28, y0 = y + 0.6 + fx.rand(q, i + 9) * h * 0.7; fx.bolt([x + Math.cos(a) * 1.3, y0, z + Math.sin(a) * 1.0 + 0.3], [x + Math.cos(a + 1.4) * 1.7, y0 + (fx.rand(q, i + 13) - 0.3) * 2.6, z + Math.sin(a + 1.4) * 1.2 + 0.3], { col: 0xfff27a, w: 0.09, seed: q * 4 + i, k, jag: 0.4 }); } fx.light(x, y + 3, z + 1.5, 0xffe24a, 4 * k * (0.6 + 0.4 * fx.rand(q, 20))); }
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
