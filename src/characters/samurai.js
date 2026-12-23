// The Twin Blade: a lean, calm swordsman. Topknot and headband, crossed jacket, wide pleated trousers, laced shoulder plates, two swords.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera (his right side).
import * as THREE from 'three';
import man from './samurai-body.js';
import { SHOE, hairs, ribbon, soft, uneven } from './body.js';
import { clay, egg, stick } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KNOT = V(-0.062, 0.268, 0); // where the hair is tied

// How strongly hair grows on the head, 0 to 1. It is combed back from the forehead and stops around the ears and neck.
function scalp(p, { eyes }) {
  const up = p.y - eyes[0].y, side = Math.abs(p.z);
  const line = p.x > 0.05 ? 0.012 + soft(0.05, 0.085, p.x) * 0.05 + 0.006 * soft(0.05, 0, side) : p.x > 0.018 ? 0.012 : -0.055 + soft(-0.04, 0.018, p.x) * 0.03;
  return soft(line - 0.004, line + 0.007, up);
}
// Short stubble: above the lip and on the chin.
function stubble(p, { mouth }) {
  const d = p.clone().sub(mouth), side = Math.abs(p.z);
  if (d.x < -0.05) return 0;
  const lip = (1 - soft(0.022, 0.034, side)) * soft(0.007, 0.011, d.y) * (1 - soft(0.017, 0.022, d.y));
  const chin = (1 - soft(0.012, 0.026, side)) * soft(-0.05, -0.04, d.y) * (1 - soft(-0.021, -0.014, d.y));
  return Math.max(lip, chin);
}

const READY = { spine: -8, head: 4, twist: 30, armF: 40, foreF: 80, armB: 14, foreB: 112 };

export const samurai = {
  name: 'The Twin Blade',
  power: { name: 'Twin Moons', colour: 0xff2f4a },
  boost: 0xdde6ff, // the glow of the booster: white, like his jacket
  style: 'samurai', spirit: 'moons', // how his knockouts end, see endings.js
  weapon: { style: 'twin', right: 'long', left: 'side', home: { side: 'L', points: [-0.95, -0.3, 0] } },
  man,
  size: 0.98,
  colours: { skin: 0xb88460, warm: 0xb06a4c, lips: 0x8a5344, hair: 0x100d10, iris: 0x2a170d, jacket: 0xd3d8de, edge: 0x23233c, under: 0x7d1f20, trousers: 0x2b2c4d, pleat: 0x1c1c36, sleeve: 0x24243d, plate: 0x17151b, lace: 0x9c2a22, belt: 0x7d1f20, metal: 0x9a8a5c, wrap: 0x1f2f3a, pale: 0xd9d0bf, straw: 0x9b7d4b },

  // Quiet and light: he hardly moves until he strikes. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 2.3, heave: 1.7, sway: 0.012, low: 0.026, bounce: 0.006, pose: READY },
    walk: { stride: 1.32, height: 0.806, bob: 0.006, swing: 4, lift: 0.06, pose: READY },
    start: (stand) => { // a hand on the swords, a slow bow, then the fists come up
      const calm = { twist: 0, spine: 2, armF: 4, foreF: 16, armB: -16, foreB: 74, inward: 6 };
      return [
        [0, stand(-0.02, 0.004, { ...calm, head: 4 })],
        [0.25, stand(-0.02, 0.004, { ...calm, head: 4 })],
        [0.62, stand(-0.03, 0.02, { ...calm, spine: -30, head: -14, armF: 24 })],
        [0.86, stand(-0.03, 0.02, { ...calm, spine: -30, head: -12, armF: 24 })],
        [1.15, stand(-0.01, 0.014, { ...calm, spine: -4, head: 4, twist: 12, armF: 20, foreF: 50, foreB: 90 })],
        [1.45, stand(0, 0.026, READY)],
      ];
    },
    win: (stand) => { // lowers his fists, straightens up and rests a hand on the swords. The last 2 seconds repeat
      const rest = { twist: -6, spine: 3, head: 2, armF: 2, foreF: 14, armB: -16, foreB: 76, inward: 6 };
      return [
        [0, stand(0, 0.026, READY)],
        [0.35, stand(-0.01, 0.03, { ...rest, spine: -8, head: -8, armF: 26, foreF: 50, foreB: 90 })],
        [0.9, stand(-0.02, 0.004, rest)],
        [1.9, stand(-0.02, 0.008, { ...rest, spine: 1, head: 6, armF: 3.5 })],
        [2.9, stand(-0.02, 0.004, rest)],
      ];
    },
  },

  hairiness: (p, face) => Math.max(scalp(p, face) * 0.95, stubble(p, face) * 0.42),
  bare: (joint, p) => joint === 'head' || (joint.startsWith('fore') && p.y < -0.2) || (joint === 'spine' && ((p.x > 0.02 && p.y > 0.34 && Math.abs(p.z) < (p.y - 0.3) * 0.5) || (p.y > 0.5 && Math.abs(p.z) < 0.075))), // only the neck and the opening of the jacket

  clothes: [
    { // wide trousers, down to where the loose part begins
      covers: (joint) => /^(thigh|shin|hips)/.test(joint), smooth: 4, folds: 0.0035,
      loose: (joint, p) => (joint.startsWith('thigh') ? 0.018 + soft(0, -0.4, p.y) * 0.03 : joint === 'hips' ? 0.016 : 0.006 + soft(-0.12, -0.02, p.y) * 0.03),
      colour: (joint, p) => (joint.startsWith('shin') && p.y < -0.27 ? 'pale' : 'trousers'),
    },
    { // padded sleeves on the lower arms
      covers: (joint, p) => joint.startsWith('fore') && p.y > -0.222, loose: 0.006, smooth: 2, folds: 0.0008, colour: () => 'sleeve',
    },
    { // the jacket, open at the neck, with short wide sleeves
      covers: (joint, p) => (joint === 'spine' && !(p.x > 0.02 && p.y > 0.37 && Math.abs(p.z) < (p.y - 0.36) * 0.5)) || joint === 'hips' || joint.startsWith('arm') || (joint.startsWith('fore') && p.y > -0.035),
      loose: (joint, p) => (joint.startsWith('arm') ? 0.02 + soft(-0.05, -0.29, p.y) * 0.03 : joint.startsWith('fore') ? 0.05 : 0.03), smooth: 20, folds: 0.0016,
      colour: (joint, p) => (joint.startsWith('fore') ? 'edge' : joint === 'hips' || (joint === 'spine' && p.y < -0.01) ? 'trousers' : 'jacket'),
    },
  ],

  parts({ add, band, chest, face }) {
    const roots = [];
    // ---- hair combed back and tied up
    const middle = V(0.03, 0.16, 0);
    face.points.forEach(({ at, way }, n) => {
      if (scalp(at, face) < 0.5 || at.y < face.eyes[0].y - 0.06) return;
      for (let k = 0; k < 3; k++) {
        const r = (s) => uneven(n * 31 + k * 7 + s) - 0.5, pull = KNOT.clone().sub(at), far = pull.length();
        pull.normalize(); pull.addScaledVector(way, -pull.dot(way)).normalize();
        roots.push({ at: at.clone().addScaledVector(way, 0.002 + uneven(n + k) * 0.004).add(V(r(1), r(2), r(3)).multiplyScalar(0.012)), way: pull.addScaledVector(way, 0.02 + r(4) * 0.08), long: Math.min(far, 0.06) + r(5) * 0.01, bend: way.clone().multiplyScalar(-0.75), thick: 0.0036, shade: 1 + r(6) * 1.5 });
      }
    });
    for (let k = 0; k < 420; k++) { // the tail of the topknot
      const r = (s) => uneven(k * 19 + s) - 0.5;
      roots.push({ at: KNOT.clone().add(V(-0.006 + r(1) * 0.02, 0.024 + r(2) * 0.008, r(3) * 0.022)), way: V(-0.5 + r(4) * 0.5, 0.95, r(5) * 0.6), long: 0.15 + r(6) * 0.05, bend: V(-1.25, -1.5 + r(7) * 0.4, r(8) * 0.4), thick: 0.0024, shade: 1 + r(9) * 1.3 });
    }
    for (let k = 0; k < 16; k++) { // a few strands that came loose
      const r = (s) => uneven(k * 23 + s) - 0.5, side = k % 2 ? 1 : -1;
      roots.push({ at: V(0.09 + r(1) * 0.02, face.eyes[0].y + 0.06 + r(2) * 0.008, side * (0.05 + r(3) * 0.014)), way: V(0.45 + r(4) * 0.3, -0.2, side * 0.4), long: 0.09 + r(5) * 0.05, bend: V(-0.5, -1.8, side * -0.2), thick: 0.0012, shade: 1 + r(6) });
    }
    for (const eye of face.eyes) for (let k = 0; k < 130; k++) { // straight, stern eyebrows
      const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 130, side = Math.sign(eye.z);
      roots.push({ at: face.on(eye.y + 0.016 + t * 0.008 + r(1) * 0.0055, eye.z + side * (-0.018 + t * 0.042)), way: V(-0.1, 0.22 - t * 0.35, side), long: 0.009, bend: V(-0.3, -0.15, 0), thick: 0.0011, shade: 1 + r(2) });
    }
    for (const side of [1, -1]) for (let k = 0; k < 50; k++) { // thin moustache
      const r = (s) => uneven(k * 13 + s + side) - 0.5, t = uneven(k * 3 + 1);
      roots.push({ at: face.on(face.mouth.y + 0.0125 + r(1) * 0.004, side * (0.005 + t * 0.022)), way: V(0.2, -0.45, side), long: 0.009 + r(3) * 0.003, bend: V(-0.4, -0.7, 0), thick: 0.0008, shade: 1 + r(4) });
    }
    add('head', 'hair', hairs(roots), clay([egg([KNOT.x, KNOT.y + 0.004, 0], [0.026, 0.024, 0.026])], [[-0.12, 0.22, -0.05], [0, 0.32, 0.05]], { cell: 0.007 }));
    add('head', 'lace', new THREE.TorusGeometry(0.0185, 0.006, 8, 20).rotateX(Math.PI / 2).rotateZ(0.35).translate(KNOT.x - 0.006, KNOT.y + 0.024, 0));
    // the headband, with a knot at the back
    const brow = face.eyes[0].y + 0.047;
    add('head', 'lace', band('head', brow, { out: 0.005, thick: 0.0035, tall: 0.013, tilt: 0.1 }), clay([egg([middle.x - 0.128, brow - 0.012, 0], [0.014, 0.014, 0.02])], [[-0.15, brow - 0.05, -0.04], [-0.06, brow + 0.03, 0.04]], { cell: 0.006 }));

    // ---- crossed collars: his left side lies over the right one
    const collar = (points, wide, out) => ribbon(chest, points, wide, out);
    add('spine', 'under', collar([[0.535, 0.066, 0.01], [0.49, 0.062], [0.42, 0.03], [0.35, -0.012]], 0.014, 0.018), collar([[0.535, -0.066, 0.01], [0.49, -0.062], [0.42, -0.03], [0.35, 0.012]], 0.014, 0.021));
    add('spine', 'edge', collar([[0.535, 0.082, 0.0], [0.485, 0.08], [0.4, 0.046], [0.3, -0.004]], 0.02, 0.028), collar([[0.535, -0.082, 0.0], [0.485, -0.08], [0.4, -0.046], [0.26, 0.03], [0.1, 0.088]], 0.02, 0.034));
    add('spine', 'edge', band('spine', 0.535, { like: 0.56, out: 0.014, thick: 0.0045, tall: 0.015, tilt: -0.5 }));

    // ---- wide belt with a knot, and the tie of the trousers
    add('spine', 'belt', ...[-0.012, 0.016, 0.044].map((y, i) => band('spine', y, { out: 0.024, thick: 0.009, tall: 0.0165, tilt: i === 1 ? 0.03 : 0 })));
    add('spine', 'trousers', band('spine', 0.018, { out: 0.034, thick: 0.004, tall: 0.01 }), clay([egg([0.178, 0.018, 0], [0.014, 0.018, 0.024]), stick([0.178, 0.02, -0.045], [0.178, 0.02, 0.045], 0.012, 0.012)], [[0.14, -0.03, -0.08], [0.21, 0.06, 0.08]], { cell: 0.007 }));

    // ---- shoulder plates: black strips laced together with red cord
    const strip = (round, from, to, tall, thick) => {
      const shape = new THREE.Shape(); shape.absarc(0, 0, round + thick, from, to, false); shape.absarc(0, 0, round, to, from, true);
      return new THREE.ExtrudeGeometry(shape, { depth: tall, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
    };
    for (const s of ['F', 'B']) {
      const out = s === 'F' ? -Math.PI / 2 : Math.PI / 2; // away from the body; turning the strip flat swaps z
      for (let row = 0; row < 5; row++) {
        const y = 0.012 - row * 0.036, round = 0.074 + row * 0.0045, half = 0.95 - row * 0.02;
        add('arm' + s, 'plate', strip(round, out - half, out + half, 0.034, 0.006).translate(0, y, 0));
        for (let k = -3; k <= 3; k++) add('arm' + s, 'lace', strip(round + 0.004, out + k * 0.27 - 0.045, out + k * 0.27 + 0.045, 0.02, 0.0045).translate(0, y - 0.012, 0));
      }
      add('arm' + s, 'metal', strip(0.0725, out - 1, out + 1, 0.012, 0.0085).translate(0, 0.045, 0));
      add('fore' + s, 'plate', ...[-0.075, -0.115, -0.155].map((y) => band('fore' + s, y, { out: 0.008, thick: 0.004, tall: 0.0145 })));
      add('fore' + s, 'lace', band('fore' + s, -0.052, { out: 0.009, thick: 0.004, tall: 0.005 }), band('fore' + s, -0.182, { out: 0.008, thick: 0.004, tall: 0.005 }));
      add('fore' + s, 'pale', band('fore' + s, -0.218, { out: 0.005, thick: 0.003, tall: 0.006 }));

      // white split socks and straw sandals
      add('foot' + s, 'pale', SHOE([], 0.96));
      const sole = new THREE.Shape(); sole.moveTo(-0.082, 0); sole.bezierCurveTo(-0.085, 0.05, -0.02, 0.046, 0.05, 0.047); sole.bezierCurveTo(0.13, 0.062, 0.212, 0.052, 0.212, 0.004); sole.bezierCurveTo(0.212, -0.048, 0.13, -0.056, 0.05, -0.045); sole.bezierCurveTo(-0.02, -0.044, -0.085, -0.05, -0.082, 0);
      add('foot' + s, 'straw', new THREE.ExtrudeGeometry(sole, { depth: 0.011, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, -0.0625, 0));
      add('foot' + s, 'straw', new THREE.TorusGeometry(0.049, 0.0055, 6, 18, Math.PI).rotateY(Math.PI / 2).translate(0.075, -0.045, 0), new THREE.TorusGeometry(0.055, 0.005, 6, 24).rotateX(Math.PI / 2 - 0.35).translate(-0.006, 0.012, 0));
    }

    // ---- two swords in their cases, at his left hip. The hilts go with his hands when he draws them
    const sword = (long, y, z, lean) => {
      const place = (shape) => shape.rotateZ(lean).translate(0.075, y, z), curve = (t) => V(-long * t, 0.05 * long * t * t * 2.2, -0.05 * t);
      const tube = (line, thick) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 16, thick, 8).scale(1, 1.35, 1);
      add('hips', 'plate', place(tube([0, 0.25, 0.5, 0.75, 1].map(curve), 0.0125)), place(new THREE.SphereGeometry(0.0132, 10, 6).scale(1, 1.35, 1).translate(...curve(1).toArray().map((v, i) => (i === 1 ? v * 1.35 : v)))));
      add('hips', 'lace', ...[0.13, 0.16].map((t) => place(new THREE.TorusGeometry(0.0145, 0.0045, 6, 14).rotateY(Math.PI / 2).scale(1, 1.3, 1).translate(...curve(t).toArray()))));
      add('weapon', 'metal', place(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 20).rotateZ(Math.PI / 2).translate(0.008, 0, 0)), place(new THREE.SphereGeometry(0.0145, 10, 6).scale(0.7, 1.35, 1).translate(0.012 + long * 0.33, 0.004, 0)));
      const grip = long * 0.33;
      add('weapon', 'pale', place(tube([V(0.01, 0, 0), V(0.01 + grip * 0.5, -0.001, 0), V(0.01 + grip, 0.003, 0)], 0.0115)));
      for (let k = 0; k < 9; k++) for (const slope of [0.6, -0.6]) add('weapon', 'wrap', place(new THREE.TorusGeometry(0.0128, 0.0032, 5, 14).rotateY(Math.PI / 2 + slope).scale(1, 1.35, 1).translate(0.022 + (k / 8.6) * (grip - 0.02), 0, 0)));
    };
    sword(0.7, 0.088, -0.212, 0.3);
    sword(0.46, 0.05, -0.205, 0.16);
  },

  cloths: [
    { // the top of the wide trousers, in deep pleats
      joint: 'hips', columns: 37, rows: 10, stiff: 0.026,
      place: (c, r) => {
        const a = 0.06 + c * (Math.PI * 2 - 0.12), fold = 1 + (0.02 + r * 0.07) * Math.sin(c * Math.PI * 36);
        return [0.024 + Math.cos(a) * (0.146 + 0.135 * r) * fold, 0.045 - 0.54 * r, Math.sin(a) * (0.184 + 0.085 * r) * fold];
      },
      colour: (c) => (Math.round(c * 36) % 2 ? 'pleat' : 'trousers'),
    },
    ...['F', 'B'].map((s) => ({ // each leg, hanging from the knee
      joint: 'shin' + s, columns: 23, rows: 7, stiff: 0.035,
      place: (c, r) => {
        const a = Math.PI + c * Math.PI * 2.25, fold = 1 + (0.03 + r * 0.09) * Math.sin(c * Math.PI * 22);
        return [0.012 + Math.cos(a) * (0.106 + 0.055 * r) * fold - 0.02 * r, 0.05 - 0.385 * r, Math.sin(a) * (0.1 + 0.045 * r) * fold];
      },
      colour: (c, r) => (r > 0.9 ? 'edge' : Math.round(c * 22) % 2 ? 'pleat' : 'trousers'),
    })),
    ...[0.012, -0.012].map((z, i) => ({ // the ends of the headband
      joint: 'head', columns: 3, rows: 10, stiff: 0.006,
      place: (c, r) => [-0.1 - 0.14 * r, 0.185 - (0.24 + 0.05 * i) * r, z * (1 + r * 2) + (c - 0.5) * 0.024],
      colour: () => 'lace',
    })),
  ],
};
