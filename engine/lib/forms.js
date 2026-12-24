// Forms: add-on parts and effects for "transforming" a fighter (Ohm or Red) without touching the base model.
// Ohm's face, hair and outfit stay locked: forms only ADD parts (horns, wings, tail, armour, weapons, pets, auras).
// Every part has set(k, t): k = how far it has appeared (0 hidden .. 1 fully there), t = time for its own motion.
// A "fighter" is anything with { root, joints } like createOhm() / createRival().
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, clamp01, lerp } from './actions.js';
import { rng } from './stage.js';

const v3 = new THREE.Vector3();
function rbox(w, h, d, m, r = 0.06) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m); x.castShadow = true; x.receiveShadow = true; return x; }
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
// pop-in scale: overshoot then settle
const popK = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : ease.back(k));
function showScaled(obj, k, base = 1) { const s = popK(k) * base; obj.scale.setScalar(Math.max(1e-4, s)); obj.visible = k > 0.001; }

export function handOf(fighter, side = 'R') {
  if (fighter.hands?.[side]) return fighter.hands[side];
  return fighter.joints['elbow' + side].children.find((c) => c.isGroup);
}

// ---------------------------------------------------------------- particles (soft additive points, world space)
const PVERT = `attribute float size; attribute float alpha; attribute vec3 pcolor; uniform float uViewH;
  varying vec3 vC; varying float vA;
  void main(){ vC = pcolor; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * uViewH * 0.5 * projectionMatrix[1][1] / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
const PFRAG = `varying vec3 vC; varying float vA;
  void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a;
  #ifdef SOFT
    a = smoothstep(0.5, 0.15, d); gl_FragColor = vec4(vC, a * vA);
  #else
    gl_FragColor = vec4(vC * a * vA, a * vA);
  #endif
  }`;
const vp = new THREE.Vector4();
// soft: normal (non-glowing) blending, for smoke, steam and dust
export function createParticles(scene, count = 300, { soft = false } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), alpha = new Float32Array(count);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('pcolor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { uViewH: { value: 960 } }, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending: soft ? THREE.NormalBlending : THREE.AdditiveBlending, defines: soft ? { SOFT: 1 } : {} });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  pts.onBeforeRender = (renderer) => { renderer.getCurrentViewport(vp); mat.uniforms.uViewH.value = vp.w; };
  scene.add(pts);
  return {
    points: pts, count,
    set(i, x, y, z, s, a, c) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; size[i] = s; alpha[i] = a; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; },
    hide(i) { alpha[i] = 0; size[i] = 0; },
    commit() { for (const k of ['position', 'pcolor', 'size', 'alpha']) geo.attributes[k].needsUpdate = true; },
  };
}

// soft glow sprite texture (shared)
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); return glowTex;
}
export function glowSprite(color, size = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}

// ---------------------------------------------------------------- element auras (fire / water) on both hands + feet
const AURA = {
  fire:  { colors: [0xfff2b0, 0xffa020, 0xff3a10], light: 0xff7a2a },
  water: { colors: [0xe8fbff, 0x4ac8ff, 0x1a5aff], light: 0x3aa8ff },
  poison: { colors: [0xe6ff9a, 0x7de02a, 0x9a3cff], light: 0x7de02a },   // swirls like water
  ice: { colors: [0xffffff, 0xc4f0ff, 0x7fb8ff], light: 0xa8dcff },       // swirls like water, but pale and frosty
};
export function createAura(scene, fighter, { count = 260, seed = 3 } = {}) {
  const P = createParticles(scene, count);
  const r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r(), r()]);
  const lights = ['L', 'R'].map(() => { const l = new THREE.PointLight(0xffffff, 0, 6, 1.6); scene.add(l); return l; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const cA = new THREE.Color(), cB = new THREE.Color(), c = new THREE.Color();
  const hp = { L: new THREE.Vector3(), R: new THREE.Vector3() };
  // kinds: { fire: k, water: k } amounts 0..1 (both can be partly on during a swap)
  function update(t, kinds = {}) {
    fighter.root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { handOf(fighter, s).localToWorld(hp[s].set(0, -0.25, 0)); }
    const base = fighter.root.position, scale = fighter.root.scale.x;
    const list = Object.entries(kinds).filter(([, k]) => k > 0.001);
    const total = list.reduce((a, [, k]) => a + k, 0);
    let i = 0;
    // split the particle budget by kind
    for (const [kind, k] of list) {
      const n = Math.round(count * (k / Math.max(1, total)) * Math.min(1, total));
      const A = AURA[kind];
      for (let j = 0; j < n && i < count; j++, i++) {
        const [p0, p1, p2, p3] = ph[i];
        const life = kind === 'fire' ? 0.55 + p1 * 0.35 : 0.9 + p1 * 0.5;
        const age = ((t / life + p0) % 1 + 1) % 1;
        const onFeet = p3 < 0.3;
        let x, y, z, size;
        if (kind === 'fire') {
          if (onFeet) { const a = p2 * 6.28 + t * 0.6; const rr = 1.7 * scale * (1 - age * 0.3); x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.1 + age * 2.2 * scale; size = (0.7 * (1 - age) + 0.15) * scale; }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const sw = Math.sin(t * 7 + p2 * 20) * 0.12; x = h.x + (p2 - 0.5) * 0.45 + sw * age; z = h.z + (p1 - 0.5) * 0.45; y = h.y + age * 1.9 * scale; size = (0.85 * (1 - age) + 0.15) * scale; }
          cA.set(A.colors[0]); cB.set(A.colors[age < 0.4 ? 1 : 2]); c.copy(cA).lerp(cB, clamp01(age * 1.6));
        } else {
          if (onFeet) { const a = p2 * 6.28 + t * 2.2 + age * 4; const rr = 1.5 * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.2 + age * 4.5 * scale; size = 0.35 * scale * (1 - age * 0.5); }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const a = t * 6 + p2 * 6.28; const rr = (0.45 + 0.2 * Math.sin(age * 6.28)) * scale; x = h.x + Math.cos(a) * rr; z = h.z + Math.sin(a) * rr; y = h.y + Math.sin(a * 1.5 + p1 * 5) * 0.35 * scale + (age - 0.5) * 0.3; size = (0.32 + p1 * 0.25) * scale; }
          c.set(A.colors[p1 < 0.25 ? 0 : p1 < 0.7 ? 1 : 2]);
        }
        const fade = Math.sin(Math.PI * Math.min(1, age * 1.15));
        P.set(i, x, y, z, size * (0.6 + 0.4 * k), fade * k * (kind === 'fire' ? 0.9 : 0.8), c);
      }
    }
    for (; i < count; i++) P.hide(i);
    P.commit();
    // hand lights + ground ring take the strongest kind's colour
    const [mainKind, mainK] = list.sort((a, b) => b[1] - a[1])[0] || ['fire', 0];
    lights.forEach((l, li) => { l.position.copy(li ? hp.R : hp.L); l.color.set(AURA[mainKind].light); l.intensity = mainK * (5 + Math.sin(t * 17 + li) * 1.2); });
    ring.position.set(base.x, base.y + 0.06, base.z); ring.scale.setScalar(scale * (1 + 0.05 * Math.sin(t * 6)));
    ring.material.color.set(AURA[mainKind].colors[1]); ring.material.opacity = mainK * 0.35;
  }
  update(0, {});
  return { update };
}

// ---------------------------------------------------------------- transform flash (burst + shockwave + sparks)
export function createBurst(scene, { count = 120, seed = 7 } = {}) {
  const P = createParticles(scene, count);
  const r = rng(seed), dirs = Array.from({ length: count }, () => { const a = r() * 6.28, u = r() * 2 - 1, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, Math.abs(u) * 0.9 + 0.1, Math.sin(a) * s, 0.6 + r() * 0.8]; });
  const flash = glowSprite(0xffffff, 1); scene.add(flash);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const light = new THREE.PointLight(0xffffff, 0, 14, 1.5); scene.add(light);
  const c = new THREE.Color(), white = new THREE.Color(0xffffff);
  // t0 = when the burst fires; pos = THREE.Vector3 centre (feet); color = hex
  function update(t, t0, pos, color = 0xffffff, scale = 1) {
    const a = t - t0, on = t0 != null && a >= 0 && a < 1.2;
    flash.visible = ring.visible = on;
    if (!on) { for (let i = 0; i < count; i++) P.hide(i); P.commit(); light.intensity = 0; return; }
    const f = clamp01(1 - a / 0.35);
    flash.position.set(pos.x, pos.y + 3 * scale, pos.z); flash.scale.setScalar((3 + a * 14) * scale); flash.material.color.set(color).lerp(white, 0.5); flash.material.opacity = f * f;
    ring.position.set(pos.x, pos.y + 0.08, pos.z); ring.scale.setScalar((0.5 + ease.out(clamp01(a / 0.7)) * 7) * scale); ring.material.color.set(color); ring.material.opacity = (1 - clamp01(a / 0.7)) * 0.9;
    light.position.set(pos.x, pos.y + 3, pos.z + 1.5); light.color.set(color); light.intensity = f * 60;
    for (let i = 0; i < count; i++) {
      const [dx, dy, dz, sp] = dirs[i], d = ease.out(clamp01(a / 0.9)) * 5 * sp * scale;
      c.set(color).lerp(white, i % 3 === 0 ? 0.7 : 0.1);
      P.set(i, pos.x + dx * d, pos.y + 2.8 * scale + dy * d - a * a * 2.5, pos.z + dz * d, 0.28 * (1 - a / 1.2) * scale, (1 - a / 1.2), c);
    }
    P.commit();
  }
  update(0, null, v3);
  return { update };
}

// ---------------------------------------------------------------- race: DRAGON (horns, wings, tail)
export function dragonKit(fighter, { body = 0x2c1a48, membrane = 0x6a2a9a, horn = 0xe9d9a6, glow = 0xb36bff } = {}) {
  const J = fighter.joints;
  const mBody = std(body, { rough: 0.45, metal: 0.2 }), mHorn = std(horn, { rough: 0.35 });
  const mMem = std(membrane, { rough: 0.5, side: THREE.DoubleSide, emissive: glow, ei: 0.25 });
  const parts = [];
  // horns: curved, sweeping back from the top of the head (through the hair)
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.55, 1.75, 0.15); g.rotation.set(-0.25, 0, -s * 0.5); J.head.add(g);
    let parent = g, len = [0.55, 0.5, 0.42, 0.36], rad = [0.2, 0.16, 0.12, 0.08];
    len.forEach((L, i) => {
      const seg = new THREE.Group(); seg.position.y = i ? len[i - 1] : 0; seg.rotation.x = i ? -0.38 : 0; parent.add(seg);
      const m = new THREE.Mesh(i === 3 ? new THREE.ConeGeometry(rad[i], L * 1.4, 7) : new THREE.CylinderGeometry(rad[i + 1] ?? 0.04, rad[i], L, 7), i === 3 ? mBody : mHorn);
      m.position.y = i === 3 ? L * 0.7 : L / 2; m.castShadow = true; seg.add(m); parent = seg;
    });
    parts.push({ obj: g, base: 1.15, kind: 'pop' });
  }
  // wings: membrane shape with bone spars, folded -> spread, then a slow flap
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.5, 1.62, -1.2); J.torso.add(pivot);
    const wing = new THREE.Group(); pivot.add(wing);
    const pts = [[0, 0], [0.7, 0.55], [1.7, 1.35], [3.1, 2.05], [2.85, 0.75], [2.45, 1.0], [2.15, -0.2], [1.6, 0.25], [1.1, -0.65], [0.55, -0.1], [0, -0.35]];
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, y)));
    const mem = new THREE.Mesh(new THREE.ShapeGeometry(shape), mMem); mem.castShadow = true; wing.add(mem);
    // spars from the wrist to each finger tip
    const spar = (x0, y0, x1, y1, th) => { const dx = (x1 - x0) * s, dy = y1 - y0, L = Math.hypot(dx, dy); const b = rbox(L, th, th, mBody, th / 2.2); b.position.set((x0 * s + x1 * s) / 2, (y0 + y1) / 2, 0.02); b.rotation.z = Math.atan2(dy, dx); wing.add(b); };
    spar(0, 0, 1.7, 1.35, 0.16); spar(1.7, 1.35, 3.1, 2.05, 0.11); spar(1.7, 1.35, 2.85, 0.75, 0.08); spar(1.7, 1.35, 2.15, -0.2, 0.08); spar(1.7, 1.35, 1.1, -0.65, 0.07);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 5), mHorn); claw.position.set(1.7 * s, 1.5, 0.02); wing.add(claw);
    wings.push({ pivot, wing, s });
  }
  // tail: chain of blocks from the lower back, swaying
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, 0.05, -0.55); J.hips.add(tailRoot);
  const tailSegs = []; let parent = tailRoot;
  const sizes = [0.5, 0.44, 0.38, 0.32, 0.26, 0.2, 0.15];
  sizes.forEach((w, i) => {
    const seg = new THREE.Group(); seg.position.z = i ? -0.42 : 0; parent.add(seg);
    seg.add(at(rbox(w, w * 0.9, 0.5, mBody, w * 0.3), 0, 0, -0.22));
    if (i % 2 === 0) seg.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), mHorn), 0, w * 0.5, -0.2));
    tailSegs.push(seg); parent = seg;
  });
  const spade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), mHorn); spade.scale.z = 0.35; spade.rotation.x = -Math.PI / 2; spade.position.z = -0.6; parent.add(spade);
  function set(k, t) {
    for (const p of parts) showScaled(p.obj, k, p.base);
    const kk = popK(k);
    for (const { pivot, wing, s } of wings) {
      pivot.visible = k > 0.001; pivot.scale.setScalar(Math.max(1e-4, lerp(0.2, 1.35, clamp01(kk))));
      const flap = Math.sin(t * 3.2) * 0.22, spread = lerp(1.25, 0.32, clamp01(kk));   // folded behind -> spread
      wing.rotation.set(0.1, s * (spread + flap), s * (-0.05 + flap * 0.4));
    }
    tailRoot.visible = k > 0.001; tailRoot.scale.setScalar(Math.max(1e-4, kk));
    tailSegs.forEach((seg, i) => { seg.rotation.x = i === 0 ? 0.55 : -0.12 + Math.sin(t * 2 + i * 0.7) * 0.05; seg.rotation.y = Math.sin(t * 1.8 - i * 0.6) * 0.18; });
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- race: ROBOT (armour plates, visor, core, antenna)
export function robotKit(fighter, { glow = 0x3ae0ff, visor = 0xff1010 } = {}) {
  const J = fighter.joints;
  const mMetal = std(0xb8bec8, { metal: 0.85, rough: 0.3 }), mDark = std(0x3a3f4a, { metal: 0.7, rough: 0.4 });
  const mGlow = std(0x0a1a20, { emissive: glow, ei: 2.2 }), mVisor = std(0x100000, { emissive: visor, ei: 1.6, rough: 0.2 });
  const parts = [];
  const add = (parent, obj, delay = 0) => { parent.add(obj); parts.push({ obj, delay }); return obj; };
  for (const s of [-1, 1]) {
    const sh = J[s > 0 ? 'shoulderL' : 'shoulderR'], el = J[s > 0 ? 'elbowL' : 'elbowR'];
    const p = new THREE.Group(); p.add(at(rbox(1.2, 0.55, 1.2, mMetal, 0.12), 0, 0.08, 0)); p.add(at(rbox(1.24, 0.1, 0.5, mGlow, 0.03), 0, -0.08, 0));
    p.add(at(rbox(0.3, 0.3, 1.0, mDark, 0.06), s * 0.45, 0.4, 0)); add(sh, p, 0);
    const g = new THREE.Group(); g.add(at(rbox(1.02, 0.78, 1.02, mDark, 0.1), 0, -0.32, 0)); g.add(at(rbox(1.05, 0.08, 1.05, mGlow, 0.02), 0, -0.2, 0)); g.add(at(rbox(1.05, 0.08, 1.05, mGlow, 0.02), 0, -0.45, 0)); add(el, g, 0.08);
    const kn = J[s > 0 ? 'kneeL' : 'kneeR']; add(kn, at(rbox(0.7, 0.55, 0.25, mMetal, 0.08), 0, -0.1, 0.55), 0.12);
  }
  const core = new THREE.Group(); core.position.set(0, 1.35, 0.6);
  core.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 28), mMetal), 0, 0, 0, Math.PI / 2));
  core.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 28), mGlow), 0, 0, 0.03, Math.PI / 2)); add(J.torso, core, 0.04);
  add(J.head, at(rbox(1.36, 0.3, 0.12, mVisor, 0.05), 0, 0.68, 0.78), 0.1);
  const ant = new THREE.Group(); ant.position.set(0.55, 1.6, -0.2);
  ant.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), mDark), 0, 0.45, 0));
  ant.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), mVisor), 0, 0.92, 0)); add(J.head, ant, 0.14);
  const light = new THREE.PointLight(glow, 0, 4, 1.6); light.position.set(0, 1.35, 1.2); J.torso.add(light);
  function set(k, t) {
    for (const p of parts) showScaled(p.obj, clamp01((k - p.delay) / (1 - p.delay)));
    mGlow.emissiveIntensity = 1.6 + Math.sin(t * 5) * 0.6; light.intensity = popK(k) * 3;
  }
  set(0, 0);
  return { set, materials: { mGlow, mVisor } };
}

// ---------------------------------------------------------------- weapons
export function bananaKit(fighter, side = 'R') {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.3, -0.1); g.rotation.set(Math.PI / 2 - 0.35, 0, 0); hand.add(g);
  const yel = std(0xf6d23a, { rough: 0.5 }), yel2 = std(0xe9c12a, { rough: 0.55 }), brown = std(0x4a3014, { rough: 0.8 });
  const N = 6;
  for (let i = 0; i < N; i++) {
    const a = lerp(-0.75, 0.75, i / (N - 1)), R = 1.0;
    const w = 0.34 * Math.sin(Math.PI * (0.25 + 0.75 * (i + 0.5) / N)) + 0.06;
    const seg = rbox(w, 0.36, w, i % 2 ? yel2 : yel, w * 0.35);
    seg.position.set(0, Math.sin(a) * R + 0.75, Math.cos(a) * R - 1.0 + 0.4); seg.rotation.x = -a; g.add(seg);
  }
  g.add(at(rbox(0.12, 0.16, 0.12, brown, 0.03), 0, Math.sin(-0.75) + 0.75 - 0.12, Math.cos(-0.75) - 0.6, 0.75));   // stem in the fist
  g.add(at(rbox(0.1, 0.12, 0.1, brown, 0.03), 0, Math.sin(0.75) + 0.82, Math.cos(0.75) - 0.6));                    // tip
  g.scale.setScalar(1e-4);
  return { set(k) { showScaled(g, k, 1.25); }, group: g };
}

export function hammerKit(fighter, side = 'R') {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05); hand.add(g);
  const wood = std(0x3e2a1c, { rough: 0.75 }), grip = std(0x1a1a1e), metal = std(0x5c6068, { metal: 0.85, rough: 0.35 }), redM = std(0xb3202a, { rough: 0.4, metal: 0.3 }), shine = std(0xd8dce4, { metal: 0.95, rough: 0.2 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 10), wood), 0, -1.2, 0));
  for (let i = 0; i < 3; i++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10), grip), 0, 0.15 - i * 0.22, 0));
  const head = new THREE.Group(); head.position.y = -2.75; g.add(head);
  head.add(rbox(0.95, 0.95, 1.7, metal, 0.12));
  for (const z of [-0.55, 0.55]) head.add(at(rbox(1.0, 1.0, 0.16, redM, 0.04), 0, 0, z));
  for (const z of [-0.9, 0.9]) head.add(at(rbox(0.8, 0.8, 0.12, shine, 0.06), 0, 0, z));
  g.children.forEach((c) => { c.castShadow = true; });
  g.scale.setScalar(1e-4);
  return { set(k) { showScaled(g, k, 1); }, group: g };
}

// ---------------------------------------------------------------- pets
export function phoenixKit(scene, fighter, { side = 1 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g);
  const body = std(0xff6a12, { emissive: 0xff5a00, ei: 0.9, rough: 0.5 }), wingM = std(0xffb020, { emissive: 0xff8a10, ei: 1.4, side: THREE.DoubleSide }), gold = std(0xffd35a, { metal: 0.6, rough: 0.3 }), eye = std(0x111111);
  const bird = new THREE.Group(); bird.scale.setScalar(1.6); g.add(bird);
  bird.add(rbox(0.62, 0.6, 1.0, body, 0.18));
  const head = new THREE.Group(); head.position.set(0, 0.45, 0.5); bird.add(head);
  head.add(rbox(0.5, 0.5, 0.5, body, 0.14));
  head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 4), gold), 0, -0.04, 0.38, Math.PI / 2));
  for (const s of [-1, 1]) head.add(at(rbox(0.07, 0.1, 0.07, eye, 0.02), s * 0.17, 0.08, 0.24));
  for (let i = 0; i < 3; i++) head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 4), wingM), (i - 1) * 0.12, 0.38, -0.1, -0.5));   // crest
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.3, 0.12, 0); bird.add(w); const f = rbox(1.5, 0.06, 0.75, wingM, 0.03); f.position.x = s * 0.75; f.rotation.x = 0.7; w.add(f); const f2 = rbox(0.8, 0.05, 0.4, body, 0.02); f2.position.set(s * 1.55, 0, -0.1); w.add(f2); return { w, s }; });
  for (let i = 0; i < 3; i++) bird.add(at(rbox(0.12, 0.05, 1.4, wingM, 0.02), (i - 1) * 0.16, -0.1, -1.1, 0.35, (i - 1) * 0.18));       // tail feathers
  const light = new THREE.PointLight(0xff8a30, 0, 7, 1.6); bird.add(light);
  const trail = createParticles(scene, 90);
  const r = rng(11), ph = Array.from({ length: 90 }, () => [r(), r()]);
  const c = new THREE.Color(), tailW = new THREE.Vector3();
  const home = new THREE.Vector3(side * 2.9, 6.6, 0.8);
  // k: arrival (0 = far up and away, 1 = hovering next to the fighter)
  function set(k, t) {
    g.visible = k > 0.001;
    const a = ease.out(clamp01(k));
    g.position.set(home.x + (1 - a) * side * 9, home.y + (1 - a) * 7 + Math.sin(t * 2.4) * 0.25, home.z + (1 - a) * 3);
    bird.rotation.set(0.15 + (1 - a) * 0.6, -side * 0.5 * a, Math.sin(t * 1.3) * 0.1);
    for (const { w, s } of wings) w.rotation.z = s * (Math.sin(t * 9) * 0.65 + 0.15);
    light.intensity = k > 0.001 ? 6 : 0;
    g.updateMatrixWorld(true);
    for (let i = 0; i < 90; i++) {
      if (k <= 0.001) { trail.hide(i); continue; }
      const [p0, p1] = ph[i], age = ((t * 1.6 + p0) % 1);
      bird.localToWorld(tailW.set((p1 - 0.5) * (0.3 + age * 1.2), -0.1 - age * 0.6, -1.3 - age * 0.9));
      c.set(age < 0.3 ? 0xfff0a0 : 0xff5a10);
      trail.set(i, tailW.x, tailW.y - age * 1.2, tailW.z, 0.55 * (1 - age) + 0.1, (1 - age) * 0.7, c);
    }
    trail.commit();
  }
  set(0, 0);
  return { set, group: g, bird };
}

export function wolfKit(fighter, { side = -1, pos = null, fur = 0x7d838f, belly = 0xc9cdd6, eyes = 0x7ad8ff, size = 1.05 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g); g.position.set(...(pos || [side * 2.7, 0, 1.2]));
  const mF = std(fur, { rough: 0.9 }), mB = std(belly, { rough: 0.9 }), mE = std(0x041018, { emissive: eyes, ei: 2.5 }), mN = std(0x111114, { rough: 0.4 });
  const body = new THREE.Group(); body.position.y = 1.55; g.add(body);
  body.add(rbox(1.05, 0.95, 2.0, mF, 0.2));
  body.add(at(rbox(0.9, 0.3, 1.6, mB, 0.1), 0, -0.4, 0));
  body.add(at(rbox(1.15, 1.05, 0.8, mF, 0.25), 0, 0.12, 0.75));          // ruff / chest
  const head = new THREE.Group(); head.position.set(0, 0.55, 1.25); body.add(head);
  head.add(rbox(0.85, 0.75, 0.8, mF, 0.15));
  head.add(at(rbox(0.5, 0.36, 0.55, mB, 0.1), 0, -0.15, 0.55));
  head.add(at(rbox(0.18, 0.14, 0.12, mN, 0.04), 0, -0.02, 0.84));
  for (const s of [-1, 1]) { head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), mF), s * 0.27, 0.55, -0.1)); head.add(at(rbox(0.13, 0.09, 0.05, mE, 0.02), s * 0.2, 0.12, 0.41)); }
  const legs = [];
  for (const [x, z] of [[-0.35, 0.65], [0.35, 0.65], [-0.35, -0.7], [0.35, -0.7]]) { const l = new THREE.Group(); l.position.set(x, -0.35, z); body.add(l); l.add(at(rbox(0.3, 1.2, 0.32, mF, 0.08), 0, -0.6, 0)); legs.push(l); }
  const tail = new THREE.Group(); tail.position.set(0, 0.25, -1.0); body.add(tail);
  tail.add(at(rbox(0.3, 0.3, 1.0, mF, 0.12), 0, 0, -0.45)); tail.add(at(rbox(0.22, 0.22, 0.4, mB, 0.08), 0, 0, -1.05));
  g.scale.setScalar(1e-4);
  // k: appear; howl: 0..1 head-up howl amount
  function set(k, t, { howl = 0, run = 0 } = {}) {
    showScaled(g, k, size);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 15 + (i % 2 === (i < 2 ? 0 : 1) ? 0 : Math.PI)) * 0.75 * run; });
    body.position.y = 1.55 + Math.sin(t * 2.2) * 0.03;
    head.rotation.x = -howl * 0.9 + Math.sin(t * 1.4) * 0.04; head.rotation.y = side * -0.25 * (1 - howl);
    tail.rotation.set(0.45, Math.sin(t * 6) * 0.35, 0);
  }
  set(0, 0);
  return { set, group: g, head, body };
}

// dog: the wolf's little cousin (shiba colours, brown eyes, red collar, curly tail tip, tongue out)
export function dogKit(fighter, { side = -1, pos = null, fur = 0xd98a3c, belly = 0xfff0d6, collar = 0xc8262a, size = 0.8 } = {}) {
  const dog = wolfKit(fighter, { side, pos, fur, belly, eyes: 0x140a04, size });
  const mC = std(collar, { rough: 0.45 }), mG = std(0xffc94a, { metal: 0.7, rough: 0.3 }), mT = std(0xff6f86, { rough: 0.5 });
  dog.body.add(at(rbox(1.2, 0.2, 0.9, mC, 0.08), 0, 0.5, 0.85, 0.35));
  dog.body.add(at(rbox(0.22, 0.24, 0.1, mG, 0.05), 0, 0.12, 1.24));
  dog.head.add(at(rbox(0.22, 0.05, 0.4, mT, 0.02), 0.08, -0.32, 0.8, 0.35));
  return dog;
}

// frog: a round blocky frog with bulging eyes and a long tongue. set(k, t, { hop, tongue, aim })
//   hop 0..1 crouch -> stretched legs; tongue = length in world units (straight ahead of the frog)
export function frogKit(fighter, { pos = [2.6, 0, 1.2], skin = 0x4fc23a, belly = 0xe6f5a8, size = 1 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g); g.position.set(...pos);
  const mS = std(skin, { rough: 0.55 }), mD = std(0x2f8f2a, { rough: 0.6 }), mB = std(belly, { rough: 0.7 }), mW = std(0xffffff, { rough: 0.3 }), mK = std(0x111111, { rough: 0.2 }), mT = std(0xff5f7a, { rough: 0.35, emissive: 0xff3050, ei: 0.25 });
  const body = new THREE.Group(); body.position.y = 0.85; g.add(body);
  body.add(rbox(1.7, 1.15, 1.6, mS, 0.38));
  body.add(at(rbox(1.35, 0.6, 0.3, mB, 0.14), 0, -0.26, 0.72));
  body.add(at(rbox(1.5, 0.07, 0.12, mD, 0.03), 0, 0.08, 0.8));                                   // mouth line
  for (const s of [-1, 1]) {
    body.add(at(rbox(0.56, 0.56, 0.5, mS, 0.2), s * 0.5, 0.68, 0.4));
    body.add(at(rbox(0.42, 0.42, 0.14, mW, 0.12), s * 0.5, 0.72, 0.64));
    body.add(at(rbox(0.2, 0.26, 0.08, mK, 0.05), s * 0.47, 0.71, 0.72));
    body.add(at(rbox(0.3, 0.07, 0.3, mD, 0.03), s * 0.45, 0.6, -0.5));                            // back spots
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const back = new THREE.Group(); back.position.set(s * 0.85, -0.25, -0.35); body.add(back);
    back.add(at(rbox(0.5, 0.55, 1.05, mS, 0.2), s * 0.12, 0, 0)); back.add(at(rbox(0.7, 0.2, 0.75, mD, 0.08), s * 0.2, -0.45, 0.35)); legs.push(back);
    body.add(at(rbox(0.32, 0.75, 0.32, mS, 0.1), s * 0.6, -0.45, 0.55)); body.add(at(rbox(0.5, 0.15, 0.5, mD, 0.06), s * 0.62, -0.77, 0.68));
  }
  const tongue = new THREE.Group(); tongue.position.set(0, 0.02, 0.8); body.add(tongue);
  const strip = rbox(0.24, 0.1, 1, mT, 0.04); strip.position.z = 0.5; const tip = rbox(0.46, 0.3, 0.42, mT, 0.12); tongue.add(strip, tip);
  g.scale.setScalar(1e-4);
  function set(k, t, { hop = 0, tongue: len = 0 } = {}) {
    showScaled(g, k, size);
    const br = Math.sin(t * 5) * 0.03;
    body.scale.set(1 + br - hop * 0.08, 1 - br + hop * 0.18, 1 + br);
    body.position.y = 0.85 + hop * 0.2; for (const l of legs) l.rotation.x = hop * 1.1;
    tongue.visible = len > 0.02; strip.scale.z = Math.max(0.01, len); strip.position.z = len / 2; tip.position.z = len;
  }
  set(0, 0);
  return { set, group: g, body };
}

// ---------------------------------------------------------------- race: VAMPIRE (cape with a red lining, tall collar, fangs, bat wings)
export function vampireKit(fighter, { outer = 0x17121f, lining = 0xa3101c, glow = 0xff2030 } = {}) {
  const J = fighter.joints, parts = [];
  const mO = std(outer, { rough: 0.6 }), mL = std(lining, { rough: 0.5, emissive: 0x500008, ei: 0.5 }), mW = std(0xffffff, { rough: 0.25 }), mG = std(0x200004, { emissive: glow, ei: 1.8 }), mGold = std(0xe0b04a, { metal: 0.8, rough: 0.3 });
  const mMem = std(0x3a0a18, { rough: 0.5, side: THREE.DoubleSide, emissive: glow, ei: 0.18 });
  // collar: three tall panels behind and beside the head
  const col = new THREE.Group(); col.position.set(0, 2.0, -0.25); J.torso.add(col); parts.push({ obj: col, base: 1 });
  const panel = (w, h, x, z, ry, tilt) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const a = at(rbox(w, h, 0.1, mO, 0.04), 0, h / 2, -0.06), b = at(rbox(w * 0.92, h * 0.94, 0.06, mL, 0.03), 0, h / 2, 0.03); const t = new THREE.Group(); t.rotation.x = tilt; t.add(a, b); g.add(t); col.add(g); };
  panel(1.9, 1.15, 0, -0.62, 0, -0.18); panel(1.15, 1.25, 1.12, -0.18, -1.15, -0.2); panel(1.15, 1.25, -1.12, -0.18, 1.15, -0.2);
  // brooch
  const br = new THREE.Group(); br.position.set(0, 1.82, 0.6); J.torso.add(br); parts.push({ obj: br, base: 1 });
  br.add(rbox(0.42, 0.42, 0.12, mGold, 0.08)); br.add(at(rbox(0.24, 0.24, 0.14, mG, 0.06), 0, 0, 0.03));
  // fangs
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 5), mW); f.position.set(s * 0.13, 0.13, 0.79); f.rotation.x = Math.PI; J.head.add(f); parts.push({ obj: f, base: 1 }); }
  // cape: hinged rows that sway and lift when he moves (set(..., { lift }))
  const cape = new THREE.Group(); cape.position.set(0, 2.02, -0.62); J.torso.add(cape); parts.push({ obj: cape, base: 1 });
  const rows = []; let parent = cape;
  for (let i = 0; i < 6; i++) {
    const row = new THREE.Group(); row.position.y = i ? -0.68 : 0; parent.add(row);
    const w = 2.35 + i * 0.2;
    row.add(at(rbox(w, 0.74, 0.1, mO, 0.04), 0, -0.34, -0.05)); row.add(at(rbox(w * 0.96, 0.72, 0.06, mL, 0.02), 0, -0.34, 0.04));
    if (i === 5) for (let k = 0; k < 5; k++) row.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.42, 4), mO), (k - 2) * w / 5.2, -0.85, -0.04, Math.PI, Math.PI / 4));
    rows.push(row); parent = row;
  }
  // small bat wings above the shoulders
  const wings = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.6, 1.9, -0.8); J.torso.add(p);
    const pts = [[0, 0], [0.8, 0.9], [2.3, 1.35], [2.0, 0.55], [1.55, 0.75], [1.3, 0.05], [0.85, 0.3], [0.5, -0.3]];
    const w = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, y)))), mMem); w.castShadow = true; p.add(w);
    const spar = (x0, y0, x1, y1, th) => { const dx = (x1 - x0) * s, dy = y1 - y0; const b = rbox(Math.hypot(dx, dy), th, th, mO, th / 2.2); b.position.set((x0 + x1) * s / 2, (y0 + y1) / 2, 0.02); b.rotation.z = Math.atan2(dy, dx); p.add(b); };
    spar(0, 0, 0.8, 0.9, 0.14); spar(0.8, 0.9, 2.3, 1.35, 0.1); spar(0.8, 0.9, 1.55, 0.75, 0.07); spar(0.8, 0.9, 0.85, 0.3, 0.07);
    parts.push({ obj: p, base: 1.15 }); return { p, s };
  });
  function set(k, t, { lift = 0 } = {}) {
    for (const p of parts) showScaled(p.obj, k, p.base);
    rows.forEach((r, i) => { r.rotation.x = (i === 0 ? 0.1 + lift * 0.75 : 0.02 + lift * 0.1) + Math.sin(t * 2.6 - i * 0.7) * (0.025 + lift * 0.09); r.rotation.y = Math.sin(t * 1.7 - i * 0.5) * 0.03; });
    for (const { p, s } of wings) p.rotation.set(0.1, s * (0.35 + Math.sin(t * 4.5) * 0.22), s * 0.05);
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- a banana peel lying open (thrown on the floor)
export function bananaPeel() {
  const g = new THREE.Group(), yel = std(0xf4cf34, { rough: 0.55 }), inner = std(0xfff4c0, { rough: 0.7 }), brown = std(0x4a3014);
  g.add(rbox(0.5, 0.35, 0.5, yel, 0.14));
  for (let i = 0; i < 4; i++) {
    const flap = new THREE.Group(); flap.rotation.y = (i / 4) * Math.PI * 2 + 0.4; g.add(flap);
    flap.add(at(rbox(0.32, 0.08, 0.9, yel, 0.03), 0, 0, 0.55, -0.12)); flap.add(at(rbox(0.24, 0.02, 0.8, inner, 0.008), 0, 0.05, 0.55, -0.12));
  }
  g.add(at(rbox(0.14, 0.3, 0.14, brown, 0.05), 0, 0.3, 0)); g.scale.setScalar(1.3);
  return g;
}

// ---------------------------------------------------------------- a glowing orb that travels on an arc (power swap)
export function createOrb(scene, color = 0xffffff) {
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color }));
  core.material.color.multiplyScalar(2);
  const halo = glowSprite(color, 3.2); const light = new THREE.PointLight(color, 0, 10, 1.4);
  const g = new THREE.Group(); g.add(core, halo, light); scene.add(g); g.visible = false;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  return {
    // p 0..1 along an arc from `from` to `to` (Vector3s), height h
    set(p, from, to, h = 5) {
      g.visible = p > 0 && p < 1;
      if (!g.visible) { light.intensity = 0; return; }
      const e = ease.inOut(p); a.copy(from).lerp(to, e); a.y += Math.sin(Math.PI * e) * h; g.position.copy(a); light.intensity = 8;
      halo.scale.setScalar(3.2 + Math.sin(p * 40) * 0.4);
    },
    position: g.position,
  };
}

// ---------------------------------------------------------------- race: WEREWOLF (ears through the hood, nose, fangs, fur ruff, clawed paws, bushy tail)
export function werewolfKit(fighter, { fur = 0x9aa8c2, light = 0xe6ebf4, inner = 0xd98a8a, claw = 0xf4f0e2 } = {}) {
  const J = fighter.joints, parts = [];
  const mF = std(fur, { rough: 0.95 }), mL = std(light, { rough: 0.95 }), mI = std(inner, { rough: 0.8 }), mC = std(claw, { rough: 0.3 }), mN = std(0x101014, { rough: 0.25 });
  const add = (parent, obj, base = 1) => { parent.add(obj); parts.push({ obj, base }); return obj; };
  const cone = (r, h, m, seg = 4) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); c.castShadow = true; return c; };
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.56, 1.72, 0.1);
    const o = cone(0.42, 1.05, mF); o.scale.z = 0.5; o.position.y = 0.45; e.add(o);
    const i = cone(0.2, 0.52, mI); i.scale.z = 0.35; i.position.set(0, 0.26, 0.17); e.add(i);
    add(J.head, e); return { e, s };
  });
  const snout = new THREE.Group(); snout.position.set(0, 0.34, 0.75);                            // snout with a black nose, a grin line and two fangs
  snout.add(at(rbox(0.72, 0.4, 0.5, mL, 0.14), 0, 0, 0.14), at(rbox(0.3, 0.2, 0.16, mN, 0.07), 0, 0.17, 0.38), at(rbox(0.5, 0.035, 0.05, mN, 0.012), 0, -0.07, 0.385));
  for (const s of [-1, 1]) snout.add(at(cone(0.06, 0.2, mC, 5), s * 0.2, -0.19, 0.36, Math.PI));
  add(J.head, snout);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(J.head, at(cone(0.15, 0.5, i % 2 ? mL : mF), s * 0.98, 0.72 - i * 0.26, 0.62, 0.2, 0, -s * (1.9 + i * 0.12)));   // cheek tufts
  const ruff = new THREE.Group(); ruff.position.y = 2.02; add(J.torso, ruff);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, c = cone(0.3, 0.75, i % 2 ? mL : mF); c.position.set(Math.sin(a) * 1.0, -0.06, Math.cos(a) * 0.62); c.rotation.order = 'YXZ'; c.rotation.set(Math.PI - 0.75, a, 0); ruff.add(c); }
  for (const s of ['L', 'R']) {
    const paw = new THREE.Group(); paw.add(at(rbox(0.86, 0.52, 0.86, mF, 0.16), 0, -0.23, 0));
    for (let i = 0; i < 4; i++) paw.add(at(cone(0.075, 0.34, mC, 5), -0.3 + i * 0.2, -0.56, 0.3, Math.PI - 0.35));
    add(handOf(fighter, s), paw);
    const tuft = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, c = cone(0.17, 0.45, i % 2 ? mL : mF); c.position.set(Math.sin(a) * 0.46, 0.02, Math.cos(a) * 0.46); c.rotation.order = 'YXZ'; c.rotation.set(0.6, a, 0); tuft.add(c); }
    tuft.position.y = -0.18; add(J['elbow' + s], tuft);
  }
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, 0.1, -0.5); add(J.hips, tailRoot);
  const segs = []; let parent = tailRoot;
  [0.34, 0.5, 0.58, 0.5, 0.32].forEach((w, i) => { const g = new THREE.Group(); g.position.z = i ? -0.42 : 0; parent.add(g); g.add(at(rbox(w, w, 0.56, i > 2 ? mL : mF, w * 0.4), 0, 0, -0.22)); segs.push(g); parent = g; });
  function set(k, t, { wag = 0.3 } = {}) {
    for (const p of parts) showScaled(p.obj, k, p.base);
    for (const { e, s } of ears) e.rotation.set(-0.12, 0, -s * (0.28 + 0.08 * Math.max(0, Math.sin(t * 2.1 + s)) ** 6));
    segs.forEach((g, i) => { g.rotation.x = i === 0 ? 0.75 : -0.16; g.rotation.y = Math.sin(t * 5 - i * 0.7) * wag; });
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- race: GOBLIN (green tint over the skin, big ears, hooked nose, tusks, green claws, leather belt + spiked pad)
// Red's drawn face stays as it is: the green is a see-through layer that multiplies the skin colour and leaves the eyes white.
export function goblinKit(fighter, { skin = 0x76c442, dark = 0x4a8a2a, leather = 0x7a4a26 } = {}) {
  const J = fighter.joints, parts = [];
  const mS = std(skin, { rough: 0.6 }), mD = std(dark, { rough: 0.7 }), mI = std(0xd9a07a, { rough: 0.7 }), mW = std(0xf6f0dc, { rough: 0.3 }), mLe = std(leather, { rough: 0.85 }), mG = std(0xffc94a, { metal: 0.75, rough: 0.3 }), mM = std(0xb8bec8, { metal: 0.8, rough: 0.3 });
  const add = (parent, obj, base = 1) => { parent.add(obj); parts.push({ obj, base }); return obj; };
  const tint = new THREE.Color(0.50, 1.0, 0.34), white = new THREE.Color(1, 1, 1);
  const faceU = { uTint: { value: new THREE.Color(1, 1, 1) } };
  const mk = (front) => new THREE.ShaderMaterial({ uniforms: { uTint: faceU.uTint }, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uTint; varying vec2 vUv; void main(){ vec3 c = uTint; ${front ? 'for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec2 d = (vUv - vec2(0.5 + s * 0.21, 0.44)) / vec2(0.135, 0.085); c = mix(vec3(1.0), c, smoothstep(0.85, 1.05, length(d))); }' : ''} gl_FragColor = vec4(c, 1.0); }` });
  const side = mk(false), HS = 1.5, shell = new THREE.Mesh(new THREE.BoxGeometry(HS + 0.012, HS + 0.012, HS + 0.012), [side, side, side, side, mk(true), side]);
  shell.position.y = HS / 2; shell.renderOrder = 1; J.head.add(shell);
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.74, 0.72, -0.05);
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.5, 4), mS); o.scale.z = 0.36; o.castShadow = true; o.position.y = 0.62; e.add(o);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.21, 1.05, 4), mI); i.scale.z = 0.22; i.position.set(0, 0.52, 0.11); e.add(i);
    if (s < 0) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 16), mG); r.position.set(s * 0.16, 0.5, 0.08); e.add(r); }
    add(J.head, e); return { e, s };
  });
  const nose = new THREE.Group(); nose.position.set(0, 0.52, 0.78);
  nose.add(at(rbox(0.3, 0.26, 0.42, mS, 0.1), 0, 0, 0.14, 0.2), at(rbox(0.24, 0.24, 0.3, mS, 0.1), 0, -0.1, 0.38, 0.6), at(rbox(0.09, 0.09, 0.09, mD, 0.04), 0.1, 0.12, 0.2)); add(J.head, nose);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 5), mW); at(f, s * 0.2, 0.24, 0.8); add(J.head, f); }
  for (const s of ['L', 'R']) {
    const h = new THREE.Group(); h.add(at(rbox(0.84, 0.54, 0.84, mS, 0.12), 0, -0.23, 0));
    for (let i = 0; i < 4; i++) h.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 5), mD), -0.3 + i * 0.2, -0.55, 0.3, Math.PI - 0.35)); add(handOf(fighter, s), h);
  }
  const belt = new THREE.Group(); belt.position.y = 0.16; belt.add(rbox(2.16, 0.26, 1.18, mLe, 0.08), at(rbox(0.42, 0.36, 0.12, mG, 0.05), 0, 0, 0.6), at(rbox(0.5, 0.55, 0.3, mLe, 0.12), 0.72, -0.25, 0.6)); add(J.torso, belt);
  const pad = new THREE.Group(); pad.position.y = 0.1; pad.add(rbox(1.15, 0.42, 1.16, mLe, 0.16));
  for (const [x, z] of [[-0.25, 0.25], [0.25, 0.25], [0, -0.25]]) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 6), mM); k.position.set(x, 0.38, z); k.castShadow = true; pad.add(k); } add(J.shoulderL, pad);
  function set(k, t) {
    for (const p of parts) showScaled(p.obj, k, p.base);
    faceU.uTint.value.copy(white).lerp(tint, clamp01(k)); shell.visible = k > 0.001;
    for (const { e, s } of ears) e.rotation.set(-0.25, 0, -s * (1.22 + Math.sin(t * 3 + s) * 0.05));
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- weapon: FLAME SWORD. set(k, t, { power }): power 1 = normal burn, 2+ = roaring
export function flameSwordKit(scene, fighter, side = 'R') {
  const hand = handOf(fighter, side), g = new THREE.Group(); g.position.set(0, -0.28, 0.0); g.rotation.set(Math.PI / 2 - 0.3, 0, 0); hand.add(g);
  const gold = std(0xe8b23a, { metal: 0.8, rough: 0.28 }), grip = std(0x3a1a14, { rough: 0.8 }), gem = std(0x400000, { emissive: 0xff2010, ei: 2 });
  const edge = std(0xff8a20, { emissive: 0xff4a08, ei: 1.5, rough: 0.35 }), core = std(0xfff0b0, { emissive: 0xffc050, ei: 1.7, rough: 0.3 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 10), grip), 0, 0, 0), at(rbox(0.3, 0.26, 0.3, gold, 0.1), 0, -0.46, 0));
  g.add(at(rbox(1.25, 0.2, 0.32, gold, 0.08), 0, 0.46, 0), at(rbox(0.26, 0.26, 0.4, gem, 0.08), 0, 0.46, 0));
  for (const s of [-1, 1]) g.add(at(rbox(0.22, 0.4, 0.28, gold, 0.07), s * 0.58, 0.6, 0));
  const L = 3.5, sh = (w, l, wob) => { const s = new THREE.Shape(); s.moveTo(-w, 0); for (let i = 1; i <= 6; i++) s.lineTo(-w * (1 + wob * (i % 2 ? 0.28 : -0.1)), (l * 0.8 * i) / 6); s.lineTo(0, l); for (let i = 6; i >= 1; i--) s.lineTo(w * (1 + wob * (i % 2 ? -0.1 : 0.28)), (l * 0.8 * i) / 6); s.lineTo(w, 0); return s; };
  const ex = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  const b1 = new THREE.Mesh(ex(sh(0.3, L, 1), 0.1), edge); b1.position.set(0, 0.55, -0.05); b1.castShadow = true; const b2 = new THREE.Mesh(ex(sh(0.13, L * 0.86, 0), 0.16), core); b2.position.set(0, 0.55, -0.08); g.add(b1, b2);
  const N = 170, P = createParticles(scene, N), r = rng(23), ph = Array.from({ length: N }, () => [r(), r(), r(), r()]), light = new THREE.PointLight(0xff7a2a, 0, 9, 1.5); scene.add(light);
  const c = new THREE.Color(), v = new THREE.Vector3(), a = new THREE.Color(0xfff2b0), b = new THREE.Color(0xff8a18), d = new THREE.Color(0xff2a08);
  function set(k, t, { power = 1 } = {}) {
    showScaled(g, k, 1); hand.updateWorldMatrix(true, false); g.updateMatrixWorld(true);
    light.intensity = k > 0.01 ? (7 + Math.sin(t * 23) * 1.5) * k * Math.min(2.2, power) : 0; g.localToWorld(light.position.set(0, 2.4, 0.4));
    for (let i = 0; i < N; i++) {
      if (k < 0.01) { P.hide(i); continue; }
      const [p0, p1, p2, p3] = ph[i], life = 0.35 + p1 * 0.35, age = ((t / life + p0) % 1 + 1) % 1;
      g.localToWorld(v.set((p2 - 0.5) * 0.5, 0.6 + p3 * L * 0.95, (p1 - 0.5) * 0.3));
      c.copy(age < 0.35 ? a : b).lerp(age < 0.35 ? b : d, age < 0.35 ? age / 0.35 : (age - 0.35) / 0.65);
      P.set(i, v.x + Math.sin(t * 9 + p2 * 20) * 0.12 * age, v.y + age * (0.9 + 0.7 * power) * k, v.z + Math.cos(t * 8 + p1 * 20) * 0.12 * age, (0.62 * (1 - age) + 0.1) * (0.75 + 0.25 * power), Math.sin(Math.PI * Math.min(1, age * 1.2)) * 0.75 * k, c);
    }
    P.commit();
  }
  set(0, 0);
  return { set, group: g, light };
}

// ---------------------------------------------------------------- pet: BEAR (stands on its hind legs). set(k, t, { swipe, run, roar })
//   swipe 0..1: 0 paw raised high, 1 paw slammed through; undefined = arms down
export function bearKit(fighter, { pos = [2.4, 0, -2.4], fur = 0x96643e, light = 0xe6c294, size = 1 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g); g.position.set(...pos);
  const mF = std(fur, { rough: 0.95 }), mL = std(light, { rough: 0.95 }), mN = std(0x18100c, { rough: 0.35 }), mC = std(0xf6f0dc, { rough: 0.3 }), mR = std(0x9a2a2a, { rough: 0.6 });
  const body = new THREE.Group(); body.position.y = 1.15; g.add(body);
  body.add(at(rbox(2.3, 2.5, 1.75, mF, 0.55), 0, 1.15, 0), at(rbox(1.6, 1.75, 0.5, mL, 0.24), 0, 1.0, 0.7), at(rbox(0.5, 0.45, 0.45, mF, 0.2), 0, 0.2, -0.95));
  const head = new THREE.Group(); head.position.set(0, 2.5, 0.2); body.add(head);
  head.add(at(rbox(1.55, 1.3, 1.3, mF, 0.4), 0, 0.55, 0), at(rbox(0.8, 0.5, 0.55, mL, 0.18), 0, 0.36, 0.78), at(rbox(0.34, 0.22, 0.18, mN, 0.08), 0, 0.52, 1.06));
  const jaw = new THREE.Group(); jaw.position.set(0, 0.16, 0.55); head.add(jaw); jaw.add(at(rbox(0.66, 0.16, 0.5, mL, 0.07), 0, -0.02, 0.24), at(rbox(0.46, 0.06, 0.36, mR, 0.02), 0, 0.07, 0.24));
  for (const s of [-1, 1]) { head.add(at(rbox(0.5, 0.5, 0.28, mF, 0.2), s * 0.62, 1.22, 0), at(rbox(0.28, 0.28, 0.1, mL, 0.05), s * 0.62, 1.2, 0.14), at(rbox(0.16, 0.2, 0.08, mN, 0.05), s * 0.36, 0.7, 0.64), at(rbox(0.3, 0.08, 0.08, mN, 0.03), s * 0.36, 0.88, 0.65, 0, 0, s * 0.3)); const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), mC); head.add(at(f, s * 0.22, 0.14, 0.95, Math.PI)); }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 1.22, 1.95, 0.1); body.add(a); a.add(at(rbox(0.72, 1.6, 0.8, mF, 0.28), 0, -0.65, 0), at(rbox(0.78, 0.5, 0.86, mL, 0.2), 0, -1.45, 0.05)); for (let i = 0; i < 4; i++) a.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36, 5), mC), -0.24 + i * 0.16, -1.78, 0.32, Math.PI - 0.4)); return { a, s }; });
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.62, 0.15, 0); body.add(l); l.add(at(rbox(0.9, 1.2, 0.95, mF, 0.3), 0, -0.6, 0), at(rbox(0.88, 0.36, 1.25, mL, 0.14), 0, -1.1, 0.18)); return l; });
  g.scale.setScalar(1e-4);
  function set(k, t, { swipe, run = 0, roar = 0 } = {}) {
    showScaled(g, k, size);
    const br = Math.sin(t * 2.4) * 0.03; body.position.y = 1.15 + br + Math.abs(Math.sin(t * 11)) * 0.22 * run; body.rotation.set(0.22 * run - 0.12 * roar, 0, Math.sin(t * 11) * 0.09 * run);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 11 + i * Math.PI) * 0.7 * run; });
    arms.forEach(({ a, s }, i) => { a.rotation.set(Math.sin(t * 11 + (1 - i) * Math.PI) * 0.6 * run - 0.25 - roar * 1.9, 0, s * (0.16 + roar * 0.45)); });
    if (swipe != null) { const e = clamp01(swipe); arms[0].a.rotation.set(lerp(-2.9, -0.35, e), 0, lerp(-0.7, 0.55, e)); body.rotation.y = lerp(-0.45, 0.6, e); body.rotation.x = lerp(-0.15, 0.3, e); arms[1].a.rotation.x = -0.9; }
    head.rotation.x = -roar * 0.4 + Math.sin(t * 1.5) * 0.04; jaw.rotation.x = 0.1 + roar * 0.6 + (swipe != null ? 0.45 : 0);
  }
  set(0, 0);
  return { set, group: g, body, head };
}

// ---------------------------------------------------------------- ICE: a cluster of crystals growing out of the ground (or a fist). set(k): 0 hidden .. 1 grown
export function iceCluster({ n = 9, radius = 1.6, height = 2.2, seed = 5, inner = 0 } = {}) {
  const g = new THREE.Group(), r = rng(seed), items = [];
  const m = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x2a86d8, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.86, flatShading: true });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.5, d = inner + (radius - inner) * (0.45 + r() * 0.55), h = height * (0.55 + r() * 0.6), w = 0.16 * height * (0.7 + r() * 0.6);
    const s = new THREE.Group(); s.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); s.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 0.85, h * 0.7, 6), m), tip = new THREE.Mesh(new THREE.ConeGeometry(w, h * 0.42, 6), m); body.position.y = h * 0.35; tip.position.y = h * 0.91; body.castShadow = tip.castShadow = true;
    s.add(body, tip); g.add(s); items.push({ s, d: r() * 0.3 });
  }
  function set(k, y = 1) { g.visible = k > 0.001; for (const { s, d } of items) { const q = popK(clamp01((k * 1.3 - d) / 1)); s.scale.set(Math.max(1e-4, q), Math.max(1e-4, q * y), Math.max(1e-4, q)); } }
  set(0);
  return { group: g, set, material: m };
}
// power: ICE worn by a fighter: crystals on the casting fist and the shoulder
export function iceKit(fighter, side = 'L') {
  const a = iceCluster({ n: 7, radius: 0.42, height: 0.95, seed: 9 }), b = iceCluster({ n: 6, radius: 0.4, height: 1.0, seed: 14 });
  a.group.rotation.x = Math.PI; a.group.position.set(0, -0.3, 0); handOf(fighter, side).add(a.group);
  const s = side === 'L' ? 'R' : 'L'; b.group.position.set(0, 0.05, 0); fighter.joints['shoulder' + s].add(b.group);
  return { set(k) { a.set(k); b.set(k); } };
}

// ---------------------------------------------------------------- a glowing sword slash: a crescent in the y-z plane (seen from the side), sweeps and fades in ~0.35 s
export function createSlash(scene, { color = 0xff7a18, hot = 0xfff0b0, dur = 0.42 } = {}) {
  const m = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(color) }, uH: { value: new THREE.Color(hot) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; uniform vec3 uC, uH; varying vec2 vP; void main(){
      float r = length(vP), a = atan(vP.y, vP.x); float x = (2.2 - a) / 3.4;                    // 0 = start (top), 1 = end (bottom)
      float head = uK * 1.7, tail = head - 0.75; float along = smoothstep(tail, head, x) * step(x, head) * step(0.0, x) * step(x, 1.0);
      float w = 0.55 * sin(3.14159 * clamp(x, 0.0, 1.0)); float e = smoothstep(1.0 - w, 1.0, r) * smoothstep(1.02, 0.97, r);
      float k = along * e * (1.0 - smoothstep(0.6, 1.0, uK)); gl_FragColor = vec4(mix(uC, uH, pow(e, 3.0)) * k * 1.6, k); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), m); mesh.renderOrder = 6; scene.add(mesh); mesh.visible = false;
  // dir +1: swings toward +z, -1: toward -z; pos = centre of the arc
  function update(t, t0, pos, dir = 1, scale = 4) {
    const k = t0 == null ? -1 : (t - t0) / dur; mesh.visible = k > 0 && k < 1; if (!mesh.visible) return;
    m.uniforms.uK.value = k; mesh.position.copy(pos); mesh.rotation.set(0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0); mesh.scale.setScalar(scale);
  }
  return { update, mesh };
}
