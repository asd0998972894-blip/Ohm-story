// Test: the "city of powers" old town at dusk (lib/city.js).
// Crane down from above the rooftops (street leads to the plaza and the glowing power crystal),
// then settle in front of Ohm walking toward camera with the crystal behind him.
import * as THREE from 'three';
import * as C from '../lib/city.js';
import * as N from '../lib/nature.js';

const PLAZA = [0, -104];

export default {
  duration: 8,
  mood: 'mystery',
  bloom: 0.55,
  setup({ scene, stage, createOhm, lib, lights }) {
    const atmo = C.cityAtmosphere(stage, lights, { preset: 'dusk', shadowCenter: [0, 0, -24], shadowSize: 50 });
    const batch = C.createBatch();

    const street = C.cobbleStreet(scene, { zFrom: 60, zTo: -78 });
    C.cityRow(batch, scene, { side: 1, x: 15, zFrom: 56, zTo: -76, seed: 3, gapAt: [[-20, -28]] });
    C.cityRow(batch, scene, { side: -1, x: 15, zFrom: 56, zTo: -76, seed: 9, gapAt: [[12, 4]] });

    // plaza ringed by taller buildings (opening toward the street at +z)
    const pz = C.plaza(batch, scene, { center: PLAZA, radius: 26 });
    const r = lib.rng(5);
    for (let a = 0.62; a < Math.PI * 2 - 0.6; a += 0.43) {
      const R = 37, fx = Math.sin(a), fz = Math.cos(a);
      const grand = Math.abs(a - Math.PI) < 0.25;
      C.cityBuilding(batch, scene, {
        x: PLAZA[0] + fx * R, z: PLAZA[1] + fz * R, rotY: Math.atan2(-fx, -fz),
        bays: grand ? 4 : 3, floors: grand ? 7 : 4 + Math.floor(r() * 3), depth: 16,
        style: grand ? 'stone' : ['plaster', 'brick', 'stone'][Math.floor(r() * 3)],
        tint: [0xffffff, 0xf3d9c0, 0xd9e8e2, 0xf2cfc4, 0xe6dcc0][Math.floor(r() * 5)],
        seed: 400 + Math.floor(a * 100), zone: 'plaza', sign: grand ? 'ACADEMY' : undefined,
      });
    }
    const crystal = C.powerCrystal(scene, { position: [PLAZA[0], pz.top, PLAZA[1]], height: 15, color: 0x6fd8ff });

    // lamps along both sidewalks + round the plaza
    const lampPos = [];
    for (let z = 50; z > -76; z -= 17) { lampPos.push([12.3, z]); lampPos.push([-12.3, z - 8.5]); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; lampPos.push([PLAZA[0] + Math.sin(a) * 19, PLAZA[1] + Math.cos(a) * 19]); }
    C.streetLamps(batch, scene, { positions: lampPos, lights: 6, focus: [0, -18] });

    // festoon lights zig-zagging across the street
    const spans = [];
    for (let z = 46; z > -72; z -= 13) spans.push([[-14.6, 16.5, z], [14.6, 16.5, z - 6.5]]);
    C.stringLights(scene, { spans, bulbs: 20, sag: 1.8 });

    // a few trees in the plaza for softness
    const treePos = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; if (Math.cos(a) > 0.8) continue; treePos.push([PLAZA[0] + Math.sin(a) * 15, PLAZA[1] + Math.cos(a) * 15]); }
    N.forest(scene, { positions: treePos, seed: 11, kind: 'broadleaf', leaf: 0x3f6a2c, leafVary: 0x7a9a3a, variants: 3, scale: [0.9, 1.1] });

    C.skyline(scene, { center: [0, -60], radius: [95, 190], count: 90 });
    batch.flush(scene);

    const motes = lib.particles(scene, { count: 500, area: 50, height: 24, color: 0xffd9a0, size: 0.09, seed: 3 });
    const ohm = createOhm(); scene.add(ohm.root);
    return { ohm, crystal, atmo, motes, street };
  },
  update(t, { camera, actions: A }, { ohm, crystal, atmo, motes }) {
    atmo.update(t); crystal.update(t); N.tick(t);
    motes.update(t, { drift: 0.5, fall: -0.25 });

    // Ohm walks toward camera along the middle of the street
    const z = -38 + t * 3.0, x = -1.5;
    ohm.root.position.set(x, 0, z);
    ohm.root.rotation.y = Math.sin(t * 0.6) * 0.05;
    ohm.setPose(A.addPose(A.walk(t, { speed: 0.95 }), A.idle(t, 0.3)));
    ohm.setExpression('serious', A.isBlinking(t));

    // crane: high over the rooftops -> low in front of Ohm
    const k = A.progress(t, 0, 4.2, A.ease.inOut);
    const follow = { pos: [x + 3.0, 3.0, z + A.lerp(24, 19, A.progress(t, 4.2, 8))], look: [x + 1.8, 6.2, z - 8] };
    const crane = { pos: [6, 46, 44 - t * 2], look: [0, 10, -104] };
    camera.position.set(...crane.pos.map((v, i) => A.lerp(v, follow.pos[i], k)));
    const look = crane.look.map((v, i) => A.lerp(v, follow.look[i], k));
    camera.fov = A.lerp(42, 34, k); camera.updateProjectionMatrix();
    camera.lookAt(...look);
    camera.rotation.z += Math.sin(t * 1.3) * 0.003;
  },
};
