// You: a royal Indian fighter. Wound turban with a jewelled plume, long split coat, wide sash, curved sword at the hip.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera.
import * as THREE from 'three';
import man from './king-body.js';
import { SHOE, hairs, soft, uneven } from './body.js';
import { clay, egg, stick } from './sculpt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// How strongly the beard grows at a place on the face, 0 to 1.
function beard(p, { mouth }) {
  const d = p.clone().sub(mouth), side = Math.abs(p.z);
  if (side > 0.076 || p.y < mouth.y - 0.072) return 0;
  if (d.y < -0.03 && d.x < -0.06) return 0; // neck
  const top = mouth.y + 0.002 + soft(0.022, 0.066, side) * 0.046; // climbs from the mouth corner to the ear
  let grows = 1 - soft(top - 0.006, top + 0.004, p.y);
  grows *= soft(-0.125, -0.108, d.x);
  if (side < 0.027 && Math.abs(d.y + 0.004) < 0.0125) grows = 0;                           // lips
  if (side < 0.034 && d.y > 0.0085 && d.y < 0.0195 && d.x > -0.03) grows = 1;              // above the lip
  return grows;
}

export const king = {
  name: 'You',
  power: { name: 'Monsoon Blade', colour: 0xff6a1a }, // his energy move, and the colour it glows in
  boost: 0x1fd8cc, // the glow of the booster: teal, like his coat
  style: 'king', spirit: 'elephant', // the animal that comes when he knocks someone out, see spirits.js
  weapon: { style: 'sabre', right: 'sabre', home: { side: 'R', points: [-0.93, -0.36, 0] } }, // see weapon-moves.js and weapons.js
  man,
  size: 1,
  colours: { skin: 0x9a6442, warm: 0xa65a3c, lips: 0x7a3f35, hair: 0x120c0b, iris: 0x3a1f10, coat: 0x1d5553, trim: 0xb98a35, cloth: 0x8e1b2a, metal: 0xd6a03c, pearl: 0xe9dcc2, trousers: 0x5e1722 },

  // Upright, light and proud. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 1.45, heave: 2.6, sway: 0.022, low: 0.012, bounce: 0.014, pose: { spine: -6, head: 3, armF: 46, foreF: 84, armB: 24, foreB: 112 } },
    walk: { stride: 1.4, height: 0.822, bob: 0.012, swing: 7, lift: 0.09, pose: { spine: -7, head: 3 } },
    start: (stand) => { // fists together, a bow of the head, then ready
      const greet = { twist: 0, spine: 2, armF: 22, foreF: 94, armB: 22, foreB: 94, inward: 30 };
      return [
        [0, stand(-0.03, 0.005, { ...greet, head: 2, armF: 12, foreF: 60, armB: 12, foreB: 60, inward: 18 })],
        [0.3, stand(-0.03, 0.005, { ...greet, head: 4 })],
        [0.62, stand(-0.02, 0.02, { ...greet, spine: -16, head: -20 })],
        [0.85, stand(-0.02, 0.02, { ...greet, spine: -15, head: -18 })],
        [1.1, stand(-0.02, 0.01, { ...greet, spine: 1, head: 4 })],
        [1.45, stand(0, 0.012, { spine: -6, head: 3 })],
      ];
    },
    win: (stand) => { // one fist to the sky, the other on his hip. The last 2 seconds repeat
      const proud = { twist: -8, spine: 4, head: 14, armF: -30, foreF: 78, armB: 172, foreB: 8, inward: 4 };
      return [
        [0, stand(0, 0.01, {})],
        [0.3, stand(0, 0.05, { twist: 20, spine: -16, head: -6, armF: 10, foreF: 80, armB: 40, foreB: 120 })],
        [0.62, stand(-0.02, 0.004, { ...proud, spine: 8, head: 20 })],
        [0.9, stand(-0.02, 0.006, proud)],
        [1.9, stand(-0.01, 0.012, { ...proud, spine: 1, armB: 167, foreB: 14, head: 11 })],
        [2.9, stand(-0.02, 0.006, proud)],
      ];
    },
  },

  hairiness: (p, face) => Math.max(beard(p, face) * 0.85, 0.9 * soft(0.16, 0.18, p.y) * (1 - soft(0.02, 0.05, p.x)), 0.85 * (1 - soft(0.03, 0.055, p.x)) * soft(0.04, 0.09, p.y) * (1 - soft(0.076, 0.081, Math.abs(p.z)))),
  bare: (joint, p) => joint === 'head' || (joint.startsWith('fore') && p.y < -0.17) || (joint === 'spine' && p.y > 0.4),

  clothes: [
    { covers: (joint) => /^(thigh|shin|hips)/.test(joint), loose: 0.007, smooth: 2, folds: 0.0012, colour: () => 'trousers' },
    { // the fitted coat
      covers: (joint, p) => joint === 'spine' || joint === 'hips' || joint.startsWith('arm') || (joint.startsWith('fore') && p.y > -0.215),
      loose: (joint) => (joint.startsWith('fore') ? 0.007 : 0.017), smooth: 7, folds: 0.0016,
      colour: (joint, p) => {
        if (joint.startsWith('fore')) return p.y < -0.17 ? 'trim' : 'coat';
        if (joint === 'spine' && p.x > 0.02 && Math.abs(p.z) < 0.03 + Math.max(p.y - 0.2, 0) * 0.16 && Math.abs(p.z) > 0.012 + Math.max(p.y - 0.2, 0) * 0.13) return 'trim';
        return 'coat';
      },
    },
  ],

  parts({ add, band, chest, face }) {
    // ---- beard and moustache, hair by hair
    const roots = [];
    face.points.forEach(({ at, way }, n) => {
      const grows = beard(at, face);
      if (grows < 0.4) return;
      const low = soft(face.mouth.y - 0.01, face.mouth.y - 0.05, at.y), middle = 1 - soft(0.015, 0.05, Math.abs(at.z));
      for (let k = 0; k < 2; k++) {
        const r = (s) => uneven(n * 31 + k * 7 + s) - 0.5;
        roots.push({ at: at.clone().add(V(r(1), r(2), r(3)).multiplyScalar(0.008)), way: way.clone().multiplyScalar(0.8).add(V(0.1 + r(4) * 0.5, -0.75, r(5) * 0.5)), long: 0.008 + low * 0.014 + low * middle * 0.026 + r(6) * 0.008, bend: V(0.25, -0.5, -at.z * 9), thick: 0.0029, shade: 1 + r(7) * 1.2 });
      }
    });
    for (const side of [1, -1]) for (let k = 0; k < 130; k++) { // the moustache sweeps out and curls up
      const r = (s) => uneven(k * 13 + s + side) - 0.5, t = uneven(k * 3 + 1);
      roots.push({ at: face.mouth.clone().add(V(0.006 - t * t * 0.008, 0.013 + r(1) * 0.006, side * (0.003 + t * 0.026))), way: V(0.35 - t * 0.5, -0.12 + r(2) * 0.2, side), long: 0.03 + r(3) * 0.012, bend: V(-0.5, 0.95, 0), thick: 0.0017, shade: 1 + r(4) });
    }
    for (const eye of face.eyes) for (let k = 0; k < 150; k++) { // eyebrows
      const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 150, side = Math.sign(eye.z);
      const at = face.on(eye.y + 0.0175 + 0.006 * Math.sin(t * 2.4) + r(1) * 0.006 * (1.2 - t), eye.z + side * (-0.017 + t * 0.04));
      roots.push({ at, way: V(0.12, 0.25 - t * 0.6, side), long: 0.009, bend: V(-0.1, -0.2, 0), thick: 0.0012, shade: 1 + r(2) });
    }
    add('head', 'hair', hairs(roots));

    // ---- turban, wound in thick folds of cloth
    const wound = { like: 0.17, thick: 0.02, tall: 0.024, folds: 3 };
    add('head', 'cloth',
      band('head', 0.186, { ...wound, out: 0.01, tilt: 0.16 }),
      band('head', 0.206, { ...wound, out: 0.02, tilt: 0.42 }),
      band('head', 0.214, { ...wound, out: 0.022, tilt: -0.1, folds: 5 }),
      band('head', 0.242, { ...wound, out: 0.014, tilt: 0.34 }),
      band('head', 0.252, { ...wound, out: 0.004, tilt: 0.02, folds: 5 }),
      band('head', 0.274, { ...wound, out: -0.018, tilt: 0.22 }),
      clay([egg([0.03, 0.235, 0], [0.108, 0.066, 0.084])], [[-0.11, 0.15, -0.11], [0.16, 0.32, 0.11]], { cell: 0.01 }));
    add('head', 'pearl', band('head', 0.197, { like: 0.17, out: 0.032, thick: 0.003, tilt: 0.29 }), band('head', 0.206, { like: 0.17, out: 0.036, thick: 0.003, tilt: 0.29 }));
    const front = [[0.1, 0.18, -0.05], [0.24, 0.42, 0.05]];
    add('head', 'metal',
      clay([egg([0.168, 0.252, 0], [0.01, 0.024, 0.017]), egg([0.166, 0.222, 0], [0.008, 0.01, 0.009])], front, { cell: 0.0045, blend: 0.006 }),
      ...[1, -1].map((z) => new THREE.TorusGeometry(0.012, 0.0024, 6, 18).translate(0.022, 0.082, 0.089 * z)));
    const plume = [];
    for (let k = 0; k < 90; k++) { const r = (s) => uneven(k * 11 + s) - 0.5; plume.push({ at: V(0.168, 0.268, r(1) * 0.008), way: V(0.25 + r(2) * 0.35, 1, r(3) * 0.35), long: 0.12 + r(4) * 0.04, bend: V(-1.1, 0.1, 0), thick: 0.0022, shade: 1 + r(5) * 0.5 }); }
    add('head', 'pearl', hairs(plume));

    // ---- sash, belt and jewels
    add('spine', 'cloth', ...[-0.03, -0.004, 0.022, 0.048, 0.072].map((y, i) => band('spine', y, { out: 0.02, thick: 0.013, tall: 0.018, folds: i % 2 ? 4 : 6, tilt: i % 2 ? 0.05 : -0.03 })));
    add('spine', 'metal',
      band('spine', 0.094, { out: 0.022, thick: 0.006, tall: 0.007 }),
      clay([egg([0.15, 0.024, 0], [0.013, 0.03, 0.028])], [[0.12, -0.03, -0.05], [0.18, 0.08, 0.05]], { cell: 0.006 }));
    const chain = (drop, wide, size, top) => {
      const count = Math.round((wide + drop) * 300);
      const line = Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1, y = top - drop * (1 - t * t), z = wide * Math.sin(t * Math.PI * 0.5); return V(chest(y, z) + 0.024, y, z); });
      return new THREE.CatmullRomCurve3(line).getSpacedPoints(count).map((at) => new THREE.SphereGeometry(size, 6, 4).translate(...at.toArray()));
    };
    add('spine', 'pearl', ...chain(0.1, 0.078, 0.0058, 0.5), ...chain(0.2, 0.098, 0.005, 0.495));
    add('spine', 'metal', clay([egg([0, 0, 0], [0.01, 0.021, 0.018])], [[-0.02, -0.03, -0.03], [0.02, 0.03, 0.03]], { cell: 0.0045 }).translate(chest(0.28, 0) + 0.024, 0.28, 0));
    add('spine', 'trim', band('spine', 0.552, { like: 0.56, out: 0.021, thick: 0.007, tall: 0.017, tilt: -0.35 }));   // collar
    for (const s of ['F', 'B']) {
      add('arm' + s, 'metal', band('arm' + s, -0.16, { out: 0.014, thick: 0.0045, tall: 0.011 }));
      add('fore' + s, 'metal', band('fore' + s, -0.213, { out: 0.007, thick: 0.004, tall: 0.007 }), band('fore' + s, -0.168, { out: 0.008, thick: 0.003 }));
      add('shin' + s, 'metal', band('shin' + s, -0.36, { out: 0.009, thick: 0.004, tall: 0.007 }));
      add('foot' + s, 'cloth', SHOE([stick([0.175, -0.044, 0.004], [0.212, -0.032, 0.004], 0.016, 0.01), stick([0.212, -0.032, 0.004], [0.212, -0.004, 0.004], 0.01, 0.006)]));
      add('foot' + s, 'metal', band('shin' + s, 0.075, { like: -0.38, out: 0.012, thick: 0.004 }));
    }
    // The sword in its curved case. The hilt goes with the hand when he draws it.
    const box = [[-0.52, -0.24, 0.13], [0.24, 0.14, 0.27]];
    add('hips', 'cloth', clay([stick([0.05, 0.03, 0.21], [-0.16, -0.075, 0.22], 0.015), stick([-0.16, -0.075, 0.22], [-0.34, -0.12, 0.225], 0.014), stick([-0.34, -0.12, 0.225], [-0.47, -0.108, 0.23], 0.013, 0.008)], box, { cell: 0.009 }));
    add('weapon', 'metal', clay([stick([0.06, 0.035, 0.21], [0.15, 0.08, 0.21], 0.01, 0.011), stick([0.045, 0.075, 0.21], [0.09, -0.005, 0.21], 0.007), egg([0.158, 0.084, 0.21], [0.011, 0.022, 0.022])], box, { cell: 0.0065, blend: 0.008 }));
  },

  cloths: [
    { // the long skirt of the coat, open at the front so the legs can kick
      joint: 'hips', columns: 41, rows: 10, stiff: 0.022,
      place: (c, r) => {
        const a = 0.4 + c * (Math.PI * 2 - 0.8), fold = 1 + r * 0.07 * Math.sin(c * Math.PI * 22);
        return [0.026 + Math.cos(a) * (0.132 + 0.125 * r) * fold, 0.03 - 0.5 * r, Math.sin(a) * (0.17 + 0.105 * r) * fold];
      },
      colour: (c, r) => (r > 0.93 ? 'metal' : r > 0.75 || c < 0.04 || c > 0.96 ? 'trim' : 'coat'),
    },
    ...[0.04, -0.025].map((z, i) => ({ // ends of the sash
      joint: 'hips', columns: 4, rows: 10, stiff: 0.012,
      place: (c, r) => [0.17 + 0.02 * r, 0.03 - (0.42 + 0.07 * i) * r, z + (c - 0.5) * (0.05 + 0.03 * r)],
      colour: (c, r) => (r > 0.86 ? 'metal' : 'cloth'),
    })),
    { // the tail of the turban
      joint: 'head', columns: 4, rows: 12, stiff: 0.008,
      place: (c, r) => [-0.085 - 0.1 * r, 0.2 - 0.44 * r, (c - 0.5) * (0.05 + 0.05 * r)],
      colour: (c, r) => (r > 0.9 ? 'metal' : 'cloth'),
    },
  ],
};
