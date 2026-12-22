// Scene 1 (0:00-0:06): the hook. เรด grins and calls the next one over; the dark "?" figure from the end of EP1 cracks open: it is แมน.
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import * as F from '../../lib/forms.js';
import * as X from '../../lib/battle_fx.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { createCast, setCam, PO, mixPose, env, two, one, V, TOP } from './cast.js';
import { createGhost } from './ghost.js';
import { SUBS, LEN, T0, REV } from './timeline.js';

const { clamp01, lerp, ease } = A, whip = 0.96, crack = REV('h1'), tagT = T0('h2') + 0.02, duo = REV('h2') - 0.1, sub = duo + 0.85;
const CUTS = [
  { t: 0, cam: one([2.0, 3.5, 2.4], 'red', 7.2, { p2: [1.3, 3.4, 1.8], h2: 5.6, y: 4.7, y2: 4.95 }) },
  { t: whip, cam: one([2.4, 2.0, -5.6], 'man', 12, { p2: [2.0, 1.9, -5.2], h2: 10.6, y: 3.9 }) },
  { t: crack, cam: one([2.0, 1.9, -5.2], 'man', 10.4, { p2: [1.5, 2.2, -4.2], h2: 8.8, y: 3.9, e: ease.out }) },
  { t: tagT, cam: one([5.6, 3.0, -1.4], 'man', 10.2, { p2: [0.2, 3.5, -3.6], h2: 8.8, y: 4.35 }) },
  { t: duo, cam: one([11.6, 2.4, 0.4], () => [0, 5.0, 0], 16.6, { p2: [10.6, 2.6, -0.4], h2: 15.2, max: 80 }) },
];

export default {
  duration: LEN.s1, mood: 'sunset', bloom: 0.45,
  setup(ctx) {
    const { scene, stage } = ctx, cast = createCast(ctx, { seed: 21 }), ghost = createGhost(scene, { z: 5 }), shards = X.createShards(scene), leak = F.glowSprite(0x39ff88, 1); scene.add(leak);
    const rings = X.createShockRings(scene, [{ t: crack, at: V(0, TOP + 0.05, 5), r: 9, dur: 0.7, color: 0x39ff88 }, { t: crack + 0.1, at: V(0, TOP + 0.05, 5), r: 6, dur: 0.6 }, { t: duo, at: V(0, TOP + 0.05, 0), r: 12, dur: 0.7 }]);
    cast.fx.puffs.add({ t: crack, n: 30, at: V(0, TOP + 0.4, 5), flat: true, spread: 9, life: 1.0, size: [0.9, 2.8], color: 0x7a6a9a, alpha: 0.35 }); cast.fx.sparks.add({ t: crack, n: 70, at: V(0, 4, 5), spread: 14, life: 0.7, grav: 6, size: [0.4, 0.05], color: 0xc8ffdc, color2: 0x39ff88, alpha: 1 }); cast.fx.sparks.add({ t: duo, n: 40, at: V(0, 4.4, 0), spread: 12, life: 0.5, size: [0.4, 0.06], color: 0xffffff, color2: 0xffc060, alpha: 1 });
    cast.mute(); const hud = createHud(1080, 1920), speed = X.createSpeedLines(hud);
    const title = hud.add(textCanvas('แมน  VS  เรด', { size: 152, stroke: '#140a00', strokeWidth: 22 }), { x: 540, y: 1580, z: 6, opacity: 0 }), line2 = hud.add(textCanvas('สุ่ม 5 วง แล้วสู้!', { size: 92, color: '#ffe27a', stroke: '#140a00', strokeWidth: 16 }), { x: 540, y: 1375, z: 6, opacity: 0 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { cast, ghost, shards, leak, rings, stage, hud: { speed, title, line2, subs: createSubs(hud, SUBS.s1) } };
  },
  update(t, { camera }, st) {
    const { cast, ghost, shards, leak, rings, stage, hud } = st, S = cast.fresh(), { M, R, K, G } = S, broke = t >= crack, a = t - crack, dz = t < duo ? 5 : 2.55;
    // plain fighters: nothing has been rolled yet
    Object.assign(M, { z: dz, slime: 0, puddle: 0, bow: 0, earth: 0, show: broke, tag: t < duo ? popScale(t, tagT, { dur: 0.35 }) * 1.15 : 0, tagY: 7.8, pose: PO.guard }); Object.assign(R, { z: -dz, demon: 0, smoke: 0, bat: 0, fire: 0 }); K.k = 0; G.k = 0; S.b = { man: [0, dz], red: [0, -dz] };
    // เรด: "come here"
    const cur = 0.5 + 0.5 * Math.sin(t * 11 - 1.2); R.pose = t < duo ? { shoulderR: [-1.5, 0, -0.22], elbowR: [-0.75 - 0.95 * cur, 0, 0], shoulderL: [-0.75, -0.45, 0.15], elbowL: [-1.7, 0, 0], head: [-0.1, 0.12, 0.12], torso: [-0.04, 0.12, 0] } : PO.guard; R.expr = 'smirk'; R.blink = false; if (t > sub) R.expr = 'angry';
    // แมน bursts out of the shell
    if (broke) { M.pose = mixPose(mixPose(A.POSES.armsCrossed, { shoulderL: [-0.4, 0, 1.75], elbowL: [-0.5, 0, 0], shoulderR: [-0.4, 0, -1.75], elbowR: [-0.5, 0, 0], torso: [-0.18, 0, 0], head: [-0.2, 0, 0], hipL: [-0.1, 0, 0.26], hipR: [0, 0, -0.26], hipsY: -0.1 }, ease.out(clamp01(a / 0.12))), PO.guard, ease.inOut(clamp01((a - 0.55) / 0.4))); M.expr = a < 0.5 ? 'angry' : 'determined'; M.y = 0.7 * Math.sin(Math.PI * clamp01(a / 0.4)); if (t > tagT && t < duo) { M.pose = mixPose(PO.guard, { ...A.POSES.armsCrossed, head: [0, -0.15, 0], torso: [0, 0, 0] }, ease.inOut(clamp01((t - tagT) / 0.3))); M.expr = t > tagT + 0.35 ? 'smirk' : 'determined'; } }
    if (t >= duo) { M.ry = Math.PI - 0.85; R.ry = 0.85; }      // both turned a little to us, like a VS screen
    if (t >= duo) for (const s of [M, R]) s.add = { hipsY: Math.abs(Math.sin(t * 5.2 + s.z)) * 0.08 };
    cast.place(t, S, t); cast.fxUpdate(t); rings.update(t); cast.pool.off();
    const dark = env(t, whip - 0.02, whip + 0.06, crack - 0.02, crack + 0.1); stage.renderer.toneMappingExposure = 1.1 - 0.5 * dark;
    ghost.set(t, { k: broke ? 0 : 1, light: Math.max(dark, broke ? 0 : t < whip ? 0.4 : 0), shake: 0.07 * clamp01((t - 1.15) / 0.3) }); shards.set(a, V(0, TOP, 5));
    const L = clamp01((t - 1.12) / 0.36); leak.visible = t > 1.1 && a < 0.35; leak.position.set(0, 4, 5.6); leak.scale.setScalar(broke ? 9 * (1 - a / 0.35) : 2 + 6 * L); leak.material.opacity = 0.7 * (broke ? 1 : L); if (t > 1.1 && a < 0.6) cast.pool.set(0, V(0, 4, broke ? 1.5 : 7), 0x39ff88, broke ? 60 * (1 - a / 0.6) : 26 * L, 18);
    if (broke && t < duo) cast.pool.set(1, V(4.5, 6, -0.5), 0xdfe6ff, 20, 18); if (t >= duo) cast.pool.set(1, V(6, 6, 1.6), 0xdfe6ff, 16, 18);   // keeps the dark hoodie readable
    // camera
    let i = 0; CUTS.forEach((c, k) => { if (t >= c.t) i = k; }); const c = CUTS[i], end = CUTS[i + 1]?.t ?? LEN.s1, u = clamp01((t - c.t) / (end - c.t)), cam = c.cam(t, S, u);
    if (i === 1) { const w = 1 - ease.out(clamp01((t - whip) / 0.2)); cam[1] = [cam[1][0] + 6 * w, cam[1][1] + 0.4 * w, cam[1][2] - 3 * w]; }      // whip pan
    const hit = Math.max(0, 1 - a / 0.45) * (a > 0 ? 1 : 0), slam = t > duo + 0.1 ? Math.max(0, 1 - (t - duo - 0.1) / 0.35) : 0; setCam(camera, cam, 0, t, { shake: 0.4 * hit + 0.28 * slam + 0.05 * clamp01((t - 1.15) / 0.3) * (broke ? 0 : 1), punch: 0.08 * hit });
    // overlay
    let fl = 0, col = 0xffffff; if (a >= 0 && a < 0.18) { fl = 0.42 * (1 - a / 0.18); col = 0xc8ffdc; } if (t > duo && t < duo + 0.1) fl = 0.4 * (1 - (t - duo) / 0.1);
    hud.speed.set(t, Math.max(0.8 * env(t, whip - 0.03, whip, whip + 0.12, whip + 0.22), 0.8 * env(t, crack - 0.01, crack + 0.03, crack + 0.25, crack + 0.45), 0.6 * env(t, duo, duo + 0.05, duo + 0.4, duo + 0.6)), fl, col);
    const ts = t < duo + 0.1 ? 0 : lerp(2.4, 1, ease.in(clamp01((t - duo - 0.02) / 0.12))); hud.title.set({ scale: ts, opacity: t < duo + 0.02 ? 0 : 1, rot: Math.sin(t * 40) * 0.02 * slam }); hud.line2.set({ scale: popScale(t, sub, { dur: 0.3 }), opacity: t > sub ? 1 : 0 }); hud.subs(t);
  },
};
