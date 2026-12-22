// Spin Battle EP3: the arena, แมน, เรด, everything the wheels gave them, and place(): puts one frame together.
// Every scene of the episode uses this, so faces, outfits, forms and light stay the same from cut to cut.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createRival } from '../../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../../lib/viewer.js';
import { createAura } from '../../lib/forms.js';
import * as F2 from '../../lib/forms_v2.js';
import * as X from '../../lib/battle_fx.js';
import * as A from '../../lib/actions.js';

export const V = F2.V, TOP = ARENA_TOP, GREEN = VIEWER_ACCENTS.green;
const { clamp01, lerp, ease } = A;
export const env = (a, a0, a1, a2, a3) => ease.inOut(clamp01((a - a0) / (a1 - a0))) * (1 - ease.inOut(clamp01((a - a2) / (a3 - a2))));

// ---------------------------------------------------------------- poses made for this episode
export const PO = {
  guard: { torso: [0.12, -0.3, 0], head: [-0.06, 0.26, 0], shoulderL: [-1.0, 0, 0.35], elbowL: [-1.6, 0, 0], shoulderR: [-0.85, 0, -0.4], elbowR: [-1.7, 0, 0], hipL: [-0.38, 0, 0.14], kneeL: [0.38, 0, 0], hipR: [0.32, 0, -0.14], kneeR: [0.22, 0, 0], hipsY: -0.18 },
  batGuard: { torso: [0.08, -0.22, 0], head: [-0.02, 0.2, 0], shoulderL: [-0.7, 0, 0.35], elbowL: [-1.3, 0, 0], hipL: [-0.34, 0, 0.14], kneeL: [0.34, 0, 0], hipR: [0.3, 0, -0.14], kneeR: [0.2, 0, 0], hipsY: -0.16 },
  hurt: { torso: [-0.38, 0.18, 0.06], head: [-0.32, 0.18, 0.1], shoulderL: [-1.0, 0, 0.95], elbowL: [-0.5, 0, 0], shoulderR: [-0.7, 0, -1.05], elbowR: [-0.5, 0, 0], hipL: [-0.42, 0, 0.1], kneeL: [0.5, 0, 0], hipR: [0.36, 0, -0.1], hipsY: -0.12 },
  shield: { torso: [0.22, 0.1, 0], head: [0.28, 0, 0], shoulderL: [-1.55, 0.3, 0.05], elbowL: [-1.75, 0, 0], shoulderR: [-1.55, -0.3, -0.05], elbowR: [-1.75, 0, 0], hipL: [-0.55, 0, 0.12], kneeL: [0.7, 0, 0], hipR: [0.25, 0, -0.12], kneeR: [0.4, 0, 0], hipsY: -0.32 },
  inhale: { torso: [-0.3, 0, 0], head: [-0.28, 0, 0], shoulderL: [0.55, 0, 0.55], elbowL: [-0.7, 0, 0], shoulderR: [0.55, 0, -0.55], elbowR: [-0.7, 0, 0], hipL: [-0.2, 0, 0.12], hipR: [0.2, 0, -0.12], hipsY: 0.02 },
  blow: { torso: [0.34, 0, 0], head: [-0.2, 0, 0], shoulderL: [0.75, 0, 0.62], elbowL: [-0.4, 0, 0], shoulderR: [0.75, 0, -0.62], elbowR: [-0.4, 0, 0], hipL: [-0.55, 0, 0.14], kneeL: [0.55, 0, 0], hipR: [0.4, 0, -0.14], hipsY: -0.24 },
  shout: { torso: [0.26, 0, 0], head: [-0.24, 0, 0], shoulderL: [0.35, 0, 1.0], elbowL: [-1.0, 0, 0], shoulderR: [0.35, 0, -1.0], elbowR: [-1.0, 0, 0], hipL: [-0.4, 0, 0.26], kneeL: [0.35, 0, 0], hipR: [0.05, 0, -0.26], kneeR: [0.2, 0, 0], hipsY: -0.22 },
  bowAim: { torso: [0, -0.95, 0], head: [0, 0.93, 0], hipL: [-0.38, -0.2, 0.14], kneeL: [0.2, 0, 0], hipR: [0.36, -0.2, -0.14], hipsY: -0.12 },
  rockLift: { torso: [-0.2, 0, 0], head: [-0.15, 0, 0], shoulderL: [-2.75, 0, 0.12], elbowL: [-0.3, 0, 0], shoulderR: [-2.75, 0, -0.12], elbowR: [-0.3, 0, 0], hipL: [-0.2, 0, 0.16], kneeL: [0.3, 0, 0], hipR: [0.15, 0, -0.16], kneeR: [0.2, 0, 0], hipsY: -0.08 },
  rockThrow: { torso: [0.48, 0, 0], head: [-0.35, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [-0.05, 0, 0], shoulderR: [-1.35, 0, -0.1], elbowR: [-0.05, 0, 0], hipL: [-0.8, 0, 0.12], kneeL: [0.8, 0, 0], hipR: [0.5, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.38 },
  slam: { torso: [0.8, 0, 0], head: [-0.6, 0, 0], shoulderL: [-1.15, 0, 0.05], elbowL: [-0.1, 0, 0], shoulderR: [-1.15, 0, -0.05], elbowR: [-0.1, 0, 0], hipL: [-1.35, 0, 0.3], kneeL: [1.75, 0, 0], hipR: [-1.2, 0, -0.3], kneeR: [1.7, 0, 0], footL: [-0.4, 0, 0], footR: [-0.5, 0, 0], hipsY: -1.0 },
  pant: { torso: [0.62, 0, 0], head: [0.05, 0, 0], shoulderL: [-0.95, 0, 0.05], elbowL: [-0.15, 0, 0], shoulderR: [-0.95, 0, -0.05], elbowR: [-0.15, 0, 0], hipL: [-0.5, 0, 0.18], kneeL: [0.6, 0, 0], hipR: [-0.42, 0, -0.18], kneeR: [0.55, 0, 0], hipsY: -0.34 },
  kneel: { torso: [0.3, 0, 0], head: [-0.1, 0, 0], shoulderL: [-0.75, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.5, 0, -0.2], elbowR: [-0.3, 0, 0], hipL: [-1.5, 0, 0.12], kneeL: [1.45, 0, 0], hipR: [0.12, 0, -0.08], kneeR: [1.55, 0, 0], footR: [0.7, 0, 0], hipsY: -1.12 },
  slump: { torso: [0.3, 0.08, 0.06], head: [0.55, 0.1, 0.12], shoulderL: [0.25, 0, 0.28], elbowL: [-0.35, 0, 0], shoulderR: [0.2, 0, -0.32], elbowR: [-0.3, 0, 0], hipL: [-1.6, 0, 0.26], hipR: [-1.5, 0, -0.3], kneeL: [0.25, 0, 0], kneeR: [0.6, 0, 0], hipsY: -1.85 },
  tremble: { torso: [0.2, 0, 0], head: [0.0, 0, 0], shoulderL: [-0.62, -0.5, 0.12], elbowL: [-1.75, 0, 0], shoulderR: [-0.62, 0.5, -0.12], elbowR: [-1.75, 0, 0], hipL: [-0.5, 0, -0.1], kneeL: [0.9, 0, 0], hipR: [-0.5, 0, 0.1], kneeR: [0.9, 0, 0], hipsY: -0.5 },
  flick: { torso: [0.1, 0.2, 0], head: [0.1, 0, 0], shoulderR: [-1.4, 0, -0.1], elbowR: [-0.2, 0, 0], shoulderL: [-1.1, -0.5, 0.05], elbowL: [-1.9, 0, 0], hipL: [-0.4, 0, -0.06], kneeL: [0.75, 0, 0], hipR: [-0.4, 0, 0.06], kneeR: [0.75, 0, 0], hipsY: -0.4 },
  fly: { torso: [-0.5, 0, 0], head: [0.35, 0, 0], shoulderL: [-1.7, 0, 0.5], elbowL: [-0.2, 0, 0], shoulderR: [-1.7, 0, -0.5], elbowR: [-0.2, 0, 0], hipL: [-1.2, 0, 0.15], kneeL: [0.3, 0, 0], hipR: [-1.0, 0, -0.15], kneeR: [0.4, 0, 0] },
  lying: { head: [-0.1, 0.3, 0], shoulderL: [-0.1, 0, 1.25], elbowL: [-0.2, 0, 0], shoulderR: [-0.1, 0, -1.15], elbowR: [-0.3, 0, 0], hipL: [-0.1, 0, 0.3], kneeL: [0.35, 0, 0], hipR: [0, 0, -0.25] },
  lift: { torso: [-0.12, 0, 0], head: [-0.38, 0, 0], shoulderL: [-2.95, 0, 0.12], elbowL: [-0.05, 0, 0], shoulderR: [-2.95, 0, -0.12], elbowR: [-0.05, 0, 0] },
  clutch: { torso: [-0.15, 0.25, 0.1], head: [-0.2, -0.3, 0.15], shoulderL: [-2.0, 0.2, 0.3], elbowL: [-1.7, 0, 0], shoulderR: [-1.6, 0, -0.9], elbowR: [-0.6, 0, 0], hipL: [-0.3, 0, 0.14], hipR: [0.35, 0, -0.14], hipsY: -0.08 },
  trip: { torso: [-0.55, 0.1, 0.12], head: [0.1, 0, 0], shoulderL: [-1.2, 0, 1.2], shoulderR: [-1.0, 0, -1.3], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipL: [-1.15, 0, 0.1], kneeL: [0.25, 0, 0], hipR: [0.2, 0, -0.1], kneeR: [0.5, 0, 0], hipsY: -0.25 },
  taunt: { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0], shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0] },
};
export const mixPose = (a, b, k) => (k <= 0.001 ? a : k >= 0.999 ? b : A.blendPose(a, b, k));

// ---------------------------------------------------------------- light: 'split' = the wheel scene (cameras in front of each fighter),
// 'fight' = cameras on the +x side (แมน on the left of the screen, เรด on the right, same as the HP bars)
export function setLight(lights, stage, kind) {
  const L = kind === 'split' ? { key: [0xffb27a, 2.6, [-9, 15, -12]], rim: [0xd0a0ff, 2.0, [10, 11, 14]], hemi: 1.02, fill: 0.58 } : { key: [0xffbe88, 2.7, [11, 13, -11]], rim: [0xe6b8ff, 2.3, [11, 9, 12]], hemi: 1.08, fill: 0.66 };
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1]; lights.key.position.set(...L.key[2]);
  Object.assign(lights.key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1]; lights.rim.position.set(...L.rim[2]);
  lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = L.hemi;
  lights.fill.color.set(0x6a5a8a); lights.fill.intensity = L.fill; stage.renderer.toneMappingExposure = 1.1;
}

// A light that touches a surface makes one endlessly bright pixel, and the glow step then paints a big black block over that frame.
// This step runs just before the glow: it caps such a pixel (or swaps a broken one for its neighbour); normal pixels pass through unchanged.
export function guardGlow(stage) {
  const pass = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; bool bad(vec3 c){ return any(isnan(c)) || any(isinf(c)); }
      void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c.rgb)) { c = texture2D(tDiffuse, vUv + vec2(0.003, 0.0)); if (bad(c.rgb)) c = texture2D(tDiffuse, vUv - vec2(0.0, 0.003)); if (bad(c.rgb)) c = vec4(0.0, 0.0, 0.0, 1.0); } c.rgb = min(c.rgb, vec3(60.0)); gl_FragColor = c; }` });
  stage.composer.insertPass(pass, stage.composer.passes.indexOf(stage.bloomPass));
}

export function createCast({ scene, stage, lights }, { light = 'fight', spikes = [], seed = 3 } = {}) {
  guardGlow(stage);
  const arena = createArena(scene); setLight(lights, stage, light);
  const man = createViewer({ name: '@แมน', accent: GREEN }), red = createRival();
  for (const f of [man, red]) { f.root.rotation.order = 'YXZ'; scene.add(f.root); }
  const kit = {
    slime: F2.slimeKit(scene, man), earth: F2.earthOrbit(scene, man), bow: F2.bowKit(scene, man), wake: F2.awakenKit(man), cat: F2.catKit(scene, { collar: GREEN }),
    demon: F2.demonKit(scene, red), aura: createAura(scene, red, { count: 200, seed: 8 }), bat: F2.batKit(scene, red), frog: F2.frogKit(scene), mouth: X.createMouth(red),
  };
  const fx = {
    flame: X.createFlame(scene, 320), shout: X.createShout(scene), swoosh: X.createSwoosh(scene, { color: 0xffa050 }), scratch: X.createScratch(scene), plus: X.createPlus(scene), arrow: F2.createArrow(scene, { accent: GREEN }),
    puffs: X.createPuffs(scene, 420, { seed }), sparks: X.createPuffs(scene, 260, { soft: false, seed: seed + 1 }), stones: X.createDebris(scene, 130, { seed }),
    drops: X.createDebris(scene, 70, { geo: new THREE.SphereGeometry(1, 8, 6), mat: F2.std(0x2ee878, { rough: 0.1, emissive: 0x18a850, ei: 0.4 }), seed: seed + 2 }), spikes: X.createSpikes(scene, spikes),
  };
  const rock = new THREE.Mesh(F2.rockGeo(17, 0, 0.3), F2.std(0x8f7c62, { rough: 0.95, flat: true })); rock.castShadow = true; rock.visible = false; scene.add(rock);
  const pool = X.createLightPool(scene, 2);
  const C = { arena, man, red, kit, fx, rock, pool };

  // fresh default state for one frame; a shot changes what it needs
  C.fresh = () => ({
    M: { x: 0, y: 0, z: 5, ry: Math.PI, rx: 0, rz: 0, s: 1, hits: [], pose: PO.guard, add: {}, expr: 'determined', blink: null, slime: 1, bulk: 1, earth: 0, bow: 1, aim: 0, pull: 0, nocked: false, dir: null, wake: 0, power: 1, drip: 1, puddle: 1, tag: 1, tagY: null, jitter: 0, show: true },
    R: { x: 0, y: 0, z: -5, ry: 0, rx: 0, rz: 0, s: 1, hits: [], pose: PO.batGuard, add: {}, expr: 'angry', blink: null, demon: 1, rage: 0, smoke: 1, fire: 0, bat: 1, u: 0, swing: 0, tilt: 0, hang: 0, mouth: 0, glow: 0, jitter: 0, show: true },
    K: { k: 1, at: null, ry: null, rx: 0, rz: 0, set: { sit: 1 }, scale: 1 },
    G: { k: 1, at: 'shoulder', ry: null, croak: 0, hop: 0, tongue: 0, to: null, scale: 0.68 },
  });
  const jig = (t, k, s) => [Math.sin(t * 71 + s) * k, Math.sin(t * 83 + s * 2) * k];
  // put bodies, forms, weapons and pets in place. t = real time (particles, jelly), tp = body time (slow motion / hit-stop)
  C.place = (t, S, tp = t) => {
    const { M, R, K, G } = S;
    arena.update(t);
    for (const [f, s, i] of [[man, M, 0], [red, R, 1]]) {
      const q = F2.squash(t, s.hits), [jx, jz] = jig(t, s.jitter, i * 3); f.root.visible = s.show;
      const pv = s.pivot || 0, py = pv * (1 - Math.cos(s.rx)), pf = -pv * Math.sin(s.rx);   // pivot: turn around the middle of the body (somersaults)
      f.root.position.set(s.x + jx + Math.sin(s.ry) * pf, TOP + s.y + py, s.z + jz + Math.cos(s.ry) * pf); f.root.rotation.set(s.rx, s.ry, s.rz); f.root.scale.set(s.s * q[0], s.s * q[1], s.s * q[0]);
      f.setPose(A.addPose(A.addPose(s.pose, s.add), A.idle(tp + i * 1.3, 0.8))); f.setExpression(s.expr, s.blink ?? A.isBlinking(tp, i * 2));
      f.root.updateMatrixWorld(true);
    }
    // แมน: bow first (it moves the arms), then everything that follows the arms
    kit.bow.update({ k: M.show ? M.bow : 0, aim: M.aim, pull: M.pull, dir: M.dir, arrow: M.nocked });
    kit.slime.set(M.show ? M.slime : 0, t, { bulk: M.bulk, drip: M.drip, puddle: M.puddle, groundY: TOP + (M.floor || 0) }); kit.earth.update(t, M.show ? M.earth : 0); kit.wake.set(M.wake, t, { power: M.power });
    man.tag.position.y = M.tagY ?? (M.wake > 0.05 ? 9.5 : M.slime > 0.05 ? 8.35 : 7.3); man.tag.scale.setScalar(1); man.tag.scale.set(2.55 * M.tag, 0.98 * M.tag, 1); man.tag.visible = M.tag > 0.01 && M.show;
    // เรด
    kit.bat.update({ k: R.show ? R.bat : 0, u: R.u, swingK: R.swing, tilt: R.tilt, hang: R.hang }); kit.demon.set(R.show ? R.demon : 0, t, { rage: R.rage, smokeK: R.smoke }); kit.aura.update(t, { fire: R.show ? R.fire : 0 }); kit.mouth.set(R.mouth, R.glow);
    // pets
    const c = kit.cat.group, ca = K.at ?? [M.x + 2.6, 0, M.z - 0.5]; c.position.set(ca[0], TOP + ca[1], ca[2]); c.rotation.order = 'YXZ'; c.rotation.set(K.rx, K.ry ?? Math.PI * 0.86, K.rz); kit.cat.set(K.k, t, { ...K.set, scale: K.scale, blink: K.set.blink ?? A.isBlinking(tp, 1) });
    const g = kit.frog.group; if (G.at === 'shoulder') { red.joints.torso.localToWorld(g.position.set(1.5, 2.4, -0.1)); g.rotation.set(R.rx * 0.6, R.ry + (red.joints.torso.rotation.y || 0) * 0.5, 0, 'YXZ'); } else { g.position.set(G.at[0], TOP + G.at[1], G.at[2]); g.rotation.set(0, G.ry ?? 0, 0, 'YXZ'); }
    if (G.ry != null) g.rotation.y = G.ry; g.updateMatrixWorld(true); kit.frog.set(G.k, t, { croak: G.croak, hop: G.hop, tongueTo: G.to, tongueK: G.tongue, scale: G.scale });
  };
  C.fxUpdate = (t) => { fx.puffs.update(t); fx.sparks.update(t); fx.stones.update(t); fx.drops.update(t); fx.spikes.update(t); };
  C.chest = (who, S) => { const s = who === 'man' ? S.M : S.R; return V(s.x, TOP + s.y + 3.6 * s.s, s.z); };
  C.mute = () => X.muteKitLights(scene);
  // everything that only shows when a shot asks for it starts hidden
  const o0 = V(0, -20, 0), z1 = V(0, 0, 1); fx.arrow.set(0, o0, z1, 0, 1); fx.scratch.set(-1, o0, 1); fx.plus.set(-1, o0, 1); fx.swoosh.set(0, o0, 0, 1, 0, {}); fx.shout.set(0, o0, z1, 0); fx.flame.update(0, o0, z1, 0);
  return C;
}

// keyframes for numbers or arrays: [[t, value], ...]
export function kf(t, keys, e = ease.inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b, ee] = keys[i + 1]; if (t <= t1) { const k = (ee || e)(clamp01((t - t0) / Math.max(1e-6, t1 - t0))); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], k)) : lerp(a, b, k); } }
  return keys[keys.length - 1][1];
}
// camera helper: cam = [pos, look, fov, pos2, look2, fov2]; k 0..1; shake in world units
export function setCam(camera, cam, k, t, { shake = 0, punch = 0, roll = 0, e = ease.inOut } = {}) {
  const [p, l, f, p2 = p, l2 = l, f2 = f] = cam, q = e(clamp01(k)), L3 = (a, b) => a.map((v, i) => lerp(v, b[i], q)), P = L3(p, p2), L = L3(l, l2);
  camera.position.set(P[0] + Math.sin(t * 61) * shake + Math.sin(t * 0.9) * 0.05, P[1] + Math.cos(t * 53) * shake + Math.cos(t * 1.1) * 0.04, P[2] + Math.sin(t * 47) * shake * 0.6);
  camera.fov = lerp(f, f2, q) * (1 - punch); camera.updateProjectionMatrix(); camera.lookAt(...L); camera.rotateZ(roll + Math.sin(t * 37) * shake * 0.02); camera.updateMatrixWorld(true);
}
// framing helpers for a 9:16 frame. They work out the lens, so a shot only says where the camera stands and what it should show.
// two(p, p2): both fighters in frame, แมน on the left and เรด on the right; fill = how far from the centre they sit (1 = the edge)
// one(p, who, h): one subject, h = how many world units fit from top to bottom (11 = full body, 7 = waist up, 4.5 = face)
const ASPECT = 9 / 16, mixA = (a, b, q) => a.map((v, i) => lerp(v, b[i], q)), DEG = 180 / Math.PI;
export const two = (p, p2 = p, { fill = 0.6, y = 3.5, y2 = y, a = null, b = null, min = 30, max = 66, fol = 0.5, e = ease.linear } = {}) => (t, S, u) => {
  const q = e(u), P = mixA(p, p2, q), A0 = a || mixA(S.b.man, [S.M.x, S.M.z], fol), B0 = b || mixA(S.b.red, [S.R.x, S.R.z], S.R.adv < 0 ? 0 : fol), aa = Math.atan2(A0[0] - P[0], A0[1] - P[2]); let d = Math.atan2(B0[0] - P[0], B0[1] - P[2]) - aa; d = Math.atan2(Math.sin(d), Math.cos(d));
  const mid = aa + d / 2, D = (Math.hypot(A0[0] - P[0], A0[1] - P[2]) + Math.hypot(B0[0] - P[0], B0[1] - P[2])) / 2, f = Math.max(min, Math.min(max, 2 * Math.atan(Math.tan(Math.abs(d) / 2 / fill) / ASPECT) * DEG));
  return [P, [P[0] + Math.sin(mid) * D, lerp(y, y2, q), P[2] + Math.cos(mid) * D], f];
};
export const one = (p, who, h, { p2 = p, h2 = h, y = 3.6, y2 = y, dx = 0, e = ease.linear, max = 70 } = {}) => (t, S, u) => {
  const q = e(u), P = mixA(p, p2, q), s = who === 'man' ? S.M : who === 'red' ? S.R : null, T = s ? [s.x, TOP + s.y + lerp(y, y2, q) * s.s, s.z] : typeof who === 'function' ? who(t, S) : who, D = Math.hypot(T[0] - P[0], T[1] - P[1], T[2] - P[2]), H = lerp(h, h2, q);
  const f = Math.min(max, 2 * Math.atan(H / 2 / D) * DEG), k = Math.hypot(T[0] - P[0], T[2] - P[2]) || 1, rx = -(T[2] - P[2]) / k, rz = (T[0] - P[0]) / k;   // dx > 0 moves the subject to the right of the frame
  return [P, [T[0] - rx * dx * H * ASPECT, T[1], T[2] - rz * dx * H * ASPECT], f];
};
