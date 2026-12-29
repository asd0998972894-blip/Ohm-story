// Football people and things for the Toon World: team kits (shirt, shorts, socks, boots) for townsfolk and for Ohm, and the props of a cup final.
//   footballer(scene, { ...person options, kit: KITS.duck, num: 9 })   a person in a real kit; big: 1.35 = a giant keeper
//   dressOhm(ohm, { num: 10 })                                         Ohm in the team kit. Only the clothes change: face, hair and size stay as locked
//   contract(), notebook(), standee(), dugout(), seizeSign()           props;  shootOhm() / oldPhoto() photographs taken with the same renderer
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as F from './floatworld.js'; import { canvasTex } from './liescape.js'; import { createPerson } from './townsfolk.js'; import { createOhm } from './ohm.js'; import { roundRect } from './hud.js';
const { part, mesh } = F, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const rb = (w, h, d, r = 0.1, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cy = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
const FONT = '"Loma", sans-serif', shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

export const KITS = {
  duck: { shirt: 0xf07c1c, trim: 0xf0e2c8, shorts: 0xe4d6c0, sock: 0xf07c1c, boot: 0xe8e4e0, sole: 0x3a2a2a, fg: '#ffffff', badge: '#ffd23e', mark: 'duck' },
  duckGK: { shirt: 0x2fae5e, trim: 0xf0e2c8, shorts: 0x1f5a3a, sock: 0x2fae5e, boot: 0xe8e4e0, sole: 0x3a2a2a, fg: '#ffffff', badge: '#ffd23e', mark: 'duck', glove: 0xffffff },
  ghost: { shirt: 0x6a2fb4, trim: 0x17101f, shorts: 0x1c1526, sock: 0x2a1c3c, boot: 0xe83a5a, sole: 0x1a1218, fg: '#f0dcff', badge: '#e8c0ff', mark: 'ghost' },
  ghostGK: { shirt: 0xc4d8ea, trim: 0x5a3a9a, shorts: 0x8fa8c0, sock: 0xc4d8ea, boot: 0x2a2a34, sole: 0x1a1218, fg: '#3a2070', badge: '#5a2a9a', mark: 'ghost', glove: 0xff8a2a },
};
// round badge on the chest: a roast duck, or the ghost that is only the crest of team "ผีดุ"
export function drawBadge(g, mark, col, s = 1) {
  g.save(); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  if (mark === 'duck') { g.fillStyle = '#8a3a12'; g.beginPath(); g.ellipse(56, 78, 34, 22, 0, 0, 7); g.fill(); g.beginPath(); g.arc(80, 46, 17, 0, 7); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(95, 40); g.lineTo(116, 48); g.lineTo(94, 55); g.fill(); g.fillStyle = '#8a3a12'; g.beginPath(); g.moveTo(26, 78); g.lineTo(12, 58); g.lineTo(40, 66); g.fill(); }
  else { g.fillStyle = col === '#5a2a9a' ? '#f4ecff' : '#1a0a18'; g.beginPath(); g.arc(64, 58, 32, PI, 0); for (const [x, y] of [[96, 100], [80, 88], [64, 100], [48, 88], [32, 100]]) g.lineTo(x, y); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(52, 58, 7, 0, 7); g.arc(76, 58, 7, 0, 7); g.fill(); }
  g.restore();
}
const badges = {};
function printOn(torso, num, k, { y, z, w = 1.15, x = 0.42, by = 1.48, bw = 0.6 }) {
  const n = canvasTex(160, 128, (g) => { g.font = `bold ${String(num).length > 1 ? 104 : 118}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = k.fg; g.fillText(String(num), 80, 72); }), b = (badges[k.mark + k.badge] ??= canvasTex(128, 128, (g) => drawBadge(g, k.mark, k.badge)));
  const mk = (t, a, h) => new THREE.Mesh(new THREE.PlaneGeometry(a, h), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), N = mk(n, w * 1.25, w), B = mk(b, bw, bw); N.position.set(0, y, -z); N.rotation.y = PI; B.position.set(x, by, z); torso.add(N, B); return [N, B];
}

// ---------- a player ----------
export function footballer(scene, { kit = KITS.duck, num = 9, big = 1, ...o } = {}) {
  const P = createPerson({ hat: 'none', scarf: false, gloves: false, detail: true, top: 'sweater', topColor: kit.shirt, ...o }), J = P.joints, k = kit, wide = o.wide ?? 1, TW = 1.72 * wide, TH = 1.92, TD = big > 1 ? 1.24 : 1.0, fat = big > 1 ? 1.2 : 1, sk = o.skin;
  for (const n of ['torso', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR']) for (const m of [...J[n].children]) if (P.meshes.includes(m)) { J[n].remove(m); P.meshes.splice(P.meshes.indexOf(m), 1); }
  const put = (j, L) => { const m = mesh(L, { flat: false, rough: 0.8 }); J[j].add(m); P.meshes.push(m); };
  put('torso', [part(rb(TW, TH, TD, 0.17), k.shirt, 0, TH / 2, 0), part(rb(TW * 1.02, 0.12, TD * 1.03, 0.04), k.trim, 0, 0.1, 0), part(rb(0.86, 0.16, TD * 0.84, 0.06), k.trim, 0, TH + 0.01, 0), part(rb(0.6, 0.34, 0.56, 0.1), sk, 0, TH + 0.08, 0), part(rb(TW * 0.97, 0.36, TD * 0.98, 0.1), k.shorts, 0, -0.08, 0), ...[-1, 1].map((s) => part(rb(0.1, TH * 0.86, TD * 0.5, 0.04), k.trim, s * TW * 0.485, TH * 0.48, 0))]);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    put('shoulder' + n, [part(rb(0.62 * fat, 0.74, 0.68 * fat, 0.15), k.shirt, 0, -0.24, 0), part(rb(0.65 * fat, 0.12, 0.71 * fat, 0.04), k.trim, 0, -0.58, 0), part(rb(0.48 * fat, 0.4, 0.52 * fat, 0.1), sk, 0, -0.74, 0)]);
    put('elbow' + n, [part(rb(0.48 * fat, 0.74, 0.52 * fat, 0.12), k.glove ? k.shirt : sk, 0, -0.26, 0), part(k.glove ? rb(0.74 * fat, 0.66, 0.6 * fat, 0.18) : rb(0.5, 0.44, 0.54, 0.13), k.glove ?? sk, 0, -0.82, 0)]);
    if (big > 1) J['hip' + n].position.x = s * 0.42 * Math.pow(wide, 0.75);
    put('hip' + n, [part(rb(0.82 * fat, 0.86, 0.9 * fat, 0.12), k.shorts, 0, -0.36, 0), part(rb(0.05, 0.8, 0.3, 0.02), k.shirt, s * 0.415 * fat, -0.36, 0), part(rb(0.64 * fat, 0.5, 0.7 * fat, 0.1), sk, 0, -0.84, 0)]);
    put('knee' + n, [part(rb(0.62 * fat, 0.42, 0.68 * fat, 0.1), sk, 0, -0.1, 0), part(rb(0.68 * fat, 0.66, 0.74 * fat, 0.1), k.sock, 0, -0.58, 0), part(rb(0.71 * fat, 0.12, 0.77 * fat, 0.04), k.trim, 0, -0.3, 0)]);
    put('foot' + n, [part(rb(0.76 * fat, 0.32, 1.12 * fat, 0.12), k.boot, 0, -0.08, 0.12), part(rb(0.78 * fat, 0.1, 1.16 * fat, 0.03), k.sole, 0, -0.24, 0.12), part(rb(0.8 * fat, 0.1, 0.26, 0.03), k.shirt, 0, -0.06, 0.2)]);
  }
  P.badge = printOn(J.torso, num, k, { y: 1.08, z: TD / 2 + 0.035, x: TW * 0.24, w: big > 1 ? 1.4 : 1.15 }); P.size = big; P.num = num; P.body.scale.multiplyScalar(big); scene?.add(P.root); return P;
}

// ---------- Ohm in the team kit ----------
export function dressOhm(ohm, { kit = KITS.duck, num = 10, captain = true } = {}) {
  const J = ohm.joints, joints = new Set(Object.values(J)), k = kit, sk = 0xf2c6a0, TH = 2.1, TD = 1.05, hidden = [];
  for (const n of ['torso', 'shoulderL', 'shoulderR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR', 'elbowL', 'elbowR']) for (const c of J[n].children) { if (joints.has(c)) continue; if (n.startsWith('elbow') && c.isGroup) continue; c.visible = false; hidden.push(c); }      // the hands stay
  const put = (j, L, rough = 0.82) => { const m = mesh(L, { flat: false, rough }); J[j].add(m); return m; };
  put('torso', [part(rb(2.05, TH, TD, 0.18, 3), k.shirt, 0, TH / 2, 0), part(rb(2.09, 0.13, TD * 1.04, 0.04), k.trim, 0, 0.1, 0), part(rb(1.02, 0.2, 0.9, 0.07), k.trim, 0, TH + 0.03, 0.01), part(rb(2.0, 0.36, TD * 0.98, 0.1), k.shorts, 0, -0.08, 0), ...[-1, 1].map((s) => part(rb(0.1, TH * 0.86, TD * 0.5, 0.04), k.trim, s * 1.0, TH * 0.48, 0))]);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    put('shoulder' + n, [part(rb(0.93, 0.92, 0.96, 0.15, 3), k.shirt, 0, -0.34, 0), part(rb(0.96, 0.13, 0.99, 0.04), k.trim, 0, -0.74, 0), part(rb(0.72, 0.4, 0.76, 0.1), sk, 0, -0.88, 0), ...(captain && s > 0 ? [part(rb(0.965, 0.2, 0.995, 0.05), 0xffd23e, 0, -0.46, 0)] : [])]);
    put('elbow' + n, [part(rb(0.72, 0.96, 0.76, 0.12), sk, 0, -0.42, 0), part(rb(0.8, 0.2, 0.84, 0.06), k.trim, 0, -0.76, 0)], 0.62);
    put('hip' + n, [part(rb(1.04, 1.02, 1.1, 0.14), k.shorts, 0, -0.42, 0), part(rb(0.05, 0.94, 0.34, 0.02), k.shirt, s * 0.525, -0.42, 0), part(rb(0.8, 0.46, 0.86, 0.1), sk, 0, -0.96, 0)]);
    put('knee' + n, [part(rb(0.78, 0.44, 0.84, 0.1), sk, 0, -0.1, 0), part(rb(0.86, 0.72, 0.92, 0.12), k.sock, 0, -0.6, 0), part(rb(0.89, 0.13, 0.95, 0.04), k.trim, 0, -0.3, 0)]);
    put('foot' + n, [part(rb(0.96, 0.4, 1.34, 0.14, 3), k.boot, 0, -0.13, 0.13), part(rb(0.98, 0.12, 1.38, 0.04), k.sole, 0, -0.36, 0.13), part(rb(1.0, 0.12, 0.3, 0.03), k.shirt, 0, -0.1, 0.24)], 0.5);
  }
  printOn(J.torso, num, k, { y: 1.12, z: TD / 2 + 0.035, w: 1.35, x: 0.5, by: 1.6, bw: 0.62 }); ohm.kit = kit; return ohm;
}

// ---------- photographs ----------
const bake = (stage, sc, cam, w, h, clear = null) => { const R = stage.renderer, tm = R.toneMapping, a = R.getClearAlpha(), rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sh = R.shadowMap.enabled; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); if (clear === null) R.setClearAlpha(0); R.clear(); R.render(sc, cam); R.setRenderTarget(null); R.setClearAlpha(a); R.toneMapping = tm; R.shadowMap.enabled = sh; return rt.texture; };
const studio = (bg) => { const s = new THREE.Scene(); s.background = bg === null ? null : new THREE.Color(bg); s.add(new THREE.HemisphereLight(0xffffff, 0x9a90a8, 1.7)); const d = new THREE.DirectionalLight(0xffffff, 2.0); d.position.set(-6, 12, 16); s.add(d); return s; };
// pictures of Ohm: list of { pose, ex, ry, cam: [y, dist, fov], bg }
export function shootOhm(stage, list, { w = 512, h = 512 } = {}) {
  const o = dressOhm(createOhm({ watch: false }));
  return list.map(({ pose = {}, ex = 'serious', ry = 0, y = 3, d = 12, f = 34, bg = 0x4a9a5a, x = 0 }) => { const s = studio(bg), c = new THREE.PerspectiveCamera(f, w / h, 0.1, 100); s.add(o.root); o.root.position.set(0, 0, 0); o.root.rotation.set(0, ry, 0); o.setPose(pose); o.setExpression(ex); c.position.set(x, y, d); c.lookAt(x, y, 0); const t = bake(stage, s, c, w, h, bg); s.remove(o.root); return t; });
}
// thirty years ago: the young duck uncle and his best friend after losing 0-7
export function oldPhoto(stage, { uncle, boss }) {
  const s = studio(0xb8b49c), c = new THREE.PerspectiveCamera(27, 1.5, 0.1, 200), gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshLambertMaterial({ color: 0x7f9a5c })); gr.rotation.x = -PI / 2; s.add(gr);
  s.add(mesh([part(bx(22, 0.5, 0.5), 0xf4f0e4, 0, 9.6, -12), part(bx(0.5, 9.6, 0.5), 0xf4f0e4, -11, 4.8, -12), part(bx(0.5, 9.6, 0.5), 0xf4f0e4, 11, 4.8, -12), part(rb(7.5, 2.7, 0.6, 0.2), 0x3a2c24, 0, 7.62, -3)]));
  const t = canvasTex(1024, 340, (g, W, H) => { g.fillStyle = '#241a16'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe9b0'; g.font = `bold 84px ${FONT}`; g.fillText('เป็ดย่าง', 200, 84); g.fillText('ผีดุ', W - 200, 84); g.font = `bold 210px ${FONT}`; g.fillStyle = '#ffffff'; g.fillText('0', 200, 230); g.fillText('7', W - 200, 230); g.fillText('–', W / 2, 220); }), b = new THREE.Mesh(new THREE.PlaneGeometry(7.05, 2.34), new THREE.MeshBasicMaterial({ map: t })); b.position.set(0, 7.62, -2.65); s.add(b);
  const A = footballer(s, { ...uncle, kit: KITS.duck, num: 5 }), B = footballer(s, { ...boss, kit: KITS.duck, num: 8 }); if (uncle.dress) uncle.dress(A); if (boss.dress) boss.dress(B);
  A.root.position.set(-1.22, 0, 0); A.root.rotation.y = 0.12; A.setPose({ shoulderL: [0.3, 0, 1.62], elbowL: [-0.5, 0, 0], shoulderR: [0.05, 0, -0.12], head: [0.18, 0, -0.1] }); A.setExpression('sad'); B.root.position.set(1.22, 0, 0.1); B.root.rotation.y = -0.12; B.setPose({ shoulderR: [0.45, 0, -1.7], elbowR: [-0.5, 0, 0], shoulderL: [0.05, 0, 0.12], head: [0.18, 0, 0.1] }); B.setExpression('sad'); A.root.traverse((m) => (m.frustumCulled = false)); B.root.traverse((m) => (m.frustumCulled = false));
  c.position.set(0, 4.75, 17.6); c.lookAt(0, 4.75, 0); const src = bake(stage, s, c, 1500, 1000, 1), out = new THREE.WebGLRenderTarget(1500, 1000, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { m: { value: src } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D m; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main(){ vec3 c = texture2D(m, v).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); vec3 s = mix(vec3(l) * vec3(1.05, 0.82, 0.56), c * vec3(1.0, 0.88, 0.68), 0.55); vec2 e = min(v, 1.0 - v); s *= 0.94 + 0.10 * h(floor(v * vec2(500.0, 333.0))); s *= 0.78 + 0.22 * smoothstep(0.0, 0.3, min(e.x * 1.5, e.y)); float cr = abs(v.x - 0.32 - 0.02 * sin(v.y * 9.0)); s = mix(s, vec3(0.8, 0.7, 0.52), 0.35 * smoothstep(0.0025, 0.0, cr)); s = mix(vec3(0.86, 0.79, 0.62), s, step(0.034, min(e.x * 1.5, e.y))); gl_FragColor = vec4(s * 0.96, 1.0); }' })); q.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(q); const R = stage.renderer, tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(out); R.render(s2, c); R.setRenderTarget(null); R.toneMapping = tm; return out.texture;
}
export function photoCard(scene, tex, { w = 2.4 } = {}) { const g = new THREE.Group(), h = w / 1.5, p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); p.position.z = 0.03; g.add(p, mesh([part(bx(w * 1.01, h * 1.01, 0.04), 0xe8dcc0, 0, 0, 0)])); g.photo = p; scene?.add(g); return g; }

// ---------- the contract: one page made of two halves that can be torn apart ----------
export const PAGE = { w: 3.0, h: 4.05, W: 2000, H: 2700, fine: 0.112 };                   // fine = height of the small print above the lower edge (part of the page)
export function contract(scene, { text = 'ร้านจะรอด ต่อเมื่อเป็ดย่างชนะ', key = '7 ประตู' } = {}) {
  const c = document.createElement('canvas'); c.width = PAGE.W; c.height = PAGE.H; const g = c.getContext('2d'), W = PAGE.W, H = PAGE.H, ink = '#2a2238'; g.fillStyle = '#fff8e6'; g.fillRect(0, 0, W, H); g.lineWidth = 14; g.strokeStyle = '#b8902a'; g.strokeRect(60, 60, W - 120, H - 120); g.lineWidth = 4; g.strokeRect(88, 88, W - 176, H - 176);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.font = `bold 230px ${FONT}`; g.fillText('สัญญากู้เงิน', W / 2, 330); g.font = `bold 104px ${FONT}`; g.fillText('ผู้กู้: ลุงร้านเป็ดย่าง', W / 2, 580); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = 'rgba(42,34,56,0.62)'; for (let i = 0; i < 9; i++) { let x = 210; const y = 760 + i * 96; while (x < W - 300) { const w = 70 + r() * 210; g.fillRect(x, y, Math.min(w, W - 230 - x), 26); x += w + 34; } }
  g.strokeStyle = '#2a4aa8'; g.lineWidth = 13; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 46; i++) g.lineTo(290 + i * 11, 1890 + 60 * Math.sin(i * 0.9) * Math.cos(i * 0.21)); g.stroke(); g.fillStyle = ink; g.fillRect(260, 1985, 560, 6); g.font = `bold 66px ${FONT}`; g.fillText('ลงชื่อ ลุง', 540, 2045);
  g.save(); g.translate(1440, 1880); g.rotate(-0.22); g.strokeStyle = '#d02a2a'; g.fillStyle = '#d02a2a'; g.lineWidth = 20; roundRect(g, -330, -150, 660, 300, 40); g.stroke(); g.font = `bold 176px ${FONT}`; g.fillText('ยึดร้าน', 0, 14); g.restore();
  const fy = H * (1 - PAGE.fine); g.fillStyle = 'rgba(42,34,56,0.5)'; for (let i = 0; i < 2; i++) { let x = 260; const y = fy - 150 + i * 44; while (x < W - 300) { const w = 40 + r() * 100; g.fillRect(x, y, Math.min(w, W - 280 - x), 13); x += w + 18; } }
  g.fillStyle = ink; g.textAlign = 'left'; g.font = `bold 74px ${FONT}`; const a = g.measureText('* ' + text + ' ').width, b = g.measureText(key).width, x0 = (W - a - b) / 2; g.fillText('* ' + text, x0, fy); g.fillStyle = '#c01818'; g.fillText(key, x0 + a, fy);
  const jag = Array.from({ length: 28 }, (_, i) => [W / 2 + (r() - 0.5) * 130, i / 27 * H]), half = (q) => canvasTex(W, H, (k) => { k.beginPath(); k.moveTo(q < 0 ? 0 : W, 0); jag.forEach(([x, y]) => k.lineTo(x, y)); k.lineTo(q < 0 ? 0 : W, H); k.closePath(); k.clip(); k.drawImage(c, 0, 0); });
  const G = new THREE.Group(), M = [-1, 1].map((q) => { const t = half(q), m = new THREE.Mesh(new THREE.PlaneGeometry(PAGE.w, PAGE.h), new THREE.MeshLambertMaterial({ map: t, color: 0x8c8880, side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 })); m.castShadow = true; const o = new THREE.Group(); m.position.y = -PAGE.h / 2; o.position.y = PAGE.h / 2; o.add(m); G.add(o); return o; }); const whole = canvasTex(W, H, (k) => k.drawImage(c, 0, 0)), wm = new THREE.Mesh(new THREE.PlaneGeometry(PAGE.w, PAGE.h), new THREE.MeshLambertMaterial({ map: whole, color: 0x98948a, emissive: 0xffffff, emissiveMap: whole, emissiveIntensity: 0.14 })); wm.castShadow = true; G.add(wm); scene?.add(G);
  // k 0..1: the two halves come apart (turning around the top edge first), then stay in the hands
  const U = (px) => (px / W - 0.5) * PAGE.w; return { group: G, halves: M, keyX: [U(x0 + a), U(x0 + a + b)], lineX: [U(x0), U(x0 + a + b)], fineY: -PAGE.h / 2 + PAGE.fine * PAGE.h, tear(k = 0) { wm.visible = k < 0.01; M.forEach((o, i) => { o.visible = k >= 0.01; const s = i ? 1 : -1, d = s * 1.7 * Math.max(0, k - 0.35) / 0.65; o.position.set(d, PAGE.h / 2 + 0.25 * k, i ? 0.02 * k : 0); o.rotation.set(0, 0, s * (0.22 * Math.min(1, k * 2.4) + 0.2 * Math.max(0, k - 0.4))); }); } };
}

// ---------- the notebook of team "ผีดุ": every page is about Ohm ----------
// set(f): f = how many pages have been turned (0..n). Pages lie flat (y up), the spine runs along z at x = 0, each page is 3 x 4
export function notebook(scene, pics, notes, { last = 'จับโอมคนเดียวพอ!' } = {}) {
  const w = 3.1, h = 4.2, G = new THREE.Group(); scene?.add(G); G.add(mesh([part(rb(w + 0.16, 0.1, h + 0.2, 0.04), 0x2a1c3c, w / 2 + 0.02, -0.1, 0), part(rb(w + 0.16, 0.1, h + 0.2, 0.04), 0x2a1c3c, -w / 2 - 0.02, -0.1, 0), part(rb(w, 0.12, h, 0.03), 0xb0a894, w / 2, -0.01, 0), ...Array.from({ length: 12 }, (_, i) => part(new THREE.TorusGeometry(0.11, 0.028, 6, 12), 0xb8bcc8, 0, 0.02, -h / 2 + 0.3 + i * (h - 0.6) / 11))]));
  const page = (i) => canvasTex(930, 1260, (g, W, H) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c4d6f2'; g.lineWidth = 3; for (let y = 150; y < H; y += 74) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = '#ff9a9a'; g.fillRect(86, 0, 4, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2238'; g.font = `bold 118px ${FONT}`; g.fillText(notes[i][0], W / 2 + 30, 84); g.fillStyle = '#d02424'; g.font = `bold ${notes[i][2] ?? 104}px ${FONT}`; g.fillText(notes[i][1], W / 2 + 30, H - 130); });
  const leaves = notes.map((_, i) => { const o = new THREE.Group(), t = page(i), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, color: 0x8c8880, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.10 })), b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ color: 0x9a9486 })), f = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15 * 1.22), new THREE.MeshBasicMaterial({ map: pics[i % pics.length], toneMapped: false })), r = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 40), new THREE.MeshBasicMaterial({ color: 0xe02a2a })); f.material.color.setScalar(0.72); m.rotation.x = -PI / 2; m.position.set(w / 2, 0.004, 0); b.rotation.x = PI / 2; b.position.set(w / 2, -0.004, 0); f.rotation.x = -PI / 2; f.position.set(w / 2 + 0.1, 0.012, -0.02); f.rotation.z = (i % 2 ? 1 : -1) * 0.04; r.rotation.x = -PI / 2; r.position.set(w / 2 + 0.1 + (notes[i][3]?.[0] ?? 0), 0.045, notes[i][3]?.[1] ?? -0.55); r.scale.set(1, 0.92, 1); o.add(m, b, f, r); G.add(o); return o; });
  const ct = canvasTex(620, 840, (g, W, H) => { g.fillStyle = '#3a2468'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b48aff'; g.lineWidth = 10; g.strokeRect(30, 30, W - 60, H - 60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#efe4ff'; g.font = `bold 132px ${FONT}`; g.fillText('สมุดลับ', W / 2, 300); g.font = `bold 96px ${FONT}`; g.fillText('ทีมผีดุ', W / 2, 480); }), cv = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: ct, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: 0.3 })); cv.rotation.set(PI / 2, 0, PI); cv.position.set(-w / 2 - 0.02, -0.16, 0); G.add(cv);
  return { group: G, leaves, set(f) { leaves.forEach((o, i) => { const k = Math.max(0, Math.min(1, f - i)); o.rotation.z = k * PI; o.position.y = k > 0.5 ? 0.05 + i * 0.012 : 0.05 + (leaves.length - i) * 0.012; o.position.x = 0; const top = i === Math.floor(f + 1e-4) || (i === Math.floor(f + 1e-4) + 1 && f % 1 > 1e-3); o.children[2].visible = o.children[3].visible = top; }); } };
}

// ---------- a cardboard Ohm to practise on ----------
export function standee(scene, tex, { w = 5.2, h = 6.6 } = {}) { const G = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 })); f.position.y = h / 2 + 0.25; f.castShadow = true; G.add(f, mesh([part(rb(3.4, 0.3, 1.6, 0.08), 0xa87a48, 0, 0.16, 0), part(bx(0.3, 5.2, 0.12), 0x9a6c3c, 0, 2.7, -0.12)])); const t = canvasTex(256, 256, (g) => { g.lineWidth = 16; g.strokeStyle = '#e02222'; for (const r of [110, 66]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = '#e02222'; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); }), m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(0, 3.55, 0.06); G.add(m); scene?.add(G); return G; }

// ---------- the bench of the other team, facing +z ----------
export function dugout(scene, { x = 0, z = 0, ry = 0, color = 0x6a2fb4 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const L = [part(rb(15, 0.4, 2.0, 0.1), 0x8a90b8, 0, 1.75, 0), part(rb(15, 1.6, 0.35, 0.1), color, 0, 2.7, -1.0), part(rb(16.4, 0.4, 5.0, 0.15), color, 0, 7.6, -0.4, 0.12), part(rb(16.4, 0.5, 0.3, 0.1), 0xf0dcff, 0, 7.42, 2.1), part(rb(16.2, 6.6, 0.3, 0.1), shade(color, 0.55), 0, 3.9, -2.4)];
  for (const s of [-1, 1]) L.push(part(rb(0.35, 7.2, 4.4, 0.1), shade(color, 0.7), s * 8.0, 3.7, -0.4)); for (let i = 0; i < 5; i++) L.push(part(cy(0.16, 0.2, 1.7, 8), 0x5a608a, -6.6 + i * 3.3, 0.85, 0)); for (const [bx0, c] of [[-6.2, 0x58c8f0], [-5.4, 0x58c8f0], [5.6, 0xffb040], [6.5, 0x58c8f0]]) L.push(part(cy(0.24, 0.26, 0.8, 10), c, bx0, 2.35, 0.1), part(cy(0.13, 0.16, 0.24, 8), 0xffffff, bx0, 2.86, 0.1)); g.add(mesh(L, { flat: false })); return { group: g, at: (a, b, c) => { g.updateMatrixWorld(true); return V(a, b, c).applyMatrix4(g.matrixWorld); } };
}
// red "seized" board that is slapped on the stall
export function seizeSign(scene, { w = 6.6, text = 'ยึดร้าน' } = {}) { const h = w * 0.42, t = canvasTex(1000, 420, (g, W, H) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.lineWidth = 34; g.strokeStyle = '#d01f1f'; g.strokeRect(17, 17, W - 34, H - 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d01f1f'; g.font = `bold 270px ${FONT}`; g.fillText(text, W / 2, H / 2 + 14); }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, color: 0x908c88, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 })), g = new THREE.Group(); m.position.z = 0.11; g.add(m, mesh([part(rb(w + 0.1, h + 0.1, 0.16, 0.05), 0xb8a890, 0, 0, 0)])); scene?.add(g); return g; }
// a roast duck leg to eat
export function duckLeg(scene) { const m = mesh([part(new THREE.SphereGeometry(0.34, 12, 9), 0xa8501c, 0, 0.22, 0, 0, 0, 0, [0.9, 1.15, 0.8]), part(cy(0.1, 0.14, 0.5, 8), 0xffe8c8, 0, -0.26, 0), part(new THREE.SphereGeometry(0.13, 8, 6), 0xffe8c8, 0, -0.52, 0)], { flat: false, rough: 0.3 }); scene?.add(m); return m; }
// a fist with the thumb pointing to -x (the thumb's middle is the origin): it covers the small print
export function thumb(scene, { skin = 0xf0c4a0, sleeve = 0x3c3350 } = {}) { const c = 0xb88a68, d = new THREE.Color(skin).multiplyScalar(0.72); const m = mesh([part(rb(0.62, 0.2, 0.16, 0.07), d, 0.06, 0, 0), part(rb(0.62, 0.5, 0.36, 0.1), d, 0.6, -0.1, 0.0), ...[0, 1, 2].map((i) => part(rb(0.16, 0.13, 0.12, 0.04), new THREE.Color(c), 0.36, -0.1 - i * 0.14, 0.16)), part(rb(1.3, 0.62, 0.46, 0.1), sleeve, 1.5, -0.12, -0.02), part(rb(0.14, 0.66, 0.5, 0.05), 0xb8b0b8, 0.9, -0.12, -0.02)], { flat: false }); scene?.add(m); return m; }
// a wide wooden bench seat for close-ups of the notebook
export function planks(scene) { const g = mesh([-2, -1, 0, 1, 2, 3].map((q) => part(rb(2.3, 0.3, 26, 0.08), q % 2 ? 0x4c4878 : 0x565288, q * 2.4, 0, 0)), { flat: false }); scene?.add(g); return g; }
