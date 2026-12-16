// s19 The bell in the clock tower swings and tolls: a red flash pulses over the frozen town.
import * as C from './common.js';
import { dur, at } from './timeline.js';
const D = dur('s19'), CLANG = [at('s19', 106.75), at('s19', 108.15)];
export default {
  duration: D, mood: 'mystery', bloom: 0.6,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'frozen', lampLights: [-103, -120], board: false, gate: false });
    const crowd = C.people(ctx.scene, [['townMan', -5, -112, 3.0, 21], ['lady', 4, -116, 3.3, 22], ['farmer', -1, -122, 3.1, 23]]);
    const red = new ctx.THREE.PointLight(0xff2a10, 0, 140, 1.2); red.position.set(0, 72, -140); ctx.scene.add(red);
    C.shadowFocus(ctx.lights, 0, -120, town.L);
    return { town, crowd, red };
  },
  update(t, ctx, { town, crowd, red }) {
    const { camera, actions: A, stage } = ctx;
    town.tower.setTime(19.8);
    crowd.forEach((p) => { p.setPose(C.STIFF); p.setExpression('blank'); });
    // swing builds up, each extreme is a "clang"
    const env = A.progress(t, 0.6, CLANG[0], A.ease.inOut);
    const ph = t < CLANG[0] ? Math.sin(((t - CLANG[0]) / 1.4) * Math.PI + Math.PI / 2) : Math.cos(((t - CLANG[0]) / 1.4) * Math.PI);
    town.tower.swing(0.55 * env * ph);
    let flash = 0; for (const c of CLANG) if (t >= c) flash = Math.max(flash, Math.exp(-(t - c) * 2.2));
    red.intensity = 900 * flash; stage.grade.uniforms.tint.value.set(0.9 + 0.35 * flash, 0.98 - 0.25 * flash, 1.12 - 0.35 * flash);
    const shake = flash * 0.25;
    C.camTrack(camera, A, [[0, [7, 3.2, -100], [0, 70, -150], 50], [D, [5, 2.8, -104], [0, 72, -150], 46]], t, 0.4);
    camera.position.x += Math.sin(t * 47) * shake; camera.position.y += Math.cos(t * 39) * shake;
  },
};
