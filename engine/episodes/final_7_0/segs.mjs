// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js';
const f = (x) => Math.round(x * 30);
for (const [s, n] of Object.entries(LEN)) for (let x = 0; x < f(n); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(n), x + 120) / 30).toFixed(4));
