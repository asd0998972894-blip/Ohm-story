// Skills for Spin Battle: one move for every slot of every wheel, plus the 10 secret skills. See formats/spin_battle/FORMAT.md
//   const E = createSkillStage(scene, { A, B, floor, makeClone });      two fighters, any models
//   E.draw(label, f, { x0, dir })                                      whole moment f (seconds) of a skill: poses, models, effects
//   SKILLS[label] = { name, wheel, d, A, B, hits, fx, ... }            keys can also be spliced into a longer brawl track
import * as THREE from 'three';
import { brawlTrack, applyBrawl, timeWarp } from '../brawl.js';
import { handOf } from '../forms.js';
import { createFx } from './fx.js';
import { RACES, WEAPONS, PETS, PROPS } from './kits.js';
import { SKILLS } from './defs.js';
export { SKILLS };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const warpOf = (s) => timeWarp({ stops: [...(s.hits || []).filter((h) => h[3] >= 0.9 && h[0] < s.d).map((h) => [h[0], h[3] >= 1.5 ? 0.12 : 0.06]).filter((h, i, L) => !i || h[0] - L[i - 1][0] > 0.12)], slow: s.slow || [], end: s.d });

// a body only sinks below standing height as far as it is lying down (feet never go through the floor)
const onFloor = (tr) => (f) => { const s = tr(f); return { ...s, air: Math.max(s.air, -1.78 * Math.abs(Math.sin(s.pitch))) }; };

export function createSkillStage(scene, { A, B, floor = 0.3, makeClone = null, keys = (label, who, K) => K, budget } = {}) {   // keys: lets a caller add to the key tracks (mega.js), budget: see createFx
  const group = new THREE.Group(); scene.add(group); const fx = createFx(group, budget), F = { A, B }, tracks = {}, kits = {}, v = new THREE.Vector3(), clones = [];
  const make = { race: (n) => RACES[n](A), weapon: (n) => WEAPONS[n](A), pet: (n) => PETS[n.split('#')[0]](group), prop: (n) => PROPS[n.split('#')[0]](group, n.endsWith('#lava') ? { col: 0xff4a10, core: 0xffc040, hilt: 0x4a2a24 } : undefined) };
  const env = {
    fx, A, B, group,
    race: (n, k, t, o) => kit('race', n).set(k, t, o), weapon: (n, k, t, o) => kit('weapon', n).set(k, t, o), pet: (n, k, t, o) => kit('pet', n).set(k, t, o), prop: (n, k, t, o) => kit('prop', n).set(k, t, o),
    hand: (who, side = 'R', out = 0.3, fwd = 0) => { const h = handOf(F[who], side); h.updateWorldMatrix(true, false); h.localToWorld(v.set(0, -out, fwd)); group.worldToLocal(v); return [v.x, v.y, v.z]; },   // `out` = distance past the wrist along the arm
    clone(i, st, look = 'angry') { if (!makeClone) return; while (clones.length <= i) { const c = makeClone(); scene.add(c.root); clones.push(c); } const c = clones[i]; c.root.visible = true; applyBrawl(c, world(st), floor); c.setExpression(look, false); },
    stateA: (f) => tracks[cur].a(f), stateB: (f) => tracks[cur].b(f), show(who, on) { F[who].root.visible = on; }, dim: 0,
  };
  let cur = null, x0 = 0, dir = 1;
  function kit(kind, n) { const id = kind + ':' + n; return kits[id] || (kits[id] = make[kind](n)); }
  const world = (s) => (dir > 0 ? { ...s, x: s.x + x0 } : { ...s, x: x0 - s.x, z: -s.z, yaw: s.yaw + Math.PI });
  const trackOf = (label) => tracks[label] || (tracks[label] = { a: onFloor(brawlTrack(keys(label, 'A', SKILLS[label].A), { seed: 1 })), b: onFloor(brawlTrack(keys(label, 'B', SKILLS[label].B), { seed: 2 })) });
  return {
    env, fx, group, track: trackOf, warp: (label) => warpOf(SKILLS[label]),
    // f = skill time (already warped), t = clip time (keeps idle motion alive during a hit-stop)
    draw(label, f, { x = 0, d = 1, t = f } = {}) {
      const s = SKILLS[label]; cur = label; x0 = x; dir = d; group.position.set(x, floor, 0); group.rotation.y = d > 0 ? 0 : Math.PI; group.updateMatrixWorld(true);
      const T = trackOf(label), a = T.a(f), b = T.b(f); A.root.visible = B.root.visible = true; clones.forEach((c) => { c.root.visible = false; }); Object.values(kits).forEach((k) => k.set(0, t)); env.dim = 0;
      applyBrawl(A, world(a), floor); applyBrawl(B, world(b), floor); A.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true);
      const hurt = (s.hits || []).some((h) => f >= h[0] && f < h[0] + 0.35 && h[4] !== 'guardA' && h[4] !== 'ground'), down = Math.abs(b.pitch) > 1.3;
      A.setExpression(s.faceA?.(f) || 'angry', false); B.setExpression(hurt ? 'surprised' : down ? 'sad' : s.faceB?.(f) || 'determined', down);
      const q = Math.max(0, f); fx.begin(q); s.fx?.(q, env, { a, b, t });   // f < 0 = the casting moment before the skill starts
      for (const [h, hx, hy, k, kind = 'hit', col = s.col || 0xffe0a0] of s.hits || []) {
        const g = f - h; if (g < 0 || g > 1) continue; const gr = kind === 'ground', soft = kind === 'guardA' || kind === 'block', hue = soft ? 0xbfe8ff : col, w = cl(k, 0, 2);
        fx.burst(g, hx, gr ? 0.3 : hy, 0.6, { n: Math.round(14 + 34 * w), col: hue, col2: 0xffffff, sp: 8 + 7 * w, life: 0.35 + 0.15 * w, size: 0.2 + 0.08 * w, upOnly: gr, seed: Math.round(h * 100) });
        if (k >= 0.6) fx.ring(g, hx, gr ? 0.1 : hy, gr ? 0 : 0.6, { col: hue, r: 2.2 * w + 0.8, flat: gr, dur: 0.35 + w * 0.1 }); fx.glow(hx, gr ? 0.5 : hy, 0.9, 2 + w * 2.6 + g * 12, hue, cl(1 - g / 0.14) * 0.85); if (g < 0.16) fx.light(hx, hy, 2, hue, (1 - g / 0.16) * 14 * w); if (gr || k >= 1.3) fx.dust(g, hx, 0, { r: 1.6 + w * 1.7 });
      }
      fx.end(); return { a, b, dim: env.dim };
    },
    // follow camera that fits both fighters (portrait). Returns { x, y, dist, sx, sy } in world space
    camera(label, f, realF) {
      const s = SKILLS[label], T = trackOf(label), W = warpOf(s); let mx = 0, my = 0, w = 0; for (let i = -5; i <= 5; i++) { const q = W.fight(cl(realF + i * 0.05, 0, W.duration)), a = T.a(q), b = T.b(q), c = s.cam?.(q) || {}; mx += c.x ?? (a.x + b.x) / 2; my += c.y ?? Math.max(0, a.air, b.air) * 0.45; w += Math.max(c.dist ?? 0, 14.4 + Math.min(7.4, Math.max(0, Math.abs(a.x - b.x) - 3.8) * 1.15)); }
      let sx = 0, sy = 0; (s.hits || []).forEach((h) => { const g = realF - W.real(h[0]); if (f >= h[0] && g < 0.45) { const k = (1 - Math.max(0, g) / 0.45) ** 2 * 0.2 * h[3]; sx += Math.sin(realF * 83 + h[0]) * k; sy += Math.cos(realF * 71 + h[0]) * k; } });
      return { x: x0 + (dir * mx) / 11, y: my / 11, dist: w / 11, sx, sy };
    },
  };
}
