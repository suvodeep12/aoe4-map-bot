// Turns the group's past games into a title, six facts and a "Next up" line per person. Nothing here is saved.
// It never tells a losing record, except against a rival who is one game ahead. The private bad stat is in confessions.js.
import { readGames } from './ratings.js';

export const PROFILE_GAMES = 10;
const HOUR = 3_600_000;
const NIGHT = 4 * HOUR; // a longer break than this ends the night
const FACTS = 6;
const RECENT = 50; // the signature civ comes from someone's last 50 games, so it follows what they play now

// The games in the form profiles need: everything ratings use, plus how long it took and who played what.
export function readHistory(games) {
  const raw = new Map(games.map(g => [g.game_id, g]));
  return readGames(games).map(g => ({
    ...g, seconds: raw.get(g.id).duration, civs: raw.get(g.id).teams.map(team => team.map(p => p.player.civilization)),
  }));
}

// The link from overlay.aoe4world.com holds a player number and a private key, so never log it or show it to anyone.
export function readLink(text) {
  const link = URL.parse(text.trim());
  const player = link?.pathname.match(/\/profile\/(\d{1,12})(?!\d)/)?.[1];
  return { player: player && String(Number(player)), key: link?.searchParams.get('apiKey') || undefined };
}

// The games someone shared that belong to this group: at least half the players have been in a custom game with the owner.
export function groupGames(games, history, owner) {
  const known = new Set(history.map(g => g.teams.flat()).filter(all => all.includes(Number(owner))).flat());
  return games.filter(g => {
    const all = g.teams.flat().map(p => p.player.profile_id);
    return all.length > 2 && all.filter(a => known.has(a)).length >= all.length / 2;
  });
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
  longest: 'The Marathoner', local: 'The Local', hunter: 'The Hunter', charm: 'The Strategist', couple: 'The Better Half', mirror: 'The Original',
  size: 'The Squad Leader', natural: 'The Natural', learner: 'The Quick Learner', wardrobe: 'The Polymath', conqueror: 'The Conqueror', mix: 'The Chameleon',
  fastest: 'The Rusher', owl: 'The Night Owl', early: 'The Early Bird', daily: 'The Regular', pioneer: 'The Pioneer', crew: 'The Diplomat',
  since: 'The Founder', nights: 'The Pillar', foe: 'The Challenger',
};
// Facts that say nearly the same, so a profile shows only one of them.
const ALIKE = {
  duo: 'mate', trio: 'mate', ally: 'mate', couple: 'mate', signature: 'civ', favourite: 'civ', turf: 'map', match: 'map', rival: 'foe',
  shape: 'variety', wardrobe: 'variety', mix: 'variety', blitz: 'quick', fastest: 'quick', sprint: 'quick', owl: 'clock', early: 'clock', marathon: 'night', sweep: 'night',
  natural: 'first', learner: 'first', charm: 'civs', hunter: 'civs',
};
const alike = (a, b) => (ALIKE[a.kind] ?? a.kind) === (ALIKE[b.kind] ?? b.kind);
const aboutCiv = fact => ALIKE[fact.kind] === 'civ';
const byScore = (a, b) => b.score - a.score;

export function tally(rows, keysOf) {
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
export function rowsPerPerson(history, accounts) {
  const people = {}, played = {}, dayOf = clock(history);
  const games = history.filter(g => g.teams.flat().length > 2).sort((a, b) => a.at - b.at);
  games.forEach((game, i) => {
    const teams = game.teams.map((team, t) => team.map((a, n) => ({ who: accounts[a] ?? `account ${a}`, civ: game.civs[t][n] })));
    const all = teams.flat();
    teams.forEach((team, t) => {
      for (const { who, civ } of team) {
        const others = all.filter(p => p.who !== who);
        const last = (people[who] ??= []).at(-1);
        people[who].push({
          night: last ? last.night + (game.at - last.at > NIGHT) : 0, ...dayOf(game.at), at: game.at, civ, map: game.map, minutes: game.seconds / 60, won: Number(t === game.won),
          size: teams[0].length === teams[1].length && `${team.length}v${team.length}`,
          mateCivs: team.filter(p => p.who !== who && p.civ), foeCivs: [...new Set(teams[1 - t].map(p => p.civ).filter(Boolean))],
          mates: team.filter(p => p.who !== who).map(p => p.who),
          foes: teams[1 - t].map(p => p.who),
          twins: civ ? others.filter(p => p.civ === civ).map(p => p.who) : [],
        });
        if (!civ) continue;
        played[civ] ??= { by: new Set(), first: i >= 20 && who }; // in the first games everyone is the first with everything
        played[civ].by.add(who);
      }
    });
  });
  const recent = Object.values(people).flatMap(rows => rows.slice(-RECENT)).filter(r => r.civ);
  const byHour = games.map(g => ({ at: g.at, ...dayOf(g.at) })).sort((a, b) => a.hour - b.hour);
  return {
    people, played, always: Object.keys(people).filter(p => people[p].length > games.length * 0.75), minutes: games.reduce((sum, g) => sum + g.seconds / 60, 0) / games.length,
    recent: recent.length, recentCivs: Object.fromEntries(tally(recent, r => [r.civ]).map(c => [c.key, c.games])),
    morning: byHour[Math.floor(games.length / 4)], evening: byHour[Math.floor(games.length * 3 / 4)],
  };
}

// Scout doesn't know anyone's time zone, so a day starts in the middle of the 6 hours in which the group plays least.
function clock(history) {
  const starts = Array(24).fill(0);
  for (const g of history) starts[new Date(g.at).getUTCHours()]++;
  const around = h => [-3, -2, -1, 0, 1, 2].reduce((sum, n) => sum + starts[(h + n + 24) % 24], 0);
  const dawn = starts.map((_, h) => h).sort((a, b) => around(a) - around(b))[0] * HOUR;
  return at => ({ day: Math.floor((at - dawn) / (24 * HOUR)), hour: (at - dawn) % (24 * HOUR) });
}

// The civ that says most about someone: a big part of their latest games, and much more than others play it.
function signatureCiv(rows, { recent, recentCivs }) {
  const last = rows.slice(-RECENT).filter(r => r.civ);
  const civs = tally(last, r => [r.civ]).map(({ key, games }) => {
    const share = games / last.length, others = recentCivs[key] - games;
    const usual = (others + 1) / (recent - last.length + 25); // never 0, also when nobody else plays it
    return { key, games, of: last.length, others, times: share / (others / (recent - last.length)), share, says: share * Math.log(share / usual) };
  });
  const own = civs.filter(c => c.games >= 5 && c.share >= 0.2 && c.says > 0).sort((a, b) => b.says - a.says)[0];
  return own ? { ...own, own } : civs[0];
}

// Everything worth telling about one person, the most surprising first. who and civ turn ids into names.
function factsFor(person, rows, group, who, civ) {
  const { played, always, minutes, morning, evening } = group;
  const facts = [];
  const add = (kind, score, label, say, more) => facts.push({ kind, score, label, say, ...more });
  const best = (list, games, rate) => list.filter(t => t.games >= games && t.wins / t.games >= rate).sort((a, b) => luck(b.games, b.wins) - luck(a.games, a.wins))[0];
  const share = (kind, label, some, games, rate, bonus, say) => {
    if (some.length >= games && wins(some) / some.length >= rate) add(kind, luck(some.length, wins(some)) + bonus, label, say(wins(some), some.length));
  };
  const record = (kind, label, found, bonus, name, say) => {
    if (found) add(kind, luck(found.games, found.wins) + bonus, label, say(found), found.wins === found.games && { perfect: { name: name(found.key), games: found.games } });
  };
  const civs = tally(rows, r => (r.civ ? [r.civ] : [])), places = tally(rows, r => [r.map]);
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
  record('secret', 'Secret weapon', best(civs, 3, 1), 0.6, key => `as ${civ(key)}`, t => `${civ(t.key)}: ${perfect(t)}`);
  record('turf', 'Home turf', best(places, 3, 1), 0.5, map => `on ${map}`, t => `Won all ${t.games} games on ${t.key}`);
  const place = key => key.split('\n').map((part, i) => (i ? part : civ(part))).join(' on ');
  record('match', 'Perfect match', best(tally(rows, r => (r.civ ? [`${r.civ}\n${r.map}`] : [])), 3, 1), 0.7, key => `as ${place(key)}`, t => `${place(t.key)}: ${perfect(t)}`);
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

  const top = signatureCiv(rows, group);
  if (top) {
    const some = `${civ(top.key)} in ${top.games} of ${top.of < rows.length ? 'the last ' : ''}${top.of} games`;
    const more = top.others && top.times >= 2 ? `, ${Math.round(top.times)} times the group average` : top.others ? '' : ', and nobody else does lately';
    if (top.own) add('signature', 1 + Math.min(top.says, 2) / 1.5, 'Signature civ', some + more, { civ: top.key });
    else add('favourite', 0.35, 'Favourite civ', some, { civ: top.key });
  }
  const rare = civs.find(t => played[t.key].by.size === 1);
  if (rare) add('only', 1.6, 'One of a kind', `The only one Scout has seen play ${civ(rare.key)}`);
  const firsts = civs.filter(t => played[t.key].first === person).map(t => civ(t.key));
  if (firsts.length) add('pioneer', 0.5 + firsts.length / 5, 'Trendsetter', `The first person Scout saw play ${firsts.length > 2 ? `${firsts.length} civs, such as ${firsts[0]}` : firsts.join(' and ')}`);
  if (civs.length >= 10) add('shape', civs.length / 10 + civs.length / rows.length, 'Shapeshifter', `Played ${civs.length} civs in ${rows.length} games`);

  const average = rows.reduce((sum, r) => sum + r.minutes, 0) / rows.length, off = average - minutes;
  const [mine, theirs] = [average, minutes].map(Math.round);
  if (off >= 3) add('epic', off / 4, 'Epic games only', `Games last ${mine} minutes on average, and the group's last ${theirs}`);
  if (off <= -3) add('sprint', -off / 4, 'In and out', `Games last ${mine} minutes on average, and the group's last ${theirs}`);

  record('hunter', 'Knows their weakness', best(tally(rows, r => r.foeCivs), 6, 0.65), -0.2, key => `against ${civ(key)}`, t => `Won ${t.wins} of ${t.games} games against ${civ(t.key)}`);
  record('charm', 'Lucky charm', best(tally(rows, r => [...new Set(r.mateCivs.map(m => m.civ))]), 6, 0.65), -0.2, key => `with ${civ(key)} on the team`, t => `Won ${t.wins} of ${t.games} games with ${civ(t.key)} on the team`);
  const couple = key => { const [mine, mate, theirs] = key.split('\n'); return `${civ(mine)} next to ${who(mate)}'s ${civ(theirs)}`; };
  record('couple', 'Power couple', best(tally(rows, r => (r.civ ? r.mateCivs.map(m => `${r.civ}\n${m.who}\n${m.civ}`) : [])), 3, 1), 0.5, key => `as ${couple(key)}`, t => `${couple(t.key)}: ${perfect(t)}`);
  share('mirror', 'Mirror match', rows.filter(r => r.foeCivs.includes(r.civ)), 4, 0.6, 0.4, (w, n) => `Won ${w} of ${n} games with the same civ on the other side`);
  record('size', 'Perfect size', best(tally(rows, r => (r.size ? [r.size] : [])), 6, 0.6), 0.1, size => `in ${size}`, t => `Won ${t.wins} of ${t.games} games in ${t.key}`);
  const firstOf = key => rows.filter((r, i) => r[key] && rows.findIndex(o => o[key] === r[key]) === i);
  share('natural', 'Love at first sight', firstOf('map'), 6, 0.6, 0.5, (w, n) => `Won the first game on ${w} of ${n} maps`);
  share('learner', "Beginner's luck", firstOf('civ'), 5, 0.6, 0.5, (w, n) => `Won the first game with ${w} of ${n} civs`);
  const wonWith = civs.filter(t => t.wins).length, wonOn = places.filter(t => t.wins).length;
  if (wonWith >= 5) add('wardrobe', wonWith / 7, 'Wins with anything', `Won with ${wonWith} different civs`);
  if (wonOn >= 8) add('conqueror', wonOn / 16, 'Wins anywhere', `Won on ${wonOn} different maps`);
  const mix = Math.max(...nights.map(n => new Set(rows.filter(r => r.night === Number(n.key) && r.civ).map(r => r.civ)).size));
  if (mix >= 4) add('mix', mix / 4, 'Fresh every game', `Played ${mix} different civs in one night`);
  const fastest = rows.filter(r => r.won).sort((a, b) => a.minutes - b.minutes)[0];
  if (fastest) add('fastest', 9 / fastest.minutes, 'Fastest win', `${Math.floor(fastest.minutes)} minutes on ${fastest.map}${fastest.civ ? ` as ${civ(fastest.civ)}` : ''}`);

  // Discord shows these times in the time zone of whoever reads them.
  const time = game => `<t:${Math.floor(game.at / 1000)}:t>`;
  const lateGames = rows.filter(r => r.hour > evening.hour).length, earlyGames = rows.filter(r => r.hour < morning.hour).length;
  if (lateGames >= 5 && lateGames / rows.length >= 0.35) add('owl', 3 * lateGames / rows.length, 'Night owl', `Started ${lateGames} of ${rows.length} games after ${time(evening)}`);
  if (earlyGames >= 5 && earlyGames / rows.length >= 0.35) add('early', 3 * earlyGames / rows.length, 'Early bird', `Started ${earlyGames} of ${rows.length} games before ${time(morning)}`);
  const days = [...new Set(rows.map(r => r.day))];
  let inRow = 0, daily = 0;
  days.forEach((day, i) => { daily = Math.max(daily, inRow = days[i - 1] === day - 1 ? inRow + 1 : 1); });
  if (daily >= 3) add('daily', daily / 4, 'Never misses a day', `Played ${daily} days in a row`);

  // These need no wins, so nobody runs out of facts.
  const regular = side => most(rows, r => r[side].filter(p => !always.includes(p))) ?? most(rows, r => r[side]); // whoever is in nearly every game is everyone's regular
  const ally = regular('mates'), foe = regular('foes');
  if (ally) add('ally', 0.3, 'Regular teammate', `Most often on a team with ${who(ally.key)}`);
  const longest = rows.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  add('longest', longest.minutes >= 60 ? 0.5 : 0.2, 'Longest game', `${Math.floor(longest.minutes)} minutes on ${longest.map}`);
  add('local', 0.1, 'Favourite map', `Plays most on ${places[0].key}`);
  const mates = new Set(rows.flatMap(r => r.mates)).size;
  if (foe) add('foe', 0.25, 'Familiar foe', `Up against ${who(foe.key)} in ${foe.games} ${foe.games === 1 ? 'game' : 'games'}`);
  if (mates) add('crew', 0.15 + mates / 40, 'Knows everyone', `Teamed up with ${mates} different ${mates === 1 ? 'player' : 'players'}`);
  add('since', 0.2, 'Old friend', `First game on <t:${Math.floor(rows[0].at / 1000)}:D>`);
  add('nights', 0.12, 'Game nights', `Showed up on ${nights.length} ${nights.length === 1 ? 'night' : 'different nights'}`);

  return {
    facts: facts.sort(byScore), civ: top?.key, run,
    numbers: { games: rows.length, hours: Math.round(rows.reduce((sum, r) => sum + r.minutes, 0) / 60), civs: civs.length, maps: places.length },
  };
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
  for (const p of people) p.shown = p.facts.filter(f => aboutCiv(f) && f !== p.reason); // it explains the banner
  const all = people.flatMap(p => p.facts.map(fact => ({ p, fact }))).sort((a, b) => byScore(a.fact, b.fact));
  for (const strict of [true, false]) {
    for (const { p, fact } of all) {
      if (p.shown.length === FACTS || [p.reason, ...p.shown].some(f => alike(f, fact))) continue;
      if (strict && given[fact.kind] >= limit) continue;
      p.shown.push(fact);
      given[fact.kind] = (given[fact.kind] ?? 0) + 1;
    }
  }
}

function nextUp({ shown, run, numbers: { games } }) {
  const rival = shown.find(f => f.next), perfect = shown.find(f => f.perfect)?.perfect;
  if (rival) return rival.next;
  if (run >= 2) return `win the next one and that's ${run + 1} in a row`;
  if (perfect) return `one more win ${perfect.name} makes it ${perfect.games + 1} of ${perfect.games + 1}`;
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
    .map(([person, rows]) => ({ person, ...factsFor(person, rows, group, who, civ) }));
  handOutTitles(people, civTitle);
  handOutFacts(people);
  return Object.fromEntries(people.map(p => [p.person, {
    title: p.title, reason: p.reason.say, civ: p.civ, numbers: p.numbers, next: nextUp(p),
    facts: p.shown.sort((a, b) => aboutCiv(b) - aboutCiv(a) || byScore(a, b)).map(({ kind, label, say }) => ({ kind, label, say })),
  }]));
}
