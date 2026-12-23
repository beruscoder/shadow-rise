// The realistic look of the fortress: real photos of stone, wood, iron and sky (Poly Haven, free for any use).
// Press G in the game to change between this look and the old one, which is made only in code.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

// Numbers you can change.
export const REAL = {
  wall: 2.5, floor: 2.6, wood: 2, iron: 1.1, // metres that one photo covers (bigger = bigger stones)
  bumps: 1.3,       // how deep the cracks look
  sky: 0.5,        // how bright the sky is
  skyLight: 0.3,   // how much light the sky gives to the stones
  warm: [1.28, 0.86, 0.66], // the sunset colour that is laid over the sky: red, green, blue
};
const KEY = 'shadow-rise-look', FOLDER = '/arena/';
export const isReal = () => { try { return localStorage.getItem(KEY) !== 'old'; } catch { return true; } };
export function changeLook() { try { localStorage.setItem(KEY, isReal() ? 'old' : 'real'); } catch { /* the browser does not allow saving */ } location.reload(); }

// Loads everything. Gives null when the old look is chosen, or when a file is missing, so the game always works.
export async function loadReal(renderer) {
  if (!isReal()) return null;
  try {
    const loader = new THREE.TextureLoader().setPath(FOLDER);
    const picture = async (name, colour) => {
      const texture = await loader.loadAsync(name);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8;
      if (colour) texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    };
    const surface = async (name, size) => {
      const [map, normalMap, arm] = await Promise.all(['diff', 'nor_gl', 'arm'].map((part) => picture(`${name}_${part}_${size}.jpg`, part === 'diff')));
      return { map, normalMap, aoMap: arm, roughnessMap: arm }; // arm: dark corners (red) and roughness (green) in one picture
    };
    const [wall, floor, wood, iron, rock, shape, sky] = await Promise.all([
      surface('stone_brick_wall_001', '2k'), surface('rock_tile_floor', '2k'), surface('old_planks_02', '1k'), surface('rust_coarse_01', '1k'),
      surface('rock/textures/namaqualand_boulder_02', '1k'), fetch(`${FOLDER}rock/small.json`).then((r) => r.json()), new HDRLoader().setPath(FOLDER).loadAsync('belfast_sunset_puresky_2k.hdr'),
    ]);
    for (const texture of Object.values(rock)) { texture.flipY = false; texture.needsUpdate = true; } // the scan has its pictures the other way up
    const sun = turnSky(sky);
    return { wall, floor, wood, iron, rock, shape, sky, sun, light: skyLight(renderer, sky) };
  } catch (error) {
    console.warn('The realistic look could not be loaded, so the old one is used.', error);
    return null;
  }
}

// Turns the sky photo until its sun stands over the gate. Returns how high the sun is, in radians.
function turnSky(sky) {
  const { data, width, height } = sky.image, read = THREE.DataUtils.fromHalfFloat;
  let best = -1, column = 0, row = 0;
  for (let y = 0; y < height / 2; y++) for (let x = 0; x < width; x++) { const v = read(data[(y * width + x) * 4 + 1]); if (v > best) { best = v; column = x; row = y; } }
  const shift = column - Math.round(width * 0.25), line = new data.constructor(width * 4); // a quarter of the way round is straight ahead (-z)
  for (let y = 0; y < height; y++) {
    const from = y * width * 4;
    for (let x = 0; x < width; x++) { const k = ((x + shift + width) % width) * 4; for (let c = 0; c < 4; c++) line[x * 4 + c] = data[from + k + c]; }
    data.set(line, from);
  }
  sky.wrapS = THREE.RepeatWrapping; sky.needsUpdate = true;
  return (0.5 - (row + 0.5) / height) * Math.PI;
}

// A small warm copy of the sky that lights the stones from all sides.
function skyLight(renderer, sky) {
  const { data, width, height } = sky.image, read = THREE.DataUtils.fromHalfFloat, W = 256, H = 128, step = width / W, out = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ground = y > H * 0.52;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let j = 0; j < step; j += 2) for (let i = 0; i < step; i += 2) sum += Math.min(read(data[((Math.min(y, H / 2 - 1) * step + j) * width + x * step + i) * 4 + c]), 6);
      out[(y * W + x) * 4 + c] = ground ? [0.16, 0.1, 0.08][c] : (sum / (step / 2) ** 2) * REAL.warm[c]; // below the horizon: brown ground
    }
    out[(y * W + x) * 4 + 3] = 1;
  }
  const small = new THREE.DataTexture(out, W, H, THREE.RGBAFormat, THREE.FloatType);
  Object.assign(small, { mapping: THREE.EquirectangularReflectionMapping, flipY: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  const maker = new THREE.PMREMGenerator(renderer), light = maker.fromEquirectangular(small).texture;
  maker.dispose(); small.dispose();
  return light;
}

// What each colour of the old look is made of now. Everything else keeps its plain colour.
const KINDS = new Map([...[0x5a3a26, 0x4b3022, 0x6a4a30, 0x4a3834].map((c) => [c, 'wood']), ...[0x37343c, 0x2f2b33, 0x6d6a74, 0x55505a, 0x4a3b38, 0x5c5052, 0x3a2a22].map((c) => [c, 'iron']),
  ...[0x94806f, 0x8d7a70, 0x8f7d74, 0x86746c, 0x7d6a68, 0x86706a, 0x75676c, 0x8c766c].map((c) => [c, 'cut'])]);
export const kindOf = (colour) => KINDS.get(colour) ?? 'plain';
// The biggest clean stones in the wall photo: left, top, right, bottom (0 to 1). Single stones are cut out of these.
const CLEAN = [[0.366, 0.362, 0.742, 0.526], [0.578, 0.086, 0.78, 0.238], [0.405, 0.755, 0.728, 0.85], [0.472, 0.562, 0.64, 0.72], [0.222, 0.216, 0.448, 0.33]];

// Which part of the photo belongs to a corner. a and b: metres along the surface; box: the smallest and biggest a and b of this stone.
export function photoPlace(kind, a, b, box, pick, vertical) {
  if (kind === 'wood') return vertical ? [a / REAL.wood, b / REAL.wood] : [b / REAL.wood, a / REAL.wood]; // the grain runs along the plank
  if (kind !== 'cut') { const size = REAL[kind] ?? 1; return [a / size, b / size]; }
  const [left, top, right, bottom] = CLEAN[pick % CLEAN.length], wide = Math.max(box[2] - box[0], (right - left) * 2.2), tall = Math.max(box[3] - box[1], (bottom - top) * 2.2);
  return [left + ((a - box[0]) / wide) * (right - left), 1 - bottom + ((b - box[1]) / tall) * (bottom - top)];
}

export function realMaterial(real, kind) {
  const bright = { wall: 1.75, cut: 1.9, wood: 1.1, iron: 0.6, floor: 0.38, rock: 0.75 }[kind];
  const material = new THREE.MeshStandardMaterial({ ...real[kind === 'cut' ? 'wall' : kind], vertexColors: kind !== 'floor', envMap: real.light, envMapIntensity: REAL.skyLight, metalness: kind === 'iron' ? 0.35 : 0, aoMapIntensity: 1.2 });
  material.color.setScalar(bright); material.normalScale.setScalar(REAL.bumps);
  return material;
}

// The sky photo as a shader. sky.uniforms needs uRight, uUp and uAhead, like the old sky.
export const SKY = `uniform sampler2D uPhoto, uClouds; uniform vec3 uWarm; uniform float uTime, uDim, uSpeed, uBright; varying vec3 vRay;
  void main() {
    vec3 d = normalize(vRay); float round = atan(d.x, -d.z), high = max(asin(d.y), 0.004), side = abs(round) / 3.14159;
    vec2 p = vec2(d.x, d.z) / (0.12 + high); // the real clouds drift and get a little extra detail
    float fine = texture2D(uClouds, p * 0.23 + vec2(uTime * uSpeed * 0.4, 0.0)).r - 0.47;
    vec2 at = vec2(0.25 + round * (1.45 - 0.45 * side) / 6.28318 + fine * 0.006, 0.5 + min(high * 1.5, 1.5) / 3.14159 + fine * 0.006);
    vec3 c = texture2D(uPhoto, at).rgb;
    float light = dot(c, vec3(0.3, 0.6, 0.1));
    c = mix(vec3(light), c, 1.25) * mix(uWarm, vec3(1.02, 0.86, 0.86), smoothstep(0.15, 0.8, high * 1.5 + side * 0.4)) * uBright;
    c *= 1.0 + fine * 0.5 * smoothstep(0.02, 0.15, high);
    light = max(dot(c, vec3(0.3, 0.6, 0.1)), 0.001); // like a camera: bright parts melt into a warm white instead of a flat patch
    c = mix(c / light * (1.0 - exp(-light)), vec3(1.0, 0.86, 0.6), smoothstep(0.7, 5.0, light));
    gl_FragColor = vec4(c * uDim, 1.0);
    #include <colorspace_fragment>
  }`;
