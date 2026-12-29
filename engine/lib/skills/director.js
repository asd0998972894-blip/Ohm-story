// Camera director for fights: a list of shots with hard cuts, each shot with its own moving camera, plus shake and zoom punches on the hits.
//   const D = createDirector(SHOTS, W, HITS)     SHOTS = [{ t0, cam: (u, f, r) => ({ pos, look, fov, roll }) , shake }], t0 in fight time
//   D.apply(camera, t)                           t = clip time; the camera keeps gliding during hit-stops and slow motion
// Rules that make a fight fun to watch: change the angle on every beat, low angles make things big, wide shots show scale,
// put a small fighter in the foreground of anything giant, move the camera in the direction of the force, never cut in the middle of a hit.
import * as THREE from 'three';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
export const E = { lin: (u) => u, out: (u) => 1 - (1 - u) ** 3, in: (u) => u * u * u, io: (u) => u * u * (3 - 2 * u), snap: (u) => 1 - Math.pow(1 - u, 6) };
export const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
// dolly from one framing to another
export const dolly = (a, b, e = E.io) => (u) => { const k = e(u); return { pos: mix3(a.pos, b.pos, k), look: mix3(a.look, b.look, k), fov: mix(a.fov ?? 54, b.fov ?? a.fov ?? 54, k), roll: mix(a.roll ?? 0, b.roll ?? a.roll ?? 0, k) }; };
// circle around a point: yaw 0 = from the front (+z), positive = towards +x
export const orbit = (c, d0, d1, y0, y1, h0, h1 = h0, o = {}, e = E.io) => (u) => { const k = e(u), y = mix(y0, y1, k), d = mix(d0, d1, k); return { pos: [c[0] + Math.sin(y) * d, mix(h0, h1, k), c[2] + Math.cos(y) * d], look: c, fov: 54, ...o }; };
export function createDirector(shots, W, hits, { floor = 0.3 } = {}) {
  const S = shots.map((s, i) => ({ ...s, r0: W.real(s.t0), r1: i + 1 < shots.length ? W.real(shots[i + 1].t0) : W.duration }));
  const at = (t) => { let i = 0; while (i < S.length - 1 && S[i + 1].r0 <= t + 1e-6) i++; return i; };
  const look = new THREE.Vector3();
  return {
    shots: S, at,
    apply(camera, t) {
      const i = at(t), s = S[i], f = W.fight(t), c = s.cam(cl((t - s.r0) / (s.r1 - s.r0)), f, t - s.r0); let q = 0, punch = 0;
      for (const h of hits) { const g = t - W.real(h[0]); if (f < h[0] || g > 1.1) continue; const a = Math.max(0, g), k = h[3]; q += k * Math.exp(-a * (k > 2 ? 3.2 : 7)); punch += k * Math.exp(-a * 9); }
      q = Math.min(q, 3.4) * (s.shake ?? 1); const [px, py, pz] = c.pos, d = Math.hypot(px - c.look[0], py - c.look[1], pz - c.look[2]), am = 0.012 * d * q;
      const w = (a, b) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 1.73 + b * 3) * 0.4;
      camera.position.set(px + w(61, 1) * am, Math.max(floor + 0.35, py + w(73, 2) * am), pz + w(57, 4) * am * 0.5); look.set(c.look[0] + w(67, 5) * am * 0.7, c.look[1] + w(79, 7) * am * 0.7, c.look[2]); camera.lookAt(look);
      camera.rotateZ((c.roll || 0) + w(53, 9) * 0.008 * q); camera.fov = c.fov - Math.min(6, punch * 2.2); camera.near = 0.1; camera.far = 900; camera.updateProjectionMatrix(); return i;
    },
  };
}
