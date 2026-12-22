// Scene 6 (1:48-1:56): the goodbye. โอม joins แมน and the cat and asks for comments; then a new "?" figure waits under the spotlight.
import * as THREE from 'three';
import * as A from '../../lib/actions.js';
import * as X from '../../lib/battle_fx.js';
import { createHud, textCanvas, popScale } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';
import { createCast, setCam, mixPose, env, one, V, TOP } from './cast.js';
import { createGhost } from './ghost.js';
import { LEN, T0, T1, REV, REV2 } from './timeline.js';

const { clamp01, lerp, ease } = A, ask = T0('e1') + 0.05, comment = REV('e1'), next = T0('e2') - 0.12, follow = REV('e2'), promise = REV2('e2'), GX = -1.95;
const walkIn = [0.0, 1.05], step = [next + 0.25, next + 1.25];
const POINT = { shoulderR: [-1.5, 0.12, -0.05], elbowR: [-0.08, 0, 0], head: [0, -0.06, 0.06], torso: [0.04, 0.16, 0], shoulderL: [0.1, 0, 0.45], elbowL: [-1.5, 0, 0] };
const SHOW = { shoulderR: [-0.75, 0, -1.0], elbowR: [-0.55, 0, 0], shoulderL: [0.05, 0, 0.12], elbowL: [-0.2, 0, 0], head: [0, -0.3, 0], torso: [0, -0.15, 0] };
const WAVE = (t) => ({ shoulderR: [-0.3, 0, -2.5], elbowR: [-0.5 - 0.35 * Math.sin(t * 9), 0, 0.3 * Math.sin(t * 9)], shoulderL: [0.05, 0, 0.12], elbowL: [-0.2, 0, 0], head: [0, 0, -0.06] });

export default {
  duration: LEN.s6, mood: 'sunset', bloom: 0.45,
  setup(ctx) {
    const { scene, stage, createOhm } = ctx, cast = createCast(ctx, { light: 'split', seed: 31 }), ohm = createOhm(); ohm.root.rotation.order = 'YXZ'; scene.add(ohm.root);
    const ghost = createGhost(scene, { x: GX, z: 5 }), confetti = X.createConfetti(scene, { area: 9, seed: 14 }), rings = X.createShockRings(scene, [{ t: next + 0.12, at: V(GX, TOP + 0.05, 5), r: 6, dur: 0.6, color: 0xb090ff }]);
    cast.fx.puffs.add({ t: next + 0.1, n: 22, at: V(GX, TOP + 0.3, 5), flat: true, spread: 6, life: 1.0, size: [0.9, 2.6], color: 0x6a5a9a, alpha: 0.35 }); cast.mute();
    const hud = createHud(1080, 1920), mk = (s, o, y, z = 6) => hud.add(textCanvas(s, o), { x: 540, y, z, opacity: 0 });
    const T = { ask: mk('ตอนหน้าอยากให้โอมได้อะไร?', { size: 74, stroke: '#140a00', strokeWidth: 14 }, 1790), com: mk('💬 คอมเมนต์มาเลย!', { size: 84, color: '#8fe8ff', stroke: '#04203a', strokeWidth: 15 }, 400), want: mk('อยากมาอยู่ในนี้?', { size: 118, color: '#ffe27a', stroke: '#140a00', strokeWidth: 20 }, 1760), btn: mk('＋ ติดตามไว้เลย!', { size: 86, stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 7, pad: 30, radius: 48 }, 470, 7), prom: mk('เดี๋ยวผมทำให้!', { size: 78, stroke: '#140a00', strokeWidth: 14 }, 320) };
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { cast, ohm, ghost, confetti, rings, stage, T };
  },
  update(t, { camera }, st) {
    const { cast, ohm, ghost, confetti, rings, stage, T } = st, S = cast.fresh(), { M, R, K, G } = S, part2 = t >= next;
    Object.assign(R, { show: false, smoke: 0, bat: 0, demon: 0 }); G.k = 0; Object.assign(M, { x: 2.15, z: 4.9, ry: Math.PI + 0.12, bow: 0, earth: 0, tag: 1, show: !part2, slime: part2 ? 0 : 1, puddle: part2 ? 0 : 1, expr: 'happy' });
    M.pose = mixPose(A.POSES.relaxed, WAVE(t), env(t, 0.9, 1.2, 2.9, 3.2)); M.add = { hipsY: Math.abs(Math.sin(t * 6)) * 0.08 };
    K.k = part2 ? 0 : 1; K.at = [0.1, 0, 2.9]; K.ry = Math.PI; const y = env(t, 2.35, 2.55, 2.9, 3.1); K.set = { sit: 1, lick: env(t, 0.2, 0.35, 1.5, 1.7), meow: y, look: [0, Math.sin(t * 1.4) * 0.2, 0] }; K.scale = 1.1;
    cast.place(t, S, t); cast.fxUpdate(t); rings.update(t); confetti.update(t, -2.6, V(0, TOP, 4)); if (part2) confetti.update(-1, 0, V());
    // โอม walks in from the right, stops beside แมน, then points at us
    const w = clamp01((t - walkIn[0]) / (walkIn[1] - walkIn[0])), w2 = clamp01((t - step[0]) / (step[1] - step[0]));
    let x = lerp(-7.4, -2.05, w), ry = lerp(Math.PI / 2, Math.PI - 0.12, ease.inOut(clamp01((w - 0.75) / 0.25))), walking = w < 1 ? 1 - ease.inOut(clamp01((w - 0.85) / 0.15)) : 0, pose = mixPose(A.POSES.relaxed, POINT, env(t, comment - 0.15, comment + 0.1, 99, 100)); pose = mixPose(pose, WAVE(t), env(t, walkIn[1] - 0.05, walkIn[1] + 0.2, comment - 0.4, comment - 0.15));
    let expr = 'happy';
    if (part2) { x = lerp(7.6, 2.0, w2); ry = lerp(-Math.PI / 2, -Math.PI + 0.1, ease.inOut(clamp01((w2 - 0.75) / 0.25))); walking = w2 < 1 ? 1 - ease.inOut(clamp01((w2 - 0.85) / 0.15)) : 0; pose = mixPose(mixPose(A.POSES.relaxed, SHOW, env(t, step[1] - 0.1, step[1] + 0.15, promise - 0.3, promise - 0.05)), POINT, env(t, promise - 0.2, promise + 0.05, 99, 100)); }
    ohm.root.position.set(x, TOP, 4.8); ohm.root.rotation.y = ry; ohm.setPose(A.addPose(mixPose(pose, A.walk(t, { speed: 1.5 }), walking), A.idle(t + 0.7))); ohm.setExpression(expr, A.isBlinking(t, 3)); cast.pool.off();
    cast.pool.set(0, part2 ? V(2.4, 8, -3) : V(0, 8.5, -4), 0xfff0ea, part2 ? 24 : 29, 24);      // soft light on the faces, so the skin keeps its real colour against the sunset
    const dark = part2 ? ease.out(clamp01((t - next) / 0.2)) : 0; stage.renderer.toneMappingExposure = 1.1 - 0.26 * dark; ghost.set(t, { k: part2 ? clamp01((t - next - 0.05) / 0.3) : 0, light: dark });
    // camera
    const q = clamp01(t / next), q2 = clamp01((t - next) / (LEN.s6 - next)), wide = ease.inOut(clamp01((t - step[0]) / (step[1] - step[0])));
    const cam = part2 ? one([lerp(-1.4, 0.2, wide), 3.2, -8.6], () => [lerp(GX, 0.05, wide), lerp(3.5, 3.7, wide), 4.8], lerp(10.6, 14.8, wide) - q2 * 0.6)(t, S, 0) : one([0.9, 3.4, -9.4], () => [0.02, 3.9, 4.6], 15.6, { p2: [-0.5, 3.5, -8.6], h2: 14.6 })(t, S, q);
    setCam(camera, cam, 0, t, { shake: part2 ? 0.12 * Math.max(0, 1 - (t - next - 0.1) / 0.3) : 0 });
    // overlay
    const wob = Math.sin(t * 5) * 0.012, on = (item, t0, tOut, o = {}) => item.set({ scale: popScale(t, t0, { tOut, outDur: 0.15 }) * (o.k ?? 1), opacity: t >= t0 ? 1 : 0, rot: o.rot ?? 0 });
    on(T.ask, ask, next - 0.15); on(T.com, comment, next - 0.15, { rot: wob }); on(T.want, next + 0.15, null); on(T.btn, follow, null, { k: 1 + 0.045 * Math.sin((t - follow) * 7), rot: wob }); on(T.prom, promise, null);
  },
};
