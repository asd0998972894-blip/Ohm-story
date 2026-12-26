// Brawl: continuous 3D fighting for the blocky fighters (Ohm, Red, viewers), the way the Stickman format moves.
// Nobody waits for a turn: both fighters have their own key track and overlap freely. Pure function of time.
//   - one smooth curve runs through all keys (Hermite), so a move flows into the next; `stop` keys land hard
//   - planted feet stay put on the floor (leg IK), long moves become a run whose steps match the distance covered
//   - timeWarp(): hit-stop and slow motion; realTime() gives the clip time of a fight beat, for sound
// Fighters move along world x. yaw 0 = facing +x, Math.PI = facing -x.
const THIGH = 1.08, SHIN = 0.98, HIP = 2.5, ANKLE = 0.42, HIPX = 0.5;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = (x) => x * x * (3 - 2 * x);
const J = ['torso', 'head', 'shoulderL', 'elbowL', 'shoulderR', 'elbowR'];

// ---- moves: upper body angles, hip height, and where the feet are (z forward, y up; relative to the body)
const P = (torso, head, sL, eL, sR, eR, hy, L, R) => ({ torso, head, shoulderL: sL, elbowL: [eL, 0, 0], shoulderR: sR, elbowR: [eR, 0, 0], hy, L, R });
const flip = (v) => [v[0], -v[1], -v[2]];
export const mirror = (p) => ({ torso: flip(p.torso), head: flip(p.head), shoulderL: flip(p.shoulderR), elbowL: p.elbowR, shoulderR: flip(p.shoulderL), elbowR: p.elbowL, hy: p.hy, L: p.R, R: p.L });
export const MOVES = {
  guard: P([0.14, -0.3, 0], [-0.08, 0.28, 0], [-1.15, 0, 0.1], -1.6, [-0.8, 0, -0.15], -2, -0.3, [0.8, 0], [-0.8, 0]),
  windR: P([0.05, -0.8, 0], [0, 0.7, 0], [-1.3, 0, 0.1], -1.3, [0.5, 0, -0.35], -2, -0.38, [0.9, 0], [-0.8, 0]),
  punchR: P([0.24, 0.7, 0], [-0.2, -0.6, 0], [-0.5, 0, 0.3], -2, [-1.72, 0, -0.42], -0.02, -0.42, [1.15, 0], [-1.0, 0.05]),
  hookR: P([0.12, 1.15, 0.05], [-0.1, -0.9, 0], [-0.7, 0, 0.3], -1.9, [-1.62, 0, -0.75], -0.7, -0.4, [1.0, 0], [-0.9, 0.05]),
  bodyR: P([0.55, 0.75, 0], [-0.4, -0.6, 0], [-1.1, 0, 0.2], -2, [-1.5, 0, -0.4], -0.1, -0.85, [1.2, 0], [-1.0, 0]),
  uwindR: P([0.6, -0.55, 0], [-0.5, 0.5, 0], [-1.0, 0, 0.1], -1.8, [0.35, 0, -0.2], -1.4, -1.0, [0.8, 0], [-0.7, 0]),
  upperR: P([-0.25, 0.6, 0], [-0.25, -0.5, 0], [0.2, 0, 0.35], -1.4, [-2.55, 0, -0.25], -0.35, 0.0, [0.6, 0], [-0.6, 0.1]),
  block: P([0.12, 0, 0], [0.1, 0, 0], [-1.5, 0, -0.35], -1.75, [-1.5, 0, 0.35], -1.75, -0.42, [0.8, 0], [-0.9, 0]),
  duck: P([0.75, 0.35, 0], [-0.55, -0.3, 0], [-0.9, 0, 0.1], -2, [-0.8, 0, -0.15], -2, -1.2, [0.9, 0], [-0.7, 0]),
  slip: P([-0.45, -0.35, 0.25], [0.25, 0.3, 0], [-0.9, 0, 0.2], -1.8, [-0.5, 0, -0.3], -1.8, -0.4, [0.8, 0], [-0.9, 0]),
  slide: P([-0.75, 0.2, 0], [0.5, 0, 0], [0.6, 0, 0.6], -0.5, [0.6, 0, -0.6], -0.5, -1.65, [1.9, 0], [0.9, 0.1]),
  hitHead: P([-0.4, 0.55, 0], [-0.55, 0.5, 0.1], [-0.35, 0, 0.75], -0.7, [-0.1, 0, -0.9], -0.6, -0.2, [0.7, 0], [-1.0, 0]),
  hitBody: P([0.8, 0, 0], [0.25, 0, 0], [-1.0, 0, 0.35], -0.9, [-1.0, 0, -0.35], -0.9, -0.55, [0.6, 0], [-0.8, 0]),
  chamberR: P([-0.1, -0.2, 0], [0, 0.2, 0], [-0.9, 0, 0.4], -1.6, [-0.4, 0, -0.5], -1.5, -0.1, [0, 0], [0.7, 1.5]),
  kickR: P([-0.6, 0.35, 0], [0.45, -0.3, 0], [-0.4, 0, 0.8], -1.2, [0.3, 0, -0.7], -0.8, -0.02, [0, 0], [2.3, 3.0]),
  load: P([0.6, 0, 0], [-0.4, 0, 0], [0.7, 0, 0.25], -0.6, [0.7, 0, -0.25], -0.6, -1.15, [0.5, 0], [-0.5, 0]),
  tuck: P([0.3, -0.2, 0], [-0.2, 0.2, 0], [-1.0, 0, 0.3], -1.6, [-0.6, 0, -0.3], -1.8, 0, [0.6, 1.2], [-0.4, 0.9]),
  flyKick: P([-0.5, 0.4, 0], [0.4, -0.3, 0], [-0.6, 0, 0.9], -0.9, [0.4, 0, -0.8], -0.6, 0, [-0.2, 1.3], [2.3, 2.1]),
  airPunchR: P([0.3, 0.75, 0], [-0.3, -0.6, 0], [0.3, 0, 0.5], -1.6, [-1.6, 0, -0.42], 0, 0, [0.5, 1.0], [-1.0, 0.7]),
  axeUp: P([-0.3, 0, 0], [0.3, 0, 0], [-0.2, 0, 1.0], -0.5, [-0.2, 0, -1.0], -0.5, 0, [-0.3, 0.6], [1.5, 4.2]),
  axeDown: P([0.6, 0, 0], [-0.3, 0, 0], [0.4, 0, 0.8], -0.5, [0.4, 0, -0.8], -0.5, 0, [-0.7, 0.8], [2.1, 1.4]),
  limp: P([-0.25, 0, 0], [-0.4, 0, 0], [-0.7, 0, 0.9], -0.3, [-0.7, 0, -0.9], -0.3, 0, [0.7, 0.5], [0.4, 0.2]),
  lie: P([0, 0, 0], [0.05, 0.3, 0], [-0.1, 0, 1.2], -0.2, [-0.1, 0, -1.3], -0.3, 0, [0.25, 0.1], [0.05, 0]),
  ball: P([1.0, 0, 0], [0.7, 0, 0], [-1.2, 0, 0.1], -1.9, [-1.2, 0, -0.1], -1.9, 0, [1.0, 1.7], [0.9, 1.6]),
  charge: P([0.05, -0.7, 0], [0, 0.6, 0], [-0.4, 0, 0.1], -1.9, [0.3, 0, 0], -1.7, -0.6, [0.9, 0], [-0.8, 0]),
  cast: P([0.25, 0, 0], [-0.2, 0, 0], [-1.5, 0, -0.3], -0.15, [-1.5, 0, 0.3], -0.15, -0.5, [1.1, 0], [-1.0, 0]),
  stagger: P([0.35, 0.3, 0.15], [0.4, 0.2, 0], [-0.2, 0, 0.5], -0.5, [-0.3, 0, -0.3], -0.8, -0.5, [0.6, 0], [-0.9, 0]),
  stand: P([0.05, 0, 0], [0.05, 0, 0], [0.05, 0, 0.12], -0.3, [0.05, 0, -0.12], -0.3, -0.06, [0.35, 0], [-0.35, 0]),
  fistUp: P([-0.1, 0.2, 0], [-0.15, -0.1, 0], [0.05, 0, 0.2], -0.5, [-2.85, 0, -0.2], -0.2, -0.05, [0.45, 0], [-0.4, 0]),
};
for (const k of Object.keys(MOVES)) if (k.endsWith('R')) MOVES[k.slice(0, -1) + 'L'] = mirror(MOVES[k]);

// ---- track: keys = [time, move, x, { yaw, air, pitch, z, stop, run, slide }] ; yaw, air, pitch, z carry over / default 0
export function brawlTrack(keys, { seed = 1 } = {}) {
  let yaw = 0, z = 0;
  const K = keys.map(([t, name, x, o = {}]) => {
    const m = MOVES[name]; if (!m) throw new Error('unknown move ' + name);
    yaw = o.yaw ?? yaw; z = o.z ?? z;
    const k = { t, m, ...o, x, yaw, z, air: o.air || 0, pitch: o.pitch || 0 };
    k.v = [x, z, k.air, yaw, k.pitch, m.hy, ...J.flatMap((j) => m[j])];
    k.ground = k.air < 0.02 && k.air > -0.02 && Math.abs(Math.sin(k.pitch / 2)) < 0.05;
    k.feet = { L: footWorld(k, m.L, 1), R: footWorld(k, m.R, -1) };
    return k;
  });
  function footWorld(k, [fz, fy], side) { const c = Math.cos(k.yaw), s = Math.sin(k.yaw), lx = side * HIPX * 1.1; return [k.x + fz * c + lx * s * 1, fy, k.z - fz * s - lx * c]; }   // local +z -> (cos, -sin)
  K.forEach((k, i) => { const a = K[i - 1], b = K[i + 1]; k.d = k.v.map((v, j) => (!a || !b || k.stop ? 0 : 0.75 * (b.v[j] - a.v[j]) / (b.t - a.t)));
    // no overshoot past a turning point
    if (a && b) k.d = k.d.map((d, j) => ((k.v[j] - a.v[j]) * (b.v[j] - k.v[j]) <= 0 ? 0 : d)); });
  const seg = (t) => { let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++; const a = K[i], b = K[i + 1], h = b.t - a.t; return { a, b, h, w: clamp((t - a.t) / h) }; };
  const value = ({ a, b, h, w }, j) => { const w2 = w * w, w3 = w2 * w; return (2 * w3 - 3 * w2 + 1) * a.v[j] + (w3 - 2 * w2 + w) * h * a.d[j] + (3 * w2 - 2 * w3) * b.v[j] + (w3 - w2) * h * b.d[j]; };
  return function at(t) {
    const s = seg(t), { a, b, w } = s, lead = seg(t + 0.018), V = (j) => value(s, j);          // the torso leads the arms by a moment
    const br = Math.sin(t * 6 + seed) * 0.025, st = { x: V(0), z: V(1), air: V(2), yaw: V(3), pitch: V(4), pose: {} };
    let hy = V(5) + br * 0.6;
    J.forEach((j, n) => { const u = j === 'torso' ? lead : s; st.pose[j] = [0, 1, 2].map((q) => value(u, 6 + n * 3 + q)); });
    st.pose.torso[0] += br; st.pose.shoulderL[0] -= br; st.pose.shoulderR[0] -= br;
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), ground = a.ground && b.ground, dist = Math.hypot(b.x - a.x, b.z - a.z), run = ground && (b.run ?? (dist > 2.6 && !b.slide));
    const blend = run ? Math.min(1, w * 5, (1 - w) * 5) : 0;
    if (blend) {                                                                                // sprint: lean in, arms pump
      st.pose.torso[0] += 0.3 * blend * Math.sign((b.x - a.x) * cy || 1); hy -= 0.12 * blend;
    }
    const feet = {};
    for (const [side, sg] of [['L', 1], ['R', -1]]) {
      const lz0 = lerp(a.m[side][0], b.m[side][0], smooth(w)), ly0 = lerp(a.m[side][1], b.m[side][1], smooth(w)); let lx = sg * HIPX * 1.1, ly = ly0, lz = lz0;
      if (ground) {
        const A = a.feet[side], B = b.feet[side], d = Math.hypot(B[0] - A[0], B[2] - A[2]), first = (sg > 0) === (seed + Math.round(a.t * 10)) % 2 > 0;
        const u = b.slide || d < 0.3 ? w : smooth(clamp((w - (first ? 0 : 0.25)) / 0.75));
        const wx = lerp(A[0], B[0], u) - st.x, wz = lerp(A[2], B[2], u) - st.z; lz = wx * cy - wz * sy; lx = clamp(wx * sy - wz * cy, -1.1, 1.1);
        ly = lerp(A[1], B[1], u) + (b.slide || d < 0.3 ? 0 : Math.sin(Math.PI * u) * Math.min(0.55, d * 0.35));
        if (blend) {                                                                            // run cycle driven by distance: a planted foot moves back exactly as the body passes
          const go = Math.abs(st.x - a.x), C = 5.2, p = (((go / C + (sg > 0 ? 0 : 0.5)) % 1) + 1) % 1, half = C * 0.36 / 2; let fz, fy = 0;
          if (p < 0.36) fz = half - (p / 0.36) * 2 * half; else { const q = (p - 0.36) / 0.64; fz = -half + smooth(q) * 2 * half; fy = Math.sin(Math.PI * q) * 1.0; }
          fz *= Math.sign((b.x - a.x) * cy || 1); lz = lerp(lz, fz, blend); ly = lerp(ly, fy, blend); feet['f' + side] = fz;
        }
      }
      legIK(st.pose, side, lx, ly + ANKLE - (HIP + hy), lz, sg);
    }
    if (blend) for (const [sh, el, o] of [['shoulderL', 'elbowL', 'fR'], ['shoulderR', 'elbowR', 'fL']]) { st.pose[sh][0] = lerp(st.pose[sh][0], -feet[o] * 0.9 - 0.1, blend * 0.8); st.pose[el][0] = lerp(st.pose[el][0], -1.7, blend * 0.8); }
    st.pose.hipsY = hy; st.skid = b.slide && ground && dist > 0.8 ? Math.sin(Math.PI * w) : 0;
    return st;
  };
}
function legIK(pose, side, x, y, z, sg) {
  if (z < 0.3) y = Math.min(y, -0.5);                                                               // a leg behind the body never folds above the hip
  const lat = Math.atan2(x - sg * HIPX, -y), D = Math.min(THIGH + SHIN - 0.01, Math.max(0.5, Math.hypot(y, z)));
  const dir = Math.atan2(-z, -y), A = Math.acos(clamp((THIGH ** 2 + D * D - SHIN ** 2) / (2 * THIGH * D), -1, 1)), B = Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - D * D) / (2 * THIGH * SHIN), -1, 1));
  const hip = dir - A, knee = Math.PI - B;
  pose['hip' + side] = [hip, 0, clamp(lat, -0.4, 0.4)]; pose['knee' + side] = [knee, 0, 0];
  pose['foot' + side] = [-(hip + knee) * clamp(1 - (y + 2.2) * 0.8, 0.15, 1), 0, 0];                  // flat on the floor, relaxed in the air
}

// put a state on a fighter: spins and flips turn around the hips
export function applyBrawl(f, st, floor = 0) {
  f.setPose(st.pose); const r = f.root, H = 2.45; r.rotation.set(st.pitch, st.yaw + Math.PI / 2, 0, 'YXZ');
  const fwd = Math.sin(st.pitch) * H; r.position.set(st.x - fwd * Math.cos(st.yaw), floor + st.air + H - Math.cos(st.pitch) * H, st.z + fwd * Math.sin(st.yaw));
}

// ---- time: stops = [[fightTime, seconds held]], slow = [[from, to, speed]]. fight(realT) and real(fightT)
export function timeWarp({ stops = [], slow = [], end }) {
  const cuts = [...new Set([0, end, ...stops.map((s) => s[0]), ...slow.flatMap((s) => [s[0], s[1]])])].sort((a, b) => a - b), tab = [[0, 0]]; let r = 0;
  cuts.forEach((c, i) => { const h = stops.find((s) => s[0] === c); if (h) { r += h[1]; tab.push([r, c]); } if (i < cuts.length - 1) { const n = cuts[i + 1], sp = slow.find((s) => c >= s[0] && n <= s[1])?.[2] ?? 1; r += (n - c) / sp; tab.push([r, n]); } });
  const interp = (x, p, q) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][p]) { const a = tab[i - 1], b = tab[i]; return b[p] === a[p] ? a[q] : lerp(a[q], b[q], (x - a[p]) / (b[p] - a[p])); } return tab[tab.length - 1][q]; };
  return { fight: (t) => interp(t, 0, 1), real: (t) => interp(t, 1, 0), duration: r };
}
