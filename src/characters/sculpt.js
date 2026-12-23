// Digital clay: simple shapes that melt into each other, turned into one smooth surface.
// A shape is a function that says how far a point is from its surface (below 0 = inside).
import * as THREE from 'three';

const V = (p) => new THREE.Vector3(...p);

// An egg shape with its own size in each direction.
export function egg(centre, size) {
  return (matrix = new THREE.Matrix4()) => {
    const m = matrix.clone().multiply(new THREE.Matrix4().makeTranslation(...centre)).invert().elements;
    const [a, b, c] = size;
    return (x, y, z) => {
      const px = (m[0] * x + m[4] * y + m[8] * z + m[12]) / a, py = (m[1] * x + m[5] * y + m[9] * z + m[13]) / b, pz = (m[2] * x + m[6] * y + m[10] * z + m[14]) / c;
      const near = Math.sqrt(px * px + py * py + pz * pz);
      const far = Math.sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / c) ** 2);
      return far < 1e-9 ? -Math.min(a, b, c) : (near * (near - 1)) / far;
    };
  };
}

// A rounded stick from one point to another, with its own thickness at each end.
export function stick(from, to, thick, thin = thick) {
  return (matrix = new THREE.Matrix4()) => {
    const a = V(from).applyMatrix4(matrix), d = V(to).applyMatrix4(matrix).sub(a), long = d.lengthSq() || 1e-9;
    return (x, y, z) => {
      const px = x - a.x, py = y - a.y, pz = z - a.z;
      const t = Math.min(Math.max((px * d.x + py * d.y + pz * d.z) / long, 0), 1);
      return Math.hypot(px - d.x * t, py - d.y * t, pz - d.z * t) - thick - (thin - thick) * t;
    };
  };
}

// Joins two distances; blend is how widely the shapes melt together, in metres.
export function melt(a, b, blend) {
  const h = Math.max(blend - Math.abs(a - b), 0) / blend;
  return Math.min(a, b) - h * h * blend * 0.25;
}

export const together = (shapes, blend) => (x, y, z) => {
  let d = shapes[0](x, y, z);
  for (let i = 1; i < shapes.length; i++) d = melt(d, shapes[i](x, y, z), blend);
  return d;
};

// Wraps a surface of small squares around a shape. box = [low corner, high corner], cell = size of one square.
export function surface(shape, [low, high], cell) {
  const n = low.map((v, k) => Math.ceil((high[k] - v) / cell) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    field[at(i, j, k)] = shape(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
  }
  const position = [], index = [], corner = new Int32Array(field.length).fill(-1);
  const steps = [1, n[0], n[0] * n[1]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = at(i, j, k);
    let count = 0, sx = 0, sy = 0, sz = 0;
    for (let axis = 0; axis < 3; axis++) for (let e = 0; e < 4; e++) {
      // The four edges of this little cube that run along one axis.
      const u = e & 1, v = e >> 1, o = [0, 0, 0];
      o[(axis + 1) % 3] = u; o[(axis + 2) % 3] = v;
      const p = c + o[0] * steps[0] + o[1] * steps[1] + o[2] * steps[2];
      const a = field[p], b = field[p + steps[axis]];
      if (a < 0 === b < 0) continue;
      o[axis] = a / (a - b);
      sx += o[0]; sy += o[1]; sz += o[2]; count++;
    }
    if (!count) continue;
    corner[c] = position.length / 3;
    position.push(low[0] + (i + sx / count) * cell, low[1] + (j + sy / count) * cell, low[2] + (k + sz / count) * cell);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const c = at(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const a = field[c], b = field[c + steps[axis]];
      if (a < 0 === b < 0) continue;
      const u = steps[(axis + 1) % 3], v = steps[(axis + 2) % 3];
      const [p, q, r, s] = [corner[c - u - v], corner[c - v], corner[c], corner[c - u]];
      if (a < 0) index.push(p, q, r, p, r, s); else index.push(p, r, q, p, s, r);
    }
  }
  const normal = new Array(position.length), e = cell * 0.5, up = new THREE.Vector3();
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
    up.set(shape(x + e, y, z) - shape(x - e, y, z), shape(x, y + e, z) - shape(x, y - e, z), shape(x, y, z + e) - shape(x, y, z - e)).normalize();
    normal[i] = up.x; normal[i + 1] = up.y; normal[i + 2] = up.z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

// Shapes that belong to one joint, such as a head or a shoe. cut: an extra rule, such as a flat sole.
export function clay(shapes, box, { cell = 0.008, blend = 0.02, cut } = {}) {
  const whole = together(shapes.map((shape) => shape()), blend);
  return surface(cut ? (x, y, z) => Math.max(whole(x, y, z), cut(x, y, z)) : whole, box, cell);
}
