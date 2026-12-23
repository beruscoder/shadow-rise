// The Archer Monk: a rider from the northern grassland. Fur hat, long robe with a wide sash, tall boots, bow and arrows.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera (his right side).
import * as THREE from 'three';
import man from './archer-body.js';
import { SHOE, hairs, ribbon, soft, uneven } from './body.js';
import { clay, egg, stick } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// The hair that shows under the hat: at the temples and the back of the head, 0 to 1.
const scalp = (p, { eyes }) => (1 - soft(0.012, 0.028, p.x)) * soft(-0.05, -0.035, p.y - eyes[0].y) + soft(0.05, 0.058, p.y - eyes[0].y);
// Short stubble above the lip and on the chin.
function stubble(p, { mouth }) {
  const d = p.clone().sub(mouth), side = Math.abs(p.z);
  if (d.x < -0.05) return 0;
  return Math.max((1 - soft(0.024, 0.036, side)) * soft(0.007, 0.011, d.y) * (1 - soft(0.017, 0.022, d.y)), (1 - soft(0.014, 0.03, side)) * soft(-0.055, -0.045, d.y) * (1 - soft(-0.02, -0.013, d.y)));
}

// Side-on, with a long front arm to keep the enemy away and the back hand by his cheek, like a man holding a bow.
const READY = { spine: -2, head: 0, twist: 42, armF: 60, foreF: 46, armB: 20, foreB: 116 };

export const archer = {
  name: 'The Archer Monk',
  power: { name: 'Falling Hawks', colour: 0xffc02a },
  boost: 0xffb01f, // the glow of the booster: yellow, like the robe
  style: 'archer', spirit: 'arrows', // how their knockouts end, see endings.js
  weapon: { style: 'bow', left: 'bow', home: { side: 'L', points: [-0.58, 0.81, 0] } },
  man,
  size: 1,
  colours: { skin: 0xa8734f, warm: 0xa8573d, lips: 0x7f4a3b, hair: 0x120e0f, iris: 0x2e1a0e, robe: 0xc4933a, trim: 0x232f52, inner: 0xcfc2a4, sash: 0x8c2f22, trousers: 0x3b3029, leather: 0x4a2c1b, boot: 0x241a1c, strap: 0x25160f, metal: 0xa9874a, fur: 0x6b5138, under: 0x6b5138, felt: 0x8c2f22, wood: 0x6d4120, horn: 0x1c1411, feather: 0xcfc6b4, string: 0xd8cfb8 },

  // Upright and patient, rocking slowly like a rider. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 2.0, heave: 2.2, sway: 0.028, low: 0.014, bounce: 0.008, pose: READY },
    walk: { stride: 1.44, height: 0.818, bob: 0.012, swing: 5, lift: 0.08, pose: READY },
    start: (stand) => { // shades his eyes and looks into the distance, then gets ready
      const look = { twist: 10, spine: 0, head: -2, armF: 74, foreF: 118, armB: -10, foreB: 50, inward: 8 };
      return [
        [0, stand(-0.02, 0.004, { ...look, armF: 8, foreF: 24 })],
        [0.36, stand(0.01, 0.008, look)],
        [0.72, stand(0.02, 0.01, { ...look, twist: 22, spine: -4 })],
        [1.02, stand(0.02, 0.01, { ...look, twist: 4, spine: -4 })],
        [1.45, stand(0, 0.014, READY)],
      ];
    },
    win: (stand) => { // draws a bow that is not there, aims at the sky and lets go. The last 2 seconds repeat
      const aim = { twist: 58, spine: 10, head: 14, armF: 112, foreF: 6, armB: 78, foreB: 128 };
      const rest = { twist: 14, spine: 3, head: 4, armF: 12, foreF: 30, armB: -6, foreB: 44 };
      return [
        [0, stand(0, 0.014, READY)],
        [0.35, stand(-0.02, 0.02, { ...aim, twist: 30, armB: 96, foreB: 30 })],
        [0.75, stand(-0.04, 0.02, aim)],
        [0.9, stand(-0.04, 0.02, aim)],
        [1.0, stand(-0.02, 0.016, { ...aim, armB: 40, foreB: 100, twist: 64 })],
        [1.4, stand(-0.02, 0.006, rest)],
        [2.4, stand(-0.02, 0.012, { ...rest, spine: 1, head: 8, armF: 14 })],
        [3.4, stand(-0.02, 0.006, rest)],
      ];
    },
  },

  hairiness: (p, face) => Math.min(Math.max(scalp(p, face) * 0.92, stubble(p, face) * 0.4), 1),
  bare: (joint, p) => joint === 'head' || (joint.startsWith('fore') && p.y < -0.2) || (joint === 'spine' && ((p.x > 0.02 && p.y > 0.42 && Math.abs(p.z) < 0.07) || (p.y > 0.5 && Math.abs(p.z) < 0.075))),

  clothes: [
    { // trousers tucked into tall leather boots
      covers: (joint) => /^(thigh|shin|hips)/.test(joint), smooth: 3, folds: 0.002,
      loose: (joint, p) => (joint.startsWith('shin') ? 0.012 : 0.02),
      colour: (joint, p) => (joint.startsWith('shin') && p.y < -0.05 ? 'boot' : 'trousers'),
    },
    { // the robe, with long sleeves
      covers: (joint, p) => (joint === 'spine' && !(p.x > 0.02 && p.y > 0.47 && Math.abs(p.z) < 0.05)) || joint === 'hips' || joint.startsWith('arm') || (joint.startsWith('fore') && p.y > -0.222),
      loose: (joint, p) => (joint.startsWith('fore') ? 0.01 + soft(-0.2, -0.06, p.y) * 0.016 : joint.startsWith('arm') ? 0.024 : 0.027), smooth: 14, folds: 0.002,
      colour: (joint, p) => (joint.startsWith('fore') && p.y < -0.178 ? 'trim' : 'robe'),
    },
  ],

  parts({ add, band, chest, face }) {
    const roots = [], eyes = face.eyes[0].y, brow = eyes + 0.052;
    // ---- face: heavy straight eyebrows, a long thin moustache and a small beard
    for (const eye of face.eyes) for (let k = 0; k < 140; k++) {
      const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 140, side = Math.sign(eye.z);
      roots.push({ at: face.on(eye.y + 0.0165 + 0.004 * Math.sin(t * 2.6) + r(1) * 0.007, eye.z + side * (-0.018 + t * 0.042)), way: V(-0.05, 0.2 - t * 0.5, side), long: 0.0095, bend: V(-0.3, -0.2, 0), thick: 0.0012, shade: 1 + r(2) });
    }
    for (const side of [1, -1]) for (let k = 0; k < 110; k++) {
      const r = (s) => uneven(k * 13 + s + side) - 0.5, t = uneven(k * 3 + 1);
      roots.push({ at: face.on(face.mouth.y + 0.013 - t * 0.003 + r(1) * 0.004, side * (0.006 + t * 0.022)), way: V(0.22, -0.25 - t * 0.5, side * 0.9), long: 0.016 + t * 0.036 + r(3) * 0.008, bend: V(-0.35, -1.3, side * -0.25), thick: 0.0012, shade: 1 + r(4) });
    }
    for (let k = 0; k < 150; k++) {
      const r = (s) => uneven(k * 23 + s) - 0.5;
      roots.push({ at: face.on(face.mouth.y - 0.034 + r(1) * 0.018, r(2) * 0.026), way: V(0.5, -0.8, r(3) * 0.3), long: 0.035 + r(4) * 0.02, bend: V(-0.1, -0.9, -r(2) * 0.8), thick: 0.0014, shade: 1 + r(5) });
    }
    for (let k = 0; k < 420; k++) { // hair under the back of the hat
      const r = (s) => uneven(k * 19 + s) - 0.5, a = Math.PI + r(9) * 3;
      roots.push({ at: V(0.025 + Math.cos(a) * 0.1, eyes + 0.02 + r(1) * 0.05, Math.sin(a) * 0.08), way: V(Math.cos(a) * 0.2, -1, Math.sin(a) * 0.15 + r(2) * 0.15), long: 0.075 + r(3) * 0.03, bend: V(0.2, -0.5, -Math.sin(a) * 0.4), thick: 0.0028, shade: 1 + r(4) * 1.3 });
    }
    add('head', 'hair', hairs(roots));
    // a looped braid behind each ear
    for (const side of [1, -1]) {
      const loop = new THREE.CatmullRomCurve3([[-0.022, 0.015, 0.082], [-0.026, -0.05, 0.09], [-0.018, -0.1, 0.093], [0.004, -0.112, 0.094], [0.018, -0.09, 0.094], [0.012, -0.035, 0.09], [-0.004, 0.015, 0.084]].map(([x, y, z]) => V(x, eyes + y, z * side)));
      const N = 30;
      for (let strand = 0; strand < 3; strand++) for (let k = 0; k < N; k++) {
        const spot = (n) => { const a = n * 0.95 + (strand * Math.PI * 2) / 3, p = loop.getPoint(n / N), way = loop.getTangent(n / N); return p.addScaledVector(V(-way.y, way.x, 0).normalize(), Math.sin(a) * 0.0062).add(V(0, 0, Math.sin(a * 2) * 0.0035)); };
        const a = spot(k), b = spot(k + 1), way = b.clone().sub(a), long = way.length();
        add('head', 'hair', new THREE.CapsuleGeometry(0.0046, long, 2, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize())).translate(...a.lerp(b, 0.5).toArray()));
      }
      add('head', 'felt', new THREE.TorusGeometry(0.011, 0.0045, 6, 14).rotateX(Math.PI / 2).translate(-0.012, eyes - 0.018, 0.0885 * side));
    }

    // ---- hat: a pointed felt crown with a wide roll of fur
    add('head', 'felt', clay([egg([0.024, brow + 0.012, 0], [0.108, 0.078, 0.088]), stick([0.018, brow + 0.05, 0], [0.004, brow + 0.128, 0], 0.052, 0.013)], [[-0.13, brow - 0.03, -0.12], [0.16, brow + 0.17, 0.12]], { cell: 0.0085, blend: 0.05, cut: (x, y) => brow - 0.012 - y }));
    add('head', 'metal', new THREE.SphereGeometry(0.0125, 12, 8).translate(0.002, brow + 0.148, 0), new THREE.CylinderGeometry(0.0145, 0.018, 0.009, 14).translate(0.003, brow + 0.136, 0));
    const roll = band('head', brow + 0.012, { like: brow - 0.004, out: 0.014, thick: 0.014, tall: 0.024, tilt: 0.1 }), fur = [], skin = roll.attributes;
    for (let k = 0; k < 3000; k++) {
      const r = (s) => uneven(k * 29 + s) - 0.5, i = Math.floor(uneven(k * 3 + 2) * skin.position.count), out = V().fromBufferAttribute(skin.normal, i), at = V(0, r(6) * 0.016, 0).add(V().fromBufferAttribute(skin.position, i));
      if (out.x * (at.x - 0.025) + out.z * at.z < -0.03) continue; // the side against the head
      fur.push({ at, way: V(out.x * 0.6 - out.z * 0.5 + r(1) * 0.7, out.y * 0.6 - 0.75 + r(2) * 0.9, out.z * 0.6 + out.x * 0.5 + r(3) * 0.7), long: 0.021 + r(4) * 0.01, bend: V(0, -0.25, 0), thick: 0.0027, shade: 1.1 + r(5) * 0.9 });
    }
    add('head', 'under', roll);
    add('head', 'fur', hairs(fur));

    // ---- robe edges: it closes over his right side, with small metal buttons
    const out = 0.031, edge = [[0.5, -0.005], [0.462, 0.045], [0.425, 0.095]];
    add('spine', 'trim', ribbon(chest, edge, 0.015, out), ribbon(chest, [[0.43, 0.092], [0.3, 0.1], [0.18, 0.098], [0.07, 0.092]], 0.013, out - 0.002));
    add('spine', 'trim', band('spine', 0.535, { like: 0.56, out: 0.013, thick: 0.006, tall: 0.023, tilt: -0.4 }));
    add('spine', 'inner', band('spine', 0.553, { like: 0.56, out: 0.009, thick: 0.004, tall: 0.014, tilt: -0.4 }));
    add('spine', 'metal', ...[[0.488, 0.012], [0.432, 0.088], [0.33, 0.099], [0.23, 0.099]].map(([y, z]) => new THREE.SphereGeometry(0.0075, 10, 7).translate(chest(y, z) + out + 0.007, y, z)));

    // ---- wide sash, with a leather belt over it
    add('spine', 'sash', ...[-0.03, -0.004, 0.022, 0.048, 0.074].map((y, i) => band('spine', y, { out: 0.026, thick: 0.011, tall: 0.017, folds: i % 2 ? 4 : 6, tilt: i % 2 ? 0.05 : -0.03 })));
    add('spine', 'strap', band('spine', 0.02, { out: 0.038, thick: 0.004, tall: 0.013 }));
    add('spine', 'metal', clay([egg([chest(0.02, 0) + 0.044, 0.02, 0], [0.007, 0.022, 0.026])], [[0.1, -0.02, -0.05], [0.26, 0.06, 0.05]], { cell: 0.0055 }));

    // ---- arrows on his back. The strap runs from his right shoulder to his left hip
    add('spine', 'strap', ribbon(chest, [[0.535, 0.1, 0.0], [0.49, 0.088], [0.38, 0.03], [0.25, -0.03], [0.09, -0.09]], 0.013, out + 0.007));
    add('spine', 'metal', new THREE.TorusGeometry(0.015, 0.0035, 6, 18).rotateY(Math.PI / 2).translate(chest(0.38, 0.03) + out + 0.015, 0.38, 0.03));
    const low = V(-0.155, 0.1, -0.085), high = V(-0.185, 0.49, 0.095), up = high.clone().sub(low).normalize(), stand = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up);
    const along = (shape, far) => shape.applyQuaternion(stand).translate(...low.clone().addScaledVector(up, far).toArray());
    const tall = high.distanceTo(low), ring = (far, size, thick) => along(new THREE.TorusGeometry(size, thick, 6, 22).rotateX(Math.PI / 2).scale(0.8, 1.3, 1), far);
    add('spine', 'leather', along(new THREE.CylinderGeometry(0.054, 0.04, tall, 20, 1).scale(0.8, 1, 1), tall / 2));
    add('spine', 'trim', ring(0.06, 0.044, 0.0045), ring(tall * 0.55, 0.049, 0.0045));
    add('spine', 'metal', ring(tall, 0.054, 0.005), ring(0.005, 0.041, 0.005));
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4, far = 0.011 * Math.sqrt(k) * 1.15, x = Math.cos(a) * far, z = Math.sin(a) * far * 1.15, top = tall + 0.13 + uneven(k) * 0.035;
      const lean = (shape) => along(shape.translate(x * (1 + 0.4), 0, z * (1 + 0.4)), top);
      add('spine', 'wood', lean(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 5).translate(0, -0.1, 0)));
      for (let f = 0; f < 3; f++) {
        const vane = new THREE.Shape([[0.002, -0.095], [0.013, -0.082], [0.013, -0.022], [0.002, -0.012]].map(([px, py]) => new THREE.Vector2(px, py)));
        add('spine', k % 3 ? 'feather' : 'felt', lean(new THREE.ExtrudeGeometry(vane, { depth: 0.0012, bevelEnabled: false }).rotateY((f / 3) * Math.PI * 2 + k)));
      }
    }

    // ---- the bow waits in its case at his left hip
    const hang = (shape) => shape.rotateZ(0.62).translate(0.05, 0.0, -0.236);
    const flat = new THREE.Shape(); flat.moveTo(-0.052, 0.13); flat.bezierCurveTo(-0.06, 0, -0.045, -0.12, 0.0, -0.27); flat.bezierCurveTo(0.03, -0.31, 0.062, -0.29, 0.06, -0.24); flat.bezierCurveTo(0.05, -0.1, 0.06, 0.02, 0.078, 0.095); flat.lineTo(-0.052, 0.13);
    const sheet = (shape, deep, bevel) => new THREE.ExtrudeGeometry(shape, { depth: deep, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -deep / 2);
    const limb = [[0.02, 0.02], [0.035, 0.12], [0.03, 0.2], [-0.002, 0.28], [-0.05, 0.345], [-0.075, 0.385], [-0.066, 0.43], [-0.035, 0.462]].map(([x, y]) => V(x, y, 0));
    const curve = new THREE.CatmullRomCurve3(limb), tube = (from, to, thick) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => curve.getPoint(from + ((to - from) * i) / 8))), 16, thick, 8).scale(1, 1, 1.5);
    add('hips', 'leather', hang(sheet(flat, 0.016, 0.005)));
    add('hips', 'metal', hang(new THREE.SphereGeometry(0.017, 14, 8).scale(1, 1, 0.45).translate(0.012, 0.03, -0.0135)), hang(new THREE.SphereGeometry(0.012, 12, 8).scale(1, 1, 0.45).translate(0.014, -0.08, -0.0135)), hang(new THREE.SphereGeometry(0.009, 12, 8).scale(1, 1, 0.45).translate(0.024, -0.17, -0.0135)));
    add('hips', 'trim', hang(new THREE.CapsuleGeometry(0.007, 0.13, 3, 8).rotateZ(Math.PI / 2 - 0.26).scale(1, 1, 2).translate(0.013, 0.112, 0)));
    add('weapon', 'wood', hang(tube(0, 0.8, 0.0105)));
    add('weapon', 'horn', hang(tube(0.78, 1, 0.008)), hang(tube(0.3, 0.36, 0.0125)));
    add('weapon', 'string', hang(stickOf(V(-0.066, 0.43, 0), V(-0.045, 0.1, 0), 0.0018)));

    for (const s of ['F', 'B']) {
      add('fore' + s, 'leather', band('fore' + s, -0.135, { out: 0.014, thick: 0.005, tall: 0.052 }));
      add('fore' + s, 'strap', ...[-0.1, -0.135, -0.17].map((y) => band('fore' + s, y, { like: -0.135, out: 0.0185, thick: 0.0025, tall: 0.005 })));
      add('foot' + s, 'boot', SHOE([stick([0.17, -0.044, 0.004], [0.208, -0.028, 0.004], 0.018, 0.011), stick([0.208, -0.028, 0.004], [0.214, -0.008, 0.004], 0.011, 0.006)], 1.04));
      add('shin' + s, 'trim', band('shin' + s, -0.055, { out: 0.015, thick: 0.006, tall: 0.016 }), band('shin' + s, -0.32, { out: 0.013, thick: 0.004, tall: 0.009, tilt: 0.25 }));
      add('shin' + s, 'metal', band('shin' + s, -0.078, { out: 0.015, thick: 0.0035 }));
      add('foot' + s, 'felt', ...[0.03, 0.075].map((x) => new THREE.TorusGeometry(0.047 - x * 0.06, 0.004, 6, 18, Math.PI).rotateY(Math.PI / 2).translate(x, -0.03 - x * 0.25, 0)));
    }
    add('foreF', 'inner', new THREE.TorusGeometry(0.0125, 0.0035, 6, 16).translate(0.035, -0.262, 0.0)); // archer's thumb ring
  },

  cloths: [
    { // the long skirt of the robe, open at the front so he can ride and kick
      joint: 'hips', columns: 41, rows: 11, stiff: 0.022,
      place: (c, r) => {
        const a = 0.1 + c * (Math.PI * 2 - 0.2), fold = 1 + r * 0.055 * Math.sin(c * Math.PI * 20);
        return [0.026 + Math.cos(a) * (0.144 + 0.13 * r) * fold, 0.03 - 0.6 * r, Math.sin(a) * (0.18 + 0.1 * r) * fold];
      },
      colour: (c, r) => (r > 0.88 || c < 0.04 || c > 0.96 ? 'trim' : 'robe'),
    },
    ...[0.05, 0.085].map((z, i) => ({ // ends of the sash
      joint: 'hips', columns: 4, rows: 9, stiff: 0.012,
      place: (c, r) => [0.175 + 0.03 * r, 0.03 - (0.34 + 0.07 * i) * r, z + (c - 0.5) * (0.045 + 0.02 * r)],
      colour: (c, r) => (r > 0.86 ? 'metal' : 'sash'),
    })),
    { // the red ribbon on the hat
      joint: 'head', columns: 3, rows: 9, stiff: 0.006,
      place: (c, r) => [-0.1 - 0.1 * r, 0.215 - 0.26 * r, (c - 0.5) * 0.035],
      colour: () => 'felt',
    },
  ],
};

// A thin straight rod between two points.
function stickOf(from, to, thick) {
  const way = to.clone().sub(from), long = way.length();
  return new THREE.CylinderGeometry(thick, thick, long, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize())).translate(...from.clone().lerp(to, 0.5).toArray());
}
