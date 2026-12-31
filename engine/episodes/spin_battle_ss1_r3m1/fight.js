// SS1 R3M1 (the final) เอวา vs พีช: the fight. Data (choreography, damage, time line) in fight_data.js.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createMegaStage } from '../../lib/skills/mega.js';
import { createWetFloor, createDim } from '../../lib/skills/epic.js';
import { createFx } from '../../lib/skills/fx.js';
import { brawlTrack, applyBrawl } from '../../lib/brawl.js';
import { setViews } from '../../lib/stage.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createPair, makePeach, makeEva, chain, sparks, farEmbers, CSS, PICKS } from './fighters.js';
import { handOf } from '../../lib/forms.js';
import { SEGS, EVENTS, DURATION, MAX, NAMES, KO, hpAt, at } from './fight_data.js';
import { CUES, LOW, subCues } from './vo_cues.js';

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x) => x * x * (3 - 2 * x), w = (t, a, b) => cl((t - a) / (b - a));
const HITCOL = { clash: 0xffe0a0, hit: 0xffe0a0, blade: 0xd8e8ff, bash: 0xffe07a, water: 0x6ac8ff, fire: 0xff8a2a, ground: 0xe8d8c0 };
const floorSafe = (tr) => (f) => { const s = tr(f); return { ...s, air: Math.max(s.air, -1.78 * Math.abs(Math.sin(s.pitch))) }; };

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
    const M = [[P, B, makeEva], [B, P, makePeach]].map(([a, b, mk], i) => { const m = createMegaStage({ scene, stage, lights, camera }, { A: a, B: b, makeClone: () => mk(), floor: ARENA_TOP }); claim(i); return m; });
    const base = own.map((L) => L.map((o) => o.visible));
    const g = new THREE.Group(); g.position.y = ARENA_TOP; scene.add(g); known.add(g); const fx = createFx(g, { N: 2200, NS: 260 });
    const before = scene.children.length, wet = createWetFloor(scene), dim = createDim(scene, 260); scene.children.slice(before).forEach((o) => known.add(o));
    const tracks = SEGS.map((s) => (s.mega ? null : [floorSafe(brawlTrack(s.A, { seed: 1 })), floorSafe(brawlTrack(s.B, { seed: 2 }))]));

    const hud = createHud(1080, 1920); M[1].views(hud); const views = M[0].views(hud);   // both stages share one HUD (lines, flash)
    setViews(stage, [M[0].impact.view, M[1].impact.view, M[0].main, views[2]]);
    // one broken pixel (not a number) in the scene becomes a big black block in the bloom: take the good neighbours instead, before the bloom
    stage.composer.insertPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; bool bad(vec4 c){ return any(isnan(c)) || any(isinf(c)); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c)) { vec4 s = vec4(0.0); float n = 0.0; ivec2 p = ivec2(gl_FragCoord.xy), z = textureSize(tDiffuse, 0) - 1;
          for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 q = texelFetch(tDiffuse, clamp(p + ivec2(x, y), ivec2(0), z), 0); if (!bad(q)) { s += q; n += 1.0; } } c = n > 0.0 ? s / n : vec4(0.0, 0.0, 0.0, 1.0); } gl_FragColor = c; }` }), 1);
    const panels = [hpPanel(hud, 0), hpPanel(hud, 1)], KIND = { fire: '🔥 ', water: '💧 ', pet: '🐾 ', reflect: '🛡️ ', hook: '⛓️ ' }, NC = { fire: '#ffb27a', water: '#a8e4ff', ult: '#ffd84a', combo: '#ff9ad0' };
    const nums = EVENTS.map((e) => ({ e, it: hud.add(textCanvas(`${KIND[e.kind] || ''}${e.amt > 0 ? '+' : ''}${e.amt}`, { size: e.amt <= -54 ? 190 : e.crit || e.kind === 'combo' ? 150 : 118, color: NC[e.kind] || (e.crit ? '#ffb02a' : '#ffffff'), stroke: '#1c0408', strokeWidth: 16 }), { z: 6, opacity: 0 }), crit: e.crit ? hud.add(textCanvas('คริติคอล!', { size: 78, color: '#ffe14a', stroke: '#8a0a0a', strokeWidth: 14 }), { z: 7, opacity: 0 }) : null }));
    const notes = SEGS.flatMap((s) => (s.notes || []).map(([f, who, text, dur]) => ({ t: s.t0 + s.real(f), dur, who, mega: !!s.mega, it: hud.add(textCanvas(text, { size: 70, color: who ? '#ffc0e0' : '#ffe89a', stroke: '#100818', strokeWidth: 13 }), { z: 6, opacity: 0 }) })));
    const big = (s, o) => hud.add(textCanvas(s, o), { x: 540, y: o.y, z: 7, opacity: 0 });
    const go = big('สู้!', { size: 250, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 28, y: 1300 }), lowHp = LOW.map(([, , x]) => big(x, { size: 220, color: '#ff5a4a', stroke: '#2a0404', strokeWidth: 28, y: 1420 })), ko = big('K.O.', { size: 280, color: '#ffd84a', stroke: '#7a0a0a', strokeWidth: 30, y: 1330 });
    return { arena, ...pair, M, own, base, claim, fx, g, wet, dim, tracks, hud, panels, nums, notes, go, lowHp, ko, tagS: pair.men.map((m) => m.tag.scale.clone()), subs: createSubs(hud, subCues(CUES.fight)), v: new THREE.Vector3() };
  },

  update(t, { camera, stage, lights }, S) {
    const { M, men, fx } = S, B = men[1]; S.arena.update(t);
    let i = SEGS.findIndex((s) => t < s.t1 - 1e-6); if (i < 0) i = SEGS.length - 1; const s = SEGS[i], r = cl(t - s.t0, 0, s.d), act = s.mega ? s.who : -1;
    // ---- which stage is on: put away everything of the other one
    M.forEach((m) => m.impact.set(false));
    M.forEach((m, k) => { if (k !== act) m.base.draw('แมว', 0, { t }); });   // resets that stage's own kits on the fighters
    S.own.forEach((L, k) => L.forEach((o, j) => { o.visible = k === act && (S.base[k][j] ?? true); }));
    S.hud.lines.set({ opacity: 0 }); S.hud.flash.set({ opacity: 0 });
    // some skills bring their own copy of the weapon 
    const own = { 'โล่': 0, 'โซ่ตะขอ': 1 }[s.mega];
    S.race.forEach((q) => q.set(1, t)); S.weapon[0].set(own === 0 ? 0 : 1, t); S.weapon[1].set(own === 1 ? 0 : 1, t);
    let st;
    fx.begin(t); S.pet.forEach((p) => p.set(0, t));
    if (s.mega) {
      const o = M[act].draw(s.mega, r, { t, x: 0, d: act ? -1 : 1 }); S.claim(act); M[0].main.overlay = M[act].main.overlay; st = act ? [o.b, o.a] : [o.a, o.b]; S.wet.set(false, t); S.dim.set(0);
    } else {
      M[0].main.overlay = false; stage.bloomPass.strength = 0.26; const f = s.W.fight(r); S.wet.set(true, t);
      st = S.tracks[i].map((tr) => tr(f)); men.forEach((m, k) => { m.root.visible = true; applyBrawl(m, st[k], ARENA_TOP); m.root.updateMatrixWorld(true); });
      const hurt = (k) => (s.ev || []).some(([q, who, a]) => who === k && a < 0 && r >= s.real(q) && r < s.real(q) + 0.4);
      const low = [false, t > at('soak', 1.03)];
      men.forEach((m, k) => m.setExpression(hurt(k) ? 'surprised' : Math.abs(st[k].pitch) > 1.2 ? 'sad' : s.id === 'down' && !k ? (r > 0.6 ? 'happy' : 'determined') : s.id === 'hold' ? (k ? (r > 1.1 ? 'scared' : 'angry') : r > 1.9 ? 'smirk' : 'angry') : low[k] ? 'angry' : 'determined', Math.abs(st[k].pitch) > 1.2));
      const mood = s.cam.low || s.hold ? 0.55 : 0.42;
      S.dim.set(mood, 0x080616); lights.key.intensity = 2.7; lights.hemi.intensity = 1.55; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff);
      const shieldDome = (a, g, dur, d, k = 1) => { const q = Math.sin(PI * cl(g / dur)); fx.dome(a.x + 0.4, 3.8, 0.3, 3.1, 0x4ab0ff, 1.6 * q * k, 0.08); fx.ring(Math.max(0, g - 0.3), a.x + 1.8, 3.8, 0.8, { col: 0x9ad8ff, r: 5, dur: 0.45, ry: 1.2 }); };
      // orbs, chain, pets, contacts
      for (const [a, b, who, kind, big = 1, stop] of s.orbs || []) { const d = who ? -1 : 1, wet2 = kind === 'water', [c1, c2, c3] = wet2 ? [0x2a9aff, 0xd8f6ff, 0x9adcf8] : [0xff5a10, 0xffd060, 0x5a3a34], u = w(r, s.real(a), s.real(b)), ch = w(r, s.real(a) - 0.35, s.real(a)), x0 = st[who].x + d * 1.7, x1 = st[1 - who].x - d * 0.8, x = mix(x0, x1, u), y = 4.2 + Math.sin(u * PI) * 0.6;
        if (ch > 0 && r < s.real(b)) {
          if (wet2) { for (let q = 0; q < 22; q++) { const an = q * 2.4 + r * 11, R2 = 0.85 * big * ch * (0.4 + 0.6 * fx.rand(q, 2)), z = 0.42 * big * ch * (0.7 + 0.5 * fx.rand(q, 4)); fx.put('blob', x + Math.cos(an) * R2, y + Math.sin(an) * R2, 0.5 + Math.sin(an * 1.7) * R2, z, z, z, 0, 0, 0, q % 4 ? 0x2a94ea : 0xeafcff); } }
          else { fx.put('orb', x, y, 0.5, 0.75 * big * ch, 0.75 * big * ch, 0.75 * big * ch, 0, 0, 0, 0xffe08a, 1.5); fx.dome(x, y, 0.5, 1.15 * big * ch, 0xff6a10, 1.7 * ch, 0.25); fx.jet([x, y, 0.5], [x - d * (0.6 + 3.4 * u) * big, y + 2.2 * (1 - u) * big, 0.5], { n: 110, col: 0xff4a08, col2: 0xffc040, size: 0.75 * big, spread: 0.8 * big, life: 0.28, k: ch }); }
          fx.glow(x, y, 0.4, 3.6 * big * ch, c1, 0.8); fx.pull(x, y, 0.5, { r: 2.6 * big, n: 40, col: c2, k: ch * (1 - u) }); fx.jet([x0, 4, 0.5], [x, y, 0.5], { n: Math.round(70 * big), col: c1, col2: c2, size: 0.5 * big, spread: 0.8 * big, life: 0.3, k: u > 0 ? 1 : 0 }); fx.light(x, y, 2, c1, 10 * ch); }
        const g2 = r - s.real(b); if (stop && r > s.real(b) - 0.3 && g2 < 0.75) shieldDome(st[1 - who], g2 + 0.3, 1.05, d); if (!wet2 && !stop && g2 > 0 && g2 < 0.9) { const X = st[1 - who].x, k = 1 - g2 / 0.9; fx.jet([X, 0.2, 0.4], [X, 5.5, 0.2], { n: 120, col: 0xff4a08, col2: 0xffc040, size: 0.8, spread: 1.2, life: 0.4, k }); fx.light(X, 3, 2, 0xff7a20, 10 * k); } fx.burst(g2, x1, 4, 0.6, { n: Math.round(80 * big), col: c1, col2: c2, sp: 10 * big, life: 0.7, grav: wet2 ? 12 : 4 }); if (g2 > 0 && g2 < 1.0) for (let k = 0; k < 14; k++) fx.soft(x1 + Math.sin(k * 2.4) * (0.6 + g2 * 2.4), 3 + Math.cos(k * 1.7) * 1.4 + g2, Math.cos(k * 2.4) * 1.2, 1.7 + g2 * 2, 0.3 * (1 - g2), c3);
      }
      // พีช's chain: it swings, flies to the target (or over it) and comes back
      const sw = (s.whips || []).find((q) => r > s.real(q[0]) - 0.5 && r < s.real(q[1]) + 0.5), hand = handOf(men[1], 'R'); hand.updateWorldMatrix(true, false); hand.localToWorld(S.v.set(0, -0.6, 0)); const h = [S.v.x, S.v.y - ARENA_TOP, S.v.z];
      if (sw && Math.abs(st[1].pitch) < 0.6) { const [a, b, miss] = sw, ra = s.real(a), rb = s.real(b), T0 = S.tracks[i][0](b), tx = miss ? T0.x - 3.2 : T0.x + 0.5, ty = miss ? 5.4 : 3.9, out = w(r, ra, rb), back = sm(w(r, rb + 0.08, rb + 0.48)); let tip; if (r < ra) { const q = -t * 22; tip = [h[0] + Math.cos(q) * 1.5, h[1] + 0.6 + Math.sin(q) * 1.5, h[2] + 0.3]; } else { const k = out * (1 - back); tip = [mix(h[0] - 1, tx, k), mix(h[1], ty, k), mix(h[2], 0.6, k)]; } chain(fx, h, tip, t, r < ra ? 0 : (1 - out) + back * 0.8); fx.glow(...tip, 1.8, 0x9ac8ff, 0.6); if (r > ra && r < rb + 0.1) fx.jet(h, tip, { n: 60, col: 0x9ac8ff, col2: 0xffffff, size: 0.35, spread: 0.5, life: 0.2, k: 0.8 }); }
      else if (Math.abs(Math.sin(st[1].pitch)) < 0.4) chain(fx, h, [h[0] - 0.5, Math.max(0.6, h[1] - 1.7), h[2] + 0.2], t);
      // water makes the robot short out
      for (const [a, b, who, kind] of s.orbs || []) if (kind === 'water') { const q = r - s.real(b); if (q > 0 && q < 1.6) sparks(fx, st[1].x, 3.4 + Math.max(0, st[1].air), 0, 1 - q / 1.6, t); }
      if (s.id === 'trade' && r < 1.4) sparks(fx, st[1].x, 2 + st[1].air * 0.5, 0, 0.7 * (1 - r / 1.4), t);
      // the blast against the shield: a wall of light and fire from พีช breaks on the blue-white dome around เอวา
      if (s.hold) { const X = st[1].x, a0 = st[0], q = r, on = 1 - w(q, 0.9, 1.5), Y0 = 5.2; for (let n = 0; n < 3; n++) { const v = q - n * 0.16; if (v > 0 && v < 1.1) fx.dome(X, Y0, -1, 2 + 26 * v, [0xfff0b0, 0xffa030, 0xff5a10][n], 1.2 * (1 - v / 1.1), 0.12); }
        for (let n = 0; n < 5; n++) { const yy = 0.8 + n * 1.6; fx.jet([X - 0.6, Y0, 0], [a0.x + 2.6, yy, 0.4], { n: 90, col: 0xff7a10, col2: 0xffe07a, size: 1.0, spread: 1.6, life: 0.26, k: on, seed: n * 7 }); fx.jet([a0.x + 2.2, yy, 0.3], [a0.x - 8, n < 2 ? -0.4 + n : 6 + n * 1.8, (n % 2 ? 2.6 : -2.6)], { n: 80, col: 0xff5a10, col2: 0xffc040, size: 0.95, spread: 1.6, life: 0.32, k: on, seed: n * 11 }); }
        fx.glow(X, Y0, 0.5, 9, 0xffb040, 0.8 * on); fx.light((X + a0.x) / 2, 5, 3, 0xffa040, 26 * on); shieldDome(a0, 0.4, 0.8, -1, Math.max(on, 1 - w(q, 1.5, 2.6))); fx.burst(q - 0.02, a0.x + 1.6, 4, 0.6, { n: 220, col: 0xffd060, col2: 0xffffff, sp: 20, life: 0.9, size: 0.5 }); for (let n = 0; n < 4; n++) fx.ring(q - n * 0.2, a0.x + 1.5, 4, 0.8, { col: 0xffe8a0, r: 5.5, dur: 0.5, ry: 1.2 }); fx.debris(q - 0.1, 1, 0, { n: 40, sp: 11, size: 0.45, dur: 1.4 });
        for (let n = 0; n < 60; n++) { const u = (q * 0.4 + fx.rand(n, 3)) % 1; fx.soft(-9 + fx.rand(n, 1) * 18, 0.4 + u * 6, -2.5 + fx.rand(n, 2) * 3, 2 + u * 3, 0.4 * w(q, 0.8, 1.3) * (1 - w(q, 2.2, 3.4)) * Math.sin(u * PI), 0xb8a898); } }
      // the two cats run in, jump, scratch, and go home; the shield throws one back
      const pet = [0, 1].map((k) => { const d = k ? -1 : 1, home = k ? [Math.max(2.2, st[1].x) + 2.9, 0, 2.0] : [Math.min(-2.2, st[0].x) - 3.0, 0, 2.0]; let p = home, o = { run: 0, rx: 0 }; const e = (s.pets || []).find((q) => q[1] === k);
        if (e) { const ta = s.real(e[0]), block = e[2] === 'block', hy = 1.9, X = st[1 - k].x, hit = [X - d * (block ? 3.0 : 2.3), hy, 0.8], u = sm(w(r, ta - 0.6, ta - 0.04)), v = sm(w(r, ta + (block ? 0.06 : 0.42), ta + (block ? 0.7 : 1.05))); p = [0, 1, 2].map((q) => mix(mix(home[q], hit[q], u), home[q], v)); p[1] = hy * sm(w(u, 0.45, 1)) * (1 - sm(w(v, 0, 0.6))) + Math.sin(u * PI) * 0.7; const air = sm(w(r, ta - 0.3, ta - 0.05)) * (1 - w(r, ta + 0.42, ta + 0.7)); o = { run: r > ta - 0.65 && r < ta + 1.1 ? 1 : 0, rx: -0.45 * air + (block ? 0.9 * sm(w(r, ta + 0.05, ta + 0.35)) * (1 - w(r, ta + 0.5, ta + 0.75)) : 0) };
          const a = r - ta, y = 3.6; if (block) { const g = a + 0.25; if (g > 0 && g < 0.75) fx.dome(X + 0.9 * -d, 3.8, 0.3, 2.9, 0x4ab0ff, 1.5 * Math.sin(PI * g / 0.75), 0.08); fx.ring(a, X - 1.8 * d, 3.8, 0.8, { col: 0x9ad8ff, r: 5, dur: 0.45, ry: 1.2 }); }
          else { for (const v2 of [0, 0.2]) for (const sg of [-1, 1]) fx.cut(a - v2, X - d * 0.6, y + sg * 0.25, 1.4, { r: 1.7, rz: sg > 0 ? 0 : PI, from: 0.2, sweep: 2.8, col: 0xfff0d8, wid: 0.22, dur: 0.24, k: 2 }); fx.burst(a, X - d * 0.5, y, 0.8, { n: 60, col: k ? 0xffa0d0 : 0xffd84a, col2: 0xffffff, sp: 9, life: 0.5 }); fx.ring(a, X - d * 0.5, y, 0.9, { col: 0xffe0c0, r: 3, dur: 0.35 }); } }
        return { ...o, x: p[0], y: p[1] + ARENA_TOP, z: p[2], ry: k ? PI : 0, scale: 0.95 }; });
      S.pet.forEach((p, k) => p.set(1, t, pet[k]));
      for (const [h, x, y, k, kind] of s.hits || []) { const a = r - s.real(h); if (f < h || a > 1) continue; const col = HITCOL[kind], gr = kind === 'ground'; fx.burst(Math.max(0, a), x, y, 0.6, { n: Math.round(20 + 40 * k), col, col2: 0xffffff, sp: 8 + 7 * k, life: 0.4 + 0.15 * k, size: 0.22 + 0.08 * k, upOnly: gr }); if (k >= 0.8) for (let q = 0; q < (k > 1.5 ? 3 : 1); q++) fx.ring(a - q * 0.08, x, gr ? 0.12 : y, 0.5, { col, r: 3.2 * k + q * 2, flat: gr, dur: 0.45 }); fx.glow(x, y, 0.9, 2 + k * 3 + a * 12, col, cl(1 - a / 0.16) * 0.9); if (a < 0.18) fx.light(x, y, 2, col, (1 - a / 0.18) * 16 * k); if (gr || k > 1.2) { fx.dust(a, x, 0, { r: 2 + k * 2 }); fx.debris(a, x, 0, { n: Math.round(10 * k), sp: 6 + 2 * k }); } }
      if (s.id === 'open') { const a = r - 0.05; fx.dust(a - 0.2, -6, 0, { r: 2 }); fx.dust(a - 0.2, 6, 0, { r: 2 }); }
      this.camera(camera, s, i, r, f, st, S, t);
    }
    // bodies: water around เอวา, fire around พีช
    S.aura[0].update(t, { water: s.mega || t > KO ? 0 : 0.5 }); S.aura[1].update(t, { fire: s.mega || Math.abs(Math.sin(st[1].pitch)) > 0.6 ? 0 : 0.55 }); fx.end();
    // ---- HUD
    men.forEach((m, k) => { m.tag.visible = s.id !== 'down' && Math.abs(Math.sin(st[k].pitch)) < 0.6 && !(s.mega && k !== act) && !s.hold; m.tag.scale.copy(S.tagS[k]).multiplyScalar(0.8); m.tag.position.y = 7.9; });
    const hp = hpAt(t); [0, 1].forEach((k) => {
      const shown = hp[k]; let trail = hp[k]; for (const e of EVENTS) if (e.who === k && t >= e.t && t < e.t + 0.9) trail = Math.max(trail, mix(hpAt(e.t - 1e-4)[k], hp[k], w(t, e.t + 0.3, e.t + 0.9)));
      const j = EVENTS.reduce((a, e) => (e.who === k && e.amt < 0 && t >= e.t && t < e.t + 0.3 ? 1 - (t - e.t) / 0.3 : a), 0); S.panels[k].draw({ hp: shown, trail, blink: Math.floor(t * 6) % 2 });
      S.panels[k].it.set({ x: (k ? 804 : 276) + Math.sin(t * 90) * 12 * j, y: 1806, opacity: w(t, 0.5, 0.8) });
    });
    // each number pops under the bar of the one who was hit; neighbours in time are stacked
    S.nums.forEach(({ e, it, crit }, n) => { const a = t - e.t, dur = e.amt <= -50 ? 1.5 : 1.15, on = a >= 0 && a < dur; if (!on) { it.set({ opacity: 0 }); crit?.set({ opacity: 0 }); return; }
      const stack = S.nums.filter((q, m) => m < n && q.e.who === e.who && t - q.e.t < 1.15).reduce((a, q) => a + (q.crit ? 1.75 : 1), 0); const hw = it.canvas.width / 2 + 24, x = e.who ? Math.min(830, 1080 - hw) : Math.max(250, hw), y = 1610 - stack * 130 + 30 * a, sc = popScale(t, e.t, { dur: 0.22 }) * (1 + 0.25 * cl(1 - a / 0.12)); it.set({ x, y, scale: sc, opacity: cl((dur - a) / 0.2), rot: (e.who ? 1 : -1) * 0.05 }); crit?.set({ x: e.who ? 800 : 280, y: y - 118, scale: popScale(t, e.t + 0.05, { dur: 0.25 }), opacity: cl((dur - a) / 0.2), rot: -0.06 }); });
    S.notes.forEach(({ t: t0, dur, who, it, mega }) => it.set({ x: mega ? 540 : who ? 760 : 320, y: 1290, scale: Math.min(1, 620 / it.canvas.width) * popScale(t, t0, { dur: 0.25, tOut: t0 + dur }), opacity: t >= t0 && t < t0 + dur + 0.3 ? 1 : 0 }));
    S.go.set({ scale: popScale(t, 0.1, { dur: 0.3, tOut: 0.85 }), opacity: t < 1.2 ? 1 : 0, rot: -0.06 });
    LOW.forEach(([id, o, , who, dur = 0.95, x], q) => { const t9 = CUES.fight.find((c) => c.id === id).t + o; S.lowHp[q].set({ x: x ?? (who ? 700 : 390), scale: popScale(t, t9, { dur: 0.3, tOut: t9 + dur }) * (1 + 0.04 * Math.sin(t * 16)), opacity: t > t9 - 0.1 && t < t9 + dur + 0.2 ? 1 : 0, rot: -0.05 }); });
    const wh = SEGS.find((q) => q.id === 'hold'); if (t >= wh.t0 && t < wh.t0 + 0.35) S.hud.flash.set({ opacity: 0.95 * (1 - (t - wh.t0) / 0.35) ** 2 }); S.ko.set({ scale: popScale(t, KO + 0.75, { dur: 0.35 }), opacity: t > KO + 0.6 ? 1 : 0, rot: -0.06 });
    S.subs(t);
  },

  // links: a gliding camera that keeps both fighters in the portrait frame, with its own angle for every link
  camera(camera, s, i, r, f, st, S, t) {
    const T = S.tracks[i], c = s.cam; let mx = 0, my = 0, gap = 0; for (let k = -5; k <= 5; k++) { const q = s.W.fight(cl(r + k * 0.06, 0, s.d)), a = T[0](q), b = T[1](q); mx += (a.x + b.x) / 2 / 11; my += Math.max(0, a.air, b.air) / 11; gap += Math.abs(a.x - b.x) / 11; }
    let dist = 13.2 + cl(gap - 3.5, 0, 11) * 1.5, yaw = (c.yaw || 0) + 0.12 * Math.sin(r * 0.9), y = 3.6, ly = 4.0, x = mx, fov = 54, roll = Math.sin(r * 1.1) * 0.025;
    if (c.hold) { const k = sm(w(r, 1.0, 2.2)); x = mix(-1.4, st[0].x + 0.4, k); dist = mix(21, 10.5, k); yaw = mix(0.3, 0.62, k); y = mix(2.2, 3.0, k); ly = mix(5.0, 4.2, k); fov = mix(58, 50, k); }   // the whole blast, then the face behind the shield
    if (c.low) { const k = sm(w(f, 0, 2.4)), v = sm(w(f, c.low, c.low + 0.7)); x = mix(st[1].x + mix(-1.2, -0.7, k), x, v); dist = mix(mix(14, 10.5, k), dist, v); yaw = mix(mix(-0.7, -0.45, k), yaw, v); y = mix(1.4, y, v); ly = mix(mix(3.0, 3.8, k), ly, v); }   // the last fire
    if (c.down) { const u = sm(cl(r / s.d)); x = mix(0.9, 0.5, u); dist = mix(23, 21.5, u); yaw = mix(0.45, 0.3, u); y = 1.4; ly = 4.6; }
    let q = s.hold ? 0.35 * (1 - w(r, 0, 1.3)) : 0; for (const [h, , , k] of s.hits || []) { const a = r - s.real(h); if (a >= 0 && a < 0.5) q += k * (1 - a / 0.5) ** 2 * 0.22; }
    camera.position.set(x + Math.sin(yaw) * dist + Math.sin(t * 83) * q, y + my * 0.6 + Math.cos(t * 71) * q, Math.cos(yaw) * dist); camera.lookAt(x + Math.sin(t * 67) * q * 0.5, ly + my * 0.7, 0); camera.rotateZ(roll); camera.fov = fov; camera.near = 0.1; camera.far = 900; camera.updateProjectionMatrix();
  },
};
const PI = Math.PI;
