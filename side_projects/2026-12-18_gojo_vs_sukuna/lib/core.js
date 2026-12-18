// Core helpers: easing, keyframe tracks, seeded random, camera with shake.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => u * u * (3 - 2 * u);
export const EASE = {
  lin: (u) => u,
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  outBack: (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
  snap: (u) => 1 - Math.pow(1 - u, 6),
  step: (u) => (u >= 1 ? 1 : 0),
};
// window: 0 before a, ramps to 1 over [a,b]
export const win = (t, a, b) => clamp((t - a) / (b - a));
// pulse: rises a->b, holds, falls c->d
export const pulse = (t, a, b, c, d) => Math.min(win(t, a, b), 1 - win(t, c, d));

// Keyframe track. keys: [{t, ease?, arc?, ...numbers}] sorted by t.
// ease on a key controls the segment that ENDS at that key. arc adds a parabolic lift to y on that segment.
export function track(keys) {
  // carry forward values a key leaves out (ease/arc are per-segment, not carried)
  for (let i = 1; i < keys.length; i++) for (const k in keys[i - 1]) if (!(k in keys[i]) && k !== 'ease' && k !== 'arc') keys[i][k] = keys[i - 1][k];
  return (t) => {
    if (t <= keys[0].t) return { ...keys[0] };
    const last = keys[keys.length - 1];
    if (t >= last.t) return { ...last };
    let i = 0; while (keys[i + 1].t < t) i++;
    const a = keys[i], b = keys[i + 1];
    const raw = (t - a.t) / (b.t - a.t);
    const u = (EASE[b.ease || 'io'])(raw);
    const o = {};
    for (const k in a) {
      if (k === 't' || k === 'ease' || k === 'arc') continue;
      const va = a[k], vb = b[k] !== undefined ? b[k] : va;
      o[k] = k === 'f' ? (raw < 0.5 ? va : vb) : typeof va === 'number' ? lerp(va, vb, u) : (u < 0.5 ? va : vb);
    }
    for (const k in b) if (!(k in o) && k !== 't' && k !== 'ease' && k !== 'arc') o[k] = b[k];
    if (b.arc && o.y !== undefined) o.y -= b.arc * 4 * raw * (1 - raw);
    return o;
  };
}

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// smooth 1D noise (sum of sines) for shake
export const wob = (t, seed = 0) =>
  Math.sin(t * 37.1 + seed) * 0.5 + Math.sin(t * 61.7 + seed * 2.3) * 0.3 + Math.sin(t * 97.3 + seed * 4.1) * 0.2;

// shakes: [{t, amp, dur}] -> current offset {x,y,r}
export function shakeAt(t, shakes) {
  let x = 0, y = 0, r = 0;
  for (const s of shakes) {
    const u = (t - s.t) / s.dur;
    if (u < 0 || u > 1) continue;
    const k = s.amp * Math.pow(1 - u, 2);
    x += wob(t, 1) * k; y += wob(t, 7) * k; r += wob(t, 13) * k * 0.0009;
  }
  return { x, y, r };
}

// Apply camera: world point (cam.x, cam.y) at screen centre, zoom cam.z, rotation cam.r
export function applyCam(ctx, cam, W, H) {
  ctx.translate(W / 2, H / 2);
  ctx.rotate(cam.r || 0);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
}

// hit-stop: animation time pauses for d seconds at each stop (real time keeps running for camera shake/snow)
export const hitstop = (stops) => (t) => { let o = t; for (const h of stops) if (t > h.t) o -= Math.min(t - h.t, h.d); return o; };
