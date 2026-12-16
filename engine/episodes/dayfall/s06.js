// s06 Rule 2 ... then the camera rises past the board to watch the sun sink behind the roofs (sunset -> dusk).
import * as C from './common.js';
import { boardShot, RULE_Y } from './board_shot.js';
import { dur } from './timeline.js';
const y = RULE_Y[1], Z = C.BOARD_Z, D = dur('s06');
export default boardShot({
  id: 's06', duration: D, rule: 1,
  keys: [[0, [0.8, y + 0.3, Z + 19], [0, y - 0.1, Z], 50], [3.3, [0.3, y + 0.1, Z + 17.5], [0, y - 0.1, Z], 50], [D, [6, 9, Z + 46], [0, 22, -150], 42]],
  extra: { update(t, ctx, s) { const k = ctx.actions.progress(t, 3.0, D, ctx.actions.ease.inOut); C.blendTOD(ctx, s.sky, 'sunset', 'dusk', k); } },
});
