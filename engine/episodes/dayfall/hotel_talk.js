// Shared staging for the old-man conversation (s21, s24, s25): positions + facing.
import * as H from './hotel.js';
export const OLD = [-1.5, -3.5], OHM = [9.5, 0.5];
export const OLD_FACE = Math.atan2(OHM[0] - OLD[0], OHM[1] - OLD[1]), OHM_FACE = Math.atan2(OLD[0] - OHM[0], OLD[1] - OHM[1]);
export async function talkSet(ctx) {
  const h = await H.buildHotel(ctx, { crowd: false });
  h.old.root.position.set(OLD[0], 0, OLD[1]); h.old.root.rotation.y = OLD_FACE;
  h.ohm.root.position.set(OHM[0], 0, OHM[1]); h.ohm.root.rotation.y = OHM_FACE;
  h.hinge.rotation.y = -1.7;
  return h;
}
