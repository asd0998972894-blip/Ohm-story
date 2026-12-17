// Scene 8 (montage): the golem falls; Ohm hunts monster after monster and the XP keeps flowing in.
// VO: s08a "หลังจากเอาชนะมันได้"  s08b "โอมเริ่มออกล่ามอนสเตอร์"  s08c "ใช้การวิเคราะห์และกลยุทธ์... เก็บประสบการณ์อย่างต่อเนื่อง"
// a  Ohm leaps and drives the sword into the golem's core: CRITICAL, its HP drains, it crumbles
// b  three slimes: one sweeping slash, they pop into sparkles (+XP)
// c  a bat dives at him: he sidesteps (he saw it coming) and cuts it down
// d  Ohm walks through the hall, blue XP streaming into him, +EXP pops
import * as T from '../../lib/toonworld.js';
import { golem, slime, bat } from '../../lib/monsters.js';
import { swordKit, analyzeEyes, createBurst } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { hudFor, above, trail, xpStream, SWORD } from './common.js';

const C = CUES.shot08, D = DUR.shot08;
const GZ = -28, CB = 2.15, CC = 4.2, CD = 6.35;
const HIT = 0.85;
const SL = [[-6, 28, 0x5aff8a], [0.5, 31, 0x5ab8ff], [6.5, 27.5, 0xff7ad8]];

export default {
  duration: D, mood: 'mystery', bloom: 0.75,
  setup({ scene, stage, lights, camera, createOhm, THREE }) {
    T.toonLighting(stage, lights, 'dungeon');
    const H = T.dungeonHall(scene);
    const G = golem(scene, { scale: 1.5 }); G.root.position.set(0, 0, GZ);
    const slimes = SL.map(([x, z, c]) => { const m = slime(scene, { color: c, scale: 1.3 }); m.root.position.set(x, 0, z); m.root.rotation.y = Math.PI; return m; });
    const bt = bat(scene, { scale: 1.6 });
    const ohm = createOhm(); scene.add(ohm.root);
    const sword = swordKit(ohm, 'R'); const eyes = analyzeEyes(ohm);
    const burst = createBurst(scene, { count: 140 });
    const xp = xpStream(scene, { count: 180 });
    const { ui, subs } = hudFor(stage, camera, C);
    const barO = ui.hpBar({ name: 'โอม', level: 1 });
    const barG = ui.hpBar({ name: 'โกเลมหิน', level: 48, color: 'enemy' });
    const crit = ui.damage('-12,480', { crit: true });
    const pops = ['+40 EXP', '+40 EXP', '+40 EXP', '+85 EXP', '+1,200 EXP', '+900 EXP'].map((x) => ui.damage(x, { color: '#7affb0', size: 60 }));
    return { H, G, slimes, bt, ohm, sword, eyes, burst, xp, barO, barG, crit, pops, subs, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.H.tick(t);
    const { ohm } = s;
    s.sword.set(1, t, 0.5); s.eyes.set(0.8, t);
    const hpG = (tt) => 1 - A.progress(tt, HIT + 0.05, HIT + 0.7, A.ease.out);
    s.G.update(t, { hurt: A.progress(t, HIT, HIT + 0.15) * (1 - A.progress(t, HIT + 0.4, HIT + 0.8)), collapse: A.progress(t, HIT + 0.3, HIT + 1.3), core: t < HIT ? 0.8 : Math.max(0, 1.6 - (t - HIT) * 2) });
    s.slimes.forEach((m, i) => m.update(t + i * 0.3, { hop: 1, pop: A.progress(t, 2.78 + i * 0.1, 3.3 + i * 0.1, A.ease.linear) }));
    s.burst.update(t, t >= HIT ? HIT : null, s.G.coreWorld(new V()), 0x47d6ff, 1.6);

    if (t < CB) {
      // leap from the floor to the core, strike, drop back down
      const core = s.G.coreWorld(new V());
      const up = A.progress(t, 0.2, HIT, A.ease.out), down = A.progress(t, HIT + 0.25, HIT + 0.85, A.ease.in);
      const start = new V(0, 0, -10), top = new V(core.x, core.y - 4.2, core.z + 2.6), land = new V(0, 0, -13);
      const p = start.clone().lerp(top, up); if (down > 0) p.copy(top).lerp(land, down);
      p.y += Math.sin(Math.PI * up) * 2 * (1 - down);
      ohm.root.position.copy(p); ohm.root.rotation.y = Math.PI;
      const pose = t < 0.2 ? A.POSES.crouch : t < HIT ? A.blendPose(SWORD.leap, SWORD.stab, A.progress(t, HIT - 0.25, HIT)) : down < 1 ? A.blendPose(SWORD.stab, SWORD.land, down) : A.POSES.fightReady;
      ohm.setPose(pose); ohm.setExpression('determined', false);
      lib.cameraAt(camera, [[0, { pos: [24, 9, -2], look: [0, 10, -22], fov: 52 }], [CB, { pos: [22, 11, -6], look: [0, 9, -22], fov: 50 }]], t, A.ease.linear);
      const sh = Math.max(0, 1 - Math.abs(t - HIT - 0.05) / 0.25);
      camera.position.x += Math.sin(t * 77) * sh * 0.6; camera.position.y += Math.cos(t * 51) * sh * 0.5;
    } else if (t < CC) {
      ohm.root.position.set(0, 0, 20); ohm.root.rotation.y = 0;
      const k1 = A.progress(t, 2.35, 2.62), k2 = A.progress(t, 2.62, 2.85, A.ease.out);
      let pose = A.blendPose(A.POSES.fightReady, SWORD.windup, k1); pose = A.blendPose(pose, SWORD.slash, k2);
      ohm.setPose(A.addPose(pose, A.idle(t, 0.4)));
      ohm.setExpression('determined', A.isBlinking(t, 3));
      lib.cameraAt(camera, [[CB, { pos: [5, 6, 44], look: [0, 4, 21], fov: 46 }], [CC, { pos: [3.5, 6.5, 41], look: [0, 4.2, 21], fov: 44 }]], t, A.ease.linear);
    } else if (t < CD) {
      // bat dive + sidestep + slash
      const dodge = A.progress(t, 4.8, 5.0, A.ease.out);
      ohm.root.position.set(-24, 0, dodge * 3.2); ohm.root.rotation.y = -Math.PI / 2;
      const k1 = A.progress(t, 4.95, 5.08), k2 = A.progress(t, 5.08, 5.25, A.ease.out);
      let pose = A.blendPose(A.POSES.fightReady, SWORD.dash, Math.sin(Math.PI * dodge));
      pose = A.blendPose(pose, SWORD.windup, k1 * (1 - k2)); pose = A.blendPose(pose, SWORD.slash, k2);
      ohm.setPose(A.addPose(pose, A.idle(t, 0.4))); ohm.setExpression('determined', false);
      const dive = A.progress(t, CC, 5.05, A.ease.in);
      s.bt.root.position.set(-46 + 20 * dive, 11 - 5 * dive, -3 + 3 * dive); s.bt.root.rotation.y = Math.PI / 2; s.bt.root.rotation.x = 0.4 * dive;
      lib.cameraAt(camera, [[CC, { pos: [-46, 7, 7], look: [-24, 5, 1.5], fov: 46 }], [CD, { pos: [-44, 7, 6], look: [-24, 5, 1.5], fov: 44 }]], t, A.ease.linear);
    } else {
      const z = 6 - (t - CD) * 4.6;
      ohm.root.position.set(0, 0, z); ohm.root.rotation.y = Math.PI;
      ohm.setPose(A.walk(t, { speed: 1.0 })); ohm.setExpression('determined', A.isBlinking(t, 5));
      lib.cameraAt(camera, [[CD, { pos: [3, 6.2, -6], look: [0, 5, 6], fov: 46 }], [D, { pos: [2.5, 6, -14], look: [0, 5.2, -4], fov: 46 }]], t, A.ease.linear);
    }
    s.bt.update(t, { flap: 1, pop: A.progress(t, 5.15, 5.7, A.ease.linear) });
    if (t > CC + 1.6) s.bt.root.visible = false;
    // XP streams
    if (t < CB) s.xp.update(t, { t0: HIT + 0.5, t1: CB - 0.4, from: s.G.coreWorld(new V()), to: above(ohm, 3), spread: 5 });
    else if (t < CC) s.xp.update(t, { t0: 3.0, t1: 3.8, from: new V(0.5, 2, 29), to: above(ohm, 3), spread: 4 });
    else if (t < CD) s.xp.update(t, { t0: 5.25, t1: 5.9, from: new V(-27, 5.5, 1.5), to: above(ohm, 3), spread: 3 });
    else s.xp.update(t, { t0: CD, t1: D, from: above(ohm, 3).add(new V(0, 4, 16)), to: above(ohm, 3), spread: 9 });
    // HUD
    s.barO.update(t, { world: above(ohm, 7.4), hp: 1, scale: 0.72, opacity: t < CB ? 1 : 0 });
    s.barG.update(t, { world: s.G.headWorld(new V()).add(new V(0, 7, 0)), hp: hpG(t), trail: trail(hpG, t), opacity: t < CB ? 1 - A.progress(t, HIT + 1.0, HIT + 1.3) : 0, scale: 0.8 });
    s.crit.update(t, { t0: HIT, world: s.G.coreWorld(new V()).add(new V(4, 3, 0)), dur: 1.2 });
    const popAt = [[2.85, new V(-6, 5, 28)], [2.95, new V(0.5, 5, 31)], [3.05, new V(6.5, 5, 27.5)], [5.15, new V(-27, 8, 1.5)], [6.6, null], [7.5, null]];
    s.pops.forEach((p, i) => { const [t0, w] = popAt[i]; p.update(t, { t0, world: w || above(ohm, 8 + (i - 4) * 1.2), dur: 1.0 }); });
    s.subs(t);
  },
};
