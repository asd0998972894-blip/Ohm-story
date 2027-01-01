// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; const f = (x) => Math.round(x * 30);
for (const s in LEN) for (let x = 0; x < f(LEN[s]); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(LEN[s]), x + 120) / 30).toFixed(4));
