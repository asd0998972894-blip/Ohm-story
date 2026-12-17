// THE VOICE: Ohm looks around for the voice; white motes circle him and the glyphs on the pillars pulse. Slow orbit.
import * as W from '../../lib/world.js';
import { dur, temple, palmMark, setCam } from './common.js';
export default {
  duration: dur(3), mood: 'mystery', bloom: 0.55,
  setup({ scene, createOhm, lib, lights }) {
    const set = temple(scene, lib, lights, { door: false });
    const ohm = createOhm(); ohm.root.position.set(0, 0, -1.5); scene.add(ohm.root);
    const mark = palmMark(ohm);
    const ring = []; for (let i = 0; i < 40; i++) { const s = W.haloSprite(0xeef4ff, 0.35); scene.add(s); ring.push(s); }
    return { ...set, ohm, mark, ring };
  },
  update(t, { camera, actions: A }, { T, dust, ohm, mark, ring }) {
    const D = dur(3);
    const yaw = Math.sin(A.progress(t, 0.6, 5.0, (x) => x) * Math.PI * 2) * 0.55 * (1 - A.progress(t, 5.0, 6.0));
    let pose = A.blendPose(A.POSES.alert, A.POSES.relaxed, A.progress(t, 5.0, 6.5));
    pose = A.addPose(pose, { head: [-0.12, yaw, 0], torso: [0, yaw * 0.3, 0] });
    ohm.setPose(A.addPose(pose, A.idle(t)));
    ohm.setExpression(t < 2.2 ? 'surprised' : t < 5.2 ? 'thinking' : 'determined', A.isBlinking(t));
    mark.set(1, t); dust.update(t, { drift: 0.4 });
    ring.forEach((s, i) => { const a = t * (0.6 + (i % 5) * 0.08) + i * 0.157 * 2, r = 2.6 + Math.sin(i * 1.7) * 0.6; s.position.set(Math.cos(a) * r, 1.2 + ((i * 0.37 + t * 0.35) % 1) * 6.5, -1.5 + Math.sin(a) * r); s.material.opacity = 0.5 + 0.4 * Math.sin(t * 3 + i); });
    T.glyphs.forEach((g, i) => { g.material.emissiveIntensity = 1.2 + 1.6 * Math.max(0, Math.sin(t * 2.2 - i * 0.35)); });
    const a = A.lerp(-0.85, 0.85, A.progress(t, 0, D, A.ease.inOut)), r = A.lerp(8.5, 6.8, A.progress(t, 0, D));
    setCam(camera, [Math.sin(a) * r, 4.6, -1.5 + Math.cos(a) * r], [0, 4.9, -1.5], 38, t);
  },
};
