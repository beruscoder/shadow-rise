// Power mode: glowing edges, rising sparks, a coloured light, and trails on fast fists and feet.
import * as THREE from 'three';
import { settings } from './settings.js';
import { glow } from './look.js';

const MAX = 700;

export function createPower(scene) {
  const position = new Float32Array(MAX * 3), life = new Float32Array(MAX), size = new Float32Array(MAX);
  const speed = new Float32Array(MAX * 3), fade = new Float32Array(MAX);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('life', new THREE.BufferAttribute(life, 1));
  geometry.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const screen = { value: 600 };
  const sparks = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { uGlow: glow.colour, uScreen: screen },
    vertexShader: `attribute float life, size; uniform float uScreen; varying float vLife;
      void main() { vLife = life; vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * p; gl_PointSize = life > 0.0 ? size * sqrt(life) * uScreen / -p.z : 0.0; }`,
    fragmentShader: `uniform vec3 uGlow; varying float vLife;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        float soft = pow(1.0 - d, 2.0);
        gl_FragColor = vec4(mix(uGlow, vec3(1.0), soft * 0.1) * soft * vLife * 0.35, 1.0);
        #include <colorspace_fragment>
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  sparks.frustumCulled = false;
  const light = new THREE.PointLight(0xffffff, 0, 6);
  light.color = glow.colour.value;
  scene.add(sparks, light);

  let next = 0, owed = 0, clock = 0, on = false, strong = 1, joints = [], tips = [], shine = glow.power;
  const at = new THREE.Vector3(), middle = new THREE.Vector3();
  const spread = (amount) => (Math.random() - 0.5) * 2 * amount;

  function spark(p, wide, up, seconds, big) {
    const i = next; next = (next + 1) % MAX;
    position.set([p.x + spread(wide), p.y + spread(wide), p.z + spread(wide)], i * 3);
    speed.set([spread(0.25), up * (0.5 + Math.random()), spread(0.25)], i * 3);
    life[i] = 1; fade[i] = 1 / (seconds * (0.6 + Math.random() * 0.8)); size[i] = big * (0.5 + Math.random());
  }

  return {
    toggle(value, strength = 1) { on = value; strong = strength; }, // strength: 1 = full power, less = a calmer glow and fewer sparks
    resize(pixels, fov) { screen.value = pixels / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))); },
    // joints: places the aura rises from. tips: fists and feet that leave trails.
    // power: which fighter's glow to light up.
    follow(newJoints, newTips, power = glow.power) { if (power !== shine) shine.value = 0; shine = power; joints = newJoints; tips = newTips.map((bone) => ({ bone, last: null })); },
    update(delta) {
      clock += delta;
      shine.value = THREE.MathUtils.damp(shine.value, on ? strong : 0, 6, delta);
      scene.backgroundIntensity = 1 - 0.6 * shine.value;
      const flicker = 0.85 + 0.1 * Math.sin(clock * 23) + 0.05 * Math.sin(clock * 61);
      if (delta > 0) {
        middle.set(0, 0, 0);
        for (const joint of joints) middle.add(joint.getWorldPosition(at));
        light.position.copy(middle).divideScalar(joints.length || 1);
        light.position.z += 0.5;
        if (on) for (owed += delta * settings.auraSparks * strong; owed >= 1; owed--) {
          spark(joints[Math.floor(Math.random() * joints.length)].getWorldPosition(at), 0.12, 0.9, 0.8, 0.09);
        }
        for (const tip of tips) {
          const now = tip.bone.getWorldPosition(new THREE.Vector3());
          const moved = tip.last ? now.distanceTo(tip.last) : 0;
          // A very big jump means a new move started, so leave no trail.
          if (on && moved < 0.7 && moved / delta > settings.strikeSpeed) {
            const count = Math.ceil(moved * settings.strikeSparks);
            for (let i = 0; i < count; i++) spark(at.lerpVectors(tip.last, now, i / count), 0.02, 0.15, 0.3, 0.2);
          }
          tip.last = now;
        }
      }
      light.intensity = 7 * shine.value * flicker;
      for (let i = 0; i < MAX; i++) if (life[i] > 0) {
        life[i] = Math.max(0, life[i] - fade[i] * delta);
        for (let k = 0; k < 3; k++) position[i * 3 + k] += speed[i * 3 + k] * delta;
      }
      for (const name of ['position', 'life', 'size']) geometry.attributes[name].needsUpdate = true;
    },
  };
}
