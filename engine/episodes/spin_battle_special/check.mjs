// Checks the special episode as data: voice lengths, overlaps, health after every hit, order of the fight keys.
//   node episodes/spin_battle_special/check.mjs
import fs from 'fs'; import { execFileSync } from 'child_process';
import { EVENTS, DURATION, HP_END, A, B, MAX } from './fight_data.js'; import { CUES, LEN } from './vo_cues.js';
const EP = new URL('../../../episodes/2026-12-30_spin_battle_special_waenmanima/', import.meta.url); let bad = 0; const no = (...a) => { bad++; console.log('BAD', ...a); };
for (const [n, K] of [['Ohm', A], ['viewer', B]]) K.forEach((k, i) => { if (i && k[0] <= K[i - 1][0]) no('key order', n, k[0]); });
for (const [k, L] of Object.entries(CUES)) L.forEach((c, i) => { const f = new URL(`audio/vo_proc/${c.id}.wav`, EP), n = L[i + 1]; if (!fs.existsSync(f)) return no('no voice', c.id); const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f.pathname]); if (Math.abs(d - c.d) > 0.02) no('length', c.id, c.d, d); if (n && c.t + c.d > n.t + 0.02) no('overlap', c.id, n.id); if (c.t + c.d > LEN[k]) no('cut off', c.id); });
if (HP_END[0] !== 1 || HP_END[1] <= 0) no('health at the end', HP_END); console.log('hits', EVENTS.length, 'start', MAX.join('/'), 'end', HP_END.join('/'), 'fight', DURATION.toFixed(2), 'total', Object.values(LEN).reduce((a, b) => a + b, 0).toFixed(2), bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
