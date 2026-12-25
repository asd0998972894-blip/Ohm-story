// Picture finishing for this episode: HDR scene -> depth of field -> bloom -> filmic grade, plus the "drawn world" look:
// everything outside a sphere can be shown as an ink sketch on paper (sketch), so colour can flood in or drain away.
// It replaces stage.render() from inside a shot's setup, so the shared engine stays as it is.
//   const post = createPost(stage);  post.u.exposure.value = 1.1;  post.dof(focusDistance, strength);
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'precision highp float; in vec2 vUv;\n';
const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: HEAD + fragmentShader, uniforms, depthTest: false, depthWrite: false });
const DEPTH = `uniform sampler2D tDepth; uniform vec2 nf; uniform vec3 dofP;   // dofP = focus distance, strength, sharp band
  float viewZ(vec2 uv){ float d = texture(tDepth, uv).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
  float cocAt(vec2 uv){ float z = viewZ(uv), f = dofP.x; float c = (z - f) / z; return clamp((abs(c) - dofP.z) * dofP.y, 0.0, 1.0) * sign(c); }\n`;

export function createPost(stage, { bloom = 0.55, samples = 4 } = {}) {
  const { renderer, scene, camera, width: W, height: H } = stage;
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  const hw = Math.ceil(W / 2), hh = Math.ceil(H / 2);
  const down = new THREE.WebGLRenderTarget(hw, hh, { ...HF, count: 3 });
  const far = new THREE.WebGLRenderTarget(hw, hh, HF), near = new THREE.WebGLRenderTarget(hw, hh, HF);
  const levels = [];
  for (let i = 0, w = hw, h = hh; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); levels.push({ d: new THREE.WebGLRenderTarget(w, h, HF), u: new THREE.WebGLRenderTarget(w, h, HF), w, h }); }

  const nf = { value: new THREE.Vector2(0.1, 4000) }, dofP = { value: new THREE.Vector3(15, 0, 0.04) };
  const mDown = mat(DEPTH + `uniform sampler2D tC; uniform vec2 px; uniform float thr;
    layout(location=0) out vec4 oB; layout(location=1) out vec4 oF; layout(location=2) out vec4 oN;
    void main(){ vec3 b = vec3(0.0); float bw = 0.0; vec4 f = vec4(0.0), n = vec4(0.0);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0; vec2 uv = vUv + o * px;
        vec3 c = min(texture(tC, uv).rgb, vec3(24.0)); float l = max(c.r, max(c.g, c.b)), w = 1.0 / (1.0 + l);
        float s = max(l - thr, 0.0); s = s / (s + 0.35) ; b += c * s * w; bw += w;
        if (dofP.y > 0.0) { float k = cocAt(uv); vec3 cc = min(c, vec3(9.0)); f += vec4(cc, 1.0) * max(k, 0.0); n += vec4(cc, 1.0) * max(-k, 0.0); } }
      oB = vec4(b / bw, 1.0); oF = f * 0.25; oN = n * 0.25; }`,
    { tC: { value: main.texture }, tDepth: { value: main.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, thr: { value: 0.85 }, nf, dofP });
  const TAPS = Array.from({ length: 18 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 18), a = i * 2.39996; return `vec2(${(Math.cos(a) * r).toFixed(4)},${(Math.sin(a) * r).toFixed(4)})`; }).join(',');
  const mBlur = mat(`uniform sampler2D tC; uniform vec2 px; uniform float rad; uniform float byAlpha; out vec4 o; const vec2 T[18] = vec2[18](${TAPS});
    void main(){ vec4 c = texture(tC, vUv); float r = rad * mix(1.0, clamp(c.a * 1.2, 0.0, 1.0), byAlpha); vec4 s = c;
      for (int i = 0; i < 18; i++) s += texture(tC, vUv + T[i] * r * px); o = s / 19.0; }`,
    { tC: { value: null }, px: { value: new THREE.Vector2(1 / hw, 1 / hh) }, rad: { value: 9 }, byAlpha: { value: 1 } });
  // second, small pass: fills the gaps between the 18 samples so a blurred lamp is one soft disc, not a ring of dots
  const far2 = new THREE.WebGLRenderTarget(hw, hh, HF), near2 = new THREE.WebGLRenderTarget(hw, hh, HF);
  const mFill = mat(`uniform sampler2D tC; uniform vec2 px; uniform float rad; uniform float byAlpha; out vec4 o;
    void main(){ vec4 c = texture(tC, vUv); float r = rad * mix(1.0, clamp(c.a * 1.2, 0.0, 1.0), byAlpha); vec4 s = c * 1.5; vec2 a = r * 0.27 * px, d = a * 0.7071;
      s += texture(tC, vUv + vec2(a.x, 0.0)) + texture(tC, vUv - vec2(a.x, 0.0)) + texture(tC, vUv + vec2(0.0, a.y)) + texture(tC, vUv - vec2(0.0, a.y));
      s += texture(tC, vUv + d) + texture(tC, vUv - d) + texture(tC, vUv + vec2(d.x, -d.y)) + texture(tC, vUv + vec2(-d.x, d.y)); o = s / 9.5; }`,
    { tC: { value: null }, px: mBlur.uniforms.px, rad: mBlur.uniforms.rad, byAlpha: { value: 1 } });
  const mBD = mat(`uniform sampler2D tC; uniform vec2 px; out vec4 o; void main(){ vec3 c = texture(tC, vUv).rgb * 4.0;
      c += texture(tC, vUv + px * vec2(1.0, 1.0)).rgb + texture(tC, vUv + px * vec2(-1.0, 1.0)).rgb + texture(tC, vUv + px * vec2(1.0, -1.0)).rgb + texture(tC, vUv - px).rgb; o = vec4(c / 8.0, 1.0); }`,
    { tC: { value: null }, px: { value: new THREE.Vector2() } });
  const mBU = mat(`uniform sampler2D tC, tD; uniform vec2 px; uniform float k; out vec4 o; void main(){ vec3 c = vec3(0.0);
      c += texture(tC, vUv + px * vec2(1.0, 0.0)).rgb + texture(tC, vUv - px * vec2(1.0, 0.0)).rgb + texture(tC, vUv + px * vec2(0.0, 1.0)).rgb + texture(tC, vUv - px * vec2(0.0, 1.0)).rgb;
      c += 0.5 * (texture(tC, vUv + px * 0.7).rgb + texture(tC, vUv - px * 0.7).rgb + texture(tC, vUv + px * vec2(0.7, -0.7)).rgb + texture(tC, vUv + px * vec2(-0.7, 0.7)).rgb);
      o = vec4(texture(tD, vUv).rgb + c / 6.0 * k, 1.0); }`,
    { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
  const u = {
    tC: { value: main.texture }, tDepth: { value: main.depthTexture }, tF: { value: far2.texture }, tN: { value: near2.texture }, tB: { value: levels[0].u.texture },
    nf, dofP, bloom: { value: bloom }, exposure: { value: 1 }, contrast: { value: 1.12 }, sat: { value: 1.12 }, lift: { value: new THREE.Vector3(0.012, 0.012, 0.03) },
    tint: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.42 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, fade: { value: 1 }, seed: { value: 0 },
    shock: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, chroma: { value: 0 }, zoom: { value: new THREE.Vector3(0.5, 0.5, 0) }, aspect: { value: W / H }, res: { value: new THREE.Vector2(W, H) },
    sk: { value: new THREE.Vector4(0, 0, 4, 0) }, skC: { value: new THREE.Vector3() }, paper: { value: new THREE.Vector3(0.95, 0.84, 0.6) }, lineC: { value: new THREE.Vector3(0.13, 0.08, 0.06) }, band: { value: new THREE.Vector3(1.0, 0.75, 0.25) }, tone: { value: 0.3 }, iVP: { value: new THREE.Matrix4() },
  };
  const mOut = mat(DEPTH + `uniform sampler2D tC, tF, tN, tB; uniform float bloom, exposure, contrast, sat, vig, fade, seed, chroma, aspect; uniform vec3 lift, tint, zoom; uniform vec4 flash, shock; uniform vec2 res; uniform vec4 sk; uniform vec3 skC, paper, lineC, band; uniform float tone; uniform mat4 iVP; out vec4 o;
    // sk = amount, radius of the coloured sphere, soft edge, thin ink outlines on coloured things
    float raw(vec2 uv){ return texture(tDepth, uv).r; }
    float edge(vec2 uv, float w){ vec2 p = vec2(w) / res; float c = raw(uv), k = (nf.y - nf.x) / (nf.x * nf.y), z = viewZ(uv);
      float e = abs(raw(uv - vec2(p.x, 0.0)) + raw(uv + vec2(p.x, 0.0)) - 2.0 * c) + abs(raw(uv - vec2(0.0, p.y)) + raw(uv + vec2(0.0, p.y)) - 2.0 * c); return smoothstep(0.004, 0.035, e * k * z) * (1.0 - smoothstep(180.0, 420.0, z)); }
    vec3 worldAt(vec2 uv){ vec4 p = iVP * vec4(uv * 2.0 - 1.0, raw(uv) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 q = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y); }
    vec3 aces(vec3 c){ const mat3 A = mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
      const mat3 B = mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
      c = A * (c / 0.6); vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081; return clamp(B * (a / b), 0.0, 1.0); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 pic(vec2 uv){ vec3 c = texture(tC, uv).rgb;
      if (dofP.y > 0.0) { float k = cocAt(uv); if (k > 0.0) { vec4 f = texture(tF, uv); if (f.a > 0.002) c = mix(c, f.rgb / f.a, smoothstep(0.02, 0.3, k)); }
        vec4 n = texture(tN, uv); if (n.a > 0.004) c = mix(c, n.rgb / n.a, clamp(n.a * 2.2, 0.0, 1.0)); }
      return c; }
    void main(){ vec2 uv = vUv; float ring = 0.0;
      if (shock.w > 0.0) { vec2 d = (uv - shock.xy) * vec2(aspect, 1.0); float r = length(d); ring = exp(-pow((r - shock.z) / (0.035 + shock.z * 0.06), 2.0)); uv -= normalize(d + 1e-5) / vec2(aspect, 1.0) * ring * 0.05 * shock.w; }
      vec3 c = pic(uv);
      if (zoom.z > 0.0) { vec2 dir = (uv - zoom.xy) * zoom.z; for (int i = 1; i < 8; i++) c += texture(tC, uv - dir * float(i) / 8.0).rgb; c /= 8.0; }
      if (chroma > 0.0) { vec2 dir = (uv - 0.5) * chroma; c.r = mix(c.r, texture(tC, uv + dir).r, 0.85); c.b = mix(c.b, texture(tC, uv - dir).b, 0.85); }
      c += texture(tB, uv).rgb * bloom + vec3(0.35, 0.6, 1.0) * ring * shock.w * 0.35;
      c = srgb(aces(c * exposure * tint));
      c = clamp((c - 0.44) * contrast + 0.44, 0.0, 1.0); float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);
      c = lift + c * (1.0 - lift);
      if (sk.w > 0.0) c = mix(c, c * 0.22, edge(uv, 1.3) * sk.w);
      if (sk.x > 0.0) { vec3 wp = worldAt(uv); float d = length(wp - skC) + (vn(wp.xz * 0.35 + wp.y * 0.2) - 0.5) * sk.z * 1.6, m = smoothstep(sk.y - sk.z * 0.5, sk.y + sk.z * 0.5, d) * sk.x;
        float lum = dot(c, vec3(0.299, 0.587, 0.114)), e = edge(uv, 1.9), g = vn(uv * res * 0.012) * 0.5 + vn(uv * res * 0.05) * 0.3 + vn(uv * res * 0.21) * 0.2; vec2 q2 = uv * res / 1080.0 * 1080.0;
        float h1 = smoothstep(0.25, 0.75, sin((q2.x + q2.y) * 0.42 + g * 5.0)) * smoothstep(0.52, 0.2, lum), h2 = smoothstep(0.25, 0.75, sin((q2.x - q2.y) * 0.42 + g * 5.0)) * smoothstep(0.32, 0.08, lum);
        vec3 s = paper * (0.9 + 0.16 * g) * mix(1.0, 0.55 + 0.75 * lum, tone); s = mix(s, lineC, clamp(e * 0.95 + (h1 + h2) * 0.38, 0.0, 1.0)); c = mix(c, s, m);
        float b = exp(-pow((d - sk.y) / (sk.z * 0.55), 2.0)) * sk.x * step(raw(uv), 0.99999); c = mix(c, band, b * 0.75); }
      vec2 q = (vUv - 0.5) * vec2(0.86, 1.0); c *= 1.0 - vig * smoothstep(0.28, 0.78, length(q));
      c = mix(c, flash.rgb, flash.a) * fade;
      c += (hash(gl_FragCoord.xy + seed * 61.7) + hash(gl_FragCoord.yx + seed * 17.3 + 9.1) - 1.0) * (1.6 / 255.0);
      o = vec4(clamp(c, 0.0, 1.0), 1.0); }`, u);
  const q = new FullScreenQuad();
  const pass = (m, rt) => { q.material = m; renderer.setRenderTarget(rt); q.render(renderer); };
  renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;

  let frame = 0;
  stage.render = () => {
    renderer.info.reset();
    nf.value.set(camera.near, camera.far); u.iVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); u.seed.value = (frame++ * 0.618) % 1;
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    const ac = renderer.autoClear; renderer.autoClear = false;
    pass(mDown, down);
    if (dofP.value.y > 0) {
      mBlur.uniforms.tC.value = down.textures[1]; mBlur.uniforms.byAlpha.value = 1; pass(mBlur, far);
      mBlur.uniforms.tC.value = down.textures[2]; mBlur.uniforms.byAlpha.value = 0; pass(mBlur, near);
      mFill.uniforms.tC.value = far.texture; mFill.uniforms.byAlpha.value = 1; pass(mFill, far2);
      mFill.uniforms.tC.value = near.texture; mFill.uniforms.byAlpha.value = 0; pass(mFill, near2);
    }
    let src = down.textures[0], sw = hw, sh = hh;
    for (const L of levels) { mBD.uniforms.tC.value = src; mBD.uniforms.px.value.set(1 / sw, 1 / sh); pass(mBD, L.d); src = L.d.texture; sw = L.w; sh = L.h; }
    for (let i = levels.length - 2; i >= 0; i--) {
      const L = levels[i], N = levels[i + 1];
      mBU.uniforms.tC.value = i === levels.length - 2 ? N.d.texture : N.u.texture; mBU.uniforms.tD.value = L.d.texture;
      mBU.uniforms.px.value.set(1.2 / N.w, 1.2 / N.h); mBU.uniforms.k.value = 0.92; pass(mBU, L.u);
    }
    pass(mOut, null);
    renderer.autoClear = ac;
  };
  return {
    u, main,
    set bloom(v) { u.bloom.value = v; },
    // focus = distance to the subject, strength 0..2 (0 switches it off), radius = blur size in half-res pixels at 1080 wide
    dof(focus, strength = 1, radius = 9, band = 0.05) { dofP.value.set(focus, strength, band); mBlur.uniforms.rad.value = radius * (W / 1080); },
    flash(k, color = [1, 1, 1]) { u.flash.value.set(...color, k); },
    // drawn world: amount 0..1, radius = how far real colour reaches from the point c; soft = width of the edge; look = paper / line / band colours
    sketch(amount, radius = 0, c = null, { soft = 4, paper = [0.95, 0.84, 0.6], line = [0.13, 0.08, 0.06], band = [1.0, 0.75, 0.25], tone = 0.3 } = {}) { u.sk.value.set(amount, radius, soft, u.sk.value.w); if (c) u.skC.value.copy(c); u.paper.value.set(...paper); u.lineC.value.set(...line); u.band.value.set(...band); u.tone.value = tone; },
    outline(k) { u.sk.value.w = k; },
    // ripple ring travelling out from a world position (time freezing / restarting)
    shockFrom(v3, radius, strength) { const p = v3.clone().project(camera); u.shock.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, radius, strength); },
  };
}
