// Subtitles for Word City (channel style: low, small, via createSubs). Times are episode seconds;
// withSubs(shot, offset) adds the HUD overlay to a shot and shifts cues to the shot's local time.
import { createHud, createSubs } from '../../lib/hud.js';
import { setViews } from '../../lib/stage.js';

export const CUES = [
  [0.3, 2.97, 'ในเมืองนี้... ทุกคนพูดได้แค่วันละ 100 คำ!'],
  [3.5, 2.07, 'เลขบนหัว... คือคำที่เหลือ'],
  [5.8, 1.98, 'พูดหนึ่งคำ... ลดหนึ่ง'],
  [8.0, 2.52, 'ถ้าหมดเมื่อไหร่... ปากล็อกทันที!'],
  [10.8, 3.27, 'คนที่นี่เลยชี้เอา... ไม่ก็ชูป้าย'],
  [14.7, 1.38, 'แล้วโอมก็มาถึง!'],
  [16.3, 4.14, 'สวัสดีครับ เมืองสวยจัง ร้านนี้ขายอะไร...'],
  [20.6, 1.05, 'เลขลดฮวบ!'],
  [22.1, 2.32, 'เดี๋ยวนะ... เหลือสามคำนี่หว่า'],
  [25.2, 2.66, 'โอมเลยเงียบ... นั่งดูคนในเมือง'],
  [28.2, 2.81, 'แต่มีลุงคนหนึ่ง... เลขเต็มร้อย'],
  [31.3, 2.48, 'ไม่พูดสักคำ... ทั้งวัน'],
  [34.5, 2.19, 'จู่ ๆ... ลูกบอลกลิ้งลงถนน!'],
  [36.9, 2.04, 'เด็กวิ่งตาม... รถกำลังมา!'],
  [39.15, 2.55, 'แม่ตะโกนไม่ได้... เลขเป็นศูนย์!'],
  [41.9, 1.44, 'โอมเหลือสามคำ...'],
  [43.75, 1.33, 'ระวัง! รถมา!'],
  [46.6, 2.51, 'เด็กรอด... แต่ปากโอมล็อกแล้ว'],
  [49.4, 1.21, 'แล้วลุงก็ลุกขึ้น...'],
  [50.8, 2.33, 'ยื่นแสงร้อยคำ... ให้โอม!'],
  [53.4, 2.74, 'ลุงเก็บไว้... ให้คนที่ใช้คำช่วยคนอื่น'],
  [56.9, 3.09, 'คำที่มีค่าที่สุด... คือคำที่พูดถูกเวลา'],
  [60.3, 3.52, 'ถ้าคุณมีแค่คำเดียว... จะพูดว่าอะไร? คอมเมนต์มาเลย!'],
];

export function withSubs(shot, offset) {
  const cues = CUES.map(([t, d, text]) => ({ t: t - offset, d, text }))
    .filter((c) => c.t + c.d > -0.3 && c.t < shot.duration);
  return {
    ...shot,
    setup(ctx) {
      const s = shot.setup(ctx);
      const hud = createHud(1080, 1920);
      setViews(ctx.stage, [{ camera: ctx.stage.camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
      s.__subs = createSubs(hud, cues);
      return s;
    },
    update(t, ctx, s) {
      const r = shot.update(t, ctx, s);
      s.__subs(t);
      return r;
    },
  };
}
