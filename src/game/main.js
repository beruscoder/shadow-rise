// The game page: reads the keys, runs the fight rules 60 times a second, and draws the result.
import * as THREE from 'three';
import { createArena, createMaterials, fitSky } from '../preview/look.js';
import { createFight, stepFight } from '../rules/fight.js';
import { tuning } from '../rules/tuning.js';
import { createActor } from './actor.js';
import { createEffects } from './effects.js';
import { createKeyboard } from './keyboard.js';

const STEP = 1 / 60;
// The camera never comes so close that the head of a jumping fighter leaves the picture.
const NEAREST = (tuning.jumpPower ** 2 / (2 * tuning.gravity) + 2.05) / 1.78;
const ENEMY_CLOTH = 0x2f5fa8; // blue, so you can tell the fighters apart

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
createArena(scene, 1.4);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

const keyboard = createKeyboard();
const actors = [createActor(createMaterials()), createActor(createMaterials(ENEMY_CLOTH))];
scene.add(...actors.map((a) => a.root));
const effects = createEffects(scene);

let fight, before, view = null;
const places = () => fight.fighters.map(({ x, y }) => ({ x, y }));
function restart() {
  fight = createFight();
  before = places();
  view = null;
  for (const actor of actors) actor.forget();
}
restart();
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.code === 'KeyR') restart();
  if (event.code === 'KeyB') effects.toggleBoxes();
});

// Keeps both fighters in the picture: slides sideways with them and backs away when they part.
function aim(spots, delta) {
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const half = Math.abs(spots[0].x - spots[1].x) / 2 + 1.1;
  const wanted = { x: (spots[0].x + spots[1].x) / 2, far: Math.max(NEAREST / tan, half / (tan * camera.aspect)) };
  const ease = view ? 1 - Math.exp(-delta * 7) : 1;
  view ??= { ...wanted };
  view.x += (wanted.x - view.x) * ease;
  view.far += (wanted.far - view.far) * ease;
  const middle = view.far * tan * 0.78; // keeps the floor near the bottom of the picture
  camera.position.set(view.x, middle + 0.25, view.far);
  camera.lookAt(view.x, middle, 0);
}

// Keys only reach the page you clicked last, so say so when that is not the game.
const startScreen = document.getElementById('start');
const showFocus = () => { startScreen.hidden = document.hasFocus(); };
addEventListener('focus', showFocus);
addEventListener('blur', showFocus);
addEventListener('pointerdown', () => { window.focus(); startScreen.hidden = true; });
showFocus();
const keyLabels = [...document.querySelectorAll('[data-input]')]; // they light up when a key is heard

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  fitSky(scene, camera.aspect);
}
addEventListener('resize', resize);
resize();

let last = performance.now(), waiting = 0;
renderer.setAnimationLoop((now) => {
  const delta = Math.min((now - last) / 1000, 0.1); // after a long pause, do not rush to catch up
  last = now;
  waiting += delta;
  while (waiting >= STEP) {
    before = places();
    stepFight(fight, [keyboard.read()]); // the second fighter has no controls yet
    for (const event of fight.events) effects.hit(event);
    waiting -= STEP;
  }
  // The screen may refresh between two frames of the rules, so draw the point in between.
  const mix = waiting / STEP;
  const spots = fight.fighters.map((f, i) => ({ x: THREE.MathUtils.lerp(before[i].x, f.x, mix), y: THREE.MathUtils.lerp(before[i].y, f.y, mix) }));
  actors.forEach((actor, i) => actor.draw(fight.fighters[i], spots[i].x, spots[i].y, delta, mix));
  effects.update(fight, delta);
  aim(spots, delta);
  for (const label of keyLabels) label.classList.toggle('on', Boolean(keyboard.held[label.dataset.input]));
  renderer.render(scene, camera);
});

// Lets tests look at the fight from the browser. Not used by the game.
if (import.meta.env.DEV) window.shadowRise = { get fight() { return fight; }, tuning, renderer, scene };
