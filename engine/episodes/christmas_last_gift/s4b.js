// Scene 4, second half (51.5 - 56.4 s): out of the clouds, past the giant moon, then down to the last house.
import * as K from './kit.js';
import { SCENES, at, hit } from './vo_cues.js';
import { bigMoon, cloudSea, cottage, snowPile } from '../../lib/christmas_sets.js';
import { bakedSky } from '../../lib/clocktown.js';
import { snowfall, snowGround, snowify, powder, burstPuffs, snowLight } from '../../lib/snow.js';
import { goldTrail, halo } from '../../lib/christmas.js';
import { fawnGallop } from '../../lib/christmas_cast.js';
import { flyRig, ridePose } from './fly.js';
const { THREE, T, V, PI, E, num, ramp, clamp01, pick } = K;
export const T0 = 51.5; const MOON = 52.45, DIVE = 54.35, END = 56.4, VY = -420;
// flight path in three pieces: up out of the clouds, along the moon, down over the village
const P1 = (t) => { const k = clamp01((t - 51.2) / 1.3); return [-6 + 22 * k, -26 + 62 * (1 - Math.pow(1 - k, 2)), -4 - 10 * k]; };
const P2 = (t) => { const u = t - MOON; return [-31 + 27 * u, 20.2 + 1.5 * Math.sin(u * 2.4 + 0.3), 0]; };
const P3 = (t) => { const k = clamp01((t - DIVE + 0.2) / (END - DIVE + 0.3)), e = k * k * (3 - 2 * k) * 0.55 + k * 0.45; return [15 * Math.sin(k * 5.2 + 0.4) * (1 - k * 0.8), VY + 84 - 72 * e, 160 - 268 * k]; };
export const LAST = [2, -148];
export default {
  duration: 4.9, mood: 'mystery', bloom: 0.4,
  setup(ctx) {
    const { scene, stage } = ctx, LT = K.light(ctx, 'night', { half: 20 }), post = K.look(ctx), sky = bakedSky(stage, scene, { mode: 'night', stars: 520, seed: 8, cloudCover: 0.22, moonDir: [0, -1, 0] }), moon = bigMoon(scene, { dir: [0.05, 0.085, -1], r: 0.2, power: 0.74, glow: 0.30 }), up = new THREE.Group(), low = new THREE.Group(); scene.add(up, low);
    const r = K.rng(12), cl = []; for (let i = 0; i < 26; i++) cl.push([-60 + i * 7 + r() * 5, -1 + r() * 8, 6 + r() * 9, 3.5 + r() * 4]); for (let i = 0; i < 16; i++) cl.push([-120 + i * 18 + r() * 10, 6 + r() * 12, -60 - r() * 70, 9 + r() * 12]); const sea = cloudSea(up, { clouds: cl, seed: 6 });
    // the village far below
    const W = 2.2, val = new THREE.Group(); val.scale.setScalar(W); val.position.y = VY; low.add(val); const g0 = new THREE.Group(); g0.position.y = VY; low.add(g0); const hill = (x, z) => 26 * K.smooth((Math.abs(x) - 120) / 260) + 30 * K.smooth((-z - 230) / 300); snowGround(g0, { size: 1500, near: 230, seg: 170, height: hill, bumps: 1.2, seed: 5 }); const mt = T.mountains(g0, { mode: 'night', radius: 430, count: 20, height: [90, 170], seed: 9 }); snowify(mt, { amount: 0.5, noise: 0.45, scale: 0.12 });
    const v = T.village(val, { inner: 0, outer: 92, count: 210, mode: 'night', spacing: 9, seed: 21, lit: 1, avoid: (x, z) => Math.hypot(x * W - LAST[0], z * W - LAST[1]) < 46 || z * W < -96 || Math.abs(x * W) < 19 }), spots = v.spots.map(([x, z]) => [x * W, z * W]); snowify(v.group, { amount: 0.62 }); const pos = []; while (pos.length < 230) { const x = (r() * 2 - 1) * 250, z = 170 - r() * 420; if (Math.hypot(x - LAST[0], z - LAST[1]) < 24 || (Math.abs(x) < 15 && z > LAST[1] - 14) || spots.some(([p, q]) => Math.hypot(p - x, q - z) < 10) || pos.some(([p, q]) => Math.hypot(p * W - x, q * W - z) < 6)) continue; pos.push([x / W, z / W]); }
    T.toonTrees(val, { positions: pos, kind: 'pine', mode: 'night', scale: [0.9, 1.9], seed: 5, colors: [0x1d5a40, 0x2f7a56], heightAt: (x, z) => hill(x * W, z * W) / W - 0.1 }); snowify(val, { amount: 0.62 }); for (const [i, [x, z]] of spots.entries()) if (i % 3 === 0) halo(g0, { color: 0xffa040, size: 30, intensity: 0.34, position: [x, 7, z] });
    const home = cottage({ seed: 1, wall: 0xecd4a8, roof: 0x9a3230 }); home.position.set(LAST[0], 0, LAST[1]); g0.add(home); const hg = halo(g0, { color: 0xffb050, size: 70, intensity: 0.75, position: [LAST[0], 10, LAST[1] + 6] });
    const F = snowfall(scene, { color: 0xc4cff2, count: 2600, size: 0.14, box: [80, 50, 80] }), R = flyRig(ctx, {}), tr1 = goldTrail(up, P1, { t0: 51.2, t1: 52.5, rate: 520, life: 1.6, spread: 1.0, size: 0.62, intensity: 1.7, seed: 3 }), tr2 = goldTrail(up, P2, { t0: MOON - 1.3, t1: DIVE + 0.1, rate: 480, life: 1.9, spread: 1.0, size: 0.5, intensity: 1.7, seed: 4 }), tr3 = goldTrail(low, P3, { t0: DIVE - 0.4, t1: END + 0.1, rate: 520, life: 1.7, spread: 1.0, size: 0.55, intensity: 1.8, seed: 5 });
    const pf = powder(up, [...burstPuffs(51.62, [P1(51.62)[0], 1, P1(51.62)[2]], { n: 34, r: 5, speed: 20, life: 1.5, a: 0.6, seed: 5, up: 1.4 }), ...burstPuffs(51.72, [P1(51.7)[0], 5, P1(51.7)[2]], { n: 18, r: 3, speed: 12, life: 1.2, a: 0.5, seed: 6, up: 2 })], { color: 0xd2dcff });
    return { LT, post, sky, moon, up, low, sea, home, hg, F, R, tr1, tr2, tr3, pf, fl: K.faceLight(scene, { color: 0xffd9a8 }) };
  },
  update(t, { camera, stage, scene, lights }, S) {
    const g = T0 + t, px = stage.height, cut = pick([[0, 'a'], [MOON, 'b'], [DIVE, 'c']], g); T.tick(t); S.sky.update(g); S.up.visible = cut !== 'c'; S.low.visible = cut === 'c';
    const P = { a: P1, b: P2, c: P3 }[cut], p = P(g), q = P(g + 0.06), o = P(g - 0.06), d = V(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), turn = V(...P(g + 0.25)).sub(V(...P(g + 0.05))).normalize();
    const bank = clamp01(Math.abs(turn.x - d.x) * 3) * Math.sign(d.x - turn.x) * 0.5, up = cut === 'b' ? ramp(g, 52.75, 53.1) : cut === 'a' ? 0.4 : 0;
    S.R.set(g, V(...p), d, { roll: cut === 'b' ? 0.05 * Math.sin(g * 3) : bank, gallop: g * (cut === 'b' ? 1.9 : 2.3), pose: { ...ridePose(g, { wave: up, lean: cut === 'c' ? 0.45 : 0.18, look: cut === 'b' ? -0.62 : 0 }), ...(cut === 'b' ? { shoulderR: [-0.5 + 0.05 * Math.sin(g * 9), 0, -0.22], elbowR: [-0.45, 0, 0] } : {}) }, expr: cut === 'c' ? 'surprised' : 'happy', blink: false, glow: 0.55 });
    S.tr1.points.visible = cut === 'a'; S.tr2.points.visible = cut === 'b'; S.tr1.update(g, px); S.tr2.update(g, px); S.tr3.update(g, px); S.pf.update(g); S.home.userData.bulbs?.update(g, 1); S.hg.material.opacity = 0.8 + 0.2 * Math.sin(g * 3);
    const C = V(...p); let cam, k;
    if (cut === 'a') { k = ramp(g, 51.5, MOON); K.rig(camera, [[51.5, { p: [16, 6.5, 30], l: [2, 3, -8], f: 46 }], [51.85, { p: [16, 7, 30], l: [6, 14, -8], f: 46 }, E.out], [MOON, { p: [18, 10, 30], l: [14, 34, -12], f: 46 }]], g, { shake: 0.25 * K.decay(g, 51.62, 4) }); }
    if (cut === 'b') { const u = g - MOON; K.rig(camera, [[MOON, { p: [-26.9, 15.2, 34], l: [-26.6, 18.6, -10], f: 34 }], [DIVE, { p: [18.2, 15.6, 32], l: [17.9, 19.0, -10], f: 34 }, E.lin]], g, {}); S.moon.group.visible = true; }
    if (cut === 'c') { const b = V(...P3(g - 0.42)), back = C.clone().sub(b).normalize(); cam = b.clone().addScaledVector(back, -7).add(V(0, 5.2, 0)); const l = V(...P3(g + 0.5)).lerp(V(LAST[0], VY + 6, LAST[1]), ramp(g, 54.6, 56.0) * 0.8); const f = num([[DIVE, 52], [END, 46]], g); K.rig(camera, [[0, { p: cam.toArray(), l: l.toArray(), f, r: bank * 0.35 }]], g, { shake: 0.05 }); }
    S.moon.follow(camera); S.F.update(g, camera, { wind: [d.x * -14, d.z * -14], fall: 4 + d.y * 14, amount: cut === 'c' ? 0.7 : 0.35, streak: 0.8 });
    S.LT.focus(C.x, C.y - 4, C.z, 16); lights.rim.intensity = cut === 'b' ? 3.4 : 1.9; lights.rim.color.set(cut === 'b' ? 0xffe2a8 : 0x8f8cff); S.fl.set(C.clone().add(cut === 'b' ? V(4, 5, 12) : cut === 'c' ? V(0, 6, 8) : V(5, 2, 12)), cut === 'b' ? 26 : 16); scene.fog.density = cut === 'c' ? 0.0028 : 0.0019; scene.fog.color.set(cut === 'c' ? 0x2b3066 : 0x46509c);
    S.post.dof(30, 0); S.post.bloom = { a: 0.3, b: 0.2, c: 0.34 }[cut]; { const m = cut === 'b' ? [0.42, 0.42, 0.62] : [0.36, 0.43, 0.72]; snowLight(...m); } S.post.flash(g < 52 ? 0.85 * K.decay(g, T0, 6) : g > DIVE ? 0.5 * K.decay(g, DIVE, 9) : 0.45 * K.decay(g, MOON, 9), [0.86, 0.91, 1]); S.post.u.zoom.value.set(0.5, 0.5, cut === 'c' ? 0.05 : 0);
  },
};
