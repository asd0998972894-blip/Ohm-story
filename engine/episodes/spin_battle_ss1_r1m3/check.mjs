// Checks fight_data.js against the real roll: same numbers, same order, same health after every hit; also the wheel slots, voice lengths and overlaps.
//   node episodes/spin_battle_ss1_r1m3/check.mjs
import fs from 'fs';
import { execFileSync } from 'child_process';
import { EVENTS, SEGS, DURATION, NAMES, MAX } from './fight_data.js';
import { CUES } from './vo_cues.js';
const EP = new URL('../../../episodes/2026-12-29_spin_battle_viewers8/R1M3/', import.meta.url);
const R = JSON.parse(fs.readFileSync(new URL('roll.json', EP)));
let bad = 0; const no = (...a) => { bad++; console.log(...a); }, L0 = R.battle.log;
const log = L0.flatMap((e, i) => { if (!['hit', 'burn', 'reflect', 'heal'].includes(e.t)) return []; const st = L0[i + 1]?.t === 'laststand'; return [{ who: NAMES.indexOf(e.to ?? e.who), amt: e.t === 'heal' ? e.amount : -e.dmg, crit: !!e.crit, left: st ? 1 : e.hpLeft, kind: e.t === 'hit' ? (e.kind === 'power' ? e.el : e.kind) : e.t }]; });
if (log.length !== EVENTS.length) no('count', log.length, EVENTS.length);
log.forEach((l, i) => { const e = EVENTS[i]; if (!e || e.who !== l.who || e.amt !== l.amt || e.crit !== l.crit || e.kind !== l.kind || (l.left != null && e.hp[l.who] !== l.left)) no('DIFF', i, l, e); });
R.fighters.forEach((f, i) => { if (f.name !== NAMES[i]) no('NAME', f.name); }); console.log('start hp', MAX.join('/'));
const src = fs.readFileSync(new URL('wheel.js', import.meta.url), 'utf8'), slots = [...src.matchAll(/\{ w: (\d), phu: \{ slot: (\d)[^}]*\},\s+bb: \{ slot: (\d)/g)].map((m) => [+m[2], +m[3]]);
R.fighters.forEach((f, i) => f.picks.forEach((p, k) => { if (slots[k]?.[i] !== p.index) no('WHEEL SLOT', f.name, k + 1, slots[k]?.[i], p.index); }));
for (const s of SEGS) console.log(s.t0.toFixed(2).padStart(6), (s.key || s.mega || s.id).padEnd(14), s.d.toFixed(2));
for (const [k, L] of Object.entries(CUES)) L.forEach((c, i) => { const n = L[i + 1], f = new URL(`audio/vo_proc/${c.id}.wav`, EP);
  if (fs.existsSync(f)) { const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f.pathname]); if (Math.abs(d - c.d) > 0.02) no('VOICE LENGTH', c.id, c.d, d.toFixed(2)); } else no('NO VOICE FILE', c.id);
  if (n && c.t + c.d > n.t + 0.02) no('VOICE OVERLAP', k, c.id, n.id, (c.t + c.d - n.t).toFixed(2)); else if (k === 'fight') console.log(c.id, c.t.toFixed(2), 'gap after', n ? (n.t - c.t - c.d).toFixed(2) : '-'); });
console.log('fight', DURATION.toFixed(2), 's  events', EVENTS.length, 'final hp', EVENTS.at(-1).hp.join('/'), bad ? 'FAIL ' + bad : 'OK matches roll.json');
process.exit(bad ? 1 : 0);
