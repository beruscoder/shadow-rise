// The Hollow King: the final villain. A huge old warrior in bronze. His helmet hides his face, and his red cloak is torn.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera (his right side).
import * as THREE from 'three';
import man from './spartan-body.js';
import { SANDAL, hairs, soft, uneven } from './body.js';
import { clay, egg, stick, together } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function beard(p, { mouth }) {
  const d = p.clone().sub(mouth), side = Math.abs(p.z);
  if (side > 0.075 || d.y > 0.02 || d.y < -0.075 || d.x < -0.1) return 0;
  return side < 0.026 && Math.abs(d.y + 0.003) < 0.011 ? 0 : 1;
}

// The shape beaten into the breastplate: chest and stomach muscles, in metres.
function muscles(p) {
  if (p.x < 0.02) return 0;
  const bump = (y, z, high, wide) => Math.exp(-(((p.y - y) / high) ** 2) - ((Math.abs(p.z) - z) / wide) ** 2);
  return 0.007 * bump(0.385, 0.075, 0.06, 0.07) + 0.007 * (bump(0.235, 0.034, 0.024, 0.024) + bump(0.17, 0.034, 0.024, 0.024) + bump(0.1, 0.034, 0.03, 0.024));
}

// Tall and sure of himself: his hands are low, because he does not fear you.
const READY = { spine: -5, head: -2, twist: 26, armF: 32, foreF: 66, armB: 6, foreB: 96 };

export const spartan = {
  name: 'The Hollow King',
  power: { name: 'Last Order', colour: 0xff2412 },
  boost: 0xff2a34, // the glow of the booster: red, like his cloak
  style: 'spartan', spirit: 'lightning', // how his knockouts end, see endings.js
  weapon: { style: 'short', right: 'leaf', home: { side: 'L', points: [-0.88, -0.48, 0] } },
  man,
  size: 1.08,
  colours: { skin: 0xa8765a, warm: 0x9c5642, lips: 0x7a4a40, hair: 0x57514e, iris: 0xc98a2c, bronze: 0xab7638, dark: 0x4f3420, gold: 0xd0a044, cloak: 0x6e1418, torn: 0x3a0c10, tunic: 0x541317, leather: 0x4a2d1d, gap: 0x1d1210, crest: 0x8e1a1c, black: 0x17110f, sole: 0x3a2417 },

  // Slow and heavy, and he hardly moves. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 2.7, heave: 3.4, sway: 0.014, low: 0.012, bounce: 0.008, pose: READY },
    walk: { stride: 1.52, height: 0.817, bob: 0.018, swing: 10, lift: 0.07, pose: READY },
    start: (stand) => { // head down like an empty suit of armour, then he wakes up
      const empty = { twist: 0, spine: -16, head: -32, armF: 6, foreF: 10, armB: 6, foreB: 10, inward: -6 };
      return [
        [0, stand(-0.02, 0.02, empty)],
        [0.45, stand(-0.02, 0.022, empty)],
        [0.62, stand(-0.02, 0.012, { ...empty, spine: -12, head: 6 })],
        [0.98, stand(-0.02, 0, { twist: 0, spine: 6, head: 8, armF: 24, foreF: 34, armB: 24, foreB: 34, inward: -40 })],
        [1.45, stand(0, 0.012, READY)],
      ];
    },
    win: (stand) => { // one fist up, then he stands over you. The last 2 seconds repeat
      const over = { twist: 8, spine: 2, head: -14, armF: 8, foreF: 16, armB: 8, foreB: 16, inward: -12 };
      return [
        [0, stand(0, 0.012, READY)],
        [0.3, stand(0, 0.05, { twist: 30, spine: -16, head: -6, armF: 10, foreF: 90, armB: 0, foreB: 40 })],
        [0.6, stand(-0.02, 0.002, { twist: 6, spine: 8, head: 16, armF: 165, foreF: 10, armB: -8, foreB: 30 })],
        [1.2, stand(-0.02, 0.002, { twist: 6, spine: 8, head: 16, armF: 168, foreF: 8, armB: -8, foreB: 30 })],
        [1.8, stand(-0.02, 0.004, over)],
        [2.8, stand(-0.02, 0.012, { ...over, spine: 0, head: -17 })],
        [3.8, stand(-0.02, 0.004, over)],
      ];
    },
  },

  hairiness: (p, face) => beard(p, face) * 0.7,
  bare: (joint, p) => joint === 'head' || /^(arm|fore|foot)/.test(joint) || (joint.startsWith('thigh') && p.y < -0.12) || joint.startsWith('shin') || (joint === 'spine' && (p.y > 0.42 || Math.abs(p.z) > 0.14)),

  clothes: [
    { covers: (joint, p) => joint === 'hips' || (joint.startsWith('thigh') && p.y > -0.17), loose: 0.01, smooth: 2, colour: () => 'tunic' },
    { // the breastplate follows his own muscles
      covers: (joint, p) => (joint === 'spine' && p.y < 0.5) || (joint === 'hips' && p.y > 0.0), loose: (joint, p) => 0.014 + muscles(p), smooth: 1, colour: () => 'bronze',
    },
    { // leg and arm guards
      covers: (joint, p) => (joint.startsWith('shin') && p.y < 0.02 && p.y > -0.35) || (joint.startsWith('fore') && p.y < -0.06 && p.y > -0.2), loose: 0.009, smooth: 1, colour: () => 'bronze',
    },
  ],

  parts({ add, band, chest, face }) {
    const eye = face.eyes[0], mouth = face.mouth, roots = [];
    // ---- long grey beard that hangs out from under the helmet
    for (let k = 0; k < 620; k++) {
      const r = (s) => uneven(k * 23 + s) - 0.5, z = r(1) * 0.1;
      roots.push({ at: V(mouth.x - 0.022 - Math.abs(z) * 0.55 + r(2) * 0.02, mouth.y - 0.036 + r(3) * 0.02, z), way: V(0.42 + r(4) * 0.3, -1, z * 3 + r(5) * 0.25), long: 0.125 - Math.abs(z) * 0.9 + r(6) * 0.03, bend: V(-0.25, -0.6, -z * 7), thick: 0.0034, shade: 1.05 + r(7) * 1.1 });
    }
    for (let k = 0; k < 300; k++) { // hair down his neck
      const r = (s) => uneven(k * 19 + s) - 0.5, a = Math.PI + r(8) * 2.3;
      roots.push({ at: V(0.022 + Math.cos(a) * 0.098, 0.06 + r(1) * 0.04, Math.sin(a) * 0.08), way: V(Math.cos(a) * 0.35, -1, Math.sin(a) * 0.4 + r(2) * 0.2), long: 0.14 + r(3) * 0.05, bend: V(-0.2, -0.4, r(4) * 0.4), thick: 0.0034, shade: 1 + r(5) });
    }
    add('head', 'hair', hairs(roots));

    // ---- helmet: one bronze shell with holes for the eyes and a slit for the mouth
    const shell = together([egg([0.032, 0.158, 0], [0.138, 0.128, 0.104])(), egg([0.052, 0.085, 0], [0.133, 0.118, 0.094])()], 0.05);
    const noseEnd = mouth.y + 0.026;
    const helmet = (x, y, z) => {
      const side = Math.abs(z), out = shell(x, y, z);
      const low = 0.024 - soft(0.0, 0.05, x) * 0.012 - y;                           // the bottom edge
      const slope = (side - Math.abs(eye.z)) * 0.32;                                                          // the eye holes slant up: angry
      const hole = x > 0.05 ? (Math.hypot((side - Math.abs(eye.z) - 0.001) / 0.026, (y - eye.y - 0.001 - slope) / 0.0135) - 1) * 0.0135 : 1;
      const slit = x > 0.05 ? Math.max(side - 0.008 - Math.max(noseEnd - y, 0) * 0.12, y - noseEnd) : 1;
      return Math.max(out, -(out + 0.0135), low, -hole, -slit);
    };
    add('head', 'bronze', clay([() => helmet], [[-0.125, 0.0, -0.118], [0.2, 0.3, 0.118]], { cell: 0.0068 }));
    // edges around the eyes
    for (const s of [1, -1]) {
      const rim = Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2, z = Math.abs(eye.z) + 0.001 + Math.cos(a) * 0.027, y = eye.y + 0.001 + Math.cos(a) * 0.027 * 0.32 + Math.sin(a) * 0.0145;
        let x = 0.2; while (x > 0.05 && shell(x, y, z) > 0) x -= 0.001;
        return V(x + 0.0005, y, z * s);
      });
      add('head', 'gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 44, 0.0026, 6, true));
    }
    add('head', 'dark', clay([stick([0.183, eye.y + 0.03, 0], [0.19, noseEnd + 0.008, 0], 0.0075, 0.0095)], [[0.15, noseEnd - 0.01, -0.02], [0.21, eye.y + 0.05, 0.02]], { cell: 0.0045 }));

    // ---- crown and crest
    const round = 0.198, wide = Math.sqrt(1 - ((round - 0.158) / 0.128) ** 2);
    const ring = (y, thick, flat) => new THREE.TorusGeometry(1, thick, 8, 52).scale(0.139 * wide, 0.105 * wide, flat).rotateX(Math.PI / 2).translate(0.032, y, 0);
    add('head', 'gold', ring(round, 0.034, 0.16));
    for (let k = 0; k < 14; k++) {
      const a = ((k + 0.5) / 14) * Math.PI * 2, tall = 0.034 + (k % 2) * 0.016 - uneven(k) * 0.01; // some points of the crown are worn down
      add('head', 'gold', new THREE.ConeGeometry(0.0085, tall, 5).scale(1, 1, 0.55).rotateY(Math.PI / 2 - a).rotateZ(-Math.cos(a) * 0.12).translate(0.032 + Math.cos(a) * 0.14 * wide, round + tall / 2, Math.sin(a) * 0.106 * wide));
    }
    const over = (t) => { const a = 0.55 + t * 2.75; return { at: V(0.032 + Math.cos(a) * 0.15, 0.158 + Math.sin(a) * 0.14, 0), out: V(Math.cos(a), Math.sin(a), 0) }; }; // from the forehead to the neck
    add('head', 'dark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => over(i / 11).at)), 40, 0.0115, 8));
    for (const [colour, from, to] of [['crest', 0, 950], ['black', 950, 1230]]) {
      const plume = [];
      for (let k = from; k < to; k++) {
        const r = (s) => uneven(k * 11 + s) - 0.5, t = uneven(k * 5 + 1), { at, out } = over(t), edge = colour === 'black';
        plume.push({ at: at.clone().addScaledVector(out, 0.006).add(V(0, 0, edge ? Math.sign(r(1)) * 0.0085 : r(1) * 0.014)), way: out.clone().add(V(-0.35 + r(2) * 0.25, r(3) * 0.2, r(1) * (edge ? 0.35 : 0.25))), long: (edge ? 0.055 : 0.1) + t * 0.045 + r(4) * 0.014, bend: V(-0.35 - t * 0.2, -0.25 - t * 0.7, 0), thick: 0.0038, shade: 1 + r(5) * 0.9 });
      }
      add('head', colour, hairs(plume));
    }

    // ---- lines beaten into the breastplate
    const line = (points, thick = 0.0032) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([y, z]) => V(chest(y, z) + 0.0185 + muscles(V(0.1, y, z)) * 0.9, y, z))), 24, thick, 6);
    add('spine', 'dark', line([[0.43, 0], [0.34, 0], [0.25, 0], [0.16, 0], [0.05, 0]]),
      ...[1, -1].flatMap((z) => [
        line([[0.325, 0.004 * z], [0.305, 0.03 * z], [0.303, 0.065 * z], [0.325, 0.1 * z], [0.36, 0.125 * z]], 0.0042),
        line([[0.285, 0.006 * z], [0.255, 0.04 * z], [0.2, 0.068 * z], [0.13, 0.076 * z], [0.05, 0.06 * z]]),
        line([[0.203, 0.004 * z], [0.202, 0.03 * z], [0.206, 0.06 * z]], 0.0026), line([[0.137, 0.004 * z], [0.136, 0.03 * z], [0.139, 0.068 * z]], 0.0026),
      ]));
    // ---- breastplate edges and belt
    add('spine', 'gold', band('spine', 0.495, { like: 0.56, out: 0.022, thick: 0.007, tall: 0.011, tilt: -0.4 }));
    add('spine', 'dark', band('spine', -0.012, { out: 0.021, thick: 0.008, tall: 0.02 }));
    add('spine', 'gold', band('spine', 0.012, { out: 0.02, thick: 0.005, tall: 0.006 }), band('spine', -0.036, { out: 0.021, thick: 0.005, tall: 0.006 }));
    add('spine', 'gold', clay([egg([chest(-0.012, 0) + 0.032, -0.012, 0], [0.01, 0.03, 0.03])], [[0.08, -0.06, -0.05], [0.28, 0.04, 0.05]], { cell: 0.006 }));

    // Hanging leather straps, placed around an arm where a band would sit.
    const straps = (joint, y, tall, many, out) => {
      const spot = band(joint, y, { out, thick: 0.001 }).attributes.position, middle = V();
      for (let i = 0; i < 56; i++) middle.add(V().fromBufferAttribute(spot, i * 8).multiplyScalar(1 / 56));
      for (let k = 0; k < many; k++) {
        const at = V().fromBufferAttribute(spot, Math.round((k / many) * 56) % 56 * 8), a = Math.atan2(at.z - middle.z, at.x - middle.x), long = tall * (0.9 + uneven(k + tall * 90) * 0.2);
        const place = (shape) => shape.rotateZ(0.14).rotateY(-a).translate(at.x, y, at.z);
        add(joint, 'leather', place(new THREE.BoxGeometry(0.006, long, 0.0285).translate(0, -long / 2, 0)));
        add(joint, 'gold', place(new THREE.SphereGeometry(0.0075, 8, 5).scale(0.6, 1, 1).translate(0.003, -long + 0.012, 0)));
      }
    };
    for (const s of ['F', 'B']) {
      const z = s === 'F' ? 1 : -1;
      straps('arm' + s, -0.045, 0.085, 13, 0.014);
      // round shoulder plate
      add('arm' + s, 'bronze', clay([() => { const cap = egg([0, 0.0, 0.004 * z], [0.088, 0.09, 0.086])(); return (x, y, q) => Math.max(cap(x, y, q), -(cap(x, y, q) + 0.018), -0.052 - y); }], [[-0.1, -0.07, -0.1], [0.1, 0.1, 0.1]], { cell: 0.0105 }));
      add('arm' + s, 'gold', new THREE.TorusGeometry(1, 0.05, 6, 36).scale(0.074, 0.072, 0.1).rotateX(Math.PI / 2).translate(0, -0.05, 0.004 * z));
      add('arm' + s, 'gold', band('arm' + s, -0.21, { out: 0.003, thick: 0.004, tall: 0.007 }));
      add('fore' + s, 'gold', band('fore' + s, -0.062, { out: 0.011, thick: 0.004, tall: 0.007 }), band('fore' + s, -0.196, { out: 0.01, thick: 0.004, tall: 0.007 }));
      add('shin' + s, 'gold', band('shin' + s, -0.345, { out: 0.011, thick: 0.004, tall: 0.007 }), band('shin' + s, 0.0, { out: 0.01, thick: 0.004, tall: 0.007 }));
      add('shin' + s, 'bronze', clay([egg([0.052, 0.012, 0], [0.022, 0.044, 0.04])], [[0.01, -0.05, -0.06], [0.09, 0.07, 0.06]], { cell: 0.007 })); // knee
      // sandals
      add('foot' + s, 'sole', SANDAL.sole());
      add('foot' + s, 'leather', ...SANDAL.straps());
      add('spine', 'gold', new THREE.SphereGeometry(0.022, 16, 10).scale(0.45, 1, 1).translate(0.115, 0.44, 0.118 * z)); // cloak pins
    }
    // ---- the cloak lies over both shoulders
    add('spine', 'cloak', clay([
      stick([-0.07, 0.505, -0.13], [-0.07, 0.505, 0.13], 0.045),
      ...[1, -1].flatMap((z) => [stick([-0.07, 0.505, 0.13 * z], [0.02, 0.51, 0.13 * z], 0.045, 0.03), stick([0.02, 0.51, 0.13 * z], [0.1, 0.445, 0.118 * z], 0.03, 0.017)]),
    ], [[-0.13, 0.4, -0.2], [0.14, 0.57, 0.2]], { cell: 0.01, blend: 0.03 }));
    // ---- a short sword at his left hip
    const hang = (shape) => shape.rotateZ(0.5).translate(0.04, 0.0, -0.225);
    add('hips', 'leather', hang(clay([stick([0.03, 0, 0], [-0.3, 0, 0], 0.02, 0.026), stick([-0.3, 0, 0], [-0.4, 0, 0], 0.026, 0.006)], [[-0.43, -0.045, -0.045], [0.06, 0.045, 0.045]], { cell: 0.009 }).scale(1, 1, 0.6)));
    add('weapon', 'gold', hang(new THREE.CapsuleGeometry(0.008, 0.07, 3, 8).translate(0.045, 0, 0)), hang(new THREE.SphereGeometry(0.016, 12, 8).translate(0.155, 0, 0)));
    add('hips', 'gold', hang(new THREE.TorusGeometry(0.018, 0.005, 6, 18).rotateY(Math.PI / 2).scale(1, 1.3, 0.85).translate(-0.28, 0, 0)));
    add('weapon', 'black', hang(new THREE.CylinderGeometry(0.0105, 0.0125, 0.1, 10).rotateZ(Math.PI / 2).translate(0.1, 0, 0)));
  },

  cloths: [
    { // red tunic under the straps
      joint: 'hips', columns: 33, rows: 7, stiff: 0.03,
      place: (c, r) => {
        const a = 0.08 + c * (Math.PI * 2 - 0.16), fold = 1 + r * 0.06 * Math.sin(c * Math.PI * 22);
        return [0.024 + Math.cos(a) * (0.138 + 0.07 * r) * fold, 0.0 - 0.31 * r, Math.sin(a) * (0.174 + 0.055 * r) * fold];
      },
      colour: () => 'tunic',
    },
    { // leather straps: every fourth column is the gap between two of them
      joint: 'hips', columns: 57, rows: 6, stiff: 0.05,
      place: (c, r) => {
        const n = Math.round(c * 56), gap = n % 4 === 0, a = 0.05 + c * (Math.PI * 2 - 0.1), wide = gap ? 0.985 : 1.02;
        return [0.024 + Math.cos(a) * (0.162 + 0.1 * r) * wide, 0.03 - (gap ? 0.2 : 0.25) * r, Math.sin(a) * (0.198 + 0.085 * r) * wide];
      },
      colour: (c, r) => (Math.round(c * 56) % 4 === 0 ? 'gap' : r > 0.9 ? 'gold' : 'leather'),
    },
    { // the torn cloak
      joint: 'spine', columns: 19, rows: 14, stiff: 0.008,
      place: (c, r) => {
        const torn = 1 - uneven(Math.round(c * 18) * 3 + 2) * 0.16;
        return [-0.118 - 0.13 * r - 0.02 * Math.sin(c * Math.PI) - 0.025 * r * Math.sin(c * Math.PI * 7), 0.5 - 1.12 * r * torn, (c - 0.5) * (0.36 + 0.26 * r)];
      },
      colour: (c, r) => (r > 0.86 ? 'torn' : 'cloak'),
    },
  ],
};
