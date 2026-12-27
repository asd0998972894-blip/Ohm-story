// Scene 5 (p5): why he pretends.  The whispered question, what the owl would do, and whose whale it is.
import * as W from './world.js'; import { LEN } from './vo_cues.js';
const { V, PI, ramp, mix, E } = W, C = W.cut(1.6, 2.86, 4.3, 7.6, 8.74);
const CAM = [
  [[0, { p: [2.6, 5.0, 119], l: [1.9, 3.9, 99], f: 40 }], [1.65, { p: [1.8, 4.9, 115.5], l: [1.2, 4.1, 99.6], f: 37 }]],
  [[1.6, { p: [0.2, 5.0, 110], l: [1.0, 4.7, 99.6], f: 35 }], [2.9, { p: [0.4, 5.0, 108.8], l: [0.95, 4.75, 99.6], f: 34 }]],
  [[2.8, { p: [-3.6, 3.9, 111], l: [1.0, 4.3, 99.8], f: 37 }], [4.35, { p: [-2.6, 4.0, 110], l: [0.9, 4.4, 99.8], f: 35 }]],
  [[4.3, { p: [0, 6, 44], l: [0, 20, -20], f: 64 }], [5.6, { p: [0, 7, 38], l: [0, 21, -28], f: 62 }], [7.65, { p: [0, 14, 8], l: [0, 27, -50], f: 50 }, E.in2]],
  [[7.55, { p: [2.4, 4.9, 118.5], l: [1.6, 5.2, 102], f: 45 }], [8.8, { p: [1.8, 4.7, 116.5], l: [1.3, 5.0, 102], f: 42 }]],
  [[8.7, { p: [0.4, 4.6, 117.5], l: [0.5, 3.7, 102], f: 38 }], [10.6, { p: [0.2, 4.4, 115.5], l: [0.4, 3.8, 102], f: 37 }], [12.3, { p: [-0.6, 4.0, 113.6], l: [-0.3, 3.8, 102], f: 36 }]],
];
export default { duration: LEN.s5, mood: 'day', bloom: 0.36,
  setup(ctx) { const dur = LEN.s5, sc = ctx.scene, M = W.createMatch(ctx, { dur, ballAt: (t) => [-10 + 20 * Math.sin(t * 0.6), -50 + 20 * Math.cos(t * 0.5)], kdir: [-60, 42, 52], follow: 0.2, sky: { top: 0x3a78d8, horizon: 0xffd8a0, cloud: 0xfff0dc, cloudDark: 0xc8a0b0 } }), wh = W.FB.glassWhale(sc, { scale: 1 }), rh = W.FB.stoneRhino(sc), owl = W.FB.nightOwl(sc), gp = W.makePerson(W.GRANDPA), kid = W.makePerson({ ...W.PAO, kid: true, num: undefined, top: 'sweater', topColor: 0x46b070, bottomColor: 0x4a5a8a, accent: 0xffe06a }), or = W.T.glowSprite(sc, { color: 0x8fd8ff, size: 4, intensity: 0.9 }); sc.add(gp.root, kid.root);
    const mk = (pts, s, o) => pts.map((p) => V(...p).multiplyScalar(s).add(o)), eye = Array.from({ length: 40 }, (_, k) => V(Math.sin(k) * 3, 30 + Math.cos(k * 1.7) * 3, -56)), sf = W.FB.starFlow(sc, mk(rh.points.filter((_, k) => k % 2 === 0), 1, V(-19, 0, -20)), eye, { life: 1.2, wait: 0.5, color: 0xffa050, color2: 0xffe0b0, size: 1.1, gain: 0.15, lift: 14 }), sg = W.FB.starFlow(sc, mk(wh.points, 0.75, V(20, 16, -22)), eye, { life: 1.2, wait: 0.5, size: 1.1, gain: 0.15, lift: 14, seed: 9 });
    const motes = W.sparkBurst(sc, { count: 22, color: 0xffd080, speed: 5, size: 0.13, life: 9, gravity: -0.1, intensity: 0.5 }); return { M, wh, rh, owl, gp, kid, or, sf, sg, motes }; },
  update(t, { camera }, { M, wh, rh, owl, gp, kid, or, sf, sg, motes }) {
    const i = C(t), vis = i === 3, mem = i === 5, end = mem ? ramp(t, 10.9, 11.9) : 0;
    M.update(t, { look: vis ? 'night' : mem ? 'past' : 'late', sky: { dark: vis ? 1 : 0, sun: 0.4 }, night: vis ? 1 : 0, crowd: { cheer: 0.3, speed: 3, arms: 0.2 }, score: [2, 2, '88:20', 0], L: vis ? { dim: 0.62 } : {} });
    M.teams(t, (k, j, r) => (vis || mem || r.z > 40 ? { hide: true } : null)); if (vis || mem) { M.X.root.visible = M.G.root.visible = false; if (M.R) M.R.root.visible = false; } else M.star(-20, -40, 0, W.moving({ v: 0, d: 0 }, t));
    // the two of them
    const wk = ramp(t, 0.1, 1.0), lean = ramp(t, 0.85, 1.25) * (1 - ramp(t, 3.0, 3.5));
    if (i < 3) { M.keep(mix(10, 2.35, wk), mix(97, 99.4, wk), mix(-PI / 2, -0.95, ramp(t, 0.7, 1.1)), W.addPose(W.blendPose(W.steps(9 * wk), W.addPose(W.POSES.relaxed, W.idle(t)), ramp(t, 0.8, 1.05)), { torso: [0.22 * lean, 0, 0.0], head: [0.05, 0.12 * lean, 0], shoulderR: [-1.95 * lean, 0.45 * lean, 0], elbowR: [-1.35 * lean, 0, 0] }), t < 1.7 ? 'neutral' : 'puzzled');
      const q = ramp(t, 1.75, 2.0), dn = ramp(t, 2.9, 3.4), hand = ramp(t, 3.5, 4.0); M.ohm(t, 0, 99.6, 0.35, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t)), { head: [0.05 + 0.32 * dn - 0.12 * q * (1 - dn), 0.55 * q * (1 - dn), 0], shoulderR: [-0.75 * hand, 0.2 * hand, 0], elbowR: [-1.1 * hand, 0, 0] }), t < 1.75 ? 'neutral' : t < 2.95 ? 'surprised' : 'sad'); }
    else if (i === 4) { const up = 0.05 * Math.sin(t * 2.2); M.keep(-0.9, 102.6, 0.62, W.addPose({ ...W.HUG, torso: [0.12, 0, 0], head: [-0.05, 0.2, 0.18], shoulderL: [-1.55, -0.15, 0.2], shoulderR: [-1.6, 0.1, -0.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], hipsY: up * 0.3 }, W.idle(t)), 'smile'); M.O.root.visible = false; }
    M.O.root.visible = i < 3; M.pao.root.visible = !vis && !mem; if (vis || mem) { M.shadow(0, 0, -999, 0.01); M.shadow(1, 0, -999, 0.01); } if (i === 4) M.shadow(0, 0, -999, 0.01); M.B.set(t, () => V(3.2, 0.8, 97), { show: i < 3 });
    // what the owl would do: only a black shape with eyes; the giants come apart and are pulled between them
    const br = ramp(t, 5.1, 5.45); owl.set(t, { show: vis, x: 0, y: -2, z: -64, spread: 0.55 + 0.45 * ramp(t, 4.3, 5.6), flap: 0.35 + 0.12 * Math.sin(t * 2), wrap: 0.3, full: 0, glow: 0.55 + 0.45 * ramp(t, 5.2, 7.0), eyes: 1, light: 0, look: [0.12, 0, 0] });
    rh.set(t, { show: vis && t < 5.32, x: -19, z: -20, ry: PI - 0.4, rear: 0.35 * ramp(t, 4.6, 5.2), heat: 1.2 + br * 2, s: 1 }); if (vis) { sf.set(t - 5.2); sg.set(t - 5.55); } else { sf.set(-1); sg.set(-1); }
    // the glass whale: in the vision, beside Pao, and tiny in grandpa's hands
    if (vis) wh.set(t, { show: t < 5.68, x: 20, y: 16 + Math.sin(t * 2), z: -22, ry: PI + 0.5, rx: -0.25, s: 0.75, lit: 1 + 1.5 * ramp(t, 5.4, 5.65) });
    else if (i === 4) wh.set(t, { x: 10.6, y: 5.6 + 0.25 * Math.sin(t * 1.8), z: 97.4, ry: -1.05 + 0.02 * Math.sin(t), rx: 0.04 * Math.sin(t * 1.8), s: 0.52, crack: 0.56, bend: 0.7 });
    else if (mem) { const g = ramp(t, 9.5, 10.6), a = (t - 8.7) * 1.7; wh.set(t, { x: mix(0.75, 0.2 + 1.5 * Math.cos(a), g), y: mix(3.75, 5.3 + 0.35 * Math.sin(a * 1.4), g), z: mix(102.6, 102.7 + 1.2 * Math.sin(a), g), ry: mix(0.9, -a + PI, g), s: mix(0.028, 0.058, g), bend: 1, lit: 1.35 }); } else wh.set(t, { show: false });
    or.visible = mem; if (mem) { or.position.copy(wh.root.position); or.scale.setScalar(3 + 0.4 * Math.sin(t * 4)); }
    gp.root.visible = mem && end < 0.98; kid.root.visible = mem; if (mem) { const g = 1 - ramp(t, 9.9, 10.5); W.stand(gp, 2.35, 101.4, -0.72, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t, 1.3)), { torso: [0.28, 0, 0], head: [0.16, 0, 0], shoulderL: [-1.0 * g - 0.1, -0.35 * g, 0], shoulderR: [-1.0 * g - 0.1, 0.35 * g, 0], elbowL: [-0.75 * g, 0, 0], elbowR: [-0.75 * g, 0, 0] }), 'smile'); const u = ramp(t, 9.2, 9.8); W.stand(kid, -1.5, 102.1, 0.85 - 0.3 * end, W.addPose(W.addPose(W.POSES.relaxed, W.idle(t + 1, 1.4)), { head: [-0.28 * u, 0, 0], shoulderL: [-1.5 * u, -0.2, 0], shoulderR: [-1.5 * u, 0.2, 0], elbowL: [-0.5 * u, 0, 0], elbowR: [-0.5 * u, 0, 0] }), end > 0.5 ? 'sad' : t > 9.3 ? 'wow' : 'smile'); M.shadow(2, 2.35, 101.4, 3.2 * (1 - end)); gp.meshes.forEach((m) => { m.material.transparent = end > 0; m.material.opacity = 1 - end; m.castShadow = end < 0.5; }); gp.face.material.opacity = 1 - end; }
    motes.set(mem ? t - 8.0 : -1, V(1, 4, 102)); if (mem) M.X.root.visible = false;
    W.shot(camera, CAM, i, t, { shake: vis ? 0.05 + W.kick(t, 5.3, 0.25, 5) : 0 }); if (i < 3 || i === 4) M.clear(camera, [V(0, 4, 100), V(4, 5, 104)], 4);
    M.L.focus(vis ? 0 : 1, vis ? -14 : 101, vis ? 60 : 22); M.post.dof(camera.position.distanceTo(mem ? V(0.4, 4, 102) : i === 4 ? V(1.5, 4.5, 104) : V(0.8, 4.6, 100)), vis ? 0 : i === 0 ? 0.6 : 0.9, 9, 0.12); } };
