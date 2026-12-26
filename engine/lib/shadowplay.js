// Shadow play: shadows that are alive, in the channel's Toon World style. Everything is a pure function of what you set each frame.
//   const S = shadowPuppet(ctx, { kind: 'ohm' });          // or 'horn' (the horned shadow), or { kind: 'person', person: { seed: 4 } }
//   S.pose(pose, { yaw: 0.8, y: 0 });                       // the same poses as Ohm (POSES, walk, idle ...)
//   S.onGround([x, y, z], [dx, dz], { len: 1.3 });          // lies on the ground, feet at the point, head in direction (dx, dz)
//   S.onWall([x, y, z], [nx, nz], { size: 2 });             // stands on a wall with that outward normal
//   S.solid([x, y, z], ry, { size: 1, k: 1 });              // k 0..1: peels off the surface and stands up as a dark figure
//   S.face('open', { open: 1 });                            // glowing white eyes
//   chalkOutline(ctx, puppet)      chalk line drawn around a puppet's pose, which can be coloured in with black chalk
//   ghostable(ohm)                 lets a character turn to glass and vanish, cleanly (no inner boxes showing)
// The picture target needs a stencil buffer (createPost in the episode's post.js), so overlapping parts of one shadow darken the ground once.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createPerson } from './townsfolk.js';
import { taperTube } from './floatworld.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c);

// ---------- the horned shadow: one dark low-poly body on the usual joints (about 6.4 tall, horns to 8) ----------
function hornRig({ cute = false } = {}) {
  const root = new THREE.Group(), J = { root }, j = (n, p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return (J[n] = g); }, M = new THREE.MeshBasicMaterial();
  const put = (n, list) => { const l = list.map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups(); return g; }); const m = new THREE.Mesh(mergeGeometries(l, false), M); J[n].add(m); }, at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s)));
  const HIP = 1.75; j('hips', root, 0, HIP, 0); j('torso', J.hips, 0, 0, 0); j('neck', J.torso, 0, 2.75, 0.25); j('head', J.neck, 0, 0, 0); if (cute) J.head.scale.setScalar(1.45);
  const T = [at(new THREE.IcosahedronGeometry(1.55, 2), 0, 1.45, 0, 0, 0, 0, [1.22, 1.2, 0.9]), at(new THREE.IcosahedronGeometry(1.2, 1), 0, 0.3, 0, 0, 0, 0, [1.12, 0.9, 0.9])];
  if (!cute) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) T.push(at(new THREE.ConeGeometry(0.34, 1.3 - i * 0.13, 5), s * (1.45 + 0.1 * Math.sin(i * 2)), 2.3 - i * 0.55, -0.5, 0, 0, -s * (0.75 + i * 0.16)));
  put('torso', T);
  const H = [at(new RoundedBoxGeometry(2.1, 1.75, 1.7, 3, 0.5), 0, 0.8, 0), at(new THREE.IcosahedronGeometry(0.7, 1), 0, 0.12, 0.2, 0, 0, 0, [1.25, 0.8, 1])];
  for (const s of [-1, 1]) { H.push(taperTube(cute ? [[s * 0.55, 1.4, 0], [s * 0.95, 1.8, 0], [s * 1.0, 2.35, 0], [s * 0.78, 2.7, 0]] : [[s * 0.7, 1.25, 0], [s * 1.55, 1.75, 0], [s * 1.95, 2.75, 0], [s * 1.7, 3.75, 0], [s * 1.35, 4.3, 0]], cute ? 0.3 : 0.42, 0.03, 14, 7)); H.push(at(new THREE.ConeGeometry(0.28, 0.8, 5), s * 1.12, 0.95, 0, 0, 0, -s * 1.35)); }
  if (!cute) for (let i = 0; i < 5; i++) H.push(at(new THREE.ConeGeometry(0.2, 0.7, 5), (i - 2) * 0.36, 1.75, -0.2, 0, 0, -(i - 2) * 0.2)); put('head', H);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const L = cute ? 0.62 : 1; j('shoulder' + n, J.torso, s * 1.75, 2.15, 0); j('elbow' + n, J['shoulder' + n], 0, -1.65 * L, 0); j('hip' + n, J.hips, s * 0.75, 0.1, 0); j('knee' + n, J['hip' + n], 0, -0.85, 0); j('foot' + n, J['knee' + n], 0, -0.8, 0);
    put('shoulder' + n, [at(new RoundedBoxGeometry(0.85, 2.1 * L, 0.85, 2, 0.36), 0, -0.75 * L, 0)]); const F = [at(new RoundedBoxGeometry(0.78, 1.7 * L, 0.78, 2, 0.32), 0, -0.6 * L, 0), at(new THREE.IcosahedronGeometry(0.62, 1), 0, -1.45 * L, 0)]; for (let i = 0; i < 3; i++) F.push(at(new THREE.ConeGeometry(0.17, cute ? 0.45 : 1.05, 5), (i - 1) * 0.4, -(1.45 * L + (cute ? 0.55 : 0.95)), 0.1, PI, 0, (i - 1) * 0.16)); put('elbow' + n, F);
    put('hip' + n, [at(new RoundedBoxGeometry(1.0, 1.3, 1.0, 2, 0.4), 0, -0.4, 0)]); put('knee' + n, [at(new RoundedBoxGeometry(0.9, 1.1, 0.95, 2, 0.3), 0, -0.35, 0)]); put('foot' + n, [at(new RoundedBoxGeometry(1.05, 0.4, 1.4, 2, 0.15), 0, 0.05, 0.2)]);
  }
  return { root, joints: J, setPose(p = {}) { for (const k in J) { if (k === 'root') continue; const v = p[k] || [0, 0, 0]; J[k].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); } J.hips.position.y = HIP + (p.hipsY || 0) * 0.8; }, headFront: 0.98, headMid: 0.75, faceSize: 2.0 };
}

// ---------- eyes (and the grin) ----------
const FACES = {};
function faceTexture(name) {
  if (FACES[name]) return FACES[name];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const eye = (x, y, w, h, cut = 0, dir = 0) => { g.save(); if (cut) { g.beginPath(); const s = dir; g.moveTo(x - 60, y - h + (s > 0 ? cut : -8) - 30 + 30); g.lineTo(x + 60, y - h + (s > 0 ? -8 : cut)); g.lineTo(x + 60, y + 90); g.lineTo(x - 60, y + 90); g.closePath(); g.clip(); } g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.restore(); };
  const both = (f) => { f(78, -1); f(178, 1); };
  if (name === 'open') both((x) => eye(x, 128, 27, 37));
  if (name === 'wide') both((x) => eye(x, 126, 33, 45));
  if (name === 'brave') both((x, s) => eye(x, 130, 29, 34, 34, s));
  if (name === 'soft') both((x) => { eye(x, 134, 27, 30); });
  if (name === 'sad') both((x, s) => eye(x, 132, 27, 34, 30, -s));
  if (name === 'happy') both((x) => { g.lineWidth = 17; g.beginPath(); g.arc(x, 146, 28, PI * 1.12, PI * 1.88); g.stroke(); });
  if (name === 'evil' || name === 'roar' || name === 'hurt') {
    if (name === 'hurt') both((x, s) => { g.lineWidth = 17; g.beginPath(); g.moveTo(x - s * 26, 74); g.lineTo(x + s * 16, 96); g.lineTo(x - s * 26, 118); g.stroke(); }); else both((x, s) => eye(x, 94, 38, 34, 40, s));
    const Y = 172, W = 82, n = 9, D = name === 'evil' ? 22 : 40, top = (u) => Y - 10 * u * u * (name === 'evil' ? -1.8 : 0.4) - (name === 'evil' ? 16 : 6), bot = (u) => top(u) + D * (1 - u * u) + 5;
    g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; g.lineTo(128 + u * W, top(u) + (i % 2 ? (name === 'evil' ? 14 : 17) : 0)); } for (let i = n; i >= 0; i--) { const u = i / n * 2 - 1; g.lineTo(128 + u * W, bot(u) - (i % 2 ? 0 : (name === 'evil' ? 12 : 17))); } g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; if (name !== 'evil') { g.beginPath(); g.ellipse(128, Y + 13, 52, 9, 0, 0, 7); g.fill(); }
  }
  if (name === 'cute' || name === 'cutesad' || name === 'cutehappy' || name === 'cutewow') {
    if (name === 'cutehappy') both((x) => { g.lineWidth = 17; g.beginPath(); g.arc(x, 132, 27, PI * 1.12, PI * 1.88); g.stroke(); }); else both((x, s) => { const h = name === 'cutewow' ? 42 : 36; eye(x, 118, 30, h, name === 'cutesad' ? 26 : 0, -s); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(x - s * 3, name === 'cutesad' ? 130 : 122, 14, 19, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(x - 5, name === 'cutesad' ? 122 : 113, 6, 0, 7); g.fill(); });
    g.lineWidth = 10; g.beginPath(); if (name === 'cutesad') g.arc(128, 196, 16, PI * 1.15, PI * 1.85); else if (name === 'cutewow') g.ellipse(128, 184, 9, 12, 0, 0, 7); else g.arc(128, 168, 18, PI * 0.12, PI * 0.88); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (FACES[name] = t);
}

// ---------- the puppet ----------
const MAP = `uniform vec3 P0, X, Y, N; uniform vec2 sc; uniform float fold, wav, t, k3, lift; uniform mat4 M3;
  vec3 place(vec3 q, float over){ vec3 f = q; f.x += wav * 0.07 * (sin(f.y * 2.3 + t * 6.0) + 0.6 * sin(f.y * 5.1 - t * 9.0)); f.y += wav * 0.05 * sin(f.x * 2.7 + t * 7.0);
    float u = f.x * sc.x, v = f.y * sc.y, w = lift + clamp(f.z, -3.0, 3.0) * 0.004 + over; vec3 p = v < fold ? P0 + X * u + Y * v + N * w : P0 + X * u + Y * (fold - w) + N * (v - fold);
    return k3 > 0.0 ? mix(p, (M3 * vec4(q, 1.0)).xyz, k3) : p; }\n`;
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
let order = 5;
export function shadowPuppet(ctx, { kind = 'ohm', person = {}, cute = false, color = 0x060610, rim = [0.35, 0.3, 0.9], alpha = 0.88, line = null, eyes = [2.6, 2.7, 3.0] } = {}) {
  const rig = kind === 'horn' ? hornRig({ cute }) : kind === 'person' ? createPerson({ hat: 'none', scarf: false, gloves: false, ...person }) : ctx.createOhm({ watch: false }), ord = (order += 3), ref = (ord / 3 | 0) % 250 + 1; ctx.scene.add(rig.root);
  const headFront = rig.headFront ?? (kind === 'ohm' ? 0.86 : 0.75), headMid = rig.headMid ?? 0.72, fs = rig.faceSize ?? (kind === 'ohm' ? 1.95 : 1.5);
  const u = { P0: { value: V() }, X: { value: V(1) }, Y: { value: V(0, 0, -1) }, N: { value: V(0, 1) }, sc: { value: new THREE.Vector2(1, 1) }, fold: { value: 1e6 }, wav: { value: 0 }, t: { value: 0 }, k3: { value: 0 }, lift: { value: 0.03 }, M3: { value: new THREE.Matrix4() }, col: { value: C(color) }, a: { value: alpha }, rim: { value: V(...rim) }, dis: { value: 0 }, disC: { value: V(2.4, 2.0, 1.2) }, ow: { value: 0.1 }, lineC: { value: V(...(line || [0.6, 0.85, 1.4])) }, lineA: { value: line ? 0.9 : 0 }, glow: { value: 0 } };
  const VS = (grow) => MAP + `${grow ? 'uniform float ow;' : ''} varying vec3 vN, vW, vQ; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal); ${grow ? 'q.xy += n.xy * ow; q.z -= 3.0;' : ''} vQ = q.xyz; vec3 w = place(q.xyz, 0.0); vN = normalize(mat3(M3) * n); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
  const FS = `uniform vec3 col, rim, disC; uniform float a, dis, k3, glow; varying vec3 vN, vW, vQ;\n` + NOISE + `void main(){ vec3 c = col; float d = 0.0; if (dis > 0.0) { d = n3(vQ * 2.6) * 0.75 + n3(vQ * 7.0) * 0.25; if (d < dis * 1.05) discard; }
    if (k3 > 0.0) { vec3 v = normalize(cameraPosition - vW), m = normalize(cross(dFdx(vW), dFdy(vW))); float f = pow(1.0 - abs(dot(normalize(vN), v)), 3.2), e = pow(1.0 - abs(dot(m, v)), 2.0); c += k3 * rim * (f * 0.85 + e * 0.16 + 0.05 * max(0.0, m.y)); }
    c += disC * smoothstep(dis * 1.05 + 0.09, dis * 1.05, d) * step(0.001, dis) + disC * glow; gl_FragColor = vec4(c, mix(a, 1.0, smoothstep(0.02, 0.3, k3))); }`;
  const flat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS(false), fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: ref, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), solid = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS(false), fragmentShader: FS, side: THREE.DoubleSide });
  const lineM = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS(true), fragmentShader: `uniform vec3 lineC; uniform float lineA, dis; varying vec3 vQ;\n` + NOISE + `void main(){ if (dis > 0.0 && n3(vQ * 2.6) * 0.75 + n3(vQ * 7.0) * 0.25 < dis * 1.05) discard; gl_FragColor = vec4(lineC, lineA); }`, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: ref, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  // the line is drawn on top of the body's own stencil mark, so it only shows outside the body
  const body = [], lines = []; rig.root.traverse((o) => { if (!o.isMesh) return; if (rig.face === o) { o.visible = false; o.userData.skip = true; return; } o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.material = flat; o.renderOrder = ord; body.push(o); }); for (const o of body) { const l = new THREE.Mesh(o.geometry, lineM); l.frustumCulled = false; l.renderOrder = ord + 1; l.visible = false; o.add(l); lines.push(l); }
  const eye = { map: { value: faceTexture('open') }, open: { value: 1 }, e: { value: V(...eyes) }, ea: { value: 1 } }, eg = new THREE.PlaneGeometry(1, 1), eyeM = (billboard) => new THREE.ShaderMaterial({ uniforms: { ...u, ...eye }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: MAP + `varying vec2 vU; void main(){ vU = uv; vec3 w = place((modelMatrix * vec4(position, 1.0)).xyz, ${billboard ? '0.03' : '0.0'}); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`, fragmentShader: `uniform sampler2D map; uniform float open, ea, dis; uniform vec3 e; varying vec2 vU; void main(){ vec2 q = vU; float mid = 0.5; if (open < 0.995) { q.y = mid + (vU.y - mid) / max(open, 0.04); if (abs(q.y - mid) > 0.49) discard; } vec4 m = texture2D(map, q); gl_FragColor = vec4(e, m.a * ea * (1.0 - dis)); }` });
  const ef = new THREE.Mesh(eg, eyeM(true)), es = new THREE.Mesh(eg, eyeM(false)); ef.frustumCulled = es.frustumCulled = false; ef.renderOrder = ord + 2; es.renderOrder = ord + 2; ctx.scene.add(ef); es.position.set(0, headMid, headFront); es.scale.setScalar(fs * (kind === 'ohm' ? 0.95 : 1)); rig.joints.head.add(es);
  let yaw = 0, look = [0, 0], on = true, turn = 0; const hp = V(), up = V();
  const S = { rig, u, eye, root: rig.root,
    get visible() { return on; }, set visible(v) { on = v; rig.root.visible = v; ef.visible = v && u.k3.value < 0.5 && eye.ea.value > 0; },
    pose(p, { yaw: yw = 0, x = 0, y = 0, tilt = 0 } = {}) { yaw = yw; rig.root.position.set(x, y, 0); rig.root.rotation.set(0, yw, tilt, 'ZYX'); rig.setPose(p); return S; },
    // eyes: name of the face, how far the eyes are open, where they look (-1..1)
    face(name = 'open', { open = 1, x = 0, y = 0, a = 1, size = 1 } = {}) { eye.map.value = faceTexture(name); eye.open.value = open; eye.ea.value = open <= 0.01 ? 0 : a; look = [x, y]; rig.root.updateMatrixWorld(true); const h = rig.joints.head; hp.set(0, headMid, 0).applyMatrix4(h.matrixWorld); up.set(0, 1, 0).transformDirection(h.matrixWorld); const s = Math.sin(yaw), c = Math.max(0.35, Math.cos(yaw)), k = fs * size * rig.root.scale.x * (rig.scale ?? 1); ef.position.set(hp.x + (s * 0.42 + look[0] * 0.16) * k * 0.6, hp.y + look[1] * 0.12 * k, 0); ef.rotation.set(0, 0, Math.atan2(-up.x, up.y)); ef.scale.set(k * (0.62 + 0.38 * c), k, 1); es.position.set(look[0] * 0.1, headMid + look[1] * 0.1, headFront); S.visible = on; return S; },
    onGround(p, dir = [0, -1], { size = 1, len = 1, wide = 1, fold = 1e6, lift = 0.03 } = {}) { const l = Math.hypot(dir[0], dir[1]) || 1; u.P0.value.set(...p); u.Y.value.set(dir[0] / l, 0, dir[1] / l); u.N.value.set(0, 1, 0); u.X.value.crossVectors(u.Y.value, u.N.value); u.sc.value.set(size * wide, size * len); u.fold.value = fold; u.lift.value = lift; S.k3(0); return S; },
    onWall(p, n = [0, 1], { size = 1, len = 1, wide = 1, lift = 0.05 } = {}) { const l = Math.hypot(n[0], n[1]) || 1; u.P0.value.set(...p); u.Y.value.set(0, 1, 0); u.N.value.set(n[0] / l, 0, n[1] / l); u.X.value.crossVectors(u.Y.value, u.N.value); u.sc.value.set(size * wide, size * len); u.fold.value = 1e6; u.lift.value = lift; S.k3(0); return S; },
    solid(p, ry = 0, { size = 1, k = 1, rx = 0, rz = 0 } = {}) { u.M3.value.compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry - yaw, rz, 'YXZ')), V(size, size, size)); S.k3(k); return S; },
    k3(k) { if (Math.abs(k - u.k3.value) < 1e-6 && turn) return S; turn = 1; u.k3.value = k; const m = k > 0.02 ? solid : flat; if (body[0].material !== m) for (const o of body) o.material = m; for (const l of lines) l.visible = u.lineA.value > 0 && k < 0.02; es.visible = k >= 0.5 && eye.ea.value > 0; ef.visible = on && k < 0.5 && eye.ea.value > 0; return S; },
    line(a, c) { u.lineA.value = a; if (c) u.lineC.value.set(...c); for (const l of lines) l.visible = a > 0 && u.k3.value < 0.02; return S; },
    set({ t, alpha: al, wav, dis, glow, color: co } = {}) { if (t !== undefined) u.t.value = t; if (al !== undefined) u.a.value = al; if (wav !== undefined) u.wav.value = wav; if (dis !== undefined) u.dis.value = dis; if (glow !== undefined) u.glow.value = glow; if (co !== undefined) u.col.value.set(co); return S; },
    // where a point of the puppet (joint-local) is in the world, on the surface or standing
    at(joint, x = 0, y = 0, z = 0) { rig.root.updateMatrixWorld(true); const q = V(x, y, z).applyMatrix4(rig.joints[joint].matrixWorld); if (u.k3.value > 0.5) return q.applyMatrix4(u.M3.value); const v = q.y * u.sc.value.y, f = u.fold.value; return u.P0.value.clone().addScaledVector(u.X.value, q.x * u.sc.value.x).addScaledVector(u.Y.value, Math.min(v, f)).addScaledVector(u.N.value, Math.max(0, v - f) + 0.05); } };
  S.k3(0); return S;
}

// ---------- chalk line around a pose ----------
// Bakes the outline once. set({ line, fill, t }): line = how much of the chalk line is there, fill = how far it is coloured in with black chalk (0..1).
export function chalkOutline(ctx, puppet, pose, { yaw = 0, size = 1, len = 1, px = 1024, lineW = 0.15 } = {}) {
  const { stage, scene } = ctx, R = stage.renderer, X0 = -3.4, X1 = 3.4, Y0 = -0.5, Y1 = 7.1, H = Math.round(px * (Y1 - Y0) / (X1 - X0)), rt = new THREE.WebGLRenderTarget(px, H, { samples: 4 }), cam = new THREE.OrthographicCamera(X0, X1, Y1, Y0, 0.1, 40), tmp = new THREE.Scene(), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), r = puppet.rig.root, back = r.parent; cam.position.set(0, 0, 20); tmp.background = C(0x000000); tmp.overrideMaterial = white;
  puppet.pose(pose, { yaw });  tmp.add(r); const tm = R.toneMapping, old = R.getRenderTarget(); R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.clear(); R.render(tmp, cam); R.setRenderTarget(old); R.toneMapping = tm; back.add(r);
  const TAPS = Array.from({ length: 24 }, (_, i) => `vec2(${Math.cos(i / 24 * 6.2832).toFixed(4)},${Math.sin(i / 24 * 6.2832).toFixed(4)})`).join(',');
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, uniforms: { tM: { value: rt.texture }, ext: { value: new THREE.Vector2(X1 - X0, Y1 - Y0) }, line: { value: 1 }, fill: { value: 0 }, lw: { value: lineW }, chalk: { value: V(1.0, 0.99, 0.95) }, lit: { value: 1 }, glow: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tM; uniform vec2 ext; uniform float line, fill, lw, lit, glow; uniform vec3 chalk; varying vec2 vU; const vec2 T[24] = vec2[24](${TAPS});
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float M(vec2 q){ return texture2D(tM, q / ext).r; } float grow(vec2 q, float r){ float m = M(q); for (int i = 0; i < 24; i++) m = max(m, M(q + T[i] * r)); for (int i = 0; i < 24; i += 2) m = max(m, M(q + T[i] * r * 0.5)); return m; }
      void main(){ vec2 q = vU * ext; q += 0.05 * vec2(n(q * 2.3) - 0.5, n(q * 2.3 + 9.0) - 0.5); float in0 = grow(q, 0.05), o = grow(q, 0.05 + lw), grain = n(q * 34.0) * 0.6 + n(q * 90.0) * 0.4, L = clamp(o - in0, 0.0, 1.0) * smoothstep(0.16, 0.42, grain) * line;
        float s = 1.0 - vU.y, w = 0.5 + 0.5 * sin((q.x * 1.0 + q.y * 1.5) * 9.0 + n(q * 1.7) * 5.0), F = in0 * smoothstep(0.0, 0.10, fill * 1.32 - s - 0.20 * w - 0.10 * n(q * 3.0)) * mix(smoothstep(0.10, 0.36, grain), 1.0, smoothstep(0.6, 1.0, fill));
        vec3 c = mix(chalk * lit, vec3(0.018, 0.016, 0.03), F) + glow * vec3(0.6, 0.9, 1.6) * (o - in0 * 0.7); float a = max(L * 0.95, F * 0.93); if (a < 0.01) discard; gl_FragColor = vec4(c, a); }` });
  const g = new THREE.PlaneGeometry(X1 - X0, Y1 - Y0); g.translate(0, (Y0 + Y1) / 2, 0); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.matrixAutoUpdate = false; scene.add(o);
  return { mesh: o, u: m.uniforms, onGround(p, dir, { lift = 0.02 } = {}) { const l = Math.hypot(dir[0], dir[1]), Y = V(dir[0] / l, 0, dir[1] / l), N = V(0, 1, 0), X = V().crossVectors(Y, N); o.matrix.makeBasis(X.multiplyScalar(size), Y.multiplyScalar(size * len), N).setPosition(p[0], p[1] + lift, p[2]); o.updateMatrixWorld(true); return this; }, set({ line, fill, lit, glow } = {}) { if (line !== undefined) m.uniforms.line.value = line; if (fill !== undefined) m.uniforms.fill.value = fill; if (lit !== undefined) m.uniforms.lit.value = lit; if (glow !== undefined) m.uniforms.glow.value = glow; } };
}

// ---------- turning to glass ----------
// const G = ghostable(ohm);  G.set(0.4) whole body 40% there;  G.set(1, { elbowR: 0.2 }) only the right forearm and hand
export function ghostable(ch, { rim = [0.55, 0.85, 1.5] } = {}) {
  const list = [], depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }), uR = { value: V(...rim) }, J = ch.joints; let n = 0;
  ch.root.traverse((o) => { if (!o.isMesh) return; const part = []; for (let p = o; p && p !== ch.root; p = p.parent) for (const k in J) if (J[k] === p) part.push(k); const uK = { value: 1 }, conv = (m0) => { const m = m0.clone(), prev = m0.onBeforeCompile; m.userData.u = uK; m.onBeforeCompile = (sh, r) => { prev?.call(m0, sh, r); sh.uniforms.uK = uK; sh.uniforms.uR = uR; sh.fragmentShader = 'uniform float uK; uniform vec3 uR;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (uK < 0.999) { float f = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0); gl_FragColor.rgb += uR * f * (1.0 - uK) * smoothstep(0.0, 0.25, uK) * 1.1; gl_FragColor.a = clamp(uK + f * 0.55 * smoothstep(0.0, 0.25, uK), 0.0, 1.0) * smoothstep(0.0, 0.04, uK); }'); }; m.customProgramCacheKey = () => (m0.customProgramCacheKey?.() ?? '') + 'ghost'; return m; }; o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); const d = new THREE.Mesh(o.geometry, depth); d.visible = false; d.renderOrder = 60; d.frustumCulled = false; list.push({ o, d, part, uK, r0: o.renderOrder, cast: o.castShadow }); n++; });
  for (const q of list) q.o.add(q.d);
  return { list, set(k = 1, parts = {}) { for (const q of list) { let v = k; for (const p of q.part) if (parts[p] !== undefined) v = Math.min(v, parts[p]); q.uK.value = v; const g = v < 0.999, ms = Array.isArray(q.o.material) ? q.o.material : [q.o.material]; for (const m of ms) if (m.transparent !== g && !m.userData.keepT) { m.transparent = g; m.needsUpdate = true; } q.o.visible = v > 0.005; q.d.visible = g; q.o.renderOrder = g ? 61 : q.r0; } } };
}
export const noCast = (root, on = false) => root.traverse((o) => { if (o.isMesh) o.castShadow = on; });
