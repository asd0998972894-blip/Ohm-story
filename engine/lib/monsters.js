// Monsters for OHM STORY in the Toon World style (low-poly, flat-shaded facets, glowing eyes and cores).
// Every monster is pure-function-of-time: call update(t, params) every frame. No Math.random(): seeded rng only.
//
//   dragon(scene, { scale })  ancient black dragon: huge wings, red eyes, purple magic core under the chest scales.
//     update(t, { spread, flap, roar, core, collapse, look })   (all 0..1 except look = head yaw in radians)
//     d.coreWorld(target)  world position of the core (aim a scan beam / sword at it)
//     d.headWorld(target)  world position of the head
// The dragon faces +z. Its feet stand on y = 0 of its root. Units: Ohm is 5.7 tall; with scale 1 the dragon's
// head is about 28 units up when roaring, scale 1.6 makes it ~8x Ohm's height.
import * as THREE from 'three';
import { lerp, clamp01, ease } from './actions.js';
import { rng } from './stage.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0.05, flatShading: true,
  emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide });
function blob(r, m, sx = 1, sy = 1, sz = 1, detail = 1) {
  const x = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), m); x.scale.set(sx, sy, sz); x.castShadow = true; x.receiveShadow = true; return x;
}
function cone(r, h, m, seg = 5) { const geo = new THREE.ConeGeometry(r, h, seg); geo.translate(0, h / 2, 0); const x = new THREE.Mesh(geo, m); x.castShadow = true; return x; }
// a cylinder "bone" between two points (unit cylinder, re-aimed each frame)
const UP = V(0, 1, 0), FWD = V(0, 0, 1), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();
function aim(mesh, a, b, r) {
  tmpV.subVectors(b, a); const len = Math.max(1e-4, tmpV.length());
  mesh.position.copy(a).addScaledVector(tmpV, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, tmpV.multiplyScalar(1 / len));
  mesh.scale.set(r, len, r);
}
let glowTexCache = null;
function glowTex() {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (glowTexCache = new THREE.CanvasTexture(c));
}
function glow(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(color), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }));
  s.scale.set(size, size, 1); s.userData.base = new THREE.Color(color); return s;
}
const bez = (a, c, b, k, out) => out.set(
  (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * c.x + k * k * b.x,
  (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * c.y + k * k * b.y,
  (1 - k) * (1 - k) * a.z + 2 * (1 - k) * k * c.z + k * k * b.z);

// ---------------------------------------------------------------- ancient black dragon
export function dragon(scene, { scale = 1.6, seed = 7, scales = 0x1c1a24, belly = 0x4a3c48, spike = 0x0e0d13, membrane = 0x3a1a32,
  horn = 0xd9caa4, eye = 0xff2a14, coreColor = 0xb24bff } = {}) {
  const r = rng(seed);
  const M = {
    scales: flat(scales, { rough: 0.55, metal: 0.25 }), scales2: flat(new THREE.Color(scales).offsetHSL(0.02, 0.05, 0.04).getHex(), { rough: 0.6, metal: 0.2 }),
    belly: flat(belly, { rough: 0.75 }), spike: flat(spike, { rough: 0.5, metal: 0.3 }), horn: flat(horn, { rough: 0.6 }),
    membrane: flat(membrane, { rough: 0.85, side: THREE.DoubleSide }), bone: flat(0x15131b, { rough: 0.6 }),
    claw: flat(0xcfc3a0, { rough: 0.5 }), teeth: flat(0xf2ead2, { rough: 0.4 }),
    eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(eye).multiplyScalar(3), toneMapped: false }),
    mouth: flat(0x5a0a10, { emissive: 0xff3a10, ei: 0.0 }),
    core: new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor).multiplyScalar(2.5), toneMapped: false }),
  };
  const root = new THREE.Group(); root.scale.setScalar(scale); scene.add(root);
  const body = new THREE.Group(); body.position.y = 7; root.add(body);

  // ---- torso: chest high at the front, tapering to the hips ----
  body.add(blob(1, M.scales, 5.2, 4.5, 5.8).translateZ(1.6));          // chest
  body.add(blob(1, M.scales2, 4.6, 4.0, 5.2).translateZ(-3.2).translateY(-0.2)); // belly/hips
  body.add(blob(1, M.scales, 3.6, 3.2, 3.6).translateZ(-7).translateY(0.2));    // hip bulge
  // shoulder humps where the wings attach
  for (const s of [-1, 1]) body.add(blob(1, M.scales2, 2.0, 1.8, 2.4).translateX(s * 3.4).translateY(2.4).translateZ(2.6));
  // belly plates (lighter, segmented) along the underside
  for (let i = 0; i < 7; i++) {
    const z = 5.6 - i * 1.65, y = -3.1 + Math.abs(i - 2.5) * 0.12, w = 3.6 - Math.abs(i - 2) * 0.28;
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 1.5), M.belly); p.position.set(0, y + (i < 3 ? 0.6 - i * 0.25 : 0), z); p.rotation.x = i < 3 ? 0.5 - i * 0.16 : 0;
    p.castShadow = true; body.add(p);
  }
  // ---- magic core under the chest scales: glowing sphere seen through gaps between crossed plates ----
  const core = new THREE.Group(); core.position.set(0, -0.6, 6.1); body.add(core);
  const coreBall = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), M.core); core.add(coreBall);
  const coreGlow = glow(coreColor, 4); coreGlow.position.z = 0.6; core.add(coreGlow);
  const coreLight = new THREE.PointLight(coreColor, 0, 30, 1.6); coreLight.position.z = 1.5; core.add(coreLight);
  // armour scales crossing over the core (dark, leave thin glowing gaps)
  [[0.78, -0.18], [-0.78, 0.18]].forEach(([y, rx]) => {
    const sc = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 0.55), M.belly); sc.position.set(0, y, 1.05); sc.rotation.set(rx, 0, 0); sc.castShadow = true; core.add(sc);
  });

  // ---- dorsal spikes along the back ----
  for (let i = 0; i < 9; i++) {
    const z = 4.5 - i * 1.6, h = 1.8 + Math.sin((i / 8) * Math.PI) * 1.4;
    const c = cone(0.55, h, M.spike, 4); c.position.set(0, 3.6 - Math.abs(z + 1) * 0.08, z); c.rotation.x = -0.45; body.add(c);
  }

  // ---- legs (static pose, splay outward when collapsing) ----
  const legs = [];
  const limb = (m, rad) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1, 7), m); x.castShadow = true; x.scale.setScalar(rad); return x; };
  for (const [s, z, front] of [[-1, 4.2, 1], [1, 4.2, 1], [-1, -5.2, 0], [1, -5.2, 0]]) {
    const g = new THREE.Group(); g.position.set(s * 3.4, -0.4, z); body.add(g);
    const thick = front ? 1.6 : 2.0;
    const hip = V(0, 0, 0), knee = V(s * 1.6, -3.6, front ? 1.6 : -1.4), foot = V(s * 1.4, -6.6, front ? 2.4 : 0.6);
    const up = limb(M.scales, 1); aim(up, hip, knee, thick); g.add(up);
    const lo = limb(M.scales2, 1); aim(lo, knee, foot, thick * 0.75); g.add(lo);
    g.add(blob(1, M.scales, thick * 1.25, thick * 1.1, thick * 1.25).translateX(knee.x).translateY(knee.y).translateZ(knee.z));
    const paw = blob(1, M.scales2, 1.5, 0.7, 1.9); paw.position.copy(foot).add(V(0, -0.2, 0.6)); g.add(paw);
    for (let c = -1; c <= 1; c++) { const cl = cone(0.28, 1.2, M.claw, 4); cl.position.set(foot.x + c * 0.7, foot.y - 0.5, foot.z + 2.2); cl.rotation.x = Math.PI / 2 + 0.3; g.add(cl); }
    legs.push({ g, s, front });
  }

  // ---- tail: chain of segments that sways, spikes on top, spade tip ----
  const tailSegs = [];
  for (let i = 0; i < 11; i++) {
    const rad = 2.2 * (1 - i / 12) + 0.25;
    const seg = new THREE.Group(); body.add(seg);
    seg.add(blob(1, i % 2 ? M.scales2 : M.scales, rad, rad * 0.85, 1.5, 1));
    if (i % 2 === 0) { const c = cone(rad * 0.4, rad * 1.1, M.spike, 4); c.position.y = rad * 0.7; c.rotation.x = -0.6; seg.add(c); }
    tailSegs.push(seg);
  }
  const spade = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 4), M.spike); spade.rotation.x = -Math.PI / 2; spade.scale.set(1, 1, 0.35); tailSegs[10].add(spade); spade.position.z = -1.6;

  // ---- neck + head ----
  const neckSegs = [];
  for (let i = 0; i < 12; i++) {
    const rad = 2.5 - i * 0.09;
    const seg = new THREE.Group(); body.add(seg);
    seg.add(blob(1, i % 2 ? M.scales2 : M.scales, rad, rad, 1.7, 1));
    const sp = cone(0.4, 1.4 - i * 0.05, M.spike, 4); sp.position.set(0, rad * 0.85, 0); sp.rotation.x = -0.55; seg.add(sp);
    if (i % 2) { const pl = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.9, 0.3, 1.6), M.belly); pl.position.y = -rad * 0.86; seg.add(pl); }   // throat plates
    neckSegs.push(seg);
  }
  const head = new THREE.Group(); head.scale.setScalar(1.35); body.add(head);
  const skull = new THREE.Group(); head.add(skull);
  skull.add(blob(1, M.scales, 1.9, 1.5, 2.1));                                  // cranium
  const snout = blob(1, M.scales2, 1.35, 0.95, 2.4); snout.position.set(0, -0.15, 2.6); skull.add(snout);
  for (const s of [-1, 1]) {                                                   // brow ridges over the eyes
    const br = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 1.4), M.scales); br.position.set(s * 1.05, 0.85, 1.25); br.rotation.set(0.2, s * 0.35, s * -0.35); br.castShadow = true; skull.add(br);
  }
  // horns: two big swept-back horns + smaller ones along the jaw line
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(s * 1.1, 0.9, -0.8); skull.add(h);
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i < 5; i++) {
      const rr = 0.55 * (1 - i / 5.5);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.8, rr, 1.2, 6), M.horn); seg.castShadow = true;
      const a = 0.9 + i * 0.22;
      seg.position.set(px, py, pz); seg.rotation.set(-a, 0, s * -0.25); h.add(seg);
      px += s * 0.22; py += Math.cos(a) * 1.05; pz -= Math.sin(a) * 1.05;
    }
    const tip = cone(0.12, 0.8, M.horn, 5); tip.position.set(px, py, pz); tip.rotation.set(-(0.9 + 5 * 0.22), 0, s * -0.25); h.add(tip);
    for (let i = 0; i < 3; i++) { const c = cone(0.22, 0.9 - i * 0.15, M.spike, 4); c.position.set(s * 1.55, -0.6 + i * 0.1, 0.4 - i * 0.9); c.rotation.set(-1.2, 0, s * -0.9); skull.add(c); }
  }
  // eyes: glowing red slits + halo sprites
  const eyeSprites = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.3), M.eye); e.position.set(s * 1.05, 0.48, 1.85); e.rotation.set(0, s * 0.45, s * -0.2); skull.add(e);
    const g = glow(eye, 2.6); g.position.set(s * 1.1, 0.5, 2.05); skull.add(g); eyeSprites.push(g);
  }
  const eyeLight = new THREE.PointLight(eye, 6, 14, 1.8); eyeLight.position.set(0, 0.6, 3.2); skull.add(eyeLight);
  // upper teeth
  for (let i = 0; i < 7; i++) { const t = cone(0.13, 0.5, M.teeth, 4); const z = 1.4 + i * 0.5; t.position.set(i % 2 ? 0.95 : -0.95, -0.85, z); t.rotation.x = Math.PI; skull.add(t); }
  const mouthIn = blob(1, M.mouth, 1.1, 0.35, 2.0); mouthIn.position.set(0, -0.85, 2.3); skull.add(mouthIn);
  // lower jaw on a hinge
  const jaw = new THREE.Group(); jaw.position.set(0, -0.8, 0.2); head.add(jaw);
  const jawMesh = blob(1, M.scales2, 1.25, 0.5, 2.6); jawMesh.position.set(0, -0.2, 2.2); jaw.add(jawMesh);
  for (let i = 0; i < 6; i++) { const t = cone(0.12, 0.45, M.teeth, 4); t.position.set(i % 2 ? 0.85 : -0.85, 0.25, 1.2 + i * 0.55); jaw.add(t); }
  const breathGlow = glow(0xff5a20, 5); breathGlow.position.set(0, -0.6, 3.6); head.add(breathGlow);

  // ---- wings: bones + membrane rebuilt every frame from the spread / flap pose ----
  const wings = [];
  const finger = (m) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), m); x.castShadow = true; return x; };
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 3.6, 3.0, 2.4); body.add(g);
    const inner = new THREE.Group(); inner.scale.x = s; g.add(inner);       // mirror: build the right wing, flip for the left
    const arm = finger(M.bone), fore = finger(M.bone), fingers = [0, 1, 2, 3].map(() => finger(M.bone));
    inner.add(arm, fore, ...fingers);
    const claw = cone(0.3, 1.2, M.claw, 4); inner.add(claw);
    // membrane: 5 fans with scalloped trailing edges = 10 triangles + the inner panel to the body
    const geo = new THREE.BufferGeometry(); const pos = new Float32Array(14 * 9);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mem = new THREE.Mesh(geo, M.membrane); mem.castShadow = true; mem.receiveShadow = true; mem.frustumCulled = false; inner.add(mem);
    wings.push({ g, inner, arm, fore, fingers, claw, geo, pos, s, mem });
  }
  // wing key shapes (right wing, local: x out, y up, z forward)
  const FOLD = { wrist: V(2.2, 3.6, -4.5), tips: [V(3.4, 5.0, -12.5), V(3.4, 2.8, -13.5), V(3.0, 0.6, -12.5), V(2.4, -0.6, -9.5)] };
  const OPEN = { wrist: V(11, 7.5, -1.2), tips: [V(24, 15, -3.5), V(27, 5.5, -6), V(23, -3.5, -8.5), V(14, -6.5, -10)] };
  const BODY_PT = V(-2.0, -3.0, -11), ELBOW_F = V(1.5, 1.2, -1.5), ELBOW_O = V(5.5, 1.8, -0.5);
  const tmp = { w: V(), e: V(), tips: [V(), V(), V(), V()], m: V() };

  function updateWing(w, spread, flapA, droop) {
    const k = ease.inOut(clamp01(spread));
    tmp.w.lerpVectors(FOLD.wrist, OPEN.wrist, k); tmp.e.lerpVectors(ELBOW_F, ELBOW_O, k);
    for (let i = 0; i < 4; i++) tmp.tips[i].lerpVectors(FOLD.tips[i], OPEN.tips[i], k);
    // droop: whole wing sags to the ground (collapse)
    if (droop > 0) { tmp.w.y -= droop * 6; tmp.e.y -= droop * 2; tmp.tips.forEach((p, i) => { p.y -= droop * (10 + i * 2); }); }
    w.g.rotation.set(0, 0, w.s * flapA);
    const O = V(0, 0, 0);
    aim(w.arm, O, tmp.e, 0.55); aim(w.fore, tmp.e, tmp.w, 0.42);
    tmp.tips.forEach((p, i) => aim(w.fingers[i], tmp.w, p, 0.22 - i * 0.02));
    w.claw.position.copy(tmp.w); w.claw.rotation.set(0, 0, -0.6);
    // membrane triangles
    let o = 0; const P = w.pos;
    const tri = (a, b, c) => { P.set([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], o); o += 9; };
    const scallop = (a, b) => tmp.m.copy(a).add(b).multiplyScalar(0.5).lerp(tmp.w, 0.22);
    for (let i = 0; i < 3; i++) { const mid = scallop(tmp.tips[i], tmp.tips[i + 1]).clone(); tri(tmp.w, tmp.tips[i], mid); tri(tmp.w, mid, tmp.tips[i + 1]); }
    const mid2 = scallop(tmp.tips[3], BODY_PT).clone(); tri(tmp.w, tmp.tips[3], mid2); tri(tmp.w, mid2, BODY_PT);
    tri(O, tmp.e, BODY_PT); tri(tmp.e, tmp.w, BODY_PT);
    tri(O, tmp.e, tmp.w);                                                  // small leading-edge panel
    for (; o < P.length; o += 9) P.fill(0, o, o + 9);
    w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals(); w.geo.computeBoundingSphere();
  }

  const A = V(), C = V(), B = V(), p = V(), q = V();
  const coreBase = new THREE.Color(coreColor).multiplyScalar(2.5), eyeBase = new THREE.Color(eye).multiplyScalar(3);
  let state = {};
  function update(t, { spread = 1, flap = 0, roar = 0, core: coreOn = 0.35, collapse = 0, look = 0, breath = 0 } = {}) {
    const col = ease.inOut(clamp01(collapse));
    const br = Math.sin(t * 1.6) * 0.18 * (1 - col);
    body.position.y = 7 + br - col * 4.8;
    body.rotation.x = -roar * 0.08 + col * 0.06;
    body.rotation.z = col * 0.12;
    // legs splay when the body sinks
    legs.forEach((L) => { L.g.rotation.z = L.s * col * 0.9; L.g.rotation.x = (L.front ? -1 : 1) * col * 0.4; });
    // neck curve: base at the chest, head up high (raised more when roaring, on the ground when collapsed)
    A.set(0, 2.0, 5.6);
    C.set(Math.sin(t * 0.7) * 0.6 + look * 3, lerp(6.0 + roar * 2.0, 2.5, col), lerp(13.5 - roar * 1.5, 12, col));
    B.set(look * 6 + Math.sin(t * 0.9) * 0.5, lerp(12.0 + roar * 3.5 + br * 2, -3.2, col), lerp(16.0 - roar * 2.5, 19, col));
    for (let i = 0; i < neckSegs.length; i++) {
      const k = (i + 0.5) / neckSegs.length;
      bez(A, C, B, k, p); bez(A, C, B, Math.min(1, k + 0.05), q);
      neckSegs[i].position.copy(p); neckSegs[i].quaternion.setFromUnitVectors(FWD, q.sub(p).normalize());
    }
    head.position.copy(B);
    head.rotation.set(lerp(-roar * 0.75 + 0.15 + Math.sin(t * 1.1) * 0.04, 0.35, col), look + Math.sin(t * 0.6) * 0.05, col * 0.5);
    jaw.rotation.x = roar * 0.75 + col * 0.12;
    M.mouth.emissiveIntensity = roar * 0.8 + breath * 2.5;
    breathGlow.material.color.copy(breathGlow.userData.base).multiplyScalar(breath * 2.2); breathGlow.visible = breath > 0.01;
    // tail sways
    let tp = V(0, 0.4, -9.2), dir = V(0, -0.1, -1).normalize();
    for (let i = 0; i < tailSegs.length; i++) {
      const sw = Math.sin(t * 1.3 - i * 0.45) * 0.16 * (1 - col * 0.8);
      dir.applyAxisAngle(UP, sw * 0.6); dir.y = lerp(-0.12, -0.35, i / 10) * (1 - col) + (i < 3 ? 0 : 0.02) - col * 0.05;
      dir.normalize();
      tailSegs[i].position.copy(tp); tailSegs[i].quaternion.setFromUnitVectors(FWD, tmpV.copy(dir).negate());
      tp = tp.clone().addScaledVector(dir, 1.55);
      if (tp.y < -6.4 + col * 4.8) tp.y = -6.4 + col * 4.8;            // keep the tail on the ground
    }
    // wings
    const flapA = flap * Math.sin(t * 5.2) * 0.35 - flap * 0.05;
    wings.forEach((w) => updateWing(w, spread * (1 - col * 0.7), flapA, col));
    // eyes + core
    const eyeK = 1 - col * 0.95;
    M.eye.color.copy(eyeBase).multiplyScalar(eyeK); eyeSprites.forEach((g) => g.material.color.copy(g.userData.base).multiplyScalar(eyeK * (0.85 + 0.15 * Math.sin(t * 7))));
    eyeLight.intensity = 6 * eyeK;
    const pulse = 0.8 + 0.2 * Math.sin(t * 4.5);
    M.core.color.copy(coreBase).multiplyScalar(Math.max(0.05, coreOn * pulse));
    coreGlow.material.color.copy(coreGlow.userData.base).multiplyScalar(coreOn * pulse * 1.6); coreGlow.scale.setScalar(2 + coreOn * 6);
    coreLight.intensity = coreOn * pulse * 25;
    state = { roar, collapse: col };
  }
  update(0);
  return {
    root, body, head, core, update,
    coreWorld: (out = V()) => core.getWorldPosition(out),
    headWorld: (out = V()) => head.getWorldPosition(out),
    mouthWorld: (out = V()) => head.localToWorld(out.set(0, -0.6, 4.2)),
    get state() { return state; },
  };
}

// ---------------------------------------------------------------- stone golem (dungeon boss, rank A)
// Blocky mossy stone body, glowing cyan rune cracks, a glowing magic core in the chest (its weak point).
// update(t, { smash, step, core, hurt, collapse })   smash 0..1 raises both fists then slams; core 0..1 glow
// g.coreWorld(v), g.fistWorld(v) ; faces +z ; feet on y = 0 ; ~3x Ohm's height at scale 1
export function golem(scene, { scale = 1, stone = 0x7a7484, moss = 0x4a7a3a, rune = 0x48e0ff, coreColor = 0xff8a2a, seed = 3 } = {}) {
  const r = rng(seed);
  const M = {
    stone: flat(stone, { rough: 0.95 }), dark: flat(new THREE.Color(stone).multiplyScalar(0.7).getHex(), { rough: 0.95 }), moss: flat(moss, { rough: 1 }),
    rune: new THREE.MeshBasicMaterial({ color: new THREE.Color(rune).multiplyScalar(2), toneMapped: false }),
    core: new THREE.MeshBasicMaterial({ color: new THREE.Color(coreColor).multiplyScalar(2.5), toneMapped: false }),
    eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(rune).multiplyScalar(3), toneMapped: false }),
  };
  const rock = (w, h, d, m = M.stone) => { const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.12; p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 + (r() - 0.5) * 0.08), p.getZ(i) * k); }
    g.computeVertexNormals(); const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };
  const root = new THREE.Group(); root.scale.setScalar(scale); scene.add(root);
  const hips = new THREE.Group(); hips.position.y = 6; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(rock(7, 6, 4.4).translateY(3.4));
  torso.add(rock(5, 2, 3.6, M.dark).translateY(0.4));
  torso.add(rock(7.4, 1.2, 4.8, M.moss).translateY(6.5));                         // moss on the shoulders
  // rune cracks + chest core
  for (const [x, y, rz, l] of [[-2, 4.5, 0.6, 2.2], [2.2, 2.4, -0.5, 1.8], [-1.6, 1.8, -0.9, 1.5], [1.4, 5.2, 0.9, 1.6]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(l, 0.14, 0.1), M.rune); c.position.set(x, y, 2.25); c.rotation.z = rz; torso.add(c);
  }
  const core = new THREE.Group(); core.position.set(0, 3.6, 2.2); torso.add(core);
  core.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), M.core));
  const coreGlow = glow(coreColor, 4); coreGlow.position.z = 0.5; core.add(coreGlow);
  const coreLight = new THREE.PointLight(coreColor, 10, 18, 1.6); coreLight.position.z = 1.2; core.add(coreLight);
  const head = new THREE.Group(); head.position.set(0, 6.6, 0.8); torso.add(head);
  head.add(rock(2.8, 2.2, 2.6).translateY(1.0));
  head.add(rock(3.2, 0.8, 2.9, M.dark).translateY(2.1));                          // brow slab
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 0.1), M.eye); e.position.set(s * 0.7, 1.35, 1.32); head.add(e); }
  const eyeGlow = glow(rune, 3); eyeGlow.position.set(0, 1.35, 1.6); head.add(eyeGlow);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 4.4, 5.6, 0); torso.add(sh);
    sh.add(rock(2.6, 2.4, 2.8, M.dark));
    sh.add(rock(2.0, 3.6, 2.2).translateY(-2.6));
    const el = new THREE.Group(); el.position.y = -4.4; sh.add(el);
    el.add(rock(2.2, 3.2, 2.4).translateY(-1.6));
    const fist = rock(3.0, 2.6, 3.0, M.dark); fist.position.y = -3.9; el.add(fist);
    const rn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, 0.1), M.rune); rn.position.set(0, -1.6, 1.22); el.add(rn);
    arms.push({ sh, el, fist, s });
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * 2.0, 0, 0); hips.add(hp);
    hp.add(rock(2.6, 3.4, 2.8).translateY(-1.8));
    const kn = new THREE.Group(); kn.position.y = -3.4; hp.add(kn);
    kn.add(rock(2.8, 2.6, 3.4, M.dark).translateY(-1.3));
    legs.push({ hp, kn, s });
  }
  // dust burst on the slam
  const dust = []; for (let i = 0; i < 10; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + r() * 0.6, 0), M.dark); d.visible = false; root.add(d); dust.push({ d, a: r() * Math.PI * 2, v: 3 + r() * 5, up: 4 + r() * 5 }); }
  function update(t, { smash = 0, smashT = 0, walk = 0, core: coreOn = 0.6, hurt = 0, collapse = 0, lookYaw = 0, swing = 0 } = {}) {
    const raise = smash < 0.6 ? ease.out(smash / 0.6) : 1 - ease.in((smash - 0.6) / 0.4);
    const col = ease.inOut(clamp01(collapse));
    hips.position.y = 6 - col * 4.2 + Math.sin(t * 1.4) * 0.08 + (smash > 0.6 && smash < 1 ? -0.4 : 0);
    torso.rotation.set(-raise * 0.25 + (smash > 0.6 ? 0.35 * Math.sin(Math.PI * (smash - 0.6) / 0.4) : 0) + hurt * -0.2 + col * 0.5, lookYaw + swing * 0.6, Math.sin(t * 0.9) * 0.03 + hurt * 0.1);
    arms.forEach(({ sh, el, s }) => {
      sh.rotation.set(-raise * 2.6 + Math.sin(t * 1.2 + s) * 0.05 - swing * 1.2 * (s > 0 ? 1 : 0.2), 0, s * (0.15 + raise * 0.2) + col * s * 0.5);
      el.rotation.set(-raise * 0.4 - 0.2, 0, 0);
    });
    const wk = Math.sin(t * 3) * 0.35 * walk;
    legs.forEach(({ hp, kn, s }, i) => { hp.rotation.x = (i ? wk : -wk) - col * 1.1; kn.rotation.x = Math.max(0, (i ? -wk : wk)) * 0.8 + col * 1.6; });
    head.rotation.set(-raise * 0.2 + col * 0.5, Math.sin(t * 0.5) * 0.1, 0);
    const pulse = 0.8 + 0.2 * Math.sin(t * 5);
    M.core.color.set(coreColor).multiplyScalar(2.5 * Math.max(0.1, coreOn) * pulse); coreGlow.material.color.set(coreColor).multiplyScalar(coreOn * pulse * 1.4); coreLight.intensity = coreOn * 14 * pulse;
    M.eye.color.set(rune).multiplyScalar(3 * (1 - col)); eyeGlow.material.color.set(rune).multiplyScalar(1.5 * (1 - col));
    const dk = smash > 0.62 ? clamp01((smash - 0.62) / 0.38) : 0;
    dust.forEach((p) => { p.d.visible = dk > 0 && dk < 1; const dd = p.v * dk * 2; p.d.position.set(Math.cos(p.a) * dd, Math.max(0.3, p.up * dk * (1 - dk) * 3), 6 + Math.sin(p.a) * dd); });
  }
  update(0);
  return { root, update, coreWorld: (o = V()) => core.getWorldPosition(o), headWorld: (o = V()) => head.getWorldPosition(o), fistWorld: (o = V(), s = 1) => arms[s > 0 ? 1 : 0].fist.getWorldPosition(o) };
}

// ---------------------------------------------------------------- small dungeon monsters (montage)
// slime: bouncy translucent jelly with eyes. update(t, { hop, squash, pop }) pop 0..1 bursts it into sparkles.
export function slime(scene, { color = 0x5ae05a, scale = 1 } = {}) {
  const root = new THREE.Group(); root.scale.setScalar(scale); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const jm = new THREE.MeshStandardMaterial({ color, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85, emissive: color, emissiveIntensity: 0.25 });
  const blobM = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), jm); blobM.scale.set(1, 0.75, 1); blobM.position.y = 1.2; blobM.castShadow = true; body.add(blobM);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x101010 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), eyeM); e.scale.set(1, 1.5, 0.6); e.position.set(s * 0.5, 1.5, 1.45); body.add(e); }
  const parts = []; for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), jm); p.visible = false; root.add(p); parts.push([p, i * 2.399, 2 + (i % 4)]); }
  return { root, update(t, { hop = 1, pop = 0 } = {}) {
    const ph = (t * 1.6) % 1, h = hop * Math.sin(Math.PI * ph) * 1.4, sq = ph < 0.12 || ph > 0.9 ? 0.75 : 1.08;
    body.position.y = h; body.scale.set(2 - sq, sq, 2 - sq); body.visible = pop < 0.05;
    parts.forEach(([p, a, v]) => { p.visible = pop > 0.05 && pop < 1; p.position.set(Math.cos(a) * v * pop, 1 + Math.sin(a * 3) * v * pop * 0.6 + pop * 2, Math.sin(a) * v * pop); });
  } };
}
// bat: dark winged critter that swoops. update(t, { flap, pop })
export function bat(scene, { scale = 1, color = 0x3a2a4a, eye = 0xff3a3a } = {}) {
  const root = new THREE.Group(); root.scale.setScalar(scale); scene.add(root);
  const bm = flat(color, { rough: 0.7 }), wm = flat(0x5a3a6a, { side: THREE.DoubleSide, rough: 0.8 });
  const body = blob(0.8, bm, 1, 1.1, 1); root.add(body);
  for (const s of [-1, 1]) { const ear = cone(0.25, 0.6, bm, 4); ear.position.set(s * 0.4, 0.8, 0); root.add(ear); const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(eye).multiplyScalar(2.5), toneMapped: false })); e.position.set(s * 0.3, 0.25, 0.72); root.add(e); }
  const wings = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.x = s * 0.6; root.add(g);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(2.4, 0.6); sh.lineTo(2.0, -0.3); sh.lineTo(1.4, 0.1); sh.lineTo(0.9, -0.5); sh.lineTo(0, -0.4);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), wm); m.scale.x = s; m.rotation.x = -Math.PI / 2 + 0.2; g.add(m); return { g, s }; });
  const sparks = []; for (let i = 0; i < 10; i++) { const p = glow(0x9a6aff, 0.8); p.visible = false; root.add(p); sparks.push([p, i * 0.628]); }
  return { root, update(t, { flap = 1, pop = 0 } = {}) {
    wings.forEach(({ g, s }) => { g.rotation.z = s * Math.sin(t * 22) * 0.8 * flap; });
    [body, ...wings.map((w) => w.g)].forEach((o) => { o.visible = pop < 0.05; }); root.children.forEach((o) => { if (o.isMesh && o !== body) o.visible = pop < 0.05; });
    sparks.forEach(([p, a]) => { p.visible = pop > 0.05 && pop < 1; p.position.set(Math.cos(a) * 3 * pop, Math.sin(a) * 3 * pop, 0); });
  } };
}
