// Proves the clip shows the real battle: every hit/dodge/block in timeline.js must equal roll.json, per side and in order.
import fs from 'fs'; import { EVENTS, WHEEL, FIGHT } from './timeline.js';
const roll = JSON.parse(fs.readFileSync(new URL('../../../episodes/2026-12-22_spin_battle_sundaysunthai/roll.json', import.meta.url)));
const V = roll.names[0], K = { weapon: { v: 'arrow', r: 'bash' }, power: { v: 'beam', r: 'beam' }, pet: { v: 'peck', r: 'tongue' }, ult: { v: 'bomb', r: 'bomb' } };
const log = roll.battle.log.filter((e) => ['hit', 'dodge', 'block'].includes(e.t)).map((e) => { const a = (e.t === 'hit' ? e.who : e.from) === V ? 'v' : 'r'; return { a, k: K[e.kind][a], ...(e.t === 'hit' ? { dmg: e.dmg, hp: e.hpLeft, crit: +!!e.crit } : { miss: e.t }) }; });
const f = (x) => [x.a, x.k, x.miss || `${x.dmg}->${x.hp}${x.crit ? '!' : ''}`].join(' ');
let bad = 0; for (const s of ['v', 'r']) { const A = log.filter((e) => e.a === s).map(f), B = EVENTS.filter((e) => e.a === s).map(f); for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) { bad++; console.log('DIFF', s, i, A[i], '|', B[i]); } }
for (let i = 1; i < EVENTS.length; i++) if (EVENTS[i].t < EVENTS[i - 1].t) { bad++; console.log('ORDER', i); }
console.log(bad ? `${bad} problems` : `OK: ${EVENTS.length} events match roll.json (${log.length} in log)`, '| wheel', WHEEL.duration.toFixed(2), 's, fight', FIGHT.duration.toFixed(2), 's');
process.exit(bad ? 1 : 0);
