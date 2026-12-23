// Turns the free MakeHuman body (CC0, in assets/human) into the small body files the game uses.
// Run again after changing a recipe:  node tools/bake-human.mjs
// It shapes the person, closes his fists, and moves each body part onto our own skeleton, so every move still fits.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { RIG } from '../src/preview/standin.js';

const folder = new URL('../assets/human/', import.meta.url);
const read = (name) => readFileSync(new URL(name, folder), 'utf8');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// How much of each shape file to mix in.
const RECIPES = {
  king: { 'caucasian-male-young': 0.5, 'asian-male-young': 0.2, 'african-male-young': 0.3, 'universal-male-young-maxmuscle-averageweight': 0.62,
    'nose-hump-incr': 0.4, 'nose-point-down': 0.3, 'chin-prominent-incr': 0.3, 'head-oval': 0.4 },
  viking: { 'caucasian-male-young': 1, 'universal-male-young-maxmuscle-averageweight': 0.45, 'universal-male-young-maxmuscle-maxweight': 0.5,
    'head-square': 0.6, 'chin-width-incr': 0.6, 'nose-scale-horiz-incr': 0.5, 'eyebrows-trans-forward': 0.6, 'eyebrows-angle-down': 0.5, 'head-age-incr': 0.5 },
  samurai: { 'asian-male-young': 1, 'universal-male-young-maxmuscle-averageweight': 0.3, 'universal-male-young-averagemuscle-averageweight': 0.6,
    'head-oval': 0.5, 'chin-prominent-incr': 0.35, 'eyebrows-angle-down': 0.55, 'eyebrows-trans-forward': 0.25, 'head-age-incr': 0.25 },
  archer: { 'asian-male-young': 1, 'universal-male-young-maxmuscle-averageweight': 0.4, 'universal-male-young-averagemuscle-maxweight': 0.35,
    'head-square': 0.45, 'chin-width-incr': 0.4, 'nose-scale-horiz-incr': 0.35, 'nose-hump-incr': 0.25, 'head-age-incr': 0.65 },
  spartan: { 'caucasian-male-young': 1, 'universal-male-young-maxmuscle-averageweight': 0.85, 'universal-male-young-maxmuscle-maxweight': 0.15,
    'head-square': 0.3, 'chin-width-incr': 0.4, 'eyebrows-trans-forward': 0.7, 'eyebrows-angle-down': 0.7, 'head-age-incr': 0.7 },
  jaguar: { 'asian-male-young': 0.6, 'caucasian-male-young': 0.25, 'african-male-young': 0.15, 'universal-male-young-maxmuscle-averageweight': 0.7, 'universal-male-young-maxmuscle-maxweight': 0.2,
    'nose-hump-incr': 0.6, 'nose-scale-horiz-incr': 0.4, 'nose-point-down': 0.3, 'chin-width-incr': 0.3, 'eyebrows-angle-down': 0.6 },
  mirror: { 'asian-female-young': 1, 'universal-female-young-maxmuscle-averageweight': 0.4, 'universal-female-young-averagemuscle-averageweight': 0.6,
    'head-oval': 0.45, 'eyebrows-angle-down': 0.25 },
};

// ---- the original files
const base = [], groups = {};
let group = '';
for (const line of read('base.obj').split('\n')) {
  if (line.startsWith('v ')) base.push(line.split(' ').slice(1, 4).map(Number));
  else if (line.startsWith('g ')) group = line.slice(2).trim();
  else if (line.startsWith('f ') && !group.startsWith('joint')) (groups[group] ??= []).push(line.trim().split(' ').slice(1).map((t) => parseInt(t, 10) - 1));
}
const skeleton = JSON.parse(read('default.mhskel'));
const boneWeights = JSON.parse(read('default_weights.mhw')).weights;

// Which of our joints each MakeHuman bone belongs to. Its left (.L) is our back side.
function owner(bone) {
  const s = bone.endsWith('.R') ? 'F' : 'B', name = bone.replace(/\.[LR]$/, '');
  if (/^(root|pelvis)/.test(name)) return [['hips', 1]];
  if (name === 'spine05') return [['hips', 0.5], ['spine', 0.5]];
  if (/^(spine|breast|clavicle)/.test(name)) return [['spine', 1]];
  if (name === 'shoulder01') return [['spine', 0.6], ['arm' + s, 0.4]];
  if (/^upperarm/.test(name)) return [['arm' + s, 1]];
  if (/^(lowerarm|wrist|metacarpal|finger)/.test(name)) return [['fore' + s, 1]];
  if (/^upperleg/.test(name)) return [['thigh' + s, 1]];
  if (/^lowerleg/.test(name)) return [['shin' + s, 1]];
  if (/^(foot|toe)/.test(name)) return [['foot' + s, 1]];
  if (name === 'neck01') return [['spine', 0.55], ['head', 0.45]];
  return [['head', 1]];
}

function bake(name, recipe) {
  const p = base.map(([x, y, z]) => V(z, y, -x)); // turn to our directions: x forward, z towards the camera
  for (const [file, amount] of Object.entries(recipe)) {
    if (!existsSync(new URL(`${file}.target`, folder))) { console.log(`  ${name}: no file ${file}`); continue; }
    for (const line of read(`${file}.target`).split('\n')) {
      if (!line || line[0] === '#') continue;
      const [i, x, y, z] = line.trim().split(/\s+/).map(Number);
      p[i].x += z * amount; p[i].y += y * amount; p[i].z -= x * amount;
    }
  }
  const joint = (key) => skeleton.joints[key].reduce((sum, i) => sum.add(p[i]), V()).divideScalar(skeleton.joints[key].length);
  const head = (bone) => joint(skeleton.bones[bone].head), tail = (bone) => joint(skeleton.bones[bone].tail);

  // ---- close the fists: turn each finger bone, and everything after it, around the knuckle line
  for (const side of ['L', 'R']) {
    const wrist = head(`wrist.${side}`);
    const index = head(`finger2-1.${side}`), little = head(`finger5-1.${side}`), across = little.clone().sub(index).normalize();
    const along = index.clone().add(little).multiplyScalar(0.5).sub(wrist).normalize();
    let palm = across.clone().cross(along).normalize();
    if (palm.dot(tail(`finger3-3.${side}`).sub(head(`finger3-1.${side}`)).normalize().sub(along)) < 0) palm.negate(); // relaxed fingers already bend towards the palm
    const curl = along.clone().cross(palm).normalize();
    for (let finger = 1; finger <= 5; finger++) {
      const bones = [1, 2, 3].map((n) => `finger${finger}-${n}.${side}`);
      const places = bones.map(head);
      const ends = [places[1], places[2], tail(bones[2])];
      // The thumb folds over the fingers instead of into the palm: the way each of its bones points (forward, across, palm).
      const THUMB = [[0.62, -0.3, 0.72], [0.8, 0.3, 0.52], [0.42, 0.9, 0.08]];
      const turns = [64, 98, 62];
      const moved = new Map();
      const matrix = new THREE.Matrix4();
      const joined = places[0].clone(); // where the thumb has got to
      bones.forEach((bone, n) => {
        const at = places[n], away = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z);
        if (finger === 1) {
          const [f, c, d] = THUMB[n], old = ends[n].clone().sub(at), long = old.length();
          const way = along.clone().multiplyScalar(f).addScaledVector(across, c).addScaledVector(palm, d).normalize();
          matrix.compose(joined, new THREE.Quaternion().setFromUnitVectors(old.normalize(), way), V(1, 1, 1)).multiply(away);
          joined.addScaledVector(way, long);
        } else matrix.multiply(new THREE.Matrix4().makeTranslation(at).multiply(new THREE.Matrix4().makeRotationAxis(curl, THREE.MathUtils.degToRad(turns[n]))).multiply(away));
        for (const [i, w] of boneWeights[bone] ?? []) {
          if (!moved.has(i)) moved.set(i, { sum: V(), w: 0 });
          const m = moved.get(i); m.sum.addScaledVector(p[i].clone().applyMatrix4(matrix), w); m.w += w;
        }
      });
      for (const [i, { sum, w }] of moved) p[i].multiplyScalar(Math.max(1 - w, 0)).add(sum.multiplyScalar(w > 1 ? 1 / w : 1));
    }
  }

  // ---- our skeleton, posed like the MakeHuman body, and how to move each part onto it
  const hip = head('upperleg01.L').add(head('upperleg01.R')).multiplyScalar(0.5);
  const legs = head('upperleg01.L').distanceTo(head('lowerleg01.L')) + head('lowerleg01.L').distanceTo(head('foot.L'));
  const scale = 0.87 / legs;
  const frame = (down, forward) => { // a joint hangs along its -y, and bends around its z
    const y = down.clone().negate().normalize(), z = forward.clone().cross(y).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  };
  const turn = { hips: new THREE.Quaternion(), spine: new THREE.Quaternion(), head: new THREE.Quaternion() };
  const from = { hips: hip, spine: hip.clone().add(V(0, 0.05 / scale)), head: head('neck01') };
  // Sit the chest and head straight above the shoulders of our skeleton.
  from.spine.x = from.head.x = (head('upperarm01.L').x + head('upperarm01.R').x) / 2;
  const stretch = { hips: 1, spine: 0.56 / ((from.head.y - from.spine.y) * scale), head: 1 };
  for (const s of ['F', 'B']) {
    const S = s === 'F' ? 'R' : 'L';
    const [shoulder, elbow, wrist, thigh, knee, ankle] = ['upperarm01', 'lowerarm01', 'wrist', 'upperleg01', 'lowerleg01', 'foot'].map((b) => head(`${b}.${S}`));
    const upper = elbow.clone().sub(shoulder), fore = wrist.clone().sub(elbow), high = knee.clone().sub(thigh), low = ankle.clone().sub(knee);
    turn['arm' + s] = frame(upper, fore); turn['fore' + s] = frame(fore, upper.clone().negate());
    turn['thigh' + s] = frame(high, V(1)); turn['shin' + s] = frame(low, V(1)); turn['foot' + s] = new THREE.Quaternion();
    Object.assign(from, { ['arm' + s]: shoulder, ['fore' + s]: elbow, ['thigh' + s]: thigh, ['shin' + s]: knee, ['foot' + s]: ankle });
    stretch['arm' + s] = 0.29 / (upper.length() * scale); stretch['fore' + s] = 0.228 / (fore.length() * scale);
    stretch['thigh' + s] = 0.44 / (high.length() * scale); stretch['shin' + s] = 0.43 / (low.length() * scale); stretch['foot' + s] = 1;
  }
  const to = {}, move = {};
  for (const j of RIG.JOINTS) {
    const parent = RIG.PARENT[j];
    to[j] = parent ? V(...RIG.OFFSET[j]).applyQuaternion(turn[parent]).add(to[parent]) : V();
    const place = (at, sizes) => new THREE.Matrix4().compose(at, turn[j], sizes);
    move[j] = place(to[j], V(scale, scale * stretch[j], scale)).multiply(place(from[j], V(1, 1, 1)).invert());
  }

  const pull = base.map(() => ({}));
  for (const [bone, list] of Object.entries(boneWeights)) for (const [j, share] of owner(bone)) for (const [i, w] of list) pull[i][j] = (pull[i][j] ?? 0) + w * share;
  const placed = p.map((at, i) => {
    const sum = V(); let total = 0;
    for (const j in pull[i]) { sum.addScaledVector(at.clone().applyMatrix4(move[j]), pull[i][j]); total += pull[i][j]; }
    return total ? sum.divideScalar(total) : at;
  });

  // ---- write only the parts the game needs, as small whole numbers
  const parts = { body: groups.body, suit: groups['helper-tights'], lashes: ['l', 'r'].flatMap((e) => [1, 2].flatMap((n) => groups[`helper-${e}-eyelashes-${n}`])) };
  const used = new Map(), point = [], bones = [], weights = [], out = {};
  for (const [part, faces] of Object.entries(parts)) out[part] = faces.flatMap((face) => {
    const [a, b, c, d] = face.map((i) => {
      if (!used.has(i)) {
        used.set(i, used.size);
        point.push(...placed[i].toArray().map((v) => Math.round(v * 20000)));
        const strongest = Object.entries(pull[i]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = strongest.reduce((t, [, w]) => t + w, 0);
        for (let k = 0; k < 4; k++) { bones.push(strongest[k] ? RIG.JOINTS.indexOf(strongest[k][0]) : 0); weights.push(strongest[k] ? Math.round((strongest[k][1] / sum) * 255) : 0); }
      }
      return used.get(i);
    });
    return d === undefined || d === c ? [a, b, c] : [a, b, c, a, c, d];
  });
  const eyes = ['r', 'l'].map((e) => { // F side first
    const box = new THREE.Box3().setFromPoints([...new Set(groups[`helper-${e}-eye`].flat())].map((i) => placed[i]));
    return { at: box.getCenter(V()).toArray(), size: box.getSize(V()).y / 2 };
  });
  const mouth = ['oris05', 'oris01'].map((b) => tail(b).applyMatrix4(move.head).toArray());
  const pack = (array) => Buffer.from(array.buffer).toString('base64');
  const data = {
    turns: Object.fromEntries(Object.entries(turn).map(([j, q]) => [j, q.toArray().map((v) => +v.toFixed(5))])), eyes, mouth,
    point: pack(new Int16Array(point)), bones: pack(new Uint8Array(bones)), weights: pack(new Uint8Array(weights)),
    ...Object.fromEntries(Object.entries(out).map(([part, index]) => [part, pack(new Uint16Array(index))])),
  };
  const file = new URL(`../src/characters/${name}-body.js`, import.meta.url);
  writeFileSync(file, `// Made by tools/bake-human.mjs from the free MakeHuman body (CC0). Do not edit by hand.\nexport default ${JSON.stringify(data)};\n`);
  const tall = new THREE.Box3().setFromPoints(placed.slice(0, 13380));
  console.log(name, used.size, 'points', Math.round(readFileSync(file).length / 1024), 'KB', 'low', tall.min.y.toFixed(3), 'top', tall.max.y.toFixed(3), 'wide', tall.max.z.toFixed(2), 'scale', scale.toFixed(4), 'stretch', JSON.stringify(Object.fromEntries(['spine', 'armF', 'foreF', 'thighF', 'shinF'].map((j) => [j, +stretch[j].toFixed(2)]))));
  console.log('  shoulder', from.armF.clone().sub(hip).multiplyScalar(scale).toArray().map((v) => v.toFixed(3)).join(), 'eyes', JSON.stringify(eyes), 'mouth', JSON.stringify(mouth));
}
for (const [name, recipe] of Object.entries(RECIPES)) bake(name, recipe);
