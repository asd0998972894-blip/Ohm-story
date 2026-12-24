// Clock town: a night festival square with a giant clock tower, in the channel's Toon World style (lib/toonworld.js).
//   const S = clockSquare(stage, scene, { festive: true });      // everything in metres inside S.root (scaled by WORLD)
//   S.tower.setTime(23, 59, 57);  S.tower.dialGlow(1.6);  S.update(t);
// Pieces can be used alone: clockTower, marketStall, stringLights, bench, heroLamp, festiveTree, bakedSky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './toonworld.js';
import { rng } from './stage.js';

// ---------- batching ----------
export class Batch {
  constructor() { this.groups = new Map(); }
  add(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const S = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...S)));
    if (this.base) g.applyMatrix4(this.base);
    if (!this.groups.has(material)) this.groups.set(material, []);
    this.groups.get(material).push(g); return this;
  }
  build(parent, { cast = true, receive = true } = {}) {
    return [...this.groups].map(([m, l]) => { const o = new THREE.Mesh(mergeGeometries(l, false), m); o.castShadow = cast && !m.transparent; o.receiveShadow = receive; parent.add(o); return o; });
  }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 1, r), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const GOLD = () => T.mat(0xe0aa3c, { rough: 0.35, emissive: 0x5a3a08, ei: 0.5 }), IRON = () => T.mat(0x24222c, { rough: 0.5 }), WOOD = (c = 0x7a4a2a) => T.mat(c, { rough: 0.85 });
const LAMP = (c = 0xffc860, ei = 3) => T.mat(0x111111, { emissive: c, ei });
function arch(w, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; }
function archFrame(w, h, t, d) { const o = arch(w + t * 2, h + t); o.holes.push(new THREE.Path(arch(w, h).getPoints(14))); return new THREE.ExtrudeGeometry(o, { depth: d, bevelEnabled: false, curveSegments: 14 }); }

// ---------- sky baked once into a cube map (same look as toonSky, almost free per frame) ----------
export function bakedSky(stage, scene, { mode = 'night', size = 1536, bakeTime = 14, stars = 260, seed = 3, ...sky } = {}) {
  const tmp = new THREE.Scene(); T.toonSky(tmp, { mode, ...sky }); T.tick(bakeTime);
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }); const cc = new THREE.CubeCamera(0.1, 1000, rt);
  const tm = stage.renderer.toneMapping; stage.renderer.toneMapping = THREE.NoToneMapping; cc.update(stage.renderer, tmp); stage.renderer.toneMapping = tm;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { sky: { value: rt.texture }, rot: { value: 0 }, mul: { value: new THREE.Color(1, 1, 1) }, add: { value: new THREE.Color(0, 0, 0) }, cold: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `uniform samplerCube sky; uniform float rot, cold; uniform vec3 mul, add; varying vec3 vD; void main(){ vec3 d = normalize(vD); float c = cos(rot), s = sin(rot);
      vec3 q = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z); vec3 k = textureCube(sky, vec3(-q.x, q.y, q.z)).rgb; float l = dot(k, vec3(0.3, 0.6, 0.1));
      k = mix(k, l * vec3(0.55, 0.85, 1.35), cold * 0.75); gl_FragColor = vec4(k * mul + add * (0.35 + 0.65 * smoothstep(-0.05, 0.5, d.y)), 1.0); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome); scene.background = null;
  const r = rng(seed), pos = new Float32Array(stars * 3), ph = new Float32Array(stars * 2);
  for (let i = 0; i < stars; i++) { const a = r() * 6.283, y = 0.12 + r() * 0.85, h = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * h, y, Math.sin(a) * h], i * 3); ph.set([r() * 6.28, 0.5 + r() * r() * 1.8], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ph, 2));
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: stage.height / 1920 } },
    vertexShader: 'attribute vec2 aP; uniform float t, px; varying float vK; void main(){ vK = aP.y * (0.55 + 0.45 * sin(t * 2.2 + aP.x * 9.0)); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 50.0, 1.0); gl_Position = p.xyww; gl_PointSize = (2.2 + aP.y * 2.2) * px; }',
    fragmentShader: 'varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vec3(0.8, 0.88, 1.0) * vK * (1.0 - d), 1.0); }' });
  const pts = new THREE.Points(g, sm); pts.frustumCulled = false; pts.renderOrder = -9; scene.add(pts);
  return { dome, stars: pts, uniforms: m.uniforms, update(t, { drift = 0.004 } = {}) { m.uniforms.rot.value = t * drift; sm.uniforms.t.value = t; } };
}

// ---------- the clock ----------
const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const GLYPH = { I: [[[0, 0], [0, 1]]], V: [[[-0.32, 0], [0, 1]], [[0.32, 0], [0, 1]]], X: [[[-0.32, 0], [0.32, 1]], [[0.32, 0], [-0.32, 1]]] }, GW = { I: 0.34, V: 0.78, X: 0.78 };
export function drawNumeral(g, str, x, y, h, rot, lw) {
  g.save(); g.translate(x, y); g.rotate(rot); const w = [...str].reduce((a, c) => a + GW[c], 0) * h; let cx = -w / 2; g.lineCap = 'butt';
  for (const c of str) { const ww = GW[c] * h; for (const [[ax, ay], [bx, by]] of GLYPH[c]) { g.lineWidth = lw * (ax > bx ? 0.6 : 1); g.beginPath(); g.moveTo(cx + ww / 2 + ax * h, -h / 2 + ay * h); g.lineTo(cx + ww / 2 + bx * h, -h / 2 + by * h); g.stroke(); }
    g.lineWidth = lw * 0.45; for (const yy of [-h / 2, h / 2]) { g.beginPath(); g.moveTo(cx + ww * 0.06, yy); g.lineTo(cx + ww * 0.94, yy); g.stroke(); } cx += ww; }
  g.restore();
}
// Clock face as a canvas. colours can be changed to make other clocks (the watch, the monster's face).
export function clockFaceCanvas(S = 1024, { paper = ['#ffefc4', '#ffcf7a'], ring = '#27357c', ink = '#232a5e', gold = '#e0a83a', numerals = true, centre = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = S / 2; g.translate(R, R);
  const gr = g.createRadialGradient(0, 0, R * 0.05, 0, 0, R); gr.addColorStop(0, paper[0]); gr.addColorStop(1, paper[1]); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.strokeStyle = ring; g.lineWidth = R * 0.085; g.beginPath(); g.arc(0, 0, R * 0.945, 0, 7); g.stroke();
  g.strokeStyle = gold; g.lineWidth = R * 0.014; for (const k of [0.895, 0.56]) { g.beginPath(); g.arc(0, 0, R * k, 0, 7); g.stroke(); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0; g.strokeStyle = big ? '#fff2c0' : gold; g.lineWidth = R * (big ? 0.026 : 0.011); g.beginPath(); g.moveTo(Math.sin(a) * R * (big ? 0.91 : 0.925), -Math.cos(a) * R * (big ? 0.91 : 0.925)); g.lineTo(Math.sin(a) * R * 0.978, -Math.cos(a) * R * 0.978); g.stroke(); }
  g.strokeStyle = ink; if (numerals) NUM.forEach((n, i) => { const a = i / 12 * Math.PI * 2; drawNumeral(g, n, Math.sin(a) * R * 0.73, -Math.cos(a) * R * 0.73, R * 0.215, a, R * 0.036); });
  if (centre) { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(224,168,58,0.55)' : 'rgba(39,53,124,0.35)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * (i % 2 ? 0.52 : 0.44), a - 0.09, a + 0.09); g.fill(); } g.fillStyle = gold; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill(); }
  return c;
}
const canvasTexture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function handGeometry(len, w, { depth = 0.1, spade = true, tail = 0.18 } = {}) {
  const s = new THREE.Shape(), b = len * 0.62; s.moveTo(-w * 0.5, -len * tail); s.lineTo(w * 0.5, -len * tail); s.lineTo(w * 0.34, b);
  if (spade) { s.lineTo(w * 1.25, b + len * 0.06); s.quadraticCurveTo(w * 1.1, b + len * 0.17, w * 0.24, b + len * 0.22); }
  s.lineTo(0, len); if (spade) { s.lineTo(-w * 0.24, b + len * 0.22); s.quadraticCurveTo(-w * 1.1, b + len * 0.17, -w * 1.25, b + len * 0.06); } s.lineTo(-w * 0.34, b); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: w * 0.06, bevelThickness: depth * 0.3, bevelSegments: 1, curveSegments: 5 });
}
export function clockDial(radius = 4.5, { face, glow = 0.95, handColor = 0x20285e, second = true } = {}) {
  const g = new THREE.Group(), dm = new THREE.MeshBasicMaterial({ map: canvasTexture(face ?? clockFaceCanvas()), toneMapped: false }); dm.color.setScalar(glow);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), dm); g.add(disc);
  const hm = new THREE.MeshStandardMaterial({ color: handColor, roughness: 0.4, metalness: 0.3, emissive: handColor, emissiveIntensity: 0.25 }), k = radius / 4.5;
  const hour = new THREE.Mesh(handGeometry(2.35 * k, 0.42 * k, { depth: 0.1 * k }), hm), minute = new THREE.Mesh(handGeometry(3.75 * k, 0.34 * k, { depth: 0.1 * k }), hm); hour.position.z = 0.12 * k; minute.position.z = 0.3 * k;
  const sm = new THREE.MeshStandardMaterial({ color: 0xe0362a, emissive: 0xe0362a, emissiveIntensity: 0.6, roughness: 0.5 }), sec = new THREE.Mesh(handGeometry(4.0 * k, 0.13 * k, { depth: 0.05 * k, spade: false, tail: 0.24 }), sm); sec.position.z = 0.5 * k; sec.visible = second;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * k, 0.4 * k, 0.6 * k, 16), GOLD()); cap.rotation.x = Math.PI / 2; cap.position.z = 0.3 * k;
  for (const o of [hour, minute, sec]) { o.castShadow = true; } g.add(hour, minute, sec, cap);
  return { group: g, disc, hour, minute, sec, material: dm, handMaterial: hm, setTime(h, m = 0, s = 0) { const mm = m + s / 60, hh = (h % 12) + mm / 60; hour.rotation.z = -hh / 12 * Math.PI * 2; minute.rotation.z = -mm / 60 * Math.PI * 2; sec.rotation.z = -s / 60 * Math.PI * 2; },
    setGlow(v, tint = [1, 1, 1]) { dm.color.setRGB(v * tint[0], v * tint[1], v * tint[2]); } };
}

// ---------- clock tower ----------
// Front faces +z. Dial centre is 27 m up, top star about 57 m.
export function clockTower(scene, { x = 0, z = 0, mode = 'night', sign = 'HAPPY NEW YEAR' } = {}) {
  const P = T.PALETTE[mode], root = new THREE.Group(); root.position.set(x, 0, z); scene.add(root); const B = new Batch();
  const st = (rx, ry, c = P.stone) => T.stoneMat(c, rx, ry), dk = T.mat(P.stoneDark, { rough: 0.85 }), pane = T.mat(0x111111, { emissive: P.window ?? 0xffcf3a, ei: 2.2 }), gold = GOLD();
  B.add(box(12.4, 4.2, 12.4), st(4, 2, P.stoneDark), 0, 2.1, 0).add(box(13, 0.5, 13), dk, 0, 4.3, 0).add(box(13.2, 0.7, 13.2), dk, 0, 0.35, 0);
  B.add(box(9.6, 17, 9.6), st(4, 7), 0, 12.7, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.add(box(1.7, 17.4, 1.7), st(1, 7, 0xb8b4c6), sx * 4.6, 12.9, sz * 4.6); for (const y of [8, 13, 18]) B.add(box(1.95, 0.4, 1.95), dk, sx * 4.6, y, sz * 4.6);
    B.add(cyl(1.2, 1.2, 4.6, 12), st(3, 2, 0xb8b4c6), sx * 6.0, 34.6, sz * 6.0).add(cyl(1.2, 0.2, 2.0, 12), dk, sx * 6.0, 31.4, sz * 6.0).add(cyl(1.55, 1.25, 0.6, 12), dk, sx * 6.0, 37, sz * 6.0).add(new THREE.ConeGeometry(1.7, 4.6, 12), T.roofMat(P.roof, 6, 3), sx * 6.0, 39.6, sz * 6.0).add(new THREE.SphereGeometry(0.24, 8, 6), gold, sx * 6.0, 42, sz * 6.0);
    B.add(box(1.7, 5.6, 1.7), st(1, 2), sx * 3.4, 36, sz * 3.4);
  }
  B.add(box(11.6, 0.7, 11.6), dk, 0, 21.4, 0).add(box(11, 11, 11), st(4, 4, 0xb4b0c4), 0, 27.2, 0).add(box(12.4, 0.8, 12.4), dk, 0, 33, 0).add(box(8.6, 0.6, 8.6), dk, 0, 39, 0);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { B.add(box(0.5, 0.7, 0.6), dk, -4.8 + i * 1.2, 20.8, s * 5.2).add(box(0.6, 0.7, 0.5), dk, s * 5.2, 20.8, -4.8 + i * 1.2).add(box(0.5, 0.6, 0.6), dk, -4.8 + i * 1.2, 32.4, s * 5.75).add(box(0.6, 0.6, 0.5), dk, s * 5.75, 32.4, -4.8 + i * 1.2); }
  // belfry with a bell, then the steep roof with a glowing star on top
  const bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 2.6], [0.5, 2.55], [0.85, 2.1], [1.0, 1.3], [1.25, 0.5], [1.7, 0.05], [1.6, 0]].map((p) => new THREE.Vector2(...p)), 18), new THREE.MeshStandardMaterial({ color: 0xe0a83a, roughness: 0.3, metalness: 0.6, emissive: 0x6a4408, emissiveIntensity: 0.7, side: THREE.DoubleSide }));
  const bellG = new THREE.Group(); bellG.position.set(0, 38.6, 0); bell.position.y = -3.4; bellG.add(bell); root.add(bellG);
  B.add(box(6.2, 0.4, 6.2), LAMP(0xffa840, 1.4), 0, 33.5, 0);
  const cone = (r1, r2, h) => { const g = new THREE.CylinderGeometry(r1, r2, h, 4); g.rotateY(Math.PI / 4); return g; };
  B.add(cone(5.4, 7.2, 1.8), T.roofMat(P.roof, 10, 2), 0, 40.2, 0).add(cone(0.12, 5.4, 13.5), T.roofMat(P.roof, 10, 8), 0, 47.8, 0).add(cyl(0.16, 0.24, 2, 8), gold, 0, 55, 0);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.62 : 1.5; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } star.closePath();
  B.add(new THREE.ExtrudeGeometry(star, { depth: 0.4, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 }), LAMP(0xffd040, 2.6), 0, 57, -0.2);
  for (const [gx, gz, ry] of [[0, 3.95, 0], [0, -3.95, Math.PI], [3.95, 0, Math.PI / 2], [-3.95, 0, -Math.PI / 2]]) B.add(new THREE.ConeGeometry(1.1, 2.4, 4), T.roofMat(P.roof, 3, 2), gx * 0.98, 43.2, gz * 0.98, 0, ry + Math.PI / 4).add(new THREE.CircleGeometry(0.5, 14), pane, gx * 1.02 + Math.sin(ry) * 0.25, 42.4, gz * 1.02 + Math.cos(ry) * 0.25, 0, ry);
  // door, steps, lanterns, windows
  for (let i = 0; i < 3; i++) B.add(box(6.4 - i * 0.9, 0.22, 1.9 - i * 0.5), dk, 0, 0.11 + i * 0.22, 6.9 - i * 0.12);
  B.add(archFrame(2.8, 4.0, 0.45, 0.5), T.stoneMat(0xc8c4d4, 2, 2), 0, 0.5, 6.15);
  B.add(new THREE.ShapeGeometry(arch(2.8, 4.0), 12), T.mat(0x0a0810, { rough: 1 }), 0, 0.5, 6.22);
  const doorL = new THREE.Group(), doorR = new THREE.Group(); for (const [d, s] of [[doorL, 1], [doorR, -1]]) { d.position.set(-s * 1.4, 0.5, 6.3); const w = new THREE.Mesh(box(1.38, 3.1, 0.14), WOOD(0x6a3c20)); w.position.set(s * 0.7, 1.55, 0); w.castShadow = true; d.add(w); for (const y of [0.6, 2.4]) { const b = new THREE.Mesh(box(1.2, 0.16, 0.05), IRON()); b.position.set(s * 0.66, y, 0.1); d.add(b); } const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), gold); k.position.set(s * 1.22, 1.5, 0.14); d.add(k); root.add(d); }
  B.add(box(2.7, 1.0, 0.12), WOOD(0x5a3018), 0, 4.0, 6.26);
  for (const s of [-1, 1]) B.add(box(0.12, 0.12, 0.8), IRON(), s * 2.5, 3.9, 6.5).add(box(0.5, 0.75, 0.5), LAMP(0xffc050, 3.4), s * 2.5, 3.35, 6.8).add(new THREE.ConeGeometry(0.44, 0.35, 4), IRON(), s * 2.5, 3.9, 6.8, 0, Math.PI / 4);
  const wf = archFrame(0.9, 2.4, 0.22, 0.24), wp = new THREE.ShapeGeometry(arch(0.9, 2.4), 8);
  for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; for (const y of [6.2, 10.6, 15.0]) for (const sx of [-2, 0, 2]) { if (f === 0 && y > 14) continue; const px = Math.cos(a) * sx + Math.sin(a) * 4.82, pz = -Math.sin(a) * sx + Math.cos(a) * 4.82; B.add(wf, dk, px, y, pz, 0, a).add(wp, (sx + y * 7 + f) % 3 < 0.2 ? T.mat(0x2a3a5c, { rough: 0.25 }) : pane, px + Math.sin(a) * 0.04, y, pz + Math.cos(a) * 0.04, 0, a).add(box(0.08, 2.2, 0.08), dk, px + Math.sin(a) * 0.1, y + 1.1, pz + Math.cos(a) * 0.1, 0, a).add(box(1.5, 0.18, 0.4), dk, px + Math.sin(a) * 0.12, y - 0.12, pz + Math.cos(a) * 0.12, 0, a); } }
  // dials on four sides (the front one is animated)
  const tx = canvasTexture(clockFaceCanvas()); const dial = clockDial(4.5, { face: tx.image }); dial.group.position.set(0, 27.2, 5.62); root.add(dial.group);
  for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, px = Math.sin(a) * 5.55, pz = Math.cos(a) * 5.55; B.add(new THREE.TorusGeometry(4.75, 0.34, 8, 56), gold, px, 27.2, pz, 0, a).add(new THREE.TorusGeometry(5.15, 0.16, 6, 56), dk, px, 27.2, pz, 0, a); if (f) { const d = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), dial.material); d.position.set(px * 1.01, 27.2, pz * 1.01); d.rotation.y = a; root.add(d); } }
  // light-bulb sign
  let signM = null; if (sign) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#141a44'; g.fillRect(0, 0, 1024, 192); g.font = '900 118px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(sign).width, k = Math.min(1, 940 / w); g.translate(512, 100); g.scale(k, 1); g.fillStyle = '#ffd257'; g.fillText(sign, 0, 0);
    signM = new THREE.MeshBasicMaterial({ map: canvasTexture(c), toneMapped: false }); signM.color.setScalar(1.6); const s = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.62), signM); s.position.set(0, 18.4, 5.93); root.add(s);
    B.add(box(9.2, 2.1, 0.35), T.mat(0x1a2250, { rough: 0.6 }), 0, 18.4, 5.7); for (let i = 0; i < 26; i++) for (const y of [17.42, 19.38]) B.add(new THREE.IcosahedronGeometry(0.1, 0), LAMP(i % 2 ? 0xffd060 : 0xff7a5a, 3), -4.4 + i * 0.352, y, 5.95);
  }
  const meshes = B.build(root);
  return { root, dial, bell: bellG, doorL, doorR, sign: signM, meshes, dialCentre: new THREE.Vector3(0, 27.2, 5.62), setTime: dial.setTime, setGlow: dial.setGlow, openDoor(k) { doorL.rotation.y = -k * 1.9; doorR.rotation.y = k * 1.9; } };
}

// ---------- festival props (metres) ----------
export function marketStall(scene, { x = 0, z = 0, ry = 0, color = 0xe0453a, color2 = 0xfff2dc, seed = 1, goods = 'fruit' } = {}) {
  const r = rng(seed * 97 + 5), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const B = new Batch(), wood = WOOD(0x8a5630), dw = WOOD(0x5a3420);
  B.add(box(3.2, 0.95, 1.1), wood, 0, 0.5, 0).add(box(3.4, 0.1, 1.3), dw, 0, 1.02, 0); for (let i = 0; i < 6; i++) B.add(box(0.05, 0.9, 0.03), dw, -1.45 + i * 0.58, 0.5, 0.57);
  for (const sx of [-1, 1]) for (const sz of [0.55, -0.9]) B.add(box(0.12, 2.75, 0.12), dw, sx * 1.55, 1.37, sz); B.add(box(3.1, 1.7, 0.06), T.mat(new THREE.Color(color).multiplyScalar(0.6).getHex(), { rough: 0.95 }), 0, 1.7, -0.92);
  for (let i = 0; i < 8; i++) { const m = T.mat(i % 2 ? color2 : color, { rough: 0.9 }); B.add(box(0.45, 0.07, 2.2), m, -1.575 + i * 0.45, 2.78, -0.05, 0.26).add(cyl(0.225, 0.225, 0.08, 10), m, -1.575 + i * 0.45, 2.42, 1.04, Math.PI / 2 + 0.05); }
  const pal = goods === 'fruit' ? [0xe8402a, 0xffa62a, 0x7ac040, 0xffd83a] : goods === 'balloon' ? [0xff5a7a, 0x4ab8ff, 0xffd23e] : [0xffb0c8, 0xfff0c0, 0x9a6ae0, 0x6ad0c0];
  for (let i = 0; i < 4; i++) { const cx = -1.2 + i * 0.8; B.add(box(0.7, 0.14, 0.8), dw, cx, 1.13, 0.08, 0.2); for (let k = 0; k < 9; k++) B.add(goods === 'gift' ? box(0.2, 0.2, 0.2) : new THREE.IcosahedronGeometry(0.12, 1), T.mat(pal[(i + (goods === 'gift' ? k : 0)) % pal.length], { rough: 0.5 }), cx - 0.22 + (k % 3) * 0.22, 1.28 + (r() * 0.05) + (Math.floor(k / 3) === 0 ? 0.05 : 0), -0.16 + Math.floor(k / 3) * 0.24); }
  for (const sx of [-1.1, 0, 1.1]) B.add(new THREE.IcosahedronGeometry(0.17, 1), LAMP(sx ? 0xffb040 : 0xff6a4a, 3), sx, 2.18, 0.72).add(cyl(0.02, 0.02, 0.3, 4), IRON(), sx, 2.44, 0.72);
  B.build(g); return g;
}
export function bench(scene, { x = 0, z = 0, ry = 0 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const B = new Batch(), w = WOOD(0x9a5e32), i = IRON();
  for (let k = 0; k < 4; k++) B.add(rbox(2.4, 0.08, 0.17, 0.03), w, 0, 0.62, -0.27 + k * 0.2); for (let k = 0; k < 3; k++) B.add(rbox(2.4, 0.17, 0.07, 0.03), w, 0, 0.88 + k * 0.22, -0.42 - k * 0.05, -0.2);
  for (const s of [-1, 1]) B.add(box(0.1, 0.62, 0.1), i, s * 1.0, 0.3, 0.3).add(box(0.1, 1.45, 0.1), i, s * 1.0, 0.72, -0.42, -0.1).add(box(0.1, 0.08, 0.85), i, s * 1.0, 0.56, -0.06).add(box(0.08, 0.07, 0.75), i, s * 1.05, 0.95, 0.0);
  B.build(g); return g;
}
// Tall ornate street lamp with a small hook on the pole (hookY metres) to hang things from.
export function heroLamp(scene, { x = 0, z = 0, ry = 0, height = 3.6, hookY = 1.75, color = 0xffc264, light = 26 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const B = new Batch(), i = T.mat(0x2b2a38, { rough: 0.45 }), gold = GOLD();
  B.add(cyl(0.3, 0.38, 0.28, 8), i, 0, 0.14, 0).add(cyl(0.2, 0.28, 0.3, 8), i, 0, 0.42, 0).add(cyl(0.075, 0.12, height, 8), i, 0, height / 2, 0).add(cyl(0.15, 0.15, 0.09, 8), gold, 0, 0.62, 0).add(cyl(0.13, 0.13, 0.09, 8), gold, 0, height * 0.72, 0).add(cyl(0.2, 0.1, 0.2, 8), i, 0, height + 0.05, 0);
  B.add(new THREE.CylinderGeometry(0.33, 0.21, 0.62, 6), LAMP(color, 3.4), 0, height + 0.46, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + Math.PI / 6; B.add(box(0.035, 0.66, 0.035), i, Math.sin(a) * 0.275, height + 0.46, Math.cos(a) * 0.275, 0.19 * Math.cos(a), 0, -0.19 * Math.sin(a)); }
  B.add(new THREE.ConeGeometry(0.46, 0.34, 6), i, 0, height + 0.94, 0).add(new THREE.SphereGeometry(0.08, 8, 6), gold, 0, height + 1.15, 0);
  B.add(cyl(0.03, 0.03, 0.42, 6), i, 0, hookY + 0.02, 0.24, Math.PI / 2 - 0.12).add(new THREE.TorusGeometry(0.06, 0.02, 5, 10, Math.PI * 1.4), i, 0, hookY + 0.09, 0.45, 0, Math.PI / 2, 0); B.build(g);
  const l = light ? new THREE.PointLight(color, light * T.WORLD, 13 * T.WORLD, 1.6) : null; if (l) { l.position.set(0, height + 0.2, 0.55); g.add(l); }
  return { group: g, light: l, hook: new THREE.Vector3(0, hookY + 0.03, 0.46), top: new THREE.Vector3(0, height + 0.46, 0) };
}
export function festiveTree(scene, { x = 0, z = 0, scale = 1, seed = 3 } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); scene.add(g); const B = new Batch(), leaf = T.mat(0x1f6a40, { rough: 0.85, flat: true });
  B.add(cyl(0.35, 0.5, 1.6, 7), WOOD(0x5a3a24), 0, 0.8, 0).add(box(2.2, 0.8, 2.2), T.mat(0xc23a34, { rough: 0.8 }), 0, 0.4, 0).add(box(2.3, 0.16, 2.3), GOLD(), 0, 0.82, 0);
  const tiers = [[2.9, 2.8, 2.6], [2.4, 2.6, 4.2], [1.85, 2.4, 5.7], [1.3, 2.1, 7.1], [0.75, 1.7, 8.4]]; tiers.forEach(([rad, h, y], i) => B.add(new THREE.ConeGeometry(rad, h, 10), leaf, 0, y, 0, 0, i * 0.4));
  const cols = [0xff5a4a, 0xffd23e, 0x5ac8ff, 0xff8ad0, 0xffffff]; tiers.forEach(([rad, h, y], i) => { const n = 11 - i * 2; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i; B.add(new THREE.IcosahedronGeometry(0.14, 1), LAMP(cols[Math.floor(r() * 5)], 2.4), Math.cos(a) * rad * 0.93, y - h * 0.42, Math.sin(a) * rad * 0.93); } });
  B.add(new THREE.OctahedronGeometry(0.42, 0), LAMP(0xffd84a, 3.4), 0, 9.6, 0); B.build(g); return g;
}
// Light-bulb strings. lines: [[from, to, sag, bulbs], ...] in the parent's units.
export function stringLights(scene, lines, { size = 0.13, colors = [0xffc860, 0xff7a5a, 0xffe8a0, 0x7ad0ff, 0xffa0d0], intensity = 2.6 } = {}) {
  const pts = [], wire = []; for (const [a, b, sag, n] of lines) { let prev = null; for (let i = 0; i <= n; i++) { const k = i / n, p = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), k); p.y -= sag * 4 * k * (1 - k); if (prev) wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = p; if (i && i < n) pts.push(p); } }
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length), M = new THREE.Matrix4(), base = []; pts.forEach((p, i) => { m.setMatrixAt(i, M.makeTranslation(p.x, p.y - size * 1.4, p.z)); const c = new THREE.Color(colors[i % colors.length]).multiplyScalar(intensity); base.push(c); m.setColorAt(i, c); });
  m.frustumCulled = false; scene.add(m); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const line = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x15131f })); scene.add(line);
  const c = new THREE.Color(); return { bulbs: m, wires: line, positions: pts, update(t, k = 1) { for (let i = 0; i < pts.length; i++) m.setColorAt(i, c.copy(base[i]).multiplyScalar(k * (0.72 + 0.28 * Math.sin(t * 3.1 + i * 2.1)))); m.instanceColor.needsUpdate = true; } };
}

// Warm light pools painted on the ground under lamps and stalls (cheap stand-in for many real lights). spots: [[x, z, r, colour?], ...]
export function lightPools(scene, spots, { color = 0xffa850, intensity = 0.55, y = 0.1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2); const mt = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const m = new THREE.InstancedMesh(geo, mt, spots.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); spots.forEach(([x, z, r, col], i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, 1, r))); m.setColorAt(i, new THREE.Color(col ?? color).multiplyScalar(intensity)); });
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return { mesh: m, set k(v) { mt.color.setScalar(v); } };
}

// ---------- ready-made set: the clock square at night ----------
// Round cobbled square (radius 20 m) with the tower on the north side (-z), market stalls, string lights, a lamp-post corner on
// the east side with a bench, and a town all around. Positions returned in world units.
export function clockSquare(stage, scene, { seed = 1, festive = true, houses = 96, towerZ = -31, lampLight = true } = {}) {
  const W = T.WORLD, root = new THREE.Group(); root.scale.setScalar(W); scene.add(root);
  const sky = bakedSky(stage, scene, { mode: 'night', swirl: 0.5, swirlDir: [0.2, 0.9, -0.5], cloudCover: 0.5, moonDir: [-0.62, 0.55, -0.62] });
  T.mountains(root, { mode: 'night', seed: seed + 2, count: 16, radius: 300 }); T.toonGround(root, { mode: 'night', seed: seed + 1, seg: 56, size: 700, flatRadius: 130 });
  T.plaza(root, { radius: 20, mode: 'night', lamps: 0 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 80), T.cobbleMat(T.PALETTE.night.road, 1.5, 13)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 58); road.receiveShadow = true; root.add(road);
  const ring = new THREE.Mesh(new THREE.RingGeometry(20, 25.5, 72, 1), T.cobbleMat(T.PALETTE.night.road, 12, 12)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; ring.receiveShadow = true; root.add(ring);
  const tower = clockTower(root, { z: towerZ });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(15, 12), T.cobbleMat(T.PALETTE.night.plaza, 3, 2.4)); apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.045, -21); apron.receiveShadow = true; root.add(apron);
  const avoid = (x, z) => (Math.abs(x) < 11.5 && z < -18) || (Math.abs(x) < 8 && z > 18);
  const town = T.village(root, { inner: 28.5, outer: 74, count: houses, mode: 'night', lit: 0.86, avoid, spacing: 8.2, seed: seed + 5, faceTo: (x, z) => Math.atan2(-x, -z) });
  const lampsP = []; for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * Math.PI * 2; const x = Math.sin(a) * 21.6, z = Math.cos(a) * 21.6; if (!(Math.abs(x) < 7 && z < 0)) lampsP.push([x, z]); } T.lampPosts(root, { mode: 'night', positions: lampsP });
  const spots = lampsP.map(([x, z]) => [x, z, 5.5]); spots.push([-2.5, towerZ + 7.6, 5], [2.5, towerZ + 7.6, 5]);
  const r = rng(seed + 9), bush = [], tr = [], pines = []; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 25.8 + r() * 40, x = Math.sin(a) * d, z = Math.cos(a) * d; if (!avoid(x, z) && !town.spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 4.6)) (i % 3 ? bush : tr).push([x, z]); } for (let i = 0; i < 170; i++) { const a = r() * 6.283, d = 80 + r() * 90; pines.push([Math.sin(a) * d, Math.cos(a) * d]); }
  T.bushes(root, { positions: bush, mode: 'night', seed: seed + 3 }); T.toonTrees(root, { positions: tr, kind: 'round', mode: 'night', scale: [0.7, 1.0], seed: seed + 4 }); T.toonTrees(root, { positions: pines, kind: 'pine', mode: 'night', scale: [1.0, 1.8], seed: seed + 6 });
  let strings = null; const stalls = [];
  if (festive) {
    const cols = [0xe0453a, 0x2f8fd0, 0xf0a02e, 0x3fae6a, 0x9a5fd0, 0xe0457a, 0x20a5a0]; [-118, -84, -52, 56, 88, 122, 150].forEach((deg, i) => { const a = deg * Math.PI / 180, d = 18.2; spots.push([Math.sin(a) * 16.6, Math.cos(a) * 16.6, 4.6, 0xffa050]); stalls.push(marketStall(root, { x: Math.sin(a) * d, z: Math.cos(a) * d, ry: a + Math.PI, color: cols[i], seed: i + 1, goods: ['fruit', 'gift', 'fruit', 'gift', 'fruit', 'balloon', 'gift'][i] })); });
    festiveTree(root, { x: -12.5, z: -20.5, scale: 1.05 }); festiveTree(root, { x: 12.5, z: -20.5, scale: 1.05, seed: 7 });
    const L = [], pole = (deg, h = 5.2) => { const a = deg * Math.PI / 180; return [Math.sin(a) * 21.6, h, Math.cos(a) * 21.6]; }; const from = (sx, y) => [sx, y, towerZ + 5.6];
    [[-1, -90], [-1, -116], [-1, -64], [1, 90], [1, 116], [1, 64], [-1, -38], [1, 38]].forEach(([s, d]) => L.push([from(s * 4.8, 20.6), pole(d), 3.4, 24])); for (const [a, b] of [[-90, -64], [-64, -38], [38, 64], [64, 90], [-116, -90], [90, 116]]) L.push([pole(a, 4.6), pole(b, 4.6), 0.9, 10]);
    const PB = new Batch(); for (const d of [-116, -90, -64, -38, 38, 64, 90, 116]) { const p = pole(d); PB.add(cyl(0.07, 0.1, 5.3, 6), IRON(), p[0], 2.65, p[2]).add(new THREE.SphereGeometry(0.14, 8, 6), GOLD(), p[0], 5.35, p[2]); } PB.build(root); strings = stringLights(root, L);
  }
  const pools = lightPools(root, spots);
  return { root, scale: W, sky, pools, tower, town, stalls, strings, towerZ: towerZ * W, plazaRadius: 20 * W, dial: tower.dialCentre.clone().add(new THREE.Vector3(0, 0, towerZ)).multiplyScalar(W), door: new THREE.Vector3(0, 0.6, towerZ + 7).multiplyScalar(W),
    update(t, { drift = 0.004, bulbs = 1 } = {}) { T.tick(t); sky.update(t, { drift }); strings?.update(t, bulbs); } };
}
