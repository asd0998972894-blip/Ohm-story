// Shared stage of the special episode: night arena, Ohm and the viewer, chains, black cubes, the chain world, HUD pieces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createWetFloor, createDim } from '../../lib/skills/epic.js';
import { createFx } from '../../lib/skills/fx.js';
import { setViews } from '../../lib/stage.js';
import { createHud, textCanvas, popScale } from '../../lib/hud.js';
import { createChains, coil } from '../rift_king_ep1/fx.js';
import { createWaen, NAME } from './waen.js';
export { ARENA_TOP, coil, NAME, popScale, textCanvas };
export const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, w = (t, a, b) => cl((t - a) / (b - a)), out = (x) => 1 - (1 - cl(x)) ** 3, TOP = ARENA_TOP;
export const NAMES = ['โอม', 'ThanchanokAom'], CSS = ['#c9a0ff', '#e4e8f2'], STEEL = 0x767a8a;

// the black cube of the viewer: takes no light, only its twelve edges shine
export function createCubes(parent, n = 10) {
  const L = []; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (let ax = 0; ax < 3; ax++) { const s = [0.035, 0.035, 0.035], p = [0, 0, 0]; s[ax] = 1.035; p[(ax + 1) % 3] = a / 2; p[(ax + 2) % 3] = b / 2; const g = new THREE.BoxGeometry(...s); g.translate(...p); L.push(g); }
  const eg = mergeGeometries(L), bg = new THREE.BoxGeometry(0.985, 0.985, 0.985), O = Array.from({ length: n }, () => { const g = new THREE.Group(), bm = new THREE.MeshBasicMaterial({ color: 0x020203, transparent: true }), em = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.9), toneMapped: false, transparent: true }); const b = new THREE.Mesh(bg, bm); b.castShadow = true; g.add(b, new THREE.Mesh(eg, em)); g.visible = false; parent.add(g); return { g, bm, em }; }); let i = 0;
  return { begin() { i = 0; O.forEach((o) => { o.g.visible = false; }); }, put(x, y, z, s, rx = 0, ry = 0, rz = 0, { solid = 1, edge = 1 } = {}) { const o = O[i++]; if (!o || s < 0.01) return; o.g.visible = true; o.g.position.set(x, y, z); o.g.rotation.set(rx, ry, rz); o.g.scale.setScalar(s); o.bm.opacity = solid; o.bm.depthWrite = solid > 0.6; o.em.opacity = Math.min(1, edge); } };
}
// "the background turns into chains": a black hall whose walls and floor are woven of chains, with giant chains hanging down
export function createChainWorld(parent, chains) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#050508'; g.fillRect(0, 0, 1024, 1024); g.lineWidth = 9; const link = (x, y, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = c; g.beginPath(); g.roundRect(-30, -15, 60, 30, 15); g.stroke(); g.strokeStyle = 'rgba(235,240,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-18, -17); g.lineTo(18, -17); g.stroke(); g.lineWidth = 9; g.restore(); };
  for (let k = 0; k < 8; k++) for (let i = -1; i < 26; i++) { const o = k * 128, s = i * 44; link((o + s) % 1024, s % 1024, PI / 4, i % 2 ? '#3a3c48' : '#5a5d6c'); link((o + 1024 - s) % 1024, s % 1024, -PI / 4, i % 2 ? '#2c2e38' : '#494c5a'); }
  const tex = (rx, ry) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, G = new THREE.Group(); parent.add(G);
  const wt = tex(9, 3), wall = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 60, 64, 1, true), new THREE.MeshBasicMaterial({ map: wt, side: THREE.BackSide, fog: false, color: 0xffffff })), floor = new THREE.Mesh(new THREE.CircleGeometry(17.6, 64), new THREE.MeshStandardMaterial({ map: tex(5, 5), roughness: 0.8, metalness: 0.1, emissive: 0x15161e })); floor.rotation.x = -PI / 2; floor.position.y = 0.06; floor.receiveShadow = true; G.add(wall, floor); const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 2.3), toneMapped: false })); ring.rotation.x = PI / 2; G.add(ring);
  // k 0..1: a black floor of chains runs outwards from the viewer, then the walls climb up
  return { G, set(t, k, x = 6) { G.visible = k > 0.01; if (!G.visible) return; const a = out(k / 0.55), b = sm((k - 0.3) / 0.7); floor.scale.setScalar(Math.max(0.01, a)); floor.position.x = mix(x, 0, a); ring.visible = a < 0.99; ring.position.set(mix(x, 0, a), 0.12, 0); ring.scale.setScalar(17.6 * a); wall.position.y = mix(-31, 26, b); wt.offset.y = -t * 0.05;
    for (let i = 0; i < 22; i++) { const q = i / 22 * PI * 2 + 0.14, r = 12.5 + (i % 3) * 1.7; if (Math.cos(q) > 0.45) continue; const X = Math.sin(q) * r, Z = Math.cos(q) * r, up = sm((k - 0.25 - (i % 5) * 0.05) / 0.5), sw = Math.sin(t * 0.8 + i) * 0.6, s = 2.3 + (i % 3) * 0.7; if (i % 2) chains.path([V(X, 0, Z), V(X + sw, 9, Z), V(X * 0.9, 24, Z * 0.9)], up, { s }); else chains.path([V(X, 24, Z), V(X + sw, 12, Z + 0.5), V(X * 0.8 + sw, 1.5, Z * 0.95)], up, { s }); } } };
}
export function createKit(ctx, { cap = 2600 } = {}) {
  const { scene, stage, lights, camera, createOhm } = ctx, arena = nightArena(scene, lights); scene.children.forEach((o) => { if (o.isPoints && o.geometry.attributes.position?.count === 260) o.position.z = -27; });
  const ohm = createOhm(), waen = createWaen(); scene.add(ohm.root, waen.root); const g = new THREE.Group(); g.position.y = TOP; scene.add(g);
  const fx = createFx(g, { N: 2600, NS: 260 }), chains = createChains(g, cap, { size: 0.20, color: 0x5c606e, hot: 0x9fb4ff }), cubes = createCubes(g), dim = createDim(scene, 260), wet = createWetFloor(scene);
  lights.key.intensity = 2.8; lights.hemi.intensity = 1.6; lights.hemi.color.set(0xb0b4ff); lights.rim.color.set(0x9a7cff); lights.rim.intensity = 3; stage.renderer.toneMappingExposure = 1.05;
  const hud = createHud(1080, 1920); setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]); camera.near = 0.1; camera.far = 900;
  const big = (s, y, o) => { const c = textCanvas(s, { size: 130, strokeWidth: 22, ...o }), it = hud.add(c, { x: 540, y, z: 6, opacity: 0 }); it.fit = Math.min(1, 1000 / c.width); it.pop = (t, a, b, k = 1) => it.set({ scale: it.fit * k * popScale(t, a, { dur: 0.28, tOut: b }), opacity: t >= a && t < b + 0.3 ? 1 : 0 }); return it; };
  const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 });
  // his name follows him at one size on the screen, whatever the camera does
  const ts = waen.tag.scale.clone(), tp = V(), tag = (cam, on = true, k = 1) => { waen.tag.visible = on; if (!on) return; const h = waen.joints.head.getWorldPosition(tp), d = h.distanceTo(cam.position) * Math.tan(cam.fov * PI / 360), q = 0.046 * d * k; waen.tag.scale.set(ts.x / ts.y * q * 1.0, q, 1); const n = V(0, 2.1 + q * 0.9, 0); waen.tag.position.copy(waen.root.worldToLocal(h.add(n))); };
  return { tag, arena, ohm, waen, g, fx, chains, cubes, dim, wet, hud, big, flash, handW: (m, s) => { const o = m.hands[s]; const p = o.getWorldPosition(V()); p.y -= TOP; const e = m.joints['elbow' + s].getWorldPosition(V()); e.y -= TOP; return p.addScaledVector(p.clone().sub(e).normalize(), 0.35); } };
}
// contact: sparks, rings, light, dust
export function hit(fx, a, x, y, k = 1, col = 0xffe0a0, ground = 0) { if (a < 0 || a > 1.1) return; fx.burst(a, x, y, 0.6, { n: Math.round(24 + 40 * k), col, col2: 0xffffff, sp: 8 + 6 * k, life: 0.4 + 0.14 * k, size: 0.22 + 0.07 * k, upOnly: !!ground }); if (k >= 0.9) for (let q = 0; q < (k > 1.8 ? 3 : 1); q++) fx.ring(a - q * 0.08, x, ground ? 0.14 : y, 0.5, { col, r: 3 * k + q * 2, flat: !!ground, dur: 0.45 }); fx.glow(x, y, 0.9, 2 + k * 2.6 + a * 10, col, cl(1 - a / 0.16) * 0.8); if (a < 0.2) fx.light(x, y, 2, col, (1 - a / 0.2) * 14 * k); if (ground || k > 1.4) { fx.dust(a, x, 0, { r: 2 + k * 2 }); fx.debris(a, x, 0, { n: Math.round(9 * k), sp: 6 + 2 * k }); } }
export const shake = (hits, t) => hits.reduce((q, [h, k]) => { const a = t - h; return a >= 0 && a < 0.55 ? q + k * (1 - a / 0.55) ** 2 * 0.2 : q; }, 0);
export function aim(camera, { pos, look, fov = 50, roll = 0 }, t, q = 0) { camera.fov = fov; camera.position.set(pos[0] + Math.sin(t * 83) * q, pos[1] + TOP + Math.cos(t * 71) * q, pos[2]); camera.up.set(0, 1, 0); camera.lookAt(look[0] + Math.sin(t * 67) * q * 0.5, look[1] + TOP, look[2]); if (roll) camera.rotateZ(roll); camera.updateProjectionMatrix(); }
export const lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const glide = (keys, u) => { let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++; const [a, p, l, f] = keys[i], [b, P, L, F, lin] = keys[Math.min(i + 1, keys.length - 1)], k = b === a ? 1 : lin ? w(u, a, b) : sm(w(u, a, b)); return { pos: lerp3(p, P, k), look: lerp3(l, L, k), fov: mix(f, F, k) }; };
export function hpPanel(hud, who, max) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 124; const g = c.getContext('2d'), it = hud.add(c, { x: who ? 804 : 276, y: 1812, z: 4 }), F = '"Loma", sans-serif'; let key = '';
  return { it, draw({ hp, trail, blink }) { const k = [hp.toFixed(1), trail.toFixed(1), blink].join(); if (k === key) return; key = k; g.clearRect(0, 0, 500, 124); g.fillStyle = 'rgba(10,8,22,0.78)'; g.beginPath(); g.roundRect(3, 3, 494, 118, 26); g.fill(); g.lineWidth = 5; g.strokeStyle = CSS[who]; g.stroke(); g.textBaseline = 'middle'; g.font = `bold 44px ${F}`; g.textAlign = who ? 'right' : 'left'; g.fillStyle = CSS[who]; g.fillText(NAMES[who], who ? 478 : 22, 38); g.textAlign = who ? 'left' : 'right'; g.font = `bold 48px ${F}`; g.fillStyle = hp / max < 0.2 ? (blink ? '#ffffff' : '#ff5a4a') : '#ffffff'; g.fillText(String(Math.round(hp)), who ? 22 : 478, 38);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.roundRect(22, 72, 456, 34, 12); g.fill(); const bar = (v, col) => { const ww = 456 * cl(v / max); if (ww < 1) return; g.fillStyle = col; g.beginPath(); g.roundRect(who ? 478 - ww : 22, 72, ww, 34, 12); g.fill(); }; bar(trail, '#ffffff'); const r = hp / max; bar(hp, r < 0.2 ? '#ff4a3a' : r < 0.45 ? '#ffb02a' : '#4fe07a'); it.replace(c); } };
}
