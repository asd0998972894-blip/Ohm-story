// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; import { K3, K4, K5, K6 } from './times.js';
const f = (x) => Math.round(x * 30), L = [['s1', 0, LEN.s1], ['s2', 0, LEN.s2], ['s3', 0, K3.void], ['s3b', K3.void, K3.bed], ['s3c', K3.bed, LEN.s3], ['s4', 0, K4.roof], ['s4b', K4.roof, K4.back], ['s4', K4.back, LEN.s4], ['s5', 0, K5.move], ['s5b', K5.move, LEN.s5], ['s6', 0, K6.dumb], ['s6b', K6.dumb, K6.drain], ['s6', K6.drain, K6.night], ['s6b', K6.night, LEN.s6], ['s7', 0, LEN.s7], ['s8', 0, LEN.s8], ['s9', 0, LEN.s9]];
for (const [s, a, b] of L) for (let x = f(a); x < f(b); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(b), x + 120) / 30).toFixed(4));
