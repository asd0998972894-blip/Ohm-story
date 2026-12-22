// Test: lib/battle_fx.js in the real arena. t = 0 fire breath, 1 fireball, 2 shout, 3 spikes + debris, 4 slash + HP, 5 swoosh, 6 shards
import * as THREE from 'three';
import * as F2 from '../lib/forms_v2.js';
import * as X from '../lib/battle_fx.js';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createRival } from '../lib/rival.js';
import { createViewer, VIEWER_ACCENTS } from '../lib/viewer.js';
import { createHud } from '../lib/hud.js';
import { setViews } from '../lib/stage.js';
const V = F2.V;
export default {
  duration: 7, mood: 'sunset', bloom: 0.5,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene); lights.key.color.set(0xffb27a); lights.key.intensity = 2.6; lights.key.position.set(-9, 15, -12); lights.rim.color.set(0xd0a0ff); lights.rim.intensity = 2.1; lights.rim.position.set(10, 11, 14); lights.hemi.color.set(0x9aa0ff); lights.hemi.groundColor.set(0x3a2a24); lights.hemi.intensity = 1.05; lights.fill.color.set(0x6a5a8a); lights.fill.intensity = 0.6; stage.renderer.toneMappingExposure = 1.1;
    Object.assign(lights.key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    const man = createViewer({ name: '@แมน', accent: VIEWER_ACCENTS.green }); man.root.position.set(0, ARENA_TOP, 5); man.root.rotation.y = Math.PI; scene.add(man.root);
    const red = createRival(); red.root.position.set(0, ARENA_TOP, -4); scene.add(red.root);
    const k = { slime: F2.slimeKit(scene, man), wake: F2.awakenKit(man), demon: F2.demonKit(scene, red), bat: F2.batKit(scene, red), mouth: X.createMouth(red), flame: X.createFlame(scene), ball: X.createFireball(scene), shout: X.createShout(scene), swoosh: X.createSwoosh(scene), shards: X.createShards(scene), deb: X.createDebris(scene, 40), puff: X.createPuffs(scene, 160),
      spikes: X.createSpikes(scene, Array.from({ length: 6 }, (_, i) => ({ t: 2.9 + i * 0.03, x: (i % 2 ? 0.7 : -0.7) * (1 - i / 7), z: 2.5 - i * 1.25, h: 1.5 + i * 0.8, r: 0.7 + i * 0.12, lean: [0, -0.25], out: 3.6 }))) };
    k.deb.add({ t: 2.7, at: V(0, ARENA_TOP, -4), n: 30 }); k.puff.add({ t: 2.7, at: V(0, ARENA_TOP + 0.4, -4), n: 60, flat: true, spread: 7, size: [1, 2.6], color: 0xb09a80 });
    const pool = X.createLightPool(scene, 2); X.muteKitLights(scene);
    const hud = createHud(1080, 1920), hp = X.createHpPanel(hud, { left: { name: 'แมน', icon: '🟢', max: 196, a: '#8affa8', b: '#12b850' }, right: { name: 'เรด', icon: '😈', max: 221, a: '#ff9a8a', b: '#d81e28' } }), claw = X.createClawSlash(hud), lines = X.createSpeedLines(hud);
    setViews(stage, [{ camera: stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    return { arena, man, red, k, pool, hp, claw, lines };
  },
  update(t, { camera, actions: A }, { arena, man, red, k, pool, hp, claw, lines }) {
    arena.update(t); const s = Math.floor(t + 1e-6), big = s >= 2 && s < 5 ? 1.55 : 1; pool.off();
    man.root.scale.setScalar(big); man.setPose(A.addPose(A.POSES.fightReady, A.idle(t))); man.setExpression(s === 2 ? 'scared' : 'determined'); red.setPose(A.addPose(s === 2 || s === 0 ? { torso: [0.2, 0, 0], head: [-0.2, 0, 0], shoulderL: [0.6, 0, 0.6], shoulderR: [0.6, 0, -0.6] } : A.POSES.fightReady, A.idle(t))); red.setExpression('angry');
    k.slime.set(s === 6 ? 0 : 1, t, { bulk: big > 1 ? 2 : 1, groundY: ARENA_TOP }); k.wake.set(big > 1 ? 1 : 0, t); k.demon.set(1, t); k.bat.update({ k: 1, u: 0.6, swingK: s === 5 ? 1 : 0, hang: s === 2 ? 1 : 0 }); man.tag.position.y = big > 1 ? 9.0 : 8.0;
    k.mouth.set(s === 0 || s === 2 ? 1 : 0, s === 0 ? 1 : 0); const m = k.mouth.at(), chest = V(0, 3.8, 5);
    k.flame.update(t, m, chest, s === 0 ? 1 : 0, { width: 1.5 }); if (s === 0) pool.set(0, V(0, 5, 2), 0xff7a2a, 60);
    k.ball.set(t, V(0, 10.5, -4), 2.6, s === 1 ? 1 : 0); if (s === 1) pool.set(0, V(0, 8, -2), 0xff7a2a, 90);
    k.shout.set(t, m, V(0, 0.05, 1).normalize(), s === 2 ? 1 : 0); k.spikes.update(t); k.deb.update(t); k.puff.update(t); k.swoosh.set(0.6, V(0, 4.1, -4), 0, 4.6, s === 5 ? 1 : 0); k.shards.set(s === 6 ? 0.22 : -1, man.root.position);
    hp.update(t, { l: { hp: 62, lag: 87, shown: 62 }, r: { hp: 147, lag: 147, shown: 147 }, round: 7, show: s === 4 || s === 3 ? 1 : 0 }); claw.set(s === 4 ? 0.2 : -1); lines.set(t, s === 5 ? 1 : 0);
    const c = s === 6 ? { p: [-2, 4, -7], l: [0, 3.6, 5], f: 44 } : { p: [-13, 7.5, 6], l: [0, 4, 0], f: 56 }; camera.position.set(...c.p); camera.fov = c.f; camera.updateProjectionMatrix(); camera.lookAt(...c.l);
  },
};
