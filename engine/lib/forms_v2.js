// Forms for Spin Battle v2 (first used in EP3): races, weapons, pets and the second form. Same idea as lib/forms.js:
// parts are only ADDED to a fighter (face, hair and outfit stay as they are) and everything is a pure function of time.
//   slimeKit, demonKit, awakenKit  : body forms           earthOrbit : rocks around the hands
//   bowKit, batKit (+ armIK)       : weapons held exactly  catKit, frogKit : pets that live in the world
// No kit owns a point light: use one small light pool per scene (lib/battle_fx.js), lights are what makes frames slow.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { handOf, createParticles, glowSprite } from './forms.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
export function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
export function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
export function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }
const m4 = new THREE.Matrix4();
export function lookQuat(dir, up = UP, out = new THREE.Quaternion()) { m4.lookAt(dir, V(), up); return out.setFromRotationMatrix(m4); }   // local +z -> dir

// low-poly rock: every corner is nudged, faces stay flat
export function rockGeo(seed = 1, detail = 0, squash = 0.25) {
  const g = new THREE.DodecahedronGeometry(1, detail), p = g.attributes.position, seen = {}, r = rng(seed * 97 + 3);
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const s = seen[k] || (seen[k] = [1 - r() * squash, 1 - r() * squash, 1 - r() * squash]); p.setXYZ(i, p.getX(i) * s[0], p.getY(i) * s[1], p.getZ(i) * s[2]); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- arms that really hold things
// Two-bone IK: put the palm of `side` on `target` (world), elbow toward `pole` (world direction). Call after setPose. k = blend.
const L1 = 0.95, L2 = 1.12;
export function armIK(fighter, side, target, pole, k = 1) {
  if (k <= 0.001) return;
  const sh = fighter.joints['shoulder' + side], el = fighter.joints['elbow' + side], P = sh.parent;
  P.updateWorldMatrix(true, false);
  const tgt = P.worldToLocal(target.clone()).sub(sh.position), inv = P.getWorldQuaternion(new THREE.Quaternion()).invert();
  const pl = pole.clone().applyQuaternion(inv), d = Math.min(L1 + L2 - 0.02, Math.max(0.5, tgt.length())), dir = tgt.normalize();
  const cosA = clamp01((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), sinA = Math.sqrt(1 - cosA * cosA);
  const out = pl.addScaledVector(dir, -pl.dot(dir)); if (out.lengthSq() < 1e-6) out.set(0, 0, -1); out.normalize();
  const upper = dir.clone().multiplyScalar(cosA).addScaledVector(out, sinA), fore = dir.clone().multiplyScalar(d).addScaledVector(upper, -L1).normalize();
  const Y = upper.clone().negate(), Z = fore.clone().addScaledVector(upper, -fore.dot(upper)); if (Z.lengthSq() < 1e-8) Z.copy(out).negate(); Z.normalize();
  const X = Y.clone().cross(Z).normalize();
  const qS = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const qE = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.acos(Math.max(-1, Math.min(1, upper.dot(fore)))));
  sh.quaternion.slerp(qS, k); el.quaternion.slerp(qE, k); sh.updateMatrixWorld(true);
}
export const palm = (fighter, side) => handOf(fighter, side).localToWorld(V(0, -0.22, 0));
// fighter space (x = its left, z = its front, feet at 0) -> world
export const fromFighter = (f, x, y, z) => { f.root.updateWorldMatrix(true, false); return f.root.localToWorld(V(x, y, z)); };
export const dirFrom = (f, x, y, z) => V(x, y, z).applyQuaternion(f.root.getWorldQuaternion(new THREE.Quaternion())).normalize();

// ---------------------------------------------------------------- race: SLIME (clear green jelly over the body)
export function jellyMat(color, { opacity = 0.2, rim = 0.7, glow = 0.24 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.1, transparent: true, opacity, depthWrite: false, emissive: color, emissiveIntensity: glow });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = { value: rim };
    s.fragmentShader = 'uniform float uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 1.8);
      diffuseColor.a = clamp(diffuseColor.a + fr * uRim, 0.0, 0.95); outgoingLight += diffuse * fr * 1.1;
      #include <opaque_fragment>`);
  };
  return m;
}
export function slimeKit(scene, fighter, { color = 0x22e06a, light = 0xb8ffc8, seed = 5 } = {}) {
  const J = fighter.joints, r = rng(seed), jelly = jellyMat(color), bub = new THREE.MeshBasicMaterial({ color: light, transparent: true, opacity: 0.38, depthWrite: false });
  const parts = [];
  const add = (parent, o, delay = 0, bulky = 1) => { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 3; parent.add(o); parts.push({ o, delay, bulky, ph: r() * 6.28, p: o.position.clone() }); return o; };
  const cap = (rad, len) => new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 5, 10), jelly);
  add(J.torso, at(rbox(2.55, 2.5, 1.6, jelly, 0.5), 0, 0.98, 0));
  for (const s of ['L', 'R']) {
    add(J['shoulder' + s], at(rbox(1.36, 1.45, 1.38, jelly, 0.42), 0, -0.45, 0), 0.05, 1.25); add(J['elbow' + s], at(rbox(1.26, 1.5, 1.28, jelly, 0.42), 0, -0.55, 0), 0.12, 1.35);
    add(J['hip' + s], at(rbox(1.24, 1.4, 1.3, jelly, 0.36), 0, -0.55, 0), 0.08, 1.1); add(J['knee' + s], at(rbox(1.24, 1.35, 1.26, jelly, 0.36), 0, -0.52, 0), 0.14, 1.15); add(J['foot' + s], at(rbox(1.3, 0.72, 1.75, jelly, 0.3), 0, -0.16, 0.12), 0.18, 1.1);
    for (let i = 0; i < 2; i++) add(J['elbow' + s], at(cap(0.13 + r() * 0.05, 0.3 + r() * 0.3), (r() - 0.5) * 0.7, -1.15, (r() - 0.5) * 0.7), 0.3);
  }
  for (let i = 0; i < 6; i++) add(J.torso, at(cap(0.13 + r() * 0.06, 0.25 + r() * 0.35), -1 + i * 0.4, -0.25, i % 2 ? 0.62 : -0.62), 0.3);
  // head: jelly over the hood, drips on the forehead (the face stays clear), and a slime tip on top
  add(J.head, at(rbox(2.18, 0.72, 2.2, jelly, 0.32), 0, 1.72, -0.05), 0.1); add(J.head, at(rbox(2.16, 1.6, 0.5, jelly, 0.22), 0, 0.85, -0.95), 0.12);
  for (const s of [-1, 1]) add(J.head, at(rbox(0.42, 1.5, 1.9, jelly, 0.2), s * 1.0, 0.9, -0.1), 0.12);
  [[-0.78, 0.5], [-0.3, 0.28], [0.22, 0.42], [0.72, 0.62]].forEach(([x, l]) => add(J.head, at(cap(0.13, l), x, 1.45 - l * 0.35, 1.02), 0.25));
  const tip = new THREE.Group(); tip.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), jelly), 0, 0, 0)); tip.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 14), jelly), 0.06, 0.55, 0, 0, 0, -0.22)); tip.position.set(0, 2.2, -0.05); tip.children[0].scale.y = 0.75; tip.children.forEach((c) => { c.renderOrder = 3; });
  add(J.head, tip, 0.2);
  // bubbles rising inside the chest
  const bubbles = Array.from({ length: 10 }, () => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + r() * 0.05, 10, 8), bub); b.renderOrder = 4; J.torso.add(b); return { b, x: (r() - 0.5) * 2.1, z: (r() < 0.5 ? -1 : 1) * 0.68, ph: r(), sp: 0.3 + r() * 0.4 }; });
  // puddle and falling drops
  const shape = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, q = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7); shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const puddle = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color, roughness: 0.08, transparent: true, opacity: 0.6, depthWrite: false, emissive: color, emissiveIntensity: 0.25 })); puddle.rotation.x = -Math.PI / 2; puddle.renderOrder = 2; scene.add(puddle);
  const dropMat = new THREE.MeshStandardMaterial({ color, roughness: 0.1, emissive: color, emissiveIntensity: 0.35 });
  const drops = Array.from({ length: 12 }, (_, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), dropMat); scene.add(d); return { d, j: ['elbowL', 'elbowR', 'hips'][i % 3], x: (r() - 0.5) * 1.2, z: (r() - 0.5) * 1.1, ph: r(), T: 0.9 + r() * 0.8 }; });
  const w = V();
  // bulk > 1 = the big second form; drip/puddle 0..1.4; groundY = floor height under the fighter
  function set(k, t, { bulk = 1, drip = 1, puddle: pud = 1, groundY = 0 } = {}) {
    const S = fighter.root.scale.x;
    for (const { o, delay, bulky, ph } of parts) { const kk = popK(clamp01((k - delay) / (1 - delay))), b = lerp(1, bulky, clamp01(bulk - 1)) * (1 + (bulk - 1) * 0.12), w1 = Math.sin(t * 6.5 + ph) * 0.03; o.visible = kk > 0.002; o.scale.set(Math.max(1e-4, kk * b * (1 + w1)), Math.max(1e-4, kk * (1 + (b - 1) * 0.5) * (1 - w1)), Math.max(1e-4, kk * b * (1 + w1))); }
    tip.rotation.z = Math.sin(t * 5) * 0.12; tip.rotation.x = Math.cos(t * 4.2) * 0.1;
    for (const { b, x, z, ph, sp } of bubbles) { const a = (t * sp + ph) % 1; b.visible = k > 0.6; b.position.set(x + Math.sin(t * 3 + ph * 9) * 0.05, -0.1 + a * 2.1, z); b.scale.setScalar(Math.sin(Math.PI * a)); }
    const root = fighter.root.position; puddle.visible = k * pud > 0.01;
    puddle.position.set(root.x, groundY + 0.035, root.z + 0.2); puddle.scale.setScalar(Math.max(1e-4, k * pud * 1.75 * S * (1 + Math.sin(t * 3) * 0.03))); puddle.rotation.z = 0.3;
    for (const { d, j, x, z, ph, T } of drops) {
      const a = ((t / T + ph) % 1) * T; J[j].getWorldPosition(w); const y0 = w.y - 1.0 * S, y = y0 - 5.5 * a * a, land = y <= groundY + 0.06;
      d.visible = k * drip > 0.5 && a > 0.05; d.position.set(w.x + x * S, Math.max(groundY + 0.05, y), w.z + z * S); d.scale.set(land ? 1.9 : 1, land ? 0.35 : 1.25, land ? 1.9 : 1).multiplyScalar(S * Math.min(1, a * 5) * (land ? Math.max(0.01, 1 - (a - Math.sqrt(Math.max(0, y0 - groundY) / 5.5)) * 2.5) : 1));
    }
  }
  set(0, 0); return { set, jelly };
}
// squash & stretch for a hit: list of [t0, strength]; returns root scale factors [xz, y]
export function squash(t, hits) { let v = 0; for (const [t0, amp] of hits) { const a = t - t0; if (a > 0 && a < 1.4) v += amp * Math.exp(-3.6 * a) * Math.cos(a * 15); } v = Math.max(-0.45, Math.min(0.55, v)); return [1 + v * 0.62, 1 - v]; }

// ---------------------------------------------------------------- power: EARTH (rocks circling the hands)
export function earthOrbit(scene, fighter, { count = 14, seed = 5, color = 0x9a8262 } = {}) {
  const r = rng(seed), inst = new THREE.InstancedMesh(rockGeo(seed), std(color, { rough: 0.95, flat: true }), count); inst.castShadow = true; inst.frustumCulled = false; scene.add(inst);
  const P = Array.from({ length: count }, () => [r(), r(), r(), r()]), h = [V(), V()], o = new THREE.Object3D();
  return { update(t, k, { spread = 1 } = {}) {
    inst.visible = k > 0.002; if (!inst.visible) return; const S = fighter.root.scale.x; h[0] = palm(fighter, 'L'); h[1] = palm(fighter, 'R');
    P.forEach(([a, b, c, d], i) => { const q = t * (2 + b * 1.4) * (c < 0.5 ? 1 : -1) + a * 6.28, R = (0.85 + b * 0.35) * S * spread; o.position.copy(h[i % 2]).add(V(Math.cos(q) * R, Math.sin(q * 0.8 + d * 6) * 0.45 * S, Math.sin(q) * R)); o.rotation.set(t * 2 + a * 6, t * 1.5 + b * 6, 0); o.scale.setScalar((0.13 + d * 0.15) * S * popK(k)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
    inst.instanceMatrix.needsUpdate = true;
  } };
}

// ---------------------------------------------------------------- race: DEMON (horns, tail, burning eyes, dark smoke)
export function demonKit(scene, fighter, { horn = 0x3a0d16, tipC = 0xff4a2a, skin = 0x5a1020, seed = 9 } = {}) {
  const J = fighter.joints, mH = std(horn, { rough: 0.35, emissive: 0x3a0408, ei: 0.5 }), mT = std(tipC, { emissive: tipC, ei: 1.3 }), mS = std(skin, { rough: 0.5, emissive: 0x2a0206, ei: 0.5 });
  const horns = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.6, 1.42, 0.3); g.rotation.set(0.1, 0, -s * 1.12); J.head.add(g); let par = g;
    [[0.5, 0.27], [0.46, 0.22], [0.42, 0.17], [0.4, 0.12]].forEach(([L, rad], i, arr) => { const seg = new THREE.Group(); seg.position.y = i ? arr[i - 1][0] : 0; seg.rotation.z = i ? s * 0.42 : 0; seg.rotation.x = i ? -0.08 : 0; par.add(seg); const last = i === 3, m = new THREE.Mesh(last ? new THREE.ConeGeometry(rad, L * 1.7, 8) : new THREE.CylinderGeometry(arr[i + 1][1], rad, L * 1.06, 8), last ? mT : mH); m.position.y = last ? L * 0.8 : L / 2; m.castShadow = true; seg.add(m); par = seg; }); return g;
  });
  const tail = new THREE.Group(); tail.position.set(0, 0.0, -0.5); J.hips.add(tail); const segs = []; let par = tail;
  for (let i = 0; i < 8; i++) { const w = 0.3 - i * 0.022, s = new THREE.Group(); s.position.z = i ? -0.42 : 0; par.add(s); s.add(at(rbox(w, w, 0.5, mS, w * 0.4), 0, 0, -0.2)); segs.push(s); par = s; }
  const spade = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.7, 4), mT); spade.scale.z = 0.35; spade.rotation.x = -Math.PI / 2; spade.position.z = -0.6; par.add(spade);
  // burning red eyes: additive glow in front of the painted eyes
  const eyes = [-1, 1].map((s) => { const e = glowSprite(0xff2a10, 0.62); e.position.set(s * 0.315, 0.66, 0.86); J.head.add(e); const c = glowSprite(0xffb080, 0.2); c.position.set(s * 0.315, 0.66, 0.9); J.head.add(c); return [e, c]; });
  const N = 90, smoke = createParticles(scene, N, { soft: true }), emb = createParticles(scene, 40), r = rng(seed), ph = Array.from({ length: N }, () => [r(), r(), r(), r()]), col = new THREE.Color();
  // rage 0..1 = stronger eyes and smoke; smokeK lets a shot thin the smoke out
  function set(k, t, { rage = 0, smokeK = 1 } = {}) {
    horns.forEach((g) => showScaled(g, k, 1.18)); showScaled(tail, k);
    segs.forEach((s, i) => { s.rotation.x = i === 0 ? 0.35 : 0.13 - i * 0.055 + Math.sin(t * 2.1 + i * 0.6) * 0.05; s.rotation.y = Math.sin(t * 2.3 - i * 0.55) * 0.24; });
    for (const [e, c] of eyes) { const f = clamp01(k) * (0.75 + 0.25 * Math.sin(t * 13)) * (1 + rage * 0.8); e.material.opacity = Math.min(1, f * 0.9); c.material.opacity = Math.min(1, f); e.scale.setScalar(0.62 + rage * 0.45); e.visible = c.visible = k > 0.01; }
    const b = fighter.root.position, S = fighter.root.scale.x;
    ph.forEach(([a, bb, c, d], i) => { const age = (t * (0.35 + bb * 0.3) + a) % 1, q = c * 6.28 + t * 1.3, R = (1.25 + d * 0.9 + age * 0.6) * S; col.setRGB(0.1 + rage * 0.1, 0.03, 0.09); if (k * smokeK > 0.01) smoke.set(i, b.x + Math.cos(q) * R, b.y + 0.2 + age * 2.0, b.z + Math.sin(q) * R, (0.7 + age * 1.3) * S, 0.42 * k * smokeK * Math.sin(Math.PI * age), col); else smoke.hide(i);
      if (i < 40) { if (k * smokeK > 0.01) { col.set(0xff4a18); emb.set(i, b.x + Math.cos(q * 1.7) * R, b.y + 0.2 + age * 3.4, b.z + Math.sin(q * 1.7) * R, 0.16 * (1 - age) + 0.03, k * smokeK * (1 - age), col); } else emb.hide(i); } });
    smoke.commit(); emb.commit();
  }
  set(0, 0); return { set };
}

// ---------------------------------------------------------------- ultimate: SECOND FORM (glowing rock armour + crown)
export function awakenKit(fighter, { rock = 0x5a5f58, glow = 0xffd040, seed = 21 } = {}) {
  const J = fighter.joints, mR = std(rock, { rough: 0.9, flat: true }), mR2 = std(0x74776a, { rough: 0.9, flat: true }), mG = std(0x6a4800, { emissive: glow, ei: 1.1 }), parts = []; let n = seed;
  const chunk = (parent, x, y, z, sx, sy, sz, rz = 0, delay = 0, m = mR, rx = 0) => { const g = new THREE.Group(), k = new THREE.Mesh(rockGeo(n++, 0, 0.3), m); k.scale.set(sx, sy, sz); k.castShadow = k.receiveShadow = true; g.add(k); at(g, x, y, z, rx, 0, rz); g.position.multiplyScalar(1.12); parent.add(g); parts.push({ o: g, delay, base: 1.32 }); return g; };
  const seam = (parent, w, h, d, x, y, z, rz = 0, delay = 0.2) => { const s = rbox(w, h, d, mG, 0.04); s.castShadow = false; at(s, x, y, z, 0, 0, rz); const g = new THREE.Group(); g.add(s); parent.add(g); parts.push({ o: g, delay, base: 1.3 }); };
  for (const s of [-1, 1]) {
    const sh = J[s > 0 ? 'shoulderL' : 'shoulderR'], el = J[s > 0 ? 'elbowL' : 'elbowR'], kn = J[s > 0 ? 'kneeL' : 'kneeR'];
    chunk(sh, s * 0.18, 0.28, 0, 0.98, 0.62, 0.98, s * -0.25, 0.02); chunk(sh, s * 0.55, 0.85, 0, 0.36, 0.75, 0.36, s * -0.5, 0.1, mR2); chunk(sh, s * 0.1, 0.95, -0.25, 0.28, 0.55, 0.28, s * -0.15, 0.14, mR2); seam(sh, 1.3, 0.07, 1.3, 0, -0.18, 0);
    chunk(el, s * 0.12, -0.42, 0, 0.88, 0.62, 0.88, 0, 0.12); chunk(el, s * 0.72, -0.35, 0, 0.3, 0.55, 0.42, s * -0.4, 0.18, mR2); seam(el, 1.2, 0.07, 1.2, 0, -0.82, 0, 0, 0.26);
    chunk(kn, 0, 0.02, 0.62, 0.55, 0.5, 0.32, 0, 0.2); seam(kn, 1.14, 0.06, 1.16, 0, -0.55, 0, 0, 0.3);
  }
  chunk(J.torso, -0.55, 1.62, 0.78, 0.62, 0.5, 0.3, 0.2, 0.05); chunk(J.torso, 0.55, 1.62, 0.78, 0.62, 0.5, 0.3, -0.2, 0.05); chunk(J.torso, 0, 0.35, 0.8, 0.8, 0.32, 0.28, 0, 0.12, mR2);
  for (let i = 0; i < 4; i++) chunk(J.torso, (i - 1.5) * 0.55, 1.5 + (i % 2) * 0.3, -0.95, 0.24, 0.72, 0.24, (i - 1.5) * -0.25, 0.1 + i * 0.03, mR2, -0.7);
  // star core on the chest and a crown of stones floating over the hood
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? 0.17 : 0.4; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), mG), sg = new THREE.Group(); sg.add(star); at(sg, 0, 1.05, 1.16); J.torso.add(sg); parts.push({ o: sg, delay: 0.3 });
  const crown = new THREE.Group(); crown.position.set(0, 2.75, -0.05); J.head.add(crown); parts.push({ o: crown, delay: 0.25 });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, k = new THREE.Mesh(rockGeo(60 + i, 0, 0.25), i % 2 ? mR2 : mR); k.scale.set(0.2, i % 2 ? 0.36 : 0.52, 0.2); k.position.set(Math.sin(a) * 1.05, 0.25, Math.cos(a) * 1.05); k.rotation.x = Math.cos(a) * 0.25; k.rotation.z = -Math.sin(a) * 0.25; crown.add(k); }
  crown.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 40), mG), 0, 0, 0, Math.PI / 2));
  const halo = glowSprite(glow, 1); halo.position.set(0, 1.05, 1.4); J.torso.add(halo);
  function set(k, t, { power = 1 } = {}) {
    for (const { o, delay, base = 1 } of parts) showScaled(o, clamp01((k - delay) / (1 - delay)), base);
    crown.rotation.y = t * 0.7; crown.position.y = 2.75 + Math.sin(t * 2.4) * 0.08; sg.rotation.z = Math.sin(t * 1.5) * 0.12;
    mG.emissiveIntensity = (0.95 + Math.sin(t * 6) * 0.25) * power; halo.scale.setScalar(1.7 + Math.sin(t * 6) * 0.2); halo.material.opacity = 0.4 * clamp01(k) * power; halo.visible = k > 0.01;
  }
  set(0, 0); return { set };
}

// ---------------------------------------------------------------- weapon: BOW (left hand holds it, right hand really draws the string)
function arrowMesh(accent) {
  const g = new THREE.Group(), wood = std(0xe8d8b0, { rough: 0.6 }), steel = std(0xdfe6ee, { metal: 0.6, rough: 0.25, emissive: accent, ei: 0.35 }), fl = std(accent, { emissive: accent, ei: 0.7, side: THREE.DoubleSide });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8), wood), 0, 0, 1.1, Math.PI / 2)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), steel), 0, 0, 2.38, Math.PI / 2));
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), fl); f.position.set(0, 0.12, 0.25); f.rotation.y = Math.PI / 2; const h = new THREE.Group(); h.rotation.z = (i / 3) * Math.PI * 2; h.add(f); g.add(h); }
  return g;
}
export function bowKit(scene, fighter, { accent = 0x39ff88 } = {}) {
  const g = new THREE.Group(); scene.add(g); const wood = std(0x6a4022, { rough: 0.55 }), glow = std(accent, { emissive: accent, ei: 0.9 });
  const pts = [[-1.8, -0.72], [-1.6, -0.36], [-1.0, 0.0], [-0.35, 0.14], [0, 0.1], [0.35, 0.14], [1.0, 0.0], [1.6, -0.36], [1.8, -0.72]].map(([y, z]) => V(0, y, z));
  const limb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.1, 8), wood); limb.castShadow = true; g.add(limb);
  g.add(at(rbox(0.26, 0.62, 0.3, glow, 0.08), 0, 0, 0.1)); for (const s of [-1, 1]) { g.add(at(rbox(0.24, 0.12, 0.24, glow, 0.04), 0, s * 0.95, 0.02)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow), 0, s * 1.82, -0.74)); }
  const strM = new THREE.MeshBasicMaterial({ color: 0xf4fff4 }), strs = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 5), strM); g.add(s); return s; });
  const arrow = arrowMesh(accent); g.add(arrow); const nockW = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), a = V(), b = V();
  // aim 0 = carried at the side, 1 = aimed along dir (world). pull 0..1 = string drawn. k = appear. Call after setPose; it moves both arms.
  function update({ k = 1, aim = 0, pull = 0, dir = null, arrow: showArrow = true } = {}) {
    g.visible = k > 0.002; if (!g.visible) return; const S = fighter.root.scale.x, fwd = dirFrom(fighter, 0, 0, 1), d = (dir || fwd).clone().normalize();
    if (aim > 0.001) armIK(fighter, 'L', fromFighter(fighter, -0.5, 4.55, 2.25), dirFrom(fighter, 0.8, -0.6, 0), aim);
    g.position.copy(palm(fighter, 'L')); g.scale.setScalar(Math.max(1e-4, S * popK(k)));
    lookQuat(dirFrom(fighter, 0.12, -0.55, 0.85), dirFrom(fighter, 0.25, 0.85, 0.55), q0); lookQuat(d, UP, q1); g.quaternion.copy(q0).slerp(q1, aim); g.updateMatrixWorld(true);
    const nz = -0.72 - pull * 1.15; g.localToWorld(nockW.set(0, 0, nz));
    if (aim > 0.001) armIK(fighter, 'R', nockW, dirFrom(fighter, -0.9, 0.25, -0.5), aim);
    strs.forEach((s, i) => { a.set(0, i ? 1.8 : -1.8, -0.72); b.set(0, 0, nz); s.position.copy(a).add(b).multiplyScalar(0.5); s.scale.y = a.distanceTo(b); s.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); });
    arrow.visible = showArrow && aim > 0.5; arrow.position.set(0, 0, nz); return nockW;
  }
  return { update, group: g, tipAt: () => g.localToWorld(V(0, 0, 1.0)) };
}
// an arrow in flight with a light trail. set(p 0..1, from, to, arc height, size)
export function createArrow(scene, { accent = 0x39ff88 } = {}) {
  const g = new THREE.Group(); g.add(at(arrowMesh(accent), 0, 0, -1.2)); scene.add(g); g.visible = false;
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 5, 8, 1, true), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); at(trail, 0, 0, -3.4, -Math.PI / 2); g.add(trail);
  const pos = (p, a, b, h) => a.clone().lerp(b, p).add(V(0, Math.sin(Math.PI * p) * h, 0));
  return { set(p, from, to, h = 0.6, size = 1) { g.visible = p > 0 && p < 1; if (!g.visible) return; g.position.copy(pos(p, from, to, h)); g.quaternion.copy(lookQuat(pos(Math.min(1, p + 0.02), from, to, h).sub(pos(p - 0.02, from, to, h)).normalize())); g.scale.setScalar(size); trail.scale.y = Math.min(1, p * 4); trail.material.opacity = 0.6; }, group: g };
}

// ---------------------------------------------------------------- weapon: BASEBALL BAT (both hands on the grip when swinging)
export function batKit(scene, fighter, { wood = 0xd39a55, tape = 0xc8262a } = {}) {
  const g = new THREE.Group(); scene.add(g); const mW = std(wood, { rough: 0.42 }), mT = std(tape, { rough: 0.7 }), mD = std(0x7a4a22, { rough: 0.5 });
  const prof = [[0, 0], [0.19, 0], [0.19, 0.1], [0.115, 0.16], [0.11, 0.9], [0.15, 1.3], [0.25, 2.0], [0.3, 2.6], [0.29, 3.0], [0.2, 3.16], [0, 3.2]].map(([x, y]) => new THREE.Vector2(x, y));
  const bat = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), mW); bat.castShadow = true; const inner = new THREE.Group(); inner.add(bat); inner.position.y = -0.55; g.add(inner);
  inner.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 12), mT), 0, 0.55, 0)); inner.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.245, 0.1, 18), mD), 0, 2.02, 0)); inner.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.306, 0.304, 0.07, 18), mD), 0, 2.72, 0));
  const up = V(), KEYS = [ // swing path in fighter space: hand, bat direction, torso turn
    { h: [-1.45, 5.0, -0.35], d: [-0.35, 0.8, -0.5], y: -0.85 }, { h: [-1.25, 4.2, 1.0], d: [-0.85, 0.1, 0.35], y: -0.3 }, { h: [0.1, 3.85, 1.85], d: [0.25, -0.02, 1], y: 0.35 }, { h: [1.3, 4.1, 1.35], d: [0.95, 0.15, 0.1], y: 0.85 }, { h: [1.7, 4.9, 0.3], d: [0.45, 0.65, -0.6], y: 1.15 }];
  const mix = (n, u) => { const x = clamp01(u) * (KEYS.length - 1), i = Math.min(KEYS.length - 2, Math.floor(x)), k = x - i; return KEYS[i][n].map((v, j) => lerp(v, KEYS[i + 1][n][j], k)); };
  const turn = (u) => { const x = clamp01(u) * (KEYS.length - 1), i = Math.min(KEYS.length - 2, Math.floor(x)); return lerp(KEYS[i].y, KEYS[i + 1].y, x - i); };
  // rest: bat over the right shoulder. swing u: 0 = wind-up, 0.5 = contact, 1 = follow-through; swingK blends from rest to the swing.
  // tilt > 0 aims the swing low. Call after setPose (torsoTurn(u) belongs in the pose).
  function update({ k = 1, u = 0, swingK = 0, tilt = 0, hang = 0 } = {}) {
    g.visible = k > 0.002; if (!g.visible) return; const S = fighter.root.scale.x;
    if (swingK > 0.001) { const [x, y, z] = mix('h', u); armIK(fighter, 'R', fromFighter(fighter, x, y - tilt, z), dirFrom(fighter, -0.7, -0.6, -0.2), swingK); }
    else if (hang < 0.999) armIK(fighter, 'R', fromFighter(fighter, -1.25, 4.35, 0.75), dirFrom(fighter, -0.6, -0.8, 0.1), 1 - hang);
    const rest = dirFrom(fighter, -0.32, 0.62, -0.72).lerp(dirFrom(fighter, -0.25, -0.75, 0.6), hang).normalize(), [dx, dy, dz] = mix('d', u);
    up.copy(rest).lerp(dirFrom(fighter, dx, dy - tilt * 0.35, dz), swingK).normalize(); g.position.copy(palm(fighter, 'R')); g.quaternion.setFromUnitVectors(UP, up); g.scale.setScalar(Math.max(1e-4, S * popK(k))); g.updateMatrixWorld(true);
    if (swingK > 0.001) armIK(fighter, 'L', g.localToWorld(V(0, -0.42, 0)), dirFrom(fighter, 0.7, -0.6, 0.1), swingK);
  }
  return { update, group: g, torsoTurn: turn, tip: () => g.localToWorld(V(0, 2.4, 0)) };
}

// ---------------------------------------------------------------- pet: CAT
export function catKit(scene, { fur = 0xf39a3a, stripe = 0xc8661a, belly = 0xfff0dc, collar = 0x39ff88 } = {}) {
  const g = new THREE.Group(); scene.add(g); const mF = std(fur, { rough: 0.85 }), mS = std(stripe, { rough: 0.85 }), mB = std(belly, { rough: 0.85 }), mK = std(0x1a1210, { rough: 0.3 }), mP = std(0xff8aa0, { rough: 0.6 }), mE = std(0x9be85a, { emissive: 0x5ab82a, ei: 0.7, rough: 0.2 }), mC = std(collar, { emissive: collar, ei: 0.8 }), mGold = std(0xffc94a, { metal: 0.6, rough: 0.3 }), mM = std(0x7a1a22, { rough: 0.5 }), mW = std(0xffffff, { rough: 0.4 });
  const body = new THREE.Group(); body.position.y = 0.92; g.add(body);
  body.add(rbox(0.86, 0.8, 1.45, mF, 0.3)); body.add(at(rbox(0.7, 0.3, 1.2, mB, 0.14), 0, -0.3, 0.05)); for (let i = 0; i < 3; i++) body.add(at(rbox(0.9, 0.3, 0.15, mS, 0.07), 0, 0.27, -0.42 + i * 0.34));
  const neck = new THREE.Group(); neck.position.set(0, 0.3, 0.62); body.add(neck); neck.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 8, 22), mC), 0, 0.02, 0.12, 0.5)); neck.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), mGold), 0, -0.24, 0.42));
  const head = new THREE.Group(); head.position.set(0, 0.22, 0.2); neck.add(head); head.add(at(rbox(1.16, 0.96, 0.95, mF, 0.32), 0, 0.3, 0.1)); head.add(at(rbox(0.56, 0.32, 0.2, mB, 0.12), 0, 0.12, 0.55)); head.add(at(rbox(0.14, 0.09, 0.08, mP, 0.03), 0, 0.24, 0.66));
  for (let i = -1; i <= 1; i++) head.add(at(rbox(0.09, 0.26, 0.5, mS, 0.04), i * 0.2, 0.74, 0.2));
  const ears = [-1, 1].map((s) => { const e = new THREE.Group(); at(e, s * 0.36, 0.72, 0.05, 0, 0, -s * 0.2); const o = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 4), mF), i = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 4), mP); o.position.y = 0.2; o.rotation.y = Math.PI / 4; o.castShadow = true; i.position.set(0, 0.16, 0.09); i.rotation.y = Math.PI / 4; e.add(o, i); head.add(e); return e; });
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); at(e, s * 0.29, 0.38, 0.575); const w = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), mE), p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mK), h = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); w.scale.set(1, 1.1, 0.35); p.scale.set(0.72, 1.35, 0.4); p.position.z = 0.045; h.position.set(0.045, 0.075, 0.09); e.add(w, p, h); head.add(e); const lid = at(rbox(0.32, 0.06, 0.06, mK, 0.03), s * 0.29, 0.36, 0.6, 0, 0, s * -0.18); head.add(lid); return { e, lid }; });
  const jaw = new THREE.Group(); jaw.position.set(0, 0.06, 0.52); head.add(jaw); const mouth = rbox(0.4, 0.42, 0.14, mM, 0.09); mouth.position.y = -0.12; jaw.add(mouth); const tongue = at(rbox(0.2, 0.08, 0.28, mP, 0.03), 0, -0.24, 0.1); jaw.add(tongue); for (const s of [-1, 1]) jaw.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 5), mW), s * 0.12, 0.02, 0.09, Math.PI));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) head.add(at(rbox(0.52, 0.02, 0.02, mW, 0.01), s * 0.55, 0.16 - i * 0.1, 0.56, 0, s * -0.25, s * (0.12 - i * 0.2)));
  const legs = [[-0.27, 0.52], [0.27, 0.52], [-0.27, -0.52], [0.27, -0.52]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, -0.2, z); body.add(l); l.add(at(rbox(0.28, 0.66, 0.3, mF, 0.12), 0, -0.3, 0)); l.add(at(rbox(0.32, 0.2, 0.4, mB, 0.09), 0, -0.6, 0.05)); const cl = new THREE.Group(); cl.position.set(0, -0.64, 0.24); for (let i = -1; i <= 1; i++) cl.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 5), mW), i * 0.09, 0, 0.08, Math.PI / 2)); l.add(cl); return { l, cl }; });
  const tail = new THREE.Group(); tail.position.set(0, 0.22, -0.68); body.add(tail); const ts = []; let par = tail; for (let i = 0; i < 7; i++) { const s = new THREE.Group(); s.position.y = i ? 0.24 : 0; par.add(s); s.add(at(rbox(0.19, 0.3, 0.19, i > 4 ? mB : i % 2 ? mS : mF, 0.08), 0, 0.12, 0)); ts.push(s); par = s; }
  // pose amounts 0..1: sit, lick, yawn, run, leap (stretched, claws out), claw, held (hangs from the armpits), hiss; look = [pitch, yaw, roll]
  function set(k, t, { sit = 0, lick = 0, yawn = 0, meow = 0, run = 0, leap = 0, claw = 0, held = 0, alert = 0, blink = false, look = [0, 0, 0], scale = 1 } = {}) {
    showScaled(g, k, scale); const rn = Math.sin(t * 17) * run, upK = Math.max(sit, held);
    body.position.y = 0.92 + Math.abs(Math.sin(t * 17)) * 0.12 * run - sit * 0.06 + Math.sin(t * 2.4) * 0.015; body.rotation.x = -0.72 * sit - 1.25 * held + leap * -0.12;
    neck.rotation.x = 0.55 * sit + 1.0 * held - 0.15 * leap;
    head.rotation.set(look[0] + lick * (0.42 + Math.sin(t * 11) * 0.1) - yawn * 0.42, look[1] + lick * -0.35, look[2] + Math.sin(t * 1.3) * 0.04 + lick * 0.15);
    legs.forEach(({ l, cl }, i) => { const fr = i < 2, ph = i === 0 || i === 3 ? 1 : -1; let x = rn * 0.95 * ph; x += fr ? 0.72 * sit - 1.45 * leap + held * (0.2 + Math.sin(t * 5 + i) * 0.12) : -0.62 * sit + 1.25 * leap + held * (0.35 + Math.sin(t * 5 + i * 2) * 0.2); if (i === 1) x -= lick * (1.75 + Math.sin(t * 11) * 0.12); l.rotation.x = x; l.position.y = -0.2 + (!fr ? -0.02 * upK : 0); l.position.z = fr ? 0.52 : -0.52 + sit * 0.3; cl.scale.setScalar(Math.max(1e-4, fr ? claw : 0)); cl.visible = fr && claw > 0.01; });
    ts.forEach((s, i) => { s.rotation.x = (i === 0 ? -0.9 + leap * -0.5 + alert * 0.5 : 0.16 * (1 - leap)) + Math.sin(t * 2.6 - i * 0.5) * 0.09; s.rotation.z = Math.sin(t * 2 - i * 0.55) * 0.13 * (1 - leap); });
    const mo = Math.max(yawn, meow, claw * 0.75, lick * 0.25); jaw.scale.set(0.75 + mo * 0.45, Math.max(0.01, mo), 1); jaw.visible = mo > 0.03; tongue.position.z = 0.1 + lick * 0.12 + yawn * 0.05;
    const shut = blink || yawn > 0.45 || lick > 0.6; eyes.forEach(({ e, lid }) => { e.visible = !shut; lid.visible = shut; e.scale.setScalar(1 + alert * 0.18); }); ears.forEach((e, i) => { e.rotation.x = -leap * 0.6 - yawn * 0.3; e.rotation.z = (i ? 1 : -1) * -0.2 + Math.sin(t * 3 + i) * 0.04; });
  }
  set(0, 0); return { group: g, set, head, body };
}

// ---------------------------------------------------------------- pet: FROG (with Red's headband and a very long tongue)
export function frogKit(scene, { skin = 0x4fb83a, belly = 0xe6f0a0, band = 0xc8262a } = {}) {
  const g = new THREE.Group(); scene.add(g); const mS = std(skin, { rough: 0.35 }), mD = std(0x2f8a2a, { rough: 0.4 }), mB = std(belly, { rough: 0.5 }), mR = std(band, { rough: 0.6 }), mW = std(0xffffff, { rough: 0.2 }), mK = std(0x101010, { rough: 0.2 }), mT = std(0xff5a7a, { rough: 0.35, emissive: 0x80102a, ei: 0.4 });
  const body = new THREE.Group(); body.position.y = 0.45; g.add(body); body.add(rbox(1.05, 0.68, 1.05, mS, 0.3)); body.add(at(rbox(0.85, 0.4, 0.3, mB, 0.15), 0, -0.12, 0.42));
  const head = new THREE.Group(); head.position.set(0, 0.3, 0.25); body.add(head); head.add(at(rbox(1.12, 0.52, 0.8, mS, 0.24), 0, 0.12, 0)); head.add(at(rbox(1.18, 0.13, 0.86, mR, 0.05), 0, 0.3, 0)); head.add(at(rbox(0.8, 0.05, 0.05, mD, 0.02), 0, 0.02, 0.4));
  for (const s of [-1, 1]) { head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mS), s * 0.33, 0.45, 0.1)); head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mW), s * 0.34, 0.48, 0.2)); head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), mK), s * 0.35, 0.49, 0.34)); head.add(at(rbox(0.12, 0.3, 0.04, mR, 0.02), s * 0.12, 0.22, -0.46, 0, 0, s * 0.45)); }
  const sac = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mB); sac.position.set(0, -0.12, 0.42); head.add(sac);
  const hind = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.5, -0.12, -0.25); body.add(l); l.add(at(rbox(0.3, 0.34, 0.75, mD, 0.14), s * 0.08, 0, 0.12)); l.add(at(rbox(0.42, 0.12, 0.5, mS, 0.05), s * 0.12, -0.26, 0.42)); return l; });
  for (const s of [-1, 1]) body.add(at(rbox(0.22, 0.45, 0.24, mS, 0.09), s * 0.42, -0.24, 0.42, -0.15));
  const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1, 8), mT), ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mT); scene.add(tongue, ball); const m0 = V(), e = V();
  // croak 0..1 (throat), hop 0..1 (legs stretched), tongueTo = world point, tongueK 0..1 = how far it is out
  function set(k, t, { croak = 0, hop = 0, tongueTo = null, tongueK = 0, scale = 1 } = {}) {
    showScaled(g, k, scale); sac.scale.setScalar(0.35 + croak * (0.85 + Math.sin(t * 30) * 0.08)); body.position.y = 0.45 + Math.sin(t * 3) * 0.015 + hop * 0.1; body.rotation.x = -hop * 0.45; hind.forEach((l) => { l.rotation.x = hop * 1.5; l.scale.z = 1 + hop * 0.5; }); head.rotation.x = -croak * 0.12;
    const on = tongueTo && tongueK > 0.01 && k > 0.5; tongue.visible = ball.visible = !!on; if (!on) return;
    head.localToWorld(m0.set(0, 0.0, 0.42)); e.copy(m0).lerp(tongueTo, tongueK); ball.position.copy(e); tongue.position.copy(m0).add(e).multiplyScalar(0.5); const d = e.clone().sub(m0); tongue.scale.set(1, Math.max(0.01, d.length()), 1); tongue.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  set(0, 0); return { group: g, set, head };
}
