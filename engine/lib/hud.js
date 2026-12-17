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

// Split narration text into subtitle chunks of at most `maxWords` words (channel rule: 3).
// Thai has no spaces, so words come from Intl.Segmenter('th'). Put "|" in the text to choose the breaks yourself
// (each part must still be 3 words or fewer). Punctuation and spaces stay attached to the word before them.
export function splitSubWords(text, maxWords = 3) {
  if (text.includes('|')) return text.split('|').map((s) => s.trim()).filter(Boolean);
  let words;
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    words = [];
    for (const s of new Intl.Segmenter('th', { granularity: 'word' }).segment(text)) {
      if (s.isWordLike || !words.length) words.push(s.segment); else words[words.length - 1] += s.segment;
    }
  } else words = text.split(/(?<=\s)/);
  const chunks = [];
  for (let i = 0; i < words.length; i += maxWords) chunks.push(words.slice(i, i + maxWords).join('').trim());
  return chunks.filter(Boolean);
}

// Subtitles: small pills kept low on the screen (y from the bottom, in px), NEVER more than 3 words at a time.
// cues = [{ t, d, text, noSub? }]; returns update(t). Lines that already appear as big titles use noSub.
// Each cue is split into chunks of <= maxWords words and its duration is shared by character count.
export function createSubs(hud, cues, { y = 210, size = 50, maxW = 960, z = 9, maxWords = 3 } = {}) {
  const parts = [];
  for (const c of cues.filter((c) => !c.noSub)) {
    const chunks = splitSubWords(c.text, maxWords);
    const total = chunks.reduce((n, s) => n + s.length, 0) || 1;
    let t = c.t;
    for (const text of chunks) {
      const d = c.d * (text.length / total);
      parts.push({ t, d, text });
      t += d;
    }
  }
  const items = parts.map((c, i) => {
    const canvas = textCanvas(c.text, { size, color: '#ffffff', stroke: '#000000', strokeWidth: 8, bg: 'rgba(8,6,16,0.55)', pad: 16, radius: 22 });
    const fit = Math.min(1, maxW / canvas.width);
    const next = parts[i + 1];
    const end = next && next.t - 0.05 < c.t + c.d + 0.25 ? next.t - 0.05 : c.t + c.d + 0.25;   // never overlap the next chunk
    return { c: { ...c, end }, fit, item: hud.add(canvas, { x: 540, y, z, opacity: 0 }) };
  });
  return function update(t, { y: yNow = y, hide = false } = {}) {
    for (const { c, fit, item } of items) {
      const t0 = c.t - 0.05, t1 = c.end;
      const on = !hide && t >= t0 && t < t1;
      const fade = on ? Math.min(1, (t - t0) / 0.08, (t1 - t) / 0.12) : 0;
      item.set({ x: 540, y: yNow, scale: fit * (0.94 + 0.06 * Math.min(1, (t - t0) / 0.12)), opacity: fade });
    }
  };
}
