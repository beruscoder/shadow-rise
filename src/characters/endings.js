// How a knockout ends for each fighter: ice, giant arrows, twin moons, lightning or broken mirrors. (The tiger and the elephant are in spirits.js.)
// The rules decide when it hits (CALL in src/rules/moves.js): the first strike is at frame 140 of this film, the last one at 200, and it is over at 246.
// Everything here depends only on the frame, so it always looks the same. Places: x = forward from the winner, z = towards the camera. The enemy stands at x = E.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tuning } from '../rules/tuning.js';
import { createSpirit } from './spirits.js';

const E = tuning.sceneApart, FIRST = 140, LAST = 200, END = 246;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const ease = (from, to, t) => { const s = Math.min(Math.max((t - from) / (to - from), 0), 1); return s * s * (3 - 2 * s); };
const chance = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; // the same "random" number every time
const between = (n, from, to) => from + chance(n) * (to - from);

// ---- materials
// Shines at its edges, like ice or glass.
function glass(colour, shine, options) {
  const material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.2, flatShading: true, transparent: true, ...options });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uShine = { value: new THREE.Color(shine) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uShine;')
      .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); outgoingLight += uShine * (rim * 1.1 + 0.12);\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey = () => 'ending-glass';
  return material;
}
const light = (colour, opacity = 1) => new THREE.MeshBasicMaterial({ color: colour, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
// Light with its own pattern. alpha: how bright each spot is, from vUv (0 to 1) and uStrong.
const pattern = (colour, alpha) => new THREE.ShaderMaterial({
  uniforms: { uColour: { value: new THREE.Color(colour) }, uStrong: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform vec3 uColour; uniform float uStrong, uTime;
    void main() { float a = 0.0; vec3 tint = uColour; ${alpha} gl_FragColor = vec4(tint * a * uStrong, 1.0);\n#include <colorspace_fragment>\n}`,
  blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
});

// ---- many copies of one shape, drawn in one go
const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), size = V(), spot = V();
function many(root, geometry, material, count, shadow = false) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false; mesh.castShadow = shadow; root.add(mesh);
  mesh.put = (i, x, y, z, turn, sx, sy = sx, sz = sx) => mesh.setMatrixAt(i, matrix.compose(spot.set(x, y, z), turn, size.set(sx, sy, sz)));
  mesh.hide = (i) => mesh.put(i, 0, -50, 0, quaternion.identity(), 0.0001);
  mesh.done = () => { mesh.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < count; i++) mesh.hide(i);
  return mesh;
}
const one = (root, geometry, material) => { const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; root.add(mesh); return mesh; };
const euler = new THREE.Euler(), turned = (x, y, z) => quaternion.setFromEuler(euler.set(x, y, z));
const flat = (geometry) => geometry.rotateX(-Math.PI / 2).translate(0, 0.02, 0);
// Small things that the wind carries past, such as snow or petals.
function blown(root, geometry, material, count, grain) {
  const mesh = many(root, geometry, material, count);
  return (t, s, strong) => {
    for (let i = 0; i < count; i++) {
      const fast = between(i, 0.04, 0.09), x = ((between(i + 0.3, 0, 9) + t * fast) % 9) - 3.6, y = 0.15 + ((between(i + 0.6, 0, 3.4) + 40 - t * fast * 0.3) % 3.4) + Math.sin(t * 0.06 + i) * 0.15;
      mesh.put(i, x, y, s * (between(i + 0.9, -2.2, 1.1) + Math.sin(t * 0.04 + i * 2) * 0.3), turned(t * 0.09 * fast * 20 + i, i, t * 0.07 + i), grain * strong * between(i + 0.2, 0.5, 1.2) + 0.0001);
    }
    mesh.done();
  };
}
// Flies away from where it was, falls, and stays on the floor. after: frames since it started.
const thrown = (from, speed, after) => [from.x + speed.x * after, Math.max(from.y + speed.y * after - 0.0022 * after * after, 0.04), from.z + speed.z * after];

// ---- each ending: { room: metres of height the camera shows, thuds: [frame, x, z, power], draw(t, s) }. s = 1 or -1, so it always stands behind the fighters.
const KINDS = {
  // The Gatekeeper: ice runs along the floor, closes around the enemy, and breaks.
  ice(root, colour) {
    const crystal = new THREE.LatheGeometry([[0.0001, 0], [0.42, 0.001], [0.34, 0.76], [0.0001, 1]].map((p) => new THREE.Vector2(...p)), 6);
    const ice = glass(0x9fd4f5, 0x4aa8ff, { opacity: 0.8, emissive: 0x14507f, emissiveIntensity: 0.6 }), COUNT = 34, PATH = 14;
    const crystals = many(root, crystal, ice, COUNT, true), shards = many(root, new THREE.OctahedronGeometry(1), ice, 80, true);
    const shell = one(root, new THREE.IcosahedronGeometry(1, 1), glass(0xbfe8ff, 0x66b8ff, { opacity: 0.34, depthWrite: false }));
    const frost = one(root, flat(new THREE.CircleGeometry(2.4, 48)), pattern(0x9fd8ff, `vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a1 = atan(p.y, p.x);
      float lines = pow(abs(sin(a1 * 9.0 + sin(r * 14.0) * 0.5)), 14.0) + pow(abs(sin(a1 * 23.0 + r * 9.0)), 20.0) * 0.6 + pow(abs(sin(r * 26.0 + sin(a1 * 12.0) * 2.0)), 10.0) * 0.4;
      a = (0.22 + lines * 0.5) * smoothstep(uTime, uTime - 0.25, r) * smoothstep(1.0, 0.45, r);`));
    const snow = blown(root, new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xe6f5ff }), 110, 0.022);
    const list = Array.from({ length: COUNT }, (_, i) => {
      if (i < PATH) { const p = i / PATH; return { x: 0.45 + p * 0.75, z: between(i, -0.22, 0.12) - 0.12, high: between(i + 0.4, 0.22, 0.5) + p * 0.25, wide: 0.34, from: 118 + p * 18, lean: between(i + 0.7, -0.5, 0.1), roll: between(i + 0.8, -0.4, 0.4) }; }
      const angle = ((i - PATH) / (COUNT - PATH)) * Math.PI * 2, far = between(i, 0.42, 0.85), front = Math.sin(angle) > 0.1; // low in front, so you still see him
      return { x: E + Math.cos(angle) * far, z: Math.sin(angle) * far, high: front ? between(i + 0.4, 0.35, 0.75) : between(i + 0.4, 1.2, 2.7), wide: front ? 0.4 : 0.5, from: 134 + chance(i + 0.5) * 7, lean: -Math.cos(angle) * 0.35, roll: Math.sin(angle) * 0.3 };
    });
    return {
      room: 3, holds: [FIRST - 2, LAST], chill: 0x7cc4ff, thuds: [[138, E, 0, 0.8], [LAST, E, 0, 1.6]],
      draw(t, s) {
        const broken = t >= LAST, melt = 1 - ease(222, 243, t);
        list.forEach(({ x, z, high, wide, from, lean, roll }, i) => {
          const grown = ease(from, from + 7, t) * (1 + 0.12 * Math.sin(Math.min((t - from) / 9, 1) * Math.PI)) * (i < PATH ? melt : 1);
          if (grown < 0.01 || (broken && i >= PATH)) return crystals.hide(i);
          crystals.put(i, x, -0.04, z * s, turned(roll * s, i, lean), wide * high * 0.42 * grown + 0.03, high * grown, wide * high * 0.42 * grown + 0.03);
        });
        for (let i = 0; i < 80; i++) {
          if (!broken || melt < 0.01) { shards.hide(i); continue; }
          const angle = chance(i) * Math.PI * 2, fast = between(i + 0.2, 0.015, 0.1);
          const [x, y, z] = thrown(V(E + Math.cos(angle) * 0.4, between(i + 0.4, 0.2, 2.2), Math.sin(angle) * 0.4), V(Math.cos(angle) * fast + 0.035, between(i + 0.6, 0, 0.07), Math.sin(angle) * fast), t - LAST), big = between(i + 0.8, 0.04, 0.15) * melt;
          shards.put(i, x, y, z * s, turned((t - LAST) * 0.1 + i, i, (t - LAST) * 0.13), big * 0.55, big * 1.5, big * 0.5);
        }
        crystals.done(); shards.done();
        const closed = broken ? 0 : ease(132, 142, t), shake = t > 190 && !broken ? Math.sin(t * 3) * 0.012 : 0;
        shell.visible = closed > 0.01; shell.position.set(E + shake, 0.95, 0); shell.scale.set(0.52 * closed, 1.12 * closed, 0.46 * closed);
        frost.position.set(E * 0.75, 0, 0); frost.material.uniforms.uTime.value = ease(100, 146, t) * 1.3; frost.material.uniforms.uStrong.value = melt * 0.8;
        snow(t, s, ease(80, 104, t) * melt);
      },
    };
  },

  // The Archer Monk: shoots into the sky, and giant arrows fall down.
  arrows(root, colour) {
    const paint = (geometry, tone) => { const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new THREE.Color(tone), n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3)); return g; };
    const feather = (turn) => { const g = new THREE.PlaneGeometry(0.17, 0.52, 1, 1).translate(0.1, 2.02, 0).rotateY(turn); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > 0.1) p.setY(i, p.getY(i) + 0.12); return paint(g, 0xb23a22); };
    const arrow = mergeGeometries([ // the point is at 0, the feathers are up
      paint(new THREE.CylinderGeometry(0.034, 0.034, 2, 9).translate(0, 1.32, 0), 0x6e4526), paint(new THREE.ConeGeometry(0.1, 0.42, 4).rotateX(Math.PI).translate(0, 0.21, 0), 0xb9bdc6), paint(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 9).translate(0, 0.46, 0), 0xe2a63a),
      paint(new THREE.CylinderGeometry(0.042, 0.042, 0.06, 9).translate(0, 1.7, 0), 0xe2a63a), feather(0), feather(2.1), feather(4.2),
    ]);
    const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: colour, emissiveIntensity: 0.14 });
    const SMALL = 22, UPWARDS = [[98, 1], [104, 1], [110, 1], [164, 2]], arrows = many(root, arrow, wood, SMALL + 1 + UPWARDS.length, true);
    const streaks = many(root, new THREE.ConeGeometry(0.07, 1, 8, 1, true).translate(0, 0.5, 0), light(colour, 0.16), SMALL + 1 + UPWARDS.length);
    const ring = one(root, flat(new THREE.CircleGeometry(1, 40)), pattern(colour, 'float r = length(vUv - 0.5) * 2.0; a = exp(-pow((r - uTime) * 9.0, 2.0)) + (1.0 - r) * 0.25;'));
    const list = Array.from({ length: SMALL }, (_, i) => {
      const angle = i * 2.4, far = between(i, 0.5, 2.3); let x = E + Math.cos(angle) * far * 1.2, z = Math.sin(angle) * far * 0.8 - 0.75;
      if (z > -0.4) z = x > -0.6 && x < E + 0.7 ? -0.6 - chance(i + 0.4) * 1.6 : Math.min(z, 0.3); // never in front of the fighters
      return { x, z, big: between(i + 0.2, 0.85, 1.25), at: i === 5 ? FIRST : Math.round(118 + (i / SMALL) * 72), way: V(between(i + 0.5, 0.28, 0.5), -1, between(i + 0.6, -0.12, 0.12)).normalize() };
    });
    list[5].x = E + 0.3; list[5].z = -0.3;
    list.push({ x: E + 0.1, z: -0.35, big: 2.5, at: LAST, way: V(0.36, -1, 0).normalize() });
    const back = V(), turn = new THREE.Quaternion();
    return {
      room: 3.9, thuds: list.map(({ at, x, z, big }) => [at, x, z, big > 2 ? 2.2 : at === FIRST ? 0.9 : 0.3]),
      draw(t, s) {
        const gone = 1 - ease(222, 244, t);
        list.forEach(({ x, z, big, at, way }, i) => {
          const above = (at - t) * 0.5 * Math.sqrt(big); // metres still to go
          if (above > 14 || gone < 0.01) { arrows.hide(i); streaks.hide(i); return; }
          back.set(-way.x, -way.y, -way.z * s);
          const after = Math.max(t - at, 0), far = Math.max(above, 0) - 0.3 * big;
          turn.setFromUnitVectors(UP, back).multiply(turned(0, 0, after ? Math.sin(after * 1.5) * Math.exp(-after / 7) * 0.07 : 0));
          arrows.put(i, x + back.x * far, back.y * far, z * s + back.z * far, turn, big * gone);
          if (above > 0) streaks.put(i, x + back.x * (far + big), back.y * (far + big), z * s + back.z * (far + big), turn, big * 1.3, 4.5 * big, big * 1.3); else streaks.hide(i);
        });
        UPWARDS.forEach(([from, big], k) => {
          const i = list.length + k, up = (t - from) * 0.42;
          if (up < 0 || up > 12) { arrows.hide(i); streaks.hide(i); return; }
          back.set(-0.4, -1, 0).normalize(); turn.setFromUnitVectors(UP, back);
          arrows.put(i, 0.35 + up * 0.4, 1.9 + up, 0, turn, 0.4 * big); streaks.put(i, 0.35 + (up - 0.5) * 0.4, 1.4 + up, 0, turn, big, Math.min(up, 3), big);
        });
        arrows.done(); streaks.done();
        const last = t >= LAST ? LAST : FIRST, after = t - last;
        ring.visible = after >= 0 && after < 26; ring.position.set(E, 0, 0); ring.scale.setScalar(last === LAST ? 3.6 : 1.8);
        ring.material.uniforms.uTime.value = after / 26; ring.material.uniforms.uStrong.value = 1.2 * (1 - after / 26);
      },
    };
  },

  // The Twin Blade: the moon rises, and a giant sword cuts twice, like two moons.
  moons(root, colour) {
    const LONG = 3.7, steel = [], faces = [], RINGS = 26; // the blade: a long curved diamond along x, with the edge below
    for (let i = 0; i <= RINGS; i++) {
      const p = i / RINGS, x = 0.62 + p * (LONG - 0.62), y = 0.035 * x * x - 0.02, tip = p > 0.9 ? 1 - (p - 0.9) * 10 : 1;
      steel.push(x, y - 0.13 * tip + 0.05 * (1 - tip), 0, x, y, 0.03 * tip, x, y + 0.05, 0.012, x, y + 0.05, -0.012, x, y, -0.03 * tip);
      if (i) for (let k = 0; k < 5; k++) { const a = (i - 1) * 5 + k, b = (i - 1) * 5 + ((k + 1) % 5); faces.push(a, a + 5, b, b, a + 5, b + 5); }
    }
    const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute(steel, 3)); blade.setIndex(faces); blade.computeVertexNormals();
    const swords = [0, 1].map(() => {
      const pivot = new THREE.Group(), arm = new THREE.Group(); root.add(pivot); pivot.add(arm);
      const metal = new THREE.MeshStandardMaterial({ color: 0xe8ecf4, roughness: 0.25, flatShading: true, side: THREE.DoubleSide, emissive: colour, emissiveIntensity: 0.55, transparent: true });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a1420, roughness: 0.6, transparent: true, emissive: colour, emissiveIntensity: 0.12 }), gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.4, transparent: true, emissive: 0x5a3508 });
      one(arm, blade, metal); one(arm, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20).rotateZ(Math.PI / 2).translate(0.6, 0, 0), gold); one(arm, new THREE.CylinderGeometry(0.055, 0.06, 0.95, 10).rotateZ(Math.PI / 2).translate(0.12, -0.01, 0), dark);
      // The crescent it leaves behind: a piece of a ring, thick near the blade and thin at the end.
      const trail = one(arm, new THREE.RingGeometry(0.9, LONG * 1.12, 60, 4, 0, 2.5), new THREE.ShaderMaterial({
        uniforms: { uColour: { value: new THREE.Color(colour) }, uStrong: { value: 0 } }, vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vAt; uniform vec3 uColour; uniform float uStrong; void main() { float old = atan(vAt.y, vAt.x) / 2.5, r = (length(vAt) - 0.9) / ${(LONG * 1.12 - 0.9).toFixed(2)};
          old = clamp(old, 0.0, 1.0); float inner = mix(0.35, 0.95, pow(old, 0.6)); float a = clamp(smoothstep(inner, 1.0, r) * smoothstep(1.0, 0.96, r) * (1.0 - old), 0.0, 1.0);
          gl_FragColor = vec4(mix(uColour, vec3(1.0), a * a * 0.55) * a * 1.25 * uStrong, 1.0);\n#include <colorspace_fragment>\n}`,
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      return { pivot, arm, trail, parts: [metal, dark, gold] };
    });
    const moon = one(root, new THREE.CircleGeometry(1, 64), pattern(0xffa091, `vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
      float spots = sin(p.x * 5.0 + sin(p.y * 4.0) * 1.5) * sin(p.y * 6.0 + p.x * 3.0); float disc = smoothstep(0.72, 0.7, r);
      gl_FragColor = vec4(tint * (0.8 + spots * 0.14 - 0.25 * p.x * p.x), 1.0) * disc + vec4(tint, 1.0) * (1.0 - disc) * 0.3 * pow(clamp((1.0 - r) / 0.3, 0.0, 1.0), 2.0); gl_FragColor *= uStrong;
      #include <colorspace_fragment>
      return;`));
    Object.assign(moon.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); // a solid moon, with a soft light around it
    const petal = new THREE.CircleGeometry(1, 6).scale(1, 0.6, 1), petals = blown(root, petal, new THREE.MeshBasicMaterial({ color: 0xff9db0, side: THREE.DoubleSide }), 130, 0.045);
    // Each cut: when it appears, when it lands, how the plane of the cut is tipped, and the angles it swings from and to.
    const CUTS = [{ from: 108, at: FIRST, tip: -0.95, start: 2.5, end: -0.9 }, { from: 164, at: LAST, tip: 0.12, start: 2.3, end: -0.42 }];
    return {
      room: 3.7, thuds: [[FIRST, E, 0, 0.7], [LAST + 1, E + 0.6, 0, 2]],
      draw(t, s) {
        CUTS.forEach(({ from, at, tip, start, end }, i) => {
          const { pivot, arm, trail, parts } = swords[i], shown = ease(from, from + 16, t) * (1 - ease(at + 12, at + 30, t));
          pivot.visible = shown > 0.01;
          if (!pivot.visible) return;
          const raise = ease(from, at - 10, t), lands = at + 1.5, speed = t < lands ? Math.pow(ease(at - 11, at + 9, t) / ease(at - 11, at + 9, lands), 1) : 1 + ease(lands, at + 9, t);
          const angle = t < at - 11 ? start - 0.35 + raise * 0.35 : speed <= 1 ? start * (1 - speed) : end * (speed - 1); // at 0 it points straight at the enemy
          pivot.position.set(-0.75, 1.25, -0.25 * s); pivot.rotation.set(tip * s, 0, 0); arm.rotation.z = angle;
          for (const part of parts) part.opacity = shown;
          trail.material.uniforms.uStrong.value = ease(at - 10, at - 3, t) * (1 - ease(at + 6, at + 26, t));
        });
        const high = ease(76, 130, t), gone = 1 - ease(216, 242, t);
        moon.position.set(E * 0.5 + 0.9, 0.6 + high * 2.3, -6.6 * s); moon.rotation.y = s > 0 ? 0.24 : Math.PI + 0.24; moon.scale.setScalar(3); moon.material.uniforms.uStrong.value = high * gone * 0.85;
        petals(t, s, ease(78, 106, t) * gone);
      },
    };
  },

  // The Hollow King: lightning strikes all around, and then the enemy.
  lightning(root, colour) {
    const HIGH = 9, path = (k) => { const points = [V(between(k, -1.6, 1.6), HIGH, between(k + 0.5, -1, 1))]; for (let i = 1; i < 24; i++) { const p = i / 24, wild = 0.3 * Math.sin(p * Math.PI) + 0.08; points.push(V(points[0].x * (1 - p) + between(k * 31 + i, -wild, wild), HIGH * (1 - p), points[0].z * (1 - p) + between(k * 17 + i, -wild, wild))); } points.push(V()); return points; };
    const jagged = (points, thick) => mergeGeometries(points.slice(1).map((to, i) => { const from = points[i], long = from.distanceTo(to); return new THREE.CylinderGeometry(thick, thick, long * 1.03, 6, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, V().subVectors(to, from).normalize())).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2); }));
    const branches = (k) => { const main = path(k); return [main, ...[6, 11, 15].map((from, b) => { const list = [main[from].clone()], way = V(between(k * 7 + b, -1, 1), -0.8, between(k * 5 + b, -0.7, 0.7)).normalize(); for (let i = 1; i < 6; i++) list.push(list[i - 1].clone().addScaledVector(way, 0.36).add(V(between(k * 3 + b * 9 + i, -0.16, 0.16), 0, between(k * 13 + b * 9 + i, -0.16, 0.16)))); return list; })]; };
    const VARIANTS = 5, variants = Array.from({ length: VARIANTS }, (_, k) => { const lines = branches(k + 1); return [0.016, 0.045, 0.13].map((thick) => mergeGeometries(lines.map((line, i) => jagged(line, thick * (i ? 0.5 : 1))))); });
    const slots = Array.from({ length: 4 }, () => { const group = new THREE.Group(); root.add(group); return { group, layers: [[0xffffff, 1], [colour, 0.7], [colour, 0.2]].map(([tone, strong], i) => Object.assign(one(group, variants[0][i], light(tone, strong)), { strong })) }; });
    const pool = many(root, flat(new THREE.CircleGeometry(1, 32)), light(0xffffff, 1), 14);
    pool.material.dispose(); pool.material = pattern(colour, 'float r = length(vUv - 0.5) * 2.0; a = pow(max(1.0 - r, 0.0), 2.0);'); pool.material.vertexShader = pool.material.vertexShader.replace('modelViewMatrix * vec4', 'modelViewMatrix * instanceMatrix * vec4');
    const near = [[92, -1.6, -1.8], [101, 2.9, -1.2], [110, 0.3, -2.3], [119, 2.5, 0.5], [128, -0.9, -1.5], [135, 1.9, -1.4]], later = [[152, 2.4, -0.8], [160, 0.6, -1.5], [168, 3, 0.2], [175, 1.4, -1.9], [182, 0.5, -1], [188, 2.1, -0.6], [193, 1.6, -0.9]];
    const bolts = [...near.map((b) => [...b, 0.8]), [FIRST, E, 0, 1.5], ...later.map((b) => [...b, 0.8]), [LAST, E, 0, 3], [LAST + 5, E + 0.4, -0.2, 2]], LASTS = 13;
    const flash = one(root, flat(new THREE.CircleGeometry(4, 40)), pattern(0xffd9d0, 'float r = length(vUv - 0.5) * 2.0; a = pow(max(1.0 - r, 0.0), 1.6);'));
    return {
      room: 3.8, chill: colour, shocks: [FIRST, LAST], thuds: bolts.map(([at, x, z, big]) => [at, x, z, big > 2 ? 2.2 : big > 1 ? 1.2 : 0.35]),
      draw(t, s) {
        const live = bolts.map((bolt, i) => [bolt, i]).filter(([[at]]) => t >= at && t < at + LASTS).slice(-slots.length);
        slots.forEach(({ group, layers }, k) => {
          group.visible = k < live.length;
          if (!group.visible) return;
          const [[at, x, z, big], i] = live[k], after = t - at, shape = variants[(i + Math.floor(after / 3)) % VARIANTS], fade = (1 - after / LASTS) * (Math.floor(after / 2) % 2 ? 0.55 : 1);
          group.position.set(x, 0, z * s); group.rotation.y = i * 2 + Math.floor(after / 3); group.scale.set(Math.sqrt(big), 1, Math.sqrt(big));
          layers.forEach((mesh, n) => { mesh.geometry = shape[n]; mesh.material.opacity = mesh.strong * fade; });
        });
        for (let i = 0; i < 14; i++) { const bolt = bolts[i], after = bolt ? t - bolt[0] : -1; if (after < 0 || after > 40) pool.hide(i); else pool.put(i, bolt[1], 0.004 * i, bolt[2] * s, quaternion.identity(), (0.4 + 0.5 * bolt[3]) * (1 - after / 40), 1, (0.4 + 0.5 * bolt[3]) * (1 - after / 40)); }
        pool.done(); pool.material.uniforms.uStrong.value = 0.9;
        const newest = live.at(-1)?.[0]; flash.position.set(newest?.[1] ?? 0, 0, (newest?.[2] ?? 0) * s);
        flash.material.uniforms.uStrong.value = newest ? Math.max(1 - (t - newest[0]) / 7, 0) * 0.35 * newest[3] : 0;
      },
    };
  },

  // The Mirror: giant mirrors rise around the enemy, light jumps out of them, and then they break and fly at him.
  mirrors(root, colour) {
    const PANELS = 5, W = 1.02, H = 2.5, COLS = 3, ROWS = 6, places = Array.from({ length: PANELS }, (_, i) => { const angle = Math.PI * (1.0 + (i + 0.5) / PANELS); return { x: E + Math.cos(angle) * 1.85, z: Math.sin(angle) * 1.7 - 0.1, face: Math.atan2(-Math.cos(angle), -Math.sin(angle)) }; });
    const surface = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uColour: { value: new THREE.Color(colour) }, uCrack: { value: 0 } }, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying vec3 vEye; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vEye = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vEye; uniform float uTime, uCrack; uniform vec3 uColour;
        void main() { vec2 p = vUv * vec2(1.0, 2.4); float slide = p.x * 1.4 + p.y * 0.5 - vEye.x * 0.35 + uTime * 0.012;
          float shine = pow(abs(sin(slide * 2.2)), 18.0) + pow(abs(sin(slide * 2.2 + 0.35)), 60.0); vec3 deep = mix(vec3(0.05, 0.035, 0.11), vec3(0.42, 0.32, 0.6), vUv.y * 0.7 + 0.12 * sin(p.y * 5.0 + slide * 3.0));
          vec2 c = vUv - vec2(0.5, 0.55); float a = atan(c.y * 2.4, c.x), r = length(c * vec2(1.0, 2.4)); float crack = pow(abs(sin(a * 5.5 + sin(r * 9.0) * 0.7)), 90.0) + pow(abs(sin(r * 8.0 + sin(a * 4.0))), 70.0);
          gl_FragColor = vec4(deep + uColour * 0.12 + vec3(0.85, 0.8, 1.0) * shine * 0.55 + vec3(1.0) * crack * uCrack * step(r, uCrack * 1.6), 1.0);\n#include <colorspace_fragment>\n}` });
    const frames = mergeGeometries([[W + 0.14, 0.09, 0, H / 2 + 0.03], [W + 0.14, 0.09, 0, -H / 2 - 0.03], [0.08, H, W / 2 + 0.03, 0], [0.08, H, -W / 2 - 0.03, 0]].map(([a, b, x, y]) => new THREE.BoxGeometry(a, b, 0.09).translate(x, y, 0)));
    const silver = new THREE.MeshStandardMaterial({ color: 0xb9a6d8, roughness: 0.35, metalness: 0.2, emissive: colour, emissiveIntensity: 0.3 });
    const panels = places.map(() => { const group = new THREE.Group(); root.add(group); one(group, new THREE.PlaneGeometry(W, H), surface); one(group, frames, silver).castShadow = true; return group; });
    const beams = many(root, new THREE.CylinderGeometry(0.035, 0.09, 1, 8, 1, true).translate(0, 0.5, 0), light(colour, 0.9), PANELS), cores = many(root, new THREE.CylinderGeometry(0.012, 0.03, 1, 6, 1, true).translate(0, 0.5, 0), light(0xffffff, 1), PANELS);
    const shard = new THREE.BufferGeometry(); shard.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.62, 0, -0.3, -0.28, 0, 0.34, -0.5, 0, 0.02, -0.1, 0.04], 3)); shard.setIndex([0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 2, 1]); shard.computeVertexNormals();
    const COUNT = PANELS * COLS * ROWS, shards = many(root, shard, glass(0xb7a4e6, colour, { opacity: 0.92, side: THREE.DoubleSide, emissive: 0x2c1a55 }), COUNT, true);
    const BREAK = 174, heart = V(E, 1.15, 0), at = V(), way = V(), turn = new THREE.Quaternion(), loose = new THREE.Quaternion();
    return {
      room: 3.3, thuds: [...places.map(({ x, z }, i) => [100 + i * 4, x, z, 0.35]), [FIRST, E, 0, 0.8], [BREAK, E, -1, 0.6], [LAST, E + 0.3, 0, 1.8]],
      draw(t, s) {
        surface.uniforms.uTime.value = t; surface.uniforms.uCrack.value = ease(142, 172, t);
        const flash = t >= FIRST - 3 ? Math.max(1 - Math.abs(t - FIRST) / 16, 0) : 0;
        places.forEach(({ x, z, face }, i) => {
          const up = ease(82 + i * 4, 100 + i * 4, t), panel = panels[i];
          panel.visible = up > 0.01 && t < BREAK;
          panel.position.set(x, H / 2 + 0.08 - (1 - up) * (H + 0.3), z * s); panel.rotation.y = s > 0 ? face : Math.PI - face;
          if (flash > 0) { at.set(x, 1.5, z * s); way.subVectors(heart, at); const long = way.length(); turn.setFromUnitVectors(UP, way.normalize()); beams.put(i, at.x, at.y, at.z, turn, flash * 1.4, long, flash * 1.4); cores.put(i, at.x, at.y, at.z, turn, flash * 1.4, long, flash * 1.4); } else { beams.hide(i); cores.hide(i); }
        });
        beams.done(); cores.done();
        const gone = 1 - ease(222, 243, t);
        for (let i = 0; i < COUNT; i++) {
          if (t < BREAK || gone < 0.01) { shards.hide(i); continue; }
          const { x, z, face } = places[Math.floor(i / (COLS * ROWS))], c = (i % COLS) - (COLS - 1) / 2, r = (Math.floor(i / COLS) % ROWS) + 0.5, wide = c * (W / COLS) + between(i, -0.1, 0.1);
          at.set(x + Math.cos(face) * wide, r * (H / ROWS), (z - Math.sin(face) * wide) * s);
          const out = ease(BREAK, 188, t), fly = Math.pow(Math.min(Math.max((t - between(i + 0.3, 186, 190)) / (LAST - 188), 0), 1), 2);
          at.x += (x - E) * 0.22 * out + between(i + 0.4, -0.15, 0.15) * out; at.y += between(i + 0.5, 0, 0.5) * out; at.z += z * s * 0.2 * out;
          way.subVectors(heart, at); turn.setFromUnitVectors(UP, way.clone().normalize()); loose.copy(turned(i + t * 0.03, i * 2, t * 0.05 + i));
          if (t < LAST) at.addScaledVector(way, fly * between(i + 0.7, 0.86, 1));
          else { way.normalize().multiplyScalar(between(i + 0.6, 0.02, 0.1)); way.x += 0.045; way.y = Math.abs(way.y) + between(i + 0.8, 0, 0.05); at.set(...thrown(heart, way, t - LAST)); }
          loose.slerp(turn, t < LAST ? ease(178, 190, t) : Math.max(1 - (t - LAST) / 8, 0));
          const big = between(i + 0.9, 0.24, 0.5) * gone * (0.4 + 0.6 * ease(BREAK - 1, BREAK + 4, t));
          shards.put(i, at.x, at.y, at.z, loose, big * 0.7, big, big);
        }
        shards.done();
      },
    };
  },
};

// kind: the name of an ending above, or an animal from spirits.js. colour: the glow of this fighter.
export function createEnding(kind, colour) {
  if (!KINDS[kind]) return createSpirit(kind, colour);
  const root = new THREE.Group(), { room, thuds, draw, holds, chill, shocks = [] } = KINDS[kind](root, colour);
  root.visible = false;
  let was = 0, now = 0;
  return {
    root, room,
    get showing() { return root.visible; },
    // The enemy cannot move at all now (frozen).
    get holds() { return root.visible && Boolean(holds) && now >= holds[0] && now < holds[1]; },
    // A colour that lies over the enemy for a while: { colour, power }, or null.
    get chill() {
      if (!root.visible || !chill) return null;
      const power = holds ? ease(holds[0], holds[0] + 5, now) * (1 - ease(holds[1], holds[1] + 30, now)) * 1.5 : Math.max(...shocks.map((at) => (now >= at ? 1 - (now - at) / 26 : 0)), 0) * (Math.floor(now / 2) % 2 ? 0.8 : 1.6);
      return power > 0 ? { colour: chill, power } : null;
    },
    // The same as update() of an animal in spirits.js.
    update(t, { x, z, aimX, aimZ }, side, thud, ember) {
      root.visible = t !== null && t > 74 && t < END;
      if (!root.visible) { was = now = 0; return; }
      now = t;
      root.position.set(x, 0, z); root.rotation.y = Math.atan2(-aimZ, aimX);
      draw(t, side);
      const place = (ahead, beside) => [x + aimX * ahead - aimZ * beside * side, z + aimZ * ahead + aimX * beside * side];
      for (const [when, ahead, beside, power] of thuds) if (was && was < when && t >= when) thud(...place(ahead, beside), power);
      if (t !== was && t < 215) { const [ex, ez] = place(between(t, -0.5, 3), between(t + 0.5, -1.6, 0.8)); ember(ex, 0.2, ez); }
      was = t;
    },
  };
}
