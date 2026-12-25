// Fight poses. Written with the weapon on the far side, then mirrored (mir) so sword and shield face the camera (which stays on -x).
const LEGS = { hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.2, 0, 0], hipsY: -0.18 };
const LUNGE = { hipR: [-0.75, 0, -0.1], kneeR: [0.75, 0, 0], hipL: [0.55, 0, 0.1], kneeL: [0.25, 0, 0], hipsY: -0.42 };
const KNEE = { hipL: [-1.5, 0, 0.12], kneeL: [1.5, 0, 0], hipR: [0.05, 0, -0.1], kneeR: [1.5, 0, 0], footR: [0.4, 0, 0], hipsY: -1.2 };
export const P = {
  // สปาย (sword in the right hand, near the camera)
  ready: { torso: [0.1, -0.3, 0], head: [-0.05, 0.1, 0], shoulderR: [-0.85, 0, -0.35], elbowR: [-0.95, 0, 0], shoulderL: [-0.75, 0, 0.35], elbowL: [-1.35, 0, 0], ...LEGS },
  wind: { torso: [-0.15, -0.5, 0], head: [0.05, 0.25, 0], shoulderR: [-2.75, 0, -0.35], elbowR: [-0.55, 0, 0], shoulderL: [-1.1, 0, 0.3], elbowL: [-0.5, 0, 0], ...LEGS },
  slash: { torso: [0.42, 0.35, 0], head: [-0.35, -0.15, 0], shoulderR: [-0.75, 0.25, 0.15], elbowR: [-0.05, 0, 0], shoulderL: [0.6, 0, 0.6], elbowL: [-0.5, 0, 0], ...LUNGE },
  cast: { torso: [0.08, -0.55, 0], head: [-0.05, 0.35, 0], shoulderL: [-1.52, 0, 0.12], elbowL: [-0.03, 0, 0], shoulderR: [0.25, 0, -0.45], elbowR: [-0.5, 0, 0], ...LEGS },
  skySword: { torso: [-0.1, -0.2, 0], head: [-0.5, 0, 0], shoulderR: [-1.75, 0, -0.1], elbowR: [-0.05, 0, 0], shoulderL: [0.3, 0, 0.7], elbowL: [-0.4, 0, 0], hipL: [-0.2, 0, 0.18], hipR: [0.15, 0, -0.18], hipsY: -0.1 },
  callUp: { torso: [-0.12, 0, 0], head: [-0.4, 0, 0], shoulderL: [-2.75, 0, 0.35], elbowL: [-0.2, 0, 0], shoulderR: [-2.75, 0, -0.35], elbowR: [-0.2, 0, 0], hipL: [-0.2, 0, 0.18], hipR: [0.15, 0, -0.18], hipsY: -0.1 },
  hurl: { torso: [0.45, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.35, 0, 0.1], elbowL: [0, 0, 0], shoulderR: [-1.35, 0, -0.1], elbowR: [0, 0, 0], ...LUNGE },
  hurt: { torso: [-0.45, 0.15, 0.05], head: [0.35, 0.1, 0.1], shoulderL: [-0.9, 0, 0.9], elbowL: [-0.6, 0, 0], shoulderR: [-0.7, 0, -0.95], elbowR: [-0.5, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.25, 0, 0], hipR: [0.2, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.15 },
  howl: { torso: [-0.25, 0, 0], head: [-0.6, 0, 0], shoulderL: [0.45, 0, 0.9], elbowL: [-0.9, 0, 0], shoulderR: [0.45, 0, -0.9], elbowR: [-0.9, 0, 0], hipL: [-0.25, 0, 0.22], kneeL: [0.3, 0, 0], hipR: [-0.25, 0, -0.22], kneeR: [0.3, 0, 0], hipsY: -0.12 },
  kneel: { torso: [0.35, -0.15, 0], head: [-0.1, 0.1, 0], shoulderR: [-0.55, 0, -0.2], elbowR: [-0.15, 0, 0], shoulderL: [-0.9, 0, 0.05], elbowL: [-0.7, 0, 0], ...KNEE },
  // เรด (shield on the left arm, near the camera)
  guard: { torso: [0.1, 0.3, 0], head: [-0.05, -0.1, 0], shoulderL: [-0.6, 0, 0.18], elbowL: [-1.0, 0, 0], shoulderR: [-0.8, 0, -0.35], elbowR: [-1.5, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.18 },
  bashWind: { torso: [-0.05, 0.65, 0], head: [0, -0.35, 0], shoulderL: [0.35, 0, 0.35], elbowL: [-1.5, 0, 0], shoulderR: [-0.9, 0, -0.2], elbowR: [-0.8, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.2 },
  bash: { torso: [0.3, -0.5, 0], head: [-0.25, 0.3, 0], shoulderL: [-1.5, 0, 0], elbowL: [-0.12, 0, 0], shoulderR: [0.5, 0, -0.5], elbowR: [-0.8, 0, 0], hipL: [-0.75, 0, 0.1], kneeL: [0.75, 0, 0], hipR: [0.55, 0, -0.1], kneeR: [0.25, 0, 0], hipsY: -0.42 },
  beam: { torso: [0.08, 0.55, 0], head: [-0.05, -0.35, 0], shoulderR: [-1.52, 0, -0.08], elbowR: [-0.03, 0, 0], shoulderL: [0.1, 0, 0.45], elbowL: [-0.6, 0, 0], hipR: [-0.35, 0, -0.12], kneeR: [0.35, 0, 0], hipL: [0.3, 0, 0.12], kneeL: [0.2, 0, 0], hipsY: -0.18 },
  block: { torso: [0.25, -0.15, 0], head: [0.05, 0.05, 0], shoulderL: [-0.95, -0.1, 0.02], elbowL: [-0.6, 0, 0], shoulderR: [-1.0, 0.2, -0.1], elbowR: [-1.0, 0, 0], ...LUNGE },
  power: { torso: [-0.15, 0, 0], head: [-0.25, 0, 0], shoulderL: [-0.2, 0, 1.3], elbowL: [-0.5, 0, 0], shoulderR: [-0.2, 0, -1.3], elbowR: [-0.5, 0, 0], hipL: [-0.4, 0, 0.2], kneeL: [0.6, 0, 0], hipR: [-0.4, 0, -0.2], kneeR: [0.6, 0, 0], hipsY: -0.35 },
  leap: { torso: [0.1, 0, 0], head: [0.25, 0, 0], shoulderL: [-2.6, 0, 0.35], elbowL: [-0.5, 0, 0], shoulderR: [-2.6, 0, -0.35], elbowR: [-0.5, 0, 0], hipL: [-1.0, 0, 0.12], kneeL: [1.5, 0, 0], hipR: [-0.6, 0, -0.12], kneeR: [1.3, 0, 0] },
  pound: { torso: [0.8, 0, 0], head: [-0.5, 0, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.1, 0, 0], shoulderR: [-0.9, 0, -0.1], elbowR: [-0.1, 0, 0], hipL: [-1.3, 0, 0.25], kneeL: [1.6, 0, 0], hipR: [-1.3, 0, -0.25], kneeR: [1.6, 0, 0], footL: [-0.3, 0, 0], footR: [-0.3, 0, 0], hipsY: -1.1 },
  flung: { torso: [-0.3, 0, 0], head: [0.3, 0, 0], shoulderL: [-0.8, 0, 1.6], elbowL: [-0.4, 0, 0], shoulderR: [-0.8, 0, -1.6], elbowR: [-0.4, 0, 0], hipL: [-0.9, 0, 0.2], kneeL: [0.4, 0, 0], hipR: [-0.5, 0, -0.2], kneeR: [0.6, 0, 0] },
  lying: { shoulderL: [-0.1, 0, 1.1], elbowL: [-0.2, 0, 0], shoulderR: [-0.1, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.35, 0] },
  // ending
  pointCam: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.12] },
  swordRest: { shoulderR: [-0.6, 0, -0.35], elbowR: [-1.0, 0, 0], shoulderL: [0, 0, 0.18], elbowL: [-0.3, 0, 0], torso: [0, 0.08, 0] },
  presentL: { shoulderL: [-0.75, 0, 0.75], elbowL: [-0.5, 0, 0], head: [0.05, 0.35, 0], torso: [0, 0.2, 0], shoulderR: [0.05, 0, -0.12] },
  presentR: { shoulderR: [-0.75, 0, -0.75], elbowR: [-0.5, 0, 0], head: [0.05, -0.35, 0], torso: [0, -0.2, 0], shoulderL: [0.05, 0, 0.12] },
};
P.stare = { ...P.ready, head: [0.1, -0.12, 0], torso: [0.2, -0.3, 0], shoulderR: [-0.75, 0, -0.7], elbowR: [-0.9, 0, 0], shoulderL: [-0.6, 0, 0.8], elbowL: [-1.0, 0, 0], hipsY: -0.3 };
P.kneelR = { ...P.kneel, torso: [0.35, 0.2, 0], shoulderL: [-0.9, 0, 0.1], elbowL: [-0.5, 0, 0], shoulderR: [-0.5, 0, -0.15], elbowR: [-0.9, 0, 0] };
P.drain = { shoulderL: [-0.9, 0, 0.7], shoulderR: [-0.9, 0, -0.7], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0, 0] };
P.dodge = { torso: [-0.1, 0, 0.42], head: [0, 0, -0.25], shoulderL: [-0.5, 0, 1.2], elbowL: [-0.6, 0, 0], shoulderR: [-0.5, 0, -0.7], elbowR: [-0.9, 0, 0], hipL: [0, 0, 0.45], kneeL: [0.2, 0, 0], hipR: [-0.5, 0, -0.1], kneeR: [0.9, 0, 0], hipsY: -0.35 };
P.sick = { torso: [0.42, 0, 0], head: [0.2, 0, 0], shoulderL: [-0.75, -0.5, 0.1], elbowL: [-1.35, 0, 0], shoulderR: [-0.75, 0.5, -0.1], elbowR: [-1.35, 0, 0], hipL: [-0.2, 0, 0.08], kneeL: [0.35, 0, 0], hipR: [-0.2, 0, -0.08], kneeR: [0.35, 0, 0], hipsY: -0.1 };
P.guardUp = { shoulderL: [-1.45, -0.55, 0], elbowL: [-1.3, 0, 0], shoulderR: [-1.45, 0.55, 0], elbowR: [-1.3, 0, 0], torso: [0.25, 0, 0], head: [0.25, 0, 0], hipL: [-0.45, 0, 0.06], kneeL: [0.5, 0, 0], hipR: [0.35, 0, -0.06], kneeR: [0.1, 0, 0] };
P.shrug = { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.1, 0, 0.12] };
P.rubHead = { shoulderR: [-2.5, 0, -0.35], elbowR: [-1.7, 0, 0], head: [0.15, 0, -0.12], shoulderL: [0, 0, 0.1] };
P.spun = { torso: [-0.2, 0, 0], head: [-0.35, 0, 0.1], shoulderL: [-0.6, 0, 1.9], elbowL: [-0.4, 0, 0], shoulderR: [-0.6, 0, -1.9], elbowR: [-0.4, 0, 0], hipL: [-0.7, 0, 0.3], kneeL: [0.7, 0, 0], hipR: [-0.2, 0, -0.3], kneeR: [0.9, 0, 0] };
export function mir(p) {
  const o = {};
  for (const [k, v] of Object.entries(p)) {
    const n = /L$/.test(k) ? k.slice(0, -1) + 'R' : /R$/.test(k) ? k.slice(0, -1) + 'L' : k;
    o[n] = Array.isArray(v) ? [v[0], -v[1], -v[2]] : v;
  }
  return o;
}
export const M = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, mir(v)]));
