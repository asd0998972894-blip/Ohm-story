// Shared pieces for the "weakest class vs dragon" shots: HUD (subtitles + RPG UI), scan ring, XP stream,
// power spiral, weak-point reticle, fire breath, and a few sword poses.
import * as THREE from 'three';
import { createHud, createSubs, THAI_FONT } from '../../lib/hud.js';
import { createRpgUi } from '../../lib/rpg_ui.js';
import { setViews } from '../../lib/stage.js';
import { createParticles } from '../../lib/forms.js';
import { ease, clamp01 } from '../../lib/actions.js';

export const CYAN = 0x47d6ff;

// HUD on top of the 3D view: subtitles (low, small) + RPG UI. Call in setup().
export function hudFor(stage, camera, cues) {
  const hud = createHud(1080, 1920);
  setViews(stage, [{ camera }, { scene: hud.scene, camera: hud.camera, overlay: true, keepAspect: true }]);
  const subs = createSubs(hud, cues, { y: 190, size: 46 });
  const ui = createRpgUi(hud, camera);
  return { hud, subs, ui };
}

// point above an object's root (world)
export function above(obj, h, out = new THREE.Vector3()) { (obj.root || obj).getWorldPosition(out); out.y += h; return out; }

// a value that drops at time-dependent hp(t); the white trail follows ~0.5 s later
export const trail = (hpFn, t, lag = 0.5) => Math.max(hpFn(t), hpFn(Math.max(0, t - lag)));

// cue helpers
export const cue = (cues, id) => cues.find((c) => c.id === id);

// ---------------------------------------------------------------- analysis scan: a glowing ring + faint disc sweeping down
export function scanRing(scene, { color = CYAN, radius = 12 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), ...add }));
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.35), opacity: 0.5, ...add }));
  disc.rotation.x = -Math.PI / 2; g.add(disc);
  // vertical grid lines (wireframe cage) for the "hologram" feel
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.8), wireframe: true, opacity: 0.25, ...add }));
  g.add(cage);
  g.visible = false;
  return {
    // sweep from y0 down to y1 between t0 and t0+dur, centred at `center` (Vector3)
    update(t, { t0, dur = 1.2, y0 = 30, y1 = 0, center, r = radius, cageOn = 1 }) {
      const k = (t - t0) / dur; g.visible = k > -0.05 && k < 1.35;
      if (!g.visible) return;
      const kk = clamp01(k), fade = k > 1 ? 1 - (k - 1) / 0.35 : Math.min(1, (k + 0.05) / 0.15);
      const y = y0 + (y1 - y0) * ease.inOut(kk);
      ring.position.set(center.x, y, center.z); ring.scale.setScalar(r);
      disc.position.set(center.x, y, center.z); disc.scale.setScalar(r);
      ring.material.opacity = fade; disc.material.opacity = 0.45 * fade;
      const top = y0, h = Math.max(0.01, top - y);
      cage.position.set(center.x, y + h / 2, center.z); cage.scale.set(r, h, r); cage.material.opacity = 0.22 * fade * cageOn;
    },
  };
}

// ---------------------------------------------------------------- XP / energy stream flowing into a target
export function xpStream(scene, { count = 160, color = CYAN } = {}) {
  const P = createParticles(scene, count), c = new THREE.Color(), w = new THREE.Color(0xffffff);
  const seeds = Array.from({ length: count }, (_, i) => [(i * 0.618) % 1, Math.sin(i * 12.9898) * 43758.5453 % 1, Math.cos(i * 4.1) ]);
  return {
    // from/to: Vector3 (to can move); active between t0 and t1
    update(t, { t0, t1, from, to, spread = 6, size = 0.5 }) {
      for (let i = 0; i < count; i++) {
        const [ph, s2, s3] = seeds[i];
        const life = 1.1, age = ((t - t0) / life + ph) % 1, born = t - t0 - ph * life;
        if (t < t0 || born < 0 || t > t1 + life) { P.hide(i); continue; }
        if (t > t1 && born + (1 - age) * life < t - t1) { P.hide(i); continue; }
        const k = ease.in(age), sw = (1 - k) * spread;
        const x = from.x + (to.x - from.x) * k + Math.sin(s2 * 40 + t * 3) * sw;
        const y = from.y + (to.y - from.y) * k + Math.sin(Math.PI * k) * spread * 0.8 + Math.cos(s3 * 30) * sw * 0.5;
        const z = from.z + (to.z - from.z) * k + Math.cos(s2 * 40 + t * 2) * sw;
        c.set(color).lerp(w, i % 4 === 0 ? 0.6 : 0.1);
        P.set(i, x, y, z, size * (1 - 0.5 * k), Math.sin(Math.PI * age) * 0.95, c);
      }
      P.commit();
    },
  };
}

// ---------------------------------------------------------------- power-up spiral around a character
export function powerSpiral(scene, { count = 260, color = CYAN } = {}) {
  const P = createParticles(scene, count), c = new THREE.Color(), w = new THREE.Color(0xffffff);
  return {
    update(t, { k = 1, center, height = 9, radius = 3.2 }) {
      for (let i = 0; i < count; i++) {
        if (k <= 0.01) { P.hide(i); continue; }
        const ph = (i * 0.618034) % 1, age = (t * 0.55 + ph) % 1;
        const a = i * 2.399 + t * (3 + (i % 5) * 0.4) + age * 6;
        const rr = radius * (1.15 - age * 0.55) * (0.8 + 0.2 * Math.sin(i));
        c.set(color).lerp(w, i % 3 === 0 ? 0.65 : 0.05);
        P.set(i, center.x + Math.cos(a) * rr, center.y + age * height, center.z + Math.sin(a) * rr, 0.35 + (i % 4) * 0.08, Math.sin(Math.PI * age) * k, c);
      }
      P.commit();
    },
  };
}

// ---------------------------------------------------------------- fire breath (particles from mouth to a target)
export function fireBreath(scene, { count = 320 } = {}) {
  const P = createParticles(scene, count), c = new THREE.Color();
  const cols = [0xfff2b0, 0xffb020, 0xff5a10, 0xc02a10];
  return {
    update(t, { k = 0, from, to, spread = 5 }) {
      for (let i = 0; i < count; i++) {
        if (k <= 0.01) { P.hide(i); continue; }
        const ph = (i * 0.618034) % 1, age = (t * 2.2 + ph) % 1;
        const sd = i * 12.9898, sw = age * spread;
        const x = from.x + (to.x - from.x) * age + Math.sin(sd) * sw, y = from.y + (to.y - from.y) * age + Math.cos(sd * 1.7) * sw * 0.6 + age * age * 3;
        const z = from.z + (to.z - from.z) * age + Math.cos(sd) * sw;
        c.set(cols[Math.min(3, Math.floor(age * 4 + (i % 2) * 0.5))]);
        P.set(i, x, y, z, 1.0 + age * 5, (1 - age) * k, c);
      }
      P.commit();
    },
  };
}

// ---------------------------------------------------------------- weak-point reticle (2D, in the HUD)
export function reticle(hud, ui, { label = 'WEAK POINT', color = '#4fe3ff' } = {}) {
  const c = document.createElement('canvas'); c.width = 420; c.height = 470; const g = c.getContext('2d');
  const cx = 210, cy = 210, R = 150;
  g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = 16; g.lineWidth = 7;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4; g.setLineDash([18, 14]); g.beginPath(); g.arc(cx, cy, R * 0.7, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  g.lineWidth = 8; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 40), cy + Math.sin(a) * (R + 40)); g.lineTo(cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)); g.stroke(); }
  g.font = `bold 44px ${THAI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.shadowBlur = 0;
  g.strokeText(label, cx, 438); g.fillStyle = color; g.fillText(label, cx, 438);
  const item = hud.add(c, { z: 6, opacity: 0 });
  return {
    update(t, { t0, tOut = null, world, scale = 0.7 }) {
      if (t < t0 || (tOut !== null && t > tOut + 0.3)) { item.set({ opacity: 0 }); return; }
      const s = ui.toScreen(world), k = clamp01((t - t0) / 0.35), out = tOut !== null ? 1 - clamp01((t - tOut) / 0.3) : 1;
      item.set({ x: s.x, y: s.y - 40 * scale, opacity: k * out * (s.behind ? 0 : 1), scale: scale * (1.8 - 0.8 * ease.out(k)) * (1 + 0.03 * Math.sin(t * 8)), rot: t * 0.4 * (1 - k) });
    },
  };
}

// ---------------------------------------------------------------- sword poses (right hand)
export const SWORD = {
  windup: { torso: [0.05, 0.55, 0], shoulderR: [-2.5, 0, -0.5], elbowR: [-0.5, 0, 0], shoulderL: [-0.6, 0, 0.4], elbowL: [-1.2, 0, 0], hipL: [-0.3, 0, 0.1], kneeL: [0.3, 0, 0], hipsY: -0.15 },
  slash: { torso: [0.2, -0.6, 0], shoulderR: [-0.7, 0, -0.1], elbowR: [-0.1, 0, 0], shoulderL: [-0.3, 0, 0.5], elbowL: [-0.6, 0, 0], hipL: [-0.5, 0, 0.1], kneeL: [0.6, 0, 0], hipR: [0.4, 0, -0.1], hipsY: -0.3 },
  stab: { torso: [0.25, -0.2, 0], shoulderR: [-1.6, 0, -0.05], elbowR: [-0.05, 0, 0], shoulderL: [-0.4, 0, 0.7], elbowL: [-0.4, 0, 0], hipL: [-1.0, 0, 0.1], kneeL: [1.2, 0, 0], hipR: [0.5, 0, -0.1], kneeR: [0.6, 0, 0] },
  leap: { torso: [0.35, 0, 0], head: [-0.25, 0, 0], shoulderR: [-2.0, 0, -0.1], elbowR: [-0.2, 0, 0], shoulderL: [-0.2, 0, 1.0], elbowL: [-0.5, 0, 0], hipL: [-1.3, 0, 0.1], kneeL: [1.6, 0, 0], hipR: [-0.4, 0, -0.1], kneeR: [1.0, 0, 0] },
  dash: { torso: [0.45, 0, 0], head: [-0.35, 0, 0], shoulderR: [0.6, 0, -0.3], elbowR: [-0.4, 0, 0], shoulderL: [0.6, 0, 0.3], elbowL: [-0.4, 0, 0], hipL: [-0.9, 0, 0.1], kneeL: [1.2, 0, 0], hipR: [0.3, 0, -0.1], kneeR: [0.4, 0, 0], hipsY: -0.45 },
  land: { torso: [0.45, 0, 0], head: [-0.3, 0, 0], shoulderR: [-0.3, 0, -0.6], elbowR: [-0.3, 0, 0], shoulderL: [-0.2, 0, 0.9], hipL: [-1.2, 0, 0.15], kneeL: [1.7, 0, 0], hipR: [-0.6, 0, -0.15], kneeR: [1.5, 0, 0], footL: [-0.5, 0, 0], hipsY: -1.1 },
  laugh: { torso: [-0.18, 0, 0], head: [-0.3, 0, 0], shoulderL: [-0.6, 0.4, 0.3], elbowL: [-1.6, 0, 0], shoulderR: [-1.4, 0, -0.1], elbowR: [-0.1, 0, 0] },
  bellyLaugh: { torso: [0.25, 0, 0], head: [-0.1, 0, 0], shoulderL: [-0.5, 0.5, 0.2], elbowL: [-1.7, 0, 0], shoulderR: [-0.5, -0.5, -0.2], elbowR: [-1.7, 0, 0] },
  scared: { torso: [-0.15, 0, 0], head: [-0.4, 0, 0], shoulderL: [-1.2, 0, 0.5], elbowL: [-1.6, 0, 0], shoulderR: [-1.2, 0, -0.5], elbowR: [-1.6, 0, 0], hipsY: -0.1 },
  reach: { shoulderR: [-2.0, 0, -0.1], elbowR: [-0.1, 0, 0], head: [-0.3, 0, 0], torso: [-0.05, 0, 0] },
};
