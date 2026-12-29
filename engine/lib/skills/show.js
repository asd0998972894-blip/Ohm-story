// Catalogue clip: plays the mega version of every skill of a wheel, one after another, with its slot name on screen (used by shots/skills_*.js).
import { createArena, ARENA_TOP } from '../arena.js';
import { createOhm } from '../ohm.js';
import { createRival } from '../rival.js';
import { createHud, textCanvas, popScale } from '../hud.js';
import { setViews } from '../stage.js';
import { WHEELS_V3 } from '../gacha.js';
import { SKILLS } from './index.js';
import { createMegaStage, megaWarp } from './mega.js';
const icon = (l) => WHEELS_V3.flatMap((w) => w.slots).find((s) => s.label === l)?.icon || '💥';
export const timeline = (labels) => { let t = 0; return labels.map((l) => { const W = megaWarp(SKILLS[l]), o = { l, t0: t, W, t1: (t += W.duration) }; return o; }); };
// night arena for mega skills: no pillars in the way of the cameras, dark enough for the light to own the picture
export function nightArena(scene, lights) {
  const arena = createArena(scene, { pillars: 0, mode: 'night', openFront: true }); lights.key.color.set(0xc8d0ff); lights.key.position.set(-5, 23, 19); Object.assign(lights.key.shadow.camera, { left: -26, right: 26, top: 30, bottom: -22, far: 110 }); lights.key.shadow.camera.updateProjectionMatrix(); lights.rim.position.set(9, 11, -13); lights.hemi.groundColor.set(0x2a2440); return arena;
}
export function makeShow(wheel, title) {
  const labels = Object.keys(SKILLS).filter((k) => SKILLS[k].wheel === wheel), TL = timeline(labels);
  return {
    duration: TL.length ? TL[TL.length - 1].t1 : 1, mood: 'sunset', bloom: 0.26, labels, TL,
    setup({ scene, stage, lights, camera }) {
      const arena = nightArena(scene, lights), A = createOhm(), B = createRival(); scene.add(A.root, B.root);
      const M = createMegaStage({ scene, stage, lights, camera }, { A, B, makeClone: createOhm, floor: ARENA_TOP }), hud = createHud(1080, 1920), text = {};
      const mk = (s, o, y) => { const c = textCanvas(s, o), it = hud.add(c, { x: 540, y, z: 6, opacity: 0 }); it.fit = Math.min(1, 980 / c.width); return it; };
      mk(title, { size: 40, color: '#ffe6a0', strokeWidth: 8 }, 1825).set({ opacity: 1 }); labels.forEach((l) => { text[l] = mk(`${icon(l)} ${l}`, { size: 80, color: '#ffffff', strokeWidth: 14 }, 1735); });
      setViews(stage, M.views(hud)); return { arena, M, text };
    },
    update(t, _, { arena, M, text }) {
      arena.update(t); const c = TL.find((x) => t < x.t1 - 1e-6) || TL[TL.length - 1], r = Math.min(t - c.t0, c.W.duration); M.draw(c.l, r, { t });
      for (const [l, it] of Object.entries(text)) { const on = l === c.l; it.set({ opacity: on ? 1 : 0, scale: on ? it.fit * popScale(r, 0, { dur: 0.22 }) : 0 }); }
    },
  };
}
