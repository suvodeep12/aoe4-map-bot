import test from 'node:test';
import assert from 'node:assert/strict';
import { countGames, luck, makeProfiles, readHistory } from './profiles.js';

const HOUR = 3_600_000;
const names = { who: p => p, civ: c => c, civTitle: c => `The ${c}` };
const make = (games, accounts = {}) => makeProfiles(games, accounts, names);
// One game: team one, team two, and which of them won. Every game is on its own night unless at says otherwise.
let count = 0;
const game = (one, two, won, more = {}) => ({
  id: ++count, at: count * 24 * HOUR, map: `Map ${count}`, seconds: 1800, teams: [one, two], won,
  civs: [one, two].map(team => team.map(a => `civ ${a}-${count}`)), ...more,
});
const strangers = i => [100 + 3 * i, 101 + 3 * i, 102 + 3 * i];
// Player 1 with a new teammate and new opponents every game.
const alone = (results, more = () => ({})) => results.map((won, i) => {
  const [a, b, c] = strangers(i);
  return game([1, a], [b, c], won ? 0 : 1, more(i));
});
const told = p => [p.reason, ...p.facts.map(f => f.say), p.next].join('\n');

test('luck says how unlikely a record is, also after hundreds of games', () => {
  assert.ok(Math.abs(luck(10, 10) - Math.log10(1024)) < 1e-9);
  assert.ok(Math.abs(luck(3, 0)) < 1e-9);
  assert.ok(luck(2000, 1100) > 4 && luck(2000, 1100) < 7);
});

test('civ and length are kept with each game', () => {
  const side = (ids, result) => ids.map(profile_id => ({ player: { profile_id, result, civilization: `civ${profile_id}` } }));
  const raw = { game_id: 1, kind: 'custom', map: 'Altai', duration: 1800, started_at: '2026-12-27T12:00:00.000Z', teams: [side([3, 4], 'loss'), side([1, 2], 'win')] };
  assert.deepEqual(readHistory([raw, { ...raw, game_id: 2, kind: 'rm_2v2' }]), [{
    id: 1, at: Date.parse('2026-12-27T12:00:00Z'), map: 'Altai', teams: [[3, 4], [1, 2]], won: 1, seconds: 1800, civs: [['civ3', 'civ4'], ['civ1', 'civ2']],
  }]);
});

test('profiles start at 10 team games, 1v1s do not count, and two accounts of one person add up', () => {
  const nine = alone(Array(9).fill(1));
  const solo = game([1], [2], 0);
  assert.deepEqual(make([...nine, solo]), {});
  assert.equal(countGames([...nine, solo], {})['account 1'], 9);
  const other = game([5, 90], [91, 92], 0);
  assert.equal(make([...nine, other], { 1: 'ana', 5: 'ana' }).ana.games, 10);
});

test('someone who loses every game gets a full profile that does not say so', () => {
  const { 'account 1': p } = make(alone(Array(12).fill(0)));
  assert.equal(p.facts.length, 3);
  assert.ok(p.title);
  assert.doesNotMatch(told(p), /\bwon\b|\blost\b|loss/i);
});

test('every record in a profile is a winning one', () => {
  const people = Object.values(make(randomGames(40, 600)));
  assert.ok(people.length > 30);
  for (const p of people) {
    for (const [, won, played] of told(p).matchAll(/(\d+) of (\d+) (?:games|nights|times)/g)) assert.ok(won / played >= 0.25, told(p));
    for (const [, won, played] of told(p).matchAll(/(?:Won|Ended|night) (\d+) of (\d+)/g)) assert.ok(won / played >= 0.6, told(p));
    for (const [, won, lost] of told(p).matchAll(/it's (\d+)-(\d+)/g)) assert.ok(Math.abs(won - lost) <= 1, told(p));
  }
});

test('a rival is shown at one game behind and not at two', () => {
  const against = results => results.map((won, i) => game([1, 200 + i], [2, 300 + i], won ? 0 : 1));
  const rival = results => make([...against(results), ...alone([1, 0, 1, 0])])['account 1'].facts.find(f => f.kind === 'rival')?.say;
  assert.match(rival([1, 0, 1, 0, 1, 0, 1, 0, 0]), /9 games against account 2, and it's 4-5/);
  assert.equal(rival([1, 0, 1, 0, 1, 0, 0, 0]), undefined);
});

test('a win right after a loss only counts on the same night', () => {
  const evenings = Array.from({ length: 6 }, (_, i) => [0, 1].map(n => ({ at: (1000 + i) * 24 * HOUR + n * HOUR }))).flat();
  const results = evenings.map((_, i) => i % 2);
  const together = make(alone(results, i => evenings[i]))['account 1'];
  assert.match(told(together), /Won 6 of 6 games right after a loss/);
  assert.doesNotMatch(told(make(alone(results))['account 1']), /right after a loss/);
});

test('a game without civs still counts', () => {
  const { 'account 1': p } = make(alone(Array(10).fill(1), () => ({ civs: [[null, null], [null, null]] })));
  assert.equal(p.civ, undefined);
  assert.equal(p.facts.length, 3);
});

function randomGames(players, games) {
  let seed = 7;
  const random = n => (seed = seed * 48271 % 2147483647) % n;
  return Array.from({ length: games }, (_, i) => {
    const pool = Array.from({ length: players }, (_, p) => p + 1);
    const pick = () => pool.splice(random(pool.length), 1)[0];
    const teams = [0, 1].map(() => Array.from({ length: 4 }, pick));
    return game(teams[0], teams[1], random(2), {
      at: (Math.floor(i / 5) * 24 + i % 5) * HOUR, map: `Map ${random(30)}`, seconds: 900 + random(2400), civs: teams.map(t => t.map(p => `civ${random(3) ? p % 22 : random(22)}`)),
    });
  });
}

test('100 players: nobody shares a title, everyone has three different facts, and no fact is everywhere', () => {
  const people = Object.values(make(randomGames(100, 1000)));
  assert.equal(people.length, 100);
  assert.equal(new Set(people.map(p => p.title)).size, 100);
  const seen = {};
  for (const p of people) {
    assert.equal(new Set(p.facts.map(f => f.kind)).size, 3);
    for (const f of p.facts) seen[f.kind] = (seen[f.kind] ?? 0) + 1;
  }
  assert.ok(Math.max(...Object.values(seen)) <= 50);
});
