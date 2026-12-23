// Makes all the sounds beside the game (in a "worker"), so the loading does not get slower.
import { RECIPES, windLoop } from './sound-recipes.js';

const send = (name, list) => postMessage({ name, list }, [list.buffer]);
for (const [name, recipes] of Object.entries(RECIPES)) for (const recipe of recipes) send(name, recipe());
send('wind', windLoop());
