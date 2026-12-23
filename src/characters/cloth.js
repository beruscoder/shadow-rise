// Cloth that hangs from a joint and swings: coats, sashes, cloaks and ribbons.
// It is a net of points. Each point falls, keeps its distance to its neighbours, and is pushed out of the legs and body.
// It is only for looks and never changes the fight.
import * as THREE from 'three';

const STEP = 1 / 60, GRAVITY = 9, AIR = 0.965, ROUNDS = 4;

// plan: joint; columns and rows; place(c, r) -> [x, y, z] from the joint, with c and r from 0 to 1 (r = 0 is sewn on);
//       colour(c, r) -> colour name; stiff: 0 = loose, 0.1 = keeps its shape.
export function createCloth(root, joints, { joint, columns, rows, place, colour, stiff = 0.02 }, colours, material) {
  const count = columns * rows, id = (c, r) => c + r * columns;
  const rest = Array.from({ length: count }, (_, i) => new THREE.Vector3(...place((i % columns) / (columns - 1), Math.floor(i / columns) / (rows - 1))));
  const points = rest.map((p) => p.clone()), old = rest.map((p) => p.clone()), aim = rest.map((p) => p.clone());
  const links = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    if (r > 0) links.push([id(c, r - 1), id(c, r)]);
    if (c > 0 && r > 0) links.push([id(c - 1, r), id(c, r)]);
    if (r > 1) links.push([id(c, r - 2), id(c, r)]); // stops the cloth from folding flat
  }
  for (const link of links) link.push(rest[link[0]].distanceTo(rest[link[1]]) * root.scale.x);

  // The body parts that push the cloth away: [from joint, to joint or point, thickness, thickness at the other end, how far the muscle sits in front of the bone].
  const solid = [
    ...['F', 'B'].flatMap((s) => [['thigh' + s, 'shin' + s, 0.13, 0.092, 0.03], ['shin' + s, 'foot' + s, 0.09, 0.06, -0.015]]),
    ['hips', 'spine', 0.125], ['spine', 'head', 0.12],
  ].map(([a, b, thick, end = thick, ahead = 0]) => ({ a: joints[a], b: joints[b], thick: thick * root.scale.x, end: end * root.scale.x, ahead, leg: joint === 'hips' ? /^(thigh|shin)/.test(a) : /^shin/.test(joint) && a === joint, from: new THREE.Vector3(), line: new THREE.Vector3(), long: 1 }));

  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  const shade = new THREE.Color();
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(rest.flatMap((_, i) => shade.set(colours[colour((i % columns) / (columns - 1), Math.floor(i / columns) / (rows - 1))]).toArray()), 3));
  const index = [];
  for (let r = 1; r < rows; r++) for (let c = 1; c < columns; c++) index.push(id(c - 1, r - 1), id(c - 1, r), id(c, r), id(c - 1, r - 1), id(c, r), id(c, r - 1));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material.clothSide);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);

  const gap = new THREE.Vector3(), inside = new THREE.Matrix4(), show = new THREE.Vector3();
  // Skirts and trouser legs hang around a leg. outward = which way each point should be from it, so a fast kick cannot leave the cloth inside.
  const outward = rest.map((p) => new THREE.Vector3(p.x, 0, p.z).normalize()), facing = rest.map(() => new THREE.Vector3());
  let owed = 0, started = false;

  function step() {
    for (let i = columns; i < count; i++) {
      gap.subVectors(points[i], old[i]).multiplyScalar(AIR);
      old[i].copy(points[i]);
      points[i].add(gap);
      points[i].y -= GRAVITY * STEP * STEP;
      points[i].lerp(aim[i], stiff);
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const [a, b, long] of links) {
        gap.subVectors(points[b], points[a]);
        const now = gap.length() || 1e-6;
        gap.multiplyScalar((now - long) / now);
        if (a < columns) points[b].sub(gap); // the top row is sewn on and cannot move
        else { points[a].addScaledVector(gap, 0.5); points[b].addScaledVector(gap, -0.5); }
      }
      for (const { from, line, long, thick: near, end, leg } of solid) for (let i = columns; i < count; i++) {
        gap.subVectors(points[i], from);
        const t = Math.min(Math.max(gap.dot(line) / long, 0), 1);
        gap.addScaledVector(line, -t);
        const far = gap.length(), thick = near + (end - near) * t;
        if (leg) {
          const depth = gap.dot(facing[i]), beside = far * far - depth * depth; // depth below 0 = on the wrong side of the leg
          if (depth < -0.02 && beside < thick * thick * 0.8) {
            const back = Math.sqrt(thick * thick - beside) - depth;
            points[i].addScaledVector(facing[i], back);
            old[i].addScaledVector(facing[i], back); // moved, not thrown
            continue;
          }
        }
        if (far < thick && far > 1e-6) points[i].addScaledVector(gap, (thick - far) / far);
      }
    }
    for (let i = columns; i < count; i++) if (points[i].y < 0.012) points[i].y = 0.012;
  }

  return {
    update(delta) {
      const seat = joints[joint].matrixWorld;
      outward.forEach((way, i) => facing[i].copy(way).transformDirection(seat));
      rest.forEach((p, i) => aim[i].copy(p).applyMatrix4(seat));
      // After a jump in place, such as a new round, start again from the resting shape.
      if (!started || aim[0].distanceTo(points[0]) > 0.5) { aim.forEach((p, i) => { points[i].copy(p); old[i].copy(p); }); started = true; }
      const steps = Math.min(Math.floor((owed += delta) / STEP), 4);
      owed = steps === 4 ? 0 : owed - steps * STEP;
      for (const s of solid) {
        s.from.set(s.ahead, 0, 0).applyMatrix4(s.a.matrixWorld);
        s.line.set(s.ahead * 0.6, 0, 0).applyMatrix4(s.b.matrixWorld).sub(s.from);
        s.long = s.line.lengthSq() || 1e-9;
      }
      const start = points.slice(0, columns).map((p) => p.clone());
      for (let n = 1; n <= steps; n++) {
        for (let c = 0; c < columns; c++) points[c].lerpVectors(start[c], aim[c], n / steps);
        step();
      }
      if (!steps && delta > 0) for (let c = 0; c < columns; c++) points[c].copy(aim[c]);
      inside.copy(root.matrixWorld).invert();
      points.forEach((p, i) => { show.copy(i < columns ? aim[i] : p).applyMatrix4(inside); position.setXYZ(i, show.x, show.y, show.z); });
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}
