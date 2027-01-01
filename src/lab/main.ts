// What the dev server starts instead of src/main.ts (tools/vite-game.ts). Builds start from src/main.ts, so nothing in this folder ever reaches the public game
import './clock.ts'; // before the game, which takes the clock as it finds it
import '../late.ts';
import './lab.ts';
