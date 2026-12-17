// Scene 1 (hook, 0:00-0:08): Ohm, sword in hand, faces an enormous ancient black dragon on a ruined mountain top.
// VO: s01a "ชายคนนี้ได้รับคลาส... ที่อ่อนแอที่สุดในโลก!"  s01b "แต่เขากลับเป็นคนเดียว... ที่สามารถฆ่ามังกรได้!"
// A 0.0-3.5  low angle behind Ohm, push in: the dragon spreads its wings and roars
// B 3.5-5.6  close on Ohm's face: on "ฆ่ามังกรได้" his eyes glow blue, the sword lights up, he takes his stance
// C 5.6-8.1  wide side angle (scale): the dragon roars again, embers + lightning, slow crane up
import * as T from '../../lib/toonworld.js';
import { dragon } from '../../lib/monsters.js';
import { swordKit, analyzeEyes, createParticles } from '../../lib/forms.js';
import { CUES } from './vo_cues.js';
import { hudFor } from './common.js';
import { DRAGON_NAME } from './peak.js';

const DRAGON_Z = 92;
const REVEAL = CUES.shot01[1].t + 0.78;      // "...ที่สามารถฆ่ามังกรได้" lands after the pause in s01b

export default {
  duration: 8.1,
  mood: 'danger',
  bloom: 0.75,
  setup({ scene, stage, createOhm, lights, camera, THREE }) {
    T.toonLighting(stage, lights, 'storm');
    const W = T.ruinedPeak(scene, { seed: 3, keepClear: [[-10.5, -21, 7], [-6, -12, 6]] });     // + the wide shot's camera spot
    const D = dragon(scene, { scale: 2.0 });
    D.root.position.set(6, 0, DRAGON_Z); D.root.rotation.y = Math.PI + 0.42;      // 3/4 view: the neck curve and a wing read
    const ohm = createOhm(); scene.add(ohm.root);
    const sword = swordKit(ohm, 'R');
    const eyes = analyzeEyes(ohm);
    // red rim light from the dragon's side so Ohm's silhouette reads against the dark
    const redRim = new THREE.PointLight(0xff3a2a, 14, 50, 1.4); redRim.position.set(10, 8, 22); scene.add(redRim);
    const bolt = T.lightning(scene, { from: [-60, 170, 160], to: [-40, 20, 120], seed: 5, width: 1.4 });
    const bolt2 = T.lightning(scene, { from: [90, 180, 140], to: [70, 10, 110], seed: 9, width: 1.2 });
    const smoke = createParticles(scene, 220, { soft: true });
    const dof = T.cinematicDOF(stage, { focus: 30, aperture: 0.0004, maxblur: 0.008 });
    const { ui, subs } = hudFor(stage, camera, CUES.shot01);
    const barO = ui.hpBar({ name: 'โอม', level: 35 });
    const barD = ui.hpBar({ name: DRAGON_NAME, level: 99, color: 'enemy', boss: true, width: 560 });
    return { W, D, ohm, sword, eyes, bolt, bolt2, smoke, dof, subs, barO, barD, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    const { W, D, ohm, sword, eyes, bolt, bolt2, smoke, dof, THREE } = s;
    T.tick(t); W.tick(t);

    // ---- dragon: wings unfold, roar #1 at ~1.3s, roar #2 with fire glow in the throat at ~6.1s
    const spread = A.progress(t, 0.2, 2.0, A.ease.out);
    const roar = Math.max(A.progress(t, 1.0, 1.5) * (1 - A.progress(t, 2.9, 3.6)), A.progress(t, 5.9, 6.4) * (1 - A.progress(t, 7.6, 8.1)));
    D.update(t, { spread, flap: 0.25 + 0.5 * A.progress(t, 0.2, 1.8) * (1 - A.progress(t, 2.6, 3.4)), roar, core: 0.3, breath: A.progress(t, 6.0, 6.5) * (1 - A.progress(t, 7.6, 8.1)) * 0.8, look: -0.32 + Math.sin(t * 0.4) * 0.05 });

    // dark smoke curling out of the nostrils / mouth and drifting up
    const mouth = D.mouthWorld(new THREE.Vector3()), grey = new THREE.Color(0x3a2c36);
    for (let i = 0; i < smoke.count; i++) {
      const life = 2.6, ph = (i * 0.6180339) % 1, age = ((t / life + ph) % 1) * life;
      const k = age / life, sd = i * 12.9898;
      const x = mouth.x + Math.sin(sd) * (1 + k * 9), y = mouth.y + k * 14 + Math.cos(sd * 1.3) * 1.5, z = mouth.z - 3 - k * 8 + Math.cos(sd) * 3;
      const a = Math.sin(Math.PI * k) * (0.35 + roar * 0.4);
      smoke.set(i, x, y, z, 2 + k * 6, a * 0.22, grey);
    }
    smoke.commit();

    // ---- Ohm: steady, sword low; at the reveal his eyes glow and he takes a fighting stance
    const stance = A.progress(t, REVEAL - 0.15, REVEAL + 0.45, A.ease.out);
    const brace = A.progress(t, 1.1, 1.4) * (1 - A.progress(t, 2.6, 3.2));       // leans into the roar wind
    let pose = A.blendPose(A.POSES.alert, A.POSES.fightReady, stance);
    pose = A.addPose(pose, { torso: [0.08 * brace, 0, 0], head: [0.1 * brace, 0, 0] });
    ohm.setPose(A.addPose(pose, A.idle(t, 0.8)));
    ohm.setExpression(t < REVEAL - 0.2 ? 'serious' : 'determined', A.isBlinking(t, 3) && Math.abs(t - REVEAL) > 0.5);
    ohm.root.rotation.y = 0.12 * stance;
    const glow = A.progress(t, REVEAL - 0.1, REVEAL + 0.3, A.ease.out);
    sword.set(1, t, glow);
    eyes.set(glow, t);

    // ---- lightning flashes
    bolt.update(t, { on: (t > 5.75 && t < 5.95) || (t > 6.05 && t < 6.2) ? 1 : 0 });
    bolt2.update(t, { on: t > 2.05 && t < 2.25 ? 1 : 0 });

    // ---- camera (hard cuts between A, B, C)
    const ohmHead = [0, 4.9, 0];
    if (t < 3.5) {
      lib.cameraAt(camera, [
        [0, { pos: [4.4, 2.6, -20], look: [-1, 16, 60], fov: 50 }],
        [3.5, { pos: [3.4, 2.8, -14.5], look: [-0.5, 18, 60], fov: 47 }],
      ], t, A.ease.linear);
    } else if (t < 5.6) {
      lib.cameraAt(camera, [
        [3.5, { pos: [-3.0, 4.0, 12.5], look: [-0.9, 4.9, 0], fov: 36 }],
        [5.6, { pos: [-2.2, 4.6, 10.0], look: [-0.9, 5.3, 0], fov: 36 }],
      ], t, A.ease.linear);
    } else {
      lib.cameraAt(camera, [
        [5.6, { pos: [-30, 3.0, -60], look: [0, 17, 42], fov: 40 }],
        [8.1, { pos: [-33, 9.0, -66], look: [0, 20, 42], fov: 40 }],
      ], t, A.ease.linear);
    }
    // roar shake
    const shake = (roar > 0.6 ? (roar - 0.6) * 2.5 : 0) * (t < 3.5 ? 0.6 : t < 5.6 ? 0.25 : 1);
    camera.position.x += Math.sin(t * 61) * 0.12 * shake; camera.position.y += Math.cos(t * 47) * 0.1 * shake;
    // depth of field: focus on the dragon in A/C, on Ohm's face in B
    dof.focus = t >= 3.5 && t < 5.6 ? camera.position.distanceTo(new THREE.Vector3(...ohmHead)) : camera.position.distanceTo(D.root.position) * 0.8;
    dof.aperture = t >= 3.5 && t < 5.6 ? 0.006 : 0.0003;

    // ---- HUD: HP bars over both heads (the dragon's on its roar, Ohm's at the reveal) + subtitles
    const dHead = D.headWorld(new THREE.Vector3()); dHead.y += 9;
    const oHead = ohm.root.getWorldPosition(new THREE.Vector3()); oHead.y += 7.4;
    const inB = t >= 3.5 && t < 5.6;
    s.barD.update(t, { world: dHead, hp: 1, opacity: inB ? 0 : A.progress(t, 1.2, 1.6), scale: 0.9 });
    s.barO.update(t, { world: oHead, hp: 1, opacity: inB ? A.progress(t, REVEAL, REVEAL + 0.3) : t > 5.6 ? 1 : 0, scale: inB ? 0.9 : 0.7 });
    s.subs(t);
  },
};
