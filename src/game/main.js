// The game page: reads the keys, runs the fight rules 60 times a second, and draws the result.
import * as THREE from 'three';
import { archer } from '../characters/archer.js';
import { jaguar } from '../characters/jaguar.js';
import { king } from '../characters/king.js';
import { mirror } from '../characters/mirror.js';
import { samurai } from '../characters/samurai.js';
import { spartan } from '../characters/spartan.js';
import { viking } from '../characters/viking.js';
import { createFortress } from '../arena/fortress.js';
import { changeLook, loadReal } from '../arena/real.js';
import { createMaterials, glow } from '../preview/look.js';
import { createPower } from '../preview/power.js';
import { settings } from '../preview/settings.js';
import { energyMove, inIntro, isFinishing, isWaiting } from '../rules/fight.js';
import { createMatch, isLastRound, stepMatch } from '../rules/match.js';
import { ENERGY_MOVES, MOVES, plainMove } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';
import { FALLS } from '../characters/falls.js';
import { createEnding } from '../characters/endings.js';
import { createActor, fallOf } from './actor.js';
import { createEffects } from './effects.js';
import { createKeyboard } from './keyboard.js';
import { createOpponent } from './practice.js';
import { createEar } from './hear.js';
import { createSounds } from './sounds.js';

const STEP = 1 / 60;
const OPPONENTS = [viking, samurai, archer, mirror, jaguar, spartan]; // the N key goes to the next one
let opponent = 0, changing = false;
let enemy = OPPONENTS[opponent].name;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); // asks for the stronger graphics chip
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
document.querySelector('#news').hidden = false; document.querySelector('#news b').textContent = 'Loading…';
const arena = createFortress(scene, await loadReal(renderer));
const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 400);

const keyboard = createKeyboard();
const sounds = createSounds();
const ear = createEar(); // decides which sound belongs to what happens in the fight, see hear.js
const practice = createOpponent(OPPONENTS[opponent].style); // presses the buttons for the opponent
// Each fighter has their own glow, so the fire lights up only the one who uses it.
const glows = [0, 1].map(() => ({ ...glow, power: { value: 0 }, colour: { value: new THREE.Color() } }));
function makeActor(look, i) {
  const actor = createActor(createMaterials(undefined, glows[i]), look);
  actor.spirit = look.spirit ? createEnding(look.spirit, look.power.colour) : null; // the giant animal, ice, arrows... that ends his knockouts
  actor.weapon = look.weapon.style; actor.ending = look.spirit; // for the sounds
  return actor;
}
const addActor = (actor) => scene.add(actor.root, ...(actor.spirit ? [actor.spirit.root] : []));
const actors = [makeActor(king, 0), makeActor(OPPONENTS[opponent], 1)]; // you, then your opponent
const ready = new Map([[opponent, actors[1]]]); // opponents that were already built
actors.forEach(addActor);
const effects = createEffects(scene);
const fire = createPower(scene);
// Draws everything once while the game is loading, the hidden animals too, so nothing has to be prepared in the middle of a fight.
async function prepare() {
  await renderer.compileAsync(scene, camera);
  const hidden = actors.filter((actor) => actor.spirit).map((actor) => actor.spirit.root);
  for (const root of hidden) { root.visible = true; root.position.set(0, 0, 0); }
  renderer.render(scene, camera);
  for (const root of hidden) root.visible = false;
}
// Moves the giant animals. Returns the one that you can see now, for the camera.
function showSpirits(spots, mix) {
  let seen = null;
  actors.forEach(({ spirit, power }, i) => {
    if (!spirit) return;
    const fighter = fight.fighters[i], { aimX, aimZ, facing } = fighter;
    const calling = fighter.action === 'scene' && MOVES[fighter.move].scene.hits.some((hit) => hit.spirit);
    spirit.update(calling ? fighter.frame + mix + (MOVES[fighter.move].scene.ahead ?? 0) : null, { x: spots[i].x, z: spots[i].z, aimX, aimZ }, facing,
      (x, z, strong) => { effects.dust(x, z, strong); jolt(strong); sounds.play({ name: 'stomp', loud: Math.min(0.5 + strong * 0.4, 1.2), side: sideOf(x, z) }); }, (x, y, z) => effects.ember(x, y, z, power.colour));
    if (spirit.showing) seen = { spirit, user: i, facing };
  });
  return seen;
}
const BOOST_GLOW = 0.55; // how strongly a fighter with a booster glows (1 = as much as during an energy move)
const isBoosted = (fighter) => fighter.boost > 0 && !fight.over;
let burning = null; // which fighter (0 or 1) the fire is on
function showFire(delta) {
  const acting = fight.fighters.findIndex((f) => MOVES[f.move]?.scene && (f.action === 'attack' ? f.frame < MOVES[f.move].start + 20 : f.action === 'scene' && f.frame < MOVES[f.move].scene.hits.at(-1).at + 24));
  // Otherwise it burns on a fighter with a booster. If both have one, it stays where it is and the other one only glows.
  const user = acting >= 0 ? acting : burning !== null && isBoosted(fight.fighters[burning]) ? burning : fight.fighters.findIndex(isBoosted);
  if (user >= 0 && user !== burning) {
    burning = user;
    fire.follow(actors[user].joints, actors[user].tips, glows[user].power);
  }
  // An energy move has its own colour, the booster has the colour of the outfit.
  if (user >= 0) for (const { colour } of [glow, glows[user]]) colour.value.set(acting >= 0 ? actors[user].power.colour : actors[user].boost);
  fire.toggle(user >= 0, acting >= 0 ? 1 : BOOST_GLOW);
  fire.update(delta);
  glows.forEach(({ power, colour }, i) => {
    if (i === burning) return;
    if (isBoosted(fight.fighters[i])) colour.value.set(actors[i].boost);
    power.value = THREE.MathUtils.damp(power.value, isBoosted(fight.fighters[i]) ? BOOST_GLOW : 0, 6, delta);
  });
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

// The starting pose while "Round 1" is shown, and the winner's pose after a knockout.
const WIN_WAIT = 80; // frames before the winner celebrates, so you see the other one fall first
function showing(i, mix) {
  const { phase, frame, fight: { over } } = match;
  if (phase === 'ready') return { name: 'start', time: (frame + mix) / 60 };
  if (over?.winner === i && frame > WIN_WAIT) return { name: 'win', time: (frame + mix - WIN_WAIT) / 60 };
  return null;
}

// The big words in the middle: [title, small line below], or null for nothing.
function news() {
  if (changing) return ['Loading…', ''];
  const { phase, frame, round, fight: { over } } = match;
  if (phase === 'ready') return [isLastRound(match) ? 'Last round' : `Round ${round}`, round === 1 ? `against ${enemy}` : ''];
  if (phase === 'fight') return frame < 45 ? ['Fight!', ''] : null;
  if (!over.timeUp && frame < 24) return null; // let him fall first
  const title = over.timeUp ? 'Time is up!' : 'K.O.';
  const why = over.timeUp ? 'You had to knock him out. ' : '';
  if (phase === 'over') return [title, `${why}${match.winner === 0 ? 'You win the fight!' : `${enemy} wins the fight.`} Press R to fight again.`];
  return [title, why + ({ 0: 'You win this round!', 1: `${enemy} wins this round.` }[over.winner] ?? 'Both fell: a point each.')];
}
const newsBox = document.getElementById('news'), newsTitle = newsBox.querySelector('b'), newsText = newsBox.querySelector('p');
const timer = document.getElementById('timer');
const HURRY = 30; // the timer turns red for this many last seconds
const dots = [...document.querySelectorAll('.dots')].map((row) => {
  row.replaceChildren(...Array.from({ length: tuning.roundsToWin }, () => document.createElement('i')));
  return [...row.children];
});
const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };
function showRound() {
  const words = news();
  newsBox.hidden = !words;
  newsBox.classList.toggle('ko', Boolean(words) && words[0] === 'K.O.');
  if (words) { write(newsTitle, words[0]); write(newsText, words[1]); newsText.hidden = !words[1]; }
  const seconds = Math.ceil(match.timeLeft / 60);
  write(timer, `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
  timer.classList.toggle('hurry', seconds <= HURRY);
  dots.forEach((row, i) => row.forEach((dot, n) => dot.classList.toggle('won', n < match.wins[i])));
}
const soundText = document.getElementById('sound');
const showSound = () => { soundText.textContent = sounds.on ? 'sound on' : 'sound off'; };
showSound();
const practiceText = document.getElementById('practice');
const showPractice = () => { practiceText.textContent = `${enemy} ${practice.mode}`; };
showPractice();

const bars = [...document.querySelectorAll('.energy')].map((bar) => ({ bar, fill: bar.querySelector('i'), text: bar.querySelector('span') }));
function showEnergy() {
  fight.fighters.forEach((fighter, i) => {
    const ready = energyMove(fighter);
    bars[i].fill.style.width = `${(fighter.energy / tuning.energyFull) * 100}%`;
    bars[i].bar.classList.toggle('ready', Boolean(ready));
    bars[i].bar.classList.toggle('full', plainMove(ready) === ENERGY_MOVES[0]);
    const text = ready && i === 0 ? `Press I: ${actors[0].power.name}${plainMove(ready) === ENERGY_MOVES[0] ? ', full power!' : ''}` : 'Energy';
    write(bars[i].text, text);
  });
}

// An energy move is shown like a small film.
const SCENE = {
  close: 0.8,     // how close the camera goes while he draws his weapon (1 = no change)
  up: 0.5,        // and how many metres higher it looks, so the raised weapon fits in the picture
  front: 48,      // and how far it swings around to see his face (degrees)
  strikes: 0.74,  // how close it stays during the strikes
  last: 0.9,      // and at the last one
  angles: [16, -20, 26, -14, 30, 8], // where it looks from, a new one after each strike (degrees)
  stop: 0.055,    // seconds everything stops when a strike lands
  stopLast: 0.12, // and at the last one
  slow: 0.45,     // how fast time runs just before the last strike (1 = normal)
  sparks: 12,     // sparks at each strike
  beast: 14,      // where it looks from while a giant animal is there (degrees)
};
let stopped = 0; // seconds left of such a stop
// Who is doing an energy move right now: { user, fighter, drawing: still taking out the weapon }, or null.
function film() {
  const user = fight.fighters.findIndex((f) => inIntro(f) || (f.action === 'scene' && f.strike < MOVES[f.move].scene.hits.length));
  if (user < 0) return null;
  const fighter = fight.fighters[user];
  return { user, fighter, drawing: fighter.action === 'attack' };
}
const powerBox = document.getElementById('power'), powerName = powerBox.querySelector('b');
let filmLeft = 0; // seconds that the black bars stay after the last strike
function showFilm(now, delta) {
  filmLeft = now ? NEAR_TIME : Math.max(filmLeft - delta, 0);
  document.body.classList.toggle('film', Boolean(now) || filmLeft > 0);
  powerBox.classList.toggle('on', Boolean(now?.drawing));
  if (!now?.drawing) return;
  const { name, colour } = actors[now.user].power;
  write(powerName, name);
  powerBox.style.setProperty('--glow', `#${colour.toString(16).padStart(6, '0')}`);
  powerBox.classList.toggle('right', now.fighter.facing < 0);
}

// The booster: a bar that runs empty, a burst of dust and sparks when it begins, and its name on the screen for a moment.
const boostBars = [...document.querySelectorAll('.boost')].map((bar) => ({ bar, fill: bar.querySelector('i'), text: bar.querySelector('span') }));
function showBoost() {
  fight.fighters.forEach((fighter, i) => {
    const { bar, fill, text } = boostBars[i], on = isBoosted(fighter);
    bar.classList.toggle('on', on);
    healthBars[i].bar.classList.toggle('boosted', on);
    bar.style.setProperty('--glow', `#${actors[i].boost.toString(16).padStart(6, '0')}`);
    healthBars[i].bar.style.setProperty('--glow', `#${actors[i].boost.toString(16).padStart(6, '0')}`);
    fill.style.width = `${on ? (fighter.boost / tuning.boostTime) * 100 : fighter.boosted ? 0 : 100}%`;
    write(text, on ? `Booster ${(fighter.boost / 60).toFixed(1)}` : fighter.boosted ? 'Booster used' : i === 0 ? 'Press U: booster' : 'Booster');
  });
}
function showBursts() {
  fight.fighters.forEach((fighter, i) => {
    if (fighter.action !== 'boost' || fighter.frame !== tuning.boostStart) return;
    effects.dust(fighter.x, fighter.z, 1.3);
    for (let k = 0; k < 8; k++) effects.sparks(fighter.x, 1.1, fighter.z, Math.cos((k / 4) * Math.PI), Math.sin((k / 4) * Math.PI), 5, actors[i].boost);
    jolt(0.9); nearLeft = NEAR_TIME * 0.7;
  });
}

// The knockout: time almost stops at the last hit, then runs slowly, and speeds up again before he lands.
const KO = {
  freeze: 0.13,   // seconds that the last hit stands still
  slow: 0.24,     // how fast time runs after that (1 = normal)
  until: 1.15,    // seconds after the hit when time starts to speed up again
  normal: 1.7,    // and when it is back to normal
  sparks: 34,     // how many sparks fly off
  shake: 0.6,     // how hard the ground shakes when he lands (0 = off)
};
let koTime = null; // real seconds since the last hit, or null
function pace() {
  if (koTime !== null) return koPace();
  if (stopped > 0) return 0;
  const now = film();
  if (!now || now.drawing) return 1;
  const { hits } = MOVES[now.fighter.move].scene, left = hits.at(-1).at - now.fighter.frame;
  return left < 14 && now.fighter.strike === hits.length - 1 ? SCENE.slow : 1;
}
const koPace = () => (koTime < KO.freeze ? 0 : koTime < KO.freeze ? 0 : THREE.MathUtils.lerp(KO.slow, 1, THREE.MathUtils.smoothstep(koTime, KO.until, KO.normal)));
// Dust, and a jolt, each time a falling body hits the floor.
function showThuds() {
  for (const fighter of fight.fighters) {
    if (fighter.action !== 'down') continue;
    for (const [time, behind, power] of FALLS[fallOf(fighter)].thuds) {
      if (fighter.frame !== Math.round(time * 60)) continue;
      const { x, z } = actors[fight.fighters.indexOf(fighter)].root.position; // where he is drawn, which near the edge is a little further in
      effects.dust(x - fighter.aimX * behind, z - fighter.aimZ * behind, power);
      jolt(power * KO.shake);
      sounds.play({ name: 'fall', loud: 0.4 + power * 0.6, side: sideOf(x, z) });
    }
  }
}

let match, fight, before, turnBefore = 0, view = null;
// Where something is in the picture, from -1 (left) to 1 (right), so you hear it from that side.
function sideOf(x, z) {
  const [a, b] = fight.fighters;
  return ((x - (a.x + b.x) / 2) * Math.cos(fight.turn) - (z - (a.z + b.z) / 2) * Math.sin(fight.turn)) / 4;
}
const places = () => fight.fighters.map(({ x, y, z }) => ({ x, y, z }));
// Puts both fighters back at their starting places, for a new fight or a new round.
function beginRound() {
  fight = match.fight;
  before = places(); turnBefore = fight.turn;
  view = null; koTime = null; stopped = 0;
  for (const actor of actors) actor.forget();
  for (const { bar } of healthBars) bar.classList.remove('healed');
}
function restart() { match = createMatch([king.style, OPPONENTS[opponent].style ?? 'plain']); beginRound(); }
restart();
// Swaps in the next opponent and starts a new fight. The first time, he has to be built, which takes a moment.
async function nextOpponent() {
  if (changing) return;
  changing = true;
  showRound();
  await new Promise((done) => setTimeout(done, 60)); // lets "Loading…" appear first
  opponent = (opponent + 1) % OPPONENTS.length;
  if (!ready.has(opponent)) ready.set(opponent, makeActor(OPPONENTS[opponent], 1));
  const actor = ready.get(opponent);
  scene.remove(actors[1].root);
  if (actors[1].spirit) scene.remove(actors[1].spirit.root);
  actors[1] = actor;
  addActor(actor);
  restart(); // the old fight must not be drawn with the new fighter
  burning = null; // the fire has to find the new fighter's hands and feet
  await prepare();
  enemy = OPPONENTS[opponent].name;
  practice.use(OPPONENTS[opponent].style);
  showPractice();
  restart();
  changing = false;
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.code === 'KeyG') changeLook(); // realistic or old background
  if (event.code === 'KeyM') { sounds.toggle(); showSound(); }
  if (event.code === 'KeyR') restart();
  if (event.code === 'KeyN') nextOpponent();
  if (event.code === 'KeyO') { practice.change(); showPractice(); }
  if (event.code === 'KeyB') effects.toggleBoxes();
  if (event.code === 'KeyE') for (const fighter of fight.fighters) fighter.energy = tuning.energyFull; // for practice: fills both energy bars
});

// How the camera moves. Angles are degrees. It always looks at the fight from the side, so it turns when you walk around the enemy
// (how quickly is turnEase and turnMost in tuning.js).
const CAMERA = {
  drift: 3,       // how far it slowly floats from side to side
  headroom: 2.6,  // metres kept in the picture above the floor (lower = closer)
  above: 0.35,    // how far it looks down on the fight, so you can see who stands deeper (0 = straight from the side)
  intro: 34,      // where it starts turning from at the beginning of a round
  big: 0.8,       // how close it goes for an energy hit (1 = no change)
  ko: 1.08,       // and after a K.O.
  koHit: 0.82,    // during the slow motion of a K.O.
  koTurn: 32,     // how far it turns around a knockout
};
// A short jolt when an energy move lands.
const SHAKE = 0.07; // metres (0 = off)
const shake = { left: 0, long: 0.45, power: 1 };
function jolt(power) { shake.left = shake.long; shake.power = power; }
const NEAR_TIME = 0.7; // seconds the camera stays close after an energy hit
let nearLeft = 0, cameraClock = 0;

// Keeps both fighters in the picture. spots: where they are; y includes a little of where they are going. side: the direction the rules look from.
function aim(spots, side, delta, beast) { // beast: from showSpirits
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), { degToRad, smoothstep } = THREE.MathUtils;
  cameraClock += delta; nearLeft = Math.max(nearLeft - delta, 0);
  const over = match.fight.over && !match.fight.over.timeUp, slow = koTime !== null && koTime < KO.until;
  const now = koTime === null ? film() : null, lean = now?.drawing || (now && beast) ? 0.75 : 0.5; // while he draws his weapon the camera looks at him more than at the other
  const mine = now ? spots[now.user] : spots[0], other = now ? spots[1 - now.user] : spots[1];
  const x = mine.x * lean + other.x * (1 - lean), z = mine.z * lean + other.z * (1 - lean);
  const intro = match.phase === 'ready' ? 1 - smoothstep(match.frame / tuning.readyTime, 0, 0.92) : 0;
  const show = !now ? 0 : now.drawing ? SCENE.front * now.fighter.facing : beast ? SCENE.beast * beast.facing : SCENE.angles[now.fighter.strike % SCENE.angles.length] * now.fighter.facing;
  const extra = degToRad(Math.sin(cameraClock * 0.32) * CAMERA.drift + (over ? CAMERA.koTurn : 0) + show);
  view ??= { x, z, extra, far: null, up: 0 };
  const ease = (rate) => 1 - Math.exp(-delta * rate);
  view.x += (x - view.x) * ease(7); view.z += (z - view.z) * ease(7);
  view.extra += (extra - view.extra) * ease(now ? 6 : slow ? 1.8 : over ? 1.3 : 2.2);
  view.up += ((now?.drawing ? SCENE.up : 0) - view.up) * ease(6);
  const angle = side + view.extra + degToRad(CAMERA.intro) * intro;

  // How far apart they are in the picture, and in depth. The closer one looks bigger, so needs a little more room.
  const dx = spots[1].x - spots[0].x, dz = spots[1].z - spots[0].z, turn = side + view.extra;
  const apart = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) / 2, deep = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)) / 2;
  const across = (apart + 1) / (tan * Math.min(camera.aspect, 2)) + deep;
  const tall = (CAMERA.headroom + Math.max(spots[0].y, spots[1].y, 0)) / (1.78 * tan) + deep;
  const part = !now ? 1 : now.drawing ? SCENE.close : now.fighter.strike >= MOVES[now.fighter.move].scene.hits.length - 1 ? SCENE.last : SCENE.strikes;
  let far = now ? tall * part : Math.max(tall, across) * (slow ? CAMERA.koHit : over ? CAMERA.ko : nearLeft ? CAMERA.big : 1);
  if (beast) far = Math.max(far, beast.spirit.room / (1.78 * tan) + 1.2); // far enough to see the whole animal
  view.far ??= far;
  view.far += (far - view.far) * ease(now ? 7 : slow ? 6 : over ? (far > view.far ? 3 : 1.6) : far > view.far ? 9 : nearLeft ? 9 : 2.5); // back away fast, come closer gently

  shake.left = Math.max(shake.left - delta, 0);
  const bump = SHAKE * shake.power * (shake.left / shake.long) ** 2 * Math.sin(shake.left * 75);
  const away = view.far * (1 + intro * 0.55), height = away * tan * 0.78 + view.up; // keeps the floor near the bottom of the picture
  camera.position.set(view.x + Math.sin(angle) * away, height + 0.25 + CAMERA.above * (away / 6) + intro * 1.2 + bump, view.z + Math.cos(angle) * away);
  camera.lookAt(view.x, height + bump, view.z);
}

// Keys only reach the page you clicked last, so say so when that is not the game.
const startScreen = document.getElementById('start');
const showFocus = () => { startScreen.hidden = document.hasFocus(); };
addEventListener('focus', showFocus);
addEventListener('blur', showFocus);
addEventListener('pointerdown', () => { window.focus(); startScreen.hidden = true; });
showFocus();
const keyLabels = [...document.querySelectorAll('[data-input]')]; // they light up when a key is heard

// Keeps the game smooth: when it gets slow, the picture is drawn with fewer dots (a little softer).
const SMOOTH = 28;       // pictures a second to aim for on a slow computer
const SOFTEST = 0.65;    // never go below this sharpness (1 = full)
const quality = { sharp: 1, time: 0, count: 0 };
const useSharpness = () => renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * quality.sharp);
function keepSmooth(delta) {
  if (delta >= 0.1) { quality.time = quality.count = 0; return; } // a pause, not slow drawing
  quality.time += delta; quality.count++;
  if (quality.time < 1.5) return;
  const speed = quality.count / quality.time;
  quality.time = quality.count = 0;
  if (speed >= SMOOTH * 0.93 || quality.sharp <= SOFTEST) return;
  quality.sharp = Math.max(quality.sharp - (speed < SMOOTH * 0.8 ? 0.15 : 0.08), SOFTEST);
  useSharpness(); fitWindow();
}

function resize() { quality.sharp = 1; useSharpness(); fitWindow(); }
function fitWindow() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  fire.resize(innerHeight * renderer.getPixelRatio(), camera.fov);
  effects.resize(innerHeight * renderer.getPixelRatio(), camera.fov);
}
addEventListener('resize', resize);
resize();

// Wait until every material is ready, so the arena never appears in pieces.
newsBox.hidden = false;
newsTitle.textContent = 'Loading…';
await prepare();

let last = performance.now(), waiting = 0;
renderer.setAnimationLoop((now) => {
  const delta = Math.min((now - last) / 1000, 0.1); // after a long pause, do not rush to catch up
  last = now;
  const playing = startScreen.hidden && !changing;
  sounds.pause(!startScreen.hidden); // quiet while you are in another window
  if (koTime !== null && playing) koTime += delta;
  if (playing) stopped = Math.max(stopped - delta, 0);
  const passed = playing ? delta * pace() : delta; // time in the fight, which is slower at a knockout
  if (playing) waiting += passed; // the fight waits while you are in another window
  while (waiting >= STEP) {
    before = places(); turnBefore = fight.turn;
    const mine = keyboard.read();
    stepMatch(match, [mine, match.phase === 'fight' ? practice.read(fight) : undefined]);
    if (match.fight !== fight) beginRound();
    for (const sound of ear.hear(match, actors)) sounds.play({ ...sound, side: sound.x === undefined ? 0 : sideOf(sound.x, sound.z) });
    for (const event of fight.events) {
      const last = fight.over && !event.blocked;
      effects.hit(event, last ? 1.8 : 1);
      if (last) {
        const { aimX, aimZ } = fight.fighters[event.by];
        effects.sparks(event.x, event.y, event.z, aimX, aimZ, KO.sparks);
        koTime = 0; waiting = STEP; // stop right here, on the hit
      }
      showHealing(event);
      if (!last && !MOVES[event.move].cost && isFinishing(fight)) { // the hit that brings the animal
        const { aimX, aimZ } = fight.fighters[event.by];
        effects.sparks(event.x, event.y, event.z, aimX, aimZ, KO.sparks);
        jolt(1); stopped = SCENE.stopLast; waiting = STEP;
      }
      if (MOVES[event.move].cost && !event.blocked) {
        const { aimX, aimZ } = fight.fighters[event.by];
        jolt(event.last ? 1.4 : 0.6);
        if (event.last) { nearLeft = NEAR_TIME; effects.dust(event.x, event.z, 1); }
        if (!last) {
          effects.sparks(event.x, event.y, event.z, aimX, aimZ, SCENE.sparks * (event.last ? 2 : 1));
          stopped = event.last ? SCENE.stopLast : SCENE.stop; waiting = STEP;
        }
      }
    }
    showThuds();
    showBursts();
    waiting -= STEP;
  }
  // The screen may refresh between two frames of the rules, so draw the point in between.
  const mix = waiting / STEP;
  const spots = fight.fighters.map((f, i) => Object.fromEntries(['x', 'y', 'z'].map((k) => [k, THREE.MathUtils.lerp(before[i][k], f[k], mix)])));
  // While one of them draws a weapon, the other one is frozen.
  const frozen = fight.fighters.map((f) => isWaiting(fight) && !inIntro(f));
  actors.forEach((actor, i) => actor.draw(fight.fighters[i], spots[i], frozen[i] ? 0 : passed, frozen[i] ? 1 : mix, showing(i, mix), actors[1 - i]));
  const beast = showSpirits(spots, mix);
  effects.update(fight, passed);
  showFire(passed);
  if (beast?.spirit.chill) { // ice or lightning on the one who is hit
    const { colour, power } = glows[1 - beast.user];
    colour.value.set(beast.spirit.chill.colour); power.value = beast.spirit.chill.power;
  }
  showHealth();
  showEnergy();
  showBoost();
  showRound();
  showFilm(film(), delta);
  // A body that is knocked out flies away from the spot the fighter stood on, so the camera follows the body itself.
  aim(spots.map(({ x, y, z }, i) => {
    const { action, aimX, aimZ, vy } = fight.fighters[i];
    if (action !== 'down') return { x, y: y + (y > 0 ? vy * 0.14 : 0), z };
    const hips = actors[i].joints.find((joint) => joint.name === 'hips').getWorldPosition(new THREE.Vector3());
    return { x: hips.x - aimX * 0.6, y: Math.max(hips.y - 0.75, 0), z: hips.z - aimZ * 0.6 };
  }), THREE.MathUtils.lerp(turnBefore, fight.turn, mix), delta, beast);
  for (const label of keyLabels) label.classList.toggle('on', Boolean(keyboard.held[label.dataset.input]));
  keepSmooth(delta);
  arena.update(delta, camera, innerHeight * renderer.getPixelRatio(), view);
  renderer.render(scene, camera);
});

// Lets tests look at the fight from the browser. Not used by the game.
if (import.meta.env.DEV) window.shadowRise = { sounds, get fight() { return fight; }, get match() { return match; }, tuning, renderer, scene };
