// Checks fight_data.js against the real roll: same numbers, same order, same health after every hit. Also prints the time line.
//   node episodes/spin_battle_ss1_r1m2/check.mjs
import fs from 'fs';
import { EVENTS, SEGS, DURATION, NAMES } from './fight_data.js';
import { CUES } from './vo_cues.js';
const R = JSON.parse(fs.readFileSync(new URL('../../../episodes/2026-12-29_spin_battle_viewers8/R1M2/roll.json', import.meta.url)));
const log = R.battle.log.filter((e) => ['hit', 'poison', 'recoil', 'awaken'].includes(e.t)).map((e) => ({ who: NAMES.indexOf(e.t === 'hit' ? e.to : e.who), amt: e.t === 'awaken' ? e.heal : -e.dmg, crit: !!e.crit, left: e.hpLeft }));
let bad = 0; if (log.length !== EVENTS.length) { bad++; console.log('count', log.length, EVENTS.length); }
log.forEach((l, i) => { const e = EVENTS[i]; if (!e || e.who !== l.who || e.amt !== l.amt || e.crit !== l.crit || (l.left != null && e.hp[l.who] !== l.left)) { bad++; console.log('DIFF', i, l, e); } });
for (const s of SEGS) console.log(s.t0.toFixed(2).padStart(6), (s.mega || s.id).padEnd(14), s.d.toFixed(2));
for (const [k, L] of Object.entries(CUES)) L.forEach((c, i) => { const n = L[i + 1]; if (n && c.t + c.d > n.t + 0.02) { bad++; console.log('VOICE OVERLAP', k, c.id, n.id, (c.t + c.d - n.t).toFixed(2)); } else if (k === 'fight') console.log(c.id, c.t.toFixed(2), 'gap after', n ? (n.t - c.t - c.d).toFixed(2) : '-'); });
console.log('fight', DURATION.toFixed(2), 's  events', EVENTS.length, 'final hp', EVENTS.at(-1).hp.join('/'), bad ? 'FAIL ' + bad : 'OK matches roll.json');
process.exit(bad ? 1 : 0);
