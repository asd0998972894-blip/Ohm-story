// s07 Rule 3 on the board (dusk).
import { boardShot, RULE_Y } from './board_shot.js';
import { BOARD_Z } from './common.js';
import { dur } from './timeline.js';
const y = RULE_Y[2];
export default boardShot({ id: 's07', duration: dur('s07'), rule: 2, tod: 'dusk', keys: [[0, [0.9, y - 0.4, BOARD_Z + 19], [0, y, BOARD_Z], 50], [dur('s07'), [-0.6, y, BOARD_Z + 17.5], [0, y, BOARD_Z], 50]] });
