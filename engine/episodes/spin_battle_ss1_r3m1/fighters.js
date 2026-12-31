// The two finalists of SS1 R3M1 with everything they rolled. Colours stay the ones of round one: เอวา = yellow, พีช = pink.
// Both rolled robot, cat and power blast: the lights of the robot parts and the fur of the cats take each fighter's own colour.
import * as THREE from 'three';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { WEAPONS, PETS } from '../../lib/skills/kits.js';
import { createAura, robotKit } from '../../lib/forms.js';
export const COL = [VIEWER_ACCENTS.yellow, VIEWER_ACCENTS.pink], CSS = ['#ffd84a', '#ff6fb4'];
export const makeEva = (name = null) => createViewer({ name, accent: COL[0] });
export const makePeach = (name = null) => createViewer({ name, accent: COL[1] });
export const PICKS = [[['🤖', 'หุ่นยนต์', 'U'], ['💧', 'น้ำ', 'C'], ['🛡️', 'โล่', 'C'], ['🐱', 'แมว', 'C'], ['💣', 'ระเบิดพลัง', 'R']], [['🤖', 'หุ่นยนต์', 'U'], ['🔥', 'ไฟ', 'C'], ['⛓️', 'โซ่ตะขอ', 'C'], ['🐱', 'แมว', 'C'], ['💣', 'ระเบิดพลัง', 'R']]];
const CAT = [{ f09a3a: 0x2c2638, c8641a: 0xffc83a, fff2dc: 0x5a5068 }, { f09a3a: 0xf6eef2, c8641a: 0xff6fb4, fff2dc: 0xffffff }];   // เอวา: black with yellow stripes, พีช: white with pink stripes
// give the parts that `make` adds under `parent` other colours: { oldHex: newColour }
function recolour(parent, map, make) {
  const old = new Set(); parent.traverse((o) => old.add(o)); const kit = make(parent), done = new Map();
  parent.traverse((o) => { if (old.has(o) || !o.material?.color) return; const to = map[o.material.color.getHexString()]; if (to === undefined) return; let n = done.get(o.material); if (!n) { n = o.material.clone(); n.color.set(to); done.set(o.material, n); } o.material = n; });
  return kit;
}
export const robot = (man, i) => robotKit(man, i ? { glow: 0xff3f98, visor: 0xff1a70 } : { glow: 0xffc020, visor: 0xff9a10 });
export const cat = (g, i) => recolour(g, CAT[i], PETS.cat);
export function createPair(scene) {
  const men = [makeEva('เอวา'), makePeach('พีช')]; men.forEach((m) => scene.add(m.root));
  const petG = new THREE.Group(); scene.add(petG);
  return { men, petG, race: men.map(robot), weapon: [WEAPONS.shield(men[0]), WEAPONS.hook(men[1])], pet: [cat(petG, 0), cat(petG, 1)], aura: [createAura(scene, men[0], { count: 150, seed: 4 }), createAura(scene, men[1], { count: 190, seed: 8 })] };
}
// the chain with the hook on its end, from h to tip ([x, y, z]); wob: how much it whips about
export function chain(fx, h, tip, t, wob = 0, hook = true) {
  const L = Math.hypot(tip[0] - h[0], tip[1] - h[1]), n = Math.max(3, Math.min(34, Math.round(L / 0.3))), d = Math.sign(tip[0] - h[0]) || 1;
  for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, sag = Math.sin(v * Math.PI) * (wob ? Math.sin(v * 12 - t * 40) * 0.45 * wob : -0.12), a = Math.atan2(tip[1] - h[1], tip[0] - h[0]); fx.put('box', h[0] + (tip[0] - h[0]) * v, h[1] + (tip[1] - h[1]) * v + sag, h[2] + (tip[2] - h[2]) * v, 0.4, i % 2 ? 0.24 : 0.1, i % 2 ? 0.1 : 0.24, 0, 0, a, 0xc8d4e8); }
  if (hook) for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.55; fx.put(i === 6 ? 'spike' : 'box', tip[0] + d * (0.35 + Math.cos(a) * 0.55), tip[1] + Math.sin(a) * 0.55, tip[2], 0.24, 0.38, 0.24, 0, 0, d * a, 0xf0f6ff); }
}
// electric sparks on a wet robot: k = 0..1
export function sparks(fx, x, y, z, k, t) { if (k < 0.02) return; for (let i = 0; i < 4; i++) { const q = Math.floor(t * 18) * 5 + i * 13, r = (n) => fx.rand(q, n) - 0.5; fx.bolt([x + r(1) * 1.6, y + r(2) * 3.4, z + 0.7], [x + r(3) * 4, y + r(4) * 5, z + 0.9], { col: 0xbfe8ff, w: 0.06, seed: i, seg: 5, k: 1.3 * k, forks: 1 }); } }
// embers that drift right in front of the lens look like grey discs: keep them behind the fighters
export const farEmbers = (scene) => scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
// the gold cup of the season champion; set(k, x, y, z): how far it has appeared and where its foot is
export function trophy(scene) {
  const g = new THREE.Group(), m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, metalness: 0.75, emissive: 0x8a5200, emissiveIntensity: 0.75, ...o }), gold = m(0xffc83a);
  const add = (geo, mat, x, y, z = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.15, 0.42, 1.15), m(0x3a1c4a, { metalness: 0.1, roughness: 0.5, emissive: 0 }), 0, 0.21); add(new THREE.CylinderGeometry(0.36, 0.5, 0.2, 20), gold, 0, 0.52); add(new THREE.CylinderGeometry(0.13, 0.22, 0.5, 14), gold, 0, 0.85);
  const cup = [[0.12, 0], [0.42, 0.12], [0.68, 0.45], [0.78, 0.9], [0.84, 1.15], [0.74, 1.15], [0.6, 0.6], [0.05, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)); add(new THREE.LatheGeometry(cup, 28), new THREE.MeshStandardMaterial({ ...{ color: 0xffc83a, roughness: 0.22, metalness: 0.75, emissive: 0x8a5200, emissiveIntensity: 0.75 }, side: THREE.DoubleSide }), 0, 1.05);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.34, 0.08, 10, 20, Math.PI), gold, s * 0.78, 1.65, 0, s * -Math.PI / 2);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.13 : 0.3; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ExtrudeGeometry(st, { depth: 0.08, bevelEnabled: false }), m(0xffffff, { emissive: 0xffe9a0, emissiveIntensity: 0.9 }), 0, 1.72, 0.74);
  scene.add(g); return { root: g, set(k, x = 0, y = 0, z = 0, ry = 0) { g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k)); g.position.set(x, y, z); g.rotation.y = ry; } };
}
