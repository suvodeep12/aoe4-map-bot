import test from 'node:test';
import assert from 'node:assert/strict';
import { lobbyStats, units } from './lobbystats.js';

const HOUR = 3_600_000;
const names = { who: p => `<${p}>`, civ: c => c.toUpperCase(), maps: ['Lipany', 'Altai'] };
const count = { kills: 50, lost: 50, made: 100, built: 40, orders: 3000, techs: 20, sites: 0 };
const file = { stone: 1000, gold: 5000, wood: 4000, food: 9000, oil: 0, bank: 3000, ages: [250, 600, null], relics: 0, villagers: 100, carts: 0, army: { spearman: 20, knight: 10 }, walls: 0,
  kills: { spearman: 10, knight: 20, archer: 5 }, forts: {}, best: { what: 'knight', kills: 4 }, hunted: 0, first: false, deleted: 0, hid: 0, blessed: 0, healed: 0, repaired: 0, lines: 0, traded: 0 };
// 3v3 games of half an hour, one a day. Accounts 1 to 3 win every game with an even number.
const played = (n, more = () => ({})) => Array.from({ length: n }, (_, i) => ({
  id: i + 1, at: (i + 1) * 24 * HOUR, map: 'Lipany', seconds: 1800, won: i % 2, teams: [[1, 2, 3], [4, 5, 6]], civs: [['rus', 'french', 'english'], ['mongols', 'malians', 'ottomans']],
  counts: Object.fromEntries([1, 2, 3, 4, 5, 6].map(a => [a, count])), ...more(i),
}));
const files = (games, change = () => ({})) => Object.fromEntries(games.map(g => [g.id, Object.fromEntries(g.teams.flat().map(a => [a, { ...file, ...change(a, g) }]))]));
const chapter = (id, games, seen = {}, accounts = {}) => lobbyStats(games, accounts, seen, names).chapters.find(c => c.id === id);
const say = (c, label) => c.stats.find(s => s.label === label)?.say;

test('the civ with the highest win rate needs 20 games, and one with fewer is only called suspicious', () => {
  const games = played(40, i => ({ won: i % 4 ? 0 : 1, civs: [['rus', 'french', i < 6 ? 'vikings' : 'english'], ['mongols', 'malians', 'ottomans']], ...(i < 6 && { won: 0 }) }));
  const civs = chapter('civs', games);
  assert.match(say(civs, 'Wins the most'), /^(RUS|FRENCH) \*\*80%\*\* of 40/);
  assert.match(say(civs, 'Suspiciously good'), /^VIKINGS won 6 of 6\./);
  assert.match(say(civs, 'Needs a hug'), /^(MONGOLS|MALIANS|OTTOMANS) won 8 of 40/);
  assert.equal(lobbyStats(games, {}, {}, names).star, 'rus');
  assert.equal(say(chapter('civs', played(19)), 'Wins the most'), undefined);
});

test('stone goes by time played, so playing more does not make anyone first', () => {
  const games = played(6), seen = files(games, (a, g) => ({ stone: a === 1 ? 1200 : a === 2 ? 3000 : 900, ...(a === 2 && g.id > 2 && { stone: undefined }) }));
  for (const id of [3, 4, 5, 6]) delete seen[id][2]; // account 2 has only two games with a file, which says too little
  const treasury = chapter('treasury', games, seen, { 1: 'ana' });
  assert.match(say(treasury, 'Stone'), /^<ana> \*\*400\*\* · <account \d> 300 · <account \d> 300$/);
  assert.match(say(treasury, 'Castle Age before breakfast'), /10:00/);
  assert.equal(say(treasury, 'Imperial in a hurry'), undefined); // nobody got there
  assert.equal(say(treasury, 'Olive oil'), undefined);
});

test('what goes with winning counts games, not players, and leaves out ties', () => {
  const games = played(10, i => ({ counts: Object.fromEntries([1, 2, 3, 4, 5, 6].map(a => [a, { ...count, kills: (a <= 3) === (i % 2 === 0) ? 90 : 10 }])) }));
  const seen = files(games, (a, g) => ({ hunted: (a <= 3) === (g.won === 0) ? 8 : 1, first: a === 1 }));
  const battles = chapter('battles', games, seen);
  assert.equal(say(battles, 'What winners do'), 'Kills **100%**');
  assert.equal(say(battles, 'Leave the soldiers alone'), 'The team that killed more villagers won 10 of 10 games. The team with the first kill won 5 of 10');
});

test('soldiers, heroes and forts are named after who they belong to', () => {
  const games = played(4), seen = files(games, (a, g) => (a === 5 && g.id === 2 ? { best: { what: 'mangonel', kills: 60 }, forts: { keep: 70 } } : {}));
  const battles = chapter('battles', games, seen, { 5: 'ben' });
  assert.equal(say(battles, 'Give that soldier a statue'), 'One single Mangonel of <ben> killed 60 on Lipany');
  assert.equal(say(battles, 'Bad place for a picnic'), 'Keeps of <ben> shot 70 units in one game on Lipany');
  assert.match(say(battles, 'Deadliest soldier'), /^Knights \*\*480\*\* · Spearmen 240 · Archers 120$/);
  assert.deepEqual(['manatarms', 'samurai', 'handcannon', 'genoese_crossbow', 'mangonel'].map(units), ['Men-at-Arms', 'Samurai', 'Handcannoneers', 'Genoese Crossbowmen', 'Mangonels']);
});

test('without match files there is no treasury, and ranked games and 1v1s in them do not count', () => {
  const games = played(6);
  assert.deepEqual(lobbyStats(games, {}, {}, names).chapters.map(c => c.id), ['civs', 'battles', 'habits', 'nights']);
  assert.equal(chapter('treasury', games, { 999: { 1: file } }), undefined);
  assert.deepEqual(lobbyStats([{ ...games[0], teams: [[1], [2]], civs: [['rus'], ['rus']] }], {}, {}, names).chapters, []);
  assert.deepEqual(lobbyStats([], {}, {}, names).chapters, []);
});

test('no line has a broken number or name, also with one game and without civs, map or counts', () => {
  const odd = { id: 1, at: HOUR, map: '', seconds: 400, won: 0, teams: [[1, 2], [3]], civs: [[null, null], [null]] };
  const many = played(60, i => ({ map: `Map ${i % 7}` }));
  for (const [games, seen] of [[[odd], {}], [played(1), files(played(1))], [many, files(many)], [[...many, odd], {}]]) {
    for (const c of lobbyStats(games, {}, seen, names).chapters) for (const s of c.stats) assert.doesNotMatch(`${s.label} ${s.what ?? ''} ${s.say} ${c.from}`, /undefined|NaN|Infinity|null|\[object/, s.label);
  }
});

test('nobody is told that they lose, and no win rate has a person in it', () => {
  const games = played(60);
  for (const c of lobbyStats(games, {}, files(games), names).chapters) for (const s of c.stats) if (/<account/.test(s.say)) assert.doesNotMatch(`${s.label} ${s.what ?? ''} ${s.say}`, /\b(won|wins?|win rate|loses?|lowest|fewest|worst)\b/i, s.label);
});
