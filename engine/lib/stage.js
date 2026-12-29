// Stage: renderer, cinematic lighting moods, camera moves and post-processing. (Scene sets live in lib/toonworld.js.)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { progress, ease, lerp } from './actions.js';

// Edges are smoothed by taking 4 samples per pixel.  On very thin triangles (hair tips, stitches) the painted colour and the place of the pixel would then
// be read from outside the triangle and run off to thousands above or below their real values: one broken pixel, which the blur and glow passes blow up
// into a white dot.  "centroid" keeps the reading inside the triangle.  (Flat-shaded and bump-mapped surfaces need the plain reading of the place.)
for (const k of ['color_pars_vertex', 'color_pars_fragment']) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(/\bvarying vec/g, 'centroid varying vec');
THREE.ShaderChunk.color_fragment = THREE.ShaderChunk.color_fragment.replace(/\*= vColor;/g, '*= clamp( vColor, 0.0, 4.0 );');   // the brightest painted colour in any set is 3.4
for (const k of ['standard', 'physical']) for (const s of ['vertexShader', 'fragmentShader']) THREE.ShaderLib[k][s] = THREE.ShaderLib[k][s].replace(/^varying vec3 vViewPosition;/m, '#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP )\nvarying vec3 vViewPosition;\n#else\ncentroid varying vec3 vViewPosition;\n#endif');

// deterministic random
export function rng(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function createStage(canvas, { width = 1080, height = 1920, bloom = 0.35 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 500);

  // edges are smoothed here (4x MSAA): the scene is drawn into the composer's buffers, so smoothing the canvas itself would do nothing
  const composer = new EffectComposer(renderer);
  composer.renderTarget1.samples = composer.renderTarget2.samples = 4;
  composer.setSize(width, height);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), bloom, 0.6, 0.85);
  composer.addPass(bloomPass);
  // cinematic grade: vignette + slight contrast + warm/cool split
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, vignette: { value: 0.35 }, contrast: { value: 1.06 }, tint: { value: new THREE.Vector3(1.0, 1.0, 1.0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette; uniform float contrast; uniform vec3 tint; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        vec3 x = max(c.rgb, 0.0);   // below the middle the contrast is a curve that ends at 0, so black clothes and hair keep their shape and colour
        c.rgb = mix(0.5 * pow(x * 2.0, vec3(contrast)), (x - 0.5) * contrast + 0.5, step(0.5, x)); c.rgb *= tint;
        vec2 d = vUv - 0.5; d.x *= 0.75; float v = smoothstep(0.85, 0.2, length(d) * (1.0 + vignette));
        c.rgb *= mix(1.0 - vignette, 1.0, v); gl_FragColor = c; }`,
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
