/* where is everybody: positions of the fighters every n drawings, and who stands inside whom (staging check).
 *   node where.mjs scene.js [scene id] [step] [ids]          x of every visible fighter; *AB = closer than 150 to each other at the same depth and not fighting */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [, , file, id, step = '10', ids] = process.argv;
globalThis.window = undefined; for (const n of ['core', 'poses', 'cast', 'heroes', 'foes', 'fx', 'places', 'city', 'worlds', 'powers', 'moves']) vm.runInThisContext(fs.readFileSync(path.join(here, n + '.js'), 'utf8'));
for (const f of file.split(',')) vm.runInThisContext(fs.readFileSync(f, 'utf8'));
const Q = globalThis.Flat, s = Q.scenes.concat(Q.hidden).find((q) => !id || q.id === id), A = Object.values(s.actors).filter((a) => !ids || ids.split(',').includes(a.id));
console.log(s.id, 'd0', s.d0, 'len', s.len, 'stops', JSON.stringify(s.stops)); const n = (v, w) => String(Math.round(v)).padStart(w); console.log('  d  time  cam        ' + A.map((a) => a.id.slice(0, 6).padStart(7)).join(''));
for (let d = 0; d < s.len; d += +step) { const c = s.C[d], vis = (a) => !a.o.show || (s.warp[d] >= a.o.show[0] && s.warp[d] <= a.o.show[1]); const T = A.filter(vis), bad = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const p = T[i].F[d], q = T[j].F[d]; if (Math.abs((T[i].o.q || 0) - (T[j].o.q || 0)) < 0.12 && Math.abs(p.C[0] - q.C[0]) < 150 && Math.abs(p.C[1] - q.C[1]) < 250) bad.push(T[i].id.slice(0, 2) + T[j].id.slice(0, 2)); }
  console.log(n(d, 4), n(s.warp[d], 4), (c ? `${n(c.x, 6)} ${c.z.toFixed(2)}` : '           '), A.map((a) => (vis(a) ? n(a.F[d].C[0], 7) : '      .')).join(''), bad.length ? ' *' + bad.join(' ') : ''); }
