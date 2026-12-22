// The dark "?" figure from the end of EP1 (the next viewer who could be in the clip) and the spotlight it stands in.
import * as THREE from 'three';
import { createRival } from '../../lib/rival.js';
import { textCanvas } from '../../lib/hud.js';
import * as A from '../../lib/actions.js';
import { TOP } from './cast.js';

export function createGhost(scene, { x = 0, z = 5, ry = Math.PI } = {}) {
  const ghost = createRival({ style: 'ep1' }), mat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
  ghost.root.traverse((o) => { if (o.isMesh) o.material = mat; });
  const tx = new THREE.CanvasTexture(textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16 })); tx.colorSpace = THREE.SRGBColorSpace;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * (tx.image.height / tx.image.width)), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
  ghost.root.position.set(x, TOP, z); ghost.root.rotation.y = ry; scene.add(ghost.root);
  const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); spot.position.set(x, 16, z - 1.5); spot.target.position.set(x, 0, z); scene.add(spot, spot.target);
  // the visible beam of the spotlight
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const geo = new THREE.CylinderGeometry(0.7, 4.0, 16, 40, 1, true); geo.translate(0, 8, 0); const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xfff0d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(x, TOP, z); scene.add(beam);
  // k = how far it has appeared, light = spotlight 0..1, shake = trembling before it breaks
  return { ghost, spot, set(t, { k = 1, light = 1, shake = 0, pose = A.POSES.armsCrossed, dx = 0 } = {}) {
    ghost.root.visible = k > 0.001; ghost.root.scale.setScalar(Math.max(1e-4, k >= 1 ? 1 : A.ease.back(Math.min(1, k)))); ghost.root.position.set(x + dx + Math.sin(t * 77) * shake, TOP, z + Math.sin(t * 91) * shake); ghost.setPose(A.addPose(pose, A.idle(t + 2)));
    spot.intensity = light * 110; beam.visible = light > 0.01; beam.material.opacity = 0.085 * light;
  } };
}
