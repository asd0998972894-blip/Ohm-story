// RPG game UI for OHM STORY (fantasy/game-world stories): floating HP bars over heads, holographic status
// windows, a loot window, damage numbers. Original channel design: dark navy glass, cyan edges, gold for rare.
// All of it lives in the 2D HUD (lib/hud.js createHud) and is redrawn only when a value changes.
//
//   const ui = createRpgUi(hud, camera)
//   const bar = ui.hpBar({ name: 'โอม', level: 35, color: 'ally' })    bar.update(t, { world: Vector3, hp: 0..1, opacity })
//   const win = ui.panel({ title: 'CHARACTER STATUS', rows: [['ชื่อ', 'โอม'], ...], accent })  win.update(t, { t0, tOut, x, y })
//   const loot = ui.loot({ title, items: [{ name, qty, rarity, icon }] })                          loot.update(t, { t0, x, y })
//   const dmg = ui.damage('-99,999', { crit: true })                                               dmg.update(t, { t0, world })
import * as THREE from 'three';
import { THAI_FONT, roundRect } from './hud.js';
import { ease, clamp01 } from './actions.js';

const CYAN = '#4fe3ff', CYAN_D = 'rgba(79,227,255,0.35)', NAVY = 'rgba(6,14,34,0.86)', GOLD = '#ffcf4a';
const RARITY = { common: '#d8e2ee', rare: '#4fa8ff', epic: '#c07aff', legendary: '#ffb02e' };
const v = new THREE.Vector3();

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function font(g, size, weight = 'bold') { g.font = `${weight} ${size}px ${THAI_FONT}`; }
// cut-corner window shape
function winPath(g, x, y, w, h, cut = 26) {
  g.beginPath(); g.moveTo(x + cut, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - cut); g.lineTo(x + w - cut, y + h); g.lineTo(x, y + h); g.lineTo(x, y + cut); g.closePath();
}
function glassWindow(g, w, h, accent = CYAN) {
  g.clearRect(0, 0, w, h);
  winPath(g, 8, 8, w - 16, h - 16);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,26,58,0.92)'); gr.addColorStop(1, NAVY);
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();                                          // faint scanlines + diagonal sheen
  g.fillStyle = 'rgba(120,220,255,0.05)'; for (let y = 10; y < h; y += 6) g.fillRect(0, y, w, 2);
  const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,255,255,0.08)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.restore();
  g.shadowColor = accent; g.shadowBlur = 18; g.lineWidth = 4; g.strokeStyle = accent; winPath(g, 8, 8, w - 16, h - 16); g.stroke(); g.shadowBlur = 0;
  // corner brackets
  g.lineWidth = 7; g.strokeStyle = accent;
  g.beginPath(); g.moveTo(w - 70, 8); g.lineTo(w - 8, 8); g.lineTo(w - 8, 70); g.stroke();
  g.beginPath(); g.moveTo(8, h - 70); g.lineTo(8, h - 8); g.lineTo(70, h - 8); g.stroke();
}
function iconDraw(g, kind, x, y, s, color) {
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.strokeStyle = color; g.lineWidth = 4; roundRect(g, -s / 2, -s / 2, s, s, 12); g.fill(); g.stroke();
  g.shadowColor = color; g.shadowBlur = 16; g.fillStyle = color; g.strokeStyle = '#fff'; g.lineWidth = 3;
  const k = s * 0.3;
  g.beginPath();
  if (kind === 'core') { g.arc(0, 0, k, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(-k * 0.35, -k * 0.35, k * 0.3, 0, 7); g.fill(); }
  else if (kind === 'scale') { g.moveTo(0, -k); g.quadraticCurveTo(k * 1.1, -k * 0.2, 0, k * 1.1); g.quadraticCurveTo(-k * 1.1, -k * 0.2, 0, -k); g.fill(); }
  else if (kind === 'sword') { g.rotate(-Math.PI / 4); g.fillRect(-k * 0.14, -k * 1.25, k * 0.28, k * 1.7); g.fillRect(-k * 0.6, k * 0.45, k * 1.2, k * 0.2); g.fillRect(-k * 0.1, k * 0.65, k * 0.2, k * 0.55); }
  else if (kind === 'coin') { g.arc(0, 0, k, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,0.35)'; font(g, k * 1.2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('G', 0, 2); }
  else if (kind === 'title') { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5, b = a + Math.PI / 5; g.lineTo(Math.cos(a) * k * 1.15, Math.sin(a) * k * 1.15); g.lineTo(Math.cos(b) * k * 0.5, Math.sin(b) * k * 0.5); } g.closePath(); g.fill(); }
  else if (kind === 'xp') { font(g, k * 1.1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('XP', 0, 2); }
  else { g.arc(0, 0, k * 0.8, 0, 7); g.fill(); }
  g.restore();
}

export function createRpgUi(hud, camera) {
  const W = hud.width, H = hud.height;
  function toScreen(world) {
    v.copy(world).project(camera);
    return { x: (v.x + 1) / 2 * W, y: (v.y + 1) / 2 * H, behind: v.z > 1 };
  }
  function live(c, opts) { const item = hud.add(c, opts); return { item, redraw() { item.mesh.material.map.needsUpdate = true; } }; }

  // ---------------------------------------------------------------- floating HP bar (name, level, bar with damage trail)
  function hpBar({ name, level = 1, color = 'ally', width = 470, boss = false, z = 6 } = {}) {
    const c = canvas(width + 40, boss ? 150 : 120), g = c.getContext('2d');
    const L = live(c, { z, opacity: 0 });
    let last = '';
    function draw(hp, trail) {
      const key = `${hp.toFixed(3)}|${trail.toFixed(3)}`; if (key === last) return; last = key;
      g.clearRect(0, 0, c.width, c.height);
      const x0 = 20, bw = width, top = boss ? 58 : 50, bh = boss ? 40 : 30, slant = 18;
      // name plate
      font(g, boss ? 40 : 34); g.textBaseline = 'middle'; g.textAlign = 'left';
      g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineJoin = 'round';
      const nm = name, lv = `Lv.${level}`;
      g.strokeText(nm, x0 + 6, top - 24); g.fillStyle = '#ffffff'; g.fillText(nm, x0 + 6, top - 24);
      const nw = g.measureText(nm).width;
      font(g, boss ? 32 : 28); g.strokeText(lv, x0 + 18 + nw, top - 22); g.fillStyle = boss ? '#ff6a5a' : GOLD; g.fillText(lv, x0 + 18 + nw, top - 22);
      // frame (slanted)
      const para = (x, w) => { g.beginPath(); g.moveTo(x + slant, top); g.lineTo(x + w, top); g.lineTo(x + w - slant, top + bh); g.lineTo(x, top + bh); g.closePath(); };
      para(x0, bw); g.fillStyle = 'rgba(8,10,20,0.88)'; g.fill();
      g.save(); para(x0 + 5, bw - 10); g.clip();
      const inner = (k, style) => { g.fillStyle = style; g.fillRect(x0 + 5, top + 4, (bw - 10) * k, bh - 8); };
      inner(trail, 'rgba(255,240,240,0.85)');                                       // damage trail (white)
      const col = hp > 0.5 ? ['#6dff7a', '#22b84a'] : hp > 0.2 ? ['#ffe55a', '#e0a020'] : ['#ff6a5a', '#c01a1a'];
      const gr = g.createLinearGradient(0, top, 0, top + bh); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
      inner(hp, gr);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0 + 5, top + 4, (bw - 10) * hp, (bh - 8) * 0.35);   // gloss
      g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 1; i < 10; i++) g.fillRect(x0 + 5 + (bw - 10) * i / 10, top + 4, 2, bh - 8);  // ticks
      g.restore();
      para(x0, bw); g.lineWidth = 3; g.strokeStyle = color === 'enemy' ? '#ff8a7a' : CYAN; g.stroke();
      // HP numbers under the bar (boss) / percent (ally)
      font(g, 24); g.textAlign = 'right'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)';
      const txt = boss ? `${Math.round(hp * 999999).toLocaleString('en-US')} / 999,999` : `${Math.round(hp * 100)}%`;
      g.strokeText(txt, x0 + bw - 10, top + bh + 22); g.fillStyle = '#e8f6ff'; g.fillText(txt, x0 + bw - 10, top + bh + 22);
      L.redraw();
    }
    draw(1, 1);
    return {
      item: L.item,
      // world: anchor point (above the head); hp 0..1; trail = slower-following value (pass hp of ~0.4 s ago)
      update(t, { world, x, y, hp = 1, trail = hp, opacity = 1, scale = 0.9, clamp = true } = {}) {
        let px = x, py = y;
        if (world) { const s = toScreen(world); if (s.behind) opacity = 0; px = s.x; py = s.y;
          if (clamp) { px = Math.min(W * 0.74, Math.max(W * 0.26, px)); py = Math.min(H * 0.93, Math.max(H * 0.14, py)); } }   // keep it on screen
        draw(clamp01(hp), clamp01(Math.max(trail, hp)));
        L.item.set({ x: px, y: py, opacity, scale });
      },
    };
  }

  // ---------------------------------------------------------------- holographic window with rows
  // rows: [[label, value, valueColor?], ...]; reveal: rows type in one by one after the window opens
  function panel({ title, subtitle = null, rows = [], accent = CYAN, width = 860, rowH = 66, z = 7 } = {}) {
    const h = 150 + (subtitle ? 50 : 0) + rows.length * rowH + 30;
    const c = canvas(width, h), g = c.getContext('2d');
    const L = live(c, { z, opacity: 0 });
    let shown = -1;
    function draw(n) {
      if (n === shown) return; shown = n;
      glassWindow(g, width, h, accent);
      font(g, 46); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = accent; g.shadowColor = accent; g.shadowBlur = 14;
      g.fillText(title, 44, 66); g.shadowBlur = 0;
      g.fillStyle = CYAN_D; g.fillRect(40, 104, width - 80, 3);
      let y = 140;
      if (subtitle) { font(g, 34, 'normal'); g.fillStyle = '#bfe9ff'; g.fillText(subtitle, 44, y); y += 50; }
      rows.slice(0, n).forEach(([label, value, vc], i) => {
        const yy = y + i * rowH;
        if (i % 2 === 0) { g.fillStyle = 'rgba(79,227,255,0.06)'; g.fillRect(36, yy - rowH / 2 + 4, width - 72, rowH - 8); }
        font(g, 36, 'normal'); g.textAlign = 'left'; g.fillStyle = '#9fd8f0'; g.fillText(label, 56, yy);
        font(g, 38); g.textAlign = 'right'; g.fillStyle = vc || '#ffffff'; g.fillText(value, width - 56, yy);
      });
      L.redraw();
    }
    draw(0);
    return {
      item: L.item, height: h,
      update(t, { t0, tOut = null, x = W / 2, y = H * 0.62, scale = 1, rowEvery = 0.12 } = {}) {
        if (t < t0 || (tOut !== null && t > tOut + 0.3)) { L.item.set({ opacity: 0 }); return; }
        const open = ease.out(clamp01((t - t0) / 0.25));
        const close = tOut !== null ? 1 - ease.in(clamp01((t - tOut) / 0.25)) : 1;
        draw(Math.min(rows.length, Math.max(0, Math.floor((t - t0 - 0.2) / rowEvery) + 1)));
        const flick = t - t0 < 0.3 ? (Math.sin((t - t0) * 90) > -0.3 ? 1 : 0.4) : 1;
        L.item.set({ x, y, opacity: open * close * flick, scale });
        L.item.mesh.scale.set(scale * (0.6 + 0.4 * open), scale * Math.max(0.02, open * close), 1);
      },
    };
  }

  // ---------------------------------------------------------------- loot window (after a kill)
  function loot({ title = 'ปราบสำเร็จ!', subtitle = 'ได้รับไอเทม', items = [], width = 900, z = 8 } = {}) {
    const rowH = 104, h = 210 + items.length * rowH + 30;
    const c = canvas(width, h), g = c.getContext('2d');
    const L = live(c, { z, opacity: 0 });
    let shown = -1;
    function draw(n) {
      if (n === shown) return; shown = n;
      glassWindow(g, width, h, GOLD);
      font(g, 58); g.textAlign = 'center'; g.textBaseline = 'middle';
      const tg = g.createLinearGradient(0, 30, 0, 100); tg.addColorStop(0, '#fff6c8'); tg.addColorStop(1, GOLD);
      g.shadowColor = GOLD; g.shadowBlur = 22; g.fillStyle = tg; g.fillText(title, width / 2, 74); g.shadowBlur = 0;
      font(g, 34, 'normal'); g.fillStyle = '#ffe9b0'; g.fillText(subtitle, width / 2, 140);
      g.fillStyle = 'rgba(255,207,74,0.35)'; g.fillRect(40, 172, width - 80, 3);
      items.slice(0, n).forEach((it, i) => {
        const yy = 230 + i * rowH, col = RARITY[it.rarity || 'common'];
        g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(36, yy - rowH / 2 + 6, width - 72, rowH - 12);
        g.fillStyle = col; g.fillRect(36, yy - rowH / 2 + 6, 6, rowH - 12);
        iconDraw(g, it.icon || 'gem', 100, yy, 78, col);
        font(g, 38); g.textAlign = 'left'; g.fillStyle = col; g.fillText(it.name, 160, yy - (it.note ? 14 : 0));
        if (it.note) { font(g, 26, 'normal'); g.fillStyle = '#c8d4e4'; g.fillText(it.note, 160, yy + 24); }
        font(g, 40); g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.fillText(it.qty, width - 60, yy);
      });
      L.redraw();
    }
    draw(0);
    return {
      item: L.item, height: h,
      update(t, { t0, x = W / 2, y = H * 0.6, scale = 1, rowEvery = 0.32, tOut = null } = {}) {
        if (t < t0 || (tOut !== null && t > tOut + 0.3)) { L.item.set({ opacity: 0 }); return; }
        const k = clamp01((t - t0) / 0.35), close = tOut !== null ? 1 - ease.in(clamp01((t - tOut) / 0.25)) : 1;
        draw(Math.min(items.length, Math.max(0, Math.floor((t - t0 - 0.35) / rowEvery) + 1)));
        L.item.set({ x, y, opacity: Math.min(1, k * 1.5) * close, scale: scale * ease.back(k) * close });
      },
    };
  }

  // ---------------------------------------------------------------- floating damage / text pop
  function damage(text, { crit = false, color = null, size = 84, z = 8 } = {}) {
    const c = canvas(900, 220), g = c.getContext('2d');
    font(g, size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (crit) { font(g, 40); g.lineWidth = 8; g.strokeStyle = '#3a0800'; g.strokeText('CRITICAL!', 450, 46); g.fillStyle = '#ffd84a'; g.fillText('CRITICAL!', 450, 46); font(g, size); }
    g.lineWidth = 12; g.strokeStyle = '#1a0610'; g.strokeText(text, 450, 140);
    const gr = g.createLinearGradient(0, 100, 0, 180); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, color || (crit ? '#ff9a2a' : '#ff5a5a'));
    g.fillStyle = gr; g.fillText(text, 450, 140);
    const L = live(c, { z, opacity: 0 });
    return {
      item: L.item,
      update(t, { t0, world, x, y, dur = 1.4 } = {}) {
        if (t < t0 || t > t0 + dur) { L.item.set({ opacity: 0 }); return; }
        let px = x, py = y; if (world) { const s = toScreen(world); px = s.x; py = s.y; }
        const k = (t - t0) / dur;
        L.item.set({ x: px, y: py + k * 120, opacity: 1 - clamp01((k - 0.7) / 0.3), scale: 0.9 * ease.back(clamp01((t - t0) / 0.2)) });
      },
    };
  }

  // a big headline banner (e.g. LEVEL UP!)
  function banner(text, { color = GOLD, size = 120, z = 8 } = {}) {
    const c = canvas(1060, 240), g = c.getContext('2d');
    font(g, size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 16; g.strokeStyle = '#140a20'; g.strokeText(text, 530, 124);
    const gr = g.createLinearGradient(0, 60, 0, 190); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, color);
    g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = gr; g.fillText(text, 530, 124);
    const L = live(c, { z, opacity: 0 });
    return {
      item: L.item,
      update(t, { t0, tOut = null, x = W / 2, y = H * 0.8 } = {}) {
        if (t < t0 || (tOut !== null && t > tOut + 0.3)) { L.item.set({ opacity: 0 }); return; }
        const k = clamp01((t - t0) / 0.3), close = tOut !== null ? 1 - clamp01((t - tOut) / 0.3) : 1;
        L.item.set({ x, y, opacity: close, scale: ease.back(k) * (1 + 0.02 * Math.sin(t * 6)) });
      },
    };
  }

  return { hpBar, panel, loot, damage, banner, toScreen };
}
