// Spin Battle EP2, shot 1 (8 s): the hook + the matchup. Same dusk arena and framing as EP1.
//  0.0-2.6  "สุ่มได้อะไร ต้องสู้ด้วยสิ่งนั้น!"  crane down over the empty ring, show title
//  2.7-5.6  "วันนี้... คนดูคนแรกของช่อง ก้าว!"  Kao walks into the spotlight on the word "ก้าว" and waves
//  5.7-8.0  "เจอกับ... เรด!"                    Red drops from the sky on the word "เรด", "@ก้าว VS เรด"
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../../lib/arena.js';
import { createHud, textCanvas, popScale, createSubs } from '../../lib/hud.js';
import * as F from '../../lib/forms.js';
import { setViews } from '../../lib/stage.js';
import { CUES, SHOT_LENGTH } from './vo_cues.js';
import { KAO_AT, RED_AT, arenaLights, buildCast, track, kf, stepAt } from './common.js';

const DURATION = SHOT_LENGTH.intro;
const cue = Object.fromEntries(CUES.intro.map((c) => [c.id, c]));
const KAO_IN = cue.h2.t + cue.h2.rv, RED_IN = cue.h3.t + cue.h3.rv;

function spotBeam(scene, color) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3.2, 22, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(m); const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; scene.add(disc);
  const light = new THREE.PointLight(color, 0, 14, 1.4); scene.add(light);
  return { set(pos, k) { m.position.set(pos.x, 11 + ARENA_TOP, pos.z); m.material.opacity = 0.1 * k; disc.position.set(pos.x, ARENA_TOP + 0.03, pos.z); disc.material.opacity = 0.22 * k; light.position.set(pos.x, 9, pos.z + (pos.z > 0 ? -1.5 : 1.5)); light.intensity = 5 * k; } };
}

export default {
  duration: DURATION, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene);
    arenaLights(lights, stage);
    const cast = buildCast(scene);
    const spotK = spotBeam(scene, 0x8fe8ff), spotR = spotBeam(scene, 0xffb0a0);
    const hud = createHud(1080, 1920);
    const logo = hud.add(textCanvas('สุ่มสู้!', { size: 190, color: '#ffd84a', stroke: '#5a0a0a', strokeWidth: 24 }), { x: 540, y: 1560, z: 5, opacity: 0 });
    const ep = hud.add(textCanvas('EP.2 ตอนพิเศษ', { size: 70, color: '#ffffff', stroke: '#140a00', strokeWidth: 12, bg: 'rgba(20,12,40,0.85)', border: '#ffc94a', pad: 20, radius: 28 }), { x: 540, y: 1400, z: 5, opacity: 0 });
    const badge = hud.add(textCanvas('คนดูคนแรกของช่อง', { size: 62, color: '#e8fbff', stroke: '#002a36', strokeWidth: 10, bg: 'rgba(8,40,56,0.9)', border: '#22d3ff', pad: 20, radius: 28 }), { x: 540, y: 430, z: 5, opacity: 0 });
    const title = hud.add(textCanvas('@ก้าว  VS  เรด', { size: 128, color: '#ffffff', stroke: '#140a00', strokeWidth: 18 }), { x: 540, y: 1580, z: 6, opacity: 0 });
    const tK = hud.add(textCanvas('@ก้าว', { size: 128, color: '#8fe8ff', stroke: '#002a36', strokeWidth: 18 }), { x: 540, y: 1580, z: 7, opacity: 0 });
    const tR = hud.add(textCanvas('เรด', { size: 128, color: '#ff6a6a', stroke: '#3a0000', strokeWidth: 18 }), { x: 540, y: 1580, z: 7, opacity: 0 });
    const burst = F.createBurst(scene, { seed: 12 });
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, ...cast, spotK, spotR, burst, hud: { logo, ep, badge, title, tK, tR, subs: createSubs(hud, CUES.intro) },
      tracks: {
        kao: track([[0, 'relaxed'], [KAO_IN + 0.1, 'relaxed'], [KAO_IN + 0.35, 'wave'], [KAO_IN + 0.75, { shoulderR: [-0.3, 0, -2.0], elbowR: [-0.5, 0, 0] }], [KAO_IN + 1.1, 'wave'], [KAO_IN + 1.45, { shoulderR: [-0.3, 0, -2.0], elbowR: [-0.5, 0, 0] }], [KAO_IN + 1.9, 'wave'], [RED_IN - 0.1, 'relaxed'], [RED_IN + 0.15, 'shocked'], [RED_IN + 0.7, 'fightReady']]),
        red: track([[0, 'crouch'], [RED_IN + 0.25, 'crouch'], [RED_IN + 0.6, 'armsCrossed']]),
      } };
  },
  update(t, { camera, actions: A, lib }, S) {
    const { arena, kao, red, hud: H } = S;
    arena.update(t);
    // Kao walks in (from behind, toward Red's side) and stops in the spotlight on his name
    const walkT0 = KAO_IN - 1.5;
    const kz = kf(t, [[walkT0, [KAO_AT.z + 5]], [KAO_IN, [KAO_AT.z]]], A.ease.out)[0];
    kao.root.position.set(KAO_AT.x, KAO_AT.y, kz);
    const walking = t > walkT0 && t < KAO_IN;
    kao.setPose(walking ? A.addPose(A.walk(t, { speed: 1.4 }), {}) : A.addPose(A.poseAt(S.tracks.kao, t), A.idle(t)));
    kao.setExpression(stepAt(t, [[0, 'determined'], [KAO_IN, 'happy'], [RED_IN, 'surprised'], [RED_IN + 0.7, 'determined']]), A.isBlinking(t, 1));
    if (kao.tag) kao.tag.scale.set(kao.tag.scale.x, kao.tag.scale.y, 1), kao.tag.visible = t > KAO_IN - 0.1;
    // Red drops from the sky and lands on his name
    const drop = A.clamp01((t - (RED_IN - 0.45)) / 0.45);
    red.root.visible = t > RED_IN - 0.45;
    red.root.position.set(RED_AT.x, RED_AT.y + (1 - drop * drop) * 16, RED_AT.z);
    red.setPose(A.addPose(A.poseAt(S.tracks.red, t), A.idle(t + 1.3)));
    red.setExpression(stepAt(t, [[0, 'smirk'], [RED_IN + 0.6, 'smirk']]), A.isBlinking(t, 2));
    S.burst.update(t, t >= RED_IN ? RED_IN : null, RED_AT, 0xff5a3a, 1.1);
    S.spotK.set(KAO_AT, A.progress(t, KAO_IN - 0.2, KAO_IN + 0.15));
    S.spotR.set(RED_AT, A.progress(t, RED_IN - 0.05, RED_IN + 0.2));
    // camera: crane down over the ring -> Kao's face (from Red's side) -> wide over Kao's shoulder for Red's landing
    const shake = t > RED_IN && t < RED_IN + 0.5 ? 0.3 * (1 - (t - RED_IN) / 0.5) : 0;
    lib.cameraAt(camera, [
      [0, { pos: [6, 24, -24], look: [0, 2, 0], fov: 42 }],
      [2.6, { pos: [2.5, 11, -14], look: [0, 3.2, 6], fov: 40 }],
      [KAO_IN - 0.2, { pos: [-1.5, 5.0, KAO_AT.z - 15], look: [0, 3.6, KAO_AT.z], fov: 40 }],
      [RED_IN - 0.7, { pos: [-1.8, 4.8, KAO_AT.z - 13.5], look: [0, 3.7, KAO_AT.z], fov: 38 }],
      [RED_IN - 0.25, { pos: [8.5, 11, KAO_AT.z + 23], look: [0, 3.2, -1], fov: 33 }],
      [DURATION, { pos: [9.2, 11.5, KAO_AT.z + 24.5], look: [0, 3.0, -1], fov: 32 }],
    ], t);
    camera.position.x += Math.sin(t * 61) * shake; camera.position.y += Math.cos(t * 53) * shake;
    // HUD
    H.logo.set({ scale: popScale(t, 0.35, { tOut: 2.45 }), opacity: 1, rot: -0.04 });
    H.ep.set({ scale: popScale(t, 0.7, { tOut: 2.45 }), opacity: 1 });
    H.badge.set({ scale: popScale(t, KAO_IN + 0.1, { tOut: RED_IN - 0.7 }), opacity: 1 });
    H.tK.set({ scale: 0, opacity: 0 }); H.tR.set({ scale: 0, opacity: 0 });
    H.title.set({ scale: popScale(t, RED_IN + 0.12, { dur: 0.35 }) * Math.min(1, 1000 / H.title.canvas.width), opacity: 1 });
    H.subs(t);
  },
};
