// s05 Rule 1 lights up on the board.
import { boardShot, RULE_Y } from './board_shot.js';
import { BOARD_Z } from './common.js';
import { dur } from './timeline.js';
const y = RULE_Y[0];
export default boardShot({ id: 's05', duration: dur('s05'), rule: 0, keys: [[0, [-0.8, y + 0.4, BOARD_Z + 19.5], [0, y - 0.3, BOARD_Z], 50], [dur('s05'), [0.5, y + 0.1, BOARD_Z + 17.5], [0, y - 0.3, BOARD_Z], 50]] });
