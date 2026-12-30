// Who someone could be in real life. The guesses are written and checked outside the bot, see README.md, and the bot only reads them.
import { readFileSync } from 'node:fs';

// { title, body, sure } by AoE4 account. Nobody has a guess while the file is missing or broken.
export function readGuesses(path, log = console.error) {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) ?? {};
  } catch (error) {
    if (error.code !== 'ENOENT') log(`Couldn't read the guesses: ${error.message}`);
    return {};
  }
}

// person is a Discord id or "account 123". {123} in a guess stands for whoever has that account, so names stay current.
export function guessOf(person, accounts, guesses, who) {
  const own = person.startsWith('account ') ? [person.slice('account '.length)] : Object.keys(accounts).filter(a => accounts[a] === person);
  const guess = own.map(a => guesses[a]).find(Boolean);
  return guess && { ...guess, body: guess.body.replace(/\{(\d+)\}/g, (_, a) => who(accounts[a] ?? `account ${a}`)) };
}
