// s09 Rule 4 ... dolly back to show Ohm small in front of the giant board (dusk deepens).
import * as C from './common.js';
import { boardShot, RULE_Y } from './board_shot.js';
import { dur } from './timeline.js';
const y = RULE_Y[3], Z = C.BOARD_Z, D = dur('s09');
export default boardShot({
  id: 's09', duration: D, rule: 3, tod: 'dusk', ohm: true,
  keys: [[0, [0.5, y + 0.4, Z + 18.5], [0, y, Z], 50], [2.6, [0.2, y + 0.6, Z + 19.5], [0, y, Z], 50], [D, [7, 6, Z + 40], [0, 9, Z], 40]],
  extra: { update(t, ctx, s) { C.blendTOD(ctx, s.sky, 'dusk', 'night', ctx.actions.progress(t, 2, D) * 0.4); } },
});
