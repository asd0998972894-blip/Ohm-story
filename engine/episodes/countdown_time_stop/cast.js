// Characters and hand props that belong to this episode only: the hooded old man, the Time Eater, the ice-cream kid,
// the watch dial, the dog tags, the time threads. Ohm himself always comes from lib/ohm.js unchanged.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from '../../lib/toonworld.js';
import { clockFaceCanvas, drawNumeral, handGeometry, Batch } from '../../lib/clocktown.js';
import { createPerson } from '../../lib/townsfolk.js';
import { rng } from '../../lib/stage.js';

const canvasTexture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// Smooth tube-like shell through rounded-rectangle rings: [[y (or z), halfWidth, halfDepth, offset], ...]
export function loft(rings, { seg = 28, pow = 3, axis = 'y', open = null, ragged = 0, seed = 1 } = {}) {
  const pos = [], uv = [], idx = [], r = rng(seed), rag = Array.from({ length: seg + 1 }, () => r()); rag[seg] = rag[0];
  const a0 = open ? open / 2 : 0, span = Math.PI * 2 - (open || 0);
  rings.forEach(([h, w, d, off = 0], i) => { for (let s = 0; s <= seg; s++) { const a = a0 + s / seg * span, c = Math.sin(a), e = Math.cos(a), k = Math.pow(Math.pow(Math.abs(c), pow) + Math.pow(Math.abs(e), pow), -1 / pow);
    const x = c * k * w, z = e * k * d + off, hh = h - (i === rings.length - 1 ? ragged * rag[s] * (s % 2 ? 1 : 0.25) : 0); axis === 'y' ? pos.push(x, hh, z) : pos.push(x, z, hh); uv.push(s / seg, i / (rings.length - 1)); } });
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) { const a = i * (seg + 1) + s, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- the watch: running hands + ticks on top of Ohm's own watch (lib/ohm.js, createOhm({ watch: true })) ----------
export function watchFace(ohm, { size = 0.2 } = {}) {
  const wg = ohm.joints.elbowL.children.find((c) => c.isGroup && Math.abs(c.position.x - 0.5) < 0.01 && c.children.some((k) => k.isPointLight)); if (!wg) throw new Error('no watch on this Ohm');
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
  const gr = g.createRadialGradient(0, 0, 20, 0, 0, 256); gr.addColorStop(0, '#0f2a8a'); gr.addColorStop(0.75, '#0a1a5a'); gr.addColorStop(1, '#2a62ff'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 256, 0, 7); g.fill();
  g.strokeStyle = '#8fd0ff'; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.28318, b = i % 5 === 0; g.lineWidth = b ? 13 : 4; g.beginPath(); g.moveTo(Math.sin(a) * (b ? 188 : 212), -Math.cos(a) * (b ? 188 : 212)); g.lineTo(Math.sin(a) * 234, -Math.cos(a) * 234); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.stroke();
  const face = new THREE.Group(); face.position.x = 0.125; face.rotation.y = Math.PI / 2; wg.add(face);          // just in front of the strap
  const dm = new THREE.MeshBasicMaterial({ map: canvasTexture(c), toneMapped: false }), disc = new THREE.Mesh(new THREE.CircleGeometry(size * 1.02, 40), dm); face.add(disc);
  const hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 2.6, 3.4), toneMapped: false }), mk = (len, w, z) => { const m = new THREE.Mesh(handGeometry(len, w, { depth: 0.004, tail: 0.16 }), hm); m.position.z = z; face.add(m); return m; };
  const hour = mk(size * 0.52, size * 0.12, 0.004), minute = mk(size * 0.84, size * 0.1, 0.01), light = wg.children.find((k) => k.isPointLight);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.028, 8, 36), new THREE.MeshStandardMaterial({ color: 0xaab4cc, roughness: 0.25, metalness: 0.4, emissive: 0x2a4a9a, emissiveIntensity: 0.4 })); face.add(rim);
  const case_ = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.11, 32), rim.material); case_.rotation.x = Math.PI / 2; case_.position.z = -0.058; face.add(case_);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 10), rim.material); crown.rotation.z = Math.PI / 2; crown.position.set(0.285, 0, -0.03); face.add(crown);
  return { group: wg, face, light, hour, minute, disc: dm, set visible(v) { wg.visible = v; }, set(angle, glow = 1) { minute.rotation.z = angle; hour.rotation.z = angle / 12 + 0.9; dm.color.setScalar(1.3 * glow); hm.color.setRGB(1.5 * glow, 2.6 * glow, 3.4 * glow); if (light) light.intensity = 0.8 * glow; }, worldPos(v = new THREE.Vector3()) { return face.getWorldPosition(v); } };
}

// ---------- dog tags ----------
export function tagTexture(worn) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 512; const g = c.getContext('2d'), r = rng(worn ? 5 : 9);
  const gr = g.createLinearGradient(0, 0, 320, 512); if (worn) { gr.addColorStop(0, '#a89c88'); gr.addColorStop(0.5, '#cfc4ac'); gr.addColorStop(1, '#8c8070'); } else { gr.addColorStop(0, '#cdd4e2'); gr.addColorStop(0.5, '#f4f7ff'); gr.addColorStop(1, '#aab2c6'); } g.fillStyle = gr; g.fillRect(0, 0, 320, 512);
  if (worn) for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${70 + r() * 40},${50 + r() * 30},${30 + r() * 20},${0.08 + r() * 0.16})`; g.beginPath(); g.ellipse(r() * 320, r() * 512, 10 + r() * 46, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = worn ? 'rgba(60,46,34,0.8)' : 'rgba(80,92,120,0.8)'; g.lineWidth = 9; g.strokeRect(26, 26, 268, 460);
  g.font = '900 108px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillText('OHM', 163, 249); g.fillStyle = worn ? '#4a3a2c' : '#3a4562'; g.fillText('OHM', 160, 245);
  g.lineWidth = 8; for (const [y, w] of [[330, 170], [366, 120], [402, 150]]) { g.beginPath(); g.moveTo(160 - w / 2, y); g.lineTo(160 + w / 2, y); g.stroke(); }
  if (worn) for (let i = 0; i < 34; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,250,235,0.5)' : 'rgba(50,38,28,0.5)'; g.lineWidth = 1 + r() * 3; const x = r() * 320, y = r() * 512, a = r() * 6.28, l = 20 + r() * 90; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return canvasTexture(c);
}
export function createTag({ worn = false, scale = 1, chain = 1.1 } = {}) {
  const g = new THREE.Group(), w = 0.32, h = 0.52, s = new THREE.Shape(), k = 0.09; s.moveTo(-w / 2 + k, -h); s.lineTo(w / 2 - k, -h); s.quadraticCurveTo(w / 2, -h, w / 2, -h + k); s.lineTo(w / 2, -k); s.quadraticCurveTo(w / 2, 0, w / 2 - k, 0); s.lineTo(-w / 2 + k, 0); s.quadraticCurveTo(-w / 2, 0, -w / 2, -k); s.lineTo(-w / 2, -h + k); s.quadraticCurveTo(-w / 2, -h, -w / 2 + k, -h);
  const hole = new THREE.Path(); hole.absarc(0, -0.05, 0.022, 0, 7, true); s.holes.push(hole); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 6 }), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 1 + p.getY(i) / h);
  const m = new THREE.MeshStandardMaterial({ map: tagTexture(worn), roughness: worn ? 0.55 : 0.3, metalness: 0.15, emissive: worn ? 0x2a2218 : 0x20283a, emissiveIntensity: 0.5 }), plate = new THREE.Mesh(geo, m); plate.castShadow = true; plate.position.z = -0.014; g.add(plate);
  const n = Math.round(chain / 0.042), bead = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.017, 1), new THREE.MeshStandardMaterial({ color: worn ? 0xa89a80 : 0xc8d0e0, roughness: 0.35, metalness: 0.2, emissive: 0x20222a }), n * 2), M = new THREE.Matrix4(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2 - 1), x = Math.sin(a * Math.PI * 2) * 0.16 * Math.sin(a * Math.PI), y = (1 - Math.abs(a * 2 - 1)) * chain - 0.03; bead.setMatrixAt(i, M.makeTranslation(x + (a < 0.5 ? -1 : 1) * 0.05 * Math.sin(Math.abs(a * 2 - 1) * Math.PI), y, 0)); } g.add(bead); g.scale.setScalar(scale);
  return { group: g, plate, material: m, chain: bead, chainLength: chain };
}

// ---------- the hooded old man = Ohm many years later (Ohm's own rig + white hair, beard, wrinkles, cloak) ----------
const BROW = { neutral: 0.10, serious: 0.22, angry: 0.38, surprised: -0.25, happy: -0.05, sad: -0.32, scared: -0.30, determined: 0.28, thinking: 0.12 };
export function createOldMan(createOhm) {
  const o = createOhm(), J = o.joints, headMesh = J.head.children[0], hair = J.head.children[1];
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e7ee, roughness: 0.85 }), white2 = new THREE.MeshStandardMaterial({ color: 0xcfccd8, roughness: 0.85 }); hair.traverse((m) => { if (m.isMesh) m.material = m.id % 3 ? white : white2; });
  const tex = headMesh.material[4].map, cv = tex.image, g = cv.getContext('2d'), base = o.setExpression; let last = '';
  o.setExpression = (e = 'neutral', blink = false) => {
    base(e, blink); if (last === e + blink) return; last = e + blink; const W = 512, H = 512, ey = H * 0.56, dx = W * 0.21, ew = W * 0.125, eh = H * 0.085, tilt = BROW[e] ?? 0.2; g.lineCap = 'round';
    for (const s of [-1, 1]) { const cx = W / 2 + s * dx, by = ey - eh * 2.1 - (e === 'surprised' || e === 'scared' ? H * 0.04 : 0);
      g.strokeStyle = '#f4f2f6'; g.lineWidth = H * 0.05; g.beginPath(); g.moveTo(cx - s * ew * 0.35, by + tilt * H * 0.09); g.lineTo(cx + s * ew * 1.25, by - tilt * H * 0.06); g.stroke();
      g.strokeStyle = 'rgba(138,78,52,0.62)'; g.lineWidth = 4.5; for (const q of [-0.35, 0.05, 0.45]) { g.beginPath(); g.moveTo(cx + s * ew * 1.22, ey + q * eh); g.lineTo(cx + s * ew * 1.62, ey + q * eh * 2.0); g.stroke(); }        // crow's feet
      g.beginPath(); g.ellipse(cx, ey + eh * 1.25, ew * 0.8, eh * 0.42, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); g.lineWidth = 5.5; g.beginPath(); g.moveTo(W / 2 + s * W * 0.105, H * 0.69); g.quadraticCurveTo(W / 2 + s * W * 0.165, H * 0.74, W / 2 + s * W * 0.16, H * 0.82); g.stroke(); }
    g.strokeStyle = 'rgba(138,78,52,0.5)'; g.lineWidth = 4.5; for (const y of [0.335, 0.375]) { g.beginPath(); g.moveTo(W * 0.3, H * y); g.quadraticCurveTo(W * 0.5, H * (y - 0.018), W * 0.7, H * y); g.stroke(); } tex.needsUpdate = true;
  }; o.setExpression('neutral');
  // beard and moustache (front of the head is z = 0.75, mouth is at y = 0.3)
  const B = new Batch(), cone = (l, r) => { const c = new THREE.ConeGeometry(r, l, 6); c.rotateX(Math.PI); return c; };
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.165, k = 1 - Math.abs(i - 4) / 5.2, l = 0.5 + k * 0.62; B.add(cone(l, 0.17), i % 2 ? white : white2, x, 0.16 - l * 0.46, 0.8 + l * 0.17 - Math.abs(i - 4) * 0.035, -0.42, 0, (i - 4) * -0.045); if (i % 2 === 0) B.add(cone(l * 0.86, 0.17), white2, x * 0.95, 0.12 - l * 0.4, 0.7 + l * 0.12, -0.34); }
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) B.add(cone(0.46, 0.14), k % 2 ? white : white2, s * 0.75, 0.2 + k * 0.17, 0.6 - k * 0.13, -0.15, 0, s * 0.12); B.add(new THREE.IcosahedronGeometry(0.13, 1), white, s * 0.15, 0.405, 0.8, 0, 0, s * -0.4, [1.5, 0.62, 0.6]); B.add(cone(0.34, 0.085), white, s * 0.34, 0.31, 0.81, 0, 0, s * 0.7); } const beard = new THREE.Group(); B.build(beard); J.head.add(beard);
  // cloak: robe, shoulder mantle, hood (up / down)
  const cm = new THREE.MeshStandardMaterial({ color: 0x7a5a42, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2a1a10, emissiveIntensity: 0.6 }), cd = new THREE.MeshStandardMaterial({ color: 0x51392b, roughness: 0.95, side: THREE.DoubleSide }), trim = new THREE.MeshStandardMaterial({ color: 0xb08a4e, roughness: 0.8, side: THREE.DoubleSide });
  const mk = (geo, m, par) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; par.add(x); return x; };
  const robe = mk(loft([[2.12, 1.02, 0.72], [1.4, 1.17, 0.86], [0.3, 1.24, 0.94], [-0.8, 1.42, 1.12], [-1.95, 1.72, 1.42]], { ragged: 0.28, seg: 36, seed: 4 }), cm, J.torso), mantle = mk(loft([[2.36, 0.74, 0.58], [2.16, 1.1, 0.78], [1.98, 1.72, 0.98], [1.6, 2.05, 1.12], [1.12, 2.16, 1.2]], { ragged: 0.12, seg: 36, pow: 3.4 }), cd, J.torso);
  const band = mk(loft([[1.2, 2.175, 1.21], [1.06, 2.2, 1.23]], { seg: 36, pow: 3.4 }), trim, J.torso); mk(loft([[0.5, 1.27, 0.97], [0.2, 1.29, 0.99]], { seg: 28 }), trim, robe);
  const hoodUp = new THREE.Group(), hoodDown = new THREE.Group(); J.neck.add(hoodUp); J.neck.add(hoodDown);
  mk(loft([[-1.2, 0.35, 0.4, 0.75], [-1.05, 0.85, 0.9, 0.75], [-0.6, 1.12, 1.16, 0.78], [0.1, 1.2, 1.24, 0.8], [0.72, 1.2, 1.26, 0.8], [1.02, 1.1, 1.18, 0.82]], { axis: 'z', seg: 30, pow: 2.6 }), cd, hoodUp); mk(loft([[1.0, 1.11, 1.19, 0.82], [1.06, 1.06, 1.14, 0.82]], { axis: 'z', seg: 30, pow: 2.6 }), trim, hoodUp);
  mk(loft([[0.42, 0.72, 0.4, -0.72], [0.3, 1.05, 0.62, -0.62], [0.0, 1.12, 0.7, -0.6], [-0.35, 0.9, 0.5, -0.75], [-0.6, 0.4, 0.25, -0.85]], { seg: 24, pow: 2.4 }), cd, hoodDown);
  const pack = J.torso.children.find((c) => c.isGroup && c.position.z < -0.6); if (pack) pack.visible = false;
  // necklace worn outside the robe (the same dog tag as Ohm's, old and scratched)
  const silver = new THREE.MeshStandardMaterial({ color: 0xd8dceb, roughness: 0.3, metalness: 0.2, emissive: 0x3a4258, emissiveIntensity: 0.6 }); const neckl = new THREE.Group(); J.torso.add(neckl); const ch = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.024, 6, 24, Math.PI), silver); ch.rotation.z = Math.PI; ch.position.set(0, 2.1, 1.08); ch.scale.set(1, 1.15, 1); ch.rotation.x = 0.16; neckl.add(ch); const tag = createTag({ worn: true, scale: 0.72, chain: 0.05 }); tag.group.position.set(0, 1.66, 1.17); neckl.add(tag.group);
  const sm = [cm, cd]; for (const n of ['L', 'R']) { const up = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.14, 1.06), cm), lo = mk(loft([[0.06, 0.52, 0.53], [-0.55, 0.58, 0.6], [-0.95, 0.68, 0.7]], { seg: 20, pow: 4 }), cm, J['elbow' + n]); up.position.y = -0.45; up.castShadow = true; J['shoulder' + n].add(up); mk(loft([[-0.86, 0.685, 0.705], [-0.98, 0.7, 0.72]], { seg: 20, pow: 4 }), trim, J['elbow' + n]); }
  const topHair = hair.children.slice(0, -9);
  const shc = document.createElement('canvas'); shc.width = 64; shc.height = 256; { const q = shc.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.93)'); gr.addColorStop(0.68, 'rgba(0,0,0,0.6)'); gr.addColorStop(0.9, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 256); }
  const shadeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shc), color: 0x0a0508, transparent: true, depthWrite: false, opacity: 0 }), shade = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.3), shadeM); shade.position.set(0, 0.62, 1.0); shade.renderOrder = 3; J.head.add(shade);
  const api = { ...o, robe, mantle, necklace: neckl, tag, set shade(v) { shadeM.opacity = v; shade.visible = v > 0.01; }, set hood(v) { hoodUp.visible = v > 0.5; hoodDown.visible = v <= 0.5; topHair.forEach((m) => { m.visible = v <= 0.5; }); }, set cloak(v) { robe.visible = mantle.visible = band.visible = v; }, sway(p, a = 1) { robe.rotation.x = Math.sin(p) * 0.03 * a; robe.scale.set(1 + Math.abs(Math.sin(p)) * 0.03 * a, 1, 1 + Math.abs(Math.cos(p)) * 0.2 * a); }, headParts: { hoodUp, hoodDown, hair, beard } };
  api.hood = 1; return api;
}

// ---------- the Time Eater ----------
// About 15 units tall, floats. Its face is a red clock; it reaches with clock-hand claws. Origin = ground under it.
export function createTimeEater(scene) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root); const uT = { value: 0 }, uRim = { value: 1 }, uWild = { value: 1 };
  const dark = (color = 0x120d1e, rough = 0.85, wave = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide, flatShading: true });
    m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.uniforms.uRim = uRim; s.uniforms.uWild = uWild;
      s.vertexShader = 'uniform float uT, uWild;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float k = ${wave.toFixed(2)} * pow(uv.y, 1.6); float an = uv.x * 6.2832; float w = sin(uT * 2.6 + an * 3.0 - uv.y * 5.0) + 0.6 * sin(uT * 4.1 + an * 5.0 - uv.y * 8.0); transformed += normalize(vec3(position.x, 0.0, position.z) + 1e-4) * w * k * uWild; transformed.y += abs(sin(uT * 3.3 + an * 4.0)) * k * 0.6; transformed.z -= k * 1.2 * (0.6 + 0.4 * sin(uT * 1.3)); }`);
      s.fragmentShader = 'uniform float uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '{ float f = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6); outgoingLight += vec3(1.0, 0.07, 0.10) * f * uRim * 0.42 + vec3(0.16, 0.08, 0.34) * f * 0.7; }\n #include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'eater' + wave; return m; };
  const cloth = dark(0x150f24, 0.9, 1.0), clothIn = dark(0x1c1430, 0.9, 0), bone = new THREE.MeshStandardMaterial({ color: 0x3a3448, roughness: 0.35, metalness: 0.55, emissive: 0x3a0a14, emissiveIntensity: 0.7 }), bronze = new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: 0.45, metalness: 0.5, emissive: 0x5a1408, emissiveIntensity: 0.8 });
  const add = (geo, m, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  add(loft([[10.4, 1.0, 0.8], [9.9, 2.5, 1.5], [9.2, 3.2, 1.8], [7.8, 2.7, 1.7], [6.0, 2.2, 1.6], [4.2, 2.5, 1.9], [2.4, 3.3, 2.5], [0.8, 4.0, 3.1], [-0.6, 4.6, 3.6]], { seg: 44, pow: 2.2, ragged: 2.6, seed: 6 }), cloth, body);
  add(loft([[10.0, 2.2, 1.7], [9.0, 3.7, 2.2], [7.6, 4.1, 2.5]], { seg: 40, pow: 2.2, ragged: 1.7, seed: 11 }), clothIn, body);
  // head: hood + clock face
  const neck = new THREE.Group(); neck.position.set(0, 10.6, 0.4); body.add(neck); const head = new THREE.Group(); neck.add(head);
  add(loft([[-2.3, 0.5, 0.6, 1.5], [-1.9, 1.7, 1.8, 1.55], [-0.9, 2.45, 2.55, 1.6], [0.3, 2.6, 2.75, 1.65], [1.2, 2.45, 2.7, 1.8], [1.75, 2.15, 2.5, 1.95]], { axis: 'z', seg: 34, pow: 2.3 }), clothIn, head);
  for (const [x, y, r, l] of [[-1.7, 3.9, 0.45, 2.0], [1.7, 3.9, -0.45, 2.0], [0, 4.5, 0, 1.5]]) { const h = add(new THREE.ConeGeometry(0.36, l, 5), bone, head, x, y, -0.2); h.rotation.z = r; h.rotation.x = -0.25; }
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; { const g = cv.getContext('2d'), R = S / 2; g.translate(R, R); const gr = g.createRadialGradient(0, 0, 40, 0, 0, R); gr.addColorStop(0, '#5a0410'); gr.addColorStop(0.55, '#24020a'); gr.addColorStop(1, '#0a0006'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.strokeStyle = '#ff3038'; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, R * 0.955, 0, 7); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(0, 0, R * 0.68, 0, 7); g.stroke(); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.28318; g.lineWidth = i % 5 ? 5 : 15; g.beginPath(); g.moveTo(Math.sin(a) * R * 0.87, -Math.cos(a) * R * 0.87); g.lineTo(Math.sin(a) * R * 0.92, -Math.cos(a) * R * 0.92); g.stroke(); }
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * 6.28318; drawNumeral(g, n, Math.sin(a) * R * 0.775, -Math.cos(a) * R * 0.775, R * 0.125, a, R * 0.027); });
    const r = rng(12); g.strokeStyle = '#ff7a50'; for (let c = 0; c < 6; c++) { let a = r() * 6.28, rad = R * 0.98, x = Math.cos(a) * rad, y = Math.sin(a) * rad; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { rad -= 40 + r() * 46; a += (r() - 0.5) * 0.3; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.stroke(); } }
  const fm = new THREE.MeshBasicMaterial({ map: canvasTexture(cv), toneMapped: false }), face = new THREE.Group(); face.position.set(0, 1.85, 1.25); head.add(face); add(new THREE.CircleGeometry(2.05, 48), fm, face).castShadow = false;
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 2.6, 0.7), toneMapped: false }), eyes = []; for (const s of [-1, 1]) { const e = new THREE.Shape(); e.moveTo(0.16, -0.16); e.quadraticCurveTo(0.6, -0.34, 1.02, 0.02); e.lineTo(1.16, 0.5); e.quadraticCurveTo(0.62, 0.34, 0.16, -0.16); const m = add(new THREE.ShapeGeometry(e, 8), eyeM, face, 0, 0.42, 0.1); m.scale.x = s; if (s < 0) m.material = eyeM.clone(), m.material.side = THREE.DoubleSide; m.castShadow = false; eyes.push(m); }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.72, 0.1); face.add(mouth); const jag = (o, n, w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); for (let i = 0; i <= n; i++) { const x = -w + i / n * 2 * w, c = 1 - Math.pow(x / w, 2); s.lineTo(x, c * h * (i % 2 ? 0.45 : 1.0)); } for (let i = n; i >= 0; i--) { const x = -w + i / n * 2 * w, c = 1 - Math.pow(x / w, 2); s.lineTo(x, -c * h * (i % 2 ? 1.0 : 0.45)); } return new THREE.ShapeGeometry(s); }; const mouthM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.0, 0.5), toneMapped: false }), mouthIn = new THREE.MeshBasicMaterial({ color: 0x050004 }); const mo = add(jag(0, 14, 1.12, 0.42), mouthM, mouth), mi = add(jag(0, 14, 1.0, 0.33), mouthIn, mouth, 0, 0, 0.02); mo.castShadow = mi.castShadow = false;
  const handM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.35, 0.25), toneMapped: false }), hHour = add(handGeometry(0.95, 0.16, { depth: 0.05 }), handM, face, 0, 0, 0.16), hMin = add(handGeometry(1.5, 0.13, { depth: 0.05 }), handM, face, 0, 0, 0.22); hHour.castShadow = hMin.castShadow = false;
  // broken gear halo
  const halo = new THREE.Group(); halo.position.set(0, 12.6, -1.0); body.add(halo); { const s = new THREE.Shape(), n = 16, a0 = 0.5, a1 = 5.6; for (let i = 0; i <= n * 4; i++) { const a = a0 + (a1 - a0) * i / (n * 4), r = i % 4 < 2 ? 5.2 : 4.55; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } for (let i = 24; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 24; s.lineTo(Math.cos(a) * 3.95, Math.sin(a) * 3.95); } add(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }), bronze, halo); }
  const bits = []; { const r = rng(31); for (let i = 0; i < 9; i++) { const b = add(i % 3 ? new THREE.TetrahedronGeometry(0.2 + r() * 0.25) : new THREE.TorusGeometry(0.34, 0.1, 5, 9), bronze, body); b.userData = { a: r() * 6.28, r: 4.6 + r() * 2.4, y: 3 + r() * 10, s: 0.5 + r() * 0.8 }; bits.push(b); } }
  // arms with clock-hand claws
  const arms = {}; for (const [n, s] of [['L', 1], ['R', -1]]) {
    const sh = new THREE.Group(); sh.position.set(s * 2.9, 9.1, 0.2); body.add(sh); add(loft([[0.3, 0.75, 0.75], [-1.2, 0.85, 0.85], [-3.0, 1.0, 1.0]], { seg: 16, pow: 2, ragged: 0.3 }), clothIn, sh);
    const el = new THREE.Group(); el.position.y = -2.9; sh.add(el); add(loft([[0.4, 0.85, 0.85], [-1.4, 1.15, 1.15], [-2.7, 1.7, 1.6]], { seg: 22, pow: 2, ragged: 1.3, seed: 8 + s }), clothIn, el); add(new THREE.CylinderGeometry(0.24, 0.3, 3.4, 6), bone, el, 0, -1.7, 0);
    const wr = new THREE.Group(); wr.position.y = -3.4; el.add(wr); add(new THREE.IcosahedronGeometry(0.55, 0), bone, wr, 0, -0.1, 0); const fingers = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * 0.36, -0.35, 0); f.rotation.z = (i - 1.5) * 0.17; wr.add(f); const l = [2.0, 2.6, 2.5, 1.9][i], b = add(handGeometry(l, 0.24, { depth: 0.1, tail: 0.05 }), bone, f); b.rotation.x = Math.PI; b.position.z = 0.05; fingers.push(f); } const th = new THREE.Group(); th.position.set(-s * 0.55, -0.1, 0.15); th.rotation.z = -s * 0.9; wr.add(th); const tb = add(handGeometry(1.4, 0.24, { depth: 0.1, tail: 0.05 }), bone, th); tb.rotation.x = Math.PI; arms[n] = { sh, el, wr, fingers, th };
  }
  const core = T.glowSprite(body, { color: 0x4ab8ff, size: 4, intensity: 1.6, position: [0, 7.6, 1.9] }), eyeGlow = T.glowSprite(head, { color: 0xff2430, size: 9, intensity: 0.9, position: [0, 1.9, 2.2] });
  const light = new THREE.PointLight(0xff2a30, 0, 60, 1.5); light.position.set(0, 10.5, 10); body.add(light); const v = new THREE.Vector3();
  const REST = { shL: [0.15, 0, 0.5], elL: [-0.7, 0, 0], wrL: [-0.2, 0, 0], shR: [0.15, 0, -0.5], elR: [-0.7, 0, 0], wrR: [-0.2, 0, 0], curl: 0.35 };
  const POSE = { rest: REST, spread: { shL: [-0.7, 0, 1.75], elL: [-0.8, 0, 0.2], wrL: [0.4, 0, 0], shR: [-0.7, 0, -1.75], elR: [-0.8, 0, -0.2], wrR: [0.4, 0, 0], curl: 0.12 }, reach: { shL: [-1.55, 0.1, 0.35], elL: [-0.35, 0, 0], wrL: [0.5, 0, 0], shR: [-1.75, -0.1, -0.35], elR: [-0.25, 0, 0], wrR: [0.5, 0, 0], curl: 0.2 }, sweepL: { shL: [-1.2, -0.7, 1.2], elL: [-0.4, 0, 0], wrL: [0.2, 0, 0], shR: [-1.6, 0, -0.5], elR: [-0.6, 0, 0], wrR: [0.4, 0, 0], curl: 0.15 }, sweepR: { shL: [-1.6, 0, 0.5], elL: [-0.6, 0, 0], wrL: [0.4, 0, 0], shR: [-1.2, 0.7, -1.2], elR: [-0.4, 0, 0], wrR: [0.2, 0, 0], curl: 0.15 }, high: { shL: [-2.6, 0, 0.6], elL: [-0.5, 0, 0], wrL: [0.6, 0, 0], shR: [-2.6, 0, -0.6], elR: [-0.5, 0, 0], wrR: [0.6, 0, 0], curl: 0.25 }, flail: { shL: [-1.9, 0, 0.9], elL: [-0.2, 0, 0.3], wrL: [-0.3, 0, 0], shR: [-1.5, 0, -1.1], elR: [-0.2, 0, -0.3], wrR: [-0.3, 0, 0], curl: 0.05 } };
  const mixP = (a, b, k) => { const o = {}; for (const q in REST) o[q] = Array.isArray(REST[q]) ? a[q].map((x, i) => x + (b[q][i] - x) * k) : a[q] + (b[q] - a[q]) * k; return o; };
  return { root, body, neck, head, face, light, halo, arms, core, POSE, eyeMats: eyes.map((e) => e.material), mix: (a, b, k) => mixP(typeof a === 'string' ? POSE[a] : a, typeof b === 'string' ? POSE[b] : b, k),
    mouthPos(out = v) { return mouth.getWorldPosition(out); },
    update(t, { pose = 'rest', open = 0.25, glow = 1, spin = 1, hands = null, eat = 0, look = [0, 0, 0], bob = 1, wild = 1, blink = 1 } = {}) {
      uT.value = t; uRim.value = glow; uWild.value = wild; body.position.y = 1.2 + Math.sin(t * 1.7) * 0.35 * bob; body.rotation.z = Math.sin(t * 1.1) * 0.025 * bob; const p = typeof pose === 'string' ? POSE[pose] : pose;
      for (const n of ['L', 'R']) { const a = arms[n], s = n === 'L' ? 1 : -1, w = Math.sin(t * 2.1 + s) * 0.06; a.sh.rotation.set(p['sh' + n][0] + w, p['sh' + n][1], p['sh' + n][2] + w); a.el.rotation.set(p['el' + n][0] - w, p['el' + n][1], p['el' + n][2]); a.wr.rotation.set(p['wr' + n][0] + w * 2, p['wr' + n][1], p['wr' + n][2]); a.fingers.forEach((f, i) => { f.rotation.x = p.curl + Math.sin(t * 5.2 + i * 1.3 + s) * 0.12; }); a.th.rotation.x = p.curl * 0.8; }
      neck.rotation.set(...look); hMin.rotation.z = hands !== null ? hands : -t * 5.2 * spin; hHour.rotation.z = hands !== null ? hands + 2.1 : -t * 0.9 * spin; halo.rotation.z = t * 0.35 * spin; const j = 0.9 + 0.1 * Math.sin(t * 23);
      fm.color.setScalar(1.7 * glow * j); eyes.forEach((e) => { e.scale.y = Math.max(0.04, blink); e.material.color.setRGB(7 * glow * j, 2.4 * glow * j, 0.6 * glow); }); mouth.scale.set(1 + open * 0.12, 0.35 + open * 2.0, 1); mouthM.color.setRGB(5 * glow - eat * 4.2, 1.0 * glow + eat * 0.9, 0.5 * glow + eat * 2.4); mouthIn.color.setRGB(0.02 + eat * 0.03, eat * 0.28, 0.01 + eat * 0.8);
      core.material.opacity = Math.min(1, eat * 0.5); core.visible = eat > 0.01; const cs = 3.5 + eat * 2.5 + Math.sin(t * 7) * 0.4; core.scale.set(cs, cs, 1); eyeGlow.material.opacity = 0.32 * glow * j; light.intensity = 105 * glow * j;
      bits.forEach((b) => { const u = b.userData, a = u.a + t * u.s; b.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * u.s * 2 + u.a) * 0.5, Math.sin(a) * u.r * 0.8); b.rotation.set(t * u.s * 2, t * u.s, 0); });
    } };
}

// ---------- time threads: blue ribbons of stolen time from people to the monster's mouth ----------
export function timeThreads(scene, count, { color = [0.35, 0.95, 2.6], width = 0.42 } = {}) {
  const N = 56, items = [], pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = []; for (let i = 0; i <= N; i++) for (let s = 0; s < 2; s++) { uv.set([i / N, s], (i * 2 + s) * 2); } for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  for (let i = 0; i < count; i++) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, c: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3() }, t: { value: 0 }, head: { value: 0 }, tail: { value: 0 }, w: { value: width }, col: { value: new THREE.Color(...color) }, k: { value: 1 }, ph: { value: i * 1.7 }, dir: { value: 1 } },
      vertexShader: `uniform vec3 a, b, c, d; uniform float t, w, ph; varying vec2 vU; vec3 bz(float s){ float q = 1.0 - s; vec3 p = q*q*q*a + 3.0*q*q*s*b + 3.0*q*s*s*c + s*s*s*d; float e = s * (1.0 - s) * 4.0; p += vec3(sin(s * 9.0 + t * 2.3 + ph), cos(s * 7.0 + t * 1.9 + ph * 2.0), sin(s * 8.0 - t * 2.0 + ph)) * 0.45 * e; return p; }
        void main(){ vU = uv; float s = uv.x; vec3 p = bz(s), q = bz(min(1.0, s + 0.01)) - bz(max(0.0, s - 0.01)); vec4 vp = viewMatrix * vec4(p, 1.0); vec3 tv = mat3(viewMatrix) * q; vec2 n = normalize(vec2(-tv.y, tv.x) + 1e-5); vp.xy += n * (uv.y - 0.5) * 2.0 * w * (0.55 + 0.45 * sin(s * 20.0 - t * 9.0 + ph)) * (1.15 - 0.85 * s); gl_Position = projectionMatrix * vp; }`,
      fragmentShader: `uniform float t, head, tail, k, ph, dir; uniform vec3 col; varying vec2 vU; void main(){ float x = abs(vU.y - 0.5) * 2.0, s = vU.x; float on = smoothstep(head, head - 0.06, s) * smoothstep(tail - 0.03, tail + 0.03, s); on *= 1.0 - 0.9 * smoothstep(0.7, 1.0, s); if (on <= 0.0) discard;
        float core = exp(-x * x * 26.0), glow = exp(-x * x * 4.5) * (1.0 - x); float p = 0.5 + 0.5 * sin(s * 34.0 - t * 15.0 * dir + ph * 3.0); vec3 c = col * (glow * 0.9 + core * 1.3 * p) + vec3(1.0, 1.4, 1.8) * core * p * p * 1.4; gl_FragColor = vec4(c * on * k, 1.0); }` });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh); items.push({ mesh, u: m.uniforms });
  }
  const mid = new THREE.Vector3();
  return { items, set(i, from, to, t, { head = 1, tail = 0, k = 1, lift = 5, dir = 1, side = 0 } = {}) { const { mesh, u } = items[i]; mesh.visible = head > 0.001 && k > 0.001; if (!mesh.visible) return; u.a.value.copy(from); u.d.value.copy(to); mid.lerpVectors(from, to, 0.3); u.b.value.set(mid.x + side, Math.max(from.y, to.y * 0.4) + lift, mid.z); mid.lerpVectors(from, to, 0.75); u.c.value.set(mid.x - side * 0.5, mid.y + lift * 0.35, mid.z); u.t.value = t; u.head.value = head * 1.06; u.tail.value = tail - 0.03; u.k.value = k; u.dir.value = dir; } };
}

// ---------- ice cream ----------
export function createIceCream() {
  const cone = new THREE.Group(), cm = T.mat(0xe0a050, { rough: 0.8 }), cd = T.mat(0xb87430, { rough: 0.85 }); const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 12), cm); c1.rotation.x = Math.PI; c1.position.y = -0.42; const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.16, 12), cd); c2.position.y = 0.08; cone.add(c1, c2); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.27 - i * 0.065, 0.014, 4, 12), cd); b.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); b.position.y = -0.1 - i * 0.2; cone.add(b); }
  const BITES = [[0.16, 0.27, 0.45, 0.36], [-0.16, 0.42, 0.36, 0.26], [0.42, 0.33, 0.22, 0.25], [0.12, 0.52, 0.2, 0.24]];                       // x, y, z, radius of each bite
  const mk = (bite) => { const g = new THREE.SphereGeometry(0.46, 64, 44), p = g.attributes.position, v = new THREE.Vector3(), col = new Float32Array(p.count * 3), c = new THREE.Color(), base = new THREE.Color(0xff86b4), inner = new THREE.Color(0xffc4da);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const a = Math.atan2(v.z, v.x); let r0 = 0.46 + Math.sin(v.x * 9) * Math.cos(v.z * 8 + v.y * 5) * 0.012 + Math.sin(v.y * 22 + a * 2) * 0.004, cut = false;
      if (bite) for (const [x, y, z, R] of BITES) { const b = v.x * x + v.y * y + v.z * z, q = b * b - (x * x + y * y + z * z - R * R); if (q > 0 && b > 0) { const t = b - Math.sqrt(q); if (t < r0) { r0 = Math.max(0.05, t); cut = true; } } }
      v.multiplyScalar(r0); if (v.y < -0.16) { const k = Math.min(1, (-0.16 - v.y) / 0.1); v.x *= 1 + k * (0.1 + 0.07 * Math.sin(a * 6)); v.z *= 1 + k * (0.1 + 0.07 * Math.sin(a * 6)); v.y = Math.max(v.y, -0.31 + 0.03 * Math.sin(a * 7)); }
      c.copy(cut ? inner : base); p.setXYZ(i, v.x, v.y, v.z); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x3a1020, emissiveIntensity: 0.4 })); m.castShadow = true;
    const G = new THREE.Group(); G.add(m); const r = rng(4), sc = [0xffffff, 0x6ad0ff, 0xffe05a, 0x8a5ae0]; for (let i = 0; i < 20; i++) { const a = r() * 6.28, y = 0.06 + r() * 0.34, h = Math.sqrt(Math.max(0, 0.2116 - y * y)), q = new THREE.Vector3(Math.cos(a) * h, y, Math.sin(a) * h); if (bite && BITES.some(([x, y2, z, R]) => q.distanceTo(new THREE.Vector3(x, y2, z)) < R * 1.1)) continue; const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 2, 5), T.mat(sc[i % 4], { rough: 0.5 })); s.position.copy(q).multiplyScalar(1.01); s.rotation.set(r() * 3, r() * 3, r() * 3); G.add(s); } return G; };
  const full = mk(false), bitten = mk(true); return { cone, full, bitten };
}
export const createKid = () => createPerson({ seed: 21, kid: true, detail: true, female: false, skin: 0xffd3b0, hair: 'short', hairColor: 0x8a4a24, hat: 'beanie', top: 'puffer', topColor: 0xffb52e, accent: 0xe8483c, bottomColor: 0x3a5aa0, shoes: 0xe8483c, scarf: true, gloves: false, scale: 1.12 });
