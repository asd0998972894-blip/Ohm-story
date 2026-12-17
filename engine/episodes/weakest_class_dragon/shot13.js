// Scene 13 (the last dodge and the leap): the dragon breathes fire at Ohm; he reads it and dashes aside, then
// leaps at the chest core in slow motion, sword blazing blue, a trail of light behind him.
// VO: s13a "โอมหลบการโจมตีครั้งสุดท้าย"  s13b "แล้วพุ่งเข้าไป... พร้อมดาบที่อัดแน่นด้วยพลังวิเคราะห์!"
// A  wide side: fire breath sweeps down, Ohm dashes out of it (fire splashes where he stood)
// B  tracking with Ohm through the air: slow-motion leap towards the glowing core
import * as T from '../../lib/toonworld.js';
import { createParticles } from '../../lib/forms.js';
import { CUES, DUR } from './vo_cues.js';
import { cue, fireBreath, SWORD } from './common.js';
import { peakSet, barAnchors } from './peak.js';

const C = CUES.shot13, D = DUR.shot13;
const CUT = 2.5, JUMP = 2.95;
export const DZ = 50, DX = 4, DYAW = Math.PI + 0.25;

export function leapPath(s, u, V) {
  const core = s.D.coreWorld(new V());
  const start = new V(-9, 0, 2), end = core.clone().add(new V(-0.5, -4.6, -3.2));
  const p = start.clone().lerp(end, u); p.y += Math.sin(Math.PI * Math.min(1, u * 0.9)) * 7;
  return p;
}

export default {
  duration: D, mood: 'danger', bloom: 0.8,
  setup(ctx) {
    const s = peakSet(ctx, C, { dragonZ: DZ, dragonX: DX, dragonYaw: DYAW, keepClear: [[0, 14, 14]] });
    s.fire = fireBreath(ctx.scene, { count: 360 });
    s.trail = createParticles(ctx.scene, 140);
    s.splash = T.toonFire(ctx.scene, { x: 0, z: 0, y: 0, scale: 3.5, seed: 8 });
    return s;
  },
  update(t, { camera, actions: A, lib }, s) {
    const V = s.THREE.Vector3;
    T.tick(t); s.W.tick(t);
    const breath = A.progress(t, 0.35, 0.7) * (1 - A.progress(t, 1.7, 2.1));
    s.D.update(t, { spread: 1, flap: 0.3, roar: Math.max(breath, A.progress(t, JUMP, JUMP + 0.4) * 0.6), breath, core: 0.9, look: -0.15 });
    const mouth = s.D.mouthWorld(new V());
    s.fire.update(t, { k: breath, from: mouth, to: new V(-1 + (t - 0.4) * -2, 0.5, 1), spread: 6 });
    s.splash.update(t); s.splash.group.visible = t > 1.2 && t < CUT + 0.1; s.splash.group.scale.setScalar(Math.min(1, (t - 1.2) * 3) * 3.5);
    const { ohm } = s;
    if (t < JUMP) {
      const dash = A.progress(t, 0.95, 1.3, A.ease.out);
      ohm.root.position.set(-9 * dash, 0, 2 * dash); ohm.root.rotation.y = 0.2;
      const crouch = A.progress(t, JUMP - 0.4, JUMP - 0.05);
      let pose = A.blendPose(A.POSES.fightReady, SWORD.dash, Math.sin(Math.PI * dash));
      pose = A.blendPose(pose, A.POSES.crouch, crouch);
      ohm.setPose(A.addPose(pose, A.idle(t, 0.5)));
    } else {
      const u = 0.92 * A.ease.out(A.progress(t, JUMP, D, A.ease.linear));
      ohm.root.position.copy(leapPath(s, u, V));
      const core = s.D.coreWorld(new V());
      ohm.root.rotation.y = Math.atan2(core.x - ohm.root.position.x, core.z - ohm.root.position.z);
      ohm.setPose(A.blendPose(SWORD.leap, SWORD.stab, A.progress(t, D - 1.2, D)));
    }
    ohm.setExpression('determined', false);
    s.sword.set(1, t, t < JUMP ? 0.4 : 0.4 + 0.8 * A.progress(t, JUMP, JUMP + 0.6)); s.eyes.set(t < JUMP ? 0.8 : 1.2, t);
    // light trail behind Ohm during the leap
    const cyan = new s.THREE.Color(0x47d6ff);
    for (let i = 0; i < s.trail.count; i++) {
      const lag = (i / s.trail.count) * 1.1, tt = t - lag;
      if (t < JUMP || tt < JUMP) { s.trail.hide(i); continue; }
      const p = leapPath(s, 0.92 * A.ease.out(A.progress(tt, JUMP, D, A.ease.linear)), V);
      s.trail.set(i, p.x + Math.sin(i * 7.1) * 0.5, p.y + 3 + Math.cos(i * 3.3) * 0.6, p.z, 0.9 * (1 - lag / 1.1), (1 - lag / 1.1) * 0.8, cyan);
    }
    s.trail.commit();
    if (t < CUT) {
      lib.cameraAt(camera, [[0, { pos: [9, 4.5, -24], look: [-3, 13, 40], fov: 52 }], [CUT, { pos: [8, 4.5, -21], look: [-4, 13, 40], fov: 52 }]], t, A.ease.linear);
      s.dof.focus = 45; s.dof.aperture = 0.0003;
    } else {
      const p = ohm.root.position, core = s.D.coreWorld(new V());
      camera.position.set(p.x - 15, p.y + 2.5, p.z - 4);
      camera.fov = 50; camera.updateProjectionMatrix();
      camera.lookAt(p.x * 0.6 + core.x * 0.4, p.y * 0.6 + core.y * 0.4 + 2, p.z * 0.6 + core.z * 0.4);
      s.dof.focus = camera.position.distanceTo(p); s.dof.aperture = 0.0015;
    }
    const sh = breath > 0.5 ? 0.25 : 0;
    camera.position.x += Math.sin(t * 61) * sh; camera.position.y += Math.cos(t * 47) * sh;
    const { o, d } = barAnchors(s);
    s.barO.update(t, { world: o, hp: 1, scale: 0.7 });
    s.barD.update(t, { world: d, hp: 1, scale: 0.85 });
    s.subs(t);
  },
};
