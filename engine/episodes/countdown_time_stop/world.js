// The clock square on New Year's Eve, with the crowd, fireworks, confetti and small floating things of this episode.
// Everything that can stop runs on one "crowd time" lt, so holding lt still freezes the whole town, and moving it back rewinds it.
//   const W = createWorld(ctx, { crowd: 'countdown' });   W.update(t, { lt, cold, out, clock: [23, 59, 58] });
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import { clockSquare, heroLamp, bench } from '../../lib/clocktown.js';
import { createPerson, contactShadows } from '../../lib/townsfolk.js';
import { fireworks, confetti } from '../../lib/fireworks.js';
import { POSES, addPose, blendPose, idle, walk, clamp01 } from '../../lib/actions.js';
import { rng } from '../../lib/stage.js';
import { createPost } from './post.js';
import { createKid, createIceCream } from './cast.js';

export const STOP = 5.2;                                   // crowd time at which the world stops (26.8 s on the timeline)
export const LAMP = [33, 0, 20];                           // lamp-post corner: the stranger, the bench, the old necklace
export const KID = [11.5, 0, 9];                           // the ice-cream kid
export const EATER = [-22, 0, 27];                        // where the Time Eater comes up
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
const PI = Math.PI;

// ---------- "time has stopped" look: frozen things lose colour and go blue, lamps can go out in a wave ----------
export const TIME = { uCold: { value: 0 }, uCC: { value: V(0, 0, 0) }, uCR: { value: 1e5 }, uInv: { value: 0 }, uOut: { value: 0 }, uOC: { value: V(0, 0, 0) }, uOR: { value: 0 } };
const CHUNK = `uniform float uCold, uCR, uInv, uOut, uOR; uniform vec3 uCC, uOC; varying vec3 vCW;
  float coldK(){ float d = distance(vCW, uCC); float a = 1.0 - smoothstep(uCR - 7.0, uCR, d); return uCold * mix(a, 1.0 - a, uInv); }
  float outK(){ return uOut * (1.0 - smoothstep(uOR - 5.0, uOR, distance(vCW.xz, uOC.xz))); }
  vec3 chill(vec3 c, float e){ float k = coldK() * (1.0 - 0.55 * clamp(e, 0.0, 1.0)); float l = dot(c, vec3(0.3, 0.6, 0.1)); return mix(c, l * vec3(0.60, 0.90, 1.38), k * 0.78); }\n`;
export function chillable(root) {
  root.traverse((o) => { if (!o.material || o.isSprite) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (m.isShaderMaterial || m.userData.cold) continue; m.userData.cold = true; const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), basic = !!(m.isMeshBasicMaterial || m.isLineBasicMaterial || m.isPointsMaterial);
    m.onBeforeCompile = function (s, r) { prev.call(m, s, r); Object.assign(s.uniforms, TIME);
      s.vertexShader = 'varying vec3 vCW;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n { vec4 q = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n vCW = (modelMatrix * q).xyz; }');
      s.fragmentShader = CHUNK + (basic ? s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = chill(outgoingLight * mix(1.0, 0.05, outK()), 0.7);\n#include <opaque_fragment>')
        : s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= mix(1.0, 0.03, outK());').replace('#include <opaque_fragment>', 'outgoingLight = chill(outgoingLight, max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)));\n#include <opaque_fragment>')); };
    m.customProgramCacheKey = () => key + '|chill' + basic; m.needsUpdate = true; } });
}

// ---------- the countdown crowd ----------
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const NEAR = [
  { x: -7.2, z: -1.5, look: [2, 6], act: 'jump', o: { seed: 3, female: false, hair: 'short', hairColor: 0xa83c22, hat: 'top', top: 'coat', topColor: 0x3fae6a, accent: 0xffd23e, scarf: true }, h: 2.5, hatFly: true },
  { x: 7.4, z: -4.5, look: [0, 8], act: 'spill', o: { seed: 8, female: true, hair: 'ponytail', hairColor: 0xc88a3a, hat: null, top: 'puffer', topColor: 0xf27fa6, accent: 0xffffff, scarf: true } },
  { x: -10.6, z: 5.0, look: [-2, -10], act: 'phone', o: { seed: 12, female: true, hair: 'long', hairColor: 0x2b1a14, hat: 'beanie', top: 'coat', topColor: 0x9a5fd0, accent: 0xfff0d0 } },
  { x: -14.8, z: 8.4, look: [-9, -8], act: 'cheer', o: { seed: 14, female: false, hair: 'curly', hairColor: 0x1c1c24, hat: null, top: 'sweater', topColor: 0xf0b02e, accent: 0xe0453a, skin: 0xa56a44 } },
  { x: -5.0, z: -12.5, look: [4, 6], act: 'jump', o: { seed: 17, kid: true, female: true, hair: 'pigtails', hairColor: 0x8a5428, hat: 'party', top: 'dress', topColor: 0x20a5a0, accent: 0xffd23e }, h: 1.9 },
  { x: 5.4, z: -14.5, look: [-2, 0], act: 'pump', o: { seed: 19, female: false, hair: 'side', hairColor: 0xd8d4d0, hat: null, top: 'coat', topColor: 0x2f8fd0, accent: 0xfff0d0, scarf: true, wide: 1.1 }, h: 1.3 },
  { x: -4.8, z: -7.4, look: [2, 8], act: 'jump', o: { seed: 33, female: true, hair: 'long', hairColor: 0xc88a3a, hat: 'beanie', top: 'puffer', topColor: 0xf07a30, accent: 0xffffff }, h: 2.3 },
  { x: 5.6, z: -9.6, look: [-1, 6], act: 'jump', o: { seed: 37, female: false, hair: 'curly', hairColor: 0x1c1c24, hat: null, top: 'sweater', topColor: 0x4a5ad0, accent: 0xffd23e, skin: 0xa56a44 }, h: 2.6 },
  { x: 17.6, z: 4.6, look: [11.5, 9], act: 'gasp', o: { seed: 23, female: true, hair: 'bun', hairColor: 0x8a4a24, hat: null, top: 'coat', topColor: 0xe0453a, accent: 0xfff0d0, scarf: true, skin: 0xffd3b0 } },
  { x: -6.8, z: 11.6, look: [0, -10], act: 'jump', o: { seed: 29, female: false, hair: 'short', hairColor: 0x2b1a14, hat: 'beanie', top: 'puffer', topColor: 0xe0453a, accent: 0xffffff }, h: 2.2 },
  { x: 13.0, z: -8.5, look: [6, 4], act: 'cheer', o: { seed: 31, female: true, hair: 'bob', hairColor: 0xa83c22, hat: 'party', top: 'dress', topColor: 0xf07a30, accent: 0xfff0d0 }, spark: true },
];
function countdownList(seed = 5) {
  const r = rng(seed * 131 + 7), list = NEAR.map((p) => ({ ...p, ry: face(p.x, p.z, ...p.look), ph: r() })), acts = ['jump', 'cheer', 'pump', 'jump', 'wave', 'jump', 'phone', 'clap', 'point', 'jump'];
  const keep = [[0, 4, 6.5], [KID[0], KID[2], 4.6], [LAMP[0], LAMP[2], 13], [EATER[0], EATER[2], 9.5], [0, 18, 7], [9, 19, 7], [-9, 15, 5]]; let i = 0, guard = 0;
  while (list.length < 56 && guard++ < 9000) {
    const a = r() * PI * 2, d = Math.sqrt(r()) * 50, x = Math.sin(a) * d, z = Math.cos(a) * d - 3; if (z > 38 || (Math.abs(x) < 4.4 && z < 12) || keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
    if (Math.hypot(x, z) > 50 || list.some((q) => Math.hypot(q.x - x, q.z - z) < 4.1)) continue;
    const away = r() < 0.3; list.push({ x, z, ry: (away ? face(x, z, 0, 4) : face(x, z, 0, -76)) + (r() - 0.5) * 1.0, act: acts[i % acts.length], h: 1.4 + r() * 1.4, ph: r(), spark: i % 7 === 2, balloon: i % 9 === 4, o: { seed: 40 + i * 3, kid: i % 6 === 5 } }); i++;
  }
  return list;
}
const ARMS = { up: { shoulderL: [-0.25, 0, 2.55], shoulderR: [-0.25, 0, -2.55], elbowL: [-0.35, 0, 0], elbowR: [-0.35, 0, 0], head: [-0.22, 0, 0], torso: [-0.08, 0, 0] }, half: { shoulderL: [-1.0, 0, 0.7], shoulderR: [-1.0, 0, -0.7], elbowL: [-1.7, 0, 0], elbowR: [-1.7, 0, 0], head: [-0.25, 0, 0] } };
const COUNT = [3.0, 3.71, 4.46];                           // crowd time of "three, two, one"
const beat = (lt) => { let k = 0; for (const c of COUNT) if (lt >= c - 0.08) k = Math.max(k, Math.exp(-Math.max(0, lt - c) * 5) * smooth((lt - c + 0.08) / 0.08)); return k; };
function actPose(p, lt) {
  const ph = p.ph * 6.28, w = lt * 2.4 + ph, b = beat(lt), go = clamp01((lt - 4.5 - p.ph * 0.16) / 0.25), idl = idle(lt + ph, 1.2); let pose, y = 0, expr = lt < 2.6 ? 'smile' : 'cheer';
  const calm = { shoulderL: [0.05, 0, 0.1], shoulderR: [0.05, 0, -0.1], elbowL: [-0.25, 0, 0], elbowR: [-0.25, 0, 0], head: [-0.2, 0, 0] }, wait = blendPose(calm, ARMS.half, 0.25 + 0.75 * b);
  const hop = (h, per) => { const u = (lt - 4.5 - p.ph * 0.16) / per; if (u <= 0) return [0, 0]; const n = Math.floor(u), f = u - n, k = Math.min(1, f / 0.8), a = 4 * k * (1 - k); return [h * a * (n ? 0.75 : 1), a]; };
  switch (p.act) {
    case 'jump': { const [yy, a] = hop(p.h ?? 2, 0.92 + p.ph * 0.2); y = yy; pose = blendPose(wait, { ...ARMS.up, shoulderL: [-0.25, 0, 2.55 + Math.sin(w * 3) * 0.12], hipL: [-0.25 - a * 0.55, 0, 0.12 * a], kneeL: [a * 1.25, 0, 0], hipR: [0.15 * a - 0.1, 0, -0.12 * a], kneeR: [a * 0.95, 0, 0], footL: [a * 0.4, 0, 0], footR: [a * 0.5, 0, 0], hipsY: -(1 - a) * 0.12 * go }, go); break; }
    case 'cheer': pose = blendPose(wait, { ...ARMS.up, torso: [-0.08, Math.sin(w) * 0.12, Math.sin(w * 1.5) * 0.06], shoulderL: [-0.25, 0, 2.5 + Math.sin(w * 2.6) * 0.2], shoulderR: [-0.25, 0, -2.5 + Math.sin(w * 2.6) * 0.2], hipsY: -Math.abs(Math.sin(w * 1.6)) * 0.12 }, go); break;
    case 'pump': { const [yy, a] = hop(p.h ?? 1.2, 1.0 + p.ph * 0.2); y = yy; pose = blendPose(wait, { shoulderR: [-2.75 + Math.sin(w * 3) * 0.2, 0, -0.2], elbowR: [-0.35, 0, 0], shoulderL: [-0.6, 0, 0.35], elbowL: [-1.6, 0, 0], head: [-0.28, 0, 0], kneeL: [a * 0.9, 0, 0], hipL: [-a * 0.6, 0, 0], kneeR: [a * 0.4, 0, 0] }, Math.max(go, b)); break; }
    case 'phone': pose = { shoulderR: [-2.05 + Math.sin(w * 0.5) * 0.04, 0.2, -0.05], elbowR: [-0.55, 0, 0], shoulderL: [-0.5, 0, 0.12], elbowL: [-1.4, 0, 0], head: [-0.3, 0.1, 0] }; expr = lt < 4.5 ? 'smile' : 'laugh'; break;
    case 'clap': { const c = Math.abs(Math.sin(w * 3.4)); pose = { shoulderL: [-1.25, -0.25 - c * 0.25, 0.1], shoulderR: [-1.25, 0.25 + c * 0.25, -0.1], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], head: [-0.2, 0, 0], hipsY: -Math.abs(Math.sin(w * 1.7)) * 0.08 }; break; }
    case 'wave': pose = blendPose(wait, { shoulderR: [-0.3, 0, -2.35 + Math.sin(w * 2.6) * 0.28], elbowR: [-0.7, 0, 0], shoulderL: [-0.1, 0, 0.25], elbowL: [-0.3, 0, 0], head: [-0.2, 0, 0.05] }, go); break;
    case 'point': pose = { shoulderR: [-2.35, 0.15, -0.1], elbowR: [-0.08, 0, 0], shoulderL: [-0.4, 0, 0.35], elbowL: [-1.2, 0, 0], head: [-0.42, 0, 0], torso: [-0.1, 0, 0] }; expr = 'wow'; break;
    case 'spill': pose = { shoulderR: [-1.55, 0, -0.5], elbowR: [-0.5, 0, 0], shoulderL: [-0.9, 0, 0.9], elbowL: [-1.2, 0, 0], torso: [-0.16, 0.2, 0.06], head: [-0.1, -0.2, 0], hipR: [-0.5, 0, 0], kneeR: [0.7, 0, 0] }; expr = 'wow'; break;
    case 'gasp': pose = { shoulderL: [-1.9, -0.35, 0.1], elbowL: [-1.75, 0, 0], shoulderR: [-1.2, 0, -0.2], elbowR: [-0.3, 0, 0], torso: [0.12, 0, 0] }; expr = 'wow'; break;
    default: pose = calm;
  }
  return { pose: addPose(pose, idl), y, expr };
}
const phoneGeo = new THREE.BoxGeometry(0.42, 0.78, 0.07), balloonCols = [0xff4a6a, 0x4ab8ff, 0xffd23e, 0x9a6aff, 0x5ad07a];
function addProps(p, P, scene) {                                                                    // things people hold
  if (p.act === 'phone') { const m = new THREE.Mesh(phoneGeo, T.mat(0x22242e, { rough: 0.4 })); m.position.set(0, -1.12, 0.12); m.rotation.x = 1.25; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.68), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.1, 1.7), toneMapped: false })); s.position.z = -0.04; s.rotation.y = PI; m.add(s); P.joints.elbowR.add(m); }
  if (p.balloon) { const g = new THREE.Group(), c = balloonCols[p.o.seed % 5], b = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0.18 })); b.scale.y = 1.18; b.castShadow = true; g.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 4.6, 4), T.mat(0xf0f0f0)); s.position.y = -3.3; g.add(s); scene.add(g); p.bal = g; }
  if (p.spark) { p.sp = T.glowSprite(scene, { color: 0xffc860, size: 1.8, intensity: 2.4 }); p.sp2 = T.glowSprite(scene, { color: 0xffffff, size: 0.7, intensity: 4 }); }
}

// ---------- the strolling crowd earlier that night: everyone has their own way and pace, nobody walks into anyone ----------
export function strollList(seed = 9, dur = 18.5) {
  const r = rng(seed * 77 + 3), list = [], still = [], ob = [[LAMP[0], LAMP[2], 8.5]]; const pairs = [[-30, 24], [-41, -6], [-14, -34], [20, -30], [40, -12], [-20, 6], [8, 30]];
  pairs.forEach(([x, z], i) => { const a = r() * 6.28, d = 1.75; for (const s of [-1, 1]) still.push({ x: x + Math.cos(a) * d * s, z: z + Math.sin(a) * d * s, ry: face(x + Math.cos(a) * d * s, z + Math.sin(a) * d * s, x, z), act: s > 0 ? 'talk' : 'listen', ph: r(), o: { seed: 200 + i * 5 + s } }); ob.push([x, z, 4.6]); });
  // the stranger's way through the crowd is kept free
  const way = []; for (let k = 0; k <= 20; k++) way.push(k / 20 * dur);
  let guard = 0; while (list.length < 30 && guard++ < 9000) {
    const a = r() * 6.28, R0 = 20 + r() * 34, x = Math.sin(a) * R0, z = Math.cos(a) * R0 - 4, dir = r() * 6.28, v = 3.2 + r() * 3.2, dx = Math.sin(dir), dz = Math.cos(dir); let ok = true;
    for (let k = 0; k <= 46 && ok; k++) { const t = k / 46 * dur, px = x + dx * v * t, pz = z + dz * v * t; if (Math.hypot(px, pz) > 57 && t < 12) ok = false; if (pz < -60) ok = false; for (const [ox, oz, or] of ob) if (Math.hypot(px - ox, pz - oz) < or) { ok = false; break; } const s = strangerPath(t + 4.1); if (t > 3.6 && t < 8.6 && Math.hypot(px - s[0], pz - s[1]) < 4.2) ok = false; if (ok) for (const q of list) if (Math.hypot(px - q.x - q.dx * q.v * t, pz - q.z - q.dz * q.v * t) < 3.7) { ok = false; break; } }
    if (ok) list.push({ x, z, dx, dz, v, ry: dir, act: 'stroll', ph: r(), balloon: list.length % 8 === 3, o: { seed: 300 + list.length * 3, kid: list.length % 7 === 6 } });
  }
  return [...still, ...list];
}
// The stranger walks from the crowd in the middle to the lamp post (timeline seconds 8.2 -> 11.6)
export function strangerPath(t) { const k = clamp01((t - 8.0) / 4.2), a = [8, 0], b = [22.6, 21.9], q = k * (2 - k * 1) * 1; const s = k < 1 ? k + 0.12 * Math.sin(k * PI) : 1; return [a[0] + (b[0] - a[0]) * Math.min(1, s), a[1] + (b[1] - a[1]) * Math.min(1, s) + Math.sin(k * PI) * 3, q]; }
function strollPose(p, lt) {
  const ph = p.ph * 6.28; if (p.act === 'stroll') { const c = p.v / (p.o.kid ? 3.3 : 5.0); return { pose: addPose(walk(lt + p.ph * 3, { speed: c, amount: 0.95 }), { head: [-0.12, Math.sin(lt * 0.8 + ph) * 0.35, 0] }), y: 0, expr: 'smile', x: p.x + p.dx * p.v * lt, z: p.z + p.dz * p.v * lt }; }
  const g = Math.sin(lt * 2.6 + ph), t = p.act === 'talk'; return { pose: addPose(t ? { shoulderR: [-0.9 + g * 0.25, 0, -0.25], elbowR: [-1.3 - g * 0.3, 0, 0], shoulderL: [-0.3, 0, 0.15], elbowL: [-0.7 + g * 0.2, 0, 0], head: [Math.sin(lt * 3 + ph) * 0.08, 0, 0] } : { shoulderL: [-0.5, -0.2, 0.1], elbowL: [-1.5, 0, 0], shoulderR: [-0.4, 0.2, -0.1], elbowR: [-1.4, 0, 0], head: [Math.sin(lt * 2.2 + ph) * 0.12, 0, 0] }, idle(lt + ph, 1.4)), y: 0, expr: t ? 'laugh' : 'smile' };
}

export function createWorld(ctx, { crowd = 'countdown', kid = crowd === 'countdown', fw = true, shadow = 46, houses = 90 } = {}) {
  const { stage, scene, lights } = ctx; T.toonLighting(stage, lights, 'night'); const S = clockSquare(stage, scene, { houses }), post = createPost(stage), extra = new THREE.Group(); scene.add(extra); post.u.exposure.value = 1.2; post.u.tint.value.set(0.99, 0.97, 1.05);
  const lamp = heroLamp(S.root, { x: LAMP[0] / 3, z: LAMP[2] / 3, ry: PI + 0.5, light: 26 }), seat = bench(S.root, { x: LAMP[0] / 3 + 1.55, z: LAMP[2] / 3 + 0.25, ry: PI + 0.5 }), lampLight = lamp.light.intensity;
  const list = crowd === 'countdown' ? countdownList() : crowd === 'stroll' ? strollList() : [], people = list.map((p) => { const P = createPerson(p.o); scene.add(P.root); P.root.position.set(p.x, 0, p.z); P.root.rotation.y = p.ry; addProps(p, P, extra); if (Math.hypot(p.x, p.z) > 34) P.meshes.forEach((m) => { m.castShadow = false; }); return Object.assign(P, { p }); });
  const cs = contactShadows(scene, list.length + 6, { opacity: 0.6 }), v = V(0, 0, 0);
  let K = null; if (kid) { const k = createKid(), ic = createIceCream(); k.root.position.set(...KID); k.root.rotation.y = 0.35; scene.add(k.root); ic.cone.scale.setScalar(1.05); k.joints.elbowR.add(ic.cone); ic.cone.position.set(0, -1.02, 0.12); ic.cone.rotation.x = PI / 2 + 0.55; scene.add(ic.full, ic.bitten); for (const g of [ic.full, ic.bitten, ic.cone]) g.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.userData.cold = true; } }); K = { person: k, ...ic, scoop: V(0, 0, 0) }; }
  const F = fw ? fireworks(scene, { pixelHeight: stage.height, bursts: [
    { t: 4.62, at: [-70, 168, -235], r: 52, color: 0xff3d63, color2: 0xffd070 }, { t: 4.7, at: [78, 196, -250], r: 56, color: 0x39b8ff, color2: 0xffffff }, { t: 4.82, at: [-18, 238, -300], r: 50, color: 0xffb52e, color2: 0xff7a3a }, { t: 4.9, at: [38, 150, -215], r: 34, color: 0xb06aff, color2: 0xff9ae0 }, { t: 4.98, at: [-120, 220, -280], r: 40, color: 0x4aff9a, color2: 0xffffff },
    { t: 4.66, at: [120, 150, 190], r: 48, color: 0xff3d63, color2: 0xffd070 }, { t: 4.8, at: [-80, 170, 230], r: 52, color: 0x39b8ff, color2: 0xffffff }, { t: 4.9, at: [20, 210, 260], r: 50, color: 0xffb52e, color2: 0xff7a3a }, { t: 4.78, at: [-190, 160, 20], r: 44, color: 0xb06aff, color2: 0xff9ae0 }, { t: 4.86, at: [200, 180, 0], r: 46, color: 0x4aff9a, color2: 0xffffff },
    ...[[-50, 190, -240, 0xff4ad0], [60, 170, -225, 0xffd23e], [0, 230, -270, 0x4ad0ff], [-95, 160, -230, 0x7aff6a], [100, 215, -260, 0xff5a3a], [-20, 175, -220, 0xffffff], [45, 240, -280, 0xb06aff], [-70, 215, -250, 0xffb52e], [80, 160, -225, 0xff3d63], [10, 200, -240, 0x39b8ff], [-110, 200, -260, 0xff8ad0], [30, 165, -215, 0x4aff9a]].map(([x, y, z, c], i) => ({ t: 6.0 + i * 0.62, at: [x, y, z], r: 44 + (i % 3) * 8, color: c, color2: i % 2 ? 0xffffff : 0xffd070, kind: i % 5 === 3 ? 'willow' : undefined, n: 110 })),
    ...Array.from({ length: 14 }, (_, i) => ({ t: 14.2 + i * 1.35, at: [[-85, 40, -30, 95, 5, -60, 70][i % 7], 175 + (i * 37) % 60, -235 - (i * 23) % 50], r: 42 + (i % 3) * 8, color: [0xffd23e, 0x4ad0ff, 0xff4ad0, 0x7aff6a, 0xff5a3a, 0xb06aff][i % 6], color2: i % 2 ? 0xffffff : 0xffd070, kind: i % 4 === 1 ? 'willow' : undefined, n: 100 }))] }) : null;
  const C = fw ? confetti(scene, { center: [0, 0, -4], area: [74, 66], height: 26, count: 520, size: 0.5, start: 4.5 }) : null;
  let hatM = null, drops = null; if (crowd === 'countdown') { const hp = people[0]; hatM = hp.hat; const r = rng(3); drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshStandardMaterial({ color: 0xffb040, roughness: 0.2, emissive: 0xc06010, emissiveIntensity: 0.6 }), 26); drops.userData.s = Array.from({ length: 26 }, () => [r() - 0.3, 0.7 + r() * 1.5, r() - 0.5, 0.5 + r() * 1.3]); drops.frustumCulled = false; scene.add(drops);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.55, 12), T.mat(0xe0453a, { rough: 0.6 })); cup.castShadow = true; scene.add(cup); drops.userData.cup = cup; }
  chillable(scene);
  const key = lights.key, hemi0 = lights.hemi.intensity, key0 = key.intensity, fill0 = lights.fill.intensity, rim0 = lights.rim.intensity, rimC = lights.rim.color.clone(), M4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = V(1, 1, 1), kdir = key.position.clone();
  scene.add(key.target);
  return { S, post, lamp, bench: seat, people, list, kid: K, fw: F, confetti: C, cs, extra, lights, tower: S.tower, dial: S.dial, first: list.length,
    lampPos: V(...LAMP), hook: V(...LAMP).add(lamp.hook.clone().applyAxisAngle(V(0, 1, 0), PI + 0.5).multiplyScalar(3)),
    // aim the shadow light at what the camera shows (r = half size of the area with shadows)
    focus(x, z, r = shadow) { key.target.position.set(x, 0, z); key.position.set(x + kdir.x * 2.4, kdir.y * 2.4, z + kdir.z * 2.4); const c = key.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 5; c.far = 150; c.updateProjectionMatrix(); } key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; },
    // who would stand between the lens and the subject at any moment from a to b (crowd time)? lines = [[camX, camZ, subjectX, subjectZ], ...]
    blockers(a, b, lines, r = 2.6) { const out = new Set(); people.forEach((P, i) => { const p = P.p; for (let k = 0; k <= 14; k++) { const u = a + (b - a) * k / 14, x = p.x + (p.dx || 0) * (p.v || 0) * u, z = p.z + (p.dz || 0) * (p.v || 0) * u; for (const [ax, az, bx, bz] of lines) { const dx = bx - ax, dz = bz - az, q = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(x - ax - dx * q, z - az - dz * q) < r) return out.add(i); } } }); return out; },
    hide(spots = [], set = null) { people.forEach((P, i) => { P.root.visible = !(set && set.has(i)) && !spots.some(([x, z, r]) => Math.hypot(P.p.x - x, P.p.z - z) < r); if (P.p.bal) P.p.bal.visible = P.root.visible; if (P.p.sp) P.p.sp.visible = P.p.sp2.visible = P.root.visible; }); },
    // lt = crowd time, cold 0..1 = frozen look, out 0..1 = lamps out (outR = how far the dark has spread from outC), clock = [h, m, s]
    update(t, { lt = 0, cold = 0, coldC = null, coldR = 1e5, inv = 0, out = 0, outC = null, outR = 1e5, clock = [23, 50, 0], dim = 1, fwk = 1, sky = cold, bulbs = 1, scoop = 'full', dial = 1, air = lt, hold = 26.8 } = {}) {
      S.update(t, { bulbs: 1 }); if (S.strings) S.strings.update(cold > 0.5 && !inv ? (hold === 26.8 ? STOP : hold) : t, bulbs); T.tick(cold > 0.5 && !inv ? hold : t); S.sky.update(cold > 0.5 && !inv ? hold : t); S.tower.setTime(...clock); S.tower.setGlow(0.95 * dial * (1 - 0.45 * out), out > 0 ? [1, 1 - 0.1 * out, 1 - 0.2 * out] : [1, 1, 1]);
      TIME.uCold.value = cold; if (coldC) TIME.uCC.value.copy(coldC); TIME.uCR.value = coldR; TIME.uInv.value = inv; TIME.uOut.value = out; if (outC) TIME.uOC.value.copy(outC); TIME.uOR.value = outR; S.sky.uniforms.cold.value = sky;
      const lit = 1 - 0.5 * out; let fl = F && air > 4 ? F.light(air) : null; const fk = fl ? fl.k * fwk : 0; lights.hemi.intensity = hemi0 * dim * (1 - 0.35 * out) + fk * 0.12; key.intensity = key0 * dim * lit; lights.fill.intensity = fill0 * dim; lights.rim.intensity = rim0 * (1 - 0.3 * out) + fk * 1.6; lights.rim.color.copy(rimC); if (fk > 0) lights.rim.color.lerp(fl.color, Math.min(0.7, fk * 0.6));
      S.pools.k = 1 - out * 0.97; lamp.light.intensity = lampLight * (1 - out) * (0.97 + 0.03 * Math.sin(t * 13));
      people.forEach((P, i) => { const p = P.p, a = p.act === 'stroll' || p.act === 'talk' || p.act === 'listen' ? strollPose(p, lt) : actPose(p, lt), x = a.x ?? p.x, z = a.z ?? p.z; P.root.position.set(x, a.y, z); P.setPose(a.pose); P.setExpression(a.expr); cs.set(i, x, P.root.visible ? z : -999, (P.kid ? 2.2 : 3.2), a.y);
        if (p.bal) { p.bal.position.set(x + 1.2 + Math.sin(lt * 1.1 + p.ph * 6) * 0.35, a.y * 0.5 + 8.6 + Math.sin(lt * 1.7 + p.ph * 9) * 0.2, z + 0.4); p.bal.rotation.z = Math.sin(lt * 1.1 + p.ph * 6) * 0.08; }
        if (p.sp) { P.joints.elbowL.updateWorldMatrix(true, false); v.set(0, -1.25, 0.1).applyMatrix4(P.joints.elbowL.matrixWorld); p.sp.position.copy(v); p.sp2.position.copy(v); const f = 0.75 + 0.25 * Math.sin(lt * 37 + p.ph * 20) * Math.sin(lt * 23); p.sp.scale.setScalar(2.2 * f); p.sp2.scale.setScalar(0.8 * f); } });
      if (F) { F.uniforms.uK.value = fwk; F.points.visible = air > 3.4 && fwk > 0.01; if (F.points.visible) F.update(air); } if (C) { C.mesh.visible = air > 4.5; if (C.mesh.visible) C.update(air); }
      if (hatM) { const k = clamp01((lt - 4.55) / 0.5); hatM.position.y = lt > STOP + 0.001 ? Math.max(0, 1.5 - (lt - STOP) * 4) : k * 1.5; hatM.rotation.set(-0.25 * k, 0.5 * k, 0.3 * k); }
      if (drops) { const P = people[1], c = drops.userData.cup, e = P.joints.elbowR; e.updateWorldMatrix(true, false); const u = lt - 4.55; v.set(0, -1.15, 0.2).applyMatrix4(e.matrixWorld); c.position.copy(v); c.rotation.set(0.3 + clamp01(u * 3) * 0.7, 0, 0.5 * clamp01(u * 3)); drops.visible = u > 0 && u < 1.6; if (drops.visible) { drops.userData.s.forEach(([x, y, z, s], i) => { M4.compose(sc.set(v.x + (x * 2.2 - 0.6) * u, v.y + 0.35 + y * 3.4 * u - 6.5 * u * u, v.z + (z * 2 + 0.9) * u), qq, new THREE.Vector3(s, s, s)); drops.setMatrixAt(i, M4); }); drops.instanceMatrix.needsUpdate = true; } sc.set(1, 1, 1); }
      if (K) { const k = K.person, u = clamp01((lt - 4.75) / 0.45), fall = lt > STOP ? 0 : u; k.setPose(addPose({ shoulderR: [-1.15, 0.15, -0.1], elbowR: [-0.45, 0, 0], shoulderL: [-0.9 * u, 0, 0.5 * u], elbowL: [-1.1 * u, 0, 0], torso: [0.1 * u, 0, 0], head: [0.18 * u - 0.1, -0.12 * u, 0] }, idle(lt, 0.8))); k.setExpression(u > 0.1 ? 'wow' : 'smile'); k.root.updateMatrixWorld(true); v.set(0, -1.02, 0.12).applyMatrix4(k.joints.elbowR.matrixWorld);
        const up = V(0, 1, 0).transformDirection(K.cone.matrixWorld); K.scoop.copy(v).addScaledVector(up, 0.42).add(V(0.28 * fall, -0.12 * fall * fall - 0.05, 0.55 * fall)); for (const [m, n] of [[K.full, 'full'], [K.bitten, 'bitten']]) { m.visible = scoop === n; m.position.copy(K.scoop); m.rotation.set(0.35 * fall, n === 'bitten' ? (K.biteYaw ?? -0.75) : 0.35, -0.5 * fall); } cs.set(list.length, KID[0], KID[2], 2.3); }
    } };
}

// ---------- camera ----------
// keys: [[t, { p: [x,y,z], l: [x,y,z], f: fov, r: roll }, ease?], ...] with a little hand-held life on top
export function rig(camera, keys, t, { ease = (x) => x * x * (3 - 2 * x), shake = 0, near = 0.3, life = 1 } = {}) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : (b[2] || ease)(clamp01((t - a[0]) / (b[0] - a[0] || 1))), A = a[1], B = b[1], mix = (x, y) => x + (y - x) * k;
  const n = (s, f) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4, d = Math.hypot(A.p[0] - A.l[0], A.p[1] - A.l[1], A.p[2] - A.l[2]) * 0.0022 * life;
  camera.position.set(mix(A.p[0], B.p[0]) + n(1, 0.9) * d + n(5, 31) * shake, mix(A.p[1], B.p[1]) + n(2, 1.1) * d + n(6, 37) * shake, mix(A.p[2], B.p[2]) + n(8, 27) * shake * 0.5); camera.fov = mix(A.f ?? 35, B.f ?? 35); camera.near = near; camera.updateProjectionMatrix();
  camera.lookAt(mix(A.l[0], B.l[0]) + n(3, 0.8) * d, mix(A.l[1], B.l[1]) + n(4, 1.0) * d, mix(A.l[2], B.l[2])); camera.rotateZ(mix(A.r ?? 0, B.r ?? 0) + n(7, 0.7) * 0.0022 * life + n(9, 29) * shake * 0.03); camera.updateMatrixWorld(true);
}
export const E = { lin: (x) => x, in: (x) => x * x * x, out: (x) => 1 - Math.pow(1 - x, 3), io: (x) => x * x * (3 - 2 * x), back: (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2) };
// value tracks: num([[t, value | [..], ease?], ...], t) interpolates, pick([[t, anything], ...], t) steps
export function num(tr, t, e = E.io) { if (t <= tr[0][0]) return tr[0][1]; for (let i = 0; i < tr.length - 1; i++) { const [a, va] = tr[i], [b, vb, f] = tr[i + 1]; if (t <= b) { const k = (f || e)(clamp01((t - a) / (b - a || 1))); return Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * k) : va + (vb - va) * k; } } return tr[tr.length - 1][1]; }
export const pick = (tr, t) => { let v = tr[0][1]; for (const [a, x] of tr) if (t >= a) v = x; return v; };
// steps along a path at a given distance walked: feet match the ground
export const steps = (d, { run = false, amount = 1, stride = run ? 9 : 5.1 } = {}) => walk(d / stride, { speed: 1, run, amount });
export const dist = (camera, p) => camera.position.distanceTo(Array.isArray(p) ? V(...p) : p);
