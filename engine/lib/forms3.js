// Forms, part 3: kits for Spin Battle EP2 (same contract: set(k, t), k 0..1 = how far it has appeared).
// Races: vampireKit, slimeKit. Pets: eagleKit, catKit (free-standing, face +z). Props: chairMesh.
// Effects: createSwirl (wind / time around a body), createTornado (wind projectile), createClock (time stop), createBolt (time orb), createDrain (blood drops).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { createParticles, glowSprite } from './forms.js';

function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { obj.scale.setScalar(Math.max(1e-4, popK(k) * base)); obj.visible = k > 0.001; }
const rgb = (hex) => '#' + new THREE.Color(hex).getHexString();

// swap every use of the fighter's skin material (and the face canvas colour) for another one
function skinSwap(fighter, mat, colors) {
  const skinMat = fighter.hands.L.children[0].material, meshes = [], old = { ...fighter.colors }; let on = null;
  fighter.root.traverse((o) => { if (!o.isMesh) return; if (Array.isArray(o.material)) o.material.forEach((m, i) => { if (m === skinMat) meshes.push([o, i]); }); else if (o.material === skinMat) meshes.push([o, -1]); });
  return (now) => {
    if (now === on) return; on = now;
    for (const [o, i] of meshes) { if (i < 0) o.material = now ? mat : skinMat; else o.material[i] = now ? mat : skinMat; }
    for (const k of Object.keys(colors)) fighter.colors[k] = now ? colors[k] : old[k];
    fighter.setExpression('neutral', true); fighter.setExpression('neutral', false);   // force a face redraw; call setExpression after this
  };
}

// ---------------------------------------------------------------- race: VAMPIRE (pale skin, red eyes, fangs, tall collar, cape)
export function vampireKit(fighter, { skin = 0xe6dff0, eye = 0xd01020 } = {}) {
  const J = fighter.joints, mP = std(skin, { rough: 0.55 }), out = std(0x4a0a1c, { rough: 0.7, side: THREE.DoubleSide }), inn = std(0xb01028, { rough: 0.5, side: THREE.DoubleSide, emissive: 0x500008, ei: 0.6 }), tooth = std(0xffffff, { rough: 0.3 }), gem = std(0x400008, { emissive: 0xff1838, ei: 1.8 }), gold = std(0xffc94a, { metal: 0.8, rough: 0.3 });
  const swap = skinSwap(fighter, mP, { skin, eye });
  const fangs = new THREE.Group(); fangs.position.set(0, 0.27, 0.79); for (const s of [-1, 1]) fangs.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), tooth), s * 0.13, -0.04, 0, Math.PI)); J.head.add(fangs);
  const col = new THREE.Group(); col.position.set(0, 1.95, -0.35); J.torso.add(col);
  for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * 0.95, 0, -0.1); c.rotation.set(-0.15, s * 0.5, -s * 0.3); c.add(at(rbox(0.12, 1.25, 1.05, out, 0.05), s * 0.05, 0.5, 0)); c.add(at(rbox(0.06, 1.15, 0.95, inn, 0.03), -s * 0.03, 0.5, 0.02)); col.add(c); }
  col.add(at(rbox(1.9, 0.9, 0.1, out, 0.04), 0, 0.35, -0.75)); col.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), gem), 0, -0.08, 0.98)); col.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 20), gold), 0, -0.08, 0.93));
  const cape = new THREE.Group(); cape.position.set(0, 2.05, -0.68); J.torso.add(cape); const segs = []; let parent = cape;
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.y = i ? -0.72 : 0; parent.add(g); const w = 2.3 + i * 0.2; g.add(at(rbox(w, 0.76, 0.07, out, 0.03), 0, -0.36, -0.03)); g.add(at(rbox(w - 0.08, 0.76, 0.05, inn, 0.02), 0, -0.36, 0.03)); segs.push(g); parent = g; }
  for (let i = 0; i < 4; i++) parent.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.37, 0.5, 4), out), (i - 1.5) * 0.76, -0.9, 0, Math.PI));   // ragged hem
  function set(k, t = 0, { wind = 0 } = {}) {
    swap(k > 0.15); showScaled(fangs, k); showScaled(col, k); showScaled(cape, k);
    segs.forEach((g, i) => { g.rotation.x = (i ? 0.03 : 0.12) + wind * 0.3 + Math.sin(t * 2.6 - i * 0.8) * (0.04 + wind * 0.1); }); gem.emissiveIntensity = 1.6 + Math.sin(t * 4) * 0.5;
  }
  set(0); return { set };
}

// ---------------------------------------------------------------- race: SLIME (jelly skin, dripping goo, bubbles, puddle)
export function slimeKit(fighter, { color = 0x58e070 } = {}) {
  const J = fighter.joints, mS = std(color, { rough: 0.12, emissive: 0x1c8a34, ei: 0.45 }), goo = std(color, { rough: 0.08, emissive: 0x1c8a34, ei: 0.5, opacity: 0.86 });
  const swap = skinSwap(fighter, mS, { skin: color });
  const parts = [], drips = [], add = (p, o) => { p.add(o); parts.push(o); return o; };
  const cap = add(J.head, new THREE.Group()); cap.position.set(0, 1.42, 0);                                       // goo poured over the headband
  cap.add(at(rbox(1.72, 0.26, 1.72, goo, 0.12), 0, -0.02, 0));
  const r = rng(5);
  for (let i = 0; i < 12; i++) { const s = Math.floor(i / 3), u = (i % 3 - 1) * 0.52, L = 0.22 + r() * 0.42; const p = [[u, 0.84], [0.84, u], [u, -0.84], [-0.84, u]][s]; const d = new THREE.Group(); d.position.set(p[0], -0.08, p[1]); if (s === 0 && i % 3 === 1) d.scale.y = 0.4; const m = rbox(0.24, L, 0.2, goo, 0.09); m.position.y = -L / 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), goo); b.position.y = -L; d.add(m, b); cap.add(d); drips.push([d, r() * 6]); }
  for (const s of ['L', 'R']) { const g = add(J['shoulder' + s], new THREE.Group()); g.add(at(rbox(1.08, 0.24, 1.1, goo, 0.1), 0, 0.08, 0)); for (let i = 0; i < 3; i++) { const d = new THREE.Group(); d.position.set((i - 1) * 0.32, 0, 0.5); const L = 0.3 + r() * 0.35; d.add(at(rbox(0.2, L, 0.16, goo, 0.08), 0, -L / 2, 0)); g.add(d); drips.push([d, r() * 6]); } }
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.1, 28), goo); puddle.position.y = 0.06; fighter.root.add(puddle);
  const bub = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13 + r() * 0.1, 12, 9), goo); fighter.root.add(m); return [m, r(), r() * 6.28, 0.9 + r() * 0.6, i]; });
  function set(k, t = 0, { ground = true } = {}) {
    swap(k > 0.15); for (const p of parts) showScaled(p, k);
    for (const [d, ph] of drips) d.scale.y = 1 + Math.sin(t * 2.4 + ph) * 0.25;
    const g = ground ? popK(k) : 0; puddle.visible = g > 0.01; puddle.scale.set(Math.max(1e-3, g * (1 + Math.sin(t * 2.1) * 0.05)), 1, Math.max(1e-3, g * (1 + Math.cos(t * 1.7) * 0.05)));
    for (const [m, p, a, rad] of bub) { const age = (t * 0.55 + p) % 1; m.visible = g > 0.5; m.position.set(Math.cos(a) * rad, 0.1 + age * 2.2, Math.sin(a) * rad); m.scale.setScalar(Math.sin(Math.PI * age)); }
  }
  set(0); return { set };
}

// ---------------------------------------------------------------- pets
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

// ---------------------------------------------------------------- prop: a plain wooden chair (centre at the seat)
export function chairMesh(scale = 1) {
  const g = new THREE.Group(), w = std(0xc98a4a, { rough: 0.6 }), d = std(0x9a6230, { rough: 0.65 });
  g.add(rbox(1.5, 0.18, 1.4, w, 0.06)); for (const x of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) g.add(at(rbox(0.18, 1.3, 0.18, d, 0.05), x, -0.7, z));
  for (const x of [-0.62, 0.62]) g.add(at(rbox(0.18, 1.7, 0.18, d, 0.05), x, 0.85, -0.6)); for (let i = 0; i < 3; i++) g.add(at(rbox(1.3, 0.24, 0.12, w, 0.05), 0, 0.6 + i * 0.44, -0.6));
  g.scale.setScalar(scale); return g;
}

// ---------------------------------------------------------------- effects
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
// big magic clock standing in the air (disc faces +x); hand angle and glow are driven from outside
export function createClock(scene, { radius = 5 } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.translate(512, 512);
  x.fillStyle = 'rgba(60,20,120,0.45)'; x.beginPath(); x.arc(0, 0, 490, 0, 7); x.fill(); x.strokeStyle = '#ffd56a'; x.lineWidth = 22; x.beginPath(); x.arc(0, 0, 486, 0, 7); x.stroke(); x.lineWidth = 6; for (const q of [430, 250]) { x.beginPath(); x.arc(0, 0, q, 0, 7); x.stroke(); }
  x.fillStyle = '#fff2c0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 84px serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { x.save(); x.rotate(i * Math.PI / 6); x.fillText(s, 0, -342); x.restore(); }); for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); x.fillRect(-3, -474, 6, i % 5 ? 22 : 40); x.restore(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const mk = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
  const g = new THREE.Group(); g.rotation.y = Math.PI / 2; scene.add(g); const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), mk({ map: tex })); g.add(disc);
  const hm = mk({ color: 0xffe9a0 }), hand = (L, w) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, L), hm); m.position.set(0, L / 2 - 0.3, 0.05); h.add(m); g.add(h); return h; }; const big = hand(radius * 0.82, 0.24), small = hand(radius * 0.55, 0.36);
  const halo = glowSprite(0x9a5aff, radius * 3); halo.position.z = -0.3; g.add(halo);
  return { group: g, set(k, ang, pos, op = 1) { g.visible = k > 0.001 && op > 0.01; g.scale.setScalar(Math.max(1e-3, popK(k))); g.position.copy(pos); big.rotation.z = -ang; small.rotation.z = -ang / 12 - 0.9; disc.material.opacity = 0.8 * op; hm.opacity = op; halo.material.opacity = 0.35 * op; } };
}
// violet time orb with an orbiting ring: Red's time power as a projectile
export function createBolt(scene, { color = 0xa060ff } = {}) {
  const g = new THREE.Group(); scene.add(g); const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12), new THREE.MeshBasicMaterial({ color: 0xe8d0ff })), halo = glowSprite(color, 3), ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffd56a })), light = new THREE.PointLight(color, 0, 12, 1.4); g.add(core, halo, ring, light);
  return { set(k, t, pos) { g.visible = k > 0.01; g.scale.setScalar(Math.max(1e-3, k)); g.position.copy(pos); ring.rotation.set(t * 7, t * 9, 0); light.intensity = k > 0.01 ? 12 : 0; } };
}
// red drops that fly from the victim to the vampire after each bite of damage
export function createDrain(scene, { count = 34, seed = 8 } = {}) {
  const P = createParticles(scene, count), r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r()]), c = new THREE.Color(0xff1a3a), q = new THREE.Vector3();
  return { update(t, t0, from, to, dur = 0.55) { for (let i = 0; i < count; i++) { const [a, b, d] = ph[i], u = t0 == null ? -1 : (t - t0 - a * 0.18) / dur; if (u < 0 || u > 1) { P.hide(i); continue; } const e = ease.inOut(u); q.copy(from).lerp(to, e); const w = Math.sin(Math.PI * u); P.set(i, q.x + (b - 0.5) * 2.2 * w, q.y + (d - 0.2) * 1.8 * w, q.z, 0.4 * (1 - u * 0.4), 0.95, c); } P.commit(); } };
}
