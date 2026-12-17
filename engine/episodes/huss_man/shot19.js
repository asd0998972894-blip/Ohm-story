// Shot 19 (68.05-69.85) "ฮัสสสสสสสส!" : the full-power shout, giant rings straight at the camera, white flash
import { createDungeon } from '../../lib/dungeon.js';
import { createSoundWaves } from '../../lib/fx_sound.js';
import { caveLights, camera, kf, XP, faceLight, makeHud, comicText, popScale, flashBar } from './common.js';
const START = 68.05, L = (g) => g - START, SHOUT = L(68.12);
export default {
  duration: 1.8, mood: 'danger', bloom: 0.7,
  setup({ scene, stage, lights, createOhm }) {
    const d = createDungeon(scene, { kind: 'chamber', torchLights: 2 });
    caveLights(scene, stage, lights, 'chamber', [0, 0, 12]);
    const ohm = createOhm(); ohm.root.position.set(0.4, 0, 14); ohm.root.rotation.y = Math.PI; scene.add(ohm.root);
    const fl = faceLight(scene, { color: 0xdff0ff, intensity: 16 }); fl.position.set(1.5, 6.5, 8);
    const waves = createSoundWaves(scene, { pool: 48 });
    const hud = makeHud(stage);
    const txt = hud.add(comicText('HUSSSSS!', { size: 190, color: '#ffffff', stroke: '#0a2a5a', burst: '#5ad8ff', points: 18 }), { x: 540, y: 1580, opacity: 0, z: 3 });
    const flash = flashBar(hud, 0xffffff);
    return { d, ohm, fl, waves, txt, flash };
  },
  update(t, { camera: cam, actions: A }, s) {
    s.d.update(t, { lavaK: 1, dustFall: 2.0 });
    s.ohm.setPose(A.addPose(A.poseAt([[0, XP.inhale], [SHOUT + 0.1, XP.shoutForward, (x) => 1 - Math.pow(1 - x, 4)]], t), { head: [Math.sin(t * 40) * 0.02, 0, 0] }));
    s.ohm.root.scale.set(1, 1, 1);
    s.ohm.setExpression(t > SHOUT ? 'shout' : 'determined', false);
    const em = []; for (let k = 0; k < 10; k++) em.push({ t0: SHOUT + k * 0.13, pos: [0.4, 5.35, 13.0], dir: [0, 0.02, -1], power: 2.0 + (k % 2) * 0.6 });
    s.waves.update(t, em);
    s.fl.intensity = 16 + 30 * Math.max(0, Math.sin(t * 25)) * (t > SHOUT ? 1 : 0);
    const p = popScale(t, SHOUT + 0.05, { dur: 0.22 }); s.txt.set({ scale: p * (1 + Math.sin(t * 45) * 0.03), opacity: Math.min(1, p * 2), rot: Math.sin(t * 37) * 0.03 });
    s.flash.set({ opacity: kf(t, [[1.25, 0], [1.75, 1]]) });
    camera(cam, t, { pos: kf(t, [[0, [0.9, 5.4, 5.5]], [SHOUT + 0.1, [0.8, 5.4, 6.0]], [1.8, [0.5, 5.5, 8.6]]], (x) => 1 - Math.pow(1 - x, 3)), look: [0.4, 5.3, 14], fov: kf(t, [[0, 38], [1.8, 30]]),
      shakes: [{ t0: SHOUT, amp: 0.22, dur: 1.7, freq: 45 }] });
  },
};
