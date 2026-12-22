// Forms for Spin Battle rules v2 (add-on parts only, same contract as forms.js: set(k, t), k = 0 hidden .. 1 shown).
// goblin, shield, bow + arrow, chicken, frog (with tongue), energy bomb ("ระเบิดพลัง").
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { handOf, createParticles, glowSprite } from './forms.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
const cast = (m) => { m.castShadow = m.receiveShadow = true; return m; };
const rbox = (w, h, d, m, r = 0.06) => cast(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m));
const mesh = (g, m) => cast(new THREE.Mesh(g, m));
const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
const show = (o, k, base = 1) => { o.scale.setScalar(Math.max(1e-4, popK(k) * base)); o.visible = k > 0.001; };

// GOBLIN: long green ears, big nose, little fangs, green skin tint. The body scale (smaller) is applied by the shot.
export function goblinKit(fighter) {
  const head = fighter.joints.head, g1 = std(0x62b83a), g2 = std(0x3f8a28), ivory = std(0xfff3d0, { rough: 0.35 });
  const parts = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); at(e, s * 0.86, 0.85, 0.1, 0, -s * 0.35, -s * 1.25); head.add(e);
    const ear = mesh(new THREE.ConeGeometry(0.34, 1.55, 6), g1); ear.position.y = 0.72; ear.scale.z = 0.45; e.add(ear);
    const inner = mesh(new THREE.ConeGeometry(0.2, 1.1, 6), g2); at(inner, 0, 0.6, 0.1); inner.scale.z = 0.35; e.add(inner);
    parts.push({ o: e, s });
    const f = mesh(new THREE.ConeGeometry(0.07, 0.24, 5), ivory); at(f, s * 0.2, 0.36, 0.8); head.add(f); parts.push({ o: f });
  }
  const nose = new THREE.Group(); at(nose, 0, 0.56, 0.78); head.add(nose);
  nose.add(at(mesh(new THREE.ConeGeometry(0.17, 0.62, 6), g1), 0, -0.05, 0.22, Math.PI / 2 + 0.25)); parts.push({ o: nose });
  const mats = head.children[0].material, skin = mats[0], face = mats[4], white = new THREE.Color(0xffffff), green = new THREE.Color(0x8fdc62);
  function set(k, t = 0) {
    for (const p of parts) { show(p.o, k); if (p.s) p.o.rotation.z = -p.s * (1.25 + Math.sin(t * 5) * 0.06 + (Math.sin(t * 1.7) > 0.93 ? 0.2 : 0)); }
    skin.color.copy(white).lerp(green, clamp01(k)); face.color.copy(skin.color);
  }
  set(0); return { set };
}

// SHIELD on the left hand. The disc faces along the forearm, so hold it with the arm pointing forward.
export function shieldKit(fighter, side = 'L') {
  const g = new THREE.Group(); at(g, 0, -0.62, 0.05); handOf(fighter, side).add(g);
  const steel = std(0xb9c0cc, { metal: 0.8, rough: 0.3 }), red = std(0xc8262a, { rough: 0.45 }), gold = std(0xffc94a, { metal: 0.8, rough: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(1.45, 1.35, 0.22, 32), steel));
  g.add(at(mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.1, 32), red), 0, -0.12, 0));
  g.add(at(mesh(new THREE.TorusGeometry(1.42, 0.1, 10, 40), gold), 0, -0.05, 0, Math.PI / 2));
  g.add(at(mesh(new THREE.SphereGeometry(0.34, 18, 12), gold), 0, -0.2, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.add(at(rbox(0.2, 0.08, 0.78, gold, 0.03), Math.sin(a) * 0.72, -0.18, Math.cos(a) * 0.72, 0, a)); }
  show(g, 0); return { set: (k) => show(g, k), group: g };
}

// BOW in the left hand: limbs vertical when the arm points forward. draw = 0..1 string pull (an arrow is nocked while > 0).
export function arrowMesh() {
  const g = new THREE.Group(), wood = std(0x9a6a3a), iron = std(0xd8dce4, { metal: 0.8, rough: 0.25 }), fl = std(0xffd23a, { emissive: 0xffb020, ei: 0.5 });
  g.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), wood), 0, 0, 0, Math.PI / 2));   // points to +z
  g.add(at(mesh(new THREE.ConeGeometry(0.17, 0.46, 5), iron), 0, 0, 1.3, Math.PI / 2));
  for (let i = 0; i < 3; i++) g.add(at(rbox(0.05, 0.42, 0.5, fl, 0.02), Math.sin(i * 2.1) * 0.15, Math.cos(i * 2.1) * 0.15, -0.95, 0, 0, -i * 2.1));
  return g;
}
export function bowKit(fighter, side = 'L') {
  const g = new THREE.Group(); at(g, 0, -0.3, 0); handOf(fighter, side).add(g);
  const wood = std(0x8a4f22, { rough: 0.5 }), gold = std(0xffc94a, { metal: 0.7, rough: 0.3 }), str = std(0xffffff, { emissive: 0xffffff, ei: 0.6 });
  const N = 9, pt = (u) => [0, -0.5 * (1 - u * u) + 0.55 * u * u, u * 1.75];
  for (let i = 0; i < N; i++) {
    const a = pt(-1 + 2 * i / N), b = pt(-1 + 2 * (i + 1) / N), dy = b[1] - a[1], dz = b[2] - a[2];
    g.add(at(rbox(0.2, 0.2, Math.hypot(dy, dz) + 0.06, Math.abs(i - 4) < 1 ? gold : wood, 0.07), 0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dy, dz)));
  }
  const strings = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1), str); g.add(m); return { m, s }; });
  const nocked = arrowMesh(); nocked.rotation.x = Math.PI / 2; g.add(nocked);                         // +z -> -y (along the arm)
  function set(k, draw = 0) {
    show(g, k); nocked.visible = draw > 0.02; const y = 0.55 + draw * 0.9; nocked.position.y = y - 1.15;
    for (const { m, s } of strings) { const dy = y - 0.55, dz = -s * 1.75, L = Math.hypot(dy, dz); m.position.set(0, (0.55 + y) / 2, s * 0.875); m.scale.z = L; m.rotation.x = Math.atan2(-dy, dz); }
  }
  set(0); return { set, group: g };
}

// CHICKEN (group in fighter space; scene.attach it to let it run around). run = legs, peck = 0..1 head down.
export function chickenKit(fighter, { pos = [1.9, 0, 2.2] } = {}) {
  const g = new THREE.Group(); g.position.set(...pos); fighter.root.add(g);
  const w = std(0xfffaf0, { rough: 0.85 }), r = std(0xe0282e), y = std(0xffb020), k0 = std(0x111114, { rough: 0.3 });
  const body = new THREE.Group(); body.position.y = 1.05; g.add(body);
  body.add(rbox(0.95, 0.9, 1.25, w, 0.28)); 
  for (let i = -1; i <= 1; i++) body.add(at(rbox(0.16, 0.75, 0.3, w, 0.07), i * 0.2, 0.5, -0.68, -0.5, 0, -i * 0.25));
  const wings = [-1, 1].map((s) => { const q = new THREE.Group(); q.position.set(s * 0.48, 0.2, 0); const f = rbox(0.14, 0.55, 0.8, w, 0.06); f.position.y = -0.22; q.add(f); body.add(q); return { q, s }; });
  const neck = new THREE.Group(); neck.position.set(0, 0.25, 0.45); body.add(neck);
  neck.add(at(rbox(0.5, 0.8, 0.5, w, 0.16), 0, 0.4, 0.05)); neck.add(at(mesh(new THREE.ConeGeometry(0.15, 0.36, 4), y), 0, 0.52, 0.42, Math.PI / 2));
  neck.add(at(rbox(0.13, 0.25, 0.1, r, 0.05), 0, 0.28, 0.35));
  for (let i = 0; i < 3; i++) neck.add(at(rbox(0.13, 0.28, 0.2, r, 0.05), 0, 0.88 - Math.abs(i - 1) * 0.05, 0.2 - i * 0.17));
  for (const s of [-1, 1]) neck.add(at(rbox(0.06, 0.13, 0.13, k0, 0.03), s * 0.26, 0.58, 0.15));
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.22, 0.65, 0); g.add(l); l.add(at(rbox(0.09, 0.6, 0.09, y, 0.03), 0, -0.3, 0)); l.add(at(rbox(0.28, 0.07, 0.36, y, 0.03), 0, -0.61, 0.08)); return { l, s }; });
  function set(k, t, { run = 0, peck = 0, flap = 0 } = {}) {
    show(g, k, 1.25);
    legs.forEach(({ l, s }) => { l.rotation.x = Math.sin(t * 22) * s * 0.9 * run; });
    body.position.y = 1.05 + Math.abs(Math.sin(t * 22)) * 0.14 * run + Math.sin(t * 3) * 0.02;
    neck.rotation.x = peck * 1.25 + (run ? Math.sin(t * 22) * 0.2 : Math.max(0, Math.sin(t * 2.7)) * 0.12);
    neck.rotation.y = Math.sin(t * 1.9) * 0.35 * (1 - peck) * (1 - run);
    wings.forEach(({ q, s }) => { q.rotation.z = s * (0.1 + Math.max(flap, run * 0.6) * (0.7 + Math.sin(t * 30) * 0.6)); });
  }
  set(0, 0); return { set, group: g };
}

// FROG: sits, throat pulses, hop, and a tongue that shoots to a world point.
export function frogKit(scene, fighter, { pos = [-1.9, 0, 2.2] } = {}) {
  const g = new THREE.Group(); g.position.set(...pos); fighter.root.add(g);
  const gr = std(0x3fbf4a, { rough: 0.45 }), be = std(0xd8f0a0), wh = std(0xffffff, { rough: 0.3 }), bk = std(0x101010, { rough: 0.2 }), pk = std(0xff5a8a, { rough: 0.35, emissive: 0xff3a70, ei: 0.35 });
  const body = new THREE.Group(); body.position.y = 0.6; g.add(body);
  body.add(rbox(1.3, 0.85, 1.35, gr, 0.35)); const throat = at(rbox(0.95, 0.45, 0.5, be, 0.2), 0, -0.14, 0.5); body.add(throat);
  body.add(at(rbox(0.95, 0.05, 0.06, bk, 0.02), 0, 0.08, 0.68));
  for (const s of [-1, 1]) {
    body.add(at(mesh(new THREE.SphereGeometry(0.29, 16, 12), gr), s * 0.38, 0.5, 0.32)); body.add(at(mesh(new THREE.SphereGeometry(0.21, 14, 10), wh), s * 0.38, 0.54, 0.45));
    body.add(at(mesh(new THREE.SphereGeometry(0.11, 10, 8), bk), s * 0.38, 0.55, 0.61));
    body.add(at(rbox(0.42, 0.5, 0.85, gr, 0.18), s * 0.72, -0.28, -0.3)); body.add(at(rbox(0.5, 0.12, 0.5, gr, 0.05), s * 0.55, -0.52, 0.6));
  }
  const tongue = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 8), pk), tip = mesh(new THREE.SphereGeometry(0.28, 14, 10), pk); scene.add(tongue, tip); tongue.visible = tip.visible = false;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  function set(k, t, { hop = 0, lash = 0, target = null } = {}) {
    show(g, k, 1.2); body.position.y = 0.6 + hop * 1.6 + Math.sin(t * 2.2) * 0.02; throat.scale.setScalar(1 + Math.max(0, Math.sin(t * 6)) * 0.14);
    const on = lash > 0.01 && target; tongue.visible = tip.visible = !!on; if (!on) return;
    g.updateMatrixWorld(true); body.localToWorld(a.set(0, 0.06, 0.7)); b.copy(a).lerp(target, lash); d.subVectors(b, a); const L = Math.max(0.05, d.length());
    tongue.position.copy(a).add(b).multiplyScalar(0.5); tongue.scale.y = L; tongue.quaternion.setFromUnitVectors(up, d.normalize()); tip.position.copy(b);
  }
  set(0, 0); return { set, group: g };
}

// ENERGY BOMB: charge (ball grows, water is sucked in) -> flies -> explosion (shock sphere, ring, spray, flash).
export function bombKit(scene, { color = 0x3aa8ff, core = 0xd8f6ff, seed = 5 } = {}) {
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: core })); ball.material.color.multiplyScalar(1.3);
  const halo = glowSprite(color, 1), light = new THREE.PointLight(color, 0, 26, 1.3), P = createParticles(scene, 420);
  const shock = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 64), shock.material.clone()); ring.rotation.x = -Math.PI / 2; scene.add(ball, halo, light, shock, ring);
  const r = rng(seed * 31), ph = Array.from({ length: 420 }, () => [r(), r(), r(), r()]), c = new THREE.Color(), p = new THREE.Vector3();
  // tm = { charge, throw, boom } seconds; from / to = Vector3
  function update(t, tm, from, to) {
    const ck = clamp01((t - tm.charge) / (tm.throw - tm.charge)), alive = t > tm.charge && t < tm.boom, a = t - tm.boom, ex = a >= 0 && a < 1.6;
    ball.visible = halo.visible = alive; shock.visible = ring.visible = ex; light.intensity = 0;
    if (alive) {
      const f = clamp01((t - tm.throw) / (tm.boom - tm.throw)); p.copy(from).lerp(to, f * f); p.y += Math.sin(Math.PI * f) * 2.5;
      const s = (0.25 + ease.out(ck) * 1.15) * (1 + Math.sin(t * 40) * 0.05); ball.position.copy(p); ball.scale.setScalar(s); ball.rotation.set(t * 5, t * 7, 0);
      halo.position.copy(p); halo.scale.setScalar(s * 5.5); light.position.copy(p); light.intensity = 14 + ck * 26;
    }
    if (ex) {
      const e = ease.out(clamp01(a / 0.7)); shock.position.copy(to); shock.scale.setScalar(0.6 + e * 6.5); shock.material.opacity = 0.55 * (1 - clamp01(a / 0.6));
      ring.position.set(to.x, 0.42, to.z); ring.scale.setScalar(1 + e * 11); ring.material.opacity = 0.9 * (1 - clamp01(a / 0.8)); light.position.copy(to); light.position.y += 2; light.intensity = 160 * (1 - clamp01(a / 0.5));
    }
    for (let i = 0; i < P.count; i++) {
      const [p0, p1, p2, p3] = ph[i], an = p1 * 6.283;
      if (alive) { const age = (t * 1.5 + p0) % 1, rad = (1 - age) * (3 + p2 * 2.5) * Math.max(0.2, ck); c.set(p3 < 0.3 ? core : color); P.set(i, p.x + Math.cos(an) * rad, p.y + (p2 * 2 - 1) * rad, p.z + Math.sin(an) * rad, 0.35, age * ck * 0.9, c); }
      else if (ex) { const sp = 4 + p2 * 9, q = 1 - Math.exp(-a * 2.6); c.set(p3 < 0.35 ? 0xffffff : color); P.set(i, to.x + Math.cos(an) * sp * q, Math.max(0.35, to.y + (p0 * 9) * q - a * a * 5), to.z + Math.sin(an) * sp * q, 0.5 * (1 - a / 1.6) + 0.1, 1 - a / 1.6, c); }
      else P.hide(i);
    }
    P.commit();
  }
  return { update };
}
