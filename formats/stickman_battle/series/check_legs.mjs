// Do the legs really step? Counts, for every fighter of an episode page:
//   frozen : frames in which the body travels (over 220 units/s) while no leg bone turns (under 90 degrees/s)
//   sliding: a foot that stands on the floor and still moves (over 200 units/s), planned skids are listed apart
//   node formats/stickman_battle/series/check_legs.mjs <episode.html>
// One frame of "sliding" at the moment a foot lands is normal. Exit code 1 when more than 5 % is frozen.
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const browser = await pw.chromium.launch(), page = await browser.newPage();
page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(path.resolve(process.argv[2])).href); await page.waitForFunction(() => typeof window.renderFrame === 'function');
const rows = await page.evaluate(() => {
  const X = window.Series, dt = 1 / 60, out = [];
  for (const sc of X.scenes) for (const id in sc.actors) {
    const A = sc.actors[id], T = sc.t1 - sc.t0, show = A.show || [0, 1e9], skids = (A.trk && A.trk.skids) || [], r = { scene: sc.id, id, moving: 0, frozen: 0, slide: 0, skid: 0, when: [] };
    const at = (t) => { const w = sc.J(id, t), p = w.st.pose; return { x: w.P[0] / A.s, foot: [w.aR, w.aL].map((q) => [q[0] / A.s, q[1] / A.s]), bone: [...p.legR, ...p.legL] }; };
    for (let t = Math.max(0, show[0]); t < Math.min(T, show[1]) - dt; t += dt) {
      const u = sc.warp(t), v = sc.warp(t + dt); if (v - u < dt * 0.5 || A.cuts.some((q) => q > u && q <= v + 1e-6)) continue;      // hit-stop or a cut
      const a = at(t), b = at(t + dt), moving = Math.abs(b.x - a.x) / dt > 220, turn = Math.max(...a.bone.map((q, i) => Math.abs(b.bone[i] - q))) / dt;
      if (moving) { r.moving++; if (turn < 90) { r.frozen++; r.when.push(`frozen ${(sc.t0 + t).toFixed(2)}`); } }
      a.foot.forEach((q, i) => { const n = b.foot[i], d = n[0] - q[0]; if (q[1] < -17 || n[1] < -17 || Math.abs(d) / dt < 200) return; if (skids.some((k) => v >= k[0] - 0.02 && u <= k[1] + 0.02)) r.skid++; else { r.slide++; r.when.push(`${'RL'[i]} slides ${(sc.t0 + t).toFixed(2)} (${Math.round(d)})`); } });
    }
    out.push(r);
  }
  return out;
});
await browser.close();
const sum = { moving: 0, frozen: 0, slide: 0, skid: 0 };
for (const r of rows) { for (const k in sum) sum[k] += r[k]; if (r.moving || r.slide) console.log(`${r.scene.padEnd(4)}${r.id.padEnd(9)} moving ${String(r.moving).padStart(4)} | frozen ${String(r.frozen).padStart(3)} | sliding ${String(r.slide).padStart(3)} | in a skid ${String(r.skid).padStart(3)}${r.when.length ? ' | ' + r.when.slice(0, 8).join(', ') + (r.when.length > 8 ? ' ...' : '') : ''}`); }
const pct = sum.moving ? 100 * sum.frozen / sum.moving : 0; if (pct > 5) process.exitCode = 1;
console.log(`TOTAL: body moves in ${sum.moving} frames, legs frozen in ${sum.frozen} of them (${pct.toFixed(1)} %), sliding foot-frames ${sum.slide}, in planned skids ${sum.skid}`);
