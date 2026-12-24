// Gold coins (Toon World style): a river of coins that flies along a path, and a rain of coins that bounces on the ground.
//   const coins = goldCoins(scene, { river: { path: [[x, y, z], ...], start: 2.0, speed: 34 }, rain: { from: 1.5, to: 6, area: [-20, 20, -24, 12] } });
//   coins.update(t, { river: true, rain: true });
// Every coin is a pure function of t, so time can stop, slow down or run backwards like everything else in the engine.
import * as THREE from 'three';
import { rng } from './stage.js';
const PI = Math.PI, clamp01 = (x) => Math.max(0, Math.min(1, x));

function face() {                                                          // the two flat sides: a rim and a baht sign, drawn as if pressed into the metal
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(96, 84, 8, 128, 128, 132);
  gr.addColorStop(0, '#fff8c8'); gr.addColorStop(0.45, '#ffe25e'); gr.addColorStop(1, '#fbbe2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const ring = (r, w, col, d = 0) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(128 + d, 128 + d, r, 0, 7); g.stroke(); }; ring(100, 9, '#b9690a', 2); ring(100, 5, '#fff0a6', -2);
  g.font = 'bold 158px Loma, "Noto Sans Thai", "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b9690a'; g.fillText('฿', 133, 143); g.fillStyle = '#fff4c2'; g.fillText('฿', 127, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function goldCoins(scene, { river = null, rain = null, radius = 0.5, glow = 0.3, seed = 21, ground = 0, keepOut = [] } = {}) {
  const r = rng(seed), tex = face(), nR = river ? river.count ?? 340 : 0, nD = rain ? rain.count ?? 420 : 0, N = nR + nD;
  const flat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.1, emissive: 0xffcc30, emissiveMap: tex, emissiveIntensity: glow }), rim = new THREE.MeshStandardMaterial({ color: 0xffc935, roughness: 0.55, metalness: 0.1, emissive: 0xe89a10, emissiveIntensity: glow });
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius, radius * 0.27, 24), [rim, flat, flat], N); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), zero = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(), L = [];
  const spin = () => { const a = r() * 2 * PI; return { ax: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), w: (5 + r() * 8) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, yaw: r() * 6.28, k: 0.84 + r() * 0.3 }; };
  let lut = null, len = 0, step = 0;
  if (river) {
    const cv = new THREE.CatmullRomCurve3(river.path.map((a) => new THREE.Vector3(...a)), false, 'centripetal'); cv.arcLengthDivisions = 800; lut = cv.getSpacedPoints(600); len = cv.getLength(); step = len / 600;
    const flow = river.flow ?? 90, wide = river.wide ?? [2.2, 0.8];                                                   // coins per second; how thick the river is at its start and its end
    for (let i = 0; i < nR; i++) { let v; do v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1); const c = spin(); c.k *= river.size ?? 0.8; L.push({ kind: 0, t0: river.start + i / flow + (r() - 0.5) * 0.05, off: v, wide, ...c }); }
  }
  if (rain) {
    const [x0, x1, z0, z1] = rain.area, h = rain.height ?? 34, hit = (x, z) => keepOut.some(([a, b, c]) => Math.hypot(x - a, z - b) < c);
    for (let i = 0; i < nD; i++) { let x, z, n = 0; do { x = x0 + r() * (x1 - x0); z = z0 + r() * (z1 - z0); } while (hit(x, z) && n++ < 60); const v = 15 + r() * 6, y0 = h * (0.9 + 0.2 * r()); L.push({ kind: 1, x, z, y0, v, t0: rain.from + (rain.to - rain.from) * Math.pow((i + r()) / nD, rain.ease ?? 1), land: y0 / v, hop: 0.7 + r() * 1.1, ...spin() }); }
  }
  const put = (i, c, ang, bright) => { q.setFromAxisAngle(c.ax, ang); q2.setFromAxisAngle(up, c.yaw); q.multiply(q2); mesh.setMatrixAt(i, M.compose(p, q, s.setScalar(c.k))); const g = Math.pow(Math.abs(Math.cos(ang * 0.5 + c.yaw)), 26) * bright; mesh.setColorAt(i, col.setRGB(1 + 0.7 * g, 1 + 0.55 * g, 1 + 0.2 * g)); };
  // a coin on the ground: two small bounces, then it lies flat
  const settle = (c, u, x, z, a0) => { const d1 = 0.26 + 0.14 * c.hop, d2 = d1 * 0.5, k1 = u / d1, k2 = (u - d1) / d2, end = Math.round((a0 + c.w * (d1 + d2)) / PI) * PI, k = clamp01(u / (d1 + d2)); p.set(x + Math.cos(c.yaw) * 0.9 * c.hop * k, ground + 0.1 + (k1 < 1 ? 4 * c.hop * k1 * (1 - k1) : k2 < 1 ? c.hop * k2 * (1 - k2) : 0), z + Math.sin(c.yaw) * 0.9 * c.hop * k); return a0 + (end - a0) * k; };
  for (let i = 0; i < N; i++) mesh.setColorAt(i, col.setRGB(1, 1, 1));
  return { mesh, coins: L, length: len, update(t, { river: rv = true, rain: rn = true } = {}) {
    for (let i = 0; i < N; i++) {
      const c = L[i], u = t - c.t0; if (u < 0 || !(c.kind ? rn : rv)) { mesh.setMatrixAt(i, zero); continue; }
      if (c.kind === 0) {
        const d = u * river.speed, a = c.ph + c.w * u;
        if (d < len) { const k = d / step, j = Math.floor(k), f = k - j, w = c.wide[0] + (c.wide[1] - c.wide[0]) * clamp01(d / len * 1.5); p.lerpVectors(lut[j], lut[Math.min(600, j + 1)], f).addScaledVector(c.off, w); put(i, c, a, 1); continue; }
        const e = lut[600], v = (d - len) / river.speed, y = e.y + c.off.y + 11 * v - 17 * v * v, x = e.x + c.off.x * (1 + 9 * v), z = e.z + c.off.z * (1 + 9 * v); if (y < -1) { mesh.setMatrixAt(i, zero); continue; } p.set(x, y, z); put(i, c, a, 1); continue;   // the end of the river sprays out like a fountain
      }
      if (u < c.land) { p.set(c.x, ground + 0.1 + c.y0 - c.v * u, c.z); put(i, c, c.ph + c.w * u, 1); } else put(i, c, settle(c, u - c.land, c.x, c.z, c.ph + c.w * c.land), 0.35 * Math.max(0, 1 - (u - c.land)));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  } };
}
