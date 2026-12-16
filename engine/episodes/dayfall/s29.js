// s29 The hotel guest book: Ohm's name fades from the page. Nobody remembers him.
import * as H from './hotel.js';
import * as T from '../../lib/town.js';
import * as C from './common.js';
import { dur, at } from './timeline.js';
const D = dur('s29');
export default {
  duration: D, mood: 'sunset', bloom: 0.4,
  async setup(ctx) {
    const h = await H.buildHotel(ctx, { tod: 'morning', crowd: false, oldMan: false, lampLights: [] });
    h.ohm.root.visible = false; h.candle.intensity = 0; h.moon.color.set(0xfff0d8); h.moon.intensity = 20; ctx.stage.renderer.toneMappingExposure = 0.55;
    const book = T.guestBook(h.group, { x: 6, y: 2.85, z: -7, ry: 0.15, names: ['เอลซ่า มิลเลอร์', 'ฮันส์ เบาเออร์', 'มาร์ธา โคช', 'คาร์ล ไวส์', 'โอม'], fadeIndex: 4 });
    const f = C.faceLight(h.group, { color: 0xfff0d8, intensity: 3, distance: 10 }); f.position.set(7, 7, -4);
    return { h, book };
  },
  update(t, { camera, actions: A }, { h, book }) {
    book.fade(A.progress(t, at('s29', 154.6), at('s29', 156.9), A.ease.inOut));
    C.camTrack(camera, A, [[0, H.W(4.4, 8.0, -3.2), H.W(4.1, 2.8, -6.8), 40], [D, H.W(3.9, 6.6, -4.4), H.W(3.5, 2.8, -6.7), 34]], t, 0.25);
  },
};
