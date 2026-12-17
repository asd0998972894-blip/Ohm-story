// HUD: flat 2D overlay (titles, result labels, name tags) drawn on top of the 3D views.
// Coordinates are in output pixels: (0,0) = bottom-left, (W,H) = top-right.
// Text uses the Thai font Loma + Noto Color Emoji, drawn on canvases (works headless).
import * as THREE from 'three';
import { ease, clamp01 } from './actions.js';

export const THAI_FONT = '"Loma", "Noto Color Emoji", sans-serif';

// Make a texture with text: { text, size, color, stroke, strokeWidth, bg, bgColor, pad, radius, emoji }
export function textCanvas(text, { size = 96, color = '#ffffff', stroke = '#000000', strokeWidth = 10, weight = 'bold',
  bg = null, pad = 28, radius = 26, border = null, borderWidth = 6, shadow = true } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = `${weight} ${size}px ${THAI_FONT}`;
  g.font = font;
  const m = g.measureText(text);
  const w = Math.ceil(m.width + pad * 2 + strokeWidth * 2), h = Math.ceil(size * 1.5 + pad * 2);
  c.width = w; c.height = h;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (bg) {
    g.fillStyle = bg;
    roundRect(g, borderWidth, borderWidth, w - borderWidth * 2, h - borderWidth * 2, radius); g.fill();
    if (border) { g.lineWidth = borderWidth; g.strokeStyle = border; g.stroke(); }
  }
  const y = h / 2 + size * 0.06;
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = size * 0.18; g.shadowOffsetY = size * 0.06; }
  if (stroke && strokeWidth > 0) { g.lineWidth = strokeWidth; g.strokeStyle = stroke; g.strokeText(text, w / 2, y); }
  g.shadowColor = 'transparent';
  g.fillStyle = color; g.fillText(text, w / 2, y);
  return c;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// The HUD scene + orthographic camera. add(canvas) returns an item you can move / scale / fade each frame.
export function createHud(width = 1080, height = 1920) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, width, height, 0, -10, 10);
  // the post chain applies ACES tone mapping to everything, so HUD colours are lifted a little to stay bright
  const LIFT = 1.25;
  function add(canvas, { x = width / 2, y = height / 2, scale = 1, opacity = 1, z = 0 } = {}) {
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity });
    mat.color.setScalar(LIFT);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width, canvas.height), mat);
    mesh.position.set(x, y, z); mesh.scale.setScalar(scale); mesh.renderOrder = 10 + z;
    scene.add(mesh);
    const item = {
      mesh, canvas,
      set({ x: nx = mesh.position.x, y: ny = mesh.position.y, scale: s = mesh.scale.x, opacity: o = mat.opacity, rot = mesh.rotation.z } = {}) {
        mesh.position.x = nx; mesh.position.y = ny; mesh.scale.setScalar(Math.max(1e-4, s)); mat.opacity = o; mesh.rotation.z = rot;
        mesh.visible = o > 0.003 && s > 0.003; return item;
      },
      replace(newCanvas) { tex.dispose(); tex.image = newCanvas; tex.needsUpdate = true; /* dispose: the size may change */ mesh.geometry.dispose(); mesh.geometry = new THREE.PlaneGeometry(newCanvas.width, newCanvas.height); },
    };
    return item;
  }
  // a plain coloured bar (divider, panels)
  function bar({ x, y, w, h, color = 0xffffff, opacity = 1, z = 0 }) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.position.set(x, y, z); mesh.renderOrder = 10 + z; scene.add(mesh);
    return { mesh, set({ x: nx = mesh.position.x, y: ny = mesh.position.y, sx = mesh.scale.x, sy = mesh.scale.y, opacity: o = mat.opacity } = {}) { mesh.position.set(nx, ny, mesh.position.z); mesh.scale.set(Math.max(1e-4, sx), Math.max(1e-4, sy), 1); mat.opacity = o; mesh.visible = o > 0.003; } };
  }
  return { scene, camera, add, bar, width, height };
}

// "pop" animation: 0 before t0, overshoots to ~1.15 then settles at 1; fades out at tOut if given
export function popScale(t, t0, { dur = 0.35, tOut = null, outDur = 0.25 } = {}) {
  if (t < t0) return 0;
  let s = ease.back(clamp01((t - t0) / dur));
  if (tOut !== null && t > tOut) s *= 1 - ease.in(clamp01((t - tOut) / outDur));
  return Math.max(0, s);
}

// Subtitles: one small pill per narration cue, kept low on the screen (y from the bottom, in px).
// cues = [{ t, d, text, noSub? }]; returns update(t). Lines that already appear as big titles use noSub.
// Size is kept modest so faces and action stay clear; text is not split or animated word by word.
export function createSubs(hud, cues, { y = 210, size = 50, maxW = 960, z = 9 } = {}) {
  const items = cues.filter((c) => !c.noSub).map((c) => {
    const canvas = textCanvas(c.text, { size, color: '#ffffff', stroke: '#000000', strokeWidth: 8, bg: 'rgba(8,6,16,0.55)', pad: 16, radius: 22 });
    const fit = Math.min(1, maxW / canvas.width);
    return { c, fit, item: hud.add(canvas, { x: 540, y, z, opacity: 0 }) };
  });
  return function update(t, { y: yNow = y, hide = false } = {}) {
    for (const { c, fit, item } of items) {
      const t0 = c.t - 0.05, t1 = c.t + c.d + 0.25;
      const on = !hide && t >= t0 && t < t1;
      const fade = on ? Math.min(1, (t - t0) / 0.08, (t1 - t) / 0.12) : 0;
      item.set({ x: 540, y: yNow, scale: fit * (0.94 + 0.06 * Math.min(1, (t - t0) / 0.12)), opacity: fade });
    }
  };
}

// HP bar for fights: name + bar + number. (x, y) = centre of the bar, in px from the bottom-left.
// set(hp, t) each frame; the bar drops at once and a pale "damage" strip follows it down a moment later.
// Pass hpLag (the hp a short time ago) for that strip, or leave it out to skip it.
export function createHpBar(hud, { x, y, w = 440, h = 40, name = '', color = 0x22d3ff, max = 100, align = 'left', z = 6 } = {}) {
  const frame = hud.bar({ x, y, w: w + 12, h: h + 12, color: 0x0b0d16, opacity: 0.85, z });
  const back = hud.bar({ x, y, w, h, color: 0x2a2f3e, opacity: 1, z: z + 0.1 });
  const lag = hud.bar({ x, y, w, h, color: 0xfff1c8, opacity: 0.95, z: z + 0.2 });
  const fill = hud.bar({ x, y, w, h, color, opacity: 1, z: z + 0.3 });
  const shine = hud.bar({ x, y: y + h * 0.28, w, h: h * 0.22, color: 0xffffff, opacity: 0.25, z: z + 0.4 });
  const nameItem = name ? hud.add(textCanvas(name, { size: 46, color: '#ffffff', strokeWidth: 8, pad: 6 }), { x, y: y + h / 2 + 40, z: z + 0.5 }) : null;
  let lastNum = null, numItem = null;
  const left = x - w / 2, right = x + w / 2;
  const place = (b, k) => { const kk = Math.max(1e-4, Math.min(1, k)); const cx = align === 'left' ? left + (w * kk) / 2 : right - (w * kk) / 2; b.set({ x: cx, sx: kk }); };
  const col = new THREE.Color(), cLow = new THREE.Color(0xff3030);
  function set(hp, t = 0, { hpLag = hp, opacity = 1, flash = 0 } = {}) {
    const k = Math.max(0, hp) / max, kl = Math.max(0, hpLag) / max;
    place(fill, k); place(lag, Math.max(k, kl)); place(shine, k);
    col.set(color); if (k < 0.3) col.lerp(cLow, (0.3 - k) / 0.3 * (0.6 + 0.4 * Math.sin(t * 12)));
    if (flash > 0) col.lerp(new THREE.Color(0xffffff), flash);
    fill.mesh.material.color.copy(col);
    for (const b of [frame, back, lag, fill, shine]) b.mesh.material.opacity = (b === shine ? 0.25 : b === frame ? 0.85 : 1) * opacity, b.mesh.visible = opacity > 0.003;
    const n = Math.max(0, Math.round(hp));
    if (n !== lastNum) {
      lastNum = n; const cv = textCanvas(`${n}`, { size: 40, color: '#ffffff', strokeWidth: 7, pad: 4 });
      if (numItem) numItem.replace(cv); else numItem = hud.add(cv, { x, y, z: z + 0.6 });
      numItem.set({ x: align === 'left' ? right - cv.width / 2 - 6 : left + cv.width / 2 + 6, y: y + 2 });
    }
    numItem.set({ opacity });
    if (nameItem) nameItem.set({ x: align === 'left' ? left + nameItem.canvas.width / 2 - 4 : right - nameItem.canvas.width / 2 + 4, opacity });
  }
  return { set, items: { frame, back, lag, fill, shine, nameItem } };
}
