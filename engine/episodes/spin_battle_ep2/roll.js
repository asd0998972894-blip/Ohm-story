// The real roll of Spin Battle EP2, rebuilt from its seed (same code and seed as episodes/2026-12-17_spin_battle_ep2/roll.json).
// Everything on screen (where each wheel stops, every hit and HP number) comes from here, so the video cannot drift from the roll.
import { WHEELS_V2, rollFighters, simulateBattle, rngFromSeed, isRare, TIERS } from '../../lib/gacha.js';
export const SEED = '4582df8cd8db93857d43b191a72ce991';
const rand = rngFromSeed(SEED);
export const [SPY, RED] = rollFighters(['สปาย', 'เรด'], rand);
export const BATTLE = simulateBattle(SPY, RED, rand);
export { WHEELS_V2, isRare, TIERS };
// 6 wheel faces: the 5 wheels + the guarantee wheel (only the rare and legendary slots of the last wheel)
export const FACES = [...WHEELS_V2.map((w) => ({ title: w.title, slots: w.slots })), { title: 'การันตี', slots: WHEELS_V2[4].slots.filter(isRare) }];
