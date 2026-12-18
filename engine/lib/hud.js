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
      replace(newCanvas) { tex.image = newCanvas; tex.needsUpdate = true; mesh.geometry.dispose(); mesh.geometry = new THREE.PlaneGeometry(newCanvas.width, newCanvas.height); },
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

// ---------- from the reference video breakdown (docs/research/2026-12-18_reference_video_breakdown.md) ----------

// Rarity badge: a pill that pops up next to a character's head. tier = 'legendary' | 'epic' | 'rare' | 'common' | 'default'
export const RARITY = {
  legendary: { text: 'LEGENDARY', bg: '#e8461e', border: '#ffd34a' },
  epic:      { text: 'EPIC',      bg: '#7a2ee0', border: '#e2c8ff' },
  rare:      { text: 'RARE',      bg: '#1f5fe0', border: '#bcd6ff' },
  common:    { text: 'COMMON',    bg: '#3a9a3a', border: '#d0f5c8' },
  default:   { text: 'DEFAULT',   bg: '#2e2e34', border: '#d8d8d8' },
};
export function rarityBadge(tier = 'rare', { size = 54, text } = {}) {
  const r = RARITY[tier] || RARITY.rare;
  return textCanvas(text || r.text, { size, color: '#ffffff', stroke: 'rgba(0,0,0,0.35)', strokeWidth: 6, bg: r.bg, border: r.border, borderWidth: 6, pad: 18, radius: 60 });
}

// Caption text with highlighted words: mark the key word with *stars*, e.g. 'สกิน*ตกลง*มา'.
// Normal words white, highlighted words yellow, thick dark outline + soft shadow (the reference look).
export function captionCanvas(markup, { size = 88, color = '#ffffff', hl = '#ffd21f', stroke = '#1a1206', strokeWidth = 14, pad = 24 } = {}) {
  const parts = markup.split('*').map((s, i) => ({ s, on: i % 2 === 1 })).filter((p) => p.s);
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = `bold italic ${size}px ${THAI_FONT}`;
  g.font = font;
  const widths = parts.map((p) => g.measureText(p.s).width);
  const total = widths.reduce((a, b) => a + b, 0);
  c.width = Math.ceil(total + pad * 2 + strokeWidth * 2); c.height = Math.ceil(size * 1.6 + pad * 2);
  g.font = font; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y = c.height / 2 + size * 0.06;
  let x = pad + strokeWidth;
  // outline pass first (with shadow) so outlines never cover neighbouring letters
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = size * 0.2; g.shadowOffsetY = size * 0.07;
  g.lineWidth = strokeWidth; g.strokeStyle = stroke;
  parts.forEach((p, i) => { g.strokeText(p.s, x, y); x += widths[i]; });
  g.shadowColor = 'transparent';
  x = pad + strokeWidth;
  parts.forEach((p, i) => { g.fillStyle = p.on ? hl : color; g.fillText(p.s, x, y); x += widths[i]; });
  return c;
}

// Centre-screen captions, one short phrase at a time (2–4 words, the same words as the narration).
// cues = [{ t, d, text }] where text may mark the key word with *stars*. Each phrase pops in quickly
// (small scale overshoot) and is replaced by the next. y is from the bottom in px (960 = middle of the frame).
// Keep the phrase away from Ohm's face: move it with update(t, { y }) when the face is in the middle.
export function createCaptions(hud, cues, { y = 900, size = 88, maxW = 980, z = 9 } = {}) {
  const items = cues.map((c) => {
    const canvas = captionCanvas(c.text, { size });
    const fit = Math.min(1, maxW / canvas.width);
    return { c, fit, item: hud.add(canvas, { x: 540, y, z, opacity: 0 }) };
  });
  return function update(t, { y: yNow = y, hide = false } = {}) {
    for (const { c, fit, item } of items) {
      const t0 = c.t, t1 = c.t + c.d;
      const on = !hide && t >= t0 && t < t1;
      const k = on ? Math.min(1, (t - t0) / 0.12) : 0;
      item.set({ x: 540, y: yNow, scale: fit * (0.85 + 0.15 * ease.back(k)), opacity: on ? Math.min(1, k * 2) : 0 });
    }
  };
}
