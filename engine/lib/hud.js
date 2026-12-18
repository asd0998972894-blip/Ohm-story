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

// Karaoke subtitles (format 1 OHM STORY): short lines of ~5 words, low on the screen.
// Each word pops in as Ohm says it, the word being spoken is coloured (highlight), spoken words turn white.
// cues = [{ t, d, text, noSub?, words? }]. Thai words are split with Intl.Segmenter; each word's timing is
// estimated from its length inside the cue (a "..." counts as a short pause). For exact timing a cue may carry
// words: [{ w, t, d }] (t = seconds from the start of the shot), which is used as is.
export function createKaraokeSubs(hud, cues, { y = 210, size = 54, maxWords = 5, maxW = 980, z = 9,
  color = '#ffffff', highlight = '#ffd23a', stroke = '#000000', pill = 'rgba(8,6,16,0.55)', pauseWeight = 4 } = {}) {
  const seg = new Intl.Segmenter('th', { granularity: 'word' });
  const font = `bold ${size}px ${THAI_FONT}`;
  const mctx = document.createElement('canvas').getContext('2d'); mctx.font = font;
  const wordCanvas = (w, col) => textCanvas(w, { size, color: col, stroke, strokeWidth: 8, pad: 4, shadow: true });
  const lines = [];
  for (const c of cues) {
    if (c.noSub) continue;
    let words;
    if (c.words) words = c.words.map((x) => ({ w: x.w, t: x.t, d: x.d, space: x.space ?? true }));
    else {
      // tokens: word-like segments, with punctuation / "..." glued to the word before; spaces dropped
      const toks = [];
      for (const s of seg.segment(c.text)) {
        if (/^\s+$/.test(s.segment)) { if (toks.length) toks[toks.length - 1].space = true; continue; }
        if (!s.isWordLike && toks.length && !toks[toks.length - 1].space) { toks[toks.length - 1].w += s.segment; continue; }
        toks.push({ w: s.segment, space: false });
      }
      const weight = (w) => [...w.replace(/[.…,!?"'()\-–]/g, '')].length + (/\.\.\.|…/.test(w) ? pauseWeight : 0) + 0.5;
      const total = toks.reduce((a, k) => a + weight(k.w), 0) || 1;
      let acc = 0;
      words = toks.map((k) => { const d = c.d * weight(k.w) / total; const o = { w: k.w, t: c.t + c.d * acc / total, d, space: k.space }; acc += weight(k.w); return o; });
    }
    // lines of up to maxWords words, broken where the text has a space when possible (Thai phrase breaks)
    let line = [];
    for (let i = 0; i < words.length; i++) {
      line.push(words[i]);
      const left = words.length - 1 - i;
      let j = i + 1; while (j < words.length - 1 && !words[j].space) j++;          // last word of the next phrase
      const nextPhrase = words[i].space ? j - i : 0;
      if (line.length >= maxWords || (words[i].space && line.length >= 2 && line.length + Math.min(nextPhrase, left) > maxWords)) { lines.push(line); line = []; }
    }
    if (line.length) lines.push(line);
  }
  const spaceGap = size * 0.32;   // Thai: no gap between words, a gap only where the text has a space
  const items = lines.map((ws, li) => {
    const widths = ws.map((x) => mctx.measureText(x.w).width);
    const gaps = ws.map((x, k) => (k < ws.length - 1 && x.space ? spaceGap : 0));
    const lineW = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    const fit = Math.min(1, maxW / (lineW + size));
    const pc = document.createElement('canvas'); pc.width = Math.ceil(lineW + size * 1.1); pc.height = Math.ceil(size * 1.7);
    const pg = pc.getContext('2d'); pg.fillStyle = pill; roundRect(pg, 0, 0, pc.width, pc.height, size * 0.42); pg.fill();
    const bg = hud.add(pc, { x: 540, y, z, opacity: 0 });
    let x = -lineW / 2;
    const wi = ws.map((wd, k) => {
      const cx = x + widths[k] / 2; x += widths[k] + gaps[k];
      return { wd, cx, white: hud.add(wordCanvas(wd.w, color), { x: 540, y, z: z + 0.1, opacity: 0 }),
        hi: hud.add(wordCanvas(wd.w, highlight), { x: 540, y, z: z + 0.2, opacity: 0 }) };
    });
    const t0 = ws[0].t - 0.05;
    const last = ws[ws.length - 1];
    let t1 = last.t + last.d + 0.3;
    const next = lines[li + 1];
    if (next && next[0].t - 0.05 < t1) t1 = next[0].t - 0.05;
    return { bg, wi, t0, t1, fit };
  });
  return function update(t, { y: yNow = y, hide = false } = {}) {
    for (const L of items) {
      const on = !hide && t >= L.t0 && t < L.t1;
      const fade = on ? Math.min(1, (t - L.t0) / 0.08, (L.t1 - t) / 0.1) : 0;
      L.bg.set({ x: 540, y: yNow, scale: L.fit, opacity: fade });
      for (const { wd, cx, white, hi } of L.wi) {
        const p = on ? popScale(t, wd.t - 0.04, { dur: 0.22 }) : 0;   // word pops in when it is said
        const speaking = t >= wd.t - 0.04 && t < wd.t + wd.d;
        const s = L.fit * p, px = 540 + cx * L.fit;
        white.set({ x: px, y: yNow, scale: s, opacity: speaking ? 0 : fade });
        hi.set({ x: px, y: yNow, scale: s * (speaking ? 1.08 : 1), opacity: speaking ? fade : 0 });
      }
    }
  };
}
