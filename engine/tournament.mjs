// Spin Battle weekly tournament: 16 players, 1 v 1, loser is out: 16 -> 8 -> 4 -> 2 -> 1 (15 fights).
//   node tournament.mjs <dir> draw --names names.txt   first round: one name per line, exactly 16
//   node tournament.mjs <dir> draw                     next round: the winners are drawn into new pairs
//   node tournament.mjs <dir> fight <match, e.g. R1M3> roll the wheels and fight that match (once, never again)
//   node tournament.mjs <dir> status
// Every draw uses a real random seed (crypto), saved in tournament.json so anyone can re-check it. No re-draws, no re-rolls.
import { randomBytes } from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import fs from 'fs';
import path from 'path';
import { rngFromSeed } from './lib/gacha.js';
const [dir, cmd, ...rest] = process.argv.slice(2), SIZE = 16;
const die = (m) => { console.error('หยุด: ' + m); process.exit(1); };
if (!dir || !['draw', 'fight', 'status'].includes(cmd)) die('ใช้: node tournament.mjs <โฟลเดอร์> draw|fight|status');
const file = path.join(dir, 'tournament.json');
const T = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null;
const save = (t) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(t, null, 1)); };
export const shuffle = (list, seed) => { const a = [...list], r = rngFromSeed(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const title = (n) => ({ 16: 'รอบ 16 คน', 8: 'รอบ 8 คน', 4: 'รอบรองชนะเลิศ', 2: 'รอบชิงแชมป์' }[n]);
function show(t) {
  for (const r of t.rounds) { console.log(`\n${title(r.matches.length * 2)}  (seed ${r.seed})`); for (const m of r.matches) console.log(`  ${m.id}: ${m.a} ปะทะ ${m.b}${m.winner ? `  → ชนะ: ${m.winner}` : ''}`); }
  if (t.champion) console.log(`\nแชมป์ประจำสัปดาห์: ${t.champion}`);
}
if (cmd === 'status') { if (!T) die('ยังไม่ได้จับคู่'); show(T); }
if (cmd === 'draw') {
  let t = T, players;
  if (!t) {
    const i = rest.indexOf('--names'); if (i < 0) die('รอบแรกต้องใส่ --names <ไฟล์รายชื่อ>');
    players = fs.readFileSync(rest[i + 1], 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const dup = players.filter((n, k) => players.findIndex((x) => x.toLowerCase() === n.toLowerCase()) !== k);
    if (dup.length) die('ชื่อซ้ำ: ' + dup.join(' / '));
    if (players.some((n) => n.includes(','))) die('ชื่อห้ามมีเครื่องหมาย ,');
    if (players.length !== SIZE) die(`ต้องมี ${SIZE} คนพอดี ตอนนี้มี ${players.length} คน`);
    t = { size: SIZE, players, rounds: [], champion: null };
  } else {
    if (t.champion) die('แข่งจบแล้ว แชมป์คือ ' + t.champion);
    const open = t.rounds.at(-1).matches.filter((m) => !m.winner);
    if (open.length) die('ยังแข่งไม่ครบรอบ เหลือ ' + open.map((m) => m.id).join(' '));
    players = t.rounds.at(-1).matches.map((m) => m.winner);
  }
  const seed = randomBytes(16).toString('hex'), order = shuffle(players, seed), n = t.rounds.length + 1;
  t.rounds.push({ round: n, seed, drawnAt: new Date().toISOString(), players, matches: Array.from({ length: order.length / 2 }, (_, k) => ({ id: `R${n}M${k + 1}`, a: order[k * 2], b: order[k * 2 + 1], winner: null })) });
  save(t); show(t);
}
if (cmd === 'fight') {
  if (!T) die('ยังไม่ได้จับคู่');
  const m = T.rounds.flatMap((r) => r.matches).find((x) => x.id === rest[0]); if (!m) die('ไม่มีคู่ ' + rest[0]);
  if (m.winner) die(`${m.id} แข่งไปแล้ว ผู้ชนะ ${m.winner}`);
  const d = path.join(dir, m.id), saved = path.join(d, 'roll.json');
  if (!fs.existsSync(saved)) execFileSync(process.execPath, [fileURLToPath(new URL('./roll.mjs', import.meta.url)), d, '--names', `${m.a},${m.b}`, '--even'], { stdio: 'inherit' });   // fresh wheels every fight; 50/50 between two viewers
  m.winner = JSON.parse(fs.readFileSync(saved)).battle.winner;
  if (T.rounds.at(-1).matches.length === 1) T.champion = m.winner;
  save(T); console.log(`\n${m.id}: ผู้ชนะ ${m.winner}${T.champion ? ' = แชมป์ประจำสัปดาห์!' : ' เข้ารอบ'}`);
}
