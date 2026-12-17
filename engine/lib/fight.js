// Fight moves for Ohm and shadow fighters (same rig). Poses are { joint: [x, y, z] } like actions.POSES.
// Character faces +z. Raising an arm forward = negative shoulder x. Twisting the torso with +y brings the
// RIGHT shoulder forward (for a right punch); -y brings the LEFT shoulder forward.
import { blendPose, addPose, progress, ease, clamp01, lerp } from './actions.js';

export const FIGHT_POSES = {
  // boxing guard, left side forward, fists up by the chin
  guard:     { torso: [0.12, -0.3, 0], head: [-0.06, 0.25, 0], shoulderL: [-1.15, 0, 0.35], elbowL: [-1.75, 0, 0], shoulderR: [-1.0, 0, -0.4], elbowR: [-2.0, 0, 0],
               hipL: [-0.35, 0, 0.12], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.25, 0, 0], hipsY: -0.18 },
  // heavy stance: wider, lower, arms bigger
  brawler:   { torso: [0.18, -0.15, 0], head: [-0.12, 0.12, 0], shoulderL: [-0.9, 0, 0.55], elbowL: [-1.5, 0, 0], shoulderR: [-0.85, 0, -0.6], elbowR: [-1.6, 0, 0],
               hipL: [-0.3, 0, 0.22], kneeL: [0.45, 0, 0], hipR: [0.25, 0, -0.22], kneeR: [0.35, 0, 0], hipsY: -0.28 },
  // loose, light stance (hands lower, ready to slip)
  loose:     { torso: [0.05, -0.2, 0], head: [0.02, 0.18, 0], shoulderL: [-0.55, 0, 0.25], elbowL: [-1.3, 0, 0], shoulderR: [-0.35, 0, -0.25], elbowR: [-1.2, 0, 0],
               hipL: [-0.25, 0, 0.08], kneeL: [0.3, 0, 0], hipR: [0.2, 0, -0.08], kneeR: [0.2, 0, 0], hipsY: -0.12 },
  windupR:   { torso: [0.1, -0.7, 0], head: [0, 0.5, 0], shoulderL: [-1.1, 0, 0.4], elbowL: [-1.6, 0, 0], shoulderR: [-0.6, 0, -0.9], elbowR: [-2.2, 0, 0],
               hipL: [-0.4, 0, 0.15], kneeL: [0.45, 0, 0], hipR: [0.3, 0, -0.15], kneeR: [0.3, 0, 0], hipsY: -0.22 },
  punchR:    { torso: [0.2, 0.55, 0], head: [0, -0.35, 0], shoulderL: [-0.9, 0, 0.5], elbowL: [-1.9, 0, 0], shoulderR: [-1.62, 0, -0.05], elbowR: [-0.05, 0, 0],
               hipL: [-0.55, 0, 0.12], kneeL: [0.5, 0, 0], hipR: [0.45, 0, -0.12], kneeR: [0.15, 0, 0], hipsY: -0.25 },
  jabL:      { torso: [0.12, -0.55, 0], head: [-0.05, 0.4, 0], shoulderL: [-1.6, 0, 0.05], elbowL: [-0.05, 0, 0], shoulderR: [-1.05, 0, -0.4], elbowR: [-2.0, 0, 0],
               hipL: [-0.4, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.35, 0, -0.12], kneeR: [0.25, 0, 0], hipsY: -0.18 },
  hookL:     { torso: [0.15, -0.75, 0.05], head: [0, 0.55, 0], shoulderL: [-1.45, 0.9, 1.1], elbowL: [-1.5, 0, 0], shoulderR: [-1.0, 0, -0.4], elbowR: [-2.0, 0, 0],
               hipL: [-0.4, 0, 0.12], kneeL: [0.4, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.25, 0, 0], hipsY: -0.2 },
  // slips: lean the upper body sideways (pair with a small root move in x)
  slipL:     { torso: [0.2, -0.2, 0.42], head: [0, 0.2, 0.15], shoulderL: [-1.0, 0, 0.5], elbowL: [-1.8, 0, 0], shoulderR: [-1.1, 0, -0.3], elbowR: [-1.9, 0, 0],
               hipL: [-0.2, 0, 0.35], kneeL: [0.55, 0, 0], hipR: [0.2, 0, -0.05], kneeR: [0.2, 0, 0], hipsY: -0.3 },
  slipR:     { torso: [0.2, -0.4, -0.42], head: [0, 0.3, -0.15], shoulderL: [-1.15, 0, 0.3], elbowL: [-1.8, 0, 0], shoulderR: [-0.9, 0, -0.5], elbowR: [-1.9, 0, 0],
               hipL: [-0.2, 0, 0.05], kneeL: [0.2, 0, 0], hipR: [0.2, 0, -0.35], kneeR: [0.55, 0, 0], hipsY: -0.3 },
  duck:      { torso: [0.55, -0.2, 0], head: [-0.4, 0.1, 0], shoulderL: [-1.3, 0, 0.3], elbowL: [-1.9, 0, 0], shoulderR: [-1.2, 0, -0.35], elbowR: [-2.0, 0, 0],
               hipL: [-0.9, 0, 0.18], kneeL: [1.3, 0, 0], hipR: [-0.5, 0, -0.18], kneeR: [1.1, 0, 0], hipsY: -0.75 },
  // counter: rising uppercut out of a slip
  uppercutR: { torso: [-0.15, 0.45, 0], head: [-0.25, -0.2, 0], shoulderL: [-1.0, 0, 0.45], elbowL: [-1.8, 0, 0], shoulderR: [-2.2, 0, -0.1], elbowR: [-1.3, 0, 0],
               hipL: [-0.35, 0, 0.12], kneeL: [0.3, 0, 0], hipR: [0.15, 0, -0.12], kneeR: [0.1, 0, 0], hipsY: -0.05 },
  kickR:     { torso: [-0.25, 0.2, 0.15], head: [0.15, -0.1, 0], shoulderL: [-0.6, 0, 0.9], elbowL: [-1.4, 0, 0], shoulderR: [0.3, 0, -0.7], elbowR: [-1.2, 0, 0],
               hipL: [0.05, 0, 0.1], kneeL: [0.15, 0, 0], hipR: [-1.65, 0, -0.25], kneeR: [0.1, 0, 0], hipsY: -0.05 },
  // got hit: thrown back, arms flung
  staggered: { torso: [-0.38, 0.2, 0.08], head: [-0.5, -0.2, 0], shoulderL: [-0.4, 0, 1.0], elbowL: [-0.5, 0, 0], shoulderR: [-0.5, 0, -1.1], elbowR: [-0.6, 0, 0],
               hipL: [0.35, 0, 0.12], kneeL: [0.4, 0, 0], hipR: [-0.45, 0, -0.12], kneeR: [0.7, 0, 0], hipsY: -0.3 },
  // braced: took a hit and stays standing (toughness)
  braced:    { torso: [0.3, 0, 0], head: [0.15, 0, 0], shoulderL: [-0.5, 0, 0.55], elbowL: [-1.2, 0, 0], shoulderR: [-0.5, 0, -0.55], elbowR: [-1.2, 0, 0],
               hipL: [-0.4, 0, 0.25], kneeL: [0.6, 0, 0], hipR: [0.3, 0, -0.25], kneeR: [0.5, 0, 0], hipsY: -0.42 },
  // one knee down (lost balance)
  kneel:     { torso: [0.35, 0, 0], head: [-0.2, 0, 0], shoulderL: [0.2, 0, 0.3], elbowL: [-0.6, 0, 0], shoulderR: [-0.4, 0, -0.25], elbowR: [-1.0, 0, 0],
               hipL: [-1.5, 0, 0.1], kneeL: [1.55, 0, 0], hipR: [0.2, 0, -0.1], kneeR: [1.75, 0, 0], hipsY: -1.0 },
  // arms open toward the viewer ("what do you think?")
  shrug:     { torso: [-0.04, 0, 0], head: [-0.05, 0, 0.12], shoulderL: [-0.35, 0.3, 0.55], elbowL: [-1.3, 0, 0], shoulderR: [-0.35, -0.3, -0.55], elbowR: [-1.3, 0, 0] },
  flex:      { torso: [-0.05, 0, 0], head: [-0.1, 0, 0], shoulderL: [-0.1, 0, 1.45], elbowL: [-2.0, 0, 0], shoulderR: [-0.1, 0, -1.45], elbowR: [-2.0, 0, 0],
               hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], hipsY: -0.08 },
};

// A strike: from `base`, wind up -> hit -> hold -> recover. Times in seconds from t0.
// Returns the pose and the "impact" value (1 at the moment of contact, fading) to drive shake / flashes.
export function strike(t, t0, base, hit, { windup = null, wind = 0.18, snap = 0.08, hold = 0.12, back = 0.3 } = {}) {
  const P = (p) => (typeof p === 'string' ? FIGHT_POSES[p] : p);
  const b = P(base), h = P(hit), w = windup ? P(windup) : b;
  const t1 = t0 + wind, t2 = t1 + snap, t3 = t2 + hold, t4 = t3 + back;
  let pose;
  if (t < t0) pose = b;
  else if (t < t1) pose = blendPose(b, w, ease.inOut(clamp01((t - t0) / wind)));
  else if (t < t2) pose = blendPose(w, h, ease.out(clamp01((t - t1) / snap)));
  else if (t < t3) pose = h;
  else pose = blendPose(h, b, ease.inOut(clamp01((t - t3) / back)));
  const impact = t < t2 ? 0 : Math.max(0, 1 - (t - t2) / 0.35);
  return { pose, impact, contact: t2 };
}

// Sequence of poses with per-key easing: [[t, 'guard'], [t, 'slipL', ease.out], ...]
export function fightTrack(track, t) {
  const P = (p) => (typeof p === 'string' ? FIGHT_POSES[p] : p);
  if (t <= track[0][0]) return P(track[0][1]);
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, p0] = track[i], [t1, p1, e] = track[i + 1];
    if (t <= t1) return blendPose(P(p0), P(p1), (e || ease.inOut)(clamp01((t - t0) / (t1 - t0))));
  }
  return P(track[track.length - 1][1]);
}

// Fighter's idle bounce (lighter + faster for a speed fighter, slow + heavy for a power fighter)
export function bounce(t, { speed = 1, amount = 1 } = {}) {
  const p = Math.sin(t * 5.2 * speed), q = Math.sin(t * 2.6 * speed);
  return { hipsY: (p * 0.05 - 0.02) * amount, torso: [p * 0.02 * amount, q * 0.04 * amount, 0], head: [-p * 0.015 * amount, 0, 0],
           kneeL: [Math.max(0, p) * 0.08 * amount, 0, 0], kneeR: [Math.max(0, -p) * 0.08 * amount, 0, 0] };
}

// Camera shake (deterministic) after an impact: returns [dx, dy, droll]
export function shake(t, t0, { amp = 0.25, dur = 0.45, freq = 38 } = {}) {
  if (t < t0 || t > t0 + dur) return [0, 0, 0];
  const k = (1 - (t - t0) / dur) ** 2 * amp;
  return [Math.sin((t - t0) * freq) * k, Math.cos((t - t0) * freq * 1.3) * k * 0.7, Math.sin((t - t0) * freq * 0.7) * k * 0.04];
}

// Time remap for slow motion inside a shot: real time t -> scene time, slowed by `rate` between a and b.
export function slowmo(t, a, b, rate = 0.25) {
  if (t <= a) return t;
  if (t <= b) return a + (t - a) * rate;
  return a + (b - a) * rate + (t - b);
}

export { addPose, blendPose, progress, ease, lerp };
