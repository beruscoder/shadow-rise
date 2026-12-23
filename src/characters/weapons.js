// The weapons in the fighters' hands: their shapes, the burning trail behind them, the bow string and the arrows.
// They only show during an energy move. The rest of the time the weapon waits at the belt.
// In every shape the hand holds it at the middle (0, 0, 0), it points up (y), and its edge or front faces x.
import * as THREE from 'three';
import { tuning } from '../rules/tuning.js';
import { clay, stick } from './sculpt.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rod = (from, to, low, high = low, sides = 10) => new THREE.CylinderGeometry(high, low, to - from, sides).translate(0, (from + to) / 2, 0);
const ball = (y, size, flat = 1) => new THREE.SphereGeometry(size, 14, 9).scale(1, flat, 1).translate(0, y, 0);
const rings = (from, to, count, size, thick = 0.003) => Array.from({ length: count }, (_, i) => new THREE.TorusGeometry(size, thick, 5, 14).rotateX(Math.PI / 2 + 0.25).translate(0, from + ((to - from) * i) / (count - 1), 0));
// A flat shape from a list of [x, y] corners, sharpened along its rim.
const plate = (corners, thick, sharp = 0.004) => new THREE.ExtrudeGeometry(new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick, bevelSize: sharp, bevelThickness: sharp, bevelSegments: 1 }).translate(0, 0, -thick / 2);
// A blade: long, wide, bend = how far the point curves back, tip = where it begins to get narrow, belly = how much wider it is in the middle.
function blade({ from = 0.075, long, wide, bend = 0, tip = 0.85, belly = 0, both = false }) {
  const edge = [], spine = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, y = from + t * long, back = -bend * t * t, thin = t > tip ? Math.sqrt(Math.max(1 - ((t - tip) / (1 - tip)) ** 2, 0)) : 1, w = wide * (1 + belly * Math.sin(Math.PI * t)) * thin;
    edge.push([back + w / 2 - (both ? 0 : (wide - w) * 0.35), y]); spine.unshift([back - w / 2 - (both ? 0 : (wide - w) * 0.35), y]);
  }
  return plate([...edge, ...spine.slice(1)], 0.002, 0.0035);
}

const BOW = [[-0.02, 0.0], [0.015, 0.12], [0.012, 0.24], [-0.03, 0.36], [-0.09, 0.45], [-0.12, 0.5], [-0.105, 0.56], [-0.065, 0.6]]; // the upper half of the bow
const NOCK = V(-0.107, 0.555);
// colour names are those of the character that uses it. reach: from the hand to the point.
const SHAPES = {
  sabre: () => ({ reach: 0.86, parts: [
    ['steel', blade({ long: 0.78, wide: 0.036, bend: 0.17, belly: 0.25, tip: 0.8 })],
    ['metal', rod(-0.06, 0.06, 0.012, 0.0135), ball(-0.07, 0.036, 0.22), ball(-0.085, 0.012), clay([stick([-0.06, 0.066, 0], [0.06, 0.066, 0], 0.009, 0.009), stick([0, 0.05, 0], [0, 0.1, 0], 0.013, 0.007)], [[-0.09, 0.03, -0.03], [0.09, 0.13, 0.03]], { cell: 0.007, blend: 0.01 })],
  ] }),
  axe: () => ({ reach: 0.56, parts: [
    ['handle', rod(-0.36, 0.52, 0.0145, 0.0125)],
    ['steel', plate([[-0.02, 0.475], [0.03, 0.47], [0.1, 0.545], [0.15, 0.56], [0.178, 0.46], [0.165, 0.33], [0.14, 0.27], [0.075, 0.365], [0.03, 0.39], [-0.02, 0.385]], 0.009, 0.005)],
    ['gold', ...rings(-0.1, 0.06, 7, 0.0155), rod(0.37, 0.385, 0.018), rod(0.478, 0.493, 0.018), ball(-0.365, 0.02, 0.8)],
  ] }),
  long: () => ({ reach: 0.8, parts: [
    ['steel', blade({ long: 0.72, wide: 0.029, bend: 0.075, tip: 0.93 })],
    ['metal', new THREE.CylinderGeometry(0.04, 0.04, 0.007, 22).translate(0, 0.066, 0), ball(-0.165, 0.0145)],
    ['pale', rod(-0.16, 0.062, 0.0125)], ['wrap', ...rings(-0.15, 0.05, 11, 0.0135)],
  ] }),
  side: () => ({ reach: 0.58, parts: [
    ['steel', blade({ long: 0.5, wide: 0.027, bend: 0.045, tip: 0.92 })],
    ['metal', new THREE.CylinderGeometry(0.035, 0.035, 0.007, 22).translate(0, 0.066, 0), ball(-0.09, 0.0135)],
    ['pale', rod(-0.085, 0.062, 0.012)], ['wrap', ...rings(-0.075, 0.05, 7, 0.013)],
  ] }),
  straight: () => ({ reach: 0.84, parts: [
    ['steel', blade({ long: 0.76, wide: 0.034, tip: 0.86, both: true })],
    ['silver', clay([stick([-0.052, 0.082, 0], [0, 0.064, 0], 0.008, 0.013), stick([0.052, 0.082, 0], [0, 0.064, 0], 0.008, 0.013)], [[-0.075, 0.035, -0.03], [0.075, 0.105, 0.03]], { cell: 0.0065 }), ball(-0.085, 0.017)],
    ['jade', rod(-0.075, 0.06, 0.0115)],
  ] }),
  leaf: () => ({ reach: 0.6, parts: [
    ['steel', blade({ long: 0.52, wide: 0.044, belly: 0.4, tip: 0.6, both: true })],
    ['gold', plate([[-0.045, 0.058], [0.045, 0.058], [0.035, 0.082], [-0.035, 0.082]], 0.018, 0.004), ball(-0.07, 0.02, 0.8)],
    ['black', rod(-0.06, 0.056, 0.0135, 0.012)],
  ] }),
  club: () => ({ reach: 0.68, parts: [
    ['wood', rod(-0.2, 0.09, 0.0165, 0.0145), plate([[-0.016, 0.07], [0.016, 0.07], [0.04, 0.2], [0.05, 0.62], [0.03, 0.66], [-0.03, 0.66], [-0.05, 0.62], [-0.04, 0.2]], 0.014, 0.004)],
    ['red', ...rings(-0.14, 0.06, 8, 0.0165, 0.004), ball(-0.205, 0.022)],
    ['stone', ...[0, 1, 2, 3, 4, 5].flatMap((k) => [1, -1].map((s) => new THREE.ConeGeometry(0.034, 0.046, 4).scale(1.1, 1, 0.22).rotateZ(-s * Math.PI / 2).translate(s * (0.062 + k * 0.0018), 0.235 + k * 0.073, 0)))],
  ] }),
  bow: () => {
    const half = (up) => { const line = new THREE.CatmullRomCurve3(BOW.map(([x, y]) => V(x, y * up))); return (from, to, thick) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 10 }, (_, i) => line.getPoint(from + ((to - from) * i) / 9))), 18, thick, 8).scale(1, 1, 1.6); };
    return { reach: 0.6, parts: [1, -1].flatMap((up) => [['wood', half(up)(0, 0.8, 0.0125)], ['horn', half(up)(0.78, 1, 0.0095), half(up)(0.36, 0.42, 0.0145)]]).concat([['felt', rod(-0.06, 0.06, 0.018)]]) };
  },
};
const ARROW = () => [['wood', rod(-0.62, 0.02, 0.0045)], ['steel', new THREE.ConeGeometry(0.012, 0.05, 4).scale(1, 1, 0.5).translate(0, 0.045, 0)], ['feather', ...[0, 1, 2].map((k) => plate([[0.003, -0.6], [0.022, -0.585], [0.022, -0.51], [0.003, -0.48]], 0.001, 0.0005).rotateY((k / 3) * Math.PI * 2))]];

// Joins shapes into one, each painted in its colour: parts = [colour name, ...shapes].
function join(parts, colours) {
  const all = { position: [], normal: [], color: [] }, tint = new THREE.Color();
  for (const [name, ...shapes] of parts) for (const shape of shapes) {
    const flat = shape.index ? shape.toNonIndexed() : shape, { position, normal } = flat.attributes;
    tint.set(colours[name] ?? { steel: 0xc9d2de, handle: 0x4a2f1c }[name]);
    for (const value of position.array) all.position.push(value);
    for (const value of normal.array) all.normal.push(value);
    for (let i = 0; i < position.count; i++) all.color.push(tint.r, tint.g, tint.b);
  }
  const geometry = new THREE.BufferGeometry();
  for (const name in all) geometry.setAttribute(name, new THREE.Float32BufferAttribute(all[name], 3));
  return geometry;
}

// The burning trail: a strip between two lines that the weapon has just passed.
const TRAIL = { long: 0.17, steps: 36, inner: 0.3 }; // seconds it lasts; how many pieces; where on the weapon it begins (0 = the hand)
function createTrail(root, colour) {
  const count = TRAIL.steps + 1, geometry = new THREE.BufferGeometry(), index = [];
  const position = new THREE.BufferAttribute(new Float32Array(count * 6), 3), tint = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  geometry.setAttribute('position', position); geometry.setAttribute('color', tint);
  for (let i = 0; i < TRAIL.steps; i++) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4;
  root.add(mesh);
  const hot = new THREE.Color(colour), tip = V(), before = V(), hand = V();
  return (now, side, time, reach) => { // draws the trail for this moment of the move
    mesh.visible = false;
    if (!now) return;
    for (let i = 0; i <= TRAIL.steps; i++) {
      const age = i / TRAIL.steps, at = time - age * TRAIL.long;
      const place = (when, out) => {
        let list = now;
        if (when < 0 && list.prior) { when += list.priorTime; list = list.prior; } // a scene goes on from the opening strike
        when = Math.max(when, list.out); // no trail before the weapon is out
        const n = Math.min(when * list.rate, list[side].grip.length - 1), a = Math.floor(n), b = Math.min(a + 1, list[side].grip.length - 1); hand.lerpVectors(list[side].grip[a], list[side].grip[b], n - a); SPIN.slerpQuaternions(list[side].spin[a], list[side].spin[b], n - a);
        return out.set(0, reach, 0).applyQuaternion(SPIN).add(hand);
      };
      place(at - 0.01, before); place(at, tip);
      const fast = at > now.calm ? 0 : THREE.MathUtils.smoothstep(tip.distanceTo(before) / 0.01, 5, 13), light = fast * (1 - age) ** 1.5; // only a fast swing leaves a trail, and putting the weapon away does not
      if (light > 0.02) mesh.visible = true;
      position.setXYZ(i * 2, ...hand.clone().lerp(tip, TRAIL.inner).toArray()); position.setXYZ(i * 2 + 1, tip.x, tip.y, tip.z);
      tint.setXYZ(i * 2, hot.r * light * 0.15, hot.g * light * 0.15, hot.b * light * 0.15);
      tint.setXYZ(i * 2 + 1, hot.r * light * 1.5 + light * 0.35, hot.g * light * 1.5 + light * 0.3, hot.b * light * 1.5 + light * 0.2);
    }
    position.needsUpdate = tint.needsUpdate = true;
  };
}
const SPIN = new THREE.Quaternion(), UP = V(0, 1);

const FLIGHT = 0.06; // seconds an arrow needs to reach the enemy
// look.weapon: { style, right, left: names from SHAPES, home }. waiting: the pieces that hang at the belt while it is not used.
export function createWeapon(root, joints, look, material, waiting) {
  const colour = look.power.colour, steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35, emissive: colour, emissiveIntensity: 0 });
  const solid = (geometry, parent, kind = steel) => { const mesh = new THREE.Mesh(geometry, kind); mesh.castShadow = true; mesh.frustumCulled = false; parent.add(mesh); return mesh; };
  const belt = solid(join(waiting.map(({ colour: name, shape }) => [name, shape]), look.colours), joints.hips, material.skin);
  const hands = [['F', look.weapon.right], ['B', look.weapon.left]].filter(([, name]) => name).map(([side, name]) => {
    const { parts, reach } = SHAPES[name](), mesh = solid(join(parts, look.colours), root), tip = new THREE.Object3D(), middle = new THREE.Object3D();
    mesh.visible = false; tip.position.y = reach; middle.position.y = reach * 0.6; mesh.add(tip, middle);
    return { side, mesh, reach, tips: [tip, middle], trail: name === 'bow' ? null : createTrail(root, colour) };
  });
  const bow = look.weapon.style === 'bow' && { strings: [0, 1].map(() => solid(rod(0, 1, 0.0022, 0.0022, 5), root)), arrow: solid(join(ARROW(), look.colours), root) };
  if (bow) for (const mesh of [...bow.strings, bow.arrow]) mesh.visible = false;
  const between = (mesh, from, to) => { mesh.position.copy(from); mesh.scale.set(1, from.distanceTo(to), 1); mesh.quaternion.setFromUnitVectors(UP, V().subVectors(to, from).normalize()); };
  const held = V(), pulled = V(), way = V();

  // list: clip.weapon of the move he is doing, or null. time: seconds into it.
  return { tips: hands.flatMap((hand) => hand.tips), update(list, time) {
    const out = Boolean(list) && time >= list.out && time <= list.in;
    const heat = out ? THREE.MathUtils.clamp(Math.min(list.out ? (time - list.out - 0.1) / 0.35 : 1, (list.in - time) / 0.5), 0, 1) : 0; // how much it glows
    belt.visible = !out;
    steel.emissiveIntensity = heat * (0.75 + 0.2 * Math.sin(time * 40));
    for (const { side, mesh, reach, trail } of hands) {
      mesh.visible = out;
      trail?.(out ? list : null, side, time, reach);
      if (!out) continue;
      const n = Math.min(time * list.rate, list[side].spin.length - 1), a = Math.floor(n);
      mesh.quaternion.slerpQuaternions(list[side].spin[a], list[side].spin[Math.min(a + 1, list[side].spin.length - 1)], n - a);
      root.worldToLocal(joints['fore' + side].localToWorld(mesh.position.set(0, -0.3, 0))); // in the fist, also while one move melts into the next
    }
    if (!bow) return;
    for (const string of bow.strings) string.visible = out;
    bow.arrow.visible = false;
    if (!out) return;
    const [{ mesh }] = hands, pull = list.pull[Math.min(Math.round(time * list.rate), list.pull.length - 1)];
    const ends = [1, -1].map((up) => held.set(NOCK.x, NOCK.y * up, 0).applyQuaternion(mesh.quaternion).add(mesh.position).clone());
    root.worldToLocal(joints.foreF.localToWorld(pulled.set(0, -0.32, 0)));
    held.addVectors(ends[0], ends[1]).multiplyScalar(0.5).lerp(pulled, pull);
    between(bow.strings[0], ends[0], held); between(bow.strings[1], ends[1], held);
    const flying = list.shots.find((shot) => time > shot - FLIGHT && time < shot + 0.02);
    if (flying !== undefined) { // on its way to the enemy
      bow.arrow.visible = true;
      way.set(tuning.sceneApart, 1.25, 0);
      bow.arrow.position.lerpVectors(mesh.position, way, THREE.MathUtils.clamp((time - flying + FLIGHT) / FLIGHT, 0, 1));
      bow.arrow.quaternion.setFromUnitVectors(UP, way.sub(mesh.position).normalize());
    } else if (pull > 0.15) { // on the string
      bow.arrow.visible = true;
      way.subVectors(mesh.position, held).normalize();
      bow.arrow.position.copy(held).addScaledVector(way, 0.6);
      bow.arrow.quaternion.setFromUnitVectors(UP, way);
    }
  } };
}
