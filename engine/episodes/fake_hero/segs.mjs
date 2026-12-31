// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js';
const f = (x) => Math.round(x * 30);
for (let n = 1; n <= 10; n++) for (let x = 0, e = f(LEN['s' + n]); x < e; x += 120) console.log('s' + n, (x / 30).toFixed(4), (Math.min(e, x + 120) / 30).toFixed(4));
