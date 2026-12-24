// Scene 6, last part (69.4 - 72.9 s), in the old room: see s6a.js
import { Room } from './s6a.js';
export default { ...Room, duration: 3.5, update(t, c, s) { Room.run(69.4 + t, c, s); } };
