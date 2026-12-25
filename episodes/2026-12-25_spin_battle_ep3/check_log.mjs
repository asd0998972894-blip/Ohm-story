// Checks that the animation shows exactly what the real roll says: node episodes/2026-12-25_spin_battle_ep3/check_log.mjs
import fs from 'node:fs';
import { EVENTS, ROUNDS, MAX } from '../../engine/episodes/spin_battle_ep3/beats.js';
const roll = JSON.parse(fs.readFileSync(new URL('./roll.json', import.meta.url))), who = (n) => (n === 'เรด' ? 'red' : 'you'), V = roll.viewer;
const KIND = { weapon: ['weapon'], pet: ['pet'], power: ['water', 'bolt'], ult: ['ultR', 'ultY'] };
const real = roll.battle.log.filter((e) => e.t === 'hit'), other = roll.battle.log.filter((e) => ['poison', 'heal', 'slip', 'revive'].includes(e.t));
let bad = 0; const no = (...a) => { bad++; console.log('MISMATCH', ...a); }, hp = { ...MAX };
if (MAX.red !== roll.battle.maxHp['เรด'] || MAX.you !== roll.battle.maxHp[V]) no('max HP');
if (other.length) no('events that are not shown', other);
if (real.length !== EVENTS.length) no('event count', real.length, EVENTS.length);
real.forEach((e, i) => { const s = EVENTS[i]; hp[s[1]] = Math.max(0, hp[s[1]] + s[2]); if (s[1] !== who(e.to) || s[2] !== -e.dmg || hp[s[1]] !== e.hpLeft || (i && s[0] <= EVENTS[i - 1][0]) || (KIND[e.kind] && !KIND[e.kind].includes(s[3]))) no(i, e, s, hp); });
const idx = (n) => roll.fighters.find((f) => f.name === n).picks.map((p) => p.index), R = idx('เรด'), Y = idx(V);
ROUNDS.forEach((r, k) => { if (r.red.slot !== R[k] || r.you.slot !== Y[k]) no('wheel', k); });
console.log(bad ? `${bad} problem(s)` : `OK: ${real.length} hits and 10 wheel results match roll.json (final HP red ${hp.red}, viewer ${hp.you}, winner ${roll.battle.winner})`);
process.exit(bad ? 1 : 0);
