// DRAGON: a house-sized, toy-like low-poly dragon for the Toon World sets (story format).
// Friendly look: teal scales, cream belly, coral wings, ivory horns, big amber eyes with eyelids, a small flower on its head.
// It can sleep curled up (and be disguised as rock: crust = 1), stand, roar, bow its head, open its mouth, cry, smile, sit and fly.
//
//   const d = createDragon(); scene.add(d.root);
//   d.set(mixState(DRAGON.sleep, DRAGON.stand, k), t);     // every frame; states are plain numbers, so they blend
//   d.root.position / d.root.rotation move the whole dragon; d.anchors.{back, seat, rump, head, eyeL, eyeR, mouth, snout}
//
// Local frame: origin on the ground under the body, +z = forward (head), +x = its left, +y = up. Ohm is 5.7 units tall,
// the dragon's back is about 15 units up when it stands. Deterministic: everything comes from the state and t.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';
import { clamp01, lerp } from './actions.js';

export const DRAGON_COLORS = {
  back: 0x0f7f78, side: 0x1fae98, light: 0x38c8ac, belly: 0xffe3a4, belly2: 0xf6c670, spike: 0xff9a3c,
  membrane: 0xff8f3e, membrane2: 0xffbe62, horn: 0xfff0cc, mouth: 0x9c2c38, tongue: 0xff7c88,
  rock: 0x9b958b, rock2: 0x7d776d, moss: 0x74b043, moss2: 0x4f9138,
};

// ---------------------------------------------------------------- small helpers
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tmpC = new THREE.Color(), tmpH = {};
function tint(hex, r, amt) { tmpC.set(hex).getHSL(tmpH); tmpC.setHSL(tmpH.h + (r() - 0.5) * amt * 0.25, tmpH.s, clamp01(tmpH.l + (r() - 0.5) * amt)); return [tmpC.r, tmpC.g, tmpC.b]; }

// One material for all skin: vertex colours blend from scales (color) to rock and moss (colorB) with uCrust.
function skinMaterial(uCrust) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, flatShading: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCrust = uCrust;
    sh.vertexShader = 'attribute vec3 colorB; attribute float grain; uniform float uCrust;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vColor.rgb = mix(vColor.rgb, colorB, smoothstep(0.0, 1.0, clamp(uCrust * 1.8 - grain * 0.8, 0.0, 1.0)));`);
  };
  return m;
}
// Turn any geometry into flat triangles with one colour each. pick(cx, cy, cz, nx, ny, nz) -> hex or [hex, hexB].
export function facet(geo, pick, { seed = 1, jitter = 0.05, rock = true } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, n = p.count, r = rng(seed);
  const cA = new Float32Array(n * 3), cB = new Float32Array(n * 3), gr = new Float32Array(n);
  const a = V(), b = V(), c = V(), nn = V();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    nn.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); a.add(b).add(c).multiplyScalar(1 / 3);
    const k = pick(a.x, a.y, a.z, nn.x, nn.y, nn.z), hexA = Array.isArray(k) ? k[0] : k;
    const hexB = Array.isArray(k) ? k[1] : (nn.y > 0.62 ? (r() < 0.6 ? DRAGON_COLORS.moss : DRAGON_COLORS.moss2) : r() < 0.55 ? DRAGON_COLORS.rock : DRAGON_COLORS.rock2);
    const ca = tint(hexA, r, jitter), cb = tint(hexB, r, 0.07), q = r();
    for (let j = 0; j < 3; j++) { cA.set(ca, (i + j) * 3); cB.set(cb, (i + j) * 3); gr[i + j] = q; }
  }
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(cA, 3));
  if (rock) { g.setAttribute('colorB', new THREE.BufferAttribute(cB, 3)); g.setAttribute('grain', new THREE.BufferAttribute(gr, 1)); }
  g.computeVertexNormals();
  return g;
}

// Tube of rings x sides made of flat triangles. setRing() places a ring, commit() uploads. Angle 0 = up, then towards the left (+x).
class Loft {
  constructor(rings, sides, material, colorOf, { seed = 1, jitter = 0.05, power = 1 } = {}) {
    this.R = rings; this.S = sides; this.power = power;
    this.pts = new Float32Array((rings * sides + 2) * 3);
    const id = (i, j) => i * sides + (j % sides), c0 = rings * sides, c1 = c0 + 1, tris = [], meta = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) {
      tris.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
      const a = ((j + 0.5) / sides) * Math.PI * 2; meta.push([i + 0.35, a], [i + 0.65, a]);
    }
    for (let j = 0; j < sides; j++) { tris.push(c0, id(0, j), id(0, j + 1)); tris.push(c1, id(rings - 1, j + 1), id(rings - 1, j)); const a = ((j + 0.5) / sides) * Math.PI * 2; meta.push([0, a], [rings - 1, a]); }
    this.tris = tris;
    const n = tris.length, g = new THREE.BufferGeometry(), r = rng(seed);
    const cA = new Float32Array(n * 3), cB = new Float32Array(n * 3), gr = new Float32Array(n);
    meta.forEach(([u, a], t) => {
      const a2 = a > Math.PI ? 2 * Math.PI - a : a, ca = tint(colorOf(u / (rings - 1), a2, Math.floor(u)), r, jitter);
      const cb = tint(a2 < 0.8 ? (r() < 0.6 ? DRAGON_COLORS.moss : DRAGON_COLORS.moss2) : r() < 0.55 ? DRAGON_COLORS.rock : DRAGON_COLORS.rock2, r, 0.07), q = r();
      for (let j = 0; j < 3; j++) { cA.set(ca, (t * 3 + j) * 3); cB.set(cb, (t * 3 + j) * 3); gr[t * 3 + j] = q; }
    });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3));
    g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); g.setAttribute('colorB', new THREE.BufferAttribute(cB, 3)); g.setAttribute('grain', new THREE.BufferAttribute(gr, 1));
    this.mesh = new THREE.Mesh(g, material); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  // C centre, U up, S side (left), rx half width, rt / rb half heights above / below the centre
  setRing(i, C, U, S, rx, rt, rb) {
    const q = this.pts, p = this.power;
    for (let j = 0; j < this.S; j++) {
      const a = (j / this.S) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const cc = Math.sign(c) * Math.abs(c) ** p * (c > 0 ? rt : rb), ss = Math.sign(s) * Math.abs(s) ** p * rx, k = (i * this.S + j) * 3;
      q[k] = C.x + U.x * cc + S.x * ss; q[k + 1] = C.y + U.y * cc + S.y * ss; q[k + 2] = C.z + U.z * cc + S.z * ss;
    }
    if (i === 0 || i === this.R - 1) { const k = (this.R * this.S + (i ? 1 : 0)) * 3; q[k] = C.x; q[k + 1] = C.y; q[k + 2] = C.z; }
  }
  commit() {
    const out = this.mesh.geometry.attributes.position.array, q = this.pts, t = this.tris;
    for (let i = 0; i < t.length; i++) { const a = t[i] * 3; out[i * 3] = q[a]; out[i * 3 + 1] = q[a + 1]; out[i * 3 + 2] = q[a + 2]; }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
  // straight loft along +z from a table [z, y, rx, rTop, rBottom]
  table(rows) { const U = V(0, 1, 0), S = V(1, 0, 0), C = V(); rows.forEach(([z, y, rx, rt, rb], i) => this.setRing(i, C.set(0, y, z), U, S, rx, rt, rb)); this.commit(); this.mesh.geometry.computeVertexNormals(); return this; }
}

const cone = (r, h, seg = 6) => { const g = new THREE.ConeGeometry(r, h, seg); g.translate(0, h / 2, 0); return g; };
const placed = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); return g; };

// ---------------------------------------------------------------- states (blend them with mixState)
const base = {
  y: 9.6, pitch: 0, roll: 0, yaw: 0,                                   // body centre height and tilt
  head: [0, 21, 15.5], hr: [0.25, 0, 0], n1: 7, n2: 5, nUp: 0.8,        // head position (dragon space) + pitch/yaw/roll; neck curve
  tail: [0, 8, -18, 3, 3.5, -25, 9, 2.2, -29],                          // three control points
  fl: [5.0, 0, 7.6], fr: [-5.0, 0, 7.6], bl: [5.6, 0, -6.4], br: [-5.6, 0, -6.4], paw: 0,   // feet (paw = droop, for flying)
  wing: 0.0, lift: 0, flap: 0,                                          // wing: 0 folded .. 1 spread; lift: raise (radians); flap: wing-beat size
  jaw: 0, lid: 0, tilt: 0, smile: 0, gx: 0, gy: 0, pupil: 0.45, wet: 0, glow: 0, ear: 0, blush: 0,    // face
  crust: 0, horn: 1, breath: 1, wag: 0.35,
};
const S = (o) => ({ ...base, ...o });
export const DRAGON = {
  stand: S({}),
  // asleep under the hill: belly on the ground, head resting in front on its left side of the hill, tail curled round
  sleep: S({ y: 3.3, head: [15.5, 0.9, 13.5], hr: [0.04, 0.35, 0.0], n1: 7.5, n2: 6, nUp: 0.05, tail: [-7, 2.2, -16, -18, 1.4, -8, -19, 0.9, 5],
    fl: [6.5, 0, 9], fr: [-5.5, 0, 9.5], bl: [8.2, 0, -5], br: [-8.2, 0, -5], lid: 1, crust: 1, horn: 0, wag: 0, ear: -0.8, breath: 1.6 }),
  crouch: S({ y: 5.2, head: [0, 11, 19], hr: [0.2, 0, 0], n1: 7, n2: 5, nUp: 0.5, fl: [5.4, 0, 10.2], fr: [-5.4, 0, 10.2], bl: [7.2, 0, -4], br: [-7.2, 0, -4] }),
  roar: S({ y: 10.6, pitch: -0.18, head: [0, 27, 13.5], hr: [-0.38, 0, 0], n1: 9, n2: 5, nUp: 1.2, wing: 1, lift: 0.35, jaw: 1, tilt: 0.55, pupil: 0.05, glow: 0.7, lid: 0.0, ear: -0.6 }),
  // head lowered to the ground in front, for talking to somebody small
  bow: S({ y: 7.2, pitch: 0.16, head: [0, 4.2, 23], hr: [0.02, 0, 0], n1: 9, n2: 7, nUp: 0.25, fl: [6.2, 0, 9.4], fr: [-6.2, 0, 9.4], bl: [6.6, 0, -5.6], br: [-6.6, 0, -5.6], pupil: 0.8 }),
  // sitting like a big dog
  sit: S({ y: 7.4, pitch: -0.62, head: [0, 21.5, 12.5], hr: [0.22, 0, 0], n1: 6.5, n2: 5, nUp: 0.9, tail: [0, 2.2, -15, 7, 1.2, -20, 14, 1.4, -17],
    fl: [4.0, 0, 8.2], fr: [-4.0, 0, 8.2], bl: [7.8, 0, -1.6], br: [-7.8, 0, -1.6], pupil: 0.85, wag: 1 }),
  fly: S({ y: 0, pitch: 0.02, head: [0, 4.6, 21.5], hr: [0.08, 0, 0], n1: 7, n2: 6, nUp: 0.35, tail: [0, 0.6, -18, 0, 0.2, -25, 0, 1.2, -32],
    fl: [4.4, -4.4, 3.6], fr: [-4.4, -4.4, 3.6], bl: [4.4, -3.6, -13], br: [-4.4, -3.6, -13], paw: 1, wing: 1, lift: 0.12, flap: 0.55, pupil: 0.75 }),
};
export function mixState(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {};
  for (const key of Object.keys(base)) { const x = a[key], y = b[key]; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : lerp(x, y, k); }
  return o;
}

// ---------------------------------------------------------------- the dragon
export function createDragon({ colors = {}, seed = 5, flower = true } = {}) {
  const C = { ...DRAGON_COLORS, ...colors };
  const uCrust = { value: 0 }, uTime = { value: 0 };
  const skin = skinMaterial(uCrust);
  const ivory = new THREE.MeshStandardMaterial({ color: C.horn, roughness: 0.45, flatShading: true });
  const root = new THREE.Group(); root.name = 'dragon';
  const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const r = rng(seed);

  // ---- body: fat pear shape, belly plates in two creams
  const body = new THREE.Group(); body.rotation.order = 'YXZ'; root.add(body);
  const torso = new THREE.Group(); body.add(torso);
  const skinOf = (plates) => (u, a, i) => (a > 2.25 ? (i % 2 ? C.belly : C.belly2) : a < 0.55 ? C.back : a < 1.0 && (i + Math.floor(a * 9)) % 3 === 0 ? C.back : plates && a > 1.9 ? C.light : C.side);
  const bodyRows = [[-11.6, 0.4, 1.9, 1.9, 1.9], [-10, 0.3, 3.3, 3.0, 3.1], [-8, 0.1, 4.8, 4.0, 4.4], [-5.6, 0, 6.0, 4.7, 5.4], [-3, 0, 6.6, 5.0, 5.9], [-0.4, 0, 6.8, 5.1, 6.0], [2.2, 0.1, 6.5, 5.1, 5.8], [4.6, 0.3, 5.9, 4.9, 5.4], [6.8, 0.6, 5.0, 4.5, 4.8], [8.7, 1.0, 3.9, 3.9, 4.0], [10.4, 1.5, 2.9, 3.1, 3.0]];
  torso.add(new Loft(bodyRows.length, 16, skin, skinOf(true), { seed: seed + 1, power: 0.92 }).table(bodyRows).mesh);
  const anchors = {};
  const anchor = (name, parent, x, y, z) => { const a = new THREE.Group(); a.position.set(x, y, z); parent.add(a); anchors[name] = a; return a; };
  anchor('back', torso, 0, 5.0, 0.2); anchor('seat', torso, 0, 4.75, 6.2); anchor('rump', torso, 1.9, 3.35, -8.6); anchor('chest', torso, 0, -1, 9);

  // ---- neck and tail: flexible lofts, rebuilt every frame from a curve
  const neck = new Loft(13, 11, skin, skinOf(false), { seed: seed + 2 }); root.add(neck.mesh);
  const tail = new Loft(17, 9, skin, skinOf(false), { seed: seed + 3 }); root.add(tail.mesh);
  const tipG = new THREE.Group(); root.add(tipG);
  { // heart / arrow shaped tail tip
    const s = new THREE.Shape(); s.moveTo(0, 3.4); s.quadraticCurveTo(1.0, 2.0, 2.0, 0.9); s.quadraticCurveTo(2.2, -0.4, 1.0, -0.35); s.lineTo(0, 0.35); s.lineTo(-1.0, -0.35); s.quadraticCurveTo(-2.2, -0.4, -2.0, 0.9); s.quadraticCurveTo(-1.0, 2.0, 0, 3.4);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 1, curveSegments: 4 });
    g.translate(0, 0, -0.25); g.rotateX(-Math.PI / 2);              // points along -z (away from the body), flat
    mesh(facet(g, () => [C.spike, C.rock], { seed: 3, jitter: 0.06 }), skin, tipG);
  }
  const spikeG = cone(0.62, 1.5, 4); spikeG.scale(0.42, 1, 1);
  const SP = 27, spikes = new THREE.InstancedMesh(facet(spikeG, () => C.spike, { seed: 8, jitter: 0.05 }), skin, SP);
  spikes.castShadow = true; spikes.frustumCulled = false; root.add(spikes);

  // ---- legs (two bones each, solved from body to foot)
  function limb(L, rows, sd) { const g = new Loft(rows.length, 9, skin, (u, a) => (a > 2.4 ? C.light : C.side), { seed: sd }); g.table(rows.map(([k, rx, ry]) => [k * L, 0, rx, ry, ry])); g.mesh.geometry.rotateX(Math.PI / 2); return g.mesh; }   // along -y
  function makeLeg(front, side, sd) {
    const L1 = front ? 5.2 : 5.6, L2 = front ? 4.6 : 4.9;
    const a = new THREE.Group(), b = new THREE.Group(), f = new THREE.Group(); f.rotation.order = 'YXZ'; root.add(a, b, f);
    a.add(limb(L1, front ? [[-0.08, 1.3, 1.5], [0.12, 2.1, 2.3], [0.45, 2.1, 2.2], [0.8, 1.6, 1.6], [1.05, 1.3, 1.3]] : [[-0.12, 1.6, 2.0], [0.12, 2.6, 3.0], [0.45, 2.6, 2.9], [0.8, 1.9, 1.9], [1.06, 1.4, 1.4]], sd));
    b.add(limb(L2, [[-0.1, 1.2, 1.2], [0.15, 1.5, 1.45], [0.6, 1.25, 1.2], [1.05, 1.15, 1.1]], sd + 1));
    const footG = new THREE.IcosahedronGeometry(1.55, 1); footG.scale(1.1, 0.72, 1.45); footG.translate(0, -0.15, 0.85);
    const p = footG.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.95) p.setY(i, -0.95);
    mesh(facet(footG, (x, y, z) => (z > 1.9 ? C.light : C.side), { seed: sd + 2 }), skin, f);
    const claws = [-0.95, 0, 0.95].map((x) => placed(cone(0.4, 1.15, 5), x, -0.62, 2.35 - Math.abs(x) * 0.35, Math.PI / 2 + 0.22, 0, 0));
    mesh(mergeGeometries(claws), ivory, f);
    return { a, b, f, L1, L2, front, side, hip: front ? V(side * 4.0, -1.0, 6.2) : V(side * 4.6, -0.6, -6.0) };
  }
  const legs = { fl: makeLeg(true, 1, 40), fr: makeLeg(true, -1, 50), bl: makeLeg(false, 1, 60), br: makeLeg(false, -1, 70) };

  // ---- wings: bones + membrane, both rebuilt from points every frame
  const OPEN = { S: [3.2, 3.8, 5.2], E: [9.5, 8.2, 3.6], W: [16.5, 11.5, 6.0], F1: [33, 12.5, -1.5], F2: [30.5, 6.5, -9.5], F3: [23, 2.6, -14], F4: [13.5, 1.5, -13.5], B: [3.6, 2.2, -7.5] };
  const FOLD = { S: [3.2, 3.8, 5.2], E: [6.6, 5.2, -1.2], W: [7.6, 4.0, 6.8], F1: [8.0, 2.4, -11.5], F2: [7.8, 0.6, -10.2], F3: [7.4, -1.0, -8.4], F4: [6.8, -2.2, -6.0], B: [4.4, 1.2, -5.5] };
  const memMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, flatShading: true, side: THREE.DoubleSide, emissive: 0xff7a2a, emissiveIntensity: 0.1 });
  const TRI = [['S', 'E', 'W'], ['W', 'F1', 'm1'], ['W', 'm1', 'F2'], ['W', 'F2', 'm2'], ['W', 'm2', 'F3'], ['W', 'F3', 'm3'], ['W', 'm3', 'F4'], ['W', 'F4', 'm4'], ['W', 'm4', 'E'], ['E', 'm4', 'B'], ['E', 'B', 'S']];
  function makeWing(side) {
    const g = new THREE.BufferGeometry(), n = TRI.length * 3, col = new Float32Array(n * 3), rr = rng(seed + 9);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3));
    TRI.forEach((t, i) => t.forEach((k, j) => col.set(tint(/^[Fm]/.test(k) ? C.membrane2 : C.membrane, rr, 0.05), (i * 3 + j) * 3)));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mem = new THREE.Mesh(g, memMat); mem.castShadow = mem.receiveShadow = true; mem.frustumCulled = false; torso.add(mem);
    const bone = (r0, r1) => { const bg = new THREE.CylinderGeometry(r1, r0, 1, 6); bg.translate(0, 0.5, 0); return mesh(facet(bg, () => C.side, { seed: 12 }), skin, torso); };
    const bones = [['S', 'E', bone(1.0, 0.72)], ['E', 'W', bone(0.72, 0.55)], ['W', 'F1', bone(0.5, 0.16)], ['W', 'F2', bone(0.38, 0.12)], ['W', 'F3', bone(0.36, 0.12)], ['W', 'F4', bone(0.34, 0.12)]];
    const claw = mesh(cone(0.36, 1.5, 5), ivory, torso);
    return { side, mem, bones, claw, P: {} };
  }
  const wings = [makeWing(1), makeWing(-1)];

  // ---- head
  const head = new THREE.Group(); head.rotation.order = 'YXZ'; root.add(head); anchors.head = head;
  const headRows = [[-1.6, 0.1, 1.7, 1.6, 1.5], [-0.2, 0.2, 2.5, 2.2, 1.6], [1.5, 0.25, 2.95, 2.6, 1.35], [3.0, 0.15, 2.75, 2.2, 1.2], [4.6, 0.0, 2.3, 1.45, 1.05], [6.4, 0.0, 2.15, 1.25, 1.0], [8.0, 0.05, 1.95, 1.2, 0.95], [9.1, 0.0, 1.3, 0.85, 0.8], [9.6, -0.1, 0.7, 0.45, 0.5]];
  head.add(new Loft(headRows.length, 12, skin, (u, a, i) => (a > 2.6 ? (i > 1 && i < 7 ? C.mouth : C.belly) : a < 0.42 && i < 7 ? C.back : a > 1.95 ? C.light : (i * 3 + Math.floor(a * 5)) % 7 === 0 ? C.light : C.side), { seed: seed + 4, power: 0.82 }).table(headRows).mesh);
  for (const s of [-1, 1]) {                                                                              // nostrils + cheek bumps
    const n = new THREE.IcosahedronGeometry(0.55, 0); n.scale(1, 0.75, 1.1); n.translate(s * 0.95, 1.15, 8.1); mesh(facet(n, () => C.side, { seed: 21 }), skin, head);
    const nh = new THREE.IcosahedronGeometry(0.24, 0); nh.translate(s * 1.0, 1.2, 8.62); mesh(nh, new THREE.MeshStandardMaterial({ color: 0x06403e, roughness: 0.9 }), head);
    const ch = new THREE.IcosahedronGeometry(1.25, 1); ch.scale(0.7, 0.8, 1.1); ch.translate(s * 2.5, -0.5, 1.9); mesh(facet(ch, () => C.side, { seed: 22 }), skin, head);
  }
  const toothRow = (side, zs, y, up) => zs.map(([z, x, h]) => placed(cone(0.24 + h * 0.08, h, 5), side * x, y, z, up ? 0 : Math.PI, 0, 0));
  mesh(mergeGeometries([1, -1].flatMap((s) => toothRow(s, [[8.45, 1.0, 0.95], [7.4, 1.55, 0.55], [6.3, 1.75, 0.68], [5.2, 1.8, 0.52], [4.1, 1.9, 0.62], [3.0, 2.05, 0.5]], -0.72, false))), ivory, head);

  // lower jaw
  const jaw = new THREE.Group(); jaw.position.set(0, -0.95, 0.9); head.add(jaw);
  const jawRows = [[-1.0, -0.25, 1.9, 0.35, 0.9], [0.8, -0.35, 2.35, 0.35, 1.05], [2.8, -0.4, 2.1, 0.35, 0.95], [4.8, -0.38, 1.8, 0.35, 0.8], [6.6, -0.32, 1.65, 0.35, 0.72], [7.7, -0.25, 1.1, 0.3, 0.55], [8.1, -0.2, 0.55, 0.2, 0.35]];
  jaw.add(new Loft(jawRows.length, 10, skin, (u, a) => (a < 1.0 ? C.mouth : a > 1.9 ? C.belly : C.side), { seed: seed + 5, power: 0.8 }).table(jawRows).mesh);
  mesh(mergeGeometries([1, -1].flatMap((s) => toothRow(s, [[7.1, 0.85, 0.75], [6.1, 1.3, 0.5], [5.0, 1.45, 0.62], [3.9, 1.55, 0.48], [2.8, 1.65, 0.58]], -0.05, true))), ivory, jaw);
  const tongue = new THREE.Group(); tongue.position.set(0, 0.12, 0.4); jaw.add(tongue);
  { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(1.05, 0.34, 3.1); g.translate(0, 0, 2.9); mesh(g, new THREE.MeshStandardMaterial({ color: C.tongue, roughness: 0.35, flatShading: true }), tongue); }
  anchor('mouth', head, 0, -1.2, 6.5); anchor('snout', head, 0, 1.1, 8.4);

  // eyes: iris, slit or round pupil and highlights are drawn in the shader, so they stay sharp and can change
  const eyeU = { uPupil: { value: 0.5 }, uGlow: { value: 0 }, uWet: { value: 0 }, uTime };
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  eyeMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, eyeU);
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = normalize(position);');
    sh.fragmentShader = 'varying vec3 vObj; uniform float uPupil, uGlow, uWet, uTime;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 en = normalize(vObj); float ea = acos(clamp(en.z, -1.0, 1.0)); vec2 ed = en.z > 0.0 ? en.xy : vec2(9.0);
        float irisR = 0.80 + 0.06 * uPupil;
        float iris = 1.0 - smoothstep(irisR - 0.03, irisR, ea);
        vec3 ic = mix(vec3(1.0, 0.72, 0.06), vec3(0.86, 0.22, 0.01), smoothstep(0.1, irisR, ea));
        ic *= 0.86 + 0.14 * sin(atan(ed.y, ed.x) * 22.0);
        ic = mix(ic, vec3(0.16, 0.03, 0.0), smoothstep(irisR - 0.13, irisR - 0.03, ea));
        vec2 pr = vec2(mix(0.09, 0.50, uPupil), mix(0.60, 0.54, uPupil));
        float pup = 1.0 - smoothstep(0.9, 1.0, length(ed / pr));
        diffuseColor.rgb = mix(vec3(0.95, 0.93, 0.86), ic, iris); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.006, 0.004), pup * step(0.0, en.z));
        float wob = uWet * 0.05 * sin(uTime * 13.0);
        float hl = 1.0 - smoothstep(0.85, 1.0, length((ed - vec2(-0.26 + wob, 0.30)) / vec2(0.17 + 0.07 * uWet)));
        hl += (0.55 + 0.45 * uWet) * (1.0 - smoothstep(0.85, 1.0, length((ed - vec2(0.24 - wob, -0.26)) / vec2(0.08 + 0.09 * uWet))));
        hl += uWet * (1.0 - smoothstep(0.85, 1.0, length((ed - vec2(0.27, 0.22 + wob)) / vec2(0.07))));
        hl *= step(0.0, en.z);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0) * clamp(hl, 0.0, 1.0) * 0.95 + ic * iris * (1.0 - pup) * uGlow * 1.6;`);
  };
  const EYE = 1.18, eyes = [];
  for (const s of [1, -1]) {
    const socket = new THREE.Group(); socket.position.set(s * 1.95, 1.75, 2.5); socket.rotation.set(-0.06, s * 0.42, 0); socket.rotation.order = 'YXZ'; head.add(socket);
    const ball = mesh(new THREE.SphereGeometry(EYE, 28, 20), eyeMat, socket); ball.castShadow = false;
    const lidG = (up) => { const g = new THREE.SphereGeometry(EYE * 1.09, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); if (!up) g.rotateX(Math.PI); return facet(g, () => [up ? C.back : C.side, C.rock2], { seed: up ? 31 : 32, jitter: 0.04 }); };
    const tiltU = new THREE.Group(), tiltL = new THREE.Group(); socket.add(tiltU, tiltL);
    const up = mesh(lidG(true), skin, tiltU), lo = mesh(lidG(false), skin, tiltL); up.material = lo.material = skin;
    const brow = new THREE.Group(); head.add(brow);
    const bg = new THREE.BoxGeometry(2.3, 0.72, 1.15, 3, 1, 1); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * (1 - Math.abs(x) * 0.28)); p.setZ(i, p.getZ(i) - x * x * 0.16); } }
    mesh(facet(bg, () => [C.back, C.rock], { seed: 33 }), skin, brow);
    eyes.push({ s, socket, ball, tiltU, tiltL, up, lo, brow });
    anchor(s > 0 ? 'eyeL' : 'eyeR', socket, 0, -EYE * 0.55, EYE * 0.85);
  }

  const blushM = new THREE.MeshStandardMaterial({ color: 0xff7a8c, roughness: 0.8, emissive: 0xff5a78, emissiveIntensity: 0.35, transparent: true, opacity: 0 });
  for (const s of [1, -1]) { const bgm = new THREE.SphereGeometry(0.85, 12, 8); bgm.scale(0.22, 0.62, 1.05); const m = mesh(bgm, blushM, head); m.position.set(s * 2.42, 0.62, 3.9); m.rotation.y = s * 0.28; m.castShadow = false; }

  // horns (curved back), ear fins (they show the mood), flower
  const hornsG = new THREE.Group(); head.add(hornsG);
  for (const s of [1, -1]) {
    const pts = [V(s * 1.5, 2.0, 0.0), V(s * 2.0, 3.6, -1.0), V(s * 2.5, 4.9, -2.6), V(s * 2.6, 5.6, -4.6), V(s * 2.2, 5.9, -6.4)];
    const curve = new THREE.CatmullRomCurve3(pts), N = 8, L = new Loft(N, 7, ivory, () => C.horn, { seed: 41 });
    for (let i = 0; i < N; i++) { const u = i / (N - 1), c = curve.getPoint(u), T = curve.getTangent(u), Sx = V(1, 0, 0).addScaledVector(T, -T.x).normalize(), U = T.clone().cross(Sx); const w = lerp(0.78, 0.1, u ** 0.85) * (i % 2 ? 0.94 : 1.04); L.setRing(i, c, U, Sx, w, w, w); }
    L.commit(); L.mesh.geometry.computeVertexNormals(); L.mesh.frustumCulled = true; hornsG.add(L.mesh);
  }
  const ears = [1, -1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 2.5, 0.9, 0.3); g.rotation.order = 'ZYX'; head.add(g);
    const P = [[0, 0.9, 0], [3.4, 2.4, -1.2], [2.5, 1.0, -1.3], [3.3, 0.2, -1.6], [2.0, -0.4, -1.1], [2.2, -1.5, -1.2], [0, -0.9, 0]], idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6], v = [];
    idx.forEach((i) => v.push(P[i][0] * s, P[i][1], P[i][2]));
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    mesh(facet(eg, (x) => (Math.abs(x) > 1.6 ? C.membrane2 : C.membrane), { rock: false, jitter: 0.05 }), memMat, g);
    for (const i of [1, 3, 5]) { const a = V(...P[0]).lerp(V(...P[6]), 0.5), b = V(...P[i]); a.x *= s; b.x *= s; const d = b.clone().sub(a), bg = new THREE.CylinderGeometry(0.07, 0.2, d.length(), 5); bg.translate(0, d.length() / 2, 0); const m = mesh(facet(bg, () => C.side, {}), skin, g); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
    return { g, s };
  });
  const bloom = new THREE.Group(); bloom.position.set(0.35, 2.7, 0.8); bloom.visible = flower; head.add(bloom);
  {
    const green = new THREE.MeshStandardMaterial({ color: 0x4faa3a, roughness: 0.8, flatShading: true, side: THREE.DoubleSide }), stem = new THREE.CylinderGeometry(0.09, 0.12, 1.9, 5); stem.translate(0, 0.95, 0); mesh(stem, green, bloom);
    for (const s of [1, -1]) { const lf = new THREE.SphereGeometry(0.5, 6, 4); lf.scale(1.3, 0.22, 0.6); const m = mesh(lf, green, bloom); m.position.set(s * 0.55, 0.55 + s * 0.12, 0); m.rotation.z = s * 0.5; }
    const white = new THREE.MeshStandardMaterial({ color: 0xfff6ee, roughness: 0.7, flatShading: true }), petals = [];
    for (let i = 0; i < 6; i++) { const pg = new THREE.SphereGeometry(0.42, 6, 4); pg.scale(1.15, 0.3, 0.72); pg.translate(0.62, 0, 0); pg.rotateY((i / 6) * Math.PI * 2); petals.push(pg); }
    const fl = new THREE.Group(); fl.position.set(0, 1.95, 0); fl.rotation.set(0.5, 0, 0); bloom.add(fl);
    mesh(mergeGeometries(petals), white, fl); const mid = new THREE.SphereGeometry(0.34, 8, 6); mid.scale(1, 0.6, 1); mid.translate(0, 0.08, 0); mesh(mid, new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.6, flatShading: true }), fl);
  }

  // ---- tears: fountains of drops from both eyes, in world space (added to the scene by the caller through d.tears)
  const TN = 84, dropG = new THREE.SphereGeometry(0.34, 8, 6); { const p = dropG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const k = 1 - (y / 0.34) * 0.75; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y * 1.9); } } }
  const tears = new THREE.InstancedMesh(dropG, new THREE.MeshStandardMaterial({ color: 0x7fd4ff, roughness: 0.08, emissive: 0x2a9cff, emissiveIntensity: 0.35 }), TN);
  tears.frustumCulled = false; tears.visible = false;
  const tr = Array.from({ length: TN }, () => [r(), r(), r()]);

  // ---------------------------------------------------------------- per-frame update
  const p0 = V(), p1 = V(), p2 = V(), p3 = V(), T = V(), U = V(), Sd = V(), bl = V(), hl = V(), hf = V(), q = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), D0 = V(), K = V(), E1 = V(1, 1, 1), HI = new THREE.Matrix4();
  const bez = (a, b, c, d, u, o) => { const w = 1 - u; return o.set(0, 0, 0).addScaledVector(a, w * w * w).addScaledVector(b, 3 * w * w * u).addScaledVector(c, 3 * w * u * u).addScaledVector(d, u * u * u); };
  const bezT = (a, b, c, d, u, o) => { const w = 1 - u; o.set(0, 0, 0).addScaledVector(a, -3 * w * w).addScaledVector(b, 3 * w * w - 6 * w * u).addScaledVector(c, 6 * w * u - 3 * u * u).addScaledVector(d, 3 * u * u); return o.normalize(); };
  let spikeN = 0;
  function spike(C0, U0, S0, T0, off, sc) { M.makeBasis(S0, U0, T0); q.copy(C0).addScaledVector(U0, off); M.setPosition(q); M.scale(E1.set(sc, sc, sc)); spikes.setMatrixAt(spikeN++, M); }

  function set(st, t = 0) {
    uCrust.value = st.crust; uTime.value = t; spikeN = 0;
    const br = Math.sin(t * 1.9) * 0.5 + 0.5, swell = 1 + (br - 0.5) * 0.022 * st.breath;
    body.position.set(0, st.y, 0); body.rotation.set(st.pitch, st.yaw, st.roll); torso.scale.set(swell, swell, 1); body.updateMatrix(); torso.updateMatrix();
    const B = body.matrix;
    // head
    head.position.set(...st.head); head.rotation.set(st.hr[0], st.hr[1], st.hr[2]); head.updateMatrix();
    jaw.rotation.x = st.jaw * 0.78; tongue.rotation.x = -st.jaw * 0.12 + Math.sin(t * 9) * 0.03 * st.jaw; tongue.scale.set(1, 1, 1);
    HI.copy(head.matrix).invert();
    // neck curve
    p0.set(0, 1.7, 9.6).applyMatrix4(B); bl.set(1, 0, 0).transformDirection(B);
    p1.set(0, st.nUp, 1).normalize().transformDirection(B).multiplyScalar(st.n1).add(p0);
    hf.set(0, 0, 1).transformDirection(head.matrix); hl.set(1, 0, 0).transformDirection(head.matrix);
    p3.set(0, -0.1, -0.6).applyMatrix4(head.matrix); p2.copy(p3).addScaledVector(hf, -st.n2).add(q.set(0, -0.25 * st.n2 * (1 - Math.abs(hf.y)), 0));
    const NR = neck.R;
    for (let i = 0; i < NR; i++) {
      const u = i / (NR - 1); bez(p0, p1, p2, p3, u, q); D0.copy(q); bezT(p0, p1, p2, p3, u, T);
      Sd.copy(bl).lerp(hl, u).addScaledVector(T, -T.dot(Sd)).normalize(); U.copy(T).cross(Sd);
      const w = lerp(3.0, 1.75, Math.min(1, u * 1.25)) * (1 + 0.04 * Math.sin(t * 1.9 - u * 3) * st.breath);
      neck.setRing(i, D0, U, Sd, w * 0.95, w, w);
      if (i > 0 && i < NR - 1 && st.horn > 0.01 && U.y > -0.3) {      // not on the underside of a bent neck, and not where it would poke into the head
        E1.copy(D0).addScaledVector(U, w * 0.92 + 0.8).applyMatrix4(HI); if (!(Math.abs(E1.x) < 2.6 && E1.y < 2.4 && E1.y > -5 && E1.z > -0.4 && E1.z < 11)) spike(D0, U, Sd, T, w * 0.92, (0.75 + 0.35 * Math.sin(u * Math.PI)) * st.horn);
      }
    }
    neck.commit();
    // tail curve
    p0.set(0, 0.4, -10.8).applyMatrix4(B); const tl = st.tail, wag = Math.sin(t * (4 + st.wag * 3)) * st.wag;
    p1.set(tl[0] + wag * 1.2, tl[1], tl[2]); p2.set(tl[3] + wag * 4.5, tl[4], tl[5]); p3.set(tl[6] + wag * 8, tl[7] + Math.abs(wag) * 1.0, tl[8]);
    const TR = tail.R;
    for (let i = 0; i < TR; i++) {
      const u = i / (TR - 1); bez(p0, p1, p2, p3, u, q); D0.copy(q); bezT(p0, p1, p2, p3, u, T).negate();       // T points back to the body so the loft keeps the same winding
      Sd.copy(bl).addScaledVector(T, -T.dot(bl)); if (Sd.lengthSq() < 0.05) Sd.set(0, 0, 1).addScaledVector(T, -T.z); Sd.normalize(); U.copy(T).cross(Sd); if (U.y < 0) { U.negate(); Sd.negate(); }
      const w = lerp(2.35, 0.34, u ** 0.8);
      tail.setRing(TR - 1 - i, D0, U, Sd, w * 0.95, w, w);
      if (i > 0 && i < TR - 2 && i % 2 === 0 && st.horn > 0.01) spike(D0, U, Sd, T, w * 0.9, lerp(1.05, 0.4, u) * st.horn);
      if (i === TR - 1) { M.makeBasis(Sd, U, T); tipG.quaternion.setFromRotationMatrix(M); tipG.position.copy(D0); }
    }
    tail.commit(); tipG.scale.setScalar(Math.max(0.001, 0.25 + 0.75 * st.horn));
    // back spikes: none where the sword sits (near z = 0)
    if (st.horn > 0.01) for (const [z, y, s] of [[8.6, 4.7, 0.95], [-3.4, 4.9, 1.15], [-5.4, 4.6, 1.2], [-7.4, 4.0, 1.15], [-9.4, 3.1, 1.05]]) {
      M.copy(B).multiply(torso.matrix); D0.set(0, y - 0.15, z).applyMatrix4(M); T.set(0, 0, 1).transformDirection(M); U.set(0, 1, z < -5 ? -0.25 : 0).normalize().transformDirection(M); Sd.copy(U).cross(T).normalize(); T.copy(Sd).cross(U); spike(D0, U, Sd, T, 0, s * st.horn);
    }
    spikes.count = spikeN; spikes.instanceMatrix.needsUpdate = true;
    // legs
    for (const key of ['fl', 'fr', 'bl', 'br']) {
      const L = legs[key], ft = st[key], H = D0.copy(L.hip).applyMatrix4(B); q.set(ft[0], ft[1] + 1.25, ft[2]);
      T.copy(q).sub(H); let d = T.length(); const mx = (L.L1 + L.L2) * 0.998; T.normalize(); if (d > mx) { d = mx; q.copy(H).addScaledVector(T, d); }
      const a = (L.L1 ** 2 - L.L2 ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.L1 ** 2 - a * a));
      U.set(L.side * 0.45, 0.25, L.front ? -1 : 1).transformDirection(B).addScaledVector(T, -T.dot(U)); U.normalize();       // elbows back, knees forward
      K.copy(H).addScaledVector(T, a).addScaledVector(U, h);
      const aim = (g, from, to) => { U.copy(from).sub(to).normalize(); Sd.set(1, 0, 0).transformDirection(B).addScaledVector(U, -U.dot(Sd)).normalize(); T.copy(Sd).cross(U); M.makeBasis(Sd, U, T); g.quaternion.setFromRotationMatrix(M); g.position.copy(from); };
      aim(L.a, H, K); aim(L.b, K, q);
      L.f.position.copy(q); L.f.rotation.set(st.paw * (L.front ? 0.9 : 1.5) + st.pitch * st.paw, L.side * 0.12 + st.yaw, 0);
    }
    // wings
    const beat = (lag) => st.lift + st.flap * Math.sin(t * 5.2 - lag);
    for (const w of wings) {
      const P = w.P, o = st.wing;
      for (const k of Object.keys(OPEN)) {
        const a = FOLD[k], b = OPEN[k], v = P[k] || (P[k] = V());
        v.set(lerp(a[0], b[0], o), lerp(a[1], b[1], o), lerp(a[2], b[2], o));
        if (o > 0.02 && k !== 'S' && k !== 'B') { const far = Math.min(1, (v.x - 3) / 28), ang = beat(far * 1.1) * o, x = v.x - 3.2, y = v.y - 3.8, c = Math.cos(ang), s = Math.sin(ang); v.x = 3.2 + x * c - y * s; v.y = 3.8 + x * s + y * c; }
        v.x *= w.side;
      }
      const mid = (k, a, b, c, m) => { const v = P[k] || (P[k] = V()); v.copy(P[a]).lerp(P[b], 0.5).lerp(P[c], m); };
      mid('m1', 'F1', 'F2', 'W', 0.2); mid('m2', 'F2', 'F3', 'W', 0.2); mid('m3', 'F3', 'F4', 'W', 0.2); mid('m4', 'F4', 'B', 'E', 0.25);
      const arr = w.mem.geometry.attributes.position.array; let i = 0;
      for (const tri of TRI) for (const k of tri) { const v = P[k]; arr[i++] = v.x; arr[i++] = v.y; arr[i++] = v.z; }
      w.mem.geometry.attributes.position.needsUpdate = true;
      for (const [a, b, m] of w.bones) { T.copy(P[b]).sub(P[a]); const L = T.length(); m.position.copy(P[a]); m.quaternion.setFromUnitVectors(q.set(0, 1, 0), T.normalize()); m.scale.set(1, L, 1); }
      T.copy(P.W).sub(P.E).normalize(); T.y += 0.6; w.claw.position.copy(P.W); w.claw.quaternion.setFromUnitVectors(q.set(0, 1, 0), T.normalize());
    }
    // face. lid: 0 open .. 1 closed; smile raises the lower lid; tilt > 0 angry, < 0 sad
    eyeU.uPupil.value = st.pupil; eyeU.uGlow.value = st.glow; eyeU.uWet.value = st.wet;
    for (const e of eyes) {
      e.ball.rotation.set(-st.gy, st.gx, 0);
      e.up.rotation.x = lerp(-0.95, 0.42, st.lid) + Math.abs(st.tilt) * 0.12 * (1 - st.lid);        // lid edges, measured from the middle of the eye
      e.lo.rotation.x = lerp(lerp(0.95, 0.42, st.lid), 0.02, st.smile);
      e.tiltU.rotation.z = -e.s * st.tilt * 0.55; e.tiltL.rotation.z = -e.s * st.tilt * 0.12;
      e.brow.position.set(e.s * 1.95, 2.78 - st.tilt * 0.2 - st.lid * 0.28 + st.smile * 0.1, 2.85); e.brow.rotation.set(0.25, e.s * 0.42, -e.s * (0.12 + st.tilt * 0.6));
    }
    blushM.opacity = st.blush * 0.85; blushM.visible = st.blush > 0.01;
    hornsG.scale.setScalar(Math.max(0.001, st.horn)); hornsG.visible = st.horn > 0.01;
    for (const e of ears) { e.g.rotation.set(0, e.s * (0.25 - st.ear * 0.35), e.s * (0.25 + st.ear * 0.65) + Math.sin(t * 2.3 + e.s) * 0.04); e.g.scale.setScalar(Math.max(0.001, 0.15 + 0.85 * st.horn)); e.g.visible = st.horn > 0.01; }
    bloom.rotation.set(Math.sin(t * 1.7) * 0.08, 0, Math.sin(t * 2.2) * 0.1);
  }
  // cry: 0..1. Call after set() when root is placed. Drops fly out of both eyes in arcs and fall to the ground (y = floor).
  const eyeW = V(), dirW = V(), up = V(0, 1, 0), rq = new THREE.Quaternion();
  function cry(k, t, { floor = 0.1, power = 1 } = {}) {
    tears.visible = k > 0.01; if (!tears.visible) return;
    root.updateMatrixWorld(true);
    head.getWorldQuaternion(rq);
    for (let i = 0; i < TN; i++) {
      const s = i % 2 ? 1 : -1, [a, b, c] = tr[i], life = 0.95 + a * 0.25, age = ((t / life + (i >> 1) / (TN / 2)) % 1 + 1) % 1, tt = age * life;
      (s > 0 ? anchors.eyeL : anchors.eyeR).getWorldPosition(eyeW);
      dirW.set(s * (2.6 + b * 3.4), 4.6 + c * 2.6, 2.2 + a * 2.0).multiplyScalar(power).applyQuaternion(rq);
      p0.copy(eyeW).addScaledVector(dirW, tt); p0.y -= 11 * tt * tt;
      const sz = (0.45 + b * 0.6) * k * Math.min(1, age * 8) * (p0.y < floor ? 0 : 1);
      p1.copy(dirW); p1.y -= 22 * tt; p1.normalize().negate();                         // point of the drop trails behind
      M.compose(p0, Q.setFromUnitVectors(up, p1), E1.set(sz, sz, sz)); tears.setMatrixAt(i, M);
    }
    tears.instanceMatrix.needsUpdate = true;
  }
  set(DRAGON.stand, 0);
  return { root, set, cry, tears, anchors, head, body, torso, bloom, jaw, colors: C, skin };
}
