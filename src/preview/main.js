import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { settings } from './settings.js';
import { createArena, createMaterials, fitSky, glow } from './look.js';
import { createPower } from './power.js';
import { createStandin } from './standin.js';
import { archer } from '../characters/archer.js';
import { jaguar } from '../characters/jaguar.js';
import { king } from '../characters/king.js';
import { mirror } from '../characters/mirror.js';
import { samurai } from '../characters/samurai.js';
import { spartan } from '../characters/spartan.js';
import { viking } from '../characters/viking.js';
import { fileCount, loadMixamo } from './mixamo.js';

const $ = (id) => document.getElementById(id);
const FPS = 60;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
createArena(scene);
const power = createPower(scene);
const materials = createMaterials();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
const middle = new THREE.Vector3(0, 1.05, 0); // the point the camera looks at
const turn = new OrbitControls(camera, renderer.domElement);
turn.target.copy(middle);
turn.enablePan = false;
turn.enableDamping = true;
turn.minPolarAngle = 1.05; // stay between a high view and floor level
turn.maxPolarAngle = 1.6;
turn.minDistance = 2.5;
turn.maxDistance = 12;
let distance = 0;

function aimCamera(degrees) {
  const angle = THREE.MathUtils.degToRad(degrees);
  camera.position.set(Math.sin(angle) * distance, middle.y + distance * 0.05, Math.cos(angle) * distance);
  turn.update();
}

let fighter, mixer, current, action;
let groups = {}, showing = null; // showing = the list being played in turn, such as every punch
let paused = false, waiting = 0, facing = 1;

function clipFor(move) {
  if (!$('inPlace').checked) return move.clip;
  // Hold the hips at their starting spot, but let them still move up and down.
  const clip = move.clip.clone();
  const track = clip.tracks.find((t) => /^hips\.position$/i.test(t.name));
  if (track) for (let i = 0; i < track.values.length; i += 3) {
    track.values[i] = track.values[0];
    track.values[i + 2] = track.values[2];
  }
  return clip;
}

function play(move, blend = settings.blendTime) {
  const old = action;
  current = move;
  waiting = 0;
  action = mixer.clipAction(clipFor(move));
  action.reset();
  action.setLoop(move.loop ? THREE.LoopRepeat : THREE.LoopOnce);
  action.clampWhenFinished = true;
  action.play();
  if (old && old !== action) {
    if (blend > 0) action.crossFadeFrom(old, blend, false); else old.stop();
  }
  $('caption').textContent = move.level ? `${move.level}: ${move.name}` : '';
  for (const button of allButtons()) button.setAttribute('aria-pressed', button.dataset.name === move.name);
}

const allButtons = () => [...$('moves').children, ...$('punches').querySelectorAll('[data-name]'), ...$('kicks').querySelectorAll('[data-name]')];

function setPaused(value) {
  paused = value;
  $('pause').textContent = paused ? 'Play' : 'Pause';
}

function stepFrame(direction) {
  setPaused(true);
  waiting = 0;
  const time = THREE.MathUtils.clamp(action.time + direction / FPS, 0, current.clip.duration);
  mixer.stopAllAction(); // finish any blend, so you see only this move (this also clears action.time)
  action.reset().play();
  action.time = time;
  mixer.update(0);
}

let moveCloth = () => {};
function useFighter({ root, moves, joints, tips, update }) {
  if (update) moveCloth = update;
  power.follow(joints, tips);
  fighter = root;
  scene.add(root);
  mixer = new THREE.AnimationMixer(root);
  mixer.addEventListener('finished', (event) => { if (event.action === action) waiting = settings.loopPause; });
  const order = ['idle', 'walk', 'punch', 'kick', 'fall'];
  const rank = ({ name }) => { const i = order.findIndex((o) => name.toLowerCase().includes(o)); return i < 0 ? 99 : i; };
  if (moves.every((move) => !move.level)) moves.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const makeButtons = (list, keys) => list.map((move, i) => {
    const button = document.createElement('button');
    button.textContent = keys[i] ? `${keys[i]}  ${move.name}` : move.name;
    button.dataset.name = move.name;
    button.dataset.key = keys[i] ?? '';
    button.onclick = () => { showing = null; setPaused(false); play(move); button.blur(); };
    return button;
  });
  $('moves').replaceChildren(...makeButtons(moves.filter((move) => !move.group), '123456789'));
  for (const [name, keys] of [['punches', 'ASDFGH'], ['kicks', 'QWERTYUIO'], ['hits', '']]) {
    groups[name] = moves.filter((move) => move.group === name);
    $(name).prepend(...makeButtons(groups[name], keys));
    $(name).hidden = groups[name].length === 0;
  }
  play(moves[0], 0);
}

$('pause').onclick = () => setPaused(!paused);
$('back').onclick = () => stepFrame(-1);
$('next').onclick = () => stepFrame(1);
$('flip').onclick = () => { facing *= -1; };
function setPower(value) {
  power.toggle(value);
  $('power').setAttribute('aria-pressed', value);
}
$('power').onclick = () => setPower($('power').getAttribute('aria-pressed') !== 'true');
$('powerType').replaceChildren(...Object.keys(settings.powers).map((name) => new Option(name)));
$('powerType').onchange = () => { glow.colour.value.set(settings.powers[$('powerType').value]); setPower(true); };
glow.colour.value.set(settings.powers[$('powerType').value]);
$('flat').onchange = () => { glow.flat.value = $('flat').checked ? 1 : 0; };
for (const [button, name] of [['allPunches', 'punches'], ['allKicks', 'kicks']]) {
  $(button).onclick = () => { showing = groups[name]; setPaused(false); play(showing[0]); $(button).blur(); };
}
$('sideView').onclick = () => aimCamera(0);
$('angleView').onclick = () => aimCamera(settings.cameraAngle);
$('inPlace').onchange = () => play(current, 0);
$('speed').oninput = () => { $('speedText').textContent = `${Number($('speed').value).toFixed(2)}x`; };
addEventListener('keydown', (event) => {
  if (!mixer || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); setPaused(!paused); }
  else if (event.target.tagName === 'SELECT') return;
  else if (event.key.toLowerCase() === 'p') $('power').click();
  else if (event.key === ',') stepFrame(-1);
  else if (event.key === '.') stepFrame(1);
  else allButtons().find((button) => button.dataset.key === event.key.toUpperCase())?.click();
});

function resize() {
  const panel = $('panel').offsetHeight;
  const view = innerHeight - panel; // the part of the page above the controls
  renderer.setSize(innerWidth, view);
  camera.aspect = innerWidth / view;
  // Narrow windows need the camera further back so a fall still fits.
  const best = Math.max(5.4, 6.2 / camera.aspect);
  if (distance) camera.position.sub(middle).multiplyScalar(best / distance).add(middle);
  const first = !distance;
  distance = best;
  if (first) aimCamera(settings.cameraAngle);
  power.resize(view * renderer.getPixelRatio(), camera.fov);
  camera.updateProjectionMatrix();
  fitSky(scene, camera.aspect);
}
new ResizeObserver(resize).observe($('panel'));
addEventListener('resize', resize);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const delta = Math.min((now - last) / 1000, 0.1) * Number($('speed').value);
  last = now;
  if (mixer) {
    if (!paused) {
      mixer.update(delta);
      if (waiting > 0 && (waiting -= delta) <= 0) {
        if (showing) play(showing[(showing.indexOf(current) + 1) % showing.length]);
        else play(current, 0);
      }
    }
    fighter.rotation.y = facing === 1 ? 0 : Math.PI;
    $('frame').textContent = `Frame ${Math.round(action.time * FPS)} of ${Math.round(current.clip.duration * FPS)}`;
  }
  if (fighter) { moveCloth(paused ? 0 : delta); power.update(paused ? 0 : delta); }
  turn.update();
  renderer.render(scene, camera);
});

let status = 'Practice fighter. Drag the picture to turn the camera, scroll to zoom.';
let chosen;
if (fileCount > 0) {
  $('status').textContent = `Loading ${fileCount} animation files…`;
  const result = await loadMixamo(materials, settings.fighterHeight);
  if (result.moves?.length) { chosen = result; status = `Your files: ${result.moves.length} animations.`; }
  if (result.problems.length) status += ` Problems: ${result.problems.join('; ')}.`;
}
const looks = { king, viking, samurai, archer, spartan, jaguar, mirror };
const wanted = new URLSearchParams(location.search).get('fighter');
$('who').value = looks[wanted] ? wanted : 'king';
$('who').onchange = () => { location.search = `?fighter=${$('who').value}`; };
useFighter(chosen ?? createStandin(materials, looks[$('who').value]));
$('status').textContent = status;

// Lets tests look at the fighter from the browser. Not used by the page.
if (import.meta.env.DEV) window.preview = { renderer, scene, camera, turn, get mixer() { return mixer; }, get action() { return action; } };
if (import.meta.env.DEV) window.preview.sheet = (shots) => { // draws close-ups for checking: [joint, up, distance, angle, height]
  let page = document.getElementById('sheet');
  if (!page) { page = document.createElement('canvas'); page.id = 'sheet'; page.width = 840; page.height = 880; page.style.cssText = 'position:fixed;left:0;top:0;z-index:99'; document.body.append(page); }
  const joints = {}, eye = camera.clone(), { domElement } = renderer, side = Math.min(domElement.width, domElement.height);
  scene.traverse((o) => { if (o.name) joints[o.name] ??= o; });
  Object.assign(eye, { aspect: domElement.width / domElement.height, fov: 30, near: 0.02 });
  shots.forEach(([joint, up, far, angle, high], i) => {
    const at = new THREE.Vector3().setFromMatrixPosition(joints[joint].matrixWorld);
    at.y += up;
    eye.position.set(at.x + Math.sin(angle) * far, at.y + high, at.z + Math.cos(angle) * far);
    eye.lookAt(at); eye.updateProjectionMatrix();
    renderer.render(scene, eye);
    page.getContext('2d').drawImage(domElement, (domElement.width - side) / 2, (domElement.height - side) / 2, side, side, (i % 2) * 420, (i >> 1) * 440, 420, 440);
  });
};
