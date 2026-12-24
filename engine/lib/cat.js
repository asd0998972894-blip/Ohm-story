// The orange cat, awake: a chunky blocky toon cat with a gold bell. World units (Ohm = 5.7 tall, this cat sits about 3 tall at size 1.35).
//   const cat = createCat();  scene.add(cat.group);
//   cat.place(x, y, z, ry);  cat.set(blendCat(CAT.sit, CAT.order, k), { lid: 0.4, talk: 0.6, look: [0.2, 0] });  cat.ring(glow, swing);
// Poses are plain numbers, so they can be blended. Everything is a pure function of what is passed in.
// Also here: catEars / catTail for people, bellModel, redBall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, mesh } from './floatworld.js';
import { glowSprite } from './toonworld.js';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rb = (w, h, d, r = 0.1, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const FUR = 0xff9a2e, DARK = 0xd9640f, CREAM = 0xfff0d6, PINK = 0xff8f9a;

// ---------- poses ----------
// hy = height of the hips, p = pitch of the body (minus = chest up), s = 1 sitting, head = [nod, turn, tilt], F/B = leg swings [left, right], lift = how much each leg is shortened (FL, FR, BL, BR),
// paw = [k, forward-up angle, sideways, elbow, wrist] of the right front paw, tail = [base up, bend up, base turn, bend turn, wag], roll, sq = squash
const base = { hy: 0.93, p: 0, s: 0, head: [0, 0, 0], F: [0, 0], B: [0, 0], lift: [0, 0, 0, 0], paw: [0, -1.75, 0.1, -0.75, 0.9], tail: [0.75, 0.2, 0, 0.05, 0], roll: 0, sq: 1, dy: 0, neck: 0 };
export const CAT = {
  stand: { ...base }, sit: { ...base, hy: 0.44, p: -0.78, s: 1, tail: [-0.1, 0.02, 0.35, 0.42, 0] },
  order: { ...base, hy: 0.44, p: -0.84, s: 1, paw: [1, -1.95, 0.42, -0.85, 1.15], tail: [0.35, 0.2, 0.2, 0.1, 0], head: [-0.06, 0, 0] },
  crouch: { ...base, hy: 0.8, p: 0.3, F: [-0.35, -0.35], B: [0.1, 0.1], head: [0.42, 0, 0], tail: [0.9, 0.12, 0, 0.1, 0], neck: -0.28 },
  loaf: { ...base, hy: 0.42, p: 0.02, s: 0.6, head: [0.05, 0, 0], lift: [0.62, 0.62, 0.5, 0.5], tail: [-0.15, 0.02, 0.5, 0.45, 0] },
  curl: { ...base, hy: 0.42, p: 0.04, s: 0.7, head: [0.5, 0.5, 0.25], lift: [0.7, 0.7, 0.5, 0.5], tail: [-0.15, 0.0, 0.6, 0.5, 0], neck: -0.35 },
  lick: { ...base, hy: 0.44, p: -0.76, s: 1, paw: [1, -1.45, 0.45, -1.5, 0.35], head: [0.32, -0.25, 0.12], tail: [-0.1, 0.02, 0.35, 0.42, 0] },
  stretch: { ...base, hy: 1.0, p: 0.42, F: [-1.0, -1.0], head: [-0.35, 0, 0], tail: [1.2, 0.15, 0, 0, 0] },
};
export function blendCat(a, b, k) { const m = (x, y) => (Array.isArray(x) ? x.map((q, i) => m(q, y[i])) : x + (y - x) * k), o = {}; for (const n in base) o[n] = m(a[n] ?? base[n], b[n] ?? base[n]); return o; }
export const catPose = (a, over) => ({ ...base, ...a, ...over });
// four-beat walk; d = distance walked in cat lengths of stride (size already included by walkCat's caller through `stride`)
export function walkCat(d, { stride = 2.6, run = 0, head = [0, 0, 0] } = {}) {
  const a = d / stride * 2 * PI, A = 0.5 + run * 0.35, leg = (o) => Math.sin(a + o), up = (o) => Math.max(0, Math.cos(a + o)) * (0.24 + run * 0.12), o = run ? [0, 0.6, PI, PI + 0.6] : [0, PI, -PI / 2, PI / 2];
  return { ...base, F: [-leg(o[0]) * A, -leg(o[1]) * A], B: [-leg(o[2]) * A, -leg(o[3]) * A], lift: o.map(up), p: Math.sin(a * (run ? 1 : 2)) * (0.02 + run * 0.12), hy: 0.92 + Math.sin(a * 2) * 0.02 + run * Math.abs(Math.sin(a)) * 0.3, head: [head[0] - Math.sin(a * 2) * 0.03, head[1], head[2] + Math.sin(a) * 0.03], tail: [1.15 - run * 0.5, 0.1, Math.sin(a) * 0.12, Math.sin(a - 1) * 0.07, 0], roll: Math.sin(a) * 0.03 };
}

// ---------- bell ----------
export function bellModel(r = 0.2) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc03a, roughness: 0.22, metalness: 0.55, emissive: 0xffa020, emissiveIntensity: 0.35 }), dk = new THREE.MeshStandardMaterial({ color: 0x4a2a08, roughness: 0.6 });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), gold), band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, r * 0.1, 8, 26), gold), slit = new THREE.Mesh(rb(r * 0.95, r * 0.12, r * 0.2, 0.01, 1), dk), hole = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 10, 8), dk), loop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.24, r * 0.09, 6, 14), gold);
  band.rotation.x = PI / 2; slit.position.set(0, -r * 0.42, r * 0.84); slit.rotation.x = 0.45; hole.position.set(0, -r * 0.2, r * 0.92); loop.position.y = r * 1.12; g.add(s, band, slit, hole, loop); for (const o of g.children) o.castShadow = true; return { group: g, material: gold };
}
// red collar strap that can be opened (for the hand that takes it off): a ring with the bell
export function collar({ r = 0.5, bell = 0.2, color = 0xe02a2a } = {}) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.062, 10, 40), m); t.rotation.x = PI / 2; t.scale.set(1.08, 0.98, 1.7); t.castShadow = true; g.add(t); const b = bellModel(bell), hang = new THREE.Group(); hang.position.set(0, -0.05, r * 1.0 + 0.05); b.group.position.y = -bell * 1.2; hang.add(b.group); g.add(hang); return { group: g, hang, material: b.material, strap: m };
}

// ---------- the cat ----------
export function createCat({ size = 1.35, bell = true, kitten = false, eye = 0xb6e23c, blush = 0 } = {}) {
  const group = new THREE.Group(), pel = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group(), M = { flat: false, rough: 0.78 }; group.add(pel); pel.add(body); body.add(neck); neck.add(head);
  const S = kitten ? size * 0.62 : size, HS = kitten ? 1.22 : 1; group.scale.setScalar(S); neck.position.set(0, 0.3, 1.22); head.scale.setScalar(HS);
  const stripe = (z, w = 0.16, h = 0.5) => [part(rb(0.98, 0.14, w, 0.05), DARK, 0, 0.5, z), part(rb(0.1, h, w, 0.04), DARK, 0.565, 0.24, z), part(rb(0.1, h, w, 0.04), DARK, -0.565, 0.24, z)];
  body.add(mesh([part(rb(1.18, 1.06, 1.95, 0.4, 5), FUR, 0, 0.02, 0.55), part(rb(0.86, 0.5, 1.6, 0.2, 4), CREAM, 0, -0.32, 0.6), part(rb(0.82, 0.78, 0.4, 0.2, 4), CREAM, 0, -0.06, 1.39), ...stripe(0.05), ...stripe(0.42, 0.15, 0.42), ...stripe(0.78, 0.14, 0.36)], M));
  // ---- hind quarters: walking legs, and folded haunches for sitting ----
  const paw = (y, z = 0.05) => part(rb(0.38, 0.24, 0.5, 0.11), CREAM, 0, y, z), B = [], H = [], Fl = [];
  for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(s * 0.36, 0.05, -0.12); g.add(mesh([part(rb(0.44, 0.62, 0.62, 0.18), FUR, 0, -0.16, 0), part(rb(0.34, 0.52, 0.36, 0.12), FUR, 0, -0.56, -0.05), part(rb(0.46, 0.1, 0.4, 0.04), DARK, 0, -0.2, -0.13), paw(-0.86)], M)); pel.add(g); B.push(g);
    const h = new THREE.Group(); h.position.set(s * 0.5, 0, 0.1); h.add(mesh([part(rb(0.42, 0.86, 1.05, 0.2, 4), FUR, 0, 0.0, 0), part(rb(0.45, 0.13, 0.5, 0.05), DARK, 0, 0.16, -0.18, 0.4), part(rb(0.45, 0.13, 0.4, 0.05), DARK, 0, -0.08, -0.26, 0.4), part(rb(0.4, 0.24, 0.86, 0.11), CREAM, s * 0.04, -0.32, 0.52)], M)); pel.add(h); H.push(h);
  }
  // ---- front legs with an elbow and a wrist ----
  for (const s of [1, -1]) { const a = new THREE.Group(), e = new THREE.Group(), w = new THREE.Group(); a.position.set(s * 0.33, -0.18, 1.2); a.add(mesh([part(rb(0.4, 0.64, 0.42, 0.16), FUR, 0, -0.17, 0)], M)); e.position.y = -0.42; e.add(mesh([part(rb(0.35, 0.46, 0.37, 0.13), FUR, 0, -0.14, 0), part(rb(0.37, 0.09, 0.39, 0.04), DARK, 0, -0.08, 0)], M)); w.position.y = -0.34; w.add(mesh([part(rb(0.4, 0.27, 0.48, 0.12), CREAM, 0, -0.06, 0.05)], M)); const pads = mesh([part(rb(0.2, 0.05, 0.16, 0.02), PINK, 0, -0.19, 0.03), ...[-0.12, 0, 0.12].map((x) => part(rb(0.09, 0.05, 0.09, 0.02), PINK, x, -0.19, 0.2))], M); w.add(pads); e.add(w); a.add(e); body.add(a); Fl.push({ a, e, w, pads }); }
  // ---- tail ----
  const T = []; { let p = pel; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 0.18, i ? -0.27 : -0.36); g.add(mesh([part(rb(0.3 - i * 0.008, 0.3 - i * 0.008, 0.36, 0.13), i === 6 ? CREAM : i % 2 ? DARK : FUR, 0, 0, -0.13)], M)); p.add(g); T.push(g); p = g; } }
  // ---- head ----
  const ink = 0x3a1c0c; head.position.set(0, 0.42, 0.2);
  head.add(mesh([part(rb(1.36, 1.02, 1.0, 0.3, 5), FUR, 0, 0.1, 0), part(rb(0.44, 0.44, 0.34, 0.16, 4), FUR, 0.52, -0.12, 0.24), part(rb(0.44, 0.44, 0.34, 0.16, 4), FUR, -0.52, -0.12, 0.24), part(rb(0.64, 0.36, 0.26, 0.15, 4), CREAM, 0, -0.17, 0.46), part(rb(0.17, 0.11, 0.1, 0.045), 0xff6f80, 0, -0.06, 0.6),
    ...[-0.24, 0, 0.24].map((x) => part(rb(0.11, 0.3 - Math.abs(x) * 0.4, 0.5, 0.04), DARK, x, 0.52, 0.24)), ...[-1, 1].flatMap((s) => [part(rb(0.3, 0.08, 0.2, 0.03), DARK, s * 0.62, 0.0, 0.2, 0, 0, s * 0.2), part(rb(0.28, 0.08, 0.2, 0.03), DARK, s * 0.62, -0.16, 0.2, 0, 0, s * 0.02), ...[0.1, -0.06, -0.2].map((r, i) => part(new THREE.CylinderGeometry(0.011, 0.006, 0.62, 4), 0xffffff, s * 0.62, -0.14 - i * 0.07, 0.5, 0, s * 0.25, s * (PI / 2 + r))), part(new THREE.CylinderGeometry(0.018, 0.018, 0.17, 5), ink, s * 0.065, -0.17, 0.6, 0, 0, s * 0.95)])], M));
  const ears = [1, -1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.42, 0.5, -0.02); e.add(mesh([part(new THREE.ConeGeometry(0.33, 0.62, 4), FUR, 0, 0.24, 0, 0, PI / 4, 0, [1, 1, 0.62]), part(new THREE.ConeGeometry(0.2, 0.42, 4), PINK, 0, 0.2, 0.1, 0.06, PI / 4, 0, [1, 1, 0.55])], { flat: true, rough: 0.8 })); e.rotation.z = -s * 0.2; head.add(e); return e; });
  // eyes: discs that sit on the flat face, a lid from above, and a second "happy" arc
  const lit = (c, k = 0.35) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: k }), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshStandardMaterial({ color: 0x120806, roughness: 0.2 }), furM = new THREE.MeshStandardMaterial({ color: FUR, roughness: 0.78 }), inkM = new THREE.MeshStandardMaterial({ color: ink, roughness: 0.7 }), iris = lit(eye);
  const disc = (r, m, z, x = 0, y = 0) => { const o = new THREE.Mesh(new THREE.CircleGeometry(r, 28), m); o.position.set(x, y, z); return o; };
  const eyes = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.335, 0.13, 0.503); head.add(g); const rim = disc(0.225, inkM, 0.002), ir = disc(0.196, iris, 0.006), pu = new THREE.Group(); pu.add(disc(0.165, black, 0)); pu.position.z = 0.011; const h1 = disc(0.056, white, 0.016, -0.06, 0.075), h2 = disc(0.028, white, 0.016, 0.07, -0.07); const lidG = new THREE.Group(), lid = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1), furM), edge = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.035), inkM); lidG.position.z = 0.022; edge.position.z = 0.002; lidG.add(lid, edge);
    const hp = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 18, PI), inkM); hp.position.set(0, -0.06, 0.01); g.add(rim, ir, pu, h1, h2, lidG, hp); return { g, s, rim, ir, pu, h1, h2, lidG, lid, edge, hp }; });
  const mouth = new THREE.Group(), mo = disc(0.15, new THREE.MeshStandardMaterial({ color: 0x5a1210, roughness: 0.6 }), 0), tg = disc(0.09, new THREE.MeshStandardMaterial({ color: 0xff7f88, roughness: 0.6 }), 0.004, 0, -0.06), chin = mesh([part(rb(0.4, 0.14, 0.22, 0.06), CREAM, 0, 0, 0)], M); mouth.position.set(0, -0.31, 0.598); mouth.add(mo, tg); head.add(mouth, chin);
  const tears = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.05, emissive: 0x8fd0ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 })); m.position.set(s * 0.34, -0.12, 0.54); m.visible = false; head.add(m); return m; });
  let col = null, glow = null; if (bell) { col = collar({ r: 0.47, bell: kitten ? 0.23 : 0.2 }); col.group.position.set(0, -0.02, 0.08); neck.add(col.group); glow = glowSprite(col.hang, { color: 0xffb840, size: 2.2, intensity: 1.4, position: [0, -0.24, 0.12] }); glow.material.opacity = 0; }
  const w = V();
  const api = { group, pel, body, neck, head, ears, collar: col, size: S, iris,
    place(x, y, z, ry = 0, rx = 0, rz = 0) { group.position.set(x, y, z); group.rotation.set(rx, ry, rz, 'YXZ'); },
    // face: lid 0..1 (0.45 = smug), pupil 0..1 (0.25 = slit, 1 = big and round), look [x, y] -1..1, happy = closed smiling eyes, talk 0..1, ear [left, right] twitch, wet = shining eyes, tear 0..1 = one drop rolling down
    set(p, { lid = 0, pupil = 0.55, look = [0, 0], happy = false, talk = 0, ear = [0, 0], wet = 0, tear = 0, droop = 0 } = {}) {
      p = p.neck === undefined ? { ...base, ...p } : p; const q = p.sq; pel.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); pel.position.set(0, p.hy + p.dy, -0.6); body.rotation.set(p.p, 0, p.roll); neck.rotation.set(-p.p, 0, -p.roll); neck.position.y = 0.3 + p.neck; head.rotation.set(p.head[0], p.head[1], p.head[2], 'YXZ');
      const s = p.s; B.forEach((g, i) => { g.visible = s < 0.6; g.rotation.x = p.B[i]; g.scale.y = Math.max(0.2, ((p.hy + 0.05) / 0.98) * (1 - p.lift[2 + i]) / Math.max(0.6, Math.cos(p.B[i]))); }); H.forEach((g) => { const k = Math.min(1, Math.max(0, (s - 0.25) / 0.35)); g.visible = k > 0.02; g.scale.setScalar(Math.max(0.01, k)); g.position.y = 0.43 - p.hy + 0.02; });
      const c = Math.cos(p.p), n = Math.sin(p.p), shY = p.hy + (-0.18 * c - 1.2 * n), len = 0.93;
      Fl.forEach(({ a, e, w: wr, pads }, i) => { const k = i === 1 ? p.paw[0] : 0, sw = p.F[i], sy = Math.min(1.45, Math.max(0.2, shY / len * (1 - p.lift[i]) / Math.max(0.55, Math.cos(sw)))), m = (x, y) => x + (y - x) * k; a.rotation.set(m(-p.p + sw, -p.p + p.paw[1]), 0, m(0, -p.paw[2])); a.scale.y = m(sy, 1.12); e.rotation.x = m(0, p.paw[3]); wr.rotation.x = m(p.lift[i] * 1.6 - sw * 0.6, p.paw[4]); pads.visible = k > 0.1; });
      T.forEach((g, i) => { const f = i / 6; g.rotation.set(i ? p.tail[1] : p.tail[0], (i ? p.tail[3] : p.tail[2]) + p.tail[4] * f, 0); });
      eyes.forEach((e) => { const op = !happy; for (const o of [e.rim, e.ir, e.pu, e.h1, e.h2]) o.visible = op; e.hp.visible = happy; e.lidG.visible = op && lid > 0.02; const h = lid * 0.45; e.lid.scale.y = Math.max(0.001, h + 0.03); e.lid.position.y = 0.24 - h / 2 + 0.0; e.edge.position.y = 0.228 - h; e.lidG.rotation.z = 0; const px = Math.min(1, 0.22 + pupil * 0.78); e.pu.scale.set(px * (0.9 + wet * 0.12), 0.85 + 0.2 * pupil, 1); e.pu.position.set(look[0] * 0.05, look[1] * 0.05, 0.011); e.h1.scale.setScalar(1 + wet * 0.55); e.h2.scale.setScalar(1 + wet * 1.3); e.h1.position.set(-0.06 + look[0] * 0.03, 0.075 + look[1] * 0.03, 0.016); });
      ears.forEach((e, i) => { const sg = i ? -1 : 1; e.rotation.set(-droop * 0.25, 0, -sg * (0.2 + droop * 0.75) + ear[i] * 0.35 * -sg); }); mo.scale.set(0.75 + talk * 0.5, Math.max(0.001, talk * 1.15), 1); tg.scale.set(1, Math.max(0.001, talk * 0.8), 1); mouth.visible = talk > 0.03; mouth.position.y = -0.3 - talk * 0.07; chin.position.set(0, -0.39 - talk * 0.2, 0.47);
      tears.forEach((m, i) => { const k = Math.max(0, tear - i * 0.12); m.visible = k > 0 && k < 1; m.position.y = -0.08 - k * 0.34; m.scale.set(1, 1.25, 0.7); }); },
    // bell: k = glow 0..1+, sw = swing in radians
    ring(k = 0, sw = 0) { if (!col) return; col.hang.rotation.set(0, 0, sw); col.material.emissiveIntensity = 0.3 + k * 2.2; glow.material.opacity = Math.min(1, k) * 0.7; glow.scale.setScalar(1.0 + k * 1.1); },
    wear(on) { if (col) col.group.visible = on; },
    at(part = head, x = 0, y = 0, z = 0) { group.updateMatrixWorld(true); return w.set(x, y, z).applyMatrix4(part.matrixWorld).clone(); }, bellAt() { return col ? api.at(col.hang, 0, -0.24, 0) : api.at(neck); }, pawAt() { return api.at(Fl[1].w, 0, -0.1, 0.1); } };
  api.set(CAT.sit); return api;
}

// ---------- cat parts for people ----------
// ears for a head: hs = head size, y = where the top of the hair is. pop(k) 0..1 grows them with a bounce; twitch turns them.
export function catEars({ hs = 1.24, y = hs * 1.08, spread = 0.31, color = FUR, inner = PINK, scale = 1 } = {}) {
  const g = new THREE.Group(), e = [1, -1].map((s) => { const q = new THREE.Group(); q.position.set(s * hs * spread, y - 0.12, 0.02); q.add(mesh([part(new THREE.ConeGeometry(hs * 0.3, hs * 0.62, 4), color, 0, hs * 0.26, 0, 0, PI / 4, 0, [1, 1, 0.6]), part(new THREE.ConeGeometry(hs * 0.19, hs * 0.42, 4), inner, 0, hs * 0.22, hs * 0.085, 0.05, PI / 4, 0, [1, 1, 0.5])], { flat: true, rough: 0.8 })); g.add(q); return q; });
  const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2));
  return { group: g, pop(k, tw = [0, 0]) { g.visible = k > 0.001; e.forEach((q, i) => { const s = i ? -1 : 1, b = back(k) * scale; q.scale.set(Math.max(0.001, b), Math.max(0.001, b * (1 + 0.5 * Math.sin(Math.min(1, k) * PI))), Math.max(0.001, b)); q.rotation.set(tw[i] * 0.2, 0, -s * (0.16 + tw[i] * 0.4)); }); } };
}
export function catTail({ size = 1, color = FUR, dark = DARK } = {}) {
  const g = new THREE.Group(), L = []; let p = g; for (let i = 0; i < 7; i++) { const q = new THREE.Group(); q.position.z = i ? -0.27 : 0; q.add(mesh([part(rb(0.3, 0.3, 0.36, 0.12), i === 6 ? CREAM : i % 2 ? dark : color, 0, 0, -0.13)], { flat: false })); p.add(q); L.push(q); p = q; }
  return { group: g, set(k, t = 0, amp = 1) { g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001, k * size)); L.forEach((q, i) => q.rotation.set(i ? 0.2 : 0.2, Math.sin(t * 5 - i * 0.7) * 0.16 * amp, 0)); } };
}
// the red ball: rubber with a cream band, a bit worn
export function redBall({ r = 0.62, worn = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e3222a'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#ffeccd'; x.fillRect(0, 108, 512, 40); x.fillStyle = '#c8141c'; x.fillRect(0, 100, 512, 8); x.fillRect(0, 148, 512, 8);
  let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); if (worn) { for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? '90,20,20' : '255,190,170'},${0.12 + rnd() * 0.25})`; x.lineWidth = 1 + rnd() * 2.5; x.beginPath(); const a = rnd() * 512, b = rnd() * 256; x.moveTo(a, b); x.lineTo(a + (rnd() - 0.5) * 50, b + (rnd() - 0.5) * 26); x.stroke(); } }
  x.fillStyle = '#e3222a'; x.save(); x.translate(128, 128); for (const [px, py, pr] of [[0, 5, 10], [-11, -6, 5], [0, -11, 5], [11, -6, 5]]) { x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); } x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 })); m.castShadow = m.receiveShadow = true; m.userData.r = r; return m;
}
