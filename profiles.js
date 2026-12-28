// Turns the group's past games into a title, three facts and a "Next up" line per person. Nothing here is saved.
// It never tells a losing record, except against a rival who is one game ahead.
import { readGames } from './ratings.js';

export const PROFILE_GAMES = 10;
const NIGHT = 4 * 3_600_000; // a longer break than this ends the night
const FACTS = 3;

// The games in the form profiles need: everything ratings use, plus how long it took and who played what.
export function readHistory(games) {
  const raw = new Map(games.map(g => [g.game_id, g]));
  return readGames(games).map(g => ({
    ...g, seconds: raw.get(g.id).duration, civs: raw.get(g.id).teams.map(team => team.map(p => p.player.civilization)),
  }));
}

// How unlikely it is to win this often with coin flips: 1 is 1 in 10, 2 is 1 in 100.
export function luck(games, wins) {
  let first = -games * Math.LN2; // in logarithms, because the numbers get too big after 170 games
  for (let i = 1; i <= wins; i++) first += Math.log((games - wins + i) / i);
  let sum = 1;
  for (let k = wins + 1, term = 1; k <= games; k++) sum += term *= (games - k + 1) / k;
  return -(first + Math.log(sum)) / Math.LN10;
}

const ROMAN = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const roman = n => ROMAN.reduce((all, [value, sign]) => {
  while (n >= value) { all += sign; n -= value; }
  return all;
}, '');

const TITLES = {
  bounce: 'The Comeback', closer: 'The Closer', opener: 'The Fast Starter', streak: 'The Unstoppable', sweep: 'The Flawless', blitz: 'The Lightning',
  late: 'The Last One Standing', secret: 'The Perfectionist', turf: 'The Landlord', match: 'The Specialist', duo: 'The Wingman', trio: 'The Musketeer',
  only: 'The Explorer', shape: 'The Shapeshifter', marathon: 'The Night Shift', epic: 'The Epic', sprint: 'The Sprinter', ally: 'The Team Player',
  longest: 'The Marathoner', travel: 'The Traveller', local: 'The Local',
};
// Facts that say nearly the same, so a profile shows only one of them.
const ALIKE = { duo: 'mate', trio: 'mate', ally: 'mate', signature: 'civ', loyal: 'civ', turf: 'map', match: 'map' };
const alike = (a, b) => (ALIKE[a.kind] ?? a.kind) === (ALIKE[b.kind] ?? b.kind);
const byScore = (a, b) => b.score - a.score;

function tally(rows, keysOf) {
  const all = {};
  for (const row of rows) {
    for (const key of keysOf(row)) {
      const t = all[key] ??= { key, games: 0, wins: 0 };
      t.games++;
      t.wins += row.won;
    }
  }
  return Object.values(all).sort((a, b) => b.games - a.games);
}
const wins = rows => rows.reduce((sum, r) => sum + r.won, 0);
const most = (rows, keysOf) => tally(rows, keysOf)[0];

// Every team game, once per person who played it, oldest first.
function rowsPerPerson(history, accounts) {
  const people = {}, played = {};
  const games = history.filter(g => g.teams.flat().length > 2).sort((a, b) => a.at - b.at);
  let night = 0;
  games.forEach((game, i) => {
    if (i && game.at - games[i - 1].at > NIGHT) night++;
    const teams = game.teams.map((team, t) => team.map((a, n) => ({ who: accounts[a] ?? `account ${a}`, civ: game.civs[t][n] })));
    const all = teams.flat();
    teams.forEach((team, t) => {
      for (const { who, civ } of team) {
        const others = all.filter(p => p.who !== who);
        (people[who] ??= []).push({
          night, civ, map: game.map, minutes: game.seconds / 60, won: Number(t === game.won),
          mates: team.filter(p => p.who !== who).map(p => p.who),
          foes: teams[1 - t].map(p => p.who),
          twins: civ ? others.filter(p => p.civ === civ).map(p => p.who) : [],
        });
        if (!civ) continue;
        played[civ] ??= { games: 0, by: new Set() };
        played[civ].games++;
        played[civ].by.add(who);
      }
    });
  });
  return { people, played, minutes: games.reduce((sum, g) => sum + g.seconds / 60, 0) / games.length };
}

// Everything worth telling about one person, the most surprising first. who and civ turn ids into names.
function factsFor(rows, { played, minutes }, who, civ) {
  const facts = [];
  const add = (kind, score, label, say, more) => facts.push({ kind, score, label, say, ...more });
  const best = (list, games, rate) => list.filter(t => t.games >= games && t.wins / t.games >= rate).sort((a, b) => luck(b.games, b.wins) - luck(a.games, a.wins))[0];
  const share = (kind, label, some, games, rate, bonus, say) => {
    if (some.length >= games && wins(some) / some.length >= rate) add(kind, luck(some.length, wins(some)) + bonus, label, say(wins(some), some.length));
  };
  const record = (kind, label, found, bonus, name, say) => {
    if (found) add(kind, luck(found.games, found.wins) + bonus, label, say(found), found.wins === found.games && { perfect: { name: name(found.key), games: found.games } });
  };
  const civs = tally(rows, r => (r.civ ? [r.civ] : []));
  const sameNight = i => rows[i]?.night;

  share('bounce', 'Bounces back', rows.filter((r, i) => i && !rows[i - 1].won && sameNight(i - 1) === r.night), 5, 0.6, 0.3, (w, n) => `Won ${w} of ${n} games right after a loss`);
  share('closer', 'Last laugh', rows.filter((r, i) => sameNight(i + 1) !== r.night && sameNight(i - 1) === r.night), 4, 0.6, 0.4, (w, n) => `Ended ${w} of ${n} nights on a win`);
  share('opener', 'Fast start', rows.filter((r, i) => sameNight(i - 1) !== r.night), 5, 0.65, 0.3, (w, n) => `Won the first game of the night ${w} of ${n} times`);
  share('blitz', 'Quick work', rows.filter(r => r.minutes < 20), 4, 0.65, 0.2, (w, n) => `Won ${w} of ${n} games under 20 minutes`);
  share('late', 'Long haul', rows.filter(r => r.minutes >= 40), 5, 0.6, 0.2, (w, n) => `Won ${w} of ${n} games over 40 minutes`);

  let run = 0, streak = 0;
  for (const r of rows) streak = Math.max(streak, run = r.won ? run + 1 : 0);
  if (streak >= 4) add('streak', streak / 4, 'On a roll', `Won ${streak} games in a row`);
  const nights = tally(rows, r => [r.night]);
  const sweep = nights.find(n => n.games >= 3 && n.wins === n.games);
  if (sweep) add('sweep', sweep.games / 2.6, 'Perfect night', `Won all ${sweep.games} games in one night`);
  if (nights[0].games >= 6) add('marathon', nights[0].games / 7, 'Night shift', `Played ${nights[0].games} games in one night`);

  const perfect = t => `${t.wins} wins in ${t.games} games`;
  record('secret', 'Secret weapon', best(civs, 3, 1), 0.6, civ, t => `${civ(t.key)}: ${perfect(t)}`);
  record('turf', 'Home turf', best(tally(rows, r => [r.map]), 3, 1), 0.5, map => `on ${map}`, t => `Won all ${t.games} games on ${t.key}`);
  const place = key => key.split('\n').map((part, i) => (i ? part : civ(part))).join(' on ');
  record('match', 'Perfect match', best(tally(rows, r => (r.civ ? [`${r.civ}\n${r.map}`] : [])), 3, 1), 0.7, place, t => `${place(t.key)}: ${perfect(t)}`);
  const team = key => `with ${key.split('\n').map(who).join(' and ')}`;
  record('duo', 'Best duo', best(tally(rows, r => r.mates), 5, 0.6), 0, team, t => `Won ${t.wins} of ${t.games} games ${team(t.key)}`);
  const pairs = r => r.mates.flatMap((a, i) => r.mates.slice(i + 1).map(b => [a, b].sort().join('\n')));
  record('trio', 'Dream team', best(tally(rows, pairs), 4, 0.75), 0.2, team, t => `Won ${t.wins} of ${t.games} games ${team(t.key)}`);

  const rival = tally(rows, r => r.foes).find(t => t.games >= 8 && Math.abs(2 * t.wins - t.games) <= 1);
  if (rival) {
    const lead = 2 * rival.wins - rival.games;
    add('rival', 0.4 + rival.games / 12, 'Neck and neck', `${rival.games} games against ${who(rival.key)}, and it's ${rival.wins}-${rival.games - rival.wins}`, {
      next: `the next game against ${who(rival.key)} ${lead ? (lead < 0 ? 'can level the score' : 'could make it two ahead') : 'breaks the tie'}`,
    });
  }
  const twin = most(rows, r => r.twins);
  if (twin?.games >= 3) add('twin', twin.games / 5, 'Great minds', `Picked the same civ as ${who(twin.key)} in ${twin.games} games`);

  const own = civs.filter(t => t.games >= 5).map(t => ({ ...t, share: t.games / played[t.key].games })).sort((a, b) => b.share - a.share)[0];
  const signature = own?.share >= 0.4 && own.key;
  if (signature) add('signature', 1 + 1.5 * own.share, 'Signature civ', `Played ${own.games} of the group's ${played[own.key].games} ${civ(own.key)} games`, { civ: own.key });
  if (civs[0]?.games / rows.length >= 0.6) add('loyal', 1 + civs[0].games / rows.length, 'True to one', `${civ(civs[0].key)} in ${civs[0].games} of ${rows.length} games`, { civ: civs[0].key });
  const rare = civs.find(t => played[t.key].by.size === 1);
  if (rare) add('only', 1.6, 'One of a kind', `The only one Scout has seen play ${civ(rare.key)}`);
  if (civs.length >= 10) add('shape', civs.length / 10 + civs.length / rows.length, 'Shapeshifter', `Played ${civs.length} civs in ${rows.length} games`);

  const average = rows.reduce((sum, r) => sum + r.minutes, 0) / rows.length, off = average - minutes;
  const [mine, theirs] = [average, minutes].map(Math.round);
  if (off >= 3) add('epic', off / 4, 'Epic games only', `Games last ${mine} minutes on average, and the group's last ${theirs}`);
  if (off <= -3) add('sprint', -off / 4, 'In and out', `Games last ${mine} minutes on average, and the group's last ${theirs}`);

  // These four need no wins, so nobody runs out of facts.
  const ally = most(rows, r => r.mates);
  if (ally) add('ally', 0.3, 'Regular teammate', `Most often on a team with ${who(ally.key)}`);
  const longest = rows.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  add('longest', longest.minutes >= 60 ? 0.5 : 0.2, 'Longest game', `${Math.floor(longest.minutes)} minutes on ${longest.map}`);
  const places = tally(rows, r => [r.map]);
  add('travel', 0.15, 'Well travelled', `Played on ${places.length} different maps`);
  add('local', 0.1, 'Favourite map', `Plays most on ${places[0].key}`);

  return { facts: facts.sort(byScore), civ: signature || civs[0]?.key, run };
}

// No two people get the same title. The strongest claims choose first, and whoever is left gets a number behind theirs, like a king.
function handOutTitles(people, civTitle) {
  const name = fact => (fact.civ ? civTitle(fact.civ) : TITLES[fact.kind]);
  const claims = people.flatMap(p => p.facts.filter(name).map(fact => ({ p, fact, title: name(fact) }))).sort((a, b) => byScore(a.fact, b.fact));
  const given = {};
  const give = ({ p, fact, title }) => {
    given[title] = (given[title] ?? 0) + 1;
    p.title = given[title] > 1 ? `${title} ${roman(given[title])}` : title;
    p.reason = fact;
  };
  for (const claim of claims) if (!claim.p.title && !given[claim.title]) give(claim);
  for (const p of people) if (!p.title) give(claims.filter(c => c.p === p).sort((a, b) => given[a.title] - given[b.title])[0]);
}

// One kind of fact goes to a third of the people at most, so profiles don't all say the same.
function handOutFacts(people) {
  const limit = Math.ceil(people.length / 3), given = {};
  const all = people.flatMap(p => p.facts.map(fact => ({ p, fact }))).sort((a, b) => byScore(a.fact, b.fact));
  for (const strict of [true, false]) {
    for (const { p, fact } of all) {
      if (p.three.length === FACTS || [p.reason, ...p.three].some(f => alike(f, fact))) continue;
      if (strict && given[fact.kind] >= limit) continue;
      p.three.push(fact);
      given[fact.kind] = (given[fact.kind] ?? 0) + 1;
    }
  }
}

function nextUp({ three, run, games }) {
  const rival = three.find(f => f.next), perfect = three.find(f => f.perfect)?.perfect;
  if (rival) return rival.next;
  if (run >= 2) return `win the next one and that's ${run + 1} in a row`;
  if (perfect) return `one more win ${perfect.name.startsWith('with ') || perfect.name.startsWith('on ') ? perfect.name : `as ${perfect.name}`} makes it ${perfect.games + 1} of ${perfect.games + 1}`;
  const left = 25 - games % 25;
  return `${left} more team ${left === 1 ? 'game' : 'games'} makes ${games + left}`;
}

export function countGames(history, accounts) {
  const { people } = rowsPerPerson(history, accounts);
  return Object.fromEntries(Object.entries(people).map(([who, rows]) => [who, rows.length]));
}

// Everyone with enough games, by person: a Discord id, or "account 123" when Scout only knows the in-game name.
// who and civ turn ids into names, civTitle gives a civ's title.
export function makeProfiles(history, accounts, { who, civ, civTitle }) {
  const group = rowsPerPerson(history, accounts);
  const people = Object.entries(group.people).filter(([, rows]) => rows.length >= PROFILE_GAMES)
    .map(([person, rows]) => ({ person, games: rows.length, three: [], ...factsFor(rows, group, who, civ) }));
  handOutTitles(people, civTitle);
  handOutFacts(people);
  return Object.fromEntries(people.map(p => [p.person, {
    title: p.title, reason: p.reason.say, civ: p.civ, games: p.games, next: nextUp(p),
    facts: p.three.sort(byScore).map(({ kind, label, say }) => ({ kind, label, say })),
  }]));
}
