// MONSTERS for OHM STORY dungeon episodes.
//   createSlime({ color })  -> jelly slime: set({ y, squash, freeze, eyes, wobbleT, opacity })
//   createBoss()            -> giant blocky stone golem (~18 tall, Ohm is 5.7) with glowing lava cracks,
//                              red eyes and an opening jaw. Same joint names as Ohm (torso, head, shoulderL/R,
//                              elbowL/R, hipL/R, kneeL/R) so poses can be written the same way.
//                              setEyes(k), setJaw(k), pieces (for shattering), root, height
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './stage.js';
import { glowSprite } from './forms.js';

// ---------------------------------------------------------------- slime
export function createSlime({ color = 0x5fe06a, size = 1.6 } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const geo = new THREE.SphereGeometry(size, 40, 28);
  const p = geo.attributes.position; // flatten the bottom, make it a gumdrop
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setY(i, y * 0.35); else p.setY(i, y * 1.05); }
  geo.computeVertexNormals();
  const base = new THREE.Color(color), ice = new THREE.Color(0x8ab8dc);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.82, emissive: color, emissiveIntensity: 0.25 });
  const jelly = new THREE.Mesh(geo, mat); jelly.castShadow = true; jelly.position.y = size * 0.35; body.add(jelly);
  const core = new THREE.Mesh(new THREE.SphereGeometry(size * 0.45, 20, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.5), roughness: 0.5, emissive: color, emissiveIntensity: 0.4 }));
  core.position.y = size * 0.55; body.add(core);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(size * 0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  hl.scale.set(1.3, 0.6, 0.4); hl.position.set(-size * 0.45, size * 1.15, size * 0.55); body.add(hl);
  // eyes
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), black = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.2 });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * size * 0.38, size * 0.85, size * 0.86); body.add(e);
    const w = new THREE.Mesh(new THREE.SphereGeometry(size * 0.2, 16, 12), white); w.scale.set(1, 1.25, 0.6); e.add(w);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(size * 0.11, 12, 8), black); pu.position.z = size * 0.1; pu.scale.set(1, 1.2, 0.5); e.add(pu);
    eyes.push({ e, pu });
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(size * 0.12, size * 0.03, 6, 16, Math.PI), black); mouth.rotation.z = Math.PI; mouth.position.set(0, size * 0.55, size * 0.98); body.add(mouth);
  const c = new THREE.Color();
  function set({ y = 0, squash = 0, freeze = 0, eyes: eyeMode = 'normal', wobbleT = 0, opacity = 1, scale = 1 } = {}) {
    const wob = (1 - freeze) * Math.sin(wobbleT * 9) * 0.05;
    const sy = (1 - squash * 0.55) * (1 + wob), sxz = (1 + squash * 0.45) * (1 - wob * 0.5);
    body.scale.set(sxz * scale, sy * scale, sxz * scale); body.position.y = y;
    c.copy(base).lerp(ice, freeze); mat.color.copy(c); mat.emissive.copy(c); mat.emissiveIntensity = 0.25 * (1 - freeze) + 0.06 * freeze;
    mat.opacity = (0.82 + freeze * 0.15) * opacity; core.material.opacity = opacity; core.material.transparent = opacity < 1; core.visible = opacity > 0.02;
    hl.material.opacity = 0.55 * opacity; white.transparent = black.transparent = opacity < 1; white.opacity = black.opacity = opacity;
    const shock = eyeMode === 'shock' || freeze > 0.5;
    for (const { e, pu } of eyes) { e.scale.setScalar(shock ? 1.25 : 1); pu.scale.set(shock ? 0.55 : 1, shock ? 0.65 : 1.2, 0.5); pu.position.y = eyeMode === 'dizzy' ? Math.sin(wobbleT * 12) * size * 0.05 : 0; }
    root.visible = opacity > 0.01;
  }
  set();
  return { root, body, set, size };
}

// ---------------------------------------------------------------- boss golem
function stoneTex(seed, S = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), r = rng(seed);
  g.fillStyle = '#5a534c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 300; i++) { const v = (r() - 0.5) * 60; g.fillStyle = `rgba(${90 + v},${84 + v},${76 + v},0.5)`; g.beginPath(); g.ellipse(r() * S, r() * S, 8 + r() * 40, 6 + r() * 25, r() * 3, 0, 7); g.fill(); }
  const img = g.getImageData(0, 0, S, S); for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 34; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function crackTex(seed, S = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), r = rng(seed);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { let x = r() * S, y = r() * S, a = r() * 6.28; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 10; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); }
    g.strokeStyle = '#ff5a14'; g.lineWidth = 9; g.shadowColor = '#ff4010'; g.shadowBlur = 18; g.stroke(); g.strokeStyle = '#ffd070'; g.lineWidth = 3; g.shadowBlur = 0; g.stroke(); }
  return new THREE.CanvasTexture(cv);
}

export function createBoss({ seed = 9 } = {}) {
  const mats = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: stoneTex(seed + i), emissiveMap: crackTex(seed + 10 + i), emissive: 0xff6a20, emissiveIntensity: 1.6, roughness: 0.92 }));
  const pieces = [];
  let mi = 0;
  const blk = (w, h, d, r = 0.5) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mats[mi++ % 3]); m.castShadow = true; m.receiveShadow = true; pieces.push(m); return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const root = new THREE.Group();
  const LEG = 6.4;
  const hips = new THREE.Group(); hips.position.y = LEG; root.add(hips);
  hips.add(at(blk(6.4, 1.8, 4.2), 0, 0, 0));
  const torso = new THREE.Group(); torso.position.y = 0.6; hips.add(torso);
  torso.add(at(blk(8.6, 6.4, 5.2, 0.8), 0, 3.6, 0));
  torso.add(at(blk(9.6, 2.2, 5.8, 0.7), 0, 6.4, -0.2));         // shoulders slab
  torso.add(at(blk(3.4, 3.4, 1.2, 0.4), 0, 3.8, 2.6));          // chest plate
  const coreGlow = glowSprite(0xff5a20, 6); coreGlow.position.set(0, 3.8, 3.4); coreGlow.material.opacity = 0.6; torso.add(coreGlow);
  const neck = new THREE.Group(); neck.position.set(0, 7.3, 0.6); torso.add(neck);
  const head = new THREE.Group(); neck.add(head);
  head.add(at(blk(4.6, 3.0, 4.2, 0.6), 0, 2.2, 0));             // skull
  head.add(at(blk(5.0, 1.0, 1.4, 0.4), 0, 2.9, 1.6));           // heavy brow
  const jaw = new THREE.Group(); jaw.position.set(0, 0.9, -1.2); head.add(jaw);
  jaw.add(at(blk(4.2, 1.3, 3.6, 0.45), 0, -0.1, 1.4));
  const teethM = new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.6 });
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 4), teethM); t.position.set(-1.35 + i * 0.9, 0.75, 3.0); jaw.add(t); }
  const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xff5010 })); mouthGlow.position.set(0, 1.0, 1.95); head.add(mouthGlow);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff1a0a, emissiveIntensity: 0 });
  const eyeGlow = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.2), eyeMat); e.position.set(s * 1.15, 2.35, 2.12); e.rotation.z = s * -0.2; head.add(e);
    const gl = glowSprite(0xff2a10, 3); gl.position.set(s * 1.15, 2.35, 2.5); gl.material.opacity = 0; head.add(gl); eyeGlow.push(gl);
  }
  const eyeLight = new THREE.PointLight(0xff2a10, 0, 16, 1.5); eyeLight.position.set(0, 2.4, 4); head.add(eyeLight);
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 6.0, 6.2, 0); torso.add(shoulder);
    shoulder.add(at(blk(3.8, 3.0, 3.8, 0.6), 0, 0, 0));
    shoulder.add(at(blk(3.0, 4.2, 3.0, 0.5), 0, -2.6, 0));
    const elbow = new THREE.Group(); elbow.position.y = -4.6; shoulder.add(elbow);
    elbow.add(at(blk(2.8, 3.6, 2.8, 0.5), 0, -1.6, 0));
    elbow.add(at(blk(3.6, 3.0, 3.6, 0.7), 0, -4.2, 0.2));          // fist
    return { shoulder, elbow };
  }
  const aL = arm(1), aR = arm(-1);
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 2.2, -0.4, 0); hips.add(hip);
    hip.add(at(blk(3.0, 3.4, 3.2, 0.5), 0, -1.6, 0));
    const knee = new THREE.Group(); knee.position.y = -3.2; hip.add(knee);
    knee.add(at(blk(3.2, 2.6, 3.4, 0.5), 0, -1.3, 0));
    knee.add(at(blk(3.6, 1.0, 4.6, 0.4), 0, -2.6, 0.5));            // foot
    return { hip, knee };
  }
  const lL = leg(1), lR = leg(-1);
  const joints = { torso, neck, head, shoulderL: aL.shoulder, elbowL: aL.elbow, shoulderR: aR.shoulder, elbowR: aR.elbow, hipL: lL.hip, kneeL: lL.knee, hipR: lR.hip, kneeR: lR.knee };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { const r = pose[k] || [0, 0, 0]; j.rotation.set(r[0], r[1], r[2]); }
    hips.position.y = LEG + (pose.hipsY || 0);
  }
  function setEyes(k, t = 0) {
    const f = k * (1 + Math.sin(t * 11) * 0.08);
    eyeMat.emissiveIntensity = 4 * f; for (const g of eyeGlow) g.material.opacity = 0.9 * f; eyeLight.intensity = 25 * f;
    for (const m of mats) m.emissiveIntensity = 0.3 + 0.9 * k;
    coreGlow.material.opacity = 0.65 * k; mouthGlow.material.color.setRGB(k, 0.3 * k, 0.05 * k);
  }
  function setJaw(k) { jaw.rotation.x = k * 0.55; }
  setEyes(1); setPose({});
  return { root, joints, setPose, setEyes, setJaw, pieces, height: 18.5, mats };
}
