// The Beast: a jaguar warrior. Spotted suit, his face between the jaws of a jaguar head, green feathers, gold and jade, claws.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera (his right side).
import * as THREE from 'three';
import man from './jaguar-body.js';
import { SANDAL, hairs, soft, uneven } from './body.js';
import { clay, egg, stick, together } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Low, open arms, always moving: he wants to grab you.
const READY = { spine: -23, head: 16, twist: 14, armF: 50, foreF: 56, armB: 34, foreB: 84, inward: -12 };

export const jaguar = {
  name: 'The Beast',
  power: { name: 'Night Hunt', colour: 0x22d98c },
  boost: 0xff8420, // the glow of the booster: orange, like his fur
  style: 'jaguar', // his own punches and kicks, see fight-moves.js
  spirit: 'tiger', // the animal that comes when he knocks someone out, see spirits.js
  weapon: { style: 'heavy', right: 'club', home: { side: 'L', points: [-0.91, -0.41, 0] } },
  man,
  size: 1.01,
  colours: { skin: 0x9a5f3e, warm: 0x96492f, lips: 0x73402f, hair: 0x100c0c, iris: 0x24140c, fur: 0xc07c30, belly: 0xd9c39a, spot: 0x1b110d, mouth: 0x6d2220, tooth: 0xe6dcc0, eye: 0xe0a51f, gold: 0xd09b36, jade: 0x2f9a83, cloth: 0xd8cdb4, red: 0xa3281f, feather: 0x1f7a4a, bright: 0x35a86b, wood: 0x6b4527, leather: 0x4a2e1c, stone: 0x17161c },

  // Crouched and restless, like a cat before it jumps. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 1.25, heave: 3.2, sway: 0.042, low: 0.062, bounce: 0.02, pose: READY },
    walk: { stride: 1.4, height: 0.782, bob: 0.02, swing: 14, lift: 0.1, pose: { ...READY, spine: -20, head: 14 } },
    start: (stand) => { // crouches down, looks left and right, then jumps up and roars
      const low = { twist: 4, spine: -46, head: 34, armF: 58, foreF: 24, armB: 40, foreB: 34, inward: -14 };
      const roar = { twist: 0, spine: 6, head: 22, armF: 62, foreF: 66, armB: 62, foreB: 66, inward: -52 };
      return [
        [0, stand(0, 0.15, low)],
        [0.25, stand(0.02, 0.17, { ...low, headTurn: 26 })],
        [0.55, stand(0.02, 0.17, { ...low, headTurn: -26 })],
        [0.72, stand(0, 0.19, { ...low, spine: -50 })],
        [0.92, stand(-0.02, 0.01, roar)],
        [1.16, stand(-0.02, 0.018, { ...roar, spine: 9, head: 26 })],
        [1.45, stand(0, 0.062, READY)],
      ];
    },
    win: (stand) => { // roars at the sky, then crouches again and breathes hard. The last 2 seconds repeat
      const roar = { twist: 0, spine: 10, head: 26, armF: 70, foreF: 60, armB: 70, foreB: 60, inward: -56 };
      const low = { twist: 8, spine: -34, head: 24, armF: 40, foreF: 40, armB: 30, foreB: 50, inward: -18 };
      return [
        [0, stand(0, 0.062, READY)],
        [0.3, stand(0, 0.15, { ...low, spine: -44 })],
        [0.6, stand(-0.02, 0.006, roar)],
        [1.15, stand(-0.02, 0.014, { ...roar, spine: 13, head: 30, inward: -62 })],
        [1.7, stand(0, 0.11, low)],
        [2.2, stand(0, 0.125, { ...low, spine: -38, armF: 37 })],
        [2.7, stand(0, 0.11, low)],
        [3.2, stand(0, 0.125, { ...low, spine: -38, armF: 37 })],
        [3.7, stand(0, 0.11, low)],
      ];
    },
  },

  // Black war paint across the eyes.
  hairiness: (p, { eyes }) => {
    const up = p.y - eyes[0].y;
    if (p.x < 0.04) return 0;
    return soft(-0.03, -0.02, up) * (1 - soft(0.012, 0.022, up)) * 0.86;
  },
  bare: (joint, p) => joint === 'head' || (joint.startsWith('fore') && p.y < -0.2) || joint.startsWith('foot') || (joint.startsWith('shin') && p.y < -0.33) || (joint === 'spine' && p.y > 0.36 && Math.abs(p.z) < 0.17),

  clothes: [
    { // the jaguar suit, light on the chest, belly and inner side
      covers: (joint, p) => (joint === 'spine' && !(p.x > 0.02 && p.y > 0.47 && Math.abs(p.z) < 0.07)) || joint === 'hips' || /^(arm|thigh)/.test(joint) || (joint.startsWith('shin') && p.y > -0.36) || (joint.startsWith('fore') && p.y > -0.222),
      loose: 0.011, smooth: 2, folds: 0.0014,
      colour: (joint, p) => (joint === 'spine' && p.x > 0.05 && p.y < 0.45 && Math.abs(p.z) < 0.085 ? 'belly' : 'fur'),
    },
  ],

  parts({ add, band, chest, face, layer }) {
    const eye = face.eyes[0], mouth = face.mouth, brow = eye.y + 0.036, roots = [];
    // ---- the pattern of the fur: broken rings on the body, solid spots on the arms and legs
    const pattern = (points, space, ring) => {
      const placed = [];
      points.map((point, n) => ({ ...point, n })).sort((a, b) => uneven(a.n) - uneven(b.n)).forEach(({ joint, at, way, spot = at, n, id }) => {
        if (placed.some((other) => other.distanceToSquared(spot) < space * space)) return;
        placed.push(spot);
        const size = (0.8 + uneven(n + 5) * 0.45) * space * 0.3, turn = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), way);
        const mark = ring(joint) ? new THREE.TorusGeometry(size, size * 0.36, 4, 9, 5.2) : new THREE.SphereGeometry(size * 0.85, 7, 4);
        mark.userData.id = id;
        add(joint, 'spot', mark.rotateZ(uneven(n) * 6).scale(1, 0.75, ring(joint) ? 0.28 : 0.17).applyQuaternion(turn).translate(...at.toArray()));
      });
    };
    const suit = layer(0);
    pattern(suit.filter(({ joint, at }) => joint === 'spine' && at.y > 0.09 && at.y < 0.5 && !(at.x > 0.05 && Math.abs(at.z) < 0.09)), 0.056, () => true);
    pattern(suit.filter(({ joint, at }) => (/^thigh/.test(joint) && at.y < -0.05) || (/^arm/.test(joint) && at.y < 0.03)), 0.05, (joint) => joint.startsWith('thigh'));
    pattern(suit.filter(({ joint, at }) => (/^shin/.test(joint) && at.y > -0.3) || (/^fore/.test(joint) && at.y > -0.17)), 0.04, () => false);

    // ---- the jaguar head: a hood with the upper jaw over his forehead and the lower jaw under his chin
    const hood = together([
      egg([0.015, 0.125, 0], [0.13, 0.145, 0.108])(), egg([0.065, brow + 0.062, 0], [0.105, 0.072, 0.09])(),
      egg([0.165, brow + 0.036, 0], [0.074, 0.034, 0.055])(), egg([0.19, brow + 0.03, 0.022], [0.046, 0.032, 0.032])(), egg([0.19, brow + 0.03, -0.022], [0.046, 0.032, 0.032])(),
      ...[1, -1].flatMap((z) => [egg([0.105, brow + 0.105, 0.048 * z], [0.034, 0.017, 0.026])(), egg([-0.012, brow + 0.128, 0.076 * z], [0.017, 0.036, 0.032])()]),
    ], 0.022);
    const opening = egg([0.155, 0.082, 0], [0.118, 0.108, 0.081])();
    const shape = clay([() => (x, y, z) => Math.max(hood(x, y, z), -opening(x, y, z), 0.0 - y)], [[-0.13, -0.01, -0.125], [0.26, 0.37, 0.125]], { cell: 0.0085 });
    add('head', 'fur', shape);
    const skin = shape.attributes, points = [];
    for (let i = 0; i < skin.position.count; i++) {
      const at = V().fromBufferAttribute(skin.position, i), way = V().fromBufferAttribute(skin.normal, i);
      if (opening(at.x, at.y, at.z) > 0.012 && at.y > 0.02 && at.x < 0.15 && !(at.x > 0.07 && Math.abs(at.z) > 0.03 && at.y > brow + 0.06)) points.push({ joint: 'head', at, way });
    }
    pattern(points, 0.034, () => false);
    add('head', 'fur', clay([
      ...[1, -1].flatMap((z) => [stick([0.015, 0.035, 0.088 * z], [0.1, 0.0, 0.066 * z], 0.02, 0.017), stick([0.1, 0.0, 0.066 * z], [0.178, -0.004, 0.022 * z], 0.017, 0.018)]),
      egg([0.182, -0.006, 0], [0.026, 0.017, 0.032]),
    ], [[-0.02, -0.04, -0.12], [0.22, 0.07, 0.12]], { cell: 0.0075, blend: 0.02 }));
    add('head', 'spot', clay([egg([0.234, brow + 0.052, 0], [0.013, 0.014, 0.022])], [[0.21, brow + 0.03, -0.03], [0.26, brow + 0.075, 0.03]], { cell: 0.005 }));
    for (const z of [1, -1]) {
      // each eye sits on the surface, looking forward and a little outwards
      const out = V(0.86, 0.12, 0.5 * z).normalize(), at = V(0.1, brow + 0.074, 0.046 * z);
      while (hood(at.x, at.y, at.z) < 0) at.addScaledVector(out, 0.001);
      const look = (shape, far) => shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), out)).translate(...at.clone().addScaledVector(out, far).toArray());
      add('head', 'spot', look(new THREE.TorusGeometry(0.0145, 0.0042, 8, 22).scale(1.15, 0.85, 1), 0.001));
      add('head', 'eye', look(new THREE.SphereGeometry(0.0145, 16, 12).scale(1.1, 0.8, 0.6), 0));
      add('head', 'spot', look(new THREE.SphereGeometry(0.0055, 10, 8).scale(0.55, 1.6, 0.6), 0.0075));
      add('head', 'mouth', new THREE.SphereGeometry(0.016, 10, 8).scale(0.45, 1.2, 0.9).translate(0.0, brow + 0.128, 0.079 * z)); // inside of the ear
      const tooth = (x, y, side, tall, wide, way) => add('head', 'tooth', new THREE.ConeGeometry(wide, tall, 8).rotateX(way < 0 ? Math.PI : 0).rotateZ(way * 0.12).translate(x, y + (way * tall) / 2, side * z));
      tooth(0.205, brow + 0.012, 0.036, 0.046, 0.0085, -1);
      tooth(0.187, 0.004, 0.027, 0.036, 0.0075, 1);
      for (const [x, side] of [[0.224, 0.009], [0.22, 0.022], [0.178, 0.048], [0.155, 0.054], [0.132, 0.06]]) tooth(x, brow + 0.01, side, 0.016, 0.0052, -1);
      for (const [x, side] of [[0.2, 0.008], [0.155, 0.043], [0.13, 0.054], [0.108, 0.062]]) tooth(x, 0.01, side, 0.014, 0.005, 1);
      for (let k = 0; k < 9; k++) { const r = (s) => uneven(k * 41 + s + z) - 0.5; roots.push({ at: V(0.205 + r(1) * 0.02, brow + 0.034 + r(2) * 0.014, 0.046 * z), way: V(0.2, r(3) * 0.5, z), long: 0.075, bend: V(-0.4, -0.3, 0), thick: 0.0008, shade: 6 }); } // whiskers
    }
    for (const e of face.eyes) for (let k = 0; k < 120; k++) {
      const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 120, side = Math.sign(e.z);
      roots.push({ at: face.on(e.y + 0.0165 + 0.004 * Math.sin(t * 2.6) + r(1) * 0.007, e.z + side * (-0.018 + t * 0.042)), way: V(-0.05, 0.2 - t * 0.5, side), long: 0.0095, bend: V(-0.3, -0.2, 0), thick: 0.0012, shade: 1 + r(2) });
    }
    add('head', 'hair', hairs(roots));

    // ---- a fan of long feathers behind the head
    const fan = (colour, many, long, thick, back, seed) => {
      const plume = [];
      for (let k = 0; k < many; k++) {
        const r = (s) => uneven(k * 11 + s + seed) - 0.5, a = ((k + 0.5) / many - 0.5) * 2.5;
        plume.push({ at: V(-0.055 - back, 0.262 + Math.cos(a) * 0.02, Math.sin(a) * 0.06), way: V(-0.62 + r(1) * 0.3, Math.cos(a), Math.sin(a) * 1.05), long: long * (0.9 + r(2) * 0.25) * (0.75 + 0.25 * Math.cos(a)), bend: V(-0.75, -0.35, Math.sin(a) * 0.2), thick, shade: 1 + r(3) * 0.6 });
      }
      add('head', colour, hairs(plume));
    };
    fan('feather', 70, 0.4, 0.0085, 0.012, 1);
    fan('bright', 46, 0.29, 0.008, 0.004, 2);
    fan('red', 34, 0.13, 0.008, -0.004, 3);
    add('head', 'gold', new THREE.TorusGeometry(0.066, 0.009, 8, 26, Math.PI).rotateY(Math.PI / 2).rotateZ(0.5).translate(-0.045, 0.245, 0));

    // ---- jade beads and a gold sun on the chest
    for (const [drop, wide, size, colour] of [[0.055, 0.082, 0.0105, 'jade'], [0.1, 0.1, 0.0085, 'gold']]) {
      const line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1, y = 0.495 - drop * (1 - t * t), z = wide * Math.sin(t * Math.PI * 0.5); return V(chest(y, z) + 0.016, y, z); }));
      add('spine', colour, ...line.getSpacedPoints(Math.round(0.24 / size)).map((at) => new THREE.SphereGeometry(size, 8, 6).translate(...at.toArray())));
    }
    const sun = (shape) => shape.rotateY(Math.PI / 2).translate(chest(0.335, 0) + 0.022, 0.335, 0);
    add('spine', 'gold', sun(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 28).rotateX(Math.PI / 2)), ...Array.from({ length: 12 }, (_, k) => sun(new THREE.ConeGeometry(0.0085, 0.024, 4).translate(0, 0.05, 0).rotateZ((k / 12) * Math.PI * 2))));
    add('spine', 'jade', sun(new THREE.SphereGeometry(0.018, 16, 10).scale(1, 1, 0.5).translate(0, 0, 0.005)), sun(new THREE.TorusGeometry(0.031, 0.0035, 6, 28).translate(0, 0, 0.005)));

    // ---- waist cloth with a knot
    add('spine', 'cloth', ...[-0.034, -0.01, 0.014].map((y, i) => band('spine', y, { out: 0.018, thick: 0.01, tall: 0.015, folds: 5, tilt: i === 1 ? 0.04 : -0.02 })));
    add('spine', 'red', band('spine', 0.036, { out: 0.018, thick: 0.006, tall: 0.008 }), clay([egg([chest(-0.01, 0) + 0.036, -0.01, 0], [0.018, 0.026, 0.036])], [[0.08, -0.05, -0.06], [0.28, 0.03, 0.06]], { cell: 0.007 }));

    for (const s of ['F', 'B']) {
      add('arm' + s, 'gold', band('arm' + s, -0.13, { out: 0.013, thick: 0.004, tall: 0.013 }));
      add('arm' + s, 'jade', band('arm' + s, -0.112, { out: 0.014, thick: 0.0035 }), band('arm' + s, -0.148, { out: 0.014, thick: 0.0035 }));
      // furry cuffs and claws over the fists
      const cuff = (joint, y, at, many, long) => {
        const spot = band(joint, y, { like: at, out: 0.012, thick: 0.004, tall: 0.008 }).attributes, fur = [];
        for (let k = 0; k < many; k++) { const r = (q) => uneven(k * 37 + q) - 0.5, i = Math.floor(uneven(k) * spot.position.count), out = V().fromBufferAttribute(spot.normal, i); fur.push({ at: V().fromBufferAttribute(spot.position, i), way: V(out.x * 0.6 + r(1) * 0.4, -1 + r(2) * 0.4, out.z * 0.6 + r(3) * 0.4), long: long + r(4) * 0.012, bend: V(0, -0.6, 0), thick: 0.0033, shade: 1 + r(5) * 0.8 }); }
        add(joint, 'fur', hairs(fur));
      };
      cuff('fore' + s, -0.2, -0.2, 230, 0.026);
      cuff('shin' + s, -0.33, -0.33, 260, 0.045);
      add('fore' + s, 'leather', band('fore' + s, -0.214, { out: 0.006, thick: 0.004, tall: 0.008 }));
      for (const z of [-0.026, 0, 0.026]) add('fore' + s, 'tooth', clay([stick([0.04, -0.205, z], [0.058, -0.262, z], 0.0085, 0.0072), stick([0.058, -0.262, z], [0.044, -0.322, z], 0.0072, 0.0016)], [[0.02, -0.34, z - 0.014], [0.08, -0.18, z + 0.014]], { cell: 0.0058, blend: 0.008 }));
      add('foot' + s, 'leather', SANDAL.sole());
      add('foot' + s, 'red', ...SANDAL.straps());
      add('shin' + s, 'gold', band('shin' + s, -0.312, { out: 0.013, thick: 0.004, tall: 0.007 }));
    }

    // ---- a wooden club with black stone blades hangs at his left hip
    const hang = (shape) => shape.rotateZ(0.42).translate(0.06, 0.0, -0.228);
    const board = new THREE.Shape(); board.moveTo(0.02, 0.014); board.lineTo(-0.1, 0.03); board.lineTo(-0.44, 0.04); board.quadraticCurveTo(-0.465, 0, -0.44, -0.04); board.lineTo(-0.1, -0.03); board.lineTo(0.02, -0.014);
    add('weapon', 'wood', hang(new THREE.ExtrudeGeometry(board, { depth: 0.012, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }).translate(0, 0, -0.006)), hang(new THREE.CylinderGeometry(0.012, 0.014, 0.15, 10).rotateZ(Math.PI / 2).translate(0.085, 0, 0)));
    add('weapon', 'red', ...[0.03, 0.055, 0.08, 0.105, 0.13].map((x) => hang(new THREE.TorusGeometry(0.0135, 0.0035, 6, 14).rotateY(Math.PI / 2).translate(x, 0, 0))));
    for (let k = 0; k < 6; k++) for (const up of [1, -1]) add('weapon', 'stone', hang(new THREE.ConeGeometry(0.026, 0.034, 4).scale(1.1, 1, 0.22).rotateZ(up < 0 ? Math.PI : 0).translate(-0.135 - k * 0.055, up * (0.046 + k * 0.0016), 0)));
  },

  cloths: [
    ...[1, -1].map((way) => ({ // the front and back of the waist cloth
      joint: 'hips', columns: 9, rows: 10, stiff: 0.03,
      place: (c, r) => [way > 0 ? 0.178 + 0.03 * r : -0.14 - 0.05 * r, 0.03 - (way > 0 ? 0.46 : 0.4) * r, (c - 0.5) * (0.15 + 0.03 * r)],
      colour: (c, r) => (r > 0.88 ? 'jade' : r > 0.74 || c < 0.13 || c > 0.87 ? 'red' : 'cloth'),
    })),
    { // his tail
      joint: 'hips', columns: 8, rows: 16, stiff: 0.03,
      place: (c, r) => { // a soft tube along a curve
        const a = c * Math.PI * 2, thick = 0.021 - 0.006 * r, dx = -0.51 * Math.cos(r * 1.7), dy = -1.04 * r - 0.05, long = Math.hypot(dx, dy);
        return [-0.13 - 0.3 * Math.sin(r * 1.7) - (dy / long) * Math.cos(a) * thick, 0.0 - 0.52 * r * r - 0.05 * r + (dx / long) * Math.cos(a) * thick, Math.sin(a) * thick];
      },
      colour: (c, r) => (Math.round(r * 15) % 3 === 2 || r > 0.9 ? 'spot' : 'fur'),
    },
  ],
};
