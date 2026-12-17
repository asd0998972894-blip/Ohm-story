// Test: guild hall + crystal + NPC crowd + RPG UI widgets.
import * as T from '../lib/toonworld.js';
import { createNPC, crowd, giveProp } from '../lib/npc.js';
import { createHud } from '../lib/hud.js';
import { createRpgUi } from '../lib/rpg_ui.js';
import { setViews } from '../lib/stage.js';
export default {
  duration: 4, mood: 'interior', bloom: 0.7,
  setup({ scene, stage, lights, createOhm, camera, THREE }) {
    T.toonLighting(stage, lights, 'interior');
    const G = T.guildHall(scene);
    const C = T.crystal(scene, { x: G.crystalPos.x, y: G.crystalPos.y, z: G.crystalPos.z, scale: 2.4 });
    const ohm = createOhm(); scene.add(ohm.root); ohm.root.position.copy(G.daisFront); ohm.root.rotation.y = Math.PI;
    const cr = crowd(scene, createNPC, { count: 12, center: [0, 10], area: [30, 40], dur: 4, seed: 3, faceTo: [0, -40] });
    const hud = createHud(1080, 1920); setViews(stage, [{ camera }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
    const ui = createRpgUi(hud, camera);
    const bar = ui.hpBar({ name: 'โอม', level: 1 });
    const panel = ui.panel({ title: 'CHARACTER STATUS', rows: [['ชื่อ', 'โอม'], ['คลาส', 'นักวิเคราะห์ (Analyst)'], ['Rank', 'E', '#ff6a5a']] });
    const loot = ui.loot({ items: [{ name: 'แกนมังกรดำ', qty: '×1', rarity: 'legendary', icon: 'core', note: 'ไอเทมระดับตำนาน' }, { name: 'เกล็ดมังกรโบราณ', qty: '×12', rarity: 'epic', icon: 'scale' }] });
    return { G, C, ohm, cr, bar, panel, loot, THREE };
  },
  update(t, { camera, actions: A, lib }, s) {
    T.tick(t); s.G.tick(t); s.C.update(t, { power: 1 });
    s.cr.update(t, A); s.ohm.setPose(A.addPose(A.POSES.stand, A.idle(t)));
    lib.cameraAt(camera, [[0, { pos: [8, 14, 60], look: [0, 10, -40], fov: 50 }], [4, { pos: [-8, 12, 40], look: [0, 10, -40], fov: 50 }]], t);
    const head = s.ohm.root.position.clone(); head.y += 7.5;
    s.bar.update(t, { world: head, hp: 0.8 });
    s.panel.update(t, { t0: 0.2, y: 1300 });
    s.loot.update(t, { t0: 1.0, y: 600 });
  },
};
