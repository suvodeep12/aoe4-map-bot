import test from 'node:test';
import assert from 'node:assert/strict';
import { currentRatings, readGames, whoIsWho, withoutLevel } from './ratings.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} is not ${expected}`);
const minutes = n => n * 60_000;
const side = (ids, result) => ids.map(profile_id => ({ player: { profile_id, result } }));
const fromSite = changes => ({
  game_id: 1, kind: 'custom', map: 'Altai', duration: 1800, started_at: '2026-12-27T12:00:00.000Z',
  teams: [side([3, 4], 'loss'), side([1, 2], 'win')], ...changes,
});

test('only full two-team custom games with a clear winner are kept', () => {
  assert.deepEqual(readGames([fromSite()]), [
    { id: 1, at: Date.parse('2026-12-27T12:00:00Z'), map: 'Altai', teams: [[3, 4], [1, 2]], won: 1 },
  ]);
  const unusable = {
    ranked: { kind: 'rm_2v2' },
    'quick restart': { duration: 120 },
    'still running': { duration: null },
    'free for all': { teams: [side([1], 'win'), side([2], 'loss'), side([3], 'loss')] },
    'no winner': { teams: [side([1, 2], null), side([3, 4], null)] },
    'mixed results': { teams: [[...side([1], 'win'), ...side([2], 'loss')], side([3, 4], 'loss')] },
  };
  for (const [why, changes] of Object.entries(unusable)) assert.deepEqual(readGames([fromSite(changes)]), [], why);
});

const game = (one, two, won = 0) => ({ teams: [one, two], won });

test('winners go up and losers go down, more when the result is a surprise', () => {
  const who = { 1: 'a', 2: 'b' };
  near(currentRatings({}, who, [game([1, 3], [2, 4])]).a, 5.15);
  near(currentRatings({}, who, [game([1, 3], [2, 4])]).b, 4.85);
  near(currentRatings({ a: 10 }, who, [game([1, 3], [2, 4])]).a, 10.075);
  near(currentRatings({ a: 10 }, who, [game([1, 3], [2, 4], 1)]).a, 9.775);
});

test('two accounts of one person share a rating, and unknown accounts still count', () => {
  const now = currentRatings({}, { 1: 'a', 2: 'a' }, [game([1, 4], [3, 5]), game([2, 4], [3, 5])]);
  assert.ok(now.a > 5.25);
  assert.ok(now['account 3'] < 4.75);
});

test('a "Don\'t rate" player never gets a rating', () => {
  assert.equal(currentRatings({ a: null }, { 1: 'a' }, [game([1, 3], [2, 4])]).a, null);
});

test('a 1v1 changes no ratings, but a 1v2 does', () => {
  assert.deepEqual(currentRatings({ a: 7 }, { 1: 'a' }, [game([1], [2])]), { a: 7 });
  assert.notEqual(currentRatings({ a: 7 }, { 1: 'a' }, [game([1], [2, 3])]).a, 7);
});

test('Scout lists the regulars without a level, most games first', () => {
  const now = 100 * 24 * 3_600_000;
  const times = (n, one, two, at = now) => Array.from({ length: n }, () => ({ ...game(one, two), at }));
  // 1 and 2 are both a's accounts. 3 has a level, 4 is set to "Don't rate", and nobody knows who 5 is.
  const accounts = { 1: 'a', 2: 'a', 3: 'c', 4: 'd' };
  const levels = { c: 7, d: null };
  const list = played => withoutLevel(levels, accounts, played, now).map(w => w.player ?? w.account);
  assert.deepEqual(list([...times(6, [1, 3], [4, 5]), ...times(6, [2, 3], [4, 5]), ...times(3, [1, 3], [4, 6])]), ['a', '5']);
  assert.deepEqual(list(times(9, [1, 3], [4, 5])), [], 'too few games');
  assert.deepEqual(list(times(30, [1], [5])), [], '1v1s do not count');
  assert.deepEqual(list(times(30, [1, 3], [4, 5], 0)), [], 'more than 90 days ago');
  assert.deepEqual(list([...times(9, [1, 3], [4, 5], 0), ...times(1, [1, 3], [4, 5])]), ['a', '5'], 'still playing');
});

// Player "pN" owns account N. Four of the five play each time, and they make their own teams instead of the ones Scout posted.
const posted = Array.from({ length: 10 }, (_, i) => {
  const [a, b, c, d] = ['p1', 'p2', 'p3', 'p4', 'p5'].filter((_, n) => n !== i % 5);
  return { at: minutes(120 * i), map: 'Altai', teams: [[a, b], [c, d]] };
});
const played = posted.map(g => {
  const [a, b, c, d] = g.teams.flat().map(p => Number(p[1]));
  return { at: g.at + minutes(5), map: 'Altai', teams: [[a, c], [b, d]], won: 0 };
});
const everyone = { 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4', 5: 'p5' };

test('Scout works out who owns which account from who plays, even if they made their own teams', () => {
  assert.deepEqual(whoIsWho(posted, played, { 1: 'p1' }), everyone);
});

test('a game with two accounts of one person says nothing about their level', () => {
  const both = { map: 'Altai', at: 0, teams: [[1, 5, 3], [2, 4, 6]], won: 0 };
  const now = currentRatings({ ana: 8, ben: 5 }, { 1: 'ana', 5: 'ana', 2: 'ben' }, [both]);
  assert.equal(now.ana, 8);
  assert.ok(now.ben < 5);
});

test("it notices when someone plays on an account it doesn't know yet", () => {
  const other = played.map(g => ({ ...g, teams: g.teams.map(t => t.map(a => (a === 5 ? 50 : a))) }));
  assert.deepEqual(whoIsWho(posted, other, everyone), { ...everyone, 50: 'p5' });
});

test('it does not guess from too few games, other maps, or games long after the post', () => {
  const { 5: _, ...others } = everyone; // only account 5 is left to work out
  assert.deepEqual(whoIsWho(posted.slice(0, 3), played, others), everyone);
  assert.deepEqual(whoIsWho(posted.slice(0, 2), played, others), others);
  assert.deepEqual(whoIsWho(posted, played.map(g => ({ ...g, map: 'Gorge' })), others), others);
  assert.deepEqual(whoIsWho(posted, played.map(g => ({ ...g, at: g.at + minutes(70) })), others), others);
});

test('people who always play together are not told apart', () => {
  const same = posted.map(g => ({ ...g, teams: posted[0].teams }));
  const real = played.map(g => ({ ...g, teams: played[0].teams }));
  assert.deepEqual(whoIsWho(same, real, { 2: 'p2' }), { 2: 'p2' });
});

test('a player left out of the posts is never matched to an account', () => {
  const without = posted.map(g => ({ ...g, teams: g.teams.map(t => t.filter(p => p !== 'p5')) }));
  const found = whoIsWho(without, played, { 1: 'p1' });
  assert.equal(found[5], undefined);
  for (const [account, player] of Object.entries(found)) assert.equal(player, everyone[account]);
});
