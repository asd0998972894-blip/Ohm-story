// s30 Ohm alone in a grey, frozen yesterday. The bright, happy people of tomorrow walk past like ghosts.
import * as C from './common.js';
import { dur } from './timeline.js';
const D = dur('s30');
const GH = [['townWoman', -4, -70, 0, 41, 1], ['child', 3.5, -10, Math.PI, 42, -1], ['townMan', -6.5, -20, Math.PI, 43, -1], ['lady', 6, -76, 0, 44, 1], ['baker', 1.5, -66, 0, 45, 1]];
export default {
  duration: D, mood: 'mystery', bloom: 0.55,
  async setup(ctx) {
    const town = await C.buildTown(ctx, { tod: 'frozen', lampLights: [-35, -52], board: false });
    ctx.stage.grade.uniforms.tint.value.set(0.86, 0.92, 1.02);
    const ohm = ctx.createOhm(); ctx.scene.add(ohm.root); ohm.root.position.set(0, 0, -40);
    const ghosts = C.people(ctx.scene, GH); ghosts.forEach((g) => { g.setOpacity(0.32); });
    const fill = C.faceLight(ctx.scene, { color: 0xb8c8ff, intensity: 14 }); fill.position.set(2, 7, -35);
    C.shadowFocus(ctx.lights, 0, -40, town.L);
    return { town, ohm, ghosts };
  },
  update(t, { camera, actions: A }, { town, ohm, ghosts }) {
    town.tower.setTime(19.8);
    ohm.setPose(A.addPose(A.addPose(A.POSES.sad, A.idle(t, 0.7)), { head: [0.1, Math.sin(t * 0.6) * 0.15, 0] })); ohm.setExpression('sad', A.isBlinking(t));
    ghosts.forEach((g, i) => { const [, x, z0, ry, , dir] = GH[i]; g.root.position.set(x, 0, z0 + dir * (t + 1) * 3.2 + 20 * dir); g.root.rotation.y = ry; g.setPose(A.walk(t + i, { speed: 1.1 })); g.setExpression('happy'); });
    const a = 0.5 + t * 0.12;
    C.camTrack(camera, A, [[0, [Math.sin(a) * 13, 6.5, -40 + Math.cos(a) * 13], [0, 4.5, -40], 40], [D, [Math.sin(a) * 11, 6.0, -40 + Math.cos(a) * 11], [0, 4.6, -40], 38]], t, 0.3);
    camera.position.set(Math.sin(a) * (13 - t * 0.5), 6.4 - t * 0.1, -40 + Math.cos(a) * (13 - t * 0.5)); camera.lookAt(0, 4.6, -40);
  },
};
