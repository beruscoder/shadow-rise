// The game page: reads the keys, runs the fight rules 60 times a second, and draws the result.
import * as THREE from 'three';
import { createArena, createMaterials, fitSky, glow } from '../preview/look.js';
import { createPower } from '../preview/power.js';
import { settings } from '../preview/settings.js';
import { createFight, energyMove, stepFight } from '../rules/fight.js';
import { ENERGY_MOVES, MOVES } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';
import { createActor } from './actor.js';
import { createEffects } from './effects.js';
import { createKeyboard } from './keyboard.js';
import { createPractice } from './practice.js';

const STEP = 1 / 60;
// The camera never comes so close that the head of a jumping fighter leaves the picture.
const NEAREST = (tuning.jumpPower ** 2 / (2 * tuning.gravity) + 2.05) / 1.78;
const ENEMY_CLOTH = 0x2f5fa8; // blue, so you can tell the fighters apart

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
createArena(scene, 1.65); // wide enough for a fighter to fall over at the edge
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

const keyboard = createKeyboard();
const practice = createPractice(); // presses the buttons for the blue fighter
// Each fighter has their own glow, so the fire lights up only the one who uses it.
const glows = [0, 1].map(() => ({ ...glow, power: { value: 0 } }));
glow.colour.value.set(settings.powers.Fire);
const actors = [settings.clothColour, ENEMY_CLOTH].map((cloth, i) => createActor(createMaterials(cloth, glows[i])));
scene.add(...actors.map((a) => a.root));
const effects = createEffects(scene);
const fire = createPower(scene);
let burning = null; // which fighter (0 or 1) the fire is on
function showFire(delta) {
  const user = fight.fighters.findIndex((f) => f.action === 'attack' && f.move === ENERGY_MOVES[0]);
  if (user >= 0 && user !== burning) {
    burning = user;
    fire.follow(actors[user].joints, actors[user].tips, glows[user].power);
  }
  fire.toggle(user >= 0);
  fire.update(delta);
}

const healthBars = [...document.querySelectorAll('.health')].map((bar) => ({ bar, fill: bar.querySelector('i'), healed: bar.querySelector('b') }));
function showHealth() {
  fight.fighters.forEach((fighter, i) => { healthBars[i].fill.style.width = `${(fighter.health / tuning.health) * 100}%`; });
}
function showHealing({ by, healed }) {
  if (!healed) return;
  const { bar, healed: text } = healthBars[by];
  text.textContent = `+${healed}`;
  bar.classList.remove('healed');
  void bar.offsetWidth; // makes the flash start again from the beginning
  bar.classList.add('healed');
}

const ending = document.getElementById('ending');
function showEnding() {
  const show = Boolean(fight.over) && Math.max(...fight.fighters.map((f) => (f.action === 'down' ? f.frame : 0))) > 45; // let him fall first
  if (show && ending.hidden) ending.querySelector('span').textContent = { 0: 'You win!', 1: 'Blue wins.' }[fight.over.winner] ?? 'Both fell: a draw.';
  ending.hidden = !show;
}
const practiceText = document.getElementById('practice');
const showPractice = () => { practiceText.textContent = `Blue ${practice.mode}`; };
showPractice();

const bars = [...document.querySelectorAll('.energy')].map((bar) => ({ bar, fill: bar.querySelector('i'), text: bar.querySelector('span') }));
function showEnergy() {
  fight.fighters.forEach((fighter, i) => {
    const ready = energyMove(fighter);
    bars[i].fill.style.width = `${(fighter.energy / tuning.energyFull) * 100}%`;
    bars[i].bar.classList.toggle('ready', Boolean(ready));
    bars[i].bar.classList.toggle('full', ready === ENERGY_MOVES[0]);
    const text = ready && i === 0 ? `Press I: ${MOVES[ready].animation}` : 'Energy';
    if (bars[i].text.textContent !== text) bars[i].text.textContent = text;
  });
}

let fight, before, view = null;
const places = () => fight.fighters.map(({ x, y }) => ({ x, y }));
function restart() {
  fight = createFight();
  before = places();
  view = null;
  for (const actor of actors) actor.forget();
  for (const { bar } of healthBars) bar.classList.remove('healed');
}
restart();
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.code === 'KeyR') restart();
  if (event.code === 'KeyO') { practice.change(); showPractice(); }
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
  fire.resize(innerHeight * renderer.getPixelRatio(), camera.fov);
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
    stepFight(fight, [keyboard.read(), practice.read(fight)]);
    for (const event of fight.events) { effects.hit(event); showHealing(event); }
    waiting -= STEP;
  }
  // The screen may refresh between two frames of the rules, so draw the point in between.
  const mix = waiting / STEP;
  const spots = fight.fighters.map((f, i) => ({ x: THREE.MathUtils.lerp(before[i].x, f.x, mix), y: THREE.MathUtils.lerp(before[i].y, f.y, mix) }));
  actors.forEach((actor, i) => actor.draw(fight.fighters[i], spots[i].x, spots[i].y, delta, mix));
  effects.update(fight, delta);
  showFire(delta);
  showHealth();
  showEnergy();
  showEnding();
  // A fallen body lies behind the spot the fighter stood on, so point the camera at the body.
  aim(spots.map(({ x }, i) => ({ x: fight.fighters[i].action === 'down' ? x - fight.fighters[i].facing * 1.1 : x })), delta);
  for (const label of keyLabels) label.classList.toggle('on', Boolean(keyboard.held[label.dataset.input]));
  renderer.render(scene, camera);
});

// Lets tests look at the fight from the browser. Not used by the game.
if (import.meta.env.DEV) window.shadowRise = { get fight() { return fight; }, tuning, renderer, scene };
