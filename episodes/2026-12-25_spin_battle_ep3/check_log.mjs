// Checks that the fight animation shows exactly what the real roll says: node episodes/2026-12-25_spin_battle_ep3/check_log.mjs
import fs from 'node:fs';
const dir = new URL('.', import.meta.url).pathname, eng = dir + '../../engine/episodes/spin_battle_ep3/', NAME = 'winning';
const roll = JSON.parse(fs.readFileSync(dir + 'roll.json')), log = roll.battle.log;
const pick = (f, re) => fs.readFileSync(eng + f, 'utf8').match(re)[1];
const shown = eval(pick('fight.js', /EVENTS = (\[[\s\S]*?\n\]);/)), rounds = eval(pick('wheel_split.js', /ROUNDS = (\[[\s\S]*?\n\]);/)), roundAt = eval(pick('fight.js', /ROUND_AT = (\[.*?\]);/));
const who = (n) => (n === 'เรด' ? 'red' : 'you'), real = []; let rd = 0;
for (const e of log) { if (e.t === 'round') rd = e.n; if (e.t === 'hit') real.push([who(e.to), -e.dmg, e.hpLeft, rd]); else if (e.t === 'heal') real.push([who(e.who), e.amount, null, rd]); }
let bad = 0; const max = { red: roll.battle.maxHp['เรด'], you: roll.battle.maxHp[NAME] }, hp = { ...max };
if (real.length !== shown.length) { bad++; console.log('event count', real.length, shown.length); }
if (roundAt.length !== roll.battle.rounds) { bad++; console.log('round count', roundAt.length); }
real.forEach(([w, amt, left, n], i) => { const s = shown[i]; hp[w] = Math.max(0, Math.min(max[w], hp[w] + s[2])); const inRound = s[0] >= roundAt[n - 1] && s[0] < (roundAt[n] ?? 99);
  if (s[1] !== w || s[2] !== amt || (left !== null && hp[w] !== left) || (i && s[0] <= shown[i - 1][0]) || !inRound) { bad++; console.log('MISMATCH', i, 'round', n, [w, amt, left], s, hp[w]); } });
const idx = (name) => roll.fighters.find((x) => x.name === name).picks.map((p) => p.index), R = idx('เรด'), V = idx(NAME);
rounds.forEach((r, k) => { if (r.red.slot !== R[k] || r.ohm.slot !== V[k]) { bad++; console.log('WHEEL MISMATCH', k); } });
console.log(bad ? `${bad} problem(s)` : `OK: ${real.length} hits/heals in ${roundAt.length} rounds and 10 wheel results match roll.json (final HP red ${hp.red}, viewer ${hp.you}, winner ${roll.battle.winner})`);
process.exit(bad ? 1 : 0);
