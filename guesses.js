// Who someone could be in real life. The guesses are written and checked outside the bot, see README.md, and the bot only reads them.
import { readFileSync } from 'node:fs';

// A file that someone uploads by hand: guesses or resolutions, as { title, body, sure } by AoE4 account, or match summaries. Missing or broken means there are none.
export function readUpload(path, log = console.error) {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) ?? {};
  } catch (error) {
    if (error.code !== 'ENOENT') log(`Couldn't read ${path}: ${error.message}`);
    return {};
  }
}

// person is a Discord id or "account 123". {123} in a guess stands for whoever has that account, so names stay current.
export function guessOf(person, accounts, guesses, who) {
  const own = person.startsWith('account ') ? [person.slice('account '.length)] : Object.keys(accounts).filter(a => accounts[a] === person);
  const guess = own.map(a => guesses[a]).find(Boolean);
  return guess && { ...guess, body: guess.body.replace(/\{(\d+)\}/g, (_, a) => who(accounts[a] ?? `account ${a}`)) };
}
