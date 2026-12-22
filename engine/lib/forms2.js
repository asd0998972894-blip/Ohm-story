// Forms, part 2: more add-on kits for Spin Battle v2 results (same contract as forms.js: set(k, t) with k 0..1).
// Races: goblinKit, elfKit. Weapon: batKit. Pets: chickenKit, frogKit. Ultimates: meteorCharm, bombCharm.
// Props/effects: peelMesh (banana peel), createFireball (one fire projectile), createBlast (big expanding explosion).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { handOf, createParticles, glowSprite } from './forms.js';

function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }

// flat pointed ear: a 4-sided cone, squashed; points along +y of its group
function ear(len, width, mat, inner) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(width, len, 4), mat); a.rotation.y = Math.PI / 4; a.position.y = len / 2; a.castShadow = true;
  const sq = new THREE.Group(); sq.scale.z = 0.38; sq.add(a); g.add(sq);
  if (inner) { const b = new THREE.Mesh(new THREE.ConeGeometry(width * 0.6, len * 0.75, 4), inner); b.rotation.y = Math.PI / 4; b.position.y = len * 0.4; const s2 = new THREE.Group(); s2.scale.z = 0.3; s2.position.z = width * 0.16; s2.add(b); g.add(s2); }
  return g;
}

// ---------------------------------------------------------------- race: GOBLIN (for a viewer: green skin, big ears, nose, fangs)
// The viewer's hoodie and accent stay; only the skin colour changes, which the viewer template allows.
export function goblinKit(viewer, { green = 0x6db33f } = {}) {
  const J = viewer.joints, skin0 = viewer.colors.skin, eye0 = viewer.colors.eye;
  const mG = std(green, { rough: 0.6 }), mIn = std(0xd98a8a, { rough: 0.7 }), mTooth = std(0xfff6dc, { rough: 0.35 }), mGold = std(0xffc94a, { metal: 0.8, rough: 0.3 });
  const parts = [];
  for (const s of [-1, 1]) {
    const e = ear(1.75, 0.5, mG, mIn); e.position.set(s * 0.86, 0.78, 0.15); e.rotation.set(0, s * 0.25, -s * 1.22); J.head.add(e); parts.push({ o: e, s });
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 20), mGold); ring.position.set(0.1, 0.75, 0.1); parts[1].o.add(ring);
  const nose = new THREE.Group(); nose.position.set(0, 0.5, 0.76); nose.add(at(rbox(0.28, 0.3, 0.5, mG, 0.12), 0, 0, 0.18, 0.25)); J.head.add(nose);
  const fangs = new THREE.Group(); fangs.position.set(0, 0.24, 0.8); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 4), mTooth); f.position.set(s * 0.15, 0.05, 0); fangs.add(f); } J.head.add(fangs);
  const skinMat = viewer.hands.L.children[0].material, meshes = [];
  viewer.root.traverse((o) => { if (!o.isMesh) return; if (Array.isArray(o.material)) o.material.forEach((m, i) => { if (m === skinMat) meshes.push([o, i]); }); else if (o.material === skinMat) meshes.push([o, -1]); });
  let on = null;
  function set(k, t = 0) {
    parts.forEach(({ o, s }) => { showScaled(o, k); o.rotation.z = -s * (1.22 + Math.sin(t * 3 + s) * 0.05 + (Math.sin(t * 1.1) > 0.93 ? 0.18 : 0)); });
    showScaled(nose, k); showScaled(fangs, k);
    const now = k > 0.15;
    if (now !== on) {
      on = now;
      for (const [o, i] of meshes) { if (i < 0) o.material = now ? mG : skinMat; else o.material[i] = now ? mG : skinMat; }
      viewer.colors.skin = now ? green : skin0; viewer.colors.eye = now ? 0xd8a400 : eye0;
      viewer.setExpression('neutral', true); viewer.setExpression('neutral', false);   // force the face to redraw in the new colour
    }
  }
  set(0);
  return { set };
}

// ---------------------------------------------------------------- race: ELF (long ears, leaf cape, gem clasp)
export function elfKit(fighter, { skin = 0xe9b48c, leaf = 0x2f9e4a, gem = 0x5affa0 } = {}) {
  const J = fighter.joints;
  const mS = std(skin), mIn = std(0xd98a7a), mL = std(leaf, { rough: 0.7, side: THREE.DoubleSide }), mL2 = std(0x57c266, { rough: 0.7, side: THREE.DoubleSide }), mGold = std(0xffd35a, { metal: 0.8, rough: 0.28 }), mGem = std(0x0a3020, { emissive: gem, ei: 1.8 });
  const ears = [-1, 1].map((s) => { const e = ear(1.45, 0.3, mS, mIn); e.position.set(s * 0.72, 0.68, 0.05); e.rotation.set(-0.25, s * 0.3, -s * 0.95); J.head.add(e); return e; });
  const cape = new THREE.Group(); cape.position.set(0, 2.0, -0.62); J.torso.add(cape);
  const segs = []; let parent = cape;
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.y = i ? -0.68 : 0; parent.add(g); g.add(at(rbox(2.0 - i * 0.12, 0.72, 0.09, i % 2 ? mL2 : mL, 0.04), 0, -0.34, 0)); segs.push(g); parent = g; }
  const col = new THREE.Group(); col.position.set(0, 1.95, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.85, 4), i % 2 ? mL : mL2); l.scale.z = 0.35; at(l, s * (0.85 + i * 0.24), 0.12 - i * 0.05, 0.1 - i * 0.12, 0.2, 0, -s * (1.1 + i * 0.18)); l.castShadow = true; col.add(l); }
  col.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.2), mGem), 0, -0.12, 0.72)); col.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), mGold), 0, -0.12, 0.68));
  J.torso.add(col);
  function set(k, t = 0, { wind = 0 } = {}) {
    for (const e of ears) showScaled(e, k); showScaled(cape, k); showScaled(col, k);
    segs.forEach((g, i) => { g.rotation.x = (i ? 0.05 : 0.12) + wind * 0.25 + Math.sin(t * 3 - i * 0.8) * (0.05 + wind * 0.08); });
    mGem.emissiveIntensity = 1.6 + Math.sin(t * 4) * 0.5;
  }
  set(0);
  return { set };
}

// ---------------------------------------------------------------- weapon: BASEBALL BAT
export function batKit(fighter, side = 'R') {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05); handOf(fighter, side).add(g);
  const wood = std(0xd9a05a, { rough: 0.45 }), grip = std(0x2a2c36, { rough: 0.8 }), band = std(0xc8262a);
  const cyl = (r0, r1, h, m, y) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), m); c.position.y = y; c.castShadow = true; g.add(c); };
  cyl(0.2, 0.2, 0.12, wood, 0.42); cyl(0.12, 0.12, 0.8, grip, 0.0); cyl(0.12, 0.27, 1.1, wood, -0.95); cyl(0.27, 0.29, 1.15, wood, -2.05); cyl(0.29, 0.18, 0.14, wood, -2.69); cyl(0.285, 0.285, 0.1, band, -1.6);
  g.scale.setScalar(1e-4);
  return { set(k) { showScaled(g, k, 1.1); }, group: g };
}

// ---------------------------------------------------------------- pets (free-standing: move .group in the world, faces +z)
export function chickenKit(scene) {
  const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b);
  const w = std(0xffffff, { rough: 0.8 }), w2 = std(0xe6e3da, { rough: 0.8 }), red = std(0xe0262c), yel = std(0xffb020), eye = std(0x111114, { rough: 0.3 });
  b.add(at(rbox(1.1, 0.95, 1.35, w, 0.28), 0, 1.05, 0));
  for (let i = 0; i < 3; i++) b.add(at(rbox(0.22, 0.75, 0.3, i % 2 ? w2 : w, 0.1), (i - 1) * 0.26, 1.5, -0.75, -0.55, 0, (1 - i) * 0.2));
  const head = new THREE.Group(); head.position.set(0, 1.5, 0.5); b.add(head);
  head.add(at(rbox(0.68, 0.95, 0.65, w, 0.18), 0, 0.35, 0));
  for (let i = 0; i < 3; i++) head.add(at(rbox(0.16, 0.3 - Math.abs(i - 1) * 0.06, 0.24, red, 0.07), 0, 0.93, 0.2 - i * 0.2));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), yel); head.add(at(beak, 0, 0.36, 0.5, Math.PI / 2, 0, 0)); head.add(at(rbox(0.16, 0.26, 0.12, red, 0.06), 0, 0.1, 0.36));
  for (const s of [-1, 1]) { head.add(at(rbox(0.06, 0.15, 0.13, eye, 0.03), s * 0.34, 0.5, 0.14)); head.add(at(rbox(0.05, 0.05, 0.3, eye, 0.02), s * 0.35, 0.65, 0.14, 0.4)); }
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.55, 1.35, 0.1); p.add(at(rbox(0.14, 0.7, 0.95, w2, 0.07), s * 0.06, -0.3, -0.1)); b.add(p); return { p, s }; });
  const legs = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.25, 0.65, 0); p.add(at(rbox(0.1, 0.6, 0.1, yel, 0.03), 0, -0.3, 0)); p.add(at(rbox(0.32, 0.08, 0.42, yel, 0.03), 0, -0.6, 0.1)); b.add(p); return p; });
  // run 0..1, flap 0..1, peck 0..1 (fast pecking)
  function set(k, t, { run = 0, flap = 0, peck = 0 } = {}) {
    showScaled(g, k, 1.35);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 22 + i * Math.PI) * 0.8 * run; });
    wings.forEach(({ p, s }) => { p.rotation.z = s * (0.08 + flap * (0.9 + Math.sin(t * 34) * 0.7)); });
    const pk = Math.max(0, Math.sin(t * 26)) * peck, idle = Math.sin(t * 1.7) > 0.8 ? 0.25 : 0;
    head.rotation.x = pk * 1.0 + idle * (1 - peck) * 0.5; head.position.z = 0.5 + pk * 0.25 + Math.sin(t * 22) * 0.1 * run; head.rotation.y = Math.sin(Math.floor(t * 1.6) * 2.3) * 0.4 * (1 - peck) * (1 - run);
    b.position.y = Math.abs(Math.sin(t * 22)) * 0.1 * run + Math.sin(t * 3) * 0.02;
  }
  set(0, 0);
  return { set, group: g };
}

export function frogKit(scene) {
  const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b);
  const gr = std(0x4fc24a, { rough: 0.45 }), gr2 = std(0x2f8f3a, { rough: 0.5 }), bel = std(0xf0f2b0), wh = std(0xffffff, { rough: 0.3 }), blk = std(0x101014, { rough: 0.2 }), pink = std(0xff5a7a, { rough: 0.4 });
  b.add(at(rbox(1.5, 0.85, 1.4, gr, 0.3), 0, 0.72, 0)); b.add(at(rbox(1.25, 0.5, 0.2, bel, 0.1), 0, 0.52, 0.64)); b.add(at(rbox(1.1, 0.07, 0.06, gr2, 0.02), 0, 0.85, 0.7));
  for (const s of [-1, 1]) {
    b.add(at(rbox(0.46, 0.46, 0.46, gr, 0.18), s * 0.45, 1.25, 0.32)); b.add(at(rbox(0.36, 0.36, 0.08, wh, 0.12), s * 0.45, 1.28, 0.55)); b.add(at(rbox(0.17, 0.22, 0.06, blk, 0.05), s * 0.43, 1.27, 0.6));
    b.add(at(rbox(0.45, 0.6, 0.95, gr2, 0.18), s * 0.78, 0.42, -0.25, -0.15)); b.add(at(rbox(0.42, 0.14, 0.75, gr, 0.06), s * 0.85, 0.09, 0.2)); b.add(at(rbox(0.26, 0.5, 0.26, gr, 0.08), s * 0.5, 0.3, 0.6));
    b.add(at(rbox(0.16, 0.12, 0.05, pink, 0.04), s * 0.58, 0.95, 0.7));
  }
  const throat = at(new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), bel), 0, 0.5, 0.6); b.add(throat);
  const tongue = new THREE.Group(); scene.add(tongue); const stick = rbox(0.24, 0.12, 1, pink, 0.05); stick.position.z = 0.5; tongue.add(stick); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), pink); tongue.add(tip);
  const m = new THREE.Vector3();
  // tongue: { k: 0..1 extension, to: THREE.Vector3 world target }; hop 0..1 phase of a jump
  function set(k, t, { hop = 0, tongue: tg = null } = {}) {
    showScaled(g, k, 1.3);
    b.position.y = Math.sin(Math.PI * hop) * 1.6; b.rotation.x = -Math.sin(Math.PI * 2 * hop) * 0.25; b.scale.set(1, 1 + Math.sin(t * 3.2) * 0.02, 1);
    throat.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 4)));
    tongue.visible = !!tg && tg.k > 0.01 && k > 0.5;
    if (tongue.visible) { g.updateMatrixWorld(true); b.localToWorld(m.set(0, 0.85, 0.7)); tongue.position.copy(m); tongue.lookAt(tg.to); const L = m.distanceTo(tg.to) * tg.k; stick.scale.z = L; stick.position.z = L / 2; tip.position.z = L; }
  }
  set(0, 0);
  return { set, group: g };
}

// ---------------------------------------------------------------- ultimates as small floating charms
export function meteorCharm(scene, { seed = 5 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), std(0x4a3a34, { rough: 0.9, emissive: 0xaa2a08, ei: 0.22 })); rock.material.flatShading = true; rock.castShadow = true;
  const p = rock.geometry.attributes.position, r = rng(seed); const seen = {};
  for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const f = seen[key] ?? (seen[key] = 0.82 + r() * 0.36); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } rock.geometry.computeVertexNormals();
  const halo = glowSprite(0xff6a20, 2.6); g.add(rock, halo);
  const P = createParticles(scene, 70), ph = Array.from({ length: 70 }, () => [r(), r(), r()]), c = new THREE.Color();
  function set(k, t, pos, { trail = 1 } = {}) {
    showScaled(g, k); g.position.copy(pos); rock.rotation.set(t * 1.3, t * 0.9, 0); halo.material.opacity = 0.55 * trail;
    for (let i = 0; i < 70; i++) { if (k < 0.01 || trail < 0.01) { P.hide(i); continue; } const [a, b, d] = ph[i], age = (t * 1.5 + a) % 1; c.set(age < 0.35 ? 0xffd060 : 0xff4a10); P.set(i, pos.x + (b - 0.5) * 0.7, pos.y + 0.2 + age * 1.6, pos.z + (d - 0.5) * 0.7, 0.55 * (1 - age) + 0.1, (1 - age) * 0.7 * k * trail, c); }
    P.commit();
  }
  set(0, 0, new THREE.Vector3());
  return { set, group: g };
}

export function bombCharm(scene) {
  const g = new THREE.Group(); scene.add(g);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd070 })); core.material.color.multiplyScalar(1.5);
  const mR = new THREE.MeshBasicMaterial({ color: 0xff5a1a }); const rings = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 40), mR); m.rotation.x = 1.2 + i; g.add(m); return m; });
  const halo = glowSprite(0xff7a20, 2.6); const light = new THREE.PointLight(0xff8030, 0, 12, 1.5); g.add(core, halo, light);
  return { group: g, set(k, t, pos, size = 1) { showScaled(g, k, size); g.position.copy(pos); const p = 1 + Math.sin(t * 12) * 0.08; core.scale.setScalar(p); halo.scale.setScalar(2.6 * p); rings.forEach((m, i) => { m.rotation.z = t * (3 + i); m.rotation.y = t * (2 - i * 4); }); light.intensity = k > 0.01 ? 5 * Math.min(4, size) : 0; } };
}

// ---------------------------------------------------------------- banana peel prop
export function peelMesh(scale = 1.3) {
  const g = new THREE.Group(), yel = std(0xf4cf34, { rough: 0.55 }), inner = std(0xfff4c0, { rough: 0.7 }), brown = std(0x4a3014);
  g.add(rbox(0.5, 0.35, 0.5, yel, 0.14));
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.rotation.y = (i / 4) * Math.PI * 2 + 0.4; g.add(f); f.add(at(rbox(0.32, 0.08, 0.9, yel, 0.03), 0, 0, 0.55, -0.12)); f.add(at(rbox(0.24, 0.02, 0.8, inner, 0.01), 0, 0.05, 0.55, -0.12)); }
  g.add(at(rbox(0.14, 0.3, 0.14, brown, 0.05), 0, 0.3, 0)); g.scale.setScalar(scale); return g;
}

// ---------------------------------------------------------------- one fire projectile: grows in the hand, then flies
export function createFireball(scene, { count = 150, seed = 9 } = {}) {
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 2), new THREE.MeshBasicMaterial({ color: 0xffc050 })); core.material.color.multiplyScalar(1.4);
  const halo = glowSprite(0xff6a18, 1), light = new THREE.PointLight(0xff7a2a, 0, 16, 1.4); scene.add(core, halo, light);
  const P = createParticles(scene, count), r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r(), r()]), c = new THREE.Color();
  // pos: current centre, dir: flight direction (or null while charging), size
  function set(on, t, pos, dir, size = 1) {
    core.visible = halo.visible = on; light.intensity = on ? 18 * size : 0;
    if (!on) { for (let i = 0; i < count; i++) P.hide(i); P.commit(); return; }
    core.position.copy(pos); core.scale.setScalar(size * (1 + Math.sin(t * 40) * 0.07)); core.rotation.set(t * 5, t * 7, 0); halo.position.copy(pos); halo.scale.setScalar(size * 4); light.position.copy(pos);
    for (let i = 0; i < count; i++) {
      const [a, b, d, e] = ph[i], age = (t * 2.6 + a) % 1, ang = b * 6.28, rr = size * (0.25 + d * 0.45);
      c.set(age < 0.25 ? 0xfff0a0 : age < 0.6 ? 0xffa020 : 0xff3a10);
      const bx = dir ? -dir.x * age * 3.6 * size : 0, by = dir ? -dir.y * age * 3.6 * size : age * 1.5 * size, bz = dir ? -dir.z * age * 3.6 * size : 0;
      P.set(i, pos.x + Math.cos(ang) * rr + bx, pos.y + Math.sin(ang) * rr + by + (dir ? age * 0.4 : 0), pos.z + Math.sin(ang * 2 + e) * rr + bz, size * (1.1 * (1 - age) + 0.15), (1 - age) * 0.85, c);
    }
    P.commit();
  }
  set(false, 0, new THREE.Vector3(), null);
  return { set };
}

// ---------------------------------------------------------------- big explosion: fire shell, ring, flying embers, smoke
export function createBlast(scene, { seed = 21, count = 260 } = {}) {
  const shellMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shells = [1, 0.8].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), shellMat.clone()); scene.add(m); return m; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72), shellMat.clone()); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const flash = glowSprite(0xfff0c0, 1); scene.add(flash); const light = new THREE.PointLight(0xffa040, 0, 45, 1.2); scene.add(light);
  const E = createParticles(scene, count), M = createParticles(scene, 110, { soft: true }), r = rng(seed), c = new THREE.Color();
  const d = Array.from({ length: count }, () => { const a = r() * 6.28, u = r(), s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s, 0.4 + r() * 0.8, r()]; });
  function update(t, t0, pos, R = 6) {
    const a = t0 == null ? -1 : t - t0, on = a >= 0 && a < 2.6;
    for (const o of [...shells, ring, flash]) o.visible = on && a < 0.9;
    if (!on) { light.intensity = 0; for (let i = 0; i < count; i++) E.hide(i); for (let i = 0; i < 110; i++) M.hide(i); E.commit(); M.commit(); return; }
    const g = ease.out(clamp01(a / 0.55)), f = clamp01(1 - a / 0.7);
    shells.forEach((m, i) => { m.position.copy(pos); m.scale.setScalar(Math.max(0.01, R * g * (i ? 0.72 : 1))); m.material.color.set(i ? 0xffe08a : 0xff6a1a); m.material.opacity = f * f * (i ? 0.55 : 0.4); });
    ring.position.set(pos.x, 0.42, pos.z); ring.scale.setScalar(Math.max(0.01, R * 1.7 * ease.out(clamp01(a / 0.8)))); ring.material.opacity = f * 0.8;
    flash.position.copy(pos); flash.scale.setScalar(R * (1.2 + g * 2)); flash.material.opacity = Math.pow(clamp01(1 - a / 0.3), 2); light.position.copy(pos); light.intensity = f * 40 * R;
    for (let i = 0; i < count; i++) { const [x, y, z, s, q] = d[i], life = 0.7 + q * 1.1; if (a > life) { E.hide(i); continue; } const u = ease.out(clamp01(a / life)) * R * 1.5 * s; c.set(q < 0.3 ? 0xfff0a0 : q < 0.7 ? 0xffa020 : 0xff4010); E.set(i, pos.x + x * u, Math.max(0.35, pos.y + y * u - a * a * 3), pos.z + z * u, 0.13 * R * (1 - a / life) + 0.08, 1 - a / life, c); }
    E.commit();
    for (let i = 0; i < 110; i++) { const [x, y, z, s, q] = d[i], aa = a - 0.08; if (aa < 0) { M.hide(i); continue; } const u = ease.out(clamp01(aa / 1.8)) * R * 0.95 * s; c.setScalar(0.2 + q * 0.18); M.set(i, pos.x + x * u, Math.max(0.5, pos.y + y * u * 0.8 + aa * 1.1), pos.z + z * u, R * (0.22 + aa * 0.12), 0.42 * clamp01(1 - a / 2.5) * clamp01(aa * 6), c); }
    M.commit();
  }
  update(0, null, new THREE.Vector3());
  return { update };
}
export { lerp };
