// HUD: a full-screen 2D canvas layer glued to the camera, for kinetic typography and infographics.
//   const hud = createHud(THREE, scene, camera);  ...  in update(): hud.draw(camera, (g) => { H.text(g, ...); });
export const FONT = (px) => `bold ${px}px Loma, sans-serif`;
export const COL = { white: '#f3f0ff', purple: '#a78bfa', violet: '#8b5cf6', hot: '#e879f9', red: '#ff4d6d', gold: '#ffd36b', grey: '#8d8a99', dark: 'rgba(14,10,28,0.85)' };

export function createHud(THREE, scene, camera, { w = 1080, h = 1920 } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  plane.renderOrder = 999; plane.position.z = -1; camera.add(plane);
  if (!camera.parent) scene.add(camera);
  return {
    canvas,
    draw(cam, fn) {
      const fh = 2 * Math.tan((cam.fov * Math.PI) / 360);
      plane.scale.set(fh * cam.aspect, fh, 1);
      const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); fn(g); tex.needsUpdate = true;
    },
  };
}

// scale-in with overshoot → [scale, alpha]
export function pop(t, t0, dur = 0.35) {
  const k = Math.max(0, Math.min(1, (t - t0) / dur));
  const s = k <= 0 ? 0 : 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
  return [s, Math.min(1, k * 3)];
}
export const fadeOut = (t, t0, dur = 0.25) => 1 - Math.max(0, Math.min(1, (t - t0) / dur));
export const fadeIn = (t, t0, dur = 0.25) => Math.max(0, Math.min(1, (t - t0) / dur));
export const win = (t, t0, t1, fin = 0.25, fout = 0.25) => fadeIn(t, t0, fin) * fadeOut(t, t1 - fout, fout);

export function text(g, s, x, y, px, color, { scale = 1, alpha = 1, rot = 0, shadow = true, glow = null, align = 'center' } = {}) {
  if (alpha <= 0 || scale <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, alpha); g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.font = FONT(px); g.textAlign = align; g.textBaseline = 'middle';
  if (glow) { g.shadowColor = glow; g.shadowBlur = 40; g.fillStyle = color; g.fillText(s, 0, 0); }
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 24; g.shadowOffsetY = 6; }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}

export function pill(g, s, x, y, px, { fill = COL.violet, color = COL.white, stroke = null, scale = 1, alpha = 1, rot = 0 } = {}) {
  if (alpha <= 0 || scale <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, alpha); g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.font = FONT(px); const w = g.measureText(s).width + px * 1.1, h = px * 1.55;
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 20; g.shadowOffsetY = 6;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * 0.32);
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.shadowColor = 'transparent';
  if (stroke) { g.lineWidth = 6; g.strokeStyle = stroke; g.stroke(); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, px * 0.04); g.restore();
}

// segmented power bar; k = 0..1 (values >1 overflow and flash red)
export function bar(g, x, y, k, { w = 720, h = 64, seg = 12, alpha = 1, label = null, color = COL.violet } = {}) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha; g.translate(x, y);
  if (label) text(g, label, 0, -80, 92, COL.white);
  g.beginPath(); g.roundRect(-w / 2, 0, w, h, h / 2); g.fillStyle = 'rgba(10,6,22,0.9)'; g.fill();
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.stroke();
  const over = k > 1;
  g.beginPath(); g.roundRect(-w / 2, 0, Math.max(h, w * Math.min(1, k)), h, h / 2);
  const lg = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  lg.addColorStop(0, over ? '#ff8fa3' : '#c4b5fd'); lg.addColorStop(1, over ? COL.red : color); g.fillStyle = lg; g.fill();
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 1; i < seg; i++) g.fillRect(-w / 2 + (w * i) / seg - 2, 6, 4, h - 12);
  g.restore();
}

// full-screen colour flash
export function flash(g, a, color = '240,230,255') { if (a > 0.01) { g.fillStyle = `rgba(${color},${Math.min(1, a)})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); } }
// letterbox-style darkening
export function dim(g, a) { if (a > 0.01) { g.fillStyle = `rgba(8,5,18,${a})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); } }
