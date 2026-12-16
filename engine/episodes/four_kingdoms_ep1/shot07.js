// PEACE TREATY: the four kings around a round table, the treaty scroll glowing above it; slow orbit.
import * as W from '../../lib/world.js';
import { dur, setCam } from './common.js';
const ORDER = ['fire', 'water', 'wind', 'earth'], COL = [0xff5a1a, 0x3ab0ff, 0x8affb0, 0xffb040];
export default {
  duration: dur(7), mood: 'interior', bloom: 0.5,
  setup({ scene, lib, lights }) {
    lights.key.position.set(4, 18, 6); lights.key.intensity = 2.4; lights.hemi.intensity = 0.7;
    W.ground2(scene, { color: 0x6a5a4a, kind: 'tiles', hills: 0 });
    const carpet = W.nature.mesh(new W.THREE.CylinderGeometry(8, 8, 0.08, 64), W.nature.envMat('fabric', 0x6a1a1a)); carpet.position.y = 0.04; scene.add(carpet);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const p = W.nature.column(14, 0.8, { color: 0x8a7a6a }); p.position.set(Math.sin(a) * 15, 0, Math.cos(a) * 15); scene.add(p);
      const ban = W.nature.mesh(new W.THREE.PlaneGeometry(1.4, 4), W.nature.envMat('fabric', COL[i % 4], { emissive: COL[i % 4], ei: 0.25, side: W.THREE.DoubleSide })); ban.position.set(Math.sin(a) * 14.1, 9, Math.cos(a) * 14.1); ban.lookAt(0, 9, 0); scene.add(ban); }
    W.roundTable(scene, { r: 3.6 });
    const kings = ORDER.map((el, i) => { const k = W.createKing(el); const a = (i / 4) * Math.PI * 2 + Math.PI / 4; k.root.position.set(Math.sin(a) * 6, 0, Math.cos(a) * 6); k.root.rotation.y = a + Math.PI; scene.add(k.root); return k; });
    const sc = W.scroll({ lines: ['สนธิสัญญา', 'สี่อาณาจักร', 'ห้ามเปิดสงคราม'], w: 2.6, h: 3.4 });
    sc.group.position.set(0, 6.4, 0); scene.add(sc.group);
    const halo = W.haloSprite(0xffe0a0, 6); halo.position.set(0, 6.4, -0.2); scene.add(halo);
    const orbs = COL.map((c) => { const o = new W.THREE.Mesh(new W.THREE.SphereGeometry(0.2, 20, 14), W.glowMat(c, 3)); scene.add(o); return o; });
    const lamps = [-8, 8].map((x) => lib.lamp(scene, x, -9, { h: 5, intensity: 8 }));
    const dust = lib.particles(scene, { count: 250, area: 24, height: 12, color: 0xffe0b0, size: 0.05 });
    return { kings, sc, orbs, dust, halo };
  },
  update(t, { camera, actions: A }, { kings, sc, orbs, dust, halo }) {
    const reach = A.progress(t, 3.2, 4.2, A.ease.out);
    kings.forEach((k, i) => {
      let pose = A.addPose(A.blendPose(A.POSES.relaxed, { shoulderR: [-1.3, 0.25, -0.05], elbowR: [-0.2, 0, 0], head: [-0.15, 0, 0] }, reach), A.idle(t + i * 1.7));
      if (t < 3) pose = A.addPose(pose, { head: [Math.sin(t * 2 + i) * 0.06, Math.sin(t * 0.8 + i * 2) * 0.25, 0] });
      k.setPose({ ...pose, capeSway: 0.02 });
      k.setExpression(reach > 0.5 ? 'happy' : 'neutral', A.isBlinking(t, i));
    });
    sc.open(A.progress(t, 0.2, 1.6, A.ease.out));
    sc.group.rotation.y = A.lerp(0.2, Math.PI * 0.95, A.progress(t, 0, dur(7), A.ease.inOut)); sc.group.position.y = 6.4 + Math.sin(t * 1.5) * 0.15;
    const flow = A.progress(t, 3.6, 5.6, A.ease.inOut);
    orbs.forEach((o, i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const r = A.lerp(4.6, 0, flow); o.position.set(Math.sin(a + flow * 2) * r, A.lerp(4.5, 6.4, flow), Math.cos(a + flow * 2) * r); o.visible = reach > 0.2 && flow < 0.98; });
    halo.material.opacity = 0.3 + flow * 0.35; halo.scale.setScalar(4 + flow * 3);
    dust.update(t, { drift: 0.3 });
    const a = A.lerp(0.2, Math.PI * 0.95, A.progress(t, 0, dur(7), A.ease.inOut));
    setCam(camera, [Math.sin(a) * 21, 15, Math.cos(a) * 21], [0, 4.6, 0], 40, t);
  },
};
