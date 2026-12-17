// City at night: realistic-looking (non-blocky) urban environment built from code.
// Wet asphalt lot with painted lines and puddles that reflect the lamps, corrugated warehouses,
// street lamps with visible light cones, chain-link fence, distant skyline, snow, steam.
// Characters stay blocky; this is the world around them (same rule as lib/nature.js).
import * as THREE from 'three';
import { rng } from './stage.js';
import { createNoise2D, fbm } from './nature.js';

const canvasTex = (w, h, draw, { srgb = true, repeat = [1, 1] } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
};

// ---------- reflections: a tiny "night city" environment map so wet surfaces reflect lights ----------
export function nightEnvironment(renderer, scene, { lights = [[0xffc27a, [6, 8, 6]], [0xff4a3a, [-10, 3, 2]], [0x4ac8ff, [10, 3, 2]], [0x8090ff, [0, 20, -10]]], sky = 0x0a0f1e } = {}) {
  const env = new THREE.Scene(); env.background = new THREE.Color(sky);
  for (const [col, pos] of lights) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(6) }));
    m.position.set(...pos); env.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.04);
  scene.environment = rt.texture;
  scene.environmentIntensity = 0.6;
  return rt.texture;
}

// ---------- ground: asphalt lot ----------
// Returns { mesh, puddleAt(x,z) }. Puddles are low-roughness dark patches (shiny, reflect lights).
export function asphalt(scene, { size = 70, res = 2048, seed = 7, lines = true, wet = 0.55, snow = 0 } = {}) {
  const noise = createNoise2D(seed), n2 = createNoise2D(seed + 5), r = rng(seed);
  const toPx = (v) => ((v / size) + 0.5) * res;
  const puddleAt = (x, z) => fbm(noise, x * 0.06 + 3, z * 0.06, 4) * 0.5 + 0.5 > 1 - wet * 0.45;
  const linesList = [];
  if (lines) {
    for (let i = -5; i <= 5; i++) linesList.push([i * 3.6, -16, i * 3.6, -9]);         // parking bays behind
    for (let i = -5; i <= 5; i++) linesList.push([i * 3.6, 12, i * 3.6, 19]);          // and in front
    linesList.push([-18, -16, 18, -16], [-18, 19, 18, 19]);
  }
  const color = canvasTex(res, res, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = (x / W - 0.5) * size, wz = (y / H - 0.5) * size;
      const grain = n2(wx * 9, wz * 9) * 0.5 + 0.5, patch = fbm(noise, wx * 0.08, wz * 0.08, 3) * 0.5 + 0.5;
      let v = 34 + grain * 16 + patch * 14;
      const fine = (n2(wx * 40, wz * 40) > 0.55) ? 10 : 0;   // aggregate specks
      v += fine;
      const i = (y * W + x) * 4; d[i] = v * 0.98; d[i + 1] = v; d[i + 2] = v * 1.05; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // patched asphalt rectangles
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${18 + r() * 10},${18 + r() * 10},${22 + r() * 10},0.55)`; g.fillRect(r() * W, r() * H, 60 + r() * 260, 40 + r() * 200); }
    // painted lines, worn
    g.lineCap = 'butt';
    for (const [x0, z0, x1, z1] of linesList) {
      g.strokeStyle = 'rgba(225,220,200,0.75)'; g.lineWidth = res / size * 0.14;
      g.setLineDash([res / size * 0.9, res / size * 0.08]);
      g.beginPath(); g.moveTo(toPx(x0), toPx(z0)); g.lineTo(toPx(x1), toPx(z1)); g.stroke();
    }
    g.setLineDash([]);
    // cracks
    g.strokeStyle = 'rgba(8,8,10,0.85)';
    for (let k = 0; k < 40; k++) {
      let x = r() * W, y = r() * H, a = r() * 6.28; g.lineWidth = 1 + r() * 2.2; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 18; s++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    // puddles darken the surface
    const img2 = g.getImageData(0, 0, W, H), e = img2.data;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const wx = (x / W - 0.5) * size, wz = (y / H - 0.5) * size;
      const p = fbm(noise, wx * 0.06 + 3, wz * 0.06, 4) * 0.5 + 0.5, th = 1 - wet * 0.45;
      const k = Math.min(1, Math.max(0, (p - th) / 0.04));
      const i = (y * W + x) * 4;
      if (k > 0) { e[i] *= 1 - 0.55 * k; e[i + 1] *= 1 - 0.55 * k; e[i + 2] *= 1 - 0.5 * k; }
      if (snow > 0) {
        const sn = fbm(n2, wx * 0.25, wz * 0.25, 4) * 0.5 + 0.5;
        const ks = Math.min(1, Math.max(0, (sn - (1 - snow)) / 0.15)) * (1 - k);
        e[i] += (235 - e[i]) * ks; e[i + 1] += (238 - e[i + 1]) * ks; e[i + 2] += (245 - e[i + 2]) * ks;
      }
    }
    g.putImageData(img2, 0, 0);
  });
  const rough = canvasTex(res / 2, res / 2, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = (x / W - 0.5) * size, wz = (y / H - 0.5) * size;
      const p = fbm(noise, wx * 0.06 + 3, wz * 0.06, 4) * 0.5 + 0.5, th = 1 - wet * 0.45;
      const k = Math.min(1, Math.max(0, (p - th) / 0.04));
      const base = 0.62 + (n2(wx * 5, wz * 5) * 0.5 + 0.5) * 0.3 - wet * 0.2;
      const v = (base * (1 - k) + 0.04 * k) * 255;
      const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
  const bump = canvasTex(1024, 1024, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() - 0.5) * 120; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  }, { srgb: false, repeat: [24, 24] });
  const mat = new THREE.MeshStandardMaterial({ map: color, roughnessMap: rough, roughness: 1, metalness: 0.05, bumpMap: bump, bumpScale: 0.6 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true; scene.add(mesh);
  // outer ground so the horizon is never empty
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.9 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; scene.add(outer);
  return { mesh, material: mat, puddleAt };
}

// ---------- corrugated metal warehouse ----------
const wallTexCache = {};
function corrugated(color, seed) {
  const k = color + '-' + seed; if (wallTexCache[k]) return wallTexCache[k];
  const r = rng(seed), base = new THREE.Color(color);
  const map = canvasTex(512, 512, (g, W, H) => {
    for (let x = 0; x < W; x++) {
      const rib = 0.78 + 0.22 * Math.cos((x / W) * Math.PI * 2 * 24);
      g.fillStyle = `#${base.clone().multiplyScalar(rib).getHexString()}`; g.fillRect(x, 0, 1, H);
    }
    // rust / dirt streaks running down
    for (let i = 0; i < 70; i++) {
      const x = r() * W, w = 2 + r() * 10, h = 40 + r() * 300;
      const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, `rgba(${90 + r() * 40},${50 + r() * 20},30,${0.15 + r() * 0.25})`); grd.addColorStop(1, 'rgba(60,40,30,0)');
      g.fillStyle = grd; g.fillRect(x, r() * H * 0.3, w, h);
    }
    const grd = g.createLinearGradient(0, H, 0, H * 0.7); grd.addColorStop(0, 'rgba(10,10,10,0.55)'); grd.addColorStop(1, 'rgba(10,10,10,0)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
  });
  const bump = canvasTex(256, 8, (g, W, H) => {
    for (let x = 0; x < W; x++) { const v = 128 + 120 * Math.cos((x / W) * Math.PI * 2 * 12); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, H); }
  }, { srgb: false });
  return (wallTexCache[k] = { map, bump });
}

export function warehouse(scene, { x = 0, z = -30, w = 24, h = 10, d = 14, rotY = 0, color = 0x5d6670, seed = 3, door = true, sign = null, windows = 0.4, wallLight = 0xffb35a } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const { map, bump } = corrugated(color, seed);
  const mk = (rx) => { const m = map.clone(); m.repeat.set(rx, 1); m.needsUpdate = true; const b = bump.clone(); b.repeat.set(rx * 2, 1); b.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: m, bumpMap: b, bumpScale: 1.5, roughness: 0.55, metalness: 0.55 }); };
  const front = mk(w / 6), side = mk(d / 6), roofM = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roofM, roofM, front, front]);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  // pitched roof edge + gutter
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.6, w + 0.6, 3, 1), roofM);
  roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, 0.35); roof.position.set(0, h + 0.9, 0); g.add(roof);
  const gutter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.7, roughness: 0.4 }));
  gutter.position.set(0, h, d / 2 + 0.15); g.add(gutter);
  // roll-up door
  if (door) {
    const dm = canvasTex(256, 256, (c, W, H) => { for (let y = 0; y < H; y += 8) { c.fillStyle = y % 16 ? '#4a4f55' : '#3c4046'; c.fillRect(0, y, W, 8); } c.fillStyle = 'rgba(255,200,40,0.8)'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, H - 14, 16, 14); });
    const dr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.3, h * 0.55), new THREE.MeshStandardMaterial({ map: dm, metalness: 0.6, roughness: 0.45 }));
    dr.position.set(-w * 0.18, h * 0.275, d / 2 + 0.03); g.add(dr);
  }
  // windows strip: a few lit, warm
  const r = rng(seed * 11);
  const winOn = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc98a, emissiveIntensity: 2.2 });
  const winOff = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.15, metalness: 0.8 });
  for (let i = 0; i < Math.floor(w / 3); i++) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), r() < windows ? winOn : winOff);
    wm.position.set(-w / 2 + 2 + i * 3, h * 0.78, d / 2 + 0.03); g.add(wm);
  }
  // wall light with a warm pool
  if (wallLight) {
    const lx = w * 0.18;
    const fix = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.5), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: wallLight, emissiveIntensity: 4 }));
    fix.position.set(lx, h * 0.62, d / 2 + 0.3); g.add(fix);
    const sl = new THREE.SpotLight(wallLight, 60, 22, 0.9, 0.6, 1.4); sl.position.set(lx, h * 0.62, d / 2 + 0.5);
    sl.target.position.set(lx, 0, d / 2 + 6); g.add(sl, sl.target);
  }
  if (sign) {
    const sm = canvasTex(512, 128, (c, W, H) => { c.fillStyle = '#0a0a0a'; c.fillRect(0, 0, W, H); c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(sign.text, W / 2, H / 2 + 4); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ map: sm, emissive: sign.color || 0xff3355, emissiveMap: sm, emissiveIntensity: 2.5 }));
    s.position.set(w * 0.18, h * 0.9, d / 2 + 0.05); g.add(s);
  }
  scene.add(g); return g;
}

// ---------- street lamp with a visible light cone ----------
const coneMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: { color: { value: new THREE.Color(0xffc27a) }, opacity: { value: 0.12 } },
  vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 color; uniform float opacity; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.6); float a = opacity * f * pow(vY, 1.6); gl_FragColor = vec4(color, a); }',
});
export function streetLamp(scene, { x = 0, z = 0, h = 8, color = 0xffc27a, intensity = 140, rotY = 0, cone = true, shadow = false, arm = 1.6 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.8, roughness: 0.45 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h, 10), metal); pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 10), metal); base.position.y = 0.3; g.add(base);
  const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, arm, 8), metal); armM.rotation.z = Math.PI / 2; armM.position.set(arm / 2, h - 0.1, 0); g.add(armM);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.28, 14), metal); head.position.set(arm, h - 0.25, 0); g.add(head);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(4) }));
  bulb.rotation.x = Math.PI / 2; bulb.position.set(arm, h - 0.4, 0); g.add(bulb);
  const sl = new THREE.SpotLight(color, intensity, h * 2.6, 0.75, 0.55, 1.5);
  sl.position.set(arm, h - 0.45, 0); sl.target.position.set(arm, 0, 0); g.add(sl, sl.target);
  if (shadow) { sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); sl.shadow.bias = -0.0005; }
  if (cone) {
    const m = coneMat.clone(); m.uniforms.color.value.set(color);
    const cg = new THREE.CylinderGeometry(0.3, h * 0.62, h - 0.4, 24, 1, true); cg.translate(0, -(h - 0.4) / 2, 0);
    const c = new THREE.Mesh(cg, m); c.position.set(arm, h - 0.4, 0); g.add(c);
  }
  scene.add(g); return { group: g, light: sl };
}

// ---------- chain-link fence ----------
export function fence(scene, { from = [-20, -20], to = [20, -20], h = 3.2, seed = 2 } = {}) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const mesh = canvasTex(128, 128, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(170,175,185,1)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.stroke();
  }, { repeat: [len / 0.45, h / 0.45] });
  const g = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, h), new THREE.MeshStandardMaterial({ map: mesh, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.4 }));
  panel.position.y = h / 2; g.add(panel);
  const metal = new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.8, roughness: 0.4 });
  for (let i = 0; i <= Math.ceil(len / 3); i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h + 0.2, 8), metal); p.position.set(-len / 2 + Math.min(len, i * 3), h / 2, 0.02); p.castShadow = true; g.add(p);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 8), metal); top.rotation.z = Math.PI / 2; top.position.y = h; g.add(top);
  g.position.set((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2); g.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  scene.add(g); return g;
}

// ---------- distant skyline (silhouettes with lit windows) ----------
export function skyline(scene, { radius = 140, count = 60, seed = 4, arc = [Math.PI * 0.55, Math.PI * 1.45], height = [14, 60], tint = 0x10131c, fog = false } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const winTex = canvasTex(64, 128, (c, W, H) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) if (r() < 0.18) { c.fillStyle = r() < 0.75 ? '#e8b878' : '#b8cce8'; c.fillRect(x, y, 4, 3); }
  });
  for (let i = 0; i < count; i++) {
    const a = arc[0] + (arc[1] - arc[0]) * (i / count) + (r() - 0.5) * 0.05;
    const w = 8 + r() * 14, hh = height[0] + r() ** 1.6 * (height[1] - height[0]), rr = radius + r() * 40;
    const wt = winTex.clone(); wt.repeat.set(w / 3.5, hh / 7); wt.offset.set(r(), r()); wt.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, w), new THREE.MeshStandardMaterial({ color: tint, roughness: 0.9, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.55, fog }));
    m.position.set(Math.sin(a) * rr, hh / 2, Math.cos(a) * rr); m.lookAt(0, hh / 2, 0); g.add(m);
    if (r() < 0.12) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2222 })); b.position.set(m.position.x, hh + 1, m.position.z); g.add(b); }
  }
  scene.add(g); return g;
}

// ---------- props ----------
export function barrier(scene, { x = 0, z = 0, rotY = 0, color = 0x9a978f } = {}) {   // concrete jersey barrier
  const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.3, 0.25); s.lineTo(0.12, 0.5); s.lineTo(0.12, 0.85); s.lineTo(-0.12, 0.85); s.lineTo(-0.12, 0.5); s.lineTo(-0.3, 0.25); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); geo.translate(0, 0, -1.5); geo.scale(1.6, 1.6, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  m.position.set(x, 0, z); m.rotation.y = rotY; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
export function drum(scene, { x = 0, z = 0, color = 0x2f4a6a, tilt = 0, seed = 1 } = {}) {   // oil drum
  const r = rng(seed);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 20), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0, 0, (r() - 0.5) * 0.06), metalness: 0.6, roughness: 0.5 }));
  m.position.set(x, 0.9, z); m.rotation.z = tilt; m.castShadow = m.receiveShadow = true; scene.add(m);
  for (const y of [-0.5, 0.5]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.04, 6, 24), m.material); ring.rotation.x = Math.PI / 2; ring.position.y = y; m.add(ring); }
  return m;
}

// ---------- snow (soft round flakes, seekable by time) ----------
export function snowfall(scene, { count = 3000, area = [40, 18, 40], center = [0, 0, 0], size = 0.12, seed = 8, color = 0xffffff, opacity = 0.9 } = {}) {
  const r = rng(seed), pos = new Float32Array(count * 3), base = [];
  for (let i = 0; i < count; i++) base.push([(r() - 0.5) * area[0], r() * area[1], (r() - 0.5) * area[2], r() * 6.28, 0.6 + r() * 0.8]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = canvasTex(64, 64, (g, W) => { const grd = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.7)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, W); });
  const mat = new THREE.PointsMaterial({ color, size, map: dot, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.position.set(...center); pts.frustumCulled = false; scene.add(pts);
  return {
    points: pts, material: mat,
    update(t, { fall = 1.1, wind = 0.5, rate = 1 } = {}) {
      const tt = t * rate;
      for (let i = 0; i < count; i++) {
        const [x, y, z, ph, sp] = base[i];
        pos[i * 3] = x + Math.sin(tt * 0.8 * sp + ph) * 0.4 + tt * wind;
        pos[i * 3] = ((pos[i * 3] + area[0] / 2) % area[0] + area[0]) % area[0] - area[0] / 2;
        pos[i * 3 + 1] = ((y - tt * fall * sp) % area[1] + area[1]) % area[1];
        pos[i * 3 + 2] = z + Math.cos(tt * 0.6 * sp + ph) * 0.3;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- low ground mist (soft camera-facing sprites drifting slowly) ----------
export function groundMist(scene, { count = 18, area = [40, 30], center = [0, 0, 0], color = 0x8a95b0, opacity = 0.07, size = [8, 16], seed = 3 } = {}) {
  const r = rng(seed);
  const tex = canvasTex(128, 128, (g, W) => { const grd = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, W); });
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, fog: false }));
    const sz = size[0] + r() * (size[1] - size[0]); s.scale.set(sz, sz * 0.35, 1);
    const b = [center[0] + (r() - 0.5) * area[0], 0.6 + r() * 1.2, center[2] + (r() - 0.5) * area[1], r() * 6.28];
    s.position.set(b[0], b[1], b[2]); scene.add(s); list.push([s, b]);
  }
  return { update(t) { for (const [s, b] of list) s.position.x = b[0] + Math.sin(t * 0.08 + b[3]) * 2.5; } };
}

// coloured light pool on the ground (cheap fake bounce / neon spill)
export function lightPool(scene, { x = 0, z = 0, radius = 3, color = 0xff3322, opacity = 0.35 } = {}) {
  const tex = canvasTex(128, 128, (g, W) => { const grd = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, W); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); scene.add(m); return m;
}
