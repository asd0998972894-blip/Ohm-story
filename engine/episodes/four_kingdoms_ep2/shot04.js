// LEGEND OF FIVE ELEMENTS (3D infographic): in a star field, four element orbs light up word by word
// (fire, water, wind, earth); the white fifth orb appears in the centre and binds them with beams of light.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, fitWidth, billboard, setCam, L3 } from './common.js';
export const ORBS = [
  { name: 'ไฟ', color: 0xff5a1a, css: '#ff7a3a', pos: [-4.2, 9.6, 0] },
  { name: 'น้ำ', color: 0x3ab8ff, css: '#5ac8ff', pos: [4.2, 9.6, 0] },
  { name: 'ลม', color: 0x8affb0, css: '#9affc0', pos: [4.2, 2.4, 0] },
  { name: 'ดิน', color: 0xffaa3a, css: '#ffc060', pos: [-4.2, 2.4, 0] },
];
export function legendSet(scene, lib) {
  scene.background = new THREE.Color(0x070918); scene.fog = new THREE.Fog(0x070918, 150, 400);
  const stars = lib.particles(scene, { count: 900, area: 120, height: 80, color: 0xcfd8ff, size: 0.12, seed: 4 }); stars.points.position.set(0, -20, -30);
  const orbs = ORBS.map((o, i) => { const e = W.elementOrb(scene, { color: o.color, size: 1.15, seed: i + 1 }); e.group.position.set(...o.pos); return e; });
  const labels = ORBS.map((o) => { const l = fitWidth(W.textPlane(o.name, { color: o.css, stroke: '#05060f', strokeW: 12, glow: o.css }), 2.6); scene.add(l); return l; });
  const core = W.elementOrb(scene, { color: 0xf4f8ff, size: 1.35, seed: 9 }); core.group.position.set(0, 6, 0);
  const coreLabel = fitWidth(W.textPlane('ธาตุที่ห้า', { color: '#ffffff', stroke: '#05060f', strokeW: 12, glow: '#bcd4ff' }), 4.2); scene.add(coreLabel);
  const beams = ORBS.map((o) => {
    const m = new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8), m); scene.add(b);
    const from = new THREE.Vector3(0, 6, 0), to = new THREE.Vector3(...o.pos), mid = from.clone().add(to).multiplyScalar(0.5);
    b.position.copy(mid); b.lookAt(to); b.rotateX(Math.PI / 2); b.userData.len = from.distanceTo(to); b.scale.y = 0.001; return b;
  });
  const runes = new THREE.Mesh(new THREE.RingGeometry(6.6, 6.8, 96), new THREE.MeshBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  runes.position.set(0, 6, -0.5); scene.add(runes);
  return { stars, orbs, labels, core, coreLabel, beams, runes };
}
export default {
  duration: dur(4), mood: 'mystery', bloom: 0.6, dof: false,
  setup({ scene, lib, stage }) { stage.sky.visible = false; return legendSet(scene, lib); },
  update(t, { camera, actions: A }, { stars, orbs, labels, core, coreLabel, beams, runes }) {
    // word times relative to the shot (narration 18.44 s): ไฟ 5.16, น้ำ 5.96, ลม 6.76, ดิน 7.48, ธาตุที่ห้า 8.36, สมดุล 10.2, ยึด 11.4
    const on = [5.1, 5.9, 6.7, 7.4].map((s) => A.progress(t, s - 0.1, s + 0.35, A.ease.out));
    orbs.forEach((o, i) => { o.update(t, 0.12 + on[i] * 0.88); o.group.position.y = ORBS[i].pos[1] + Math.sin(t * 1.2 + i) * 0.15; });
    labels.forEach((l, i) => { l.position.set(ORBS[i].pos[0], ORBS[i].pos[1] - 2.0, 0.4); l.material.opacity = on[i]; billboard(l, camera); });
    const five = A.progress(t, 8.25, 8.9, A.ease.back);
    core.group.scale.setScalar(Math.max(0.001, five)); core.update(t, five * 1.2);
    coreLabel.position.set(0, 6 - 2.2, 0.6); coreLabel.material.opacity = A.progress(t, 8.4, 8.9); billboard(coreLabel, camera);
    beams.forEach((b, i) => { const k = A.progress(t, 10.1 + i * 0.25, 10.8 + i * 0.25, A.ease.out); b.scale.y = Math.max(0.001, k * b.userData.len); b.material.opacity = k * (0.75 + 0.2 * Math.sin(t * 8 + i)); });
    runes.material.opacity = A.progress(t, 11.2, 12.2) * 0.6; runes.rotation.z = t * 0.15;
    stars.update(t, { drift: 0.4 });
    // camera: crane down from the stars (t<4.6), then settle in front and slowly orbit
    let pos, look; const k1 = A.progress(t, 0, 4.8, A.ease.inOut), k2 = A.progress(t, 4.8, dur(4), A.ease.inOut);
    if (t < 4.8) { pos = L3(A, [0, 34, 16], [0, 7, 31], k1); look = L3(A, [0, 30, -20], [0, 6, 0], k1); }
    else { const a = A.lerp(0, 0.35, k2); pos = [Math.sin(a) * A.lerp(31, 27, k2), 7, Math.cos(a) * A.lerp(31, 27, k2)]; look = [0, 6, 0]; }
    setCam(camera, pos, look, 40, t);
  },
};
