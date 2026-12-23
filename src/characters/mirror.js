// The Mirror: a swordswoman who copies what you do. Plum robe, silver armour with round polished mirrors, a long ponytail, a straight sword.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera (her right side).
import * as THREE from 'three';
import woman from './mirror-body.js';
import { SHOE, hairs, ribbon, soft, uneven } from './body.js';
import { clay, egg, stick } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KNOT = V(-0.062, 0.262, 0); // where the hair is tied

// How strongly hair grows on the head, 0 to 1: a soft hairline, combed back over the ears.
function scalp(p, { eyes }) {
  const up = p.y - eyes[0].y, side = Math.abs(p.z);
  const line = p.x > 0.05 ? 0.01 + soft(0.05, 0.09, p.x) * 0.046 - soft(0.03, 0.065, side) * 0.012 : -0.05 + soft(-0.005, 0.05, p.x) * 0.05;
  return soft(line - 0.004, line + 0.008, up);
}

// Calm and balanced: one open guard in front, the other hand by her heart.
const READY = { spine: -3, head: 1, twist: 32, armF: 64, foreF: 44, armB: 26, foreB: 104 };

export const mirror = {
  name: 'The Mirror',
  power: { name: 'Broken Reflection', colour: 0xa65cff },
  boost: 0xe04fd2, // the glow of the booster: plum, like her robe
  style: 'mirror', spirit: 'mirrors', // how their knockouts end, see endings.js
  weapon: { style: 'straight', right: 'straight', home: { side: 'L', points: [-0.94, -0.35, 0] } },
  man: woman,
  size: 0.95,
  colours: { skin: 0xd0a07e, warm: 0xc47a66, lips: 0x922c36, hair: 0x120e12, iris: 0x2b180f, robe: 0x71346c, trim: 0x2a1a3c, inner: 0xe8dfd0, sash: 0xb93a50, silver: 0xaeb6c6, bright: 0xe3ecf5, steel: 0x6d7588, gold: 0xcfa24a, trousers: 0x30233f, boot: 0x241b2e, jade: 0x4fae95 },

  // Light and smooth, like slow dancing. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 2.2, heave: 2.4, sway: 0.03, low: 0.022, bounce: 0.012, pose: READY },
    walk: { stride: 1.36, height: 0.81, bob: 0.008, swing: 6, lift: 0.075, pose: READY },
    start: (stand) => { // greets you with her fist against her palm, then opens her arms into her stance
      const greet = { twist: 0, spine: 0, head: 0, armF: 46, foreF: 82, armB: 46, foreB: 82, inward: 34 };
      return [
        [0, stand(-0.02, 0.004, { ...greet, armF: 20, foreF: 50, armB: 20, foreB: 50, inward: 10 })],
        [0.28, stand(-0.02, 0.004, greet)],
        [0.52, stand(-0.03, 0.014, { ...greet, spine: -22, head: -8 })],
        [0.74, stand(-0.03, 0.014, { ...greet, spine: -22, head: -8 })],
        [1.05, stand(-0.02, 0.01, { ...greet, spine: 2, head: 4, armF: 74, foreF: 30, armB: 60, foreB: 40, inward: -34 })],
        [1.45, stand(0, 0.022, READY)],
      ];
    },
    win: (stand) => { // one big circle with both arms, then she stands tall with a hand behind her back. The last 2 seconds repeat
      const rest = { twist: 10, spine: 3, head: 1, armF: 34, foreF: 74, armB: -26, foreB: 48, inward: 8 };
      return [
        [0, stand(0, 0.022, READY)],
        [0.35, stand(-0.01, 0.03, { twist: 0, spine: -6, head: 0, armF: 40, foreF: 30, armB: 40, foreB: 30, inward: -40 })],
        [0.75, stand(-0.02, 0.006, { twist: 0, spine: 5, head: 10, armF: 140, foreF: 34, armB: 140, foreB: 34, inward: -14 })],
        [1.25, stand(-0.02, 0.008, { ...rest, armB: 20, foreB: 60 })],
        [1.7, stand(-0.02, 0.004, rest)],
        [2.7, stand(-0.02, 0.01, { ...rest, spine: 1, head: 5, armF: 36 })],
        [3.7, stand(-0.02, 0.004, rest)],
      ];
    },
  },

  hairiness: (p, face) => scalp(p, face) * 0.95,
  bare: (joint, p) => joint === 'head' || (joint.startsWith('fore') && p.y < -0.19) || (joint === 'spine' && p.y > 0.4 && Math.abs(p.z) < 0.12 && (p.x > 0.03 || p.y > 0.54)),

  clothes: [
    { // loose trousers tucked into soft boots
      covers: (joint) => /^(thigh|shin|hips)/.test(joint), smooth: 3, folds: 0.002,
      loose: (joint, p) => (joint.startsWith('shin') && p.y < -0.1 ? 0.01 : 0.02),
      colour: (joint, p) => (joint.startsWith('shin') && p.y < -0.1 ? 'boot' : 'trousers'),
    },
    { covers: (joint, p) => joint.startsWith('fore') && p.y > -0.215, loose: 0.007, smooth: 2, folds: 0.0008, colour: () => 'trim' },
    { // the robe, closed high at the neck, with wide sleeves down to the elbow
      covers: (joint, p) => (joint === 'spine' && !(p.x > 0.02 && p.y > 0.47 && Math.abs(p.z) < (p.y - 0.45) * 0.6)) || joint === 'hips' || joint.startsWith('arm') || (joint.startsWith('fore') && p.y > -0.045),
      loose: (joint, p) => (joint.startsWith('arm') ? 0.016 + soft(0.05, 0.27, -p.y) * 0.016 : joint.startsWith('fore') ? 0.034 : 0.016), smooth: 8, folds: 0.002,
      colour: (joint) => (joint.startsWith('fore') ? 'inner' : 'robe'),
    },
  ],

  parts({ add, band, chest, face, layer }) {
    const roots = [];
    // ---- hair combed back to a high knot: a smooth shape that follows her head, with fine strands on top
    const under = face.points.filter(({ at }) => scalp(at, face) > 0.5 && at.y > face.eyes[0].y - 0.055).map(({ at, way }) => at.clone().addScaledVector(way, -0.016));
    add('head', 'hair', clay([() => (x, y, z) => { let near = 1; for (const p of under) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < near) near = d; } return Math.sqrt(near) - 0.0225; }], [[-0.14, 0.08, -0.115], [0.17, 0.32, 0.115]], { cell: 0.0085 }));
    face.points.forEach(({ at, way }, n) => {
      if (scalp(at, face) < 0.5 || at.y < face.eyes[0].y - 0.055) return;
      for (let k = 0; k < 3; k++) {
        const r = (s) => uneven(n * 31 + k * 7 + s) - 0.5, pull = KNOT.clone().sub(at), far = pull.length();
        pull.normalize(); pull.addScaledVector(way, -pull.dot(way)).normalize();
        roots.push({ at: at.clone().addScaledVector(way, 0.0055 + uneven(n + k) * 0.0015).add(V(r(1), r(2), r(3)).multiplyScalar(0.012)), way: pull.addScaledVector(way, 0.0), long: Math.min(far, 0.05) + r(5) * 0.01, bend: way.clone().multiplyScalar(-0.55), thick: 0.0017, shade: 1.7 + r(6) * 1.4 });
      }
    });
    for (const side of [1, -1]) for (let k = 0; k < 14; k++) { // a long lock in front of each ear
      const r = (s) => uneven(k * 23 + s + side) - 0.5;
      roots.push({ at: V(0.07 + r(1) * 0.014, face.eyes[0].y + 0.066 + r(2) * 0.008, side * (0.064 + r(3) * 0.006)), way: V(0.42 + r(4) * 0.2, -0.75, side * 0.5), long: 0.17 + r(5) * 0.06, bend: V(-0.75, -0.8, side * -0.45), thick: 0.0011, shade: 1 + r(6) });
    }
    for (const eye of face.eyes) {
      const side = Math.sign(eye.z);
      for (let k = 0; k < 110; k++) { // thin curved eyebrows
        const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 110;
        roots.push({ at: face.on(eye.y + 0.0185 + 0.005 * Math.sin(t * 2.5) + r(1) * 0.0032 * (1.2 - t), eye.z + side * (-0.017 + t * 0.043)), way: V(-0.1, 0.12 - t * 0.35, side), long: 0.0085, bend: V(-0.3, -0.15, 0), thick: 0.0009, shade: 1 + r(2) });
      }
    }
    add('head', 'hair', hairs(roots), clay([egg([KNOT.x, KNOT.y + 0.026, 0], [0.034, 0.036, 0.034]), egg([KNOT.x, KNOT.y - 0.004, 0], [0.042, 0.026, 0.042])], [[-0.13, 0.21, -0.07], [0.01, 0.35, 0.07]], { cell: 0.0075 }));
    // a silver band and a long pin with jade through the knot
    add('head', 'silver', new THREE.TorusGeometry(0.031, 0.0075, 8, 26).scale(1, 1, 1.4).rotateX(Math.PI / 2).translate(KNOT.x, KNOT.y + 0.006, 0), new THREE.CylinderGeometry(0.0028, 0.0028, 0.17, 6).rotateX(Math.PI / 2).translate(KNOT.x, KNOT.y + 0.03, 0),
      clay([egg([KNOT.x + 0.036, KNOT.y + 0.026, 0], [0.007, 0.03, 0.022])], [[KNOT.x, KNOT.y - 0.02, -0.04], [KNOT.x + 0.06, KNOT.y + 0.08, 0.04]], { cell: 0.005 }));
    for (const z of [1, -1]) {
      add('head', 'jade', new THREE.SphereGeometry(0.0085, 12, 8).translate(KNOT.x, KNOT.y + 0.03, 0.088 * z));
      add('head', 'bright', ...[0, 1, 2].map((k) => new THREE.SphereGeometry(0.0034, 7, 5).translate(KNOT.x, KNOT.y + 0.017 - k * 0.0095, 0.088 * z)));
    }
    const mark = face.on(face.eyes[0].y + 0.034, 0); // a small red flower painted on her forehead
    add('head', 'sash', ...[0, 1, 2].map((k) => new THREE.SphereGeometry(0.0046, 8, 6).scale(0.3, 1.5, 0.75).translate(0, 0.006, 0).rotateX((k - 1) * 0.75).translate(mark.x + 0.0005, mark.y, 0)));

    // ---- crossed collars: her left side lies over the right one
    const collar = (points, wide, out) => ribbon(chest, points, wide, out);
    add('spine', 'inner', collar([[0.54, 0.05, 0.012], [0.505, 0.043], [0.455, 0.012]], 0.012, 0.016), collar([[0.54, -0.05, 0.012], [0.505, -0.043], [0.455, -0.012]], 0.012, 0.018));
    add('spine', 'trim', collar([[0.542, 0.064, 0.004], [0.5, 0.06], [0.42, 0.018]], 0.014, 0.02), collar([[0.542, -0.064, 0.004], [0.5, -0.06], [0.42, -0.015], [0.36, 0.03]], 0.014, 0.024));
    add('spine', 'trim', band('spine', 0.54, { like: 0.56, out: 0.013, thick: 0.0045, tall: 0.014, tilt: -0.45 }));

    // ---- armour: silver strips around the body, each one laced to the next
    const spots = (joint, y, options) => { const p = band(joint, y, options).attributes.position; return Array.from({ length: 56 }, (_, i) => V().fromBufferAttribute(p, i * 8)); };
    for (let row = 0; row < 6; row++) {
      const y = 0.095 + row * 0.029;
      add('spine', row % 2 ? 'silver' : 'steel', band('spine', y, { out: 0.021 + row * 0.0004, thick: 0.0055, tall: 0.0165 }));
      if (row < 5) add('spine', 'sash', ...spots('spine', y, { out: 0.0245, thick: 0.004 }).filter((_, i) => i % 4 === 0).map((at) => new THREE.BoxGeometry(0.005, 0.013, 0.005).translate(at.x, y + 0.012, at.z)));
    }
    add('spine', 'gold', band('spine', 0.262, { like: 0.24, out: 0.025, thick: 0.0055, tall: 0.007 }), band('spine', 0.076, { out: 0.022, thick: 0.0055, tall: 0.007 }));
    for (const z of [1, -1]) add('spine', 'trim', collar([[0.265, 0.075 * z], [0.33, 0.02 * z]], 0.011, 0.028), collar([[0.34, 0.02 * z], [0.42, 0.075 * z], [0.52, 0.1 * z, 0.0]], 0.011, 0.028)); // straps that hold the mirror
    // the two heart mirrors, on her chest and on her back
    const high = 0.335, front = Math.max(...[-0.045, 0, 0.045].map((z) => chest(high, z))) + 0.024, rear = Math.min(...spots('spine', high, { out: 0.02 }).map((p) => p.x));
    for (const [x, way, size] of [[front, 1, 0.05], [rear, -1, 0.07]]) {
      const place = (shape) => shape.rotateY((way * Math.PI) / 2).translate(x + way * 0.004, high, 0);
      add('spine', 'bright', place(new THREE.SphereGeometry(size, 30, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.16)));
      add('spine', 'gold', place(new THREE.TorusGeometry(size, 0.0062, 8, 40)), ...Array.from({ length: 8 }, (_, k) => place(new THREE.SphereGeometry(0.0062, 8, 6).translate(size + 0.009, 0, 0).rotateZ((k / 8) * Math.PI * 2))));
    }

    // ---- sash
    add('spine', 'sash', ...[-0.012, 0.014, 0.04].map((y, i) => band('spine', y, { out: 0.02, thick: 0.009, tall: 0.0165, folds: 5, tilt: i === 1 ? 0.03 : -0.01 })));
    add('spine', 'sash', clay([egg([chest(0.012, 0.0) + 0.036, 0.012, 0.05], [0.015, 0.02, 0.022]), ...[1, -1].map((z) => stick([chest(0.012, 0) + 0.036, 0.012, 0.05], [chest(0.012, 0) + 0.032, 0.03, 0.05 + 0.045 * z], 0.008, 0.014))], [[0.06, -0.04, -0.03], [0.26, 0.08, 0.14]], { cell: 0.007 }));

    for (const s of ['F', 'B']) {
      const z = s === 'F' ? 1 : -1;
      // three silver shoulder plates, the top one with a small mirror
      for (let row = 0; row < 3; row++) {
        const cap = egg([0, -0.018 - row * 0.024, 0.006 * z], [0.074 + row * 0.003, 0.076, 0.073 + row * 0.003])();
        const low = -0.012 - row * 0.034, high = low + 0.05;
        add('arm' + s, row % 2 ? 'steel' : 'silver', clay([() => (x, y, q) => Math.max(cap(x, y, q), -(cap(x, y, q) + 0.015), low - y, row ? y - high : -1, -(q * z) - 0.035)], [[-0.095, -0.11, -0.095], [0.095, 0.08, 0.095]], { cell: 0.0095 }));
      }
      const disc = (shape) => shape.rotateX(-0.5).translate(0, 0.028, 0).rotateY(z > 0 ? 0 : Math.PI).translate(0, 0, 0.0655 * z);
      add('arm' + s, 'bright', disc(new THREE.SphereGeometry(0.024, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.3)));
      add('arm' + s, 'gold', disc(new THREE.TorusGeometry(0.024, 0.0038, 6, 24)));
      add('fore' + s, 'silver', ...[-0.085, -0.115, -0.145].map((y) => band('fore' + s, y, { like: -0.11, out: 0.01, thick: 0.004, tall: 0.0165 })));
      add('fore' + s, 'gold', band('fore' + s, -0.064, { like: -0.09, out: 0.011, thick: 0.004, tall: 0.0055 }), band('fore' + s, -0.166, { like: -0.13, out: 0.01, thick: 0.004, tall: 0.0055 }));
      add('fore' + s, 'inner', band('fore' + s, -0.21, { out: 0.007, thick: 0.004, tall: 0.009 }));
      add('foot' + s, 'boot', SHOE([stick([0.17, -0.044, 0.004], [0.2, -0.026, 0.004], 0.016, 0.009)], 0.92));
      add('shin' + s, 'gold', band('shin' + s, -0.105, { out: 0.015, thick: 0.005, tall: 0.009 }));
      add('shin' + s, 'silver', clay([egg([0.052, -0.02, 0], [0.018, 0.042, 0.034])], [[0.01, -0.08, -0.055], [0.09, 0.04, 0.055]], { cell: 0.007 }));
    }

    // ---- a straight sword at her left hip, in its case. The hilt goes with her hand when she draws it
    const hang = (shape) => shape.rotateZ(0.36).translate(0.07, 0.03, -0.215), rod = (from, to, a, b) => new THREE.CylinderGeometry(a, b, Math.abs(to - from), 12).rotateZ(Math.PI / 2).translate((from + to) / 2, 0, 0).scale(1, 1.35, 0.8);
    add('hips', 'trim', hang(rod(0, -0.62, 0.0135, 0.0115)));
    add('hips', 'silver', hang(rod(-0.61, -0.66, 0.0135, 0.012)), hang(rod(-0.1, -0.13, 0.0155, 0.0155)), hang(rod(-0.24, -0.27, 0.0155, 0.0155)));
    add('weapon', 'silver', hang(clay([stick([0.006, -0.036, 0], [0.016, 0, 0], 0.007, 0.011), stick([0.016, 0, 0], [0.006, 0.036, 0], 0.011, 0.007)], [[-0.015, -0.055, -0.02], [0.04, 0.055, 0.02]], { cell: 0.0055 })), hang(new THREE.SphereGeometry(0.0155, 12, 8).translate(0.165, 0, 0)));
    add('weapon', 'jade', hang(rod(0.022, 0.155, 0.0105, 0.0105)));
  },

  cloths: [
    { // the long skirt of the robe, open at the front so she can kick
      joint: 'hips', columns: 41, rows: 11, stiff: 0.02,
      place: (c, r) => {
        const a = 0.16 + c * (Math.PI * 2 - 0.32), fold = 1 + r * 0.075 * Math.sin(c * Math.PI * 24);
        return [0.024 + Math.cos(a) * (0.14 + 0.14 * r) * fold, 0.03 - 0.62 * r, Math.sin(a) * (0.172 + 0.115 * r) * fold];
      },
      colour: (c, r) => (r > 0.92 ? 'inner' : r > 0.8 || c < 0.04 || c > 0.96 ? 'trim' : 'robe'),
    },
    ...[0.03, 0.075].map((z, i) => ({ // ends of the sash
      joint: 'hips', columns: 4, rows: 11, stiff: 0.008,
      place: (c, r) => [0.175 + 0.03 * r, 0.03 - (0.5 + 0.08 * i) * r, z + (c - 0.5) * (0.04 + 0.03 * r)],
      colour: (c, r) => (r > 0.88 ? 'gold' : 'sash'),
    })),
    { // her ponytail
      joint: 'head', columns: 9, rows: 15, stiff: 0.012,
      place: (c, r) => { // a soft tube that falls from the knot
        const a = c * Math.PI * 2, thick = (0.02 + 0.016 * Math.sin(Math.min(r * 2.2, 1) * Math.PI * 0.5)) * (1 - soft(0.55, 1, r) * 0.8);
        return [KNOT.x - 0.02 - 0.13 * Math.sin(Math.min(r * 3.2, 1) * Math.PI * 0.5) - 0.03 * r + Math.cos(a) * thick, KNOT.y + 0.012 - 0.12 * r - 0.5 * r * r + Math.sin(a) * thick * (1 - soft(0.1, 0.4, r)), Math.sin(a) * thick];
      },
      colour: () => 'hair',
    },
  ],
};
