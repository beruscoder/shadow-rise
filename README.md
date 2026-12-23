<p align="center">
  <img src="docs/images/banner.jpg" alt="Shadow Rise: the seven fighters side by side" width="100%">
</p>

<p align="center">
  <b>A 3D fighting game that runs in your browser.</b><br>
  Weapon attacks, giant knockout endings, and opponents that fight back.<br>
  Built with plain JavaScript and Three.js. No game engine.
</p>

<p align="center">
  <img src="docs/images/fight.webp" alt="A fight between the king and the Gatekeeper" width="80%">
</p>

## The story

Everyone is born with one secret move. The Hollow King steals them, and yours is the one he couldn't take.

## Play it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/beruscoder/shadow-rise.git
cd shadow-rise
npm install
npm run game
```

Your browser opens by itself. Click the page once, so the game can hear your keys and play sound.

## The fighters

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/images/fighter-king.jpg" alt="The king"><br><b>You, the king</b><br>Curved sword<br><i>Monsoon Blade</i></td>
    <td align="center" width="25%"><img src="docs/images/fighter-viking.jpg" alt="The Gatekeeper"><br><b>The Gatekeeper</b><br>Axe<br><i>Winter Gate</i></td>
    <td align="center" width="25%"><img src="docs/images/fighter-samurai.jpg" alt="The Twin Blade"><br><b>The Twin Blade</b><br>Two swords<br><i>Twin Moons</i></td>
    <td align="center" width="25%"><img src="docs/images/fighter-archer.jpg" alt="The Archer Monk"><br><b>The Archer Monk</b><br>Bow<br><i>Falling Hawks</i></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/fighter-mirror.jpg" alt="The Mirror"><br><b>The Mirror</b><br>Straight sword<br><i>Broken Reflection</i></td>
    <td align="center"><img src="docs/images/fighter-beast.jpg" alt="The Beast"><br><b>The Beast</b><br>Stone-bladed club<br><i>Night Hunt</i></td>
    <td align="center"><img src="docs/images/fighter-spartan.jpg" alt="The Hollow King"><br><b>The Hollow King</b><br>Short sword<br><i>Last Order</i></td>
    <td></td>
  </tr>
</table>

Each opponent has its own way of fighting:

| Opponent | How they fight |
|---|---|
| The Gatekeeper | Walks straight at you and swings hard |
| The Twin Blade | Waits for your mistake, then hits |
| The Archer Monk | Keeps away and kicks from far |
| The Mirror | Fast, circles and rolls around you |
| The Beast | Attacks all the time, and often low |
| The Hollow King | Stands behind a block, then hits back |

## Knockout endings

Every knockout ends with something giant, and each fighter has their own.

| | |
|:---:|:---:|
| <img src="docs/images/ending-king.webp" alt="A royal war elephant appears"><br>**The king:** a royal war elephant | <img src="docs/images/ending-viking.webp" alt="Ice freezes the enemy and breaks"><br>**The Gatekeeper:** ice that freezes and breaks |
| <img src="docs/images/ending-samurai.webp" alt="A red moon and a giant sword"><br>**The Twin Blade:** a red moon and a giant sword | <img src="docs/images/ending-archer.webp" alt="Giant arrows rain down"><br>**The Archer Monk:** a rain of giant arrows |
| <img src="docs/images/ending-mirror.webp" alt="Giant mirrors break"><br>**The Mirror:** giant mirrors that break | <img src="docs/images/ending-beast.webp" alt="A tiger attacks"><br>**The Beast:** a tiger |
| <img src="docs/images/ending-spartan.webp" alt="Lightning strikes"><br>**The Hollow King:** lightning | |

## Weapon attacks

Fill the energy bar, then draw your weapon. A full bar gives the long version.

<details>
<summary><b>Show all seven weapon attacks</b></summary>
<br>

| | |
|:---:|:---:|
| <img src="docs/images/power-king.webp" alt="Monsoon Blade"><br>**Monsoon Blade** | <img src="docs/images/power-viking.webp" alt="Winter Gate"><br>**Winter Gate** |
| <img src="docs/images/power-samurai.webp" alt="Twin Moons"><br>**Twin Moons** | <img src="docs/images/power-archer.webp" alt="Falling Hawks"><br>**Falling Hawks** |
| <img src="docs/images/power-mirror.webp" alt="Broken Reflection"><br>**Broken Reflection** | <img src="docs/images/power-beast.webp" alt="Night Hunt"><br>**Night Hunt** |
| <img src="docs/images/power-spartan.webp" alt="Last Order"><br>**Last Order** | |

</details>

## The arena

<p align="center"><img src="docs/images/arena.jpg" alt="The king and the Twin Blade in front of the fortress gate" width="100%"></p>

You can walk around your enemy in every direction, and the camera turns with you.

## Controls

| Key | What it does | Key | What it does |
|---|---|---|---|
| **A** / **D** | Walk left and right | **I** | Weapon attack (needs energy) |
| **W** / **S** | Walk into and out of the picture | **U** | Booster, 5 seconds, once per round |
| **Space** | Jump | **L** | Block |
| **C** | Crouch, or crawl while walking | **C** + **L** | Block low kicks |
| **Shift** + direction | Roll away | **O** | Easy, normal, hard, practice |
| **J** | Punch | **N** | Next opponent |
| **K** | Kick | **R** | Start again |
| **M** | Sound on or off | **G** | Change the look of the arena |

**Combos** (each hit must land): `J J J` · `J J K` · `K J` · `K K K` · `C+J` then `J`

The first to win two rounds wins the fight.

## How it works

- **The fight rules know nothing about the drawing.** They run at a fixed 60 steps a second and also work without a screen.
- **Moves are data.** Speed, reach and damage of every attack are in one list.
- **The opponents don't cheat.** They press the same buttons as you, and see what you do a little late, like a person.
- **All sounds are made with code.** There is not one sound file in the game.
- **249 automatic tests** check the rules, the movement, the opponents and the sounds.

| Folder | What is inside |
|---|---|
| `src/rules` | The fight itself: moves, hits, rounds, the opponents' brains and all tuning numbers |
| `src/characters` | The seven fighters, their weapons, animations and knockout endings |
| `src/arena` | The fortress |
| `src/game` | Keyboard, camera, effects and sound |
| `public/arena` | Photos of stone, wood, iron and sky |

Want to change how the game feels? Start with [`src/rules/tuning.js`](src/rules/tuning.js). Every number has a note.

```bash
npm test
```

## Where it stands

All seven fighters, the arena, the sound and the computer opponents work. Ideas that were planned but not built, such as stages, creating your own moves and copying an enemy's move, are in [`GAME_PLAN.md`](GAME_PLAN.md).

## Credits

- Human body shapes: [MakeHuman](http://www.makehumancommunity.org) (CC0)
- Photos and scanned rocks in the arena: [Poly Haven](https://polyhaven.com) (CC0)
- 3D drawing: [Three.js](https://threejs.org) (MIT)
- Built together with [Claude Code](https://claude.com/claude-code)
