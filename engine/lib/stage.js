// Stage: renderer, cinematic lighting moods, blocky environments, camera moves and post-processing.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { progress, ease, lerp } from './actions.js';

// deterministic random
export function rng(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function createStage(canvas, { width = 1080, height = 1920, bloom = 0.35, ao = true, dof = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 500);

  const composer = new EffectComposer(renderer);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  // ambient occlusion: soft contact shadows where blocks meet -> much stronger sense of depth
  let aoPass = null;
  if (ao) {
    aoPass = new GTAOPass(scene, camera, width, height);
    aoPass.output = GTAOPass.OUTPUT.Default; aoPass.blendIntensity = 0.85;
    aoPass.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.5, scale: 1.2, samples: 12 });
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(aoPass);
  }
  // depth of field (focus set per frame by the runner: on Ohm / the main character)
  let bokehPass = null;
  if (dof) { bokehPass = new BokehPass(scene, camera, { focus: 10, aperture: 0, maxblur: 0.006 }); composer.addPass(bokehPass); }
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), bloom, 0.6, 0.85);
  composer.addPass(bloomPass);
  // cinematic grade: vignette + slight contrast + warm/cool split
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.38 }, contrast: { value: 1.1 }, saturation: { value: 1.14 }, tint: { value: new THREE.Vector3(1.0, 1.0, 1.0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette; uniform float contrast; uniform float saturation; uniform vec3 tint; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        c.rgb = mix(vec3(l), c.rgb, saturation);
        c.rgb = max(c.rgb, 0.0);
        c.rgb *= mix(vec3(0.96, 1.0, 1.08), vec3(1.05, 1.01, 0.95), smoothstep(0.05, 0.6, l)); // cool shadows, warm highlights (multiplicative: never negative)
        c.rgb = pow(c.rgb / 0.18, vec3(contrast)) * 0.18; c.rgb *= tint;   // contrast around mid-grey in linear light
        c.rgb = max(c.rgb, 0.0);
        vec2 d = vUv - 0.5; d.x *= 0.75; float v = smoothstep(0.85, 0.2, length(d) * (1.0 + vignette));
        c.rgb *= mix(1.0 - vignette, 1.0, v); gl_FragColor = c; }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // gradient sky dome: colours follow scene.background / fog each frame, so every shot gets a sky with depth
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vP;
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.75, y), 0.8)) : mix(horizon, bottom, smoothstep(0.0, 0.3, -y));
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), skyMat); sky.renderOrder = -1; sky.frustumCulled = false;
  const tmpC = new THREE.Color();
  sky.onBeforeRender = () => {
    sky.position.copy(camera.position);
    const bg = scene.background && scene.background.isColor ? scene.background : tmpC.set(0x101020);
    const fogC = scene.fog ? scene.fog.color : bg;
    skyMat.uniforms.top.value.copy(bg).multiplyScalar(0.55);
    skyMat.uniforms.horizon.value.copy(fogC).lerp(new THREE.Color(1, 1, 1), 0.12);
    skyMat.uniforms.bottom.value.copy(fogC);
  };
  scene.add(sky);

  return {
    renderer, scene, camera, composer, bloomPass, grade, aoPass, bokehPass, sky,
    render() { composer.render(); },
  };
}

// ---------- lighting moods ----------
const MOODS = {
  mystery:   { sky: 0x0d1430, fog: [0x0d1430, 22, 80], hemi: [0x8a9cff, 0x1a1a28, 1.2], key: [0xc8d8ff, 3.0, [-6, 12, 8]], rim: [0x6a8cff, 2.2, [6, 6, -8]], fill: [0x4a5aa0, 0.9], exposure: 1.4, tint: [0.96, 0.99, 1.06] },
  day:       { sky: 0x8fc4ff, fog: [0xa9d2ff, 40, 160], hemi: [0xbfe0ff, 0x6b5a3a, 0.9], key: [0xfff1d6, 2.6, [8, 16, 6]], rim: [0xffffff, 0.8, [-6, 6, -8]], fill: [0x99bbff, 0.35], exposure: 1.0, tint: [1.02, 1.0, 0.97] },
  sunset:    { sky: 0xff8a5c, fog: [0xd9785a, 25, 110], hemi: [0xffb07a, 0x2a1530, 0.6], key: [0xffa060, 2.8, [-10, 5, 4]], rim: [0xff5fa0, 1.6, [8, 4, -8]], fill: [0x5a3a8a, 0.35], exposure: 1.05, tint: [1.06, 0.98, 0.94] },
  danger:    { sky: 0x1a0606, fog: [0x200808, 14, 55], hemi: [0xff4a3a, 0x050202, 0.3], key: [0xff5533, 2.0, [5, 10, 5]], rim: [0xff2200, 3.2, [-6, 5, -7]], fill: [0x401010, 0.3], exposure: 0.95, tint: [1.08, 0.94, 0.92] },
  interior:  { sky: 0x1b1712, fog: [0x1b1712, 15, 50], hemi: [0xffd9a8, 0x1a120c, 0.45], key: [0xffcf8a, 2.2, [3, 9, 4]], rim: [0x7aa8ff, 1.2, [-5, 6, -6]], fill: [0x3a2a1a, 0.4], exposure: 1.0, tint: [1.04, 1.0, 0.95] },
  studio:    { sky: 0x14161f, fog: [0x14161f, 40, 120], hemi: [0xb0b4ff, 0x202028, 0.9], key: [0xffffff, 3.2, [-5, 10, 9]], rim: [0x8a6cff, 1.8, [6, 7, -6]], fill: [0x6070b0, 0.9], exposure: 1.3, tint: [1, 1, 1.03] },
};
export const moodNames = Object.keys(MOODS);

export function applyMood(stage, name = 'mystery') {
  const m = MOODS[name] || MOODS.mystery;
  const { scene, renderer, grade } = stage;
  scene.background = new THREE.Color(m.sky);
  scene.fog = new THREE.Fog(...m.fog);
  const hemi = new THREE.HemisphereLight(...m.hemi);
  const key = new THREE.DirectionalLight(m.key[0], m.key[1]);
  key.position.set(...m.key[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.5, far: 60 });
  key.shadow.bias = -0.0004; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(m.rim[0], m.rim[1]); rim.position.set(...m.rim[2]);
  const fill = new THREE.AmbientLight(...m.fill);
  scene.add(hemi, key, rim, fill);
  renderer.toneMappingExposure = m.exposure;
  grade.uniforms.tint.value.set(...m.tint);
  return { hemi, key, rim, fill };
}

// ---------- environment pieces (blocky / brick-toy world) ----------
const envMat = {};
function emat(color, rough = 0.8, metal = 0) {
  const k = `${color}-${rough}-${metal}`;
  return envMat[k] || (envMat[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
}
function placed(m, x, y, z) { m.position.set(x, y, z); return m; }
function blk(w, h, d, color, r = 0.08) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), emat(color));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// Studded baseplate ground (brick-toy look). Studs are instanced, so it stays fast.
export function ground(scene, { size = 60, color = 0x4a7a3a, studs = true, studArea = 24 } = {}) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(size, 0.4, size), emat(color, 0.85));
  base.position.y = -0.2; base.receiveShadow = true; scene.add(base);
  if (studs) {
    const n = Math.floor(studArea);
    const geo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16);
    const inst = new THREE.InstancedMesh(geo, emat(color, 0.6), n * n);
    const m4 = new THREE.Matrix4(); let i = 0;
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
      m4.makeTranslation(x - n / 2 + 0.5, 0.08, z - n / 2 + 0.5); inst.setMatrixAt(i++, m4);
    }
    inst.receiveShadow = true; inst.castShadow = false; scene.add(inst);
  }
  return base;
}

export function tree(scene, x, z, { h = 4, color = 0x2f7a3a, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(placed(blk(0.8, h * 0.45, 0.8, 0x5a3a22), 0, h * 0.22, 0));
  const r = rng(seed * 97);
  for (let i = 0; i < 3; i++) {
    const s = (1.0 - i * 0.25) * h * 0.55;
    const leaf = blk(s, h * 0.28, s, i % 2 ? color : new THREE.Color(color).offsetHSL(0, 0, 0.05).getHex(), 0.15);
    leaf.position.set((r() - 0.5) * 0.3, h * 0.5 + i * h * 0.2, (r() - 0.5) * 0.3); leaf.rotation.y = r() * 1.5;
    g.add(leaf);
  }
  scene.add(g); return g;
}

export function building(scene, x, z, { w = 6, d = 6, h = 12, color = 0x6b6f7a, windowColor = 0xffd27a, lit = 0.5, seed = 3 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const b = blk(w, h, d, color, 0.15); b.position.y = h / 2; g.add(b);
  const r = rng(seed * 31);
  const winMatOn = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: windowColor, emissiveIntensity: 1.6 });
  const winMatOff = emat(0x1a1d24, 0.3, 0.4);
  for (let y = 1.5; y < h - 1; y += 1.6) for (let xx = -w / 2 + 1; xx <= w / 2 - 1; xx += 1.3) {
    for (const face of [1, -1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), r() < lit ? winMatOn : winMatOff);
      win.position.set(xx, y, face * (d / 2 + 0.02)); g.add(win);
    }
  }
  g.add(placed(blk(w + 0.3, 0.4, d + 0.3, new THREE.Color(color).offsetHSL(0, 0, -0.08).getHex()), 0, h + 0.2, 0));
  scene.add(g); return g;
}

export function rock(scene, x, z, { s = 1, color = 0x777a80, seed = 5 } = {}) {
  const r = rng(seed * 13);
  const m = blk(s * (1 + r()), s * (0.6 + r() * 0.6), s * (1 + r()), color, 0.2);
  m.position.set(x, s * 0.3, z); m.rotation.y = r() * 3; scene.add(m); return m;
}

export function lamp(scene, x, z, { h = 4, color = 0xffd08a, intensity = 6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(placed(blk(0.25, h, 0.25, 0x2a2a30), 0, h / 2, 0));
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: color, emissiveIntensity: 3 }));
  bulb.position.y = h; g.add(bulb);
  const pl = new THREE.PointLight(color, intensity, 12, 1.6); pl.position.y = h - 0.3; pl.castShadow = false; g.add(pl);
  scene.add(g); return g;
}

// floating dust / embers / snow particles (seekable)
export function particles(scene, { count = 400, area = 30, height = 14, color = 0xffffff, size = 0.06, seed = 9 } = {}) {
  const r = rng(seed); const pos = new Float32Array(count * 3); const base = [];
  for (let i = 0; i < count; i++) base.push([(r() - 0.5) * area, r() * height, (r() - 0.5) * area, r() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(pts);
  return {
    points: pts,
    update(t, { drift = 0.2, fall = 0 } = {}) {
      for (let i = 0; i < count; i++) {
        const [x, y, z, ph] = base[i];
        pos[i * 3] = x + Math.sin(t * 0.5 + ph) * drift;
        pos[i * 3 + 1] = ((y - t * fall) % height + height) % height;
        pos[i * 3 + 2] = z + Math.cos(t * 0.4 + ph) * drift;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- camera ----------
// cam(t) keyframes: [[time, {pos:[x,y,z], look:[x,y,z], fov}], ...] with easing between them
export function cameraAt(camera, track, t, e = ease.inOut) {
  let a = track[0], b = track[0], k = 0;
  if (t >= track[track.length - 1][0]) { a = b = track[track.length - 1]; }
  else for (let i = 0; i < track.length - 1; i++) {
    if (t >= track[i][0] && t <= track[i + 1][0]) { a = track[i]; b = track[i + 1]; k = progress(t, a[0], b[0], b[2] || e); break; }
  }
  const A = a[1], B = b[1];
  camera.position.set(lerp(A.pos[0], B.pos[0], k), lerp(A.pos[1], B.pos[1], k), lerp(A.pos[2], B.pos[2], k));
  const look = [lerp(A.look[0], B.look[0], k), lerp(A.look[1], B.look[1], k), lerp(A.look[2], B.look[2], k)];
  camera.fov = lerp(A.fov || 35, B.fov || 35, k);
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  // subtle handheld breathing so even a "locked" shot feels alive
  camera.rotation.z += Math.sin(t * 1.3) * 0.002;
}

// Common shot framings for a 5.7-tall Ohm standing at (x, 0, z), camera in front (+z)
export const SHOTS = {
  extremeWide: (x = 0, z = 0) => ({ pos: [x, 6, z + 38], look: [x, 3, z], fov: 35 }),
  wide:        (x = 0, z = 0) => ({ pos: [x, 4, z + 20], look: [x, 2.8, z], fov: 35 }),
  full:        (x = 0, z = 0) => ({ pos: [x, 3.2, z + 13], look: [x, 2.9, z], fov: 35 }),
  medium:      (x = 0, z = 0) => ({ pos: [x, 4.4, z + 7.5], look: [x, 4.0, z], fov: 35 }),
  closeUp:     (x = 0, z = 0) => ({ pos: [x, 5.1, z + 4.2], look: [x, 5.0, z], fov: 32 }),
  lowAngle:    (x = 0, z = 0) => ({ pos: [x + 1.5, 0.8, z + 8], look: [x, 4.2, z], fov: 40 }),
  highAngle:   (x = 0, z = 0) => ({ pos: [x, 14, z + 9], look: [x, 1.5, z], fov: 38 }),
  overShoulder:(x = 0, z = 0) => ({ pos: [x - 1.6, 5.6, z - 3.2], look: [x + 1, 4.5, z + 8], fov: 38 }),
};
