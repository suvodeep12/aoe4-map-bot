import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  act, agree, changesOver, checkAdd, checkCall, confirmSwap, countVotes, drawMaps, EXTRA, forget, isFull, joinAll, newPost, pickWinner, removePlayer, restMap, sizeFor,
  splitTeams, stillHere, swapTeams, trade, RESTING_MAPS,
} from './game.js';
import { isRated, total } from './ratings.js';

const maps = JSON.parse(readFileSync(new URL('maps.json', import.meta.url)));
const post = () => newPost('a', maps.slice(0, 3), 'channel');
const fill = p => { for (const u of 'bcdefgh') act(p, u, 'join', 1000); return p; };

test('every listed map has its picture and a unique name', () => {
  for (const m of maps) assert.ok(existsSync(new URL(`maps/${m.image}`, import.meta.url)), m.name);
  assert.equal(new Set(maps.map(m => m.name)).size, maps.length);
});

test('a map rests until 10 other maps have been played', () => {
  let recent = [];
  for (let game = 0; game < 500; game++) {
    const offered = drawMaps(maps, recent);
    assert.equal(new Set(offered.map(m => m.name)).size, 3);
    for (const m of offered) assert.ok(!recent.includes(m.name));
    recent = restMap(recent, offered[0].name);
    assert.ok(recent.length <= RESTING_MAPS);
  }
});

test('a short map list still offers 3 maps', () => {
  for (const n of [3, 4, 8]) {
    const few = maps.slice(0, n);
    assert.equal(drawMaps(few, few.map(m => m.name)).length, 3);
  }
});

test('most votes wins, and ties or no votes pick among the tied maps', () => {
  const p = post();
  p.votes = { a: 1, b: 1, c: 0 };
  assert.equal(pickWinner(p), p.maps[1]);
  p.votes = { a: 0, b: 2 };
  const tied = new Set(Array.from({ length: 200 }, () => pickWinner(p)));
  assert.deepEqual(tied, new Set([p.maps[0], p.maps[2]]));
  p.votes = {};
  assert.equal(new Set(Array.from({ length: 200 }, () => pickWinner(p))).size, 3);
});

test('teams are even, or one apart, and nobody is lost', () => {
  for (const n of [2, 3, 7, 8]) {
    const players = Array.from({ length: n }, (_, i) => `p${i}`);
    const [one, two] = splitTeams(players);
    assert.ok(one.length - two.length <= 1);
    assert.deepEqual([...one, ...two].sort(), players);
  }
});

test('rated players are split into close teams that still vary', () => {
  const ratings = { a: 10, b: 10, c: 7, d: 7 };
  const players = [...'abcdefgh'];
  const total = team => team.reduce((sum, p) => sum + (ratings[p] ?? 5), 0);
  const seen = new Set();
  for (let game = 0; game < 300; game++) {
    const [one, two] = splitTeams(players, ratings);
    assert.equal(one.length, 4);
    assert.deepEqual([...one, ...two].sort(), players);
    assert.ok(Math.abs(total(one) - total(two)) <= 2); // the closest split here is exactly even
    seen.add([...one].sort().join(''));
  }
  assert.ok(seen.size > 5);
});

const sizes = teams => teams.map(team => team.length).sort().join('v');

test('teams are only uneven when equal ones have a clear favourite', () => {
  const cases = [
    ['1v3', 'abcd', { a: 15 }],
    ['2v4', 'abcdef', { a: 15 }],
    ['3v5', 'abcdefgh', { a: 15 }],
    ['4v4', 'abcdefgh', {}],
    ['4v4', 'abcdefgh', { a: 15, b: 10, c: 10 }], // the two strong ones can play against a
    ['3v3', 'abcdef', { a: 10 }], // 2v4 would be just as lopsided
    ['3v3', 'abcdef', { a: 6.8 }], // under 60% for the favourite
    ['3v4', 'abcdefg', { a: 15 }], // an odd number of players stays one apart
    ['1v1', 'ab', { a: 15 }],
  ];
  for (const [expected, players, ratings] of cases) {
    for (let game = 0; game < 20; game++) {
      const teams = splitTeams([...players], ratings);
      assert.equal(sizes(teams), expected, JSON.stringify(ratings));
      assert.deepEqual(teams.flat().sort(), [...players]);
    }
  }
});

test('uneven teams are always closer than the closest equal ones', () => {
  const players = [...'abcdef'];
  for (let game = 0; game < 200; game++) {
    const ratings = Object.fromEntries(players.map(p => [p, 2 + Math.random() * 14]));
    const gap = ([one, two]) => Math.abs(total(one, ratings) - total(two, ratings));
    const teams = splitTeams(players, ratings);
    if (sizes(teams) === '3v3') continue;
    const equal = players.flatMap((b, i) => players.slice(i + 1).map(c => ['a', b, c])).filter(([a, b]) => a !== b)
      .map(one => gap([one, players.filter(p => !one.includes(p))]));
    assert.ok(gap(teams) < Math.min(...equal));
  }
});

test('new teams and substitutes can make teams uneven, or equal again', () => {
  const strong = { a: 15 };
  const rejected = [['a', 'b'], ['c', 'd', 'e', 'f']];
  assert.equal(sizes(splitTeams([...'abcdef'], strong, rejected, true)), '2v4');
  assert.equal(sizes(swapTeams([['x', 'b', 'c'], ['d', 'e', 'f']], strong, 'x', 'a')), '2v4');
  assert.equal(sizes(swapTeams(rejected, strong, 'a', 'x')), '3v3');
});

test('unrated and "Don\'t rate" players count as average, so their teams stay random', () => {
  const ratings = { a: null, b: 5 };
  const teams = new Set(Array.from({ length: 300 }, () => [...splitTeams([...'abcd'], ratings)[0]].sort().join('')));
  assert.equal(teams.size, 6);
  assert.equal(isRated([...'abcd'], ratings), false);
  assert.equal(isRated([...'abcd'], { ...ratings, c: 7 }), true);
  assert.equal(isRated([...'abcd'], { z: 10 }), false);
});

test('the last player still gets 30 seconds to vote', () => {
  const p = fill(post());
  assert.equal(p.closesAt, 31_000);
  assert.deepEqual(act(p, 'i', 'join', 1000), { say: 'This game is full.' });
});

test('the vote closes early once a full lobby has voted', () => {
  const p = post();
  act(p, 'a', 'vote:0', 0);
  fill(p);
  for (const [i, u] of [...'bcdefg'].entries()) assert.deepEqual(act(p, u, `vote:${i % 3}`, 0), {});
  assert.deepEqual(act(p, 'h', 'vote:2', 0), { close: true });
});

test('the vote closes as soon as more than half of a full lobby picked the same map', () => {
  const p = fill(post());
  act(p, 'a', 'vote:0', 0);
  for (const u of 'bcde') assert.deepEqual(act(p, u, 'vote:1', 0), {}, '4 of 8 is not more than half');
  assert.deepEqual(act(p, 'a', 'vote:1', 0), { close: true }, '3 have not voted, but cannot change the outcome');
});

test('a map that already won still waits for the last player', () => {
  const p = post();
  for (const u of 'abcdefg') assert.deepEqual(act(p, u, 'vote:1', 0), {});
  assert.deepEqual(act(p, 'h', 'join', 0), { close: true });
});

test('a game with fewer than 8 players waits for the host, and friends can still join', () => {
  const p = post();
  for (const u of 'abcd') assert.deepEqual(act(p, u, 'vote:1', 0), {}, 'the group may still grow');
  assert.equal(p.closesAt, undefined);
  for (const u of 'efg') assert.deepEqual(act(p, u, 'join', 0), {});
  assert.equal(p.closesAt, undefined);
  assert.deepEqual(act(p, 'a', 'start', 0), { close: true });
});

test('the next player becomes host when the host leaves', () => {
  const p = post();
  act(p, 'b', 'join', 0);
  act(p, 'c', 'join', 0);
  act(p, 'a', 'leave', 0);
  assert.equal(p.starter, 'b');
  assert.ok(act(p, 'a', 'cancel', 0).say);
  act(p, 'a', 'join', 0);
  assert.equal(p.starter, 'b', 'coming back does not take it over');
  removePlayer(p, 'b', 'mod');
  assert.equal(p.starter, 'c');
  for (const u of 'ca') act(p, u, 'leave', 0);
  act(p, 'z', 'join', 0);
  assert.equal(p.starter, 'z', 'an empty lobby goes to whoever joins next');
});

test('the usual game length goes by how many people play', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(sizeFor), [2, 2, 2, 2, 2, 3, 3, 4, 4]);
});

test('the next game keeps whoever is still in the voice channel', () => {
  assert.deepEqual(stillHere([...'abcd'], [...'adx']), ['a', 'd']);
  assert.deepEqual(stillHere([...'abcd'], []), [...'abcd'], 'whoever pressed it is not in voice, so Scout cannot tell');
});

test('leaving removes the vote and stops the countdown', () => {
  const p = fill(post());
  act(p, 'b', 'vote:2', 0);
  act(p, 'b', 'leave', 0);
  assert.deepEqual(countVotes(p), [0, 0, 0]);
  assert.equal(p.closesAt, undefined);
});

test('votes can change, and a vote also joins the game while there is room', () => {
  const p = post();
  act(p, 'a', 'vote:0', 0);
  act(p, 'a', 'vote:2', 0);
  assert.deepEqual(countVotes(p), [0, 0, 1]);
  act(p, 'z', 'vote:0', 0);
  assert.ok(p.players.includes('z'));
  assert.deepEqual(countVotes(p), [1, 0, 1]);
  for (let i = 0; !isFull(p); i++) act(p, `p${i}`, 'join', 0);
  assert.ok(act(p, 'late', 'vote:0', 0).say);
  assert.ok(!p.players.includes('late'));
  assert.deepEqual(countVotes(p), [1, 0, 1]);
});

test('only the starter can start early or cancel', () => {
  const p = post();
  assert.ok(act(p, 'a', 'start', 0).say);
  act(p, 'b', 'join', 0);
  assert.ok(act(p, 'b', 'start', 0).say);
  assert.ok(act(p, 'b', 'cancel', 0).say);
  assert.deepEqual(act(p, 'a', 'start', 0), { close: true });
  assert.deepEqual(act(p, 'a', 'cancel', 0), { cancel: true });
});

test('playing the same map again does not shorten the rest of the others', () => {
  assert.deepEqual(restMap(['Altai', 'Gorge'], 'Altai'), ['Gorge', 'Altai']);
});

test('the same players get new teammates in the next game', () => {
  const before = [['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h']];
  for (let game = 0; game < 50; game++) {
    const [one] = splitTeams([...'abcdefgh'], {}, before);
    assert.equal(one.filter(p => before[0].includes(p)).length, 2); // 2 and 2 is the most mixed 4v4 can be
  }
});

test('the starter can add their whole voice channel, if it fits', () => {
  const p = post();
  assert.ok(joinAll(p, 'b', ['a', 'b'], 1000).say);
  assert.ok(joinAll(p, 'a', [], 1000).say);
  assert.ok(joinAll(p, 'a', ['a'], 1000).say);
  assert.ok(joinAll(p, 'a', [...'abcdefghi'], 1000).say);
  assert.deepEqual(p.players, ['a']);
  assert.deepEqual(joinAll(p, 'a', [...'abcd'], 1000), {});
  assert.deepEqual(p.players, [...'abcd']);
  assert.equal(p.closesAt, undefined);
  assert.deepEqual(joinAll(p, 'a', [...'abcdefgh'], 1000), {});
  assert.equal(p.closesAt, 31_000);
  assert.equal(joinAll(p, 'a', [...'abcdefghi'], 1000).say, 'This game is full.');
});

test('rejected teams never come back, whichever side they are on', () => {
  const ratings = { a: 10, b: 7, c: 5, d: 2 }; // a and d against b and c is by far the closest split
  const rejected = [['b', 'c'], ['a', 'd']];
  assert.ok(splitTeams([...'abcd'], ratings).some(team => [...team].sort().join('') === 'ad'));
  for (let game = 0; game < 50; game++) {
    const teams = splitTeams([...'abcd'], ratings, rejected, true);
    assert.ok(teams.every(team => !['ad', 'bc'].includes([...team].sort().join(''))));
    assert.deepEqual(teams.flat().sort(), [...'abcd']);
  }
});

test('a request for the group passes once more than half the players agree', () => {
  for (const [players, needed] of [['abcdefgh', 5], ['abcdefg', 4], ['abcdef', 4], ['abcd', 3], ['ab', 2]]) {
    const request = { by: 'a', yes: ['a'] }; // asking counts as a vote
    for (let i = 1; i < needed - 1; i++) assert.deepEqual(agree(request, [...players], players[i]), { pass: false });
    assert.deepEqual(agree(request, [...players], players[needed - 1]), { pass: true });
  }
});

test('nobody agrees twice, and outsiders cannot agree', () => {
  const request = { by: 'a', yes: ['a'] };
  assert.ok(agree(request, [...'abcdef'], 'a').say);
  assert.ok(agree(request, [...'abcdef'], 'z').say);
  assert.deepEqual(request.yes, ['a']);
});

test('someone who can decide alone needs no votes, even from outside the game', () => {
  const request = { by: 'a', yes: ['a'] };
  assert.deepEqual(agree(request, [...'abcdef'], 'mod', true), { pass: true });
  assert.deepEqual(request.yes, ['a', 'mod']);
});

test('a removed player leaves close teams, and as few of the others as possible change sides', () => {
  const old = [['a', 'b', 'c', 'x'], ['d', 'e', 'f']];
  const sorted = teams => teams.map(team => [...team].sort());
  assert.deepEqual(sorted(swapTeams(old, {}, 'x')), [['a', 'b', 'c'], ['d', 'e', 'f']], 'nobody else has to move');
  assert.deepEqual(swapTeams(old, {}, 'd').map(team => team.length), [3, 3], 'not 4v2');
  // 4v3 was fair because d, e and f are stronger. Without x it isn't anymore, so one trade evens it out.
  const ratings = { a: 4, b: 4, c: 4, x: 5, d: 6, e: 6, f: 5 };
  for (let game = 0; game < 50; game++) {
    const teams = swapTeams(old, ratings, 'x');
    assert.deepEqual(teams.flat().sort(), [...'abcdef']);
    assert.ok(Math.abs(total(teams[0], ratings) - total(teams[1], ratings)) <= 2);
    assert.equal(teams.flatMap((team, i) => team.filter(p => old[1 - i].includes(p))).length, 2);
  }
  assert.deepEqual(swapTeams([['a', 'b'], ['x']], {}, 'x').map(team => team.length), [1, 1]);
});

test('a swap trades exactly two players', () => {
  const teams = [['a', 'b', 'c'], ['d', 'e', 'f', 'g']];
  assert.deepEqual(trade(teams, 'b', 'f'), [['a', 'f', 'c'], ['d', 'e', 'b', 'g']]);
  assert.deepEqual(trade(trade(teams, 'b', 'f'), 'f', 'b'), teams);
});

test('a discarded game is forgotten, and its map only rests if the group played it anyway', () => {
  const old = { at: 1, map: 'Altai' }, game = { at: 5, map: 'Gorge' };
  const memory = { made: [old, game], recent: ['Altai', 'Gorge'], played: [{ at: 2, map: 'Gorge' }] };
  assert.deepEqual(forget(memory, game), { made: [old], recent: ['Altai'] });
  assert.deepEqual(forget({ ...memory, played: [{ at: 6, map: 'Gorge' }] }, game), { made: [old], recent: ['Altai', 'Gorge'] });
});

test('a substitute gets close teams, and as few players as possible change sides', () => {
  const old = [['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h']];
  // Nobody is rated, so nobody has to move.
  assert.deepEqual(swapTeams(old, {}, 'h', 'z').map(team => [...team].sort()), [['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'z']]);
  // z is strong and joins the stronger team, so z has to trade places with one player. More moves aren't needed.
  const ratings = { z: 10, a: 3, e: 7 };
  for (let game = 0; game < 50; game++) {
    const teams = swapTeams(old, ratings, 'h', 'z');
    assert.deepEqual(teams.flat().sort(), [...'abcdefgz']);
    assert.ok(Math.abs(total(teams[0], ratings) - total(teams[1], ratings)) <= 2);
    assert.equal(teams.flatMap((team, i) => team.filter(p => old[1 - i].includes(p))).length, 1);
  }
});

test('a substitute can join teams of different sizes', () => {
  const teams = swapTeams([['a', 'b', 'c'], ['d', 'e']], {}, 'a', 'z');
  assert.deepEqual(teams.map(team => [...team].sort()), [['b', 'c', 'z'], ['d', 'e']]);
});

test('the replaced player confirms alone, otherwise it takes 2 others', () => {
  const players = [...'abcd'];
  const ask = () => ({ out: 'd', yes: [] });
  assert.deepEqual(confirmSwap(ask(), players, 'd'), { swap: true });
  const others = ask();
  assert.deepEqual(confirmSwap(others, players, 'a'), { swap: false });
  assert.ok(confirmSwap(others, players, 'a').say, 'one player must not count twice');
  assert.ok(confirmSwap(others, players, 'z').say, 'the substitute and other outsiders must not count');
  assert.deepEqual(others.yes, ['a']);
  assert.deepEqual(confirmSwap(others, players, 'b'), { swap: true });
  assert.deepEqual(confirmSwap({ out: 'b', yes: [] }, ['a', 'b'], 'a'), { swap: true }); // only one other player exists
});

test('an extra player joins the teams, and one other player is enough to confirm', () => {
  assert.deepEqual(swapTeams([['a', 'b'], ['c', 'd']], {}, EXTRA, 'z').flat().sort(), [...'abcdz']);
  const ask = () => ({ sub: 'z', out: EXTRA, yes: [] });
  assert.ok(confirmSwap(ask(), [...'abcd'], 'z').say, 'not their own request');
  assert.ok(confirmSwap({ ...ask(), sub: 'mod' }, [...'abcd'], 'mod', true).say);
  assert.deepEqual(confirmSwap(ask(), [...'abcd'], 'a'), { swap: true });
  assert.deepEqual(confirmSwap(ask(), [...'abcd'], 'mod', true), { swap: true });
});

test('a mod adds several players at once, and the teams stay close', () => {
  const old = [['a', 'b', 'c'], ['d', 'e']];
  assert.deepEqual(swapTeams(old, {}, EXTRA, 'z').map(team => [...team].sort()), [['a', 'b', 'c'], ['d', 'e', 'z']], '3v2 becomes 3v3 without moving anyone');
  const ratings = { a: 7, z: 10, y: 3 };
  for (let game = 0; game < 50; game++) {
    const teams = swapTeams(old, ratings, EXTRA, 'x', 'y', 'z');
    assert.deepEqual(teams.flat().sort(), [...'abcdexyz']);
    assert.ok(Math.abs(total(teams[0], ratings) - total(teams[1], ratings)) <= 2);
  }
});

test('a mod cannot add themselves, a blocked person or someone who already plays', () => {
  const check = (...picked) => checkAdd([...'abc'], picked, 'mod', ['x']).say;
  assert.equal(check('y', 'z'), undefined);
  assert.match(check('y', 'a'), /<@a> is already in this game/);
  assert.match(check('y', 'mod'), /can't add yourself/);
  assert.match(check('y', 'x'), /<@x> is blocked/);
  assert.match(checkAdd([...'abc', 'mod'], ['mod'], 'mod', []).say, /already/);
});

test('a mod confirms a swap alone, but never their own', () => {
  const players = [...'abcd'];
  assert.deepEqual(confirmSwap({ sub: 'z', out: 'd', yes: [] }, players, 'mod', true), { swap: true });
  const own = { sub: 'mod', out: 'd', yes: [] };
  assert.ok(confirmSwap(own, players, 'mod', true).say);
  assert.deepEqual(own.yes, []);
});

test('an open lobby can call for players once every 2 minutes', () => {
  assert.deepEqual(checkCall(post(), 0, 120_000), {});
  assert.ok(checkCall(post(), 0, 119_999).say);
  assert.ok(checkCall(fill(post()), 0, 120_000).say, 'a full lobby needs nobody');
});

test('removing a player drops their vote, stops the countdown and says who did it', () => {
  const p = fill(post());
  act(p, 'b', 'vote:2', 0);
  removePlayer(p, 'b', 'mod');
  assert.deepEqual([p.players, p.votes, p.closesAt, p.removed], [[...'acdefgh'], {}, undefined, { who: 'b', by: 'mod' }]);
});

test('teams can change for 20 minutes', () => {
  assert.equal(changesOver(0, 1_200_000), false);
  assert.equal(changesOver(0, 1_200_001), true);
});
