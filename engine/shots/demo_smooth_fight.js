// Demo: continuous fight (no turns). Choreography in demo_smooth_fight_data.js, motion system in lib/brawl.js.
import * as THREE from 'three';
import { createArena, ARENA_TOP } from '../lib/arena.js';
import { createOhm } from '../lib/ohm.js';
import { createRival } from '../lib/rival.js';
import { brawlTrack, applyBrawl } from '../lib/brawl.js';
import * as F from '../lib/forms.js';
import { A as KA, B as KB, HITS, W } from './demo_smooth_fight_data.js';
const CB = 0x4ab8ff, cl = (x) => Math.max(0, Math.min(1, x));
export default {
  duration: W.duration, mood: 'sunset', bloom: 0.35,
  setup({ scene, stage, lights }) {
    const arena = createArena(scene, { pillars: 8 });
    lights.key.color.set(0xffd0a0); lights.key.intensity = 3.4; lights.key.position.set(-5, 13, 19); Object.assign(lights.key.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, far: 80 }); lights.key.shadow.camera.updateProjectionMatrix();
    lights.rim.color.set(0xb890ff); lights.rim.intensity = 2.4; lights.rim.position.set(9, 11, -13); lights.hemi.color.set(0xa8b0ff); lights.hemi.groundColor.set(0x5a4a40); lights.hemi.intensity = 2.0; stage.renderer.toneMappingExposure = 1.1;
    const men = [createOhm(), createRival()]; men.forEach((m) => scene.add(m.root));
    const flash = new THREE.PointLight(0xffffff, 0, 18, 1.4); scene.add(flash);
    const ring = HITS.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); return m; });
    return { arena, men, tracks: [brawlTrack(KA, { seed: 1 }), brawlTrack(KB, { seed: 2 })], aura: [F.createAura(scene, men[0], { count: 170 }), F.createAura(scene, men[1], { count: 170, seed: 5 })], trail: F.createParticles(scene, 480), spark: F.createParticles(scene, 900), dust: F.createParticles(scene, 260, { soft: true }), glow: F.glowSprite(0xffffff, 1), flash, ring, scene, orbs: [F.glowSprite(0xff7a20, 1), F.glowSprite(0x3ab0ff, 1)] };
  },
  update(t, { camera }, S) {
    const f = W.fight(t); S.arena.update(t); if (!S.glow.parent) S.scene.add(S.glow, ...S.orbs);
    // glowing smears behind fast fists and feet: sample the last moments of the move
    const v = new THREE.Vector3(), prev = {}, c = new THREE.Color(); let n = 0;
    for (let k = 11; k >= 0; k--) S.men.forEach((m, i) => {
      applyBrawl(m, S.tracks[i](Math.max(0, f - k * 0.0075)), ARENA_TOP); m.root.updateMatrixWorld(true);
      for (const j of ['handR', 'handL', 'footR', 'footL']) { const o = j[0] === 'h' ? F.handOf(m, j.slice(-1)) : m.joints[j]; o.localToWorld(v.set(0, -0.25, 0)); const id = i + j, p = prev[id]; const sp = p ? p.distanceTo(v) / 0.0075 : 0, a = cl((sp - 17) / 25) * (1 - k / 12) * 0.5; for (let q = 0; q < 5; q++) { const u = q / 5; if (p && a > 0.01) S.trail.set(n, p.x + (v.x - p.x) * u, p.y + (v.y - p.y) * u, p.z + (v.z - p.z) * u, 0.85 * (1 - k / 14), a, c.set(i ? CB : 0xff8a30)); else S.trail.hide(n % 480); n = (n + 1) % 480; } prev[id] = v.clone(); }
    });
    S.trail.commit();
    const st = S.tracks.map((q) => q(f));
    const lit = f > 4.95 ? 1 : cl((f - 3.2) / 0.3) * 0.5; S.aura[0].update(t, { fire: lit * (f > 8.3 ? cl(1 - (f - 8.3) / 0.7) * 0.8 : 0.8) }); S.aura[1].update(t, { water: f > 7.52 ? cl(1 - (f - 7.52) * 4) : cl((f - 4.98) / 0.15) * 0.8 });
    const hurt = (i, a) => HITS.some((h) => h[4] === 'hit' && f >= h[0] && f < h[0] + 0.22 && ((h[0] < 1.7 || (h[0] > 3 && h[0] < 4.6)) ? i === 1 : i === 0));
    S.men[0].setExpression(hurt(0) ? 'scared' : f > 8.8 ? 'happy' : 'angry', false); S.men[1].setExpression(hurt(1) || f > 7.52 ? (f > 8.3 ? 'sad' : 'surprised') : 'determined', f > 8.4);
    // contacts: flash, sparks, shock ring, dust
    let nn = 0, d = 0, best = null;
    HITS.forEach(([h, x, y, s, kind], q) => {
      const a = t - W.real(h) + (W.fight(t) === h ? 0 : 0), on = f >= h && a < 0.8, R = S.ring[q], g = kind === 'ground', col = kind === 'block' ? 0xbfe8ff : kind === 'final' || h === 3.44 ? 0xff8a2a : kind === 'boom' ? 0xffc890 : 0xffe0a0; R.visible = false; if (!on) return;
      const age = Math.max(0, a); if (age < 0.3) best = [x, y, s, age, col];
      if (age < 0.4 && s >= 0.8) { R.visible = true; R.position.set(x, g ? ARENA_TOP + 0.08 : y, g ? 0 : 0.6); R.rotation.set(g ? -Math.PI / 2 : 0, g ? 0 : 0.5, 0); R.scale.setScalar(0.4 + (1 - (1 - age / 0.4) ** 3) * 3.4 * s); R.material.color.set(col); R.material.opacity = (1 - age / 0.4) * 0.7; }
      const cnt = Math.round(38 * s + 12); for (let i = 0; i < cnt && nn < 900; i++) { const r1 = Math.sin(i * 91.7 + q * 13) * 0.5 + 0.5, r2 = Math.sin(i * 47.3 + q * 7) * 0.5 + 0.5, r3 = (i * 0.618) % 1, life = 0.22 + r1 * 0.4; if (age > life) { S.spark.hide(nn++); continue; } const an = r3 * 6.283, sp = (4 + r2 * 9) * (0.6 + s * 0.5), k = (1 - Math.exp(-age * 7)) / 7; S.spark.set(nn++, x + Math.cos(an) * sp * k, y + Math.abs(g ? 1 : 0) * 0.2 + Math.sin(an) * sp * k * (g ? 0.7 * Math.sign(Math.sin(an)) : 1) - age * age * 6, 0.7 + (r2 - 0.5) * sp * k, (0.16 + r1 * 0.2) * (1 - age / life), 1, c.set(col)); }
      if (g || kind === 'boom' || kind === 'final') for (let i = 0; i < 44 && d < 200; i++) { const r = (i * 0.618) % 1, an = r * 6.283, k = 1 - Math.exp(-age * 5); S.dust.set(d++, x + Math.cos(an) * k * 3 * s, (g ? ARENA_TOP + 0.4 : y * 0.8) + k * (i % 5) * 0.35, Math.sin(an) * k * 2.4 * s, 0.9 + k * 1.4, (1 - age / 0.8) * (g ? 0.28 : 0.13), c.set(0xd8c8c0)); }
    });
    while (nn < 900) S.spark.hide(nn++); S.spark.commit();
    st.forEach((q, i) => { for (let j = 0; j < 30; j++) { const back = (j / 30) * 0.3, o = S.tracks[i](Math.max(0, f - back)); if (o.skid > 0.1 && Math.abs(o.air) < 0.1) S.dust.set(200 + i * 30 + j, o.x + Math.cos(o.yaw) * 0.8, ARENA_TOP + 0.2 + back * 2.5, Math.sin(j * 7) * 0.8, 0.6 + back * 3, o.skid * (1 - back / 0.3) * 0.3, c.set(0xd8c8c0)); else S.dust.hide(200 + i * 30 + j); } }); while (d < 200) S.dust.hide(d++); S.dust.commit();
    S.glow.visible = !!best; S.flash.intensity = 0; if (best) { const [x, y, s, age, col] = best, k = cl(1 - age / 0.13); S.glow.position.set(x, y, 1); S.glow.scale.setScalar(1.5 + s * 2.2 + age * 10); S.glow.material.color.set(col); S.glow.material.opacity = k * 0.75; S.flash.position.set(x, y, 3); S.flash.color.set(col); S.flash.intensity = k * 14 * s; }
    // power shots thrown at each other
    S.orbs.forEach((o, i) => { const u = cl((f - 5.24) / 0.16), ch = cl((f - 5.0) / 0.2); o.visible = f > 5.0 && f < 5.41; o.position.set((i ? -7.2 : -1.8) + (i ? 1 : -1) * (1.7 * cl((f - 5.16) / 0.08) + 0.95 * u), 4.1, 0.2); o.scale.setScalar(1 + ch * 2.4 + u); });
    // camera: follows both, closer when they are close, slow orbit; averaged over a short window so it glides
    let mx = 0, my = 0, w = 0, cnt = 0; for (let k = -6; k <= 6; k++) { const q = W.fight(Math.max(0, t + k * 0.05)), a = S.tracks[0](q), b = S.tracks[1](q); mx += (a.x + b.x) / 2 - 0.65 * cl((q - 7.6) / 0.6) - 0.5 * cl((q - 3.4) / 0.2) * cl((4.9 - q) / 0.3); my += Math.max(0, (a.air + b.air) / 2); w += Math.min(9, Math.abs(a.x - b.x)) ; cnt++; } mx /= cnt; my /= cnt; w /= cnt;
    const slow = cl((f - 7.05) / 0.2) * cl((7.75 - f) / 0.2), dist = Math.min(15.2, 11.6 + w * 0.7) - slow * 2.8, yaw = 0.3 * Math.sin(f * 0.75 - 0.6) + slow * -0.3;
    let sx = 0, sy = 0; HITS.forEach(([h, , , s]) => { const a = t - W.real(h); if (f >= h && a < 0.45) { const k = (1 - Math.max(0, a) / 0.45) ** 2 * 0.2 * s; sx += Math.sin(t * 83 + h) * k; sy += Math.cos(t * 71 + h) * k; } });
    camera.fov = 54; camera.position.set(mx + Math.sin(yaw) * dist + sx, 4.0 + my * 0.7 - slow * 1.2 + sy, Math.cos(yaw) * dist); camera.lookAt(mx + sx * 0.5, 3.6 + my * 0.9 + sy * 0.5, 0); camera.updateProjectionMatrix();
  },
};
