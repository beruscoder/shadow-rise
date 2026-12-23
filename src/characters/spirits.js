// Giant animals that end every knockout of their master: a tiger and a royal war elephant.
// The rules decide when they hit (CALL in src/rules/moves.js). This file is only what you see.
import * as THREE from 'three';
import { egg, stick, surface, together } from './sculpt.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const sides = [['R', 1], ['L', -1]];

// ---- building: bones, a clay body that bends with them, and hard pieces such as teeth
// bones: { name: [parent, x, y, z] }.  skin: [[bone, shape], ...]
function build({ bones, skin, box, cell, blend, tone }, dress) {
  const list = Object.keys(bones).map((name) => Object.assign(new THREE.Bone(), { name }));
  const bone = Object.fromEntries(list.map((b) => [b.name, b])), spot = (name) => V(...bones[name].slice(1));
  for (const b of list) {
    const parent = bones[b.name][0];
    b.position.copy(spot(b.name));
    if (parent) { b.position.sub(spot(parent)); bone[parent].add(b); }
  }
  const all = { position: [], normal: [], color: [], extra: [], skinIndex: [], skinWeight: [], index: [] }, colour = new THREE.Color();
  // weights(x, y, z) -> [[bone name, weight], ...]. fur: 1 = gets the pattern of the coat. shine: glows by itself.
  function add(geometry, paint, weights, fur = 0, shine = 0) {
    const first = all.position.length / 3, { position: p, normal: n } = geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const at = [p.getX(i), p.getY(i), p.getZ(i)];
      all.position.push(...at); all.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      all.color.push(...colour.set(typeof paint === 'function' ? paint(...at, i) : paint).toArray()); all.extra.push(fur, shine);
      const pull = typeof weights === 'string' ? [[weights, 1]] : weights(...at).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = pull.reduce((s, w) => s + w[1], 0);
      for (let k = 0; k < 4; k++) { all.skinIndex.push(pull[k] ? list.indexOf(bone[pull[k][0]]) : 0); all.skinWeight.push(pull[k] ? pull[k][1] / sum : 0); }
    }
    const index = geometry.index ? geometry.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (const i of index) all.index.push(first + i);
  }
  const shapes = skin.map(([name, shape]) => [name, shape()]), whole = together(shapes.map(([, shape]) => shape), blend);
  const near = (x, y, z) => { // each spot follows the bones whose clay is closest
    const far = {};
    for (const [name, shape] of shapes) far[name] = Math.min(far[name] ?? 9, shape(x, y, z));
    const best = Math.min(...Object.values(far));
    return Object.entries(far).map(([name, d]) => [name, Math.exp((best - d) * 16)]);
  };
  add(surface((x, y, z) => Math.max(whole(x, y, z), -y), box, cell), tone, near, 1); // flat under the feet
  dress({ add, whole, near });
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['extra', 2], ['skinWeight', 4]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(all[name], size));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.skinIndex, 4));
  geometry.setIndex(all.index);
  return { geometry, bone, list };
}
const moved = (geometry, x, y, z, turn = [0, 0, 0]) => geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(x, y, z));
const ball = (x, y, z, a, b = a, c = a) => moved(new THREE.SphereGeometry(1, 14, 10).scale(a, b, c), x, y, z);
const tube = (points, thick, thin) => { // a horn or a tooth: thick at the first point, thin at the last
  const line = new THREE.CatmullRomCurve3(points.map((p) => V(...p))), g = new THREE.TubeGeometry(line, 14, 1, 9), p = g.attributes.position, at = V(0, 0);
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 10) / 14, middle = line.getPointAt(t);
    at.fromBufferAttribute(p, i).sub(middle).multiplyScalar(thick + (thin - thick) * t).add(middle);
    p.setXYZ(i, at.x, at.y, at.z);
  }
  return g;
};

// ---- the tiger
function tiger() {
  const bones = {
    hips: [null, -0.7, 1.14, 0], spine: ['hips', -0.1, 1.18, 0], chest: ['spine', 0.45, 1.16, 0], neck: ['chest', 0.82, 1.32, 0], head: ['neck', 1.15, 1.54, 0], jaw: ['head', 1.24, 1.45, 0],
    tail1: ['hips', -0.98, 1.2, 0], tail2: ['tail1', -1.4, 1.02, 0], tail3: ['tail2', -1.82, 0.9, 0],
  }, skin = [
    ['chest', egg([0.45, 1.1, 0], [0.48, 0.36, 0.29])], ['spine', egg([-0.12, 1.1, 0], [0.55, 0.28, 0.25])], ['hips', egg([-0.68, 1.1, 0], [0.38, 0.33, 0.26])],
    ['neck', stick([0.68, 1.24, 0], [1.08, 1.48, 0], 0.27, 0.21)],
    ['head', egg([1.2, 1.57, 0], [0.23, 0.2, 0.2])], ['head', egg([1.41, 1.52, 0], [0.16, 0.085, 0.115])], ['head', egg([1.3, 1.64, 0], [0.16, 0.08, 0.1])],
    ['tail1', stick([-0.95, 1.2, 0], [-1.4, 1.02, 0], 0.085, 0.065)], ['tail2', stick([-1.4, 1.02, 0], [-1.82, 0.9, 0], 0.065, 0.058)], ['tail3', stick([-1.82, 0.9, 0], [-2.2, 0.95, 0], 0.058, 0.05)],
  ];
  for (const [s, z] of sides) {
    Object.assign(bones, {
      [`arm${s}`]: ['chest', 0.6, 1.08, z * 0.2], [`fore${s}`]: [`arm${s}`, 0.48, 0.64, z * 0.22], [`paw${s}`]: [`fore${s}`, 0.56, 0.14, z * 0.22],
      [`thigh${s}`]: ['hips', -0.72, 1.08, z * 0.19], [`shin${s}`]: [`thigh${s}`, -0.5, 0.64, z * 0.22], [`foot${s}`]: [`shin${s}`, -0.86, 0.36, z * 0.22],
    });
    skin.push(
      [`arm${s}`, stick([0.6, 1.08, z * 0.19], [0.48, 0.64, z * 0.22], 0.2, 0.13)], [`fore${s}`, stick([0.48, 0.64, z * 0.22], [0.56, 0.14, z * 0.22], 0.125, 0.09)],
      [`paw${s}`, egg([0.63, 0.085, z * 0.22], [0.16, 0.085, 0.115])],
      [`thigh${s}`, stick([-0.72, 1.06, z * 0.17], [-0.52, 0.64, z * 0.22], 0.24, 0.14)], [`shin${s}`, stick([-0.5, 0.64, z * 0.22], [-0.86, 0.36, z * 0.22], 0.125, 0.08)],
      [`foot${s}`, stick([-0.86, 0.36, z * 0.22], [-0.78, 0.1, z * 0.22], 0.078, 0.075)], [`foot${s}`, egg([-0.69, 0.08, z * 0.22], [0.15, 0.08, 0.105])],
      ['head', egg([1.2, 1.5, z * 0.13], [0.13, 0.13, 0.09])], ['head', egg([1.1, 1.77, z * 0.13], [0.045, 0.085, 0.065])], ['head', egg([1.47, 1.5, z * 0.05], [0.09, 0.07, 0.065])],
    );
  }
  const orange = new THREE.Color(0xd9701a), white = new THREE.Color(0xf0dfc4), mix = new THREE.Color();
  const tone = (x, y, z) => { // white below, on the cheeks and inside the legs
    const belly = THREE.MathUtils.smoothstep(-y, -0.98, -0.84) * (Math.abs(z) < 0.17 ? 1 : 0.15), face = x > 1.12 ? THREE.MathUtils.smoothstep(-y, -1.55, -1.47) : 0;
    return mix.copy(orange).lerp(white, Math.max(belly, face, x > 1.36 && y < 1.55 ? 1 : 0));
  };
  return build({ bones, skin, box: [[-2.35, -0.06, -0.48], [1.7, 1.95, 0.48]], cell: 0.034, blend: 0.09, tone }, ({ add }) => {
    add(ball(1.36, 1.38, 0, 0.2, 0.06, 0.095), 0xf0dfc4, 'jaw'); add(ball(1.36, 1.42, 0, 0.17, 0.035, 0.07), 0x9c2a2e, 'jaw'); // lower jaw and tongue
    add(ball(1.34, 1.455, 0, 0.18, 0.04, 0.09), 0x4d1014, 'head'); add(ball(1.22, 1.42, 0, 0.09, 0.09, 0.1), 0x4d1014, 'head'); add(ball(1.56, 1.565, 0, 0.035, 0.03, 0.045), 0x5b2224, 'head');
    for (const [s, z] of sides) {
      add(tube([[1.49, 1.47, z * 0.06], [1.51, 1.4, z * 0.062], [1.5, 1.33, z * 0.06]], 0.021, 0.003), 0xfff6df, 'head');
      add(tube([[1.47, 1.39, z * 0.048], [1.485, 1.44, z * 0.05], [1.48, 1.49, z * 0.05]], 0.017, 0.003), 0xfff6df, 'jaw');
      add(ball(1.355, 1.635, z * 0.098, 0.032, 0.026, 0.026), 0xffc42e, 'head', 0, 1);
      for (let k = -1; k < 2; k++) add(tube([[0.76, 0.09, z * 0.22 + k * 0.06], [0.82, 0.08, z * 0.22 + k * 0.064], [0.85, 0.03, z * 0.22 + k * 0.066]], 0.018, 0.003), 0xfff6df, `paw${s}`, 0, 0.5);
    }
  });
}
// Dark stripes: rings around the body, legs and tail that are wavy and stop before the belly.
const STRIPES = `float wave = 0.05 * sin(vRest.y * 9.0 + vRest.x * 4.0) + 0.03 * sin(vRest.y * 23.0 + vRest.z * 11.0);
  float legs = 1.0 - smoothstep(0.62, 0.86, vRest.y), ring = mix(sin((vRest.x + wave) * 34.0), sin((vRest.y + wave * 0.6) * 44.0), legs * step(-1.05, vRest.x));
  float thin = mix(0.42, 0.78, smoothstep(0.5, 1.0, abs(sin(vRest.x * 5.0 + vRest.y * 7.0)))) + legs * 0.12;
  float stripe = smoothstep(thin, thin + 0.16, ring) * smoothstep(0.02, 0.12, length(diffuseColor.rgb - vec3(0.87, 0.74, 0.55)) - 0.1) * (1.0 - smoothstep(1.3, 1.38, vRest.x));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.012, 0.01), stripe * vExtra.x);`;

// Fine wrinkles across the trunk and legs.
const WRINKLES = `float folds = grain(vec3(vRest.x * 5.0, vRest.y * 26.0, vRest.z * 5.0)) * 0.6 + grain(vRest * 17.0) * 0.4;
  diffuseColor.rgb *= mix(1.0, 0.72 + 0.5 * folds, vExtra.x);`;

// ---- the royal elephant
const GOLD = 0xe2a63a, RED = 0x9c1420;
function elephant() {
  const bones = {
    hips: [null, -0.9, 1.85, 0], spine: ['hips', -0.1, 1.95, 0], chest: ['spine', 0.6, 1.95, 0], neck: ['chest', 1.05, 2.25, 0], head: ['neck', 1.35, 2.45, 0], jaw: ['head', 1.55, 2.1, 0],
    trunk1: ['head', 1.8, 2.25, 0], trunk2: ['trunk1', 2.0, 1.75, 0], trunk3: ['trunk2', 2.06, 1.3, 0], trunk4: ['trunk3', 2.1, 0.9, 0], tail1: ['hips', -1.5, 2.1, 0], tail2: ['tail1', -1.62, 1.55, 0],
  }, skin = [
    ['chest', egg([0.55, 1.88, 0], [0.8, 0.78, 0.64])], ['spine', egg([-0.2, 1.88, 0], [0.95, 0.84, 0.7])], ['hips', egg([-0.9, 1.86, 0], [0.64, 0.74, 0.6])],
    ['neck', stick([0.85, 2.1, 0], [1.35, 2.4, 0], 0.5, 0.4)], ['head', egg([1.46, 2.46, 0], [0.42, 0.48, 0.39])], ['head', egg([1.62, 2.3, 0], [0.3, 0.34, 0.27])],
    ['jaw', stick([1.45, 2.1, 0], [1.72, 1.92, 0], 0.17, 0.08)],
    ['trunk1', stick([1.72, 2.32, 0], [2.0, 1.75, 0], 0.235, 0.165)], ['trunk2', stick([2.0, 1.75, 0], [2.06, 1.3, 0], 0.165, 0.125)],
    ['trunk3', stick([2.06, 1.3, 0], [2.1, 0.9, 0], 0.125, 0.095)], ['trunk4', stick([2.1, 0.9, 0], [2.2, 0.55, 0], 0.095, 0.075)],
    ['tail1', stick([-1.48, 2.1, 0], [-1.62, 1.55, 0], 0.07, 0.045)], ['tail2', stick([-1.62, 1.55, 0], [-1.64, 1.05, 0], 0.045, 0.04)], ['tail2', egg([-1.64, 0.96, 0], [0.06, 0.16, 0.06])],
  ];
  for (const [s, z] of sides) {
    Object.assign(bones, {
      [`ear${s}`]: ['head', 1.3, 2.5, z * 0.36],
      [`arm${s}`]: ['chest', 0.72, 1.6, z * 0.38], [`fore${s}`]: [`arm${s}`, 0.7, 0.95, z * 0.4], [`paw${s}`]: [`fore${s}`, 0.74, 0.32, z * 0.4],
      [`thigh${s}`]: ['hips', -0.95, 1.6, z * 0.36], [`shin${s}`]: [`thigh${s}`, -0.84, 0.95, z * 0.39], [`foot${s}`]: [`shin${s}`, -0.96, 0.32, z * 0.39],
    });
    skin.push(
      ['head', egg([1.4, 2.84, z * 0.15], [0.26, 0.2, 0.18])], ['head', egg([1.66, 2.16, z * 0.2], [0.17, 0.2, 0.12])],
      [`arm${s}`, stick([0.72, 1.62, z * 0.36], [0.7, 0.95, z * 0.4], 0.31, 0.22)], [`fore${s}`, stick([0.7, 0.95, z * 0.4], [0.74, 0.32, z * 0.4], 0.215, 0.185)], [`paw${s}`, stick([0.74, 0.32, z * 0.4], [0.77, 0.2, z * 0.4], 0.19, 0.225)],
      [`thigh${s}`, stick([-0.95, 1.62, z * 0.34], [-0.84, 0.95, z * 0.39], 0.36, 0.22)], [`shin${s}`, stick([-0.84, 0.95, z * 0.39], [-0.96, 0.32, z * 0.39], 0.21, 0.175)], [`foot${s}`, stick([-0.96, 0.32, z * 0.39], [-0.93, 0.2, z * 0.39], 0.18, 0.215)],
    );
  }
  const grey = new THREE.Color(0x6f676b), pink = new THREE.Color(0xa77f78), mix = new THREE.Color();
  const tone = (x, y, z) => mix.copy(grey).multiplyScalar(0.92 + 0.1 * Math.sin(y * 9 + x * 5) * Math.sin(z * 8 + x * 3)).lerp(pink, x > 1.7 ? 0.35 * THREE.MathUtils.smoothstep(2.4 - y, 0, 1.4) : 0);
  return build({ bones, skin, box: [[-1.85, -0.1, -0.95], [2.45, 3.2, 0.95]], cell: 0.052, blend: 0.16, tone }, ({ add, whole, near }) => {
    // A cloth that lies on the skin. ray(u, v) -> [start, direction]; it stops where it meets the body. falls: hangs straight down past the widest place.
    function drape(nu, nv, ray, paint, weights, out = 0.035, falls = false) {
      const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [from, way] = ray((i % (nu + 1)) / nu, Math.floor(i / (nu + 1)) / nv), at = from.clone();
        for (let k = 0; k < 60; k++) { const d = whole(at.x, at.y, at.z) - out; if (d < 0.002) break; at.addScaledVector(way, d * 0.8); }
        p.setXYZ(i, at.x, at.y, at.z);
      }
      if (falls) for (let u = 0; u <= nu; u++) for (const [from, step] of [[nv >> 1, 1], [nv >> 1, -1]]) { // from the ridge outwards, never narrower again
        let wide = 0;
        for (let v = from; v >= 0 && v <= nv; v += step) { const i = v * (nu + 1) + u; wide = Math.max(wide, Math.abs(p.getZ(i))); p.setZ(i, Math.sign(p.getZ(i)) * wide); }
      }
      g.computeVertexNormals();
      const flip = g.clone(); // the inside of the cloth
      flip.setIndex(Array.from(g.index.array).reverse()); flip.attributes.normal.array.forEach((n, i, a) => { a[i] = -n; });
      for (const side of [g, flip]) add(side, (x, y, z, i) => paint((i % (nu + 1)) / nu, Math.floor(i / (nu + 1)) / nv), weights);
    }
    const spots = (a, b, size) => Math.hypot((a % 1 + 1) % 1 - 0.5, (b % 1 + 1) % 1 - 0.5) < size;
    drape(76, 110, (u, v) => { const a = (v - 0.5) * 3.5; return [V(-1.2 + u * 1.85, 1.95 + Math.cos(a) * 1.7, Math.sin(a) * 1.7), V(0, -Math.cos(a), -Math.sin(a))]; }, (u, v) => {
      const edge = Math.min(u, 1 - u) * 1.85, end = Math.min(v, 1 - v) * 5;
      if (Math.min(edge, end) < 0.07) return GOLD;
      if (Math.min(edge, end) < 0.17) return 0x14555a;
      if (Math.min(edge, end) < 0.21) return GOLD;
      return spots(u * 7, v * 15, 0.2) ? GOLD : RED;
    }, (x) => { const t = THREE.MathUtils.clamp((x + 0.9) / 0.8, 0, 1), c = THREE.MathUtils.clamp((x + 0.1) / 0.7, 0, 1); return [['hips', 1 - t], ['spine', t * (1 - c)], ['chest', c]]; }, 0.04, true);
    // the gold plate on his forehead, pointed at the bottom
    drape(22, 44, (u, v) => { const wide = 0.3 * Math.sin(Math.min(v * 1.25 + 0.42, 1.57) + Math.max(v - 0.42, 0) * 2.6); return [V(2.6 - v * 0.1, 3.02 - v * 0.95, (u - 0.5) * 2 * Math.max(wide, 0.01)), V(-1, -0.12, 0).normalize()]; }, (u, v) => {
      if (Math.min(u, 1 - u) < 0.09 || v < 0.04) return RED;
      return spots(u * 4 + 0.5, v * 8, 0.24) ? (Math.abs(u - 0.5) < 0.15 ? 0xc22333 : 0xffd873) : GOLD;
    }, near, 0.03);
    for (const [s, z] of sides) {
      const ear = ball(0, 0, 0, 0.42, 0.56, 0.035), p = ear.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - 0.36, p.getY(i) - 0.16 - p.getX(i) * 0.15, p.getZ(i) + z * 0.35 * p.getX(i) * p.getX(i));
      ear.computeVertexNormals();
      add(moved(ear, 1.3, 2.5, z * 0.38, [0, z * 0.6, 0]), (x) => mix.copy(grey).lerp(pink, THREE.MathUtils.clamp((1.2 - x) * 0.6, 0, 0.4)), `ear${s}`);
      add(tube([[1.66, 2.12, z * 0.2], [1.98, 1.84, z * 0.3], [2.36, 1.82, z * 0.32], [2.66, 2.08, z * 0.26]], 0.085, 0.015), (x) => ((x > 2.0 && x < 2.1) || (x > 2.3 && x < 2.38) || x > 2.6 ? GOLD : 0xf3e6c8), 'head');
      add(ball(1.79, 2.42, z * 0.255, 0.035), 0xffb52e, 'head', 0, 1);
      for (const [name, x, y, wide] of [[`fore${s}`, 0.73, 0.46, 0.215], [`shin${s}`, -0.935, 0.46, 0.205]]) for (const lift of [0, 0.09]) add(moved(new THREE.TorusGeometry(wide, 0.034, 8, 22), x, y + lift, z * 0.395, [Math.PI / 2, 0, 0]), GOLD, name);
      add(moved(new THREE.TorusGeometry(0.06, 0.018, 6, 12), 1.0, 1.95, z * 0.3), GOLD, 'chest');
    }
    // the royal seat with its golden roof
    const seat = (g, x, y, z, paint) => add(moved(g, x - 0.22, y, z), paint, 'spine');
    seat(new THREE.BoxGeometry(0.98, 0.14, 0.8), 0, 2.8, 0, GOLD); seat(new THREE.BoxGeometry(0.84, 0.12, 0.66), 0, 2.92, 0, RED);
    for (const x of [-0.42, 0.42]) for (const z of [-0.33, 0.33]) seat(new THREE.CylinderGeometry(0.026, 0.034, 0.66, 8), x, 3.18, z, GOLD);
    for (const z of [-0.34, 0.34]) seat(new THREE.BoxGeometry(0.86, 0.045, 0.03), 0, 3.06, z, GOLD);
    seat(new THREE.CylinderGeometry(0.62, 0.66, 0.07, 28), 0, 3.52, 0, RED);
    seat(new THREE.LatheGeometry([[0.6, 0], [0.56, 0.1], [0.44, 0.24], [0.24, 0.36], [0.09, 0.44], [0.05, 0.5], [0.08, 0.55], [0.03, 0.62], [0.004, 0.76]].map((p) => new THREE.Vector2(...p)), 28), 0, 3.55, 0, (x, y) => (y > 3.68 && y < 3.74 ? RED : GOLD));
  });
}

// ---- moving. A track is a list of [frame of the scene, value]; between them it moves smoothly and never overshoots.
function follow(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  if (t <= keys[0][0]) return keys[0][1];
  if (i === keys.length - 1) return keys[i][1];
  const slope = (k) => (k < 0 || k >= keys.length - 1 ? 0 : (keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0]));
  const lean = (k) => { const a = slope(k - 1), b = slope(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const long = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / long, a = keys[i][1], b = keys[i + 1][1];
  return a + (b - a) * s * s * (3 - 2 * s) + long * (s * (1 - s) * (1 - s) * lean(i) - s * s * (1 - s) * lean(i + 1));
}
const zero = [[0, 0]];
// Tracks: x = forward from the master, z = towards the camera, y = height above the floor, yaw = turned towards the camera (radians).
// rear = front of the body up; step = running or walking (0 to 1); beat = where the legs are in their step. Angles: plus = forward or up.
const ACTS = {
  tiger: {
    build: tiger, paint: STRIPES, size: 1.12, room: 2.75, show: [[76, 0], [98, 1], [216, 1], [242, 0]],
    x: [[78, -5.6], [112, -1.15], [130, -1.05], [140, -0.12], [152, -0.35], [184, -0.85], [200, 0.75], [214, 2.9], [246, 3.6]], z: [[78, -1.05], [130, -1], [140, -0.8], [184, -0.85], [200, -0.3], [246, -0.4]],
    y: [[184, 0], [194, 0.55], [200, 0.62], [214, 0]], yaw: [[78, 0], [104, 0], [118, 0.3], [140, 0.42], [184, 0.36], [214, 0.05]],
    step: [[78, 1], [100, 1], [114, 0], [212, 0], [222, 0.35]], beat: [[78, 0], [114, 15], [212, 15], [246, 21]],
    rear: [[126, 0], [134, 0.75], [140, 0.5], [152, 0.05], [168, -0.12], [184, -0.1], [191, 0.5], [200, 0.12], [212, -0.25], [224, 0]],
    crouch: [[112, 0], [120, 0.25], [130, 0.45], [136, 0], [152, 0.3], [170, 0.85], [184, 1], [190, 0], [210, 0], [216, 0.55], [230, 0]],
    armR: [[126, 0], [133, 1.7], [140, 0.62], [146, -0.1], [152, 0], [184, 0], [192, 1.5], [200, 1.25], [212, 0.5], [218, 0]], foreR: [[126, 0], [133, -0.6], [140, 0.25], [152, 0], [184, 0], [191, -0.4], [200, 0.45], [216, 0]],
    armL: [[126, 0], [134, 0.7], [144, 0.2], [152, 0], [184, 0], [192, 1.35], [200, 1.4], [212, 0.5], [218, 0]], foreL: [[126, 0], [134, -0.9], [150, 0], [184, 0], [191, -0.4], [200, 0.35], [216, 0]],
    back: [[184, 0], [192, -1.05], [202, -0.75], [212, 0.3], [220, 0]], // the hind legs push off
    head: [[108, 0], [116, 0.35], [126, 0.2], [134, -0.1], [152, -0.05], [168, 0.25], [184, 0.1], [200, -0.15], [216, 0.05]], mouth: [[106, 0.05], [114, 0.6], [126, 0.55], [140, 0.55], [150, 0.15], [166, 0.6], [180, 0.35], [196, 0.6], [206, 0.3], [220, 0.1]],
    thuds: [[140, 0.5], [186, 0.6], [214, 0.9]],
  },
  elephant: {
    build: elephant, paint: WRINKLES, size: 1, room: 4.35, show: [[74, 0], [108, 1], [218, 1], [244, 0]],
    x: [[74, -2.1], [122, -2.1], [140, -0.95], [150, -0.9], [174, -0.35], [190, -0.2], [200, 0.2], [246, 0.2]], z: [[74, -1.45], [122, -1.45], [150, -1.4], [200, -1.15]],
    y: [[74, -1.5], [106, 0]], yaw: [[74, 0.12], [122, 0.12], [140, 0.36], [174, 0.4], [200, 0.5]],
    step: [[118, 0], [126, 1], [138, 0.2], [150, 0.2], [156, 1], [168, 1], [176, 0]], beat: [[118, 0], [140, 4], [150, 4.4], [176, 9.4]],
    rear: [[104, 0], [114, 0.1], [126, 0.02], [170, 0], [190, 0.72], [194, 0.7], [200, 0.02], [205, -0.05], [216, 0]],
    crouch: [[200, 0], [203, 0.3], [216, 0]],
    armR: [[170, 0], [188, 1.15], [194, 1.2], [200, 0.25], [214, 0.1]], foreR: [[170, 0], [186, -1.35], [194, -1.0], [200, -0.05], [214, 0]],
    armL: [[170, 0], [190, 0.95], [195, 1.0], [200, 0.1], [214, 0]], foreL: [[170, 0], [188, -1.5], [195, -1.1], [200, -0.05], [214, 0]],
    back: zero,
    head: [[96, -0.15], [110, 0.35], [122, 0.3], [132, 0.25], [140, -0.25], [152, 0], [188, 0.25], [200, -0.3], [218, 0]], mouth: [[98, 0], [108, 0.35], [122, 0.35], [132, 0.05], [176, 0.05], [186, 0.4], [204, 0]],
    trunk: [[92, 0.1], [108, 0.92], [122, 0.88], [132, 0.85], [140, 0.5], [148, 0.12], [170, 0.1], [186, 0.95], [195, 0.95], [201, 0.2], [218, 0.05]], sweep: [[122, 0], [131, -0.22], [140, 0.02], [149, 0.2], [164, 0]],
    ears: [[96, 0], [108, 1], [124, 0.8], [140, 0.2], [174, 0.2], [188, 1], [204, 0.1]],
    thuds: [[106, 1.1], [129, 0.5], [138, 0.5], [160, 0.5], [170, 0.5], [200, 2.2]],
  },
};
const LEGS = ['armR', 'foreR', 'pawR', 'armL', 'foreL', 'pawL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL'];

export function createSpirit(kind, glow) {
  const act = ACTS[kind], cat = kind === 'tiger', { geometry, bone, list } = act.build();
  const show = { value: 0 }, colour = { value: new THREE.Color(glow) };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: cat ? 0.75 : 0.6 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uShow: show, uGlow: colour });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 extra; varying vec3 vRest; varying vec2 vExtra;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vExtra = extra;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uShow; uniform vec3 uGlow; varying vec3 vRest; varying vec2 vExtra;
      float grain(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(1.0, 0.0);
        #define R(o) fract(sin(dot(i + o, vec3(127.1, 311.7, 74.7))) * 43758.5)
        return mix(mix(mix(R(e.yyy), R(e.xyy), f.x), mix(R(e.yxy), R(e.xxy), f.x), f.y), mix(mix(R(e.yyx), R(e.xyx), f.x), mix(R(e.yxx), R(e.xxx), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float burn = grain(vRest * 5.0) * 0.65 + grain(vRest * 13.0) * 0.35, left = uShow * 1.1 - burn; if (left < 0.0) discard; // it appears and goes away in burning patches
        ${act.paint}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
        totalEmissiveRadiance += uGlow * (edge * ${cat ? 0.55 : 0.7} + 0.04) + uGlow * 5.0 * (1.0 - smoothstep(0.0, 0.1, left)) * step(uShow, 0.995) + diffuseColor.rgb * vExtra.y * 2.5;`);
  };
  material.customProgramCacheKey = () => `spirit-${kind}`;
  const mesh = new THREE.SkinnedMesh(geometry, material), root = new THREE.Group();
  mesh.add(bone.hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list));
  mesh.frustumCulled = false; mesh.castShadow = true;
  root.add(mesh); root.scale.setScalar(act.size); root.visible = false;
  const rest = bone.hips.position.clone(), soles = LEGS.filter((name) => /paw|foot/.test(name)).map((name) => bone[name]), at = V(0, 0);
  // How far the middle of the sole is below the joint, so the feet stand on the floor.
  const sole = V(0, 0), depth = Object.fromEntries(soles.map((b) => [b.name, (b.name.startsWith('foot') && cat ? 0.36 : cat ? 0.14 : 0.32)]));
  let was = 0;

  function pose(t) {
    const g = (name) => follow(act[name] ?? zero, t), step = g('step'), beat = g('beat'), rear = g('rear'), crouch = g('crouch'), back = g('back'), sway = Math.sin(t * 0.09), turn = (name, z, y = 0, x = 0) => bone[name].rotation.set(x, y, z);
    const run = cat ? Math.cos(beat) * step : 0;
    turn('hips', rear + (cat ? -run * 0.16 : Math.sin(beat) * 0.02 * step));
    turn('spine', cat ? run * 0.2 : 0); turn('chest', cat ? run * 0.12 : rear * 0.08);
    turn('neck', g('head') * 0.5 - rear * 0.45 + sway * 0.02); turn('head', g('head') * 0.5 - rear * 0.35, sway * 0.04); turn('jaw', -g('mouth'));
    for (const [s, side] of sides) {
      const late = side > 0 ? 0 : cat ? 0.5 : Math.PI, wide = cat ? 0.85 : 0.32;
      const front = Math.cos(beat - late) * step, hind = cat ? -Math.cos(beat - late * 0.7) * step : Math.cos(beat - late - Math.PI / 2) * step;
      const lift = Math.max(-Math.sin(beat - late), 0) * step, hindLift = Math.max(cat ? Math.sin(beat - late * 0.7) : -Math.sin(beat - late - Math.PI / 2), 0) * step;
      const down = crouch * (cat ? 0.75 : 0.3), arm = front * wide + lift * 0.25 + g(`arm${s}`) - down, fore = -lift * (cat ? 1.3 : 0.75) + g(`fore${s}`) + down * 1.9;
      // The upper legs turn against the body, so a leg stays under him when he rears up.
      turn(`arm${s}`, arm - (g(`arm${s}`) ? 0 : rear)); turn(`fore${s}`, cat ? fore : Math.min(fore, 0.05)); turn(`paw${s}`, cat ? -down - lift * 0.4 : 0);
      turn(`thigh${s}`, hind * wide + hindLift * 0.3 - rear + back + down * 0.9); turn(`shin${s}`, cat ? -hindLift * 0.6 - down * 1.5 + back * 0.25 : -hindLift * 0.6); turn(`foot${s}`, cat ? hindLift * 0.5 + down * 0.62 - back * 0.5 : 0);
      if (!cat) turn(`ear${s}`, 0, side * (g('ears') * 0.75 + Math.sin(t * 0.16) * 0.1));
    }
    if (cat) ['tail1', 'tail2', 'tail3'].forEach((name, i) => turn(name, -0.1 - rear * 0.3 - (i ? 0.22 : 0), Math.sin(t * 0.12 - i * 0.9) * (0.28 - step * 0.15)));
    else {
      const curl = g('trunk'), sweep = g('sweep');
      [0.95, 0.75, 0.7, 0.8].forEach((much, i) => turn(`trunk${i + 1}`, curl * much + Math.sin(t * 0.07 - i) * 0.05 * (1 - curl), 0, sweep * much * -1));
      ['tail1', 'tail2'].forEach((name, i) => turn(name, -0.1, 0, Math.sin(t * 0.08 - i) * 0.25));
    }
    bone.hips.position.copy(rest); bone.hips.position.y -= crouch * (cat ? 0.12 : 0.05);
  }

  return {
    root, room: act.room,
    get showing() { return root.visible && show.value > 0.05; },
    // t: frame of the scene, or null when there is none. master: where he stands and which way he looks.
    // thud(x, z, power) is called when it lands or stamps; ember(x, y, z) for glowing bits while it comes and goes.
    update(t, master, side, thud, ember) {
      show.value = t === null ? 0 : follow(act.show, t);
      root.visible = show.value > 0.01;
      if (!root.visible) { was = 0; return; }
      const [x, z, y, yaw] = ['x', 'z', 'y', 'yaw'].map((name) => follow(act[name], t)), { aimX, aimZ } = master;
      root.position.set(master.x + aimX * x - aimZ * z * side, 0, master.z + aimZ * x + aimX * z * side);
      root.rotation.y = Math.atan2(-aimZ, aimX) - yaw * side;
      mesh.castShadow = show.value > 0.5;
      pose(t);
      root.updateMatrixWorld(true);
      let low = Infinity;
      for (const b of soles) low = Math.min(low, b.localToWorld(sole.set(0, -depth[b.name], 0)).y);
      root.position.y = y - low; // the lowest foot stands on the floor (or y above it)
      root.updateMatrixWorld(true);
      for (const [when, power] of act.thuds) if (was && was < when && t >= when) thud(root.position.x + aimX * (cat ? 0.4 : 0.8), root.position.z + aimZ * (cat ? 0.4 : 0.8), power);
      if (show.value < 0.98 && t !== was) for (let i = 0; i < 2; i++) { list[Math.floor(Math.random() * list.length)].getWorldPosition(at); ember(at.x, at.y, at.z); }
      was = t;
    },
  };
}
