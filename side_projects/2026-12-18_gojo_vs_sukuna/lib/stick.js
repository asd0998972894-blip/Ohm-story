// Stickman rig: pose -> joint positions (forward kinematics) -> manga-style drawing with aura and motion trails.
// Pose fields (radians; limb angles measured from straight down, positive = toward the facing side):
//   x,y  hip position (world px)   f  facing (1 right, -1 left)   s  scale   rot  whole-body spin around hip
//   lean torso tilt forward   hd head tilt   aF/eF aB/eB front/back arm (shoulder, elbow bend)
//   lF/kF lB/kB front/back leg (hip, knee bend; negative knee = shin swings back)
export const DIM = { torso: 62, neck: 10, head: 17, up: 36, fore: 34, thigh: 42, shin: 42, lw: 10 };
export const STAND = DIM.thigh + DIM.shin - 2; // hip height above feet when standing

export const POSE = {
  idle: { lean: 0.05, hd: 0, aF: 0.25, eF: 0.5, aB: -0.2, eB: 0.4, lF: 0.18, kF: -0.1, lB: -0.18, kB: -0.1 },
  guard: { lean: 0.2, hd: -0.1, aF: 0.9, eF: 1.9, aB: 0.5, eB: 2.2, lF: 0.45, kF: -0.6, lB: -0.35, kB: -0.4 },
  crouch: { lean: 0.55, hd: -0.3, aF: -0.5, eF: 0.6, aB: -0.9, eB: 0.5, lF: 1.1, kF: -1.9, lB: 0.5, kB: -1.7 },
  punch: { lean: 0.35, hd: -0.15, aF: 1.57, eF: 0, aB: 0.2, eB: 2.3, lF: 0.6, kF: -0.3, lB: -0.6, kB: -0.2 },
  windup: { lean: -0.1, hd: 0, aF: -1.2, eF: 1.6, aB: 0.9, eB: 1.8, lF: 0.4, kF: -0.6, lB: -0.4, kB: -0.4 },
  leap: { lean: 0.5, hd: -0.2, aF: 2.2, eF: 0.4, aB: -1.3, eB: 0.4, lF: 0.9, kF: -1.6, lB: -0.4, kB: -0.9 },
  kick: { lean: -0.5, hd: 0.2, aF: 0.6, eF: 1.8, aB: -0.9, eB: 0.6, lF: 1.75, kF: 0, lB: -0.3, kB: -0.5 },
  float: { lean: 0.05, hd: 0.05, aF: 0.2, eF: 0.2, aB: -0.15, eB: 0.2, lF: 0.12, kF: -0.25, lB: -0.05, kB: -0.45 },
  hurt: { lean: -0.6, hd: 0.5, aF: 2.4, eF: 0.4, aB: 2.0, eB: 0.6, lF: 0.9, kF: -0.4, lB: 0.4, kB: -0.8 },
  sprawl: { lean: -1.3, hd: 0.3, aF: 2.6, eF: 0.3, aB: 2.0, eB: 0.4, lF: 1.4, kF: -0.3, lB: 1.0, kB: -0.6 },
  armsWide: { lean: -0.15, hd: 0.25, aF: 1.6, eF: -0.3, aB: -1.6, eB: 0.3, lF: 0.3, kF: -0.2, lB: -0.3, kB: -0.2 },
  crossed: { lean: 0, hd: -0.05, aF: 0.7, eF: 2.1, aB: 0.55, eB: 2.3, lF: 0.12, kF: -0.25, lB: -0.05, kB: -0.45 },
};
export const P = (name, extra = {}) => ({ ...POSE[name], ...extra });

const off = (a, L, f) => [Math.sin(a) * f * L, Math.cos(a) * L];

export function joints(p) {
  const f = p.f || 1, s = p.s || 1, D = DIM;
  const hip = [p.x, p.y];
  const tv = [Math.sin(p.lean || 0) * f * D.torso * s, -Math.cos(p.lean || 0) * D.torso * s];
  const neck = [hip[0] + tv[0], hip[1] + tv[1]];
  const ha = (p.lean || 0) + (p.hd || 0);
  const head = [neck[0] + Math.sin(ha) * f * (D.neck + D.head) * s, neck[1] - Math.cos(ha) * (D.neck + D.head) * s];
  const sh = [hip[0] + tv[0] * 0.92, hip[1] + tv[1] * 0.92];
  const limb = (root, a, b, L1, L2) => {
    const o1 = off(a, L1 * s, f), m = [root[0] + o1[0], root[1] + o1[1]];
    const o2 = off(a + b, L2 * s, f); return [m, [m[0] + o2[0], m[1] + o2[1]]];
  };
  const [elF, hF] = limb(sh, (p.aF || 0) + (p.lean || 0) * 0.5, p.eF || 0, D.up, D.fore);
  const [elB, hB] = limb(sh, (p.aB || 0) + (p.lean || 0) * 0.5, p.eB || 0, D.up, D.fore);
  const [knF, ftF] = limb(hip, p.lF || 0, p.kF || 0, D.thigh, D.shin);
  const [knB, ftB] = limb(hip, p.lB || 0, p.kB || 0, D.thigh, D.shin);
  const J = { hip, neck, head, sh, elF, hF, elB, hB, knF, ftF, knB, ftB, ha, f, s };
  if (p.rot) {
    const c = Math.cos(p.rot * f), sn = Math.sin(p.rot * f);
    for (const k of ['neck', 'head', 'sh', 'elF', 'hF', 'elB', 'hB', 'knF', 'ftF', 'knB', 'ftB']) {
      const dx = J[k][0] - hip[0], dy = J[k][1] - hip[1];
      J[k] = [hip[0] + dx * c - dy * sn, hip[1] + dx * sn + dy * c];
    }
    J.ha += p.rot;
  }
  return J;
}

function seg(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }

function skeleton(ctx, J, lw, back, front) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = lw; ctx.strokeStyle = back;
  seg(ctx, [J.sh, J.elB, J.hB]); seg(ctx, [J.hip, J.knB, J.ftB]);
  ctx.strokeStyle = front;
  seg(ctx, [J.hip, J.neck]);
  seg(ctx, [J.hip, J.knF, J.ftF]); seg(ctx, [J.sh, J.elF, J.hF]);
}

// style: {body, aura, hair:'gojo'|'sukuna'}  st: {aura 0..1, eyes 0..1, blindfold bool, grin 0..1, alpha}
export function drawStick(ctx, p, style, st = {}, t = 0) {
  const J = joints(p), s = J.s, R = DIM.head * s, lw = DIM.lw * s;
  const alpha = st.alpha ?? 1;
  ctx.save(); ctx.globalAlpha = alpha;
  // aura: flickering glow behind the body
  const au = st.aura ?? 0.35;
  if (au > 0) {
    ctx.save();
    ctx.shadowColor = style.aura; ctx.shadowBlur = 40 * s * au;
    for (let i = 0; i < 2; i++) {
      ctx.globalAlpha = alpha * au * (i ? 0.85 : 0.35);
      const w = lw * (i ? 1.9 : 4.2) * (1 + 0.12 * Math.sin(t * 31 + i * 2));
      skeleton(ctx, J, w, style.aura, style.aura);
      ctx.beginPath(); ctx.arc(J.head[0], J.head[1], R + w * 0.45, 0, Math.PI * 2); ctx.fillStyle = style.aura; ctx.fill();
    }
    ctx.restore();
  }
  skeleton(ctx, J, lw, style.back || '#1a1d2c', style.body);
  // head
  ctx.beginPath(); ctx.arc(J.head[0], J.head[1], R, 0, Math.PI * 2); ctx.fillStyle = style.body; ctx.fill();
  drawHair(ctx, J, R, style, t);
  drawFace(ctx, J, R, style, st, t);
  ctx.restore();
  return J;
}

function drawHair(ctx, J, R, style, t) {
  const [cx, cy] = J.head, f = J.f, base = J.ha;
  const gojo = style.hair === 'gojo';
  const n = gojo ? 7 : 8, len = gojo ? 1.95 : 1.6;
  ctx.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const u = i / (n * 2);
    const ang = -Math.PI / 2 + base * f + f * (-1.45 + u * 2.4) * -1; // spread over the top, swept back
    const r = i % 2 ? R * (len + 0.18 * Math.sin(t * 6 + i)) : R * 0.92;
    const sweep = i % 2 ? -f * R * 0.35 : 0;
    const x = cx + Math.cos(ang) * r + sweep, y = cy + Math.sin(ang) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = gojo ? '#eef3ff' : '#ff86ad';
  ctx.shadowColor = gojo ? '#9fdcff' : '#ff3b6b'; ctx.shadowBlur = 10;
  ctx.fill(); ctx.shadowBlur = 0;
}

function drawFace(ctx, J, R, style, st, t) {
  const [cx, cy] = J.head, f = J.f;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(J.ha * f);
  if (style.hair === 'gojo' && st.blindfold) {
    ctx.fillStyle = '#2b3150'; ctx.fillRect(-R * 1.02, -R * 0.42, R * 2.04, R * 0.5);
    ctx.fillStyle = '#3e4670'; ctx.fillRect(-R * 1.02, -R * 0.42, R * 2.04, R * 0.12);
  }
  const eg = st.eyes ?? 0;
  if (eg > 0) {
    const col = style.hair === 'gojo' ? '#7fe3ff' : '#ff2a4a';
    ctx.shadowColor = col; ctx.shadowBlur = 18 * eg; ctx.fillStyle = col;
    for (const ex of [0.15, 0.62]) { ctx.beginPath(); ctx.ellipse(f * ex * R, -R * 0.18, R * 0.15, R * 0.1 + R * 0.04 * eg, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.shadowBlur = 0;
  }
  if (style.hair === 'sukuna') {
    ctx.strokeStyle = '#ff2a4a'; ctx.lineWidth = R * 0.11; ctx.lineCap = 'round';
    for (const ex of [0.15, 0.62]) { ctx.beginPath(); ctx.moveTo(f * (ex - 0.12) * R, R * 0.12); ctx.lineTo(f * (ex + 0.12) * R, R * 0.12); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(f * 0.5 * R, -R * 0.55); ctx.lineTo(f * 0.85 * R, -R * 0.7); ctx.stroke();
  }
  const g = st.grin ?? 0;
  if (g > 0) {
    ctx.strokeStyle = '#f6f6f6'; ctx.lineWidth = R * 0.12; ctx.globalAlpha *= g;
    ctx.beginPath(); ctx.arc(f * R * 0.35, R * 0.2, R * 0.38, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  ctx.restore();
}

// Draw with motion trail: ghosts at earlier times when the hip moves fast.
export function drawActor(ctx, poseAt, style, stateAt, t, opts = {}) {
  const p = poseAt(t), q = poseAt(t - 1 / 30);
  const v = Math.hypot(p.x - q.x, p.y - q.y) * 30;
  if (v > (opts.trailMin ?? 900) && !opts.noTrail) {
    for (let k = 4; k >= 1; k--) {
      const pk = poseAt(t - k * 0.018);
      drawStick(ctx, pk, { ...style, body: style.aura, back: style.aura }, { ...stateAt(t), aura: 0, eyes: 0, alpha: 0.13 * (5 - k) / 4 }, t);
    }
  }
  return drawStick(ctx, p, style, stateAt(t), t);
}

export const GOJO = { body: '#0b0d18', back: '#1b2036', aura: '#43c6ff', hair: 'gojo' };
export const SUKUNA = { body: '#120809', back: '#2a1416', aura: '#ff2a48', hair: 'sukuna' };

// running cycle overlay (legs + arms), phase in radians
export function runCycle(ph, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return {
    lF: 0.95 * s * k, kF: -0.3 - 1.1 * (1 + c) / 2 * k, lB: -0.95 * s * k, kB: -0.3 - 1.1 * (1 - c) / 2 * k,
    aF: -0.9 * s * k, eF: 1.5, aB: 0.9 * s * k, eB: 1.5, lean: 0.35,
  };
}
export const POCKET = { lean: -0.05, hd: 0.05, aF: -0.12, eF: 0.25, aB: -0.3, eB: 0.2, lF: 0.12, kF: -0.05, lB: -0.12, kB: -0.05 };
