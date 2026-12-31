// SS1 R2M2 ending: the winner, a fist bump, the board (พีช is in the final), พีช meets เอวา, who will be champion?, and how to join.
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
const LIFT = 1.25, BUMP = 4.75, TABLE = 5.95, FOUR = [7.36, 8.21], SPIN = 9.15, ASK = 12.4, SIGN = 15.6, TUE = 17.35;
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
    return { arena, ...pair, board, ohm, wheel, fx, warm, win: big('พีช ชนะ!', 540, 1700, { size: 180, color: '#ffb0dc', stroke: '#5a0a38', strokeWidth: 26 }), four: big('🏆 เข้ารอบชิงแล้ว!', 540, 1530, { size: 96, color: '#ffffff', stroke: '#4a1a00' }), respect: big('เฉียดฉิวที่สุด!', 540, 1690, { size: 124, color: '#ffc080', stroke: '#4a2000' }), next: big('คู่ชิงชนะเลิศ!', 540, 400, { size: 130, color: '#ffe14a', stroke: '#4a1a00' }), meet: big('ใครจะได้เป็นแชมป์?', 540, 1690, { size: 130, color: '#ffffff', stroke: '#5b1fb8' }), four4: [['พีช', 285, 400, '#e83a8c'], ['VS', 540, 400, '#14101f'], ['เอวา', 795, 400, '#e0a800']].map(([n, x, y, bg]) => big(n, x, y, { size: n === 'VS' ? 70 : 118, color: '#ffffff', stroke: '#101018', strokeWidth: 10, bg, border: '#ffffff', borderWidth: 6, pad: 26, radius: 34, w: 330 })),
      like: big('❤️ กดใจ', 300, 1560, { ...btn, bg: '#e0245e', w: 470 }), follow: big('🔔 ติดตาม', 780, 1560, { ...btn, bg: '#d8262e', w: 470 }), flash: hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 }), subs: createSubs(hud, subCues(CUES.end)) };
  },
  update(t, { camera, actions: A, lib }, S) {
    const P = A.progress, [p, b] = S.men   /* p = the winner พีช, b = bbkk */, { fx } = S; S.arena.update(t); fx.begin(t);
    const scene1 = t < TABLE, wheelOn = t >= SPIN && t < ASK;
    S.board.root.visible = !scene1 && !(t >= SPIN && t < SIGN); S.wheel.root.visible = wheelOn;
    // ---- winner and loser
    [p, b].forEach((m) => { m.root.visible = m.tag.visible = scene1; }); S.race.forEach((q) => q.set(scene1 ? 1 : 0, t, { wind: 0.4 })); S.weapon[0].set(scene1 ? P(t, 0, 0.01) - P(t, 0.95, 1.2) : 0, t); S.weapon[1].set(0); S.petG.visible = scene1; const cheer = P(t, LIFT, LIFT + 0.2) * (1 - P(t, 3.2, 3.6)); S.pet[0].set(1, t, { x: 2.5, y: ARENA_TOP + cheer * Math.abs(Math.sin(t * 7)) * 0.8, z: 2.6, ry: -1.35, scale: 1.05, run: cheer > 0.5 ? 1 : 0 }); S.pet[1].set(1, t, { x: -5.4, y: ARENA_TOP + Math.abs(Math.sin(t * 5)) * 0.3 * P(t, 4.3, 4.7), z: 2.4, ry: -0.9, scale: 1.05 });
    if (scene1) {
      const up = P(t, 2.9, 3.9), turn = P(t, 3.5, 4.1), raise = { shoulderL: [-0.2, 0, 2.75], elbowL: [-0.1, 0, 0], shoulderR: [-0.15, 0, -0.35], elbowR: [-0.2, 0, 0], head: [-0.15, 0.1, 0] }, fist = { shoulderR: [-1.5, 0, 0.25], elbowR: [-0.12, 0, 0], torso: [0.05, 0.25, 0], head: [0, 0.05, 0], shoulderL: [0, 0, 0.12] };
      b.root.position.set(-3.6, ARENA_TOP, 0.6); b.root.rotation.y = A.lerp(0.35, 1.25, turn); b.setPose(A.addPose(A.poseAt([[0, 'sitGround'], [2.6, 'sitGround'], [3.05, 'crouch'], [3.55, 'relaxed'], [4.0, 'relaxed'], [BUMP, fist], [5.6, fist], [6.0, 'relaxed']], t), A.idle(t, 1.6))); b.setExpression(t < 2.9 ? 'sad' : t < 4.2 ? 'determined' : 'happy', A.isBlinking(t, 0));
      const fistL = { shoulderR: [-1.5, 0, 0.2], elbowR: [-0.12, 0, 0], torso: [0.05, 0.2, 0] }; p.root.position.set(0.55, ARENA_TOP, 0.6); p.root.rotation.y = A.lerp(0, -1.25, turn); p.setPose(A.addPose(A.poseAt([[0, 'victory'], [0.9, 'victory'], [LIFT, raise], [3.2, raise], [3.6, 'relaxed'], [4.1, 'relaxed'], [BUMP, fistL], [5.6, fistL], [6.0, 'relaxed']], t), A.idle(t + 0.8, 1.6))); p.setExpression('happy', A.isBlinking(t, 1));
      const go = P(t, 0.15, 1.25, A.ease.linear), hold = { shoulderR: [-0.3, 0, -2.5], elbowR: [-0.35, 0, 0], head: [0, -0.2, 0], shoulderL: [0, 0, 0.12] }; S.ohm.root.position.set(A.lerp(8.6, 3.95, go), ARENA_TOP, 0.5); S.ohm.root.rotation.y = A.lerp(-Math.PI / 2, -0.1, P(t, 1.05, 1.45)); S.ohm.setPose(go < 1 ? A.walk(t, { speed: 1.5 }) : A.addPose(A.poseAt([[1.25, 'relaxed'], [LIFT, hold], [3.1, hold], [3.55, 'relaxed'], [4.2, 'armsCrossed'], [7, 'armsCrossed']], t), A.idle(t, 1.6))); S.ohm.setExpression(t > 4.5 ? 'happy' : 'determined', A.isBlinking(t, 2));
      for (let i = 0; i < 150; i++) { const u = (t * (0.22 + fx.rand(i, 2) * 0.16) + fx.rand(i, 1)) % 1; fx.put('box', -7 + fx.rand(i, 3) * 15, 15 * (1 - u) + 0.4, -4 + fx.rand(i, 4) * 8, 0.24, 0.03, 0.15, t * 5 + i, t * 3 + i, i, COLS[i % 5], P(t, LIFT - 0.3, LIFT) * 1.2 + 0.001); }
      fx.swirl(0.55, ARENA_TOP, 0.6, { r: 1.9, h: 7, n: 80, col: 0xffc83a, col2: 0xfff4c0, k: 0.8 * (1 - P(t, 3.6, 4.2)) }); fx.burst(t - BUMP, -1.5, 4.0, 1.4, { n: 60, col: 0xffe08a, col2: 0xffffff, sp: 9, life: 0.7 }); fx.ring(t - BUMP, -1.5, 4.0, 1.4, { r: 3, dur: 0.5, col: 0xffe08a });
      S.warm.position.set(1, 9, 9); S.warm.intensity = 40;
      lib.cameraAt(camera, [[0, { pos: [-3.4, 1.8, 17.5], look: [0.3, 5.9, 0], fov: 52 }], [2.6, { pos: [1.0, 2.4, 20.6], look: [0.3, 6.2, 0], fov: 52 }, A.ease.out], [3.9, { pos: [-1.2, 3.4, 18.6], look: [-0.9, 5.2, 0], fov: 50 }], [TABLE, { pos: [-1.8, 3.6, 16.2], look: [-1.4, 5.0, 0], fov: 48 }]], t);
    } else {
      // ---- Ohm with the bracket, the wheel, and the sign
      const flip = P(t, SIGN - 0.1, SIGN + 0.55), x = wheelOn ? 2.4 : t < SPIN ? 3.1 : t < SIGN ? A.lerp(0, 0, 0) : 3.1; S.ohm.root.position.set(x, ARENA_TOP, wheelOn ? 0.6 : t >= ASK && t < SIGN ? 1.2 : -2.2); S.ohm.root.rotation.y = -0.2 + (t >= ASK && t < SIGN ? 0.2 : 0);
S.board.table({ lit: t < FOUR[0] - 0.3 ? [0.6, 1] : [0.45, 0.45], won: P(t, TABLE + 0.15, TABLE + 0.5), glow: t < FOUR[0] - 0.3 ? 1 : -1, fin: 1, finGlow: t > FOUR[0] - 0.3 && Math.sin(t * 12) > -0.5 ? 1 : 0 }); S.board.flip.rotation.y = Math.PI * flip;
      const point = { shoulderR: [-2.35, 0, -0.55], elbowR: [-0.15, 0, 0], head: [-0.2, -0.35, 0], torso: [-0.04, -0.3, 0], shoulderL: [0, 0, 0.12] }, low = { ...point, shoulderR: [-1.75, 0, -0.9] }, shrug = { shoulderL: [-0.75, 0, 0.55], elbowL: [-1.1, 0, 0.5], shoulderR: [-0.75, 0, -0.55], elbowR: [-1.1, 0, -0.5], head: [0.05, 0, 0.12] }, heart = { shoulderL: [-1.3, -0.45, 0], elbowL: [-1.5, 0, 0], shoulderR: [-1.3, 0.45, 0], elbowR: [-1.5, 0, 0], head: [0.05, 0, 0.08] }, open = { shoulderL: [-0.9, 0, 0.6], elbowL: [-0.5, 0, 0], shoulderR: [-0.9, 0, -0.6], elbowR: [-0.5, 0, 0], head: [-0.05, 0, 0] };
      S.ohm.setPose(A.addPose(A.poseAt([[5.8, point], [7.0, point], [7.4, low], [8.8, low], [9.15, 'thinking'], [11.0, 'thinking'], [11.45, shrug], [12.0, shrug], [12.4, 'relaxed'], [12.85, heart], [13.75, heart], [14.15, open], [15.25, open], [15.65, point], [17.8, point], [18.2, low], [19.4, low], [19.9, 'fightReady'], [20.2, 'pointFwd'], [25, 'pointFwd']], t), A.idle(t, 1.8))); S.ohm.setExpression(wheelOn ? (t < 11.3 ? 'thinking' : 'neutral') : t >= ASK && t < SIGN ? 'happy' : 'determined', A.isBlinking(t, 1));
      S.warm.position.set(x + 1.5, 8, wheelOn || (t >= ASK && t < SIGN) ? 7 : 4); S.warm.intensity = 26; if (wheelOn) S.wheel.update(t, { angle: -(t - SPIN) * 4.2, speed: 4.2, face: Math.floor((t - SPIN) / 0.95) % 5 });
      if (t < SPIN) FOUR.forEach((q, i) => fx.burst(t - q, i ? 2.9 : -1.8, S.board.rowY(2), -7, { n: 80, col: 0xffe14a, col2: 0xffffff, sp: 12, life: 0.8 })); fx.burst(t - TUE, 0, 10, -7, { n: 100, col: 0xffd23f, col2: 0xffffff, sp: 14, life: 0.9 });
      const K = [[TABLE, { pos: [-1.2, 8.4, 15.8], look: [0.2, 9.1, -8], fov: 46 }], [SPIN - 0.001, { pos: [0.2, 8.8, 14.4], look: [0.2, 9.3, -8], fov: 46 }, A.ease.linear]], K2 = [[SPIN, { pos: [-1.4, 4.4, 17.4], look: [0.1, 5.3, 0], fov: 46 }], [ASK - 0.001, { pos: [1.4, 4.8, 15.8], look: [0.2, 5.2, 0], fov: 46 }, A.ease.linear]], K3 = [[ASK, { pos: [1.2, 5.0, 13.0], look: [0, 5.5, 0], fov: 40 }], [SIGN - 0.001, { pos: [-0.7, 5.0, 11.4], look: [0, 5.3, 0], fov: 40 }, A.ease.linear]], K4 = [[SIGN, { pos: [1.4, 8.4, 15.0], look: [0.3, 9.1, -8], fov: 46 }], [LEN.end, { pos: [-0.6, 8.4, 16.0], look: [0.2, 9.1, -8], fov: 46 }, A.ease.linear]];
      lib.cameraAt(camera, t < SPIN ? K : t < ASK ? K2 : t < SIGN ? K3 : K4, t);
    }
    fx.end();
    const pop = (it, a, z, o = {}) => it.set({ scale: it.fit * popScale(t, a, { dur: 0.32, tOut: z }) * (o.k ?? 1), opacity: t >= a && t < z + 0.3 ? 1 : 0, rot: o.rot ?? -0.03, ...(o.y ? { y: o.y } : {}) });
    const tap = (q) => 1 + 0.16 * Math.sin(Math.PI * A.clamp01((t - q) / 0.28)); pop(S.win, 0.3, 2.45); pop(S.four, 1.24, 2.45); pop(S.respect, 3.92, 5.5); pop(S.next, 6.05, SPIN - 0.3); S.four4.forEach((it, i) => pop(it, SPIN + 0.1 + i * 0.12, ASK - 0.3, { rot: 0 })); pop(S.meet, 9.5, ASK - 0.3); pop(S.like, 13.4, SIGN - 0.3, { rot: 0, k: tap(13.95) }); pop(S.follow, 14.0, SIGN - 0.3, { rot: 0, k: tap(14.55) });
    const cut = (q) => 0.5 * (1 - P(t, q, q + 0.16)) * (t >= q ? 1 : 0); S.flash.set({ opacity: Math.max(0.8 * (1 - P(t, 0, 0.3)), t > 1 ? Math.max(cut(TABLE), cut(SPIN), cut(ASK), cut(SIGN)) : 0) }); S.subs(t);
  },
};
