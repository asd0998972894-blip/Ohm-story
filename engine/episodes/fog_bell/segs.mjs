// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js'; import { K1, K2, K8 } from './times.js';
const f = (x) => Math.round(x * 30), L = [['s1', 0, K1.ohm], ['s1b', K1.ohm, K1.ship], ['s1', K1.ship, LEN.s1], ['s2', 0, K2.in], ['s2r', K2.in, K2.debt], ['s2', K2.debt, K2.dig], ['s2a', K2.dig, LEN.s2], ['s3', 0, LEN.s3], ['s4', 0, LEN.s4], ['s5', 0, LEN.s5], ['s6', 0, LEN.s6], ['s7', 0, LEN.s7], ['s8u', 0, K8.ring], ['s8', K8.ring, LEN.s8], ['s9', 0, LEN.s9], ['s10', 0, LEN.s10]];
for (const [s, a, b] of L) for (let x = f(a); x < f(b); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(b), x + 120) / 30).toFixed(4));
