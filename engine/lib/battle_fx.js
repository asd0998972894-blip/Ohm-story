// Battle effects + fight HUD for Spin Battle v2 (first used in EP3). Everything is a pure function of time.
//   createLightPool / muteKitLights : a few shared lights instead of one per kit (each light slows every frame down)
//   createPuffs, createDebris       : timed bursts of smoke / steam / sparks / slime drops / stones
//   createFlame, createFireball, createShout, createSpikes, createSwoosh, createScratch, createShards, createMouth
//   createHpPanel, createDamage, createSpeedLines, createClawSlash : 2D overlay
import * as THREE from 'three';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';
import { createParticles, glowSprite } from './forms.js';
import { textCanvas, popScale, roundRect, THAI_FONT } from './hud.js';
import { V, std, rockGeo, lookQuat } from './forms_v2.js';

const TAU = Math.PI * 2;
export function createLightPool(scene, n = 2) {
  const L = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 18, 1.4); l.userData.pool = true; scene.add(l); return l; });
  return { set(i, pos, color, intensity, dist = 18) { const l = L[i]; l.position.copy(pos); l.color.set(color); l.intensity = Math.max(0, intensity); l.distance = dist; }, off() { for (const l of L) l.intensity = 0; } };
}
export function muteKitLights(scene) { scene.traverse((o) => { if (o.isPointLight && !o.userData.pool) o.visible = false; }); }

// ---------------------------------------------------------------- timed particle bursts
// add({ t, n, at: Vector3 | (t) => Vector3, dur, life, r, spread, v: [x,y,z], grav, drag, size: [from, to], color, color2, alpha, floor, flat })
export function createPuffs(scene, count, { soft = true, seed = 1 } = {}) {
  const P = createParticles(scene, count, { soft }), evs = [], c = new THREE.Color(), c2 = new THREE.Color(), r = rng(seed * 31 + 7);
  function add(e) { const o = { dur: 0, life: 1.2, r: 0.3, spread: 2, v: [0, 0, 0], grav: 0, drag: 2, size: [0.6, 1.6], alpha: 0.5, color: 0xffffff, ...e }; o.q = Array.from({ length: o.n ?? 30 }, () => [r(), r(), r(), r(), r(), r()]); evs.push(o); return o; }
  function update(t) {
    let i = 0;
    for (const e of evs) {
      if (t < e.t || t > e.t + e.dur + e.life) continue;
      c.set(e.color); c2.set(e.color2 ?? e.color);
      for (const q of e.q) {
        if (i >= count) break;
        const te = e.t + q[0] * e.dur, L = e.life * (0.6 + 0.4 * q[1]), a = t - te; if (a < 0 || a > L) continue;
        const k = a / L, b = typeof e.at === 'function' ? e.at(te) : e.at, th = q[2] * TAU, u = e.flat ? q[3] * 0.25 : q[3] * 2 - 1, s = Math.sqrt(Math.max(0, 1 - u * u)), d = (1 - Math.exp(-a * e.drag)) / e.drag, sp = e.spread * (0.35 + 0.65 * q[4]);
        const x = b.x + Math.cos(th) * s * (e.r + sp * d) + e.v[0] * d, z = b.z + Math.sin(th) * s * (e.r + sp * d) + e.v[2] * d; let y = b.y + u * (e.r + sp * d) + e.v[1] * d - 0.5 * e.grav * a * a; if (e.floor != null) y = Math.max(e.floor, y);
        P.set(i++, x, y, z, lerp(e.size[0], e.size[1], k) * (0.7 + 0.6 * q[5]), e.alpha * (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9), c.clone().lerp(c2, q[5] * 0.6 + k * 0.4));
      }
    }
    for (; i < count; i++) P.hide(i); P.commit();
  }
  return { add, update };
}
// stones / shards that fly, bounce and lie on the floor. add({ t, n, at, speed, up, size: [a, b], life, floor, dir: [x,z] push })
export function createDebris(scene, count, { geo = rockGeo(4), mat = std(0x7a7068, { rough: 0.95, flat: true }), seed = 2 } = {}) {
  const inst = new THREE.InstancedMesh(geo, mat, count), evs = [], r = rng(seed * 53 + 11), o = new THREE.Object3D(); inst.castShadow = true; inst.frustumCulled = false; scene.add(inst);
  function add(e) { const x = { speed: 6, up: 7, size: [0.12, 0.4], life: 2.2, floor: 0.3, dir: [0, 0], r: 0.4, slow: 1, ...e }; x.q = Array.from({ length: x.n ?? 16 }, () => [r(), r(), r(), r(), r(), r()]); evs.push(x); return x; }
  function update(t) {
    let i = 0;
    for (const e of evs) {
      const a = (t - e.t) * e.slow; if (a < 0 || t > e.t + e.life) continue;
      for (const q of e.q) {
        if (i >= count) break; const th = q[0] * TAU, sp = e.speed * (0.3 + 0.7 * q[1]), up = e.up * (0.4 + 0.6 * q[2]), y0 = e.at.y + (e.tall ? q[5] * e.tall : 0), land = (up + Math.sqrt(up * up + 2 * 13 * Math.max(0, y0 - e.floor))) / 13, h = Math.min(a, land), a2 = Math.max(0, a - land), b = Math.max(0, 1 - a2 * 2.5) * 0.35;
        const go = h + (1 - Math.exp(-a2 * 4)) * 0.12, sz = lerp(e.size[0], e.size[1], q[3]) * Math.min(1, (e.t + e.life - t) * 4);
        o.position.set(e.at.x + Math.cos(th) * (e.r + sp * go) + e.dir[0] * go, Math.max(e.floor + sz * 0.4, y0 + up * h - 6.5 * h * h) + (a2 > 0 ? Math.abs(Math.sin(a2 * 9)) * b : 0), e.at.z + Math.sin(th) * (e.r + sp * go) + e.dir[1] * go);
        o.rotation.set(q[4] * 6 + go * 9, q[5] * 6 + go * 7, q[1] * 6); o.scale.set(sz, sz * (0.6 + q[4] * 0.6), sz); o.updateMatrix(); inst.setMatrixAt(i++, o.matrix);
      }
    }
    o.scale.setScalar(0); o.updateMatrix(); for (let j = i; j < count; j++) inst.setMatrixAt(j, o.matrix); inst.instanceMatrix.needsUpdate = true; inst.visible = i > 0;
  }
  return { add, update };
}

// ---------------------------------------------------------------- fire
export function createFlame(scene, count = 300, seed = 3) {
  const P = createParticles(scene, count), r = rng(seed), q = Array.from({ length: count }, () => [r(), r(), r(), r()]), c = new THREE.Color(), c2 = new THREE.Color(), dir = V(), sx = V(), sy = V(), p = V();
  // a cone of fire from `from` to `to`. k = strength 0..1, width = thickness. It splashes outward where it hits.
  return { update(t, from, to, k, { width = 1, splash = 1 } = {}) {
    if (k <= 0.01) { for (let i = 0; i < count; i++) P.hide(i); P.commit(); return; }
    dir.copy(to).sub(from); const len = dir.length(); dir.normalize(); sx.set(dir.z, 0, -dir.x).normalize(); sy.copy(sx).cross(dir).normalize();
    q.forEach(([a, b, d, e], i) => {
      const u = (t * (1.6 + b * 0.7) + a) % 1.18, hit = Math.max(0, u - 1) / 0.18, uu = Math.min(1, u), th = d * TAU + t * 3, R = (0.12 + uu * 0.75) * width * Math.sqrt(e) + hit * 3.2 * splash * width;
      p.copy(from).addScaledVector(dir, uu * len - hit * 0.8).addScaledVector(sx, Math.cos(th) * R).addScaledVector(sy, Math.sin(th) * R); p.y += uu * uu * 0.3 + hit * 0.8;
      c.set(0xfff0b0); c2.set(uu < 0.45 ? 0xffa21e : e < 0.5 ? 0xff5a10 : 0xe0260a); c.lerp(c2, clamp01(uu * 2.2 + e * 0.3));
      P.set(i, p.x, p.y, p.z, (0.45 + uu * 1.5) * width * (0.7 + b * 0.6) * (1 - hit * 0.5), k * (0.85 - hit * 0.7), c);
    }); P.commit();
  } };
}
export function createFireball(scene, { count = 170, seed = 12 } = {}) {
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, toneMapped: false, vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec3 vP; varying vec3 vN;
      float w(vec3 p){ return sin(p.x * 4.0 + t * 5.0 + sin(p.y * 5.0 - t * 3.0)) * sin(p.y * 4.6 - t * 7.0) * sin(p.z * 4.2 + t * 4.0 + p.x * 2.0); }
      void main(){ float n = w(vP) * 0.6 + w(vP * 2.1 + 3.0) * 0.4; float f = clamp(vN.z, 0.0, 1.0); vec3 c = mix(vec3(1.05, 0.13, 0.01), vec3(1.55, 0.72, 0.12), smoothstep(-0.3, 0.6, n + f * 0.25)); c = mix(vec3(0.9, 0.07, 0.01), c, smoothstep(0.0, 0.6, f)); gl_FragColor = vec4(c, 1.0); }` });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), m), halo = glowSprite(0xff6a1a, 1); scene.add(core, halo);
  const P = createParticles(scene, count), r = rng(seed), q = Array.from({ length: count }, () => [r(), r(), r(), r()]), c = new THREE.Color();
  return { set(t, pos, R, k = 1, vel = V(0, 0, 0)) {
    const on = k > 0.01 && R > 0.01; core.visible = halo.visible = on; if (!on) { for (let i = 0; i < count; i++) P.hide(i); P.commit(); return; }
    m.uniforms.t.value = t; core.position.copy(pos); core.scale.setScalar(R * (1 + Math.sin(t * 23) * 0.03)); core.rotation.set(t * 1.3, t * 1.9, 0); halo.position.copy(pos); halo.scale.setScalar(R * 4.4 * k); halo.material.opacity = 0.32 * k;
    q.forEach(([a, b, d, e], i) => { const age = (t * (1.3 + b) + a) % 1, th = d * TAU + t * 2, u = e * 2 - 1, s = Math.sqrt(1 - u * u); c.set(age < 0.3 ? 0xffe08a : b < 0.5 ? 0xff7a18 : 0xff3a0c);
      P.set(i, pos.x + Math.cos(th) * s * R * (1 + age * 0.25) - vel.x * age, pos.y + u * R + age * R * 1.3 - vel.y * age, pos.z + Math.sin(th) * s * R * (1 + age * 0.25) - vel.z * age, R * (0.6 * (1 - age) + 0.1), k * (1 - age) * 0.5, c); }); P.commit();
  } };
}

// ---------------------------------------------------------------- the shout: rings of sound flying out of a mouth
export function createShout(scene, { n = 8, color = 0xff6a34 } = {}) {
  const geo = new THREE.BufferGeometry(), v = [], ix = [], N = 72; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, w = 1; for (const R of [0.88, 1]) v.push(Math.cos(a) * R * w, Math.sin(a) * R * w, 0); if (i < N) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(ix);
  const rings = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 6; scene.add(m); return m; });
  return { set(t, from, dir, k, { len = 18, r0 = 0.4, r1 = 6, speed = 1.7 } = {}) { const q = lookQuat(dir); rings.forEach((m, i) => { const u = (t * speed + i / n) % 1; m.visible = k > 0.01; m.position.copy(from).addScaledVector(dir, len * u); m.quaternion.copy(q); m.rotateZ(i + t * 2); m.scale.setScalar(lerp(r0, r1, u) * (1 + Math.sin(t * 50 + i * 2) * 0.02)); m.material.opacity = k * 0.62 * Math.pow(Math.sin(Math.PI * u), 0.6); }); } };
}
// open shouting mouth with fangs in front of the painted mouth. set(open 0..1, glow 0..1 for fire breath)
export function createMouth(fighter, { y = 0.3, z = 0.765 } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const g = c.getContext('2d');
  roundRect(g, 10, 10, 236, 180, 70); g.fillStyle = '#3a0608'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#1a0304'; g.stroke(); g.save(); g.clip(); g.fillStyle = '#c23a4a'; g.beginPath(); g.ellipse(128, 176, 74, 44, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(40, 10, 176, 26);
  for (const x of [62, 194]) { g.beginPath(); g.moveTo(x - 20, 30); g.lineTo(x + 20, 30); g.lineTo(x, 82); g.fill(); } g.restore();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.56), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); m.position.set(0, y, z); fighter.joints.head.add(m);
  const gl = glowSprite(0xff8a20, 0.9); gl.position.set(0, y, z + 0.12); fighter.joints.head.add(gl);
  return { set(open, glow = 0) { m.visible = open > 0.02; m.scale.set(0.7 + open * 0.3, Math.max(0.01, open), 1); gl.visible = glow > 0.02; gl.material.opacity = glow; gl.scale.setScalar(0.5 + glow * 0.9); }, at: () => fighter.joints.head.localToWorld(V(0, y, z + 0.1)) };
}

// ---------------------------------------------------------------- stone spikes bursting out of the ground
// list: [{ t, x, z, h, r, lean: [x, z], out }]
export function createSpikes(scene, list, { color = 0x8a7a62, floor = 0.3, seed = 8 } = {}) {
  const r = rng(seed), mat = std(color, { rough: 0.95, flat: true, emissive: 0x3a2a08, ei: 0.35 });
  const M = list.map((s) => { const geo = new THREE.CylinderGeometry(0.12, 1, 1, 6, 4), p = geo.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), q = seen[k] || (seen[k] = [0.8 + r() * 0.4, 0.8 + r() * 0.4]); p.setX(i, p.getX(i) * q[0]); p.setZ(i, p.getZ(i) * q[1]); } geo.translate(0, 0.5, 0); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(s.x, floor - 0.15, s.z); m.rotation.set((s.lean?.[1] ?? 0), r() * 6, -(s.lean?.[0] ?? 0)); scene.add(m); return { m, s }; });
  return { update(t) { for (const { m, s } of M) { const k = ease.back(clamp01((t - s.t) / 0.2)) * (s.out ? 1 - ease.in(clamp01((t - s.out) / 0.4)) : 1); m.visible = t > s.t && k > 0.01; m.scale.set(s.r * Math.min(1, k * 1.5), Math.max(0.01, s.h * k), s.r * Math.min(1, k * 1.5)); } } };
}

export function createGather(scene, { n = 46, seed = 31, color = 0x8f7c62 } = {}) {
  const r = rng(seed), inst = new THREE.InstancedMesh(rockGeo(seed), std(color, { rough: 0.95, flat: true, emissive: 0x4a3400, ei: 0.5 }), n), o = new THREE.Object3D(), q = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); inst.castShadow = true; inst.frustumCulled = false; scene.add(inst);
  // k 0..1: 0-0.45 lift off and hang in the air, 0.45-1 spiral into the body
  return { set(k, t, base, S = 1) { inst.visible = k > 0 && k < 1; if (!inst.visible) return; q.forEach(([a, b, c, d, e], i) => { const up = ease.out(clamp01(k / 0.4 - c * 0.3)), go = ease.in(clamp01((k - 0.42 - d * 0.25) / 0.33)), th = a * TAU + k * 2.4 + go * 3, R = lerp(3.2 + b * 4.6, 0.7, go) * S, y = lerp(up * (0.6 + d * 5.4), 1.2 + e * 5, go) * S; o.position.set(base.x + Math.cos(th) * R, base.y + y + Math.sin(t * 6 + i) * 0.12, base.z + Math.sin(th) * R); o.rotation.set(t * 3 + a * 6, t * 2 + b * 6, 0); o.scale.setScalar((0.14 + e * 0.38) * S * Math.min(1, up * 3) * (1 - clamp01((go - 0.85) / 0.15))); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true; } };
}

// ---------------------------------------------------------------- swing trail (a glowing arc) and small scratches
export function createSwoosh(scene, { color = 0xffe0b0 } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { head: { value: 0 }, len: { value: 1.6 }, op: { value: 0 }, col: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float head, len, op; uniform vec3 col; varying vec2 vP; void main(){ float a = atan(vP.y, vP.x), d = mod(head - a, 6.28318), r = length(vP); float k = (1.0 - d / len) * step(d, len) * smoothstep(0.5, 0.8, r) * smoothstep(1.0, 0.94, r); gl_FragColor = vec4(mix(col, vec3(1.6), k * 0.6) * k, k * op); }' });
  const g = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 64), m); g.renderOrder = 6; scene.add(g);
  // u 0..1 = swing progress (same as the bat); pos = fighter chest; ry = fighter facing; radius
  return { set(u, pos, ry, radius, op, { tilt = 0, color: cc = null } = {}) { g.visible = op > 0.01; if (!g.visible) return; if (cc != null) m.uniforms.col.value.set(cc); g.position.copy(pos); g.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); g.rotation.y = ry; g.rotation.x = -Math.PI / 2 + tilt; g.scale.setScalar(radius); m.uniforms.head.value = lerp(-Math.PI - 0.5, 0.4, u); m.uniforms.op.value = op; } };
}
function clawCanvas(w = 512, h = 512, col = '#ffffff', edge = '#ff9a2a') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let i = -1; i <= 1; i++) { const dx = i * w * 0.2; for (const [ww, cc] of [[w * 0.052, edge], [w * 0.026, col]]) { g.fillStyle = cc; g.beginPath(); g.moveTo(w * 0.68 + dx, h * 0.06); g.quadraticCurveTo(w * 0.52 + dx + ww, h * 0.5, w * 0.3 + dx, h * 0.94); g.quadraticCurveTo(w * 0.52 + dx - ww, h * 0.5, w * 0.68 + dx, h * 0.06); g.fill(); } }
  return c;
}
export function createScratch(scene) {
  const tx = new THREE.CanvasTexture(clawCanvas()); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); s.renderOrder = 8; scene.add(s);
  return { set(a, pos, size = 3) { s.visible = a >= 0 && a < 0.3; if (!s.visible) return; s.position.copy(pos); s.scale.setScalar(size * (0.7 + ease.out(clamp01(a / 0.1)) * 0.4)); s.material.opacity = 1 - clamp01((a - 0.1) / 0.2); } };
}
// black shell that breaks off a fighter (the "?" figure turning into a viewer)
export function createShards(scene, { n = 110, seed = 4 } = {}) {
  const r = rng(seed), geo = new THREE.TetrahedronGeometry(1, 0), inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x0a0814, roughness: 0.25, metalness: 0.4, emissive: 0x2a1a5a, emissiveIntensity: 0.6, flatShading: true }), n), o = new THREE.Object3D(); inst.castShadow = true; inst.frustumCulled = false; scene.add(inst);
  const q = Array.from({ length: n }, () => { const th = r() * TAU, y = r() * 6.6, R = y > 4.7 ? 1.0 : y > 2.4 ? 1.75 : 1.05; return { x: Math.cos(th) * R, y, z: Math.sin(th) * R * 0.7, vx: Math.cos(th) * (5 + r() * 9), vy: 1 + r() * 8, vz: Math.sin(th) * (5 + r() * 9), s: 0.16 + r() * 0.34, a: r() * 6, b: r() * 6, w: 4 + r() * 10 }; });
  return { set(a, base) { inst.visible = a > 0 && a < 2.2; if (!inst.visible) return; q.forEach((p, i) => { const d = (1 - Math.exp(-a * 1.6)) / 1.6; o.position.set(base.x + p.x + p.vx * d, Math.max(base.y + 0.1, base.y + p.y + p.vy * d - 6 * a * a), base.z + p.z + p.vz * d); o.rotation.set(p.a + a * p.w, p.b + a * p.w * 0.7, 0); o.scale.set(p.s * 1.5, p.s, p.s * 0.45).multiplyScalar(Math.max(0, 1 - Math.max(0, a - 1.5) / 0.7)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true; } };
}

// ---------------------------------------------------------------- impact star, ground shock ring, confetti, healing plus signs
export function createImpacts(scene, list) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(77); g.translate(128, 128);
  const star = (n, R0, R1, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? R0 * (0.8 + r() * 0.4) : R1 * (0.65 + r() * 0.35); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.fill(); };
  star(11, 44, 126, 'rgba(255,150,40,0.95)'); star(11, 34, 98, '#fff2c0'); star(9, 20, 52, '#ffffff');
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const S = list.map((e) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, rotation: e.t * 7, color: e.color ?? 0xffffff })); sp.renderOrder = 7; scene.add(sp); return { sp, e }; });
  return { update(t) { for (const { sp, e } of S) { const a = t - e.t, d = e.dur ?? 0.16; sp.visible = a >= 0 && a < d; if (!sp.visible) continue; sp.position.copy(e.at); sp.scale.setScalar(e.size * (0.6 + ease.out(clamp01(a / 0.05)) * 0.4 + a * 1.2)); sp.material.opacity = 1 - Math.pow(a / d, 3); } } };
}
export function createShockRings(scene, list) {
  const geo = new THREE.RingGeometry(0.78, 1, 64); geo.rotateX(-Math.PI / 2);
  const S = list.map((e) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: e.color ?? 0xffe0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 5; scene.add(m); return { m, e }; });
  return { update(t) { for (const { m, e } of S) { const a = (t - e.t) / (e.dur ?? 0.5); m.visible = a > 0 && a < 1; if (!m.visible) continue; m.position.copy(e.at); m.scale.setScalar(Math.max(0.01, e.r * ease.out(a))); m.material.opacity = (1 - a) * (e.alpha ?? 0.8); } } };
}
export function createConfetti(scene, { n = 190, seed = 9, area = 9, colors = [0x39ff88, 0xffd84a, 0xff5a6a, 0x4ac8ff, 0xffffff, 0xb070ff] } = {}) {
  const r = rng(seed), inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.32), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.12 }), n), o = new THREE.Object3D(), c = new THREE.Color(); inst.frustumCulled = false; scene.add(inst);
  const q = Array.from({ length: n }, (_, i) => { inst.setColorAt(i, c.set(colors[i % colors.length])); return [r(), r(), r(), r(), r(), r()]; });
  return { update(t, t0, base) { const a = t - t0; inst.visible = a > 0; if (!inst.visible) return; q.forEach(([x, z, v, p, w, d], i) => { const pop = i % 2 === 0, up = pop ? (9 + v * 9) * a - 7 * a * a : 0, fall = pop ? Math.min(up, 99) : 13 + v * 8 - a * (3 + w * 2.4), th = p * TAU, R = pop ? (1 - Math.exp(-a * 1.5)) * (2 + d * 7) : 0;
    const y = pop ? (a > (9 + v * 9) / 14 ? (9 + v * 9) ** 2 / 28 - (a - (9 + v * 9) / 14) * (2.4 + w * 2) : up) : fall; o.position.set(base.x + (pop ? Math.cos(th) * R : (x - 0.5) * area * 2) + Math.sin(a * 3 + p * 9) * 0.35, Math.max(base.y + 0.04, base.y + y), base.z + (pop ? Math.sin(th) * R : (z - 0.5) * area * 2)); o.rotation.set(a * (3 + w * 6) + p * 6, a * (2 + v * 5), p * 6); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true; } };
}
export function createPlus(scene, n = 14, color = '#6dff9a', seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#04381a'; g.fillRect(30, 8, 36, 80); g.fillRect(8, 30, 80, 36); g.fillStyle = color; g.fillRect(37, 15, 22, 66); g.fillRect(15, 37, 66, 22);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const r = rng(seed), q = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  const S = q.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.material.color.setScalar(1.25); scene.add(s); return s; });
  return { set(a, base, S0 = 1, dur = 0.9) { S.forEach((s, i) => { const [x, y, z, w] = q[i], b = (a - w * 0.3) / dur; s.visible = b > 0 && b < 1; if (!s.visible) return; const th = x * TAU, R = (1.3 + z * 0.9) * S0; s.position.set(base.x + Math.cos(th) * R, base.y + (0.8 + y * 3.4 + b * 2.2) * S0, base.z + Math.sin(th) * R); s.scale.setScalar(0.55 * S0 * Math.sin(Math.PI * Math.min(1, b * 1.1))); }); } };
}

// ================================================================ 2D overlay
// two health bars + round number. update(t, { l: { hp, lag }, r: { hp, lag }, round, show, eq, zoomR })
export function createHpPanel(hud, { left, right, y = 1690 } = {}) {
  const W = 1080, H = 250, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), item = hud.add(c, { x: 540, y, z: 6 }), tex = item.mesh.material.map;
  const BW = 440, BH = 54, BY = 116;
  function side(s, v, isL, t) {
    const x = isL ? 36 : W - 36 - BW, low = v.hp / s.max < 0.32 && v.hp > 0, fl = low && Math.sin(t * 16) > 0, sh = v.shake ? Math.sin(t * 95) * 9 * v.shake : 0; g.save(); g.translate(sh, 0);
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14; roundRect(g, x - 7, BY - 7, BW + 14, BH + 14, 24); g.fillStyle = '#0c0a18'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = fl ? '#ff4a3a' : '#ffffff'; g.stroke();
    g.save(); roundRect(g, x, BY, BW, BH, 18); g.clip(); g.fillStyle = '#2a2438'; g.fillRect(x, BY, BW, BH);
    const fill = (hp, col) => { const w = BW * clamp01(hp / s.max); g.fillStyle = col; g.fillRect(isL ? x + BW - w : x, BY, w, BH); };          // what is left hugs the middle, like a fighting game
    fill(Math.max(v.lag, v.hp), v.lag < v.hp - 0.5 ? s.b : '#fff3c4'); const gr = g.createLinearGradient(0, BY, 0, BY + BH); gr.addColorStop(0, fl ? '#ffd0c0' : s.a); gr.addColorStop(1, s.b); fill(v.lag < v.hp - 0.5 ? v.lag : v.hp, gr); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x, BY + 6, BW, 11); g.restore();
    const txt = (str, px, align, xx, yy, col) => { g.font = `bold ${px}px ${THAI_FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.24; g.strokeStyle = '#0c0a18'; g.strokeText(str, xx, yy); g.fillStyle = col; g.fillText(str, xx, yy); };
    txt(`${s.icon} ${s.name}`, 50, isL ? 'left' : 'right', isL ? x + 4 : x + BW - 4, BY - 42, '#ffffff'); txt(`${Math.round(v.shown)}`, 46, isL ? 'right' : 'left', isL ? x + BW - 14 : x + 14, BY + BH / 2 + 3, '#ffffff'); g.restore();
  }
  function update(t, { l, r, round = 1, show = 1, eq = 0, scale = 1, dy = 0 } = {}) {
    item.set({ y: y + (1 - show) * 330 + dy, scale, opacity: show > 0.01 ? 1 : 0 }); if (show <= 0.01) return; g.clearRect(0, 0, W, H); side(left, l, true, t); side(right, r, false, t);
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 12; g.beginPath(); g.arc(W / 2, BY + BH / 2, 53, 0, TAU); g.fillStyle = '#14101f'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 7; g.strokeStyle = eq > 0 ? '#ffffff' : '#ffc94a'; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (eq > 0) { g.font = `bold ${72 * (1 + 0.15 * Math.sin(t * 12))}px ${THAI_FONT}`; g.fillStyle = '#ffe14a'; g.fillText('=', W / 2, BY + BH / 2 + 2); } else { g.font = `bold 25px ${THAI_FONT}`; g.fillStyle = '#d8d0ea'; g.fillText('รอบ', W / 2, BY + BH / 2 - 21); g.font = `bold 48px ${THAI_FONT}`; g.fillStyle = '#ffe27a'; g.fillText(`${round}`, W / 2, BY + BH / 2 + 17); }
    tex.needsUpdate = true;
  }
  return { update, item };
}
// smooth values for the panel from a list of hits [{ t, man, red }] : fast drop + slow cream-coloured trail
export function hpView(hits, start, key, t) {
  let hp = start, prev = start, tt = -9; for (const h of hits) { if (h.t > t) break; if (h[key] !== hp) { prev = hp; hp = h[key]; tt = h.t; } }
  const a = t - tt, up = hp > prev, big = Math.abs(hp - prev) > 40; if (up) { const k = ease.out(clamp01(a / (big ? 1.25 : 0.3))), v = lerp(prev, hp, k); return { hp: big ? hp : v, lag: v, shown: v, shake: 0 }; }
  return { hp, lag: lerp(prev, hp, ease.inOut(clamp01((a - 0.18) / 0.35))), shown: lerp(prev, hp, clamp01(a / 0.1)), shake: a < 0.28 ? 1 - a / 0.28 : 0 };
}
// floating damage / heal numbers: hits = [{ t, amt, crit, who }], anchor(hit) -> [x, y] on the screen (fixed when the hit lands, so a camera cut never drags it along)
export function createDamage(hud, hits, anchor) {
  const last = {}, items = hits.filter((h) => h.amt).map((h, i) => { const heal = h.amt > 0, onMan = h.who === 'red'; const txt = heal ? `+${h.amt}` : `${h.amt}`; return { h, i, item: hud.add(textCanvas(txt, { size: h.crit ? 165 : heal ? (h.amt > 20 ? 150 : 88) : 122, color: heal ? '#7dffa0' : h.crit ? '#ffe14a' : onMan ? '#ff8a6a' : '#ffffff', stroke: heal ? '#053a1a' : h.crit ? '#8a1408' : '#1a0a14', strokeWidth: h.crit ? 24 : 17 }), { z: 7, opacity: 0 }) }; });
  // two numbers close together on the same fighter get their own rows
  for (const it of items) { const k = it.h.amt > 0 || it.h.who === 'red' ? 'l' : 'r', near = last[k] && it.h.t - last[k].t < 0.6; it.row = near ? (last[k].row + 1) % 3 : 0; last[k] = { t: it.h.t, row: it.row }; [it.x, it.y] = anchor(it.h); it.x = Math.max(165, Math.min(915, it.x)) + (it.i % 2 ? 26 : -26); it.y = Math.max(620, Math.min(1430, it.y)) - it.row * 118; }
  return function update(t) {
    for (const { h, i, x, y, item } of items) {
      const a = t - h.t, life = h.crit ? 1.05 : 0.72; if (a < 0 || a > life) { item.set({ opacity: 0 }); continue; }
      item.set({ x: x + (i % 2 ? 1 : -1) * a * 40, y: y + ease.out(clamp01(a / 0.6)) * 90, scale: popScale(t, h.t, { dur: 0.2 }), opacity: 1 - clamp01((a - life + 0.2) / 0.2), rot: (i % 2 ? 1 : -1) * -0.08 });
    }
  };
}
// radial speed lines for a big hit; white flash
export function createSpeedLines(hud, { seed = 6 } = {}) {
  const r = rng(seed), sets = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d'); g.fillStyle = '#fff'; for (let i = 0; i < 74; i++) { const a = r() * TAU, w = 0.006 + r() * 0.02, r0 = 0.52 + r() * 0.42; g.beginPath(); g.moveTo(270 + Math.cos(a) * r0 * 285, 480 + Math.sin(a) * r0 * 500); g.lineTo(270 + Math.cos(a - w) * 700, 480 + Math.sin(a - w) * 700); g.lineTo(270 + Math.cos(a + w) * 700, 480 + Math.sin(a + w) * 700); g.fill(); } const it = hud.add(c, { x: 540, y: 960, z: 1, scale: 2, opacity: 0 }); return it; });
  const flash = hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 0 });
  return { set(t, k, fl = 0, color = 0xffffff) { const n = Math.floor(t * 18) % 3; sets.forEach((s, i) => s.set({ scale: 2, opacity: i === n ? k * 0.8 : 0 })); flash.mesh.material.color.set(color); flash.set({ opacity: fl }); } };
}
// three claw marks across the whole screen
export function createClawSlash(hud) {
  const mk = (i) => { const sh = new THREE.Shape(), L = 1900, w = 46 - Math.abs(i) * 8; sh.moveTo(0, 0); sh.quadraticCurveTo(L * 0.5, w + 70, L, 0); sh.quadraticCurveTo(L * 0.5, -w + 70, 0, 0); const layer = (col, s, z) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 18 + z; m.scale.y = s; hud.scene.add(m); return m; }; return { a: layer(new THREE.Color(1.6, 0.55, 0.1), 1.7, 0), b: layer(new THREE.Color(1.6, 1.6, 1.5), 1, 1), i }; };
  const L = [-1, 0, 1].map(mk);
  return { set(a) { for (const { a: A, b: B, i } of L) { const d = a - (i + 1) * 0.035, k = ease.out(clamp01(d / 0.09)), op = d < 0 ? 0 : 1 - clamp01((d - 0.42) / 0.35); for (const m of [A, B]) { m.visible = op > 0.01; m.position.set(1010 + i * 175, 1690 + i * 55, 0); m.rotation.z = -2.18; m.scale.x = Math.max(0.001, k); m.material.opacity = op; } A.scale.y = 1.7 * (1 - clamp01((d - 0.25) / 0.5) * 0.7); B.scale.y = 1 * (1 - clamp01((d - 0.25) / 0.5) * 0.8); } } };
}
// hit-stop: the action freezes for `dur` at each time in stops, then catches up smoothly. Feed the result to the poses, not to the HUD.
// stops = [t] or [[t, dur, catchUp]]
export function hitStop(t, stops, dur0 = 0.1, catch0 = 0.25) { for (const x of stops) { const [s, dur = dur0, catchUp = catch0] = Array.isArray(x) ? x : [x]; if (t >= s && t < s + dur) return s; if (t >= s + dur && t < s + dur + catchUp) return s + ((t - s - dur) / catchUp) * (dur + catchUp); } return t; }
