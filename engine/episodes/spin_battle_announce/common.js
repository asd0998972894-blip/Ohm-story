// Shared parts of the Spin Battle announcement: arena + light, trophy, hanging sign, subtitles, camera shake.
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createViewer } from '../../lib/viewer.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { createBurst } from '../../lib/forms.js';
import { SCENES, SUBS } from './vo_cues.js';
export { ARENA_TOP, textCanvas, popScale };

export function base({ scene, stage, camera, lights }, k) {
  const arena = createArena(scene, { pillars: 8 });                         // 8 pillars: none stands in front of the camera (+z)
  lights.key.color.set(0xffd0a0); lights.key.intensity = 2.7; lights.key.position.set(-8, 16, 14);
  Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.rim.color.set(0xb890ff); lights.rim.intensity = 2.0; lights.rim.position.set(9, 11, -13);
  lights.hemi.color.set(0xa8b0ff); lights.hemi.groundColor.set(0x4a3a30); lights.hemi.intensity = 1.1;
  lights.fill.color.set(0x7a6a9a); lights.fill.intensity = 0.6;
  stage.renderer.toneMappingExposure = 1.1;
  const hud = createHud(1080, 1920), T0 = SCENES[k], T1 = SCENES[k + 1];
  const cues = SUBS.map((c, i) => ({ ...c, d: SUBS[i + 1] ? Math.min(c.d, SUBS[i + 1].t - c.t - 0.31) : c.d }));   // never two pills at once
  const subs = createSubs(hud, cues.filter((c) => c.t >= T0 && c.t < T1), { y: 430, size: 54 });
  hud.scene.traverse((o) => o.material?.color.setScalar(0.92));                             // below the bloom threshold: crisp text
  setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
  return { arena, hud, subs, T0 };
}
// createBurst with a dimmer flash light (faces stay readable)
export function softBurst(scene, o, k = 0.22) { const b = createBurst(scene, o), l = scene.children.filter((c) => c.isPointLight).pop(); return { update(...a) { b.update(...a); l.intensity *= k; } }; }
export const big = (hud, text, o = {}, pos = {}) => {
  const c = textCanvas(text, { size: 120, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 18, ...o });
  const it = hud.add(c, { x: 540, y: 1600, z: 6, opacity: 1, ...pos }); it.fit = Math.min(1, 1000 / c.width); it.mesh.material.color.setScalar(0.95); it.set({ scale: 0 }); return it;
};
export const pop = (it, t, t0, tOut = null, rot = 0) => it.set({ scale: it.fit * popScale(t, t0, { tOut }) * (1 + 0.012 * Math.sin(t * 7)), rot });

const ACC = ['cyan', 'green', 'purple', 'pink', 'yellow', 'orange', 'cyan', 'green', 'purple', 'pink'];
const SK = ['light', 'medium', 'tan', 'dark'];
export const viewers = (scene, n) => Array.from({ length: n }, (_, i) => { const v = createViewer({ accent: ACC[i % 10], skin: SK[(i * 3) % 4] }); scene.add(v.root); return v; });

export function trophy() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: 0.75, roughness: 0.25, emissive: 0x7a4a00, emissiveIntensity: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a1838, roughness: 0.5 });
  const M = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  M(new THREE.BoxGeometry(1.1, 0.45, 1.1), dark, 0.22); M(new THREE.CylinderGeometry(0.3, 0.45, 0.25, 8), gold, 0.57); M(new THREE.CylinderGeometry(0.14, 0.2, 0.5, 8), gold, 0.9);
  M(new THREE.LatheGeometry([[0, 0], [0.35, 0.04], [0.62, 0.3], [0.75, 0.75], [0.8, 1.2], [0.7, 1.2], [0.6, 0.7], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 12), gold, 1.1);
  for (const s of [-1, 1]) { const h = M(new THREE.TorusGeometry(0.34, 0.09, 8, 16, Math.PI), gold, 1.85); h.position.x = s * 0.74; h.rotation.z = -s * Math.PI / 2; }
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.14 : 0.32; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const s = M(new THREE.ExtrudeGeometry(star, { depth: 0.08, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0b0, emissiveIntensity: 0.6 }), 1.85); s.position.z = 0.74;
  return g;
}
export function hangingSign(lines) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 1024; c.height = 440; const x = c.getContext('2d');
  x.fillStyle = '#8f1420'; x.fillRect(0, 0, 1024, 440); x.strokeStyle = '#ffd25a'; x.lineWidth = 18; x.strokeRect(22, 22, 980, 396);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = 'bold 150px "Loma"'; x.fillText(lines[0], 512, 155); x.fillStyle = '#ffe27a'; x.font = 'bold 116px "Loma"'; x.fillText(lines[1], 512, 315);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3820, roughness: 0.8 }), face = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.3 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.75, 0.35), [wood, wood, wood, wood, face, wood]); b.castShadow = true; g.add(b);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 14, 6), new THREE.MeshStandardMaterial({ color: 0x8a8f9a, metalness: 0.7, roughness: 0.4 })); r.position.set(s * 2.6, 8.3, 0); g.add(r); }
  return g;
}
export const shake = (camera, t, t0, amp = 0.25, dur = 0.5) => { if (t > t0 && t < t0 + dur) { const a = amp * (1 - (t - t0) / dur); camera.position.x += Math.sin(t * 61) * a; camera.position.y += Math.cos(t * 53) * a; } };
export const waving = (t, ph = 0) => ({ shoulderR: [-0.3, 0, -2.45 + Math.sin(t * 9 + ph) * 0.12], elbowR: [-0.2, 0, Math.sin(t * 9 + ph) * 0.45], shoulderL: [0.05, 0, 0.12], head: [0, 0, Math.sin(t * 4.5 + ph) * 0.06] });
