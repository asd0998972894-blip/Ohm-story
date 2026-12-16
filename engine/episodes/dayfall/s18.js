// s18 From the window: the whole town stands frozen in the street. Nobody moves (not even breathing).
import * as C from './common.js';
import * as H from './hotel.js';
import { dur } from './timeline.js';
const D = dur('s18');
export default {
  duration: D, mood: 'mystery', bloom: 0.5,
  async setup(ctx) { const h = await H.buildHotel(ctx, { oldMan: false }); C.shadowFocus(ctx.lights, 0, -55, h.town.L);
    const dust = ctx.lib.particles(ctx.scene, { count: 500, area: 40, height: 14, color: 0xc8d4ff, size: 0.08 }); dust.points.position.set(0, 0, -50); dust.update(0); return { h }; },
  update(t, { camera, actions: A }, { h }) {
    h.town.tower.setTime(19.8);
    h.frozen.forEach((p) => { p.setPose(C.STIFF); p.setExpression('blank'); });
    C.camTrack(camera, A, [[0, [-17.5, 20, -29], [0, 2, -52], 44], [D, [-15.5, 17.5, -33], [0, 1.5, -56], 40]], t, 0.2);
  },
};
