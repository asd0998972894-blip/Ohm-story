// Scene 2, the story so far, as pictures from episode 1: father pushes the swing, snaps his fingers and is gone with the king.
import * as W from './world.js'; import { K2 as K } from './times.js'; import old from '../rift_king_ep1/s2.js'; export default W.again(old, (t) => (t < K.snap ? 3.15 + t : t + 8.56), K.len);
