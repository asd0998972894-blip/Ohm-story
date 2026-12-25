// More forms for Spin Battle (made for EP3, reusable): goblin and skeleton races, sword, bow + arrow, chicken, orbiting rocks,
// boulder, meteor. Same rules as forms.js: parts are only ADDED on top of the locked character, set(k, t): k = 0 hidden .. 1 shown.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { handOf, glowSprite, createParticles } from './forms.js';

function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }

// ---------------------------------------------------------------- race: GOBLIN (long ears, big nose, tusks, green tint + gloves)
export function goblinKit(fighter, { skin = 0x5fbf3a, dark = 0x3a8a28 } = {}) {
  const J = fighter.joints, parts = [], mS = std(skin, { rough: 0.55 }), mD = std(dark), mI = std(0xe58a7a), mT = std(0xfff6dc, { rough: 0.3 }), mG = std(0xffc94a, { metal: 0.8, rough: 0.3 });
  const add = (p, o, base = 1) => { p.add(o); parts.push({ o, base }); return o; };
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.88, 0.8, 0.12); add(J.head, e);
    const shape = (k) => new THREE.Shape([[0, -0.36], [0.55, -0.3], [1.75, 0.62], [0.7, 0.42], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x * s * k, y * k)));
    const outer = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(1), { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }), mS); outer.castShadow = true; outer.position.z = -0.1; e.add(outer);
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(shape(0.68)), std(0xe58a7a, { side: THREE.DoubleSide })); inner.position.set(s * 0.12, 0.03, 0.115); e.add(inner);
    if (s < 0) e.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 18), mG), s * 0.75, -0.22, 0.02));
    return { e, s };
  });
  const nose = new THREE.Group(); nose.position.set(0, 0.5, 0.76); add(J.head, nose);
  nose.add(at(rbox(0.24, 0.3, 0.42, mS, 0.09), 0, 0.02, 0.18, 0.25)); nose.add(at(rbox(0.34, 0.24, 0.26, mD, 0.1), 0, -0.08, 0.36));
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 5), mT); at(t, s * 0.26, 0.26, 0.8, 0.1, 0, -s * 0.12); add(J.head, t); }
  for (const s of ['L', 'R']) add(handOf(fighter, s), at(rbox(0.86, 0.56, 0.86, mS, 0.12), 0, -0.22, 0));
  // green tint over the face (multiplies the picture under it, so the drawn expression stays readable)
  const tintM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), tintM); tint.position.set(0, 0.75, 0.757); J.head.add(tint);
  const c0 = new THREE.Color(1, 1, 1), c1 = new THREE.Color(0.38, 0.92, 0.3);
  function set(k, t) {
    for (const { o, base } of parts) showScaled(o, k, base);
    tint.visible = k > 0.001; tintM.color.copy(c0).lerp(c1, clamp01(k));
    for (const { e, s } of ears) e.rotation.set(0, -s * 0.25, s * (Math.sin(t * 2.3) * 0.05 + Math.max(0, Math.sin(t * 1.1 + s)) ** 12 * 0.25));
  }
  set(0, 0); return { set };
}

// ---------------------------------------------------------------- race: SKELETON (rib cage, arm and leg bones on dark plates, toothy jaw)
export function skeletonKit(fighter, { bone = 0xf6efd8 } = {}) {
  const J = fighter.joints, parts = [], mB = std(bone, { rough: 0.5, emissive: 0x8a8468, ei: 0.18 }), mK = std(0x14111c, { rough: 0.8 });
  const add = (p, o, delay = 0) => { p.add(o); parts.push({ o, delay }); return o; };
  const chest = new THREE.Group(); chest.position.set(0, 1.05, 0.58);
  chest.add(rbox(1.96, 1.98, 0.1, mK, 0.05)); chest.add(at(rbox(0.2, 1.5, 0.14, mB, 0.06), 0, 0.08, 0.08));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const w = [0.72, 0.76, 0.7, 0.52][i]; chest.add(at(rbox(w, 0.17, 0.16, mB, 0.07), s * (w / 2 + 0.06), 0.68 - i * 0.36, 0.09, 0, s * 0.18, s * 0.16)); }
  chest.add(at(rbox(0.95, 0.22, 0.14, mB, 0.08), 0, -0.78, 0.08)); add(J.torso, chest);
  const back = new THREE.Group(); back.position.set(0, 1.05, -0.6); back.add(rbox(1.7, 1.9, 0.08, mK, 0.04)); for (let i = 0; i < 5; i++) { back.add(at(rbox(0.32, 0.24, 0.16, mB, 0.06), 0, 0.74 - i * 0.36, -0.07)); if (i < 4) back.add(at(rbox(1.35 - i * 0.12, 0.12, 0.1, mB, 0.05), 0, 0.62 - i * 0.36, -0.05)); } add(J.torso, back);
  for (const s of ['L', 'R']) {
    const limb = (j, h, y, d, extra = []) => { const g = new THREE.Group(); g.position.y = y; g.add(rbox(1.04, h, 1.08, mK, 0.08)); for (const f of [[0, 0.57, 0], [s === 'L' ? 0.55 : -0.55, 0, Math.PI / 2]]) { const b = new THREE.Group(); b.position.set(f[0], 0, f[1]); b.rotation.y = f[2]; b.add(rbox(0.18, h * 0.9, 0.12, mB, 0.05), at(rbox(0.42, 0.17, 0.16, mB, 0.07), 0, h * 0.42, 0), at(rbox(0.42, 0.17, 0.16, mB, 0.07), 0, -h * 0.42, 0)); g.add(b); } add(J[j + s], g, d); };
    limb('shoulder', 0.72, -0.5, 0.06); limb('elbow', 0.6, -0.28, 0.12); limb('hip', 0.8, -0.55, 0.14); limb('knee', 0.7, -0.45, 0.2);
  }
  // jaw: covers the mouth only, eyes and brows stay visible
  const jaw = new THREE.Group(); jaw.position.set(0, 0.2, 0.8); add(J.head, jaw, 0.1);
  jaw.add(rbox(1.36, 0.42, 0.14, mB, 0.08)); jaw.add(at(rbox(1.05, 0.2, 0.06, mK, 0.03), 0, 0.02, 0.07));
  for (let i = 0; i < 7; i++) jaw.add(at(rbox(0.11, 0.17, 0.06, mB, 0.02), (i - 3) * 0.145, 0.02, 0.1));
  for (const s of [-1, 1]) add(J.head, at(rbox(0.22, 0.55, 0.12, mB, 0.05), s * 0.68, 0.5, 0.78), 0.1);
  function set(k, t, { clack = 0 } = {}) { for (const { o, delay } of parts) showScaled(o, clamp01((k - delay) / (1 - delay))); jaw.position.y = 0.2 - Math.abs(Math.sin(t * 20)) * 0.1 * clack; }
  set(0, 0); return { set };
}

// ---------------------------------------------------------------- weapons
export function swordKit(fighter, side = 'R') {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0); g.rotation.set(Math.PI / 2 - 0.35, 0, 0); handOf(fighter, side).add(g);
  const blade = std(0xdfe8f4, { metal: 0.75, rough: 0.22, emissive: 0x6a86b8, ei: 0.35 }), edge = std(0xffffff, { metal: 0.5, rough: 0.15, emissive: 0xbcd4ff, ei: 0.5 }), gold = std(0xffc94a, { metal: 0.8, rough: 0.3 }), grip = std(0x5a3018);
  g.add(at(rbox(0.16, 0.8, 0.16, grip, 0.06), 0, 0, 0), at(rbox(0.28, 0.24, 0.28, gold, 0.1), 0, -0.45, 0), at(rbox(0.24, 0.2, 1.0, gold, 0.08), 0, 0.48, 0));
  g.add(at(rbox(0.12, 2.5, 0.42, blade, 0.04), 0, 1.8, 0), at(rbox(0.14, 2.4, 0.09, edge, 0.03), 0, 1.78, 0.2));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), blade); tip.scale.set(0.28, 1, 1); tip.rotation.y = 0; at(tip, 0, 3.28, 0); g.add(tip);
  function set(k) { showScaled(g, k, 1); } set(0); return { set, group: g };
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

// ---------------------------------------------------------------- pet: CHICKEN. set(k, t, { run, flap, peck })
export function chickenKit(fighter, { pos = [2.6, 0, 1.2], size = 1 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g); g.position.set(...pos);
  const mW = std(0xfffaf0, { rough: 0.8 }), mC = std(0xe0282e, { rough: 0.5 }), mO = std(0xffa526, { rough: 0.45 }), mK = std(0x111111, { rough: 0.2 }), mS = std(0xe6dcc8, { rough: 0.8 });
  const body = new THREE.Group(); body.position.y = 1.05; g.add(body);
  body.add(rbox(1.15, 1.0, 1.4, mW, 0.32)); for (let i = 0; i < 3; i++) body.add(at(rbox(0.26, 0.9, 0.22, i === 1 ? mW : mS, 0.09), (i - 1) * 0.26, 0.5, -0.72, -0.55, 0, (1 - i) * 0.2));
  const neck = new THREE.Group(); neck.position.set(0, 0.3, 0.45); body.add(neck);
  neck.add(at(rbox(0.72, 1.0, 0.68, mW, 0.2), 0, 0.42, 0.08));
  for (let i = 0; i < 3; i++) neck.add(at(rbox(0.16, [0.3, 0.4, 0.28][i], 0.24, mC, 0.07), 0, 1.02, 0.3 - i * 0.22));
  neck.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.46, 4), mO), 0, 0.55, 0.6, Math.PI / 2, 0, 0)); neck.add(at(rbox(0.2, 0.3, 0.12, mC, 0.06), 0, 0.28, 0.46));
  for (const s of [-1, 1]) { neck.add(at(rbox(0.05, 0.17, 0.15, mK, 0.02), s * 0.37, 0.68, 0.24)); }
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.56, 0.25, 0); body.add(w); w.add(at(rbox(0.18, 0.7, 0.95, mS, 0.08), s * 0.04, -0.3, -0.05)); return { w, s }; });
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.28, -0.42, 0); body.add(l); l.add(at(rbox(0.12, 0.62, 0.12, mO, 0.04), 0, -0.28, 0), at(rbox(0.36, 0.1, 0.46, mO, 0.04), 0, -0.58, 0.12)); return { l, s }; });
  function set(k, t, { run = 0, flap = 0, peck = 0 } = {}) {
    showScaled(g, k, size);
    for (const { l, s } of legs) l.rotation.x = Math.sin(t * 22) * s * 0.9 * run;
    for (const { w, s } of wings) w.rotation.z = s * (0.1 + flap * (0.9 + Math.sin(t * 38) * 0.7));
    neck.rotation.x = peck * 1.15 + run * Math.sin(t * 22) * 0.1; neck.rotation.y = (1 - run) * (1 - peck) * Math.round(Math.sin(t * 1.7) * 1.6) * 0.32;
    body.rotation.x = peck * 0.35; body.position.y = 1.05 + Math.abs(Math.sin(t * 22)) * 0.1 * run;
  }
  set(0, 0); return { set, group: g };
}

// ---------------------------------------------------------------- earth power: rocks orbiting a fighter, a boulder, a meteor
const rockMat = (c = 0x8a6a4a) => std(c, { rough: 0.9, flat: true });
export function rockAura(scene, fighter, { count = 11, seed = 5 } = {}) {
  const r = rng(seed), m = [rockMat(0x8a6a4a), rockMat(0x6a5444), rockMat(0xa88258)];
  const rocks = Array.from({ length: count }, (_, i) => { const o = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + r() * 0.2, 0), m[i % 3]); o.castShadow = true; scene.add(o); return { o, a: i / count * 6.28, y: 0.7 + r() * 3.4, rr: 1.9 + r() * 0.5, sp: 0.8 + r() * 0.5 }; });
  return { update(t, k) { const p = fighter.root.position; for (const q of rocks) { q.o.visible = k > 0.01; const a = q.a + t * 1.3 * q.sp; q.o.position.set(p.x + Math.cos(a) * q.rr, p.y + q.y * k + Math.sin(t * 2 + q.a) * 0.2, p.z + Math.sin(a) * q.rr); q.o.rotation.set(t * q.sp, t * 1.4, 0); q.o.scale.setScalar(Math.max(1e-4, k)); } } };
}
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
