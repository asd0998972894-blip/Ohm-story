// SS1 R2M2 opening: the semi-final board and the last pair, the face-off, back to the board (เอวา waits in the final, the other place is empty), the rule, one last stare.
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { setViews } from '../../lib/stage.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createFx } from '../../lib/skills/fx.js';
import { makePeach, makeBbkk, farEmbers, COL } from './fighters.js';
import { createBoard } from './board.js';
import { CUES, LEN, subCues } from './vo_cues.js';
const CUT = 2.8, NAME1 = 2.94, VS = 3.33, NAME2 = 3.76, BACK = 4.75, THRU = 5.05, WHO = 6.92, RING2 = 9.2, NOPE = 9.4;   // on the words of h1, h2, h1b
export default {
  duration: LEN.open, mood: 'sunset', bloom: 0.34,
  setup({ scene, stage, lights, camera, createOhm }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 3.4; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 1.5; lights.hemi.color.set(0xb0b4ff); lights.rim.color.set(0x9a7cff); lights.rim.intensity = 3; stage.renderer.toneMappingExposure = 1.1;
    const board = createBoard(scene), ohm = createOhm(), men = [makePeach(), makeBbkk()]; scene.add(ohm.root, ...men.map((m) => m.root)); ohm.root.position.set(3.1, ARENA_TOP, -2.2);
    const spot = new THREE.PointLight(0xffe0b0, 26, 18, 1.4); spot.position.set(4.5, 8, 4); scene.add(spot); const fx = createFx(scene, { N: 900, NS: 60 });
    const hud = createHud(1080, 1920); setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    const big = (s, y, o) => { const c = textCanvas(s, { size: 130, strokeWidth: 22, ...o }), it = hud.add(c, { x: 540, y, z: 6, opacity: 0 }); it.fit = Math.min(1, 1000 / c.width); return it; };
    return { arena, board, ohm, men, spot, fx, champ: big('เอวารอชิงแล้ว!', 440, { color: '#ffe14a', stroke: '#4a1a00', size: 140 }), out: big('แพ้ = ตกรอบ!', 440, { color: '#ffffff', stroke: '#b0141e', size: 140 }), who: big('ใครจะตามไป?', 440, { color: '#ffffff', stroke: '#5b1fb8', size: 130 }), nope: big('ไม่มีแก้ตัว!', 1440, { color: '#ffffff', stroke: '#b0141e', size: 170, strokeWidth: 26 }), first: big('รอบรองคู่สุดท้าย!', 440, { color: '#ffe14a', stroke: '#4a1a00', size: 130 }),
      n1: big('พีช', 1560, { color: '#ffb0dc', stroke: '#5a0a38', size: 190, strokeWidth: 26 }), vs: big('VS', 1400, { color: '#ffffff', stroke: '#b3202a', size: 120 }), n2: big('bbkk', 1235, { color: '#ffb060', stroke: '#4a2000', size: 190, strokeWidth: 26 }), flash: hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 }), subs: createSubs(hud, subCues(CUES.open)) };
  },
  update(t, { camera, actions: A, lib }, S) {
    const ring2 = t >= RING2, ring = (t >= CUT && t < BACK) || ring2, P = A.progress; S.arena.update(t);
    // the board: rows light up, only pair 2 stays; then เอวา in the final, and the empty place asks who gets there
    const later = t >= BACK, sel = later ? P(t, WHO - 0.25, WHO) : P(t, 1.75, 1.95), hush = P(t, 7.9, 8.15);
    S.board.table({ lit: [0, 1].map((i) => (later ? (i ? 0.35 + 0.65 * sel : 1 - 0.65 * sel) : Math.max(0.12, P(t, 0.15 + i * 0.3, 0.4 + i * 0.3)) * (i ? 1 : 1 - 0.8 * sel))), fin: later ? 1 : 0.4 * P(t, 0.7, 1.0) * (1 - 0.6 * sel), finGlow: later && (t > WHO || t > THRU) && Math.sin(t * 12) > -0.3 ? 1 : 0, glow: later ? (t > WHO ? 1 : t > THRU - 0.1 ? 0 : -1) : t > 1.8 ? 1 : t < 0.75 && t > 0.1 ? Math.floor((t - 0.1) / 0.32) : -1, warn: hush * (0.6 + 0.4 * Math.sin(t * 14)) });
    // Ohm
    const point = { shoulderR: [-2.35, 0, -0.55], elbowR: [-0.15, 0, 0], head: [-0.2, -0.35, 0], torso: [-0.04, -0.3, 0], shoulderL: [0, 0, 0.12] }, sweep = { ...point, shoulderR: [-1.6, 0, -1.1], torso: [0, -0.45, 0] };
    const no = { shoulderL: [-1.25, -0.7, 0], elbowL: [-0.9, 0, 0], shoulderR: [-1.25, 0.7, 0], elbowR: [-0.9, 0, 0], head: [0.12, 0, 0], torso: [0.06, 0, 0] };
    S.ohm.root.visible = !ring; S.ohm.root.rotation.y = -0.25; S.ohm.setPose(A.addPose(A.poseAt([[0, 'fightReady'], [0.3, 'victory'], [0.85, 'victory'], [1.1, sweep], [1.45, point], [2.5, point], [4.6, sweep], [4.95, point], [6.5, point], [6.9, 'thinking'], [7.7, 'thinking'], [8.0, no], [9.2, no]], t), A.idle(t, 1.7))); S.ohm.setExpression(t < 6.7 ? 'determined' : 'serious', A.isBlinking(t, 1));
    S.board.root.visible = !ring; S.spot.intensity = ring ? 34 : 26; S.spot.position.set(ring ? 0 : 4.5, 8, ring ? 10 : 4);
    // the face-off
    const k = ring2 ? 1 + 0.6 * P(t, RING2, LEN.open) : P(t, CUT, BACK, A.ease.out); S.men.forEach((m, i) => { const d = i ? -1 : 1, up = i ? NAME2 : NAME1; m.root.visible = ring; m.root.position.set(-d * (3.0 - 0.45 * k), ARENA_TOP, 1.5); m.root.rotation.y = d * (0.95 + 0.25 * k); const flex = i ? { shoulderL: [-0.4, 0, 0.7], elbowL: [-1.9, 0, 0], shoulderR: [-1.5, 0, 0.1], elbowR: [-0.1, 0, 0], torso: [0.05, -0.2, 0] } : { shoulderR: [-2.6, 0, -0.3], elbowR: [-0.6, 0, 0], shoulderL: [-0.4, 0, 0.4], elbowL: [-1.6, 0, 0], torso: [-0.05, 0.15, 0] };
      m.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [up - 0.1, 'relaxed'], [up + 0.12, flex], [up + 0.6, flex], [up + 0.85, 'fightReady'], [12, 'fightReady']], t), A.idle(t + i * 0.7, 1.8))); m.setExpression(ring2 ? 'angry' : i ? 'smirk' : 'determined', A.isBlinking(t, i)); });
    S.fx.begin(t); if (ring) [[NAME1, -3, COL[0]], [NAME2, 3, COL[1]]].forEach(([q, x, col]) => { S.fx.burst(t - q, x, 3.6, 1.8, { n: 60, col, col2: 0xffffff, sp: 10, life: 0.8 }); S.fx.ring(t - q, x, ARENA_TOP + 0.15, 1.5, { col, r: 5, flat: true, dur: 0.6 }); S.fx.swirl(x * 0.85, ARENA_TOP, 1.5, { r: 1.7, h: 6, n: 60, col, k: P(t, q, q + 0.2) * 0.7 }); }); if (!ring) [0, 2].forEach((i) => S.fx.burst(t - THRU - i * 0.2, 2.4, S.board.rowY(i), -7, { n: 90, col: 0xffd84a, col2: 0xffffff, sp: 14, life: 0.9 })); S.fx.end();
    if (!ring) lib.cameraAt(camera, t < BACK ? [[0, { pos: [-2.2, 12.4, 13.0], look: [0.4, 11.4, -8], fov: 46 }], [0.9, { pos: [-1.2, 9.2, 15.6], look: [0.2, 9.6, -8], fov: 46 }, A.ease.out], [CUT, { pos: [-0.2, 9.8, 12.6], look: [0.2, 10.2, -8], fov: 45 }, A.ease.in]]
      : [[BACK, { pos: [-1.6, 9.8, 14.4], look: [0.1, 10.3, -8], fov: 46 }], [6.6, { pos: [-0.6, 9.8, 13.8], look: [0.2, 10.2, -8], fov: 46 }, A.ease.linear], [7.05, { pos: [0.6, 8.0, 14.8], look: [0.3, 8.3, -8], fov: 46 }], [7.8, { pos: [0.9, 7.9, 14.3], look: [0.4, 8.2, -8], fov: 46 }, A.ease.linear], [8.2, { pos: [2.6, 5.4, 9.4], look: [2.0, 6.4, -3], fov: 44 }], [RING2, { pos: [3.2, 5.2, 8.8], look: [2.2, 6.5, -3], fov: 44 }, A.ease.linear]], t);
    else { const q = t - (ring2 ? RING2 : CUT), s = Math.sin(t * 73) * 0.12 * (Math.exp(-Math.abs(t - NAME1 - 0.1) * 9) + Math.exp(-Math.abs(t - NAME2 - 0.1) * 9) + Math.exp(-Math.abs(t - NOPE - 0.1) * 9)); camera.fov = 50; if (ring2) camera.position.set(3.8 - q * 5.6 + s, 1.4 + s, 16.0 - q * 1.6); else camera.position.set(Math.sin(q * 0.22 - 0.2) * 19 + s, 1.6 + q * 0.5 + s, 19.6 - q * 0.6); camera.updateProjectionMatrix(); camera.lookAt(0, ring2 ? 5.2 : 5.9, 0); }
    const pop = (it, a, b) => it.set({ scale: it.fit * popScale(t, a, { dur: 0.3, tOut: b }), opacity: t >= a && t < b + 0.3 ? 1 : 0, rot: -0.03 });
    pop(S.first, 1.36, CUT - 0.3); pop(S.champ, THRU, WHO - 0.55); pop(S.who, WHO, 7.6); pop(S.out, 8.0, RING2 - 0.3); pop(S.nope, NOPE, 20); for (const [it, a] of [[S.n1, NAME1], [S.vs, VS], [S.n2, NAME2]]) pop(it, a, BACK - 0.3);
    S.flash.set({ opacity: Math.max(...[CUT, BACK, RING2].map((q) => (q === BACK ? 0.5 : 0.85) * P(t, q - 0.1, q) * (1 - P(t, q, q + 0.2))), 0.7 * P(t, LEN.open - 0.12, LEN.open)) }); S.subs(t);
  },
};
