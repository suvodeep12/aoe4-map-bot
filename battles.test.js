import test from 'node:test';
import assert from 'node:assert/strict';
import { readCounts, readGameLinks, readSummary } from './battles.js';
import { confessionOf } from './confessions.js';
import { makeProfiles } from './profiles.js';

const HOUR = 3_600_000;
const names = { who: p => p, civ: c => c, civTitle: c => `The ${c}` };
const plain = { kills: 50, lost: 55, made: 120, built: 40, orders: 3000, techs: 20, sites: 0 };
// Twelve 3v3 games of half an hour. Player 1 wins every second one, and does what mine says.
const played = (mine, others = () => ({})) => Array.from({ length: 12 }, (_, i) => ({
  id: i + 1, at: i * 24 * HOUR, map: `Map ${i}`, seconds: 1800, won: i % 2, teams: [[1, 2, 3], [4, 5, 6]], civs: [['rus', 'rus', 'rus'], ['rus', 'rus', 'rus']],
  counts: Object.fromEntries([1, 2, 3, 4, 5, 6].map(a => [a, { ...plain, ...(a === 1 ? mine(i) : others(a, i)) }])),
}));
const profile = (games, inside) => makeProfiles(games, {}, names, inside)['account 1'];
const told = p => [p.reason, ...p.facts.map(f => f.say)].join('\n');

test('counts come from custom games only, by game and account', () => {
  const counters = JSON.stringify({ sqkill: 9, sqlost: 2, sqprod: 80, bprod: 30, totalcmds: 4000, upg: 12, structdmg: 7 });
  const answer = { matchHistoryStats: [
    { id: 5, matchtype_id: 0, matchhistoryreportresults: [{ profile_id: 1, counters }, { profile_id: 2, counters: '' }] },
    { id: 6, matchtype_id: 23, matchhistoryreportresults: [{ profile_id: 1, counters }] },
  ] };
  assert.deepEqual(readCounts(answer), { 5: { 1: { kills: 9, lost: 2, made: 80, built: 30, orders: 4000, techs: 12, sites: 0 } } });
  assert.deepEqual(readCounts({}), {});
});

test('links to custom games are found in any text, and other links are not', () => {
  const sig = 'a1'.repeat(20);
  assert.deepEqual(readGameLinks(`look https://aoe4world.com/players/12-Ana_B/games/345?sig=${sig}\n<https://aoe4world.com/players/12/games/346?x=1&sig=${sig}>`),
    [{ id: 345, account: '12', sig }, { id: 346, account: '12', sig }]);
  for (const text of ['', 'https://aoe4world.com/players/12/games/345', `https://aoe4world.com/players/12/games/345?sig=short`, `https://example.com/players/12/games/345?sig=${sig}`]) assert.deepEqual(readGameLinks(text), []);
});

test('a match summary becomes soldiers, ages, landmarks and resources', () => {
  const unit = (pbgid, icon, finished, destroyed = []) => ({ type: 'Unit', pbgid, icon, finished, constructed: [], destroyed });
  const player = {
    profileId: 1, civilization: 'french', _stats: { sqkill: 5 }, actions: { feudalAge: [250], castleAge: [700], monkStatetreeDepositRelic: [800, 900] },
    buildOrder: [unit(199706, 'x/archer_2', [1, 2, 3]), unit(1, 'x/units/ram', [5]), unit(2, 'x/units/villager', [0, 0, 20], [90]), unit(3, 'x/units/something_new', [4]),
      { type: 'Building', icon: 'x/stone_wall', finished: [], constructed: [1, 2], destroyed: [] }],
    analysis: { landmarks: [{ name: 'Capital Town Center', gameTime: 0 }, { name: 'School of Cavalry', gameTime: 250 }] },
    resources: { food: [100, 50], gold: [0, 900], wood: [50, 50], stone: [0, 0] }, totalResourcesGathered: { total: 1234.5 },
  };
  const { counts, inside } = readSummary({ duration: 1200, players: [player, { profileId: 2, civilization: 'rus' }] });
  assert.equal(counts[1].kills, 5);
  assert.deepEqual(inside[1], { civ: 'french', minutes: 20, army: { Archer: 3, 'Battering Ram': 1 }, villagers: 3, villagersLost: 1, ages: [250, 700, null], landmarks: ['School of Cavalry'], gathered: 1235, bank: 1000, relics: 2, walls: 2 });
  assert.equal(inside[2].bank, 0); // a player without details doesn't break the rest
});

test('each number leads to its fact, and an ordinary one does not', () => {
  const ordinary = told(profile(played(() => ({}))));
  for (const [mine, say] of [
    [i => (i === 3 ? { kills: 300 } : {}), /300 kills in one game, one every 6 seconds and 75% of the whole team's\. Scout has never seen more/],
    [i => (i === 2 ? { kills: 900 } : {}), /900 kills in one game, one every 2 seconds and 90% of the whole team's/],
    [() => ({ orders: 9000 }), /Hit 300 APM in one game, over 5 orders every second/],
    [() => ({ orders: 900 }), /Won 6 games with fewer orders than anyone else/],
    [i => (i % 2 ? {} : { kills: 80, lost: 10 }), /Killed 80 and lost only 10 in one game/],
    [i => (i === 1 ? { built: 200 } : {}), /200 buildings in one game, one every 9 seconds/],
    [() => ({ sites: 1 }), /Captured 12 sacred sites in 12 games/],
    [() => ({ kills: 0, techs: 50 }), /50 upgrades and age-ups in one game. A normal game here has 20/],
  ]) {
    assert.match(told(profile(played(mine))), say);
    assert.doesNotMatch(ordinary, say);
  }
});

test('more kills next to someone has to be more than bloodier games', () => {
  // Player 2 is in the first six games. In those, either everyone kills three times as much, or only player 1 does.
  const kills = i => ({ kills: (i < 6 ? 150 : 50) + i });
  const swap = games => games.map((g, i) => (i < 6 ? g : { ...g, teams: [[1, 7, 3], g.teams[1]], counts: { ...g.counts, 7: g.counts[2] } }));
  const crowd = Array.from({ length: 4 }, (_, i) => ({ ...played(() => ({}))[i], id: 90 + i, at: (40 + i) * 24 * HOUR, teams: [[31, 32, 33], [34, 35, 36]], counts: undefined })); // so nobody is in nearly every game
  const p = others => told(profile([...swap(played(kills, others)), ...crowd]));
  assert.match(p(() => ({})), /kills a minute with account 2 on the team/);
  assert.doesNotMatch(p((_, i) => kills(i)), /kills a minute with account 2/);
});

test('nothing inside a game is held against someone on their profile', () => {
  const p = profile(played(() => ({ kills: 0, lost: 400, orders: 300, made: 20, built: 5, techs: 1 }), a => (a === 4 ? { kills: 700 } : {})));
  assert.equal(p.facts.length, 8);
  assert.doesNotMatch(told(p), /\b0 kills|400|lost/i);
});

test('the odd ones: out-killing a whole team, dear wins, few clicks and the very same number', () => {
  const ordinary = told(profile(played(() => ({}))));
  for (const [mine, others, say] of [
    [i => (i === 3 ? { kills: 140 } : {}), () => ({ kills: 40 }), /Made 140 kills in one game on Map 3\. All 3 enemies together made 120/],
    [i => (i === 2 ? { kills: 300, lost: 500 } : {}), undefined, /Lost 500 units and killed 300 on Map 2, and won the game anyway/],
    [() => ({ kills: 100, orders: 3000 }), undefined, /Needs 30 orders to make one kill\. The group needs 51/],
    [i => (i === 3 ? { kills: 77, lost: 77 } : {}), undefined, /Killed exactly 77 units and lost exactly 77 in one game on Map 3/],
    [i => (i === 3 ? { kills: 93 } : {}), (a, i) => ({ kills: a === 5 && i === 3 ? 93 : 40 + a }), /Made exactly 93 kills in one game on Map 3\. So did account 5, on the other team/],
  ]) {
    assert.match(told(profile(played(mine, others))), say);
    assert.doesNotMatch(ordinary, say);
  }
  assert.doesNotMatch(told(profile(played(i => (i === 3 ? { kills: 300, lost: 500 } : {})))), /Lost 500/); // they lost that game
});

test('one missing player hides that game, and games without counts still give a profile', () => {
  const games = played(() => ({ kills: 900 }));
  for (const g of games) delete g.counts[6];
  assert.equal(profile(games).battles, undefined);
  assert.doesNotMatch(told(profile(games)), /900/);
  assert.equal(profile(games.map(({ counts, ...g }) => g)).facts.length, 8);
});

test('a modded game, which has no map name, gives no records', () => {
  const games = played(i => (i === 3 ? { kills: 2900 } : {}));
  games[3].map = '';
  assert.doesNotMatch(told(profile(games)), /2,900/);
  assert.equal(profile(games).battles.games, 11);
});

test('summaries give soldiers and treasure', () => {
  const look = { civ: 'rus', minutes: 30, army: { Archer: 90, Spearman: 10 }, villagers: 120, villagersLost: 60, ages: [250, 700, null], landmarks: ['Kremlin'], gathered: 120000, bank: 9600, relics: 2, walls: 0 };
  const inside = Object.fromEntries([1, 2, 3].map(id => [id, { 1: look }]));
  const facts = [90, 0].map(archers => profile(played(() => ({})), Object.fromEntries([1, 2, 3].map(id => [id, { 1: { ...look, army: { Archer: archers, Spearman: 10 } } }])))).map(told);
  assert.match(facts[0], /Archer: trained 270 in 3 games|90% of the soldiers trained in 3 games shoot from a distance/);
  assert.match(facts[0], /120,000 resources in one game, enough for 500 knights/);
  assert.doesNotMatch(facts[1], /soldiers|trained 270/);
  const confessions = Array.from({ length: 12 }, (_, i) => confessionOf('account 1', played(() => ({})).slice(i), {}, names, inside).fact).join('\n');
  assert.match(confessions, /Sat on 9,600 unspent resources|Lost 60 villagers in one game/);
});

test('a name that promises a speed is a confession until someone reaches it', () => {
  const confess = orders => Array.from({ length: 5 }, (_, i) => confessionOf('account 1', played(() => ({ orders })).slice(i), {}, { ...names, alias: () => ['300+ APM'] }).fact).join('\n');
  assert.match(confess(6000), /Plays as "300\+ APM"\. The fastest game reached 200\./);
  assert.doesNotMatch(confess(9000), /Plays as/);
});
