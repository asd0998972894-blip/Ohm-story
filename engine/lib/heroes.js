// HEROES: the ten knights as real people. Each one has a human face (same painted face as Ohm, so every expression works), his own hair and everyday clothes,
// and changes into the suit of lib/awakened.js: a line of light climbs from the feet to the head. The face stays the same in both forms.
//   const h = createHero('red');  scene.add(h.root);
//   every frame: h.setPose(pose); h.setExpression('determined', blink); h.update(t, { form, wind })     form: 0 = person, 1 = changed, between = changing
// Names are colours only: the user has not named them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPerson, hairGeometry } from './townsfolk.js'; import { createFace, headGeometry, scalp, hairOut } from './bodykit.js'; import { lock, merge, material, rbox, put, paint } from './sculpt.js'; import { rng } from './stage.js';
import { KNIGHTS, KNIGHT_IDS, KNIGHT_POSE, createSuit } from './awakened.js';
export { KNIGHTS as HERO_COLORS, KNIGHT_IDS as HERO_IDS, KNIGHT_POSE as HERO_POSE };
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, HS = 1.24, K = HS / 1.5;

// ---------- hair ----------
const lift = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();
// tufts that stand up from the crown over short hair. up / back: where they point, len: how long, rows: [height on the head, how many]
function tufts(color, { up = 0.9, back = 0.5, len = 0.6, w = 0.24, seed = 1, rows = [[0.12, 3], [0.50, 7], [0.88, 10]], side = 0 } = {}) {
  const r = rng(seed * 53 + 9), L = []; rows.forEach(([f, n], j) => { for (let i = 0; i < n; i++) { const a = (i + 0.5 * (j % 2) + 0.3 * (r() - 0.5)) / n * PI * 2, p = scalp(a, f, -0.02), o = hairOut(p), d = V(o.x * 0.75 + side, up + o.y * 0.3, o.z * 0.55 - back).normalize(), l = len * (0.8 + 0.45 * r()) * (1 - 0.12 * j), q = p.clone().addScaledVector(o, 0.10).addScaledVector(d, l * 0.45); L.push(lock([p, q, p.clone().addScaledVector(o, 0.06).addScaledVector(d, l).add(V(0, 0, -back * 0.12))], { out: () => o, w: w * (0.9 + 0.3 * r()), h: 0.17, color, hi: lift(color, 0.22), n: 9, m: 8, grooves: 3, root: 0.75, tip: 1.5, seed: i + j * 7 + seed })); } }); return L;
}

// ---------- the ten people ----------
const lash = (g, line) => { g.strokeStyle = line; g.lineCap = 'round'; for (const s of [-1, 1]) for (const [x, y, dx, dy] of [[0.090, -0.050, 0.030, -0.030], [0.098, -0.022, 0.032, -0.014]]) { g.lineWidth = 0.013; g.beginPath(); g.moveTo(0.5 + s * (0.205 + x), 0.556 + y); g.lineTo(0.5 + s * (0.205 + x + dx), 0.556 + y + dy); g.stroke(); } };
const blush = (g, a = 0.20) => { for (const s of [-1, 1]) { const q = g.createRadialGradient(0.5 + s * 0.27, 0.70, 0.01, 0.5 + s * 0.27, 0.70, 0.09); q.addColorStop(0, `rgba(255,96,90,${a})`); q.addColorStop(1, 'rgba(255,96,90,0)'); g.fillStyle = q; g.fillRect(0.5 + s * 0.27 - 0.1, 0.60, 0.2, 0.2); } };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const PEOPLE = {
  // hot-blooded: red hair swept back, a scar on his cheek, a plaster on his nose
  red: { skin: 0xf0bd94, hair: 'short', hairColor: 0x9c2a1a, extra: (c) => tufts(c, { up: 0.75, back: 0.75, len: 0.62, seed: 3 }), wear: { top: 'puffer', topColor: 0xd23428, accent: 0xffffff, bottomColor: 0x2a2c38, shoes: 0xe8e4da }, face: { iris: '#b8431e', browW: 1.10, soft: 0.25, mouths: { neutral: 'smirk' }, mark: (g) => { line(g, '#c0644a', 0.014, [0.745, 0.665], [0.835, 0.745]); line(g, '#f7e6cf', 0.040, [0.455, 0.672], [0.545, 0.672]); } } },
  // the leader: calm, dark blue hair, long blue coat and a white scarf
  blue: { skin: 0xf3c9a4, hair: 'short', hairColor: 0x22386e, extra: (c) => tufts(c, { up: 1.0, back: 0.25, len: 0.58, seed: 8, w: 0.22 }), wear: { top: 'coat', topColor: 0x2559bd, accent: 0xf2f4fa, bottomColor: 0x262d45, shoes: 0x2a2a34, scarf: true }, face: { iris: '#2f78c8', irisDark: '#0c2347', soft: 0.25, mouths: { neutral: 'calm' } } },
  // the clever one: blond, side parting, glasses, a cream coat
  gold: { skin: 0xeebb92, hair: 'side', hairColor: 0xd99a2c, glasses: 0xc8902a, wear: { top: 'coat', topColor: 0xefe2c4, accent: 0xd89a28, bottomColor: 0x5b4632, shoes: 0x4a2e20 }, face: { iris: '#b07a1e', soft: 0.45, browW: 0.8, brow: '#8a5a1a', mouths: { neutral: 'calm' } } },
  // silver hair down to her back, a white coat
  white: { female: true, skin: 0xffdcc4, hair: 'long', hairColor: 0xdfe2ee, wear: { top: 'coat', topColor: 0xf1f3fa, accent: 0x8fa6d8, bottomColor: 0x56607e, shoes: 0xe8e4da }, face: { iris: '#6f8fd0', irisDark: '#26365e', brow: '#9a9db0', soft: 0.45, ew: 1.08, eh: 1.10, browW: 0.65, mouths: { neutral: 'calm' } } },
  // the big one: dark skin, bald, short beard, purple sweater
  violet: { skin: 0x8d5a3b, wide: 1.16, hair: null, hairColor: 0x20151c, wear: { top: 'sweater', topColor: 0x5b2fa8, accent: 0xd9c4ff, bottomColor: 0x2b2738, shoes: 0x2a2a34 }, face: { iris: '#6a3fb0', brow: '#1c1210', line: '#180c08', mouth: '#4a1c16', browW: 1.35, soft: 0.35, mouths: { neutral: 'calm' }, mark: (g) => { g.fillStyle = 'rgba(30,18,16,0.90)'; g.beginPath(); g.moveTo(0.375, 0.725); g.quadraticCurveTo(0.5, 0.695, 0.625, 0.725); g.quadraticCurveTo(0.655, 0.83, 0.595, 0.925); g.quadraticCurveTo(0.5, 0.975, 0.405, 0.925); g.quadraticCurveTo(0.345, 0.83, 0.375, 0.725); g.closePath(); g.ellipse(0.5, 0.788, 0.098, 0.040, 0, 0, PI * 2, true); g.fill('evenodd'); } } },
  // the playful one: curly hair, headphones round his neck
  cyan: { skin: 0xc98c60, hair: 'curly', hairColor: 0x1d5f70, phones: 0x22d0e8, wear: { top: 'sweater', topColor: 0x18a8c2, accent: 0xf2fbff, bottomColor: 0x3a4668, shoes: 0xe8e4da }, face: { iris: '#1b9ab0', irisDark: '#083640', soft: 0.40, ew: 1.06, eh: 1.05, brow: '#143a44' } },
  // short purple hair, a violet dress
  purple: { female: true, skin: 0xf3c9a4, hair: 'bob', hairColor: 0x7434ac, wear: { top: 'dress', topColor: 0x8c3cc4, accent: 0xf3dcff, bottomColor: 0x3a2a50, shoes: 0x2a2a34 }, face: { iris: '#9a48d0', irisDark: '#33104e', brow: '#4c1f70', soft: 0.30, ew: 1.08, eh: 1.08, browW: 0.65 } },
  // the quiet one: pale, black hair, half-closed eyes, dark coat
  shade: { skin: 0xf4d8c6, hair: 'side', hairColor: 0x1b1826, wear: { top: 'coat', topColor: 0x3c3672, accent: 0x9c8cff, bottomColor: 0x1f1d2c, shoes: 0x2a2a34, scarf: true }, face: { iris: '#5a48c8', irisDark: '#17103c', brow: '#1b1826', browW: 0.85, soft: 0.30, faces: { neutral: { lid: 0.30, slant: 0, tilt: -0.04 }, serious: { lid: 0.30, slant: 0.15, tilt: 0.12 }, determined: { lid: 0.30, slant: 0.35, tilt: 0.30 } } } },
  // the wild one: messy green hair, freckles, a backpack
  green: { skin: 0xd79a6c, hair: 'short', hairColor: 0x2f7a34, extra: (c) => tufts(c, { up: 0.55, back: 0.05, len: 0.55, seed: 21, w: 0.25, rows: [[0.12, 3], [0.50, 7], [0.95, 11]] }), wear: { top: 'sweater', topColor: 0x3aa648, accent: 0xf0b02e, bottomColor: 0x6a5238, shoes: 0x4a2e20, backpack: true }, face: { iris: '#3f9a3a', irisDark: '#12340f', brow: '#1f4a20', browW: 1.05, mark: (g) => { g.fillStyle = 'rgba(140,72,38,0.65)'; for (const s of [-1, 1]) for (const [x, y] of [[0.17, 0.695], [0.21, 0.715], [0.25, 0.692], [0.13, 0.715]]) { g.beginPath(); g.arc(0.5 + s * x, y, 0.0085, 0, 7); g.fill(); } } } },
  // the cheerful one: pink pigtails, a pink puffer jacket
  pink: { female: true, skin: 0xffd8bc, hair: 'pigtails', hairColor: 0xf0689e, wear: { top: 'puffer', topColor: 0xf78dba, accent: 0xffffff, bottomColor: 0x4a4a68, shoes: 0xe8e4da }, face: { iris: '#e0427e', irisDark: '#5a1030', brow: '#b03a6a', soft: 0.50, ew: 1.12, eh: 1.12, browW: 0.65 } },
};

// ---------- the change: everything of the person above the line stays, everything of the suit below it appears ----------
function wipe(root, line, color, person) {
  const seen = new Set(), late = []; root.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial)) { if (!m.isShaderMaterial) late.push(o); continue; }
    const old = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.uLine = line; s.uniforms.uLC = { value: new THREE.Color(color) }; s.vertexShader = 'varying float vWy;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWy = (modelMatrix * vec4(transformed, 1.0)).y;');
      s.fragmentShader = 'uniform float uLine; uniform vec3 uLC; varying float vWy;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n if (${person ? 'vWy < uLine' : 'vWy > uLine'}) discard;`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb += (uLC + 0.25) * 2.2 * exp(-abs(vWy - uLine) * 7.0);'); };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|wipe' + person; m.needsUpdate = true; } }); return late;
}
function hairMaterial(color) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), u = { uHC: { value: new THREE.Color(color) }, uHK: { value: 0 } }; m.userData.u = u; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying float vHy;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHy = position.y;'); s.fragmentShader = 'uniform vec3 uHC; uniform float uHK; varying float vHy;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += uHC * uHK * (0.9 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) + 0.55 * smoothstep(1.15, 1.95, vHy));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'herohair'; return m; }

export function createHero(id = 'red') {
  const D = PEOPLE[id], c = KNIGHTS[id], root = new THREE.Group(); root.name = 'hero-' + id;
  const P = createPerson({ seed: 40 + KNIGHT_IDS.indexOf(id), detail: true, female: !!D.female, skin: D.skin, hair: 'none', hat: 'none', gloves: false, scarf: false, wide: D.wide ?? (D.female ? 0.96 : 1.06), ...D.wear }); P.body.scale.setScalar(1); P.joints.head.children.forEach((o) => { o.visible = false; });
  const S = createSuit(id, { skin: D.skin }); root.add(P.root, S.root);

  // ---- the head: one for both forms ----
  const H = new THREE.Group(), hairHex = '#' + new THREE.Color(D.hairColor).multiplyScalar(0.55).getHexString(), { mark, ...style } = D.face, tint = material('skin').clone(); tint.color.set(D.skin);
  const face = createFace({ skin: D.skin, brow: hairHex, line: '#22120e', ...style, mark: (g) => { if (D.female) { blush(g, 0.26); lash(g, style.line ?? '#22120e'); } mark?.(g); } });
  const head = new THREE.Mesh(headGeometry({ size: HS, r: 0.26, skin: 0xffffff, hairShadow: 0.84, seg: 4 }), [tint, tint, tint, tint, face.material, tint]); head.position.y = HS / 2; head.scale.set(1, 0.96, 0.98); head.castShadow = head.receiveShadow = true; H.add(head);
  const hm = hairMaterial(c), hair = new THREE.Group(), hs = (g) => { const o = new THREE.Mesh(g, hm); o.castShadow = o.receiveShadow = true; hair.add(o); }; H.add(hair); if (D.hair) hs(hairGeometry(D.hair, D.hairColor, { seed: 5 })); if (D.extra) { const g = merge(D.extra(D.hairColor)).clone(); g.scale(K, K, K); hs(g); }
  const gear = (parent, list, rough = 0.4) => { const o = new THREE.Mesh(merge(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough })); o.castShadow = true; parent.add(o); return o; };
  if (D.glasses) { const L = [], y = HS * 0.445, z = HS * 0.5 + 0.055; for (const s of [-1, 1]) L.push(put(paint(new THREE.TorusGeometry(0.185, 0.020, 8, 28), D.glasses), s * 0.255, y, z), put(rbox(0.030, 0.030, 0.62, 0.01, { color: D.glasses }), s * 0.645, y + 0.02, z - 0.32), put(rbox(0.22, 0.026, 0.03, 0.01, { color: D.glasses }), s * 0.54, y + 0.02, z)); L.push(put(rbox(0.16, 0.028, 0.03, 0.01, { color: D.glasses }), 0, y + 0.02, z)); gear(H, L, 0.25); }
  if (D.phones) { const dark = 0x20242e, L = [put(paint(new THREE.TorusGeometry(0.60, 0.060, 10, 30, PI), dark), 0, 2.00, 0.16, -PI / 2)]; for (const s of [-1, 1]) L.push(put(paint(new THREE.CylinderGeometry(0.060, 0.060, 0.42, 10), dark), s * 0.585, 1.93, 0.35, PI / 2 + 0.35, 0, 0), put(paint(new THREE.CylinderGeometry(0.21, 0.21, 0.15, 24), dark), s * 0.53, 1.76, 0.60, PI / 2, 0, 0), put(paint(new THREE.TorusGeometry(0.15, 0.035, 8, 24), D.phones), s * 0.53, 1.76, 0.68)); gear(P.joints.torso, L); }

  const lineY = { value: -99 }, late = (wipe(P.root, lineY, c, true), wipe(S.root, lineY, c, false)); let form = -1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = PI / 2; root.add(ring);
  const casts = [P.root, S.root].map((g) => { const l = []; g.traverse((o) => { if (o.castShadow) l.push(o); }); return l; }); let cast = null;            // only the form he is mostly in throws a shadow
  const wp = V(), api = { root, id, name: id, accent: c, person: P, suit: S, head: H, height: 5.6,
    get joints() { return form > 0.5 ? S.joints : P.joints; },
    setPose(p) { P.setPose(p); S.setPose(p); }, setExpression(e = 'neutral', b = false) { face.set(e, b); },
    update(t, { form: f = 0, wind = 0.3 } = {}) { form = f; const on = form > 0.5 ? S : P; if (H.parent !== on.joints.head) on.joints.head.add(H); const w = form > 0.5 ? 1 : 0; if (w !== cast) { cast = w; casts.forEach((l, i) => l.forEach((o) => { o.castShadow = i === w; })); } H.traverse((o) => { if (o.isMesh) o.castShadow = true; }); P.root.visible = form < 0.999; S.root.visible = form > 0.001; const k = sm(0.10, 0.80, form), y = mix(-0.6, 9, k); root.getWorldPosition(wp); lineY.value = form <= 0.001 ? -99 : form >= 0.999 ? 999 : wp.y + y * root.scale.y;
      late.forEach((o) => { o.visible = form > 0.72; }); hm.userData.u.uHK.value = sm(0.45, 0.85, form); hair.scale.setScalar(1 + 0.05 * sm(0.5, 0.9, form)); ring.visible = form > 0.001 && form < 0.999; ring.position.y = y; ring.scale.setScalar(1 + 0.25 * Math.sin(k * PI)); ring.material.opacity = Math.sin(k * PI); if (S.root.visible) S.update(t, { wind: wind + 0.8 * Math.sin(Math.min(1, form) * PI), power: sm(0.05, 0.9, form) }); } };
  api.handAt = (s = 'R', d = 0.3) => (form > 0.5 ? S.handAt(s, d) : (P.root.updateMatrixWorld(true), V(0, -0.85 - d, 0).applyMatrix4(P.joints['elbow' + s].matrixWorld)));
  api.headAt = (y = 0.6) => { root.updateMatrixWorld(true); return V(0, y, 0).applyMatrix4(H.matrixWorld); };
  api.setPose({}); api.setExpression('neutral'); api.update(0); return api;
}
