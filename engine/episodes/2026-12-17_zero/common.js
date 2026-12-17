// Shared set-up for the "Zero" episode: night city street, crowd with floating numbers, Ohm with purple eyes.
import * as THREE from 'three';
import { nightCity, CITY } from '/lib/city.js';
import { createNPC, CAST } from '/lib/npc.js';
import { numberLabel, glowSprite, PURPLE } from '/lib/fx.js';
import { rng } from '/lib/stage.js';

export { THREE, CITY, CAST, PURPLE };

// purple night lighting on top of the 'mystery' mood lights
export function nightLights(lights, { key = 1.6 } = {}) {
  lights.key.color.set(0xb8b0ff); lights.key.intensity = key; lights.key.position.set(-8, 14, 10);
  lights.rim.color.set(0x9d6bff); lights.rim.intensity = 2.6; lights.rim.position.set(7, 8, -10);
  lights.hemi.color.set(0x7a6bd6); lights.hemi.groundColor.set(0x150f22); lights.hemi.intensity = 0.7;
  lights.fill.color.set(0x2e2450); lights.fill.intensity = 0.8;
}

export function city(scene, opts = {}) { return nightCity(scene, { length: 170, z0: 45, seed: 11, lamps: 6, ...opts }); }

// crowd of NPCs standing/walking on the sidewalks and street; each gets a number label
export function crowd(scene, { count = 14, seed = 3, area = [-5, 5, -30, 10], numbers = true, avoid = null } = {}) {
  const r = rng(seed); const people = [];
  for (let i = 0; i < count; i++) {
    let x, z, tries = 0;
    do { x = area[0] + r() * (area[1] - area[0]); z = area[2] + r() * (area[3] - area[2]); tries++; }
    while (avoid && avoid(x, z) && tries < 20);
    const npc = createNPC({ ...CAST.crowd[i % CAST.crowd.length], seed: i });
    npc.root.position.set(x, onWalk(x) ? 0.3 : 0, z);
    npc.root.rotation.y = r() * Math.PI * 2;
    scene.add(npc.root);
    const val = Math.round(20 + Math.pow(r(), 2) * 900);
    const label = numbers ? numberLabel(scene, { text: String(val), color: '#c4b5fd', height: 1.0 }) : null;
    people.push({ npc, label, val, x, z, phase: r() * 10, dir: r() < 0.5 ? 1 : -1, speed: 0.6 + r() * 0.8, walker: r() < 0.5 });
  }
  return people;
}
export const onWalk = (x) => Math.abs(x) > CITY.ROAD_W / 2;

// place a label above an NPC/Ohm head (call after pose so the head position is current)
const _v = new THREE.Vector3();
export function labelAbove(label, obj, { lift = 1.25, bob = 0, t = 0 } = {}) {
  obj.root.updateMatrixWorld(true);
  const head = obj.joints.head;
  head.localToWorld(_v.set(0, 1.5 + lift, 0));
  label.sprite.position.set(_v.x, _v.y + Math.sin(t * 2 + bob) * 0.06, _v.z);
}

// Ohm's glowing purple eyes (two sprites on the face). eyes.set(0..1)
export function ohmEyes(ohm) {
  const head = ohm.joints.head; const out = [];
  for (const s of [-1, 1]) { const g = glowSprite(head, 0.01, PURPLE.light); g.position.set(s * 0.3, 0.66, 0.8); out.push(g); }
  return { set(k, t = 0) { for (const g of out) { g.scale.setScalar(0.01 + k * (0.75 + Math.sin(t * 9) * 0.05)); g.material.opacity = Math.min(1, k * 1.3); } } };
}

// simple helper: ease a camera along keyframes [[t,{pos,look,fov}],...]
export function camTrack(camera, track, t, E) {
  let a = track[0], b = track[0], k = 0;
  if (t >= track[track.length - 1][0]) a = b = track[track.length - 1];
  else for (let i = 0; i < track.length - 1; i++) if (t >= track[i][0] && t <= track[i + 1][0]) { a = track[i]; b = track[i + 1]; const e = b[2] || E.inOut; k = e(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))); break; }
  const L = (x, y) => x + (y - x) * k;
  camera.position.set(L(a[1].pos[0], b[1].pos[0]), L(a[1].pos[1], b[1].pos[1]), L(a[1].pos[2], b[1].pos[2]));
  camera.fov = L(a[1].fov || 38, b[1].fov || 38); camera.updateProjectionMatrix();
  camera.lookAt(L(a[1].look[0], b[1].look[0]), L(a[1].look[1], b[1].look[1]), L(a[1].look[2], b[1].look[2]));
  camera.rotation.z += Math.sin(t * 1.3) * 0.003;
}
export function shake(camera, t, amt) { if (amt > 0) { camera.rotation.x += Math.sin(t * 93) * amt; camera.rotation.y += Math.sin(t * 71 + 1) * amt; camera.rotation.z += Math.sin(t * 57) * amt * 0.7; } }

// NPC idle / walking animation
export function animatePerson(p, t, A, { walking = p.walker, scared = false } = {}) {
  const { npc } = p;
  if (walking) {
    const spd = scared ? 3.2 : p.speed;
    const z = p.z + ((t * spd * p.dir * 2.2) % 60);
    npc.root.position.z = z; npc.root.rotation.y = p.dir > 0 ? 0 : Math.PI;
    npc.setPose(A.walk(t + p.phase, { speed: scared ? 2.0 : 1.0, run: scared }));
  } else {
    npc.setPose(A.addPose(A.POSES.relaxed, A.idle(t + p.phase)));
  }
  npc.setExpression(scared ? 'scared' : 'neutral', A.isBlinking(t, Math.floor(p.phase * 3)));
}

// ---------- the whole world of the episode (each shot uses what it needs) ----------
export const POS = {
  ohm: [0.5, 0, 0],
  vendor: [8.2, 0.3, -9], cart: [7.2, 0.3, -9],
  police: [-8, 0.3, -15],
  roof: { x: -17.5, z: -28, h: 22, w: 14, d: 14 },
  hero: [-11.8, 22.6, -27],
  giant: [0, 0, -34],
};

export function cart(scene) {
  const g = new THREE.Group(); g.position.set(...POS.cart); scene.add(g);
  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 3.4), m(0xb33a2e)); body.position.y = 1.3; body.castShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 3.6), m(0xd9d4c8)); top.position.y = 2.15; g.add(top);
  for (let i = 0; i < 4; i++) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.4, 16), m(0x9a9aa2, { metalness: 0.7, roughness: 0.3 })); pot.position.set(-0.4 + (i % 2) * 0.8, 2.42, -1 + i * 0.65); g.add(pot); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), m(0x333333)); pole.position.set(0.9, 3.4, 0); g.add(pole);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.9, 8), m(0xf0e6d0, { side: THREE.DoubleSide })); umb.position.set(0.9, 5.1, 0); g.add(umb);
  const bulb = new THREE.PointLight(0xffc27a, 12, 8, 1.5); bulb.position.set(0.3, 4.3, 0); g.add(bulb);
  glowSprite(g, 1.0, 0xffc27a).position.set(0.3, 4.4, 0);
  return g;
}

export function buildWorld({ scene, createOhm, lights }, { rain = true, crowdCount = 16, giant = true } = {}) {
  nightLights(lights);
  const c = city(scene, { rain, rooftop: POS.roof });
  const people = crowd(scene, { count: crowdCount, seed: 5, area: [-10, 10, -44, 14], avoid: (x, z) => (Math.abs(x) < 6.6 && z > -26) || (z > -24 && z < 6) });
  cart(scene);
  const vendor = createNPC(CAST.vendor); vendor.root.position.set(...POS.vendor); vendor.root.rotation.y = -Math.PI / 2; scene.add(vendor.root);
  const police = createNPC(CAST.police); police.root.position.set(...POS.police); police.root.rotation.y = Math.PI / 2; scene.add(police.root);
  const hero = createNPC(CAST.hero); hero.root.position.set(...POS.hero); hero.root.rotation.y = Math.PI / 2 - 0.3; scene.add(hero.root);
  const gi = giant ? createNPC({ ...CAST.giant, scale: 3.2 }) : null;
  if (gi) { gi.root.position.set(...POS.giant); scene.add(gi.root); }
  const ohm = createOhm(); ohm.root.position.set(...POS.ohm); scene.add(ohm.root);
  const eyes = ohmEyes(ohm);
  const L = {
    vendor: numberLabel(scene, { text: '200', color: '#c4b5fd', height: 0.9 }),
    police: numberLabel(scene, { text: '800', color: '#c4b5fd', height: 0.9 }),
    hero: numberLabel(scene, { text: '9,999', color: '#ffd36b', height: 1.4 }),
    ohm: numberLabel(scene, { text: '0', color: '#8d8a99', height: 0.9 }),
    giant: gi ? numberLabel(scene, { text: '50,000', color: '#ff4d6d', height: 3.2 }) : null,
  };
  return { city: c, people, vendor, police, hero, giant: gi, ohm, eyes, L };
}

// NPCs standing in a ring around a point (for the "laughing crowd" and the ending), each with a label
export function ringCrowd(scene, { n = 8, center = [0.5, 0, 0], radius = 5, seed = 9, offset = 0, arc = Math.PI * 2 } = {}) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const a = offset + (i / Math.max(1, arc >= 6.28 ? n : n - 1)) * arc + (r() - 0.5) * 0.25, rad = radius + (r() - 0.5) * 1.5;
    const npc = createNPC({ ...CAST.crowd[(i + 3) % CAST.crowd.length], seed: 50 + i });
    const x = center[0] + Math.sin(a) * rad, z = center[2] + Math.cos(a) * rad;
    npc.root.position.set(x, 0, z); npc.root.rotation.y = Math.atan2(center[0] - x, center[2] - z);
    scene.add(npc.root);
    const val = Math.round(40 + r() * 700);
    out.push({ npc, a, rad, x, z, phase: r() * 10, label: numberLabel(scene, { text: String(val), color: '#c4b5fd', height: 1.0 }) });
  }
  return out;
}
