// OHM — the channel's main character, built from code (three.js).
// Matches characters/ohm/ohm_character_bible.md. The outfit is LOCKED: do not change colours or parts.
// Rig: root > hips > torso > neck > head ; torso > shoulderL/R > elbowL/R ; hips > hipL/R > kneeL/R
// All angles in radians.  Units: 1 = one Roblox "stud"-ish block; Ohm is about 5.6 tall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rng(seed = 1) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export const OHM_COLORS = {
  skin: 0xf2c6a0,
  hair: 0x2a1d19,
  hairHi: 0x3b2b25,
  jacket: 0x303038,
  hoodie: 0xd6d3de,      // light grey with a hint of lilac
  tshirt: 0x111114,
  pants: 0x2b2b31,
  pocket: 0x2a2a30,
  silver: 0xb9bcc4,
  shoeBlack: 0x222226,
  shoeWhite: 0xeeeef2,
  strap: 0x202024,
  watchBody: 0x3a3d45,
  watchGlow: 0x3b6cff,
};

// ---------- small helpers ----------
function fabricTexture(base, strength = 10, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const col = new THREE.Color(base);
  g.fillStyle = `#${col.getHexString()}`;
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  // deterministic noise (no Math.random so every render is identical)
  let s = 1234567;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * strength;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const matCache = {};
function mat(name, color, opts = {}) {
  if (matCache[name]) return matCache[name];
  const m = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: opts.noise === false ? null : fabricTexture(color, opts.noiseStrength ?? 10),
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  if (opts.noise === false) m.color.set(color);
  matCache[name] = m;
  return m;
}

function box(w, h, d, material, r = 0.06, seg = 2) {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function at(mesh, x, y, z, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  return mesh;
}

// ---------- face (drawn on a canvas, swappable expressions) ----------
const EXPRESSIONS = ['neutral', 'serious', 'angry', 'surprised', 'happy', 'sad', 'scared', 'determined', 'thinking', 'shout'];

function drawFace(g, W, H, expr, blink) {
  const skin = '#' + new THREE.Color(OHM_COLORS.skin).getHexString();
  g.fillStyle = skin;
  g.fillRect(0, 0, W, H);
  // soft cheek shading
  const grad = g.createRadialGradient(W / 2, H * 0.55, W * 0.1, W / 2, H * 0.55, W * 0.75);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(120,60,40,0.10)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  const eyeY = H * 0.56, eyeDX = W * 0.21, eyeW = W * 0.125, eyeH = H * 0.085;
  const browTilt = { neutral: 0.10, serious: 0.22, angry: 0.38, surprised: -0.25, happy: -0.05, sad: -0.32, scared: -0.30, determined: 0.28, thinking: 0.12, shout: 0.42 }[expr] ?? 0.2;
  const open = blink ? 0.08 : ({ surprised: 1.25, scared: 1.2, happy: 0.55, angry: 0.8, sad: 0.85, shout: 0.7 }[expr] ?? 1);

  for (const side of [-1, 1]) {
    const cx = W / 2 + side * eyeDX;
    // eye white
    g.save();
    g.beginPath();
    g.ellipse(cx, eyeY, eyeW, eyeH * open, 0, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.clip();
    if (open > 0.15) {
      // iris + pupil + highlight
      const look = expr === 'thinking' ? W * 0.03 : 0;
      g.beginPath(); g.arc(cx + look, eyeY + eyeH * 0.05, eyeW * 0.62, 0, Math.PI * 2); g.fillStyle = '#6b3d22'; g.fill();
      g.beginPath(); g.arc(cx + look, eyeY + eyeH * 0.05, eyeW * 0.33, 0, Math.PI * 2); g.fillStyle = '#1a0d08'; g.fill();
      g.beginPath(); g.arc(cx + look - eyeW * 0.2, eyeY - eyeH * 0.25, eyeW * 0.15, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
    }
    g.restore();
    // thick upper lid (anime-style)
    g.lineCap = 'round';
    g.strokeStyle = '#1b0f0c';
    g.lineWidth = H * 0.035;
    g.beginPath();
    g.ellipse(cx, eyeY, eyeW * 1.05, eyeH * open * 1.02, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
    // eyebrow: inner end lower when angry/serious
    g.lineWidth = H * 0.04;
    g.strokeStyle = '#2b1a16';
    const by = eyeY - eyeH * 2.1 - (expr === 'surprised' || expr === 'scared' ? H * 0.04 : 0);
    const inner = cx - side * eyeW * 0.2, outer = cx + side * eyeW * 1.15;
    g.beginPath();
    g.moveTo(inner, by + browTilt * H * 0.09);
    g.lineTo(outer, by - browTilt * H * 0.06);
    g.stroke();
  }

  // mouth
  g.strokeStyle = '#5a2a20';
  g.fillStyle = '#5a2a20';
  g.lineWidth = H * 0.022;
  const my = H * 0.80, mw = W * 0.06;
  g.beginPath();
  switch (expr) {
    case 'happy':
      g.arc(W / 2, my - H * 0.03, mw * 1.3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
    case 'surprised': case 'scared':
      g.ellipse(W / 2, my, mw * 0.6, H * 0.04, 0, 0, Math.PI * 2); g.fill(); break;
    case 'sad':
      g.arc(W / 2, my + H * 0.04, mw, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
    case 'shout': {   // big open shouting mouth (HUSS!)
      g.moveTo(W / 2 - mw * 1.5, my - H * 0.045); g.lineTo(W / 2 + mw * 1.5, my - H * 0.045);
      g.quadraticCurveTo(W / 2 + mw * 1.4, my + H * 0.09, W / 2, my + H * 0.095);
      g.quadraticCurveTo(W / 2 - mw * 1.4, my + H * 0.09, W / 2 - mw * 1.5, my - H * 0.045); g.closePath();
      g.fillStyle = '#3a1410'; g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(W / 2 - mw * 1.2, my - H * 0.04, mw * 2.4, H * 0.025);
      g.fillStyle = '#c8564a'; g.beginPath(); g.ellipse(W / 2, my + H * 0.07, mw * 0.8, H * 0.02, 0, 0, Math.PI * 2); g.fill();
      break; }
    case 'angry':
      g.moveTo(W / 2 - mw, my + H * 0.01); g.lineTo(W / 2 + mw, my - H * 0.01); g.stroke(); break;
    default:
      g.moveTo(W / 2 - mw * 0.75, my); g.lineTo(W / 2 + mw * 0.75, my); g.stroke();
  }
}

// ---------- the character ----------
export function createOhm({ watch = false } = {}) {
  const C = OHM_COLORS;
  const M = {
    skin: mat('skin', C.skin, { noiseStrength: 3, roughness: 0.6 }),
    hair: mat('hair', C.hair, { noiseStrength: 14, roughness: 0.7 }),
    hairHi: mat('hairHi', C.hairHi, { noiseStrength: 14, roughness: 0.65 }),
    jacket: mat('jacket', C.jacket, { noiseStrength: 14, roughness: 0.72 }),
    hoodie: mat('hoodie', C.hoodie, { noiseStrength: 8, roughness: 0.95 }),
    tshirt: mat('tshirt', C.tshirt),
    pants: mat('pants', C.pants, { noiseStrength: 12 }),
    pocket: mat('pocket', C.pocket, { noiseStrength: 12 }),
    silver: mat('silver', C.silver, { noise: false, metalness: 0.9, roughness: 0.3 }),
    shoeBlack: mat('shoeBlack', C.shoeBlack, { roughness: 0.6 }),
    shoeWhite: mat('shoeWhite', C.shoeWhite, { noiseStrength: 4, roughness: 0.55 }),
    strap: mat('strap', C.strap, { roughness: 0.7 }),
  };

  const root = new THREE.Group(); root.name = 'ohm';
  const hips = new THREE.Group(); hips.position.y = 2.45; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);

  // ---- torso (y from 0 to 2.1 above hips) ----
  const TW = 2.05, TH = 2.1, TD = 1.05;
  torso.add(at(box(TW, TH, TD, M.jacket, 0.12), 0, TH / 2, 0));                         // jacket body
  torso.add(at(box(0.78, TH * 0.86, 0.06, M.hoodie, 0.03), 0, TH * 0.49, TD / 2 + 0.02)); // hoodie front (open jacket)
  torso.add(at(box(0.42, 0.32, 0.07, M.tshirt, 0.03), 0, TH - 0.2, TD / 2 + 0.035));    // black tee at the collar
  // hood resting behind the neck + collar ring
  torso.add(at(box(1.35, 0.42, 0.55, M.hoodie, 0.18), 0, TH + 0.05, -0.32, -0.25));
  torso.add(at(box(1.15, 0.22, 0.95, M.hoodie, 0.1), 0, TH + 0.02, 0));
  // drawstrings
  for (const s of [-1, 1]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), M.hoodie);
    cyl.castShadow = true;
    torso.add(at(cyl, s * 0.2, TH - 0.5, TD / 2 + 0.08));
    torso.add(at(box(0.06, 0.1, 0.06, M.silver, 0.02), s * 0.2, TH - 0.9, TD / 2 + 0.08));
  }
  // dog-tag necklace
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.018, 6, 24, Math.PI), M.silver);
  torso.add(at(chain, 0, TH - 0.02, TD / 2 + 0.06, 0, 0, Math.PI));
  torso.add(at(box(0.16, 0.26, 0.04, M.silver, 0.03), 0, TH - 0.5, TD / 2 + 0.1));
  // jacket hem band
  torso.add(at(box(TW + 0.04, 0.18, TD + 0.04, M.jacket, 0.06), 0, 0.09, 0));
  // backpack straps (front) with silver buckles
  for (const s of [-1, 1]) {
    torso.add(at(box(0.2, 1.75, 0.08, M.strap, 0.03), s * 0.62, TH * 0.55, TD / 2 + 0.04));
    torso.add(at(box(0.27, 0.14, 0.1, M.silver, 0.03), s * 0.62, TH * 0.55, TD / 2 + 0.09));
  }
  // backpack
  const pack = new THREE.Group(); torso.add(pack); pack.position.set(0, TH * 0.52, -TD / 2 - 0.33);
  pack.add(box(1.55, 1.6, 0.62, M.strap, 0.14));
  pack.add(at(box(1.15, 0.7, 0.2, M.jacket, 0.08), 0, -0.25, -0.38));      // front pocket
  pack.add(at(box(1.2, 0.22, 0.24, M.strap, 0.06), 0, 0.12, -0.38));       // pocket flap
  pack.add(at(box(0.14, 0.1, 0.06, M.silver, 0.02), 0, 0.02, -0.51));

  // ---- neck + head ----
  const neck = new THREE.Group(); neck.position.y = TH + 0.12; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const HS = 1.5; // head size (big, like the reference)
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = faceCanvas.height = 512;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const headGeo = new THREE.BoxGeometry(HS, HS, HS);
  const headMesh = new THREE.Mesh(headGeo, [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  headMesh.position.y = HS / 2; headMesh.castShadow = true; headMesh.receiveShadow = true;
  head.add(headMesh);
  // hair: fluffy, messy layered volume (low-poly clumps on a dome) + bangs down to the brows
  const hair = new THREE.Group(); head.add(hair);
  const hr = rng(4242);
  hair.add(at(box(HS + 0.12, 0.5, HS + 0.12, M.hair, 0.2), 0, HS - 0.05, -0.02));           // base cap
  hair.add(at(box(HS + 0.14, HS * 0.95, 0.35, M.hair, 0.15), 0, HS * 0.55, -HS / 2 - 0.1));  // back, down to the neck
  for (const s of [-1, 1]) hair.add(at(box(0.22, HS * 0.62, HS * 0.9, M.hair, 0.1), s * (HS / 2 + 0.08), HS * 0.66, -0.08)); // sides over the ears
  const clump = (r, m) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m); c.castShadow = true; return c; };
  // dome of clumps: rings at several heights, bigger on top, giving the "fluffy" silhouette
  const rings = [[HS + 0.15, 0.62, 9, 0.36], [HS + 0.38, 0.45, 7, 0.34], [HS + 0.55, 0.2, 4, 0.3], [HS * 0.85, 0.78, 10, 0.3]];
  rings.forEach(([y, rad, n, size], ri) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ri * 0.4 + hr() * 0.3;
      const x = Math.sin(a) * rad * HS, z = Math.cos(a) * rad * HS - 0.05;
      if (ri === 3 && z > HS * 0.25) continue;            // keep the face clear on the lowest ring
      const c = clump(size * (0.85 + hr() * 0.4), hr() < 0.3 ? M.hairHi : M.hair);
      c.scale.set(1.1, 0.75 + hr() * 0.3, 1.1);
      hair.add(at(c, x, y + (hr() - 0.5) * 0.12, z, hr() * 3, hr() * 3, hr() * 3));
    }
  });
  // spiky strands sticking out at the edges (messy)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + hr() * 0.4;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55 + hr() * 0.25, 5), hr() < 0.4 ? M.hairHi : M.hair);
    sp.castShadow = true;
    const x = Math.sin(a) * HS * 0.62, z = Math.cos(a) * HS * 0.62 - 0.05;
    if (z > HS * 0.3) continue;
    sp.position.set(x, HS + 0.1 + hr() * 0.35, z);
    sp.lookAt(x * 3, HS + 0.6, z * 3); sp.rotateX(Math.PI / 2);
    hair.add(sp);
  }
  // bangs: tapered strands hanging over the forehead, tips just above the eyes, some between them
  const bangs = [[-0.5, 0.35, 0.55], [-0.34, 0.12, 0.62], [-0.16, -0.08, 0.7], [0.02, 0.1, 0.66], [0.2, -0.12, 0.72], [0.37, 0.05, 0.6], [0.52, -0.3, 0.52], [-0.05, -0.25, 0.55], [0.28, 0.3, 0.5]];
  bangs.forEach(([x, rz, len], i) => {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.2, len, 5), i % 3 === 0 ? M.hairHi : M.hair);
    b.scale.z = 0.5; b.castShadow = true;
    hair.add(at(b, x * HS, HS - len * 0.38, HS / 2 + 0.07 + (i % 2) * 0.03, -0.18, 0, Math.PI + rz));
  });

  // ---- arms ----
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.47), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.95, 1.05, 0.98, M.jacket, 0.12), 0, -0.45, 0));           // upper sleeve (boxy shoulder)
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.9, 0.62, 0.92, M.jacket, 0.1), 0, -0.28, 0));               // lower sleeve
    elbow.add(at(box(0.97, 0.36, 0.99, M.hoodie, 0.1), 0, -0.72, 0));              // rolled grey cuff
    const hand = new THREE.Group(); hand.position.y = -0.9; elbow.add(hand);
    hand.add(at(box(0.78, 0.5, 0.78, M.skin, 0.1), 0, -0.22, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1); // L = character's left (+x)

  // ---- legs ----
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(1.0, 1.15, 1.02, M.pants, 0.08), 0, -0.55, 0));                 // thigh
    hip.add(at(box(0.12, 0.5, 0.45, M.pocket, 0.04), side * 0.53, -0.6, 0.05));     // cargo pocket
    hip.add(at(box(0.05, 0.08, 0.2, M.silver, 0.02), side * 0.6, -0.42, 0.05));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(1.04, 1.0, 1.06, M.pants, 0.08), 0, -0.45, 0));                // wide shin (flared)
    knee.add(at(box(1.08, 0.12, 1.1, M.strap, 0.03), 0, -0.05, 0));               // knee strap
    knee.add(at(box(0.16, 0.16, 0.05, M.silver, 0.02), side * 0.2, -0.05, 0.56));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.98, 0.36, 1.3, M.shoeBlack, 0.1), 0, -0.13, 0.12));          // shoe upper
    foot.add(at(box(1.04, 0.2, 1.38, M.shoeWhite, 0.06), 0, -0.34, 0.13));          // thick white sole
    foot.add(at(box(0.9, 0.2, 0.3, M.shoeWhite, 0.08), 0, -0.13, 0.68));           // toe cap
    for (let i = 0; i < 3; i++) foot.add(at(box(0.5, 0.04, 0.08, M.shoeWhite, 0.01), 0, 0.06, 0.38 - i * 0.16)); // laces
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);

  // ---- optional watch (story-dependent) ----
  let watchGroup = null;
  if (watch) {
    watchGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 24), mat('watchBody', C.watchBody, { noise: false, metalness: 0.8, roughness: 0.35 }));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshStandardMaterial({ color: 0x0a1030, emissive: C.watchGlow, emissiveIntensity: 2.5 }));
    body.rotation.z = Math.PI / 2; glow.rotation.y = Math.PI / 2; glow.position.x = 0.065;
    watchGroup.add(body, glow, at(box(0.2, 0.55, 1.0, M.strap, 0.05), -0.02, 0, 0));
    watchGroup.position.set(0.5, -0.6, 0);
    armL.elbow.add(watchGroup);
    const light = new THREE.PointLight(C.watchGlow, 0.8, 2.5); light.position.x = 0.4; watchGroup.add(light);
  }

  // ---- expression + pose API ----
  const g2 = faceCanvas.getContext('2d');
  let curExpr = null, curBlink = null;
  function setExpression(expr = 'serious', blink = false) {
    if (!EXPRESSIONS.includes(expr)) expr = 'serious';
    if (expr === curExpr && blink === curBlink) return;
    curExpr = expr; curBlink = blink;
    drawFace(g2, 512, 512, expr, blink);
    faceTex.needsUpdate = true;
  }
  setExpression('serious');

  const joints = {
    root, hips, torso, neck, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot,
  };
  // pose: { jointName: [x, y, z] } — missing joints reset to 0
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) {
      if (k === 'root') continue;
      const r = pose[k] || [0, 0, 0];
      j.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0);
    }
    hips.position.y = 2.45 + (pose.hipsY || 0);
  }

  return { root, joints, setPose, setExpression, expressions: EXPRESSIONS, hasWatch: !!watch, height: 5.7 };
}
