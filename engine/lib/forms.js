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
  earth: { colors: [0xffe0a0, 0xc88a3a, 0x8a5220], light: 0xffb050 },    // dusty amber swirl (pair it with rockRing)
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

// ---------------------------------------------------------------- weapon: BOW (limbs run along the hand's z, the arrow points along -y: straight ahead when the arm is raised)
export function arrowMesh() {
  const g = new THREE.Group(), wood = std(0xc89a5a, { rough: 0.7 }), tip = std(0xdfe6f0, { metal: 0.8, rough: 0.25, emissive: 0xffd080, ei: 0.35 }), fl = std(0xff4a3a, { rough: 0.6, emissive: 0xff2a1a, ei: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 8), wood); shaft.rotation.x = Math.PI / 2; g.add(shaft);
  const h = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 4), tip); h.rotation.x = Math.PI / 2; h.position.z = 1.3; g.add(h);
  for (let i = 0; i < 3; i++) { const f = rbox(0.04, 0.34, 0.5, fl, 0.015); const p = new THREE.Group(); p.rotation.z = i * Math.PI * 2 / 3; f.position.set(0, 0.17, -0.95); p.add(f); g.add(p); }
  return g;                                                                                   // points along +z
}
export function bowKit(fighter, side = 'R') {
  const hand = handOf(fighter, side), g = new THREE.Group(); g.position.set(0, -0.32, 0); hand.add(g);
  const wood = std(0x8a4a22, { rough: 0.55 }), gold = std(0xffc94a, { metal: 0.6, rough: 0.3, emissive: 0x6a3a00, ei: 0.4 }), grip = std(0x2a1a14, { rough: 0.8 }), strM = new THREE.MeshBasicMaterial({ color: 0xf4ecd8 });
  g.add(rbox(0.3, 0.3, 0.6, grip, 0.08));
  const pts = [[0, 0.28], [-0.12, 0.8], [0.12, 1.35], [0.62, 1.85]];                          // [y back toward the archer, z along the limb]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const [y0, z0] = pts[i], [y1, z1] = pts[i + 1], L = Math.hypot(y1 - y0, z1 - z0); const b = rbox(0.24 - i * 0.04, 0.2 - i * 0.03, L + 0.08, wood, 0.05); b.position.set(0, (y0 + y1) / 2, s * (z0 + z1) / 2); b.rotation.x = -s * Math.atan2(y1 - y0, z1 - z0); g.add(b); }
    g.add(at(rbox(0.24, 0.24, 0.2, gold, 0.06), 0, 0.62, s * 1.85));
  }
  const str = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), strM); g.add(m); return m; });
  const arrow = arrowMesh(); arrow.rotation.x = Math.PI / 2; g.add(arrow);
  g.scale.setScalar(1e-4);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // draw 0..1 = string pulled back; arrow = is one on the string
  function set(k, { draw = 0, arrow: has = false } = {}) {
    showScaled(g, k, 1.1); const y = 0.62 + draw * 1.1;
    str.forEach((m, i) => { a.set(0, 0.62, (i ? 1 : -1) * 1.85); b.set(0, y, 0); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); });
    arrow.visible = has; arrow.position.set(0, y - 1.15, 0);
  }
  set(0);
  return { set, group: g };
}

// ---------------------------------------------------------------- pet: EAGLE (placed in the world by the shot; faces +z). set(k, t, { flap 0..1, tuck 0..1 = wings swept back for a dive })
export function eagleKit(scene, { size = 1.35 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const br = std(0x6b4226, { rough: 0.75 }), dk = std(0x43281a, { rough: 0.8 }), wh = std(0xf6f1e6, { rough: 0.7 }), ye = std(0xffbe2e, { rough: 0.4 }), ey = std(0x141008, { rough: 0.2 });
  const bird = new THREE.Group(); g.add(bird);
  bird.add(rbox(0.8, 0.75, 1.35, br, 0.24));
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.78); bird.add(head);
  head.add(rbox(0.62, 0.6, 0.62, wh, 0.18)); head.add(at(rbox(0.24, 0.24, 0.36, ye, 0.07), 0, -0.05, 0.42)); head.add(at(rbox(0.18, 0.22, 0.14, ye, 0.05), 0, -0.17, 0.56));
  for (const s of [-1, 1]) { head.add(at(rbox(0.08, 0.13, 0.12, ey, 0.03), s * 0.3, 0.06, 0.16)); head.add(at(rbox(0.1, 0.06, 0.26, dk, 0.02), s * 0.3, 0.16, 0.16, 0.25)); }
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.36, 0.2, 0.1); bird.add(w);
    const f = rbox(1.35, 0.12, 0.95, br, 0.05); f.position.x = s * 0.66; w.add(f);
    const o = new THREE.Group(); o.position.x = s * 1.3; w.add(o);
    for (let i = 0; i < 4; i++) o.add(at(rbox(1.25 - i * 0.18, 0.08, 0.28, i % 2 ? dk : br, 0.03), s * (0.55 - i * 0.08), 0, 0.32 - i * 0.26, 0, s * (0.05 + i * 0.1), 0));
    return { w, o, s };
  });
  for (let i = 0; i < 3; i++) bird.add(at(rbox(0.3, 0.08, 0.9, wh, 0.03), (i - 1) * 0.24, 0, -1.0, 0.1, (i - 1) * -0.2));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bird.add(at(rbox(0.08, 0.3, 0.1, ye, 0.03), s * 0.24 + (i - 1) * 0.1, -0.5, 0.35, -0.4));
  g.scale.setScalar(1e-4);
  function set(k, t, { flap = 1, tuck = 0 } = {}) {
    showScaled(g, k, size); const a = Math.sin(t * 9) * 0.55 * flap;
    for (const { w, o, s } of wings) { w.rotation.set(0, s * tuck * 0.9, s * (a + 0.12)); o.rotation.set(0, s * tuck * 0.7, s * (Math.sin(t * 9 - 0.7) * 0.45 * flap)); }
    bird.position.y = -a * 0.25;
  }
  set(0, 0);
  return { set, group: g, bird };
}

// ---------------------------------------------------------------- EARTH power: rocks floating around a fighter + a big cracked boulder
export function boulder({ radius = 1, glow = 0xff9a30, seed = 5 } = {}) {
  const g = new THREE.Group(), r = rng(seed), geo = new THREE.IcosahedronGeometry(radius, 1), p = geo.attributes.position, seen = {};
  for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const k = (seen[key] ??= 0.82 + r() * 0.32); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x9a6f4a, roughness: 0.95, flatShading: true, emissive: 0x5a2e0c, emissiveIntensity: 0.35 })); rock.castShadow = true; g.add(rock);
  const mG = new THREE.MeshBasicMaterial({ color: new THREE.Color(glow).multiplyScalar(1.4) });
  for (let i = 0; i < 9; i++) { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); const c = rbox(0.1 * radius, 0.5 * radius, 0.1 * radius, mG, 0.02); c.castShadow = false; c.position.copy(v).multiplyScalar(radius * 0.9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v); c.rotateZ(r() * 3); g.add(c); }
  return g;
}
export function rockRing(scene, fighter, { count = 8, seed = 9 } = {}) {
  const r = rng(seed), m = std(0x8c6848, { rough: 0.95 }), m2 = std(0x6a5648, { rough: 0.95 });
  const rocks = Array.from({ length: count }, (_, i) => { const x = rbox(0.28 + r() * 0.3, 0.26 + r() * 0.24, 0.28 + r() * 0.3, i % 2 ? m : m2, 0.06); scene.add(x); return { x, h: 0.6 + r() * 3.6, rad: 1.9 + r() * 0.5, sp: 0.9 + r() * 0.5, sc: 0.8 + r() * 0.5 }; });
  return { set(k, t) { const b = fighter.root.position; rocks.forEach(({ x, h, rad, sp, sc }, i) => { const a = (i / count) * 6.283 + t * sp; x.position.set(b.x + Math.cos(a) * rad, b.y + h * Math.min(1, k) + Math.sin(t * 2 + i) * 0.15, b.z + Math.sin(a) * rad); x.rotation.set(t * sp, a, i); showScaled(x, k, sc); }); } };
}

// ---------------------------------------------------------------- FIRE ultimate: a low-poly fireball (bright core, licking flame spikes, halo). spin(t) every frame
export function fireball({ radius = 0.6, seed = 12 } = {}) {
  const g = new THREE.Group(), r = rng(seed), mk = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.8, 2), mk(0xffd060, 1.15)));
  const mats = [mk(0xff8a1a, 1.05), mk(0xff4a10, 1.0), mk(0xffb030, 1.1)], spikes = [];
  for (let i = 0; i < 26; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), m = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.38, radius * 1.0, 5), mats[i % 3]);
    m.position.copy(v).multiplyScalar(radius * 0.85); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(m); spikes.push([m, r() * 6.28]);
  }
  g.add(glowSprite(0xff5a10, radius * 5));
  return { group: g, spin(t) { g.rotation.set(t * 1.3, t * 2.1, 0); for (const [m, p] of spikes) m.scale.y = 0.9 + 0.45 * Math.sin(t * 17 + p); } };
}
