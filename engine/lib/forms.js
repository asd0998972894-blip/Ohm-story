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

// ---------------------------------------------------------------- element auras (fire / water / lightning) on both hands + feet
const AURA = {
  fire:  { colors: [0xfff2b0, 0xffa020, 0xff3a10], light: 0xff7a2a },
  water: { colors: [0xe8fbff, 0x4ac8ff, 0x1a5aff], light: 0x3aa8ff },
  lightning: { colors: [0xffffff, 0xfff07a, 0xffc21a], light: 0xffd84a },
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
        } else if (kind === 'lightning') {
          // crackle: points sit on short zig-zags that are re-drawn 14 times a second
          const fr = Math.floor(t * 14), q = ((j * 0.6180339 + fr * 0.37) % 1), z2 = Math.sin(j * 12.9898 + fr * 78.233) * 0.5, z3 = Math.sin(j * 39.346 + fr * 11.135) * 0.5;
          if (onFeet) { const a = Math.floor(p2 * 5) / 5 * 6.28 + fr * 1.7 + q * 0.7; const rr = (1.3 + z2 * 0.7) * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + (0.15 + q * 2.4 + z3 * 0.3) * scale; size = 0.2 * scale; }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const a = Math.floor(p2 * 4) / 4 * 6.28 + fr * 2.1; const rr = q * 1.15 * scale; x = h.x + Math.cos(a) * rr + z2 * 0.22; z = h.z + Math.sin(a) * rr + z3 * 0.22; y = h.y + (q - 0.35) * 1.1 * scale * Math.sin(a * 3 + fr) + z2 * 0.3; size = (0.26 - q * 0.1) * scale; }
          c.set(A.colors[p1 < 0.45 ? 0 : p1 < 0.8 ? 1 : 2]);
        } else {
          if (onFeet) { const a = p2 * 6.28 + t * 2.2 + age * 4; const rr = 1.5 * scale; x = base.x + Math.cos(a) * rr; z = base.z + Math.sin(a) * rr; y = base.y + 0.2 + age * 4.5 * scale; size = 0.35 * scale * (1 - age * 0.5); }
          else { const h = p3 < 0.65 ? hp.L : hp.R; const a = t * 6 + p2 * 6.28; const rr = (0.45 + 0.2 * Math.sin(age * 6.28)) * scale; x = h.x + Math.cos(a) * rr; z = h.z + Math.sin(a) * rr; y = h.y + Math.sin(a * 1.5 + p1 * 5) * 0.35 * scale + (age - 0.5) * 0.3; size = (0.32 + p1 * 0.25) * scale; }
          c.set(A.colors[p1 < 0.25 ? 0 : p1 < 0.7 ? 1 : 2]);
        }
        const fade = kind === 'lightning' ? 1 : Math.sin(Math.PI * Math.min(1, age * 1.15));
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

// ---------------------------------------------------------------- race: WEREWOLF (ears, snout, fur ruff, claws, tail; rage = red eyes)
export function werewolfKit(fighter, { fur = 0x9aa1b2, furDark = 0x5d6478, inner = 0xd99aa0, rageColor = 0xff2a1a } = {}) {
  const J = fighter.joints;
  const mF = std(fur, { rough: 0.95 }), mD = std(furDark, { rough: 0.95 }), mI = std(inner, { rough: 0.8 }), mN = std(0x14141a, { rough: 0.35 }), mW = std(0xfaf6ea, { rough: 0.3 });
  const mEye = new THREE.MeshBasicMaterial({ color: rageColor, transparent: true, opacity: 0 });
  const parts = [], add = (parent, obj, delay = 0) => { parent.add(obj); parts.push({ obj, delay }); return obj; };
  // ears on top of the hood
  const ears = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.62, 1.68, 0.1); g.rotation.set(-0.1, 0, -s * 0.22);
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 4), mF); e.rotation.y = Math.PI / 4; e.scale.z = 0.6; e.position.y = 0.45; e.castShadow = true; g.add(e);
    const e2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 4), mI); e2.rotation.y = Math.PI / 4; e2.scale.z = 0.4; e2.position.set(0, 0.38, 0.16); g.add(e2);
    return add(J.head, g, 0);
  });
  // snout with nose and fangs (below the eyes, so the face still reads)
  const sn = new THREE.Group(); sn.position.set(0, 0.3, 0.78);
  sn.add(at(rbox(0.72, 0.42, 0.5, mF, 0.14), 0, 0, 0.18)); sn.add(at(rbox(0.26, 0.17, 0.14, mN, 0.06), 0, 0.16, 0.45));
  for (const s of [-1, 1]) sn.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), mW), s * 0.2, -0.26, 0.3, Math.PI));
  add(J.head, sn, 0.1);
  for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), mF); add(J.head, at(ch, s * 0.98, 0.35, 0.5, 0, 0, -s * 2.0), 0.12); }
  // fur ruff round the neck + chest tuft
  const ruff = new THREE.Group(); ruff.position.set(0, 2.1, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 4), i % 2 ? mF : mD); c.position.set(Math.sin(a) * 0.95, 0.02, Math.cos(a) * 0.6); c.rotation.set(Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9); c.castShadow = true; ruff.add(c); }
  add(J.torso, ruff, 0.05);
  // furry forearms with claws
  for (const s of [-1, 1]) {
    const el = J[s > 0 ? 'elbowL' : 'elbowR'], g = new THREE.Group();
    g.add(at(rbox(1.0, 0.62, 1.02, mF, 0.16), 0, -0.3, 0));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), i % 2 ? mD : mF); c.position.set(Math.sin(a) * 0.5, -0.1, Math.cos(a) * 0.5); c.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7); g.add(c); }
    add(el, g, 0.12);
    const h = handOf(fighter, s > 0 ? 'L' : 'R'), cl = new THREE.Group();
    for (let i = 0; i < 3; i++) cl.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 4), mW), (i - 1) * 0.24, -0.58, 0.25, Math.PI + 0.25));
    add(h, cl, 0.18);
  }
  // bushy tail
  const tail = new THREE.Group(); tail.position.set(0, 0.15, -0.55); J.hips.add(tail);
  let parent = tail; const segs = [0.42, 0.6, 0.66, 0.52, 0.3].map((w, i) => { const g = new THREE.Group(); g.position.z = i ? -0.42 : 0; parent.add(g); g.add(at(rbox(w, w, 0.55, i === 4 ? mW : i % 2 ? mD : mF, w * 0.35), 0, 0, -0.24)); parent = g; return g; });
  // rage eyes: glowing plates just in front of the painted eyes
  const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), mEye); at(e, s * 0.31, 0.64, 0.775, 0, 0, s * 0.3); J.head.add(e); return e; });
  mEye.color.multiplyScalar(2.2);
  function set(k, t, { rage = 0 } = {}) {
    for (const p of parts) showScaled(p.obj, clamp01((k - p.delay) / (1 - p.delay)), 1 + (p.obj === ruff ? rage * 0.15 : 0));
    ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * 0.22 + Math.sin(t * 3 + i) * 0.04; });
    tail.visible = k > 0.001; tail.scale.setScalar(Math.max(1e-4, popK(k)));
    segs.forEach((g, i) => { g.rotation.x = i === 0 ? 0.35 : 0.16; g.rotation.y = Math.sin(t * (4 + rage * 6) - i * 0.7) * 0.2; });
    mEye.opacity = rage; eyes.forEach((e) => { e.visible = rage > 0.01; });
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- race: VAMPIRE (cape, high collar, fangs, a few bats)
export function vampireKit(fighter, { outer = 0x14101c, lining = 0xa3121c } = {}) {
  const J = fighter.joints, W = 2.7, H = 4.25, NX = 6, NY = 10;
  const mOut = std(outer, { rough: 0.7, side: THREE.BackSide }), mIn = std(lining, { rough: 0.55, side: THREE.FrontSide, emissive: lining, ei: 0.18 }), mC = std(outer, { rough: 0.6 }), mR = std(lining, { rough: 0.5, emissive: lining, ei: 0.2 }), mW = std(0xffffff, { rough: 0.25 });
  const geo = new THREE.PlaneGeometry(W, H, NX, NY); geo.translate(0, -H / 2, 0);
  const base = geo.attributes.position.array.slice();
  const cape = new THREE.Group(); cape.position.set(0, 2.05, -0.62); J.torso.add(cape);
  for (const m of [mOut, mIn]) { const x = new THREE.Mesh(geo, m); x.castShadow = true; cape.add(x); }
  const parts = [], add = (parent, obj, delay = 0) => { parent.add(obj); parts.push({ obj, delay }); return obj; };
  const collar = new THREE.Group(); collar.position.set(0, 2.05, -0.1);
  for (const s of [-1, 1]) { const p = rbox(0.12, 1.15, 1.0, mC, 0.05); at(p, s * 1.12, 0.55, -0.15, 0, s * 0.25, -s * 0.28); collar.add(p); const q = rbox(0.05, 1.05, 0.9, mR, 0.02); at(q, s * 1.04, 0.55, -0.12, 0, s * 0.25, -s * 0.28); collar.add(q); }
  collar.add(at(rbox(1.9, 0.9, 0.12, mC, 0.05), 0, 0.4, -0.95, -0.25));
  collar.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.2), std(0xff2030, { emissive: 0xff1020, ei: 1.4, rough: 0.2 })), 0, -0.15, 0.72));
  add(J.torso, collar, 0.05);
  for (const s of [-1, 1]) add(J.head, at(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 4), mW), s * 0.13, 0.2, 0.79, Math.PI), 0.2);
  // bats
  const batM = std(0x1a1424, { rough: 0.8, side: THREE.DoubleSide });
  const sh = new THREE.Shape([[0, 0.05], [0.35, 0.28], [0.95, 0.2], [0.75, -0.02], [0.55, -0.14], [0.35, -0.05], [0, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)));
  const wingG = new THREE.ShapeGeometry(sh);
  const bats = Array.from({ length: 5 }, () => { const b = new THREE.Group(); b.add(rbox(0.22, 0.24, 0.3, batM, 0.08)); const ws = [-1, 1].map((s) => { const w = new THREE.Mesh(wingG, batM); w.rotation.x = -Math.PI / 2; const p = new THREE.Group(); p.scale.x = s; p.add(w); b.add(p); return p; }); fighter.root.add(b); return { b, ws }; });
  // wind: how far the cape streams out behind him (run / fall); batsK: how many bats are out (0..1)
  function set(k, t, { wind = 0, batsK = 0 } = {}) {
    for (const p of parts) showScaled(p.obj, clamp01((k - p.delay) / (1 - p.delay)));
    cape.visible = k > 0.001; const kk = clamp01(popK(k)); cape.scale.set(1, Math.max(1e-3, kk), 1);
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], y = base[i + 1], v = -y / H;
      a[i] = x * (0.8 + v * 0.45); a[i + 1] = y + v * v * wind * 1.4;
      a[i + 2] = -0.1 - v * (0.35 + wind * 2.6) + Math.sin(t * (2.2 + wind * 5) + v * 4 + x * 1.1) * 0.16 * v * (1 + wind) - Math.abs(x) * -0.22 * (1 - v);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    bats.forEach(({ b, ws }, i) => {
      const on = clamp01(batsK * 1.6 - i * 0.1); b.visible = on > 0.01; if (!b.visible) return;
      const an = t * (1.7 + i * 0.13) + i * 1.257, r = 2.6 + Math.sin(t * 1.1 + i) * 0.4;
      b.position.set(Math.cos(an) * r, 4.6 + Math.sin(t * 2.3 + i * 2) * 1.2 + (1 - on) * 3, Math.sin(an) * r); b.rotation.y = -an; b.scale.setScalar(on * 1.25);
      ws.forEach((w, s) => { w.rotation.z = (s ? -1 : 1) * -Math.sin(t * 17 + i) * 0.7; });
    });
  }
  set(0, 0);
  return { set };
}

// ---------------------------------------------------------------- weapons: SWORD and SHIELD
// The blade points forward when the arm hangs down, straight up when the arm is held out in front.
export function swordKit(fighter, side = 'R', { glow = 0xffd84a } = {}) {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.28, 0.1); g.rotation.x = Math.PI / 2 - 0.15; hand.add(g);
  const steel = std(0xdfe5f0, { metal: 0.75, rough: 0.22, emissive: glow, ei: 0 }), edge = std(0xffffff, { metal: 0.6, rough: 0.15, emissive: glow, ei: 0 }), gold = std(0xe0a83a, { metal: 0.8, rough: 0.3 }), grip = std(0x3a2418, { rough: 0.8 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), grip), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), gold), 0, -0.52, 0));
  g.add(at(rbox(1.15, 0.2, 0.28, gold, 0.07), 0, 0.5, 0));
  g.add(at(rbox(0.44, 2.7, 0.12, steel, 0.04), 0, 1.9, 0)); g.add(at(rbox(0.12, 2.6, 0.17, edge, 0.03), 0, 1.85, 0));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.6, 4), steel); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.3; tip.position.y = 3.54; g.add(tip);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1e-4);
  const tipLocal = new THREE.Vector3(0, 3.7, 0);
  return {
    group: g,
    set(k, { charge = 0 } = {}) { showScaled(g, k, 1.05); steel.emissiveIntensity = charge * 1.6; edge.emissiveIntensity = charge * 2.6; },
    tipWorld(out) { g.updateWorldMatrix(true, false); return g.localToWorld(out.copy(tipLocal)); },
  };
}
// The shield's front faces along the forearm (away from the elbow): bend the arm ~90 degrees to hold it up in front.
export function shieldKit(fighter, side = 'L', { face = 0xb01c26, rim = 0xd9dde6, boss = 0xf0c050 } = {}) {
  const hand = handOf(fighter, side);
  const g = new THREE.Group(); g.position.set(0, -0.62, 0); hand.add(g);
  const mF = std(face, { rough: 0.45, metal: 0.25 }), mR = std(rim, { metal: 0.85, rough: 0.28 }), mB = std(boss, { metal: 0.8, rough: 0.3 }), mBk = std(0x4a3222, { rough: 0.9 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.16, 40), [mR, mBk, mF]); g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 10, 44), mR); ring.rotation.x = Math.PI / 2; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 40), mR); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.09; g.add(ring2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 10, 0, 6.283, 0, Math.PI / 2), mB); dome.rotation.x = Math.PI; dome.position.y = -0.07; g.add(dome);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mB), Math.cos(a) * 1.1, -0.1, Math.sin(a) * 1.1)); }
  const flash = glowSprite(0xffffff, 1); flash.position.y = -0.3; flash.material.opacity = 0; g.add(flash);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1e-4);
  return { group: g, set(k, { hit = 0 } = {}) { showScaled(g, k, 1); flash.visible = hit > 0.01; flash.material.opacity = hit; flash.scale.setScalar(2.5 + hit * 3.5); } };
}

// ---------------------------------------------------------------- pet: EAGLE (move the group yourself during a dive)
export function eagleKit(fighter, { side = 1 } = {}) {
  const g = new THREE.Group(); fighter.root.add(g);
  const br = std(0x6a4326, { rough: 0.8 }), br2 = std(0x8c5e36, { rough: 0.8, side: THREE.DoubleSide }), wh = std(0xf6f2e8, { rough: 0.7 }), ye = std(0xffb91f, { rough: 0.4 }), eye = std(0x120c06, { rough: 0.2 });
  const bird = new THREE.Group(); bird.scale.setScalar(1.55); g.add(bird);
  bird.add(rbox(0.66, 0.62, 1.15, br, 0.2));
  const head = new THREE.Group(); head.position.set(0, 0.38, 0.62); bird.add(head);
  head.add(rbox(0.52, 0.5, 0.55, wh, 0.16)); head.add(at(rbox(0.2, 0.2, 0.36, ye, 0.07), 0, -0.02, 0.4)); head.add(at(rbox(0.16, 0.2, 0.12, ye, 0.05), 0, -0.13, 0.55));
  for (const s of [-1, 1]) { head.add(at(rbox(0.06, 0.12, 0.12, eye, 0.03), s * 0.26, 0.07, 0.14)); head.add(at(rbox(0.09, 0.06, 0.26, br, 0.02), s * 0.25, 0.17, 0.14, 0.25)); }
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.3, 0.15, 0.1); bird.add(w);
    w.add(at(rbox(1.1, 0.09, 0.85, br, 0.04), s * 0.55, 0, 0)); const w2 = new THREE.Group(); w2.position.x = s * 1.05; w.add(w2);
    w2.add(at(rbox(0.9, 0.07, 0.75, br2, 0.03), s * 0.42, 0, -0.05)); for (let i = 0; i < 4; i++) w2.add(at(rbox(0.6, 0.05, 0.15, i % 2 ? br : br2, 0.02), s * 1.05, 0, 0.24 - i * 0.2, 0, s * (0.1 + i * 0.12)));
    return { w, w2, s };
  });
  for (let i = 0; i < 3; i++) bird.add(at(rbox(0.24, 0.05, 0.75, wh, 0.02), (i - 1) * 0.2, -0.02, -0.85, 0.12, (i - 1) * 0.25));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bird.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), ye), s * 0.18 + (i - 1) * 0.08, -0.42, 0.15 + (i === 1 ? 0.06 : 0), Math.PI - 0.4));
  const home = new THREE.Vector3(side * 2.9, 6.7, 0.6);
  // k: arrival from far away; dive: 0 = hover flap, 1 = wings swept back
  function set(k, t, { dive = 0 } = {}) {
    g.visible = k > 0.001; const a = ease.out(clamp01(k));
    g.position.set(home.x + (1 - a) * side * 9, home.y + (1 - a) * 6 + Math.sin(t * 2.2) * 0.25, home.z + (1 - a) * 3);
    bird.rotation.set(0.1 + (1 - a) * 0.5 + dive * 0.6, -side * 0.4 * a * (1 - dive), Math.sin(t * 1.2) * 0.08);
    const f = Math.sin(t * 8);
    for (const { w, w2, s } of wings) { w.rotation.set(0, s * dive * 0.9, s * lerp(f * 0.6 + 0.2, 0.35, dive)); w2.rotation.z = s * lerp(Math.sin(t * 8 - 0.8) * 0.5, -0.1, dive); }
  }
  set(0, 0);
  return { set, group: g, bird, home };
}

// ---------------------------------------------------------------- lightning bolt between two points (re-drawn `rate` times a second)
const UP = new THREE.Vector3(0, 1, 0);
export function createBolt(scene, { color = 0xffd84a, segs = 14, branches = 3, width = 0.055, seed = 1 } = {}) {
  const N = segs + branches * 5, geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const core = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.2) }), N);
  const halo = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), N);
  for (const m of [core, halo]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), mid = new THREE.Vector3(), s1 = new THREE.Vector3(), s2 = new THREE.Vector3();
  function put(i, p0, p1, w) {
    d.subVectors(p1, p0); const L = Math.max(1e-4, d.length()); q.setFromUnitVectors(UP, d.divideScalar(L)); mid.addVectors(p0, p1).multiplyScalar(0.5);
    core.setMatrixAt(i, m4.compose(mid, q, sc.set(w, L * 1.04, w))); halo.setMatrixAt(i, m4.compose(mid, q, sc.set(w * 3.2, L * 1.04, w * 3.2)));
  }
  // k: 0..1 strength (thickness); jag: zig-zag size relative to the length
  function update(t, from, to, k = 1, { jag = 0.09, rate = 18, w = 1 } = {}) {
    const on = k > 0.01; core.visible = halo.visible = on; if (!on) return;
    const r = rng(((Math.floor(t * rate) * 7919 + seed * 104729) % 2147483000) + 17); r(); r(); r();
    const L = from.distanceTo(to), amp = Math.min(L * jag, 1.6), th = width * w * (0.55 + 0.45 * k), pts = [];
    d.subVectors(to, from).normalize(); s1.set(d.y, d.z, d.x).cross(d).normalize(); s2.crossVectors(d, s1);
    for (let i = 0; i <= segs; i++) { const u = i / segs, e = Math.sin(Math.PI * Math.min(1, u * 1.02)) * 0.6 + (i > 0 && i < segs ? 0.5 : 0); pts.push(new THREE.Vector3().lerpVectors(from, to, u).addScaledVector(s1, (r() - 0.5) * 2 * amp * e).addScaledVector(s2, (r() - 0.5) * 2 * amp * e)); }
    let n = 0; for (let i = 0; i < segs; i++) put(n++, pts[i], pts[i + 1], th);
    for (let j = 0; j < branches; j++) {
      a.copy(pts[2 + Math.floor(r() * (segs - 4))]); const len = L * (0.12 + r() * 0.14), dir = new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2).addScaledVector(d.subVectors(to, from).normalize(), 0.7).normalize();
      for (let i = 0; i < 5; i++) { b.copy(a).addScaledVector(dir, len / 5).add(new THREE.Vector3((r() - 0.5), (r() - 0.5), (r() - 0.5)).multiplyScalar(len * 0.16)); put(n++, a, b, th * 0.55 * (1 - i / 6)); a.copy(b); }
    }
    core.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true; halo.material.opacity = 0.5 * k;
  }
  return { update, hide() { core.visible = halo.visible = false; } };
}

// ---------------------------------------------------------------- sword trail: a bright crescent that sweeps and fades
export function createSlash(scene, { color = 0xfff0a0, r0 = 2.0, r1 = 3.7 } = {}) {
  const N = 28, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), col = new Float32Array((N + 1) * 6), idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = u * 2.5, th = Math.sin(Math.PI * u), ri = r1 - (r1 - r0) * th; pos.set([Math.cos(a) * ri, Math.sin(a) * ri, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0], i * 6); col.set([0, 0, 0, 1 - u, 1 - u, 1 - u], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; const g = new THREE.Group(); g.add(m); scene.add(g);
  // t0: moment of the swing; pos + rot place the arc's plane; dir -1 swings the other way
  return { group: g, update(t, t0, p, rot = [0, 0, 0], { scale = 1, dur = 0.26 } = {}) { const a = (t - t0) / dur; m.visible = t0 != null && a >= 0 && a < 1; if (!m.visible) return; g.position.copy(p); g.rotation.set(...rot); g.scale.setScalar(scale * (0.9 + a * 0.2)); m.rotation.z = lerp(0.9, -1.5, ease.out(a)); mat.opacity = (1 - a) * (1 - a) + 0.15 * (1 - a); } };
}

// ---------------------------------------------------------------- stream of particles from a to b ('fire' or 'water') with a splash at the end
export function createStream(scene, kind = 'water', { count = 260, seed = 5 } = {}) {
  const P = createParticles(scene, count), r = rng(seed), ph = Array.from({ length: count }, () => [r(), r(), r()]), c = new THREE.Color(), dir = new THREE.Vector3();
  const cols = kind === 'fire' ? [0xfff2b0, 0xffa020, 0xff3a10] : [0xf0fcff, 0x5ad0ff, 0x1a6aff];
  return { update(t, a, b, k = 1, { scale = 1, head = 1 } = {}) {
    dir.subVectors(b, a); const body = Math.floor(count * 0.72);
    for (let i = 0; i < count; i++) {
      if (k <= 0.001) { P.hide(i); continue; }
      const [p0, p1, p2] = ph[i]; c.set(cols[p2 < 0.3 ? 0 : p2 < 0.75 ? 1 : 2]);
      if (i < body) { const u = ((t * 2.4 + p0) % 1) * head, w = 0.26 * (0.35 + u) * scale; P.set(i, a.x + dir.x * u + Math.sin(t * 20 + p1 * 30) * w, a.y + dir.y * u + Math.cos(t * 17 + p2 * 30) * w, a.z + dir.z * u, (0.5 + p1 * 0.5) * scale * (0.6 + u * 0.6), k * 0.85, c); }
      else { if (head < 0.98) { P.hide(i); continue; } const u = (t * 1.9 + p0) % 1, an = p1 * 6.283, sp = 1.8 + p2 * 3; P.set(i, b.x + Math.cos(an) * u * sp, b.y + u * sp * 0.9 - u * u * 4, b.z + Math.sin(an) * u * sp, 0.36 * (1 - u) * scale, k * (1 - u), c); }
    }
    P.commit();
  } };
}
