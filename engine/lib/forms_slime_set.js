// Forms for Spin Battle (slime / shield / cat / bow / meteor / lightning), collected from earlier viewer episodes so new episodes can share them.
// Same contract as lib/forms.js: parts are only ADDED to a fighter (face, hair and outfit stay as they are) and everything is a pure function of time.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { handOf, createParticles, glowSprite } from './forms.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };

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

// SHIELD on the left hand. The disc faces along the forearm, so hold it with the arm pointing forward.
export function shieldKit(fighter, side = 'L') {
  const g = new THREE.Group(); at(g, 0, -0.62, 0.05); handOf(fighter, side).add(g);
  const steel = std(0xb9c0cc, { metal: 0.8, rough: 0.3 }), red = std(0xc8262a, { rough: 0.45 }), gold = std(0xffc94a, { metal: 0.8, rough: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(1.45, 1.35, 0.22, 32), steel));
  g.add(at(mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.1, 32), red), 0, -0.12, 0));
  g.add(at(mesh(new THREE.TorusGeometry(1.42, 0.1, 10, 40), gold), 0, -0.05, 0, Math.PI / 2));
  g.add(at(mesh(new THREE.SphereGeometry(0.34, 18, 12), gold), 0, -0.2, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.add(at(rbox(0.2, 0.08, 0.78, gold, 0.03), Math.sin(a) * 0.72, -0.18, Math.cos(a) * 0.72, 0, a)); }
  showScaled(g, 0); return { set: (k) => showScaled(g, k), group: g };
}

// pet: CAT (free-standing in the scene, faces +z: move and turn .group yourself)
export function catKit(scene, { fur = 0xff9a3c } = {}) {
  const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b);
  const o = std(fur, { rough: 0.85 }), st = std(0xd86a18, { rough: 0.85 }), w = std(0xfff4e4, { rough: 0.85 }), pk = std(0xff8a9a), bk = std(0x14100c, { rough: 0.2 }), ey = std(0x7aff6a, { emissive: 0x2a8a20, ei: 0.6 }), cl = std(0xffffff, { emissive: 0xffffff, ei: 0.6 });
  b.add(at(rbox(0.85, 0.75, 1.5, o, 0.24), 0, 0.95, 0)); for (let i = 0; i < 3; i++) b.add(at(rbox(0.88, 0.3, 0.16, st, 0.06), 0, 1.2, 0.35 - i * 0.4)); b.add(at(rbox(0.6, 0.5, 0.14, w, 0.07), 0, 0.88, 0.72));
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.75); b.add(head); head.add(rbox(1.0, 0.82, 0.8, o, 0.22)); head.add(at(rbox(0.5, 0.3, 0.14, w, 0.08), 0, -0.2, 0.4)); head.add(at(rbox(0.13, 0.09, 0.08, pk, 0.03), 0, -0.08, 0.48));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 4), o); head.add(at(e, s * 0.32, 0.52, 0, 0, Math.PI / 4)); head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 4), pk), s * 0.32, 0.48, 0.1, 0, Math.PI / 4)); head.add(at(rbox(0.23, 0.23, 0.06, ey, 0.08), s * 0.24, 0.08, 0.4)); head.add(at(rbox(0.08, 0.2, 0.05, bk, 0.03), s * 0.24, 0.08, 0.43)); for (const u of [-1, 1]) head.add(at(rbox(0.5, 0.025, 0.025, w, 0.01), s * 0.5, -0.17 + u * 0.05, 0.42, 0, 0, s * u * 0.15)); }
  const legs = [[-0.26, 0.5], [0.26, 0.5], [-0.26, -0.5], [0.26, -0.5]].map(([x, z], i) => { const l = new THREE.Group(); l.position.set(x, 0.7, z); l.add(at(rbox(0.25, 0.7, 0.27, o, 0.09), 0, -0.33, 0)); l.add(at(rbox(0.28, 0.16, 0.34, w, 0.07), 0, -0.63, 0.04)); if (i < 2) for (const u of [-1, 0, 1]) l.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 4), cl), u * 0.08, -0.66, 0.25, Math.PI / 2)); b.add(l); return l; });
  const tail = []; let p = new THREE.Group(); p.position.set(0, 1.15, -0.7); b.add(p); for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.3 : 0; p.add(s); s.add(at(rbox(0.2, 0.36, 0.2, i % 2 ? st : o, 0.08), 0, 0.15, 0)); tail.push(s); p = s; }
  // leap 0..1: stretched, front paws out; scratch: fast paw swipes
  function set(k, t, { leap = 0, scratch = 0 } = {}) {
    showScaled(g, k, 1.15); legs.forEach((l, i) => { const f = i < 2; l.rotation.x = leap * (f ? -1.5 : 1.1) + (f && scratch ? Math.sin(t * 38 + i * Math.PI) * 0.8 : 0); });
    tail.forEach((s, i) => { s.rotation.set((i ? -0.18 : -0.7) - leap * 0.2, 0, Math.sin(t * 2.6 - i * 0.7) * 0.22); }); head.rotation.set(-leap * 0.15, Math.sin(Math.floor(t * 0.9) * 2.1) * 0.35 * (1 - leap), 0);
  }
  set(0, 0); return { set, group: g };
}

export function arrowMesh() {
  const g = new THREE.Group(), wood = std(0xc08a4a), head = std(0xe8eef6, { metal: 0.6, rough: 0.25, emissive: 0x9ab0d0, ei: 0.4 }), fl = std(0xd8262e, { side: THREE.DoubleSide });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8), wood), 0, 0, 0, Math.PI / 2)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 4), head), 0, 0, 1.3, Math.PI / 2));
  for (const r of [0, Math.PI / 2]) g.add(at(rbox(0.4, 0.03, 0.42, fl, 0.01), 0, 0, -0.9, 0, 0, r));
  return g;                                                        // points along +z
}
// bow held in `side`; with the arm straight ahead the bow stands upright. draw 0..1 pulls the string; nocked = arrow on the string
export function bowKit(fighter, side = 'R') {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0); handOf(fighter, side).add(g);
  const wood = std(0x8a4a22, { rough: 0.5 }), gold = std(0xffc94a, { metal: 0.8, rough: 0.3 }), str = new THREE.MeshBasicMaterial({ color: 0xf6f0e0 });
  g.add(rbox(0.24, 0.24, 0.7, gold, 0.08));
  const pt = (u) => [0.95 * u * u, 1.85 * u];                      // y (toward the archer), z (along the limb)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = pt(0.16 + i * 0.168), b = pt(0.16 + (i + 1) * 0.168), L = Math.hypot(b[0] - a[0], b[1] - a[1]); const seg = rbox(0.2 - i * 0.022, 0.2 - i * 0.022, L * 1.12, wood, 0.05); at(seg, 0, (a[0] + b[0]) / 2, s * (a[1] + b[1]) / 2, -s * Math.atan2(b[0] - a[0], b[1] - a[1])); g.add(seg); }
  const tipY = pt(1)[0], tipZ = pt(1)[1], strings = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), str); g.add(m); return { m, s }; });
  const arrow = arrowMesh(); arrow.rotation.x = Math.PI / 2; g.add(arrow);        // +z -> -y = away from the archer
  function set(k, { draw = 0, nocked = false } = {}) {
    showScaled(g, k, 1.1); const y = tipY + draw * 1.15;
    for (const { m, s } of strings) { const dy = y - tipY, dz = -s * tipZ, L = Math.hypot(dy, dz); m.position.set(0, (y + tipY) / 2, s * tipZ / 2); m.scale.y = L; m.rotation.x = Math.atan2(dz, dy); }
    arrow.visible = nocked; arrow.position.y = y - 1.05;
  }
  set(0); return { set, group: g };
}

const rockMat = (c = 0x8a6a4a) => std(c, { rough: 0.9, flat: true });
export function boulder(radius = 1.25) {
  const geo = new THREE.IcosahedronGeometry(radius, 1), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.13 * Math.sin(v.x * 5.1 + v.y * 3.7) * Math.cos(v.z * 4.3 + v.y); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, rockMat(0x8f6f50)); m.castShadow = true; return m;
}
// burning rock with a fire tail. set(visible, pos, dir (unit, flight direction), scale, t)
export function createMeteor(scene, { count = 170, seed = 9, color = 0xff6a1a } = {}) {
  const core = boulder(1), glow = glowSprite(color, 5), hot = glowSprite(0xffd27a, 2.6), P = createParticles(scene, count), r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r(), r()]);
  core.material = std(0x3a2018, { rough: 0.9, flat: true, emissive: color, ei: 0.28 }); const g = new THREE.Group(); g.add(core, glow); scene.add(g);
  const light = new THREE.PointLight(color, 0, 60, 1.1); scene.add(light); const c = new THREE.Color();
  return { group: g, set(on, pos, dir, s, t) {
    g.visible = on; light.intensity = on ? 22 * Math.min(2, s) : 0; if (!on) { for (let i = 0; i < count; i++) P.hide(i); P.commit(); return; }
    g.position.copy(pos); core.rotation.set(t * 3, t * 2, 0); core.scale.setScalar(s); glow.scale.setScalar(s * (4.6 + Math.sin(t * 30) * 0.3)); light.position.copy(pos);
    for (let i = 0; i < count; i++) { const [a, b, d, e] = ph[i], u = (t * 1.7 + a) % 1, sp = (0.75 + u * 0.7) * s; c.set(u < 0.2 ? 0xffe9a0 : u < 0.55 ? 0xff9a2a : 0xd8300a);
      P.set(i, pos.x - dir.x * u * 9 * s + (b - 0.5) * 2 * sp, pos.y - dir.y * u * 9 * s + (d - 0.5) * 2 * sp, pos.z - dir.z * u * 9 * s + (e - 0.5) * 2 * sp, 1.5 * s * (1 - u * 0.75), 0.75 * (1 - u), c); }
    P.commit();
  } };
}

// ---------------------------------------------------------------- power: LIGHTNING between two moving points. set(on, from, to, t)
export function createBolt(scene, { color = 0xffe14a, segments = 11, width = 0.09 } = {}) {
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.6) }), halo = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 6), g = new THREE.Group(); scene.add(g);
  const strand = (n, w) => Array.from({ length: n }, () => { const a = new THREE.Mesh(geo, core), b = new THREE.Mesh(geo, halo); g.add(a, b); return { a, b, w }; });
  const main = strand(segments, width), side = strand(segments, width * 0.55), up = V(0, 1, 0), light = new THREE.PointLight(color, 0, 24, 1.3); scene.add(light);
  const lay = (list, from, to, r, amp) => {
    const n = list.length, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, p = from.clone().lerp(to, u), k = Math.sin(Math.PI * u) * amp; return p.add(V((r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k * 0.4)); });
    list.forEach(({ a, b, w }, i) => { const d = pts[i + 1].clone().sub(pts[i]), L = d.length(); for (const [m, s] of [[a, w], [b, w * 3.2]]) { m.position.copy(pts[i]).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(up, d.clone().normalize()); m.scale.set(s, L * 1.04, s); } });
  };
  return { set(on, from, to, t) {
    g.visible = on; light.intensity = on ? 40 : 0; if (!on) return;
    const r = rng(1 + Math.floor(t * 18) * 7); lay(main, from, to, r, 1.7); lay(side, from, to, r, 3.0); light.position.copy(to);
  } };
}
