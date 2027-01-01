// Key moments of every scene in seconds from the start of the scene, taken from the voice (audio/words.py). Cuts lie on whole frames (1/30 s).
const f = (x) => Math.round(x * 30) / 30;
export const K1 = { len: 6.8667, ohm: f(2.97), ring: 3.42, ship: f(4.0) };
export const K2 = { len: 15.3667, in: f(1.55), debt: f(3.33), dig: f(6.05), find: f(8.55), ring: f(12.1), hit: 13.55 };
export const K3 = { len: 12.7, ship: f(2.97), deck: f(6.1), flee: f(9.57), dark: 11.55 };
export const K4 = { len: 12.2, offer: f(2.1), throw: f(5.4), go: 6.62, plop: 7.5, turn: f(7.93) };
export const K5 = { len: 10.2333, in: f(2.45), face: f(5.8) };
export const K6 = { len: 14.8667, true: f(3.98), he: f(7.5), sleep: f(10.25), rule: f(11.47) };
export const K7 = { len: 11.0667, gran: f(4.23), ship: f(6.45), jump: f(8.7), leap: 9.5 };
export const K8 = { len: 15.1667, ring: f(2.1), ship: f(3.25), broke: f(4.4), crack: 5.2, hush: f(6.4), pot: f(7.43), next: f(8.7), all: f(10.2), sea: f(13.1) };
export const K9 = { len: 14.2333, clock: f(2.0), kneel: f(3.17), tear: 4.9, run: f(6.3), old: f(8.3), calm: f(10.87) };
export const K10 = { len: 13.4333, near: f(2.33), shoe: f(3.8), ask: f(5.57), pocket: f(7.53), name: f(9.17), ohm: 10.34 };
