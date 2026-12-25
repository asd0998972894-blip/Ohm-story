// More forms for Spin Battle: werewolf (with rage), sword, shield, plain chair, wind swirl, tornado.
// Same contract as forms.js: parts are only ADDED to a fighter, and set(k, t) pops them in (0 hidden .. 1 fully there).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01 } from './actions.js';
import { rng } from './stage.js';
import { handOf, glowSprite, createParticles } from './forms.js';

function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { const s = popK(k) * base; obj.scale.setScalar(Math.max(1e-4, s)); obj.visible = k > 0.001; }

export function werewolfKit(fighter, { fur = 0x9aa1b2, furDark = 0x5d6478, inner = 0xd99aa0, rageColor = 0xff2a1a } = {}) {
  const J = fighter.joints;
  const mF = std(fur, { rough: 0.95 }), mD = std(furDark, { rough: 0.95 }), mI = std(inner, { rough: 0.8 }), mN = std(0x14141a, { rough: 0.35 }), mW = std(0xfaf6ea, { rough: 0.3 });
  const mEye = new THREE.MeshBasicMaterial({ color: rageColor, transparent: true, opacity: 0 });
  const parts = [], add = (parent, obj, delay = 0) => { parent.add(obj); parts.push({ obj, delay }); return obj; };
  // ears on top of the hood
  const ears = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.62, 1.68, 0.1); g.rotation.set(-0.1, 0, -s * 0.22);
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 4), mF); e.rotation.y = Math.PI / 4; e.scale.z = 0.6; e.position.y = 0.45; e.castShadow = true; g.add(e);
    const e2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 4), mI); e2.rotation.y = Math.PI / 4; e2.scale.z = 0.4; e2.position.set(0, 0.38, 0.16); g.add(e2);
    return add(J.head, g, 0);
  });
  // snout with nose and fangs (below the eyes, so the face still reads)
  const sn = new THREE.Group(); sn.position.set(0, 0.3, 0.78);
  sn.add(at(rbox(0.72, 0.42, 0.5, mF, 0.14), 0, 0, 0.18)); sn.add(at(rbox(0.26, 0.17, 0.14, mN, 0.06), 0, 0.16, 0.45));
  for (const s of [-1, 1]) sn.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), mW), s * 0.2, -0.26, 0.3, Math.PI));
  add(J.head, sn, 0.1);
  for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), mF); add(J.head, at(ch, s * 0.98, 0.35, 0.5, 0, 0, -s * 2.0), 0.12); }
  // fur ruff round the neck + chest tuft
  const ruff = new THREE.Group(); ruff.position.set(0, 2.1, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 4), i % 2 ? mF : mD); c.position.set(Math.sin(a) * 0.95, 0.02, Math.cos(a) * 0.6); c.rotation.set(Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9); c.castShadow = true; ruff.add(c); }
  add(J.torso, ruff, 0.05);
  // furry forearms with claws
  for (const s of [-1, 1]) {
    const el = J[s > 0 ? 'elbowL' : 'elbowR'], g = new THREE.Group();
    g.add(at(rbox(1.0, 0.62, 1.02, mF, 0.16), 0, -0.3, 0));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), i % 2 ? mD : mF); c.position.set(Math.sin(a) * 0.5, -0.1, Math.cos(a) * 0.5); c.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7); g.add(c); }
    add(el, g, 0.12);
    const h = handOf(fighter, s > 0 ? 'L' : 'R'), cl = new THREE.Group();
    for (let i = 0; i < 3; i++) cl.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 4), mW), (i - 1) * 0.24, -0.58, 0.25, Math.PI + 0.25));
    add(h, cl, 0.18);
  }
  // bushy tail
  const tail = new THREE.Group(); tail.position.set(0, 0.15, -0.55); J.hips.add(tail);
  let parent = tail; const segs = [0.42, 0.6, 0.66, 0.52, 0.3].map((w, i) => { const g = new THREE.Group(); g.position.z = i ? -0.42 : 0; parent.add(g); g.add(at(rbox(w, w, 0.55, i === 4 ? mW : i % 2 ? mD : mF, w * 0.35), 0, 0, -0.24)); parent = g; return g; });
  // rage eyes: glowing plates just in front of the painted eyes
  const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), mEye); at(e, s * 0.31, 0.64, 0.775, 0, 0, s * 0.3); J.head.add(e); return e; });
  mEye.color.multiplyScalar(2.2);
  function set(k, t, { rage = 0 } = {}) {
    for (const p of parts) showScaled(p.obj, clamp01((k - p.delay) / (1 - p.delay)), 1 + (p.obj === ruff ? rage * 0.15 : 0));
    ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * 0.22 + Math.sin(t * 3 + i) * 0.04; });
    tail.visible = k > 0.001; tail.scale.setScalar(Math.max(1e-4, popK(k)));
    segs.forEach((g, i) => { g.rotation.x = i === 0 ? 0.35 : 0.16; g.rotation.y = Math.sin(t * (4 + rage * 6) - i * 0.7) * 0.2; });
    mEye.opacity = rage; eyes.forEach((e) => { e.visible = rage > 0.01; });
  }
  set(0, 0);
  return { set };
}

// The blade points forward when the arm hangs down, straight up when the arm is held out in front.
export function swordKit(fighter, side = 'R', { glow = 0xffd84a } = {}) {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.28, 0.1); g.rotation.x = Math.PI / 2 - 0.15; hand.add(g);
  const steel = std(0xdfe5f0, { metal: 0.75, rough: 0.22, emissive: glow, ei: 0 }), edge = std(0xffffff, { metal: 0.6, rough: 0.15, emissive: glow, ei: 0 }), gold = std(0xe0a83a, { metal: 0.8, rough: 0.3 }), grip = std(0x3a2418, { rough: 0.8 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), grip), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), gold), 0, -0.52, 0));
  g.add(at(rbox(1.15, 0.2, 0.28, gold, 0.07), 0, 0.5, 0));
  g.add(at(rbox(0.44, 2.7, 0.12, steel, 0.04), 0, 1.9, 0)); g.add(at(rbox(0.12, 2.6, 0.17, edge, 0.03), 0, 1.85, 0));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.6, 4), steel); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.3; tip.position.y = 3.54; g.add(tip);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1e-4);
  const tipLocal = new THREE.Vector3(0, 3.7, 0);
  return {
    group: g,
    set(k, { charge = 0 } = {}) { showScaled(g, k, 1.05); steel.emissiveIntensity = charge * 1.6; edge.emissiveIntensity = charge * 2.6; },
    tipWorld(out) { g.updateWorldMatrix(true, false); return g.localToWorld(out.copy(tipLocal)); },
  };
}
// The shield's front faces along the forearm (away from the elbow): bend the arm ~90 degrees to hold it up in front.
export function shieldKit(fighter, side = 'L', { face = 0xb01c26, rim = 0xd9dde6, boss = 0xf0c050 } = {}) {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.62, 0); hand.add(g);
  const mF = std(face, { rough: 0.45, metal: 0.25 }), mR = std(rim, { metal: 0.85, rough: 0.28 }), mB = std(boss, { metal: 0.8, rough: 0.3 }), mBk = std(0x4a3222, { rough: 0.9 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.16, 40), [mR, mBk, mF]); g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 10, 44), mR); ring.rotation.x = Math.PI / 2; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 40), mR); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.09; g.add(ring2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 10, 0, 6.283, 0, Math.PI / 2), mB); dome.rotation.x = Math.PI; dome.position.y = -0.07; g.add(dome);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mB), Math.cos(a) * 1.1, -0.1, Math.sin(a) * 1.1)); }
  const flash = glowSprite(0xffffff, 1); flash.position.y = -0.3; flash.material.opacity = 0; g.add(flash);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1e-4);
  return { group: g, set(k, { hit = 0 } = {}) { showScaled(g, k, 1); flash.visible = hit > 0.01; flash.material.opacity = hit; flash.scale.setScalar(2.5 + hit * 3.5); } };
}

export function chairMesh(scale = 1) {
  const g = new THREE.Group(), w = std(0xc98a4a, { rough: 0.6 }), d = std(0x9a6230, { rough: 0.65 });
  g.add(rbox(1.5, 0.18, 1.4, w, 0.06)); for (const x of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) g.add(at(rbox(0.18, 1.3, 0.18, d, 0.05), x, -0.7, z));
  for (const x of [-0.62, 0.62]) g.add(at(rbox(0.18, 1.7, 0.18, d, 0.05), x, 0.85, -0.6)); for (let i = 0; i < 3; i++) g.add(at(rbox(1.3, 0.24, 0.12, w, 0.05), 0, 0.6 + i * 0.44, -0.6));
  g.scale.setScalar(scale); return g;
}

// ribbons of light spinning around a body (wind: pale teal; time: violet)
export function createSwirl(scene, { color = 0xbffcff, color2 = 0xffffff, count = 130, seed = 3 } = {}) {
  const P = createParticles(scene, count), r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r()]), c = new THREE.Color();
  return { update(t, k, pos, { radius = 1.9, height = 6, speed = 1 } = {}) {
    for (let i = 0; i < count; i++) { if (k <= 0.01) { P.hide(i); continue; } const [a, b, d] = ph[i], u = (t * 0.45 * speed + a) % 1, arm = i % 3, ang = arm * 2.094 + u * 9 - t * 2 * speed + b * 0.35, rr = radius * (0.75 + 0.35 * d) * (0.7 + 0.4 * u); c.set(d < 0.35 ? color2 : color); P.set(i, pos.x + Math.cos(ang) * rr, pos.y + 0.2 + u * height, pos.z + Math.sin(ang) * rr, 0.34 * k, Math.sin(Math.PI * u) * 0.75 * k, c); } P.commit(); } };
}
// a small tornado: stacked spinning rings + particles
export function createTornado(scene, { seed = 6 } = {}) {
  const g = new THREE.Group(); scene.add(g); const N = 11, mat = new THREE.MeshBasicMaterial({ color: 0xc8fbff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
  const rings = Array.from({ length: N }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.17, 0.09 + i * 0.012, 6, 26, 5.0), mat); m.rotation.x = Math.PI / 2; const h = new THREE.Group(); h.position.y = 0.2 + i * 0.5; h.add(m); g.add(h); return h; });
  const P = createParticles(scene, 140), r = rng(seed), ph = Array.from({ length: 140 }, () => [r(), r(), r()]), c = new THREE.Color();
  return { update(t, k, pos, size = 1) {
    g.visible = k > 0.01; g.position.copy(pos); g.scale.setScalar(Math.max(1e-3, k * size)); rings.forEach((h, i) => { h.rotation.y = -t * (17 - i * 0.7) + i; h.position.x = Math.sin(t * 7 + i * 0.5) * 0.12 * i * 0.5; h.position.z = Math.cos(t * 6 + i * 0.5) * 0.1 * i * 0.4; });
    for (let i = 0; i < 140; i++) { if (k <= 0.01) { P.hide(i); continue; } const [a, b, d] = ph[i], u = (t * 0.9 + a) % 1, ang = -t * 13 + b * 6.28, rr = (0.5 + u * 1.9) * (0.8 + d * 0.5) * size * k; c.set(d < 0.12 ? 0x8ad06a : 0xd8ffff); P.set(i, pos.x + Math.cos(ang) * rr, pos.y + u * 5.6 * size * k, pos.z + Math.sin(ang) * rr, 0.26 * size, 0.7 * k, c); } P.commit(); } };
}
