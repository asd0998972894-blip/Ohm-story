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
};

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

// Blocky walks measured from the reference video (docs/research/2026-12-18_reference_video_breakdown.md):
// legs swing straight from the hip (almost no knee), arms swing straight from the shoulder (~45°, no elbow),
// one full cycle ≈ 0.8 s (1.25 cycles/s), very small bob, slight side sway.
//   style 'blocky'  : the classic walk
//   style 'swagger' : cool walk: right hand rests on the shoulder (holding a sword/bag), chest out, side sway
//   style 'slow'    : slow determined walk ("ช้าๆ"), smaller swing, head a little down
// phase (0..1) shifts the cycle so two people walking together are not in step.
export function walkBlocky(t, { style = 'blocky', speed, amount = 1, phase = 0 } = {}) {
  const sp = speed ?? (style === 'slow' ? 0.75 : style === 'swagger' ? 1.1 : 1.25);
  const p = (t * sp + phase) * Math.PI * 2;
  const s = Math.sin(p), c = Math.cos(p);
  const leg = style === 'slow' ? 0.42 : 0.6, arm = style === 'slow' ? 0.5 : 0.8;
  const pose = {
    hipL: [s * leg, 0, 0.02], hipR: [-s * leg, 0, -0.02],
    kneeL: [Math.max(0, -c) * 0.12, 0, 0], kneeR: [Math.max(0, c) * 0.12, 0, 0],
    footL: [-s * 0.15, 0, 0], footR: [s * 0.15, 0, 0],
    shoulderL: [-s * arm, 0, 0.07], shoulderR: [s * arm, 0, -0.07],
    elbowL: [-0.05, 0, 0], elbowR: [-0.05, 0, 0],
    torso: [0.02, s * 0.05, c * 0.025], head: [0, -s * 0.03, 0],
    hipsY: -Math.abs(c) * 0.04 + 0.02,
  };
  if (style === 'swagger') {
    Object.assign(pose, {
      shoulderR: [-2.6, 0.25, -0.35], elbowR: [-1.9, 0, 0],            // hand on the shoulder
      torso: [-0.06, s * 0.08, c * 0.06], head: [-0.08, -s * 0.05, -c * 0.03],
      hipsY: -Math.abs(c) * 0.06 + 0.02,
    });
  }
  if (style === 'slow') { pose.head = [0.1, 0, 0]; pose.torso = [0.06, s * 0.03, 0]; }
  return amount >= 1 ? pose : blendPose({}, pose, amount);
}

// Floating / flying (the astronaut in the reference): legs dangle, one arm up, slow bob.
// Move the character's root up and down with floatBob(t).
export function floatPose(t, { amount = 1 } = {}) {
  const w = Math.sin(t * 2.2);
  const pose = {
    hipL: [-0.25 + w * 0.08, 0, 0.08], hipR: [0.1 - w * 0.08, 0, -0.08], kneeL: [0.5, 0, 0], kneeR: [0.3, 0, 0],
    footL: [0.4, 0, 0], footR: [0.4, 0, 0],
    shoulderR: [-0.2, 0, -2.5 + w * 0.1], elbowR: [-0.3, 0, 0], shoulderL: [0.1, 0, 0.5 - w * 0.1], elbowL: [-0.3, 0, 0],
    torso: [-0.05, 0, w * 0.04], head: [-0.1, 0, 0],
  };
  return amount >= 1 ? pose : blendPose({}, pose, amount);
}
export const floatBob = (t, height = 0.35) => Math.sin(t * 2.2) * height;

// Automatic blinks every few seconds (deterministic).
export function isBlinking(t, seed = 0) {
  const period = 3.3 + (seed % 3) * 0.4;
  const ph = (t + seed * 0.77) % period;
  return ph > period - 0.12;
}

export { D as DEG };
