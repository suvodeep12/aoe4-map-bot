import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { confessionOf, LOST_TO, LOST_WITH } from './confessions.js';
import { countGames, groupGames, luck, makeProfiles, readHistory, readLink } from './profiles.js';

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
  assert.ok(Math.abs(luck(3, 3, 0.1) - 3) < 1e-9); // three times in a row what happens 1 in 10 times
  assert.ok(luck(20, 15, 0.7) < 1); // winning 15 of 20 is nothing special for someone who always does
});

test('with coin flips for winners, hardly anyone brags about winning', () => {
  const lucky = /^Won (?!with|on )|^Ended|wins in \d+ games$/;
  const people = Object.values(make(randomGames(30, 500)));
  assert.ok(people.filter(p => lucky.test(p.reason)).length <= people.length / 6, people.map(p => p.reason).join('\n'));
  assert.ok(people.flatMap(p => p.facts.slice(0, 3)).filter(f => lucky.test(f.say)).length <= people.length / 2);
});

test('a real record is on the profile, before any that could be luck', () => {
  // Player 1 wins every game right after a loss, and otherwise loses. The rest is coin flips.
  const night = (i, hour, won) => { const [a, b, c] = strangers(i * 2 + hour); return game([1, a], [b, c], won ? 0 : 1, { at: (5000 + i) * 24 * HOUR + hour * HOUR }); };
  const p = make([...randomGames(30, 300), ...Array.from({ length: 14 }, (_, i) => [night(i, 0, false), night(i, 1, true)]).flat()])['account 1'];
  assert.match([p.reason, ...p.facts.map(f => f.say)].find(say => /^Won \d|^Ended|wins in \d+ games/.test(say)), /Won \d+ of \d+ games right after a loss/);
});

test('picking the same civ is only special when their taste does not explain it', () => {
  const together = civs => Array.from({ length: 24 }, (_, i) => { const [a, b] = strangers(i); return game([1, 2], [a, b], i % 2, { civs: [civs(i), [null, null]] }); });
  assert.doesNotMatch(told(make(together(() => ['english', 'english']))['account 1']), /Same civ as/);
  assert.match(told(make(together(i => [`civ ${i % 6}`, `civ ${i % 6}`]))['account 1']), /Same civ as account 2 in 24 of the 24 games they shared\. Going by taste, Scout expected 4/);
});

test('civ and length are kept with each game', () => {
  const side = (ids, result) => ids.map(profile_id => ({ player: { profile_id, result, civilization: `civ${profile_id}` } }));
  const raw = { game_id: 1, kind: 'custom', map: 'Altai', duration: 1800, started_at: '2026-12-27T12:00:00.000Z', teams: [side([3, 4], 'loss'), side([1, 2], 'win')] };
  assert.deepEqual(readHistory([raw, { ...raw, game_id: 2, kind: 'rm_2v2' }]), [{
    id: 1, at: Date.parse('2026-12-27T12:00:00Z'), map: 'Altai', teams: [[3, 4], [1, 2]], won: 1, seconds: 1800, civs: [['civ3', 'civ4'], ['civ1', 'civ2']],
  }]);
});

test('a shared link gives the account and the key, and nothing else will do', () => {
  assert.deepEqual(readLink(' https://overlay.aoe4world.com/profile/123/bar?theme=top&apiKey=abc&includeCustom=true\n'), { player: '123', key: 'abc' });
  assert.equal(readLink('https://overlay.aoe4world.com/profile/000123/bar?apiKey=abc').player, '123'); // or zeros would hide whose account it is
  for (const text of ['', 'hello', 'https://overlay.aoe4world.com/profile/123/bar', 'https://overlay.aoe4world.com/profile/123?apiKey=', 'https://aoe4world.com/?apiKey=abc', `https://overlay.aoe4world.com/profile/${'9'.repeat(30)}?apiKey=abc`]) {
    const { player, key } = readLink(text);
    assert.ok(!player || !key, text);
  }
});

test('shared games count when at least half the players have played with the owner', () => {
  const raw = (id, ...teams) => ({ game_id: id, teams: teams.map(team => team.map(profile_id => ({ player: { profile_id } }))) });
  const history = [game([1, 2], [3, 4], 0), game([5, 6], [7, 8], 0)]; // 1 is the owner, and 5 to 8 came in with a friend's games
  const games = [raw('half', [2, 90], [3, 91]), raw('one of four', [2, 90], [92, 91]), raw('friends of friends', [2, 5], [6, 7]), raw('1v1', [2], [3])];
  assert.deepEqual(groupGames(games, history, '1').map(g => g.game_id), ['half']);
});

test('a break only ends the night of the people who took it', () => {
  // Player 1 plays at 0:00 and 5:00. The others keep playing in between.
  const night = [0, 2, 4, 5].map((hour, i) => game(i % 3 ? [70, 71] : [1, 71], [72, 73], i === 3 ? 0 : 1, { at: (900 * 24 + hour) * HOUR }));
  const more = alone(Array(10).fill(0));
  assert.doesNotMatch(told(make([...more, ...night])['account 1']), /right after a loss|games in one night/);
});

test('profiles start at 10 team games, 1v1s do not count, and two accounts of one person add up', () => {
  const nine = alone(Array(9).fill(1));
  const solo = game([1], [2], 0);
  assert.deepEqual(make([...nine, solo]), {});
  assert.equal(countGames([...nine, solo], {})['account 1'], 9);
  const other = game([5, 90], [91, 92], 0);
  assert.equal(make([...nine, other], { 1: 'ana', 5: 'ana' }).ana.numbers.games, 10);
});

test('nobody meets themselves: a game with both accounts of one person counts for neither', () => {
  const accounts = { 1: 'ana', 5: 'ana' };
  const both = Array.from({ length: 12 }, (_, i) => game([1, 40 + i], i % 2 ? [5, 60 + i] : [70 + i, 80 + i], i % 2)).concat(Array.from({ length: 12 }, () => game([1, 5], [41, 42], 0)));
  const people = make([...alone(Array(12).fill(1)), ...both], accounts);
  assert.equal(people.ana.numbers.games, 18); // 12 alone and 6 without the other account
  assert.doesNotMatch(told(people.ana), /\bana\b|account 5\b/);
  assert.deepEqual(Object.keys(people).filter(p => /^account [15]$/.test(p)), []); // and the accounts don't get a profile of their own
});

test('someone who loses every game gets a full profile that does not say so', () => {
  const { 'account 1': p } = make(alone(Array(12).fill(0)));
  assert.equal(p.facts.length, 8);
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

// Player 1 plays these civs, one per game, and everyone else plays theirs.
const playing = (mine, theirs) => alone(mine.map((_, i) => i % 2), i => ({ civs: [[mine[i], theirs(i)], [theirs(i), theirs(i)]] }));
const civOf = games => make(games)['account 1'];

test('the signature civ is what someone plays a lot and others rarely, not the rarest civ they touched', () => {
  const mine = [...Array(20).fill('rus'), ...Array(6).fill('jin'), ...Array(14).fill('english')];
  const p = civOf(playing(mine, i => (i % 10 ? 'english' : 'rus')));
  assert.equal(p.civ, 'rus');
  assert.match(told(p), /rus in 20 of 40 games, 5 times the group average/);
});

test('the signature civ follows the last 50 games', () => {
  const mine = [...Array(60).fill('rus'), ...Array(30).fill('jin'), ...Array(20).fill('rus')];
  const p = civOf(playing(mine, () => 'english'));
  assert.equal(p.civ, 'jin');
  assert.match(told(p), /jin in 30 of the last 50 games, and nobody else does lately/);
});

test('someone who plays everything gets a favourite civ and no signature civ', () => {
  const p = civOf(playing(Array.from({ length: 24 }, (_, i) => `civ ${i % 11}`), () => 'english'));
  assert.equal(p.civ, 'civ 0');
  assert.ok(p.facts.every(f => f.kind !== 'signature'));
});

test('the profile names the civ of its banner', () => {
  for (const p of Object.values(make(randomGames(40, 600)))) assert.ok(p.numbers.often === p.civ || new RegExp(`${p.civ} in \\d+ of `).test(told(p)), told(p));
});

test('whoever is in every game is not named as everyone\'s regular teammate or opponent', () => {
  const games = Array.from({ length: 24 }, (_, i) => game([1 + i % 2, 3 + (i >> 1) % 2], [9, 5 + i % 2], 1)); // only 9 never misses one
  const people = Object.values(make(games));
  assert.ok(people.length >= 4);
  for (const p of people) assert.doesNotMatch(told(p), /Most often on a team with account 9|Up against account 9/);
});

test('late and early games are measured against the group, wherever it lives', () => {
  for (const zone of [0, 7, 15, 22]) { // the hour the evening starts, in UTC
    const games = Array.from({ length: 50 }, (_, i) => {
      const [a, b, c] = strangers(i), hour = i % 5; // player 1 only plays the last hour of each evening
      return game([hour === 4 ? 1 : a, a + 1000], [b, c], i % 2, { at: ((100 + Math.floor(i / 5)) * 24 + zone + hour) * HOUR });
    });
    assert.match(told(make(games)['account 1']), /Started 10 of 10 games after <t:\d+:t>/, `zone ${zone}`);
  }
});

test('a game without civs still counts', () => {
  const { 'account 1': p } = make(alone(Array(10).fill(1), () => ({ civs: [[null, null], [null, null]] })));
  assert.equal(p.civ, undefined);
  assert.equal(p.facts.length, 8);
  assert.equal(make(alone(Array(12).fill(0), () => ({ civs: [[null, null], [null, null]] })))['account 1'].facts.length, 8); // also for someone who never won
});

test('someone who is the only one with a civ hears which, and that nobody else plays it', () => {
  const p = mine => told(civOf(playing(Array.from({ length: 24 }, (_, i) => mine[i] ?? 'rus'), () => 'rus')));
  assert.match(p(['jin']), /Keeps jin from going extinct here\. None of the other 72 players ever picked it/); // three new people a game
  assert.match(p(['jin', 'jin', 'tughlaq']), /Keeps jin and tughlaq from going extinct here\. None of the other 72 players ever picked them/);
  assert.doesNotMatch(p([]), /extinct/);
});

const has = (games, kind) => { const p = make(games)['account 1'], f = p.facts.find(f => f.kind === kind); return f ? `${f.label}: ${f.say}` : p.reason; };

test('ending a win streak names whose it was, and needs a win', () => {
  const streak = [...Array.from({ length: 6 }, (_, i) => game([2, 400 + i], [500 + i, 600 + i], 0))];
  const end = won => [...alone(Array(10).fill(0)), ...streak, game([1, 700], [2, 701], won, { map: 'Altai' })];
  assert.match(told(make(end(0))['account 1']), /Stopped account 2 after 6 wins in a row, on Altai/);
  assert.doesNotMatch(told(make(end(1))['account 1']), /Stopped/);
});

test('a civ someone never plays has to be popular, and to have been around long enough', () => {
  const mine = Array.from({ length: 30 }, (_, i) => `mine ${i % 4}`);
  assert.match(has(playing(mine, () => 'english'), 'never'), /30 games and never once english\. The rest of the group plays it 1 game in 2/);
  assert.doesNotMatch(told(civOf(playing(mine, i => (i < 25 ? `other ${i}` : 'brand new')))), /never once/); // it came out five games ago
});

test('a long run with one civ says what came after it', () => {
  const run = (...after) => has(playing([...Array.from({ length: 40 }, (_, i) => `civ ${i % 10}`), ...Array(8).fill('rus'), ...after], i => (i ? `civ ${i % 10}` : 'rus')), 'locked');
  assert.match(run('jin'), /8 games in a row as rus, then left them for jin/);
  assert.match(run(), /8 games in a row as rus, and still together/);
});

test('a civ tried once never says that it was a loss', () => {
  const once = won => told(civOf(alone([won, ...Array(20).fill(0)], i => ({ civs: [[i ? 'rus' : 'jin', 'rus'], ['rus', 'rus']] }))));
  assert.match(once(1), /Played jin once, won, and never touched it again\. That was 20 games ago/);
  assert.match(once(0), /Tried jin once, on Map \d+\. 20 games later, still no second date/);
  assert.doesNotMatch(once(0), /\blost\b|loss/i);
});

test('whoever is missing from someone\'s set has really never been on their team', () => {
  const seen = {};
  for (const [players, count] of [[12, 100], [20, 30], [20, 35], [40, 70]]) {
    const games = randomGames(players, count), people = make(games);
    for (const [me, p] of Object.entries(people)) {
      const mates = new Set(games.flatMap(g => g.teams).map(t => t.map(a => `account ${a}`)).filter(t => t.includes(me)).flat());
      const missing = Object.keys(people).filter(o => !mates.has(o));
      for (const say of told(p).split('\n')) {
        const [kind, named] = say.includes('every other regular here, all') ? ['full', []] : say.includes('every other regular here except') ? ['nearly', say.match(/account \d+/g)] : say.includes('still never on a team') ? ['unmet', say.match(/account \d+/g)] : [];
        if (!kind) continue;
        seen[kind] = true;
        if (kind === 'unmet') assert.ok(missing.includes(named[0]) && missing.length > 3, say);
        else assert.deepEqual(named.sort(), missing.sort(), say);
      }
    }
  }
  assert.deepEqual(Object.keys(seen).sort(), ['full', 'nearly', 'unmet']);
});

test('a long lost friend has been gone for a month, not just for many games', () => {
  const friends = Array.from({ length: 10 }, (_, i) => game([1, 2], [800 + i, 900 + i], i % 2, { at: i * HOUR }));
  const since = days => friends.concat(alone(Array.from({ length: 24 }, (_, i) => i % 2), i => ({ at: (i + 1) * days * 24 * HOUR })));
  assert.match(told(make(since(3))['account 1']), /10 games with account 2, and then never again\. The last one was <t:\d+:R>/);
  assert.doesNotMatch(told(make(since(1))['account 1']), /never again/);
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

test('100 players: nobody shares a title, everyone has eight different facts, and only their civ is on every profile', () => {
  const people = Object.values(make(randomGames(100, 1000)));
  assert.equal(people.length, 100);
  assert.equal(new Set(people.map(p => p.title)).size, 100);
  const seen = {};
  for (const p of people) {
    assert.equal(new Set(p.facts.map(f => f.kind)).size, 8);
    for (const f of p.facts) seen[f.kind] = (seen[f.kind] ?? 0) + 1;
  }
  const { signature, favourite, ...others } = seen;
  assert.ok(Math.max(...Object.values(others)) <= 50, JSON.stringify(seen));
});

test('everyone gets a confession that is really bad, and never about a teammate', () => {
  const games = randomGames(50, 400), seen = new Set();
  for (const person of Object.keys(make(games))) {
    const { title, fact, joke } = confessionOf(person, games, {}, names);
    assert.ok(title && joke && /\blost?\b|loss|never won/i.test(fact), fact);
    for (const [, lost, played] of fact.matchAll(/(?:Lost|Ended|game on|night) (\d+) of (\d+)/g)) assert.ok(lost / played >= 0.6, fact);
    assert.doesNotMatch(fact, /\bwith account|\bteam\b/);
    seen.add(title);
  }
  assert.ok(seen.size >= 20, `only ${seen.size} different ones`);
});

test('the confession changes after a game, and someone who never lost gets one too', () => {
  const games = alone(Array(20).fill(0));
  assert.notDeepEqual(confessionOf('account 1', games, {}, names), confessionOf('account 1', games.slice(1), {}, names));
  assert.equal(confessionOf('account 1', alone(Array(12).fill(1)), {}, names).title, 'Suspiciously Perfect');
});

test('someone who plays a lot hears that at most once', () => {
  const games = randomGames(8, 300), counts = ['The Generous Host', 'The Geography Student', 'The Sticker Album']; // 8 players, so everyone is in every game
  for (let p = 1; p <= 8; p++) {
    const told = [0, 1, 2].map(i => confessionOf(`account ${p}`, games.slice(i), {}, names).title);
    assert.ok(told.filter(title => counts.includes(title)).length <= 1, told.join());
  }
});

test('every civ has a joke for losing with it and one for losing to it, and its nickname is about a character', () => {
  const civs = JSON.parse(readFileSync(new URL('./civs.json', import.meta.url), 'utf8'));
  for (const jokes of [LOST_WITH, LOST_TO]) assert.deepEqual(Object.keys(jokes).sort(), Object.keys(civs).sort());
  assert.equal(new Set([LOST_WITH, LOST_TO].flatMap(jokes => Object.values(jokes))).size, 2 * Object.keys(civs).length);
  for (const { name, title } of Object.values(civs)) assert.ok(!title.includes(name), title);
});
