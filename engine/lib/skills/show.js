// Catalogue clip: plays skills one after another with their name on screen (used by shots/skills_*.js).
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../arena.js';
import { createOhm } from '../ohm.js';
import { createRival } from '../rival.js';
import { createHud, textCanvas, popScale } from '../hud.js';
import { setViews } from '../stage.js';
import { WHEELS_V3 } from '../gacha.js';
import { SKILLS, createSkillStage, warpOf } from './index.js';
const icon = (l) => WHEELS_V3.flatMap((w) => w.slots).find((s) => s.label === l)?.icon || '💥';
export const timeline = (labels) => { let t = 0; return labels.map((l) => { const W = warpOf(SKILLS[l]), o = { l, t0: t, W, t1: (t += W.duration + 0.12) }; return o; }); };
export function makeShow(wheel, title) {
  const labels = Object.keys(SKILLS).filter((k) => SKILLS[k].wheel === wheel), TL = timeline(labels);
  return {
    duration: TL.length ? TL[TL.length - 1].t1 : 1, mood: 'sunset', bloom: 0.42, labels, TL,
    setup({ scene, stage, lights, camera }) {
      const arena = createArena(scene, { pillars: 0 });
      lights.key.color.set(0xffd0a0); lights.key.position.set(-5, 13, 19); Object.assign(lights.key.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
      lights.rim.color.set(0xb890ff); lights.rim.position.set(9, 11, -13); lights.hemi.color.set(0xa8b0ff); lights.hemi.groundColor.set(0x5a4a40);
      const A = createOhm(), B = createRival(); scene.add(A.root, B.root);
      const S = createSkillStage(scene, { A, B, floor: ARENA_TOP, makeClone: createOhm }), hud = createHud(1080, 1920), text = {};
      const night = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.MeshBasicMaterial({ color: 0x0b0720, transparent: true, depthWrite: false, fog: false })); night.position.set(0, 20, -14.5); night.renderOrder = -1; scene.add(night);   // big moves darken the background
      const mk = (s, o, y) => { const c = textCanvas(s, o), it = hud.add(c, { x: 540, y, z: 5, opacity: 0 }); it.fit = Math.min(1, 980 / c.width); it.mesh.material.color.setScalar(0.95); return it; };
      mk(title, { size: 44, color: '#ffe6a0', strokeWidth: 8 }, 1815).set({ opacity: 1 });
      labels.forEach((l, i) => { text[l] = [mk(`${icon(l)} ${l}`, { size: 92, color: '#ffffff', strokeWidth: 14 }, 1715), mk(SKILLS[l].name, { size: 58, color: '#ffd23a', strokeWidth: 11 }, 1605)]; });
      setViews(stage, [{ camera, rect: [0, 0, 1, 1] }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
      return { arena, S, text, lights, night };
    },
    update(t, { camera }, { arena, S, text, lights, night }) {
      arena.update(t); const c = TL.find((x) => t < x.t1) || TL[TL.length - 1], r = Math.min(t - c.t0, c.W.duration), f = c.W.fight(r), { dim } = S.draw(c.l, f, { t });
      const lit = 1 - dim * 0.6; night.material.opacity = Math.min(0.82, dim * 1.6); night.visible = dim > 0.01; lights.key.intensity = 3.2 * lit; lights.rim.intensity = 2.6; lights.hemi.intensity = 2.1 * lit;
      const k = S.camera(c.l, f, r), yaw = 0.2 * Math.sin(r * 0.9 - 0.7); camera.fov = 54; camera.position.set(k.x + Math.sin(yaw) * k.dist + k.sx, 4.4 + k.y + k.sy, Math.cos(yaw) * k.dist); camera.lookAt(k.x + k.sx * 0.5, 4.3 + k.y + k.sy * 0.5, 0); camera.updateProjectionMatrix();
      for (const [l, L] of Object.entries(text)) L.forEach((it, i) => { const on = l === c.l; it.set({ opacity: on ? 1 : 0, scale: on ? it.fit * popScale(r, i * 0.08, { dur: 0.22 }) : 0 }); });
    },
  };
}
