import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guessOf, readGuesses } from './guesses.js';

const who = person => (person.startsWith('account ') ? `name of ${person.slice(8)}` : `<@${person}>`);
const guess = body => ({ title: 'About 24', body, sure: 'Surest about the age' });

test('a guess is found through either account of a player, linked or not', () => {
  const guesses = { 1: guess('one'), 3: guess('three') };
  const accounts = { 1: 'ana', 2: 'ana', 4: 'ben' };
  assert.equal(guessOf('ana', accounts, guesses, who).body, 'one');
  assert.equal(guessOf('ana', { 2: 'ana', 1: 'ana' }, { 2: guess('two') }, who).body, 'two');
  assert.equal(guessOf('account 3', accounts, guesses, who).body, 'three');
  assert.equal(guessOf('ben', accounts, guesses, who), undefined);
  assert.equal(guessOf('account 9', accounts, guesses, who), undefined);
});

test('another player in a guess gets their current name', () => {
  const guesses = { 1: guess('You and {2} and {3} go back. So does {2}.') };
  assert.equal(guessOf('ana', { 1: 'ana', 2: 'ben' }, guesses, who).body, 'You and <@ben> and name of 3 go back. So does <@ben>.');
  assert.match(guesses[1].body, /\{2\}/); // what was read stays as it was
});

test('a missing, broken or empty file means nobody has a guess', () => {
  const folder = mkdtempSync(join(tmpdir(), 'guesses-'));
  const path = join(folder, 'guesses.json');
  const said = [];
  const log = message => said.push(message);
  assert.deepEqual(readGuesses(path, log), {});
  assert.equal(said.length, 0); // normal until the first round is uploaded
  for (const broken of ['', '{"1": {"title"', 'null']) {
    writeFileSync(path, broken);
    assert.deepEqual(readGuesses(path, log), {});
  }
  assert.equal(said.length, 2);
  writeFileSync(path, JSON.stringify({ 1: guess('one') }));
  assert.equal(readGuesses(path, log)[1].body, 'one'); // a new round works without a restart
});
