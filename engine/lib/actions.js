// Poses, easing and motion cycles for Ohm. Everything is a pure function of time t (seconds),
// so any frame can be rendered in any order (deterministic, seekable).
export const ease = {
  linear: (x) => x,
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  back: (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
};
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const progress = (t, t0, t1, e = ease.inOut) => e(clamp01((t - t0) / Math.max(1e-6, t1 - t0)));

// ---- named poses: { joint: [x, y, z] }  (L = Ohm's left) ----
const D = Math.PI / 180;
export const POSES = {
  stand:      { shoulderL: [0, 0, 0.06], shoulderR: [0, 0, -0.06] },
  relaxed:    { shoulderL: [0.05, 0, 0.1], shoulderR: [0.05, 0, -0.1], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [0.04, 0, 0] },
  alert:      { torso: [-0.04, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.25, 0, 0.25], shoulderR: [-0.25, 0, -0.25], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], hipL: [0, 0, 0.08], hipR: [0, 0, -0.08], hipsY: -0.05 },
  lookUp:     { head: [-0.45, 0, 0], torso: [-0.08, 0, 0], shoulderL: [0, 0, 0.1], shoulderR: [0, 0, -0.1] },
  lookDown:   { head: [0.4, 0, 0], torso: [0.06, 0, 0] },
  pointFwd:   { shoulderR: [-1.5, 0, -0.1], elbowR: [-0.05, 0, 0], head: [0, -0.1, 0], torso: [0, -0.15, 0] },
  pointUp:    { shoulderR: [-2.9, 0, -0.15], elbowR: [-0.1, 0, 0], head: [-0.2, 0, 0] },
  wave:       { shoulderR: [-0.3, 0, -2.4], elbowR: [-0.9, 0, 0] },
  thinking:   { shoulderR: [-1.2, 0.3, -0.2], elbowR: [-2.0, 0, 0], head: [0.05, 0.25, 0.08], shoulderL: [0, 0, 0.08] },
  armsCrossed:{ shoulderL: [-1.1, -0.55, 0.2], elbowL: [-1.6, 0, 0], shoulderR: [-1.1, 0.55, -0.2], elbowR: [-1.6, 0, 0] },
  shocked:    { torso: [-0.12, 0, 0], head: [-0.15, 0, 0], shoulderL: [-0.6, 0, 0.6], shoulderR: [-0.6, 0, -0.6], elbowL: [-1.2, 0, 0], elbowR: [-1.2, 0, 0], hipsY: -0.08 },
  fightReady: { torso: [0.1, -0.35, 0], head: [-0.05, 0.3, 0], shoulderL: [-1.0, 0, 0.3], elbowL: [-1.7, 0, 0], shoulderR: [-0.9, 0, -0.35], elbowR: [-1.9, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  crouch:     { torso: [0.35, 0, 0], head: [-0.3, 0, 0], hipL: [-1.1, 0, 0.1], kneeL: [1.6, 0, 0], hipR: [-1.1, 0, -0.1], kneeR: [1.6, 0, 0], footL: [-0.5, 0, 0], footR: [-0.5, 0, 0], shoulderL: [-0.6, 0, 0.15], shoulderR: [-0.6, 0, -0.15], hipsY: -0.85 },
  sitGround:  { hipL: [-1.55, 0, 0.15], hipR: [-1.55, 0, -0.15], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], shoulderL: [0.3, 0, 0.2], shoulderR: [0.3, 0, -0.2], hipsY: -1.85 },
  victory:    { shoulderL: [-0.2, 0, 2.6], shoulderR: [-0.2, 0, -2.6], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0] },
  sad:        { head: [0.45, 0, 0], torso: [0.15, 0, 0], shoulderL: [0.1, 0, 0.02], shoulderR: [0.1, 0, -0.02] },
  // --- added for powers / crowd (episode "no_power") ---
  fly:        { shoulderR: [-3.0, 0, -0.1], elbowR: [-0.05, 0, 0], shoulderL: [0.3, 0, 0.12], head: [-0.75, 0, 0], hipL: [0.05, 0, 0.03], hipR: [0.12, 0, -0.03], kneeR: [0.35, 0, 0], footL: [0.5, 0, 0], footR: [0.5, 0, 0] },
  levitate:   { head: [-0.15, 0, 0], shoulderL: [0, 0, 0.5], shoulderR: [0, 0, -0.5], elbowL: [-0.25, 0, 0], elbowR: [-0.25, 0, 0], hipL: [-0.12, 0, 0.05], kneeL: [0.25, 0, 0], hipR: [-0.25, 0, -0.05], kneeR: [0.55, 0, 0], footL: [0.45, 0, 0], footR: [0.45, 0, 0] },
  laughPoint: { torso: [-0.12, 0, 0], head: [-0.25, 0, 0], shoulderR: [-1.4, 0, -0.1], elbowR: [-0.1, 0, 0], shoulderL: [-0.4, 0, 0.15], elbowL: [-1.5, 0, 0] },
  pity:       { head: [0.15, 0, 0.25], shoulderL: [-0.5, -0.3, 0.1], elbowL: [-1.2, 0, 0], shoulderR: [-0.5, 0.3, -0.1], elbowR: [-1.2, 0, 0] },
  stepBack:   { torso: [-0.12, 0, 0], head: [-0.05, 0, 0], shoulderL: [-0.9, 0, 0.3], elbowL: [-1.3, 0, 0], shoulderR: [-0.9, 0, -0.3], elbowR: [-1.3, 0, 0], hipL: [0.35, 0, 0.08], kneeL: [0.3, 0, 0], hipR: [-0.2, 0, -0.08], hipsY: -0.1 },
  knockedBack:{ torso: [-0.45, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.6, 0, 0.6], shoulderR: [-1.6, 0, -0.6], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [-0.8, 0, 0], kneeL: [0.6, 0, 0], hipR: [-0.3, 0, 0], kneeR: [0.2, 0, 0] },
  punchR:     { torso: [0.12, 0.35, 0], head: [-0.05, -0.3, 0], shoulderR: [-1.55, 0, -0.05], elbowR: [-0.05, 0, 0], shoulderL: [-1.0, 0, 0.3], elbowL: [-1.8, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  punchL:     { torso: [0.12, -0.35, 0], head: [-0.05, 0.3, 0], shoulderL: [-1.55, 0, 0.05], elbowL: [-0.05, 0, 0], shoulderR: [-1.0, 0, -0.3], elbowR: [-1.8, 0, 0], hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 },
  palmUp:     { head: [0.35, 0, 0], shoulderR: [-0.9, 0.2, -0.05], elbowR: [-1.3, 0, 0], shoulderL: [0.05, 0, 0.08] },
  castFire:   { torso: [0.1, 0, 0], shoulderL: [-1.45, 0, 0.15], shoulderR: [-1.45, 0, -0.15], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], hipL: [-0.3, 0, 0.08], kneeL: [0.25, 0, 0], hipR: [0.25, 0, -0.08], hipsY: -0.1 },
  fistUp:     { head: [0, -0.2, 0], shoulderR: [-1.0, 0, -0.4], elbowR: [-1.9, 0, 0], shoulderL: [0, 0, 0.15] },
  touch:      { torso: [0.08, 0, 0], head: [-0.1, 0, 0], shoulderR: [-1.7, 0, -0.05], elbowR: [-0.1, 0, 0], shoulderL: [0.05, 0, 0.08] },
  cower:      { torso: [-0.2, 0, 0], head: [-0.2, 0, 0], shoulderL: [-1.3, 0, 0.7], shoulderR: [-1.3, 0, -0.7], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.4, 0, 0], hipR: [-0.3, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.2 },
  cheer:      { shoulderR: [-2.8, 0, -0.3], elbowR: [-0.3, 0, 0], shoulderL: [-0.2, 0, 0.2], head: [-0.1, 0, 0] },
  pushHand:   { torso: [0, -0.1, 0], shoulderR: [-1.4, 0, -0.05], elbowR: [-0.3, 0, 0], shoulderL: [0.05, 0, 0.08] },
};

// Laughing bounce (shoulders + torso shake), add on top of a pose.
export function laughBounce(t, amount = 1) {
  const b = Math.abs(Math.sin(t * 13)) * amount;
  return { torso: [-0.05 * b, 0, 0], head: [-0.06 * b, 0, 0], shoulderL: [0, 0, 0.05 * b], shoulderR: [0, 0, -0.05 * b], hipsY: 0.03 * b };
}
// Floating bob for flyers / levitation: use with root.position.y += hover(t).y
export function hover(t, { amp = 0.25, speed = 1.3, phase = 0 } = {}) {
  return { y: Math.sin(t * speed + phase) * amp, sway: Math.sin(t * speed * 0.7 + phase) * 0.06 };
}
// Training punch combo: fightReady -> punchR -> fightReady -> punchL ... (period seconds per punch)
export function punchCombo(t, period = 0.55) {
  const i = Math.floor(t / period), k = (t % period) / period;
  const hit = i % 2 ? POSES.punchL : POSES.punchR;
  const out = k < 0.35 ? blendPose(POSES.fightReady, hit, ease.out(k / 0.35)) : blendPose(hit, POSES.fightReady, ease.inOut((k - 0.35) / 0.65));
  return out;
}

export function blendPose(a, b, k) {
  const out = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (key === 'hipsY') { out.hipsY = lerp(a.hipsY || 0, b.hipsY || 0, k); continue; }
    const va = a[key] || [0, 0, 0], vb = b[key] || [0, 0, 0];
    out[key] = [lerp(va[0], vb[0], k), lerp(va[1], vb[1], k), lerp(va[2], vb[2], k)];
  }
  return out;
}

// add offsets (e.g. idle or walk) on top of a pose
export function addPose(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (k === 'hipsY') { out.hipsY = (a.hipsY || 0) + v; continue; }
    const va = a[k] || [0, 0, 0];
    out[k] = [va[0] + v[0], va[1] + v[1], va[2] + v[2]];
  }
  return out;
}

// Keyframed pose track: [[time, 'poseName' | poseObject, easing?], ...]
export function poseAt(track, t) {
  const P = (p) => (typeof p === 'string' ? POSES[p] : p) || {};
  if (t <= track[0][0]) return P(track[0][1]);
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, p0] = track[i], [t1, p1, e] = track[i + 1];
    if (t <= t1) return blendPose(P(p0), P(p1), (e || ease.inOut)(clamp01((t - t0) / (t1 - t0))));
  }
  return P(track[track.length - 1][1]);
}

// Idle life: breathing, tiny weight shift, so a standing Ohm is never a still image.
export function idle(t, amount = 1) {
  const b = Math.sin(t * 2.1) * 0.025 * amount;
  const s = Math.sin(t * 0.7) * 0.03 * amount;
  return { torso: [b, s, 0], head: [-b * 0.6, Math.sin(t * 0.45) * 0.06 * amount, 0], shoulderL: [0, 0, -b], shoulderR: [0, 0, b], hipsY: b * 0.4 };
}

// Walk / run cycle. speed in strides per second; amount 0..1 blends it in.
export function walk(t, { speed = 1.1, amount = 1, run = false } = {}) {
  const p = t * speed * Math.PI * 2;
  const A = run ? 0.95 : 0.55;
  const s = Math.sin(p), c = Math.cos(p);
  const pose = {
    hipL: [s * A, 0, 0.03], hipR: [-s * A, 0, -0.03],
    kneeL: [Math.max(0, -c) * A * 1.4, 0, 0], kneeR: [Math.max(0, c) * A * 1.4, 0, 0],
    shoulderL: [-s * A * 0.8, 0, 0.08], shoulderR: [s * A * 0.8, 0, -0.08],
    elbowL: [-(run ? 1.4 : 0.35), 0, 0], elbowR: [-(run ? 1.4 : 0.35), 0, 0],
    torso: [run ? 0.22 : 0.04, s * 0.06, 0], head: [run ? -0.15 : 0, -s * 0.04, 0],
    hipsY: -Math.abs(Math.cos(p)) * (run ? 0.18 : 0.08) + (run ? 0.05 : 0.02),
  };
  return amount >= 1 ? pose : blendPose({}, pose, amount);
}

// Automatic blinks every few seconds (deterministic).
export function isBlinking(t, seed = 0) {
  const period = 3.3 + (seed % 3) * 0.4;
  const ph = (t + seed * 0.77) % period;
  return ph > period - 0.12;
}

export { D as DEG };
