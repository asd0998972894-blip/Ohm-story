// SS1 R2M1 นาย vs เอวา: the fight. Data (choreography, damage, time line) in fight_data.js.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { createMegaStage } from '../../lib/skills/mega.js';
import { createWetFloor, createDim } from '../../lib/skills/epic.js';
import { createFx } from '../../lib/skills/fx.js';
import { brawlTrack, applyBrawl } from '../../lib/brawl.js';
import { handOf } from '../../lib/forms.js';
import { setViews } from '../../lib/stage.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createPair, makeNai, makeEva, farEmbers, gravAura, CSS, PICKS } from './fighters.js';
import { SEGS, EVENTS, DURATION, MAX, NAMES, KO, hpAt, at } from './fight_data.js';
import { CUES, LOW, subCues } from './vo_cues.js';

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x) => x * x * (3 - 2 * x), w = (t, a, b) => cl((t - a) / (b - a));
const HITCOL = { clash: 0xffe0a0, hit: 0xffe0a0, arrow: 0xffe08a, claw: 0xff5a3a, water: 0x6ac8ff, gravity: 0xa86aff, ground: 0xe8d8c0 };
const floorSafe = (tr) => (f) => { const s = tr(f); return { ...s, air: Math.max(s.air, -1.78 * Math.abs(Math.sin(s.pitch))) }; };

const spread = (K, d) => K.map((k) => [k[0], k[1], k[2] + d, k[3]]);   // the hammer is big: a little more room between the two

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
    const M = [[P, B, makeNai], [B, P, makeEva]].map(([a, b, mk], i) => { const m = createMegaStage({ scene, stage, lights, camera }, { A: a, B: b, makeClone: () => mk(), floor: ARENA_TOP }); claim(i); return m; });
    const base = own.map((L) => L.map((o) => o.visible));
    const g = new THREE.Group(); g.position.y = ARENA_TOP; scene.add(g); known.add(g); const fx = createFx(g, { N: 2200, NS: 260 });
    const before = scene.children.length, wet = createWetFloor(scene), dim = createDim(scene, 260); scene.children.slice(before).forEach((o) => known.add(o));
    const tracks = SEGS.map((s) => (s.mega ? null : [floorSafe(brawlTrack(spread(s.A, -0.15), { seed: 1 })), floorSafe(brawlTrack(spread(s.B, 0.2), { seed: 2 }))]));

    const hud = createHud(1080, 1920); M[1].views(hud); const views = M[0].views(hud);   // both stages share one HUD (lines, flash)
    setViews(stage, [M[0].impact.view, M[1].impact.view, M[0].main, views[2]]);
    // one broken pixel (not a number) in the scene becomes a big black block in the bloom: take the good neighbours instead, before the bloom
    stage.composer.insertPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; bool bad(vec4 c){ return any(isnan(c)) || any(isinf(c)); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c)) { vec4 s = vec4(0.0); float n = 0.0; ivec2 p = ivec2(gl_FragCoord.xy), z = textureSize(tDiffuse, 0) - 1;
          for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 q = texelFetch(tDiffuse, clamp(p + ivec2(x, y), ivec2(0), z), 0); if (!bad(q)) { s += q; n += 1.0; } } c = n > 0.0 ? s / n : vec4(0.0, 0.0, 0.0, 1.0); } gl_FragColor = c; }` }), 1);
    const panels = [hpPanel(hud, 0), hpPanel(hud, 1)], KIND = { gravity: '🧲 ', water: '💧 ', pet: '🐾 ', heal: '💚 ', ult: '' }, NC = { gravity: '#d8b4ff', water: '#a8e4ff', heal: '#8dffa0', ult: '#cfe4ff' };
    const nums = EVENTS.map((e) => ({ e, it: hud.add(textCanvas(`${KIND[e.kind] || ''}${e.amt > 0 ? '+' : ''}${e.amt}`, { size: e.kind === 'ult' ? (e.crit ? 104 : 84) : e.crit ? 150 : 118, color: NC[e.kind] || (e.crit ? '#ffb02a' : '#ffffff'), stroke: '#1c0408', strokeWidth: 16 }), { z: 6, opacity: 0 }), crit: e.crit && e.kind !== 'ult' ? hud.add(textCanvas('คริติคอล!', { size: 78, color: '#ffe14a', stroke: '#8a0a0a', strokeWidth: 14 }), { z: 7, opacity: 0 }) : null }));
    const notes = SEGS.flatMap((s) => (s.notes || []).map(([f, who, text, dur]) => ({ t: s.t0 + s.real(f), dur, who, mega: !!s.mega, it: hud.add(textCanvas(text, { size: 70, color: who ? '#ffe89a' : '#b8ffd6', stroke: '#100818', strokeWidth: 13 }), { z: 6, opacity: 0 }) })));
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
    // some skills bring their own copy of the weapon; the sword storm is cast bare-handed
    const uses = { 'ค้อนยักษ์': [0], 'ธนู': [1], 'พายุดาบ': [0, 1] }[s.mega] || [];
    const shot = (s.arrows || []).find(([a]) => r < s.real(a) + 0.02 && r > s.real(a) - 0.45), pull = s.id === 'four' ? sm(w(r, 2.0, 2.8)) : shot && r < s.real(shot[0]) ? sm(w(r, s.real(shot[0]) - 0.36, s.real(shot[0]) - 0.08)) : 0;
    S.race[0].set(1, t, { lift: s.mega ? 0.5 : 0.35 + 0.3 * Math.sin(t * 2.2) }); S.race[1].set(1, t, {});
    S.weapon[0].set(uses.includes(0) ? 0 : 1, t); S.weapon[1].set(uses.includes(1) ? 0 : 1, t, { pull });
    let st;
    fx.begin(t); S.pet.forEach((p) => p.set(0, t));
    if (s.mega) {
      const o = M[act].draw(s.mega, r, { t, x: 0, d: act ? -1 : 1 }); S.claim(act); M[0].main.overlay = M[act].main.overlay; st = act ? [o.b, o.a] : [o.a, o.b]; S.wet.set(false, t); S.dim.set(0);
    } else {
      M[0].main.overlay = false; stage.bloomPass.strength = 0.26; const f = s.W.fight(r); S.wet.set(true, t);
      st = S.tracks[i].map((tr) => tr(f)); men.forEach((m, k) => { m.root.visible = true; applyBrawl(m, st[k], ARENA_TOP); m.root.updateMatrixWorld(true); });
      const hurt = (k) => (s.ev || []).some(([q, who, a]) => who === k && a < 0 && r >= s.real(q) && r < s.real(q) + 0.4);
      const low = [t > at('storm1', 'H'), t > at('storm0', 'H')];
      men.forEach((m, k) => m.setExpression(hurt(k) ? 'surprised' : Math.abs(st[k].pitch) > 1.2 ? 'sad' : s.id === 'down' && k ? (r > 0.6 ? 'happy' : 'determined') : low[k] ? 'angry' : k ? 'determined' : 'angry', Math.abs(st[k].pitch) > 1.2));
      const mood = s.cam.low ? 0.6 : s.id === 'beams2' || s.id === 'four' ? 0.58 : 0.42;
      S.dim.set(mood, 0x080616); lights.key.intensity = 2.7; lights.hemi.intensity = 1.55; lights.hemi.color.set(0xb0b4ff); lights.rim.intensity = 3; lights.rim.color.set(0x9a7cff);
      // blades, orbs, pets, contacts
      for (const [h, who] of s.cuts || []) { const a = r - s.real(h), q = st[who], dir = who ? -1 : 1; fx.cut(a, q.x + dir * 1.6, 3.9, 0.6, { r: 3.6, rx: 0.1, ry: who ? PI : 0, rz: who ? 0.4 : 0.3, col: who ? 0xff5a3a : 0xb8ffd0, dur: 0.32, wid: 0.5 }); }
      for (const [a, b, who, kind, big = 1] of s.orbs || []) { const d = who ? -1 : 1, wet2 = kind === 'water', [c1, c2, c3] = wet2 ? [0x2a9aff, 0xd8f6ff, 0x9adcf8] : [0x9a5aff, 0xe0c8ff, 0x5a3a8a], u = w(r, s.real(a), s.real(b)), ch = w(r, s.real(a) - 0.35, s.real(a)), x0 = st[who].x + d * 1.7, x1 = st[1 - who].x - d * 0.8, x = mix(x0, x1, u), y = 4.2 + Math.sin(u * PI) * 0.6;
        if (ch > 0 && r < s.real(b)) {
          if (wet2) { for (let q = 0; q < 22; q++) { const an = q * 2.4 + r * 11, R2 = 0.85 * big * ch * (0.4 + 0.6 * fx.rand(q, 2)), z = 0.42 * big * ch * (0.7 + 0.5 * fx.rand(q, 4)); fx.put('blob', x + Math.cos(an) * R2, y + Math.sin(an) * R2, 0.5 + Math.sin(an * 1.7) * R2, z, z, z, 0, 0, 0, q % 4 ? 0x2a94ea : 0xeafcff); } }
          else { fx.put('orb', x, y, 0.5, 0.5 * big * ch, 0.5 * big * ch, 0.5 * big * ch, 0, 0, 0, 0x2a0a6a, 1); fx.dome(x, y, 0.5, 1.15 * big * ch, 0xa86aff, 1.6 * ch, 0.12); for (let q = 0; q < 8; q++) { const an = q * 0.785 + r * 7, z = 0.24 * big * ch; fx.put('rock', x + Math.cos(an) * 1.7 * big, y + Math.sin(an) * 0.6 * big, 0.5 + Math.sin(an) * 1.3 * big, z, z, z, r * 8 + q, q, 0, 0x8a78b0); } fx.ring(((r * 5) % 1) * 0.25, x, y, 0.5, { col: 0xd8b4ff, r: 2.6 * big, dur: 0.25, ry: 1.2 }); }
          fx.glow(x, y, 0.4, 3.6 * big * ch, c1, 0.8); fx.pull(x, y, 0.5, { r: 2.6 * big, n: 40, col: c2, k: ch * (1 - u) }); fx.jet([x0, 4, 0.5], [x, y, 0.5], { n: Math.round(70 * big), col: c1, col2: c2, size: 0.5 * big, spread: 0.8 * big, life: 0.3, k: u > 0 ? 1 : 0 }); fx.light(x, y, 2, c1, 10 * ch); }
        const g2 = r - s.real(b); fx.burst(g2, x1, 4, 0.6, { n: Math.round(80 * big), col: c1, col2: c2, sp: 10 * big, life: 0.7, grav: wet2 ? 12 : 4 }); if (g2 > 0 && g2 < 1.0) for (let k = 0; k < 14; k++) fx.soft(x1 + Math.sin(k * 2.4) * (0.6 + g2 * 2.4), 3 + Math.cos(k * 1.7) * 1.4 + g2, Math.cos(k * 2.4) * 1.2, 1.7 + g2 * 2, 0.3 * (1 - g2), c3);
        if (!wet2 && g2 > 0 && g2 < 1.1) { const X = st[1 - who].x, k = 1 - g2 / 1.1; for (let q = 0; q < 3; q++) fx.ring(0.08, X, 6.5 - ((g2 * 2.4 + q / 3) % 1) * 6, 0, { col: 0xc8a0ff, r: 5, flat: true, k: 0.7 * k }); fx.circle(X, 0.07, 0, 2.8, 0x9a5aff, 0.9 * k); fx.debris(g2, X, 0, { n: 14, sp: 7 }); } }
      // arrows of light fly from เอวา's bow into นาย
      { const y = 4.3; if (pull > 0) { fx.bar([st[1].x - 0.4, y, 0.4], [st[1].x - 3.0, y, 0.4], 0.09, 0xffe08a, 1.4 * pull); fx.glow(st[1].x - 3.0, y, 0.5, 1.4 * pull, 0xffe08a, 0.8); if (s.id === 'four') fx.pull(st[1].x - 3.0, y, 0.5, { r: 3, n: 60, col: 0xffd84a, k: pull }); }
        for (const [a, b] of s.arrows || []) { const ra = s.real(a), rb = s.real(b), u = w(r, ra, rb), x0 = st[1].x - 2.2, x1 = st[0].x + 0.7, x = mix(x0, x1, u);
          if (r >= ra && r < rb) { fx.bar([x + 2.4, y, 0.5], [x - 0.5, y, 0.5], 0.13, 0xfff0b0, 2); fx.bar([Math.min(x0 + 1, x + 7), y, 0.5], [x, y, 0.5], 0.3, 0xffc040, 0.6); fx.glow(x - 0.4, y, 0.6, 2.6, 0xffe08a, 0.9); for (const sg of [-1, 1]) fx.bar([x - 0.5, y, 0.5], [x + 0.1, y + sg * 0.32, 0.5], 0.13, 0xffffff, 2); fx.light(x, y, 1.5, 0xffd060, 8); }
          const g3 = r - rb; if (g3 >= 0 && g3 < 0.5) fx.bar([st[0].x + 2.6, y, 0.7], [st[0].x + 0.3, y, 0.7], 0.12, 0xffe9a0, 1.8 * (1 - g3 / 0.5)); } }
      // gravity holds นาย on the floor
      if (s.pin) { const k = on01(r, s.real(s.pin[0]), s.real(s.pin[1])), X = st[0].x + 0.4; fx.circle(X, 0.08, 0, 3.6, 0x9a5aff, k); for (let q = 0; q < 5; q++) { const u = (r * 1.3 + q / 5) % 1; fx.ring(0.06, X, 7 * (1 - u), 0, { col: 0xb48aff, r: 6.5, flat: true, k: 0.6 * k * Math.sin(u * PI) }); } for (let q = 0; q < 14; q++) { const u = (r * 1.6 + fx.rand(q, 5)) % 1, x = X + (fx.rand(q, 6) - 0.5) * 6; fx.bar([x, 7 * (1 - u) + 1, (fx.rand(q, 7) - 0.5) * 3], [x, 7 * (1 - u), (fx.rand(q, 7) - 0.5) * 3], 0.05, 0xd8b4ff, 1.2 * k * Math.sin(u * PI)); } fx.light(X, 3, 2, 0x9a5aff, 9 * k); }
      // the vampire drinks: streams of red light run from เอวา into นาย's hand, then green crosses for the health gained
      for (const h of s.drain || []) { const a = r - s.real(h), k = cl(a / 0.15) * (1 - cl((a - 0.75) / 0.3)); if (k > 0) { const A0 = [st[1].x - 0.6, 3.8 + st[1].air, 0.6], B0 = [st[0].x + 1.2, 5.2, 0.6]; for (let q = 0; q < 3; q++) { let p0 = A0; for (let n = 1; n <= 10; n++) { const u = n / 10, p1 = [mix(A0[0], B0[0], u), mix(A0[1], B0[1], u) + Math.sin(u * PI) * (1.4 - q * 1.1) + Math.sin(u * 9 + r * 14 + q * 2) * 0.22, 0.6 + Math.sin(u * PI) * (q - 1) * 0.8]; fx.bar(p0, p1, 0.1, q === 1 ? 0xff8a8a : 0xd01828, 1.5 * k); p0 = p1; } } for (let n = 0; n < 26; n++) { const u = (r * 1.7 + n / 26) % 1; fx.put('orb', mix(A0[0], B0[0], u), mix(A0[1], B0[1], u) + Math.sin(u * PI) * (1.4 - (n % 3) * 1.1), 0.7 + Math.sin(u * PI) * ((n % 3) - 1) * 0.8, 0.17 * k, 0.17 * k, 0.17 * k, 0, 0, 0, n % 2 ? 0xff4a5a : 0xffb0a0, 1.7); } fx.glow(...B0, 2.6 * k, 0xff2a3a, 0.8); fx.circle(st[1].x, 0.07, 0, 2.4, 0xc01828, 0.8 * k); }
        const e = a - 0.5, k2 = cl(e / 0.2) * (1 - cl((e - 0.9) / 0.4)); if (k2 > 0) { fx.swirl(st[0].x, 0, 0, { r: 1.8, h: 6.5, n: 70, col: 0x4aff8a, col2: 0xe0ffe8, k: k2, size: 0.34 }); for (let q = 0; q < 6; q++) { const u = (r * 0.9 + q / 6) % 1, x = st[0].x + Math.sin(q * 2.4) * 1.7; for (const v of [0, 1]) fx.put('orb', x, 0.8 + u * 6, 1.5, (v ? 0.42 : 0.14) * k2, (v ? 0.14 : 0.42) * k2, 0.12 * k2, 0, 0, 0, 0x8aff9a, 1.5); } fx.light(st[0].x, 4, 2, 0x6aff9a, 8 * k2); } }
      // the two beams: they meet in the middle, shake, and gravity presses the water back into its owner
      if (s.beam) { const [q0, meet, give, hit, end] = s.beam.map((q) => s.real(q)); if (r > q0 - 0.35 && r < end) { const xa = st[0].x + 1.7, xb = st[1].x - 1.7, out = 1 - w(r, hit, end), y = 4.0, z = 0.9, g3 = w(r, q0, meet), push = w(r, give, hit) ** 1.6, long = s.id === 'beams2' ? Math.sin((r - meet) * 2.6) * 2.0 * w(r, meet, meet + 0.3) * (1 - push) : 0, mid = mix(0.1 + long + Math.sin(r * 17) * 0.35 * w(r, meet, meet + 0.2), xa - 1.2, push), ea = mix(xa, mid, g3), eb = mix(xb, mid, g3), ch = w(r, q0 - 0.35, q0), tick = Math.floor(r * 22);
        fx.glow(xa, y, z, 4 * ch, 0x2a9aff, 0.6 * out); fx.glow(xb, y, z, 4 * ch, 0x9a5aff, 0.7 * out); if (r > q0) { const kb = out, ka = out * (1 - w(r, hit - 0.12, hit));
          // gravity: a violet beam with rings and stones running along it
          fx.beam([xb, y, z], [eb, y, z], 1.1 + 0.8 * push, 0x7a2aff, kb); fx.jet([xb, y, z], [eb, y, z], { n: 90, col: 0x9a5aff, col2: 0xe8d0ff, size: 0.5, spread: 1.3, k: kb });
          for (let q = 0; q < 6; q++) { const u = (r * 1.8 + q / 6) % 1; fx.ring(0.07, mix(xb, eb, u), y, z, { col: 0xd8b4ff, r: 3.0, k: 0.7 * kb, ry: 1.35 }); } for (let q = 0; q < 16; q++) { const u = (r * 2.0 + q / 16) % 1, x = mix(xb, eb, u), an = u * 12 + q, sz = 0.2 * kb; fx.put('rock', x, y + Math.cos(an) * 1.3, z + Math.sin(an) * 1.1, sz, sz, sz, r * 7 + q, q, 0, 0x8a78b0); }
          // water: a jet of blobs
          fx.beam([xa, y, z], [ea, y, z], 0.7, 0x1a8aff, ka * 0.8); for (let q = 0; q < 46; q++) { const u = (r * 2.6 + q / 46) % 1, x = mix(xa, ea, u), an = u * 16 + q * 2.4, sz = (0.36 + 0.2 * fx.rand(q, 3)) * ka; if (sz > 0.02) fx.put('blob', x, y + Math.cos(an) * 0.55, z + Math.sin(an) * 0.5, sz, sz, sz, 0, 0, 0, q % 5 ? 0x2a94ea : 0xeafcff); } fx.jet([xa, y, z], [ea, y, z], { n: 90, col: 0x5ac0ff, col2: 0xf0fcff, size: 0.42, spread: 1.0, k: ka });
          if (r > meet && r < hit) { for (let q = 0; q < 3; q++) { const v = ((r - meet) * 5 + q / 3) % 1; fx.ring(v * 0.3, mid, y, z, { col: q % 2 ? 0xc08aff : 0x9ae4ff, r: 3.4, dur: 0.3 }); } fx.burst(((r - meet) * 3.2) % 0.45, mid, y, z, { n: 60, col: 0x6ac8ff, col2: 0xe0c8ff, sp: 12, life: 0.45, grav: 12, seed: Math.floor((r - meet) * 3.2 / 0.45) }); fx.glow(mid, y, z, 5 + Math.sin(r * 40), 0xffffff, 0.7); fx.light(mid, y, 3, 0xe0d8ff, 16); } } } }
      // the two cats run in, jump at the face, scratch, and go home
      const pet = [0, 1].map((k) => { const d = k ? -1 : 1, home = k ? [st[1].x + 2.9, 0, 1.6] : [st[0].x - 3.0, 0, 1.6]; let p = home, o = { run: 0, rx: 0 }; const e = (s.pets || []).find((q) => q[1] === k);
        if (e) { const ta = s.real(e[0]), low = e[2], hy = low ? 0.9 : 3.9, X = st[1 - k].x, hit = [X - d * (low ? 0.6 : 1.05), hy, low ? 1.2 : 0.7], u = sm(w(r, ta - 0.6, ta - 0.04)), v = sm(w(r, ta + 0.42, ta + 1.05)); p = [0, 1, 2].map((q) => mix(mix(home[q], hit[q], u), home[q], v)); p[1] = hy * sm(w(u, 0.45, 1)) * (1 - sm(w(v, 0, 0.6))) + Math.sin(u * PI) * 0.7; const air = sm(w(r, ta - 0.3, ta - 0.05)) * (1 - w(r, ta + 0.42, ta + 0.7)); o = { run: r > ta - 0.65 && r < ta + 1.1 ? 1 : 0, rx: (low ? -0.3 : -0.9) * air };
          const a = r - ta, y = low ? 1.3 : 4.8; for (let n = 0; n < 3; n++) for (let q = -1; q < 2; q++) fx.cut(a - n * 0.13, X - d * 0.5 + q * 0.26, y + q * 0.2, 1.3, { r: 1.8, rz: n % 2 ? 0.5 : -0.3, from: n % 2 ? -1.6 : 1.6, sweep: n % 2 ? 2.6 : -2.6, col: k ? 0xffe04a : 0xffb060, wid: 0.13, dur: 0.24, k: 2 }); fx.burst(a, X, y, 0.8, { n: 50, col: k ? 0xffe04a : 0xffb070, col2: 0xffffff, sp: 9, life: 0.5 }); fx.ring(a, X, y, 0.9, { col: k ? 0xffe89a : 0xffd0a0, r: 3, dur: 0.35 }); }
        return { ...o, x: p[0], y: p[1] + ARENA_TOP, z: p[2], ry: k ? PI : 0, scale: 0.95 }; });
      S.pet.forEach((p, k) => p.set(1, t, pet[k]));
      for (const [h, x, y, k, kind] of s.hits || []) { const a = r - s.real(h); if (f < h || a > 1) continue; const col = HITCOL[kind], gr = kind === 'ground'; fx.burst(Math.max(0, a), x, y, 0.6, { n: Math.round(20 + 40 * k), col, col2: 0xffffff, sp: 8 + 7 * k, life: 0.4 + 0.15 * k, size: 0.22 + 0.08 * k, upOnly: gr }); if (k >= 0.8) for (let q = 0; q < (k > 1.5 ? 3 : 1); q++) fx.ring(a - q * 0.08, x, gr ? 0.12 : y, 0.5, { col, r: 3.2 * k + q * 2, flat: gr, dur: 0.45 }); fx.glow(x, y, 0.9, 2 + k * 3 + a * 12, col, cl(1 - a / 0.16) * 0.9); if (a < 0.18) fx.light(x, y, 2, col, (1 - a / 0.18) * 16 * k); if (gr || k > 1.2) { fx.dust(a, x, 0, { r: 2 + k * 2 }); fx.debris(a, x, 0, { n: Math.round(10 * k), sp: 6 + 2 * k }); } }
      if (s.id === 'rise') { const k = w(r, 1.0, 2.0) * (1 - w(r, 2.6, 3.0)); fx.pull(st[0].x, 3.2, 0, { r: 6, n: 130, col: 0xff5a6a, size: 0.32, k }); fx.swirl(st[0].x, 0, 0, { r: 1.9, h: 6, n: 100, col: 0xd01828, col2: 0xffc0b0, k: k * 0.8 }); fx.light(st[0].x, 3, 1, 0xff4a5a, 9 * k); for (let q = 0; q < 40; q++) fx.soft(st[0].x + (fx.rand(q, 1) - 0.4) * 12, fx.rand(q, 2) * 5 + r * 1.2, (fx.rand(q, 3) - 0.4) * 4, 2.6 + r * 1.2, 0.28 * (1 - w(r, 0.1, 1.5)), 0xb0a0a8); }
      if (s.id === 'open') { const a = r - 0.05; fx.dust(a - 0.2, -6, 0, { r: 2 }); fx.dust(a - 0.2, 6, 0, { r: 2 }); }
      this.camera(camera, s, i, r, f, st, S, t);
    }
    // bodies: water around นาย, gravity around เอวา
    if (!s.mega) { const lie = (q) => Math.abs(Math.sin(q.pitch)) > 0.6; if (!lie(st[1])) gravAura(fx, st[1].x, Math.max(0, st[1].air), 0, t, 0.5, 5.5); }
    S.aura[0].update(t, { water: s.mega || t > KO || s.id === 'four' ? 0 : 0.5 }); S.aura[1].update(t, {}); fx.end();
    // ---- HUD
    men.forEach((m, k) => { m.tag.visible = s.id !== 'down' && Math.abs(Math.sin(st[k].pitch)) < 0.6 && !(s.mega && k !== act) && true; m.tag.scale.copy(S.tagS[k]).multiplyScalar(0.8); m.tag.position.y = k ? 8.75 : 7.9; if (!k && (s.id === 'rise' || s.id === 'four') && r < 2.4) m.tag.visible = false; });
    const hp = hpAt(t); [0, 1].forEach((k) => {
      const shown = hp[k]; let trail = hp[k]; for (const e of EVENTS) if (e.who === k && t >= e.t && t < e.t + 0.9) trail = Math.max(trail, mix(hpAt(e.t - 1e-4)[k], hp[k], w(t, e.t + 0.3, e.t + 0.9)));
      const j = EVENTS.reduce((a, e) => (e.who === k && e.amt < 0 && t >= e.t && t < e.t + 0.3 ? 1 - (t - e.t) / 0.3 : a), 0); S.panels[k].draw({ hp: shown, trail, blink: Math.floor(t * 6) % 2 });
      S.panels[k].it.set({ x: (k ? 804 : 276) + Math.sin(t * 90) * 12 * j, y: 1806, opacity: w(t, 0.5, 0.8) });
    });
    // each number pops under the bar of the one who was hit; neighbours in time are stacked
    S.nums.forEach(({ e, it, crit }, n) => { const a = t - e.t, tiny = e.kind === 'ult' || (e.kind === 'heal' && e.amt <= 2 && s.mega === 'พายุดาบ'), dur = tiny ? 0.55 : 1.15, on = a >= 0 && a < dur && !(tiny && e.kind === 'heal'); if (!on) { it.set({ opacity: 0 }); crit?.set({ opacity: 0 }); return; }
      if (tiny) { const q = n * 2.4; it.set({ x: (e.who ? 740 : 340) + Math.cos(q) * 170, y: 1500 + Math.sin(q * 1.7) * 90 - 60 * a, scale: popScale(t, e.t, { dur: 0.16 }), opacity: cl((dur - a) / 0.2), rot: Math.sin(q) * 0.15 }); return; }
      const stack = S.nums.filter((q, m) => m < n && q.e.kind !== 'ult' && q.e.who === e.who && t - q.e.t < 1.15).reduce((a, q) => a + (q.crit ? 1.75 : 1), 0); const hw = it.canvas.width / 2 + 24, x = e.who ? Math.min(830, 1080 - hw) : Math.max(250, hw), y = 1610 - stack * 130 + 30 * a, sc = popScale(t, e.t, { dur: 0.22 }) * (1 + 0.25 * cl(1 - a / 0.12)); it.set({ x, y, scale: sc, opacity: cl((dur - a) / 0.2), rot: (e.who ? 1 : -1) * 0.05 }); crit?.set({ x: e.who ? 800 : 280, y: y - 118, scale: popScale(t, e.t + 0.05, { dur: 0.25 }), opacity: cl((dur - a) / 0.2), rot: -0.06 }); });
    S.notes.forEach(({ t: t0, dur, who, it, mega }) => it.set({ x: mega ? 540 : who ? 760 : 320, y: 1290, scale: Math.min(1, 620 / it.canvas.width) * popScale(t, t0, { dur: 0.25, tOut: t0 + dur }), opacity: t >= t0 && t < t0 + dur + 0.3 ? 1 : 0 }));
    S.go.set({ scale: popScale(t, 0.1, { dur: 0.3, tOut: 0.85 }), opacity: t < 1.2 ? 1 : 0, rot: -0.06 });
    LOW.forEach(([id, o, , who, dur = 0.95, x], q) => { const t9 = CUES.fight.find((c) => c.id === id).t + o; S.lowHp[q].set({ x: x ?? (who ? 700 : 390), scale: popScale(t, t9, { dur: 0.3, tOut: t9 + dur }) * (1 + 0.04 * Math.sin(t * 16)), opacity: t > t9 - 0.1 && t < t9 + dur + 0.2 ? 1 : 0, rot: -0.05 }); });
    S.ko.set({ scale: popScale(t, KO + 0.75, { dur: 0.35 }), opacity: t > KO + 0.6 ? 1 : 0, rot: -0.06 });
    S.subs(t);
  },

  // links: a gliding camera that keeps both fighters in the portrait frame, with its own angle for every link
  camera(camera, s, i, r, f, st, S, t) {
    const T = S.tracks[i], c = s.cam; let mx = 0, my = 0, gap = 0; for (let k = -5; k <= 5; k++) { const q = s.W.fight(cl(r + k * 0.06, 0, s.d)), a = T[0](q), b = T[1](q); mx += (a.x + b.x) / 2 / 11; my += Math.max(0, a.air, b.air) / 11; gap += Math.abs(a.x - b.x) / 11; }
    let dist = 13.2 + cl(gap - 3.5, 0, 11) * 1.5, yaw = (c.yaw || 0) + 0.12 * Math.sin(r * 0.9), y = 3.6, ly = 4.0, x = mx, fov = 54, roll = Math.sin(r * 1.1) * 0.025;
    if (c.beams) { const k = sm(w(r, 0.3, 0.8)), v = sm(w(r, 1.2, 1.9)); dist = mix(dist, 25.5, k); yaw = (c.flip ? -1 : 1) * mix(0.25, -0.3, sm(w(r, 0, 2.9))); y = mix(y, 2.0, k); ly = mix(ly, 5.0, k); x = mix(x, 0.3 + 0.9 * v, k); fov = 56; }
    if (c.low) { const k = sm(w(f, 0, 2.4)), v = sm(w(f, c.low, c.low + 0.7)), L2 = [st[0].x + mix(1.0, 0.5, k), mix(15, 11, k), mix(0.75, 0.45, k), 1.4, mix(2.8, 3.6, k)]; if (s.id === 'four') { const q2 = sm(w(r, 1.5, 2.6)); L2[0] = mix(L2[0], -0.6, q2); L2[1] = mix(L2[1], 26, q2); L2[2] = mix(L2[2], 0.3, q2); L2[4] = mix(L2[4], 4.2, q2); } x = mix(L2[0], x, v); dist = mix(L2[1], dist, v); yaw = mix(L2[2], yaw, v); y = mix(L2[3], y, v); ly = mix(L2[4], ly, v); }   // นาย on the ground, getting up
    if (c.down) { const u = sm(cl(r / s.d)); x = mix(-0.9, -0.5, u); dist = mix(23, 21.5, u); yaw = mix(-0.45, -0.3, u); y = 1.4; ly = 4.6; }
    let q = 0; for (const [h, , , k] of s.hits || []) { const a = r - s.real(h); if (a >= 0 && a < 0.5) q += k * (1 - a / 0.5) ** 2 * 0.22; }
    camera.position.set(x + Math.sin(yaw) * dist + Math.sin(t * 83) * q, y + my * 0.6 + Math.cos(t * 71) * q, Math.cos(yaw) * dist); camera.lookAt(x + Math.sin(t * 67) * q * 0.5, ly + my * 0.7, 0); camera.rotateZ(roll); camera.fov = fov; camera.near = 0.1; camera.far = 900; camera.updateProjectionMatrix();
  },
};
const PI = Math.PI, on01 = (t, a, b, e = 0.2) => cl((t - a) / e + 1e-3) * cl((b - t) / e);
