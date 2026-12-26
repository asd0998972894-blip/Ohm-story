// Real roll for a Spin Battle v2 episode: random seed from crypto, all spins + the fight, saved with the seed
// so anyone can re-check it (same seed = same result). Never re-roll an episode: the first roll is the result.
//   node roll.mjs <episode_dir> [--names โอม,เรด] [--trial] [--seed <32 hex>]   (--seed = re-check an old roll)
import { randomBytes } from 'crypto';
import fs from 'fs';
import path from 'path';
import { rollFighters, simulateBattle, rngFromSeed, isRare, TIERS, BASE_HP, VIEWER_DMG_BONUS, findViewer, wheelsFor, findCombo } from './lib/gacha.js';
const args = process.argv.slice(2);
const dir = args[0]; if (!dir) { console.error('usage: node roll.mjs <episode_dir> [--names a,b] [--trial] [--seed hex]'); process.exit(2); }
const opt = (k) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : null; };
const names = (opt('--names') || 'โอม,เรด').split(',');
const trial = args.includes('--trial');
const seed = opt('--seed') || randomBytes(16).toString('hex');
const out = path.join(dir, trial ? 'roll_trial.json' : 'roll.json');
if (!trial && !opt('--seed') && fs.existsSync(out)) { console.error(`${out} exists: this episode is already rolled. No re-rolls.`); process.exit(1); }
// re-checking an old roll uses the base HP it was rolled with (rolls saved before this field existed used 170)
const old = opt('--seed') && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : null;
const baseHp = old && old.seed === seed ? old.baseHp ?? 170 : BASE_HP;
// a viewer challenger gets the open damage bonus; rolls saved before the bonus existed had none
const viewer = args.includes('--even') ? null : findViewer(names);   // --even: tournament, no bonus for anyone
const viewerDmgBonus = !viewer ? 1 : old && old.seed === seed ? old.viewerDmgBonus ?? 1 : VIEWER_DMG_BONUS;
// v3 wheels and fight rules for every new roll; rolls saved before v3 replay with v2 (or force one with --rules 2)
const rules = old && old.seed === seed ? old.rules ?? 2 : +(opt('--rules') || 3);
const rand = rngFromSeed(seed);
const fighters = rollFighters(names, rand, wheelsFor(rules));
const battle = simulateBattle(fighters[0], fighters[1], rand, { baseHp, viewer, viewerDmgBonus, rules });
const result = {
  seed, trial, rolledAt: new Date().toISOString(), names, rules, baseHp, viewer, viewerDmgBonus,
  fighters: fighters.map((f) => ({ name: f.name, pity: f.pity, combo: rules >= 3 ? findCombo(f.picks)?.name ?? null : null, picks: f.picks.map((p) => ({ wheel: p.wheel, title: p.title, label: p.slot.label, icon: p.slot.icon, tier: p.slot.tier, weight: p.slot.weight, index: p.index, pity: p.pity })) })),
  battle,
};
fs.mkdirSync(dir, { recursive: true });
if (!opt('--seed') || trial) fs.writeFileSync(out, JSON.stringify(result, null, 1));
// readable summary
const L = [];
L.push(`${trial ? 'ทดลองสุ่ม (ไม่ใช่ผลจริงของตอน)' : 'ผลสุ่มจริง'}  seed ${seed}`);
for (const f of result.fighters) {
  L.push(`\n${f.name}:` + (f.pity ? '  (วงสุดท้ายได้การันตีของแรร์)' : ''));
  L.push(`  เลือดเต็ม ${battle.maxHp[f.name]} (ฐาน ${baseHp} ปรับตามเผ่า)`);
  if (f.name === viewer && viewerDmgBonus !== 1) L.push(`  โบนัสคนดู: ตีแรงขึ้น ${Math.round((viewerDmgBonus - 1) * 100)}%`);
  if (f.combo) L.push(`  ★ ของเข้าชุด ปลดสกิลลับ: ${f.combo}`);
  for (const p of f.picks) L.push(`  ${p.title.padEnd(9)} ${p.icon} ${p.label}  [${TIERS[p.tier].name} ${p.weight}%]${p.pity ? ' ← การันตี' : ''}`);
}
const nm = (e) => e.who;
const say = {
  round: (e) => `— รอบ ${e.n} (${e.first} เร็วกว่า ได้ตีก่อน)`,
  hit: (e) => `${e.who} ${{ weapon: 'ตีด้วยอาวุธ', power: 'ใช้พลัง', pet: 'คู่หูช่วยโจมตี', ult: 'ท่าไม้ตาย', combo: 'สกิลลับ', counter: 'สวนกลับ', hook: 'ซัดซ้ำ' }[e.kind]} โดน ${e.to} ${e.dmg}${e.crit ? ' (คริติคอล!)' : ''}${e.mult > 1 ? ' (แพ้ทาง ×' + e.mult + ')' : e.mult < 1 ? ' (ต้านทาน ×' + e.mult + ')' : ''} → เหลือ ${e.hpLeft}`,
  dodge: (e) => `${e.who} หลบการโจมตีของ ${e.from} ได้!`, block: (e) => `${e.who} ยกโล่กันการโจมตีของ ${e.from} ได้!`, miss: (e) => `${e.who} โจมตีพลาด (${e.why})`,
  heal: (e) => `${e.who} ฟื้นเลือด +${e.amount} (${e.why})`, revive: (e) => `${e.who} ล้ม... แต่${e.why}! กลับมาด้วย ${e.hp} HP`,
  ko: (e) => `${e.who} ล้ม! KO`, skip: (e) => `${e.who} ขยับไม่ได้ เสียเทิร์น`, slip: (e) => `${e.who} เหยียบเปลือกกล้วยลื่น!`,
  freeze: (e) => `${e.who} โดนแช่แข็ง!`, stun: (e) => `${e.who} มึน!`, poisoned: (e) => `${e.who} ติดพิษ`, poison: (e) => `${e.who} เสียเลือดจากพิษ ${e.dmg}`,
  ult: (e) => `★ ${e.who} ใช้ท่าไม้ตาย "${e.name}"!`, scared: (e) => `${e.who} กลัวจนตีเบาลง`, clone: (e) => `${e.who} แยกร่าง!`,
  meteor_call: (e) => `${e.who} เรียกอุกกาบาต... กำลังตกลงมา`, meteor_hit: (e) => `อุกกาบาตของ ${e.who} ตกลงมาแล้ว!`,
  awaken: (e) => `${e.who} ตื่นร่างที่สอง! ฟื้น ${e.heal} และแรงขึ้น`, timestop: (e) => `${e.who} หยุดเวลา! ${e.to} ขยับไม่ได้ 2 เทิร์น`,
  backstab: (e) => `${e.who} หายตัวไปโผล่ข้างหลัง!`, reflect: (e) => `${e.who} กระแทกโล่สวน ${e.to} ${e.dmg} → เหลือ ${e.hpLeft}`, hook: (e) => `${e.who} เกี่ยว ${e.to} เข้ามา!`,
  slam: (e) => `${e.who} โดนยกลอยแล้วทุ่ม!`, burning: (e) => `${e.who} ติดไฟลาวา`, burn: (e) => `${e.who} โดนลาวาเผา ${e.dmg} → เหลือ ${e.hpLeft}`,
  combo: (e) => `★★ ${e.who} ปลดสกิลลับ "${e.name}"!`, clash: (e) => `⚡ ปล่อยพลังชนกัน! ${e.name}ของ ${e.who} ทะลุไปได้`, counter: (e) => `${e.who} สวนกลับ!`, laststand: (e) => `${e.who} ใจสู้! ไม่ยอมล้ม เหลือ 1`,
  recoil: (e) => `${e.who} เจ็บตัวเอง ${e.dmg}`, decision: (e) => `ครบเวลา ${e.who} ชนะคะแนน`,
};
L.push('\nการต่อสู้:');
for (const e of battle.log) L.push('  ' + (say[e.t] ? say[e.t](e) : JSON.stringify(e)));
L.push(`\nผู้ชนะ: ${battle.winner}${battle.byDecision ? ' (ชนะคะแนน)' : ''}  ใช้ ${battle.rounds} รอบ`);
const text = L.join('\n');
console.log(text);
if (!opt('--seed') || trial) fs.writeFileSync(out.replace('.json', '.txt'), text + '\n');
