// "The shadow that moved by itself": the whole episode on one timeline (seconds = final video). Shots A-P, see storyboard.md.
import * as THREE from 'three';
import * as T from '../../lib/toonworld.js';
import * as F from '../../lib/floatworld.js';
import { createPerson } from '../../lib/townsfolk.js';
import { createShadow, ghostable } from '../../lib/livingshadow.js';
import { rng } from '../../lib/stage.js';
import { rig, num, pick, ramp, dist, E, V, PI, wob, kick, steps, reach, mix } from '../gravity_gone/world.js';
import { sparkBurst, dustRing } from '../gravity_gone/fx.js';
import { createPost } from './post.js';
import { DURATION } from './vo_cues.js';

const Y = 0.54, WALL = 20.2, ROAD = 0.13, LAMP = [12.6, 13.35, 66];                      // pavement height, garden wall, road, the street lamp
export const CUTS = [[0, 'A'], [2.88, 'B'], [4.35, 'C'], [6.55, 'D'], [9.67, 'E'], [12.28, 'F'], [14.8, 'G'], [16.81, 'H'], [19.0, 'I'], [21.3, 'J'], [23.5, 'K'], [25.75, 'L'], [27.15, 'M'], [28.9, 'N'], [31.04, 'O'], [31.72, 'O2'], [33.41, 'P']];
const GIRL = { seed: 21, kid: true, female: true, detail: true, skin: 0xffd9b8, hair: 'pigtails', hairColor: 0x4a2a1c, hat: 'none', top: 'dress', topColor: 0x4ab4f0, bottomColor: 0xf4f0ea, accent: 0xffffff, shoes: 0xe0453a, scarf: false, gloves: false, wide: 1 };
const nrm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };

function gardenWall(scene) {
  const g = new THREE.Group(), L = 330, z0 = -90, plaster = T.mat(0xf3dcb6, { rough: 0.95 }), top = T.roofMat(0xc8553a, 60, 1), base = T.stoneMat(0xc0ac98, 70, 1);
  const add = (geo, m, x, y, z, cast = false) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; o.castShadow = cast; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.2, 9.6, L), plaster, WALL + 0.6, 4.8 + Y - 0.3, z0 + L / 2); add(new THREE.BoxGeometry(2.0, 0.55, L), top, WALL + 0.6, 10.1, z0 + L / 2); add(new THREE.BoxGeometry(1.5, 0.35, L), T.mat(0xfff2dc), WALL + 0.6, 9.7, z0 + L / 2);
  add(new THREE.BoxGeometry(1.36, 0.8, L), base, WALL + 0.6, Y + 0.38, z0 + L / 2);
  scene.add(g); return g;
}
function balloon(scene) {
  const g = new THREE.Group(), s = new THREE.SphereGeometry(1.15, 32, 24), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const k = 1 + y * 0.16; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y * 1.16); } } s.computeVertexNormals();
  const b = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: 0xff2430, roughness: 0.22, emissive: 0xff1020, emissiveIntensity: 0.22 })); b.castShadow = true;
  const k = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 8), b.material); k.position.y = -1.4; const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); h.position.set(-0.52, 0.5, 0.72); h.scale.set(1, 1.5, 0.5); g.add(b, k, h); scene.add(g);
  const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.25 }); let str = null;
  return { group: g, set(at, end, t) { g.position.copy(at); g.rotation.set(0.05 * wob(t, 0.4), 0, 0.09 * wob(t, 0.31)); const a = at.clone().add(V(0, -1.45, 0)), c = [0, 0.33, 0.66, 1].map((u) => a.clone().lerp(end, u).add(V(0.16 * Math.sin(u * 5 + t * 1.6) * Math.sin(u * PI), 0, 0.2 * Math.sin(u * 4 + t * 1.3) * Math.sin(u * PI)))); if (str) { scene.remove(str); str.geometry.dispose(); } str = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 18, 0.032, 5), sm); scene.add(str); } };
}
// big bouncing pigtails, so that the shadow is recognised at once
function pigtails(c) {
  c.tails = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.72, 1.02, -0.05); c.joints.head.add(g); const add = (geo, x, y, rz = 0) => { const m = new THREE.Mesh(geo); m.position.set(s * x, y, 0); m.rotation.z = s * rz; g.add(m); };
    add(new THREE.SphereGeometry(0.2, 12, 10), 0.12, 0.08); add(new THREE.SphereGeometry(0.42, 14, 12), 0.6, 0.12); add(new THREE.SphereGeometry(0.4, 14, 12), 0.95, -0.22); add(new THREE.SphereGeometry(0.27, 14, 12), 1.12, -0.62); add(new THREE.ConeGeometry(0.2, 0.5, 10), 1.16, -0.95, Math.PI); g.side = s; return g; });
}
// gold dust that a body turns into (or comes back from): u 0..1 = how far it has blown away
function soulDust(scene, { h = 5.8, w = 1.5, count = 420, seed = 4, color = [3.2, 2.1, 0.8] } = {}) {
  const r = rng(seed), g = new THREE.BufferGeometry(), a = new Float32Array(count * 4), p = new Float32Array(count * 3); for (let i = 0; i < count; i++) { p.set([(r() - 0.5) * 2 * w, r() * h, (r() - 0.5) * w], i * 3); a.set([r(), r(), r(), r()], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color(...color) }, h: { value: h } },
    vertexShader: 'attribute vec4 aR; uniform float u, t, h; varying float vA; void main(){ float s = (position.y / h) * 0.35 + aR.x * 0.25, k = clamp((u - s) / 0.42, 0.0, 1.0); vA = sin(k * 3.14159) * (0.55 + 0.45 * sin(t * 9.0 + aR.y * 40.0)); vec3 q = position + vec3(sin(aR.y * 6.28 + k * 3.0) * k * 1.6, k * (1.6 + aR.z * 3.4), cos(aR.w * 6.28 + k * 2.0) * k * 1.4); vec4 v = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.10 + aR.w * 0.16) * 2200.0 / -v.z, 1.0, 34.0) * step(0.001, vA); }',
    fragmentShader: 'uniform vec3 c; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(c * pow(1.0 - d, 2.2) * vA, 1.0); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
  return { set(u, t, at) { o.visible = u > 0 && u < 1; m.uniforms.u.value = u; m.uniforms.t.value = t; if (at) o.position.copy(at); } };
}

export default { duration: DURATION, mood: 'day',
  setup(ctx) {
    const { scene, stage, lights } = ctx, R = stage.renderer; T.toonLighting(stage, lights, 'dusk'); R.localClippingEnabled = true; const post = createPost(stage, { bloom: 0.42 });
    const S = T.street(scene, { mode: 'dusk', seed: 4, carsParked: 9, keepClear: [-16, 34] }), sky = scene.children.find((o) => o.material?.uniforms?.swirlDir);
    S.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.y - b.min.y > 5.6) o.castShadow = false; } });      // houses would put the whole street in the dark at sunset
    S.root.traverse((o) => { if (!o.isInstancedMesh) return; const m = new THREE.Matrix4(), v = V(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (v.x > 0 && v.x < 10 && (Math.abs(v.z - 30) < 1 || Math.abs(v.z - 14) < 1)) o.setMatrixAt(i, m.makeScale(0, 0, 0)); } });   // trees that would stand in the picture
    gardenWall(scene); lights.key.shadow.normalBias = 0.04; scene.add(lights.key.target); scene.fog = new THREE.FogExp2(0xf0a07a, 0.0013);
    const ohm = ctx.createOhm({ watch: false }); scene.add(ohm.root); const og = ghostable(ohm.root);
    const girl = createPerson(GIRL); scene.add(girl.root); const gg = ghostable(girl.root, { own: true });
    const people = [{ seed: 12, hat: 'none', scarf: false, female: false, hair: 'short', top: 'sweater', topColor: 0x3fae6a, bottomColor: 0x3a4668 }, { seed: 31, hat: 'none', scarf: false, female: true, hair: 'long', top: 'coat', topColor: 0xf27fa6, bottomColor: 0x6a4a6a }, { seed: 45, hat: 'none', scarf: false, female: false, hair: 'side', top: 'sweater', topColor: 0xf0b02e, bottomColor: 0x30303c }].map((o) => { const p = createPerson(o); scene.add(p.root); return p; });
    const sO = createShadow(scene, () => ctx.createOhm({ watch: false }), { eyes: true }), sG = createShadow(scene, () => createPerson(GIRL), { eyes: true, extra: pigtails, eyeY: 0.72, eyeX: 0.28, eyeZ: 0.72, eyeSize: 0.14 });
    const sun = new THREE.Group(), sb = new THREE.Mesh(new THREE.SphereGeometry(30, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.25, 0.35), fog: false, toneMapped: false })), sh = T.glowSprite(sun, { color: 0xff8a30, size: 250, intensity: 0.8 }); sh.material.fog = false; sun.add(sb); scene.add(sun);
    const lamp = new THREE.PointLight(0xffc878, 0, 90, 1.1); lamp.position.set(LAMP[0] + 0.3, LAMP[1] - 0.6, LAMP[2] + 0.4); scene.add(lamp); const face = new THREE.PointLight(0xffcf98, 0, 40, 1.0); scene.add(face); const lg = T.glowSprite(scene, { color: 0xffc060, size: 13, intensity: 1.4, position: LAMP });
    const glass = T.mat(0xfff2d0, { emissive: T.PALETTE.dusk.lamp, ei: 0.3 }), panes = T.mat(0x2a3a5c, { rough: 0.25 }); panes.emissive.set(0xffb63a);
    const motes = T.floaters(scene, { count: 260, center: [10, 0, 40], area: 90, height: 16, color: 0xffd890, size: 0.3, rise: 0.4 });
    return { post, sky, ohm, og, girl, gg, people, sO, sG, sun, sb, sh, lamp, face, lg, glass, panes, motes, B: balloon(scene), spark: sparkBurst(scene, { count: 90, color: 0xffd070, size: 0.4, speed: 8, gravity: 3, life: 1.1 }), pop: sparkBurst(scene, { count: 40, color: 0x9ac8ff, size: 0.3, speed: 4, gravity: 1, life: 0.8, seed: 9 }), dust: dustRing(scene, { reach: 5.5, size: 0.34, color: 0xc49a80 }), soul: soulDust(scene), soulG: soulDust(scene, { h: 3.8, w: 0.9, count: 260, seed: 8, color: [1.4, 2.0, 3.2] }) };
  },

  update(t, { camera, actions: A, lights, scene }, X) {
    const { ohm, girl, post: P, sO, sG } = X, g = t, cut = pick(CUTS, g), blink = A.isBlinking(g), id = A.idle(g), add = A.addPose; T.tick(g); X.motes.update(g);
    let nite = num([[0, 0], [21.3, 0], [23.5, 0.18], [25.75, 0.42], [27.15, 0.62], [28.9, 0.8], [29.6, 0.92], [31, 1]], g), on = g < 29.42 ? 0 : g < 29.5 ? 0.7 : g < 29.56 ? 0.15 : 1; const day = 1 - nite;
    // ---- light and sky: a golden evening that ends in the middle of the story ----
    const wallShot = cut === 'A' || cut === 'B' || cut === 'C', sunL = wallShot ? nrm([-0.72, cut === 'C' ? 0.3 : 0.1, -0.66]) : cut === 'D' || cut === 'E' ? nrm([-0.2, 0.55, -1]) : nrm([-0.3, 0.72, -0.85]);
    const keyD = nite > 0.7 ? nrm([-0.6, 0.8, 0.2]) : sunL, foc = { A: [16, 8], B: [16, 20], C: [17, 4], D: [2, 0], E: [2, 26] }[cut] || (cut === 'P' ? [16, 82] : [15, 72]), KD = V(...keyD).multiplyScalar(90), k = lights.key;
    k.target.position.set(foc[0], 0, foc[1]); k.target.updateMatrixWorld(); k.position.copy(k.target.position).add(KD); { const r = cut === 'D' ? 48 : 34, s = k.shadow.camera; Object.assign(s, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 190 }); s.updateProjectionMatrix(); }
    k.shadow.intensity = wallShot || cut === 'P' ? 0 : 1; k.color.set(0xffa250).lerp(new THREE.Color(0x7a90e8), nite); k.intensity = mix(3.6, 0.75, nite); lights.hemi.color.set(0xffc4a0).lerp(new THREE.Color(0x6a78c8), nite); lights.hemi.groundColor.set(0x6a5a50).lerp(new THREE.Color(0x2a2a48), nite); lights.hemi.intensity = mix(1.5, 0.75, nite); lights.rim.color.set(0xff9a70).lerp(new THREE.Color(0x8a90ff), nite); lights.rim.intensity = mix(2.0, 0.9, nite); lights.rim.position.set(-8, 9, -16); lights.fill.color.set(0x9a8ad0).lerp(new THREE.Color(0x5a64a8), nite); lights.fill.intensity = mix(1.15, 0.7, nite);
    scene.fog.color.set(0xf0a07a).lerp(new THREE.Color(0x2a2c5a), nite); const u = X.sky.material.uniforms, D = T.PALETTE.dusk, N = T.PALETTE.night, c2 = new THREE.Color(); u.top.value.set(D.skyTop).lerp(c2.set(N.skyTop), nite); u.horizon.value.set(D.skyHorizon).lerp(c2.set(N.skyHorizon), nite); u.cloud.value.set(D.cloud).lerp(c2.set(N.cloud), nite); u.cloudDark.value.set(D.cloudDark).lerp(c2.set(N.cloudDark), nite); u.night.value = Math.max(0, nite * 1.6 - 0.6);
    P.u.exposure.value = mix(1.05, 1.12, nite) * (wallShot ? 0.7 : 1); P.u.tint.value.set(mix(1.03, 0.99, nite), 0.99, mix(0.95, 1.03, nite)); P.u.sat.value = 1.2; P.u.contrast.value = 1.1; P.u.vig.value = 0.38; P.u.bloom.value = mix(wallShot ? 0.26 : 0.4, 0.5, nite); P.flash(0); P.dof(20, 0); P.u.zoom.value.z = 0;
    X.lamp.intensity = on * 26; X.face.position.set(15, 7, 84); X.face.intensity = on * 11; X.lg.material.opacity = on; X.lg.visible = on > 0; X.glass.emissiveIntensity = 0.3 + on * 3.2; X.panes.emissiveIntensity = Math.max(0, nite - 0.3) * 2.6;

    // ---- defaults for everybody, then each shot says what is different ----
    let o = V(15.2, Y, 4), ory = -PI / 2, op = add(A.POSES.relaxed, id), ox = 'neutral', oa = 1, og = 0, air = null, gp = V(16.8, Y, 72), gry = -PI / 2, gpose = add(A.POSES.relaxed, id), gx = 'sad', ga = 0, gGlow = 0;
    let sp = null, sry = 0, spose = null, sScale = 1, sLight = sunL, sFloor = Y + 0.02, sWall = false, sDark = 1, open = 1, g2 = null, hold = null, bal = null, sair = null, clipW = null;
    X.people.forEach((p) => { p.root.visible = false; }); X.spark.set(-1); X.pop.set(-1); X.dust.set(-1, V()); X.soul.set(0, g); X.soulG.set(0, g); sO.hide(); sG.hide();
    const eyes = (g % 2.3) > 2.18 ? 0.08 : 1, wave = (f = 2.2) => [-0.2, 0, 2.45 + 0.42 * Math.sin(g * f * 6.283)];
    let ohmHand = null, gHand = null;

    if (cut === 'A') {
      ory = -PI / 2 - 0.12; const lk = num([[1.5, 0], [2.0, 0.55], [2.88, 0.75]], g); op = add(add(A.POSES.relaxed, id), { head: [0, lk * 0.5, 0] }); ox = g > 1.9 ? 'thinking' : 'neutral';
      sp = o.clone(); sry = -PI / 2; spose = add({ ...A.POSES.relaxed, shoulderL: wave(1.9), elbowL: [-0.5, 0, 0.35 * Math.sin(g * 12 + 0.8)], head: [0, 0, 0.1 * Math.sin(g * 6)] }, id); sWall = true; open = eyes; bal = V(17.2, 7.4, 27);
      rig(camera, [[0, { p: [-7.5, 4.8, 6.1], l: [20, 4.6, 6.5], f: 40 }], [2.88, { p: [-5.0, 4.7, 6.1], l: [20, 4.5, 6.6], f: 40 }]], g);
    }
    if (cut === 'B') {
      const d = num([[2.88, 0], [3.15, 0], [4.35, 25]], g, E.in2), tn = ramp(g, 3.0, 3.35); ory = -PI / 2 + 1.35 * tn; op = add(A.blendPose(A.POSES.relaxed, A.POSES.shocked, tn), id); ox = 'surprised'; sp = V(15.2, Y + 0.25 * Math.abs(Math.sin(d)), 4 + d); sry = mix(-PI / 2, 0, ramp(g, 2.9, 3.15)); spose = d > 0.05 ? steps(d, { run: true }) : { ...A.POSES.crouch }; sWall = true; bal = V(17.2, 7.4 + 0.2 * wob(g, 0.4), 27);
      rig(camera, [[2.88, { p: [-5, 4.7, 6.3], l: [20, 4.5, 6.8], f: 40 }], [3.3, { p: [-4, 4.7, 9], l: [20, 4.4, 10], f: 40 }], [4.35, { p: [-3, 5, 24.6], l: [20, 4.6, 28.4], f: 45 }]], g, { shake: 0.02 });
    }
    if (cut === 'C') {
      const up = ramp(g, 4.5, 5.0), fl = 0.06 * Math.sin(g * 23) * ramp(g, 5.4, 6); oa = num([[5.1, 1], [6.2, 0.6]], g) + fl * 0.6; ory = -PI / 2 + 0.25; op = add(A.blendPose(A.POSES.relaxed, { head: [num([[4.4, 0.32], [5.7, 0.32], [6.1, -0.02]], g), 0, 0], torso: [0.06, 0, 0], shoulderL: [-0.95, -0.25, 0.1], elbowL: [-0.95, 0, 0], shoulderR: [-0.95, 0.25, -0.1], elbowR: [-0.95, 0, 0] }, up), id); ox = g < 5.3 ? 'surprised' : 'scared'; X.soul.set(num([[5.0, 0.1], [6.55, 0.42]], g, E.lin), g, o);
      rig(camera, [[4.35, { p: [3.2, 5.6, 5.6], l: [15.2, 3.9, 4], f: 42 }], [6.55, { p: [4.4, 5.5, 4.8], l: [15.2, 4.1, 4], f: 40 }]], g); P.dof(dist(camera, [15, 5, 4]), 0.5, 7, 0.08);
    }
    if (cut === 'D') {
      const d = (g - 6.55) * 13; o = V(1.2, 0.06, -34 + d); ory = 0; op = steps(d + 2, { run: true }); ox = 'determined'; oa = 0.76 + 0.1 * Math.sin(g * 19) * ramp(g, 8.3, 9); sp = V(-1.2 + 1.2 * Math.sin(g * 2.6), 0.13, o.z + 8.5 - 1.2 * ramp(g, 7.8, 9.6)); sry = 0; spose = steps(d + 5, { run: true }); sFloor = ROAD;
      rig(camera, [[6.55, { p: [2.2, 3.0, -4.5], l: [-1, 6.6, -60], f: 52, r: 0.03 }], [9.67, { p: [0.6, 3.4, 33.5], l: [-1, 6.0, -30], f: 48, r: -0.02 }, E.lin]], g, { shake: 0.05 });
    }
    if (cut === 'E') {
      const run = (g - 9.67) * 12, j = 10.35, l = 11.72, z0 = -24, zj = z0 + (j - 9.67) * 12, oz = num([[9.67, z0], [j, zj], [l, zj + 13], [12.28, zj + 15.2, E.out]], g, E.lin); oa = 0.82; ox = g < 11.75 ? 'determined' : 'sad';
      if (g < j) { o = V(0.5, 0.06, oz); ory = 0; op = steps(run, { run: true }); } else { const q = (g - j) / (l - j), h = g < l ? mix(3.2, 1.0, q) + 5.2 * q * (1 - q) : 1.0; air = [V(0.5, h, oz), num([[j, 0.25], [j + 0.35, 1.25], [l, 1.62]], g), 0, 0]; op = { shoulderL: [-2.75, 0, 0.25], shoulderR: [-2.75, 0, -0.25], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [-0.75 + 0.55 * ramp(g, l - 0.05, l + 0.2), 0, 0], hipL: [0.25, 0, 0.1], hipR: [-0.1, 0, -0.1], kneeL: [0.5 * (1 - ramp(g, l, l + 0.2)), 0, 0], kneeR: [0.7 * (1 - ramp(g, l, l + 0.2)), 0, 0] }; }
      const hop = ramp(g, 11.35, 11.68); sp = V(0.4 - 5.0 * hop, 0.13, num([[9.67, z0 + 5], [j, z0 + 13.2], [11.3, z0 + 24.5], [11.7, z0 + 24]], g, E.lin)); sry = mix(0, 1.9, ramp(g, 11.5, 11.8)); spose = g < 11.35 ? steps(run + 4, { run: true }) : g < 11.75 ? A.POSES.victory : add({ ...A.POSES.relaxed, shoulderR: [-0.3, 0, -1.2 - 0.3 * Math.sin(g * 14)], elbowR: [-1.4, 0, 0] }, id); sFloor = ROAD; X.dust.set(g - l, V(0.5, 0.1, zj + 14.5), 1);
      rig(camera, [[9.67, { p: [5.2, 5.6, -1.5], l: [0.2, 1.2, -16], f: 52, r: 0.03 }], [10.35, { p: [5.4, 5.6, 6.5], l: [0.2, 1.8, -8], f: 52 }], [11.72, { p: [4.2, 7.0, 17.0], l: [-0.9, 0.6, 2.4], f: 50, r: -0.03 }, E.lin], [12.28, { p: [3.6, 6.8, 16.6], l: [-1.0, 0.5, 3.4], f: 48, r: -0.02 }]], g, { shake: 0.04 + kick(g, l, 0.5, 7) });
    }
    if (cut === 'F' || cut === 'G' || cut === 'H' || cut === 'I') {
      const lift = 0.15 * wob(g, 0.35); hold = 'R'; bal = V(17.0, 9.0 + lift, 72.6 + 0.25 * wob(g, 0.23)); gpose = add({ ...A.POSES.relaxed, shoulderR: [-1.15, 0, -0.12], elbowR: [-0.85, 0, 0], head: [0.12, 0, 0] }, id); gry = -PI / 2 - 0.1; open = eyes;
    }
    if (cut === 'F') {
      const d = num([[12.28, 0], [13.2, 9]], g, E.out); sp = V(13.4, Y, 57.5 + d); sry = 0.2; const pt = ramp(g, 13.25, 13.6); spose = A.blendPose(steps(d, { run: true, amount: 1 - ramp(g, 12.9, 13.2) }), add({ shoulderL: [-0.2, 0, 2.5], elbowL: [-0.1, 0, 0], shoulderR: [0, 0, -0.1] }, id), pt); ga = 0;
      rig(camera, [[12.28, { p: [2.5, 12, 65], l: [15.2, 0.8, 66.5], f: 46 }], [13.25, { p: [2.5, 10.5, 69], l: [16, 2.2, 71], f: 48 }], [14.0, { p: [3.4, 5.5, 71], l: [17, 6.3, 72], f: 44 }], [14.8, { p: [4.0, 5.2, 71.2], l: [17, 6.3, 72.2], f: 42 }]], g);
    }
    if (cut === 'G') {
      ga = 0.58 * ramp(g, 15.35, 16.0) + 0.03 * Math.sin(g * 9); gGlow = 0.35 * kick(g, 15.4, 1, 2); X.soulG.set(num([[15.0, 0.95], [16.0, 0.02]], g, E.lin), g, gp); gx = 'sad'; gpose.head = [num([[15.6, 0.35], [16.2, -0.08]], g), 0, 0];
      rig(camera, [[14.8, { p: [6.4, 4.4, 71.2], l: [17, 4.6, 72.1], f: 42 }], [16.81, { p: [8.2, 3.7, 71.4], l: [17, 3.9, 72.1], f: 38 }]], g); P.dof(dist(camera, [16.8, 3, 72]), 0.35, 6, 0.12);
    }
    if (cut === 'H') {
      ga = 0.45 + 0.03 * Math.sin(g * 9); const w = ramp(g, 16.9, 17.1) * (1 - ramp(g, 18.3, 18.7)); gpose = add(gpose, { shoulderL: [-0.2 * w, 0, (2.3 + 0.35 * Math.sin(g * 15)) * w], head: [0.3 * ramp(g, 18.3, 18.8), num([[16.9, -0.5], [18.2, 0.5], [18.7, 0]], g), 0] }); gx = g < 18.3 ? 'wow' : 'sad';
      const walkers = [[0, 13.6, 64.8 + (g - 16.81) * 5.2, 0, 5.2], [1, 11.9, 81.5 - (g - 16.81) * 4.3, PI, 4.3], [2, 15.0, 90 - (g - 16.81) * 2.0, PI, 2.0]]; for (const [i, x, z, ry, v] of walkers) { const p = X.people[i]; p.root.visible = true; p.root.position.set(x, Y, z); p.root.rotation.y = ry; p.setPose(steps((g - 16.81) * v + i * 1.7, {})); p.setExpression(i === 1 ? 'smile' : 'neutral'); }
      rig(camera, [[16.81, { p: [0.5, 4.6, 73.2], l: [17, 3.9, 72.3], f: 42 }], [19, { p: [2.8, 4.2, 72.8], l: [17, 3.6, 72.3], f: 38 }]], g);
    }
    if (cut === 'I') {
      ga = 0.5; o = V(17.0, Y, 63.6); ory = -0.1; oa = 0.75; const k1 = ramp(g, 19.95, 20.4); op = add(A.blendPose({ ...A.POSES.alert, head: [0.25, 0, 0] }, { ...A.POSES.relaxed, head: [0.1, 0, 0], torso: [0.1, 0, 0] }, k1), id); ox = g < 20.0 ? 'surprised' : 'sad'; gry = mix(-PI / 2, -2.6, ramp(g, 19.3, 19.8)); gx = g < 20.3 ? 'puzzled' : 'smile';
      sp = V(12.2, Y, 63.5); sry = 0.5; const b = ramp(g, 19.15, 19.5), nod = 0.14 * Math.sin(g * 9) * ramp(g, 20.0, 20.4); spose = add(A.blendPose(A.POSES.relaxed, { shoulderL: [-0.2, 0, 1.75], elbowL: [0, 0, 0.1], shoulderR: [-0.2, 0, -0.5], torso: [0.12 + nod, 0.15, 0], head: [nod, 0, 0] }, b), id);
      rig(camera, [[19, { p: [6.4, 9.6, 85.5], l: [15.9, 2.9, 68], f: 42 }], [21.3, { p: [7.6, 8.6, 83.5], l: [16.1, 3.1, 68.4], f: 41 }]], g);
    }
    if (cut === 'J' || cut === 'K' || cut === 'L' || cut === 'M' || cut === 'N') {
      gp = V(17.4, Y, 72); o = V(14.5, Y, 72); hold = 'L'; bal = V(18.6, 9.2 + 0.15 * wob(g, 0.35), 71.6); gpose = add({ ...A.POSES.relaxed, shoulderL: [-0.7, 0, 0.35], elbowL: [-1.25, 0, 0] }, id); gry = -0.05; ory = 0.05; open = eyes;
    }
    if (cut === 'J') {
      const tn = ramp(g, 21.4, 21.8), gv = ramp(g, 22.5, 22.9), sl = ramp(g, 22.75, 23.35); oa = 0.76; ga = 0.55; ory = 0.05 + 0.85 * tn; gry = -0.05 - 0.85 * tn; op = add(A.blendPose({ ...A.POSES.relaxed, head: [0.18, 0.15, 0] }, { shoulderL: [-1.05, 0, 0.35], elbowL: [-0.25, 0, 0], shoulderR: [0, 0, -0.08], torso: [0.14, 0.1, 0], head: [0.15, 0.1, 0] }, gv), id); ox = g < 22.4 ? 'sad' : 'happy'; gx = g < 22.8 ? 'puzzled' : 'wow'; gpose.head = [-0.22, 0, 0];
      sp = V(mix(14.5, 17.4, sl), Y, 72); sScale = mix(1, 0.66, sl); sry = 0; spose = add(A.blendPose(A.POSES.relaxed, { shoulderL: [-0.2, 0, 0.9], shoulderR: [-0.2, 0, -0.9] }, Math.sin(sl * PI)), id);
      rig(camera, [[21.3, { p: [15.0, 6.4, 91], l: [15.6, 3.2, 70], f: 40 }], [23.5, { p: [15.2, 5.8, 88.6], l: [15.8, 3.0, 71], f: 39 }]], g);
    }
    if (cut === 'K') {
      const go = ramp(g, 24.45, 25.45); ga = num([[23.5, 0.55], [24.1, 1]], g); gGlow = 0.8 * kick(g, 23.6, 1, 2.4); oa = Math.max(0, 0.76 * (1 - go)); og = 0.4 * go; X.soul.set(num([[24.3, 0], [25.75, 0.86]], g, E.lin), g, o); ory = 0.85; gry = -0.9; gx = g < 24.6 ? 'cheer' : 'wow'; ox = 'happy'; gpose.head = [g < 24.5 ? 0.25 * (1 - ramp(g, 23.9, 24.4)) - 0.18 * ramp(g, 23.9, 24.4) : -0.18, 0, 0];
      op = add({ ...A.POSES.relaxed, head: [0.15, 0.1, 0], shoulderR: [-0.3, 0, -2.2 * ramp(g, 23.9, 24.3) + 0.25 * Math.sin(g * 11)], elbowR: [-0.7, 0, 0] }, id); sp = gp.clone(); sScale = 0.66; sry = gry * 0.6; spose = add(gpose, {}); X.spark.set(g - 23.55, V(17.4, 2, 72), 1920);
      rig(camera, [[23.5, { p: [15.6, 4.5, 87], l: [15.9, 3.7, 72], f: 38 }], [25.75, { p: [15.6, 4.3, 85], l: [15.9, 3.8, 72], f: 38 }]], g);
    }
    if (cut === 'L') {
      ga = 1; oa = 0; X.soul.set(num([[25.75, 0.84], [26.2, 0.999]], g, E.lin), g, o); gry = -0.9 + 0.55 * ramp(g, 26.2, 26.7); gx = 'sad'; gpose.head = [0.02, num([[25.9, 0], [26.2, 0.45], [26.6, -0.4], [27.1, 0]], g), 0]; sp = gp.clone(); sScale = 0.66; sry = 0; spose = add(gpose, {});
      rig(camera, [[25.75, { p: [15.3, 5.0, 91], l: [15.2, 3.9, 72], f: 40 }], [27.15, { p: [15.3, 5.8, 95], l: [15.2, 4.3, 72], f: 40 }]], g);
    }
    if (cut === 'M' || cut === 'N') {
      gx = 'puzzled'; const got = 28.02; gp = V(16.7, Y, 72); o = V(13.6, Y, 72); ga = 1; const back = ramp(g, 29.75, 30.35); ohmHand = V(15.15, 3.0, 72.6); oa = cut === 'M' ? 0.3 * ramp(g, got - 0.05, got + 0.2) + 0.05 * Math.sin(g * 14) * ramp(g, got, got + 0.2) : mix(0.3, 1, back); if (cut === 'M' && g < got - 0.04) oa = 0; og = 0.3 * (1 - back);
      ory = 0.12; op = add({ ...A.POSES.relaxed, shoulderL: [-0.4, 0, 0.5], head: [0.12, 0.28, 0] }, id); ox = back > 0.5 ? 'happy' : 'sad'; gHand = V(...[[15.9, 2.2, 73.2], [14.9, 3.9, 73.6], [15.15, 2.95, 72.7]][g < 27.55 ? 0 : g < 27.85 ? 1 : 2]); if (g < 28.1) { const a = [[27.15, [16.0, 1.9, 73.0]], [27.5, [15.0, 3.7, 73.7]], [27.75, [15.7, 3.3, 73.9]], [got, [15.15, 2.95, 72.7]]]; gHand = V(...num(a, g)); } gry = -0.25; gpose.head = [-0.1, num([[27.15, -0.5], [28.2, -0.45], [29.6, -0.2], [30.0, -0.5]], g), 0]; gx = g < got ? 'wow' : g < 29.8 ? 'puzzled' : 'cheer'; X.pop.set(g - got, V(15.1, 3, 72.9), 1920);
      sp = gp.clone(); sScale = 0.66; sry = 0; spose = add(gpose, {});
    }
    if (cut === 'M') { rig(camera, [[27.15, { p: [15.0, 4.6, 85.5], l: [15.7, 3.4, 72], f: 36 }], [28.9, { p: [15.0, 4.3, 83.5], l: [15.2, 3.7, 72], f: 36 }]], g); }
    if (cut === 'N') {
      const s = ramp(g, 29.62, 30.2); sLight = on > 0.5 ? { p: [14.6, 12, 64] } : sunL; if (g > 29.42) { g2 = { at: V(mix(16.7, 13.6, s), Y, 72), pose: add(A.POSES.relaxed, id), ry: 0, k: mix(1, 1.5, s) }; } X.spark.set(g - 30.12, V(13.6, 3, 72.5), 1920); X.soul.set(num([[29.55, 0.9], [30.4, 0.02]], g, E.lin), g, o); P.flash(0.55 * kick(g, 29.56, 1, 9), [1, 0.88, 0.6]);
      rig(camera, [[28.9, { p: [15.6, 5.2, 93], l: [14.8, 5.6, 70], f: 42 }], [29.6, { p: [15.6, 5.2, 92], l: [14.8, 5.8, 70], f: 42 }], [30.3, { p: [15.4, 6.0, 87], l: [15.1, 3.2, 72], f: 40 }], [31.04, { p: [15.4, 6.0, 86], l: [15.1, 3.1, 72], f: 40 }]], g);
    }
    if (cut === 'O') {
      const dn = ramp(g, 31.1, 31.45); gp = V(16.7, Y, 72); o = V(13.6, Y, 72); ga = 1; oa = 1; hold = 'L'; bal = V(18.3, 9.3 + 0.15 * wob(g, 0.35), 71.6); gpose = add({ ...A.POSES.relaxed, shoulderL: [-0.7, 0, 0.35], elbowL: [-1.25, 0, 0], head: [0.3, 0, 0] }, id); ory = 0; gry = 0; gx = 'wow'; ohmHand = V(15.15, 2.95, 72.5); gHand = V(15.15, 2.95, 72.6); op = add({ ...A.POSES.relaxed, head: [0.42 * dn, 0.05, 0.12 * dn], torso: [0.08 * dn, 0, 0], shoulderL: [-0.3, 0, 0.4] }, id); ox = g < 31.25 ? 'happy' : 'surprised'; sLight = { p: [14.9, 10.6, 64] };
      sp = gp.clone(); sScale = 0.92; sry = 0; const j = Math.sin(g * 13) * ramp(g, 32.4, 32.6); spose = add({ ...A.POSES.relaxed, shoulderR: [-0.1, 0, -0.5], shoulderL: [-0.1, 0, 0.5] }, id); g2 = { at: o.clone().add(V(0, 0.25 * Math.abs(j), 0)), ry: 0, k: 1.3, pose: { shoulderL: [-0.2, 0, 0.75 + 0.35 * j], shoulderR: [-0.2, 0, -0.75 + 0.35 * j], head: [0, 0, 0.16 * j] } }; open = eyes * (cut === 'O2' ? 0.62 : 1);
      rig(camera, [[31.04, { p: [13.0, 4.6, 80.5], l: [13.8, 4.6, 72], f: 32 }], [31.72, { p: [13.1, 4.5, 79.6], l: [13.8, 4.5, 72], f: 32 }]], g);
    }
    if (cut === 'O2' || cut === 'P') {
      o = V(15.2, Y, 79.2); gp = V(16.6, Y, 87.0); ga = 1; oa = 1; const lk = ramp(g, 35.7, 36.05) * (1 - ramp(g, 36.75, 37.1)); ory = -PI / 2 + 0.05 - 1.0 * 0 + 0.95 * lk + (cut === 'O2' ? 0.35 : 0); gry = -PI / 2 - 0.2; hold = 'L'; bal = V(17.4, 8.9 + 0.15 * wob(g, 0.35), 88.6); const sh = ramp(g, 37.1, 37.4);
      op = add(add(A.blendPose(A.POSES.relaxed, { ...A.POSES.relaxed, shoulderL: [-0.35, 0, 0.55], shoulderR: [-0.35, 0, -0.55], elbowL: [-1.35, 0, 0], elbowR: [-1.35, 0, 0] }, sh), id), { head: [0.04 * sh, 0.75 * lk + (cut === 'O2' ? 0.8 : 0), 0.14 * sh] }); ox = cut === 'O2' ? 'surprised' : g < 35.7 ? 'neutral' : g < 36.9 ? 'surprised' : 'thinking'; gpose = add({ ...A.POSES.relaxed, shoulderL: [-0.7, 0, 0.35], elbowL: [-1.25, 0, 0], head: [0, 0.3 * lk, 0.08 * Math.sin(g * 7)], shoulderR: [-1.5 * ramp(g, 35.9, 36.2), -0.3, -0.1], elbowR: [-1.7 * ramp(g, 35.9, 36.2), 0, 0] }, id); gx = g < 35.9 ? 'cheer' : 'laugh';
      const frz = lk > 0.4 ? 0 : 1; sLight = nrm([-0.72, 0.1, -0.66]); sWall = true; sp = gp.clone(); sScale = 0.66; sry = -PI / 2; spose = add(A.POSES.relaxed, id); open = eyes; g2 = { at: o.clone(), ry: -PI / 2, k: 1.95, pose: frz ? add({ ...A.POSES.relaxed, shoulderL: wave(1.9), elbowL: [-0.5, 0, 0.35 * Math.sin(g * 12)], head: [0, 0, 0.12 * Math.sin(g * 6)] }, id) : A.POSES.stand, open: frz ? eyes : 0 };
      if (cut === 'O2') rig(camera, [[31.72, { p: [1, 3.6, 82.3], l: [20, 3.0, 82.7], f: 43 }], [32.35, { p: [1.6, 5.0, 82.4], l: [20, 5.0, 82.8], f: 42 }, E.io], [33.41, { p: [3.0, 5.3, 82.6], l: [20, 5.4, 83.0], f: 41 }]], g);
      else rig(camera, [[33.41, { p: [-10.5, 5.0, 82.6], l: [20, 4.9, 82.9], f: 38.5 }], [36, { p: [-9.6, 4.9, 82.6], l: [20, 4.8, 82.9], f: 38 }], [38, { p: [-8.8, 4.8, 82.6], l: [20, 4.7, 82.9], f: 37.5 }]], g);
      X.lamp.position.set(2, 13, 76); X.lamp.intensity = 40; X.face.position.set(4, 5, 78); X.face.intensity = 8;
    } else X.lamp.position.set(LAMP[0] + 0.3, LAMP[1] - 0.6, LAMP[2] + 0.4);

    // ---- put everybody there ----
    ohm.setPose(op); ohm.setExpression(ox, blink); if (air) F.placeInAir(ohm.root, air[0], air[1], air[2], air[3], 3.0); else { ohm.root.rotation.set(0, ory, 0); ohm.root.position.copy(o); } if (ohmHand && oa > 0) reach(ohm.joints, 'L', ohmHand, { pole: [0.6, -0.7, -0.6] }); X.og.set(oa, og);
    girl.setPose(gpose); girl.setExpression(gx); girl.root.rotation.set(0, gry, 0); girl.root.position.copy(gp); if (gHand) reach(girl.joints, 'R', gHand, { hand: 0.8, pole: [-0.6, -0.7, -0.6] }); X.gg.set(ga, gGlow);
    if (bal) { let end; if (hold) { girl.root.visible = true; girl.root.updateMatrixWorld(true); end = V(0, -0.75, 0.06).applyMatrix4(girl.joints['elbow' + hold].matrixWorld); girl.root.visible = ga > 0.004; } else end = bal.clone().add(V(0.1, -5.3, 0)); X.B.set(bal, end, g); X.B.group.visible = true; } else { X.B.set(V(0, -50, 0), V(0, -54, 0), g); X.B.group.visible = false; }
    if (sp) { sO.floor(sFloor, sLight, sWall ? WALL - 0.01 : null); const WL = nrm([-1, 0.05, -0.16]); if (sWall) sO.wall(WALL - 0.02, WL, Y); else sO.wall(null); sO.act((c, w) => { c.root.position.copy(sp); if (w) c.root.position.set(18.6, sp.y, sp.z + 4.55); c.root.rotation.set(0, sry, 0); c.root.scale.setScalar(sScale); c.setPose(spose); }, { dark: sDark, open }); }
    if (g2) { sG.floor(Y + 0.02, sLight, sWall ? WALL - 0.01 : null); if (sWall) sG.wall(WALL - 0.02, nrm([-1, 0.05, -0.16]), Y); else sG.wall(null); sG.act((c, w) => { c.root.position.copy(g2.at); if (w) c.root.position.set(18.6, g2.at.y, g2.at.z + 4.4); c.tails.forEach((q) => { q.rotation.z = q.side * (0.16 + 0.3 * Math.sin(g * 12 + 0.5) * (g2.open === 0 ? 0 : 1)); }); c.root.rotation.set(0, g2.ry, 0); c.root.scale.setScalar(g2.k); c.setPose(g2.pose); }, { open: g2.open ?? open }); }
    { const d = V(-0.12, num([[0, 0.24], [9.67, 0.17], [21.3, 0.1], [23.5, 0.05], [27, -0.1]], g), -1).normalize(); X.sun.position.copy(camera.position).addScaledVector(d, 760); X.sun.visible = g < 27; X.sh.material.opacity = 0.75 * day; }
    camera.updateMatrixWorld(true);
  } };
