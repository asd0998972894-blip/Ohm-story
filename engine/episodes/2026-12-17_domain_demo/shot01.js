// ตัวอย่าง 10 วินาที: โอม "กางอาณาเขต" (สไตล์ motion graphics พื้นมืด + สีส้ม + ตัวหนังสือขยับ)
// ท่าทางได้แรงบันดาลใจจากฉากกางอาณาเขตในอนิเมะ แต่โอมยังใส่ชุดเดิมตาม character bible
// ไทม์ไลน์ (วินาที):
//   0.0–1.6  ตั้งสมาธิ: โอมก้มหน้า กล้องดันเข้าแบบมุมต่ำ  ข้อความ "ถ้าโอม / เอาจริง..."
//   1.6–3.6  รวมพลัง: ยกมือทำสัญลักษณ์ แสงถูกดูดเข้ามือ แถบพลัง 0→100%
//   3.6      กางอาณาเขต: แสงระเบิด คลื่นกระแทก กล้องสั่น ข้อความใหญ่กระแทกเข้ามา
//   3.6–8.4  อาณาเขต: ดาวหมุนเป็นวง ลำแสงด้านหลัง วงแหวนบนพื้น โอมลอยขึ้น กล้องโคจรรอบตัว
//   8.4–10   ปิดท้าย: "กดติดตาม OHM STORY"
const T_SIGN = 1.6, T_BOOM = 3.6, T_END = 8.4;
const ORANGE = '#ff7a1a', WHITE = '#f2ede8';

export default {
  duration: 10,
  mood: 'studio',
  bloom: 0.55,

  setup({ THREE, scene, camera, createOhm, lib, lights }) {
    // ---------- light: warm key, orange rim, dark world ----------
    lights.key.color.set(0xffd9b8); lights.key.intensity = 2.2; lights.key.position.set(-5, 9, 10);
    lights.rim.color.set(0xff7a2a); lights.rim.intensity = 3.2; lights.rim.position.set(5, 7, -8);
    lights.hemi.intensity = 0.35; lights.fill.color.set(0x3a2a22); lights.fill.intensity = 0.6;
    scene.fog = new THREE.Fog(0x0e0a09, 30, 90);

    // background: radial gradient that brightens after the domain opens (redrawn per frame, small canvas)
    const bgCan = document.createElement('canvas'); bgCan.width = 270; bgCan.height = 480;
    const bgTex = new THREE.CanvasTexture(bgCan); bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;

    // floor: dark, slightly glossy
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x120d0b, roughness: 0.35, metalness: 0.4 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    // radial glow texture (used by orbs, hand light, flare)
    const glowCan = document.createElement('canvas'); glowCan.width = glowCan.height = 128;
    const gg = glowCan.getContext('2d'); const grd = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,190,120,0.85)');
    grd.addColorStop(0.6, 'rgba(255,110,30,0.25)'); grd.addColorStop(1, 'rgba(255,90,20,0)');
    gg.fillStyle = grd; gg.fillRect(0, 0, 128, 128);
    const glowTex = new THREE.CanvasTexture(glowCan); glowTex.colorSpace = THREE.SRGBColorSpace;
    const glowSprite = (scale, color = 0xffffff) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
      s.scale.set(scale, scale, 1); scene.add(s); return s;
    };

    // floating orange orbs (signature of the reference style)
    const orbs = [[-4.5, 7.5, -6, 1.6], [5, 9.5, -9, 2.2], [3.2, 2.5, -4, 1.0], [-6.5, 3.5, -12, 2.6]].map(([x, y, z, s], i) => ({ s: glowSprite(s, 0xffa060), x, y, z, i }));

    // hand energy + light
    const handGlow = glowSprite(0.1, 0xffe0c0);
    const handLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.6); scene.add(handLight);
    const boomLight = new THREE.PointLight(0xffb070, 0, 40, 1.4); boomLight.position.set(0, 5, -2); scene.add(boomLight);
    const flare = glowSprite(0.1, 0xffffff); flare.position.set(0, 4.6, -1.5);

    // particles drawn into the hand while charging
    const r = lib.rng(42);
    const NG = 260, gPos = new Float32Array(NG * 3), gBase = [];
    for (let i = 0; i < NG; i++) gBase.push([r() * 6.283, 4 + r() * 7, (r() - 0.5) * 8, r()]);
    const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    const gather = new THREE.Points(gGeo, new THREE.PointsMaterial({ color: 0xffb27a, size: 0.16, map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    scene.add(gather);

    // domain stars: a spinning galaxy disk + distant star shell
    const NS = 2600, sPos = new Float32Array(NS * 3), sCol = new Float32Array(NS * 3), sBase = [];
    const cA = new THREE.Color(0xff7a1a), cB = new THREE.Color(0xfff1e0), cC = new THREE.Color(0xb48cff);
    for (let i = 0; i < NS; i++) {
      const shell = i > NS * 0.6;
      const rad = shell ? 28 + r() * 20 : 2.5 + Math.pow(r(), 0.7) * 22;
      const arm = Math.floor(r() * 3);
      sBase.push({ shell, rad, a: shell ? r() * 6.283 : arm * 2.094 + rad * 0.22 + (r() - 0.5) * 0.7, y: shell ? (r() - 0.2) * 40 : (r() - 0.5) * (1.2 + rad * 0.12) + 3, sp: (shell ? 0.03 : 0.5 / Math.sqrt(rad)) });
      const c = (r() < 0.55 ? cA : r() < 0.85 ? cB : cC).clone().multiplyScalar(0.6 + r() * 0.8);
      sCol.set([c.r, c.g, c.b], i * 3);
    }
    const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.22, map: glowTex, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    scene.add(stars);

    // light beams radiating from behind Ohm (billboarded group)
    const beams = new THREE.Group(); beams.position.set(0, 4.4, -2.5); scene.add(beams);
    const beamMats = [];
    for (let i = 0; i < 22; i++) {
      const m = new THREE.MeshBasicMaterial({ color: i % 3 ? 0xff8a3a : 0xfff0dd, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const w = 0.06 + r() * 0.22, len = 30 + r() * 25;
      const g = new THREE.PlaneGeometry(w, len); g.translate(0, len / 2, 0);
      const b = new THREE.Mesh(g, m); b.rotation.z = (i / 22) * Math.PI * 2 + r() * 0.2; beams.add(b); beamMats.push([m, 0.25 + r() * 0.6]);
    }

    // shockwaves: one on the floor, one facing the camera
    const ringMat = () => new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), ringMat()); floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.03; scene.add(floorRing);
    const airRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 96), ringMat()); scene.add(airRing);

    // domain floor pattern: concentric rings + spokes (rotates slowly)
    const fpCan = document.createElement('canvas'); fpCan.width = fpCan.height = 1024;
    const fp = fpCan.getContext('2d'); fp.translate(512, 512); fp.strokeStyle = 'rgba(255,140,60,1)';
    for (let k = 1; k <= 9; k++) { fp.lineWidth = k % 3 === 0 ? 5 : 2; fp.beginPath(); fp.arc(0, 0, k * 55, 0, Math.PI * 2); fp.stroke(); }
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; fp.lineWidth = k % 3 ? 1.5 : 4; fp.beginPath(); fp.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); fp.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); fp.stroke(); }
    const fpTex = new THREE.CanvasTexture(fpCan); fpTex.colorSpace = THREE.SRGBColorSpace;
    const domainFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    domainFloor.rotation.x = -Math.PI / 2; domainFloor.position.y = 0.02; scene.add(domainFloor);

    // Ohm
    const ohm = createOhm(); scene.add(ohm.root);

    // HUD: full-screen text layer attached to the camera (kinetic typography)
    const hud = document.createElement('canvas'); hud.width = 1080; hud.height = 1920;
    const hudTex = new THREE.CanvasTexture(hud); hudTex.colorSpace = THREE.SRGBColorSpace;
    const hudPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    hudPlane.renderOrder = 999; hudPlane.position.z = -1; camera.add(hudPlane); scene.add(camera);

    return { THREE, ohm, bgCan, bgTex, orbs, handGlow, handLight, boomLight, flare, gather, gBase, gPos, stars, sBase, sPos, beams, beamMats, floorRing, airRing, domainFloor, hud, hudTex, hudPlane, tmp: new THREE.Vector3() };
  },

  update(t, { camera, actions: A, stage }, S) {
    const { THREE, ohm } = S;
    const P = A.progress, E = A.ease, L = A.lerp;
    const charge = P(t, T_SIGN, T_BOOM, E.in);              // 0→1 while charging
    const dom = P(t, T_BOOM, T_BOOM + 1.2, E.out);           // domain opening
    const sinceBoom = t - T_BOOM;

    // ---------- Ohm acting ----------
    const SIGN = { shoulderR: [-1.45, 0.55, -0.05], elbowR: [-1.75, 0, 0], head: [0.05, 0.05, 0], torso: [0.02, 0.05, 0], shoulderL: [0.05, 0, 0.12] };
    const BOOM = { shoulderR: [-1.5, 0.5, -0.05], elbowR: [-1.7, 0, 0], shoulderL: [-0.35, 0, 0.85], elbowL: [-0.35, 0, 0], head: [-0.12, 0, 0], torso: [-0.1, 0, 0], hipL: [-0.15, 0, 0.12], hipR: [0.05, 0, -0.12], kneeL: [0.3, 0, 0] };
    let pose = A.poseAt([[0, { ...A.POSES.relaxed, head: [0.35, 0, 0] }], [1.2, { ...A.POSES.relaxed, head: [0.3, 0, 0] }], [T_SIGN + 0.45, SIGN, E.back], [T_BOOM - 0.05, SIGN], [T_BOOM + 0.25, BOOM, E.out]], t);
    pose = A.addPose(pose, A.idle(t, 1));
    if (t > T_SIGN && t < T_BOOM) { const q = charge * 0.02; pose = A.addPose(pose, { torso: [Math.sin(t * 61) * q, 0, Math.sin(t * 47) * q] }); } // trembling with power
    ohm.setPose(pose);
    ohm.setExpression(t < 1.2 ? 'serious' : t < T_BOOM ? 'determined' : 'angry', t < T_BOOM ? A.isBlinking(t) : false);
    const lift = P(t, T_BOOM + 0.2, T_BOOM + 2.0, E.inOut) * 0.9;
    ohm.root.position.y = lift + (t > T_BOOM ? Math.sin(t * 1.8) * 0.08 * lift : 0);
    ohm.root.updateMatrixWorld(true);
    const hand = ohm.joints.elbowR.localToWorld(S.tmp.set(0, -1.15, 0.2)).clone();

    // ---------- camera ----------
    const orbit = P(t, T_BOOM + 1.0, T_END, E.inOut);
    const ang = L(-0.15, 0.85, orbit), rad = L(17, 16, orbit);
    const track = [
      [0, { pos: [2.5, 2.2, 17], look: [0, 4.6, 0], fov: 38 }],
      [T_SIGN, { pos: [1.4, 3.0, 13.5], look: [0, 4.8, 0], fov: 38 }],
      [T_BOOM - 0.15, { pos: [0.6, 4.4, 12], look: [-0.1, 6.0, 0], fov: 32 }],
      [T_BOOM, { pos: [0.4, 4.6, 10.5], look: [-0.1, 5.9, 0], fov: 27 }, E.in],     // crash zoom
      [T_BOOM + 1.0, { pos: [Math.sin(-0.15) * 17, 2.5, Math.cos(-0.15) * 17], look: [0, 5.5, 0], fov: 40 }, E.out],
    ];
    if (t <= T_BOOM + 1.0) {
      // reuse lib camera easing via inline lerp (same as lib.cameraAt)
      let a = track[0], b = track[0], k = 0;
      for (let i = 0; i < track.length - 1; i++) if (t >= track[i][0] && t <= track[i + 1][0]) { a = track[i]; b = track[i + 1]; k = P(t, a[0], b[0], b[2] || E.inOut); break; }
      if (t > track[track.length - 1][0]) { a = b = track[track.length - 1]; }
      camera.position.set(L(a[1].pos[0], b[1].pos[0], k), L(a[1].pos[1], b[1].pos[1], k), L(a[1].pos[2], b[1].pos[2], k));
      camera.fov = L(a[1].fov, b[1].fov, k);
      camera.lookAt(L(a[1].look[0], b[1].look[0], k), L(a[1].look[1], b[1].look[1], k), L(a[1].look[2], b[1].look[2], k));
    } else {
      const endPush = P(t, T_END, 10, E.inOut);
      const h = L(2.5, 4.5, orbit) - endPush * 0.5;
      const rr = rad - endPush * 1.5;
      camera.position.set(Math.sin(ang) * rr, h, Math.cos(ang) * rr);
      camera.fov = L(40, 39, orbit);
      camera.lookAt(0, L(5.7, 5.9, orbit) + lift * 0.5, 0);
    }
    camera.updateProjectionMatrix();
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
    if (sinceBoom > 0 && sinceBoom < 1.0) {                 // impact shake
      const s = (1 - sinceBoom) ** 2 * 0.06;
      camera.rotation.x += Math.sin(t * 93) * s; camera.rotation.y += Math.sin(t * 71 + 1) * s; camera.rotation.z += Math.sin(t * 57) * s;
    } else if (t > T_SIGN && t < T_BOOM) {                  // building rumble
      const s = charge * 0.004; camera.rotation.x += Math.sin(t * 80) * s; camera.rotation.y += Math.sin(t * 67) * s;
    }

    // ---------- background ----------
    const bg = S.bgCan.getContext('2d'), W = 270, H = 480;
    const glow = 0.25 + charge * 0.25 + dom * 0.75;
    const gr = bg.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.75);
    gr.addColorStop(0, `rgb(${Math.round(42 + 120 * dom)},${Math.round(28 + 45 * dom)},${Math.round(22 + 20 * dom)})`);
    gr.addColorStop(0.35 + 0.1 * glow, `rgb(${Math.round(24 + 30 * dom)},${Math.round(17 + 8 * dom)},${Math.round(15 + 18 * dom)})`);
    gr.addColorStop(1, 'rgb(10,7,7)');
    bg.fillStyle = gr; bg.fillRect(0, 0, W, H); S.bgTex.needsUpdate = true;

    // ---------- orbs ----------
    for (const o of S.orbs) o.s.position.set(o.x + Math.sin(t * 0.4 + o.i) * 0.6, o.y + Math.sin(t * 0.7 + o.i * 2) * 0.4, o.z);

    // ---------- charging energy ----------
    const handPow = t < T_BOOM ? charge : Math.max(0, 1 - sinceBoom * 2);
    S.handGlow.position.copy(hand); S.handGlow.scale.setScalar(0.2 + handPow * 0.9 + Math.sin(t * 40) * 0.08 * handPow);
    S.handGlow.material.opacity = Math.min(0.85, handPow * 1.2);
    S.handLight.position.copy(hand).add(S.tmp.set(0, 0, 0.8)); S.handLight.intensity = handPow * 9;
    S.gather.material.opacity = t > T_SIGN && t < T_BOOM ? 0.9 * P(t, T_SIGN, T_SIGN + 0.4) : 0;
    for (let i = 0; i < S.gBase.length; i++) {
      const [a, d0, h0, ph] = S.gBase[i];
      const k = ((t - T_SIGN) * (0.55 + ph * 0.6) + ph) % 1;    // each particle loops inward
      const dd = d0 * (1 - k) ** 1.6, aa = a + k * 2.5;
      S.gPos.set([hand.x + Math.cos(aa) * dd, hand.y + h0 * 0.25 * (1 - k) + Math.sin(aa) * dd * 0.6, hand.z + Math.sin(aa) * dd * 0.5], i * 3);
    }
    S.gather.geometry.attributes.position.needsUpdate = true;

    // ---------- the burst ----------
    const flash = sinceBoom >= 0 ? Math.exp(-sinceBoom * 5) : 0;
    S.flare.scale.setScalar(0.1 + flash * 40 + dom * 6); S.flare.material.opacity = Math.min(1, flash * 1.5 + dom * 0.35);
    S.boomLight.intensity = flash * 400 + dom * 25;
    stage.bloomPass.strength = 0.55 + charge * 0.15 + flash * 1.8 + dom * 0.25;
    const wave = sinceBoom >= 0 ? P(t, T_BOOM, T_BOOM + 1.4, E.out) : 0;
    S.floorRing.scale.setScalar(0.1 + wave * 40); S.floorRing.material.opacity = sinceBoom >= 0 ? (1 - wave) * 1.0 : 0;
    const wave2 = sinceBoom >= 0 ? P(t, T_BOOM, T_BOOM + 0.9, E.out) : 0;
    S.airRing.position.set(hand.x, hand.y, hand.z); S.airRing.quaternion.copy(camera.quaternion);
    S.airRing.scale.setScalar(0.1 + wave2 * 18); S.airRing.material.opacity = sinceBoom >= 0 ? (1 - wave2) * 0.9 : 0;

    // ---------- the domain ----------
    S.beams.quaternion.copy(camera.quaternion); S.beams.rotateZ(t * 0.12);
    S.beams.children.forEach((b, i) => { b.scale.y = 0.2 + dom * 0.8; });
    S.beamMats.forEach(([m, base], i) => { m.opacity = dom * base * (0.65 + 0.35 * Math.sin(t * 2 + i * 1.7)) * 0.55 + flash * 0.4; });
    S.domainFloor.material.opacity = dom * (0.28 + 0.07 * Math.sin(t * 3)); S.domainFloor.rotation.z = t * 0.15; S.domainFloor.scale.setScalar(0.3 + dom * 0.7);
    S.stars.material.opacity = dom;
    for (let i = 0; i < S.sBase.length; i++) {
      const s = S.sBase[i];
      const grow = s.shell ? 1 : 0.15 + 0.85 * dom;
      const a = s.a + Math.max(0, sinceBoom) * s.sp;
      S.sPos.set([Math.cos(a) * s.rad * grow, s.shell ? s.y : 3 + (s.y - 3) * grow, Math.sin(a) * s.rad * grow - (s.shell ? 10 : 0)], i * 3);
    }
    S.stars.geometry.attributes.position.needsUpdate = true;

    // ---------- HUD (kinetic typography) ----------
    const fh = 2 * Math.tan((camera.fov * Math.PI) / 360);
    S.hudPlane.scale.set(fh * camera.aspect, fh, 1);
    drawHud(S.hud.getContext('2d'), t, { P, E, L, charge, flash });
    S.hudTex.needsUpdate = true;
  },
};

// ===================== typography helpers =====================
const FONT = (px) => `bold ${px}px Loma, sans-serif`;
function pop(t, t0, dur = 0.35) {                // scale-in with overshoot, returns [scale, alpha]
  const k = Math.max(0, Math.min(1, (t - t0) / dur));
  const s = k <= 0 ? 0 : 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
  return [s, Math.min(1, k * 3)];
}
function fadeOut(t, t0, dur = 0.25) { return 1 - Math.max(0, Math.min(1, (t - t0) / dur)); }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, px, color, { scale = 1, alpha = 1, rot = 0, shadow = true } = {}) {
  if (alpha <= 0 || scale <= 0) return;
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.font = FONT(px); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (shadow) { g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 24; g.shadowOffsetY = 6; }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
function pill(g, s, x, y, px, { fill = ORANGE, color = '#1a0f0a', stroke = null, scale = 1, alpha = 1, rot = 0 } = {}) {
  if (alpha <= 0 || scale <= 0) return;
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(scale, scale);
  g.font = FONT(px); const w = g.measureText(s).width + px * 1.1, h = px * 1.55;
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 20; g.shadowOffsetY = 6;
  rrect(g, -w / 2, -h / 2, w, h, h * 0.32);
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.shadowColor = 'transparent';
  if (stroke) { g.lineWidth = 6; g.strokeStyle = stroke; g.stroke(); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, px * 0.04); g.restore();
}

function drawHud(g, t, { P, E, L, charge, flash }) {
  g.clearRect(0, 0, 1080, 1920);
  const out1 = fadeOut(t, T_SIGN - 0.15), out2 = fadeOut(t, T_BOOM - 0.1, 0.1), out3 = fadeOut(t, T_END - 0.2);

  // beat 1: hook
  let [s, a] = pop(t, 0.15); text(g, 'ถ้าโอม', 540, 300, 96, WHITE, { scale: s, alpha: a * out1 });
  [s, a] = pop(t, 0.6); text(g, 'เอาจริง...', 540, 420, 130, ORANGE, { scale: s, alpha: a * out1 });
  [s, a] = pop(t, 0.3); pill(g, 'ตั้งสมาธิ', 540, 1560, 58, { fill: 'rgba(20,14,12,0.85)', color: WHITE, scale: s, alpha: a * out1 });

  // beat 2: power bar counting up
  if (t > T_SIGN - 0.1 && t < T_BOOM) {
    [s, a] = pop(t, T_SIGN - 0.05);
    g.save(); g.globalAlpha = a * out2; g.translate(540, 330); g.scale(s, s);
    text(g, 'รวมพลัง', 0, -80, 96, WHITE);
    const bw = 720, bh = 64, seg = 12;
    rrect(g, -bw / 2, 0, bw, bh, bh / 2); g.fillStyle = 'rgba(12,8,7,0.9)'; g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.12)'; g.stroke();
    const fillW = Math.max(bh, bw * charge);
    rrect(g, -bw / 2, 0, fillW, bh, bh / 2); const lg = g.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    lg.addColorStop(0, '#ffb36b'); lg.addColorStop(1, ORANGE); g.fillStyle = lg; g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 1; i < seg; i++) g.fillRect(-bw / 2 + (bw * i) / seg - 2, 6, 4, bh - 12);
    text(g, `${Math.round(charge * 100)}%`, 0, bh + 70, 84, charge > 0.98 ? ORANGE : 'rgba(242,237,232,0.7)', { shadow: false });
    g.restore();
    [s, a] = pop(t, T_SIGN); pill(g, 'ชาร์จเต็มหลอด', 540, 1560, 58, { fill: 'rgba(20,14,12,0.85)', color: WHITE, scale: s, alpha: a * out2 });
  }

  // beat 3: the slam
  if (t >= T_BOOM) {
    const k = P(t, T_BOOM, T_BOOM + 0.22, E.out);
    const sl = L(2.6, 1, k), shake = Math.max(0, 1 - (t - T_BOOM) * 2.5) * 14;
    const toTop = P(t, T_BOOM + 1.6, T_BOOM + 2.2, E.inOut);
    const y = L(520, 300, toTop), sc = sl * L(1, 0.72, toTop);
    text(g, 'กางอาณาเขต', 540 + Math.sin(t * 90) * shake, y + Math.cos(t * 77) * shake, 150, WHITE, { scale: sc, alpha: Math.min(1, k * 2) * out3 });
    [s, a] = pop(t, T_BOOM + 0.35, 0.3);
    pill(g, 'แดนแสงโอม', 540, L(680, 430, toTop), L(84, 66, toTop), { scale: s, alpha: a * out3, rot: -0.04 });
    [s, a] = pop(t, T_BOOM + 2.6);
    pill(g, 'ใครเข้ามา = หยุดนิ่ง', 540, 1560, 56, { fill: 'rgba(20,14,12,0.85)', color: WHITE, stroke: ORANGE, scale: s, alpha: a * out3 });
  }

  // end card
  if (t >= T_END) {
    g.fillStyle = `rgba(10,7,7,${0.45 * P(t, T_END, T_END + 0.5)})`; g.fillRect(0, 0, 1080, 1920);
    [s, a] = pop(t, T_END + 0.1); text(g, 'กดติดตาม', 540, 1380, 120, WHITE, { scale: s, alpha: a });
    [s, a] = pop(t, T_END + 0.4); pill(g, 'OHM STORY', 540, 1540, 86, { scale: s, alpha: a });
  }

  // white flash on impact
  if (flash > 0.01) { g.fillStyle = `rgba(255,240,225,${Math.min(1, flash * 1.1)})`; g.fillRect(0, 0, 1080, 1920); }
}
