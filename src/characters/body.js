// Builds a dressed fighter on the skeleton from standin.js. The body is a real human shape (see tools/bake-human.mjs).
// Every fighter has the same skeleton, so every punch and kick fits everyone.
// A look (king.js, viking.js, samurai.js and the others) decides the man, the clothes, the hair and the colours.
import { createWeapon } from './weapons.js';
import * as THREE from 'three';
import { clay, egg, stick } from './sculpt.js';
import { createCloth } from './cloth.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function unpack(text, Kind) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Kind(bytes.buffer);
}

// Looks random, but is the same every time.
export const uneven = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
export const soft = (from, to, v) => THREE.MathUtils.smoothstep(v, from, to);

export const SHOE = (extra = [], wide = 1) => clay([
  stick([0, 0.09, 0], [0, -0.01, 0], 0.046 * wide, 0.047 * wide),
  egg([-0.034, -0.035, 0], [0.044, 0.042, 0.04 * wide]),
  stick([0, -0.02, 0], [0.11, -0.044, 0], 0.044 * wide, 0.034 * wide),
  egg([0.142, -0.043, 0.004], [0.056, 0.03, 0.046 * wide]),
  ...extra,
], [[-0.1, -0.08, -0.08], [0.28, 0.16, 0.08]], { cell: 0.011, blend: 0.025, cut: (x, y) => -0.064 - y });

// For bare feet: a flat sole and four straps.
export const SANDAL = {
  sole() {
    const sole = new THREE.Shape(); sole.moveTo(-0.082, 0); sole.bezierCurveTo(-0.085, 0.05, -0.02, 0.05, 0.05, 0.052); sole.bezierCurveTo(0.13, 0.066, 0.215, 0.054, 0.215, 0.004); sole.bezierCurveTo(0.215, -0.05, 0.13, -0.06, 0.05, -0.05); sole.bezierCurveTo(-0.02, -0.048, -0.085, -0.05, -0.082, 0);
    return new THREE.ExtrudeGeometry(sole, { depth: 0.01, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, -0.063, 0);
  },
  straps: () => [
    ...[[0.03, 0.048, 0.052], [0.075, 0.05, 0.036], [0.125, 0.052, 0.022]].map(([x, half, tall]) => new THREE.TorusGeometry(1, 0.1, 6, 20, Math.PI).scale(half, tall + 0.03, 0.055).rotateY(Math.PI / 2).translate(x, -0.056, 0)),
    new THREE.TorusGeometry(0.05, 0.005, 6, 24).rotateX(Math.PI / 2 - 0.2).translate(-0.008, 0.03, 0),
  ],
};

// A flat strip of cloth or leather that follows the chest. points: [height, sideways, forward (only where it leaves the chest)].
export function ribbon(chest, points, wide, out) {
  const line = new THREE.CatmullRomCurve3(points.map(([y, z, ahead]) => V(ahead ?? chest(y, z) + out, y, z))), N = 26, position = [], index = [];
  for (let i = 0; i <= N; i++) {
    const at = line.getPoint(i / N), way = line.getTangent(i / N), front = V(0.9, 0.25, Math.sign(at.z) * Math.min(Math.abs(at.z) * 7, 0.8)).normalize(), across = way.clone().cross(front).normalize();
    for (const [a, b] of [[-1, -0.2], [-0.8, 1], [0.8, 1], [1, -0.2]]) position.push(...at.clone().addScaledVector(across, a * wide).addScaledVector(front, b * 0.005).toArray());
    if (i) for (let k = 0; k < 3; k++) { const m = (i - 1) * 4 + k, n = i * 4 + k; index.push(m, n, n + 1, m, n + 1, m + 1, m, n + 1, n, m, m + 1, n + 1); }
  }
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setIndex(index);
  const single = shape.toNonIndexed();
  single.computeVertexNormals();
  return single;
}

// Many thin hairs. roots: [{ at, way, long, thick, bend, shade }], all measured from one joint. bend is how the tip is pulled.
export function hairs(roots) {
  const position = [], normal = [], index = [], shade = [], side = V(), other = V(), spot = V(), way = V();
  const RINGS = 3; // more = smoother bends, but slower
  roots.forEach(({ at, way: first, long, thick = 0.0016, bend = V(0, -0.5, 0), shade: tone = 1 }) => {
    way.copy(first).normalize(); spot.copy(at);
    side.set(0, 0, 1).cross(way); if (side.lengthSq() < 0.01) side.set(1, 0, 0).cross(way);
    side.normalize(); other.crossVectors(way, side);
    const start = position.length / 3;
    for (let r = 0; r < RINGS; r++) {
      const wide = thick * (1 - (r / (RINGS - 1)) ** 2 * 0.92);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2, out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        position.push(spot.x + out.x * wide, spot.y + out.y * wide, spot.z + out.z * wide);
        normal.push(out.x, out.y, out.z); shade.push(tone * (0.75 + 0.35 * (r / (RINGS - 1))));
      }
      way.addScaledVector(bend, 1 / RINGS).normalize();
      spot.addScaledVector(way, long / (RINGS - 1));
    }
    for (let r = 1; r < RINGS; r++) for (let k = 0; k < 3; k++) {
      const a = start + (r - 1) * 3 + k, b = start + (r - 1) * 3 + ((k + 1) % 3);
      index.push(a, b, b + 3, a, b + 3, a + 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
  geometry.setIndex(index);
  return geometry;
}

function eyeball(at, size, iris) {
  const ball = new THREE.SphereGeometry(size, 28, 20).rotateZ(-Math.PI / 2); // the pole looks forward
  const tint = [], place = ball.attributes.position, colour = new THREE.Color();
  for (let i = 0; i < place.count; i++) {
    const off = Math.hypot(place.getY(i), place.getZ(i)) / size, front = place.getX(i) > 0;
    colour.set(front && off < 0.2 ? 0x050406 : front && off < 0.46 ? iris : 0xc9beb4);
    tint.push(...colour.toArray());
  }
  ball.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  return ball.translate(...at);
}

export function dressFighter(root, joints, look, material) {
  const names = Object.keys(joints), numberOf = Object.fromEntries(names.map((name, i) => [name, i]));
  const { man } = look;
  const point = Float32Array.from(unpack(man.point, Int16Array), (v) => v / 20000);
  const bones = unpack(man.bones, Uint8Array), weights = unpack(man.weights, Uint8Array);
  const count = point.length / 3;

  // Stand the skeleton in the pose the body was made in.
  const turn = Object.fromEntries(names.map((name) => [name, new THREE.Quaternion(...man.turns[name])]));
  for (const name of names) {
    const parent = turn[joints[name].parent?.name];
    joints[name].quaternion.copy(turn[name]);
    if (parent) joints[name].quaternion.premultiply(parent.clone().invert());
  }
  root.updateMatrixWorld(true);
  const back = names.map((name) => joints[name].matrixWorld.clone().invert());

  const spots = Array.from({ length: count }, (_, i) => V(point[i * 3], point[i * 3 + 1], point[i * 3 + 2]));
  const main = Array.from({ length: count }, (_, i) => names[bones[i * 4]]); // each point's strongest joint
  const local = spots.map((spot, i) => spot.clone().applyMatrix4(back[numberOf[main[i]]])); // measured from that joint

  // The direction the surface faces at every point, for a list of triangles.
  function normals(index, at) {
    const sum = Array.from({ length: count }, () => V()), a = V(), b = V();
    for (let i = 0; i < index.length; i += 3) {
      const [p, q, r] = [at[index[i]], at[index[i + 1]], at[index[i + 2]]];
      a.subVectors(q, p).cross(b.subVectors(r, p));
      for (let k = 0; k < 3; k++) sum[index[i + k]].add(a);
    }
    return sum.map((n) => n.normalize());
  }
  const all = { position: [], normal: [], color: [], skinIndex: [], skinWeight: [], index: [] };
  const tint = new THREE.Color();
  // Adds the triangles of a layer (skin or clothes) that keep() accepts. colour(i) -> THREE.Color.
  function addLayer(index, at, facing, keep, colour) {
    const place = new Map();
    for (let i = 0; i < index.length; i += 3) {
      const three = [index[i], index[i + 1], index[i + 2]];
      if (!three.every(keep)) continue;
      for (const v of three) {
        if (!place.has(v)) {
          place.set(v, all.position.length / 3);
          all.position.push(at[v].x, at[v].y, at[v].z);
          all.normal.push(facing[v].x, facing[v].y, facing[v].z);
          all.color.push(...colour(v).toArray());
          let sum = 0;
          for (let k = 0; k < 4; k++) sum += weights[v * 4 + k];
          for (let k = 0; k < 4; k++) { all.skinIndex.push(bones[v * 4 + k]); all.skinWeight.push(weights[v * 4 + k] / sum); }
        }
        all.index.push(place.get(v));
      }
    }
  }

  const bodyIndex = unpack(man.body, Uint16Array), suitIndex = unpack(man.suit, Uint16Array);
  const bodyFacing = normals(bodyIndex, spots);
  const paint = (name) => new THREE.Color(look.colours[name]);

  // ---- skin: warmer on the cheeks, nose, ears and knuckles, darker where hair grows
  const neck = V().setFromMatrixPosition(joints.head.matrixWorld);
  const mouth = V(...man.mouth[0]).lerp(V(...man.mouth[1]), 0.5), eyes = man.eyes.map(({ at }) => V(...at));
  const eyeLine = eyes[0].y;
  const face = {
    mouth: mouth.clone().sub(neck), eyes: eyes.map((e) => e.clone().sub(neck)),
    points: spots.flatMap((spot, i) => (main[i] === 'head' ? [{ at: spot.clone().sub(neck), way: bodyFacing[i] }] : [])).filter((_, i) => i < 9000),
  };
  // The place on the front of the face at a height and a distance from the middle.
  const front = face.points.filter(({ at, way }) => way.x > 0.1 && at.x > 0.05);
  face.on = (y, z) => { const near = front.reduce((best, { at }) => { const d = (at.y - y) ** 2 + (at.z - z) ** 2; return d < best.d ? { d, x: at.x } : best; }, { d: 1, x: 0 }); return V(near.x, y, z); };
  const skinTone = paint('skin'), warm = paint('warm'), lips = paint('lips'), hair = paint('hair');
  const skinColour = (v) => {
    const spot = spots[v];
    tint.copy(skinTone).multiplyScalar(0.94 + 0.1 * uneven(v));
    if (main[v] === 'head') {
      const cheek = Math.exp(-((spot.y - (eyeLine - 0.035)) ** 2 + (Math.abs(spot.z) - 0.045) ** 2) / 0.0005) * soft(0.06, 0.1, spot.x - neck.x);
      const nose = Math.exp(-((spot.y - (eyeLine - 0.035)) ** 2 + spot.z ** 2) / 0.00022) * soft(0.1, 0.14, spot.x - neck.x);
      tint.lerp(warm, Math.min(cheek * 0.45 + nose * 0.4, 1));
      const lip = ((spot.y - mouth.y) / 0.0095) ** 2 + (spot.z / 0.026) ** 2;
      if (spot.x > mouth.x - 0.028) tint.lerp(lips, 0.75 * (1 - soft(0.7, 1.3, lip)));
      const socket = Math.min(...eyes.map((e) => ((spot.y - e.y) / 0.013) ** 2 + ((spot.z - e.z) / 0.024) ** 2));
      if (spot.x - neck.x > 0.07) tint.multiplyScalar(1 - 0.35 * (1 - soft(0.5, 1.8, socket)));
      tint.lerp(hair, look.hairiness(spot.clone().sub(neck), face));
    } else if (main[v].startsWith('fore') && local[v].y < -0.24) tint.lerp(warm, 0.25);
    return tint;
  };
  addLayer(bodyIndex, spots, bodyFacing, (v) => look.bare(main[v], local[v], spots[v]), skinColour);
  addLayer(unpack(man.lashes, Uint16Array), spots, bodyFacing, () => true, () => tint.set(0x0c0809));

  // ---- clothes: the body's own outline, smoothed so the muscles do not show through, and pushed outwards
  const beside = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < suitIndex.length; i += 3) for (let k = 0; k < 3; k++) { beside[suitIndex[i + k]].add(suitIndex[i + ((k + 1) % 3)]); beside[suitIndex[i + ((k + 1) % 3)]].add(suitIndex[i + k]); }
  const layers = [];
  for (const { covers, loose, smooth = 2, folds = 0, colour } of look.clothes) {
    let at = spots.map((spot) => spot.clone());
    for (let round = 0; round < smooth; round++) at = at.map((spot, i) => (beside[i].size ? [...beside[i]].reduce((sum, n) => sum.add(at[n]), V()).divideScalar(beside[i].size).lerp(spot, 0.45) : spot));
    const facing = normals(suitIndex, at);
    at.forEach((spot, i) => {
      if (!beside[i].size) return;
      const { x, y, z } = local[i];
      const wave = folds * (Math.sin(y * 95 + x * 40 + z * 25) + 0.6 * Math.sin(y * 170 - z * 70)); // creases
      spot.addScaledVector(facing[i], (typeof loose === 'function' ? loose(main[i], local[i]) : loose) + wave);
    });
    const outside = normals(suitIndex, at);
    layers.push({ covers, at, outside });
    addLayer(suitIndex, at, outside, (v) => covers(main[v], local[v]), (v) => tint.copy(paint(colour(main[v], local[v]))).multiplyScalar(0.92 + 0.12 * uneven(v)));
  }

  // ---- hard pieces that follow one joint: turban, helmet, belts, hair
  // Measures the body so a belt or band always fits: how far it reaches in each direction at one height.
  function reach(joint, y, tilt = 0) {
    const near = joint === 'spine' && y > 0.5 ? ['spine', 'head'] : joint === 'spine' || joint === 'hips' ? ['spine', 'hips'] : [joint];
    const inside = joints[joint].matrixWorld.clone().invert(), found = [], p = V();
    for (let i = 0; i < 13380; i++) {
      if (!near.includes(main[i])) continue;
      p.copy(spots[i]).applyMatrix4(inside);
      if (Math.abs(p.y - y - p.x * Math.tan(tilt)) < 0.014) found.push([p.x, p.z]);
    }
    const x = (Math.min(...found.map((f) => f[0])) + Math.max(...found.map((f) => f[0]))) / 2, z = (Math.min(...found.map((f) => f[1])) + Math.max(...found.map((f) => f[1]))) / 2;
    return { x, z, far: (a) => found.reduce((most, [px, pz]) => Math.max(most, (px - x) * Math.cos(a) + (pz - z) * Math.sin(a)), 0) };
  }
  // A band that follows the body. y: height; like: measure the body at this height instead; out: gap to the skin;
  // thick, tall: size of the band; tilt: slope to the front; folds: how many twists of cloth show.
  function band(joint, y, { like = y, out = 0, thick = 0.006, tall = thick, tilt = 0, folds = 0, size = 1 } = {}) {
    const { x, z, far } = reach(joint, like, 0), AROUND = 56, ACROSS = folds ? 14 : 8;
    const position = [], index = [];
    for (let i = 0; i < AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2, r = far(a) * size + out;
      for (let k = 0; k < ACROSS; k++) {
        const b = (k / ACROSS) * Math.PI * 2, ridge = folds ? 1 + 0.16 * Math.sin(b * 3 + a * folds) : 1;
        const wide = r + Math.cos(b) * thick * ridge, px = x + Math.cos(a) * wide;
        position.push(px, y + Math.sin(b) * tall * ridge + (px - x) * Math.tan(tilt), z + Math.sin(a) * wide);
        const n = ((i + 1) % AROUND) * ACROSS, m = i * ACROSS, l = (k + 1) % ACROSS;
        index.push(m + k, m + l, n + l, m + k, n + l, n + k);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  }

  // How far the chest reaches forward at a height y and a distance z from the middle.
  function chest(y, z) {
    const inside = joints.spine.matrixWorld.clone().invert(), p = V();
    let most = -1;
    for (let i = 0; i < 13380; i++) {
      if (!/spine|head/.test(main[i])) continue;
      p.copy(spots[i]).applyMatrix4(inside);
      if (Math.abs(p.y - y) < 0.016 && Math.abs(p.z - z) < 0.016 && p.x > most) most = p.x;
    }
    return most;
  }

  // The points of one layer of clothes, to put spots or fur on: joint, at and way are measured from that joint; spot is the place in the whole body.
  // A shape with userData.id = id bends together with the clothes there.
  const layer = (n) => layers[n].at.flatMap((spot, i) => {
    if (!beside[i].size || !layers[n].covers(main[i], local[i])) return [];
    const inside = back[numberOf[main[i]]];
    return [{ id: i, joint: main[i], spot, at: spot.clone().applyMatrix4(inside), way: layers[n].outside[i].clone().transformDirection(inside) }];
  });

  const pieces = [];
  const add = (joint, colour, ...shapes) => shapes.forEach((shape) => pieces.push({ joint, colour, shape }));
  man.eyes.forEach(({ at, size }) => add('head', 'skin', eyeball(V(...at).sub(neck).toArray(), size, look.colours.iris)));
  look.parts({ add, band, chest, face, layer });
  const waiting = pieces.filter(({ joint }) => joint === 'weapon'); // the weapon at his belt can be taken out, so it is a shape of its own
  for (const { joint, colour, shape } of pieces) {
    if (joint === 'weapon') continue;
    const geometry = shape.clone().applyMatrix4(joints[joint].matrixWorld);
    const start = all.position.length / 3, { position, normal, shade, tint: own } = geometry.attributes, base = paint(colour), { id } = shape.userData;
    const pull = id === undefined ? [[numberOf[joint], 0, 0, 0], [1, 0, 0, 0]] : [bones, weights].map((list) => Array.from(list.subarray(id * 4, id * 4 + 4)));
    const sum = pull[1].reduce((a, b) => a + b);
    for (const value of position.array) all.position.push(value);
    for (const value of normal.array) all.normal.push(value);
    for (let i = 0; i < position.count; i++) {
      if (own) tint.fromBufferAttribute(own, i); else tint.copy(base).multiplyScalar(shade ? shade.getX(i) : 1);
      all.color.push(tint.r, tint.g, tint.b); all.skinIndex.push(...pull[0]); all.skinWeight.push(...pull[1].map((w) => w / sum));
    }
    for (const i of geometry.index?.array ?? Array.from({ length: position.count }, (_, n) => n)) all.index.push(start + i);
  }

  // Everything is one mesh, so a whole fighter is drawn in one go.
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) geometry.setAttribute(name, new THREE.Float32BufferAttribute(all[name], 3));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(all.skinWeight, 4));
  geometry.setIndex(all.index);
  const mesh = new THREE.SkinnedMesh(geometry, material.skin);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(Object.values(joints), back));
  for (const name of names) joints[name].quaternion.identity();
  root.scale.setScalar(look.size);
  root.updateMatrixWorld(true);

  const cloths = look.cloths.map((plan) => createCloth(root, joints, plan, look.colours, material));
  return { weapon: createWeapon(root, joints, look, material, waiting), update: (delta) => { root.updateMatrixWorld(true); for (const cloth of cloths) cloth.update(delta); } };
}
