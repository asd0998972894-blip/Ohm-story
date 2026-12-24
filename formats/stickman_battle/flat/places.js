/* FLAT STYLE — places. Calm grey pictures with depth: nothing in the background competes with the fighters.
 *
 *   colonnade   the terrace of the futuristic city: hazy towers with tall bright light slits, thin pillars, a pale stone floor above a row of arches,
 *               big soft pillars that pass between the camera and the fight (they turn to glass while somebody is behind them)
 *
 * depth q: a layer that is q "camera distances" behind the fighters is drawn at scale 1 / (1 / zoom + q). q = 0 is the plane of the fight, q < 0 is in front of it.
 * sc.look = { dusk 0..1, red 0..1, dmg 0..1 } may be numbers or functions of the drawing. */
(function (G) {
  'use strict';
  const Q = G.Flat, { W, H, TAU, clamp, lerp, h, hs, noise1 } = Q;
  const val = (v, d, x) => (v === undefined ? x : typeof v === 'function' ? v(d) : v);
  const mk = (w, hh) => { const k = document.createElement('canvas'); k.width = w; k.height = hh; return k.getContext('2d'); };
  const mixc = (a, b, u) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], u))).join(',')})`; };
  const lay = (m, q) => { const z = 1 / (1 / m.z + q); return { z, x: (X) => W / 2 + (X - m.x) * z, y: (Y) => H / 2 + (Y - m.y) * z }; };
  const floorY = (m) => H / 2 - m.y * m.z;

  const A = {};         // pictures made once
  const COL = {
    build() {
      // a light slit with its glow: chamfered top, white, wide soft light around it
      let g = (A.slit = mk(1500, 1700)); const slit = (c, x, y, w, hh) => { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - hh + w * 0.42); c.lineTo(x - w * 0.2, y - hh); c.lineTo(x + w * 0.2, y - hh); c.lineTo(x + w / 2, y - hh + w * 0.42); c.lineTo(x + w / 2, y); c.closePath(); };
      g.filter = 'blur(170px)'; g.fillStyle = 'rgba(236,240,248,0.62)'; slit(g, 750, 1290, 430, 900); g.fill(); g.filter = 'blur(64px)'; g.fillStyle = 'rgba(248,250,255,0.6)'; slit(g, 750, 1210, 170, 750); g.fill(); g.filter = 'blur(20px)'; g.fillStyle = 'rgba(255,255,255,0.75)'; slit(g, 750, 1204, 100, 716); g.fill(); g.filter = 'none'; g.fillStyle = '#ffffff'; slit(g, 750, 1200, 92, 704); g.fill();
      // thin pillar: dark, light on both edges, three collars
      g = A.thin = mk(200, 1500); const pil = (x, w, y0, y1) => { const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, '#a5a9b0'); q.addColorStop(0.1, '#6c7077'); q.addColorStop(0.3, '#33363b'); q.addColorStop(0.62, '#202226'); q.addColorStop(0.88, '#54585f'); q.addColorStop(1, '#9a9ea6'); g.fillStyle = q; g.fillRect(x - w / 2, y0, w, y1 - y0); };
      pil(100, 74, 0, 1500); pil(100, 92, 0, 26); pil(100, 92, 40, 58); pil(100, 96, 1440, 1500); pil(100, 84, 700, 716); pil(100, 84, 726, 734);
      // near pillar: big and out of focus
      g = A.near = mk(420, 1500); g.filter = 'blur(9px)'; { const x = 210, w = 236, q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, '#9da1a9'); q.addColorStop(0.09, '#6a6e75'); q.addColorStop(0.28, '#2c2e33'); q.addColorStop(0.6, '#15161a'); q.addColorStop(0.86, '#3d4046'); q.addColorStop(1, '#8a8e97'); g.fillStyle = q; g.fillRect(x - w / 2, -20, w, 1540); } g.filter = 'none'; { const k = mk(420, 220); k.drawImage(g.canvas, 0, 600, 420, 220, 0, 0, 420, 220); k.globalCompositeOperation = 'destination-in'; const m = k.createLinearGradient(0, 0, 0, 220); m.addColorStop(0, '#000'); m.addColorStop(0.55, '#000'); m.addColorStop(0.95, 'rgba(0,0,0,0)'); k.fillStyle = m; k.fillRect(0, 0, 420, 220); A.nearCap = k; }
      // the same as glass
      g = A.glass = mk(420, 1500); g.filter = 'blur(14px)'; { const x = 210, w = 236, q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, 'rgba(120,125,136,0.10)'); q.addColorStop(0.14, 'rgba(70,74,84,0.42)'); q.addColorStop(0.5, 'rgba(48,51,60,0.46)'); q.addColorStop(0.85, 'rgba(84,88,99,0.36)'); q.addColorStop(1, 'rgba(180,185,196,0.16)'); g.fillStyle = q; g.fillRect(x - w / 2, -20, w, 1540); } g.filter = 'none'; { const k = mk(420, 220); k.drawImage(g.canvas, 0, 600, 420, 220, 0, 0, 420, 220); k.globalCompositeOperation = 'destination-in'; const m = k.createLinearGradient(0, 0, 0, 220); m.addColorStop(0, '#000'); m.addColorStop(0.3, 'rgba(0,0,0,0.9)'); m.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = m; k.fillRect(0, 0, 420, 220); A.glassCap = k; }
      // towers in the haze (2 rows, very pale)
      A.towers = [0, 1].map((r) => { const k = mk(4096, 900); k.filter = `blur(${r ? 3 : 5}px)`; for (let i = 0; i < (r ? 26 : 34); i++) { const x = (i + 0.5 * h(i, r)) * 4096 / (r ? 26 : 34), w = 46 + 90 * h(i, r + 3), hh = 160 + (r ? 420 : 560) * Math.pow(h(i, r + 6), 1.5); k.fillStyle = r ? 'rgba(70,77,92,0.15)' : 'rgba(84,91,106,0.10)'; k.beginPath(); const t = h(i, r + 9); k.moveTo(x - w / 2, 900); k.lineTo(x - w / 2, 900 - hh); if (t < 0.4) { k.lineTo(x - w * 0.1, 900 - hh - 60); k.lineTo(x + w * 0.1, 900 - hh - 60); } else if (t < 0.7) k.lineTo(x, 900 - hh - 90 * t); k.lineTo(x + w / 2, 900 - hh); k.lineTo(x + w / 2, 900); k.closePath(); k.fill(); } return k; });
      // floor: long soft streaks
      g = A.floor = mk(2400, 170); { const q = g.createLinearGradient(0, 0, 0, 170); q.addColorStop(0, '#c9ccd5'); q.addColorStop(0.16, '#b4b8c3'); q.addColorStop(0.6, '#a2a6b3'); q.addColorStop(1, '#8d91a0'); g.fillStyle = q; g.fillRect(0, 0, 2400, 170); g.filter = 'blur(7px)'; for (let i = 0; i < 60; i++) { const y = 14 + 146 * h(i, 1), x = 2400 * h(i, 2), w = 220 + 560 * h(i, 3), up = h(i, 4) > 0.5; g.fillStyle = up ? 'rgba(226,229,238,0.32)' : 'rgba(112,117,134,0.22)'; for (const o of [-2400, 0, 2400]) { g.beginPath(); g.ellipse(x + o, y, w / 2, 3 + 5 * h(i, 5), 0, 0, TAU); g.fill(); } } g.filter = 'none'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 0, 2400, 3); }
      // arch under the floor
      g = A.arch = mk(180, 230); { g.beginPath(); g.moveTo(14, 230); g.lineTo(14, 92); g.quadraticCurveTo(16, 14, 90, 8); g.quadraticCurveTo(164, 14, 166, 92); g.lineTo(166, 230); g.closePath(); const q = g.createLinearGradient(0, 0, 0, 230); q.addColorStop(0, '#cfd3dc'); q.addColorStop(0.45, '#9299a8'); q.addColorStop(1, '#5a6070'); g.filter = 'blur(2px)'; g.fillStyle = q; g.fill(); g.filter = 'none'; }
      A.vig = (() => { const k = mk(W / 2, H / 2), q = k.createRadialGradient(W / 4, H / 4, H * 0.24, W / 4, H / 4, W * 0.32); q.addColorStop(0, 'rgba(12,14,22,0)'); q.addColorStop(1, 'rgba(12,14,22,0.34)'); k.fillStyle = q; k.fillRect(0, 0, W / 2, H / 2); return k; })();
    },
    back(D, L) {
      const { c, d, cam: m } = D, fy = floorY(m), red = val(L.red, d, 0), dk = val(L.dusk, d, 0); c.save(); c.translate(W / 2, H / 2); c.rotate(m.r); c.translate(-W / 2, -H / 2);
      const g = c.createLinearGradient(0, -60, 0, fy); g.addColorStop(0, mixc(mixc('#646b7b', '#3c4150', dk).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, a, b, e) => '#' + [a, b, e].map((v) => (+v).toString(16).padStart(2, '0')).join('')), '#6b3c44', red)); g.addColorStop(1, mixc('#a3a9b6', '#b58087', red)); c.fillStyle = g; c.fillRect(-120, -120, W + 240, fy + 160);
      // towers
      [[4.6, 0], [2.9, 1]].forEach(([q, r]) => { const l = lay(m, q), w = 4096 * l.z * 2.2, hh = 900 * l.z * 2.2, x0 = ((l.x(0) % w) + w) % w - w; for (let x = x0; x < W + 100; x += w) c.drawImage(A.towers[r].canvas, x, fy - hh + 2, w, hh); });
      // light slits on the towers
      { const l = lay(m, 1.05), gap = 1150, k = l.z * 1.28; for (let i = Math.floor((m.x - (W / 2 + 500) / l.z) / gap); i * gap < m.x + (W / 2 + 500) / l.z; i++) { const x = l.x(i * gap + 330), up = h(i, 3) > 0.5 ? 0 : 1, y = fy - (up ? 660 : 560) * l.z, w = 1500 * k, hh = 1700 * k; c.drawImage(A.slit.canvas, x - w / 2, y - 1200 * k, w, hh); } }
      // thin pillars
      { const l = lay(m, 0.42), gap = 1500; for (let i = Math.floor((m.x - (W / 2 + 200) / l.z) / gap); i * gap < m.x + (W / 2 + 200) / l.z; i++) { const x = l.x(i * gap + 960), w = 200 * l.z * 0.86, hh = Math.max(H, 1900 * l.z); c.drawImage(A.thin.canvas, x - w / 2, fy - hh + 2, w, hh); } }
      // floor, its dark front, arches
      const fh = 172 * m.z, x0 = W / 2 - m.x * m.z, tw = 2400 * m.z; c.fillStyle = '#07080b'; c.fillRect(-120, fy, W + 240, H - fy + 200);
      { const aw = 180 * m.z, ay = fy + fh + 96 * m.z; for (let i = Math.floor(-x0 / aw) - 1; x0 + i * aw < W + 120; i++) c.drawImage(A.arch.canvas, x0 + i * aw, ay, aw, 230 * m.z); }
      { const q = c.createLinearGradient(0, fy + fh - 62 * m.z, 0, fy + fh + 2); q.addColorStop(0, 'rgba(7,8,11,0)'); q.addColorStop(0.35, 'rgba(7,8,11,0.28)'); q.addColorStop(0.72, 'rgba(7,8,11,0.86)'); q.addColorStop(1, 'rgba(7,8,11,1)'); for (let i = Math.floor(-x0 / tw) - 1; x0 + i * tw < W + 120; i++) c.drawImage(A.floor.canvas, x0 + i * tw, fy, tw + 1, fh); c.fillStyle = q; c.fillRect(-120, fy + fh - 62 * m.z, W + 240, 66 * m.z); }
      if (red > 0) { c.fillStyle = `rgba(150,16,34,${0.22 * red})`; c.fillRect(-120, fy, W + 240, H); }
      c.restore();
    },
    front(D) {
      const { c, cam: m, sc } = D, fy = floorY(m); c.save(); c.translate(W / 2, H / 2); c.rotate(m.r); c.translate(-W / 2, -H / 2);
      const l = lay(m, -0.34), gap = 1720, w = 420 * l.z * 0.8, half = w * 0.3; for (let i = Math.floor((m.x - (W / 2 + 400) / l.z) / gap); i * gap < m.x + (W / 2 + 400) / l.z; i++) { const x = l.x(i * gap + 820); if (x < -w || x > W + w) continue; const y1 = fy + 34 * m.z;
        // glass while a fighter is behind it
        let cover = 0; for (const J of D.box) if (J) for (const q of ['C', 'H', 'aR', 'aL', 'hR', 'hL']) { const s = W / 2 + (J[q][0] - m.x) * m.z; cover = Math.max(cover, clamp(1.25 - (Math.abs(s - x) - half) / 170, 0, 1)); }
        const e = c.createRadialGradient(x, y1, 4, x, y1, w * 0.42); if (cover < 1) { c.save(); c.globalAlpha = 1 - cover; e.addColorStop(0, 'rgba(8,9,12,0.95)'); e.addColorStop(0.6, 'rgba(8,9,12,0.7)'); e.addColorStop(1, 'rgba(8,9,12,0)'); c.translate(x, y1); c.scale(1, 0.24); c.translate(-x, -y1); c.fillStyle = e; c.beginPath(); c.arc(x, y1, w * 0.42, 0, TAU); c.fill(); c.restore(); c.save(); c.globalAlpha = 1 - cover; { const ch = w * 0.3; c.drawImage(A.near.canvas, x - w / 2, -40, w, y1 - ch * 0.72 + 41); c.drawImage(A.nearCap.canvas, x - w / 2, y1 - ch * 0.72, w, ch); } c.restore(); }
        if (cover > 0) { const ch = w * 0.42; c.save(); c.globalAlpha = cover; c.drawImage(A.glass.canvas, x - w / 2, -40, w, y1 - ch * 0.4 + 40); c.drawImage(A.glassCap.canvas, x - w / 2, y1 - ch * 0.4, w, ch); c.restore(); } }
      c.restore(); c.drawImage(A.vig.canvas, 0, 0, W, H);
    },
  };
  Q.scenery = { A, lay, floorY, mixc, mk, val };      // for the other places (city.js, worlds.js)
  Q.PLACES.colonnade = COL; void sc0; function sc0() { return hs(0) + noise1(0); }
})(typeof window !== 'undefined' ? window : globalThis);
