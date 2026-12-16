// Shared builder for the notice-board close-ups (s05, s07, s09): camera on the board, one rule lights up.
import * as C from './common.js';
export const RULE_Y = [14.7, 12.8, 10.7, 8.5];   // world height of each rule on the board
export function boardShot({ id, duration, rule, tod = 'sunset', keys, ohm = false, extra }) {
  return {
    duration, mood: 'sunset', bloom: 0.45,
    async setup(ctx) {
      const town = await C.buildTown(ctx, { tod, lampLights: tod === 'sunset' ? [] : [-18, 16, -1] });
      C.shadowFocus(ctx.lights, 0, -10, town.L);
      let o = null; if (ohm) { o = ctx.createOhm(); ctx.scene.add(o.root); o.root.position.set(0.6, 0, -8); o.root.rotation.y = Math.PI; }
      return { town, ohm: o, sky: C.findSky(ctx.scene), ...(extra?.setup?.(ctx, town) || {}) };
    },
    update(t, ctx, s) {
      const { camera, actions: A } = ctx;
      s.town.tower.setTime(6.9 + t / 3600);
      s.town.board.focus(rule, A.progress(t, 0.25, 1.1, A.ease.out));
      s.town.board.material.emissiveIntensity = 0.06 + 0.05 * Math.sin(t * 2);
      if (s.ohm) { s.ohm.setPose(A.addPose(A.addPose(A.POSES.relaxed, A.idle(t)), { head: [-0.35, 0, 0] })); s.ohm.setExpression('thinking', A.isBlinking(t)); }
      C.camTrack(camera, A, keys, t, 0.5);
      extra?.update?.(t, ctx, s);
    },
  };
}
