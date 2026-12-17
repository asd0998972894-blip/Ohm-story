// Spin Battle EP2, shot 4 (12.5 s): the win, the thank-you, and the call to action.
//  0.0-1.75  "ก้าวชนะ!"                       low hero shot: Kao raises the spear, the phoenix circles, confetti, "@ก้าว ชนะ!"
//  1.75-4.9  "ขอบคุณก้าว... คนดูคนแรกของช่อง!"  Kao waves at the camera; behind him Red pulls back together from jelly and sulks
//  4.9-8.0   "ตอนหน้าอยากให้โอมสุ่มได้อะไร..."   crane up and back over the ring, comment card
//  8.0-12.5  "ถ้าอยากมาอยู่ในนี้... ติดตามไว้เลย"   the arena goes dark, a "?" viewer silhouette stands in a spotlight, follow button
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createViewer } from '../../lib/viewer.js';
import { setViews } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';
import { CUES, SHOT_LENGTH } from './vo_cues.js';
import { GOBLIN_SCALE, arenaLights, buildCast, merge, track, stepAt, spotBeam } from './common.js';

const DURATION = SHOT_LENGTH.outro;
const cue = Object.fromEntries(CUES.outro.map((c) => [c.id, c]));
const T = {
  win: cue.e1.t, thanks: cue.e2.t, name: cue.e2.t + cue.e2.rv, next: cue.e3.t, comment: cue.e3.t + 1.5,
  dark: 8.0, follow: cue.e4.t + cue.e4.rv, end: DURATION,
};
const SHOT_B = 1.75, SHOT_C = 4.9;
const K = new THREE.Vector3(0.8, ARENA_TOP, 1.0);          // Kao, centre stage, facing the camera (+z)
const R = new THREE.Vector3(-2.3, ARENA_TOP, -1.8);        // Red sits behind him to the left, turned away
const Q = new THREE.Vector3(0, ARENA_TOP, 1.0);            // the "?" viewer, in the dark
const RED_BACK = 2.15;                                       // Red pulls back together from jelly here

export const TIMING = () => ({ T, SHOT_B, SHOT_C, RED_BACK });
const waveL = (up) => ({ shoulderL: [-0.3, 0, up ? 2.4 : 2.0], elbowL: [up ? -0.9 : -0.5, 0, 0] });

// a dark silhouette of a viewer (same build as every viewer), with the accent lines glowing and a "?" tag
function silhouette(scene) {
  const v = createViewer({ name: '?', accent: 0xffffff });
  const black = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.9 });
  const keep = new Set(); v.tag?.traverse((o) => keep.add(o));
  v.root.traverse((o) => { if (o.isMesh && !keep.has(o) && !(o.material.emissiveIntensity > 0.5)) o.material = black; });
  v.root.position.copy(Q); v.root.scale.setScalar(0.8); scene.add(v.root);
  return v;
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.55,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    arenaLights(lights, stage);
    const base = Object.fromEntries(['key', 'rim', 'hemi', 'fill'].map((k) => [k, lights[k].intensity]));
    const cast = buildCast(scene, { phoenixScale: 1.3, chickenAt: [-1.9, 0, 1.6] });
    const { kao, red } = cast;
    kao.root.scale.setScalar(GOBLIN_SCALE); kao.root.position.copy(K); kao.root.rotation.y = 0.22;
    red.root.position.copy(R); red.root.rotation.y = -1.25;
    const q = silhouette(scene);
    const spot = spotBeam(scene, 0xffffff);
    // a dark dome over the far sky for the last part (the stage goes dark; near things are inside it)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false }));
    dome.renderOrder = 1; scene.add(dome);
    const fx = { confetti: F.createParticles(scene, 220), jelly: F.createParticles(scene, 90, { soft: true }), pop: F.createBurst(scene, { seed: 31, count: 120 }) };
    // the slime Red was knocked into: a green puddle until he pulls back together
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), new THREE.MeshStandardMaterial({ color: 0x5cff7a, emissive: 0x2aff5a, emissiveIntensity: 0.3, roughness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }));
    puddle.rotation.x = -Math.PI / 2; puddle.position.set(R.x, ARENA_TOP + 0.03, R.z); scene.add(puddle); fx.puddle = puddle;

    const hud = createHud(1080, 1920);
    const T_ = (s, o) => textCanvas(s, o);
    const H = {
      win: hud.add(T_('@ก้าว ชนะ!', { size: 150, color: '#8fe8ff', stroke: '#002a36', strokeWidth: 22 }), { x: 540, y: 1700, z: 6, opacity: 0 }),
      badge: hud.add(T_('คนดูคนแรกของช่อง', { size: 62, color: '#e8fbff', stroke: '#002a36', strokeWidth: 10, bg: 'rgba(8,40,56,0.9)', border: '#22d3ff', pad: 20, radius: 28 }), { x: 540, y: 430, z: 5, opacity: 0 }),
      sulk: hud.add(T_('😤 งอน', { size: 66, color: '#ffffff', stroke: '#3a0000', strokeWidth: 11 }), { z: 7, opacity: 0 }),
      next1: hud.add(T_('ตอนหน้า...', { size: 80, color: '#ffffff', stroke: '#140a00', strokeWidth: 13 }), { x: 540, y: 1640, z: 6, opacity: 0 }),
      next2: hud.add(T_('อยากให้โอมสุ่มได้อะไร?', { size: 96, color: '#ffd84a', stroke: '#5a0a0a', strokeWidth: 15 }), { x: 540, y: 1510, z: 6, opacity: 0 }),
      comment: hud.add(T_('💬 คอมเมนต์มาเลย!', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 10, bg: 'rgba(20,12,40,0.9)', border: '#ffc94a', pad: 22, radius: 34 }), { x: 540, y: 1360, z: 6, opacity: 0 }),
      ifYou: hud.add(T_('ถ้าอยากมาอยู่ในนี้...', { size: 92, color: '#ffffff', stroke: '#140a00', strokeWidth: 14 }), { x: 540, y: 1790, z: 6, opacity: 0 }),
      follow: hud.add(T_('+ ติดตามไว้เลย!', { size: 86, color: '#ffffff', stroke: '#5a0006', strokeWidth: 8, bg: 'rgba(226,40,52,0.96)', border: '#ffffff', pad: 26, radius: 60, borderWidth: 7 }), { x: 540, y: 330, z: 7, opacity: 0 }),
      subs: createSubs(hud, CUES.outro),
    };
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    const kGuard = merge('relaxed', 'spearUp');
    const tracks = {
      kao: track([
        [0, merge('victory', 'spearHigh')], [T.win - 0.1, merge('victory', 'spearHigh')], [T.win + 0.12, merge('victory', 'spearHigh', { hipsY: -0.25, kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0] })], [T.win + 0.4, merge('victory', 'spearHigh')],
        [SHOT_B, merge(kGuard, waveL(true))], [2.3, merge(kGuard, waveL(false))], [2.7, merge(kGuard, waveL(true))], [3.1, merge(kGuard, waveL(false))], [3.5, merge(kGuard, waveL(true))], [3.9, merge(kGuard, waveL(false))], [4.4, kGuard],
        [T.comment - 0.3, kGuard], [T.comment, merge('spearUp', { shoulderL: [-1.5, 0, -0.1], elbowL: [-0.05, 0, 0], head: [0, 0.1, 0] })], [T.comment + 1.0, merge('spearUp', { shoulderL: [-1.5, 0, -0.1], elbowL: [-0.05, 0, 0] })], [T.dark - 0.2, kGuard],
      ]),
      red: track([[0, merge('sitGround', 'armsCrossed', { head: [0.2, -0.55, 0] })], [3.4, merge('sitGround', 'armsCrossed', { head: [0.15, -0.75, 0.05] })], [4.2, merge('sitGround', 'armsCrossed', { head: [0.25, -0.5, 0] })]]),
      q: track([[0, 'relaxed'], [T.follow + 0.9, 'relaxed'], [T.follow + 1.2, 'wave'], [T.follow + 1.55, { shoulderR: [-0.3, 0, -2.0], elbowR: [-0.5, 0, 0] }], [T.follow + 1.9, 'wave'], [T.follow + 2.3, 'relaxed']]),
    };
    return { arena, ...cast, q, spot, dome, fx, H, tracks, lights, base };
  },

  update(t, { camera, actions: A, lib }, S) {
    const { arena, kao, red, kit, q, fx, H, lights, base } = S;
    arena.update(t);
    const dark = t >= T.dark;

    // ---- Kao (gone in the dark part)
    kao.root.visible = !dark;
    const hop = Math.max(0, Math.sin(Math.PI * A.clamp01((t - T.win) / 0.45))) * 0.9;
    kao.root.position.set(K.x, K.y + hop, K.z);
    kao.setPose(A.addPose(A.poseAt(S.tracks.kao, t), A.idle(t, 0.8)));
    kao.setExpression(stepAt(t, [[0, 'happy'], [T.comment, 'smirk'], [T.comment + 1.0, 'happy']]), A.isBlinking(t, 1));
    if (kao.tag) kao.tag.visible = false;
    kit.kao.race.set(1, t); kit.kao.weapon.set(1, t, { shine: Math.max(0, 1 - Math.abs(t - T.win) / 0.5) });
    // phoenix: circles over his head in the win shot, then hovers beside him
    const ph = kit.kao.pet;
    ph.set(dark ? 0 : 1, t);
    if (!dark && t < SHOT_B + 0.6) {
      const a = t * 2.2 + 0.6; ph.group.position.set(Math.cos(a) * 2.6, 7.6 + Math.sin(t * 3) * 0.3, Math.sin(a) * 2.6);
      ph.bird.rotation.set(0.2, -a + Math.PI, 0.5);
    }

    // ---- Red: a jelly puddle, then he pulls back together and sits sulking with the chicken
    const back = A.clamp01((t - RED_BACK) / 0.5);
    red.root.visible = !dark && back > 0.001;
    red.root.scale.setScalar(Math.max(1e-3, A.ease.back(back)));
    red.setPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3, 0.5)));
    red.setExpression(stepAt(t, [[0, 'angry'], [3.4, 'sad'], [4.2, 'angry']]), A.isBlinking(t, 2));
    kit.red.race.set(0, t); kit.red.rocks.set(0, t); kit.red.weapon.set(0);
    kit.red.pet.set(back, t, { peck: Math.max(0, Math.sin(t * 9)) * (t % 2.4 < 1.0 ? 1 : 0), flap: 0, hop: 0, run: 0 });
    fx.puddle.visible = !dark && t < RED_BACK + 0.4;
    fx.puddle.scale.setScalar(Math.max(1e-3, 1 - A.clamp01((t - RED_BACK + 0.15) / 0.5)));
    fx.puddle.material.opacity = 0.6 * (1 - A.clamp01((t - RED_BACK) / 0.5));
    // jelly drops fly back into him
    const c = new THREE.Color();
    for (let i = 0; i < 90; i++) {
      const a = (t - (RED_BACK - 0.35)) / 0.75; if (a < 0 || a > 1 || dark) { fx.jelly.hide(i); continue; }
      const ang = i * 2.39996, r0 = 2 + (i % 6) * 0.7, k = A.ease.in(a);
      c.set(i % 3 ? 0x5cff7a : 0xc8ffd4);
      fx.jelly.set(i, R.x + Math.cos(ang) * r0 * (1 - k), ARENA_TOP + 0.3 + (1 - k) * (i % 5) * 0.8 + k * 2, R.z + Math.sin(ang) * r0 * (1 - k), 0.5, 0.85 * (1 - Math.max(0, a - 0.8) / 0.2), c);
    }
    fx.jelly.commit();

    // ---- confetti over Kao from the win
    for (let i = 0; i < 220; i++) {
      if (t < T.win || dark) { fx.confetti.hide(i); continue; }
      const sp = 2.4 + (i % 7) * 0.35, ph0 = ((i * 0.618) % 1) * 14;
      const y = 15 - ((t - T.win) * sp + ph0) % 15;
      const x = K.x + (((i * 37) % 100) / 100 - 0.5) * 13 + Math.sin(t * 2.3 + i) * 0.5, z = K.z + (((i * 53) % 100) / 100 - 0.5) * 9;
      c.set([0x22d3ff, 0xffd84a, 0xffffff, 0xff6ab0][i % 4]);
      fx.confetti.set(i, x, ARENA_TOP + y, z, 0.28, 0.9 * A.clamp01((t - T.win) / 0.3), c);
    }
    fx.confetti.commit();
    fx.pop.update(t, t >= T.win ? T.win : null, new THREE.Vector3(K.x, ARENA_TOP + 6, K.z), 0xffd84a, 1.3);

    // ---- the dark part: lights down, the "?" viewer in a spotlight
    const dim = dark ? 1 : 0;
    lights.key.intensity = base.key * (1 - 0.8 * dim); lights.rim.intensity = base.rim * (1 - 0.5 * dim);
    lights.hemi.intensity = base.hemi * (1 - 0.75 * dim); lights.fill.intensity = base.fill * (1 - 0.7 * dim);
    q.root.visible = dark;
    q.root.position.set(Q.x, Q.y, Q.z);
    q.setPose(A.addPose(A.poseAt(S.tracks.q, t), A.idle(t + 0.7, 0.8)));
    S.spot.set(Q, dark ? A.progress(t, T.dark, T.dark + 0.35) : 0);
    S.spot.beam.material.opacity *= 0.35;
    S.dome.material.opacity = 0.82 * dim;

    // ---- camera
    lib.cameraAt(camera, [
      [0, { pos: [2.2, 1.7, 14.5], look: [0.7, 4.6, 0.6], fov: 42 }],
      [SHOT_B - 0.05, { pos: [3.0, 2.0, 13.2], look: [0.7, 4.8, 0.6], fov: 41 }],
      [SHOT_B, { pos: [-0.3, 5.6, 15.2], look: [-0.5, 3.1, -0.6], fov: 57 }],
      [SHOT_C, { pos: [-0.1, 5.3, 14.4], look: [-0.5, 3.1, -0.6], fov: 55 }],
      [T.dark - 0.05, { pos: [11, 15, 26], look: [-0.9, 2.2, -1], fov: 42 }],
      [T.dark, { pos: [1.5, 4.0, 15.5], look: [0, 2.6, 1], fov: 40 }],
      [T.end, { pos: [1.2, 3.95, 14.6], look: [0, 2.65, 1], fov: 40 }],
    ], t);
    camera.updateMatrixWorld(true);

    // ---- HUD
    const fit = (item, w = 1000) => Math.min(1, w / item.canvas.width);
    H.win.set({ scale: popScale(t, T.win, { dur: 0.35, tOut: SHOT_C - 0.25 }) * fit(H.win), opacity: 1, rot: -0.04 });
    H.badge.set({ scale: popScale(t, T.name + 0.1, { tOut: SHOT_C - 0.2 }), opacity: 1 });
    // "งอน" over Red's head
    red.joints.head.updateMatrixWorld(true);
    const hp = red.joints.head.localToWorld(new THREE.Vector3(0, 1.6, 0)).project(camera);
    H.sulk.set({ x: Math.min(940, Math.max(150, (hp.x + 1) * 540)), y: (hp.y + 1) * 960, scale: popScale(t, RED_BACK + 0.9, { tOut: SHOT_C - 0.2 }), opacity: 1, rot: 0.06 });
    H.next1.set({ scale: popScale(t, T.next, { tOut: T.dark - 0.2 }), opacity: 1 });
    H.next2.set({ scale: popScale(t, T.next + 0.35, { tOut: T.dark - 0.2 }) * fit(H.next2), opacity: 1 });
    H.comment.set({ scale: popScale(t, T.comment, { tOut: T.dark - 0.2 }) * (1 + 0.04 * Math.sin(t * 9)), opacity: 1 });
    H.ifYou.set({ scale: popScale(t, cue.e4.t + 0.05) * fit(H.ifYou), opacity: 1 });
    H.follow.set({ scale: popScale(t, T.follow, { dur: 0.4 }) * (1 + 0.05 * Math.sin((t - T.follow) * 7)), opacity: 1 });
    H.subs(t);
  },
};
