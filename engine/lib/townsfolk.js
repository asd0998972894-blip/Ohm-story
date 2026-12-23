// Townsfolk: blocky background people for crowd scenes in the Toon World style. They never look like Ohm
// (simple dot eyes, slimmer bodies, bright winter clothes) and use the same joint names, so POSES / walk / idle work on them.
//   const p = createPerson({ seed: 7 });  scene.add(p.root);  p.setPose(...);  p.setExpression('cheer');
//   createPerson({ seed: 3, kid: true, hat: 'party', hair: 'pigtails', top: 'dress' })
// p.drain.value = world height below which the person has turned grey (used when their time is stolen; -99 = normal colours).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './stage.js';

const SKINS = [0xf3c9a4, 0xe2ab80, 0xc98c60, 0xffdcc0, 0xa56a44, 0xeebb92];
const HAIRS = [0x2b1a14, 0x5a3420, 0x8a5428, 0xc88a3a, 0x1c1c24, 0xa83c22, 0xd8d4d0];
const TOPS = [0xe0453a, 0x2f8fd0, 0xf0b02e, 0x3fae6a, 0x9a5fd0, 0xf27fa6, 0x20a5a0, 0xf07a30, 0xf2efe6, 0x4a5ad0];
const BOTTOMS = [0x3a4668, 0x5a4636, 0x30303c, 0x6a4a6a, 0x2f5a58, 0x7a6a52];
const ACCENTS = [0xfff0d0, 0xff5a4a, 0xffd23e, 0x5ad0c0, 0xff9ac0, 0xffffff, 0x7ab8ff];
const SHOES = [0x4a2e20, 0x2a2a34, 0x8a3a30, 0xe8e4da];
export const PERSON_EXPRESSIONS = ['smile', 'cheer', 'wow', 'neutral', 'sad', 'laugh', 'puzzled', 'sleepy'];

// ---- faces: one atlas, transparent so the skin colour shows through ----
let faceTex = null;
function atlas() {
  if (faceTex) return faceTex;
  const C = 256, c = document.createElement('canvas'); c.width = C * 4; c.height = C * 4;
  const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let lash = 0; lash < 2; lash++) PERSON_EXPRESSIONS.forEach((e, i) => {
    g.save(); g.translate((i % 4) * C, (Math.floor(i / 4) + lash * 2) * C);
    const ink = '#2a1a18', dx = 58, ey = 128;
    for (const s of [-1, 1]) {
      const x = C / 2 + s * dx;
      g.fillStyle = 'rgba(255,110,90,0.30)'; g.beginPath(); g.ellipse(x + s * 18, ey + 44, 24, 14, 0, 0, 7); g.fill();     // cheeks
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 11;
      if (e === 'cheer' || e === 'laugh') { g.beginPath(); g.arc(x, ey + 12, 21, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }       // happy closed eyes
      else if (e === 'sleepy') { g.beginPath(); g.arc(x, ey - 10, 21, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      else {
        const big = e === 'wow' ? 1.22 : 1;
        if (e === 'wow') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 27, 34, 0, 0, 7); g.fill(); g.fillStyle = ink; }
        g.beginPath(); g.ellipse(x + (e === 'puzzled' ? 5 : 0), ey, 16 * big * (e === 'wow' ? 0.72 : 1), 23 * big * (e === 'wow' ? 0.72 : 1), 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, ey - 9, 6, 0, 7); g.fill();
      }
      if (lash) { g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * 17, ey - 16); g.lineTo(x + s * 30, ey - 25); g.moveTo(x + s * 19, ey - 7); g.lineTo(x + s * 33, ey - 11); g.stroke(); }
      const by = ey - (e === 'wow' ? 60 : 47), tilt = { sad: -10, puzzled: s > 0 ? -12 : 7, wow: -4, cheer: -3 }[e] ?? 0;
      g.lineWidth = 9; g.strokeStyle = 'rgba(50,28,22,0.85)'; g.beginPath(); g.moveTo(x - s * 18, by + tilt); g.lineTo(x + s * 19, by - tilt * 0.6); g.stroke();
    }
    g.strokeStyle = '#6a2a24'; g.fillStyle = '#7a2622'; g.lineWidth = 9; const my = 184; g.beginPath();
    if (e === 'smile') { g.arc(C / 2, my - 14, 26, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); }
    else if (e === 'cheer' || e === 'laugh') {                                                               // big open smile
      const r = e === 'cheer' ? 36 : 30; g.arc(C / 2, my - 12, r, 0, Math.PI); g.closePath(); g.fill(); g.save(); g.clip();
      g.fillStyle = '#ff8a80'; g.beginPath(); g.ellipse(C / 2, my + r - 14, r * 0.62, r * 0.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(C / 2 - r, my - 13, r * 2, 10); g.restore();
    } else if (e === 'wow') { g.ellipse(C / 2, my + 4, 17, 23, 0, 0, 7); g.fill(); }
    else if (e === 'sad') { g.arc(C / 2, my + 20, 22, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
    else if (e === 'puzzled') { g.moveTo(C / 2 - 20, my + 4); g.quadraticCurveTo(C / 2 - 6, my - 10, C / 2 + 4, my + 3); g.quadraticCurveTo(C / 2 + 12, my + 12, C / 2 + 22, my); g.stroke(); }
    else { g.moveTo(C / 2 - 15, my); g.lineTo(C / 2 + 15, my); g.stroke(); }
    g.restore();
  });
  faceTex = new THREE.CanvasTexture(c); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 4;
  return faceTex;
}
const faceGeo = {};
function faceGeometry(expr, lash, size) {
  const i = Math.max(0, PERSON_EXPRESSIONS.indexOf(expr)), k = `${i}|${lash}|${size}`;
  if (faceGeo[k]) return faceGeo[k];
  const g = new THREE.PlaneGeometry(size, size), uv = g.attributes.uv, cx = i % 4, cy = Math.floor(i / 4) + (lash ? 2 : 0);
  for (let v = 0; v < 4; v++) uv.setXY(v, (cx + uv.getX(v)) / 4, 1 - (cy + 1 - uv.getY(v)) / 4);
  return (faceGeo[k] = g);
}

// ---- merged, vertex-coloured geometry (one mesh per joint) ----
const _c = new THREE.Color();
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.clearGroups();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const rb = (w, h, d, r = 0.1, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

function personMaterial(drain) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.drain = drain;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDrain = drain;
    sh.vertexShader = 'varying float vPY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = 'uniform float uDrain; varying float vPY;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float k = 1.0 - smoothstep(uDrain - 0.25, uDrain + 0.25, vPY);
      float l = dot(outgoingLight, vec3(0.3, 0.6, 0.1)); outgoingLight = mix(outgoingLight, vec3(l) * vec3(0.40, 0.38, 0.40), k); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'townsfolk';
  return m;
}

export function createPerson(opts = {}) {
  const r = rng((opts.seed ?? 1) * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const kid = !!opts.kid, seg = opts.detail ? 2 : 1, B = (w, h, d, rad = 0.1) => rb(w, h, d, rad, seg);
  const female = opts.female ?? r() < 0.5;
  const skin = opts.skin ?? pick(SKINS), hairC = opts.hairColor ?? pick(HAIRS), topC = opts.topColor ?? pick(TOPS), botC = opts.bottomColor ?? pick(BOTTOMS);
  let acc = opts.accent ?? pick(ACCENTS); if (acc === topC) acc = 0xffffff;
  const shoe = opts.shoes ?? pick(SHOES);
  const top = opts.top ?? pick(kid ? ['sweater', 'puffer', 'dress'] : female ? ['coat', 'dress', 'puffer', 'sweater'] : ['coat', 'puffer', 'sweater', 'coat']);
  const hair = opts.hair ?? pick(female ? ['long', 'bun', 'ponytail', 'bob', ...(kid ? ['pigtails'] : [])] : ['short', 'short', 'curly', 'side']);
  const hat = opts.hat ?? (r() < 0.55 ? pick(['beanie', 'party', 'beanie', 'cap', 'party']) : null);
  const scarf = opts.scarf ?? r() < 0.5, wide = opts.wide ?? (0.94 + r() * 0.16);

  const drain = { value: -99 }, M = personMaterial(drain);
  const root = new THREE.Group(); root.name = 'person';
  const scale = (opts.scale ?? 1) * (kid ? 0.64 : 0.93 + r() * 0.12); const body = new THREE.Group(); body.scale.setScalar(scale); root.add(body);
  const J = {}, joint = (n, parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[n] = g; return g; };
  const meshes = [], put = (j, list) => { const m = new THREE.Mesh(mergeGeometries(list, false), M); m.castShadow = m.receiveShadow = true; J[j].add(m); meshes.push(m); return m; };
  const HIP = 2.3, TH = 1.92, TW = 1.72 * wide, TD = 0.98;
  joint('hips', body, 0, HIP, 0); joint('torso', J.hips, 0, 0, 0); joint('neck', J.torso, 0, TH, 0); joint('head', J.neck, 0, 0.1, 0);

  // ---- torso ----
  const T = [], dark = shade(topC, 0.72);
  if (top === 'puffer') { for (let i = 0; i < 3; i++) T.push(part(B(TW * (1.06 - (i === 2 ? 0.07 : 0)), 0.72, TD * 1.14, 0.24), i % 2 ? dark : topC, 0, 0.34 + i * 0.6, 0)); T.push(part(B(0.08, 1.7, 0.08, 0.02), acc, 0, 0.95, TD * 0.59)); }
  else {
    T.push(part(B(TW, TH, TD, 0.16), topC, 0, TH / 2, 0));
    if (top === 'sweater') { T.push(part(B(TW * 1.02, 0.24, TD * 1.03, 0.05), acc, 0, 1.12, 0)); T.push(part(B(TW * 1.02, 0.1, TD * 1.03, 0.03), acc, 0, 0.82, 0)); T.push(part(B(TW * 1.04, 0.2, TD * 1.05, 0.06), dark, 0, 0.1, 0)); }
    if (top === 'coat') {
      T.push(part(B(TW * 1.08, 0.95, TD * 1.12, 0.12), topC, 0, -0.28, 0)); T.push(part(B(TW * 1.1, 0.16, TD * 1.14, 0.04), dark, 0, 0.32, 0));
      T.push(part(B(0.1, 2.3, 0.05, 0.02), dark, 0, 0.62, TD * 0.55)); for (let i = 0; i < 3; i++) T.push(part(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 7), acc, 0.17, 0.62 + i * 0.45, TD * 0.52, Math.PI / 2));
      for (const s of [-1, 1]) T.push(part(B(0.36, 0.5, 0.1, 0.03), dark, s * 0.3, 1.62, TD * 0.5, 0, 0, s * 0.5));
    }
    if (top === 'dress') { T.push(part(new THREE.CylinderGeometry(TW * 0.52, TW * 0.84, 1.35, 9), topC, 0, -0.42, 0, 0, 0, 0, 1, 1, 0.86)); T.push(part(new THREE.CylinderGeometry(TW * 0.83, TW * 0.88, 0.16, 9), acc, 0, -1.04, 0, 0, 0, 0, 1, 1, 0.86)); T.push(part(B(TW * 1.03, 0.2, TD * 1.05, 0.05), acc, 0, 0.16, 0)); }
  }
  T.push(part(B(0.6, 0.34, 0.56, 0.1), skin, 0, TH + 0.06, 0));
  if (scarf) { T.push(part(B(1.12, 0.36, 1.02, 0.14), acc, 0, TH + 0.02, 0.02)); T.push(part(B(0.34, 0.95, 0.14, 0.05), acc, 0.34, TH - 0.5, TD * 0.58)); T.push(part(B(0.35, 0.12, 0.15, 0.03), shade(acc, 0.7), 0.34, TH - 0.86, TD * 0.585)); }
  if (opts.backpack) T.push(part(B(1.1, 1.25, 0.5, 0.16), acc, 0, 1.05, -TD * 0.72), part(B(0.8, 0.5, 0.2, 0.08), shade(acc, 0.75), 0, 0.8, -TD * 1.02));
  put('torso', T);

  // ---- head ----
  const HS = kid ? 1.42 : 1.24, H = [part(B(HS, HS * 0.96, HS * 0.98, 0.16), skin, 0, HS / 2, 0)], hw = HS / 2, hs = shade(hairC, 1.25);
  const cap = () => H.push(part(B(HS * 1.09, HS * 0.34, HS * 1.09, 0.16), hairC, 0, HS * 0.93, -0.01), part(B(HS * 1.09, HS * 0.75, HS * 0.26, 0.1), hairC, 0, HS * 0.62, -hw * 0.95));
  if (hair === 'bald') { for (const s of [-1, 1]) H.push(part(B(0.16, 0.42, HS * 0.6, 0.06), hairC, s * hw * 1.03, HS * 0.55, -0.12)); H.push(part(B(0.62, 0.17, 0.14, 0.06), hairC, 0, HS * 0.34, hw * 1.02)); }
  else {
    cap();
    for (const s of [-1, 1]) H.push(part(B(0.16, HS * 0.42, HS * 0.72, 0.06), hairC, s * hw * 1.03, HS * 0.74, -0.1));
    if (hair === 'short' || hair === 'side') { const n = 4; for (let i = 0; i < n; i++) H.push(part(B(HS * 0.27, HS * 0.2 + (i % 2) * 0.06, 0.16, 0.06), i % 2 ? hs : hairC, (i - 1.5) * HS * 0.26, HS * 0.85, hw * 1.02, 0, 0, hair === 'side' ? 0.35 : (i - 1.5) * 0.14)); }
    if (hair === 'curly') for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; H.push(part(new THREE.IcosahedronGeometry(HS * 0.23, 0), i % 3 ? hairC : hs, Math.cos(a) * hw * 0.86, HS * 1.04, Math.sin(a) * hw * 0.86, i, i * 2, i)); }
    if (hair === 'long' || hair === 'bob' || hair === 'ponytail' || hair === 'bun' || hair === 'pigtails') H.push(part(B(HS * 0.56, HS * 0.2, 0.14, 0.06), hs, -HS * 0.2, HS * 0.87, hw * 1.02, 0, 0, 0.28), part(B(HS * 0.5, HS * 0.18, 0.14, 0.06), hairC, HS * 0.26, HS * 0.88, hw * 1.02, 0, 0, -0.3));
    if (hair === 'long') { H.push(part(B(HS * 1.08, HS * 1.25, HS * 0.3, 0.12), hairC, 0, HS * 0.16, -hw * 0.98)); for (const s of [-1, 1]) H.push(part(B(0.2, HS * 0.95, 0.42, 0.08), hs, s * hw * 1.05, HS * 0.38, 0.05)); }
    if (hair === 'bob') for (const s of [-1, 1]) H.push(part(B(0.24, HS * 0.72, HS * 0.86, 0.1), hairC, s * hw * 1.06, HS * 0.46, -0.08));
    if (hair === 'bun') H.push(part(new THREE.IcosahedronGeometry(HS * 0.27, 1), hs, 0, HS * 1.12, -hw * 0.6));
    if (hair === 'ponytail') H.push(part(B(0.42, HS * 1.0, 0.36, 0.14), hs, 0, HS * 0.42, -hw * 1.42, 0.25), part(B(0.36, 0.16, 0.36, 0.05), acc, 0, HS * 0.9, -hw * 1.28));
    if (hair === 'pigtails') for (const s of [-1, 1]) H.push(part(B(0.32, HS * 0.62, 0.32, 0.13), hs, s * hw * 1.32, HS * 0.42, -0.1, 0, 0, s * 0.3), part(B(0.22, 0.16, 0.3, 0.05), acc, s * hw * 1.14, HS * 0.74, -0.1));
  }
  const hatParts = [];
  if (hat === 'beanie') hatParts.push(part(B(HS * 1.16, HS * 0.42, HS * 1.16, 0.2), topC, 0, HS * 1.03, -0.02), part(B(HS * 1.2, 0.24, HS * 1.2, 0.08), acc, 0, HS * 0.86, -0.02), part(new THREE.IcosahedronGeometry(0.2, 1), acc, 0, HS * 1.32, 0));
  if (hat === 'party') hatParts.push(part(new THREE.ConeGeometry(0.44, 0.95, 9), topC === 0xffd23e ? 0xe0453a : 0xffd23e, 0, HS * 1.1 + 0.46, 0), part(new THREE.CylinderGeometry(0.455, 0.46, 0.1, 9), acc, 0, HS * 1.1 + 0.02, 0), part(new THREE.CylinderGeometry(0.26, 0.31, 0.11, 9), 0xe0453a, 0, HS * 1.1 + 0.42, 0), part(new THREE.IcosahedronGeometry(0.15, 0), 0xffffff, 0, HS * 1.1 + 0.96, 0));
  if (hat === 'cap') hatParts.push(part(B(HS * 1.14, HS * 0.34, HS * 1.14, 0.16), acc, 0, HS * 1.0, -0.02), part(B(HS * 0.86, 0.09, 0.55, 0.04), acc, 0, HS * 0.89, hw * 1.3));
  if (hat === 'top') hatParts.push(part(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 12), 0x26222e, 0, HS * 1.06, 0), part(new THREE.CylinderGeometry(0.56, 0.52, 0.85, 12), 0x26222e, 0, HS * 1.06 + 0.45, 0), part(new THREE.CylinderGeometry(0.54, 0.54, 0.18, 12), 0xe0453a, 0, HS * 1.06 + 0.14, 0));
  put('head', H);
  let hatMesh = null; if (hatParts.length) hatMesh = put('head', hatParts);
  const FS = HS * 0.94, face = new THREE.Mesh(faceGeometry('smile', female, FS), new THREE.MeshLambertMaterial({ map: atlas(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  face.position.set(0, HS * 0.47, HS * 0.49 + 0.012); J.head.add(face);
  face.material.onBeforeCompile = (sh) => { sh.uniforms.uDrain = drain; sh.fragmentShader = 'uniform float uDrain;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if (uDrain > 4.5) outgoingLight = vec3(dot(outgoingLight, vec3(0.33)));\n #include <opaque_fragment>'); };
  face.material.customProgramCacheKey = () => 'townsface';

  // ---- limbs ----
  const sleeve = top === 'dress' ? acc : topC, glove = opts.gloves ?? r() < 0.4;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    joint('shoulder' + n, J.torso, s * (TW / 2 + 0.27), TH - 0.2, 0); joint('elbow' + n, J['shoulder' + n], 0, -0.84, 0);
    const fat = top === 'puffer' ? 1.16 : 1;
    put('shoulder' + n, [part(B(0.6 * fat, 0.98, 0.66 * fat, 0.15), sleeve, 0, -0.36, 0)]);
    put('elbow' + n, [part(B(0.56 * fat, 0.68, 0.62 * fat, 0.13), sleeve, 0, -0.26, 0), part(B(0.62 * fat, 0.16, 0.67 * fat, 0.05), shade(sleeve, 0.72), 0, -0.56, 0), part(B(0.48, 0.44, 0.52, 0.12), glove ? acc : skin, 0, -0.8, 0)]);
    joint('hip' + n, J.hips, s * 0.42, 0, 0); joint('knee' + n, J['hip' + n], 0, -1.05, 0); joint('foot' + n, J['knee' + n], 0, -0.98, 0);
    put('hip' + n, [part(B(0.76, 1.18, 0.82, 0.1), top === 'dress' ? shade(botC, 0.9) : botC, 0, -0.5, 0)]);
    put('knee' + n, [part(B(0.72, 0.9, 0.78, 0.1), top === 'dress' ? shade(botC, 0.9) : botC, 0, -0.38, 0), part(B(0.8, 0.42, 0.86, 0.1), shoe, 0, -0.76, 0)]);
    put('foot' + n, [part(B(0.8, 0.32, 1.16, 0.1), shoe, 0, -0.1, 0.12), part(B(0.84, 0.1, 1.22, 0.03), shade(shoe, 0.6), 0, -0.24, 0.12)]);
  }

  let cur = 'smile';
  function setExpression(e = 'smile') { if (e !== cur) { cur = e; face.geometry = faceGeometry(e, female, FS); } }
  function setPose(pose = {}) {
    for (const k in J) { const v = pose[k]; if (v) J[k].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); else J[k].rotation.set(0, 0, 0); }
    J.hips.position.y = HIP + (pose.hipsY || 0);
  }
  setPose({});
  return { root, body, joints: { root, ...J }, setPose, setExpression, drain, material: M, face, hat: hatMesh, meshes, kid, scale, height: (HIP + TH + 0.1 + HS) * scale, headSize: HS * scale };
}

// Soft dark spots under feet so people sit on the ground (cheap contact shadow). spots: [{x, z, r}] or call .set(i, x, z, r, k).
export function contactShadows(scene, count, { y = 0.09, color = 0x05060f, opacity = 0.55 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false }), count);
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) m.setMatrixAt(i, hide);
  return { mesh: m, set(i, x, z, r = 2.4, lift = 0, yy = y) { const s = r * (1 + lift * 0.25); m.setMatrixAt(i, lift > 6 ? hide : M4.compose(new THREE.Vector3(x, yy, z), q, new THREE.Vector3(s, 1, s))); m.instanceMatrix.needsUpdate = true; } };
}
