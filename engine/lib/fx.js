// FX: power effects for OHM STORY, all deterministic (computed from time t, seekable frame by frame).
// Particles move on the GPU (vertex shader), so thousands of them cost almost nothing on the CPU.
//
// Call fxTick(t, camera) ONCE per frame before updating effects.
//   const f = fire(scene, { origin: [0, 0, 0] });                 f.update({ origin: hand })
//   const s = streetFire(scene, { center: [0, 0, -20], size: [9, 26] }); s.update(t, { killA, killB, killRadius })
//   const z = lightning(scene, { color: 0xb46cff });              z.update(t, camera, [[a, b]])
//   const r = groundRing(scene, { color: 0x8a7cff });             r.update({ center, radius, intensity })
//   shake(camera, t, 0.3)
import * as THREE from 'three';

const shared = { uTime: { value: 0 }, uScale: { value: 1000 } };
const _v = new THREE.Vector3();
export function fxTick(t, camera, renderHeight = 1920) {
  shared.uTime.value = t;
  shared.uScale.value = renderHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
function rng(seed = 1) { let s = Math.floor(Math.abs(seed)) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (a) => (a && a.isVector3 ? a : new THREE.Vector3(...(a || [0, 0, 0])));
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

// ---------- GPU particle system ----------
const VERT = `
attribute vec4 aSeed; attribute vec3 aBase;
uniform float uTime, uScale, uHeight, uSize, uIntensity, uRate, uKillRadius, uConverge, uGrow, uSpread;
uniform vec3 uOrigin, uArea, uWind, uKillA, uKillB;
varying float vLife, vAlpha;
float segDist(vec2 p, vec2 a, vec2 b){ vec2 ab = b - a; float k = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); return length(p - a - ab * k); }
void main(){
  float life = fract(uTime * uRate * (0.7 + aSeed.y * 0.6) + aSeed.x);
  vec3 base = uOrigin + aBase * uArea;
  float h = uHeight * (0.45 + aSeed.z * 0.9) * mix(1.0, uIntensity, 0.7);
  vec3 p = base;
  p.y += life * h;
  float tw = uTime * 2.6 + aSeed.w * 40.0;
  float sp = uSpread * (0.3 + life);
  p.x += sin(tw + life * 5.0) * sp + uWind.x * life * life * h;
  p.z += cos(tw * 0.83 + life * 4.0) * sp + uWind.z * life * life * h;
  p.y += uWind.y * life * life * h;
  p.xz -= aBase.xz * uArea.xz * life * uConverge * step(uArea.x, 1.5);
  float kill = 1.0;
  if (uKillRadius > 0.0) kill = smoothstep(uKillRadius * 0.85, uKillRadius * 1.1, segDist(base.xz, uKillA.xz, uKillB.xz));
  float sz = uSize * (0.55 + aSeed.y * 0.9) * mix(1.0 - life * 0.8, 0.35 + life * 1.4, uGrow) * sqrt(max(uIntensity, 0.0)) * kill;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = min(sz * uScale / max(-mv.z, 0.1), 900.0);
  gl_Position = projectionMatrix * mv;
  vLife = life; vAlpha = kill * smoothstep(0.0, 0.07, life);
}`;
const FRAG = `
uniform vec3 uHot, uMid, uCool; uniform float uOpacity, uSoft, uStretch;
varying float vLife, vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5; c.x *= uStretch; c.y *= mix(1.0, 0.85 + (c.y + 0.5) * 0.5, step(1.01, uStretch));
  float d = length(c) * 2.0;
  float a = pow(smoothstep(1.0, 0.0, d), uSoft);
  vec3 col = vLife < 0.3 ? mix(uHot, uMid, vLife / 0.3) : mix(uMid, uCool, (vLife - 0.3) / 0.7);
  float fade = 1.0 - smoothstep(0.5, 1.0, vLife);
  gl_FragColor = vec4(col, a * fade * vAlpha * uOpacity);
}`;
/**
 * Generic GPU particles. shape: 'disc' (round base) or 'box' (rectangle base, e.g. a burning street).
 * smoke: true -> normal blending + growing puffs.
 */
export function particles(scene, { count = 300, origin = [0, 0, 0], area = [0.4, 0, 0.4], shape = 'disc', height = 2, size = 1, rate = 0.9,
  wind = [0, 0, 0], spread = 0.25, converge = 0.6, hot = C(0xfff0c0, 4), mid = C(0xff8a2a, 2.6), cool = C(0x801808, 0.6), opacity = 1,
  smoke = false, soft = 2, stretch = 1, clusters = 0, clusterJitter = 0.08, normal = false, seed = 7 } = {}) {
  const r = rng(seed), seeds = new Float32Array(count * 4), bases = new Float32Array(count * 3);
  const pickShape = () => { if (shape === 'box') return [r() * 2 - 1, r() * 2 - 1]; const a = r() * Math.PI * 2, d = Math.sqrt(r()); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const centers = []; for (let k = 0; k < clusters; k++) centers.push(pickShape());
  for (let i = 0; i < count; i++) {
    seeds.set([r(), r(), r(), r()], i * 4);
    let [x, z] = clusters ? centers[i % clusters] : pickShape();
    if (clusters) { x += (r() - 0.5) * clusterJitter * 2; z += (r() - 0.5) * clusterJitter * 2; }
    bases.set([x, (r() - 0.5) * 2, z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  g.setAttribute('aBase', new THREE.BufferAttribute(bases, 3));
  const u = {
    uTime: shared.uTime, uScale: shared.uScale, uOrigin: { value: V(origin).clone() }, uArea: { value: V(area).clone() },
    uHeight: { value: height }, uSize: { value: size }, uIntensity: { value: 1 }, uRate: { value: rate }, uWind: { value: V(wind).clone() },
    uSpread: { value: spread }, uConverge: { value: converge }, uGrow: { value: smoke ? 1 : 0 },
    uKillRadius: { value: 0 }, uKillA: { value: new THREE.Vector3() }, uKillB: { value: new THREE.Vector3() },
    uHot: { value: hot }, uMid: { value: mid }, uCool: { value: cool }, uOpacity: { value: opacity }, uSoft: { value: soft }, uStretch: { value: stretch },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    blending: smoke || normal ? THREE.NormalBlending : THREE.AdditiveBlending });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = smoke ? 2 : 3;
  scene.add(pts);
  return {
    points: pts, uniforms: u,
    update({ origin: o, intensity, wind: w, killA, killB, killRadius, visible } = {}) {
      if (o) u.uOrigin.value.copy(V(o));
      if (intensity !== undefined) u.uIntensity.value = intensity;
      if (w) u.uWind.value.copy(V(w));
      if (killRadius !== undefined) { u.uKillRadius.value = killRadius; if (killA) u.uKillA.value.copy(V(killA)); u.uKillB.value.copy(V(killB || killA || [0, 0, 0])); }
      if (visible !== undefined) pts.visible = visible;
    },
  };
}

// flickering warm light that goes with fire
function fireLight(scene, pos, { color = 0xff7a2a, intensity = 60, distance = 25, seed = 1 } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, 1.6); l.position.copy(V(pos)); scene.add(l);
  return { light: l, update(t, k = 1, p) { if (p) l.position.copy(V(p)); l.intensity = intensity * k * (0.78 + 0.14 * Math.sin(t * 17 + seed) + 0.08 * Math.sin(t * 31 + seed * 2)); } };
}

/** Flame (in a hand, a torch, a small fire). update({ origin, intensity }) each frame. */
export function fire(scene, { origin = [0, 0, 0], radius = 0.35, height = 1.8, size = 1.0, count = 260, light = true, color = 'orange', opacity = 0.5, daylight = false, seed = 3 } = {}) {
  const pal = FIRE_COLORS[color] || FIRE_COLORS.orange;
  const p = particles(scene, { count, origin, area: [radius, 0.05, radius], height, size: size * 0.5, rate: 1.5, spread: radius * 0.3, converge: 0.75, opacity: daylight ? Math.min(1, opacity * 1.5) : opacity, soft: 1.5, stretch: 1.8, ...pal, normal: daylight, seed });
  const l = light ? fireLight(scene, origin, { intensity: 9 * size, distance: 10, color: pal.light, seed }) : null;
  let k = 1;
  return { ...p, update(o = {}) { if (o.intensity !== undefined) k = o.intensity; p.update(o); l?.update(shared.uTime.value, k, o.origin ? V(o.origin).clone().add(_v.set(0, height * 0.4, 0)) : undefined); if (l && o.visible !== undefined) l.light.visible = o.visible; }, light: l?.light };
}
export const FIRE_COLORS = {
  orange: { hot: C(0xfff0b0, 1.9), mid: C(0xff7a1a, 1.25), cool: C(0x7a1404, 0.4), light: 0xff7a2a },
  blue:   { hot: C(0xe8f8ff, 1.8), mid: C(0x4ab8ff, 1.1), cool: C(0x1a2a8a, 0.35), light: 0x5ab0ff },
  violet: { hot: C(0xf4e8ff, 1.8), mid: C(0xa06cff, 1.1), cool: C(0x3a1a7a, 0.35), light: 0x9a6cff },
};

/** Fireball flying along a path. pathFn(time) -> Vector3. */
export function fireball(scene, { radius = 0.55, seed = 5 } = {}) {
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color: C(0xfff0c0, 2.5) }));
  scene.add(core);
  const trail = particles(scene, { count: 320, area: [radius * 0.8, radius * 0.8, radius * 0.8], height: 0.6, size: 0.8, rate: 2.2, spread: 0.25, converge: 0, opacity: 0.6, ...FIRE_COLORS.orange, seed });
  const l = fireLight(scene, [0, 0, 0], { intensity: 70, distance: 22, seed });
  return {
    core, update(t, pathFn, { visible = true } = {}) {
      const p = pathFn(t), back = pathFn(t - 0.05);
      core.position.copy(p); core.visible = visible; trail.points.visible = visible; l.light.visible = visible;
      const vel = p.clone().sub(back).multiplyScalar(-1.2);              // particles drift behind the ball
      trail.update({ origin: p, wind: [vel.x, vel.y + 0.2, vel.z] });
      l.update(t, 1, p);
    },
  };
}

/**
 * A burning street / big fire bed: flames + smoke + embers + flickering lights.
 * center [x, y, z], size [halfX, halfZ]. Fire can be put out along Ohm's path:
 *   update(t, { intensity, killA, killB, killRadius })  (everything within killRadius of segment A-B is out)
 */
export function streetFire(scene, { center = [0, 0, -20], size = [8, 20], height = 6, density = 1, seed = 11, lights = 3 } = {}) {
  const area = [size[0], 0.1, size[1]], n = Math.round(2600 * density * (size[0] * size[1]) / 160);
  const flames = particles(scene, { count: Math.min(n, 6000), origin: center, area, shape: 'box', height, size: 2.2, rate: 0.9, spread: 0.45, converge: 0, opacity: 0.26, soft: 1.5, stretch: 2.0,
    clusters: Math.round(size[0] * size[1] / 2.2), clusterJitter: 0.05, ...FIRE_COLORS.orange, seed });
  const smoke = particles(scene, { count: Math.min(Math.round(n * 0.18), 1200), origin: V(center).clone().add(_v.set(0, height * 0.6, 0)), area, shape: 'box', height: height * 4,
    size: 6, rate: 0.16, spread: 2.2, converge: 0, wind: [0.15, 0, -0.05], hot: C(0x3a3230), mid: C(0x2a2624), cool: C(0x1a1818), opacity: 0.38, smoke: true, soft: 1.2, seed: seed + 1 });
  const embers = particles(scene, { count: Math.min(Math.round(n * 0.25), 1500), origin: center, area: [size[0] * 1.2, 0.1, size[1] * 1.1], shape: 'box', height: height * 3.5,
    size: 0.16, rate: 0.22, spread: 1.6, converge: 0, hot: C(0xffd090, 5), mid: C(0xff7a2a, 4), cool: C(0xa02a0a, 1), soft: 1.4, seed: seed + 2 });
  const ls = [];
  for (let i = 0; i < lights; i++) { const z = center[2] + (lights === 1 ? 0 : (i / (lights - 1) - 0.5) * 2 * size[1] * 0.8); ls.push(fireLight(scene, [center[0], center[1] + height * 0.35, z], { intensity: 140, distance: 40, seed: seed + i * 3 })); }
  return {
    flames, smoke, embers, lights: ls.map((l) => l.light),
    update(t, { intensity = 1, killA, killB, killRadius = 0 } = {}) {
      const kill = { killA, killB, killRadius };
      flames.update({ intensity, ...kill }); embers.update({ intensity: Math.max(intensity, 0.3), ...kill });
      smoke.update({ intensity: Math.min(1, 0.4 + intensity * 0.6) });
      ls.forEach((l) => {
        let k = intensity;
        if (killRadius > 0 && killA) { const a = V(killA), b = V(killB || killA), p = l.light.position, ab = b.clone().sub(a); const s = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-4), 0, 1); const d = Math.hypot(p.x - a.x - ab.x * s, p.z - a.z - ab.z * s); k *= THREE.MathUtils.smoothstep(d, killRadius * 0.8, killRadius * 2.2); }
        l.update(t, k);
      });
    },
  };
}

/** Floating embers / sparks drifting in the air (atmosphere). */
export function embers(scene, { center = [0, 0, 0], area = [15, 0, 15], height = 14, count = 400, color = 0xff8a3a, size = 0.14, fall = false, seed = 21 } = {}) {
  return particles(scene, { count, origin: center, area: [area[0], 0.1, area[2]], shape: 'box', height, size, rate: 0.12, spread: 1.8, converge: 0,
    wind: fall ? [0.1, -2.2, 0] : [0.2, 0, 0], hot: C(color, 5), mid: C(color, 3.5), cool: C(color, 1), soft: 1.4, seed });
}

// ---------- lightning ----------
function boltPoints(a, b, r, { detail = 6, jag = 0.22 } = {}) {
  let pts = [a.clone(), b.clone()];
  const len = a.distanceTo(b), dir = b.clone().sub(a).normalize();
  const side1 = new THREE.Vector3(0, 1, 0).cross(dir); if (side1.lengthSq() < 1e-4) side1.set(1, 0, 0); side1.normalize();
  const side2 = dir.clone().cross(side1).normalize();
  let amp = len * jag;
  for (let g = 0; g < detail; g++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const m = pts[i].clone().lerp(pts[i + 1], 0.5).addScaledVector(side1, (r() - 0.5) * amp).addScaledVector(side2, (r() - 0.5) * amp);
      next.push(m, pts[i + 1]);
    }
    pts = next; amp *= 0.55;
  }
  return pts;
}
/** Lightning bolts (re-randomised `rate` times per second, flickering). update(t, camera, [[from, to], ...]) */
export function lightning(scene, { color = 0xb46cff, width = 0.12, rate = 18, branches = 2, maxBolts = 6, light = true, flicker = 0.25 } = {}) {
  const MAXSEG = (64 + branches * 32) * maxBolts;
  const mk = (w, c, op) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXSEG * 18), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.userData.w = w; scene.add(m); return m;
  };
  const core = mk(width, C(0xffffff, 3).lerp(C(color, 3), 0.25), 1), glowM = mk(width * 5, C(color, 1.6), 0.35);
  const l = light ? new THREE.PointLight(color, 0, 30, 1.5) : null; if (l) scene.add(l);
  const camPos = new THREE.Vector3();
  function fill(mesh, polylines) {
    const arr = mesh.geometry.attributes.position.array; let o = 0; const w = mesh.userData.w;
    for (const pts of polylines) for (let i = 0; i < pts.length - 1 && o < arr.length - 18; i++) {
      const a = pts[i], b = pts[i + 1], taper = 1 - i / pts.length * 0.6;
      const side = b.clone().sub(a).cross(camPos.clone().sub(a)).normalize().multiplyScalar(w * taper);
      const A1 = a.clone().add(side), A2 = a.clone().sub(side), B1 = b.clone().add(side), B2 = b.clone().sub(side);
      for (const v of [A1, A2, B1, A2, B2, B1]) { arr[o++] = v.x; arr[o++] = v.y; arr[o++] = v.z; }
    }
    arr.fill(0, o); mesh.geometry.attributes.position.needsUpdate = true;
  }
  return {
    core, glow: glowM, light: l,
    update(t, camera, pairs, { intensity = 1 } = {}) {
      camera.getWorldPosition(camPos);
      const step = Math.floor(t * rate), on = intensity > 0 && hash(step) > flicker;
      core.visible = glowM.visible = on;
      if (l) l.intensity = on ? 90 * intensity * (0.6 + hash(step + 7) * 0.6) : 0;
      if (!on) return;
      const lines = [];
      pairs.slice(0, maxBolts).forEach(([a, b], k) => {
        const r = rng(step * 97 + k * 13 + 1), main = boltPoints(V(a), V(b), r);
        lines.push(main);
        for (let i = 0; i < branches; i++) {
          const s = main[Math.floor(main.length * (0.25 + r() * 0.5))], len = V(a).distanceTo(V(b)) * (0.25 + r() * 0.25);
          const end = s.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.6, r() - 0.5).normalize().multiplyScalar(len));
          lines.push(boltPoints(s, end, r, { detail: 4 }));
        }
      });
      fill(core, lines); fill(glowM, lines);
      if (l) l.position.copy(V(pairs[0][0])).lerp(V(pairs[0][1]), 0.5);
    },
  };
}
/** Pairs for a crackling aura around a point (fist, body). */
export function auraPairs(center, radius = 1.2, n = 4, t = 0, rate = 18) {
  const c = V(center), r = rng(Math.floor(t * rate) * 31 + 5), out = [];
  for (let i = 0; i < n; i++) { const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); out.push([c.clone().addScaledVector(d, radius * 0.15), c.clone().addScaledVector(d, radius * (0.7 + r() * 0.6))]); }
  return out;
}

// ---------- rings, glows, shockwaves ----------
/** Glowing ring on the ground (levitation, Ohm's null field, shockwave). update({ center, radius, intensity, width }) */
export function groundRing(scene, { color = 0x8a7cff, radius = 2, width = 0.25, fill = 0.18, runes = true, size = 40 } = {}) {
  const u = { uColor: { value: C(color, 2.2) }, uRadius: { value: radius }, uWidth: { value: width }, uIntensity: { value: 1 }, uFill: { value: fill },
    uRunes: { value: runes ? 1 : 0 }, uSize: { value: size }, uTime: shared.uTime };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uRadius, uWidth, uIntensity, uFill, uRunes, uSize, uTime; varying vec2 vUv;
      void main(){ vec2 p = (vUv - 0.5) * uSize; float d = length(p);
        float ring = exp(-pow((d - uRadius) / uWidth, 2.0));
        float inner = smoothstep(uRadius, 0.0, d) * uFill;
        float a = atan(p.y, p.x);
        float rune = uRunes * step(0.55, fract(a * 9.549 + uTime * 0.3)) * exp(-pow((d - uRadius * 0.82) / (uWidth * 0.6), 2.0)) * 0.6;
        float pulse = 0.85 + 0.15 * sin(uTime * 6.0 - d * 2.0);
        gl_FragColor = vec4(uColor, (ring + inner + rune) * pulse * uIntensity); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.renderOrder = 4;
  scene.add(m);
  return { mesh: m, uniforms: u, update({ center, radius: r, intensity, width: w } = {}) {
    if (center) { const c = V(center); m.position.set(c.x, (c.y || 0) + 0.06, c.z); }
    if (r !== undefined) { u.uRadius.value = r; if (r * 2.4 > u.uSize.value) { u.uSize.value = r * 2.4; m.scale.setScalar(u.uSize.value / size); } }
    if (intensity !== undefined) u.uIntensity.value = intensity; if (w !== undefined) u.uWidth.value = w;
    m.visible = u.uIntensity.value > 0.001;
  } };
}
/** Expanding energy sphere (Ohm's nullify wave). update({ center, radius, intensity }) */
export function shockSphere(scene, { color = 0x8a7cff } = {}) {
  const u = { uColor: { value: C(color, 2) }, uIntensity: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uIntensity; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(uColor, f * uIntensity); }',
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat); m.renderOrder = 5; m.visible = false; scene.add(m);
  return { mesh: m, update({ center, radius, intensity } = {}) { if (center) m.position.copy(V(center)); if (radius !== undefined) m.scale.setScalar(Math.max(radius, 0.01)); if (intensity !== undefined) u.uIntensity.value = intensity; m.visible = u.uIntensity.value > 0.001; } };
}
/** Levitation: two looping ground rings + rising sparkles under someone floating. update(t, feetPosition, intensity) */
export function levitateFx(scene, { color = 0xbfeaff } = {}) {
  const r1 = groundRing(scene, { color, radius: 1, width: 0.12, fill: 0.05, runes: false, size: 8 });
  const r2 = groundRing(scene, { color, radius: 1, width: 0.12, fill: 0.0, runes: false, size: 8 });
  const sp = particles(scene, { count: 140, area: [1.2, 0.1, 1.2], height: 4, size: 0.18, rate: 0.6, spread: 0.3, converge: 0.3, hot: C(0xffffff, 4), mid: C(color, 3), cool: C(color, 1), soft: 1.4, seed: 31 });
  return { update(t, feet, intensity = 1, groundY = 0) {
    const f = V(feet), ground = new THREE.Vector3(f.x, groundY, f.z);
    const k1 = (t * 0.9) % 1, k2 = (t * 0.9 + 0.5) % 1;
    r1.update({ center: ground, radius: 0.6 + k1 * 2.2, intensity: (1 - k1) * intensity });
    r2.update({ center: ground, radius: 0.6 + k2 * 2.2, intensity: (1 - k2) * intensity });
    sp.update({ origin: ground, intensity, visible: intensity > 0.01 });
  } };
}

// ---------- streams ----------
/**
 * Particles flying from A to B (a wind gust, a fire jet, an energy blast). update({ a, b, intensity })
 * spread = how wide the stream fans out at B. Additive glow unless smoke: true.
 */
export function stream(scene, { count = 600, color = 0xbfeaff, hot, size = 0.5, rate = 1.6, spread = 1.2, opacity = 0.6, stretch = 1, smoke = false, seed = 41 } = {}) {
  const r = rng(seed), seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seeds.set([r(), r(), r(), r()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const u = { uTime: shared.uTime, uScale: shared.uScale, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(0, 0, -5) },
    uSize: { value: size }, uRate: { value: rate }, uSpread: { value: spread }, uIntensity: { value: 1 }, uOpacity: { value: opacity },
    uHot: { value: hot ? C(hot) : C(0xffffff, 3) }, uCol: { value: C(color, 1.6) }, uStretch: { value: stretch } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aSeed; uniform float uTime, uScale, uSize, uRate, uSpread, uIntensity; uniform vec3 uA, uB; varying float vLife;
      void main(){
        float life = fract(uTime * uRate * (0.75 + aSeed.y * 0.5) + aSeed.x);
        vec3 d = uB - uA; vec3 dir = normalize(d);
        vec3 s1 = normalize(abs(dir.y) > 0.9 ? cross(dir, vec3(1.0, 0.0, 0.0)) : cross(dir, vec3(0.0, 1.0, 0.0))); vec3 s2 = cross(dir, s1);
        float a = aSeed.z * 6.2832 + uTime * 3.0 * (aSeed.w - 0.5), rad = uSpread * sqrt(aSeed.w) * life;
        vec3 p = uA + d * life + (s1 * cos(a) + s2 * sin(a)) * rad;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float sz = uSize * (0.4 + aSeed.y) * (0.5 + life) * uIntensity;
        gl_PointSize = min(sz * uScale / max(-mv.z, 0.1), 600.0); gl_Position = projectionMatrix * mv; vLife = life; }`,
    fragmentShader: `uniform vec3 uHot, uCol; uniform float uOpacity, uIntensity, uStretch; varying float vLife;
      void main(){ vec2 c = gl_PointCoord - 0.5; c.x *= uStretch; float a = smoothstep(0.5, 0.0, length(c));
        vec3 col = mix(uHot, uCol, smoothstep(0.0, 0.35, vLife));
        gl_FragColor = vec4(col, a * uOpacity * smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.6, 1.0, vLife)) * min(uIntensity, 1.0)); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
  return { points: pts, update({ a, b, intensity } = {}) {
    if (a) u.uA.value.copy(V(a)); if (b) u.uB.value.copy(V(b));
    if (intensity !== undefined) u.uIntensity.value = intensity; pts.visible = u.uIntensity.value > 0.01;
  } };
}

// ---------- trails ----------
/** Glowing ribbon behind a flyer / projectile. update(t, camera, pathFn) with pathFn(time) -> Vector3 */
export function trail(scene, { color = 0xbfeaff, width = 0.5, length = 0.6, samples = 24 } = {}) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(samples * 2 * 3), col = new Float32Array(samples * 2 * 3), idx = [];
  for (let i = 0; i < samples - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; scene.add(m);
  const base = C(color, 2.2), cam = new THREE.Vector3();
  return { mesh: m, update(t, camera, pathFn, { intensity = 1 } = {}) {
    camera.getWorldPosition(cam);
    const pts = []; for (let i = 0; i < samples; i++) pts.push(pathFn(t - (i / (samples - 1)) * length));
    for (let i = 0; i < samples; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, samples - 1)], dir = (i < samples - 1 ? q.clone().sub(p) : p.clone().sub(pts[i - 1])).normalize();
      const k = 1 - i / (samples - 1), side = dir.cross(cam.clone().sub(p)).normalize().multiplyScalar(width * k);
      pos.set([p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z], i * 6);
      const c = base.clone().multiplyScalar(k * k * intensity); col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  } };
}

// ---------- camera ----------
/** Deterministic camera shake. Call AFTER positioning/aiming the camera. amount ~0.1 (subtle) .. 1 (explosion). */
export function shake(camera, t, amount = 0.3, freq = 1) {
  if (amount <= 0) return;
  const n = (k) => Math.sin(t * 23 * freq + k) * 0.5 + Math.sin(t * 37 * freq + k * 2.3) * 0.3 + Math.sin(t * 61 * freq + k * 4.1) * 0.2;
  camera.position.x += n(1) * amount * 0.25; camera.position.y += n(2) * amount * 0.2;
  camera.rotation.z += n(3) * amount * 0.02; camera.rotation.x += n(4) * amount * 0.01;
}
