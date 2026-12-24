/* FLAT STYLE — measures the movement of a fight without drawing it.
 *   node check.mjs fight.js [list]          several files: a.js,b.js      SC=id: only that scene
 * feet     a foot that stands on the floor in two drawings in a row must not move (unless the fighter is pushed or brakes: `slide`, or was hit)
 * still    drawings on which a fighter hardly moves (longest run)
 * contact  distance between the joint that hits and the point it is meant to hit
 * floor    a joint under the floor line */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); for (const f of ['core', 'poses', 'cast', 'heroes', 'foes', 'fx', 'places', 'city', 'worlds', 'powers', 'moves']) vm.runInThisContext(fs.readFileSync(path.join(here, f + '.js'), 'utf8'), { filename: f + '.js' });
const [, , file, list] = process.argv; for (const one of file.split(',')) vm.runInThisContext(fs.readFileSync(one, 'utf8'), { filename: path.basename(one) });
const Q = globalThis.Flat, B = Q.B, JN = ['P', 'C', 'S', 'H', 'eR', 'eL', 'hR', 'hL', 'kR', 'kL', 'aR', 'aL'], MEANT = new Set(['h', 'x', 'xk']);
for (const s of Q.scenes.filter((q) => !process.env.SC || q.id === process.env.SC)) { console.log(`${s.id}: ${s.len} drawings`);
  for (const id in s.actors) { const A = s.actors[id], F = A.F, z = A.s, runs = []; let cur = null, stand = 0, slip = 0, still = 0, best = [0, 0], mv = 0, n = 0;
    for (let d = 1; d < s.len; d++) { const t = s.warp[d]; if (t < A.show[0] || t >= A.show[1]) continue; const st = t - s.warp[d - 1] < 0.5; const a = F[d], b = F[d - 1]; let m = 0; for (const j of JN) m += Math.hypot(a[j][0] - b[j][0], a[j][1] - b[j][1]) / JN.length; if (!st) { mv += m; n++; } if (m < 2.2 && !st) { still++; if (still > best[0]) best = [still, d]; } else still = 0; if (st) continue;
      const k = A.seg(t), free = k.o.slide || MEANT.has(k.e); let worst = 0;
      for (const q of ['aR', 'aL']) if (a[q][1] > -B.AH * z - 6 && b[q][1] > -B.AH * z - 6) { stand++; const v = Math.abs(a[q][0] - b[q][0]); if (v > 7 && !free) { slip++; worst = Math.max(worst, v); } }
      if (worst) { if (cur && d - cur.z <= 1) { cur.z = d; cur.v = Math.max(cur.v, worst); cur.k.add(k.name); } else runs.push((cur = { a: d, z: d, v: worst, k: new Set([k.name]) })); } }
    console.log(`  ${id.padEnd(6)} moves ${(mv / n).toFixed(0)} per drawing · longest nearly still ${best[0]} (until ${best[1]}) · feet standing ${stand}, of these sliding ${slip} (${(slip / Math.max(1, stand) * 100).toFixed(1)} %)`);
    if (list) console.log('    ' + runs.filter((r) => r.v > 14).map((r) => `${r.a}-${r.z} ${Math.round(r.v)} ${[...r.k].join('/')}`).join(' | ')); }
  let worst = [0, '']; const E = []; for (const id in s.actors) { const A = s.actors[id]; for (const k of A.keys) if (k.by && k.aim) { const p = A.at(k.d)[k.by], e = Math.hypot(p[0] - k.aim[0], p[1] - k.aim[1]); E.push(e); if (e > worst[0]) worst = [e, `${id} ${k.name} at ${s.real(k.d)}`]; if (list && e > 14) console.log(`    ${id} ${k.name} at ${s.real(k.d)}: ${k.by} is ${e.toFixed(0)} from ${k.o.hit.to}`); } } E.sort((a, b) => a - b); if (E.length) console.log(`  contacts ${E.length}: middle error ${E[E.length >> 1].toFixed(1)}, worst ${worst[0].toFixed(0)} (${worst[1]})`);
  let low = [0, '']; for (const id in s.actors) { const A = s.actors[id]; for (let d = 0; d < s.len; d++) { const t = s.warp[d]; if (t < A.show[0] || t >= A.show[1]) continue; for (const j of JN) { const r = (j[0] === 'a' ? B.AH : j === 'H' ? B.HR : j[0] === 'h' || j[0] === 'e' ? 20 : B.LW / 2) * A.s, y = A.F[d][j][1] + r; if (y > low[0]) low = [y, `${id} ${j} at ${d}`]; } } } console.log(`  under the floor: worst ${low[0].toFixed(0)} (${low[1]})`); }
