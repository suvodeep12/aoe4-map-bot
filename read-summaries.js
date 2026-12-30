// Makes data/summaries.json: what the match files of Age of Empires IV on this PC say about each game, for /lobbystats.
// Run `node read-summaries.js` after opening matches in the game's match history. See README.md for how to put the result online.
// Other people's files work too: `node read-summaries.js <folder>`.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMatchFile } from './matchfiles.js';

const folder = process.argv[2] ?? join(homedir(), 'Documents', 'My Games', 'Age of Empires IV', 'network');
const result = fileURLToPath(new URL('data/summaries.json', import.meta.url));
// Keeps older games, because the game can clear its folder. A broken file stops here, so it isn't replaced by a smaller one.
const games = existsSync(result) ? JSON.parse(readFileSync(result, 'utf8')) : {}, before = Object.keys(games).length;
for (const name of readdirSync(folder)) {
  const id = name.match(/^M_(\d+)_\w+\.gz$/)?.[1];
  if (!id) continue;
  try {
    const game = readMatchFile(readFileSync(join(folder, name)));
    if (game) games[id] = game;
  } catch (error) {
    console.error(`Couldn't read ${name}: ${error.message}`);
  }
}
mkdirSync(fileURLToPath(new URL('data', import.meta.url)), { recursive: true });
writeFileSync(result, JSON.stringify(games));
console.log(`${Object.keys(games).length - before} new games, ${Object.keys(games).length} in total, in ${result}`);
