// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; import { K2, K9, K10 } from './times.js';
const f = (x) => Math.round(x * 30), L = [['s1', 0, LEN.s1], ['s2', 0, K2.mem], ['s2b', K2.mem, K2.back], ['s2', K2.back, LEN.s2], ['s3', 0, LEN.s3], ['s4', 0, LEN.s4], ['s5', 0, LEN.s5], ['s6', 0, LEN.s6], ['s7', 0, LEN.s7], ['s8', 0, LEN.s8], ['s9', 0, K9.town], ['s9b', K9.town, LEN.s9], ['s10', 0, K10.wait], ['s10b', K10.wait, LEN.s10]];
for (const [s, a, b] of L) for (let x = f(a); x < f(b); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(b), x + 120) / 30).toFixed(4));
