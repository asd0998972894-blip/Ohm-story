// Write every time of the episode (voice lines, wheels, hits) to audio/beats.json, so the sound is built from the same numbers as the picture.
//   node engine/episodes/spin_battle_ep3/export_beats.mjs
import fs from 'node:fs';
import { CUES, LEN, START, TOTAL, WHEEL, HITS, MAX } from './timeline.js';
const out = new URL('../../../episodes/2026-12-22_spin_battle_ep3/audio/beats.json', import.meta.url);
fs.writeFileSync(out, JSON.stringify({ TOTAL, START, LEN, MAX, WHEEL, CUES, HITS }, null, 1) + '\n'); console.log('OK', out.pathname, 'total', TOTAL);
