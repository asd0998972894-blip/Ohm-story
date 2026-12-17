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
  fire:   { colors: [0xfff2b0, 0xffa020, 0xff3a10], light: 0xff7a2a },
  water:  { colors: [0xe8fbff, 0x4ac8ff, 0x1a5aff], light: 0x3aa8ff },
  earth:  { colors: [0xffe2a8, 0xd0904a, 0x8a5426], light: 0xffa050 },
  poison: { colors: [0xeaffb0, 0x9cff3a, 0xb050ff], light: 0x8aff40 },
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
        const life = kind === 'fire' ? 0.55 + p1 * 0.35 : kind === 'poison' ? 1.4 + p1 * 0.8 : kind === 'earth' ? 1.1 + p1 * 0.6 : 0.9 + p1 * 0.5;
        const age = ((t / life + p0) % 1 + 1) % 1;
        const onFeet = p3 < 0.3;
        let x, y, z, size;
        if (kind === 'fire') {
          if (onFeet) { const a = p2 * 6.28 + t * 0.6; const rr = 1.7 * scale * (1 - age * 0.3); x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.1 + age * 2.2 * scale; size = (0.7 * (1 - age) + 0.15) * scale; }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const sw = Math.sin(t * 7 + p2 * 20) * 0.12; x = h.x + (p2 - 0.5) * 0.45 + sw * age; z = h.z + (p1 - 0.5) * 0.45; y = h.y + age * 1.9 * scale; size = (0.85 * (1 - age) + 0.15) * scale; }
          cA.set(A.colors[0]); cB.set(A.colors[age < 0.4 ? 1 : 2]); c.copy(cA).lerp(cB, clamp01(age * 1.6));
        } else if (kind === 'earth') {
          // dust swirling up from the feet; small grit circling the fists
          if (onFeet) { const a = p2 * 6.28 + t * 1.2; const rr = (1.3 + age * 0.9) * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.1 + age * 1.4 * scale; size = (0.55 + age * 0.5) * scale; }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const a = t * 4 + p2 * 6.28; const rr = (0.55 + p1 * 0.2) * scale; x = h.x + Math.cos(a) * rr; z = h.z + Math.sin(a) * rr; y = h.y + Math.sin(a * 2 + p1 * 4) * 0.25 * scale; size = (0.16 + p1 * 0.16) * scale; }
          c.set(A.colors[p1 < 0.2 ? 0 : p1 < 0.65 ? 1 : 2]);
        } else if (kind === 'poison') {
          // bubbles and smoke rising slowly, wobbling, green turning purple as they rise
          if (onFeet) { const a = p2 * 6.28 + t * 0.4; const rr = (1.2 + Math.sin(age * 3 + p1 * 6) * 0.3) * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.2 + age * 3.2 * scale; size = (0.5 + age * 0.4) * scale; }
          else { const h = p3 < 0.65 ? hp.L : hp.R; x = h.x + (p2 - 0.5) * 0.5 + Math.sin(t * 3 + p1 * 9) * 0.15; z = h.z + (p1 - 0.5) * 0.5; y = h.y + age * 1.6 * scale; size = (0.3 + age * 0.45) * scale; }
          cA.set(A.colors[1]); cB.set(A.colors[2]); c.copy(cA).lerp(cB, clamp01(age * 1.3)); if (p1 < 0.15) c.set(A.colors[0]);
        } else {
          if (onFeet) { const a = p2 * 6.28 + t * 2.2 + age * 4; const rr = 1.5 * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.2 + age * 4.5 * scale; size = 0.35 * scale * (1 - age * 0.5); }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const a = t * 6 + p2 * 6.28; const rr = (0.45 + 0.2 * Math.sin(age * 6.28)) * scale; x = h.x + Math.cos(a) * rr; z = h.z + Math.sin(a) * rr; y = h.y + Math.sin(a * 1.5 + p1 * 5) * 0.35 * scale + (age - 0.5) * 0.3; size = (0.32 + p1 * 0.25) * scale; }
          c.set(A.colors[p1 < 0.25 ? 0 : p1 < 0.7 ? 1 : 2]);
        }
        const fade = Math.sin(Math.PI * Math.min(1, age * 1.15));
        P.set(i, x, y, z, size * (0.6 + 0.4 * k), fade * k * (kind === 'fire' ? 0.9 : kind === 'poison' ? 0.6 : 0.8), c);
      }
    }
    for (; i < count; i++) P.hide(i);
    P.commit();
    // hand lights + ground ring take the strongest kind's colour
    const [mainKind, mainK] = list.sort((a, b) => b[1] - a[1])[0] || ['fire', 0];
    lights.forEach((l, li) => { l.position.copy(li ? hp.R : hp.L); l.color.set(AURA[mainKind].light); l.intensity = mainK * (5 + Math.sin(t * 17 + li) * 1.2) * (mainKind === 'poison' ? 0.3 : 1); });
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
export function phoenixKit(scene, fighter, { side = 1, home: homeAt = null, scale = 1.6 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g);
  const body = std(0xff6a12, { emissive: 0xff5a00, ei: 0.9, rough: 0.5 }), wingM = std(0xffb020, { emissive: 0xff8a10, ei: 1.4, side: THREE.DoubleSide }), gold = std(0xffd35a, { metal: 0.6, rough: 0.3 }), eye = std(0x111111);
  const bird = new THREE.Group(); bird.scale.setScalar(scale); g.add(bird);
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
  const home = new THREE.Vector3(...(homeAt || [side * 2.9, 6.6, 0.8]));   // local to the fighter; the shot may move it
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
  return { set, group: g, bird, home };
}

export function wolfKit(fighter, { side = -1, pos = null, fur = 0x7d838f, belly = 0xc9cdd6, eyes = 0x7ad8ff } = {}) {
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
    showScaled(g, k, 1.05);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 15 + (i % 2 === (i < 2 ? 0 : 1) ? 0 : Math.PI)) * 0.75 * run; });
    body.position.y = 1.55 + Math.sin(t * 2.2) * 0.03;
    head.rotation.x = -howl * 0.9 + Math.sin(t * 1.4) * 0.04; head.rotation.y = side * -0.25 * (1 - howl);
    tail.rotation.set(0.45, Math.sin(t * 6) * 0.35, 0);
  }
  set(0, 0);
  return { set, group: g, head };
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

// ================================================================ Spin Battle v2 (EP2) parts
// ---------------------------------------------------------------- race: SLIME (a wobbling green jelly body; face and hair stay outside)
export function slimeKit(scene, fighter, { color = 0x5cff7a, seed = 21 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g);
  const jelly = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, emissive: color, emissiveIntensity: 0.18, depthWrite: false });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9dffb0, roughness: 0.05, transparent: true, opacity: 0.22, emissive: 0x3aff6a, emissiveIntensity: 0.25, depthWrite: false, side: THREE.BackSide });
  const body = new THREE.Group(); body.position.y = 2.35; g.add(body);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), jelly); blob.scale.set(1.95, 2.45, 1.45); blob.renderOrder = 3; body.add(blob);
  const rim = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skin); rim.scale.set(2.02, 2.52, 1.52); rim.renderOrder = 2; body.add(rim);
  // a puddle around the feet, drips on the shoulders, bubbles inside
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.22, 40), jelly); puddle.position.y = 0.1; puddle.renderOrder = 3; g.add(puddle);
  const drips = [];
  for (const [x, z, s] of [[-1.25, 0.45, 0.42], [1.3, 0.35, 0.36], [0.55, 0.72, 0.3], [-0.6, -0.6, 0.34]]) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), jelly); d.scale.set(s, s * 1.35, s); d.position.set(x, 2.15, z); d.renderOrder = 3; body.add(d); drips.push({ d, s, y: 2.15 });
  }
  const bubM = new THREE.MeshBasicMaterial({ color: 0xd8ffe0, transparent: true, opacity: 0.6, depthWrite: false });
  const r = rng(seed), bubbles = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + r() * 0.1, 10, 8), bubM); body.add(m); return { m, a: r() * 6.28, rr: 0.5 + r() * 1.0, sp: 0.25 + r() * 0.35, ph: r() }; });
  const light = new THREE.PointLight(0x5cff7a, 0, 6, 1.6); light.position.set(0, 2.5, 2); g.add(light);
  // squish: 0..1 extra squash (hit / heal pulse)
  function set(k, t, { squish = 0 } = {}) {
    const kk = popK(k); g.visible = k > 0.001; g.scale.setScalar(Math.max(1e-4, kk));
    const w = Math.sin(t * 5.2) * 0.045 + squish * 0.18 * Math.sin(t * 24);
    body.scale.set(1 + w, 1 - w, 1 + w * 0.8);
    body.position.y = 2.35 - squish * 0.2;
    drips.forEach(({ d, s, y }, i) => { const a = ((t * 0.35 + i * 0.27) % 1); d.position.y = y - a * 0.9; d.scale.set(s * (1 - a * 0.3), s * (1.35 + a * 0.6), s * (1 - a * 0.3)); });
    for (const b of bubbles) { const a = ((t * b.sp + b.ph) % 1); b.m.position.set(Math.cos(b.a + t * 0.4) * b.rr, -2 + a * 3.8, Math.sin(b.a + t * 0.4) * b.rr * 0.6); b.m.visible = a < 0.95; }
    light.intensity = kk * (2.5 + squish * 6);
  }
  set(0, 0);
  return { set, group: g, material: jelly };
}

// ---------------------------------------------------------------- race: GOBLIN (long green ears out of the hood, two small fangs)
// Small and quick: the shot can also shrink the fighter (root.scale ~0.88). The hood, emblem and accent stay.
export function goblinKit(fighter, { ear = 0x7ee052, earIn = 0xe8907a } = {}) {
  const J = fighter.joints;
  const mEar = std(ear, { rough: 0.55 }), mIn = std(earIn, { rough: 0.6 }), mTooth = std(0xfffbea, { rough: 0.3 });
  const ears = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 1.0, 0.9, 0.3); J.head.add(pivot);
    const e = new THREE.Group(); pivot.add(e);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.15, 4), mEar); outer.scale.z = 0.35; outer.rotation.z = -s * Math.PI / 2; outer.position.x = s * 0.55; outer.castShadow = true; e.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.8, 4), mIn); inner.scale.z = 0.2; inner.rotation.z = -s * Math.PI / 2; inner.position.set(s * 0.46, 0, 0.07); e.add(inner);
    e.rotation.z = s * 0.45;   // tips point up and out
    ears.push({ pivot, e, s });
  }
  const fangs = new THREE.Group(); fangs.position.set(0, 0.2, 0.77); J.head.add(fangs);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), mTooth); f.rotation.x = Math.PI; f.position.x = s * 0.1; fangs.add(f); }
  function set(k, t) {
    for (const { pivot, e, s } of ears) { showScaled(pivot, k, 1); e.rotation.z = s * (0.38 + Math.sin(t * 3.1 + s) * 0.05); }
    showScaled(fangs, k, 1);
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- weapon: SPEAR (held in the fist; the blade points out along the forearm)
export function spearKit(fighter, side = 'R', { glow = 0x22d3ff } = {}) {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05); hand.add(g);
  const wood = std(0x6a4426, { rough: 0.7 }), wrap = std(0x1d2130, { rough: 0.9 }), steel = std(0xd9dee8, { metal: 0.9, rough: 0.22 }), acc = std(0x0a1a20, { emissive: glow, ei: 1.6 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 4.6, 10), wood), 0, -0.6, 0));
  for (let i = 0; i < 3; i++) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), wrap), 0, 0.2 - i * 0.2, 0));
  const head = new THREE.Group(); head.position.y = -2.95; g.add(head);
  head.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.28, 10), acc), 0, 0.05, 0));
  const blade = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), steel); blade.scale.set(0.55, 1.6, 0.16); blade.position.y = -0.75; head.add(blade);
  const butt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), steel); butt.position.y = 1.75; g.add(butt);
  const tipGlow = glowSprite(glow, 1.2); tipGlow.position.y = -0.9; head.add(tipGlow);
  g.children.forEach((c) => { c.castShadow = true; });
  g.scale.setScalar(1e-4);
  // shine: 0..1 flash on the blade (a thrust)
  return { set(k, t = 0, { shine = 0 } = {}) { showScaled(g, k, 1); tipGlow.material.opacity = 0.25 + shine * 0.75; tipGlow.scale.setScalar(1.2 + shine * 2.5); }, group: g, tip: head };
}

// ---------------------------------------------------------------- pet: CHICKEN (a small fierce blocky chicken on the ground)
export function chickenKit(fighter, { side = 1, pos = null } = {}) {
  const g = new THREE.Group(); fighter.root.add(g); g.position.set(...(pos || [side * 2.4, 0, 1.4]));
  const white = std(0xf6f2ea, { rough: 0.85 }), red = std(0xd8262e, { rough: 0.5 }), beak = std(0xffb21a, { rough: 0.45 }), eye = std(0x111111, { rough: 0.3 });
  const body = new THREE.Group(); body.position.y = 1.05; g.add(body);
  body.add(rbox(0.95, 0.9, 1.15, white, 0.25));
  const tail = new THREE.Group(); tail.position.set(0, 0.25, -0.55); body.add(tail);
  for (let i = 0; i < 3; i++) tail.add(at(rbox(0.16, 0.6, 0.12, white, 0.05), (i - 1) * 0.16, 0.25, -0.05, -0.5, 0, (i - 1) * 0.3));
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.5, 0.15, 0); body.add(w); w.add(at(rbox(0.12, 0.55, 0.8, white, 0.05), s * 0.04, -0.12, -0.05)); return { w, s }; });
  const head = new THREE.Group(); head.position.set(0, 0.6, 0.45); body.add(head);
  head.add(rbox(0.58, 0.62, 0.55, white, 0.16));
  head.add(at(rbox(0.12, 0.3, 0.38, red, 0.05), 0, 0.42, 0));                          // comb
  head.add(at(rbox(0.1, 0.2, 0.1, red, 0.04), 0, -0.25, 0.3));                          // wattle
  head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), beak), 0, 0.02, 0.38, Math.PI / 2));
  for (const s of [-1, 1]) {
    head.add(at(rbox(0.08, 0.1, 0.06, eye, 0.02), s * 0.17, 0.12, 0.28));
    head.add(at(rbox(0.16, 0.04, 0.04, eye, 0.01), s * 0.17, 0.22, 0.29, 0, 0, s * 0.35));   // angry brow
  }
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.22, -0.4, 0.05); body.add(l); l.add(at(rbox(0.08, 0.6, 0.08, beak, 0.03), 0, -0.3, 0)); l.add(at(rbox(0.3, 0.05, 0.36, beak, 0.02), 0, -0.6, 0.08)); return l; });
  g.scale.setScalar(1e-4);
  // peck 0..1 (head jabs forward), flap 0..1 (wings beat), hop 0..1 (jump arc), run 0..1 (legs)
  function set(k, t, { peck = 0, flap = 0, hop = 0, run = 0 } = {}) {
    showScaled(g, k, 1.15);
    body.position.y = 1.05 + Math.abs(Math.sin(t * 5)) * 0.04 + Math.sin(Math.PI * clamp01(hop)) * 1.6;
    body.rotation.x = peck * 0.5;
    head.position.z = 0.45 + peck * 0.35; head.rotation.x = peck * 0.6 + Math.sin(t * 7) * 0.05 * (1 - peck);
    for (const { w, s } of wings) w.rotation.z = s * (flap * (0.6 + Math.sin(t * 30) * 0.6));
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 16 + i * Math.PI) * 0.7 * run; });
    tail.rotation.x = Math.sin(t * 4) * 0.08;
  }
  set(0, 0);
  return { set, group: g, head };
}

// ---------------------------------------------------------------- rocks orbiting the waist (EARTH power, with createAura 'earth')
export function rockOrbitKit(fighter, { count = 6, seed = 41 } = {}) {
  const g = new THREE.Group(); g.position.y = 3.0; fighter.root.add(g);
  const m = std(0xb8875a, { rough: 0.9, emissive: 0xff8a30, ei: 0.08 }), m2 = std(0x9a7048, { rough: 0.9, emissive: 0xff8a30, ei: 0.08 });
  const r = rng(seed), rocks = Array.from({ length: count }, (_, i) => { const s = 0.5 + r() * 0.35; const x = rbox(s, s * (0.7 + r() * 0.4), s, i % 2 ? m : m2, s * 0.2); g.add(x); return { x, a: (i / count) * 6.28, y: (r() - 0.5) * 1.6, sp: 0.8 + r() * 0.5, spin: r() * 3 }; });
  // gather 0..1: rocks fly in to the fist (hand world position given) for a throw
  function set(k, t) {
    showScaled(g, k, 1);
    for (const o of rocks) { const a = o.a + t * o.sp; o.x.position.set(Math.cos(a) * 2.3, o.y + Math.sin(t * 2 + o.a) * 0.2, Math.sin(a) * 1.8); o.x.rotation.set(t * o.spin, t * o.spin * 0.7, 0); }
  }
  set(0, 0);
  return { set, group: g };
}

// ---------------------------------------------------------------- SHOUT: sound-wave rings travelling out from the mouth
export function createShout(scene, { color = 0x22d3ff, rings = 6 } = {}) {
  const list = Array.from({ length: rings }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(m); return m;
  });
  const q = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3();
  // t0..t1 = shouting; from = mouth (Vector3), dir = facing (Vector3, normalised)
  function update(t, t0, t1, from, dir, { reach = 9 } = {}) {
    q.setFromUnitVectors(zAxis, d.copy(dir).normalize());
    list.forEach((m, i) => {
      const age = t0 == null ? -1 : ((t - t0) * 1.6 - i / rings);
      const live = t0 != null && t >= t0 && t < t1 + 0.7 && age >= 0 && (t - i / rings / 1.6) < t1;
      const a = live ? age % 1 : 0;
      m.visible = live;
      if (!live) return;
      m.position.copy(from).addScaledVector(d, a * reach); m.quaternion.copy(q);
      m.scale.setScalar(0.4 + a * 3.2); m.material.opacity = (1 - a) * 0.85;
    });
  }
  update(0, null, 0, v3, zAxis);
  return { update };
}

// ---------------------------------------------------------------- METEOR: a burning rock falling from the sky with a fire trail
export function createMeteor(scene, { size = 2.2, seed = 51 } = {}) {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const rockM = std(0x3a2a22, { rough: 0.9, emissive: 0xff4a10, ei: 0.55 });
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), rockM); rock.castShadow = true; g.add(rock);
  const pos = rock.geometry.attributes.position, r = rng(seed);
  for (let i = 0; i < pos.count; i++) { const f = 0.82 + r() * 0.3; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f); }
  rock.geometry.computeVertexNormals();
  const halo = glowSprite(0xff7a20, size * 5); g.add(halo);
  const light = new THREE.PointLight(0xff6a20, 0, 40, 1.4); g.add(light);
  const N = 220, P = createParticles(scene, N), ph = Array.from({ length: N }, () => [r(), r(), r()]);
  const c = new THREE.Color(), p = new THREE.Vector3(), dir = new THREE.Vector3();
  // target ring on the ground (warning)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  // tStart..tHit: falls from `from` to `to` (Vector3s, world). After tHit it is hidden (use createBurst for the blast).
  function update(t, tStart, tHit, from, to) {
    const on = tStart != null && t >= tStart && t < tHit;
    g.visible = on;
    const warn = tStart != null && t >= tStart - 0.6 && t < tHit;
    ring.visible = warn;
    if (warn) { const w = clamp01((t - tStart + 0.6) / (tHit - tStart + 0.6)); ring.position.set(to.x, to.y + 0.07, to.z); ring.scale.setScalar(2 + w * 4); ring.material.opacity = (0.35 + 0.35 * Math.sin(t * 20)) * (0.4 + w * 0.6); }
    if (!on) { light.intensity = 0; for (let i = 0; i < N; i++) P.hide(i); P.commit(); return; }
    const k = ease.in(clamp01((t - tStart) / (tHit - tStart)));
    g.position.copy(from).lerp(to, k); g.position.y += size * 0.6;
    rock.rotation.set(t * 2.2, t * 1.4, 0);
    dir.copy(from).sub(to).normalize();
    light.intensity = 25 + k * 60; halo.material.opacity = 0.9;
    for (let i = 0; i < N; i++) {
      const [a, b, s] = ph[i], age = ((t * 2.4 + a) % 1);
      p.copy(g.position).addScaledVector(dir, age * (6 + 10 * k) * (0.6 + s * 0.6));
      p.x += (b - 0.5) * size * 1.6 * (0.4 + age); p.z += (s - 0.5) * size * 1.6 * (0.4 + age); p.y += (a - 0.5) * size * 0.8;
      c.set(age < 0.2 ? 0xfff0b0 : age < 0.55 ? 0xff8a20 : 0x8a2a10);
      P.set(i, p.x, p.y, p.z, size * (1.3 * (1 - age) + 0.3), (1 - age) * 0.9, c);
    }
    P.commit();
  }
  update(0, null, 0, v3, v3);
  return { update, group: g };
}
