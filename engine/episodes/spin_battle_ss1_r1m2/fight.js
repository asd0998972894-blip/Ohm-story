// SS1 R1M2 เหนือ vs พีช: the fight. Data (choreography, damage, time line) in fight_data.js.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createMegaStage, MEGA } from '../../lib/skills/mega.js';
import { createWetFloor, createDim } from '../../lib/skills/epic.js';
import { createFx } from '../../lib/skills/fx.js';
import { brawlTrack, applyBrawl } from '../../lib/brawl.js';
import { handOf } from '../../lib/forms.js';
import { setViews } from '../../lib/stage.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createPair, makeNuea, makePeach, farEmbers, CSS, PICKS } from './fighters.js';
import { SEGS, EVENTS, DURATION, MAX, NAMES, KO, hpAt, at } from './fight_data.js';
import { CUES, subCues } from './vo_cues.js';

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x) => x * x * (3 - 2 * x), w = (t, a, b) => cl((t - a) / (b - a));
// both rolled the same ultimate: each one's explosion wears its owner's colour
const NOVA = [[0xb0ffd0, 0x2aff80, 0x0a9a50], [0xffc0e0, 0xff4fa3, 0xb01a70]];
const HITCOL = { clash: 0xffe0a0, hit: 0xffe0a0, poison: 0x8aff2a, ice: 0x9ae8ff, soul: 0x5affc8, ground: 0xe8d8c0 };
const ORB = [[0x7de02a, 0xe6ff9a, 0xd6ff8a, 0x5ab82a], [0x4ac8ff, 0xe8fbff, 0xffffff, 0x8ad8ff]];   // เหนือ throws poison, พีช throws ice
const floorSafe = (tr) => (f) => { const s = tr(f); return { ...s, air: Math.max(s.air, -1.78 * Math.abs(Math.sin(s.pitch))) }; };

const spread = (K, d) => K.map((k) => [k[0], k[1], k[2] + d, k[3]]);   // golem fists are big: a little more room between the two

function hpPanel(hud, who) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 176; const g = c.getContext('2d'), it = hud.add(c, { x: who ? 804 : 276, y: 1806, z: 4 }); let key = '';
  const F = '"Loma", "Noto Color Emoji", sans-serif';
  return { it, draw({ hp, trail, blink }) {
    const k = [hp.toFixed(1), trail.toFixed(1), blink].join(); if (k === key) return; key = k; g.clearRect(0, 0, 500, 176);
    const X = (x, ww) => (who ? 500 - x - ww : x);                                     // mirrored for the right side
    g.fillStyle = 'rgba(10,8,22,0.78)'; g.beginPath(); g.roundRect(3, 3, 494, 170, 26); g.fill(); g.lineWidth = 5; g.strokeStyle = CSS[who]; g.stroke();
    g.textBaseline = 'middle'; g.font = `bold 46px ${F}`; g.textAlign = who ? 'right' : 'left'; g.fillStyle = CSS[who]; g.fillText(NAMES[who], who ? 478 : 22, 36);
    g.textAlign = who ? 'left' : 'right'; g.font = `bold 48px ${F}`; g.fillStyle = hp / MAX[who] < 0.2 ? (blink ? '#ffffff' : '#ff5a4a') : '#ffffff'; g.fillText(String(Math.round(hp)), who ? 22 : 478, 36);
    const bw = 456, y = 68, h = 34; g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.roundRect(22, y, bw, h, 12); g.fill();
    const bar = (v, col) => { const ww = bw * cl(v / MAX[who]); if (ww < 1) return; g.fillStyle = col; g.beginPath(); g.roundRect(X(22, ww), y, ww, h, 12); g.fill(); };
    bar(trail, '#ffffff'); const r = hp / MAX[who]; bar(hp, r < 0.2 ? '#ff4a3a' : r < 0.45 ? '#ffb02a' : '#4fe07a');
    g.font = `38px ${F}`; g.textAlign = 'center'; g.fillStyle = '#ffffff'; PICKS[who].forEach(([ic], i) => { const x = who ? 500 - 44 - i * 62 : 44 + i * 62; g.fillText(ic, x, 140); });
    it.replace(c);
  } };
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.26,
  setup({ scene, stage, lights, camera }) {
    const arena = nightArena(scene, lights); farEmbers(scene); const pair = createPair(scene), [P, B] = pair.men;
    const known = new Set(scene.children), own = [[], []];
    const claim = (i) => scene.children.forEach((o) => { if (!known.has(o)) { known.add(o); own[i].push(o); } });
    const M = [[P, B, makeNuea], [B, P, makePeach]].map(([a, b, mk], i) => { const m = createMegaStage({ scene, stage, lights, camera }, { A: a, B: b, makeClone: () => mk(), floor: ARENA_TOP }); claim(i); return m; });
    const base = own.map((L) => L.map((o) => o.visible));
    const g = new THREE.Group(); g.position.y = ARENA_TOP; scene.add(g); known.add(g); const fx = createFx(g, { N: 2200, NS: 260 });
    const before = scene.children.length, wet = createWetFloor(scene), dim = createDim(scene, 260); scene.children.slice(before).forEach((o) => known.add(o));
    const tracks = SEGS.map((s) => (s.mega ? null : [floorSafe(brawlTrack(spread(s.A, -0.35), { seed: 1 })), floorSafe(brawlTrack(spread(s.B, 0.35), { seed: 2 }))]));

    const hud = createHud(1080, 1920); M[1].views(hud); const views = M[0].views(hud);   // both stages share one HUD (lines, flash)
    setViews(stage, [M[0].impact.view, M[1].impact.view, M[0].main, views[2]]);
    const panels = [hpPanel(hud, 0), hpPanel(hud, 1)], KIND = { poison: '☠️ ', ice: '❄️ ', ult: '💣 ' };
    const nums = EVENTS.map((e) => ({ e, it: hud.add(textCanvas(`${KIND[e.kind] || ''}${e.amt}`, { size: e.crit || e.kind === 'ult' ? 150 : 118, color: e.kind === 'poison' ? '#b4ff5a' : e.kind === 'ice' ? '#a8f0ff' : e.crit ? '#ffb02a' : '#ffffff', stroke: '#1c0408', strokeWidth: 16 }), { z: 6, opacity: 0 }), crit: e.crit ? hud.add(textCanvas('คริติคอล!', { size: 78, color: '#ffe14a', stroke: '#8a0a0a', strokeWidth: 14 }), { z: 7, opacity: 0 }) : null }));
    const notes = SEGS.flatMap((s) => (s.notes || []).map(([f, who, text, dur]) => ({ t: s.t0 + s.real(f), dur, who, it: hud.add(textCanvas(text, { size: 70, color: who ? '#ffc0e0' : '#b0ffd0', stroke: '#100818', strokeWidth: 13 }), { z: 6, opacity: 0 }) })));
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const go = big('สู้!', { size: 250, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 28, y: 1300 }), lowHp = ['HP 24', 'HP 19'].map((x) => big(x, { size: 220, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 1420 })), ko = big('K.O.', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 30, y: 1330 });
    return { arena, ...pair, M, own, base, claim, fx, g, wet, dim, tracks, hud, panels, nums, notes, go, lowHp, ko, tagS: pair.men.map((m) => m.tag.scale.clone()), subs: createSubs(hud, subCues(CUES.fight)), v: new THREE.Vector3() };
  },

  update(t, { camera, stage, lights }, S) {
    const { M, men, fx } = S; S.arena.update(t);
    let i = SEGS.findIndex((s) => t < s.t1 - 1e-6); if (i < 0) i = SEGS.length - 1; const s = SEGS[i], r = cl(t - s.t0, 0, s.d), act = s.mega ? s.who : -1;
    // ---- which stage is on: put away everything of the other one
    M.forEach((m) => m.impact.set(false));
    M.forEach((m, k) => { if (k !== act) m.base.draw('แมว', 0, { t }); });   // resets that stage's own kits on the fighters
    S.own.forEach((L, k) => L.forEach((o, j) => { o.visible = k === act && (S.base[k][j] ?? true); }));
    S.hud.lines.set({ opacity: 0 }); S.hud.flash.set({ opacity: 0 });
    const uses = s.mega ? { 'เคียวยมทูต': 0, 'ยมทูตเก็บวิญญาณ': 0 }[s.mega] : undefined;   // the skill brings its own copy of that weapon
    S.race[0].set(s.mega === 'ยมทูตเก็บวิญญาณ' ? 0 : 1, t); S.race[1].set(1, t, {});
    [0, 1].forEach((k) => S.weapon[k].set(uses === k ? 0 : 1, t, { tilt: 0.25 }));
    let st;
    fx.begin(t); S.pet.forEach((p) => p.set(0, t));
    if (s.mega) {
      if (s.key) MEGA[s.mega] = { ...MEGA[s.mega], c: NOVA[act] };
      const o = M[act].draw(s.mega, r, { t, x: 0, d: act ? -1 : 1 }); S.claim(act); M[0].main.overlay = M[act].main.overlay; st = act ? [o.b, o.a] : [o.a, o.b]; S.wet.set(false, t); S.dim.set(0);
    } else {
      M[0].main.overlay = false; stage.bloomPass.strength = 0.26; const f = s.W.fight(r); S.wet.set(true, t);
      st = S.tracks[i].map((tr) => tr(f)); men.forEach((m, k) => { m.root.visible = true; applyBrawl(m, st[k], ARENA_TOP); m.root.updateMatrixWorld(true); });
      const hurt = (k) => (s.ev || []).some(([q, who, a]) => who === k && a < 0 && r >= s.real(q) && r < s.real(q) + 0.4);
      const low = [t > at('gasp', 0), s.id === 'rise' || t > at('last', 0)];
      men.forEach((m, k) => m.setExpression(hurt(k) ? 'surprised' : Math.abs(st[k].pitch) > 1.2 ? 'sad' : s.id === 'down' && k ? (r > 0.6 ? 'happy' : 'determined') : low[k] ? 'angry' : k ? 'determined' : 'angry', Math.abs(st[k].pitch) > 1.2));
      const mood = s.cam.last ? 0.62 : s.cam.low ? mix(0.66, 0.42, w(f, 0.9, 1.5)) : s.id === 'rise' ? 0.6 : 0.42;
      S.dim.set(mood, 0x080616); lights.key.intensity = 2.7; lights.hemi.intensity = 1.55; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff);
      // blades, orbs, pets, contacts
      for (const [h, who] of s.cuts || []) { const a = r - s.real(h); const q = st[who], dir = who ? -1 : 1; fx.cut(a, q.x + dir * 1.6, 3.9, 0.6, { r: who ? 3.4 : 4.2, rx: 0.1, ry: who ? PI : 0, rz: who ? 0.4 : 0.3, col: who ? 0xff8ac8 : 0x2affb0, dur: 0.3, wid: 0.5 }); }
      for (const [a, b, who] of s.orbs || []) { const [c1, c2, c3, c4] = ORB[who], u = w(r, s.real(a), s.real(b)), ch = w(r, s.real(a) - 0.18, s.real(a)); if (ch > 0 && r < s.real(b)) { const d = who ? -1 : 1, x0 = st[who].x + d * 1.6, x1 = st[1 - who].x - d * 0.8, x = mix(x0, x1, u); fx.comet(x, 4.2 + Math.sin(u * PI) * 0.8, 0.5, d * 3, 0, { r: 0.55 * ch, col: c1, col2: c2, len: 3.4 * u + 0.2 }); } const g2 = r - s.real(b); fx.burst(g2, st[1 - who].x - (who ? -1 : 1) * 0.6, 4, 0.6, { n: 50, col: c1, col2: c3, sp: 8, life: 0.6 }); if (g2 > 0 && g2 < 0.9) for (let k = 0; k < 12; k++) fx.soft(st[1 - who].x + Math.sin(k * 2.4) * (0.6 + g2 * 2), 3 + Math.cos(k * 1.7) * 1.4 + g2, Math.cos(k * 2.4) * 1.2, 1.6 + g2 * 2, 0.22 * (1 - g2 / 0.9), c4); }
      // the two beams: they meet in the middle, shake, and the ice drives the poison back into its owner
      if (s.beam) { const [q0, meet, give, hit, end] = s.beam.map((q) => s.real(q)); if (r > q0 - 0.35 && r < end) { const xa = st[0].x + 1.7, xb = st[1].x - 1.7, out = 1 - w(r, hit, end), y = 4.0, z = 0.9, g3 = w(r, q0, meet), push = w(r, give, hit) ** 1.6, mid = mix(0.1 + Math.sin(r * 17) * 0.35 * w(r, meet, meet + 0.2), xa - 1.2, push), ea = mix(xa, mid, g3), eb = mix(xb, mid, g3), ch = w(r, q0 - 0.35, q0);
        fx.glow(xa, y, z, 4 * ch, 0x7de02a, 0.7 * out); fx.glow(xb, y, z, 4 * ch, 0x4ac8ff, 0.7 * out); if (r > q0) { const ka = out * (1 - w(r, hit - 0.12, hit)), kb = out; fx.beam([xa, y, z], [ea, y, z], 1.0, 0x6ae01a, ka); fx.beam([xb, y, z], [eb, y, z], 1.15 + 0.5 * push, 0x2ab0ff, kb); fx.jet([xa, y, z], [ea, y, z], { n: 70, col: 0x8aff3a, col2: 0xb04aff, size: 0.42, spread: 1.0, k: ka }); fx.jet([xb, y, z], [eb, y, z], { n: 80, col: 0x9ae8ff, col2: 0xffffff, size: 0.42, spread: 1.0, k: kb });
          if (r > meet && r < hit) { for (let q = 0; q < 3; q++) { const v = ((r - meet) * 5 + q / 3) % 1; fx.ring(v * 0.3, mid, y, z, { col: q % 2 ? 0x9ae8ff : 0xb4ff5a, r: 3.4, dur: 0.3 }); } fx.burst(((r - meet) * 3.2) % 0.45, mid, y, z, { n: 46, col: 0xb4ff5a, col2: 0xbff0ff, sp: 11, life: 0.45, seed: Math.floor((r - meet) * 3.2 / 0.45) }); fx.glow(mid, y, z, 6 + Math.sin(r * 40), 0xffffff, 0.75); fx.light(mid, y, 3, 0xd0ffe8, 16); }
          for (let q = 0; q < 14; q++) { const x = xb - (q + 0.5) * 0.85; if (x > eb) fx.put('ice', x, -0.1, 0.6 + Math.sin(q * 2.7) * 0.7, 0.34, (0.9 + Math.sin(q * 5) * 0.4) * out * w(r, meet, meet + 0.3), 0.34, Math.sin(q * 3) * 0.3, q, 0.4, q % 2 ? 0xbdf0ff : 0x7accff); } } } }
      const pet = [0, 1].map((k) => { const d = k ? -1 : 1, home = k ? [st[1].x + 2.2, 8.6 + Math.sin(t * 2.2) * 0.4, -2.4] : [st[0].x - 2.7, 0, 1.4]; let p = home, o = { flap: 1 }; const e = (s.pets || []).find((q) => q[1] === k);
        if (e) { const ta = s.real(e[0]), tx = st[1 - k].x - d * 1.4, hit = [tx, k ? (e[2] ? 5.6 : 5.0) : 4.2, 0.8], u = sm(w(r, ta - 0.42, ta)), v = sm(w(r, ta + 0.02, ta + 0.65)); p = [0, 1, 2].map((q) => mix(mix(home[q], hit[q], u), k ? [tx + d * 7, 9.5, -3][q] : home[q], v)); if (!k) p[1] += Math.sin(cl(u - v) * PI) * 2.4 * (u < 1 || v > 0 ? 1 : 0); o = { flap: u > 0 && v < 0.2 ? 0.2 : 1, dive: u > 0 && u < 1 ? 1 : 0, rx: u > 0 && u < 1 ? (k ? 0.7 : -0.5) : 0, run: 1 };
          const a = r - ta; if (!e[2]) { for (let q = 0; q < 3; q++) fx.cut(a - q * 0.05, st[1 - k].x - d * 0.5, 4.6 + (q - 1) * 0.6, 1.2, { r: 1.9, rz: d * 0.5, ry: k ? PI : 0, col: k ? 0xffe08a : 0xffe0b0, dur: 0.24, wid: 0.3 }); fx.burst(a, st[1 - k].x - d * 0.6, 4.6, 0.8, { n: 30, col: 0xffd890, sp: 8, life: 0.4 }); } }
        return [p, { ...o, x: p[0], y: p[1] + ARENA_TOP, z: p[2], ry: k ? PI : 0, scale: k ? 1.35 : 1 }]; });
      S.pet.forEach((p, k) => p.set(1, t, pet[k][1]));
      for (const [h, x, y, k, kind] of s.hits || []) { const a = r - s.real(h); if (f < h || a > 1) continue; const col = HITCOL[kind], gr = kind === 'ground'; fx.burst(Math.max(0, a), x, y, 0.6, { n: Math.round(20 + 40 * k), col, col2: 0xffffff, sp: 8 + 7 * k, life: 0.4 + 0.15 * k, size: 0.22 + 0.08 * k, upOnly: gr }); if (k >= 0.8) for (let q = 0; q < (k > 1.5 ? 3 : 1); q++) fx.ring(a - q * 0.08, x, gr ? 0.12 : y, 0.5, { col, r: 3.2 * k + q * 2, flat: gr, dur: 0.45 }); fx.glow(x, y, 0.9, 2 + k * 3 + a * 12, col, cl(1 - a / 0.16) * 0.9); if (a < 0.18) fx.light(x, y, 2, col, (1 - a / 0.18) * 16 * k); if (gr || k > 1.2) { fx.dust(a, x, 0, { r: 2 + k * 2 }); fx.debris(a, x, 0, { n: Math.round(10 * k), sp: 6 + 2 * k }); } }
      if (s.id === 'rise') { const k = w(r, 0.35, 1.2); fx.pull(st[1].x, 3.2, 0, { r: 6, n: 130, col: 0xff6fb4, size: 0.32, k }); fx.swirl(st[1].x, 0, 0, { r: 1.9, h: 6, n: 100, col: 0xff4fa3, col2: 0xffd0e8, k: k * 0.8 }); fx.light(st[1].x, 3, 1, 0xff4fa3, 9 * k); }
      if (s.id === 'open') { const a = r - 0.05; fx.dust(a - 0.2, -6, 0, { r: 2 }); fx.dust(a - 0.2, 6, 0, { r: 2 }); }
      this.camera(camera, s, i, r, f, st, S, t);
    }
    S.aura[0].update(t, { poison: 0.55 }); S.aura[1].update(t, { water: 0.5 }); fx.end();
    // ---- HUD
    men.forEach((m, k) => { m.tag.visible = Math.abs(Math.sin(st[k].pitch)) < 0.6 && !(s.mega && k !== act) && s.id !== 'rise'; m.tag.scale.copy(S.tagS[k]).multiplyScalar(0.8); m.tag.position.y = k ? 7.6 : 7.9; });
    const hp = hpAt(t); [0, 1].forEach((k) => {
      const shown = hp[k]; let trail = hp[k]; for (const e of EVENTS) if (e.who === k && t >= e.t && t < e.t + 0.9) trail = Math.max(trail, mix(hpAt(e.t - 1e-4)[k], hp[k], w(t, e.t + 0.3, e.t + 0.9)));
      const j = EVENTS.reduce((a, e) => (e.who === k && e.amt < 0 && t >= e.t && t < e.t + 0.3 ? 1 - (t - e.t) / 0.3 : a), 0); S.panels[k].draw({ hp: shown, trail, blink: Math.floor(t * 6) % 2 });
      S.panels[k].it.set({ x: (k ? 804 : 276) + Math.sin(t * 90) * 12 * j, y: 1806, opacity: w(t, 0.5, 0.8) });
    });
    // each number pops under the bar of the one who was hit; neighbours in time are stacked
    S.nums.forEach(({ e, it, crit }, n) => { const a = t - e.t, dur = 1.15, on = a >= 0 && a < dur; if (!on) { it.set({ opacity: 0 }); crit?.set({ opacity: 0 }); return; }
      const stack = S.nums.filter((q, m) => m < n && q.e.who === e.who && t - q.e.t < 1.15).reduce((a, q) => a + (q.crit ? 1.75 : 1), 0); const hw = it.canvas.width / 2 + 24, x = e.who ? Math.min(830, 1080 - hw) : Math.max(250, hw), y = 1610 - stack * 130 + 30 * a, sc = popScale(t, e.t, { dur: 0.22 }) * (1 + 0.25 * cl(1 - a / 0.12)); it.set({ x, y, scale: sc, opacity: cl((dur - a) / 0.2), rot: (e.who ? 1 : -1) * 0.05 }); crit?.set({ x: e.who ? 800 : 280, y: y - 118, scale: popScale(t, e.t + 0.05, { dur: 0.25 }), opacity: cl((dur - a) / 0.2), rot: -0.06 }); });
    S.notes.forEach(({ t: t0, dur, who, it }) => it.set({ x: who ? 760 : 320, y: 1290, scale: Math.min(1, 560 / it.canvas.width) * popScale(t, t0, { dur: 0.25, tOut: t0 + dur }), opacity: t >= t0 && t < t0 + dur + 0.3 ? 1 : 0 }));
    S.go.set({ scale: popScale(t, 0.1, { dur: 0.3, tOut: 0.85 }), opacity: t < 1.2 ? 1 : 0, rot: -0.06 });
    [['f12', 1.59], ['f14', 1.42]].forEach(([id, o], q) => { const t9 = CUES.fight.find((c) => c.id === id).t + o; S.lowHp[q].set({ x: q ? 740 : 340, scale: popScale(t, t9, { dur: 0.3, tOut: t9 + 0.95 }) * (1 + 0.04 * Math.sin(t * 16)), opacity: t > t9 - 0.1 && t < t9 + 1.3 ? 1 : 0, rot: -0.05 }); });
    S.ko.set({ scale: popScale(t, KO + 0.75, { dur: 0.35 }), opacity: t > KO + 0.6 ? 1 : 0, rot: -0.06 });
    S.subs(t);
  },

  // links: a gliding camera that keeps both fighters in the portrait frame, with its own angle for every link
  camera(camera, s, i, r, f, st, S, t) {
    const T = S.tracks[i], c = s.cam; let mx = 0, my = 0, gap = 0; for (let k = -5; k <= 5; k++) { const q = s.W.fight(cl(r + k * 0.06, 0, s.d)), a = T[0](q), b = T[1](q); mx += (a.x + b.x) / 2 / 11; my += Math.max(0, a.air, b.air) / 11; gap += Math.abs(a.x - b.x) / 11; }
    let dist = 13.2 + cl(gap - 3.5, 0, 11) * 1.5, yaw = (c.yaw || 0) + 0.12 * Math.sin(r * 0.9), y = 3.6, ly = 4.0, x = mx, fov = 54, roll = Math.sin(r * 1.1) * 0.025;
    if (c.face) { const u = sm(cl(r / s.d)); x = mix(st[1].x - 0.6, st[1].x - 0.2, u); dist = mix(15, 12.5, u); yaw = mix(-0.75, -0.6, u); y = mix(3.4, 3.9, u); ly = mix(3.4, 3.9, u); fov = 48; }
    if (c.beams) { const k = sm(w(r, 0.3, 0.8)), v = sm(w(r, 1.2, 1.9)); dist = mix(dist, 25.5, k); yaw = mix(-0.25, 0.3, sm(w(r, 0, 2.9))); y = mix(y, 2.0, k); ly = mix(ly, 5.0, k); x = mix(x, -0.6 - 0.8 * v, k); fov = 56; }
    if (c.low) { const k = sm(w(f, 1.0, 1.6)); x = mix(st[0].x + 1.0, mx, k); dist = mix(mix(12.5, 10.5, w(f, 0, 1.0)), dist, k); yaw = mix(0.75, -0.2, k); y = mix(1.4, 3.2, k); ly = mix(3.0, 4, k); }   // เหนือ on the ground with 24 left, then the throw
    if (c.last) { const k = sm(w(f, 0.9, 1.5)), v = sm(w(f, 1.9, 2.5)); dist = mix(mix(dist, 21, 1 - k), 15.5, k); x = mix(mx, 0.5, k); yaw = mix(-0.35, 0.1, k) + 0.2 * v; y = mix(1.6, 1.1, k); ly = mix(4.0, 4.4, k); }
    if (c.down) { const u = sm(cl(r / s.d)); x = mix(-3.0, -2.4, u); dist = mix(22, 20.5, u); yaw = mix(-0.5, -0.35, u); y = 1.4; ly = 4.6; }
    let q = 0; for (const [h, , , k] of s.hits || []) { const a = r - s.real(h); if (a >= 0 && a < 0.5) q += k * (1 - a / 0.5) ** 2 * 0.22; }
    camera.position.set(x + Math.sin(yaw) * dist + Math.sin(t * 83) * q, y + my * 0.6 + Math.cos(t * 71) * q, Math.cos(yaw) * dist); camera.lookAt(x + Math.sin(t * 67) * q * 0.5, ly + my * 0.7, 0); camera.rotateZ(roll); camera.fov = fov; camera.near = 0.1; camera.far = 900; camera.updateProjectionMatrix();
  },
};
const PI = Math.PI;
