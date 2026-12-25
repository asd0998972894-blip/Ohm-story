// Checks that the animation shows exactly what the real roll says: node episodes/2026-12-25_spin_battle_tee/check_log.mjs
import fs from 'node:fs';
import { ACTS, ROUNDS, MAX } from '../../engine/episodes/spin_battle_tee/beats.js';
const roll = JSON.parse(fs.readFileSync(new URL('./roll.json', import.meta.url))), side = (n) => (n === 'เรด' ? 'red' : 'you');
const real = []; let r = 0;
for (const e of roll.battle.log) {
  if (e.t === 'round') r = e.n;
  if (e.t === 'hit') real.push({ r, by: side(e.who), k: e.kind, dmg: e.dmg, crit: e.crit ? 1 : undefined, x: e.mult === 1 ? undefined : e.mult, left: e.hpLeft });
  if (e.t === 'block' || e.t === 'dodge') real.push({ r, by: side(e.from), k: e.kind, res: e.t });
  if (e.t === 'heal') real.at(-1).heal = e.amount;
}
let bad = 0; const hp = { ...MAX }, say = (...a) => { bad++; console.log('MISMATCH', ...a); };
if (MAX.red !== roll.battle.maxHp['เรด'] || MAX.you !== roll.battle.maxHp.Tee) say('max HP');
if (real.length !== ACTS.length) say('count', real.length, ACTS.length);
real.forEach((e, i) => {
  const a = ACTS[i]; for (const k of ['r', 'by', 'k', 'dmg', 'crit', 'x', 'res', 'heal']) if (e[k] !== a?.[k]) say(i, k, e[k], a?.[k]);
  if (i && a.h <= ACTS[i - 1].h) say('time order', i);
  if (a.dmg) { const to = a.by === 'red' ? 'you' : 'red'; hp[to] = Math.max(0, hp[to] - a.dmg); if (hp[to] !== e.left) say('hp', i, hp[to], e.left); }
  if (a.heal) hp.red = Math.min(MAX.red, hp.red + a.heal);
});
for (const [n, key] of [['เรด', 'red'], ['Tee', 'ohm']]) roll.fighters.find((f) => f.name === n).picks.forEach((p, k) => { if (p.index !== ROUNDS[k][key].slot) say('wheel', n, k); });
console.log(bad ? `${bad} problem(s)` : `OK: ${real.length} actions and 10 wheel results match roll.json (final HP red ${hp.red}, Tee ${hp.you}, winner ${roll.battle.winner})`);
process.exit(bad ? 1 : 0);
