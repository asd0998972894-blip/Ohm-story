// Shared timing + sets for "Four Kingdoms EP.2". Frame counts come from shots.json (30 fps) so shots butt
// together exactly on the narration timeline.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
export { billboard, fitWidth, setCam, L3 } from '../four_kingdoms_ep1/common.js';
export const FPS = 30;
export const FRAMES = [140,179,234,390,207,220,80,144,122,89,89,70,142,127,139,176,208,168,168,166,192];
export const dur = (n) => FRAMES[n - 1] / FPS;

// Temple interior used by most of the episode. Ohm stands in front of the altar facing the entrance (+z).
// door:true adds the entrance wall at z = 12 with a red-lit doorway (army side).
export function temple(scene, lib, lights, { door = true, doorGlow = 0xff3a20, doorEmissive = 0.12, dust = true } = {}) {
  lights.key.castShadow = false; lights.key.intensity = 0.6; lights.hemi.intensity = 0.55;
  const T = W.templeInterior(scene, {});
  backWall(scene);
  let doorLight = null, doorPlane = null;
  if (door) {
    const S = W.nature.envMat('brick', 0x66665e);
    for (const s of [-1, 1]) scene.add(W.at(W.nature.mesh(new THREE.BoxGeometry(8, 16, 1.2), S), s * 7, 8, 12));
    scene.add(W.at(W.nature.mesh(new THREE.BoxGeometry(6, 6, 1.2), S), 0, 13, 12));
    doorPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 10), W.glowMat(0x6a1206, doorEmissive * 4)); doorPlane.position.set(0, 5, 13.5); doorPlane.rotation.y = Math.PI; scene.add(doorPlane);
    doorLight = new THREE.PointLight(doorGlow, 0, 40, 1.4); doorLight.position.set(0, 6, 15); scene.add(doorLight);
  }
  const d = dust ? lib.particles(scene, { count: 300, area: 18, height: 12, color: 0xcfe0ff, size: 0.05, seed: 3 }) : null;
  return { T, doorLight, doorPlane, dust: d };
}

export function backWall(scene, color = 0x5a5a52) {
  scene.add(W.at(W.nature.mesh(new THREE.BoxGeometry(24, 16, 1), W.nature.envMat('brick', color)), 0, 8, -30));
}

// little white mark of the fifth element in Ohm's left palm
export function palmMark(ohm, { size = 0.12 } = {}) {
  const hand = W.ohmHand(ohm, 'L');
  const orb = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), W.glowMat(0xffffff, 4)); orb.position.set(0, -0.95, 0.25); hand.add(orb);
  const halo = W.haloSprite(0xdde8ff, size * 10); orb.add(halo);
  return { orb, halo, set(k, t = 0) { orb.visible = k > 0.01; orb.scale.setScalar(Math.max(0.01, k)); halo.material.opacity = k * (0.6 + 0.2 * Math.sin(t * 3)); } };
}

// army: N soldiers with spears (some with torches), facing -z (toward Ohm)
export function army(scene, { rows = 2, cols = 4, z0 = 16, dx = 3.4, dz = 4, torchIdx = [1, 6] } = {}) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const s = W.createSoldier(r * cols + c); s.root.position.set((c - (cols - 1) / 2) * dx + (r % 2) * 1.2, 0, z0 + r * dz); s.root.rotation.y = Math.PI; scene.add(s.root);
    const sp = W.spear(6.5); sp.position.set(0, -0.4, 0); s.hands.R.add(sp);
    out.push({ s, ph: (r * cols + c) * 0.37, z0: s.root.position.z, x0: s.root.position.x });
  }
  const torches = torchIdx.filter((i) => i < out.length).map((i) => { const tc = W.torch(); tc.position.y = -0.4; out[i].s.hands.L.add(tc); return tc.userData.fire; });
  return { list: out, torches };
}
export const HOLD = { shoulderR: [-0.5, 0, -0.1], elbowR: [-1.2, 0, 0], shoulderL: [-0.4, 0, 0.1], elbowL: [-1.4, 0, 0] };

// radial burst of glowing sparks (white by default). update(t, k) where k 0..1 is the burst progress.
export function sparks(scene, { n = 60, color = 0xeef4ff, r = 5, size = 0.35, seed = 5 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const P = [];
  for (let i = 0; i < n; i++) {
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), sp = 0.4 + rnd() * 0.8;
    const sp2 = W.haloSprite(color, size * (0.6 + rnd())); g.add(sp2);
    P.push({ sp: sp2, d: new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)), v: sp });
  }
  return { group: g, update(t, k) { P.forEach(({ sp, d, v }) => { sp.position.copy(d).multiplyScalar(r * v * (1 - Math.pow(1 - k, 2.5))); sp.position.y -= k * k * 1.2; sp.material.opacity = k <= 0 ? 0 : (1 - k) * 0.95; }); } };
}

// commander placed in the temple; returns it with a black flame on his right hand (flame.update(t, k))
export function commanderWithFlame(scene, { x = 0, z = 7 } = {}) {
  const c = W.createCommander(); c.root.position.set(x, 0, z); c.root.rotation.y = Math.PI; scene.add(c.root);
  const flame = W.fire(c.hands.R, { y: -0.6, n: 16, size: 0.95, h: 2.0, spread: 0.5, light: 8, dark: true, seed: 2, speed: 1.6 });
  const glow = W.haloSprite(0x9a4aff, 3.2); glow.position.y = -0.9; c.hands.R.add(glow);
  const up = flame.update; flame.update = (t, k = 1) => { up(t, k); glow.material.opacity = 0.7 * k; glow.visible = k > 0.01; };
  return { c, flame };
}
