// Fireworks and confetti for the Toon World. Every particle is a pure function of a time you pass in, so a burst can be
// frozen in mid-air, run in slow motion, or run backwards just by changing that time.
//   const fw = fireworks(scene, { bursts: [{ t: 1, at: [0, 150, -200], r: 40, color: 0xff5a6a, rise: 1.2 }, ...] });
//   fw.update(localTime);           // fw.light(localTime) -> { color, k } to tint the scene lights
import * as THREE from 'three';
import { rng } from './stage.js';

const VERT = `attribute vec4 aDir; attribute vec4 aCol; attribute vec3 aAt; attribute vec4 aB;  // aDir = direction, speed ; aCol = colour, seed ; aB = start, trail index, type, life
  uniform float uT, uPx; varying vec3 vC; varying float vA;
  void main(){ float tau = uT - aB.x - aB.y; float life = aB.w; vec3 p = aAt; float a = 0.0, s = 1.0;
    if (tau > 0.0 && tau < life) {
      float k = 1.9, e = (1.0 - exp(-k * tau)) / k; p += aDir.xyz * aDir.w * e; p.y -= 3.4 * tau * tau * (aDir.w / 60.0 + 0.25);
      float f = tau / life; a = smoothstep(1.0, 0.45, f) * exp(-aB.y * 9.0) * smoothstep(0.0, 0.03, tau);
      float tw = 0.62 + 0.38 * sin(tau * 26.0 + aCol.w * 40.0); a *= mix(1.0, tw, smoothstep(0.35, 0.8, f)); s = mix(1.15, 0.55, f) * (1.0 - aB.y * 1.6); }
    vC = mix(vec3(1.0, 0.96, 0.86), aCol.rgb, clamp(tau * 5.0 + aB.y * 6.0, 0.0, 1.0)); vA = a;
    vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = a > 0.003 ? clamp(uPx * aB.z * s / -mv.z, 1.5, uPx * 0.028) : 0.0;
    if (a <= 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = `varying vec3 vC; varying float vA; uniform float uK; void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; if (d > 1.0) discard; float g = pow(1.0 - d, 1.6);
    gl_FragColor = vec4(vC * (2.4 + 5.0 * pow(1.0 - d, 8.0)) * uK, 1.0) * g * vA; }`;

export function fireworks(scene, { bursts, sparks = 130, trail = 7, seed = 5, pixelHeight = 1920, size = 1.5 } = {}) {
  const r = rng(seed), N = bursts.reduce((a, b) => a + (b.n ?? sparks) * trail + 40, 0);
  const at = new Float32Array(N * 3), dir = new Float32Array(N * 4), col = new Float32Array(N * 4), bb = new Float32Array(N * 4); let i = 0;
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  const add = (p, d, sp, c, sd, t0, tr, sz, life) => { at.set(p, i * 3); dir.set([...d, sp], i * 4); col.set([c.r, c.g, c.b, sd], i * 4); bb.set([t0, tr, sz, life], i * 4); i++; };
  for (const b of bursts) {
    const n = b.n ?? sparks, R = b.r ?? 36, life = b.life ?? 2.6; c1.set(b.color ?? 0xff5a6a); c2.set(b.color2 ?? b.color ?? 0xffd070);
    for (let s = 0; s < n; s++) {
      const y = 1 - 2 * (s + 0.5) / n, a = s * 2.39996 + r() * 0.25, h = Math.sqrt(1 - y * y); let d = [Math.cos(a) * h, y, Math.sin(a) * h], sp = R * 1.9 * (0.86 + r() * 0.28);
      if (b.kind === 'ring') { const q = s / n * 6.283; d = [Math.cos(q), Math.sin(q) * 0.42, Math.sin(q) * 0.9]; sp = R * 1.9; }
      if (b.kind === 'willow') sp *= 0.62 + r() * 0.5;
      const inner = s % 3 === 0, c = inner ? c2 : c1, sd = r(); if (inner && b.kind !== 'ring') sp *= 0.6;
      for (let k = 0; k < trail; k++) add(b.at, d, sp, c, sd, b.t, k * (b.kind === 'willow' ? 0.05 : 0.026), size, life * (0.8 + r() * 0.2));
    }
    // the rocket going up: a short streak that ends at the burst point
    const up = b.rise ?? 1.0; c1.set(0xffe2a0);
    for (let k = 0; k < 40; k++) add([b.at[0], b.at[1], b.at[2]], [0, 0, 0], 0, c1, r(), -1e6, 0, size * 0.8, 1);
    b._up = up; b._i = i - 40;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(at.slice(), 3));
  geo.setAttribute('aAt', new THREE.BufferAttribute(at, 3)); geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 4)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aB', new THREE.BufferAttribute(bb, 4));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uPx: { value: pixelHeight }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
  const mix = new THREE.Color(), tmp = new THREE.Color();
  return {
    points: pts, bursts, uniforms: m.uniforms,
    update(t) {
      m.uniforms.uT.value = t; m.uniforms.uPx.value = pixelHeight;
      for (const b of bursts) {                                                                                 // rockets
        const k = (t - (b.t - b._up)) / b._up;
        for (let s = 0; s < 40; s++) { const j = b._i + s, q = k - s * 0.012, on = k > 0 && k < 1 && q > 0; bb[j * 4] = on ? t - 0.12 : -1e6; bb[j * 4 + 1] = 0; bb[j * 4 + 3] = 4 / (1 + s * 0.05);
          const e = 1 - (1 - q) * (1 - q); at[j * 3] = b.at[0] + Math.sin(q * 9) * 0.6 - (1 - e) * (b.lean ?? 6); at[j * 3 + 1] = b.at[1] * e; at[j * 3 + 2] = b.at[2]; bb[j * 4 + 2] = size * 0.9 * (1 - s / 44); }
      }
      geo.attributes.aB.needsUpdate = true; geo.attributes.aAt.needsUpdate = true;
    },
    // colour of the light the bursts throw on the town at time t
    light(t) { mix.setRGB(0, 0, 0); let k = 0; for (const b of bursts) { const a = t - b.t; if (a < 0 || a > (b.life ?? 2.6)) continue; const w = Math.exp(-a * 1.7) * smooth(a * 14); mix.add(tmp.set(b.color ?? 0xff5a6a).multiplyScalar(w)); k += w; } if (k > 0) mix.multiplyScalar(1 / k); return { color: mix, k: Math.min(1.6, k) }; },
  };
}
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// Paper confetti tumbling down inside a box. update(t): t runs, stops or reverses like any other time here.
export function confetti(scene, { count = 420, center = [0, 0, 0], area = [70, 60], height = 34, seed = 8, size = 0.42, start = 0, colors = [0xff5a5a, 0xffd23e, 0x4ad0ff, 0x7ae06a, 0xff8ad0, 0xffffff, 0xa07cff] } = {}) {
  const r = rng(seed), geo = new THREE.PlaneGeometry(size, size * 0.62), m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x333333 }), count);
  const P = [], c = new THREE.Color(); for (let i = 0; i < count; i++) { P.push([(r() - 0.5) * area[0], r(), (r() - 0.5) * area[1], r() * 6.28, 1.6 + r() * 2.2, 2 + r() * 5, r()]); m.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)])); }
  m.frustumCulled = false; scene.add(m); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  return { mesh: m, items: P, update(t, { override } = {}) {
    const tt = t - start;
    for (let i = 0; i < count; i++) {
      const p = P[i]; if (tt < 0) { m.setMatrixAt(i, zero); continue; }
      const burst = Math.min(1, tt * 2.4), y = height * (0.25 + 0.75 * p[1]) * (1 - (1 - burst) * (1 - burst)) - Math.max(0, tt - 0.3) * p[4];
      const yy = y < 0.12 ? 0.12 : y, land = y < 0.12;
      v.set(center[0] + p[0] * (0.55 + 0.45 * burst) + (land ? 0 : Math.sin(tt * 1.4 + p[3]) * 0.9), center[1] + yy, center[2] + p[2] * (0.55 + 0.45 * burst) + (land ? 0 : Math.cos(tt * 1.1 + p[3]) * 0.9));
      e.set(land ? -Math.PI / 2 : tt * p[5] + p[3], p[3] * 2, land ? 0 : tt * p[5] * 0.7); q.setFromEuler(e); m.setMatrixAt(i, M.compose(v, q, s));
      if (override) override(i, v, m, M);
    }
    m.instanceMatrix.needsUpdate = true;
  } };
}
