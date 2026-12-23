# Shadow Rise: game plan

**The project was finished at this version (23 December 2026).** What is not ticked below was planned but not built.

**Current phase: 1, the prototype** (step 5 of 5: a simple computer enemy. all six opponents have their own way of fighting, with easy, normal and hard)

Numbers here are starting points. Change them after playing.

## The idea

Everyone is born with one secret move. The Hollow King steals birth moves, and yours is the one he couldn't take. Defeat his six villains, copy their moves, and combine them with your birth move to create super attacks.

- One-against-one in a 3D arena, seen from the side, with free walking in every direction, best of three rounds
- Black silhouette fighters in front of beautiful backgrounds
- The fortress has two looks (G changes it): photos of real stone, wood, iron and sky from Poly Haven (CC0, in `public/arena`), and the old one made only in code
- Smooth, weighty animation inspired by Shadow Fight, with original characters and art
- Skill wins: no energy limits, forced grinding or paying to win

## Controls

A / D walk left and right, W / S walk inside and outside (or the arrow keys), Space jump, C crouch, hold C and walk to crawl (only low kicks reach you), Shift + a direction to dodge roll (nothing can hit you at the start of it, but you can be hit as you come up), J punch, K kick, I energy move, U booster, L block. An attack goes straight once it starts, so stepping aside in time makes it miss. Hold C + L to block low kicks; a standing block stops everything else. N changes the opponent. The super key will be chosen when it is built.

**Combos** (each hit must land): J J J, J J K, K J, K K K, and C+J then J.

## Creating moves

Players and AI build moves from the same blocks. A normal attack has **10 points**.

| Block | Cost |
|---|---|
| Damage | 1 point per 5 damage |
| Speed | Slow 0, medium 2, fast 4 |
| Range | Close 0, middle 1, far 3 |
| Effect | None 0, push 1, burn 2, stun 4 |

- **Allowed:** Fire Hook = 25 damage (5) + medium (2) + middle (1) + burn (2) = 10
- **Rejected:** 100 damage (20) + fast (4) + far (3) + stun (4) = 31

## Move types

| Type | Rule |
|---|---|
| Attack | 10 points |
| Defence | 8 points: block, dodge, counter or heal, with a waiting time after use |
| Finisher | 20 points; needs full energy and an enemy below 20% health |
| Birth move | Given at character creation; can never be copied or changed |
| Super | Birth move + a learned move; once per fight |

"Energy" here means a bar that fills during a fight. It never limits how often someone can play. It fills by the damage you do, plus half the damage you take; a miss gives nothing. Until created moves arrive, half a bar gives a short weapon scene and a full bar a long one.

**Energy moves use the fighter's own weapon.** Everything stands still while he draws it. The first strike can be dodged or blocked, and a miss leaves him open. If it lands, the scene plays (two more strikes for half a bar, five for a full one), and the last strike throws the enemy away. Names: Monsoon Blade (king, curved sword), Winter Gate (Viking, axe), Twin Moons (samurai, two swords), Falling Hawks (archer, bow), Last Order (Spartan, short sword), Night Hunt (jaguar warrior, stone-bladed club), Broken Reflection (warrior woman, straight sword).

**Fighting styles:** a fighter can have an own version of all 11 punches and kicks. Buttons, combos, damage and timing are the same for every style; only the movement and the reach differ. Built so far: Viking (hammer fists, headbutt, stomps) and jaguar warrior (claws, leaps, low spins). Still to come: samurai, archer, Spartan and warrior woman, who use the king's moves for now.

**Knockout endings:** every knockout ends with something giant, whatever the last hit was: king = royal war elephant, jaguar warrior = tiger, Viking = ice that freezes and breaks, archer = rain of giant arrows, samurai = moon and a giant sword, Spartan = lightning, warrior woman = giant mirrors that break. They never come at any other time. If the time runs out or both fall together, there is no such ending.

**Booster:** once per round each fighter can power up for 5 seconds: every hit does 40% more damage and he moves 30% faster. A hit while he is powering up stops it, but he can try again. The clock stops during the scene of an energy move.

**Health:** 350. A power hit (energy move) that lands gives health back: 20 for half a bar, 40 for a full bar, never above full. A blocked hit does a fifth of its damage and heals nothing. At zero health the fighter falls: K.O.

**Rounds:** the first to win two rounds wins the fight. Each round lasts at most 5 minutes, and the player must win by knockout: if time runs out, the player loses the round. Health is full again each round; energy is kept. If both fall together, both get a point, and level at two each means one last round.

**Saved to win from enemies:** crescent kick and hook kick.

**Super example:** Shadow Step (teleport behind the enemy) + Fire Hook = Shadow Inferno, a burning punch from behind.

**Move slots:** 4 attacks, 2 defences, 1 finisher, 1 birth move, 1 super.

## Copying moves

- After a win, choose one move the enemy used against you.
- It starts at 80% power and reaches 100% with practice.

## Stages

Each stage: 3 normal fighters, a bodyguard, the villain, then copy a move and create or upgrade moves.

| Stage | Villain | Style | Teaches |
|---|---|---|---|
| 1 | The Gatekeeper | Slow, heavy hits | Blocking |
| 2 | The Twin Blade | Fast combos | Dodging |
| 3 | The Archer Monk | Far attacks | Closing distance |
| 4 | The Mirror | Copies your moves | Changing your style |
| 5 | The Beast | Grabs and burns | Timing and counters |
| 6 | The Hollow King | Creates moves against you | Using everything |

## AI

| Part | Job | How |
|---|---|---|
| Fighter brain | Fights in real time | Small neural network trained by self-play (PPO) |
| Thinking brain (optional) | Villain talk and new moves | Small language model of about 0.8B, or the player's own API key |
| Rule checker | Decides what is legal | Normal code |

- New moves are created between fights, never during one.
- Villains have human-like reaction delays.
- Without a language model, the game uses written dialogue and coded move choices.
- Train the fighter brain only after the fight rules are stable, because rule changes mean retraining.

## Build phases

- [x] **0. Animation test:** one shadow fighter with idle, walk, punch, kick and fall. Does it look good?
- [ ] **1. Prototype:** two fighters, movement, punch, kick, block, health and rounds
  1. Walking, jumping and crouching
  2. Punches and kicks that hit, combos and the energy bar
  3. Health bars, healing, blocking and the K.O.
  4. Rounds and a timer
  5. A simple computer enemy
- [ ] **2. Good feel:** hit pauses, knockback, hit reactions, sound (built, all made with code), slow-motion final hit
- [ ] **3. Stage 1:** three fighters, a bodyguard and the Gatekeeper, with simple coded enemies
- [ ] **4. Special systems:** move creator, birth moves, copying, supers and finishers
- [ ] **5. AI:** trained fighter brain, then villain talk and move creation
- [ ] **6. The rest:** stages 2 to 6, music and story

**First goal: finish phases 0 to 3**, one complete stage that is fun. Online play is for much later.

## Still to decide

- The list of birth moves and how a player gets one
- Which weapons appear, if any
- Whether the game gets phone controls
