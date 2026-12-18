// Scene 1 (0:00–0:16): night Shinjuku. Gojo removes the blindfold, Sukuna's aura flares, title, mid-air clash,
// Gojo kicks Sukuna into the street, Sukuna rises from the crater grinning.
import { track, win, pulse, shakeAt, applyCam, clamp } from '../lib/core.js';
import { P, GOJO, SUKUNA, drawActor, joints } from '../lib/stick.js';
import { GROUND, sky, moon, skyline, building, street, cracks, crater, snow, vignette } from '../lib/world.js';
import { shockwave, burst, flash, impactFrame, speedLines, debris, shards, dust, sparks, slamText } from '../lib/fx.js';

export const duration = 16;

const A = { x: -120, w: 500, top: 720, seed: 4, col: '#1c1a31' };
const B = { x: 700, w: 520, top: 640, seed: 8, col: '#211d36' };
const gF = A.top - 14, sF = B.top - 14; // feet heights on each roof
const HIT = 11.15, KICK = 12.45, LAND = 12.85;
const CLASH = [545, 379];

const gojoT = track([
  { t: 0, x: 230, y: gF - 82, f: 1, ...P('idle') },
  { t: 2.6, ...P('idle') },
  { t: 3.0, ...P('idle', { aF: 2.6, eF: 1.7, hd: 0.05 }) },
  { t: 3.45, ...P('idle', { aF: 2.75, eF: 1.5, hd: 0.0 }) },
  { t: 3.6, ease: 'snap', ...P('idle', { aF: 1.1, eF: 0.2, hd: -0.12 }) },
  { t: 5.4, ...P('idle', { aF: 0.35, eF: 0.4, hd: -0.05 }) },
  { t: 8.3, ...P('guard') },
  { t: 10.2, ...P('guard') },
  { t: 10.55, y: gF - 48, ...P('crouch') },
  { t: 10.8, ease: 'out', x: 330, y: 540, ...P('leap') },
  { t: HIT, ease: 'in', x: 455, y: 445, ...P('punch') },
  { t: 11.6, ease: 'lin', x: 449, y: 446, ...P('punch', { lean: 0.42 }) },
  { t: 12.1, ease: 'lin', x: 452, y: 444, ...P('punch', { lean: 0.38 }) },
  { t: 12.28, ease: 'out', x: 480, y: 360, rot: -0.6, ...P('windup') },
  { t: KICK, ease: 'snap', x: 560, y: 352, rot: 0.9, ...P('kick') },
  { t: 13.1, ease: 'out', x: 500, y: 420, rot: 0, ...P('float') },
  { t: 14.2, x: 480, y: 430, rot: 0, ...P('crossed') },
  { t: 16, x: 478, y: 432, rot: 0, ...P('crossed') },
]);
const gojoPose = (t) => { const p = gojoT(t); if (t > 12.9) p.y += Math.sin(t * 2.6) * 6 * win(t, 12.9, 13.4); return p; };
const gojoState = (t) => ({ blindfold: t < 3.55, eyes: win(t, 3.55, 3.95), aura: 0.25 + 0.75 * win(t, 3.8, 4.5), grin: 0 });

const sukT = track([
  { t: 0, x: 860, y: sF - 82, f: -1, ...P('idle', { hd: 0.3, lean: 0.15 }) },
  { t: 5.9, ...P('idle', { hd: 0.35, lean: 0.15 }) },
  { t: 6.5, ...P('idle', { hd: -0.4, lean: -0.05 }) },
  { t: 6.9, ...P('idle', { hd: 0.15, lean: 0.1 }) },
  { t: 7.3, ease: 'snap', ...P('armsWide') },
  { t: 8.3, ...P('guard') },
  { t: 10.2, ...P('guard') },
  { t: 10.55, y: sF - 48, ...P('crouch') },
  { t: 10.8, ease: 'out', x: 760, y: 500, ...P('leap') },
  { t: HIT, ease: 'in', x: 635, y: 445, ...P('punch') },
  { t: 11.6, ease: 'lin', x: 641, y: 444, ...P('punch', { lean: 0.42 }) },
  { t: 12.1, ease: 'lin', x: 637, y: 446, ...P('punch', { lean: 0.38 }) },
  { t: KICK - 0.02, x: 634, y: 446, ...P('guard') },
  { t: KICK + 0.07, ease: 'snap', x: 652, y: 500, rot: -0.7, ...P('hurt') },
  { t: LAND, ease: 'in', x: 705, y: GROUND - 12, rot: -0.2, ...P('sprawl') },
  { t: 13.9, x: 705, y: GROUND - 8, rot: -0.2, ...P('sprawl') },
  { t: 14.5, x: 705, y: GROUND + 8 - 48, rot: 0, ...P('crouch') },
  { t: 15.1, x: 705, y: GROUND + 8 - 82, rot: 0, ...P('idle', { hd: -0.45, lean: -0.1 }) },
  { t: 16, x: 705, y: GROUND + 8 - 82, rot: 0, ...P('armsWide', { hd: -0.5 }) },
]);
const sukState = (t) => ({ eyes: 0.8, aura: 0.3 + 0.7 * win(t, 7.25, 7.4) - 0.3 * win(t, 8.3, 9), grin: Math.max(win(t, 6.1, 6.5) * (1 - win(t, 10.5, 10.7)), win(t, 14.8, 15.2)) });

const camT = track([
  { t: 0, x: 540, y: -260, z: 1.0, r: 0 },
  { t: 2.55, x: 540, y: 820, z: 1.0, r: 0 },
  { t: 2.6, ease: 'step', x: 255, y: 595, z: 2.3, r: 0.02 },
  { t: 5.6, ease: 'lin', x: 250, y: 585, z: 2.75, r: 0 },
  { t: 5.65, ease: 'step', x: 840, y: 515, z: 2.4, r: 0 },
  { t: 8.4, ease: 'lin', x: 845, y: 505, z: 2.85, r: -0.04 },
  { t: 10.2, ease: 'step', x: 540, y: 600, z: 1.05, r: 0 },
  { t: 10.95, ease: 'in', x: 545, y: 460, z: 1.3, r: 0 },
  { t: HIT, ease: 'snap', x: 545, y: 400, z: 1.65, r: 0.03 },
  { t: 12.1, ease: 'lin', x: 550, y: 410, z: 1.5, r: 0 },
  { t: KICK, ease: 'io', x: 600, y: 420, z: 1.3, r: -0.03 },
  { t: 13.0, ease: 'io', x: 660, y: 1250, z: 0.95, r: 0 },
  { t: 13.9, ease: 'io', x: 690, y: 1380, z: 1.15, r: 0 },
  { t: 16, ease: 'io', x: 600, y: 1040, z: 0.95, r: 0 },
]);
const shakes = [
  { t: 7.3, amp: 22, dur: 0.6 }, { t: 8.55, amp: 18, dur: 0.3 }, { t: 8.85, amp: 18, dur: 0.3 }, { t: 9.2, amp: 35, dur: 0.5 },
  { t: HIT, amp: 70, dur: 1.0 }, { t: 11.3, amp: 8, dur: 0.9 }, { t: KICK, amp: 40, dur: 0.4 }, { t: LAND, amp: 85, dur: 1.1 },
];

function world(ctx, t, cam, W, H) {
  sky(ctx, W, H, cam);
  ctx.save(); applyCam(ctx, cam, W, H);
  moon(ctx, cam); skyline(ctx, cam, t); street(ctx, t);
  building(ctx, A, t, [{ t: HIT + 0.02, x: 380, y: 420, r: 460 }]);
  building(ctx, B, t, [{ t: HIT + 0.02, x: 700, y: 400, r: 460 }]);
  // Sukuna's aura cracks the roof
  if (t > 7.3) cracks(ctx, 860, sF + 14, 31, 140, win(t, 7.3, 7.6), { dir: 0, spread: 6.3, flat: 0.12, n: 7 });
  // street impact
  if (t > LAND) cracks(ctx, 705, GROUND + 4, 57, 520, win(t, LAND, LAND + 0.35), { dir: 0, spread: 6.3, flat: 0.08, n: 10, glow: 'rgba(255,60,80,0.6)' });
  crater(ctx, 705, GROUND + 2, 120, 61, t, LAND);

  // blindfold drifting away
  if (t > 3.55 && t < 6) {
    const h = joints(gojoPose(3.55)).head, d = t - 3.55;
    ctx.save(); ctx.translate(h[0] + 60 * d + Math.sin(d * 5) * 14, h[1] + 70 * d); ctx.rotate(Math.sin(d * 4) * 0.8);
    ctx.fillStyle = '#2b3150'; ctx.fillRect(-18, -4, 36, 8); ctx.restore();
  }
  // Sukuna aura burst ring on the roof
  shockwave(ctx, 860, sF, t, 7.3, { r: 260, col: '#ff2a48', flat: 0.25, w: 20, dur: 0.6 });
  dust(ctx, 860, sF, t, 7.3, { r: 40, n: 10, speed: 200, life: 1.4, col: '#4a2633' });

  // characters
  drawActor(ctx, sukT, SUKUNA, sukState, t);
  drawActor(ctx, gojoPose, GOJO, gojoState, t);

  // clash effects
  burst(ctx, CLASH[0], CLASH[1], t, HIT, { r: 300, dur: 0.3 });
  shockwave(ctx, CLASH[0], CLASH[1], t, HIT, { r: 900, dur: 0.7, w: 40 });
  shockwave(ctx, CLASH[0], CLASH[1], t, HIT + 0.08, { r: 650, dur: 0.6, col: '#43c6ff', w: 18 });
  shockwave(ctx, CLASH[0], CLASH[1], t, HIT + 0.12, { r: 600, dur: 0.6, col: '#ff2a48', w: 18 });
  if (t > HIT && t < 12.15) sparks(ctx, CLASH[0], CLASH[1], t, 0.7 + 0.3 * Math.sin(t * 40), undefined, 160);
  shards(ctx, 380, 420, t, HIT + 0.03, { seed: 3, dir: Math.PI, spread: 2.6, speed: 900 });
  shards(ctx, 700, 400, t, HIT + 0.03, { seed: 4, dir: 0, spread: 2.6, speed: 900 });
  // kick
  burst(ctx, 640, 410, t, KICK, { r: 200, dur: 0.22, seed: 9, col: '#bfe9ff' });
  shockwave(ctx, 640, 410, t, KICK, { r: 300, dur: 0.35, col: '#43c6ff', w: 16 });
  // landing
  burst(ctx, 705, GROUND, t, LAND, { r: 380, dur: 0.3, seed: 12, col: '#ffd0d8' });
  shockwave(ctx, 705, GROUND, t, LAND, { r: 900, dur: 0.8, flat: 0.18, w: 36 });
  debris(ctx, 705, GROUND, t, LAND, { n: 34, speed: 1300, spread: 1.9, size: 22, floor: GROUND + 10, seed: 21, life: 2.6 });
  dust(ctx, 705, GROUND, t, LAND + 0.05, { r: 110, n: 18, speed: 420, life: 2.8 });
  ctx.restore();
}


function splitTitle(ctx, t, W, H) {
  // two diagonal panels: Gojo top-left, Sukuna bottom-right
  const tilt = 160;
  const panel = (poly, cam) => { ctx.save(); ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); world(ctx, t, cam, W, H); ctx.restore(); };
  const u = win(t, 8.4, 10.2);
  const gh = joints(gojoPose(t)).head, sh = joints(sukT(t)).head;
  const z1 = 2.6 + 0.3 * u, z2 = 2.6 + 0.3 * u;
  const focus = (h, sx, sy, z) => ({ x: h[0] + (W / 2 - sx) / z, y: h[1] + (H / 2 - sy) / z, z, r: 0 });
  const sh1 = shakeAt(t, shakes);
  panel([[0, 0], [W, 0], [W, H / 2 - tilt], [0, H / 2 + tilt]], focus(gh, 330 + sh1.x, 640 + sh1.y, z1));
  panel([[0, H / 2 + tilt], [W, H / 2 - tilt], [W, H], [0, H]], focus(sh, 760 + sh1.x, 1330 + sh1.y, z2));
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#fff'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.moveTo(0, H / 2 + tilt); ctx.lineTo(W, H / 2 - tilt); ctx.stroke(); ctx.restore();
  slamText(ctx, 'GOJO', 700, 330, t, 8.55, { size: 190, col: '#bfeaff', glow: '#43c6ff', rot: -0.08 });
  slamText(ctx, 'SUKUNA', 380, 1640, t, 8.85, { size: 170, col: '#ffc2cf', glow: '#ff2a48', rot: -0.08 });
  slamText(ctx, 'VS', W / 2, H / 2, t, 9.2, { size: 230, col: '#ffffff', glow: '#c99bff', rot: -0.15 });
  flash(ctx, W, H, t, 9.2, 0.18);
}

export function render(ctx, t, W, H) {
  if (t >= 8.4 && t < 10.2) {
    splitTitle(ctx, t, W, H);
  } else {
    const c = camT(t), s = shakeAt(t, shakes);
    world(ctx, t, { x: c.x + s.x / c.z, y: c.y + s.y / c.z, z: c.z, r: c.r + s.r }, W, H);
  }
  // screen-space effects
  speedLines(ctx, W, H, W / 2, H / 2, t, pulse(t, 10.55, 10.7, 11.05, HIT));
  speedLines(ctx, W, H, W / 2, H * 0.45, t, pulse(t, KICK, KICK + 0.05, LAND - 0.1, LAND), '255,220,230');
  speedLines(ctx, W, H, W / 2, H / 2, t, 0.5 * pulse(t, 7.28, 7.32, 7.6, 7.9), '255,90,110');
  flash(ctx, W, H, t, 3.6, 0.25, '120,220,255');
  flash(ctx, W, H, t, HIT, 0.25);
  flash(ctx, W, H, t, LAND, 0.2, '255,230,230');
  // snow falls only above the ground line (ground is solid)
  let gy = H;
  if (!(t >= 8.4 && t < 10.2)) { const c = camT(t), sh = shakeAt(t, shakes); gy = (GROUND - (c.y + sh.y / c.z)) * c.z + H / 2; }
  snow(ctx, W, H, t, 1, gy);
  vignette(ctx, W, H, 0.55);
  impactFrame(ctx, W, H, t, HIT + 0.01, 0.07);
  impactFrame(ctx, W, H, t, LAND + 0.01, 0.05);
  // fade in from black
  if (t < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
}
