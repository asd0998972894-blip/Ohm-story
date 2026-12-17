// Spin Battle EP1, part 2: the fight + the ending (follows wheel_split.js; both fighters keep their final forms).
// Ohm: dragon (wings/horns/tail) + WATER (after the swap) + banana + phoenix
// Red: robot, 1.3x bigger + FIRE + giant hammer + wolf
// Beats (seconds from the start of this shot), timed to the narration in vo_cues.js:
//  B1 0-3.2   Red charges with the hammer             B6 16-19   Red steps on the peel and slips (slow motion)
//  B2 3.2-6   SLAM, Ohm spreads his wings and dodges  B7 19-21.5 Ohm blasts water at him
//  B3 6-9     phoenix vs wolf                         B8 21.5-24.5 robot + water = short circuit, KO
//  B4 9-13    fire beam vs water beam -> steam        B9 24.5-27 Ohm wins
//  B5 13-16   in the steam Ohm eats the banana, tosses the peel    B10 27-32 ending: comment + "follow and I'll put you in"
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRival } from '../../lib/rival.js';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import { CUES } from './vo_cues.js';
import { setViews, rng } from '../../lib/stage.js';
import * as F from '../../lib/forms.js';

const DURATION = 34.5;
const RED_SCALE = 1.3;
const T = { slam: 3.55, clash: 7.3, beamOn: 9.4, steam: 11.0, land: 13.3, bite: 13.9, toss: 14.9, peelLand: 15.7, slip: 17.0, fallEnd: 18.6, blast: 19.7, zap: 21.5, ko: 23.6, win: 24.9, end: 27.0, you: 30.1, follow: 31.5 };
const PEEL = new THREE.Vector3(0.3, ARENA_TOP, 2.6);
const IMPACT = new THREE.Vector3(0, ARENA_TOP, 7.6);

// ---- keyframe helper: keys = [[t, [x,y,z]], ...] eased between
function kf(t, keys, e = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t <= t1) { const k = e((t - t0) / (t1 - t0)); return a.map((v, j) => v + (b[j] - v) * k); }
  }
  return keys[keys.length - 1][1];
}
const lin = (x) => x;

// ---- Ohm path (he faces -z toward Red) and Red path (faces +z)
const OHM_KEYS = [[0, [0, 0, 9]], [3.15, [0, 0, 9]], [3.75, [0, 4.2, 11.5]], [12.6, [0, 4.2, 11.5]], [T.land, [0, 0, 10]], [19.0, [0, 0, 10]], [T.blast - 0.1, [0, 4.6, 9.2]], [24.2, [0, 4.6, 9.2]], [T.win - 0.05, [0, 0, 8]], [DURATION, [0, 0, 8]]];
const RED_KEYS = [[0, [0, 0, -9]], [0.35, [0, 0, -9]], [3.1, [0, 0, 3.0]], [5.6, [0, 0, 3.0]], [8.6, [0, 0, -2]], [16.0, [0, 0, -2]], [T.slip, [0, 0, PEEL.z]]];

// ---- poses
const P = {
  fly: { hipL: [0.25, 0, 0.08], kneeL: [0.55, 0, 0], hipR: [0.05, 0, -0.08], kneeR: [0.35, 0, 0], shoulderL: [0.15, 0, 0.55], shoulderR: [0.15, 0, -0.55], torso: [0.1, 0, 0] },
  beamO: { shoulderL: [-1.15, 0, 0.05], elbowL: [0, 0, 0], torso: [0.12, 0.25, 0], head: [0.25, 0.05, 0], shoulderR: [0.1, 0, -0.4], hipL: [0.25, 0, 0.08], kneeL: [0.55, 0, 0], kneeR: [0.35, 0, 0] },
  eat: { shoulderR: [-2.05, 0.4, -0.55], elbowR: [-1.35, 0, 0], head: [0.05, -0.15, 0], shoulderL: [0.05, 0, 0.12] },
  toss: { shoulderR: [-2.8, 0, -0.25], elbowR: [-0.2, 0, 0], torso: [-0.1, -0.25, 0], head: [-0.1, 0, 0] },
  carry: { shoulderR: [-2.6, 0, -0.3], elbowR: [-0.6, 0, 0] },
  slam: { shoulderR: [-0.75, 0, -0.15], elbowR: [0, 0, 0], torso: [0.55, 0, 0], head: [-0.35, 0, 0], hipL: [-0.55, 0, 0.05], kneeL: [0.65, 0, 0], hipR: [0.3, 0, -0.05], hipsY: -0.4, shoulderL: [-0.4, 0, 0.6] },
  beamR: { shoulderL: [-2.0, 0, 0.1], elbowL: [0, 0, 0], head: [-0.35, 0, 0], torso: [-0.1, 0.2, 0], shoulderR: [-0.25, 0, -0.2], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipR: [0.25, 0, -0.1] },
  slip: { hipL: [-1.5, 0, 0.2], hipR: [-1.0, 0, -0.2], kneeL: [0.2, 0, 0], kneeR: [0.5, 0, 0], shoulderL: [-0.6, 0, 2.2], shoulderR: [-0.6, 0, -2.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [0.4, 0, 0] },
  lying: { shoulderL: [-0.2, 0, 1.2], shoulderR: [-0.2, 0, -1.2], hipL: [0, 0, 0.18], hipR: [0, 0, -0.18], head: [0.1, 0.3, 0] },
  point: { shoulderR: [-1.5, 0, -0.05], elbowR: [-0.05, 0, 0], head: [0, 0, 0], torso: [0, -0.1, 0], shoulderL: [0, 0, 0.1] },
};

function peelMesh() {
  const g = new THREE.Group();
  const yel = new THREE.MeshStandardMaterial({ color: 0xf4cf34, roughness: 0.55 }), inner = new THREE.MeshStandardMaterial({ color: 0xfff4c0, roughness: 0.7 }), brown = new THREE.MeshStandardMaterial({ color: 0x4a3014 });
  const rb = (w, h, d, m) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) / 2.5), m); x.castShadow = true; return x; };
  g.add(rb(0.5, 0.35, 0.5, yel));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4, flap = new THREE.Group(); flap.rotation.y = a; g.add(flap);
    const f = rb(0.32, 0.08, 0.9, yel); f.position.set(0, 0.0, 0.55); f.rotation.x = -0.12; flap.add(f);
    const fi = rb(0.24, 0.02, 0.8, inner); fi.position.set(0, 0.05, 0.55); fi.rotation.x = -0.12; flap.add(fi);
  }
  const stem = rb(0.14, 0.3, 0.14, brown); stem.position.y = 0.3; g.add(stem);
  g.scale.setScalar(1.3);
  return g;
}

function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(31);
  g.strokeStyle = 'rgba(20,14,10,0.95)'; g.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    let x = 256, y = 256, a = (i / 11) * Math.PI * 2 + r() * 0.4; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 9; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (18 + r() * 14); y += Math.sin(a) * (18 + r() * 14); g.lineTo(x, y); g.lineWidth = Math.max(2, 9 - s); }
    g.stroke();
  }
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 120); gr.addColorStop(0, 'rgba(15,10,8,0.85)'); gr.addColorStop(1, 'rgba(15,10,8,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}

// beam of particles from a to b (fire or water)
function beamUpdate(P, t, a, b, k, kind, ph, c, scale = 1) {
  const cols = kind === 'fire' ? [0xfff2b0, 0xffa020, 0xff3a10] : [0xf0fcff, 0x5ad0ff, 0x1a6aff];
  const dir = new THREE.Vector3().subVectors(b, a);
  for (let i = 0; i < P.count; i++) {
    if (k <= 0.001) { P.hide(i); continue; }
    const [p0, p1, p2] = ph[i], u = ((t * 2.2 + p0) % 1);
    const wob = Math.sin(t * 20 + p1 * 30) * 0.25 * (0.4 + u) * scale;
    c.set(cols[p2 < 0.3 ? 0 : p2 < 0.75 ? 1 : 2]);
    P.set(i, a.x + dir.x * u + wob, a.y + dir.y * u + Math.cos(t * 17 + p2 * 30) * 0.25 * (0.4 + u) * scale, a.z + dir.z * u, (0.45 + p1 * 0.5) * scale * (0.6 + u * 0.6), k * 0.85, c);
  }
  P.commit();
}

export default {
  duration: DURATION,
  mood: 'sunset',
  bloom: 0.5,
  setup({ scene, stage, createOhm, lights }) {
    const arena = createArena(scene);
    lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12);
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, 14);
    lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.05;
    lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.6;
    stage.renderer.toneMappingExposure = 1.1;

    const ohm = createOhm(); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const red = createRival({ style: 'ep1' }); red.root.scale.setScalar(RED_SCALE); scene.add(red.root);
    const kit = {
      dragon: F.dragonKit(ohm), banana: F.bananaKit(ohm, 'R'), phoenix: F.phoenixKit(scene, ohm, { side: 1 }), auraO: F.createAura(scene, ohm, { seed: 4 }),
      robot: F.robotKit(red), hammer: F.hammerKit(red, 'R'), wolf: F.wolfKit(red, { side: -1, pos: [-1.3, 0, 2.8] }), auraR: F.createAura(scene, red, { seed: 8 }),
      burstA: F.createBurst(scene, { seed: 3 }), burstB: F.createBurst(scene, { seed: 5 }),
    };
    // pets fight on their own: move them out of their owners' groups into the world
    scene.attach(kit.phoenix.group); scene.attach(kit.wolf.group);

    // effects
    const r = rng(77);
    const mkPh = (n) => Array.from({ length: n }, () => [r(), r(), r(), r()]);
    const fx = {
      fireBeam: F.createParticles(scene, 260), waterBeam: F.createParticles(scene, 320), splash: F.createParticles(scene, 160),
      steam: F.createParticles(scene, 220, { soft: true }), dust: F.createParticles(scene, 140, { soft: true }), smoke: F.createParticles(scene, 90, { soft: true }),
      sparks: F.createParticles(scene, 300),
    };
    const ph = { fire: mkPh(260), water: mkPh(320), splash: mkPh(160), steam: mkPh(220), dust: mkPh(140), smoke: mkPh(90), sparks: mkPh(300) };
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x6d665c, roughness: 0.95 });
    const debris = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.3 + r() * 0.4, 0.25 + r() * 0.3, 0.3 + r() * 0.4, 1, 0.06), debrisMat); m.castShadow = true; scene.add(m); return { m, v: [(r() - 0.5) * 9, 6 + r() * 6, (r() - 0.5) * 9], spin: [r() * 9, r() * 9, r() * 9] }; });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0 }));
    crack.rotation.x = -Math.PI / 2; crack.position.set(IMPACT.x, ARENA_TOP + 0.02, IMPACT.z); crack.renderOrder = 2; scene.add(crack);
    const peel = peelMesh(); scene.add(peel);
    const zapLight = new THREE.PointLight(0x9ae8ff, 0, 14, 1.5); scene.add(zapLight);
    const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.35, 0.5, 1.2); scene.add(spot); scene.add(spot.target);

    // the "?" newcomer for the ending: a dark silhouette fighter
    const ghost = createRival({ style: 'ep1' });
    const ghostMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.4, metalness: 0.2, emissive: 0x2a1a5a, emissiveIntensity: 0.35 });
    ghost.root.traverse((o) => { if (o.isMesh) o.material = ghostMat; });
    const qc = textCanvas('?', { size: 300, color: '#ffe27a', stroke: '#6a3a00', strokeWidth: 16, shadow: false });
    const qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * qc.height / qc.width), new THREE.MeshBasicMaterial({ map: qTex, transparent: true }));
    q.material.color.setScalar(1.6); q.position.set(0, 0.8, 0.77); ghost.joints.head.add(q);
    ghost.root.position.set(-3.3, ARENA_TOP, 7.2); ghost.root.rotation.y = Math.PI; scene.add(ghost.root);

    // HUD (no subtitles: only the win banner and the ending call-to-action)
    const hud = createHud(1080, 1920);
    const winTxt = hud.add(textCanvas('โอมชนะ!', { size: 190, color: '#ffd84a', stroke: '#5a1a00', strokeWidth: 24 }), { x: 540, y: 1560, z: 5, opacity: 0 });
    const cta1 = hud.add(textCanvas('ตอนหน้าอยากให้โอมได้อะไร?', { size: 72, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 }), { x: 540, y: 1700, z: 5, opacity: 0 });
    const cta1b = hud.add(textCanvas('💬 คอมเมนต์มาเลย!', { size: 66, color: '#8fe8ff', stroke: '#06121a', strokeWidth: 12 }), { x: 540, y: 1590, z: 5, opacity: 0 });
    const cta2 = hud.add(textCanvas('อยากมาอยู่ในนี้?', { size: 96, color: '#ffe27a', stroke: '#2a0f00', strokeWidth: 14 }), { x: 540, y: 1700, z: 6, opacity: 0 });
    const btn = hud.add(textCanvas('＋ ติดตามไว้เลย!', { size: 78, color: '#ffffff', stroke: null, strokeWidth: 0, bg: '#e0242c', border: '#ffffff', borderWidth: 6, pad: 30, radius: 56 }), { x: 540, y: 330, z: 6, opacity: 0 });
    const btn2 = hud.add(textCanvas('เดี๋ยวผมทำให้!', { size: 64, color: '#ffffff', stroke: '#140a00', strokeWidth: 12 }), { x: 540, y: 205, z: 6, opacity: 0 });
    const vMain = { camera: stage.camera, rect: [0, 0, 1, 1] };
    setViews(stage, [vMain, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);

    return { arena, ohm, red, kit, fx, ph, debris, crack, peel, zapLight, spot, ghost, q, hud: { winTxt, cta1, cta1b, cta2, btn, btn2, subs: createSubs(hud, CUES.fight) }, col: new THREE.Color() };
  },

  update(t, { camera, actions: A }, S) {
    const { arena, ohm, red, kit, fx, ph, col } = S;
    arena.update(t);
    const prog = (a, b, e) => A.progress(t, a, b, e);

    // ================= Ohm =================
    const op = kf(t, OHM_KEYS);
    const flying = op[1] > 0.05;
    ohm.root.position.set(op[0], ARENA_TOP + op[1] + (flying ? Math.sin(t * 3.2 * 2.6) * 0.18 : 0), op[2]);
    kit.dragon.set(1, flying ? t * 2.6 : t);
    // banana: held, bitten (shrinks), then gone when tossed
    const bitten = prog(T.bite, T.bite + 0.6);
    kit.banana.set(t < T.toss ? 1 - bitten * 0.25 : 0);
    let poseO;
    if (t < 3.15) poseO = A.addPose(A.POSES.fightReady, A.idle(t));
    else if (t < T.beamOn - 0.3) poseO = A.blendPose(A.POSES.fightReady, P.fly, prog(3.15, 3.5));
    else if (t < 12.6) poseO = A.blendPose(P.fly, P.beamO, prog(T.beamOn - 0.3, T.beamOn));
    else if (t < T.land + 0.2) poseO = A.blendPose(P.beamO, A.POSES.relaxed, prog(12.6, T.land + 0.2));
    else if (t < T.toss - 0.3) poseO = A.blendPose(A.POSES.relaxed, P.eat, prog(T.bite - 0.4, T.bite));
    else if (t < 16.0) poseO = A.poseAt([[T.toss - 0.3, P.eat], [T.toss - 0.05, P.toss], [T.toss + 0.5, A.POSES.armsCrossed]], t);
    else if (t < 19.0) poseO = A.blendPose(A.POSES.armsCrossed, A.POSES.relaxed, prog(18.6, 19.0));
    else if (t < T.win - 0.3) poseO = A.blendPose(P.fly, P.beamO, prog(T.blast - 0.4, T.blast));
    else if (t < T.end) poseO = A.blendPose(A.POSES.relaxed, A.POSES.victory, prog(T.win - 0.1, T.win + 0.3, A.ease.back));
    else poseO = A.poseAt([[T.end, A.POSES.victory], [T.end + 0.4, P.point], [T.you - 0.2, P.point], [T.you + 0.3, A.POSES.relaxed]], t);
    if (t >= 3.15 && t < T.beamOn - 0.3 || (t >= 19.0 && t < T.blast - 0.4)) poseO = A.addPose(poseO, { shoulderL: [0, 0, Math.sin(t * 8) * 0.1], shoulderR: [0, 0, -Math.sin(t * 8) * 0.1] });
    ohm.setPose(A.addPose(poseO, A.idle(t, 0.7)));
    const exO = t < 3.0 ? 'determined' : t < 4.6 ? 'surprised' : t < T.land ? 'determined' : t < T.toss + 0.4 ? 'happy' : t < T.slip ? 'thinking' : t < T.fallEnd + 0.3 ? 'surprised' : t < T.win ? 'angry' : 'happy';
    ohm.setExpression(exO, A.isBlinking(t));
    // water aura: on all the time, stronger while blasting
    const beamingO = (t > T.beamOn && t < 12.6) || (t > T.blast && t < 23.2);
    kit.auraO.update(t, { water: beamingO ? 1 : 0.55 });

    // ================= Red =================
    let rp = kf(t, RED_KEYS, (x) => x), rotX = 0, poseR;
    const running = (t > 0.35 && t < 3.1) || (t > 16.0 && t < T.slip);
    if (t < 0.35) poseR = A.addPose(A.POSES.fightReady, A.idle(t));
    else if (t < 3.1) poseR = Object.assign(A.walk(t, { run: true, speed: 1.6 }), P.carry);
    else if (t < 5.0) poseR = A.poseAt([[3.1, P.carry], [3.3, A.POSES.hammerUp || { shoulderR: [-2.95, 0, -0.2], elbowR: [-0.1, 0, 0], torso: [-0.15, 0, 0] }], [T.slam, P.slam, A.ease.in], [4.4, P.slam], [5.0, A.POSES.fightReady]], t);
    else if (t < 8.6) poseR = A.addPose(A.walk(t, { speed: -1.0, amount: prog(5.4, 5.8) * (1 - prog(8.2, 8.6)) }), A.POSES.fightReady);
    else if (t < 16.0) poseR = A.blendPose(A.POSES.fightReady, P.beamR, prog(T.beamOn - 0.35, T.beamOn) * (1 - prog(12.6, 13.2)));
    else if (t < T.slip) poseR = Object.assign(A.walk(t, { run: true, speed: 1.7 }), P.carry);
    else if (t < T.fallEnd) poseR = A.blendPose(P.carry, P.slip, prog(T.slip, T.slip + 0.5));
    else poseR = A.blendPose(P.slip, P.lying, prog(T.fallEnd, T.fallEnd + 0.4));
    // the slip: feet fly up, he flips onto his back in slow motion, lands hard
    if (t >= T.slip) {
      const k = prog(T.slip, T.fallEnd, (x) => x * x * (3 - 2 * x));
      const air = Math.sin(Math.PI * Math.min(1, (t - T.slip) / (T.fallEnd - T.slip))) * 2.2;
      rotX = -Math.PI / 2 * k; rp = [0, air + k * 0.68 * RED_SCALE, PEEL.z + k * 0.8];
    }
    // short circuit: twitching
    if (t > T.zap && t < T.ko) { const j = Math.sin(t * 47) * 0.18, j2 = Math.sin(t * 61 + 1) * 0.2; poseR = A.addPose(poseR, { shoulderL: [j, 0, j2], shoulderR: [j2, 0, j], head: [j * 0.6, j2, 0], hipL: [j2 * 0.5, 0, 0] }); }
    red.root.position.set(rp[0], ARENA_TOP + rp[1], rp[2]);
    red.root.rotation.set(rotX, 0, 0);
    red.setPose(t >= T.slip ? poseR : A.addPose(poseR, A.idle(t + 1.3, 0.6)));
    const exR = t < 3.6 ? 'angry' : t < 6 ? 'surprised' : t < T.steam ? 'angry' : t < T.slip ? 'smirk' : t < T.zap ? 'surprised' : t < T.ko ? 'scared' : 'sad';
    red.setExpression(exR, t > T.ko ? true : A.isBlinking(t, 2));
    kit.robot.set(1, t);
    // robot lights flicker and die after the short circuit
    if (t > T.zap) {
      const alive = 1 - prog(T.zap + 0.3, T.ko);
      const flick = (Math.sin(t * 90) > 0.2 ? 1 : 0.1) * alive;
      kit.robot.materials.mGlow.emissiveIntensity = 2 * flick; kit.robot.materials.mVisor.emissiveIntensity = 1.6 * flick;
    }
    kit.hammer.set(1);
    const beamingR = t > T.beamOn && t < 12.6;
    kit.auraR.update(t, { fire: t < T.zap ? (beamingR ? 1 : 0.6) : 0.6 * (1 - prog(T.zap, T.zap + 0.4)) });

    // ================= pets =================
    const pg = kit.phoenix.group, wg = kit.wolf.group;
    kit.phoenix.set(1, t);
    const ohmShoulder = [ohm.root.position.x - 2.8, ohm.root.position.y + 6.4, ohm.root.position.z - 0.6];
    let pp;
    if (t < 6.0) pp = ohmShoulder;
    else if (t < 9.2) pp = kf(t, [[6.0, ohmShoulder], [6.5, [-3.5, 9, 8]], [T.clash, [-5, 2.6, 3.4]], [7.9, [-3.5, 7.5, 6]], [9.2, [-2.8, 10.6, 11]]]);
    else if (t < T.win) pp = [ohmShoulder[0] + Math.sin(t * 0.8) * 0.6, ohmShoulder[1], ohmShoulder[2]];
    else { const a = (t - T.win) * 1.6; pp = [Math.cos(a) * 3.2, ohm.root.position.y + 7.4 + Math.sin(a * 2) * 0.3, ohm.root.position.z + Math.sin(a) * 3.2]; }
    pg.position.set(...pp);
    if (t > 6.4 && t < T.clash) kit.phoenix.bird.rotation.x = 0.9;          // dive
    if (t > T.win) kit.phoenix.bird.rotation.y = -(t - T.win) * 1.6 + Math.PI;
    let wp = kf(t, [[0, [-1.7, 0, -5.4]], [0.4, [-1.7, 0, -5.4]], [3.1, [-3.6, 0, 1.0]], [6.4, [-3.6, 0, 1.0]], [7.05, [-5, 0, 2.9]], [7.6, [-5.6, 0, 1.4]], [8.4, [-6.4, 0, -0.6]]], lin);
    const jump = t > 6.95 && t < 7.7 ? Math.sin(Math.PI * (t - 6.95) / 0.75) * 2.2 : 0;
    wg.position.set(wp[0], ARENA_TOP + wp[1] + jump, wp[2]);
    wg.rotation.set(t > 7.3 && t < 8.3 ? -0.5 : 0, t < 6.4 ? 0 : t < 7.3 ? -0.5 : 0.4, 0);
    const wolfRun = (t > 0.4 && t < 3.1) || (t > 6.4 && t < 7.0) ? 1 : 0;
    kit.wolf.set(1, t, { run: wolfRun, howl: t > T.ko + 0.3 && t < T.ko + 1.6 ? 1 : 0 });

    // ================= effects =================
    // hammer slam: debris, dust, crack, shake
    const sa = t - T.slam;
    S.crack.material.opacity = sa > 0 ? Math.min(1, sa * 8) * (1 - prog(13, 14)) : 0;
    S.debris.forEach(({ m, v, spin }) => {
      const on = sa > 0 && sa < 1.6; m.visible = on;
      if (!on) return;
      const y = Math.max(0, v[1] * sa - 9.8 * sa * sa);
      m.position.set(IMPACT.x + v[0] * sa * 0.6, ARENA_TOP + 0.15 + y, IMPACT.z + v[2] * sa * 0.6); m.rotation.set(spin[0] * sa, spin[1] * sa, spin[2] * sa);
    });
    // dust (slam + Red's fall)
    const dustAt = t >= T.fallEnd ? [T.fallEnd, new THREE.Vector3(0, ARENA_TOP, PEEL.z - 2)] : [T.slam, IMPACT];
    for (let i = 0; i < fx.dust.count; i++) {
      const a = t - dustAt[0]; if (a < 0 || a > 2.4) { fx.dust.hide(i); continue; }
      const [p0, p1, p2] = ph.dust[i], ang = p0 * 6.28, d = (1 - Math.exp(-a * 2.2)) * (2.5 + p1 * 4);
      col.set(0x9a8a78); fx.dust.set(i, dustAt[1].x + Math.cos(ang) * d, ARENA_TOP + 0.3 + p2 * 1.8 * (1 - Math.exp(-a * 3)), dustAt[1].z + Math.sin(ang) * d, 0.7 + a * 0.9, 0.4 * (1 - a / 2.4), col);
    }
    fx.dust.commit();
    // beams
    const hO = F.handOf(ohm, 'L').getWorldPosition(new THREE.Vector3()), hR = F.handOf(red, 'L').getWorldPosition(new THREE.Vector3());
    const clashP = new THREE.Vector3().lerpVectors(hR, hO, 0.5 + Math.sin(t * 2.3) * 0.06 + prog(10, 12.4) * 0.12);
    const bk = prog(T.beamOn, T.beamOn + 0.25) * (1 - prog(12.4, 12.7));
    beamUpdate(fx.fireBeam, t, hR, clashP, bk, 'fire', ph.fire, col, 1);
    // water: first the duel beam, then the big finishing blast at Red
    const target = new THREE.Vector3(0, ARENA_TOP + 1.2, PEEL.z - 2.2);
    const blastK = prog(T.blast, T.blast + 0.25) * (1 - prog(23.0, 23.4));
    if (bk > 0.001) beamUpdate(fx.waterBeam, t, hO, clashP, bk, 'water', ph.water, col, 1);
    else beamUpdate(fx.waterBeam, t, hO, target, blastK, 'water', ph.water, col, 1.6);
    // splash where water hits (clash point or Red)
    const splashP = bk > 0.001 ? clashP : target, splashK = Math.max(bk, blastK);
    for (let i = 0; i < fx.splash.count; i++) {
      if (splashK < 0.01) { fx.splash.hide(i); continue; }
      const [p0, p1, p2] = ph.splash[i], a = ((t * 1.8 + p0) % 1), ang = p1 * 6.28, sp = 2 + p2 * 3;
      col.set(i % 4 ? 0x7ad8ff : 0xffffff);
      if (bk > 0.001 && i % 2) col.set(0xffa040);
      fx.splash.set(i, splashP.x + Math.cos(ang) * a * sp, splashP.y + a * sp * 0.8 - a * a * 4, splashP.z + Math.sin(ang) * a * sp, 0.3 * (1 - a), splashK * (1 - a), col);
    }
    fx.splash.commit();
    // steam cloud: grows from the clash and fills the arena, then thins out
    const steamK = prog(T.steam, 12.8) * (1 - prog(16.3, 17.6));
    for (let i = 0; i < fx.steam.count; i++) {
      if (steamK < 0.01) { fx.steam.hide(i); continue; }
      const [p0, p1, p2, p3] = ph.steam[i];
      const rad = 2 + p0 * 11 * prog(T.steam, 13.5, A.ease.out), ang = p1 * 6.28 + t * 0.1 * (p2 - 0.5);
      // keep a clear pocket around Ohm's face in the banana beat
      let x = Math.cos(ang) * rad, z = 3 + Math.sin(ang) * rad, y = ARENA_TOP + 0.5 + p2 * 6 + Math.sin(t * 0.5 + p3 * 6) * 0.4;
      const nearOhm = Math.hypot(x - ohm.root.position.x, z - ohm.root.position.z) < 4 && t > T.land;
      col.setRGB(0.86, 0.87, 0.92);
      fx.steam.set(i, x, y, z, 2.2 + p3 * 2, steamK * (nearOhm ? 0.05 : 0.22), col);
    }
    fx.steam.commit();
    // peel: tossed from Ohm's hand, lands, then shoots away under Red's foot
    const peel = S.peel, tossFrom = F.handOf(ohm, 'R').getWorldPosition(new THREE.Vector3());
    if (t < T.toss) peel.visible = false;
    else if (t < T.peelLand) {
      peel.visible = true; const k = (t - T.toss) / (T.peelLand - T.toss);
      peel.position.set(A.lerp(tossFrom.x, PEEL.x, k), A.lerp(tossFrom.y, PEEL.y, k) + Math.sin(Math.PI * k) * 3, A.lerp(tossFrom.z, PEEL.z, k));
      peel.rotation.set(k * 9, k * 4, 0);
    } else if (t < T.slip) { peel.visible = true; peel.position.copy(PEEL); peel.position.y += 0.1; peel.rotation.set(0, 0.6, 0); }
    else { const k = prog(T.slip, T.slip + 0.9, A.ease.out); peel.position.set(PEEL.x, PEEL.y + 0.1, PEEL.z + k * 3.5); peel.rotation.set(0, 0.6 + k * 8, 0); }
    // electric arcs over the robot: points along zig-zag lines, re-drawn every 1/15 s
    const zapK = t > T.zap && t < T.ko + 0.4 ? 1 - prog(T.ko - 0.3, T.ko + 0.4) : 0;
    const frame = Math.floor(t * 15), zr = rng(frame * 13 + 7);
    let i = 0;
    for (let arc = 0; arc < 10 && zapK > 0; arc++) {
      let x = (zr() - 0.5) * 2.4, y = ARENA_TOP + 0.6 + zr() * 1.3, z = PEEL.z + 0.6 - zr() * 7;
      for (let s = 0; s < 30 && i < fx.sparks.count; s++, i++) {
        x += (zr() - 0.5) * 0.5; y += (zr() - 0.45) * 0.4; z += (zr() - 0.5) * 0.5;
        col.set(s % 3 ? 0x8ae8ff : 0xffffff);
        fx.sparks.set(i, x, y, z, 0.22, zapK * (zr() < 0.85 ? 1 : 0), col);
      }
    }
    for (; i < fx.sparks.count; i++) fx.sparks.hide(i);
    fx.sparks.commit();
    S.zapLight.position.set(0, ARENA_TOP + 2.5, PEEL.z - 2.5); S.zapLight.intensity = zapK * (Math.sin(t * 80) > 0 ? 40 : 8);
    // smoke from the robot after the KO
    for (let j = 0; j < fx.smoke.count; j++) {
      const a0 = t - T.ko; if (a0 < 0) { fx.smoke.hide(j); continue; }
      const [p0, p1, p2] = ph.smoke[j], age = ((t * 0.5 + p0) % 1);
      col.setRGB(0.25, 0.25, 0.28);
      fx.smoke.set(j, (p1 - 0.5) * 1.6 + age * 0.8, ARENA_TOP + 1.2 + age * 4, PEEL.z - 1 - p2 * 4, 0.8 + age * 2.2, 0.45 * (1 - age) * Math.min(1, a0 * 2) * (1 - prog(T.end - 0.8, T.end)), col);
    }
    fx.smoke.commit();
    // flashes: phoenix/wolf clash, Ohm's victory
    kit.burstA.update(t, t > T.clash ? T.clash : null, new THREE.Vector3(-5, 0, 3.3), 0xffa030, 0.8);
    kit.burstB.update(t, t > T.win ? T.win : null, ohm.root.position, 0x9ad8ff, 1.1);

    // ================= ending: the "?" newcomer =================
    const gk = prog(T.you, T.you + 0.6, A.ease.out);
    S.ghost.root.visible = gk > 0.001;
    S.ghost.root.scale.setScalar(Math.max(1e-4, A.ease.back(Math.min(1, gk))));
    S.ghost.setPose(A.addPose(A.POSES.armsCrossed, A.idle(t + 2)));
    S.q.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    S.spot.position.set(-3.3, 16, 7.2); S.spot.target.position.set(-3.3, 0, 7.2); S.spot.intensity = gk * 110;

    // ================= camera (one cut per beat) =================
    const Op = ohm.root.position, Rp = red.root.position;
    let cam;
    if (t < 3.2) cam = { pos: [12.5, 2.0, Rp.z + 6.5 + (t / 3.2) * 2.0], look: [0, 4.0, Rp.z + 1.5], fov: 46 };
    else if (t < 6.0) cam = { pos: [12.5, 10.5 + prog(3.2, 6) * 1.0, 1.0], look: [0, 3.8, 7.2], fov: 54 - prog(3.2, 6) * 3 };
    else if (t < 9.0) cam = { pos: [6.5 - prog(6, 9) * 1.5, 4.2, 14.5], look: [-4.8, 3.4, 3.0], fov: 44 };
    else if (t < 13.0) cam = { pos: [7.5, 10.5, 25 - prog(9, 13) * 2.5], look: [0, 3.6, 0.5], fov: 42 };
    else if (t < 16.0) { const pan = prog(T.toss - 0.1, T.peelLand, A.ease.inOut); cam = { pos: [6.8, 4.8 - pan * 0.8, 4.8], look: [A.lerp(0, PEEL.x, pan), A.lerp(4.4, 1.0, pan), A.lerp(10, PEEL.z, pan)], fov: A.lerp(38, 48, pan) }; }
    else if (t < 19.0) cam = { pos: [12.5, 2.6, PEEL.z + 3.0], look: [0, 4.0, PEEL.z - 1.0], fov: 56 };
    else if (t < 21.5) cam = { pos: [6.5, 15, 22 - prog(19, 21.5) * 1.5], look: [0, 1.6, 0.5], fov: 44 };
    else if (t < T.win - 0.4) cam = { pos: [10 - prog(21.5, 24.5) * 1.5, 10 - prog(21.5, 24.5) * 1.2, 5.0], look: [0, 1.0, -1.4], fov: 44 };
    else if (t < T.end) { const a = prog(T.win - 0.4, T.end) * 0.5; cam = { pos: [Op.x + Math.sin(0.6 + a) * 11, 1.6, Op.z - Math.cos(0.6 + a) * 11], look: [Op.x, 4.6, Op.z], fov: 46 }; }
    else cam = { pos: [-1.4, 5.6, -7.0 + prog(T.end, DURATION) * 1.5], look: [-1.6, 4.0, 8], fov: 54 };
    const shakeAt = (t0, amp) => (t > t0 && t < t0 + 0.6 ? amp * (1 - (t - t0) / 0.6) : 0);
    const sh = shakeAt(T.slam, 0.35) + shakeAt(T.clash, 0.12) + shakeAt(T.fallEnd, 0.3) + shakeAt(T.zap, 0.15) + (running && t < 3.2 ? 0.05 : 0);
    camera.position.set(cam.pos[0] + Math.sin(t * 61) * sh, cam.pos[1] + Math.cos(t * 53) * sh, cam.pos[2]);
    camera.fov = cam.fov; camera.updateProjectionMatrix();
    camera.lookAt(...cam.look);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;

    // ================= HUD =================
    const H = S.hud;
    H.winTxt.set({ scale: popScale(t, T.win + 0.15, { tOut: T.end - 0.1 }), opacity: t < T.end ? 1 : 0, rot: -0.05 });
    H.cta1.set({ scale: popScale(t, T.end + 0.2, { tOut: T.you - 0.2 }), opacity: t < T.you ? 1 : 0 });
    H.cta1b.set({ scale: popScale(t, T.end + 0.5, { tOut: T.you - 0.2 }), opacity: t < T.you ? 1 : 0 });
    H.cta2.set({ scale: popScale(t, T.you), opacity: 1 });
    H.btn.set({ scale: popScale(t, T.follow) * (1 + Math.max(0, Math.sin((t - T.follow) * 6)) * 0.05), opacity: 1 });
    H.btn2.set({ scale: popScale(t, T.follow + 0.95), opacity: 1 });
    H.subs(t);
  },
};
