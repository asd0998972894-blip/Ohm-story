// Spin Battle v2 wheel in 3D: 10 slots whose width is the real chance (lib/wheel_face.js + lib/gacha.js).
// Same look as lib/wheel.js (stand, gold rim, red ring with bulbs, flapper pointer), used from EP3 on.
// The stop position is the saved random number itself: landingAngle(wheel, r) turns r (0..1) into the angle under the pointer.
// Pity ("การันตี"): face 5 is the last wheel with every common/good slot switched off, only rare + legendary stay lit.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WHEELS_V2, isRare } from './gacha.js';
import { drawWeightedFace, slotArc } from './wheel_face.js';

const TAU = Math.PI * 2;
export const PITY_FACE = 5;

// angle (radians, 0 = top, clockwise) where random number r lands; pity = the wheel that only counts rare + legendary slots
export function landingAngle(wheel, r, pity = false) {
  if (!pity) return r * TAU;
  const pool = wheel.slots.filter(isRare); let x = r * pool.reduce((a, s) => a + s.weight, 0);
  for (const s of pool) { if (x < s.weight) { const [a0, a1] = slotArc(wheel.slots, wheel.slots.indexOf(s)); return a0 + (x / s.weight) * (a1 - a0); } x -= s.weight; }
  return 0;
}
// the wheel turns clockwise (angle goes down): full turns from `start`, ending with `landing` under the pointer
export function stopAngleV2(start, landing, turns = 5) { return landing + Math.floor((start - turns * TAU - landing) / TAU) * TAU; }

let faceCache = null;
function faces() {
  if (faceCache) return faceCache;
  const make = (w, pity) => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; drawWeightedFace(c, w.slots, { title: '' });
    const g = c.getContext('2d'), S = 1024, R = S / 2 - 6;
    if (pity) w.slots.forEach((s, i) => {
      if (isRare(s)) return;
      const [a0, a1] = slotArc(w.slots, i); g.beginPath(); g.moveTo(S / 2, S / 2); g.arc(S / 2, S / 2, R - 12, a0 - Math.PI / 2, a1 - Math.PI / 2); g.closePath(); g.fillStyle = 'rgba(6,5,14,0.88)'; g.fill();
    });
    const hub = g.createRadialGradient(S / 2 - 20, S / 2 - 20, 0, S / 2, S / 2, S * 0.13); hub.addColorStop(0, '#fff4c2'); hub.addColorStop(1, '#c78b12');
    g.fillStyle = hub; g.beginPath(); g.arc(S / 2, S / 2, S * 0.12, 0, TAU); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  faceCache = [...WHEELS_V2.map((w) => make(w, false)), make(WHEELS_V2[4], true)];
  return faceCache;
}

export function createWheelV2({ radius = 2.6, standHeight = 4.0, rimColor = 0xffc94a } = {}) {
  const R = radius, root = new THREE.Group(), tex = faces();
  const gold = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.75, roughness: 0.3, emissive: 0x6a4200, emissiveIntensity: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2630, metalness: 0.5, roughness: 0.5 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd8262e, metalness: 0.2, roughness: 0.4, emissive: 0x500508, emissiveIntensity: 0.6 });
  const add = (geo, m, x, y, z, parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  add(new RoundedBoxGeometry(R * 1.3, 0.35, 1.4, 2, 0.1), dark, 0, 0.17, 0).receiveShadow = true;
  for (const s of [-1, 1]) add(new RoundedBoxGeometry(0.3, standHeight, 0.3, 2, 0.06), dark, s * R * 0.3, standHeight / 2, -0.35).rotation.z = -s * 0.14;
  const flip = new THREE.Group(); flip.position.y = standHeight; root.add(flip);
  const spin = new THREE.Group(); flip.add(spin);
  add(new THREE.CylinderGeometry(R, R, 0.3, 64), dark, 0, 0, 0, spin).rotation.x = Math.PI / 2;
  const faceMat = new THREE.MeshStandardMaterial({ map: tex[0], roughness: 0.45, emissive: 0xffffff, emissiveMap: tex[0], emissiveIntensity: 0.42 });
  add(new THREE.CircleGeometry(R * 0.985, 96), faceMat, 0, 0, 0.16, spin);
  const f2 = add(new THREE.CircleGeometry(R * 0.985, 96), faceMat, 0, 0, -0.16, spin); f2.rotation.y = Math.PI;
  add(new THREE.TorusGeometry(R, 0.13, 10, 96), gold, 0, 0, 0, spin);
  const pegs = WHEELS_V2[0].slots.map((_, i) => { const p = add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), gold, 0, 0, 0.3, spin); p.rotation.x = Math.PI / 2; const a = Math.PI / 2 - slotArc(WHEELS_V2[0].slots, i)[0]; p.position.set(Math.cos(a) * (R - 0.12), Math.sin(a) * (R - 0.12), 0.3); return p; });
  const hub = add(new THREE.CylinderGeometry(0.4, 0.44, 0.25, 32), gold, 0, 0, 0.28, spin); hub.rotation.x = Math.PI / 2;
  const gem = add(new THREE.SphereGeometry(0.22, 20, 12), new THREE.MeshStandardMaterial({ color: 0xff3344, emissive: 0xff2030, emissiveIntensity: 0.9, roughness: 0.2 }), 0, 0, 0.4, spin); gem.scale.z = 0.6;
  // glow on the winning slice
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = add(new THREE.BufferGeometry(), glowMat, 0, 0, 0.19, spin); glow.castShadow = false; let glowKey = '';
  // fixed ring with chasing bulbs + pointer
  add(new THREE.TorusGeometry(R + 0.34, 0.2, 10, 96), red, 0, standHeight, 0);
  const NB = 24, bulbs = [], bulbGeo = new THREE.SphereGeometry(0.11, 10, 8);
  for (let i = 0; i < NB; i++) { const a = (i / NB) * TAU, m = new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffe9a0 }); add(bulbGeo, m, Math.cos(a) * (R + 0.34), standHeight + Math.sin(a) * (R + 0.34), 0.2).castShadow = false; bulbs.push(m); }
  const pivot = new THREE.Group(); pivot.position.set(0, standHeight + R + 0.62, 0.42); root.add(pivot);
  const shape = new THREE.Shape(); shape.moveTo(-0.36, 0); shape.lineTo(0.36, 0); shape.lineTo(0, -1.0); shape.closePath();
  add(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.35 }), 0, 0, -0.08, pivot);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 20), gold, 0, 0, 0, pivot).rotation.x = Math.PI / 2;

  const cuts = WHEELS_V2[0].slots.map((_, i) => slotArc(WHEELS_V2[0].slots, i)[0]);   // slot borders (every wheel has the same layout)
  let cur = 0;
  // face: 0..4 or PITY_FACE; angle/speed from the shot; winner = slot index, win = 0..1 glow; flipK = face change; show = pop-in scale
  function update(t, { face = cur, angle = 0, speed = 0, winner = -1, win = 0, flipK = 1, show = 1, dim = 0 } = {}) {
    root.visible = show > 0.002; root.scale.setScalar(Math.max(1e-4, show)); if (!root.visible) return;
    spin.rotation.z = angle; flip.rotation.y = flipK < 1 ? flipK * TAU : 0;
    const f = flipK < 0.25 ? (face === PITY_FACE ? 4 : Math.max(0, face - 1)) : face;
    if (f !== cur) { cur = f; faceMat.map = tex[f]; faceMat.emissiveMap = tex[f]; faceMat.needsUpdate = true; }
    faceMat.emissiveIntensity = 0.42 * (1 - dim * 0.6);
    // pointer: each peg flicks it, then it settles
    const p = ((angle % TAU) + TAU) % TAU; let u = 9;
    for (const c of cuts) for (const cc of [c, c + TAU]) if (cc >= p) u = Math.min(u, cc - p);
    pivot.rotation.z = -Math.exp(-u * 9) * Math.min(1, speed / 3) * 0.6;
    for (let i = 0; i < NB; i++) { const chase = Math.sin(t * 9 - i * 0.9) > 0.2 ? 1 : 0.15, flash = Math.sin(t * 22) > 0 ? 1 : 0.25; bulbs[i].emissiveIntensity = (1 - win) * (0.4 + chase * 1.7) * (1 - dim * 0.5) + win * flash * 3; }
    if (winner >= 0 && glowKey !== `${winner}`) { glowKey = `${winner}`; const [a0, a1] = slotArc(WHEELS_V2[0].slots, winner); glow.geometry.dispose(); glow.geometry = new THREE.CircleGeometry(R * 0.97, 24, Math.PI / 2 - a1, a1 - a0); }
    glowMat.opacity = win * (0.13 + 0.09 * Math.sin(t * 14));
  }
  update(0);
  return { root, update, radius: R, standHeight, pegs };
}
