// The Gatekeeper: a heavy northern warrior. Iron helmet with a face guard, braided beard, fur shoulders, bare arms, cloak, axe.
// Shapes are measured in metres from their joint: x forward, y up, z towards the camera.
import * as THREE from 'three';
import man from './viking-body.js';
import { SHOE, hairs, soft, uneven } from './body.js';
import { clay, egg, stick } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function beard(p, { mouth }) {
  const d = p.clone().sub(mouth), side = Math.abs(p.z);
  if (side > 0.08 || p.y < mouth.y - 0.075) return 0;
  if (d.y < -0.045 && d.x < -0.075) return 0; // neck
  const top = mouth.y + 0.004 + soft(0.02, 0.06, side) * 0.05;
  let grows = 1 - soft(top - 0.006, top + 0.004, p.y);
  grows *= soft(-0.13, -0.112, d.x);
  if (side < 0.025 && Math.abs(d.y + 0.004) < 0.0115) grows = 0;
  if (side < 0.036 && d.y > 0.0075 && d.y < 0.0205 && d.x > -0.03) grows = 1;
  return grows;
}

export const viking = {
  name: 'The Gatekeeper',
  power: { name: 'Winter Gate', colour: 0x3f9dff },
  boost: 0x3f7dff, // the glow of the booster: blue, like his cloak
  style: 'viking', // his own punches and kicks, see fight-moves.js
  spirit: 'ice', // how his knockouts end, see endings.js
  weapon: { style: 'heavy', right: 'axe', home: { side: 'R', points: [0.43, 0.9, 0] } },
  man,
  size: 1.05,
  colours: { skin: 0xb98468, warm: 0xb5614c, lips: 0x96584c, hair: 0x5c351b, iris: 0x4f7f9c, leather: 0x3f2a1f, strap: 0x23170f, wool: 0x2c4a78, trousers: 0x39332f, metal: 0x8d97a8, gold: 0xb98a3c, fur: 0x75665a, dark: 0x3d342d },

  // Low, wide and heavy. See motion.js for what the numbers mean.
  motion: {
    idle: { breath: 1.9, heave: 4.2, sway: 0.034, low: 0.045, bounce: 0.02, pose: { spine: -17, head: 11, twist: 20, armF: 42, foreF: 80, armB: 16, foreB: 108 } },
    walk: { stride: 1.5, height: 0.79, bob: 0.028, swing: 13, lift: 0.085, pose: { spine: -17, head: 10, armF: 42, foreF: 82, armB: 18, foreB: 110 } },
    start: (stand) => { // beats his chest twice, then roars
      const away = { twist: 6, spine: 4, head: 8, armF: 34, foreF: 80, armB: 4, foreB: 30, inward: 22 };
      const beat = { twist: 14, spine: -4, head: 4, armF: -14, foreF: 122, armB: 4, foreB: 30, inward: 40 };
      return [
        [0, stand(-0.02, 0.02, { ...away, armF: 4, foreF: 30, inward: 0 })],
        [0.24, stand(-0.02, 0.02, away)],
        [0.36, stand(-0.02, 0.035, beat)],
        [0.54, stand(-0.02, 0.02, away)],
        [0.66, stand(-0.02, 0.035, beat)],
        [0.95, stand(0.05, 0.06, { twist: 0, spine: -22, head: 30, armF: 12, foreF: 60, armB: 12, foreB: 60, inward: -46 })],
        [1.18, stand(0.05, 0.065, { twist: 0, spine: -24, head: 32, armF: 14, foreF: 64, armB: 14, foreB: 64, inward: -50 })],
        [1.45, stand(0, 0.045, { spine: -17, head: 11, twist: 20, armF: 42, foreF: 80, armB: 16, foreB: 108 })],
      ];
    },
    win: (stand) => { // both arms up, roaring. The last 2 seconds repeat
      const roar = { twist: 0, spine: 12, head: 24, armF: 142, foreF: 34, armB: 142, foreB: 34, inward: -32 };
      return [
        [0, stand(0, 0.04, {})],
        [0.35, stand(0.02, 0.1, { twist: 0, spine: -34, head: -4, armF: 20, foreF: 100, armB: 20, foreB: 100 })],
        [0.7, stand(-0.02, 0.01, roar)],
        [0.9, stand(-0.02, 0.02, { ...roar, spine: 9, head: 20 })],
        [1.4, stand(-0.02, 0.012, { ...roar, armF: 150, armB: 150, foreF: 22, foreB: 22 })],
        [1.9, stand(-0.02, 0.03, { ...roar, spine: 6, armF: 132, armB: 132, foreF: 48, foreB: 48 })],
        [2.4, stand(-0.02, 0.012, { ...roar, armF: 150, armB: 150, foreF: 22, foreB: 22 })],
        [2.9, stand(-0.02, 0.02, { ...roar, spine: 9, head: 20 })],
      ];
    },
  },

  hairiness: (p, face) => Math.max(beard(p, face) * 0.8, 0.8 * (1 - soft(0.0, 0.03, p.x)) * soft(0.02, 0.07, p.y)),
  bare: (joint, p) => joint === 'head' || joint.startsWith('arm') || joint.startsWith('fore') || (joint === 'spine' && p.y > 0.34),

  clothes: [
    { covers: (joint) => /^(thigh|shin|hips)/.test(joint), loose: 0.012, smooth: 2, folds: 0.002, colour: (joint, p) => (joint.startsWith('shin') && p.y < -0.14 ? 'leather' : 'trousers') },
    { covers: (joint, p) => (joint === 'spine' && p.y < 0.5) || joint === 'hips', loose: 0.014, smooth: 3, folds: 0.001, colour: () => 'leather' },
  ],

  parts({ add, band, face }) {
    const roots = [];
    face.points.forEach(({ at, way }, n) => {
      const grows = beard(at, face);
      if (grows < 0.4) return;
      const low = soft(face.mouth.y - 0.005, face.mouth.y - 0.045, at.y), middle = 1 - soft(0.015, 0.055, Math.abs(at.z));
      for (let k = 0; k < 2; k++) {
        const r = (s) => uneven(n * 31 + k * 7 + s) - 0.5;
        roots.push({ at: at.clone().add(V(r(1), r(2), r(3)).multiplyScalar(0.009)), way: way.clone().multiplyScalar(0.8).add(V(0.1 + r(4) * 0.5, -0.8, r(5) * 0.5)), long: 0.02 + low * 0.03 + low * middle * 0.045 + r(6) * 0.012, bend: V(0.15, -0.8, -at.z * 9), thick: 0.0034, shade: 1 + r(7) * 1.1 });
      }
    });
    for (const side of [1, -1]) for (let k = 0; k < 170; k++) { // long moustache, hanging down
      const r = (s) => uneven(k * 13 + s + side) - 0.5, t = uneven(k * 3 + 1);
      roots.push({ at: face.mouth.clone().add(V(0.007 - t * t * 0.01, 0.014 + r(1) * 0.007, side * (0.002 + t * 0.028))), way: V(0.45 - t * 0.3, -0.25 + r(2) * 0.2, side * 0.9), long: 0.05 + r(3) * 0.018, bend: V(0, -1.1, 0), thick: 0.0019, shade: 1 + r(4) });
    }
    for (const eye of face.eyes) for (let k = 0; k < 110; k++) {
      const r = (s) => uneven(k * 17 + s) - 0.5, t = k / 110, side = Math.sign(eye.z);
      roots.push({ at: face.on(eye.y + 0.016 + 0.005 * Math.sin(t * 2.6) + r(1) * 0.008, eye.z + side * (-0.018 + t * 0.042)), way: V(0.25, 0.2 - t * 0.6, side), long: 0.011, bend: V(-0.1, -0.3, 0), thick: 0.0013, shade: 1 + r(2) });
    }
    for (let k = 0; k < 550; k++) { // long hair falling from under the helmet
      const r = (s) => uneven(k * 19 + s) - 0.5, a = Math.PI + (uneven(k) - 0.5) * 3.5;
      roots.push({ at: V(0.03 + Math.cos(a) * 0.092, 0.135 + r(1) * 0.05, Math.sin(a) * 0.082), way: V(Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35 + r(2) * 0.2), long: 0.17 + r(3) * 0.06, bend: V(r(4) * 0.4, -0.5, r(5) * 0.4), thick: 0.0024, shade: 1 + r(6) });
    }
    // The braid under the chin: three strands crossing.
    const chin = face.mouth.clone().add(V(-0.008, -0.066, 0));
    for (let strand = 0; strand < 3; strand++) for (let k = 0; k < 13; k++) {
      const at = (n) => { const a = n * 0.85 + (strand * Math.PI * 2) / 3, w = 0.0125 * (1 - n / 22); return V(chin.x + 0.006 + n * 0.0012 + Math.sin(a * 2) * w * 0.45, chin.y - n * 0.0092, Math.sin(a) * w); };
      const a = at(k), b = at(k + 1), way = b.clone().sub(a), long = way.length();
      add('head', 'hair', new THREE.CapsuleGeometry(0.0085 * (1 - k / 26), long, 3, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize())).translate(...a.lerp(b, 0.5).toArray()));
    }
    for (let k = 0; k < 60; k++) { const r = (s) => uneven(k * 23 + s) - 0.5; roots.push({ at: chin.clone().add(V(0.02 + r(1) * 0.008, -0.12, r(2) * 0.01)), way: V(0.1 + r(3) * 0.4, -1, r(4) * 0.4), long: 0.04 + r(5) * 0.015, bend: V(0, -0.4, 0), thick: 0.002, shade: 1 + r(6) }); }
    add('head', 'hair', hairs(roots));
    add('head', 'gold', new THREE.CylinderGeometry(0.0135, 0.0135, 0.014, 14).translate(chin.x + 0.017, chin.y - 0.116, 0), new THREE.CylinderGeometry(0.0165, 0.0165, 0.009, 14).translate(chin.x + 0.01, chin.y - 0.034, 0));

    // ---- helmet: a round iron bowl with a brow band, a ridge and a guard around the eyes
    const brow = face.eyes[0].y + 0.03, near = Math.abs(face.eyes[0].z);
    add('head', 'metal',
      clay([egg([0.042, brow + 0.012, 0], [0.12, 0.128, 0.097])], [[-0.12, brow - 0.03, -0.12], [0.2, brow + 0.18, 0.12]], { cell: 0.0075, cut: (x, y) => brow - 0.002 - y }),
      clay([stick([0.157, brow, 0], [face.eyes[0].x + 0.043, brow - 0.055, 0], 0.0075, 0.0095)], [[0.1, brow - 0.09, -0.03], [0.21, brow + 0.03, 0.03]], { cell: 0.004 }),
      ...[1, -1].map((z) => new THREE.TorusGeometry(0.0255, 0.0045, 8, 26, Math.PI * 1.25).rotateZ(Math.PI * 0.87).rotateY(Math.PI / 2 - 0.42 * z).translate(face.eyes[0].x + 0.023, brow - 0.027, (near + 0.001) * z)));
    add('head', 'gold',
      new THREE.TorusGeometry(1, 0.06, 8, 48).scale(0.121, 0.098, 0.12).rotateX(Math.PI / 2).translate(0.042, brow + 0.002, 0),
      new THREE.TorusGeometry(1, 0.06, 6, 30, Math.PI).scale(0.121, 0.129, 0.12).translate(0.042, brow + 0.012, 0));

    // ---- fur over the shoulders
    const pelt = clay([
      stick([-0.025, 0.505, -0.12], [-0.025, 0.505, 0.12], 0.068),
      ...[1, -1].flatMap((z) => [stick([-0.02, 0.5, 0.1 * z], [-0.01, 0.45, 0.2 * z], 0.068, 0.062), stick([0.03, 0.475, 0.1 * z], [0.095, 0.415, 0], 0.052, 0.042)]),
    ], [[-0.14, 0.33, -0.3], [0.17, 0.61, 0.3]], { cell: 0.013, blend: 0.04 });
    const fur = [], skin = pelt.attributes;
    for (let k = 0; k < 2200; k++) {
      const r = (s) => uneven(k * 29 + s) - 0.5, i = Math.floor(uneven(k * 3 + 2) * skin.position.count);
      const at = V().fromBufferAttribute(skin.position, i), out = V().fromBufferAttribute(skin.normal, i);
      if (at.y < 0.4 && at.x < 0.06 && Math.abs(at.z) < 0.15) continue;                                // hidden inside the body
      fur.push({ at: at.addScaledVector(out, -0.004), way: V(out.x + at.x * 3 + r(1) * 0.6, out.y * 0.45 - 0.35 + r(2) * 0.4, out.z + at.z * 3 + r(3) * 0.6), long: 0.052 + r(4) * 0.028, bend: V(0, -0.8, 0), thick: 0.0052, shade: 0.95 + r(5) * 1.1 });
    }
    add('spine', 'dark', pelt);
    add('spine', 'fur', hairs(fur));
    add('spine', 'gold', new THREE.TorusGeometry(0.021, 0.0055, 8, 22).rotateY(Math.PI / 2).translate(0.142, 0.415, 0.028)); // cloak pin

    // ---- belts, bracers and boots
    add('spine', 'strap', band('spine', 0.02, { out: 0.02, thick: 0.009, tall: 0.03 }));
    add('spine', 'gold', new THREE.TorusGeometry(0.029, 0.0075, 8, 22).rotateY(Math.PI / 2).translate(0.176, 0.02, 0));
    for (const s of ['F', 'B']) {
      add('arm' + s, 'gold', band('arm' + s, -0.165, { out: 0.003, thick: 0.0055, tall: 0.007 }), band('arm' + s, -0.18, { out: 0.003, thick: 0.0045 }));
      add('fore' + s, 'leather', band('fore' + s, -0.15, { out: 0.002, thick: 0.007, tall: 0.062 }));
      add('fore' + s, 'strap', ...[-0.105, -0.15, -0.195].map((y) => band('fore' + s, y, { like: -0.15, out: 0.007, thick: 0.004, tall: 0.007 })));
      add('foot' + s, 'leather', SHOE([], 1.12));
      add('shin' + s, 'strap', band('shin' + s, -0.24, { out: 0.013, thick: 0.004, tall: 0.007, tilt: 0.3 }), band('shin' + s, -0.29, { out: 0.013, thick: 0.004, tall: 0.007, tilt: -0.3 }), band('shin' + s, -0.34, { out: 0.013, thick: 0.004, tall: 0.007, tilt: 0.3 }));
      const boot = [];
      for (let k = 0; k < 330; k++) {
        const r = (q) => uneven(k * 37 + q) - 0.5, a = uneven(k) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a) ;
        boot.push({ at: V(-0.026 + x * 0.068, -0.145 + r(1) * 0.035, z * 0.062 + (s === 'F' ? 0.008 : -0.008)), way: V(x + r(2) * 0.4, -0.5 + r(3) * 0.8, z + r(4) * 0.4), long: 0.048 + r(5) * 0.02, bend: V(0, -1, 0), thick: 0.0036, shade: 0.95 + r(6) });
      }
      add('shin' + s, 'fur', hairs(boot));
    }
    // The axe hangs from the belt.
    const blade = new THREE.Shape([[-0.012, 0.03], [0.02, 0.028], [0.062, 0.06], [0.082, 0.03], [0.088, -0.02], [0.074, -0.075], [0.045, -0.035], [0.02, -0.012], [-0.012, -0.014]].map(([x, y]) => new THREE.Vector2(x, y)));
    const hang = (shape) => shape.rotateZ(-0.45).translate(0.075, 0.075, 0.222);
    add('weapon', 'strap', hang(new THREE.CylinderGeometry(0.0095, 0.0115, 0.5, 10).translate(0, -0.2, 0)));
    add('weapon', 'metal', hang(new THREE.ExtrudeGeometry(blade, { depth: 0.007, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }).translate(0, 0, -0.0035)));
  },

  cloths: [
    { // the short tunic
      joint: 'hips', columns: 33, rows: 7, stiff: 0.03,
      place: (c, r) => {
        const a = 0.12 + c * (Math.PI * 2 - 0.24), fold = 1 + r * 0.05 * Math.sin(c * Math.PI * 18);
        return [0.024 + Math.cos(a) * (0.14 + 0.09 * r) * fold, 0.05 - 0.33 * r, Math.sin(a) * (0.178 + 0.08 * r) * fold];
      },
      colour: (c, r) => (r > 0.8 ? 'gold' : 'wool'),
    },
    { // the cloak
      joint: 'spine', columns: 15, rows: 13, stiff: 0.01,
      place: (c, r) => [-0.115 - 0.12 * r - 0.03 * Math.sin(c * Math.PI) - 0.02 * r * Math.sin(c * Math.PI * 7), 0.47 - 0.88 * r, (c - 0.5) * (0.36 + 0.2 * r)],
      colour: (c, r) => (r > 0.9 ? 'gold' : 'wool'),
    },
  ],
};
