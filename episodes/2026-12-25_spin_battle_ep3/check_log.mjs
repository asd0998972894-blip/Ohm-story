// Checks that the fight animation shows exactly what the real roll says: node episodes/2026-12-25_spin_battle_ep3/check_log.mjs
import fs from 'node:fs';
const dir = new URL('.', import.meta.url).pathname, eng = dir + '../../engine/episodes/spin_battle_ep3/';
const roll = JSON.parse(fs.readFileSync(dir + 'roll.json')), log = roll.battle.log;
const pick = (f, re) => fs.readFileSync(eng + f, 'utf8').match(re)[1];
const shown = eval(pick('fight.js', /EVENTS = (\[[\s\S]*?\n\]);/)), rounds = eval(pick('wheel_split.js', /ROUNDS = (\[[\s\S]*?\n\]);/));
const who = (n) => (n === 'เรด' ? 'red' : 'you'), real = [];
for (const e of log) {
  if (e.t === 'hit') real.push([who(e.to), -e.dmg, e.hpLeft]); else if (e.t === 'poison') real.push([who(e.who), -e.dmg, e.hpLeft]); else if (e.t === 'heal') real.push([who(e.who), e.amount, null]);
}
let bad = 0; const max = { red: roll.battle.maxHp['เรด'], you: roll.battle.maxHp['วิน'] }, hp = { ...max };
if (real.length !== shown.length) { bad++; console.log('event count', real.length, shown.length); }
real.forEach(([w, amt, left], i) => { const s = shown[i]; hp[w] = Math.max(0, Math.min(max[w], hp[w] + s[2])); if (s[1] !== w || s[2] !== amt || (left !== null && hp[w] !== left) || (i && s[0] <= shown[i - 1][0])) { bad++; console.log('MISMATCH', i, [w, amt, left], s, hp[w]); } });
const f = JSON.stringify(roll.fighters ?? roll.battle.fighters ?? roll); 
const idx = (name) => (roll.fighters || []).find((x) => x.name === name)?.picks.map((p) => p.index);
const R = idx('เรด'), V = idx('วิน'); console.log('roll slots  red', R, ' viewer', V, '\nshown slots red', rounds.map((r) => r.red.slot), ' viewer', rounds.map((r) => r.ohm.slot));
if (R && V) rounds.forEach((r, k) => { if (r.red.slot !== R[k] || r.ohm.slot !== V[k]) { bad++; console.log('WHEEL MISMATCH', k); } }); else { bad++; console.log('no slot indexes in roll.json; keys:', Object.keys(roll)); }
// the one dodge of the log (eagle, round 2) must sit between the drain heal of round 2 and the first hit of round 3
const dodges = log.filter((e) => e.t === 'dodge'), D = +pick('fight.js', /const DODGE = ([\d.]+)/), RA = eval(pick('fight.js', /ROUND_AT = (\[.*?\]);/));
let n = 0, before = 0, rd = 0; for (const e of log) { if (e.t === 'round') rd = e.n; if (e.t === 'dodge') { before = n; if (!(shown[before - 1][0] < D && D < shown[before][0] && RA[rd - 1] < D && D < RA[rd])) { bad++; console.log('DODGE MISPLACED', D); } } else if (['hit', 'heal', 'poison'].includes(e.t)) { if (!(shown[n][0] >= RA[rd - 1] && (rd >= RA.length || shown[n][0] < RA[rd]))) { bad++; console.log('WRONG ROUND', rd, shown[n]); } n++; } }
if (dodges.length !== 1 || RA.length !== roll.battle.rounds) { bad++; console.log('dodges', dodges.length, 'rounds', RA.length, roll.battle.rounds); }
console.log(bad ? `${bad} problem(s)` : `OK: ${real.length} hits/heals and 10 wheel results match roll.json (final HP red ${hp.red}, viewer ${hp.you}, winner ${roll.battle.winner ?? '?'})`);
process.exit(bad ? 1 : 0);
