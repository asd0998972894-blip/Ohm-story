// Start time of every scene in the finished film, in seconds. All of them fall on whole frames (1/30 s), so the joined parts stay in sync with the voice.
const f = (s) => Math.round(s * 30) / 30;
export const T0A = { s1: 0, s2: f(6.24), s3: f(20.12), s4: f(24.97), s5: f(34.12), s6a: f(43.95), s6b: f(45.2), s7a: f(57.4), s7b: f(62.95), s7c: f(69.1), s8: f(69.85), s8b: f(79.5), s9a: f(89.9), s9b: f(92.5), s9c: f(96.1), s10: f(100.5), end: 113 };
export const ORDER = ['s1', 's2', 's3', 's4', 's5', 's6a', 's6b', 's7a', 's7b', 's7c', 's8', 's8b', 's9a', 's9b', 's9c', 's10'];
