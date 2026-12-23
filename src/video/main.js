import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createArena, createMaterials, fitSky } from '../preview/look.js';
import { createStandin } from '../preview/standin.js';
import { videoToMove } from './convert.js';
import { LONGEST, trackVideo } from './tracker.js';

const $ = (id) => document.getElementById(id);
const video = $('video'), stage = $('stage'), dots = $('dots');

// ---- fighter side
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
stage.append(renderer.domElement);
const scene = new THREE.Scene();
createArena(scene);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
const middle = new THREE.Vector3(0, 1, 0);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enablePan = false;
orbit.maxPolarAngle = 1.6;
orbit.minDistance = 2.5;
orbit.maxDistance = 12;
const fighter = createStandin(createMaterials());
scene.add(fighter.root);
const mixer = new THREE.AnimationMixer(fighter.root);
const hips = fighter.joints.find((j) => j.name === 'hips');
const idle = mixer.clipAction(fighter.moves.find((m) => m.name === 'idle').clip).play();

function look(turn) {
  const distance = Math.max(4.6, 3.4 / camera.aspect);
  orbit.target.copy(middle);
  camera.position.set(Math.sin(turn) * distance, middle.y + 0.15, Math.cos(turn) * distance);
  orbit.update();
}
new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitSky(scene, camera.aspect);
}).observe(stage);

// ---- video side
let frames = null, move = null, action = null, from = 0, to = 0, busy = false, job = 0;
const say = (text) => { $('status').textContent = text; };
const LINES = [[11, 12], [23, 24], [11, 23], [12, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [27, 31], [24, 26], [26, 28], [28, 32]];

function drawBody() {
  const w = dots.clientWidth, h = dots.clientHeight;
  if (dots.width !== w || dots.height !== h) { dots.width = w; dots.height = h; }
  const g = dots.getContext('2d');
  g.clearRect(0, 0, w, h);
  const picture = frames?.[Math.min(Math.floor(video.currentTime * 30 + 0.01), frames.length - 1)]?.picture;
  if (!picture || !$('lines').checked) return;
  const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
  const at = ({ x, y }) => [(w - video.videoWidth * scale) / 2 + x * video.videoWidth * scale, (h - video.videoHeight * scale) / 2 + y * video.videoHeight * scale];
  g.lineWidth = 3; g.lineCap = 'round';
  for (const [a, b] of LINES) {
    g.strokeStyle = Math.min(picture[a].visibility, picture[b].visibility) > 0.5 ? '#7dffb0' : '#ff6a5a'; // red = the tracker is guessing
    g.beginPath(); g.moveTo(...at(picture[a])); g.lineTo(...at(picture[b])); g.stroke();
  }
}

function ready(on) { for (const id of ['play', 'seek', 'start', 'end', 'hit']) $(id).disabled = !on; }

async function open(url, name) {
  const mine = ++job; // choosing another video cancels this one
  while (busy) await new Promise((r) => setTimeout(r, 50));
  if (mine !== job) return;
  busy = true;
  ready(false);
  frames = move = null;
  $('result').textContent = '';
  mixer.stopAllAction(); idle.play();
  try {
    say(`Opening ${name}…`);
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(new Error('This browser cannot play that video. Convert it to a normal MP4 (H.264) first.'));
      video.src = url;
    });
    video.pause();
    if (!video.videoWidth) throw new Error('This browser can hear that video but not see it. Convert it to a normal MP4 (H.264) first.');
    $('progress').hidden = false;
    const tracked = await trackVideo(video, (part) => {
      if (mine !== job) throw new Error('Stopped');
      $('progress').value = part;
      say(`Watching the video… ${Math.round(part * 100)}%`);
    });
    move = videoToMove(tracked, name);
    frames = tracked;
    idle.stop();
    action = mixer.clipAction(move.clip).setLoop(THREE.LoopOnce).play();
    action.clampWhenFinished = true;
    from = 0; to = move.clip.duration;
    const sure = Math.round(move.found * move.clearness * 100);
    say(`Done. The tracker saw the body clearly ${sure}% of the time.${sure < 70 ? ' That is low, so expect mistakes.' : ''}${video.duration > LONGEST ? ` I used only the first ${LONGEST} seconds.` : ''}`);
    $('result').textContent = `I think this is: ${move.label}${move.speed ? ` (about ${move.speed.toFixed(1)} metres per second)` : ''}`;
    $('hit').hidden = move.hitTime === null;
    ready(true);
    look(move.turn);
    video.playbackRate = Number($('speed').value);
    video.currentTime = 0;
    setPlaying(true);
  } catch (error) {
    if (mine === job) { console.error(error); say(error.message); }
  } finally { busy = false; $('progress').hidden = true; }
}

function setPlaying(on) {
  if (on) video.play().catch(() => {}); else video.pause();
  $('play').textContent = on ? 'Pause' : 'Play';
}
function jump(time) { setPlaying(false); video.currentTime = time; }

$('file').onchange = () => { const [file] = $('file').files; if (file) open(URL.createObjectURL(file), file.name); $('file').value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('drop'); });
addEventListener('dragleave', () => document.body.classList.remove('drop'));
addEventListener('drop', (e) => {
  e.preventDefault(); document.body.classList.remove('drop');
  const [file] = e.dataTransfer.files; if (file) open(URL.createObjectURL(file), file.name);
});
$('play').onclick = () => setPlaying(video.paused);
$('seek').oninput = () => jump(Number($('seek').value) * move.clip.duration);
$('speed').oninput = () => { video.playbackRate = Number($('speed').value); };
$('start').onclick = () => { if (video.currentTime < to - 0.1) from = video.currentTime; };
$('end').onclick = () => { if (video.currentTime > from + 0.1) to = video.currentTime; };
$('hit').onclick = () => jump(move.hitTime + 0.002); // just past the frame edge, so the right picture shows
$('sameView').onclick = () => look(move?.turn ?? 0);
$('gameView').onclick = () => look(0);

// Videos placed in assets/videos get their own buttons.
const saved = import.meta.glob('/assets/videos/*.{mp4,webm,mov,m4v,MP4,MOV}', { query: '?url', import: 'default', eager: true });
$('saved').replaceChildren(...Object.entries(saved).map(([path, url]) => {
  const button = document.createElement('button'), name = path.split('/').at(-1);
  button.textContent = name;
  button.onclick = () => open(url, name);
  return button;
}));

const spot = new THREE.Vector3();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const delta = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (busy) return; // give the body tracker all the computer's power
  if (move) {
    // The video is the clock, so the fighter and the person are always at the same moment.
    if (!video.paused && (video.currentTime >= to || video.currentTime < from - 0.05)) video.currentTime = from;
    if (video.ended && $('play').textContent === 'Pause') { video.currentTime = from; video.play().catch(() => {}); }
    action.paused = false;
    action.time = Math.min(video.currentTime, move.clip.duration);
    mixer.update(0);
    $('seek').value = video.currentTime / move.clip.duration;
    $('time').textContent = `${video.currentTime.toFixed(2)} / ${move.clip.duration.toFixed(2)} s`;
    // Follow the fighter if the person walks around.
    hips.getWorldPosition(spot).setY(middle.y);
    camera.position.add(spot).sub(orbit.target);
    orbit.target.copy(spot);
  } else mixer.update(delta);
  drawBody();
  orbit.update();
  renderer.render(scene, camera);
});
look(0);
