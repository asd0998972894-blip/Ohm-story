// Fairness check for Spin Battle (v3; add 2 for the old rules): roll + fight many times with real random seeds and print the numbers.
//   node sim_gacha.mjs [N=20000] [rules=3]
import { randomBytes } from 'crypto';
import { wheelsFor, findCombo, rollFighters, simulateBattle, rngFromSeed, isRare, VIEWER_DMG_BONUS } from './lib/gacha.js';
const N = +(process.argv[2] || 20000), RULES = +(process.argv[3] || 3), WH = wheelsFor(RULES);
const slotWin = {}, seen = {}; let combos = 0;
const tierCount = {}, slotCount = {}, wins = { A: 0, B: 0 }, rounds = [], pity = { 0: 0, 1: 0, 2: 0 };
let decision = 0, revives = 0, upsets = 0, upsetChances = 0;
const score = (f) => f.picks.reduce((a, p) => a + { C: 1, U: 2, R: 3, L: 5 }[p.slot.tier], 0);
for (let i = 0; i < N; i++) {
  const rand = rngFromSeed(randomBytes(16).toString('hex'));
  const [A, B] = rollFighters(['A', 'B'], rand, WH);
  const np = (A.pity ? 1 : 0) + (B.pity ? 1 : 0); pity[np]++;
  for (const f of [A, B]) for (const p of f.picks) if (!p.pity) {
    tierCount[p.wheel + p.slot.tier] = (tierCount[p.wheel + p.slot.tier] || 0) + 1;
    slotCount[p.wheel + ':' + p.slot.label] = (slotCount[p.wheel + ':' + p.slot.label] || 0) + 1;
  }
  const r = simulateBattle(A, B, rand, { rules: RULES });
  for (const e of r.log) seen[e.t] = (seen[e.t] || 0) + 1;
  for (const f of [A, B]) { if (RULES >= 3 && findCombo(f.picks)) combos++; for (const p of f.picks) { const o = (slotWin[p.wheel + ':' + p.slot.label] ||= [0, 0]); o[1]++; if (r.winner === f.name) o[0]++; } }
  wins[r.winner]++; rounds.push(r.rounds); if (r.byDecision) decision++;
  revives += r.log.filter((e) => e.t === 'revive').length;
  const sa = score(A), sb = score(B);
  if (Math.abs(sa - sb) >= 3) { upsetChances++; if ((sa > sb) !== (r.winner === 'A')) upsets++; }
}
const pct = (x, n = N) => (100 * x / n).toFixed(1) + '%';
console.log(`N = ${N} fights (real random seeds)\n`);
console.log('== Does the wheel match its odds? (normal spins, both fighters) ==');
for (const w of WH) {
  const spins = w.slots.reduce((a, s) => a + (slotCount[w.key + ':' + s.label] || 0), 0);
  console.log(`${w.title}: ` + w.slots.map((s) => `${s.label} ${s.weight}%→${(100 * (slotCount[w.key + ':' + s.label] || 0) / spins).toFixed(1)}%`).join(' | '));
}
console.log('\n== Fairness ==');
console.log(`ฝั่ง A ชนะ ${pct(wins.A)}  ฝั่ง B ชนะ ${pct(wins.B)}  (ควรใกล้ 50/50)`);
let viewerWins = 0;
for (let i = 0; i < N; i++) {
  const rand = rngFromSeed(randomBytes(16).toString('hex'));
  const names = i % 2 ? ['คนดู', 'เรด'] : ['เรด', 'คนดู'];
  const [A, B] = rollFighters(names, rand, WH);
  if (simulateBattle(A, B, rand, { viewer: 'คนดู', rules: RULES }).winner === 'คนดู') viewerWins++;
}
console.log(`คนดู (ตีแรง ×${VIEWER_DMG_BONUS}) ชนะ ${pct(viewerWins)}  (ควรใกล้ 60%)`);
console.log(`ได้ของแรร์เองโดยไม่ต้องการันตี: ทั้งคู่ ${pct(pity[0])}, การันตี 1 คน ${pct(pity[1])}, การันตีทั้งคู่ ${pct(pity[2])}`);
rounds.sort((a, b) => a - b);
console.log(`ความยาวการต่อสู้: เฉลี่ย ${(rounds.reduce((a, b) => a + b, 0) / N).toFixed(1)} รอบ, ครึ่งหนึ่งอยู่ระหว่าง ${rounds[Math.floor(N * 0.25)]}-${rounds[Math.floor(N * 0.75)]} รอบ, ตัดสินด้วยคะแนน ${pct(decision)}`);
console.log(`ฟีนิกซ์ชุบชีวิต: ${revives} ครั้ง`);
console.log(`ของดีกว่าชัดเจน (ห่าง ≥3 แต้ม) แต่แพ้ (พลิกล็อก): ${pct(upsets, upsetChances)} ของ ${upsetChances} ไฟต์`);
console.log('\n== โอกาสชนะเมื่อได้ของแต่ละช่อง ==');
for (const w of WH) console.log(`${w.title}: ` + w.slots.map((s) => { const [a, b] = slotWin[w.key + ':' + s.label]; return `${s.label} ${pct(a, b)}`; }).join(' | '));
if (RULES >= 3) console.log(`\nมีสกิลลับ ${pct(combos, 2 * N)} ของผู้เล่น · ต่อไฟต์: ` + ['combo', 'clash', 'counter', 'laststand', 'backstab', 'hook', 'slam', 'burning'].map((k) => `${k} ${((seen[k] || 0) / N).toFixed(2)}`).join(', '));
