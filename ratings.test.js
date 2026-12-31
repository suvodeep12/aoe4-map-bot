import test from 'node:test';
import assert from 'node:assert/strict';
import { currentRatings, notLinked, readGames, whoIsWho } from './ratings.js';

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
// Games with the kills everyone made, by account.
const fought = list => ({ played: list.map((g, id) => ({ ...g, id })), counts: Object.fromEntries(list.map(({ kills }, id) => [id, Object.fromEntries(Object.entries(kills).map(([a, n]) => [a, { kills: n }]))])) });
const rate = (levels, accounts, list) => { const { played, counts } = fought(list); return currentRatings(levels, accounts, played, counts); };

test('winners go up and losers go down, more when the result is a surprise', () => {
  const who = { 1: 'a', 2: 'b' };
  const { a, b } = currentRatings({}, who, [game([1, 3], [2, 4])]);
  assert.ok(a > 5.1 && a < 5.3);
  near(a - 5, 5 - b);
  const strong = currentRatings({ a: 15 }, who, []).a;
  const win = currentRatings({ a: 15 }, who, [game([1, 3], [2, 4])]).a - strong, loss = strong - currentRatings({ a: 15 }, who, [game([1, 3], [2, 4], 1)]).a;
  assert.ok(win > 0 && loss > win);
});

test('whoever makes more kills than their teammates is stronger, and a result does not say which of the two did it', () => {
  const list = Array.from({ length: 6 }, (_, i) => ({ ...game([1, 2], [3, 4], i % 2), kills: { 1: 200, 2: 50, 3: 100, 4: 100 } }));
  const now = rate({}, { 1: 'a', 2: 'b', 3: 'c', 4: 'd' }, list);
  assert.ok(now.a > now.c && now.c > now.b);
  near(now.c, now.d);
  const won = rate({}, { 1: 'a', 2: 'b', 3: 'c', 4: 'd' }, list.map(g => ({ ...g, won: 0 })));
  near(won.a - won.b, now.a - now.b);
  assert.ok(won.a > now.a);
});

test('a bloody game or a team full of fighters is no advantage', () => {
  const who = { 1: 'a', 2: 'b', 3: 'c', 4: 'd' };
  const now = rate({}, who, [{ ...game([1, 2], [3, 4], 0), kills: { 1: 500, 2: 500, 3: 5, 4: 5 } }, { ...game([1, 2], [3, 4], 1), kills: { 1: 500, 2: 500, 3: 5, 4: 5 } }]);
  for (const p in now) near(now[p], 5);
});

test('keeping up with a strong teammate says more than keeping up with an average one', () => {
  const who = { 1: 'strong', 2: 'weak', 3: 'b', 4: 'c', 5: 'withStrong', 6: 'withWeak' };
  const now = rate({}, who, Array.from({ length: 12 }, (_, i) => (i % 3
    ? { ...game([1, 3], [2, 4], i % 2), kills: { 1: 200, 3: 60, 2: 20, 4: 60 } }
    : { ...game([1, 5], [2, 6], i % 2), kills: { 1: 100, 5: 100, 2: 100, 6: 100 } })));
  assert.ok(now.withStrong > now.withWeak + 0.5);
});

test('a level counts for someone new, and their kills take over later', () => {
  const who = { 1: 'a', 2: 'b', 3: 'c', 4: 'd' }, levels = { a: 10 };
  const quiet = { ...game([1, 2], [3, 4]), kills: { 1: 20, 2: 100, 3: 60, 4: 60 } };
  const after = n => rate(levels, who, Array.from({ length: n }, (_, i) => ({ ...quiet, won: i % 2 }))).a;
  assert.ok(after(0) > 6, 'the level');
  assert.ok(after(2) < after(0) && after(2) > after(10));
  assert.ok(after(10) < 4, 'the kills');
  const order = [15, 10, 7, 5, 3, 1].map(level => currentRatings({ a: level }, {}, []).a);
  assert.deepEqual([...order].sort((x, y) => y - x), order);
  assert.equal(order[3], 5);
});

test('nobody is rated below 0, however badly it goes', () => {
  const list = Array(20).fill({ ...game([1, 2], [3, 4], 1), kills: { 1: 0, 2: 300, 3: 100, 4: 100 } });
  assert.equal(rate({ a: 1 }, { 1: 'a' }, list).a, 0);
});

test('a team where someone has no kill count still counts as a win or a loss', () => {
  const who = { 1: 'a', 2: 'b' }, list = [game([1, 3], [2, 4])];
  const { played } = fought([{ ...list[0], kills: {} }]);
  assert.deepEqual(currentRatings({}, who, played, { 0: { 1: { kills: 900 } } }), currentRatings({}, who, played));
});

test('ratings settle, and the order of the games does not matter', () => {
  const list = Array.from({ length: 60 }, (_, i) => game([1, 2 + i % 3], [5, 6 + i % 2], Number(i % 4 === 0)));
  const now = currentRatings({}, {}, list), back = currentRatings({}, {}, [...list].reverse());
  for (const p in now) { near(now[p], back[p]); assert.ok(now[p] > 0 && now[p] < 12); }
});

test('two accounts of one person share a rating, and unknown accounts still count', () => {
  const now = currentRatings({}, { 1: 'a', 2: 'a' }, [game([1, 4], [3, 5]), game([2, 4], [3, 5])]);
  assert.ok(now.a > currentRatings({}, { 1: 'a' }, [game([1, 4], [3, 5])]).a);
  assert.ok(now['account 3'] < 5);
  assert.equal(now['account 1'], undefined);
});

test('a "Don\'t rate" player never gets a rating', () => {
  assert.equal(currentRatings({ a: null }, { 1: 'a' }, [game([1, 3], [2, 4])]).a, null);
  assert.equal(rate({ a: null }, { 1: 'a' }, [{ ...game([1, 3], [2, 4]), kills: { 1: 900, 3: 1, 2: 9, 4: 9 } }]).a, null);
});

test('a 1v1 changes no ratings, but a 1v2 does', () => {
  const before = currentRatings({ a: 7 }, { 1: 'a' }, []);
  assert.deepEqual(currentRatings({ a: 7 }, { 1: 'a' }, [game([1], [2])]), before);
  assert.notEqual(currentRatings({ a: 7 }, { 1: 'a' }, [game([1], [2, 3])]).a, before.a);
});

test('Scout lists the accounts it cannot link to anyone, most games first', () => {
  const now = 100 * 24 * 3_600_000;
  const times = (n, one, two, at = now) => Array.from({ length: n }, () => ({ ...game(one, two), at }));
  const list = played => notLinked({ 1: 'a', 2: 'b' }, played, now);
  assert.deepEqual(list([...times(3, [1, 3], [2, 4]), ...times(2, [1, 4], [2, 5])]), ['4', '3']);
  assert.deepEqual(list(times(30, [3], [4])), [], '1v1s do not count');
  assert.deepEqual(list(times(30, [1, 3], [2, 4], 0)), [], 'more than 90 days ago');
  assert.deepEqual(list([...times(2, [1, 3], [2, 1], 0), ...times(1, [1, 3], [2, 1])]), ['3'], 'still playing');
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
  assert.equal(now.ana, currentRatings({ ana: 8 }, {}, []).ana);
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
