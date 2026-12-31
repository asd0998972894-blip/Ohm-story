// The order of the film: every line is FILE FROM TO (seconds of that scene's clock), in pieces of at most 4 seconds, on whole frames.
import { LEN } from './vo_cues.js';
const f = (x) => Math.round(x * 30); for (const s of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11']) for (let x = 0; x < f(LEN[s]); x += 120) console.log(s, (x / 30).toFixed(4), (Math.min(f(LEN[s]), x + 120) / 30).toFixed(4));
