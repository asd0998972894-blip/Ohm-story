// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; import { K4, K7 } from './times.js';
const f = (x) => Math.round(x * 30), L = [['s1', 0, LEN.s1], ['s2', 0, LEN.s2], ['s3', 0, LEN.s3], ['s4', 0, K4.out], ['s4b', K4.out, K4.hand], ['s4', K4.hand, LEN.s4], ['s5', 0, LEN.s5], ['s6', 0, LEN.s6], ['s7', 0, K7.fall], ['s7b', K7.fall, K7.back], ['s7', K7.back, K7.out], ['s7b', K7.out, LEN.s7], ['s8', 0, LEN.s8], ['s9', 0, LEN.s9]];
for (const [s, a, b] of L) for (let x = f(a); x < f(b); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(b), x + 120) / 30).toFixed(4));
