// s23 One frozen townsperson fades away into drifting light: erased from tomorrow.
import * as C from './common.js';
import { dur } from './timeline.js';
const D = dur('s23');
export default {
  duration: D, mood: 'mystery', bloom: 0.7,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'frozen', lampLights: [-35, -52] });
    const crowd = C.people(ctx.scene, C.FROZEN_CROWD);
    const victim = crowd[0];   // townMan at (-4, -30)
    const motes = ctx.lib.particles(ctx.scene, { count: 220, area: 2.6, height: 6, color: 0xcfe0ff, size: 0.09, seed: 4 });
    motes.points.position.set(-4, 0, -30); motes.points.material.opacity = 0;
    C.shadowFocus(ctx.lights, 0, -40, town.L);
    const fill = C.faceLight(ctx.scene, { color: 0xb8c8ff, intensity: 12 }); fill.position.set(-2, 7, -24);
    return { town, crowd, victim, motes };
  },
  update(t, { camera, actions: A }, { town, crowd, victim, motes }) {
    town.tower.setTime(19.8);
    crowd.forEach((p) => { p.setPose(C.STIFF); p.setExpression('blank'); });
    const fade = A.progress(t, 1.0, 3.6, A.ease.in);
    victim.setOpacity(1 - fade); victim.setTint(0xcfe0ff, fade * 0.8); victim.root.visible = fade < 0.995;
    motes.update(t, { drift: 0.35, fall: -1.4 }); motes.points.material.opacity = Math.sin(Math.min(1, fade * 1.3) * Math.PI) * 0.9;
    C.camTrack(camera, A, [[0, [-1.5, 5.6, -21.5], [-4, 4.6, -30], 40], [D, [-2.4, 5.3, -23.5], [-4, 4.4, -30], 36]], t, 0.3);
  },
};
