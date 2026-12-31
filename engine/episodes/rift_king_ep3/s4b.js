// "Ever since he wiped out my army in one second": the peak of episode 1, seen again.
import * as W from './world.js'; import { K4 as K } from './times.js'; import old from '../rift_king_ep1/s7.js'; export default W.again(old, (t) => 13.55 + (t - K.since) * 1.0, K.len);
