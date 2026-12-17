// NPCs: blocky supporting characters / crowd for OHM STORY.
// Same rig and joint names as Ohm (lib/ohm.js) so every pose and motion in lib/actions.js works on them.
// They must look clearly DIFFERENT from Ohm: no black jacket + light hoodie + backpack combo, no dark messy hair with bangs.
//   const friend = createNPC(NPC_PRESETS.blaze); scene.add(friend.root);
//   const extra  = createNPC(randomNPC(17));       // crowd member from a seed
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function rng(seed = 1) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

const texCache = {};
function fabric(color, strength = 10) {
  const key = `${color}-${strength}`;
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, 64, 64);
  const img = g.getImageData(0, 0, 64, 64); let s = 98765;
  for (let i = 0; i < img.data.length; i += 4) { const n = (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * strength; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (texCache[key] = t);
}
const matCache = {};
function mat(color, { rough = 0.85, metal = 0, noise = 10 } = {}) {
  const key = `${color}-${rough}-${metal}-${noise}`;
  if (matCache[key]) return matCache[key];
  return (matCache[key] = new THREE.MeshStandardMaterial({ map: noise ? fabric(color, noise) : null, color: noise ? 0xffffff : color, roughness: rough, metalness: metal }));
}
function box(w, h, d, m, r = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), m);
  mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
function at(m, x, y, z, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }

// ---------- face ----------
export const NPC_EXPRESSIONS = ['neutral', 'smile', 'happy', 'laugh', 'surprised', 'scared', 'sad', 'pity', 'angry', 'determined', 'smirk'];
function drawFace(g, W, H, o, expr, blink) {
  g.fillStyle = '#' + new THREE.Color(o.skin).getHexString(); g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H * 0.55, W * 0.1, W / 2, H * 0.55, W * 0.75);
  gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(90,40,30,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (o.blush) { g.fillStyle = 'rgba(255,120,120,0.22)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * W * 0.27, H * 0.7, W * 0.07, H * 0.035, 0, 0, 7); g.fill(); } }
  if (o.freckles) { g.fillStyle = 'rgba(120,60,30,0.35)'; const r = rng(3); for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(W / 2 + (r() - 0.5) * W * 0.5, H * 0.66 + (r() - 0.5) * H * 0.06, 3, 0, 7); g.fill(); } }
  const eyeY = H * 0.55, dx = W * 0.2, ew = W * 0.085, eh = H * 0.1;
  const open = blink ? 0.08 : ({ laugh: 0.18, happy: 0.5, smile: 0.85, surprised: 1.3, scared: 1.25, pity: 0.85, smirk: 0.7 }[expr] ?? 1);
  const brow = { neutral: 0.05, smile: -0.05, happy: -0.1, laugh: -0.15, surprised: -0.3, scared: -0.35, sad: -0.3, pity: -0.4, angry: 0.4, determined: 0.25, smirk: 0.1 }[expr] ?? 0;
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * dx;
    if (expr === 'laugh' || expr === 'happy') {            // happy closed eyes ^ ^
      g.strokeStyle = '#1e120e'; g.lineWidth = H * 0.03; g.lineCap = 'round';
      g.beginPath(); g.arc(cx, eyeY + eh * 0.3, ew * 0.9, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    } else {
      g.save(); g.beginPath(); g.ellipse(cx, eyeY, ew, eh * open, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip();
      if (open > 0.15) {
        g.beginPath(); g.arc(cx, eyeY + eh * 0.1, ew * 0.78, 0, 7); g.fillStyle = o.eyes; g.fill();
        g.beginPath(); g.arc(cx, eyeY + eh * 0.1, ew * 0.4, 0, 7); g.fillStyle = '#0d0806'; g.fill();
        g.beginPath(); g.arc(cx - ew * 0.25, eyeY - eh * 0.25, ew * 0.2, 0, 7); g.fillStyle = '#fff'; g.fill();
      }
      g.restore();
      g.strokeStyle = '#1e120e'; g.lineWidth = H * 0.018; g.beginPath(); g.ellipse(cx, eyeY, ew, eh * open, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      if (o.lashes && open > 0.3) { g.lineWidth = H * 0.012; g.beginPath(); g.moveTo(cx + s * ew * 0.9, eyeY - eh * open * 0.5); g.lineTo(cx + s * ew * 1.35, eyeY - eh * open * 0.95); g.stroke(); }
    }
    g.strokeStyle = o.browColor; g.lineWidth = H * 0.028; g.lineCap = 'round';
    const by = eyeY - eh * 1.75 - (expr === 'surprised' || expr === 'scared' ? H * 0.035 : 0);
    g.beginPath(); g.moveTo(cx - s * ew * 0.3, by + brow * H * 0.07); g.lineTo(cx + s * ew * 1.1, by - brow * H * 0.04); g.stroke();
  }
  if (o.glasses) {
    g.strokeStyle = '#222'; g.lineWidth = H * 0.016;
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(W / 2 + s * dx - ew * 1.6, eyeY - eh * 1.3, ew * 3.2, eh * 2.5, 12); g.stroke(); }
    g.beginPath(); g.moveTo(W / 2 - dx + ew * 1.6, eyeY - eh * 0.4); g.lineTo(W / 2 + dx - ew * 1.6, eyeY - eh * 0.4); g.stroke();
  }
  const my = H * 0.79, mw = W * 0.07;
  g.strokeStyle = '#6a2c22'; g.fillStyle = '#6a2c22'; g.lineWidth = H * 0.02; g.lineCap = 'round'; g.beginPath();
  switch (expr) {
    case 'smile': g.arc(W / 2, my - H * 0.035, mw, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
    case 'smirk': g.moveTo(W / 2 - mw * 0.7, my + H * 0.01); g.quadraticCurveTo(W / 2 + mw * 0.3, my + H * 0.01, W / 2 + mw, my - H * 0.03); g.stroke(); break;
    case 'happy': case 'laugh': {
      const big = expr === 'laugh' ? 1.4 : 1.0;
      g.moveTo(W / 2 - mw * big, my - H * 0.02); g.quadraticCurveTo(W / 2, my + H * 0.09 * big, W / 2 + mw * big, my - H * 0.02); g.closePath(); g.fill();
      g.fillStyle = '#ff8a8a'; g.beginPath(); g.ellipse(W / 2, my + H * 0.035 * big, mw * 0.5 * big, H * 0.018 * big, 0, 0, 7); g.fill();
      break;
    }
    case 'surprised': case 'scared': g.ellipse(W / 2, my + H * 0.01, mw * 0.55, H * 0.045, 0, 0, 7); g.fill(); break;
    case 'sad': case 'pity': g.arc(W / 2, my + H * 0.045, mw * 0.8, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); break;
    case 'angry': g.moveTo(W / 2 - mw, my + H * 0.015); g.lineTo(W / 2 + mw, my - H * 0.005); g.stroke(); break;
    default: g.moveTo(W / 2 - mw * 0.6, my); g.lineTo(W / 2 + mw * 0.6, my); g.stroke();
  }
}

// ---------- presets ----------
const SKINS = [0xf6d2b4, 0xe9b48e, 0xd39a6e, 0xb27a52, 0x8a5a3a, 0xf2c6a0];
export const NPC_PRESETS = {
  // the friend who gets FIRE: red hoodie, spiky ginger hair
  blaze: { name: 'blaze', skin: 0xe9b48e, hair: 'spiky', hairColor: 0xc4541e, top: 'hoodie', topColor: 0xc8302a, accent: 0xffffff, bottom: 'pants', bottomColor: 0x3a4a6a, shoes: 0xf2f2f2, eyes: '#7a3a12', expression: 'smile' },
  // the girl who LEVITATES: long light hair in a ponytail, sky-blue + white bomber
  skye: { name: 'skye', skin: 0xf6d2b4, hair: 'ponytail', hairColor: 0xd8b07a, top: 'jacket', topColor: 0x8ec8f0, inner: 0xffffff, bottom: 'skirt', bottomColor: 0x2f3f66, legColor: 0xf6d2b4, socks: 0xffffff, shoes: 0x6a8ab8, eyes: '#3a6a9a', lashes: true, blush: true, expression: 'smile' },
  // the girl with LIGHTNING: purple bob, violet jacket with yellow stripe
  volt: { name: 'volt', skin: 0xd39a6e, hair: 'bob', hairColor: 0x4a2a6a, top: 'jacket', topColor: 0x5a3a8a, inner: 0x1e1e2a, accent: 0xffd23a, bottom: 'pants', bottomColor: 0x1e1e26, shoes: 0xffd23a, eyes: '#5a2a7a', lashes: true, accessory: 'headband', accessoryColor: 0xffd23a, expression: 'smirk' },
  // the small kid whose fire runs out of control: yellow tee, red cap
  pip: { name: 'pip', skin: 0xf2c6a0, hair: 'short', hairColor: 0x6a4024, top: 'tshirt', topColor: 0xf2c43a, accent: 0x3a7ac8, bottom: 'shorts', bottomColor: 0x3a5a8a, legColor: 0xf2c6a0, socks: 0xffffff, shoes: 0xd83a2a, eyes: '#5a3418', accessory: 'cap', accessoryColor: 0xd83a2a, freckles: true, scale: 0.72, expression: 'neutral' },
};
const PAL = {
  tops: [0x2f6a4a, 0xc86a2a, 0x3a5a9a, 0x8a2a4a, 0xe0d4b8, 0x6a6a72, 0x2a8a8a, 0xd8a83a, 0x7a4a9a, 0xb83a3a, 0xf0f0f0, 0x4a7a2a],
  bottoms: [0x2a3550, 0x3a3a40, 0x5a4a3a, 0x6a7a8a, 0x2a2a2e, 0x7a6a50],
  hair: [0x1e1410, 0x4a2c1a, 0x7a4a24, 0xc49a5a, 0x2a2a2a, 0x8a3a1a, 0xe0c890, 0x6a6a6a],
  shoes: [0xf0f0f0, 0x2a2a2a, 0x8a5a3a, 0x3a5a9a, 0xc83a3a],
};
/** A random crowd member from a seed (deterministic). */
export function randomNPC(seed, extra = {}) {
  const r = rng(seed * 7 + 3), pick = (a) => a[Math.floor(r() * a.length)];
  const female = r() < 0.5;
  const hairStyles = female ? ['long', 'ponytail', 'bob', 'bun'] : ['short', 'spiky', 'buzz', 'curly', 'short'];
  const skin = pick(SKINS);
  const bottom = female && r() < 0.35 ? 'skirt' : r() < 0.15 ? 'shorts' : 'pants';
  return {
    name: `crowd${seed}`, skin, hair: pick(hairStyles), hairColor: pick(PAL.hair), top: pick(['tshirt', 'hoodie', 'jacket', 'tshirt']),
    topColor: pick(PAL.tops), inner: pick([0xffffff, 0x2a2a2a, 0xe0d0b0]), accent: r() < 0.4 ? pick(PAL.tops) : null,
    bottom, bottomColor: pick(PAL.bottoms), legColor: skin, socks: 0xffffff, shoes: pick(PAL.shoes),
    eyes: pick(['#5a3418', '#3a2414', '#3a6a9a', '#4a6a3a']), lashes: female, glasses: r() < 0.15,
    accessory: r() < 0.15 ? 'cap' : null, accessoryColor: pick(PAL.tops), scale: 0.92 + r() * 0.12, expression: 'neutral', ...extra,
  };
}

// ---------- builder ----------
export function createNPC(opts = {}) {
  const o = { skin: 0xf2c6a0, hair: 'short', hairColor: 0x3a2414, top: 'tshirt', topColor: 0x3a6a9a, inner: 0xffffff, accent: null,
    bottom: 'pants', bottomColor: 0x2a3550, legColor: null, socks: 0xffffff, shoes: 0xf0f0f0, eyes: '#5a3418', browColor: null,
    lashes: false, glasses: false, blush: false, freckles: false, accessory: null, accessoryColor: 0xd83a2a, scale: 1, expression: 'neutral', ...opts };
  o.browColor = o.browColor || '#' + new THREE.Color(o.hairColor).multiplyScalar(0.7).getHexString();
  const M = {
    skin: mat(o.skin, { noise: 3, rough: 0.6 }), hair: mat(o.hairColor, { noise: 14, rough: 0.7 }),
    hairHi: mat(new THREE.Color(o.hairColor).multiplyScalar(1.25).getHex(), { noise: 14, rough: 0.65 }),
    top: mat(o.topColor, { noise: 12 }), inner: mat(o.inner, { noise: 6 }), bottom: mat(o.bottomColor, { noise: 12 }),
    shoes: mat(o.shoes, { noise: 4, rough: 0.55 }), sole: mat(0xf4f4f4, { noise: 3, rough: 0.6 }),
    leg: mat(o.legColor ?? o.skin, { noise: 3, rough: 0.6 }), socks: mat(o.socks, { noise: 4 }),
    accent: o.accent != null ? mat(o.accent, { noise: 6 }) : null, acc: mat(o.accessoryColor, { noise: 8 }),
  };
  const r = rng((o.name || 'x').length * 131 + o.topColor % 997);
  const root = new THREE.Group(); root.name = o.name || 'npc';
  const body = new THREE.Group(); body.scale.setScalar(o.scale); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 2.45; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const TW = 2.0, TH = 2.1, TD = 1.0;

  // ---- torso / top ----
  torso.add(at(box(TW, TH, TD, M.top, 0.12), 0, TH / 2, 0));
  if (o.top === 'hoodie') {
    torso.add(at(box(1.3, 0.45, 0.55, M.top, 0.18), 0, TH + 0.05, -0.32, -0.25));         // hood behind the neck (same colour)
    torso.add(at(box(1.1, 0.5, 0.06, M.top, 0.04), 0, 0.55, TD / 2 + 0.02));             // kangaroo pocket
    torso.add(at(box(1.12, 0.06, 0.07, mat(new THREE.Color(o.topColor).multiplyScalar(0.7).getHex()), 0.02), 0, 0.82, TD / 2 + 0.03));
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), M.accent || M.inner); torso.add(at(c, s * 0.18, TH - 0.45, TD / 2 + 0.06)); }
  } else if (o.top === 'jacket') {
    torso.add(at(box(0.7, TH * 0.86, 0.06, M.inner, 0.03), 0, TH * 0.47, TD / 2 + 0.02));   // shirt under the open jacket
    torso.add(at(box(1.5, 0.28, TD + 0.1, M.top, 0.1), 0, TH - 0.02, 0));                 // collar
    torso.add(at(box(TW + 0.04, 0.22, TD + 0.04, M.top, 0.06), 0, 0.1, 0));               // ribbed hem
    if (M.accent) for (const s of [-1, 1]) torso.add(at(box(0.12, TH * 0.9, 0.05, M.accent, 0.02), s * 0.45, TH * 0.48, TD / 2 + 0.03));
  } else {                                                                                  // t-shirt
    torso.add(at(box(0.9, 0.12, 0.05, mat(new THREE.Color(o.topColor).multiplyScalar(0.75).getHex()), 0.03), 0, TH - 0.08, TD / 2 + 0.01));
    if (M.accent) torso.add(at(box(TW + 0.02, 0.28, TD + 0.02, M.accent, 0.04), 0, TH * 0.6, 0));                // chest stripe
  }

  // ---- head ----
  const neck = new THREE.Group(); neck.position.y = TH + 0.12; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.1; neck.add(head);
  const HS = 1.45;
  if (o.scale < 0.85) head.scale.setScalar(1.12);                                           // kids: bigger head
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 });
  const hm = new THREE.Mesh(new THREE.BoxGeometry(HS, HS, HS), [M.skin, M.skin, M.skin, M.skin, faceMat, M.skin]);
  hm.position.y = HS / 2; hm.castShadow = true; head.add(hm);
  const hair = new THREE.Group(); head.add(hair);
  const H = M.hair, Hh = M.hairHi;
  const cap = (h = 0.45) => hair.add(at(box(HS + 0.1, h, HS + 0.1, H, 0.18), 0, HS - h / 2 + 0.2, -0.02));
  switch (o.hair) {
    case 'buzz': hair.add(at(box(HS + 0.06, 0.25, HS + 0.06, H, 0.1), 0, HS + 0.02, 0)); break;
    case 'short':                                                                           // neat short hair with a side part fringe
      cap(0.5); hair.add(at(box(HS + 0.1, 0.55, 0.25, H, 0.1), 0, HS * 0.78, -HS / 2 - 0.05));
      hair.add(at(box(HS * 0.75, 0.28, 0.2, Hh, 0.1), -0.15, HS - 0.05, HS / 2 + 0.05, 0, 0, 0.12));
      for (const s of [-1, 1]) hair.add(at(box(0.15, 0.5, HS * 0.7, H, 0.06), s * (HS / 2 + 0.05), HS * 0.78, -0.1));
      break;
    case 'spiky':                                                                           // tall spikes pointing UP and back (Ohm's hair is fluffy with bangs: different)
      cap(0.45);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2, rr = i % 2 ? 0.35 : 0.2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8 + r() * 0.3, 5), i % 3 ? H : Hh); sp.castShadow = true;
        hair.add(at(sp, Math.sin(a) * rr * HS, HS + 0.5, Math.cos(a) * rr * HS - 0.1, -0.35 - Math.cos(a) * 0.3, 0, Math.sin(a) * 0.4));
      }
      break;
    case 'curly':
      cap(0.4);
      for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, y = HS * (0.75 + r() * 0.5); const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), r() < 0.3 ? Hh : H); c.castShadow = true; const rad = HS * 0.55; if (Math.cos(a) > 0.6 && y < HS * 1.1) continue; hair.add(at(c, Math.sin(a) * rad, y, Math.cos(a) * rad - 0.05)); }
      break;
    case 'bob':                                                                             // chin-length bob with straight fringe
      cap(0.5); hair.add(at(box(HS + 0.2, HS * 0.85, 0.3, H, 0.12), 0, HS * 0.55, -HS / 2 - 0.08));
      for (const s of [-1, 1]) hair.add(at(box(0.25, HS * 0.85, HS + 0.1, H, 0.1), s * (HS / 2 + 0.1), HS * 0.55, -0.02));
      hair.add(at(box(HS + 0.1, 0.32, 0.2, Hh, 0.08), 0, HS - 0.12, HS / 2 + 0.06));
      break;
    case 'long': case 'ponytail': case 'bun':
      cap(0.5);
      hair.add(at(box(HS * 0.9, 0.3, 0.2, Hh, 0.08), 0.12, HS - 0.1, HS / 2 + 0.06, 0, 0, -0.1));                // side-swept fringe
      for (const s of [-1, 1]) hair.add(at(box(0.22, HS * 0.75, HS * 0.6, H, 0.08), s * (HS / 2 + 0.08), HS * 0.62, -0.25));
      if (o.hair === 'long') hair.add(at(box(HS + 0.15, HS * 1.6, 0.35, H, 0.15), 0, HS * 0.2, -HS / 2 - 0.12));
      else if (o.hair === 'ponytail') {
        hair.add(at(box(HS + 0.1, HS * 0.7, 0.3, H, 0.12), 0, HS * 0.62, -HS / 2 - 0.08));
        hair.add(at(box(0.3, 0.2, 0.3, M.acc, 0.08), 0, HS * 0.95, -HS / 2 - 0.3));
        const tail = new THREE.Group(); tail.position.set(0, HS * 0.95, -HS / 2 - 0.35); hair.add(tail); hair.userData.tail = tail;
        tail.add(at(box(0.45, 1.5, 0.4, H, 0.18), 0, -0.7, -0.1, 0.15));
      } else { hair.add(at(box(HS + 0.1, HS * 0.7, 0.3, H, 0.12), 0, HS * 0.62, -HS / 2 - 0.08)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), H); b.castShadow = true; hair.add(at(b, 0, HS + 0.45, -0.35)); }
      break;
  }
  if (o.accessory === 'cap') {
    hair.add(at(box(HS + 0.16, 0.42, HS + 0.16, M.acc, 0.12), 0, HS + 0.08, 0));
    hair.add(at(box(HS * 0.9, 0.08, 0.75, M.acc, 0.04), 0, HS - 0.08, HS / 2 + 0.3));
  } else if (o.accessory === 'headband') {                        // a band round the head (4 strips, open on top)
    const W = HS + 0.36, T = 0.1;
    hair.add(at(box(W, 0.2, T, M.acc, 0.03), 0, HS + 0.08, W / 2 - T / 2), at(box(W, 0.2, T, M.acc, 0.03), 0, HS + 0.08, -W / 2 + T / 2),
      at(box(T, 0.2, W, M.acc, 0.03), W / 2 - T / 2, HS + 0.08, 0), at(box(T, 0.2, W, M.acc, 0.03), -W / 2 + T / 2, HS + 0.08, 0));
  }

  // ---- arms ----
  const shortSleeve = o.top === 'tshirt';
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * (TW / 2 + 0.45), TH - 0.15, 0); torso.add(shoulder);
    shoulder.add(at(box(0.88, shortSleeve ? 0.6 : 1.0, 0.9, M.top, 0.1), 0, shortSleeve ? -0.22 : -0.45, 0));
    if (shortSleeve) shoulder.add(at(box(0.8, 0.5, 0.82, M.skin, 0.08), 0, -0.75, 0));
    const elbow = new THREE.Group(); elbow.position.y = -0.95; shoulder.add(elbow);
    elbow.add(at(box(0.84, 0.95, 0.86, shortSleeve ? M.skin : M.top, 0.1), 0, -0.4, 0));
    if (!shortSleeve && M.accent && o.top !== 'jacket') elbow.add(at(box(0.88, 0.14, 0.9, M.accent, 0.04), 0, -0.6, 0));
    const hand = new THREE.Group(); hand.position.y = -0.9; elbow.add(hand);
    hand.add(at(box(0.72, 0.48, 0.72, M.skin, 0.1), 0, -0.2, 0));
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(1), armR = makeArm(-1);

  // ---- legs ----
  const bare = o.bottom === 'shorts' || o.bottom === 'skirt';
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.5, 0.05, 0); hips.add(hip);
    hip.add(at(box(0.95, 1.12, 0.98, bare ? M.leg : M.bottom, 0.08), 0, -0.55, 0));
    if (o.bottom === 'shorts') hip.add(at(box(1.0, 0.6, 1.02, M.bottom, 0.08), 0, -0.28, 0));
    const knee = new THREE.Group(); knee.position.y = -1.08; hip.add(knee);
    knee.add(at(box(0.92, 1.0, 0.94, bare ? M.leg : M.bottom, 0.08), 0, -0.45, 0));
    if (bare) knee.add(at(box(0.95, 0.4, 0.97, M.socks, 0.06), 0, -0.75, 0));
    const foot = new THREE.Group(); foot.position.y = -0.98; knee.add(foot);
    foot.add(at(box(0.95, 0.34, 1.22, M.shoes, 0.1), 0, -0.13, 0.1));
    foot.add(at(box(0.98, 0.14, 1.28, M.sole, 0.05), 0, -0.32, 0.11));
    return { hip, knee, foot };
  }
  const legL = makeLeg(1), legR = makeLeg(-1);
  if (o.bottom === 'skirt') hips.add(at(box(2.15, 0.9, 1.15, M.bottom, 0.1), 0, -0.25, 0));
  else hips.add(at(box(2.0, 0.4, 1.0, M.bottom, 0.08), 0, -0.05, 0));                        // waist

  // ---- API ----
  const g2 = fc.getContext('2d'); let cur = '';
  function setExpression(expr = o.expression, blink = false) {
    if (!NPC_EXPRESSIONS.includes(expr)) expr = 'neutral';
    const k = expr + blink; if (k === cur) return; cur = k;
    drawFace(g2, 256, 256, o, expr, blink); ft.needsUpdate = true;
  }
  setExpression(o.expression);
  const joints = { root, hips, torso, neck, head, shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
    hipL: legL.hip, kneeL: legL.knee, footL: legL.foot, hipR: legR.hip, kneeR: legR.knee, footR: legR.foot };
  function setPose(pose = {}) {
    for (const [k, j] of Object.entries(joints)) { if (k === 'root') continue; const v = pose[k] || [0, 0, 0]; j.rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); }
    hips.position.y = 2.45 + (pose.hipsY || 0);
    if (hair.userData.tail) hair.userData.tail.rotation.x = -(pose.torso?.[0] || 0) * 0.8 - (pose.head?.[0] || 0) * 0.6 + (pose.tailSwing || 0);
  }
  const handWorld = (side = 'R', target = new THREE.Vector3()) => (side === 'R' ? armR : armL).hand.localToWorld(target.set(0, -0.3, 0));
  return { root, joints, setPose, setExpression, expressions: NPC_EXPRESSIONS, handWorld, height: 5.6 * o.scale, opts: o };
}
