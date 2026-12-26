import test from 'node:test';
import assert from 'node:assert/strict';
import { currentRatings, readGames, whoIsWho } from './ratings.js';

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
  near(currentRatings({}, who, [game([1], [2])]).a, 5.15);
  near(currentRatings({}, who, [game([1], [2])]).b, 4.85);
  near(currentRatings({ a: 10 }, who, [game([1], [2])]).a, 10.075);
  near(currentRatings({ a: 10 }, who, [game([1], [2], 1)]).a, 9.775);
});

test('two accounts of one person share a rating, and unknown accounts still count', () => {
  const now = currentRatings({}, { 1: 'a', 2: 'a' }, [game([1], [3]), game([2], [3])]);
  assert.ok(now.a > 5.25);
  assert.ok(now['account 3'] < 4.75);
});

test('a "Don\'t rate" player never gets a rating', () => {
  assert.equal(currentRatings({ a: null }, { 1: 'a' }, [game([1], [2])]).a, null);
});

// Player "pN" owns account N. Scout posts teams, and they are played 5 minutes later with the sides swapped.
const deals = ['1234 5678', '1256 3478', '1278 3456', '1357 2468', '1368 2457', '1458 2367', '1467 2358', '1235 4678'];
const posted = deals.map((d, i) => ({ at: minutes(120 * i), map: 'Altai', teams: d.split(' ').map(t => [...t].map(n => `p${n}`)) }));
const played = posted.map(g => ({ at: g.at + minutes(5), map: 'Altai', teams: g.teams.map(t => t.map(p => Number(p[1]))).reverse(), won: 0 }));
const everyone = Object.fromEntries([...'12345678'].map(n => [n, `p${n}`]));

test('Scout works out who owns which account from who plays together', () => {
  assert.deepEqual(whoIsWho(posted, played, { 1: 'p1' }), everyone);
});

test('it does not guess from too few games, other maps, or games long after the post', () => {
  const alone = { 1: 'p1' };
  assert.deepEqual(whoIsWho(posted.slice(0, 3), played, alone), alone);
  assert.deepEqual(whoIsWho(posted, played.map(g => ({ ...g, map: 'Gorge' })), alone), alone);
  assert.deepEqual(whoIsWho(posted, played.map(g => ({ ...g, at: g.at + minutes(70) })), alone), alone);
  assert.deepEqual(whoIsWho(posted, played, {}), {});
});

test('a player left out of the posts is never matched to an account', () => {
  const without = posted.map(g => ({ ...g, teams: g.teams.map(t => t.filter(p => p !== 'p8')) }));
  const found = whoIsWho(without, played, { 1: 'p1' });
  assert.equal(found[8], undefined);
  for (const [account, player] of Object.entries(found)) assert.equal(player, everyone[account]);
});
