// SS1 R1M3 ending: the winner, a fist bump, the updated bracket, the next pair, and how to join.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { setViews } from '../../lib/stage.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createFx } from '../../lib/skills/fx.js';
import { createWheel } from '../../lib/wheel.js';
import { WHEELS_V3 } from '../../lib/gacha.js';
import { createPair, farEmbers } from './fighters.js';
import { createBoard } from './board.js';
import { CUES, LEN, subCues } from './vo_cues.js';
const LIFT = 1.35, BUMP = 5.15, TABLE = 6.25, NEXT = 7.65, SPIN = 9.45, ASK = 13.3, SIGN = 16.45, TUE = 17.9;
const COLS = [0xffd84a, 0xffb020, 0x22d3ff, 0xa060ff, 0xffffff];
export default {
  duration: LEN.end, mood: 'sunset', bloom: 0.34,
  setup({ scene, stage, lights, camera, createOhm }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 3.4; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 1.55; lights.hemi.color.set(0xb0b4ff); lights.rim.color.set(0x9a7cff); lights.rim.intensity = 3; stage.renderer.toneMappingExposure = 1.1;
    const pair = createPair(scene), board = createBoard(scene), ohm = createOhm(); scene.add(ohm.root); pair.men.forEach((m) => { m.tag.scale.multiplyScalar(0.95); m.tag.position.y = 8.7; });
    const wheel = createWheel({ radius: 3.1, standHeight: 5.4, weighted: true, faces: WHEELS_V3 }); wheel.root.position.set(-1.7, ARENA_TOP, -5); wheel.root.scale.setScalar(0.85); wheel.root.rotation.y = 0.16; scene.add(wheel.root);
    const fx = createFx(scene, { N: 1500, NS: 60 }), warm = new THREE.PointLight(0xffe0b0, 22, 20, 1.4); scene.add(warm);
    const hud = createHud(1080, 1920); setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    const big = (s, x, y, o) => { const c = textCanvas(s, { size: 120, strokeWidth: 20, ...o }), it = hud.add(c, { x, y, z: 6, opacity: 0 }); it.fit = Math.min(1, (o.w || 1000) / c.width); return it; };
    const btn = { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, pad: 34, radius: 60, shadow: false, borderWidth: 6, border: '#ffffff' };
    return { arena, ...pair, board, ohm, wheel, fx, warm, win: big('เอวา ชนะ!', 540, 1700, { size: 180, color: '#ffe27a', stroke: '#3a2400', strokeWidth: 26 }), four: big('🏆 เข้ารอบ 4 คน', 540, 1530, { size: 96, color: '#ffe14a', stroke: '#4a1a00' }), respect: big('ใจสู้สุด ๆ!', 540, 1690, { size: 140, color: '#d0b0ff', stroke: '#1c0644' }), next: big('คู่สุดท้าย', 380, 440, { size: 120, color: '#ffe14a', stroke: '#4a1a00' }),
      like: big('❤️ กดใจ', 300, 1560, { ...btn, bg: '#e0245e', w: 470 }), follow: big('🔔 ติดตาม', 780, 1560, { ...btn, bg: '#d8262e', w: 470 }), flash: hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 }), subs: createSubs(hud, subCues(CUES.end)) };
  },
  update(t, { camera, actions: A, lib }, S) {
    const P = A.progress, [p, b] = S.men, { fx } = S; S.arena.update(t); fx.begin(t);
    const scene1 = t < TABLE, wheelOn = t >= SPIN && t < ASK;
    S.board.root.visible = !scene1 && !(t >= SPIN && t < SIGN); S.wheel.root.visible = wheelOn;
    // ---- winner and loser
    [p, b].forEach((m) => { m.root.visible = m.tag.visible = scene1; }); S.race[0].set(scene1 ? 1 : 0, t); S.race[1].set(scene1 ? 1 : 0, t, {}); S.weapon[0].set(0); S.weapon[1].set(scene1 ? P(t, 0, 0.01) - P(t, 1.0, 1.25) : 0, t, {}); S.petG.visible = scene1; S.pet[0].set(1, t, { x: -5.4, y: ARENA_TOP + Math.abs(Math.sin(t * 5)) * 0.2 * P(t, 4.8, 5.2), z: 1.2, ry: -0.9, scale: 0.7 }); S.pet[1].set(1, t, { x: 2.3, y: ARENA_TOP + Math.abs(Math.sin(t * 6)) * 0.5 * P(t, LIFT, LIFT + 0.2) * (1 - P(t, 3.4, 3.8)), z: -0.9, ry: -1.45, scale: 1.0, howl: 0.3 });
    if (scene1) {
      const up = P(t, 2.9, 3.9), turn = P(t, 3.9, 4.5), raise = { shoulderL: [-0.2, 0, 2.75], elbowL: [-0.1, 0, 0], shoulderR: [-0.15, 0, -0.35], elbowR: [-0.2, 0, 0], head: [-0.15, 0.1, 0] }, fist = { shoulderR: [-1.5, 0, 0.25], elbowR: [-0.12, 0, 0], torso: [0.05, 0.25, 0], head: [0, 0.05, 0], shoulderL: [0, 0, 0.12] };
      p.root.position.set(-3.3, ARENA_TOP, 0.6); p.root.rotation.y = A.lerp(0.35, 1.25, turn); p.setPose(A.addPose(A.poseAt([[0, 'sitGround'], [2.9, 'sitGround'], [3.4, 'crouch'], [3.95, 'relaxed'], [4.4, 'relaxed'], [BUMP, fist], [6.0, fist], [6.4, 'relaxed']], t), A.idle(t, 1.6))); p.setExpression(t < 3.2 ? 'sad' : t < 4.6 ? 'determined' : 'happy', A.isBlinking(t, 0));
      const fistL = { shoulderR: [-1.5, 0, 0.2], elbowR: [-0.12, 0, 0], torso: [0.05, 0.2, 0] }; b.root.position.set(0.55, ARENA_TOP, 0.6); b.root.rotation.y = A.lerp(0, -1.25, turn); b.setPose(A.addPose(A.poseAt([[0, 'victory'], [1.0, 'victory'], [LIFT, raise], [3.6, raise], [4.0, 'relaxed'], [4.5, 'relaxed'], [BUMP, fistL], [6.0, fistL], [6.4, 'relaxed']], t), A.idle(t + 0.8, 1.6))); b.setExpression('happy', A.isBlinking(t, 1));
      const go = P(t, 0.15, 1.25, A.ease.linear), hold = { shoulderR: [-0.3, 0, -2.5], elbowR: [-0.35, 0, 0], head: [0, -0.2, 0], shoulderL: [0, 0, 0.12] }; S.ohm.root.position.set(A.lerp(8.6, 3.95, go), ARENA_TOP, 0.5); S.ohm.root.rotation.y = A.lerp(-Math.PI / 2, -0.1, P(t, 1.05, 1.45)); S.ohm.setPose(go < 1 ? A.walk(t, { speed: 1.5 }) : A.addPose(A.poseAt([[1.25, 'relaxed'], [LIFT, hold], [3.5, hold], [3.95, 'relaxed'], [4.6, 'armsCrossed'], [7, 'armsCrossed']], t), A.idle(t, 1.6))); S.ohm.setExpression(t > 4.9 ? 'happy' : 'determined', A.isBlinking(t, 2));
      for (let i = 0; i < 150; i++) { const u = (t * (0.22 + fx.rand(i, 2) * 0.16) + fx.rand(i, 1)) % 1; fx.put('box', -7 + fx.rand(i, 3) * 15, 15 * (1 - u) + 0.4, -4 + fx.rand(i, 4) * 8, 0.24, 0.03, 0.15, t * 5 + i, t * 3 + i, i, COLS[i % 5], P(t, LIFT - 0.3, LIFT) * 1.2 + 0.001); }
      fx.swirl(0.55, ARENA_TOP, 0.6, { r: 1.9, h: 7, n: 80, col: 0xffc83a, col2: 0xfff4c0, k: 0.8 * (1 - P(t, 4, 4.6)) }); fx.burst(t - BUMP, -1.5, 4.0, 1.4, { n: 60, col: 0xffe08a, col2: 0xffffff, sp: 9, life: 0.7 }); fx.ring(t - BUMP, -1.5, 4.0, 1.4, { r: 3, dur: 0.5, col: 0xffe08a });
      S.warm.position.set(1, 9, 9); S.warm.intensity = 40;
      lib.cameraAt(camera, [[0, { pos: [-3.4, 1.8, 17.5], look: [0.3, 5.9, 0], fov: 52 }], [2.8, { pos: [1.0, 2.4, 20.6], look: [0.3, 6.2, 0], fov: 52 }, A.ease.out], [4.2, { pos: [-1.2, 3.4, 18.6], look: [-0.9, 5.2, 0], fov: 50 }], [TABLE, { pos: [-1.8, 3.6, 16.2], look: [-1.4, 5.0, 0], fov: 48 }]], t);
    } else {
      // ---- Ohm with the bracket, the wheel, and the sign
      const flip = P(t, SIGN - 0.1, SIGN + 0.55), x = wheelOn ? 2.4 : t < SPIN ? 3.1 : t < SIGN ? A.lerp(0, 0, 0) : 3.1; S.ohm.root.position.set(x, ARENA_TOP, wheelOn ? 0.6 : t >= ASK && t < SIGN ? 1.2 : -2.2); S.ohm.root.rotation.y = -0.2 + (t >= ASK && t < SIGN ? 0.2 : 0);
      S.board.table({ lit: [0, 1, 2, 3].map((i) => (i === 3 ? 1 : A.lerp(1, 0.3, P(t, NEXT - 0.1, NEXT + 0.2)))), won: [1, 1, P(t, TABLE + 0.25, TABLE + 0.7)], glow: t > NEXT ? 3 : t > TABLE + 0.2 ? 2 : -1 }); S.board.flip.rotation.y = Math.PI * flip;
      const point = { shoulderR: [-2.35, 0, -0.55], elbowR: [-0.15, 0, 0], head: [-0.2, -0.35, 0], torso: [-0.04, -0.3, 0], shoulderL: [0, 0, 0.12] }, low = { ...point, shoulderR: [-1.75, 0, -0.9] }, shrug = { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.05, 0, 0.12] }, heart = { shoulderL: [-1.3, -0.45, 0], elbowL: [-1.5, 0, 0], shoulderR: [-1.3, 0.45, 0], elbowR: [-1.5, 0, 0], head: [0.05, 0, 0.08] }, open = { shoulderL: [-0.9, 0, 0.6], elbowL: [-0.5, 0, 0], shoulderR: [-0.9, 0, -0.6], elbowR: [-0.5, 0, 0], head: [-0.05, 0, 0] };
      S.ohm.setPose(A.addPose(A.poseAt([[6.2, point], [7.2, point], [7.6, low], [8.9, low], [9.4, 'thinking'], [11.2, 'thinking'], [11.7, shrug], [12.7, shrug], [13.25, 'relaxed'], [13.7, heart], [14.6, heart], [15.0, open], [16.1, open], [16.5, point], [18.4, point], [18.9, low], [20.3, low], [20.7, 'fightReady'], [21.0, 'pointFwd'], [25, 'pointFwd']], t), A.idle(t, 1.8))); S.ohm.setExpression(wheelOn ? (t < 11.5 ? 'thinking' : 'neutral') : t >= ASK && t < SIGN ? 'happy' : 'determined', A.isBlinking(t, 1));
      S.warm.position.set(x + 1.5, 8, wheelOn || (t >= ASK && t < SIGN) ? 7 : 4); S.warm.intensity = 26; if (wheelOn) S.wheel.update(t, { angle: -(t - SPIN) * 4.2, speed: 4.2, face: Math.floor((t - SPIN) / 0.95) % 5 });
      if (t > NEXT && t < SPIN) fx.burst(t - NEXT, 0, S.board.rowY(3), -7, { n: 80, col: 0xffe14a, col2: 0xffffff, sp: 12, life: 0.8 }); fx.burst(t - TUE, 0, 10, -7, { n: 100, col: 0xffd23f, col2: 0xffffff, sp: 14, life: 0.9 });
      const K = [[TABLE, { pos: [-1.2, 8.4, 15.8], look: [0.2, 9.1, -8], fov: 46 }], [7.4, { pos: [-0.4, 8.6, 15.0], look: [0.2, 9.2, -8], fov: 46 }, A.ease.linear], [7.9, { pos: [-1.6, 12.2, 14.6], look: [0.5, 7.6, -8], fov: 46 }], [SPIN - 0.001, { pos: [-1.2, 12.0, 13.8], look: [0.5, 7.5, -8], fov: 46 }, A.ease.linear]], K2 = [[SPIN, { pos: [-1.4, 4.4, 17.4], look: [0.1, 5.3, 0], fov: 46 }], [ASK - 0.001, { pos: [1.4, 4.8, 15.8], look: [0.2, 5.2, 0], fov: 46 }, A.ease.linear]], K3 = [[ASK, { pos: [1.2, 5.0, 13.0], look: [0, 5.5, 0], fov: 40 }], [SIGN - 0.001, { pos: [-0.7, 5.0, 11.4], look: [0, 5.3, 0], fov: 40 }, A.ease.linear]], K4 = [[SIGN, { pos: [1.4, 8.4, 15.0], look: [0.3, 9.1, -8], fov: 46 }], [LEN.end, { pos: [-0.6, 8.4, 16.0], look: [0.2, 9.1, -8], fov: 46 }, A.ease.linear]];
      lib.cameraAt(camera, t < SPIN ? K : t < ASK ? K2 : t < SIGN ? K3 : K4, t);
    }
    fx.end();
    const pop = (it, a, z, o = {}) => it.set({ scale: it.fit * popScale(t, a, { dur: 0.32, tOut: z }) * (o.k ?? 1), opacity: t >= a && t < z + 0.3 ? 1 : 0, rot: o.rot ?? -0.03, ...(o.y ? { y: o.y } : {}) });
    const tap = (q) => 1 + 0.16 * Math.sin(Math.PI * A.clamp01((t - q) / 0.28)); pop(S.win, 0.3, 2.7); pop(S.four, 1.36, 2.7); pop(S.respect, 4.0, 5.95); pop(S.next, NEXT - 0.05, SPIN - 0.3); pop(S.like, 14.25, SIGN - 0.3, { rot: 0, k: tap(14.8) }); pop(S.follow, 14.85, SIGN - 0.3, { rot: 0, k: tap(15.4) });
    const cut = (q) => 0.5 * (1 - P(t, q, q + 0.16)) * (t >= q ? 1 : 0); S.flash.set({ opacity: Math.max(0.8 * (1 - P(t, 0, 0.3)), t > 1 ? Math.max(cut(TABLE), cut(SPIN), cut(ASK), cut(SIGN)) : 0) }); S.subs(t);
  },
};
