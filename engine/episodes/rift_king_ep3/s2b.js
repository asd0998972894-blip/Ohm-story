// The story so far: Ohm grows up, and the king comes back.
import * as W from './world.js'; import { K2 as K } from './times.js'; import old from '../rift_king_ep1/s1.js'; export default W.again(old, (t) => (t < K.back ? 8.1 + (t - K.grown) : 4.45 + (t - K.back)), K.len);
