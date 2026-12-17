// Night city (realistic, not blocky): wet asphalt street along the z axis, sidewalks, office towers with
// lit windows, street lamps, neon signs, distant skyline, rain. Purple/blue night palette.
//   const city = nightCity(scene, { length: 160 });  city.update(t) each frame (rain, flicker)
import * as THREE from 'three';
import { rng } from './stage.js';
import { glowSprite } from './fx.js';

const ROAD_W = 12, WALK_W = 4.5;
export const CITY = { ROAD_W, WALK_W, curbX: ROAD_W / 2, facadeX: ROAD_W / 2 + WALK_W };

function windowTexture(seed, { cols = 6, rows = 12, lit = 0.45, warm = 0.5 } = {}) {
  const r = rng(seed); const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const base = document.createElement('canvas'); base.width = 256; base.height = 512;
  const b = base.getContext('2d');
  b.fillStyle = '#1a1824'; b.fillRect(0, 0, 256, 512);                       // facade (diffuse map)
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512);                          // emissive map
  const cw = 256 / cols, rh = 512 / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const px = x * cw + cw * 0.15, py = y * rh + rh * 0.2, w = cw * 0.7, h = rh * 0.6;
    b.fillStyle = '#0c0b12'; b.fillRect(px, py, w, h);                       // dark glass
    if (r() < lit) {
      const p = r();
      const col = p < warm ? `hsl(${32 + r() * 12},90%,${55 + r() * 20}%)` : p < warm + 0.25 ? `hsl(${255 + r() * 30},80%,${62 + r() * 15}%)` : `hsl(${195 + r() * 15},70%,${70 + r() * 15}%)`;
      g.fillStyle = col; g.globalAlpha = 0.45 + r() * 0.55; g.fillRect(px, py, w, h); g.globalAlpha = 1;
      b.fillStyle = col; b.globalAlpha = 0.25; b.fillRect(px, py, w, h); b.globalAlpha = 1;
    }
  }
  const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(base), emissive: mk(g.canvas) };
}

function neonSign(text, color, { px = 90, w = 512, h = 160 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,8,20,0.9)'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 20); g.fill();
  g.strokeStyle = color; g.lineWidth = 6; g.shadowColor = color; g.shadowBlur = 20; g.stroke();
  g.font = `bold ${px}px Loma, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
}

export function nightSky(scene, { top = '#07040f', mid = '#1d1240', horizon = '#3b2370' } = {}) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, horizon);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; return t;
}

export function nightCity(scene, { length = 160, z0 = 40, seed = 11, lamps = 6, rain = false, signs = true, rooftop = null } = {}) {
  const r = rng(seed);
  const group = new THREE.Group(); scene.add(group);
  nightSky(scene);
  scene.fog = new THREE.Fog(0x1a1035, 30, 140);

  // street: dark wet asphalt with lane markings (low roughness = reflections of lights)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, length), new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.28, metalness: 0.35 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, z0 - length / 2); road.receiveShadow = true; group.add(road);
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.5, emissive: 0x222018 });
  for (let z = z0; z > z0 - length; z -= 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.6), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.01, z); group.add(m); }
  for (const s of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(WALK_W, 0.3, length), new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: 0.6 }));
    walk.position.set(s * (ROAD_W / 2 + WALK_W / 2), 0.15, z0 - length / 2); walk.receiveShadow = true; group.add(walk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.32, length), new THREE.MeshStandardMaterial({ color: 0x55525e, roughness: 0.5 }));
    curb.position.set(s * ROAD_W / 2, 0.16, z0 - length / 2); group.add(curb);
  }

  // buildings on both sides
  const texs = [0, 1, 2, 3].map((i) => windowTexture(seed * 10 + i, { cols: 5 + i, rows: 10 + i * 2, lit: 0.35 + i * 0.08, warm: 0.45 }));
  const buildings = [];
  const signTexts = [['ข้าวแกง', '#ffb86b'], ['24 ชม.', '#7dd3fc'], ['โรงแรม', '#e879f9'], ['ร้านยา', '#86efac'], ['คาราโอเกะ', '#f472b6'], ['OPEN', '#a78bfa']];
  let si = 0;
  for (const s of [-1, 1]) {
    for (let z = z0; z > z0 - length;) {
      const w = 7 + r() * 9, d = 8 + r() * 6, h = 14 + Math.pow(r(), 1.5) * 46;
      const tx = texs[Math.floor(r() * 4)];
      if (rooftop && Math.sign(rooftop.x) === s && Math.abs(z - w / 2 - rooftop.z) < w / 2 + (rooftop.d || 14) / 2 + 0.5) { z -= w + 0.4; continue; }
      const m = new THREE.MeshStandardMaterial({ map: tx.map.clone(), emissiveMap: tx.emissive.clone(), emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.55, metalness: 0.25 });
      [m.map, m.emissiveMap].forEach((t) => { t.needsUpdate = true; t.repeat.set(Math.round(d / 5), Math.round(h / 9)); });
      const side = new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.8 });
      const mats = s > 0 ? [side, m, side, side, m, side] : [m, side, side, side, m, side]; // street-facing face lit
      const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mats);
      const x = s * (CITY.facadeX + d / 2), zc = z - w / 2;
      b.position.set(x, h / 2, zc); b.receiveShadow = true; group.add(b);
      buildings.push({ x, z: zc, w, d, h, side: s, mesh: b });
      // ground floor shop: bright window band + neon sign
      if (signs && r() < 0.55) {
        const [txt, col] = signTexts[si++ % signTexts.length];
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), neonSign(txt, col));
        sign.position.set(s * (CITY.facadeX - 0.05), 4.2 + r() * 1.5, zc + (r() - 0.5) * (w - 4));
        sign.rotation.y = -s * Math.PI / 2; group.add(sign);
        const shop = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.35), toneMapped: false }));
        shop.position.set(s * (CITY.facadeX - 0.04), 1.5, zc); shop.rotation.y = -s * Math.PI / 2; group.add(shop);
      }
      z -= w + 0.4 + r() * 1.5;
    }
  }
  // distant skyline at the end of the street
  for (let i = 0; i < 26; i++) {
    const h = 30 + r() * 70, w = 8 + r() * 14;
    const tx = texs[i % 4];
    const m = new THREE.MeshStandardMaterial({ map: tx.map, emissiveMap: tx.emissive, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.6 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m); b.position.set((r() - 0.5) * 150, h / 2, z0 - length - 10 - r() * 40); group.add(b);
  }

  // street lamps (thin poles, warm heads, a few real point lights)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2b33, roughness: 0.4, metalness: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd9a8, emissiveIntensity: 3 });
  const lampList = [];
  let li = 0;
  for (let z = z0 - 6; z > z0 - length; z -= 16) {
    for (const s of [-1, 1]) {
      const x = s * (ROAD_W / 2 + 0.8), zz = z - (s > 0 ? 8 : 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 8), poleMat); pole.position.set(x, 3.75, zz); group.add(pole);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 6), poleMat); arm.rotation.z = Math.PI / 2; arm.position.set(x - s * 1, 7.4, zz); group.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.4), headMat); head.position.set(x - s * 1.9, 7.3, zz); group.add(head);
      glowSprite(group, 2.2, 0xffcf9a, 0.55).position.set(x - s * 1.9, 7.15, zz);
      if (li < lamps) { const pl = new THREE.PointLight(0xffc890, 28, 18, 1.5); pl.position.set(x - s * 1.9, 6.9, zz); group.add(pl); lampList.push(pl); }
      li++;
    }
  }

  // optional walkable rooftop (for the hero)
  let roof = null;
  if (rooftop) {
    const { x, z, h, w = 14, d = 14 } = rooftop;
    const tx = texs[2];
    const m = new THREE.MeshStandardMaterial({ map: tx.map, emissiveMap: tx.emissive, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.6 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); b.receiveShadow = true; group.add(b);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.6, d + 0.4), new THREE.MeshStandardMaterial({ color: 0x24222b, roughness: 0.7 })); top.position.set(x, h + 0.3, z); top.receiveShadow = true; group.add(top);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 8, 6), poleMat); ant.position.set(x - w / 3, h + 4, z - d / 3); group.add(ant);
    const blink = glowSprite(group, 1.2, 0xff3355); blink.position.set(x - w / 3, h + 8.1, z - d / 3);
    roof = { y: h + 0.6, blink };
  }

  // rain: falling streaks around a moving center
  let rainObj = null;
  if (rain) {
    const N = 2600, pos = new Float32Array(N * 6), base = [];
    for (let i = 0; i < N; i++) base.push([(r() - 0.5) * 40, r() * 30, (r() - 0.5) * 40, 0.6 + r() * 0.5]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb8b0e0, transparent: true, opacity: 0.35, depthWrite: false }));
    lines.frustumCulled = false; group.add(lines);
    rainObj = { N, pos, base, geo, lines, center: new THREE.Vector3() };
  }

  return {
    group, buildings, lamps: lampList, roof,
    update(t, { rainCenter = null, rainAmount = 1 } = {}) {
      if (roof) roof.blink.material.opacity = Math.sin(t * 4) > 0.3 ? 1 : 0.1;
      if (rainObj) {
        const { N, pos, base, geo, lines } = rainObj; const c = rainCenter || { x: 0, y: 0, z: 0 };
        lines.material.opacity = 0.35 * rainAmount;
        for (let i = 0; i < N; i++) {
          const [x, y, z, sp] = base[i]; const yy = ((y - t * 28 * sp) % 30 + 30) % 30;
          pos.set([c.x + x, yy, c.z + z, c.x + x + 0.05, yy + 0.9, c.z + z], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
      }
    },
  };
}
