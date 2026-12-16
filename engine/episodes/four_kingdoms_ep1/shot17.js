// ESCAPE: Ohm runs through the ancient night forest, the burning village glowing red behind him.
import * as W from '../../lib/world.js';
import { dur, setCam } from './common.js';
export default {
  duration: dur(17), mood: 'mystery', bloom: 0.5,
  setup({ scene, createOhm, lib, lights }) {
    lights.key.position.set(-7, 13, -12); lights.rim.position.set(6, 6, 14); lights.rim.color.set(0xff5a2a); lights.rim.intensity = 2.5;
    W.forest(scene, lib, { seed: 17, zMin: -70, zMax: 50 });
    const red = W.haloSprite(0xff3a10, 60); red.position.set(0, 10, 60); scene.add(red);
    const ohm = createOhm(); scene.add(ohm.root);
    const dust = lib.particles(scene, { count: 400, area: 40, height: 12, color: 0xbcd0ff, size: 0.07 });
    return { ohm, dust };
  },
  update(t, { camera, actions: A }, { ohm, dust }) {
    const z = 20 - t * 7.5;
    ohm.root.position.set(Math.sin(t * 1.2) * 0.6, 0, z); ohm.root.rotation.y = Math.PI + Math.cos(t * 1.2) * 0.15;
    let pose = A.walk(t, { speed: 1.7, run: true });
    const glance = A.progress(t, 2.6, 3.0) * (1 - A.progress(t, 3.5, 3.9));
    pose = A.addPose(pose, { head: [0, glance * 1.1, 0], torso: [0, glance * 0.3, 0] });
    ohm.setPose(pose); ohm.setExpression(glance > 0.3 ? 'scared' : 'determined', A.isBlinking(t));
    dust.update(t, { drift: 0.5 });
    setCam(camera, [2.5, 4.6, z - 10], [0, 4.2, z], 40, t, [Math.sin(t * 9) * 0.05, Math.abs(Math.sin(t * 5.3)) * 0.08, 0]);
  },
};
