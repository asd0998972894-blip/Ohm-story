// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; import { K5 } from './times.js';
const f = (x) => Math.round(x * 30), L = [['s1', 0, LEN.s1], ['s2o', 0, 3.4333], ['s2', 3.4333, 4.9], ['s2o', 4.9, 9.4], ['s2', 9.4, LEN.s2], ['s3', 0, LEN.s3], ['s4', 0, LEN.s4], ['s5', 0, K5.street], ['s5o', K5.street, LEN.s5], ['s6', 0, LEN.s6], ['s7', 0, LEN.s7], ['s8', 0, LEN.s8], ['s9', 0, LEN.s9], ['s10', 0, LEN.s10]];
for (const [s, a, b] of L) for (let x = f(a); x < f(b); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(b), x + 120) / 30).toFixed(4));
