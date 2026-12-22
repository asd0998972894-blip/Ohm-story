// Effects for this episode: dust, sparks, confetti, light rays, signs in the air (Zzz, !, arrows), rope, giant shadow,
// and one last screen pass (rewind tape, speed lines, white flash, memory border, fade).
// Pattern: fx.begin(t) -> any number of fx.dust / fx.spark / fx.text ... calls for this frame -> fx.end().
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createParticles } from '../../lib/forms.js';
import { rng } from '../../lib/stage.js';
import { clamp01, ease, lerp } from '../../lib/actions.js';
import { THAI_FONT } from '../../lib/hud.js';
import { toonFire } from '../../lib/toonworld.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = new THREE.Color();
const table = {}; const rnd = (seed, n) => { const k = seed + '|' + n; if (!table[k]) { const r = rng(seed * 131 + 7); r(); r(); table[k] = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); } return table[k]; };

export function buildFx(ctx) {
  const { scene, stage, camera } = ctx;
  const D = createParticles(scene, 420, { soft: true }), S = createParticles(scene, 420);
  let di = 0, si = 0, ci = 0, now = 0;
  // confetti: small coloured paper squares
  const CN = 260, cg = new THREE.PlaneGeometry(0.42, 0.26), conf = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.05 }), CN); conf.frustumCulled = false; scene.add(conf);
  const CC = [0xff4a6a, 0xffd23a, 0x3ac8ff, 0x5ae07a, 0xb86aff, 0xffffff, 0xff8a3a].map((c) => new THREE.Color(c)); for (let i = 0; i < CN; i++) conf.setColorAt(i, CC[i % CC.length]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), Sc = V(1, 1, 1);

  // light rays behind a hero object
  const rc = document.createElement('canvas'); rc.width = rc.height = 512; { const g = rc.getContext('2d'); g.translate(256, 256); const r = rng(5); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + r() * 0.12, w = 0.05 + r() * 0.08, gr = g.createRadialGradient(0, 0, 10, 0, 0, 250); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, a - w, a + w); g.fill(); } }
  const rayT = new THREE.CanvasTexture(rc), sprite = (tex, add = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; scene.add(s); return s; };
  const rays = [sprite(rayT), sprite(rayT)]; rays.forEach((s) => { s.renderOrder = 3; });
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const g = gc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowT = new THREE.CanvasTexture(gc), glows = [sprite(glowT), sprite(glowT), sprite(glowT)]; let gi = 0;
  // four-point star (glint)
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const g = sc.getContext('2d'); g.translate(64, 64); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 7 : 62; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  const starT = new THREE.CanvasTexture(sc), stars = Array.from({ length: 8 }, () => sprite(starT)); let sti = 0;

  // words and icons that float in the world
  const texts = {}; let used = new Set(); const copies = {};
  function textSprite(str, { color = '#fff', stroke = '#1a1020', size = 200 } = {}) {
    const base = str + color + stroke, key = base + '#' + (copies[base] = (copies[base] || 0) + 1); if (texts[key]) return texts[key];
    const c = document.createElement('canvas'); let g = c.getContext('2d'); const font = `bold ${size}px ${THAI_FONT}`; g.font = font; const w = Math.ceil(g.measureText(str).width) + 90, h = Math.ceil(size * 1.75); c.width = w; c.height = h; g = c.getContext('2d');
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = stroke; g.strokeText(str, w / 2, h * 0.54); g.fillStyle = color; g.fillText(str, w / 2, h * 0.54);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 20; s.userData.a = w / h; s.visible = false; scene.add(s); return (texts[key] = s);
  }
  // 3D icons: thick arrow, cross, dotted line
  const icon = (color) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.15), transparent: true });
  const arrowS = new THREE.Shape(); [[-0.38, 0], [0.38, 0], [0.38, 2.2], [0.95, 2.2], [0, 3.6], [-0.95, 2.2], [-0.38, 2.2]].forEach(([x, y], i) => (i ? arrowS.lineTo(x, y) : arrowS.moveTo(x, y)));
  const arrowG = new THREE.ExtrudeGeometry(arrowS, { depth: 0.3, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 2 }); arrowG.translate(0, 0, -0.15);
  const mkArrow = (c) => { const m = new THREE.Mesh(arrowG, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.5 })); m.visible = false; m.castShadow = true; scene.add(m); return m; };
  const arrows = { red: mkArrow(0xff3a3a), green: mkArrow(0x3ae06a) };
  const cross = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0xff2a3a, emissiveIntensity: 0.6, roughness: 0.5 }), g = new THREE.BoxGeometry(0.9, 5.2, 0.6); for (const a of [0.785, -0.785]) { const b = new THREE.Mesh(g, m); b.rotation.z = a; cross.add(b); } cross.visible = false; scene.add(cross); }
  const guide = new THREE.Group(); scene.add(guide); guide.visible = false; const dash = { v: [], t: [] };
  { const gm = icon(0xffffff), gt = icon(0xffd23a), dg = new THREE.BoxGeometry(0.13, 0.42, 0.13); for (let i = 0; i < 9; i++) { const a = new THREE.Mesh(dg, gm); a.position.y = 0.3 + i * 0.72; guide.add(a); dash.v.push(a); const b = new THREE.Mesh(dg, gt), d = 0.3 + i * 0.72; b.position.set(Math.sin(0.44) * d, Math.cos(0.44) * d, 0); b.rotation.z = -0.44; guide.add(b); dash.t.push(b); } }
  const arcM = icon(0xffd23a), arc = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.11, 6, 24, 0.44), arcM); arc.rotation.z = Math.PI / 2 - 0.44; guide.add(arc);

  // rope: tube through points, rebuilt every frame
  const rpc = document.createElement('canvas'); rpc.width = rpc.height = 64; { const g = rpc.getContext('2d'); g.fillStyle = '#dcb678'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#8a6030'; g.lineWidth = 7; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 70); g.lineTo(i * 32 + 70, -6); g.stroke(); } } const rpT = new THREE.CanvasTexture(rpc); rpT.wrapS = rpT.wrapT = THREE.RepeatWrapping; rpT.colorSpace = THREE.SRGBColorSpace;
  const strandM = new THREE.MeshStandardMaterial({ color: 0xdcb678, roughness: 0.9 }), ropeM = new THREE.MeshStandardMaterial({ map: rpT, roughness: 0.9 }), rope = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), ropeM); m.castShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; }); let ri = 0;
  // magic beam between two points, and a small fire (no real light: the glow does the work)
  const beamG = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); beamG.rotateX(Math.PI / 2); beamG.translate(0, 0, 0.5);
  const beams = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }); let bi = 0;
  const strands = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(beamG, strandM); m.visible = false; scene.add(m); return m; });
  const pebG = new THREE.IcosahedronGeometry(1, 0), pebM = new THREE.MeshStandardMaterial({ color: 0xa09a90, roughness: 0.9, flatShading: true }), pebs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(pebG, pebM); m.castShadow = true; m.visible = false; scene.add(m); return m; });
  // hearts (extruded shape) and tear rain
  const hs = new THREE.Shape(); hs.moveTo(0, -1); hs.bezierCurveTo(-1.5, 0.1, -1.05, 1.15, -0.45, 1.05); hs.bezierCurveTo(-0.15, 1.0, 0, 0.75, 0, 0.55); hs.bezierCurveTo(0, 0.75, 0.15, 1.0, 0.45, 1.05); hs.bezierCurveTo(1.05, 1.15, 1.5, 0.1, 0, -1);
  const heartG = new THREE.ExtrudeGeometry(hs, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 6 }); heartG.translate(0, 0, -0.17); const heartM = new THREE.MeshStandardMaterial({ color: 0xff4a74, emissive: 0xff2a5a, emissiveIntensity: 0.5, roughness: 0.4 }), heartsA = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(heartG, heartM); m.visible = false; scene.add(m); return m; });
  const fibre = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xe6c488, roughness: 0.95 })); fibre.visible = false; fibre.frustumCulled = false; fibre.castShadow = true; scene.add(fibre);
  const RN = 110, rainM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: 0x8fd8ff, emissive: 0x3a9ae0, emissiveIntensity: 0.45, roughness: 0.1, transparent: true, opacity: 0.85 }), RN); rainM.frustumCulled = false; rainM.visible = false; scene.add(rainM);
  const fires = [0, 1].map((i) => { const f = toonFire(scene, { scale: 1, seed: 3 + i }); f.group.children.filter((o) => o.isLight).forEach((o) => o.removeFromParent()); f.group.visible = false; f.group.children.forEach((m, j) => { m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(j < 2 ? 0xff4a08 : j < 4 ? 0xff8a10 : 0xffd040).multiplyScalar(1.25), transparent: true, opacity: 0.94 }); }); return f; }); let fi = 0;
  // the dragon's shadow, thrown over the whole square
  const sh = new THREE.Shape(); [[0, 11], [2, 8], [2.4, 4], [9, 7.5], [19, 6], [16.5, 1.5], [12.5, 2.2], [9.5, -1.8], [6.4, -0.4], [3, -3], [2, -8], [3.4, -13], [1.2, -12], [0, -14]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); [[-1.2, -12], [-3.4, -13], [-2, -8], [-3, -3], [-6.4, -0.4], [-9.5, -1.8], [-12.5, 2.2], [-16.5, 1.5], [-19, 6], [-9, 7.5], [-2.4, 4], [-2, 8]].forEach(([x, y]) => sh.lineTo(x, y));
  const bigShadow = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0, depthWrite: false })); bigShadow.rotation.x = -Math.PI / 2; bigShadow.position.y = 0.16; bigShadow.visible = false; bigShadow.renderOrder = 1; scene.add(bigShadow);

  // last screen pass
  const post = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, rew: { value: 0 }, lines: { value: 0 }, flash: { value: 0 }, mem: { value: 0 }, fade: { value: 0 }, asp: { value: stage.width / stage.height }, lc: { value: new THREE.Vector2(0.5, 0.58) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, rew, lines, flash, mem, fade, asp; uniform vec2 lc; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){ vec2 uv = vUv; float fr = floor(uT * 30.0);
        if (rew > 0.0) { float b = floor(uv.y * 26.0 + fr * 3.0); uv.x += (h(vec2(b, fr)) - 0.5) * 0.09 * rew * step(0.55, h(vec2(b * 1.7, fr + 3.0))); uv.x = clamp(uv.x, 0.0, 1.0); }
        vec3 c = texture2D(tDiffuse, uv).rgb;
        if (rew > 0.0) { c.r = mix(c.r, texture2D(tDiffuse, uv + vec2(0.012 * rew, 0.0)).r, 0.9); c.b = mix(c.b, texture2D(tDiffuse, uv - vec2(0.012 * rew, 0.0)).b, 0.9);
          c *= 1.0 - 0.28 * rew * step(0.5, fract(uv.y * 240.0)); float bar = smoothstep(0.10, 0.0, abs(fract(uv.y - uT * 2.2) - 0.5)); c += bar * 0.30 * rew * (0.5 + 0.5 * h(floor(uv * vec2(160.0, 700.0)) + fr)); }
        if (mem > 0.0) { float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, mix(vec3(g) * vec3(1.12, 1.0, 0.82), c, 0.62), mem); vec2 d = (vUv - 0.5) * vec2(1.0, 0.92); float e = smoothstep(0.47, 0.66, length(d) + 0.012 * sin(atan(d.y, d.x) * 9.0 + uT)); c = mix(c, vec3(1.0, 0.95, 0.85), e * mem * 0.9); }
        if (lines > 0.0) { vec2 d = (vUv - lc) * vec2(asp, 1.0) / asp; float a = atan(d.y, d.x), r = length(d); float k = floor(a * 34.0 + 0.5), n = h(vec2(k, floor(uT * 15.0))); float w = abs(fract(a * 34.0 + 0.5) - 0.5) * 2.0; float ln = step(0.62, n) * smoothstep(1.0, 0.35, w / max(0.05, (r - 0.42) * 1.6)) * smoothstep(0.42 + n * 0.25, 0.75 + n * 0.25, r); c = mix(c, vec3(1.0), clamp(ln, 0.0, 1.0) * lines * 0.8); }
        c = mix(c, vec3(1.0), clamp(flash, 0.0, 1.0)); c *= 1.0 - fade; gl_FragColor = vec4(c, 1.0); }`,
  });
  stage.composer.insertPass(post, stage.composer.passes.length - 1);
  const U = post.uniforms;

  const fx = {
    D, S, rays, post, U, arrows, cross, guide, dash, arc, bigShadow, texts,
    begin(t) { now = t; di = si = ci = gi = sti = ri = bi = fi = 0; beams.forEach((b) => { b.visible = false; }); strands.forEach((b) => { b.visible = false; }); pebs.forEach((b) => { b.visible = false; }); heartsA.forEach((b) => { b.visible = false; }); rainM.visible = fibre.visible = false; fires.forEach((f) => { f.group.visible = false; }); used = new Set(); for (const q of Object.keys(copies)) copies[q] = 0; rays.forEach((s) => { s.visible = false; }); glows.forEach((s) => { s.visible = false; }); stars.forEach((s) => { s.visible = false; }); rope.forEach((r) => { r.visible = false; }); Object.values(arrows).forEach((a) => { a.visible = false; a.rotation.set(0, 0, 0); a.scale.setScalar(1); }); cross.scale.setScalar(1); cross.visible = guide.visible = bigShadow.visible = false; U.uT.value = t; for (const k of ['rew', 'lines', 'flash', 'mem', 'fade']) U[k].value = 0; U.lc.value.set(0.5, 0.58); },
    end() {
      while (di < D.count) D.hide(di++); while (si < S.count) S.hide(si++); D.commit(); S.commit();
      conf.count = ci; conf.visible = ci > 0; conf.instanceMatrix.needsUpdate = true; conf.instanceColor.needsUpdate = true;
      for (const s of Object.values(texts)) if (!used.has(s)) s.visible = false;
      post.enabled = ['rew', 'lines', 'flash', 'mem', 'fade'].some((k) => U[k].value > 0.001);
    },
    // soft puffs. t0 = start time on the same clock as begin(t)
    dust(t0, x, y, z, { n = 14, r = 3, up = 1.4, life = 0.9, size = 1.8, a = 0.55, color = 0xd8c8a8, seed = 1, flat = 0.35 } = {}) {
      const age = (now - t0) / life; if (age <= 0 || age >= 1.35) return; col.set(color);
      for (const [p, q, s, w, u] of rnd(seed, n)) { const k = age / (0.7 + w * 0.6); if (k >= 1 || di >= D.count) continue; const an = p * 6.283, d = r * (0.35 + q * 0.9) * ease.out(k); D.set(di++, x + Math.cos(an) * d, y + (s * 0.6 + up * ease.out(k) * (0.3 + u)) , z + Math.sin(an) * d * (flat + 0.65), size * (0.5 + k * 0.9) * (0.6 + s * 0.7), a * (1 - k) * Math.min(1, k * 8), col); }
    },
    // glowing sparks: burst outwards with gravity
    spark(t0, x, y, z, { n = 24, r = 5, up = 2, life = 0.8, size = 0.55, color = 0xffe08a, seed = 3, grav = 6, a = 1 } = {}) {
      const age = now - t0; if (age <= 0 || age >= life * 1.3) return; col.set(color);
      for (const [p, q, s, w] of rnd(seed, n)) { const L = life * (0.6 + w * 0.7), k = age / L; if (k >= 1 || si >= S.count) continue; const an = p * 6.283, el = (q - 0.3) * 2.2, d = r * (0.4 + s * 0.8) * ease.out(k); S.set(si++, x + Math.cos(an) * Math.cos(el) * d, y + Math.sin(el) * d + up * k - grav * k * k * 0.5, z + Math.sin(an) * Math.cos(el) * d, size * (1 - k * 0.7), a * (1 - k), col); }
    },
    // slow floating motes around something (always on)
    motes(x, y, z, { n = 40, area = 10, h = 8, size = 0.28, color = 0xffe8a8, a = 0.8, rise = 0.8, seed = 9 } = {}) { col.set(color); for (const [p, q, s, w, u] of rnd(seed, n)) { if (si >= S.count) return; const yy = (q * h + now * rise * (0.4 + w)) % h; S.set(si++, x + (p - 0.5) * area + Math.sin(now * 0.9 + u * 9) * 0.5, y + yy, z + (s - 0.5) * area, size * (0.5 + u), a * Math.sin((yy / h) * Math.PI) * (0.6 + 0.4 * Math.sin(now * 5 + w * 20)), col); } },
    confetti(t0, x, y, z, { n = 110, r = 11, up = 12, life = 3.2, seed = 4, fall = 3.4, tint = null } = {}) {
      const age = now - t0; if (age <= 0 || age > life) return;
      for (const [p, q, s, w, u] of rnd(seed, n)) { if (ci >= CN) return; const an = p * 6.283, k = 1 - Math.exp(-2.1 * age), d = r * Math.sqrt(q) * k; P.set(x + Math.cos(an) * d + Math.sin(age * 3 + u * 9) * 0.5, y + up * (0.4 + s * 0.8) * k - fall * (0.7 + w * 0.6) * age * Math.min(1, age), z + Math.sin(an) * d); Q.setFromEuler(E.set(age * (4 + u * 6) + p * 6, age * (3 + w * 5), q * 6)); const sz = Math.min(1, (life - age) * 3) * (P.y < 0.1 ? 0 : 1); M.compose(P, Q, Sc.set(sz, sz, sz)); conf.setColorAt(ci, tint ? col.set(tint) : CC[ci % CC.length]); conf.setMatrixAt(ci++, M); }
    },
    ray(x, y, z, size, o = 1, rot = 0, color = 0xfff0b0, i = 0) { const s = rays[i]; s.visible = o > 0.01; s.position.set(x, y, z); s.scale.setScalar(size); s.material.opacity = o; s.material.rotation = rot; s.material.color.set(color); },
    glow(x, y, z, size, o = 1, color = 0xffffff) { const s = glows[gi++]; if (!s) return; s.visible = o > 0.01; s.position.set(x, y, z); s.scale.setScalar(size); s.material.opacity = Math.min(1, o); s.material.color.set(color).multiplyScalar(Math.max(1, o)); },
    // glint: a star that pops at t0
    star(t0, x, y, z, { size = 3, life = 0.5, color = 0xffffff } = {}) { const k = (now - t0) / life; if (k <= 0 || k >= 1) return; const s = stars[sti++]; if (!s) return; s.visible = true; s.position.set(x, y, z); s.scale.setScalar(size * Math.sin(k * Math.PI)); s.material.rotation = k * 1.2; s.material.color.set(color).multiplyScalar(1.6); s.material.opacity = 1; },
    text(str, x, y, z, h = 2, { o = 1, rot = 0, ...st } = {}) { const s = textSprite(str, st); used.add(s); s.visible = o > 0.01; s.position.set(x, y, z); s.scale.set(h * s.userData.a, h, 1); s.material.opacity = o; s.material.rotation = rot; return s; },
    rope(pts, r = 0.17) { const m = rope[ri++]; if (!m) return; m.visible = true; m.geometry.dispose(); const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4); m.geometry = new THREE.TubeGeometry(c, Math.max(8, pts.length * 5), r, 8); const u = m.geometry.attributes.uv, len = c.getLength() / (r * 1.9); for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * len); },
    beam(a, b, r = 0.2, color = 0x7fe6ff, o = 1) { const m = beams[bi++], g = beams[bi++]; if (!m || !g || o < 0.01) return; for (const [q, w, k] of [[m, r * 0.45, 1], [g, r, 0.45]]) { q.visible = true; q.position.copy(a); q.lookAt(b); q.scale.set(w, w, a.distanceTo(b)); q.material.color.set(q === m ? 0xffffff : color).multiplyScalar(1.6); q.material.opacity = o * k; } },
    // thin curved rope fibres, rebuilt each frame: curves = [[points, radius], ...]
    fibres(curves) { const gs = curves.map(([pts, r]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 7, r, 5)); fibre.geometry.dispose(); fibre.geometry = mergeGeometries(gs); gs.forEach((g) => g.dispose()); fibre.visible = true; },
    beamRope(i, a, b) { const m = strands[i]; if (!m) return; m.visible = true; m.position.copy(a); m.lookAt(b); m.scale.set(0.035, 0.035, a.distanceTo(b)); },
    heart(i, x, y, z, s, a) { const m = heartsA[i]; if (!m) return; m.visible = s > 0.01; m.position.set(x, y, z); m.scale.setScalar(s); m.lookAt(camera.position); m.rotateZ(Math.sin(a * 3) * 0.2); },
    // big tears raining around a person; they splash on the ground
    rain(x, z, { n = 80, r = 6, top = 14, speed = 20 } = {}) { rainM.visible = true; rainM.count = n; const R = rnd(77, n); for (let i = 0; i < n; i++) { const [p, q, s, w] = R[i], L = top / speed, k = ((now / L + s) % 1 + 1) % 1, an = p * 6.283, d = r * (0.18 + 0.82 * Math.sqrt(q)), sz = 0.1 + w * 0.1; let px = x + Math.cos(an) * d; const pz = z + Math.sin(an) * d * (Math.sin(an) < 0 ? 0.45 : 1); if (pz < z + 0.5 && Math.abs(px - x) < 1.9) px = x + (px < x ? -1 : 1) * (1.9 + q); P.set(px, top * (1 - k), pz); M.compose(P, Q.identity(), Sc.set(sz, sz * 2.4, sz)); rainM.setMatrixAt(i, M); if (i % 2 === 0) { const t0 = now - ((k + 0.5) % 1) * L; void t0; } } Sc.set(1, 1, 1); rainM.instanceMatrix.needsUpdate = true; col.set(0xbfe8ff); for (let i = 0; i < n; i += 2) { const [p, q, s] = R[i], L = top / speed, k = ((now / L + s) % 1 + 1) % 1, an = p * 6.283, d = r * (0.18 + 0.82 * Math.sqrt(q)); if (k < 0.45) for (let j = 0; j < 3 && si < S.count; j++) { const b = j * 2.1 + i, u = k / 0.45; S.set(si++, x + Math.cos(an) * d + Math.cos(b) * u * 0.9, 0.15 + Math.sin(u * 3.14) * 0.6, z + Math.sin(an) * d + Math.sin(b) * u * 0.9, 0.24 * (1 - u), 0.8 * (1 - u), col); } } },
    pebble(i, x, y, z, r, a) { const m = pebs[i]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(r); m.rotation.set(a, a * 0.7, 0); },
    fire(x, y, z, scale = 1) { const f = fires[fi++]; if (!f || scale < 0.02) return; f.group.visible = true; f.group.position.set(x, y, z); f.group.scale.setScalar(scale); f.update(now); },
    shadowOver(x, z, scale, o, rot = 0) { bigShadow.visible = o > 0.01; bigShadow.position.set(x, 0.16, z); bigShadow.scale.setScalar(scale); bigShadow.rotation.z = rot; bigShadow.material.opacity = o; },
    set(k, v) { U[k].value = Math.max(U[k].value, v); },
  };
  void camera; void lerp; void clamp01;
  return fx;
}
