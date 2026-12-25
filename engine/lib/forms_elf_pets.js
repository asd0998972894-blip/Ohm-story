// Spin Battle forms: race ELF, pets CAT and EAGLE. Same contract as lib/forms.js: parts are only ADDED, set(k, t), k 0..1 = how far it has appeared.
// catKit / eagleKit are free-standing in the scene and face +z: move and turn .group yourself.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { createParticles, glowSprite } from './forms.js';

function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }

// ---------------------------------------------------------------- race: ELF (long pointed ears, gold circlet with a green gem, leaf shoulder pads, leaf-green cape)
export function elfKit(fighter, { skin = fighter.colors?.skin ?? 0xf0c8a8, leaf = 0x35b04a, dark = 0x1c6b34, glow = 0x5dffa0 } = {}) {
  const J = fighter.joints, parts = [];
  const mS = std(skin, { rough: 0.7 }), mI = std(0xe59a88, { rough: 0.8 }), mL = std(leaf, { rough: 0.6 }), mD = std(dark, { rough: 0.7 }), mG = std(0xffcf5a, { metal: 0.8, rough: 0.28 }), mGem = std(0x0a3018, { emissive: glow, ei: 1.8 });
  const add = (parent, obj, base = 1) => { parent.add(obj); parts.push({ obj, base }); return obj; };
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.74, 0.66, -0.02);
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.27, 1.45, 4), mS); o.scale.z = 0.4; o.position.y = 0.62; o.castShadow = true; e.add(o);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.0, 4), mI); i.scale.z = 0.25; i.position.set(0, 0.5, 0.1); e.add(i);
    e.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16), mG), 0, 0.72, 0, Math.PI / 2));
    add(J.head, e); return { e, s };
  });
  const c = new THREE.Group(); c.position.set(0, 1.1, 0);
  c.add(at(rbox(1.62, 0.1, 0.07, mG, 0.03), 0, 0, 0.8)); for (const s of [-1, 1]) c.add(at(rbox(0.07, 0.1, 1.6, mG, 0.03), s * 0.8, 0, 0));
  c.add(at(rbox(0.26, 0.3, 0.12, mG, 0.05), 0, 0.02, 0.83)); c.add(at(rbox(0.15, 0.19, 0.12, mGem, 0.05), 0, 0.02, 0.88));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), mL); l.scale.z = 0.4; c.add(at(l, s * (0.26 + i * 0.2), 0.1 - i * 0.02, 0.84, 0, 0, -s * (0.6 + i * 0.3))); }
  add(J.head, c);
  for (const s of ['L', 'R']) { const p = new THREE.Group(); p.position.y = 0.12; const d = s === 'L' ? 1 : -1;
    for (let i = 0; i < 3; i++) { const l = rbox(0.95 - i * 0.16, 0.13, 1.12 - i * 0.14, i % 2 ? mD : mL, 0.06); p.add(at(l, d * (0.02 + i * 0.12), 0.18 - i * 0.14, 0, 0, 0, -d * (0.18 + i * 0.22))); } add(J['shoulder' + s], p); }
  const cape = new THREE.Group(); cape.position.set(0, 1.98, -0.64); add(J.torso, cape); const rows = []; let parent = cape;
  for (let i = 0; i < 5; i++) { const r = new THREE.Group(); r.position.y = i ? -0.62 : 0; parent.add(r); const w = 1.95 + i * 0.16; r.add(at(rbox(w, 0.68, 0.09, i % 2 ? mD : mL, 0.04), 0, -0.31, 0));
    if (i === 4) for (let k = 0; k < 4; k++) r.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 4), mL), (k - 1.5) * w / 4.2, -0.85, 0, Math.PI, Math.PI / 4)); rows.push(r); parent = r; }
  function set(k, t, { lift = 0 } = {}) {
    for (const p of parts) showScaled(p.obj, k, p.base);
    for (const { e, s } of ears) e.rotation.set(-0.3, 0, -s * (1.02 + Math.sin(t * 2.6 + s) * 0.05));
    rows.forEach((r, i) => { r.rotation.x = (i === 0 ? 0.1 + lift * 0.75 : 0.02 + lift * 0.1) + Math.sin(t * 2.6 - i * 0.7) * (0.025 + lift * 0.09); });
  }
  set(0, 0); return { set };
}

export function eagleKit(scene) {
  const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b);
  const br = std(0x6a4022, { rough: 0.8 }), dk = std(0x43260f, { rough: 0.8 }), wh = std(0xfff8ec, { rough: 0.8 }), yel = std(0xffb81c, { rough: 0.4 }), eye = std(0x151008, { rough: 0.2 });
  b.add(rbox(0.85, 0.8, 1.5, br, 0.26));
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.85); b.add(head); head.add(rbox(0.66, 0.66, 0.7, wh, 0.2)); head.add(at(rbox(0.26, 0.24, 0.38, yel, 0.08), 0, -0.05, 0.48)); head.add(at(rbox(0.2, 0.24, 0.14, yel, 0.06), 0, -0.17, 0.62));
  for (const s of [-1, 1]) { head.add(at(rbox(0.06, 0.13, 0.13, eye, 0.03), s * 0.33, 0.06, 0.2)); head.add(at(rbox(0.08, 0.06, 0.34, dk, 0.02), s * 0.34, 0.18, 0.2, 0.35)); }
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.38, 0.2, 0); b.add(w); w.add(at(rbox(1.3, 0.12, 1.05, br, 0.05), s * 0.62, 0, 0)); const tip = new THREE.Group(); tip.position.x = s * 1.25; w.add(tip); tip.add(at(rbox(1.0, 0.1, 0.9, dk, 0.04), s * 0.48, 0, -0.05)); for (let i = 0; i < 4; i++) tip.add(at(rbox(0.75, 0.07, 0.19, dk, 0.03), s * 1.15, 0, 0.3 - i * 0.23, 0, s * (0.12 - i * 0.1))); return { w, tip, s }; });
  for (let i = 0; i < 3; i++) b.add(at(rbox(0.26, 0.07, 0.9, wh, 0.03), (i - 1) * 0.24, 0, -1.05, 0.1, (i - 1) * 0.2));
  const claws = [-1, 1].map((s) => { const c = new THREE.Group(); c.position.set(s * 0.24, -0.4, 0.15); c.add(at(rbox(0.14, 0.4, 0.14, yel, 0.04), 0, -0.15, 0)); for (const u of [-1, 0, 1]) c.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), eye), u * 0.1, -0.4, 0.12, 2.2)); b.add(c); return c; });
  // dive 0..1: wings swept back, claws forward
  function set(k, t, { dive = 0 } = {}) {
    showScaled(g, k, 1.35);
    wings.forEach(({ w, tip, s }) => { const f = Math.sin(t * 9); w.rotation.set(0, s * dive * 0.85, s * lerp(f * 0.55 + 0.1, 0.55, dive)); tip.rotation.z = s * lerp(Math.sin(t * 9 - 0.7) * 0.45, 0.1, dive); });
    claws.forEach((c) => { c.rotation.x = -dive * 1.0; }); b.position.y = -Math.sin(t * 9 + 0.6) * 0.12 * (1 - dive); head.rotation.x = -dive * 0.2;
  }
  set(0, 0); return { set, group: g, body: b };
}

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


// ---------------------------------------------------------------- effect: a burning METEOR. update(t, scale (0 = hidden), x, y, z)
export function createMeteor(scene, { seed = 5 } = {}) {
  const g = new THREE.Group(); scene.add(g); const r = rng(seed);
  const geo = new THREE.IcosahedronGeometry(1.25, 1), p = geo.attributes.position, bump = {};
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); const m = (bump[k] ??= 0.82 + r() * 0.34); p.setXYZ(i, p.getX(i) * m, p.getY(i) * m, p.getZ(i) * m); }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x4a2c22, roughness: 0.95, emissive: 0xff3a08, emissiveIntensity: 0.35, flatShading: true })); rock.castShadow = true; g.add(rock);
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.26 + r() * 0.14, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a1a).multiplyScalar(1.3) })); const a = r() * 6.28, u = r() * 1.8 - 0.9, s = Math.sqrt(1 - u * u); c.position.set(Math.cos(a) * s, u, Math.sin(a) * s).multiplyScalar(1.0); rock.add(c); }
  const halo = glowSprite(0xff5a1a, 5); halo.material.opacity = 0.45; g.add(halo);
  const N = 130, P = createParticles(scene, N), ph = Array.from({ length: N }, () => [r(), r(), r()]), col = new THREE.Color();
  return { group: g, update(t, k, x = 0, y = 0, z = 0) {
    g.visible = k > 0.001; g.position.set(x, y, z); g.scale.setScalar(Math.max(1e-4, k)); rock.rotation.set(t * 0.9, t * 0.6, 0);
    for (let i = 0; i < N; i++) { if (k <= 0.001) { P.hide(i); continue; } const [a, b, c] = ph[i], u = (t * (1.1 + b * 0.6) + a) % 1, an = c * 6.28 + t, rr = 1.15 * k * (1 - u * 0.6);
      col.set(u < 0.25 ? 0xffe08a : u < 0.6 ? 0xff8a20 : 0xe0300a); P.set(i, x + Math.cos(an) * rr, y + (b - 0.5) * 1.4 * k + u * 3.0 * k, z + Math.sin(an) * rr, (1.1 * (1 - u) + 0.2) * k, 0.75 * (1 - u), col); }
    P.commit(); } };
}
