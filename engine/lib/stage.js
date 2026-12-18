// Stage: renderer, cinematic lighting moods, camera moves and post-processing. (Scene sets live in lib/toonworld.js.)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { progress, ease, lerp } from './actions.js';

// deterministic random
export function rng(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function createStage(canvas, { width = 1080, height = 1920, bloom = 0.35 } = {}) {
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
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), bloom, 0.6, 0.85);
  composer.addPass(bloomPass);
  // cinematic grade: vignette + slight contrast + warm/cool split
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.35 }, contrast: { value: 1.06 }, tint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
      // story grades (see colorGrade / GRADES below): saturation, colour wash, sepia, white flash, fade to black
      saturation: { value: 1.0 }, wash: { value: new THREE.Vector3(1, 1, 1) }, washMix: { value: 0.0 }, sepia: { value: 0.0 }, flash: { value: 0.0 }, fade: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette; uniform float contrast; uniform vec3 tint;
      uniform float saturation; uniform vec3 wash; uniform float washMix; uniform float sepia; uniform float flash; uniform float fade; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        c.rgb = (c.rgb - 0.5) * contrast + 0.5; c.rgb *= tint;
        float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        c.rgb = mix(vec3(l), c.rgb, saturation);
        c.rgb = mix(c.rgb, l * wash * 1.25 + wash * 0.08, washMix);
        c.rgb = mix(c.rgb, vec3(l * 1.07 + 0.05, l * 0.9 + 0.03, l * 0.68), sepia);
        vec2 d = vUv - 0.5; d.x *= 0.75; float v = smoothstep(0.85, 0.2, length(d) * (1.0 + vignette));
        c.rgb *= mix(1.0 - vignette, 1.0, v);
        c.rgb = mix(c.rgb, vec3(1.0), flash); c.rgb *= 1.0 - fade; gl_FragColor = c; }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  return {
    renderer, scene, camera, composer, bloomPass, grade, renderPass, width, height,
    render() { composer.render(); },
  };
}

// ---------- split screen / several cameras in one frame ----------
// Renders several views (each its own camera, optionally its own scene) into one frame, before bloom
// and grading, so the whole frame gets the same look. rect = [x, y, w, h] in 0..1, y measured from the bottom.
// A view with overlay:true is drawn on top without clearing colour (used for the HUD).
class MultiViewPass extends Pass {
  constructor(scene, views) { super(); this.scene = scene; this.views = views; this.needsSwap = false; this.clearColor = new THREE.Color(0x000000); }
  render(renderer, writeBuffer, readBuffer) {
    const rt = this.renderToScreen ? null : readBuffer;
    const W = rt ? rt.width : renderer.domElement.width, H = rt ? rt.height : renderer.domElement.height;
    const autoClear = renderer.autoClear;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(this.clearColor, 1);
    renderer.clear();
    renderer.autoClear = false;
    for (const v of this.views) {
      if (v.visible === false) continue;
      const [rx, ry, rw, rh] = v.rect || [0, 0, 1, 1];
      const x = Math.round(rx * W), y = Math.round(ry * H), w = Math.round(rw * W), h = Math.round(rh * H);
      if (w <= 0 || h <= 0) continue;
      if (rt) { rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); rt.scissorTest = true; renderer.setRenderTarget(rt); }
      else { renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.setScissorTest(true); }
      if (v.camera.isPerspectiveCamera && !v.keepAspect) { v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); }
      if (v.overlay) renderer.clearDepth(); else renderer.clear(true, true, true);
      renderer.render(v.scene || this.scene, v.camera);
    }
    if (rt) { rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false; }
    else { renderer.setViewport(0, 0, W, H); renderer.setScissorTest(false); }
    renderer.autoClear = autoClear;
  }
}

// setViews(stage, [{ camera, rect }, { camera: cam2, rect }, { scene: hud.scene, camera: hud.camera, overlay: true }])
// Returns the view list; change view.rect / view.visible every frame to animate a split.
export function setViews(stage, views) {
  const pass = new MultiViewPass(stage.scene, views);
  const i = stage.composer.passes.indexOf(stage.renderPass);
  stage.composer.passes[i] = pass;
  stage.renderPass = pass;
  pass.setSize?.(stage.width, stage.height);
  return views;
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

// ---------- story colour grades (from the reference video breakdown) ----------
// Whole-frame colour that tells the feeling: grey = got nothing / ashamed, red = failed, green = passed,
// sepia = flashback / the truth, plus a white flash (transformations, cut into a flashback) and fade to black.
export const GRADES = {
  normal:    { saturation: 1, wash: [1, 1, 1], washMix: 0, sepia: 0 },
  bw:        { saturation: 0.05, wash: [1, 1, 1], washMix: 0, sepia: 0 },
  fail:      { saturation: 0.7, wash: [1.0, 0.18, 0.12], washMix: 0.75, sepia: 0 },
  success:   { saturation: 0.8, wash: [0.2, 1.0, 0.35], washMix: 0.7, sepia: 0 },
  flashback: { saturation: 1, wash: [1, 1, 1], washMix: 0, sepia: 0.9 },
};
// colorGrade(stage, 'fail') or colorGrade(stage, { saturation: 0.5, ... , flash: 0.3, fade: 0 })
export function colorGrade(stage, g = 'normal') {
  const v = typeof g === 'string' ? GRADES[g] : { ...GRADES.normal, ...g };
  const u = stage.grade.uniforms;
  u.saturation.value = v.saturation; u.wash.value.set(...v.wash); u.washMix.value = v.washMix; u.sepia.value = v.sepia;
  u.flash.value = v.flash || 0; u.fade.value = v.fade || 0;
}
// gradeAt(stage, [[0,'normal'], [1.2,'bw'], [3,'bw'], [3.3,'fail']], t, { flash: [[2.0, 0.35]], fade: [4.5, 5.0] })
// Blends between keyframed grades. flash: list of [time, duration] white flashes (fast in, slower out).
// fade: [start, end] fade to black.
export function gradeAt(stage, track, t, { flash = [], fade = null } = {}) {
  const G = (x) => (typeof x === 'string' ? GRADES[x] : { ...GRADES.normal, ...x });
  let a = G(track[0][1]), b = a, k = 0;
  if (t >= track[track.length - 1][0]) a = b = G(track[track.length - 1][1]);
  else for (let i = 0; i < track.length - 1; i++) {
    if (t >= track[i][0] && t <= track[i + 1][0]) { a = G(track[i][1]); b = G(track[i + 1][1]); k = progress(t, track[i][0], track[i + 1][0]); break; }
  }
  const mix = (x, y) => lerp(x, y, k);
  let f = 0;
  for (const [t0, d] of flash) { if (t >= t0 && t < t0 + d) { const x = (t - t0) / d; f = Math.max(f, x < 0.2 ? x / 0.2 : 1 - ease.out((x - 0.2) / 0.8)); } }
  colorGrade(stage, {
    saturation: mix(a.saturation, b.saturation), washMix: mix(a.washMix, b.washMix), sepia: mix(a.sepia, b.sepia),
    wash: [mix(a.wash[0], b.wash[0]), mix(a.wash[1], b.wash[1]), mix(a.wash[2], b.wash[2])],
    flash: f, fade: fade ? progress(t, fade[0], fade[1]) : 0,
  });
}

// Draw a HUD (lib/hud.js createHud) AFTER the colour grade, so captions and badges keep their colours
// when the picture turns grey / red / sepia. Use this instead of putting the HUD in setViews.
export function addHudPass(stage, hud) {
  const pass = new RenderPass(hud.scene, hud.camera);
  pass.clear = false; pass.clearDepth = true;
  const i = stage.composer.passes.indexOf(stage.grade);
  stage.composer.insertPass(pass, i + 1);
  return pass;
}

// ---------- studio floor ----------
// Plain dark floor for reference / lineup / test shots (character turnarounds, wheels).
// Story and battle scenes use the channel's standard Toon World sets in lib/toonworld.js (and lib/arena.js).
export function ground(scene, { size = 60, color = 0x2a2c34 } = {}) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(size, 0.4, size), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  base.position.y = -0.2; base.receiveShadow = true; scene.add(base);
  return base;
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

// Camera moves from the reference video. The character walks toward +z (facing the default camera).
// Follow presets take the character's CURRENT position, so call them every frame and pass to setCam:
//   setCam(camera, MOVES.heroWalk(ohm.root.position.x, ohm.root.position.z), t)
export const MOVES = {
  // very low, looking up, in front; the camera backs away at the walker's speed (hero / cool walk)
  heroWalk:     (x = 0, z = 0, { dist = 12, side = 1.2 } = {}) => ({ pos: [x + side, 1.2, z + dist], look: [x, 4.4, z], fov: 40 }),
  // behind the walker, slightly high, looking where they are going (entering a gate / door)
  followBehind: (x = 0, z = 0, { dist = 11 } = {}) => ({ pos: [x + 1.0, 5.4, z - dist], look: [x, 3.4, z + 8], fov: 40 }),
  // two walkers side by side toward the camera (x is the middle between them)
  pairWalk:     (x = 0, z = 0) => ({ pos: [x, 3.2, z + 10], look: [x, 3.6, z], fov: 40 }),
  // tracks for cameraAt:
  // reveal a body part by part, head -> shirt -> legs ("หัวเหลือง เสื้อฟ้า กางเกงเขียว"), times = [head, shirt, legs]
  tiltReveal: (x = 0, z = 0, [t0, t1, t2] = [0, 1, 2]) => [
    [t0, { pos: [x, 4.9, z + 10.5], look: [x, 4.85, z], fov: 28 }],
    [t1, { pos: [x, 3.4, z + 10.5], look: [x, 3.3, z], fov: 28 }, ease.out],
    [t2, { pos: [x, 1.5, z + 11], look: [x, 1.4, z], fov: 28 }, ease.out],
  ],
  // drone pull-out: from a medium shot of the character up into a high wide of the town (opening / ending bookend)
  droneOut: (x = 0, z = 0, [t0, t1] = [0, 4]) => [
    [t0, { pos: [x, 5.0, z + 7], look: [x, 4.6, z], fov: 36 }],
    [t1, { pos: [x, 40, z + 55], look: [x, 2, z - 25], fov: 40 }],
  ],
  // drone push-in: the reverse, from high wide down toward a target (a gate, a house)
  droneIn: (x = 0, z = 0, [t0, t1] = [0, 3]) => [
    [t0, { pos: [x, 38, z + 60], look: [x, 4, z - 10], fov: 40 }],
    [t1, { pos: [x, 9, z + 22], look: [x, 5, z], fov: 38 }],
  ],
};
// apply one framing { pos, look, fov } (for the follow presets above)
export function setCam(camera, f, t = 0) {
  camera.position.set(...f.pos); camera.fov = f.fov || 35; camera.updateProjectionMatrix(); camera.lookAt(...f.look);
  camera.rotation.z += Math.sin(t * 1.3) * 0.002;
}
