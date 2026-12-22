// Part 2: the fight + ending. Everything is generated from EVENTS (the real battle log) and FIGHT (beat times) in timeline.js.
// Viewer at z=+4.5 faces -z, Red at z=-4.5 faces +z, all cameras stay on the -x side: Red left, viewer right. Ohm referees at x=6.5.
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { setViews, rng } from '../../lib/stage.js';
import { createViewer } from '../../lib/viewer.js';
import * as X from '../../lib/forms.js';
import * as G from '../../lib/forms_v2.js';
import { FIGHT as T, EVENTS, MAXHP, CUES } from './timeline.js';
import { makeViewer, makeRed, arenaLights, NAME, VSCALE, HOLD } from './cast.js';

const Z = 4.5, V3 = (x, y, z) => new THREE.Vector3(x, y, z), cueT = Object.fromEntries(CUES.fight.map((c) => [c.id, c.t]));
const by = (a, k) => EVENTS.filter((e) => e.a === a && (!k || e.k === k));
const stance = { hipL: [-0.35, 0, 0.12], kneeL: [0.35, 0, 0], hipR: [0.3, 0, -0.12], kneeR: [0.15, 0, 0], torso: [0.08, -0.2, 0], head: [-0.03, 0.2, 0], hipsY: -0.12 };
const P = {
  baseV: { ...stance, ...HOLD.bow, shoulderR: [-0.5, 0, -0.3], elbowR: [-1.1, 0, 0] }, baseR: { ...stance, ...HOLD.shield, shoulderR: [-0.5, 0, -0.35], elbowR: [-1.4, 0, 0] },
  bow: { ...stance, shoulderL: [-1.5, 0, 0.05], shoulderR: [-1.5, -0.35, -0.1], elbowR: [-0.8, 0, 0] },
  bash: { ...stance, shoulderL: [-1.55, 0, 0], torso: [0.3, -0.25, 0], head: [-0.25, 0.2, 0], hipL: [-0.8, 0, 0], kneeL: [0.7, 0, 0], hipR: [0.6, 0, 0], shoulderR: [0.6, 0, -0.3], elbowR: [-1.2, 0, 0] },
  beamV: { ...stance, ...HOLD.bow, shoulderR: [-1.55, 0, 0], torso: [0.12, 0.2, 0], head: [0, -0.2, 0] }, beamR: { ...stance, ...HOLD.shield, shoulderR: [-1.55, 0, 0], torso: [0.12, 0.2, 0], head: [0, -0.2, 0] },
  block: { ...stance, shoulderL: [-1.5, 0, -0.1], torso: [0.2, -0.1, 0], head: [0.05, 0.1, 0], shoulderR: [-0.9, 0, 0.2], elbowR: [-1.1, 0, 0], hipsY: -0.3 },
  flinch: { torso: [-0.4, 0.15, 0], head: [-0.35, 0, 0.1], shoulderL: [-0.5, 0, 1.0], shoulderR: [-0.5, 0, -1.0], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], hipL: [-0.4, 0, 0.1] },
  dodge: { torso: [0.1, 0, 0.35], head: [0, 0, -0.15], shoulderL: [-0.4, 0, 1.2], shoulderR: [-0.4, 0, -1.2], hipL: [-0.5, 0, 0.35], kneeL: [0.9, 0, 0], hipR: [-0.2, 0, -0.35], kneeR: [0.7, 0, 0], hipsY: 0.8 },
  up: { shoulderL: [-2.85, 0, 0.15], shoulderR: [-2.85, 0, -0.15], head: [-0.35, 0, 0], torso: [-0.12, 0, 0], hipL: [-0.2, 0, 0.12], hipR: [0.15, 0, -0.12] },
  hurl: { shoulderL: [-1.4, 0, 0.1], shoulderR: [-1.4, 0, -0.1], torso: [0.4, 0, 0], head: [-0.3, 0, 0], hipL: [-0.6, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [0.4, 0, -0.1] },
  tired: { torso: [0.38, 0, 0], head: [-0.42, 0, 0], shoulderL: [-0.6, 0, 0.1], shoulderR: [-0.6, 0, -0.1], hipL: [-0.4, 0, 0.12], hipR: [-0.4, 0, -0.12], kneeL: [0.7, 0, 0], kneeR: [0.7, 0, 0], hipsY: -0.25 },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  lookDown: { ...HOLD.shield, shoulderR: [0.05, 0, -0.15], head: [0.5, 0, 0], torso: [0.1, 0, 0] },
  shrug: { ...HOLD.shield, shoulderR: [-0.4, 0, -0.75], elbowR: [-1.5, 0, -0.3], head: [0.12, 0, 0.18] },
  win: { shoulderL: [-2.6, 0, 0.3], shoulderR: [-0.2, 0, -2.6], elbowR: [-0.3, 0, 0], head: [-0.2, 0, 0], torso: [-0.08, 0, 0] },
  shieldOut: { shoulderL: [-1.05, 0, 0.3], shoulderR: [-1.2, 0.5, 0.1], elbowR: [-0.8, 0, 0], torso: [0, -0.15, 0], head: [0, 0.1, 0] },
  bowDown: { torso: [0.45, 0, 0], head: [0.3, 0, 0], shoulderL: [0.2, 0, 0.1], shoulderR: [0.2, 0, -0.1] },
  thumb: { shoulderR: [-1.4, 0, -0.1], elbowR: [-0.35, 0, 0], shoulderL: [-0.2, 0, 0.1], head: [0.05, 0, 0] },
};
// special water beams that last longer than one hit
const LONG = [{ a: 'v', w: T.duel, duel: 1 }, { a: 'r', w: T.duel, duel: 1 }, { a: 'v', w: T.blockBeam }, { a: 'v', w: T.lastBeam }];
for (const e of EVENTS) if (e.k === 'beam' && !LONG.some((b) => b.a === e.a && e.t > b.w[0] && e.t < b.w[1])) LONG.push({ a: e.a, w: [e.t - 0.22, e.t + 0.3], miss: e.miss });
const LEAD = { arrow: 0.55, bash: 0.34, beam: 0.3 }, REC = { arrow: 0.25, bash: 0.38, beam: 0.4 };

// camera cuts: [start, name]
const m1 = T.montage[0], m2 = T.montage2[0] - 0.5, CUTS = [[0, 'open'], [cueT.f1 + 0.6, 'bv'], [cueT.f2 - 0.1, 'br'], [T.duel[0] - 0.1, 'wide'], [T.chicken[0] - 0.1, 'gag'], [cueT.f6 - 0.1, 'frog'], [cueT.f6 + 1.15, 'br'], [cueT.f7 - 0.85, 'bv'], [cueT.f7 + 0.15, 'br'],
  [cueT.f8 - 0.1, 'bv'], [cueT.f8 + 1.1, 'shield'], [m1, 'wide'], [m1 + 1.45, 'br'], [m1 + 1.95, 'bv'], [m1 + 2.55, 'br'], [T.low - 0.05, 'cv'], [T.low + 2.4, 'bv'], [T.low + 3.0, 'br'], [T.bombV.charge - 0.1, 'hv'], [T.bombV.throw, 'bv'],
  [cueT.f11 + 0.7, 'br'], [m2 + 0.6, 'wide'], [m2 + 2.05, 'bv'], [m2 + 2.6, 'br'], [cueT.f12 - 0.05, 'frog'], [cueT.f12 + 1.0, 'br'], [cueT.f12 + 1.95, 'bv'], [cueT.f12 + 2.5, 'br'], [T.five - 0.1, 'cv'], [cueT.f14 - 0.05, 'bv'], [T.bombR.charge - 0.1, 'hr'], [T.bombR.throw, 'br'], [T.ko + 0.75, 'ko'], [T.win - 0.25, 'win'], [T.respect - 0.1, 'pair'], [T.end - 0.1, 'end']];

export default {
  duration: T.duration, mood: 'sunset', bloom: 0.42,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene); arenaLights(lights, stage);
    const v = makeViewer(), r = makeRed(), ohm = createOhm(); v.root.scale.setScalar(VSCALE); v.tag.visible = false; scene.add(v.root, r.root, ohm.root);
    const kit = { gob: G.goblinKit(v), bow: G.bowKit(v), shield: G.shieldKit(r), chick: G.chickenKit(v), frog: G.frogKit(scene, r), auraV: X.createAura(scene, v, { seed: 4 }), auraR: X.createAura(scene, r, { seed: 8 }),
      burst: { v: X.createBurst(scene, { seed: 3 }), r: X.createBurst(scene, { seed: 5 }) }, bombV: G.bombKit(scene, { color: 0x3aa8ff }), bombR: G.bombKit(scene, { color: 0x3a6cff, seed: 9 }) };
    const flashes = scene.children.filter((o) => o.isPointLight && o.distance === 14);                     // the burst lights (dimmed: Red is all white)
    scene.add(kit.chick.group, kit.frog.group);                                                             // pets live in the world, not on their owner
    const arrow = G.arrowMesh(); scene.add(arrow);
    const beam = { v: X.createParticles(scene, 280), r: X.createParticles(scene, 280) }, splash = X.createParticles(scene, 140), rr = rng(17), ph = Array.from({ length: 280 }, () => [rr(), rr(), rr()]);
    const face = new THREE.PointLight(0xffe6c8, 0, 12, 1.2); scene.add(face); const clash = X.glowSprite(0x9adfff, 1); scene.add(clash);
    const ghost = createViewer({ accent: 0x8a7aff }), gm = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, emissive: 0x2a1a5a, emissiveIntensity: 0.35 }); ghost.root.traverse((o) => { if (o.isMesh) o.material = gm; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false }), qt = new THREE.CanvasTexture(qc); qt.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qt, transparent: true })); q.material.color.setScalar(1.6); q.position.set(0, 0.8, 1.05); ghost.joints.head.add(q); scene.add(ghost.root);

    const hud = createHud(1080, 1920), hp = {};
    for (const [who, x, label, col] of [['r', 275, 'เรด', 0xff3a3a], ['v', 805, '@' + NAME, 0xffd23a]]) {
      const frame = hud.bar({ x, y: 1735, w: 482, h: 54, color: 0xffffff, z: 1 }), back = hud.bar({ x, y: 1735, w: 470, h: 42, color: 0x1a1024, z: 2 }), lag = hud.bar({ x, y: 1735, w: 470, h: 42, color: 0xffffff, z: 3 }), fill = hud.bar({ x, y: 1735, w: 470, h: 42, color: col, z: 4 });
      const nm = textCanvas(label, { size: 46, stroke: '#140a18', strokeWidth: 10 }), name = hud.add(nm, { x, y: 1795, z: 5 });
      const nums = new Map(); for (const n of new Set([MAXHP[who], ...EVENTS.filter((e) => e.a !== who).map((e) => e.hp)])) nums.set(n, hud.add(textCanvas(`${n}/${MAXHP[who]}`, { size: 34, stroke: '#140a18', strokeWidth: 8 }), { x, y: 1735, z: 6, opacity: 0 }));
      hp[who] = { x, frame, back, lag, fill, name, nums };
    }
    const pops = EVENTS.map((e) => hud.add(e.miss ? textCanvas(e.miss === 'block' ? '🛡️ กันได้!' : 'หลบ!', { size: 92, color: '#9fe8ff', stroke: '#06203a', strokeWidth: 14 }) : textCanvas(e.crit ? `คริติคอล! -${e.dmg}` : `-${e.dmg}`, { size: e.crit || e.k === 'bomb' ? 128 : e.k === 'peck' ? 80 : 104, color: e.crit ? '#ffd84a' : '#ffffff', stroke: e.crit ? '#8a1a00' : '#b3202a', strokeWidth: 16 }), { z: 7, opacity: 0 }));
    const big = (s, o, p) => hud.add(textCanvas(s, o), { z: 8, opacity: 0, ...p });
    const H = { hp, pops, bomb: big('💣 ระเบิดพลัง!', { size: 118, color: '#e6c8ff', stroke: '#3a0a6a', strokeWidth: 18 }, { y: 1560 }), win: big('เรดชนะ!', { size: 190, color: '#ffd84a', stroke: '#5a1a00', strokeWidth: 24 }, { y: 1580 }),
      cta1: big('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, stroke: '#140a00', strokeWidth: 12 }, { y: 1700 }), cta1b: big('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12 }, { y: 1590 }),
      cta2: big('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14 }, { y: 1700 }), btn: big('＋ ติดตามไว้เลย!', { size: 78, stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }, { y: 330 }), btn2: big('เดี๋ยวผมทำให้!', { size: 64, stroke: '#140a00', strokeWidth: 12 }, { y: 205 }), subs: createSubs(hud, CUES.fight) };
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, v, r, ohm, kit, flashes, arrow, beam, splash, ph, face, clash, ghost, q, H, col: new THREE.Color() };
  },
  update(t, { camera, actions: A }, S) {
    const { v, r, ohm, kit, H, col } = S, prog = (a, b, e) => A.progress(t, a, b, e), win = (a, b, i = 0.15, o = 0.2) => prog(a, a + i) * (1 - prog(b, b + o)); S.arena.update(t);
    const down = t > T.ko && t < T.respect - 0.1, ending = t >= T.end - 0.1;
    const pos = { v: V3(0, ARENA_TOP, Z), r: V3(0, ARENA_TOP, -Z) }, pose = { v: P.baseV, r: P.baseR }, sgn = { v: 1, r: -1 };
    let draw = 0, lean = 0; const mix = (w, p, k) => { if (k > 0.001) pose[w] = A.blendPose(pose[w], p, Math.min(1, k)); };
    // ---- attacks
    for (const e of EVENTS) {
      const L = LEAD[e.k]; if (!L || t < e.t - L - 0.1 || t > e.t + 0.7) continue; const w = e.a;
      const k = prog(e.t - L, e.t - L * 0.45) * (1 - prog(e.t + 0.08, e.t + REC[e.k]));
      if (e.k === 'arrow') { mix('v', P.bow, k); if (t < e.t - 0.2) draw = prog(e.t - 0.5, e.t - 0.25); }
      if (e.k === 'bash') { mix('r', P.bash, k); pos.r.z = A.lerp(-Z, 1.75, prog(e.t - L, e.t, A.ease.in) * (1 - prog(e.t + 0.1, e.t + 0.5))); }
      if (e.k === 'beam') mix(w, w === 'v' ? P.beamV : P.beamR, k);
    }
    for (const b of LONG) mix(b.a, b.a === 'v' ? P.beamV : P.beamR, win(b.w[0] - 0.25, b.w[1]));
    // ---- reactions of the one who is hit
    for (const e of EVENTS) {
      const w = e.a === 'v' ? 'r' : 'v', a = t - e.t; if (a < -0.4 || a > 0.7) continue;
      if (e.miss === 'block') mix('r', P.block, win(e.t - 0.35, e.t + 0.35));
      else if (e.miss === 'dodge') { const k = win(e.t - 0.22, e.t + 0.25, 0.2, 0.3); mix('v', P.dodge, k); pos.v.x -= 2.8 * k; }
      else if (a >= 0 && e.k !== 'peck' && !(e.k === 'bomb' && e.a === 'r')) { const big = e.crit || e.k === 'bomb', k = Math.min(1, a / 0.06) * (1 - prog(e.t + 0.15, e.t + (big ? 0.65 : 0.42))); mix(w, P.flinch, k * (big ? 1 : 0.7)); pos[w].z += sgn[w] * k * (big ? 2.2 : 0.8); }
    }
    // ---- story beats
    mix('r', P.lookDown, win(T.gag - 0.7, T.gag + 0.75, 0.3)); mix('r', P.shrug, win(T.gag + 0.95, T.gagEnd, 0.25)); mix('v', P.tired, win(T.low, T.low + 2.4, 0.3)); mix('v', P.tired, win(T.five, T.five + 2.6, 0.3));
    for (const [w, b] of [['v', T.bombV], ['r', T.bombR]]) { mix(w, P.up, win(b.charge, b.throw - 0.05, 0.4, 0.12)); mix(w, P.hurl, win(b.throw, b.boom, 0.12, 0.3)); }
    if (t > T.ko) { const f = prog(T.ko, T.ko + 0.7, A.ease.out) * (1 - prog(T.respect - 0.12, T.respect - 0.1)); pose.v = A.blendPose(P.flinch, P.lying, f); lean = f; pos.v.z = Z + 3.2 * f; pos.v.y += Math.sin(Math.PI * prog(T.ko, T.ko + 0.7, A.ease.linear)) * 2.2 + 0.55 * f; }
    if (t > T.win - 0.3) { pose.r = A.blendPose(P.baseR, P.win, prog(T.win - 0.25, T.win + 0.1, A.ease.back)); pos.r.z = -Z; mix('r', P.shieldOut, win(T.why + 2.0, T.respect, 0.25)); }
    if (t > T.respect - 0.1) { pos.v.set(0, ARENA_TOP, 3); pos.r.set(0, ARENA_TOP, -3); pose.v = A.poseAt([[T.respect - 0.1, P.tired], [T.respect + 0.7, 'relaxed'], [T.respect + 1.2, 'relaxed'], [T.respect + 1.6, P.bowDown], [T.respect + 2.3, P.bowDown], [T.respect + 2.7, 'relaxed']], t); pose.r = A.poseAt([[T.respect - 0.1, 'relaxed'], [T.respect + 0.9, 'relaxed'], [T.respect + 1.3, P.thumb], [T.respect + 2.4, P.thumb], [T.respect + 2.7, 'relaxed']], t); }
    if (ending) { pos.v.set(8.5, ARENA_TOP, 4.3); pos.r.set(8.5, ARENA_TOP, -4.3); pose.r = A.POSES.armsCrossed; pose.v = A.addPose(A.POSES.wave, { elbowR: [0, 0, Math.sin(t * 9) * 0.35] }); }
    v.root.position.copy(pos.v); r.root.position.copy(pos.r); v.root.rotation.set(lean * Math.PI / 2, ending ? -Math.PI / 2 : Math.PI, 0); r.root.rotation.y = ending ? -Math.PI / 2 : 0;
    if (t > T.win - 0.25 && t < T.respect - 0.1) r.root.rotation.y = -1.1;
    v.setPose(A.addPose(pose.v, A.idle(t, down ? 0.3 : 1))); r.setPose(A.addPose(pose.r, A.idle(t + 1.3)));
    const hitV = EVENTS.some((e) => e.a === 'r' && !e.miss && t > e.t && t < e.t + 0.5), hitR = EVENTS.some((e) => e.a === 'v' && !e.miss && t > e.t && t < e.t + 0.4);
    v.setExpression(down ? 'sad' : t > T.respect ? 'happy' : hitV ? 'scared' : t > T.low && t < T.low + 2.4 || t > T.five && t < T.five + 2.4 ? 'sad' : t < 1 ? 'neutral' : 'determined', down || A.isBlinking(t));
    r.setExpression(t > T.win - 0.2 ? 'happy' : t > T.gag - 0.7 && t < T.gag + 0.5 ? 'surprised' : t < T.gagEnd && t > T.gag ? 'smirk' : hitR ? 'surprised' : t > T.bombR.charge ? 'angry' : 'smirk', A.isBlinking(t, 2));
    // ---- Ohm: referee, reacts to the big moments, then closes the show
    const wow = win(T.gag, T.gagEnd, 0.2) + win(T.bombV.boom, T.bombV.boom + 1.2) + win(T.ko, T.ko + 1.2); let po = A.blendPose(A.POSES.alert, A.POSES.shocked, Math.min(1, wow)); po = A.blendPose(po, A.POSES.victory, win(T.win, T.why, 0.25));
    ohm.root.position.set(6.5, ARENA_TOP, 0); ohm.root.rotation.y = -Math.PI / 2; if (t > T.respect - 0.1) { ohm.root.position.x = 4; po = A.POSES.relaxed; }
    if (ending) { ohm.root.position.set(1.5, ARENA_TOP, A.lerp(0, -1.9, prog(T.you - 0.1, T.you + 0.35))); po = A.poseAt([[T.end - 0.1, 'relaxed'], [T.end + 0.4, 'pointFwd'], [T.you - 0.2, 'pointFwd'], [T.you + 0.3, 'relaxed'], [T.follow - 0.1, 'relaxed'], [T.follow + 0.3, 'victory']], t); }
    ohm.setPose(A.addPose(po, A.idle(t + 2))); ohm.setExpression(ending || t > T.win ? 'happy' : wow > 0.2 ? 'surprised' : 'determined', A.isBlinking(t, 1));
    // ---- kits and pets
    kit.gob.set(1, t); const gear = t < T.ko || t > T.respect - 0.1 ? 1 : 1 - prog(T.ko + 0.1, T.ko + 0.4); kit.bow.set(t > T.respect - 0.1 ? 0 : gear, draw); kit.shield.set(t > T.respect - 0.1 ? 0 : 1);
    const calm = t < T.ko ? 1 : 0.35; kit.auraV.update(t, { water: down || ending ? 0 : 0.5 * calm }); kit.auraR.update(t, { water: ending ? 0 : 0.5 });
    v.root.updateMatrixWorld(true); r.root.updateMatrixWorld(true); ohm.root.updateMatrixWorld(true);
    const home = V3(-2.1, ARENA_TOP, Z - 0.6), cp = home.clone(); let run = 0, peck = 0, cry = Math.PI; const tgt = V3(-1.1, ARENA_TOP, -Z + 1.7);
    for (const e of by('v', 'peck')) { const long = e.t > T.chicken[0] && e.t < T.gagEnd, d0 = long ? T.chicken[0] : e.t - 0.45, go = prog(d0, e.t - 0.12, long ? A.ease.linear : A.ease.inOut), b0 = long ? T.gagEnd - 0.35 : e.t + 0.18, back = prog(b0, b0 + 0.6);
      if (t < d0 || t > b0 + 0.6) continue; cp.lerpVectors(home, tgt, go * (1 - back)); run = (go < 1 && t < e.t) || back > 0 ? 1 : 0; if (back > 0) cry = 0; const pk = t - (e.t - 0.1); if (pk > 0 && !back) peck = long ? Math.max(0, Math.sin(Math.min(pk, 0.2) / 0.2 * Math.PI)) + (pk > 0.7 ? Math.max(0, Math.sin((pk - 0.7) * 10)) * 0.7 : 0) : Math.sin(Math.min(1, pk / 0.25) * Math.PI); }
    if (t > T.ko) { cp.set(2.3, ARENA_TOP, 11.2); cry = -Math.PI / 2; peck = Math.max(0, Math.sin(t * 6)) * 0.5; } if (t > T.respect - 0.1) { cp.set(-1.8, ARENA_TOP, 3.2); cry = Math.PI; peck = 0; } if (ending) { cp.set(7, ARENA_TOP, 2.6); cry = -Math.PI / 2; }
    kit.chick.group.position.copy(cp); kit.chick.group.rotation.y = cry; kit.chick.set(1, t, { run, peck, flap: win(T.ko, T.ko + 0.8) });
    const vc = pos.v.clone().add(V3(0, 3.1, 0)), rc = pos.r.clone().add(V3(0, 3.6, 0)); let lash = 0, hop = 0;
    for (const e of by('r', 'tongue')) { lash = Math.max(lash, prog(e.t - 0.12, e.t, A.ease.out) * (1 - prog(e.t + 0.06, e.t + 0.24))); hop = Math.max(hop, t > e.t - 0.6 && t < e.t - 0.15 ? Math.sin(Math.PI * (t - e.t + 0.6) / 0.45) * 0.7 : 0); }
    kit.frog.group.position.set(-2.4, ARENA_TOP, -Z + 1.2); if (t > T.win - 0.25) kit.frog.group.position.set(-0.6, ARENA_TOP, -Z - 2.9); if (t > T.respect - 0.1) kit.frog.group.position.set(-2.2, ARENA_TOP, -3.4); if (ending) kit.frog.group.position.set(7, ARENA_TOP, -2.6); kit.frog.group.rotation.y = ending ? -Math.PI / 2 : lash > 0 ? 0.3 : 0.1; if (t > T.win) hop = Math.max(hop, ending ? 0 : Math.abs(Math.sin(t * 5)) * 0.5 * (1 - prog(T.why, T.why + 0.4)));
    kit.frog.set(1, t, { hop, lash, target: V3(0, 3.3, Z - 0.6) });
    // ---- projectiles
    let shot = null; for (const e of by('v', 'arrow')) if (t > e.t - 0.2 && t < e.t + 0.25) shot = e; S.arrow.visible = !!shot;
    if (shot) { const u = A.clamp01((t - shot.t + 0.2) / 0.2); S.arrow.position.lerpVectors(V3(0.4, 4.0, Z - 2.2), rc.clone().add(V3(0, 0, 1.4)), u); S.arrow.rotation.set(0, Math.PI, 0); }
    const hand = (f) => X.handOf(f, 'R').getWorldPosition(V3(0, 0, 0)), hs = { v: hand(v).add(V3(0, 0, -0.5)), r: hand(r).add(V3(0, 0, 0.5)) }, end = { v: rc.clone().add(V3(0, 0, 1)), r: V3(0, 3.1, Z - 1) };
    const du = win(...T.duel, 0.2, 0.2), dz = A.lerp(A.lerp(0, -2.6, prog(T.duel[0] + 0.2, T.duel[0] + 0.55)), 3.2, prog(T.duel[0] + 0.85, T.duel[0] + 1.25)), cl = V3(-0.3, 3.8, dz + Math.sin(t * 30) * 0.15); let sp = null, sk = 0;
    for (const w of ['v', 'r']) {
      let k = 0, to = end[w]; for (const b of LONG) if (b.a === w) { const q0 = win(b.w[0], b.w[1], 0.15, 0.15); if (q0 > k) { k = q0; if (b.duel) to = cl; if (b.w === T.blockBeam) to = end.v.clone().add(V3(0.2, 0.2, 1.2)); } }
      const PP = S.beam[w], dx = to.x - hs[w].x, dy = to.y - hs[w].y, dzz = to.z - hs[w].z, cs = w === 'v' ? [0xf0fcff, 0x7ae0ff, 0x2a9aff] : [0xf0f4ff, 0x6a9aff, 0x2a4aff];
      for (let i = 0; i < PP.count; i++) { if (k <= 0.001) { PP.hide(i); continue; } const [p0, p1, p2] = S.ph[i], u = (t * 2.4 + p0) % 1; col.set(cs[p2 < 0.3 ? 0 : p2 < 0.75 ? 1 : 2]); PP.set(i, hs[w].x + dx * u + Math.sin(t * 20 + p1 * 30) * 0.28 * (0.4 + u), hs[w].y + dy * u + Math.cos(t * 17 + p2 * 30) * 0.28 * (0.4 + u), hs[w].z + dzz * u, (0.5 + p1 * 0.55) * (0.6 + u * 0.6), k * 0.8, col); }
      PP.commit(); if (k > sk) { sk = k; sp = to; }
    }
    S.clash.visible = sk > 0.01; if (sp) { S.clash.position.copy(sp); S.clash.scale.setScalar(sk * (2.3 + Math.sin(t * 40) * 0.4)); }
    for (let i = 0; i < S.splash.count; i++) { if (sk < 0.01) { S.splash.hide(i); continue; } const [p0, p1, p2] = S.ph[i], u = (t * 1.9 + p0) % 1, an = p1 * 6.283; col.set(p2 < 0.4 ? 0xffffff : 0x6ac8ff); S.splash.set(i, sp.x + Math.cos(an) * u * 2.8, sp.y + Math.sin(an) * u * 2.6 + u - u * u * 2, sp.z + (p2 - 0.5) * u * 3, 0.34 * (1 - u) + 0.08, sk * (1 - u), col); } S.splash.commit();
    const over = (w) => pos[w].clone().add(V3(0, w === 'v' ? 7.4 : 8.2, 0)); kit.bombV.update(t, T.bombV, over('v'), V3(0, 3.4, -Z)); kit.bombR.update(t, T.bombR, over('r'), V3(0, 3, Z));
    const HC = { arrow: 0xffe08a, bash: 0xffb040, beam: 0x4ab8ff, peck: 0xfff4d0, tongue: 0xff6a9a, bomb: 0x4a9aff };
    for (const w of ['v', 'r']) { let e = null; for (const x of EVENTS) if (x.a !== w && x.t <= t) e = x; kit.burst[w].update(t, e ? e.t : null, V3(pos[w].x, ARENA_TOP, w === 'v' ? Z - 0.8 : -Z + 0.8), e ? HC[e.k] : 0, e ? (e.k === 'peck' ? 0.14 : e.crit ? 0.6 : e.miss ? 0.2 : e.k === 'beam' ? 0.25 : 0.36) : 1); }
    for (const l of S.flashes) l.intensity *= 0.22;
    const gk = prog(T.you, T.you + 0.5, A.ease.linear); S.ghost.root.visible = ending && gk > 0.001; S.ghost.root.position.set(1.5, ARENA_TOP, 2.1); S.ghost.root.rotation.y = -Math.PI / 2; S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(gk))); S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2))); S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    // ---- camera
    let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1][0]) i++; const [c0, name] = CUTS[i], c1 = CUTS[i + 1]?.[0] ?? T.duration, u = (t - c0) / (c1 - c0), L = (a, b) => A.lerp(a, b, u);
    const C = {
      open: () => [[L(-19, -17), L(6, 4.8), L(1.5, 2)], [1, 3.6, 0], 56], bv: () => [[L(-7.4, -6.6), 6.2, L(14.6, 13.4)], [-0.3, 3.0, -1.2], 45], br: () => [[L(-7.6, -6.8), 6.0, L(-14.6, -13.4)], [-0.3, 3.0, 1.4], 45],
      wide: () => [[L(-14.6, -14), 7.5, L(9.5, 7.8)], [0, 3.0, 0], 54], gag: () => { const b = prog(T.gag - 0.6, T.gag - 0.1); return [[A.lerp(-9.5, -8, b), A.lerp(2.2, 2.8, b), A.lerp(-6.5, 0.2, b)], [-0.8, A.lerp(1.8, 3.1, b), A.lerp(cp.z - 0.5, -3.8, b)], A.lerp(42, 50, b)]; },
      frog: () => [[L(-7.6, -7.0), 2.0, L(1.6, 0.8)], [-2.1, 1.9, -Z + 0.9], 38], shield: () => [[L(-7, -6), 4.2, L(4.6, 3.8)], [0, 3.5, -Z + 0.6], 46],
      cv: () => [[L(-4.4, -3.6), 3.2, L(-2.6, -2.0)], [0, 3.7, Z - 0.6], 44], hv: () => [[L(-6.5, -5.5), 1.8, L(-5, -3.5)], [0, 4.9, Z], 50], hr: () => [[L(-6.5, -5.5), 1.8, L(5, 3.5)], [0, 5.3, -Z], 50],
      ko: () => [[L(-11, -10), L(7, 6), L(7.2, 8.4)], [0, 1.0, 10], 54],
      win: () => [[Math.sin(-1.45 + u * 0.7) * 10.5, L(1.9, 3.2), -Z + Math.cos(-1.45 + u * 0.7) * 10.5], [0, 4.4, -Z], 46], pair: () => [[L(-15.5, -14.2), 5, L(-1, 0.8)], [1, 3.4, 0], 50], end: () => [[L(-13.5, -12.3), 5.4, 0], [1.5, 4.0, 0], 47],
    }[name]();
    S.face.intensity = name === 'cv' || name === 'hv' ? 16 : name === 'bv' ? 0 : 5; S.face.position.set(-1.8, 4.2, pos.v.z - 4);
    let sh = 0; for (const e of EVENTS) { const a = t - e.t; if (a > 0 && a < 0.5 && !(e.miss === 'dodge')) sh += (e.k === 'bomb' ? 0.55 : e.crit ? 0.32 : e.k === 'peck' ? 0.03 : 0.14) * (1 - a / 0.5); } sh += du * 0.05 + win(T.bombV.charge, T.bombV.throw) * 0.04 + win(T.bombR.charge, T.bombR.throw) * 0.04;
    camera.position.set(C[0][0], C[0][1] + Math.cos(t * 53) * sh, C[0][2] + Math.sin(t * 61) * sh); camera.fov = C[2]; camera.updateProjectionMatrix(); camera.lookAt(...C[1]); camera.rotation.z += Math.sin(t * 1.3) * 0.003; camera.updateMatrixWorld(true);
    // ---- HUD
    const o = t > T.win - 0.3 ? 1 - prog(T.win - 0.3, T.win) : prog(0, 0.3);
    for (const w of ['r', 'v']) {
      const B = H.hp[w]; let cur = MAXHP[w], prev = cur, te = -9; for (const e of EVENTS) if (e.a !== w && e.t <= t) { prev = cur; cur = e.hp; te = e.t; } const f = cur / MAXHP[w], g = A.lerp(prev, cur, prog(te + 0.15, te + 0.5)) / MAXHP[w], ho = (s) => ({ sx: Math.max(0.0001, s), x: B.x - 235 * (1 - s) });
      const low = f < 0.2 ? 0.75 + 0.25 * Math.sin(t * 14) : 1; B.frame.set({ opacity: o * low }); B.back.set({ opacity: o }); B.lag.set({ ...ho(g), opacity: g > 0.001 ? o * 0.9 : 0 }); B.fill.set({ ...ho(f), opacity: f > 0 ? o : 0 }); B.name.set({ opacity: o }); for (const [n, it] of B.nums) it.set({ opacity: n === cur ? o : 0 });
    }
    EVENTS.forEach((e, j) => { const a = t - e.t, it = H.pops[j]; if (a < 0 || a > 0.95 || c0 > e.t + 0.01) { it.set({ opacity: 0 }); return; } const w = e.a === 'v' ? 'r' : 'v', p = V3(0, w === 'v' ? 5.8 : 6.9, w === 'v' ? Z : -Z).project(camera), hw = it.canvas.width / 2 + 20; const bx = (p.x * 0.5 + 0.5) * 1080 + (j % 2 ? 60 : -60), byy = (p.y * 0.5 + 0.5) * 1920; it.set({ x: Math.min(1080 - hw, Math.max(hw, bx)), y: Math.min(1560, Math.max(900, byy)) + a * 110, scale: popScale(t, e.t, { dur: 0.22, tOut: e.t + 0.7 }), opacity: 1, rot: j % 2 ? 0.06 : -0.06 }); });
    const bt = t < T.bombR.charge ? T.bombV.charge + 1.1 : T.bombR.charge + 1.95; H.bomb.set({ scale: popScale(t, bt, { tOut: bt + 0.75 }), opacity: 1 }); H.win.set({ scale: popScale(t, T.win, { tOut: T.why + 1.6 }), opacity: 1, rot: -0.05 });
    H.cta1.set({ scale: popScale(t, T.end + 0.2, { tOut: T.you - 0.2 }), opacity: 1 }); H.cta1b.set({ scale: popScale(t, T.end + 0.5, { tOut: T.you - 0.2 }), opacity: 1 }); H.cta2.set({ scale: popScale(t, T.you), opacity: 1 });
    H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 }); H.btn2.set({ scale: popScale(t, T.follow + 0.95), opacity: 1 }); H.subs(t);
  },
};
