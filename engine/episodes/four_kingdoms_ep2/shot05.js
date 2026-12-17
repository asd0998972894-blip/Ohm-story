// LONG AGO (warm sepia): the last keeper of the fifth element stands at the altar, arms raised; his body turns
// into light that pours into a crystal forming above the altar. Slow dolly in.
import * as THREE from 'three';
import * as W from '../../lib/world.js';
import { dur, setCam, L3, backWall } from './common.js';
export default {
  duration: dur(5), mood: 'interior', bloom: 0.6,
  setup({ scene, lib, lights, stage }) {
    lights.key.castShadow = false; lights.key.intensity = 1.2; lights.hemi.intensity = 0.8;
    stage.grade.uniforms.tint.value.set(1.12, 0.98, 0.78);
    const T = W.templeInterior(scene, { glyph: 0xffd890 }); backWall(scene, 0x4a4238);
    const k = W.createKeeper(); k.root.position.set(0, 4.15, -6); scene.add(k.root);   // standing on the altar top
    const cr = W.crystal(scene, { x: 0, y: 11.0, z: -6, size: 0.8, color: 0xfff4e0, tint: 0xffe0a8 });
    const rise = lib.particles(scene, { count: 220, area: 3, height: 7, color: 0xfff0c8, size: 0.1, seed: 5 }); rise.points.position.set(0, 4.5, -6);
    const dust = lib.particles(scene, { count: 300, area: 20, height: 14, color: 0xffe0b0, size: 0.05, seed: 6 });
    const glow = W.haloSprite(0xffe8c0, 6); glow.position.set(0, 7.5, -5.4); scene.add(glow);
    return { T, k, cr, rise, dust, glow };
  },
  update(t, { camera, actions: A }, { T, k, cr, rise, dust, glow }) {
    const D = dur(5), up = A.progress(t, 0.2, 1.4, A.ease.inOut), dis = A.progress(t, 2.4, 5.6, A.ease.inOut);
    k.setPose(A.addPose(A.blendPose(A.POSES.stand, { ...A.POSES.victory, head: [-0.35, 0, 0] }, up), A.idle(t, 0.5)));
    k.setExpression(dis > 0.3 ? 'happy' : 'neutral', false);
    W.setOpacity(k.root, 1 - dis);
    k.root.position.y = 4.15 + dis * 1.2;
    rise.update(t, { fall: -2.5, drift: 0.3 }); rise.points.material.opacity = Math.sin(Math.min(1, dis * 1.2) * Math.PI) * 0.9 + 0.05;
    cr.group.scale.setScalar(Math.max(0.01, A.progress(t, 2.8, 6.2, A.ease.out)));
    cr.update(t, 0.6 + dis * 1.2);
    glow.material.opacity = 0.2 + Math.sin(dis * Math.PI) * 0.6;
    T.glyphs.forEach((g) => { g.material.emissiveIntensity = 1 + dis * 2; });
    dust.update(t, { drift: 0.3 });
    const kk = A.progress(t, 0, D, A.ease.inOut);
    setCam(camera, L3(A, [3, 5.0, 16], [1.2, 6.8, 8.0], kk), L3(A, [0, 7.5, -6], [0, 9, -6], kk), A.lerp(42, 38, kk), t);
  },
};
