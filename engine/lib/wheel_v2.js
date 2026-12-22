// Spin wheel for Spin Battle v2: same stand, bulbs and pointer as lib/wheel.js, but the face has 10 slots whose width
// is their real chance (lib/wheel_face.js), and the pointer stops exactly where the random number fell.
// faces = [{ title, slots }] ; use pickAngle(r) for the stop angle and spinAngle() from lib/wheel.js for the motion.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawWeightedFace, slotArc } from './wheel_face.js';

const TAU = Math.PI * 2;
// Wheel angle that puts the point `r` (0..1 of the whole wheel, clockwise from the top) under the pointer after `turns` spins.
export function stopAngleV2(startAngle, r, { turns = 4 } = {}) {
  const target = r * TAU, k = Math.floor((startAngle - turns * TAU - target) / TAU);
  return target + k * TAU;
}

export function createWheelV2({ faces, radius = 2.3, standHeight = 3.7, rimColor = 0xffc94a } = {}) {
  const root = new THREE.Group(), R = radius;
  const gold = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.85, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2630, metalness: 0.6, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd8262e, metalness: 0.3, roughness: 0.4 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(R * 1.3, 0.35, 1.4, 2, 0.1), dark); base.position.y = 0.17; base.castShadow = base.receiveShadow = true; root.add(base);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new RoundedBoxGeometry(0.28, standHeight, 0.28, 2, 0.06), dark); leg.position.set(s * R * 0.3, standHeight / 2, -0.35); leg.rotation.z = -s * 0.14; leg.castShadow = true; root.add(leg); }
  const flip = new THREE.Group(); flip.position.y = standHeight; root.add(flip);
  const spin = new THREE.Group(); flip.add(spin);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 64), dark); back.rotation.x = Math.PI / 2; back.castShadow = true; spin.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.13, 12, 96), gold); rim.castShadow = true; spin.add(rim);
  const F = faces.map((f) => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; drawWeightedFace(c, f.slots, { title: f.title });
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const pegs = new THREE.Group(), arcs = f.slots.map((_, i) => slotArc(f.slots, i));
    for (const [a0] of arcs) { const a = Math.PI / 2 - a0, p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), gold); p.rotation.x = Math.PI / 2; p.position.set(Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), 0.3); pegs.add(p); }
    pegs.visible = false; spin.add(pegs);
    return { tx, pegs, arcs };
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: F[0].tx, roughness: 0.42, metalness: 0.05, emissive: 0xffffff, emissiveMap: F[0].tx, emissiveIntensity: 0.28 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), faceMat); face.position.z = 0.16; spin.add(face);
  const face2 = new THREE.Mesh(face.geometry, faceMat); face2.position.z = -0.16; face2.rotation.y = Math.PI; spin.add(face2);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 32, 0, 1), glowMat); glow.position.z = 0.18; spin.add(glow); let glowKey = '';
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R + 0.34, 0.2, 12, 96), red); outer.position.y = standHeight; outer.castShadow = true; root.add(outer);
  const bulbs = [], NB = 24;
  for (let i = 0; i < NB; i++) { const a = (i / NB) * TAU, m = new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffe9a0, emissiveIntensity: 1 }), b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m); b.position.set(Math.cos(a) * (R + 0.34), standHeight + Math.sin(a) * (R + 0.34), 0.2); root.add(b); bulbs.push(m); }
  const pivot = new THREE.Group(); pivot.position.set(0, standHeight + R + 0.62, 0.42); root.add(pivot);
  const shape = new THREE.Shape(); shape.moveTo(-0.36, 0); shape.lineTo(0.36, 0); shape.lineTo(0, -0.95); shape.closePath();
  const pointer = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), red); pointer.position.z = -0.08; pointer.castShadow = true; pivot.add(pointer);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 20), gold); cap.rotation.x = Math.PI / 2; pivot.add(cap);
  let cur = -1;
  function setFace(i) { if (i === cur) return; cur = i; faceMat.map = faceMat.emissiveMap = F[i].tx; F.forEach((f, j) => { f.pegs.visible = j === i; }); }
  setFace(0);

  // same options as createWheel().update; `alarm` 0..1 makes the bulbs flash fast (used for the guarantee moment)
  function update(t, { angle = 0, speed = 0, winner = -1, win = 0, face: fi = cur, flipK = 1, show = 1, alarm = 0 } = {}) {
    root.scale.setScalar(Math.max(1e-4, show)); root.visible = show > 0.002;
    spin.rotation.z = angle; flip.rotation.y = flipK < 1 ? flipK * TAU : 0;
    if (flipK >= 0.25) setFace(fi);
    const th = ((angle % TAU) + TAU) % TAU; let gap = TAU;
    for (const [b] of F[cur].arcs) gap = Math.min(gap, ((b - th) % TAU + TAU) % TAU);
    pivot.rotation.z = -Math.exp(-gap * 12) * Math.min(1, speed / 3) * 0.55;
    const w = Math.max(win, alarm);
    for (let i = 0; i < NB; i++) { const chase = Math.sin(t * 9 - i * 0.9) > 0.2 ? 1 : 0.15, fl = 0.25 + 0.75 * (Math.sin(t * 22) > 0 ? 1 : 0); bulbs[i].emissiveIntensity = (1 - w) * (0.4 + chase * 1.6) + w * fl * 2.6; }
    if (winner >= 0 && glowKey !== `${cur}:${winner}`) { glowKey = `${cur}:${winner}`; const [a0, a1] = F[cur].arcs[winner]; glow.geometry.dispose(); glow.geometry = new THREE.CircleGeometry(R * 0.97, 32, Math.PI / 2 - a1, a1 - a0); }
    glowMat.opacity = win * (0.2 + 0.12 * Math.sin(t * 14));
  }
  update(0);
  return { root, update, radius: R, standHeight };
}
