// Shot 20 (69.85-75.85) "ทันใดนั้น ระบบก็ประกาศว่า... / สกิลลับ... ถูกปลดล็อก! / ฮัส อัลติเมท!" : time freezes, system windows, HUSS ULTIMATE title
import * as THREE from 'three';
import { createDungeon } from '../../lib/dungeon.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, camera, kf, XP, faceLight, makeHud, systemWindow, comicText, popScale, flashBar, motes } from './common.js';
const START = 69.85, L = (g) => g - START, ANN = L(70.2), UNLOCK = L(73.14), ULT = L(74.36);
export default {
  duration: 6.0, mood: 'studio', bloom: 0.75,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 1 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 12]);
    lights.key.intensity = 0.5; lights.hemi.intensity = 0.25; lights.rim.color.set(0xffc040); lights.rim.intensity = 1.6; lights.fill.intensity = 0.3;
    stage.grade.uniforms.tint.value.set(0.92, 0.95, 1.08);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const gold = faceLight(scene, { color: 0xffd070, intensity: 0, distance: 14 }); gold.position.set(0.4, 3, 10.5);
    const front = faceLight(scene, { color: 0xdfe8ff, intensity: 8, distance: 18 }); front.position.set(2, 7, 6);
    const frozen = createSoundWaves(scene, { pool: 6 });   // the big shout rings, frozen in mid-air
    const conv = motes(scene, 260, { color: 0xffd060, seed: 8 }), aura = motes(scene, 160, { color: 0xffe9a0, seed: 3 });
    const hud = makeHud(stage);
    const win1 = hud.add(systemWindow({ title: 'SYSTEM', lines: [{ text: '!', size: 160, color: '#ff6a4a' }], accent: '#ff6a4a', width: 520 }), { x: 540, y: 1560, opacity: 0, z: 3 });
    const win2 = hud.add(systemWindow({ lines: ['สกิลลับ', { text: 'ถูกปลดล็อก!', color: '#ffd84a' }], big: 100 }), { x: 540, y: 1520, opacity: 0, z: 3 });
    const title = hud.add(comicText('HUSS ULTIMATE!', { size: 120, color: '#ffe27a', stroke: '#5a1a00', burst: '#ff7a1a', points: 20, seed: 11 }), { x: 540, y: 1540, opacity: 0, z: 4 });
    const flash = flashBar(hud, 0xffffff), gflash = flashBar(hud, 0xffd060);
    return { d, ohm, gold, frozen, conv, aura, win1, win2, title, flash, gflash };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(0.3, { torchK: 0.25, lavaK: 0.35, dustFall: 0 });      // world is frozen
    const float = Math.sin(t * 1.6) * 0.04;
    s.ohm.setPose(A.addPose(XP.shoutForward, { torso: [float * 0.5, 0, 0], head: [float, 0, 0] }));
    s.ohm.setExpression('shout', false);
    s.frozen.update(0.35, [{ t0: 0, pos: [0.4, 5.35, 13.0], dir: [0, 0.02, -1], power: 2.3 }]);
    const charge = kf(t, [[0.5, 0], [UNLOCK, 0.6], [ULT, 1], [6.0, 1]]);
    s.conv.update(t, { k: charge, mode: 'converge', center: [0.4, 4.2, 14], radius: 7, height: 8, size: 0.2 });
    s.aura.update(t, { k: kf(t, [[UNLOCK - 0.5, 0], [ULT, 1]]), mode: 'aura', center: [0.4, 3.4, 14], radius: 2.2, height: 7, size: 0.2 });
    s.gold.intensity = 14 * charge;
    const p1 = popScale(t, ANN, { dur: 0.3, tOut: UNLOCK - 0.15, outDur: 0.15 }); s.win1.set({ scale: p1 * (1 + 0.04 * Math.sin(t * 14)), opacity: Math.min(1, p1 * 2) });
    const p2 = popScale(t, UNLOCK, { dur: 0.3, tOut: ULT - 0.1, outDur: 0.12 }); s.win2.set({ scale: p2, opacity: Math.min(1, p2 * 2) });
    const p3 = popScale(t, ULT, { dur: 0.3 }); s.title.set({ scale: p3 * 0.82 * (1 + 0.015 * Math.sin(t * 20)), opacity: Math.min(1, p3 * 2) });
    s.flash.set({ opacity: kf(t, [[0, 1], [0.45, 0]]) });
    s.gflash.set({ opacity: kf(t, [[ULT - 0.02, 0], [ULT + 0.05, 0.7], [ULT + 0.5, 0]]) });
    const a = kf(t, [[0, -0.55], [6.0, 0.6]], (x) => x);
    camera(cam, t, { pos: [0.4 + Math.sin(a) * 8.5, kf(t, [[0, 5.0], [6, 6.2]]), 14 - Math.cos(a) * 8.5], look: [0.4, 5.0, 14], fov: 36, shakes: [{ t0: ULT, amp: 0.15, dur: 0.5 }] });
  },
};
