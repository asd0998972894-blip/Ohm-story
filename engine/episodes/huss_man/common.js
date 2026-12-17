// HUSS MAN: shared helpers for every shot of this episode.
// Timing comes from episodes/2026-12-17_huss_man/audio/vo_timeline.json (global seconds); each shot file
// declares START and converts global beat times to its own local time with L(globalT).
import * as THREE from 'three';
import { createHud, textCanvas, popScale, roundRect, THAI_FONT } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { ease, clamp01, lerp } from '../../lib/actions.js';

export { popScale, textCanvas, ease, clamp01, lerp };

// ---------- keyframes ----------
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export function kf(t, keys, e = inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b, ee] = keys[i + 1];
    if (t <= t1) { const k = (ee || e)((t - t0) / (t1 - t0)); return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * k) : a + (b - a) * k; }
  }
  return keys[keys.length - 1][1];
}
export const lin = (x) => x;
export const outE = (x) => 1 - Math.pow(1 - x, 3);

// camera from keyframed pos/look/fov tracks + shake events [{ t0, amp, dur, freq }]
export function camera(cam, t, { pos, look, fov = 35, shakes = [], roll = 0 }) {
  cam.position.set(...pos); cam.fov = fov; cam.updateProjectionMatrix();
  let sx = 0, sy = 0, sr = 0;
  for (const s of shakes) {
    const a = t - s.t0; if (a < 0 || a > (s.dur ?? 0.5)) continue;
    const k = (s.amp ?? 0.3) * Math.pow(1 - a / (s.dur ?? 0.5), 2), f = s.freq ?? 31;
    sx += Math.sin(a * f + 1.3) * k; sy += Math.sin(a * f * 1.27 + 4.1) * k; sr += Math.sin(a * f * 0.83) * k * 0.04;
  }
  cam.position.x += sx; cam.position.y += sy;
  cam.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  cam.rotation.z += Math.sin(t * 1.3) * 0.0025 + sr + roll;
}

// ---------- light helpers ----------
export function aimSun(scene, lights, { center = [0, 0, 0], offset = [14, 22, 12], size = 22, far = 120 } = {}) {
  lights.key.position.set(center[0] + offset[0], center[1] + offset[1], center[2] + offset[2]);
  lights.key.target.position.set(...center); scene.add(lights.key.target);
  Object.assign(lights.key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, far });
  lights.key.shadow.camera.updateProjectionMatrix();
}
export function townLights(scene, stage, lights, sky = 'day', center = [0, 0, 0]) {
  if (sky === 'day') {
    lights.key.color.set(0xfff0d6); lights.key.intensity = 2.8; aimSun(scene, lights, { center, offset: [16, 24, 14] });
    lights.hemi.color.set(0xcfe4ff); lights.hemi.groundColor.set(0x6a5a40); lights.hemi.intensity = 1.0;
    lights.rim.color.set(0xffffff); lights.rim.intensity = 0.8; lights.fill.color.set(0x9ab0d8); lights.fill.intensity = 0.45;
    stage.renderer.toneMappingExposure = 1.0;
  } else {
    lights.key.color.set(0xffb070); lights.key.intensity = 2.6; aimSun(scene, lights, { center, offset: [-18, 9, -12] });
    lights.hemi.color.set(0xffb890); lights.hemi.groundColor.set(0x3a2a34); lights.hemi.intensity = 0.9;
    lights.rim.color.set(0xffd0a0); lights.rim.intensity = 1.4; lights.rim.position.set(center[0] + 6, 8, center[2] + 14);
    lights.fill.color.set(0x7a6a9a); lights.fill.intensity = 0.55; stage.renderer.toneMappingExposure = 1.08;
    stage.grade.uniforms.tint.value.set(1.06, 0.99, 0.94);
  }
}
export function caveLights(scene, stage, lights, kind = 'tunnel', center = [0, 0, 0]) {
  if (kind === 'entrance') {
    lights.key.color.set(0xa8c0ff); lights.key.intensity = 2.6; aimSun(scene, lights, { center, offset: [10, 24, 16] });
    lights.hemi.color.set(0x6a7ac0); lights.hemi.groundColor.set(0x1a1a24); lights.hemi.intensity = 1.6;
    lights.rim.color.set(0x7a9aff); lights.rim.intensity = 1.2; lights.fill.color.set(0x2a3460); lights.fill.intensity = 0.7;
    stage.renderer.toneMappingExposure = 1.45;
  } else if (kind === 'tunnel') {
    lights.key.color.set(0xffb27a); lights.key.intensity = 0.9; aimSun(scene, lights, { center, offset: [4, 9, 6], size: 16, far: 40 });
    lights.hemi.color.set(0x7a8ab8); lights.hemi.groundColor.set(0x2a2018); lights.hemi.intensity = 1.5;
    lights.rim.color.set(0x6ac8ff); lights.rim.intensity = 1.1; lights.fill.color.set(0x4a4050); lights.fill.intensity = 1.0;
    stage.renderer.toneMappingExposure = 1.5;
  } else {
    lights.key.color.set(0xff7a4a); lights.key.intensity = 1.3; aimSun(scene, lights, { center, offset: [6, 22, 12], size: 26, far: 80 });
    lights.hemi.color.set(0xff6a4a); lights.hemi.groundColor.set(0x100404); lights.hemi.intensity = 0.55;
    lights.rim.color.set(0xff3a1a); lights.rim.intensity = 2.6; lights.fill.color.set(0x3a1a1a); lights.fill.intensity = 0.6;
    stage.renderer.toneMappingExposure = 1.15; stage.grade.uniforms.tint.value.set(1.08, 0.95, 0.92);
  }
}

// ---------- HUD ----------
export function makeHud(stage) {
  const hud = createHud(1080, 1920);
  setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
  return hud;
}

// RPG "system" window: title strip + one or two big lines
export function systemWindow({ title = 'SYSTEM', lines = [], accent = '#5ad8ff', big = 92, width = 900, gold = false } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const lineH = big * 1.35, h = 120 + lines.length * lineH + 40;
  c.width = width; c.height = h;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(14,30,64,0.93)'); gr.addColorStop(1, 'rgba(6,12,30,0.93)');
  g.fillStyle = gr; roundRect(g, 10, 10, width - 20, h - 20, 22); g.fill();
  g.shadowColor = accent; g.shadowBlur = 28; g.lineWidth = 6; g.strokeStyle = accent; g.stroke(); g.shadowBlur = 0;
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.35)'; roundRect(g, 24, 24, width - 48, h - 48, 14); g.stroke();
  g.fillStyle = accent; g.globalAlpha = 0.22; g.fillRect(24, 24, width - 48, 76); g.globalAlpha = 1;
  g.font = `bold 46px ${THAI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = accent;
  g.fillText(`◆  ${title}  ◆`, width / 2, 64);
  lines.forEach((ln, i) => {
    const txt = typeof ln === 'string' ? ln : ln.text, col = (typeof ln === 'object' && ln.color) || (gold ? '#ffd84a' : '#ffffff');
    const sz = (typeof ln === 'object' && ln.size) || big;
    g.font = `bold ${sz}px ${THAI_FONT}`;
    const m = g.measureText(txt), fit = Math.min(1, (width - 90) / m.width);
    g.save(); g.translate(width / 2, 120 + lineH * (i + 0.55)); g.scale(fit, fit);
    g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(txt, 0, 0);
    g.shadowColor = col; g.shadowBlur = 20; g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
  });
  return c;
}

// comic shout text with a jagged burst behind it
export function comicText(text, { size = 200, color = '#ffffff', stroke = '#0a2a5a', burst = '#5ad8ff', points = 14, seed = 3 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `900 ${size}px "DejaVu Sans", ${THAI_FONT}`; const w = g.measureText(text).width;
  const W = Math.ceil(w + size * 1.4), H = Math.ceil(size * 2.3); c.width = W; c.height = H;
  if (burst) {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.beginPath(); const n = points * 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = i % 2 ? 0.62 + r() * 0.08 : 0.95 + r() * 0.05; const x = W / 2 + Math.cos(a) * W / 2 * rr, y = H / 2 + Math.sin(a) * H / 2 * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fillStyle = burst; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1; g.lineWidth = 10; g.strokeStyle = stroke; g.stroke();
  }
  g.font = `900 ${size}px "DejaVu Sans", ${THAI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * 0.16; g.strokeStyle = stroke; g.strokeText(text, W / 2, H / 2 + size * 0.04);
  g.fillStyle = color; g.fillText(text, W / 2, H / 2 + size * 0.04);
  return c;
}

export function levelCanvas(n, { size = 120, color = '#ffd84a' } = {}) {
  // fixed-size canvas so HUD textures can be swapped every frame (a texture cannot change size once uploaded)
  const src = textCanvas(`Lv. ${n}`, { size, color, stroke: '#3a1800', strokeWidth: 16, bg: 'rgba(10,14,30,0.82)', border: color, borderWidth: 7, pad: 26, radius: 40 });
  const c = document.createElement('canvas'); c.width = Math.round(size * 4.6); c.height = Math.round(size * 2.1);
  const g = c.getContext('2d'), k = Math.min(1, c.width / src.width, c.height / src.height);
  g.drawImage(src, (c.width - src.width * k) / 2, (c.height - src.height * k) / 2, src.width * k, src.height * k);
  return c;
}
export function levelCanvasOld(n, { size = 120, color = '#ffd84a' } = {}) {
  return textCanvas(`Lv. ${n}`, { size, color, stroke: '#3a1800', strokeWidth: 16, bg: 'rgba(10,14,30,0.82)', border: color, borderWidth: 7, pad: 26, radius: 40 });
}
export function rankBadge(letter = 'S', { size = 230, color = '#ffd84a', ring = '#ffb000', sub = null } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); const S = size * 2; c.width = S; c.height = S + (sub ? size * 0.55 : 0);
  const gr = g.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.48); gr.addColorStop(0, '#3a2a0a'); gr.addColorStop(1, '#120a02');
  g.fillStyle = gr; g.beginPath(); g.arc(S / 2, S / 2, S * 0.46, 0, 7); g.fill();
  g.lineWidth = S * 0.05; g.strokeStyle = ring; g.shadowColor = ring; g.shadowBlur = 30; g.stroke(); g.shadowBlur = 0;
  g.font = `900 ${size * 1.2}px "DejaVu Sans"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 16; g.strokeStyle = '#3a1800'; g.strokeText(letter, S / 2, S / 2 + size * 0.06); g.fillStyle = color; g.fillText(letter, S / 2, S / 2 + size * 0.06);
  if (sub) { g.font = `900 ${size * 0.38}px "DejaVu Sans"`; g.lineWidth = 10; g.strokeText(sub, S / 2, S + size * 0.2); g.fillStyle = '#ff4a2a'; g.fillText(sub, S / 2, S + size * 0.2); }
  return c;
}
// scroll ribbon title (Thai text)
export function ribbon(text, { size = 92, color = '#ffe27a' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `bold ${size}px ${THAI_FONT}`; const w = g.measureText(text).width; const W = Math.ceil(w + 260), H = Math.ceil(size * 2.2); c.width = W; c.height = H;
  const body = (x0, x1) => { g.beginPath(); g.moveTo(x0, H * 0.18); g.lineTo(x1, H * 0.18); g.lineTo(x1, H * 0.82); g.lineTo(x0, H * 0.82); g.closePath(); };
  g.fillStyle = '#7a1a14'; for (const s of [0, 1]) { g.beginPath(); const x = s ? W : 0, d = s ? -1 : 1; g.moveTo(x, H * 0.3); g.lineTo(x + d * 130, H * 0.3); g.lineTo(x + d * 130, H * 0.95); g.lineTo(x, H * 0.95); g.lineTo(x + d * 50, H * 0.62); g.closePath(); g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d8322a'); gr.addColorStop(1, '#8a1a14'); g.fillStyle = gr; body(90, W - 90); g.fill();
  g.lineWidth = 6; g.strokeStyle = '#ffcf5a'; g.stroke();
  g.font = `bold ${size}px ${THAI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#3a0a00'; g.strokeText(text, W / 2, H / 2 + size * 0.05);
  g.fillStyle = color; g.shadowColor = '#ffb000'; g.shadowBlur = 16; g.fillText(text, W / 2, H / 2 + size * 0.05);
  return c;
}

// screen flash (white/gold) as a HUD bar
export function flashBar(hud, color = 0xffffff) { return hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color, opacity: 0, z: 8 }); }

// ---------- extra poses ----------
export const XP = {
  cupShout: { shoulderL: [-1.3, -0.35, 0.15], elbowL: [-1.95, 0, 0], shoulderR: [-1.3, 0.35, -0.15], elbowR: [-1.95, 0, 0], head: [-0.12, 0, 0], torso: [-0.06, 0, 0] },
  shoutPower: { shoulderL: [0.6, 0, 0.3], shoulderR: [0.6, 0, -0.3], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], torso: [-0.2, 0, 0], head: [-0.18, 0, 0], hipL: [0.05, 0, 0.16], hipR: [0.05, 0, -0.16], hipsY: -0.12 },
  shoutForward: { shoulderL: [0.35, 0, 0.35], shoulderR: [0.35, 0, -0.35], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], torso: [0.18, 0, 0], head: [-0.25, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [0.25, 0, -0.12], hipsY: -0.15 },
  inhale: { torso: [-0.22, 0, 0], head: [-0.28, 0, 0], shoulderL: [0.35, 0, 0.4], shoulderR: [0.35, 0, -0.4], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [-0.2, 0, 0.14], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.14], kneeR: [0.35, 0, 0], hipsY: -0.25 },
  laughPoint: { shoulderR: [-1.45, 0, -0.1], elbowR: [-0.1, 0, 0], shoulderL: [-0.6, -0.5, 0.1], elbowL: [-1.5, 0, 0], torso: [0.1, 0, 0], head: [-0.15, 0, 0] },
  laughBelly: { shoulderL: [-0.7, -0.5, 0.1], elbowL: [-1.4, 0, 0], shoulderR: [-0.7, 0.5, -0.1], elbowR: [-1.4, 0, 0], torso: [0.2, 0, 0], head: [-0.2, 0, 0] },
  bow: { torso: [0.6, 0, 0], head: [0.25, 0, 0], shoulderL: [0.1, 0, 0.05], shoulderR: [0.1, 0, -0.05] },
  swordSwing0: { shoulderR: [-2.7, 0, -0.6], elbowR: [-0.4, 0, 0], torso: [-0.1, 0.4, 0], shoulderL: [-0.4, 0, 0.3] },
  swordSwing1: { shoulderR: [-0.5, 0, 0.5], elbowR: [-0.1, 0, 0], torso: [0.25, -0.5, 0], shoulderL: [0.2, 0, 0.4], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0] },
  staffUp: { shoulderR: [-2.9, 0, -0.1], elbowR: [-0.1, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.9, 0, 0.6], elbowL: [-0.4, 0, 0] },
  daggers: { shoulderL: [-1.2, 0.3, 0.3], elbowL: [-1.2, 0, 0], shoulderR: [-1.2, -0.3, -0.3], elbowR: [-1.2, 0, 0], torso: [0.25, 0, 0], head: [-0.1, 0, 0], hipL: [-0.4, 0, 0.15], kneeL: [0.5, 0, 0], hipR: [0.2, 0, -0.15], kneeR: [0.3, 0, 0], hipsY: -0.3 },
  slump: { head: [0.5, 0, 0], torso: [0.25, 0, 0], shoulderL: [0.15, 0, 0.02], shoulderR: [0.15, 0, -0.02], hipsY: -0.06 },
  stumble: { torso: [-0.25, 0, 0.12], head: [-0.2, 0, 0], shoulderL: [-0.4, 0, 1.2], shoulderR: [-0.4, 0, -1.2], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [-0.4, 0, 0.2], kneeL: [0.4, 0, 0], hipsY: -0.2 },
  deadpan: { shoulderL: [0.02, 0, 0.06], shoulderR: [0.02, 0, -0.06], head: [0.05, 0, 0] },
  pointCam: { shoulderR: [-1.55, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.15, 0], head: [0, 0, 0], shoulderL: [0.05, 0, 0.12] },
  shrug: { shoulderL: [-0.3, 0, 0.6], elbowL: [-1.4, 0, 0], shoulderR: [-0.3, 0, -0.6], elbowR: [-1.4, 0, 0], head: [0, 0, 0.12] },
};

// villager reactions: bouncing laugh, cheer, bow; returns pose to add on top of a base pose
export function laughBounce(t, ph = 0, amt = 1) {
  const b = Math.abs(Math.sin(t * 9 + ph)) * amt;
  return { torso: [0.08 * b, 0, 0], head: [-0.12 * b, 0, 0], hipsY: -0.06 * b, shoulderL: [0, 0, 0.1 * b], shoulderR: [0, 0, -0.1 * b] };
}

// ---------- 3D helpers ----------
import { createParticles, glowSprite } from '../../lib/forms.js';
export { createParticles, glowSprite };

// floating class icon above a head (emoji in a glowing round badge)
export function iconSprite(emoji, { size = 1.3, ring = '#ffd84a' } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = 'rgba(12,16,34,0.85)'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.lineWidth = 12; g.strokeStyle = ring; g.shadowColor = ring; g.shadowBlur = 20; g.stroke(); g.shadowBlur = 0;
  g.font = '130px "Noto Color Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.material.color.setScalar(1.2);
  s.scale.setScalar(size); return s;
}

// vertical light column (class awakening) at pos; set(k, t)
export function lightColumn(scene, { radius = 3.2, height = 26, color = 0x8ae0ff } = {}) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 48, 1, true); geo.translate(0, height / 2, 0);
  const uni = { uT: { value: 0 }, uK: { value: 0 }, uC: { value: new THREE.Color(color) } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vUv;
      void main(){ float y = vUv.y; float streak = 0.6 + 0.4 * sin(vUv.x * 60.0 + uT * 2.0) * sin(vUv.x * 23.0 - uT * 3.0);
        float a = uK * pow(1.0 - y, 1.6) * streak * 0.38; gl_FragColor = vec4(mix(uC, vec3(1.0), 0.35) * a, a); }` });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 6; scene.add(m);
  const P = createParticles(scene, 160); let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ph = Array.from({ length: 160 }, () => [r(), r(), r()]); const c = new THREE.Color(color);
  const light = new THREE.PointLight(color, 0, 20, 1.4); scene.add(light);
  function set(k, t, pos = [0, 0, 0]) {
    uni.uT.value = t; uni.uK.value = k; m.visible = k > 0.003; m.position.set(...pos);
    light.position.set(pos[0], pos[1] + 9, pos[2] + 3); light.intensity = 10 * k;
    ph.forEach(([a, b, d], i) => { const age = (t * (0.3 + b * 0.3) + a) % 1; const ang = d * 6.28 + t * 0.8; const rr = radius * (0.3 + 0.7 * b);
      P.set(i, pos[0] + Math.cos(ang) * rr, pos[1] + age * height * 0.6, pos[2] + Math.sin(ang) * rr, 0.18 * (1 - age) + 0.05, k * (1 - age), c); });
    P.commit();
  }
  set(0, 0); return { set };
}

// golden motes: mode 'aura' (rise around a centre) or 'converge' (spiral into the centre) or 'stream' (from src to dst)
export function motes(scene, count = 220, { color = 0xffd060, seed = 5 } = {}) {
  const P = createParticles(scene, count); let s = seed * 999 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ph = Array.from({ length: count }, () => [r(), r(), r(), r()]); const c = new THREE.Color(), cw = new THREE.Color(0xffffff);
  function update(t, { k = 1, mode = 'aura', center = [0, 3, 0], radius = 2.2, height = 6, src = [0, 1, 0], dst = [0, 4, 0], size = 0.22 } = {}) {
    ph.forEach(([a, b, d, e], i) => {
      if (k <= 0.002) { P.hide(i); return; }
      let x, y, z, al;
      if (mode === 'aura') { const age = (t * (0.5 + b * 0.5) + a) % 1; const ang = d * 6.28 + t * (1 + e); const rr = radius * (0.6 + 0.4 * e) * (1 - age * 0.3);
        x = center[0] + Math.cos(ang) * rr; y = center[1] - height * 0.45 + age * height; z = center[2] + Math.sin(ang) * rr; al = Math.sin(Math.PI * age); }
      else if (mode === 'converge') { const age = (t * (0.45 + b * 0.4) + a) % 1; const ang = d * 6.28 + age * 5; const rr = radius * (1 - age);
        x = center[0] + Math.cos(ang) * rr; y = center[1] + (e - 0.5) * height * (1 - age); z = center[2] + Math.sin(ang) * rr; al = age; }
      else { const age = (t * (0.7 + b * 0.5) + a) % 1; const u = age; const sw = Math.sin(u * Math.PI) * (2 + e * 2);
        x = src[0] + (dst[0] - src[0]) * u + Math.cos(d * 6.28 + t * 3) * sw * 0.4; y = src[1] + (dst[1] - src[1]) * u + sw; z = src[2] + (dst[2] - src[2]) * u + Math.sin(d * 6.28 + t * 3) * sw * 0.4; al = Math.sin(Math.PI * u); }
      c.set(color).lerp(cw, e * 0.4);
      P.set(i, x, y, z, size * (0.6 + b * 0.8), al * k, c);
    });
    P.commit();
  }
  update(0, { k: 0 }); return { update };
}

// walk a character between two ground points during [t0, t1]; returns walking amount (0..1)
export function walkAlong(ch, t, A, { from, to, t0, t1, speed = 1.1, y = 0, base = null, run = false }) {
  const k = clamp01((t - t0) / (t1 - t0)), moving = t > t0 && t < t1 ? 1 : 0;
  const x = lerp(from[0], to[0], k), z = lerp(from[1], to[1], k);
  ch.root.position.set(x, y, z); ch.root.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const pose = moving ? A.walk(t, { speed, run }) : A.addPose(base || A.POSES.relaxed, A.idle(t));
  ch.setPose(pose); return moving;
}

// ring of villagers around the plaza dais, facing the centre (skips the camera side if gapAt is given)
import { createCrowd as _crowd } from '../../lib/villager.js';
export function plazaCrowd(scene, { n = 14, radius = 8.5, seed = 31, gapAt = Math.PI / 2, gap = 0.9 } = {}) {
  const pos = []; let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.2; let d = Math.abs(((a - gapAt + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (d < gap) continue;
    const rr = radius + r() * 2.5; const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    pos.push([x, z, Math.atan2(-x, -z)]);
  }
  return _crowd(scene, pos, { seed });
}

// soft key light that follows a character's face (keeps Ohm readable in red/dark scenes)
export function faceLight(scene, { color = 0xffe0c8, intensity = 14, distance = 16 } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, 1.6); scene.add(l); return l;
}
// falling rocks: list of { t0, x, z, size }; update(t)
import { mergeVertices as _mv } from 'three/addons/utils/BufferGeometryUtils.js';
export function fallingRocks(scene, drops, { top = 19 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a524a, roughness: 0.95, flatShading: true });
  const rocks = drops.map((d, i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(d.size, 0), mat); m.castShadow = true; m.visible = false; scene.add(m); return { m, d, i }; });
  return function update(t) {
    for (const { m, d, i } of rocks) {
      const a = t - d.t0; if (a < 0) { m.visible = false; continue; }
      m.visible = true; const fallT = Math.sqrt(2 * (top - d.size) / 30);
      let y; if (a < fallT) y = top - 15 * a * a; else { const b = a - fallT; y = d.size + Math.max(0, 3 * b - 15 * b * b); }
      m.position.set(d.x, Math.max(d.size * 0.8, y), d.z); m.rotation.set(a * (2 + i % 3), a * 1.3, 0);
    }
  };
}
