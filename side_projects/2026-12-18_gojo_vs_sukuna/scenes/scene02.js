// Scene 2 (0:16–0:32): hand-to-hand. Every Sukuna hit is stopped by Infinity, Gojo counters with one punch,
// a wall-run battle up the building, Gojo blinks behind Sukuna and kicks him through the opposite building.
import { track, win, pulse, shakeAt, applyCam, hitstop } from '../lib/core.js';
import { P, GOJO, SUKUNA, drawActor, joints, runCycle, POCKET } from '../lib/stick.js';
import { GROUND, sky, moon, skyline, building, street, cracks, crater, snow, vignette } from '../lib/world.js';
import { shockwave, burst, flash, impactFrame, speedLines, dashLines, debris, shards, dust, slamText, infinityRipple } from '../lib/fx.js';

export const duration = 16;
const T = hitstop([{ t: 7.8, d: 0.12 }, { t: 10.5, d: 0.08 }, { t: 13.35, d: 0.12 }, { t: 13.72, d: 0.06 }]);

const A = { x: -120, w: 500, top: 720, seed: 4, col: '#1c1a31' };
const B = { x: 700, w: 520, top: 640, seed: 8, col: '#211d36' };
const HALF = -Math.PI / 2;
const STAND_Y = GROUND - 82;

// ---------------- Sukuna
const sk = [
  { t: 0, x: 705, y: GROUND + 8 - 82, f: -1, rot: 0, ...P('armsWide', { hd: -0.5 }) },
  { t: 1.4, ...P('idle', { hd: -0.3 }) },
  { t: 1.85, x: 700, y: GROUND - 48, ...P('crouch') },
  { t: 2.1, ease: 'snap', x: 600, y: STAND_Y, ...P('guard') },
];
// flurry 1: 8 alternating punches, each stopped by Infinity
const FLURRY1 = [], FLURRY2 = [];
for (let i = 0; i < 8; i++) {
  const ti = 2.25 + i * 0.26; FLURRY1.push(ti);
  const pose = i % 2 ? P('punch', { aF: 0.5, eF: 2.1, aB: 1.57 + (i % 3 - 1) * 0.25, eB: 0, lean: 0.4 }) : P('punch', { aF: 1.57 + (i % 3 - 1) * 0.25 });
  sk.push({ t: ti, ease: 'snap', x: 598, ...pose }, { t: ti + 0.13, ease: 'io', x: 603, ...P('guard') });
}
sk.push(
  { t: 4.45, ease: 'snap', x: 600, y: STAND_Y + 6, ...P('kick', { lean: -0.35 }) },
  { t: 4.85, x: 604, y: STAND_Y, ...P('guard') },
  { t: 5.3, ease: 'io', arc: 170, x: 690, y: GROUND - 48, rot: -6.283, ...P('crouch') },
  { t: 5.32, ease: 'step', rot: 0 },
  { t: 5.62, ease: 'in', x: 590, y: STAND_Y - 90, ...P('kick', { lF: 1.5, kF: -2.1, aF: 1.2, eF: 1.6, lean: 0.3 }) },
  { t: 5.85, ease: 'out', x: 600, y: STAND_Y, ...P('guard') },
);
for (let i = 0; i < 6; i++) {
  const ti = 5.95 + i * 0.24; FLURRY2.push(ti);
  const pose = i % 2 ? P('punch', { aF: 0.5, eF: 2.1, aB: 1.4 + (i % 3) * 0.15, eB: 0, lean: 0.45 }) : P('punch', { aF: 1.45 + (i % 3) * 0.15, lean: 0.45 });
  sk.push({ t: ti, ease: 'snap', x: 596, ...pose }, { t: ti + 0.12, ease: 'io', x: 602, ...P('guard') });
}
sk.push(
  { t: 7.55, x: 602, y: STAND_Y, ...P('guard', { lean: 0.3 }) },
  { t: 7.82, ease: 'snap', x: 615, y: STAND_Y - 20, ...P('hurt', { lean: 0.9, hd: 0.6, aF: -0.6, aB: -0.9 }) },
  { t: 8.05, ease: 'out', x: 662, y: 1420, ...P('hurt') },
  { t: 8.2, x: 664, y: 1415, ...P('hurt', { lean: -0.2 }) },
  { t: 8.4, ease: 'out', f: 1, x: 648, y: 1395, rot: HALF, ...P('idle', { lean: 0.35 }) },
  { t: 10.0, ease: 'lin', x: 648, y: 1150, rot: HALF },
  { t: 10.2, ease: 'snap', f: -1, x: 600, y: 1090, rot: 0, ...P('punch', { aF: 1.75 }) },
  { t: 10.48, x: 598, y: 1092, ...P('punch', { aF: 1.75 }) },
  { t: 10.55, ease: 'snap', x: 625, y: 1070, ...P('hurt') },
  { t: 10.72, ease: 'out', x: 662, y: 1020, ...P('hurt') },
  { t: 10.85, x: 664, y: 1018, ...P('hurt', { lean: -0.2 }) },
  { t: 11.0, ease: 'out', f: 1, x: 648, y: 1000, rot: HALF, ...P('idle', { lean: 0.35 }) },
  { t: 12.8, ease: 'lin', x: 648, y: 770, rot: HALF },
  { t: 12.95, ease: 'out', f: -1, x: 590, y: 735, rot: 0, ...P('windup', { aF: 2.9, eF: 0.4, aB: 2.7, eB: 0.4, lean: -0.2 }) },
  { t: 13.12, ease: 'in', x: 535, y: 800, ...P('punch', { aF: 0.9, eF: 0, aB: 0.9, eB: 0, lean: 0.8 }) },
  { t: 13.34, ease: 'out', x: 522, y: 850, ...P('guard', { lean: 0.6 }) },
  { t: 13.4, ease: 'snap', x: 500, y: 865, rot: 0.5, ...P('hurt') },
  { t: 13.72, ease: 'in', x: 350, y: 895, rot: 0.9, ...P('sprawl') },
  { t: 16, x: 330, y: 895 },
);
const sukT = track(sk);
const RUNS = [[8.4, 10.0], [11.0, 12.8]];
const sukPose = (tt) => {
  const p = sukT(tt);
  for (const [a, b] of RUNS) if (tt > a && tt < b) Object.assign(p, runCycle((tt - a) * 17, 1), { rot: HALF, f: 1 });
  return p;
};
const sukState = (tt) => ({ eyes: 0.8, aura: 0.55 + 0.25 * pulse(tt, 5.5, 5.6, 7.4, 7.6), grin: tt < 2.3 ? 1 : 0.4, alpha: tt > 13.74 ? 0 : 1 });

// ---------------- Gojo
const gojoT = track([
  { t: 0, x: 478, y: 432, f: 1, rot: 0, ...P('crossed') },
  { t: 0.5, x: 476, y: 470, ...P('float') },
  { t: 1.6, ease: 'io', x: 470, y: STAND_Y, ...POCKET },
  { t: 3.0, ...POCKET, hd: 0.12 },
  { t: 4.45, ...POCKET, hd: -0.05 },
  { t: 6.2, ...POCKET, hd: -0.25, lean: -0.12 },
  { t: 7.3, ...POCKET, hd: 0 },
  { t: 7.6, x: 482, ...P('guard') },
  { t: 7.8, ease: 'snap', x: 515, ...P('punch', { lean: 0.45 }) },
  { t: 8.15, ease: 'out', x: 512, ...P('idle') },
  { t: 8.6, ease: 'io', x: 515, y: 1390, ...P('float') },
  { t: 10.0, ease: 'lin', x: 510, y: 1130 },
  { t: 10.3, x: 508, y: 1128, ...P('float', { hd: -0.1 }) },
  { t: 10.5, ease: 'snap', x: 520, y: 1112, ...P('kick') },
  { t: 10.8, ease: 'out', x: 505, y: 1100, ...P('float') },
  { t: 12.8, ease: 'lin', x: 500, y: 800 },
  { t: 12.97, x: 500, y: 790 },
  { t: 13.2, ease: 'step', f: -1, x: 595, y: 765, rot: -0.3, ...P('windup') },
  { t: 13.35, ease: 'snap', x: 590, y: 770, rot: 0.5, ...P('kick') },
  { t: 13.8, ease: 'out', x: 560, y: 800, rot: 0, ...P('float') },
  { t: 15.2, x: 555, y: 805, ...P('crossed') },
  { t: 16, x: 553, y: 806 },
]);
const gojoPose = (tt) => { const p = gojoT(tt); if (tt < 0.6 || tt > 8.4) p.y += Math.sin(tt * 2.6) * 5; return p; };
const gojoState = (tt) => ({ eyes: 1, aura: 0.6 + 0.4 * pulse(tt, 7.6, 7.7, 8.0, 8.3), alpha: tt > 12.98 && tt < 13.2 ? 0 : 1 });

// ---------------- camera (animation time)
const camT = track([
  { t: 0, x: 600, y: 1040, z: 0.95, r: 0 },
  { t: 1.6, x: 545, y: 1440, z: 1.4, r: 0 },
  { t: 2.2, x: 540, y: 1480, z: 1.7, r: 0 },
  { t: 4.3, ease: 'lin', x: 545, y: 1485, z: 1.9, r: 0.02 },
  { t: 4.47, ease: 'snap', x: 530, y: 1495, z: 2.2, r: -0.03 },
  { t: 5.0, x: 590, y: 1470, z: 1.45, r: 0 },
  { t: 5.7, ease: 'step', x: 500, y: 1480, z: 2.7, r: 0.03 },
  { t: 7.45, ease: 'lin', x: 502, y: 1478, z: 2.95, r: 0.02 },
  { t: 7.5, ease: 'step', x: 560, y: 1460, z: 1.55, r: 0 },
  { t: 7.82, ease: 'snap', x: 585, y: 1450, z: 1.8, r: 0.03 },
  { t: 8.3, x: 610, y: 1380, z: 1.3, r: 0 },
  { t: 10.0, ease: 'lin', x: 585, y: 1150, z: 1.3, r: 0 },
  { t: 10.5, x: 590, y: 1080, z: 1.5, r: -0.02 },
  { t: 11.0, x: 580, y: 1020, z: 1.25, r: 0 },
  { t: 12.8, ease: 'lin', x: 565, y: 800, z: 1.25, r: 0 },
  { t: 13.15, x: 555, y: 790, z: 1.4, r: 0 },
  { t: 13.36, ease: 'snap', x: 525, y: 820, z: 1.7, r: 0.04 },
  { t: 13.85, ease: 'out', x: 450, y: 860, z: 1.1, r: 0 },
  { t: 16, ease: 'io', x: 420, y: 865, z: 1.45, r: 0 },
]);
// shakes in REAL time
const R = (tt) => { let t = tt; for (const h of [[7.8, 0.12], [10.5, 0.08], [13.35, 0.12], [13.72, 0.06]]) if (tt > h[0]) t += h[1]; return t; };
const shakes = [
  ...FLURRY1.map((x) => ({ t: R(x), amp: 6, dur: 0.15 })), { t: R(4.45), amp: 22, dur: 0.35 }, ...FLURRY2.map((x) => ({ t: R(x), amp: 7, dur: 0.15 })),
  { t: R(7.8), amp: 60, dur: 0.7 }, { t: R(8.05), amp: 45, dur: 0.6 }, { t: R(10.5), amp: 35, dur: 0.4 }, { t: R(10.72), amp: 40, dur: 0.5 },
  { t: R(13.35), amp: 55, dur: 0.5 }, { t: R(13.72), amp: 80, dur: 1.0 },
];

const ripples = [...FLURRY1.map((t, i) => [t, 512, 1500 + (i % 3 - 1) * 18]), [4.45, 515, 1530], [5.62, 520, 1470], ...FLURRY2.map((t, i) => [t, 513, 1505 - (i % 3) * 14]), [10.2, 520, 1028]];
const PRE = { t: -100 }; // scene-1 damage already there
const STEPS1 = [], STEPS2 = [];
for (let t = 8.5; t < 10; t += 0.185) STEPS1.push(t);
for (let t = 11.1; t < 12.8; t += 0.185) STEPS2.push(t);

function world(ctx, t, tt, cam, W, H) {
  sky(ctx, W, H, cam);
  ctx.save(); applyCam(ctx, cam, W, H);
  moon(ctx, cam); skyline(ctx, cam, tt); street(ctx, tt);
  building(ctx, A, tt, [{ ...PRE, x: 380, y: 420, r: 460 }, { t: 13.72, x: 345, y: 885, r: 160 }], [{ t: 13.72, x: 345, y: 885, r: 75, seed: 41 }]);
  building(ctx, B, tt, [{ ...PRE, x: 700, y: 400, r: 460 }, { t: 8.05, x: 720, y: 1410, r: 110 }, { t: 10.72, x: 720, y: 1010, r: 110 }],
    [{ t: 8.05, x: 722, y: 1415, r: 52, seed: 42 }, { t: 10.72, x: 722, y: 1015, r: 52, seed: 43 }]);
  cracks(ctx, 860, B.top, 31, 140, 1, { dir: 0, spread: 6.3, flat: 0.12, n: 7 });
  cracks(ctx, 705, GROUND + 4, 57, 520, 1, { dir: 0, spread: 6.3, flat: 0.08, n: 10, glow: 'rgba(255,60,80,0.6)' });
  crater(ctx, 705, GROUND + 2, 120, 61, 100, 0);
  if (tt > 8.05) cracks(ctx, 712, 1415, 71, 110, win(tt, 8.05, 8.3), { n: 8, glow: 'rgba(255,60,80,0.45)' });
  if (tt > 10.72) cracks(ctx, 712, 1015, 72, 110, win(tt, 10.72, 10.95), { n: 8, glow: 'rgba(255,60,80,0.45)' });
  if (tt > 13.72) cracks(ctx, 345, 885, 73, 150, win(tt, 13.72, 14.0), { n: 10, glow: 'rgba(255,60,80,0.5)' });
  // Sukuna's eyes in the dark hole
  const eg = win(tt, 14.9, 15.4);
  if (eg > 0) {
    ctx.save(); const g = ctx.createRadialGradient(345, 885, 0, 345, 885, 80); g.addColorStop(0, `rgba(255,40,70,${0.45 * eg})`); g.addColorStop(1, 'rgba(255,40,70,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(345, 885, 80, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = '#ff2a48'; ctx.shadowBlur = 20; ctx.fillStyle = `rgba(255,60,80,${eg})`;
    for (const dx of [-11, 11]) { ctx.beginPath(); ctx.ellipse(345 + dx, 878, 6, 3.5, dx > 0 ? -0.25 : 0.25, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  dust(ctx, 470, GROUND, tt, 1.55, { r: 30, n: 8, speed: 160, life: 1.0 });

  drawActor(ctx, sukPose, SUKUNA, sukState, tt, { trailMin: 700 });
  drawActor(ctx, gojoPose, GOJO, gojoState, tt, { trailMin: 700 });

  for (const [t0, x, y] of ripples) infinityRipple(ctx, x, y, tt, t0, { r: 70 });
  // gut punch -> wall
  burst(ctx, 605, 1500, tt, 7.8, { r: 260, dur: 0.25, seed: 5, col: '#bfe9ff' });
  shockwave(ctx, 605, 1500, tt, 7.8, { r: 420, dur: 0.45, col: '#43c6ff', w: 22 });
  for (const [t0, y, sd] of [[8.05, 1415, 31], [10.72, 1015, 32]]) {
    burst(ctx, 705, y, tt, t0, { r: 200, dur: 0.22, seed: sd, col: '#ffd0d8' });
    debris(ctx, 705, y, tt, t0, { n: 22, speed: 800, dir: Math.PI, spread: 2.2, size: 14, floor: GROUND + 10, seed: sd, life: 2.2 });
    dust(ctx, 700, y, tt, t0, { r: 50, n: 10, speed: 200, life: 1.4 });
  }
  for (const s of [...STEPS1, ...STEPS2]) dust(ctx, 700, sukPose(s).y + 10, tt, s, { r: 14, n: 4, speed: 60, life: 0.5, seed: (s * 100) | 0 });
  // wall kick
  burst(ctx, 600, 1095, tt, 10.5, { r: 220, dur: 0.22, seed: 15, col: '#bfe9ff' });
  // blink
  shockwave(ctx, 500, 760, tt, 12.98, { r: 120, dur: 0.3, col: '#43c6ff', w: 10 });
  shockwave(ctx, 595, 735, tt, 13.2, { r: 140, dur: 0.3, col: '#43c6ff', w: 10 });
  // final kick + crash into building A
  burst(ctx, 515, 820, tt, 13.35, { r: 300, dur: 0.28, seed: 19, col: '#bfe9ff' });
  shockwave(ctx, 515, 820, tt, 13.35, { r: 500, dur: 0.5, col: '#43c6ff', w: 24 });
  burst(ctx, 350, 885, tt, 13.72, { r: 330, dur: 0.3, seed: 23, col: '#ffd0d8' });
  shockwave(ctx, 350, 885, tt, 13.72, { r: 700, dur: 0.7, w: 30 });
  shards(ctx, 360, 885, tt, 13.74, { seed: 8, dir: -0.3, spread: 2.4, speed: 1000, floor: GROUND + 10 });
  debris(ctx, 360, 885, tt, 13.74, { n: 30, speed: 900, dir: -0.2, spread: 2.0, size: 18, floor: GROUND + 10, seed: 44, life: 2.4 });
  dust(ctx, 360, 890, tt, 13.78, { r: 80, n: 14, speed: 260, life: 2.2 });
  ctx.restore();
}

export function render(ctx, t, W, H) {
  const tt = T(t);
  const c = camT(tt), s = shakeAt(t, shakes);
  const cam = { x: c.x + s.x / c.z, y: c.y + s.y / c.z, z: c.z, r: c.r + s.r };
  world(ctx, t, tt, cam, W, H);
  dashLines(ctx, W, H, tt, 0.6 * (pulse(tt, 2.1, 2.3, 4.3, 4.5) + pulse(tt, 5.8, 5.95, 7.3, 7.5)), -1);
  speedLines(ctx, W, H, W / 2, H / 2, tt, pulse(tt, 7.8, 7.82, 8.0, 8.1));
  speedLines(ctx, W, H, W / 2, H / 2, tt, 0.6 * (pulse(tt, 8.4, 8.6, 9.8, 10.0) + pulse(tt, 11.0, 11.2, 12.6, 12.8)), '255,200,210');
  speedLines(ctx, W, H, W * 0.45, H * 0.5, tt, pulse(tt, 13.35, 13.4, 13.65, 13.72));
  slamText(ctx, 'INFINITY', W / 2, 360, tt, 4.47, { until: 5.4, size: 150, col: '#c9f1ff', glow: '#43c6ff', rot: -0.06 });
  flash(ctx, W, H, tt, 7.8, 0.2, '200,240,255');
  flash(ctx, W, H, tt, 13.72, 0.2);
  const gy = (GROUND - cam.y) * cam.z + H / 2;
  snow(ctx, W, H, t, 1, gy);
  vignette(ctx, W, H, 0.55);
  impactFrame(ctx, W, H, tt, 7.8, 0.08);
  impactFrame(ctx, W, H, tt, 13.35, 0.08);
}
