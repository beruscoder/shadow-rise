// The Gatekeeper's mountain fortress at sunset. Only for looks: the fight never touches it.
// Everything is made here in code. Still things are joined into a few big shapes, because few shapes are fast to draw.
// Metres. North is -z: the gate and the sun. South is +z: the great hall. The fight is around the middle, and the camera can look in any direction.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REAL, SKY, kindOf, photoPlace, realMaterial } from './real.js';

// Numbers you can change.
export const fortress = {
  wind: 1,          // how hard the flags wave (0 = no wind)
  mist: 0.75,       // how thick the mist is (0 = none)
  clouds: 0.018,    // how fast the clouds move
  torchLight: 1.15, // how bright the torches make the stones around them
  dust: 200,        // specks floating in the light
  birds: 7,
};

const GATE = -14;             // how far away the gate is
const OPEN = 2.4, SPRING = 2.75; // half the width of the opening, and the height where its arch begins
// Fires: x, y, z, and whether it is a big bowl on the floor (true) or a torch on the wall.
const FIRES = [[-4.9, 1.5, -5.4, true], [4.9, 1.5, -5.4, true], [-3.75, 3.1, GATE + 1.35], [3.75, 3.1, GATE + 1.35], [-11.2, 1.5, -4.6, true], [11.3, 1.5, -5, true],
  [-4.9, 1.5, 6.3, true], [4.9, 1.5, 6.3, true], [-1.95, 2.75, 11.75], [1.95, 2.75, 11.75]];
const HALL = 12.7;            // where the front wall of the great hall stands
const SIDE = 13.3;            // where the side walls stand
const SUN = [0.004, 0.083];   // where the sun is in the sky (sideways, up)
const SUNLIGHT = new THREE.Vector3(-1.9, 3.5, -4.6); // where its light comes from
const HAZE = new THREE.Color(0xd98a5c);

// ---- numbers that look random but are the same every time
let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const between = (a, b) => a + (b - a) * random();
const grain = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(grain(i, j), grain(i + 1, j), a), THREE.MathUtils.lerp(grain(i, j + 1), grain(i + 1, j + 1), a), b);
}
const cloudy = (x, y, layers = 5) => { let sum = 0, size = 0.5; for (let i = 0; i < layers; i++) { sum += noise(x, y) * size; x = x * 2.03 + 7; y = y * 2.03 + 3; size /= 2; } return sum; };
const { smoothstep } = THREE.MathUtils;

// ---- pictures painted in code
function paint(wide, tall, draw, { repeat = false, colour = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = wide; canvas.height = tall;
  draw(canvas.getContext('2d'), wide, tall);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
// Sets every dot of a picture. shade(x, y) -> brightness or [r, g, b], 0 to 255. It repeats without a seam.
function dots(g, size, shade) {
  const image = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const c = shade(x, y), i = (x + y * size) * 4;
    image.data.set(Array.isArray(c) ? [...c, 255] : [c, c, c, 255], i);
  }
  g.putImageData(image, 0, 0);
}
const seamless = (size, scale, layers) => (x, y) => { // blends the picture with itself so the edges meet
  const u = x / size, v = y / size, f = (a, b) => cloudy(a * scale, b * scale, layers);
  return (f(u, v) * (1 - u) + f(u - 1, v) * u) * (1 - v) + (f(u, v - 1) * (1 - u) + f(u - 1, v - 1) * u) * v;
};

const stonePicture = () => paint(256, 256, (g, size) => {
  const big = seamless(size, 6, 5), fine = seamless(size, 40, 2);
  dots(g, size, (x, y) => { const pit = fine(x, y) > 0.56 ? -26 : 0; return 150 + big(x, y) * 110 + (fine(x, y) - 0.37) * 70 + pit; });
}, { repeat: true });

// Worn paving stones: 6 x 6 metres of floor, then it repeats.
const floorPicture = () => paint(1024, 1024, (g, size) => {
  const big = seamless(size, 5, 5), fine = seamless(size, 90, 2);
  g.fillStyle = '#3a2c2a'; g.fillRect(0, 0, size, size);
  const rows = 7, tall = size / rows;
  seed = 77;
  for (let r = 0; r < rows; r++) {
    let x = -between(20, 120); const first = x;
    while (x < size + first) {
      let wide = between(120, 250);
      if (size + first - x - wide < 90) wide = size + first - x;
      const tone = between(0.78, 1.08), warm = between(-6, 8), gap = between(3, 5.5), corner = between(4, 13);
      for (const shift of [0, size]) {
        const left = x + shift + gap, top = r * tall + gap, w = wide - gap * 2, h = tall - gap * 2;
        g.fillStyle = `rgb(${(126 + warm) * tone},${108 * tone},${(100 - warm) * tone})`;
        g.beginPath(); g.roundRect(left, top, w, h, corner); g.fill();
        g.strokeStyle = 'rgba(235,205,175,.24)'; g.lineWidth = 3; g.beginPath(); g.moveTo(left + corner, top + 2); g.lineTo(left + w - corner, top + 2); g.stroke(); // far edge catches the sun
        g.strokeStyle = 'rgba(20,10,14,.38)'; g.lineWidth = 5; g.beginPath(); g.moveTo(left + corner, top + h - 2); g.lineTo(left + w - corner, top + h - 2); g.stroke();
      }
      if (random() < 0.34) { // a crack
        let cx = x + wide * between(0.2, 0.8), cy = r * tall + 6; const end = cy + tall * between(0.5, 0.95);
        g.strokeStyle = 'rgba(28,16,18,.75)'; g.lineWidth = between(1.4, 2.8); g.beginPath(); g.moveTo(cx, cy);
        while (cy < end) { cx += between(-13, 13); cy += between(7, 19); g.lineTo(cx, cy); }
        g.stroke();
      }
      x += wide;
    }
  }
  const image = g.getImageData(0, 0, size, size), d = image.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (x + y * size) * 4, k = 0.62 + big(x, y) * 0.62 + (fine(x, y) - 0.37) * 0.5, sand = smoothstep(big((x + 400) % size, y), 0.5, 0.68) * 0.5;
    d[i] = d[i] * k * (1 - sand) + 150 * sand; d[i + 1] = d[i + 1] * k * (1 - sand) + 116 * sand; d[i + 2] = d[i + 2] * k * (1 - sand) + 92 * sand;
  }
  g.putImageData(image, 0, 0);
}, { repeat: true });

const softPicture = () => paint(128, 128, (g, s) => {
  const fade = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (let i = 0; i <= 10; i++) fade.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2})`);
  g.fillStyle = fade; g.fillRect(0, 0, s, s);
});
const flagPicture = () => paint(256, 512, (g, w, h) => {
  g.fillStyle = '#5e1420'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3d0c17'; g.fillRect(0, 0, w, 26); g.strokeStyle = '#a8772c'; g.lineWidth = 9; g.strokeRect(20, 34, w - 40, h - 20);
  g.translate(w / 2, 205); g.fillStyle = g.strokeStyle = '#bd8a35'; // a rising sun over a mountain
  for (let i = 0; i < 9; i++) { g.save(); g.rotate(((i - 4) / 4) * 1.35); g.beginPath(); g.moveTo(-6, -52); g.lineTo(0, -88); g.lineTo(6, -52); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0, 0, 42, Math.PI, 0); g.fill();
  g.beginPath(); g.moveTo(-72, 74); g.lineTo(-24, 14); g.lineTo(-4, 40); g.lineTo(20, 8); g.lineTo(72, 74); g.fill();
});

// ---- still shapes: every corner gets a colour and the amount of torch light that falls on it
const fireOn = (p, n) => {
  let light = 0;
  for (const [x, y, z] of FIRES) {
    const dx = x - p.x, dy = y + 0.2 - p.y, dz = z - p.z, far = Math.hypot(dx, dy, dz) || 1;
    light += Math.max((dx * n.x + dy * n.y + dz * n.z) / far * 0.8 + 0.2, 0) / (0.35 + far * far * 0.9);
  }
  return Math.min(light, 2.4);
};
// real: true for the look with photos. Then the pieces are sorted by what they are made of, because each photo is drawn on its own.
function builder(real) {
  const pieces = [], sorted = {}, p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  const meshes = (materialOf) => Object.entries(sorted).map(([kind, list]) => new THREE.Mesh(mergeGeometries(list), materialOf(kind)));
  const mesh = (material) => new THREE.Mesh(mergeGeometries(pieces), material);
  // worn: how far the corners move. ground: where the shade near the floor starts. glow: lit from inside, like a window.
  // kind: what it is made of. run: for round towers, where this stone is along the wall.
  function add(shape, colour, { worn = 0, tone = 1, ground = 0, glow, kind = glow ? 'plain' : kindOf(colour), run, uv: own } = {}) {
    if (real && kind === 'wall') worn = 0;
    const geometry = shape.index ? shape.toNonIndexed() : shape, place = geometry.attributes.position, moved = new Map();
    if (worn) for (let i = 0; i < place.count; i++) { // the same corner always moves the same way
      p.fromBufferAttribute(place, i); const key = `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
      if (!moved.has(key)) moved.set(key, [between(-worn, worn), between(-worn, worn), between(-worn, worn)]);
      const m = moved.get(key); place.setXYZ(i, p.x + m[0], p.y + m[1], p.z + m[2]);
    }
    if (worn || !geometry.attributes.normal) geometry.computeVertexNormals();
    const colours = [], fires = [], uv = [], look = geometry.attributes.normal, photo = real && kind !== 'plain';
    const flat = (i) => { // the place on the surface, in metres
      p.fromBufferAttribute(place, i); n.fromBufferAttribute(look, i);
      const [a, b, d] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      if (run && b < 0.5) return [run.at + (p.x - run.x) * run.dx + (p.z - run.z) * run.dz, p.y];
      return b > a && b > d ? [p.x, p.z] : a > d ? [p.z, p.y] : [p.x, p.y];
    };
    const pick = photo ? Math.floor(grain(place.getX(0) * 3.1, place.getY(0) * 5.3 + place.getZ(0)) * 97) : 0;
    if (photo) geometry.computeBoundingBox();
    const whole = geometry.boundingBox?.clone(), long = whole?.getSize(new THREE.Vector3()), upright = !long || long.y >= Math.max(long.x, long.z);
    for (let i = 0; i < place.count; i++) {
      p.fromBufferAttribute(place, i); n.fromBufferAttribute(look, i);
      const low = 0.62 + 0.38 * smoothstep(p.y - ground, 0, 1.1);
      if (photo) c.setScalar((0.72 + 0.56 * noise(p.x * 0.5 + 9, p.y * 0.6 + p.z * 0.5)) * low * (kind === 'wall' ? 1 : tone)); // the photo has the colour
      else c.set(colour).multiplyScalar(tone * low * (0.93 + 0.14 * grain(Math.round(p.x * 50), Math.round(p.y * 50))));
      colours.push(c.r, c.g, c.b); fires.push(glow ?? fireOn(p, n));
      if (photo) {
        if (own) { uv.push(own.getX(i), own.getY(i)); continue; }
        const [u, v] = flat(i);
        if (kind !== 'cut') uv.push(...photoPlace(kind, u, v, null, pick, upright));
        else if (shape.type === 'BoxGeometry') { // each side of a stone gets its own piece of the photo
          const all = [0, 1, 2, 3, 4, 5].map((k) => flat(i - (i % 6) + k)), us = all.map((s) => s[0]), vs = all.map((s) => s[1]);
          uv.push(...photoPlace(kind, u, v, [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)], pick + Math.floor(i / 6)));
        } else { // round stones: the photo goes around to the back and returns, so there is no seam
          p.fromBufferAttribute(place, i); n.fromBufferAttribute(look, i);
          const top = Math.abs(n.y) > 0.8, half = whole.getSize(new THREE.Vector3()).multiplyScalar(0.5), mid = whole.getCenter(new THREE.Vector3());
          uv.push(...photoPlace(kind, top ? p.x - mid.x : (Math.abs(Math.atan2(p.z - mid.z, p.x - mid.x)) / Math.PI) * 1.1, top ? p.z - mid.z : p.y, top ? [-half.x, -half.z, half.x, half.z] : [0, whole.min.y, 1.1, whole.max.y], pick));
        }
        continue;
      }
      const [a, b, d] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      uv.push(...(b > a && b > d ? [p.x, p.z] : a > d ? [p.z, p.y] : [p.x, p.y]).map((v) => v * 0.55));
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', place); out.setAttribute('normal', look);
    out.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    out.setAttribute('fire', new THREE.Float32BufferAttribute(fires, 1));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (real) (sorted[kind] ??= []).push(out); else pieces.push(out);
  }
  const STONES = [0x7d6a68, 0x86706a, 0x75676c, 0x8c766c];
  const block = (x, y, z, w, h, d, options = {}) => add(new THREE.BoxGeometry(w, h, d).rotateY(options.turn ?? 0).rotateZ(options.lean ?? 0).translate(x, y, z), options.colour ?? STONES[Math.floor(random() * 4)], { worn: 0.022, tone: between(0.72, 1.1), ...options });
  return { add, block, mesh, meshes, real };
}

// A wall of separate stones from x = a to b. top(x): its height; hole(y): half the width of an opening at that height.
// side: give an x to make the wall run towards us instead, from z = a to b. middle: where the opening is.
function wall({ block, real }, { a, b, z, thick, top, hole = () => 0, row = 0.4, side, middle = 0 }) {
  for (let y = 0, r = 0; y < 9; y += row, r++) {
    let x = a - (r % 2 ? 0.45 : 0);
    while (x < b) {
      const wide = between(0.62, 1.15), gap = hole(y + row / 2);
      let left = Math.max(x, a), right = Math.min(x + wide, b);
      x += wide;
      if (gap) { // keep the opening free
        const from = middle - gap, to = middle + gap;
        if (left < from && right > from) right = from; else if (left < to && right > to) left = to;
        else if (left >= from && right <= to) continue;
      }
      if (right - left < 0.09 || y + row * 0.6 > top((left + right) / 2)) continue;
      const shift = between(-0.035, 0.05), out = real ? 0 : shift, gap_ = real ? 0 : 0.022, kind = real ? 'wall' : undefined; // with photos, the stones and the gaps are in the picture
      const along = (left + right) / 2, long = right - left - gap_;
      if (side === undefined) block(along, y + row / 2, z + out, long, row - gap_, thick, { kind });
      else block(side + out, y + row / 2, along, thick, row - gap_, long, { kind });
    }
  }
}

function buildStones(real) {
  seed = 4242;
  // A stone of a round tower: x, z = the middle of the tower, r = how wide it is.
  const round = (x, z, angle, r) => (real ? { kind: 'wall', run: { at: angle * r, x: x + Math.cos(angle) * r, z: z + Math.sin(angle) * r, dx: -Math.sin(angle), dz: Math.cos(angle) } } : {});
  const b = builder(real), { add, block } = b;
  const arch = (more) => (y) => (y < SPRING ? OPEN + more : Math.sqrt(Math.max((OPEN + more) ** 2 - (y - SPRING) ** 2, 0)));

  // the gatehouse and its arch
  wall(b, { a: -4.7, b: 4.7, z: GATE, thick: 2, top: () => 6.1, hole: arch(0.42) });
  for (let i = 0; i < 17; i++) {
    const angle = ((i + 0.5) / 17) * Math.PI, middle = OPEN + 0.23 + (i === 8 ? 0.07 : 0);
    const stone = new THREE.BoxGeometry(0.47 + (i === 8 ? 0.16 : 0), (Math.PI * OPEN) / 17 + 0.055, 2.3).rotateZ(angle).translate(Math.cos(angle) * middle, SPRING + Math.sin(angle) * middle, GATE);
    add(stone, 0x94806f, { worn: 0.015, tone: between(0.85, 1.1) });
  }
  for (const s of [1, -1]) for (let y = 0; y < SPRING - 0.1; y += 0.55) block(s * (OPEN + 0.22), y + 0.275, GATE, 0.46, 0.53, 2.3, { colour: 0x94806f });
  for (let x = -4.6; x <= 4.6; x += 0.92) block(x, 6.16, GATE, 0.88, 0.18, 2.36, { colour: 0x8d7a70 });
  for (const x of [-4.2, -2.5, -0.85, 0.85, 2.5, 4.2]) if (x !== 2.5) block(x, 6.6, GATE + 0.7, 0.85, 0.74, 0.6);
  block(2.45, 6.42, GATE + 0.7, 0.8, 0.34, 0.6, { lean: 0.06 });

  // ruined walls and the two towers
  for (const s of [1, -1]) {
    const broken = (x) => 3.5 + 0.5 * Math.sin(x * 2.1 + s) - smoothstep(Math.abs(x), 6, 10) * (s > 0 ? 1.5 : 0.7) + (Math.floor(x / 0.9) % 2 ? 0.4 : 0);
    wall(b, { a: s > 0 ? 4.7 : -11.6, b: s > 0 ? 11.6 : -4.7, z: GATE + 0.2, thick: 1.3, top: broken, row: 0.44 });
    for (let y = 0; y < (s > 0 ? 5.2 : 7.2); y += 0.5) for (let i = 0; i < 12; i++) { // round tower
      const angle = ((i + (Math.round(y * 2) % 2) / 2) / 12) * Math.PI * 2;
      if (y > 4 && random() < (y - 3.6) * (s > 0 ? 0.5 : 0.12)) continue;
      block(s * 13 + Math.cos(angle) * 1.8, y + 0.25, GATE + 0.4 + Math.sin(angle) * 1.8, real ? 1.12 : 0.93, real ? 0.5 : 0.48, 0.6, { turn: Math.PI / 2 - angle, ...round(s * 13, GATE + 0.4, angle, 2.1) });
    }
  }

  // ---- left end: a wall with two open arches, and a shed with shields and spears
  const low = 1.05, bow = (y) => (y < 1.9 ? low : Math.sqrt(Math.max(low ** 2 - (y - 1.9) ** 2, 0)));
  for (const [a, c, end] of [[-12.2, -9.6, -7.2], [-7.2, -4.8, -2.4], [-2.4, 0, 2.4], [2.4, 4.8, 7.2], [7.2, 9.6, 12.2]]) {
    wall(b, { a, b: end, side: -SIDE, thick: 1, row: 0.42, middle: c, hole: bow, top: (z) => 4.1 + (Math.floor(z / 0.9) % 2 ? 0.42 : 0) - (z > 1 && z < 5 ? 1.1 : 0) });
    for (let i = 0; i < 9; i++) { const angle = ((i + 0.5) / 9) * Math.PI; add(new THREE.BoxGeometry(1.14, (Math.PI * low) / 9 + 0.04, 0.3).rotateX(-angle).translate(-SIDE, 1.9 + Math.sin(angle) * (low + 0.1), c + Math.cos(angle) * (low + 0.1)), 0x94806f, { worn: 0.012, tone: between(0.85, 1.1) }); }
  }
  for (const [x, z, h] of [[-11.9, -9.9, 2.3], [-8.1, -9.9, 2.3], [-11.9, -12.6, 3.1], [-8.1, -12.6, 3.1]]) add(new THREE.BoxGeometry(0.16, h, 0.16).translate(x, h / 2, z), 0x4b3022);
  for (let i = 0; i < 15; i++) add(new THREE.BoxGeometry(0.27, 0.05, 3.5).rotateX(0.29).translate(-12 + i * 0.285, 2.72 + between(-0.02, 0.02), -11.2 + between(-0.08, 0.08)), 0x5a3a26, { tone: between(0.6, 1.1) });
  for (const y of [0.75, 1.65]) add(new THREE.BoxGeometry(3.4, 0.09, 0.09).translate(-10, y, -11.7), 0x4b3022);
  for (let i = 0; i < 6; i++) { const x = -11.4 + i * 0.33; add(new THREE.CylinderGeometry(0.018, 0.022, 2.1, 5).rotateX(-0.14).translate(x, 1.05, -11.52), 0x6a4a30); add(new THREE.ConeGeometry(0.05, 0.3, 4).rotateX(-0.14).translate(x, 2.2, -11.68), 0x8b8a98); }
  for (const [x, y, c] of [[-9.15, 1.35, 0x6e2a24], [-8.55, 0.85, 0x2d4a66]]) { add(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 18).rotateX(Math.PI / 2 - 0.12).translate(x, y, -11.5), c); add(new THREE.TorusGeometry(0.38, 0.03, 5, 20).rotateX(-0.12).translate(x, y, -11.48), 0x8b8a98); add(new THREE.SphereGeometry(0.1, 8, 6).translate(x, y, -11.46), 0x8b8a98); }

  // ---- right end: a broken wall, and an old tree growing between the stones
  wall(b, { a: -12.2, b: 12.2, side: SIDE, thick: 1.1, row: 0.44, top: (z) => 2.6 + 1.5 * noise(z * 0.55 + 4, 2) + (z < -9 ? 1 : 0) - 1.7 * smoothstep(z, -5.4, -4.6) * (1 - smoothstep(z, -3.2, -2.2)) });
  const branch = (from, way, long, thick, more) => {
    const to = from.clone().addScaledVector(way, long), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
    add(new THREE.CylinderGeometry(thick * 0.66, thick, long * 1.04, more > 2 ? 8 : 5, 1, true).applyQuaternion(turn).translate(...from.clone().lerp(to, 0.5).toArray()), 0x4a3834, { ground: -1 });
    if (!more) { for (let i = 0; i < 9; i++) { const p = to.clone().add(new THREE.Vector3(between(-0.45, 0.45), between(-0.35, 0.3), between(-0.4, 0.4))), s = between(0.05, 0.1); add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([p.x - s, p.y, p.z, p.x + s, p.y - s * 0.4, p.z + s, p.x, p.y + s * 1.3, p.z], 3)), random() < 0.6 ? 0xa8452a : 0xc07a34, { tone: between(0.7, 1.2), ground: -5 }); } return; }
    for (let i = 0; i < (more > 2 ? 3 : 2) + (random() < 0.4 ? 1 : 0); i++) branch(to, way.clone().add(new THREE.Vector3(between(-0.85, 0.85), between(-0.15, 0.45), between(-0.6, 0.6))).normalize(), long * between(0.62, 0.8), thick * 0.62, more - 1);
  };
  branch(new THREE.Vector3(9, -0.1, -11.3), new THREE.Vector3(-0.12, 1, 0.08).normalize(), 2, 0.34, 4);
  for (let i = 0; i < 9; i++) { const angle = (i / 9) * Math.PI * 2; block(9 + Math.cos(angle) * 1.15, 0.17, -11.3 + Math.sin(angle) * 1.15, 0.78, 0.36, 0.34, { turn: Math.PI / 2 - angle }); }

  // low steps that mark both ends of the fight
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) for (let z = -4.1; z < 4.6; z += 0.98) block(s * (11.2 + i * 0.55), 0.08 + i * 0.13, z, 0.6, 0.16 + i * 0.1, 0.95, { ground: -1 });

  // ---- south: the great hall, with steps, tall columns, a closed door and lit windows
  const door = (y) => (y < 2.6 ? 1.35 : Math.sqrt(Math.max(1.35 ** 2 - (y - 2.6) ** 2, 0)));
  wall(b, { a: -8, b: 8, z: HALL, thick: 1.2, row: 0.44, top: (x) => 6.2 + Math.max(2.2 - Math.abs(x) * 0.42, 0), hole: door });
  for (let i = 0; i < 11; i++) { const angle = ((i + 0.5) / 11) * Math.PI; add(new THREE.BoxGeometry(0.34, (Math.PI * 1.35) / 11 + 0.05, 1.4).rotateZ(angle).translate(Math.cos(angle) * 1.5, 2.6 + Math.sin(angle) * 1.5, HALL), 0x94806f, { worn: 0.012, tone: between(0.85, 1.1) }); }
  for (let i = 0; i < 8; i++) { const x = -1.18 + i * 0.337, tall = 2.6 + Math.sqrt(Math.max(1.35 ** 2 - x * x, 0)); add(new THREE.BoxGeometry(0.325, tall, 0.12).translate(x, tall / 2 + 0.2, HALL - 0.2), 0x5a3a26, { tone: between(0.75, 1.1) }); }
  for (const y of [0.9, 1.9, 2.9]) { add(new THREE.BoxGeometry(2.6, 0.12, 0.08).translate(0, y, HALL - 0.3), 0x37343c); for (let i = 0; i < 8; i++) add(new THREE.OctahedronGeometry(0.055).translate(-1.18 + i * 0.337, y, HALL - 0.35), 0x6d6a74); }
  for (const s of [1, -1]) {
    add(new THREE.TorusGeometry(0.13, 0.025, 5, 14).translate(s * 0.22, 1.45, HALL - 0.32), 0x9a7a3c);
    for (const x of [3.05, 6.95]) { // narrow windows with a warm light behind them
      add(new THREE.BoxGeometry(0.42, 1.5, 0.06).translate(s * x, 3.9, HALL - 0.67), 0xffb45c, { glow: 1.5, ground: -9 });
      for (const [w, h, dx, dy] of [[0.12, 1.72, 0.27, 0], [0.12, 1.72, -0.27, 0], [0.8, 0.16, 0, 0.84], [0.8, 0.16, 0, -0.84]]) add(new THREE.BoxGeometry(w, h, 0.18).translate(s * x + dx, 3.9 + dy, HALL - 0.69), 0x94806f, { worn: 0.01 });
      add(new THREE.BoxGeometry(0.035, 1.5, 0.05).translate(s * x, 3.9, HALL - 0.72), 0x2f2b33); add(new THREE.BoxGeometry(0.42, 0.035, 0.05).translate(s * x, 3.95, HALL - 0.72), 0x2f2b33);
    }
    wall(b, { a: s > 0 ? 8 : -13, b: s > 0 ? 13 : -8, z: HALL + 0.1, thick: 1.1, row: 0.44, top: (x) => 3.7 + (Math.floor(x / 0.9) % 2 ? 0.42 : 0) - (s > 0 ? 0 : 1.2 * noise(x * 0.8, 5)) });
    for (let y = 0; y < 5.6; y += 0.5) for (let i = 0; i < 12; i++) { // corner towers
      const angle = ((i + (Math.round(y * 2) % 2) / 2) / 12) * Math.PI * 2;
      if (y > 4 && random() < (y - 3.6) * 0.22) continue;
      block(s * 13.2 + Math.cos(angle) * 1.6, y + 0.25, HALL + 0.3 + Math.sin(angle) * 1.6, real ? 1.01 : 0.83, real ? 0.5 : 0.48, 0.55, { turn: Math.PI / 2 - angle, ...round(s * 13.2, HALL + 0.3, angle, 1.9) });
    }
  }
  for (let i = 0; i < 3; i++) for (let x = -7.2; x < 7; x += 1.2) block(x + 0.6, 0.07 + i * 0.14, 8.9 + i * 0.5, 1.17, 0.14, 0.56, { ground: -1 });
  for (let z = 10.45; z < 12.2; z += 0.86) for (let x = -7.2; x < 7; x += 1.2) block(x + 0.6, 0.21, z, 1.17, 0.42, 0.84, { ground: -1 });
  for (let x = -6.9; x < 6.8; x += 1.38) for (const [y, h, d] of [[5.02, 0.34, 0.95], [5.32, 0.24, 1.15]]) block(x + 0.69, y, 10.6, 1.36, h, d, { colour: 0x94806f, ground: -9 }); // the beam over the columns
  for (const x of [-6.2, -2.3, 2.3, 6.2]) add(new THREE.BoxGeometry(0.26, 0.26, 1.8).translate(x, 4.98, 11.6), 0x4b3022, { ground: -9 });

  // steps up to the gate
  for (let i = 0; i < 3; i++) for (let x = -3.4 + i * 0.2; x < 3.3 - i * 0.2; x += 1.13) block(x + 0.56, 0.07 + i * 0.14, GATE + 2.5 - i * 0.5, 1.1, 0.14, 0.56, { ground: -1 });
  for (let x = -2.2; x < 2.3; x += 1.1) block(x + 0.05, 0.21, GATE + 0.2, 1.08, 0.42, 2.7, { ground: -1 });

  // pillars in two rows: some whole, some broken
  const pillar = (x, z, tall, whole) => {
    block(x, 0.14, z, 1.15, 0.28, 1.15); block(x, 0.38, z, 0.94, 0.2, 0.94);
    let y = 0.48;
    while (y < tall) {
      const h = Math.min(between(0.55, 0.85), tall - y + 0.12), r = 0.355 - y * 0.012;
      const drum = new THREE.CylinderGeometry(r - 0.008, r, h - 0.02, 14, 1).toNonIndexed();
      const place = drum.attributes.position; // shallow grooves, and an uneven broken top
      for (let i = 0; i < place.count; i++) { const px = place.getX(i), pz = place.getZ(i), a = Math.round((Math.atan2(pz, px) / Math.PI) * 7); if (a % 2) place.setXYZ(i, px * 0.9, place.getY(i), pz * 0.9); if (!whole && y + h >= tall && place.getY(i) > 0) place.setY(i, place.getY(i) - grain(a, x) * 0.5); }
      drum.computeVertexNormals();
      add(drum.translate(x + between(-0.012, 0.012), y + h / 2, z), 0x8f7d74, { tone: between(0.85, 1.08) });
      y += h;
    }
    if (whole) { block(x, y + 0.08, z, 0.86, 0.18, 0.86, { colour: 0x94806f }); block(x, y + 0.28, z, 1.08, 0.22, 1.08, { colour: 0x94806f }); }
  };
  for (const [x, z, tall, whole] of [...PILLARS, ...COLUMNS]) pillar(x, z, tall, whole);
  // a fallen drum and rubble
  for (const [x, z, turn] of [[6.6, -5.9, 0.5], [-8.4, -5.2, 1.9], [8.7, -9.3, 2.6]]) add(new THREE.CylinderGeometry(0.34, 0.35, 0.9, 12).rotateZ(Math.PI / 2).rotateY(turn).translate(x, 0.33, z), 0x86746c);
  for (let i = 0; i < 110; i++) {
    const s = random() < 0.5 ? -1 : 1, south = i >= 70, x = s * (south ? between(6.8, 12.4) : between(4.2, 12)), z = south ? between(5.4, 11.8) : between(-12.8, -4.6), size = between(0.07, 0.3);
    if (Math.abs(x) < 6 && z > -7 || (south && z > 8.4 && Math.abs(x) < 7.8)) continue;
    block(x, size * 0.3, z, size * between(1, 1.7), size, size * between(0.9, 1.4), { turn: between(0, 3), lean: between(-0.4, 0.4), worn: size * 0.14 });
  }

  // fire bowls near the fight, and torch holders on the gate
  FIRES.forEach(([x, y, z, bowl]) => {
    if (bowl) {
      block(x, 0.12, z, 0.62, 0.24, 0.62); add(new THREE.CylinderGeometry(0.1, 0.17, 0.92, 8).translate(x, 0.7, z), 0x5c5052);
      add(new THREE.LatheGeometry([[0.05, 0], [0.2, 0.05], [0.33, 0.17], [0.37, 0.3], [0.32, 0.3], [0.2, 0.2]].map(([r, h]) => new THREE.Vector2(r, h)), 14).translate(x, 1.14, z), 0x4a3b38);
      for (let k = 0; k < 7; k++) add(new THREE.SphereGeometry(0.09, 5, 4).translate(x + Math.cos(k * 0.9) * 0.16, 1.4, z + Math.sin(k * 0.9) * 0.16), 0x1c1012);
    } else {
      add(new THREE.CylinderGeometry(0.045, 0.03, 0.6, 6).rotateX(z < 0 ? 0.35 : -0.35).translate(x, y - 0.3, z + (z < 0 ? -0.1 : 0.1)), 0x3a2a22);
      add(new THREE.TorusGeometry(0.075, 0.02, 5, 10).rotateX(Math.PI / 2 + (z < 0 ? 0.35 : -0.35)).translate(x, y - 0.12, z + (z < 0 ? -0.04 : 0.04)), 0x55505a);
    }
  });

  // two wooden doors standing open, and the iron gate pulled up under the arch
  for (const s of [1, -1]) {
    const door = [];
    for (let i = 0; i < 6; i++) door.push([new THREE.BoxGeometry(0.385, 2.9 + 0.35 * Math.sin((i + 0.5) / 6 * 1.4), 0.1).translate(0.2 + i * 0.4, 1.5 + 0.17 * Math.sin((i + 0.5) / 6 * 1.4), 0), 0x5a3a26, between(0.75, 1.1)]);
    for (const y of [0.6, 1.5, 2.4]) { door.push([new THREE.BoxGeometry(2.4, 0.12, 0.15).translate(1.2, y, 0), 0x37343c, 1]); for (let i = 0; i < 6; i++) door.push([new THREE.OctahedronGeometry(0.055).translate(0.2 + i * 0.4, y, 0.09), 0x6d6a74, 1]); }
    for (const [shape, colour, tone] of door) { if (s < 0) shape.scale(-1, 1, 1); if (s < 0) { const f = shape.index; if (f) for (let i = 0; i < f.count; i += 3) { const k = f.getX(i); f.setX(i, f.getX(i + 1)); f.setX(i + 1, k); } } add(shape.rotateY(-s * 0.95).translate(s * OPEN, 0.4, GATE + 1.15), colour, { tone }); }
  }
  for (let x = -2; x <= 2.01; x += 0.4) {
    const top = SPRING + Math.sqrt(OPEN ** 2 - x * x), low = 3.75;
    if (top > low) { add(new THREE.BoxGeometry(0.075, top - low, 0.075).translate(x, (top + low) / 2, GATE + 0.3), 0x2f2b33); add(new THREE.ConeGeometry(0.07, 0.24, 4).rotateX(Math.PI).translate(x, low - 0.1, GATE + 0.3), 0x2f2b33); }
  }
  for (const y of [3.95, 4.45]) { const half = Math.sqrt(OPEN ** 2 - (y - SPRING) ** 2); add(new THREE.BoxGeometry(half * 2, 0.075, 0.09).translate(0, y, GATE + 0.3), 0x2f2b33); }

  // dry grass where stone meets ground
  for (let i = 0; i < 520; i++) {
    const s = random() < 0.5 ? -1 : 1, nearPillar = random() < 0.5, [px, pz] = PILLARS[Math.floor(random() * PILLARS.length)];
    const x = nearPillar ? px + between(-0.85, 0.85) : s * between(3.6, 12), z = nearPillar ? pz + between(0.35, 0.8) : GATE + between(0.95, 1.5), h = between(0.12, 0.38), lean = between(-0.14, 0.14);
    add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x - 0.015, 0, z, x + 0.015, 0, z, x + lean, h, z + 0.05], 3)), random() < 0.5 ? 0x8a7340 : 0x5f5a34, { tone: between(0.8, 1.3), ground: -0.5 });
  }
  return b;
}
const PILLARS = [[-6.7, -6.9, 4.1, true], [6.9, -7.2, 2.5, false], [-10.2, -8.6, 2.0, false], [10.4, -8.4, 4.3, true], [-5.9, -10.6, 3.3, false], [6.1, -10.7, 4.0, true],
  [-7.4, 7.3, 2.2, false], [7.3, 7.1, 3.9, true], [-10.5, 6.2, 4.1, true], [10.6, 8.4, 1.7, false]];
// Scanned rocks: x, z, size, and which way they are turned.
const ROCKS = [[-8.9, -11.4, 0.75, 0.4], [7.9, -12.3, 0.6, 2.2], [11.7, -7.1, 0.9, 1.2], [-11.9, 3.2, 0.7, 1.7], [12, 4.4, 0.6, 4.4], [-9.2, 8.6, 0.5, 3.1], [4.3, -12.4, 0.33, 5.2]];
const COLUMNS = [-6.2, -2.3, 2.3, 6.2].map((x) => [x, 10.6, 4.35, true]); // in front of the hall

// ---- far away: rings of real mountains all around, and pine trees behind the walls
// round: how far away the ring is. valley: how wide the gap is that the sun stands in.
function mountains({ round, deep, tall, low, haze, start, valley, snow, across }) {
  const ACROSS = across, wide = round * Math.PI * 2, DEEP = 14, position = [], index = [], colour = [], c = new THREE.Color(), rock = new THREE.Color(0x4d3346), lit = new THREE.Color(0xc4705a), white = new THREE.Color(0xf0b79c), dark = new THREE.Color(0x35253a);
  const shape = (x, v) => {
    const far = x / tall; let ridge = 0, size = 0.55, f = 1.1;
    for (let i = 0; i < 6; i++) { ridge += (1 - Math.abs(noise(far * f + start, v * f * 0.9 + start * 3 + i * 9) * 2 - 1)) ** 1.6 * size; f *= 2.07; size *= 0.47; }
    return low + tall * ridge * Math.sin(Math.PI * Math.min(v * 0.86 + 0.02, 1)) ** 0.85 * (0.2 + 0.8 * smoothstep(Math.abs(x + valley * 0.12), valley * 0.15, valley));
  };
  const height = (x, v) => { // where the ends of the ring meet, one melts into the other
    const part = 0.5 * smoothstep(Math.abs(x) / wide, 0.4, 0.5);
    return part ? shape(x, v) * (1 - part) + shape(x - Math.sign(x) * wide, v) * part : shape(x, v);
  };
  for (let j = 0; j <= DEEP; j++) for (let i = 0; i <= ACROSS; i++) {
    const x = (i / ACROSS - 0.5) * wide, v = j / DEEP, angle = x / round, far = round - deep * (0.5 - v);
    position.push(Math.sin(angle) * far, height(x, v), -Math.cos(angle) * far);
  }
  for (let j = 0; j < DEEP; j++) for (let i = 0; i < ACROSS; i++) { const a = i + j * (ACROSS + 1), b = a + ACROSS + 1; index.push(a, a + 1, b + 1, a, b + 1, b); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
  const n = geometry.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    const x = position[i * 3], y = position[i * 3 + 1], up = (y - low) / tall, north = smoothstep(-position[i * 3 + 2] / round, -0.1, 0.7);
    const toSun = Math.hypot(x, round * 1.3 + position[i * 3 + 2]) || 1, sunny = (-x * n.getX(i) - (round * 1.3 + position[i * 3 + 2]) * n.getZ(i)) / toSun;
    const side = THREE.MathUtils.lerp(sunny, -Math.sign(x) * n.getX(i), north); // slopes facing the sun are lit
    const light = smoothstep(side * 0.9 + n.getY(i) * 0.35 - n.getZ(i) * 0.25, 0.05, 0.85);
    c.copy(dark).lerp(rock, smoothstep(up, 0, 0.5)).lerp(lit, light * 0.75);
    if (snow) c.lerp(white, smoothstep(up + noise(x * 0.4, y * 0.6) * 0.18, 0.62, 0.8) * (0.3 + light * 0.6) * snow);
    c.lerp(HAZE, Math.min(haze + (1 - smoothstep(up, 0.02, 0.5)) * 0.55, 1));
    colour.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  return geometry;
}
function pines(real) {
  seed = 99;
  const shapes = [], c = new THREE.Color();
  for (let t = 0; t < 92; t++) {
    const south = t >= 66, beside = t >= 38 && !south, x = (t % 2 ? 1 : -1) * (beside ? between(17, 27) : south ? between(0, 34) : between(3.6, 34)), z = beside ? between(-15, 14) : south ? between(19, 34) : between(-34, -19), tall = between(4.2, 7) + Math.abs(x) * 0.06, haze = smoothstep(Math.abs(z), 17, 50) * 0.7;
    if (real) { // a trunk with rings of thin branches that hang down
      const spots = [], colours = [], point = (px, py, pz, light) => { spots.push(x + px, py - 1.6, z + pz); c.set(0x20241c).lerp(new THREE.Color(0x6a4a30), light).lerp(HAZE, Math.min(haze + (1 - smoothstep(py - 1.6, -1, 2.5)) * 0.3, 1)); colours.push(c.r, c.g, c.b); };
      for (const a of [0, 2.1, 4.2]) { point(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09, 0.3); point(Math.cos(a + 2.1) * 0.09, 0, Math.sin(a + 2.1) * 0.09, 0.3); point(0, tall, 0, 0.1); }
      for (let ring = 0; ring < 24; ring++) {
        const up = ring / 24, y = tall * (0.13 + up * 0.85), reach = tall * 0.2 * (1 - up) ** 0.8 + 0.08;
        for (let b = 0; b < 8; b++) {
          const way = (b / 8) * Math.PI * 2 + ring * 1.9 + between(-0.3, 0.3), far = reach * between(0.6, 1.12), droop = far * between(0.25, 0.6), wide = far * 0.17 + 0.03, dx = Math.cos(way), dz = Math.sin(way), light = between(0, 0.35);
          for (const side of [1, -1]) { point(0, y + 0.05, 0, 0); point(dx * far * 0.62 - dz * wide * side, y - droop * 0.75, dz * far * 0.62 + dx * wide * side, light); point(dx * far, y - droop * 0.7, dz * far, light); }
        }
      }
      shapes.push(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)).setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)));
      continue;
    }
    for (let k = 0; k < 7; k++) {
      const cone = new THREE.ConeGeometry(tall * 0.2 * (1 - k / 8.2), tall * 0.24, 7, 1, true).toNonIndexed().rotateY(k * 1.3), place = cone.attributes.position, colour = [];
      for (let i = 0; i < place.count; i++) if (place.getY(i) < 0) place.setY(i, place.getY(i) - grain(i, k + t) * tall * 0.05);
      cone.translate(x, -1.6 + tall * (0.16 + k * 0.118), z);
      for (let i = 0; i < place.count; i++) { c.set(0x2a2530).lerp(new THREE.Color(0x6a4038), grain(i, k) * 0.35).lerp(HAZE, Math.min(haze + (1 - smoothstep(place.getY(i), -1, 2.5)) * 0.35, 1)); colour.push(c.r, c.g, c.b); }
      cone.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); cone.deleteAttribute('normal'); cone.deleteAttribute('uv');
      shapes.push(cone);
    }
  }
  return mergeGeometries(shapes);
}

// real: the photos from real.js, or null for the look that is made only in code.
export function createFortress(scene, real = null) {
  // cut: things closer to the camera than this many metres are left out, so a wall never hides the fight.
  const cut = { value: 0 }, CUT = `if (vNear < uCut + 0.9 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > (vNear - uCut) / 0.9) discard;`;
  const time = { value: 0 }, dim = { value: 1 }, flicker = { value: 1 };

  // ---- light on the fighters and the stones
  const sun = new THREE.DirectionalLight(0xffb066, 5); // behind the fighters: bright edges, long shadows
  sun.position.copy(SUNLIGHT); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 4.2, bottom: -4.2, near: 0.5, far: 18 });
  sun.shadow.normalBias = 0.02;
  const front = new THREE.DirectionalLight(0x9fb4ff, 1.5); front.position.set(3, 3, 5);
  scene.add(sun, sun.target, front, new THREE.HemisphereLight(0xffb48a, 0x2a1420, 0.9));

  // Adds torch light, haze that grows with distance, and the dimming when a fighter burns.
  const inAir = (material, { fire = false, haze = 0.5, hides = false, dirt } = {}) => {
    material.onBeforeCompile = (shader) => {
      if (real && fire) material.defines = { ...material.defines, RELIEF: '(ambientOcclusion * clamp(1.0 + 1.5 * dot(normal - nonPerturbedNormal, vec3(0.35, 0.85, 0.2)), 0.25, 1.9))' };
      Object.assign(shader.uniforms, { uTime: time, uDim: dim, uFlicker: flicker, uHaze: { value: HAZE }, uCut: cut });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${fire ? 'attribute float fire;' : ''} varying float vFire, vNear; varying vec3 vPlace;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFire = ${fire ? 'fire' : '0.0'}; vPlace = position;`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvNear = -mvPosition.z;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDim, uFlicker, uCut; uniform vec3 uHaze; varying float vFire, vNear; varying vec3 vPlace;')
        .replace('#include <clipping_planes_fragment>', hides ? CUT : '')
        .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * vec3(1.0, 0.36, 0.1) * vFire * uFlicker${real && fire ? ' * RELIEF' : ''};
          ${real && fire ? 'outgoingLight *= mix(1.0, ambientOcclusion, 0.75); outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1))), outgoingLight, 1.12);' : ''}
          float far = smoothstep(4.0, 23.0, length(vPlace.xz));
          outgoingLight = mix(outgoingLight, uHaze * 0.8, far * ${haze.toFixed(2)} * (0.55 + 0.45 * exp(-max(vPlace.y, 0.0) * 0.6)));
          outgoingLight *= uDim;
          #include <opaque_fragment>`);
      if (dirt) { // sand and dirt lie over the paving in big patches, so you never see the photo repeat
        shader.uniforms.uDirt = { value: dirt };
        shader.fragmentShader = shader.fragmentShader.replace('uniform vec3 uHaze;', 'uniform vec3 uHaze; uniform sampler2D uDirt;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            float patch_ = texture2D(uDirt, vPlace.xz * 0.043).r * 0.62 + texture2D(uDirt, vPlace.zx * 0.19).r * 0.38;
            float sand = smoothstep(0.47, 0.63, patch_ + 0.25 * (0.3 - dot(diffuseColor.rgb, vec3(0.33))));
            diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.0, 0.86, 0.76) * (0.3 + 1.4 * patch_), vec3(0.2, 0.135, 0.095) * (0.5 + patch_), sand * 0.42);`);
      }
    };
    return material;
  };

  const cloudPicture = paint(256, 256, (g, size) => { const f = seamless(size, 4, 6); dots(g, size, (x, y) => f(x, y) * 255); }, { repeat: true, colour: false });
  if (real) for (const stones of buildStones(true).meshes((kind) => inAir(kind === 'plain' ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : realMaterial(real, kind), { fire: kind !== 'plain', haze: 0.12, hides: true }))) scene.add(stones);
  else scene.add(buildStones().mesh(inAir(new THREE.MeshLambertMaterial({ vertexColors: true, map: stonePicture() }), { fire: true, haze: 0.24, hides: true })));

  const ground = new THREE.PlaneGeometry(92, 92, 92, 92).rotateX(-Math.PI / 2).translate(0, 0, 0);
  const spots = ground.attributes.position, fires = [], uv = [], up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3();
  for (let i = 0; i < spots.count; i++) { at.fromBufferAttribute(spots, i); fires.push(fireOn(at, up) * 0.9); uv.push(at.x / (real ? REAL.floor : 6), -at.z / (real ? REAL.floor : 6)); }
  ground.setAttribute('fire', new THREE.Float32BufferAttribute(fires, 1)); ground.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const floor = new THREE.Mesh(ground, inAir(real ? realMaterial(real, 'floor') : new THREE.MeshLambertMaterial({ map: floorPicture() }), { fire: true, haze: real ? 0.26 : 0.4, dirt: real && cloudPicture }));
  floor.receiveShadow = true;
  scene.add(floor);
  if (real) { // scanned rocks: they lie where the walls have crumbled
    const rocks = builder(true), scan = new THREE.BufferGeometry().setIndex(real.shape.index);
    scan.setAttribute('position', new THREE.Float32BufferAttribute(real.shape.position, 3)); scan.setAttribute('uv', new THREE.Float32BufferAttribute(real.shape.uv, 2));
    scan.computeVertexNormals();
    for (const [x, z, size, turn] of ROCKS) { const one = scan.clone().scale(size, size, size).rotateY(turn).translate(x, -0.06, z).toNonIndexed(); rocks.add(one, 0xffffff, { kind: 'rock', uv: one.attributes.uv }); }
    for (const mesh of rocks.meshes((kind) => inAir(realMaterial(real, kind), { fire: true, haze: 0.12, hides: true }))) scene.add(mesh);
  }

  // ---- soft flat patches on the floor: long shadows, the shine through the gate, and a worn ring around the fight
  const soft = softPicture();
  const patch = (list, material, order) => {
    const shape = mergeGeometries(list.map(([x, z, wide, long, turn = 0, y = 0.006]) => new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2).rotateY(turn).translate(x, y, z)));
    const mesh = new THREE.Mesh(shape, material); mesh.renderOrder = order; scene.add(mesh); return material;
  };
  const lean = Math.atan2(-SUNLIGHT.x, -SUNLIGHT.z), length = Math.hypot(SUNLIGHT.x, SUNLIGHT.z) / SUNLIGHT.y;
  patch([
    ...PILLARS.flatMap(([x, z, tall]) => { const long = tall * length; return [[x + Math.sin(lean) * long * 0.45, z + Math.cos(lean) * long * 0.45, 1.25, long * 1.35, lean], [x, z, 2.3, 2.3]]; }),
    ...FIRES.filter((f) => f[3]).map(([x, , z]) => [x, z, 1.5, 1.5]), [0, GATE + 1.6, 26, 3.2], [0, 8.5, 17, 1.6], [-10.5, HALL - 1, 6, 3], [10.5, HALL - 1, 6, 3], [-8.4, GATE + 3.4, 9, 5], [8.4, GATE + 3.4, 9, 5],
  ], new THREE.MeshBasicMaterial({ map: soft, color: 0x1a0c14, transparent: true, opacity: 0.8, depthWrite: false }), 1);
  const shine = patch([[0.9, GATE + 8.5, 7, 17, lean * 0.35, 0.012]], new THREE.MeshBasicMaterial({ map: soft, color: 0xff9a4a, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }), 2);
  for (const [radius, wide] of [[5.5, 0.09], [5.2, 0.035], [2.3, 0.05]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + wide, 72).rotateX(-Math.PI / 2).translate(0, 0.008, 0), new THREE.MeshBasicMaterial({ color: 0x1d0f14, transparent: true, opacity: 0.5, depthWrite: false }));
    ring.renderOrder = 1; scene.add(ring);
  }

  // ---- mountains and trees never change, so their light is painted on
  const farLook = new THREE.MeshBasicMaterial({ vertexColors: true, side: real ? THREE.DoubleSide : THREE.FrontSide });
  const land = new THREE.Mesh(mergeGeometries([
    mountains({ round: 62, deep: 34, across: 420, tall: 15, low: -7, haze: 0.04, start: 3.3, valley: 20, snow: 0 }),
    mountains({ round: 125, deep: 60, across: 480, tall: 34, low: -10, haze: 0.2, start: 8.1, valley: 34, snow: 0.7 }),
    mountains({ round: 230, deep: 90, across: 480, tall: 66, low: -14, haze: 0.42, start: 14.7, valley: 62, snow: 1 }),
  ].map((g) => { g.deleteAttribute('normal'); return g.toNonIndexed(); }).concat(pines(real))), farLook);
  land.frustumCulled = false;
  scene.add(land);

  // ---- the sky fills whatever is left, so it is drawn last and costs little
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uTime: time, uDim: dim, uClouds: { value: cloudPicture }, uSun: { value: new THREE.Vector2(...SUN) }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() }, uSpeed: { value: fortress.clouds } },
    vertexShader: `uniform vec3 uRight, uUp, uAhead; varying vec3 vRay; // the direction we look in at this dot of the picture
      void main() { vRay = uAhead + uRight * position.x + uUp * position.y; gl_Position = vec4(position.xy, 0.99999, 1.0); }`,
    fragmentShader: `uniform sampler2D uClouds; uniform vec2 uSun; uniform float uTime, uDim, uSpeed; varying vec3 vRay;
      void main() {
        vec2 flat_ = vRay.xz / max(length(vRay.xz), 0.001);
        vec2 vWay = vec2(atan(flat_.x, -flat_.y), vRay.y / max(length(vRay.xz), 0.001)); // how far round from the sun, and how high
        float h = clamp(vWay.y, 0.0, 0.5), back = smoothstep(0.5, 2.6, abs(vWay.x));
        vec3 c = mix(vec3(1.0, 0.56, 0.24), vec3(0.72, 0.2, 0.13), smoothstep(0.02, 0.15, h));
        c = mix(c, vec3(0.2, 0.065, 0.13), smoothstep(0.12, 0.34, h));
        c = mix(c, c * vec3(0.66, 0.72, 1.15) + vec3(0.02, 0.015, 0.05), back); // cooler, away from the sun
        vec2 gap = vWay - uSun; float d = length(gap);
        c += vec3(1.0, 0.5, 0.18) * (0.5 * exp(-d * 9.0) + 0.55 * exp(-d * 26.0));
        vec2 p = flat_ * 0.95 / (0.18 + h); // clouds get smaller towards the horizon
        float a = texture2D(uClouds, p * 0.42 + vec2(uTime * uSpeed, 0.0)).r, b = texture2D(uClouds, p * vec2(0.9, 1.3) + vec2(uTime * uSpeed * 1.7, 0.3)).r;
        float cloud = smoothstep(0.47, 0.72, a * 0.65 + b * 0.42) * smoothstep(0.02, 0.1, h);
        vec3 edge = mix(vec3(0.33, 0.09, 0.14), vec3(1.0, 0.5, 0.25), exp(-d * 6.5) + 0.12);
        c = mix(c, edge, cloud * 0.8);
        c = mix(c, vec3(1.0, 0.9, 0.66), smoothstep(0.0405, 0.0385, d) * (1.0 - cloud * 0.5));
        gl_FragColor = vec4(c * uDim, 1.0);
        #include <colorspace_fragment>
      }`,
    depthWrite: false,
  }));
  if (real) {
    Object.assign(sky.material.uniforms, { uPhoto: { value: real.sky }, uWarm: { value: new THREE.Vector3(...REAL.warm) }, uBright: { value: REAL.sky } });
    sky.material.fragmentShader = SKY;
  }
  sky.frustumCulled = false; sky.renderOrder = 0.5;
  scene.add(sky);

  // ---- mist that drifts between the wall and the mountains, and a glow in the gate
  const mistMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uDim: dim, uClouds: { value: cloudPicture }, uThick: { value: fortress.mist }, uCut: cut }, transparent: true, depthWrite: false, side: THREE.BackSide, // seen from inside the ring
    vertexShader: 'varying vec2 vUv; varying vec3 vPlace; varying float vNear; void main() { vUv = uv; vPlace = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vNear = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D uClouds; uniform float uTime, uDim, uThick, uCut; varying vec2 vUv; varying vec3 vPlace; varying float vNear;
      void main() {
        if (vNear < uCut) discard;
        float a = texture2D(uClouds, vec2(vUv.x + uTime * 0.006, vUv.y * 0.3)).r;
        float edge = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.4);
        gl_FragColor = vec4(vec3(0.95, 0.5, 0.27) * uDim, clamp((a * 1.9 - 0.35) * edge * uThick, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  });
  const mist = new THREE.Mesh(mergeGeometries([[90, 18, 1, 12], [42, 9, 0.5, 6], [21, 4.4, 1.2, 3]].map(([round, tall, y, repeats]) => {
    const ring = new THREE.CylinderGeometry(round, round, tall, 48, 1, true).translate(0, y, 0), u = ring.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * repeats + round);
    return ring;
  })), mistMaterial);
  mist.renderOrder = 3; scene.add(mist);
  mist.frustumCulled = false;
  const bloom = new THREE.Mesh(new THREE.PlaneGeometry(9, 8).translate(0, 2.9, GATE + 1.7), new THREE.MeshBasicMaterial({ map: soft, color: 0xff8a3c, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  bloom.renderOrder = 4; scene.add(bloom);

  // ---- flames: each is a flat card that always faces the camera, with a shape that boils upwards
  // A card's points all sit in its middle; the shader spreads them out by `corner`.
  const facing = (wide, tall, x, y, z) => {
    const card = new THREE.PlaneGeometry(wide, tall), p = card.attributes.position, corner = [];
    for (let i = 0; i < p.count; i++) { corner.push(p.getX(i), p.getY(i)); p.setXYZ(i, x, y, z); }
    return card.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2));
  };
  const flames = mergeGeometries(FIRES.map(([x, y, z, bowl], i) => {
    const size = bowl ? 1 : 0.62, card = facing(0.72 * size, 1.15 * size, x, y + 0.42 * size, z);
    card.setAttribute('start', new THREE.Float32BufferAttribute([i, i, i, i].map((v) => v * 3.7), 1)); return card;
  }));
  const flame = new THREE.Mesh(flames, new THREE.ShaderMaterial({
    uniforms: { uTime: time, uClouds: { value: cloudPicture }, uCut: cut }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float start; attribute vec2 corner; varying vec2 vUv; varying float vStart, vNear; void main() { vUv = uv; vStart = start; vec4 p = modelViewMatrix * vec4(position, 1.0); vNear = -p.z; p.xy += corner; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D uClouds; uniform float uTime, uCut; varying vec2 vUv; varying float vStart, vNear;
      void main() {
        float seen = clamp((vNear - uCut) / 0.9, 0.0, 1.0);
        float y = vUv.y, boil = texture2D(uClouds, vec2(vUv.x * 0.5 + vStart, y * 0.42 - uTime * 0.62)).r - 0.47;
        float x = (vUv.x - 0.5) * 2.0 + boil * 1.9 * y + sin(uTime * 5.0 + vStart) * 0.09 * y;
        float wide = 0.62 * sqrt(max(1.0 - y, 0.0)) * smoothstep(-0.12, 0.2, y);
        float hot = smoothstep(wide, wide * 0.15, abs(x) - boil * 0.35) * smoothstep(1.0, 0.45, y + boil * 0.7);
        vec3 c = mix(vec3(0.9, 0.13, 0.01), vec3(1.0, 0.62, 0.16), smoothstep(0.25, 0.8, hot)) + vec3(0.35, 0.3, 0.2) * smoothstep(0.75, 1.0, hot) * (1.0 - y);
        gl_FragColor = vec4(c * hot * seen, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  flame.frustumCulled = false; flame.renderOrder = 5; scene.add(flame);
  const halo = new THREE.MeshBasicMaterial({ map: soft, color: 0xff6a20, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  halo.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 corner; uniform float uCut; varying float vSeen;')
      .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vSeen = clamp((-mvPosition.z - uCut) / 0.9, 0.0, 1.0); mvPosition.xyz += vec3(corner, 0.1); gl_Position = projectionMatrix * mvPosition;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeen;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vSeen;\n#include <opaque_fragment>');
  };
  const halos = new THREE.Mesh(mergeGeometries(FIRES.map(([x, y, z, bowl]) => facing(bowl ? 3 : 2.2, bowl ? 3 : 2.2, x, y + 0.35, z))), halo);
  halos.frustumCulled = false; halos.renderOrder = 4; scene.add(halos);

  // ---- flags on the gate and on the hall
  const cloths = mergeGeometries([[-3.75, 5.75, GATE + 1.2, 1.05, 2], [3.75, 5.75, GATE + 1.2, 1.05, 2], [-5, 4.7, HALL - 0.75, 1.05, 2.3], [5, 4.7, HALL - 0.75, 1.05, 2.3]].map(([x, y, z, wide, tall]) => {
    const cloth = new THREE.PlaneGeometry(wide, tall, 8, 14), hang = []; const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) { const down = 0.5 - p.getY(i) / tall; hang.push(down); if (down > 0.99) p.setY(i, p.getY(i) - 0.22 * (1 - Math.abs(p.getX(i) / wide) * 2)); }
    if (z > 0) cloth.rotateY(Math.PI);
    cloth.setAttribute('way', new THREE.Float32BufferAttribute(hang.map(() => (z > 0 ? -1 : 1)), 1)); // which way it blows, always off the wall
    cloth.setAttribute('hang', new THREE.Float32BufferAttribute(hang, 1)); return cloth.translate(x, y - tall / 2, z);
  }));
  const flags = new THREE.Mesh(cloths, new THREE.ShaderMaterial({
    uniforms: { uTime: time, uDim: dim, uWind: { value: fortress.wind }, uPicture: { value: flagPicture() }, uHaze: { value: HAZE }, uFlicker: flicker, uCut: cut }, side: THREE.DoubleSide,
    vertexShader: `attribute float hang, way; uniform float uTime, uWind; varying vec2 vUv; varying float vLight, vHang, vNear;
      void main() { vUv = uv; vHang = hang; vec3 p = position; float t = uTime * 2.1 + p.x * 1.3;
        float wave = hang * 5.0 - t; p.z += (sin(wave) * 0.16 + 0.12) * hang * uWind * way; p.x += sin(wave * 0.7 + 1.0) * 0.09 * hang * uWind;
        vLight = 0.72 + 0.38 * cos(wave) * hang * uWind + 0.1 * sin(uv.x * 14.0 + hang * 3.0);
        vec4 v = modelViewMatrix * vec4(p, 1.0); vNear = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D uPicture; uniform float uDim, uFlicker, uCut; uniform vec3 uHaze; varying vec2 vUv; varying float vLight, vHang, vNear;
      void main() { ${CUT} vec3 c = texture2D(uPicture, vUv).rgb * vLight * 0.8; c += c * vec3(1.6, 0.6, 0.2) * uFlicker * smoothstep(0.3, 1.0, vHang) * 0.5;
        gl_FragColor = vec4(mix(c, uHaze * 0.8, 0.16) * uDim, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(flags);

  // ---- dust in the light, sparks above the fires, and birds
  seed = 31;
  const screen = { value: 1 }, specks = [], kinds = [];
  for (let i = 0; i < fortress.dust; i++) { specks.push(between(-14, 14), between(0.2, 4), between(-9, 9)); kinds.push(random(), 0); }
  for (let i = 0; i < 90; i++) { const [x, y, z] = FIRES[i % FIRES.length]; specks.push(x, y + 0.1, z); kinds.push(random(), 1); }
  const dustShape = new THREE.BufferGeometry();
  dustShape.setAttribute('position', new THREE.Float32BufferAttribute(specks, 3)); dustShape.setAttribute('kind', new THREE.Float32BufferAttribute(kinds, 2));
  const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({
    uniforms: { uTime: time, uScreen: screen, uCut: cut }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 kind; uniform float uTime, uScreen, uCut; varying vec3 vColour;
      void main() { vec3 p = position; float r = kind.x * 40.0, bright;
        if (kind.y > 0.5) { float t = fract(uTime * (0.3 + kind.x * 0.3) + r); p += vec3(sin(r * 3.0 + t * 5.0) * 0.3 * t + t * 0.35, t * 2.1, cos(r) * 0.15); bright = (1.0 - t) * 1.3; vColour = vec3(1.0, 0.33, 0.07) * bright; }
        else { p += vec3(mod(uTime * 0.13 + r, 28.0) - 14.0, sin(uTime * 0.4 + r) * 0.25, 0.0); p.x = mod(p.x + 14.0, 28.0) - 14.0; bright = 0.32 + 0.25 * sin(uTime * 0.8 + r); vColour = vec3(1.0, 0.62, 0.32) * bright; }
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; if (kind.y > 0.5) vColour *= clamp((-v.z - uCut) / 0.9, 0.0, 1.0); gl_PointSize = (kind.y > 0.5 ? 0.045 : 0.03) * uScreen / max(-v.z, 4.0); }`,
    fragmentShader: `varying vec3 vColour; void main() { float d = 1.0 - length(gl_PointCoord - 0.5) * 2.0; if (d < 0.0) discard; gl_FragColor = vec4(vColour * d, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  dust.frustumCulled = false; dust.renderOrder = 5; scene.add(dust);

  const flock = Array.from({ length: fortress.birds }, () => ({ x: between(-7, 7), y: between(-1.2, 1.4), z: between(-4, 4), beat: between(7, 9), late: between(0, 6) }));
  const wings = new THREE.BufferAttribute(new Float32Array(fortress.birds * 18), 3).setUsage(THREE.DynamicDrawUsage);
  const birds = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', wings), new THREE.MeshBasicMaterial({ color: 0x2a1622, side: THREE.DoubleSide }));
  birds.frustumCulled = false; scene.add(birds);

  // In each kind of thing, the shader is told how bright the picture is, so a burning fighter stands out.
  const glows = [[shine, 0.34], [bloom.material, 0.3], [halo, 0.3]], black = new THREE.Color();
  farLook.onBeforeCompile = (shader) => { shader.uniforms.uDim = dim; shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNear;').replace('#include <project_vertex>', '#include <project_vertex>\nvNear = -mvPosition.z;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDim, uCut; varying float vNear;').replace('#include <clipping_planes_fragment>', CUT).replace('#include <opaque_fragment>', 'outgoingLight *= uDim;\n#include <opaque_fragment>');
    if (real) { // real rock on the far mountains, finer the closer they are
      shader.uniforms.uCliff = { value: real.iron.map };
      shader.vertexShader = shader.vertexShader.replace('varying float vNear;', 'varying float vNear; varying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;');
      shader.fragmentShader = shader.fragmentShader.replace('varying float vNear;', 'varying float vNear; varying vec3 vPlace; uniform sampler2D uCliff;')
        .replace('outgoingLight *= uDim;', `float away = length(vPlace.xz), round = atan(vPlace.x, vPlace.z);
          vec2 at = vec2(round * 7.0, vPlace.y / away * 5.0 + round * 1.3); float rough = texture2D(uCliff, at).g / max(texture2D(uCliff, at, 6.0).g, 0.02);
          outgoingLight *= mix(1.0, clamp(rough, 0.45, 1.7), 0.6 * smoothstep(260.0, 60.0, away)) * uDim;`);
    } };
  scene.background = black;

  return {
    // Call every frame, after the camera has moved.
    // middle: { x, z } of the fight; pixels: the height of the picture.
    update(delta, camera, pixels, middle) {
      time.value += delta;
      const t = time.value;
      dim.value = 0.35 + 0.65 * THREE.MathUtils.clamp((scene.backgroundIntensity - 0.4) / 0.6, 0, 1); // power.js lowers this
      const waver = 0.86 + 0.09 * Math.sin(t * 11) + 0.06 * Math.sin(t * 23.7) + 0.05 * Math.sin(t * 5.3);
      flicker.value = waver * fortress.torchLight;
      for (const [material, full] of glows) material.opacity = full * dim.value * (material === halo ? waver : 1);
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      screen.value = pixels / (2 * tan);
      camera.updateMatrixWorld();
      const { uRight, uUp, uAhead } = sky.material.uniforms;
      camera.matrixWorld.extractBasis(uRight.value, uUp.value, uAhead.value);
      uRight.value.multiplyScalar(tan * camera.aspect); uUp.value.multiplyScalar(tan); uAhead.value.negate();
      sun.target.position.set(middle.x, 0, middle.z); sun.position.copy(SUNLIGHT).add(sun.target.position); // the shadows are only drawn around the fight
      const dx = camera.position.x - middle.x, dz = camera.position.z - middle.z, far = Math.hypot(dx, dz) || 1;
      front.position.set((dz * 3 + dx * 5) / far, 3, (dz * 5 - dx * 3) / far); // a soft light that always comes from beside the camera
      cut.value = far - 1.9;
      flock.forEach((bird, i) => {
        const x = ((bird.x + t * 1.1 + 40) % 60) - 30, y = 11.5 + bird.y + Math.sin(t * 0.5 + bird.late) * 0.5, z = -58 + bird.z, flap = Math.sin(t * bird.beat + bird.late) * 0.32 * (Math.sin(t * 0.9 + bird.late) > -0.3 ? 1 : 0.15) + 0.1;
        wings.array.set([x + 0.22, y, z, x - 0.18, y, z, x - 0.12, y + flap, z + 0.75, x + 0.22, y, z, x - 0.18, y, z, x - 0.12, y + flap, z - 0.75].map((v, k) => (k % 3 === 0 && k % 9 === 6 ? v + (k > 8 ? 0.5 : -0.5) : v)), i * 18);
      });
      wings.needsUpdate = true;
    },
  };
}
