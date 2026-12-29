// SS1 R1M1 opening: Ohm presents the bracket, pair 1 lights up, then the two of them face off in the ring (Ohm has left).
import * as THREE from 'three';
import { ARENA_TOP } from '../../lib/arena.js';
import { nightArena } from '../../lib/skills/show.js';
import { setViews } from '../../lib/stage.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { createFx } from '../../lib/skills/fx.js';
import { makePhum, makeBbkk, farEmbers } from './fighters.js';
import { createBoard } from './board.js';
import { CUES, LEN, subCues } from './vo_cues.js';
const CUT = 6.72, NAME1 = 7.0, VS = 7.42, NAME2 = 7.72;                  // cut to the ring just before "ภูมิ"
export default {
  duration: LEN.open, mood: 'sunset', bloom: 0.34,
  setup({ scene, stage, lights, camera, createOhm }) {
    const arena = nightArena(scene, lights); farEmbers(scene); lights.key.intensity = 3.4; lights.key.color.set(0xffe6d0); lights.hemi.intensity = 1.5; lights.hemi.color.set(0xb0b4ff); lights.rim.color.set(0x9a7cff); lights.rim.intensity = 3; stage.renderer.toneMappingExposure = 1.1;
    const board = createBoard(scene), ohm = createOhm(), men = [makePhum(), makeBbkk()]; scene.add(ohm.root, ...men.map((m) => m.root)); ohm.root.position.set(3.1, ARENA_TOP, -2.2);
    const spot = new THREE.PointLight(0xffe0b0, 26, 18, 1.4); spot.position.set(4.5, 8, 4); scene.add(spot); const fx = createFx(scene, { N: 900, NS: 60 });
    const hud = createHud(1080, 1920); setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    const big = (s, y, o) => { const c = textCanvas(s, { size: 130, strokeWidth: 22, ...o }), it = hud.add(c, { x: 540, y, z: 6, opacity: 0 }); it.fit = Math.min(1, 1000 / c.width); return it; };
    return { arena, board, ohm, men, spot, fx, champ: big('🏆 แชมป์คนเดียว!', 440, { color: '#ffe14a', stroke: '#4a1a00', size: 116 }), out: big('แพ้ = ตกรอบ!', 440, { color: '#ffffff', stroke: '#b0141e', size: 140 }), first: big('คู่ที่ 1', 440, { color: '#ffe14a', stroke: '#4a1a00' }),
      n1: big('ภูมิ', 1560, { color: '#8fe8ff', stroke: '#04141c', size: 190, strokeWidth: 26 }), vs: big('VS', 1400, { color: '#ffffff', stroke: '#b3202a', size: 120 }), n2: big('bbkk', 1235, { color: '#ffb46a', stroke: '#1c0a00', size: 190, strokeWidth: 26 }), flash: hud.bar({ x: 540, y: 960, w: 1080, h: 1920, color: 0xffffff, opacity: 0, z: 8 }), subs: createSubs(hud, subCues(CUES.open)) };
  },
  update(t, { camera, actions: A, lib }, S) {
    const ring = t >= CUT, P = A.progress; S.arena.update(t);
    // the board: names light up one pair after another, shiver at "ตกรอบ", then only pair 1 stays lit
    const sel = P(t, 6.15, 6.4), hush = P(t, 4.75, 5.0) * (1 - P(t, 5.9, 6.15)); S.board.table({ lit: [0, 1, 2, 3].map((i) => Math.max(0.12, P(t, 1.55 + i * 0.2, 1.75 + i * 0.2)) * (i ? 1 - 0.8 * sel : 1)), glow: t > 6.2 ? 0 : t > 1.6 && t < 2.45 ? Math.floor((t - 1.6) / 0.2) : -1, warn: hush * (0.6 + 0.4 * Math.sin(t * 14)) });
    // Ohm
    const point = { shoulderR: [-2.35, 0, -0.55], elbowR: [-0.15, 0, 0], head: [-0.2, -0.35, 0], torso: [-0.04, -0.3, 0], shoulderL: [0, 0, 0.12] }, sweep = { ...point, shoulderR: [-1.6, 0, -1.1], torso: [0, -0.45, 0] };
    const no = { shoulderL: [-1.25, -0.7, 0], elbowL: [-0.9, 0, 0], shoulderR: [-1.25, 0.7, 0], elbowR: [-0.9, 0, 0], head: [0.12, 0, 0], torso: [0.06, 0, 0] };
    S.ohm.root.visible = !ring; S.ohm.root.rotation.y = -0.25; S.ohm.setPose(A.addPose(A.poseAt([[0, 'fightReady'], [0.35, 'victory'], [1.0, 'victory'], [1.4, sweep], [1.7, sweep], [2.1, point], [2.6, point], [2.8, 'pointUp'], [3.3, 'pointUp'], [3.7, 'armsCrossed'], [4.6, 'armsCrossed'], [4.85, no], [5.7, no], [6.05, 'pointFwd'], [6.3, point], [7, point]], t), A.idle(t, 1.7))); S.ohm.setExpression(t < 3.4 ? 'determined' : t < 6 ? 'serious' : 'determined', A.isBlinking(t, 1));
    S.board.root.visible = !ring; S.spot.intensity = ring ? 34 : 26; S.spot.position.set(ring ? 0 : 4.5, 8, ring ? 10 : 4);
    // the face-off
    const k = P(t, CUT, LEN.open, A.ease.out); S.men.forEach((m, i) => { const d = i ? -1 : 1, up = i ? NAME2 : NAME1; m.root.visible = ring; m.root.position.set(-d * (3.0 - 0.4 * k), ARENA_TOP, 1.5); m.root.rotation.y = d * (0.95 + 0.25 * k); const flex = i ? { shoulderL: [-0.4, 0, 0.7], elbowL: [-1.9, 0, 0], shoulderR: [-1.5, 0, 0.1], elbowR: [-0.1, 0, 0], torso: [0.05, -0.2, 0] } : { shoulderR: [-2.6, 0, -0.3], elbowR: [-0.6, 0, 0], shoulderL: [-0.4, 0, 0.4], elbowL: [-1.6, 0, 0], torso: [-0.05, 0.15, 0] };
      m.setPose(A.addPose(A.poseAt([[0, 'relaxed'], [up - 0.1, 'relaxed'], [up + 0.12, flex], [up + 0.6, flex], [up + 0.85, 'fightReady'], [12, 'fightReady']], t), A.idle(t + i * 0.7, 1.8))); m.setExpression(i ? 'smirk' : 'determined', A.isBlinking(t, i)); });
    S.fx.begin(t); [[NAME1, -3, 0x22d3ff], [NAME2, 3, 0xff8a2a]].forEach(([q, x, col]) => { S.fx.burst(t - q, x, 3.6, 1.8, { n: 60, col, col2: 0xffffff, sp: 10, life: 0.8 }); S.fx.ring(t - q, x, ARENA_TOP + 0.15, 1.5, { col, r: 5, flat: true, dur: 0.6 }); S.fx.swirl(x * 0.85, ARENA_TOP, 1.5, { r: 1.7, h: 6, n: 60, col, k: P(t, q, q + 0.2) * 0.7 }); }); S.fx.burst(t - 2.55, 0, 13, -7, { n: 90, col: 0xffd84a, col2: 0xffffff, sp: 14, life: 0.9 }); S.fx.end();
    if (!ring) lib.cameraAt(camera, [[0, { pos: [-2.2, 13.5, 12.5], look: [0.4, 12.2, -8], fov: 46 }], [1.2, { pos: [-1.2, 8.6, 16.2], look: [0.2, 9.2, -8], fov: 46 }, A.ease.out], [3.35, { pos: [0.6, 8.2, 15.2], look: [0.3, 9.1, -8], fov: 46 }, A.ease.linear], [3.95, { pos: [2.4, 5.4, 9.8], look: [1.9, 6.4, -3], fov: 44 }], [5.9, { pos: [3.3, 5.2, 9.0], look: [2.1, 6.5, -3], fov: 44 }, A.ease.linear], [6.3, { pos: [0.4, 9.6, 14.2], look: [0.1, 9.9, -8], fov: 46 }], [CUT, { pos: [0, 10.4, 12.4], look: [0, 11, -8], fov: 44 }, A.ease.in]], t);
    else { const q = t - CUT, s = Math.sin(t * 73) * 0.12 * (Math.exp(-Math.abs(t - NAME1 - 0.1) * 9) + Math.exp(-Math.abs(t - NAME2 - 0.1) * 9)); camera.fov = 50; camera.position.set(Math.sin(q * 0.22 - 0.2) * 19 + s, 1.6 + q * 0.5 + s, 19.6 - q * 0.6); camera.updateProjectionMatrix(); camera.lookAt(0, 5.9, 0); }
    const pop = (it, a, b) => it.set({ scale: it.fit * popScale(t, a, { dur: 0.3, tOut: b }), opacity: t >= a && t < b + 0.3 ? 1 : 0, rot: -0.03 });
    pop(S.champ, 2.42, 3.3); pop(S.out, 4.95, 5.85); pop(S.first, 6.2, 6.55); pop(S.n1, NAME1, 20); pop(S.vs, VS, 20); pop(S.n2, NAME2, 20);
    S.flash.set({ opacity: Math.max(0.85 * P(t, CUT - 0.12, CUT) * (1 - P(t, CUT, CUT + 0.22)), 0.7 * P(t, LEN.open - 0.12, LEN.open)) }); S.subs(t);
  },
};
