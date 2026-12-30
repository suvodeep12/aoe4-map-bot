// Turns the group's past games into a title, eight facts and a "Next up" line per person. Nothing here is saved.
// It never tells a losing record, except against a rival who is one game ahead. The private bad stat is in confessions.js.
import { battleFacts, groupBattles } from './battles.js';
import { readGames, whoPlayed } from './ratings.js';

export const PROFILE_GAMES = 10;
const HOUR = 3_600_000;
export const NIGHT = 4 * HOUR; // a longer break than this ends the night
const FACTS = 8;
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

// How unlikely it is to win this often by chance: 1 is 1 in 10, 2 is 1 in 100. Without a chance it's a coin flip.
export function luck(games, wins, chance = 0.5) {
  const p = Math.min(Math.max(chance, 0.01), 0.99);
  let first = wins * Math.log(p) + (games - wins) * Math.log(1 - p); // in logarithms, because the numbers get too big after 170 games
  for (let i = 1; i <= wins; i++) first += Math.log((games - wins + i) / i);
  let sum = 1;
  for (let k = wins + 1, term = 1; k <= games; k++) sum += term *= (games - k + 1) / k * p / (1 - p);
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
  only: 'The Endangered Species', shape: 'The Shapeshifter', marathon: 'The Night Shift', epic: 'The Epic', sprint: 'The Sprinter', ally: 'The Team Player',
  longest: 'The Marathoner', local: 'The Local', hunter: 'The Hunter', charm: 'The Strategist', couple: 'The Better Half', mirror: 'The Original',
  size: 'The Squad Leader', natural: 'The Natural', learner: 'The Quick Learner', wardrobe: 'The Polymath', conqueror: 'The Conqueror', mix: 'The Chameleon',
  fastest: 'The Rusher', owl: 'The Night Owl', early: 'The Early Bird', daily: 'The Regular', pioneer: 'The Pioneer', crew: 'The Diplomat',
  since: 'The Founder', nights: 'The Pillar', foe: 'The Challenger', strangers: 'The Nemesis', glued: 'The Shadow', back: 'The Returning King',
  breaker: 'The Party Pooper', never: 'The Abstainer', locked: 'The Faithful', once: 'The Heartbreaker', touch: 'The One Who Stayed', unmet: 'The Mysterious Stranger', follows: 'The Hunted',
  alone: 'The Raid Boss', pyrrhic: 'The New Pyrrhus', thrift: 'The Surgeon', sync: 'The Echo', equal: 'The Equaliser',
  hero: 'The One-Person Army', star: 'The Main Character', slaughter: 'The Warlord', carnage: 'The Berserker', clean: 'The Untouchable', hands: 'The Hurricane',
  calm: 'The Zen Master', words: 'The Novelist', city: 'The City Planner', factory: 'The War Machine', scholar: 'The Scholar', sites: 'The Pilgrim', upset: 'The Mastermind',
  veteran: 'The Veteran', buddy: 'The Brother in Arms', reaper: 'The Reaper', double: 'The Doppelganger', style: 'The Overachiever', soldier: 'The Drill Sergeant',
  cavalry: 'The Horse Lord', archers: 'The Sharpshooter', infantry: 'The Foot Soldier', siege: 'The Demolition Expert', age: 'The Time Traveller',
  rich: 'The Treasurer', village: 'The Mayor', relics: 'The Relic Hunter', walls: 'The Wall',
};
// How much each kind of fact makes someone say "I never knew that". The kinds that aren't here are in between.
const SURPRISING = ['calm', 'upset', 'clean', 'hero', 'buddy', 'reaper', 'double', 'strangers', 'glued', 'carnage', 'only', 'rival',
  'breaker', 'never', 'once', 'touch', 'twin', 'alone', 'pyrrhic', 'thrift', 'sync', 'equal'];
const EXPECTED = ['since', 'unmet', 'streak', 'daily', 'longest', 'epic', 'sprint', 'conqueror', 'wardrobe', 'size', 'turf', 'pioneer', 'mix', 'sweep', 'owl', 'early',
  'duo', 'trio', 'charm', 'hunter', 'opener', 'closer', 'late', 'blitz', 'scholar', 'village', 'age'];
// Being far ahead in these isn't special. Most only grow with every game someone plays, and the clock depends on where someone lives.
const NEVER_AHEAD = ['slaughter', 'words', 'crew', 'pioneer', 'conqueror', 'wardrobe', 'owl', 'early', 'once', 'touch', 'since', 'unmet'];
// True for everybody, so these only fill up a profile that would be too short, just like dull numbers and records that are probably luck.
// With coin flips for winners, everyone still has a dozen win records to pick from, so 1 in 10 is nothing special.
const PLAIN = ['local', 'nights', 'busiest', 'ally', 'foe', 'favourite'];
const LUCKY = 1.5, AMAZING = 3; // 1 in 30 and 1 in 1,000
const plain = fact => fact.dull || fact.odds < LUCKY || PLAIN.includes(fact.kind);
// Facts that say nearly the same, so a profile shows only one of them.
const ALIKE = {
  duo: 'mate', trio: 'mate', ally: 'mate', couple: 'mate', signature: 'civ', favourite: 'civ', locked: 'civ', turf: 'map', match: 'map', rival: 'foe',
  shape: 'variety', wardrobe: 'variety', mix: 'variety', blitz: 'quick', fastest: 'quick', sprint: 'quick', owl: 'clock', early: 'clock', marathon: 'night', sweep: 'night', busiest: 'night',
  natural: 'first', learner: 'first', charm: 'civs', hunter: 'civs',
  glued: 'mate', slaughter: 'kills', carnage: 'kills', hero: 'kills', alone: 'kills', hands: 'mouse', words: 'mouse', thrift: 'mouse', sync: 'exact', equal: 'exact', strangers: 'apart', unmet: 'apart', only: 'rare', pioneer: 'rare', city: 'made', factory: 'made',
  soldier: 'army', cavalry: 'army', archers: 'army', infantry: 'army', siege: 'army', rich: 'economy', village: 'economy', double: 'style',
};
const alike = (a, b) => (ALIKE[a.kind] ?? a.kind) === (ALIKE[b.kind] ?? b.kind);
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
export const usually = (rows, times) => (times + 5) / (rows.length + 10); // how often something happens to someone. 10 made-up games keep a short history from saying too much
const most = (rows, keysOf) => tally(rows, keysOf)[0];

// Every team game, once per person who played it, oldest first. inside has what Scout knows from match summaries, by game and account.
export function rowsPerPerson(history, accounts, inside = {}) {
  const people = {}, played = {}, runs = {}, facing = {}, dayOf = clock(history);
  const games = history.filter(g => g.teams.flat().length > 2).sort((a, b) => a.at - b.at);
  let picks = 0;
  games.forEach((game, i) => {
    const person = whoPlayed(game.teams.flat(), accounts);
    const teams = game.teams.map((team, t) => team.map((a, n) => ({ who: person(a), civ: game.civs[t][n], did: game.counts?.[a] })));
    const all = teams.flat();
    const counted = game.map && all.every(p => p.did); // a game without a map name is a mod, where thousands of kills are normal
    const fallen = counted && all.reduce((sum, p) => sum + p.did.lost, 0);
    teams.forEach((team, t) => {
      const foeCivs = [...new Set(teams[1 - t].map(p => p.civ).filter(Boolean))];
      const hot = teams[1 - t].map(p => ({ who: p.who, run: runs[p.who] ?? 0 })).sort((a, b) => b.run - a.run)[0];
      for (const { who, civ, did } of team) {
        const others = all.filter(p => p.who !== who);
        const last = (people[who] ??= []).at(-1);
        people[who].push({
          missed: last ? i - last.nr - 1 : 0, nr: i,
          night: last ? last.night + (game.at - last.at > NIGHT) : 0, ...dayOf(game.at), at: game.at, civ, map: game.map || 'a modded map', minutes: game.seconds / 60, won: Number(t === game.won),
          size: teams[0].length === teams[1].length && `${team.length}v${team.length}`,
          mateCivs: team.filter(p => p.who !== who && p.civ), foeCivs, ended: t === game.won ? hot : undefined,
          mates: team.filter(p => p.who !== who).map(p => p.who),
          foes: teams[1 - t].map(p => p.who),
          fight: counted && { ...did, fallen, mates: team.filter(p => p.who !== who).map(p => p.did), foes: teams[1 - t].map(p => p.did) },
          twins: civ ? others.filter(p => p.civ === civ).map(p => p.who) : [],
        });
        for (const c of foeCivs) facing[c] = (facing[c] ?? 0) + 1;
        if (!civ) continue;
        played[civ] ??= { by: new Set(), first: i >= 20 && who, since: game.at, before: picks, picks: 0 }; // in the first games everyone is the first with everything
        played[civ].by.add(who);
        played[civ].picks++;
        picks++;
      }
    });
    teams.forEach((team, t) => team.forEach(p => { runs[p.who] = t === game.won ? (runs[p.who] ?? 0) + 1 : 0; }));
  });
  const every = Object.values(people).flat(), lengths = every.map(r => r.minutes);
  const known = Object.keys(people).filter(p => !accounts[p.replace('account ', '')]); // an account of someone Scout knows isn't one more person
  const recent = Object.values(people).flatMap(rows => rows.slice(-RECENT)).filter(r => r.civ);
  const looked = {};
  for (const game of Object.values(inside)) {
    const person = whoPlayed(Object.keys(game), accounts);
    for (const [a, seen] of Object.entries(game)) (looked[person(a)] ??= []).push(seen);
  }
  const byHour = games.map(g => ({ at: g.at, ...dayOf(g.at) })).sort((a, b) => a.hour - b.hour);
  return {
    people, played, picks, facing, rows: every.length, known: known.length, regulars: known.filter(p => people[p].length >= PROFILE_GAMES),
    shortest: lengths.reduce((a, b) => Math.min(a, b), Infinity), longest: lengths.reduce((a, b) => Math.max(a, b), 0), inside: looked, battles: groupBattles(people), always: Object.keys(people).filter(p => people[p].length > games.length * 0.75), minutes: games.reduce((sum, g) => sum + g.seconds / 60, 0) / games.length,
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

// Everything worth telling about one person. A score only says how strong a fact is next to others of its kind. who and civ turn ids into names.
function factsFor(person, rows, group, who, civ) {
  const { played, always, minutes, morning, evening, battles, regulars } = group;
  const facts = [];
  const add = (kind, score, label, say, more) => facts.push({ kind, score, label, say, ...more });
  // Whether a record means something. Someone who wins a lot also wins a lot on Lipany, and with 20 maps to pick from, one always looks special.
  const form = Math.max(0.5, usually(rows, wins(rows)));
  const best = (list, games, rate) => {
    const enough = list.filter(t => t.games >= games).map(t => ({ ...t, odds: luck(t.games, t.wins, form) }));
    const found = enough.filter(t => t.wins / t.games >= rate).sort((a, b) => b.odds - a.odds)[0];
    return found && { ...found, odds: found.odds - Math.log10(enough.length) };
  };
  const chance = (kind, odds, label, say, more) => add(kind, odds, label, say, { odds, ...more });
  const share = (kind, label, some, games, rate, say) => {
    if (some.length >= games && wins(some) / some.length >= rate) chance(kind, luck(some.length, wins(some), form), label, say(wins(some), some.length));
  };
  const record = (kind, label, found, name, say) => {
    if (found) chance(kind, found.odds, label, say(found), found.wins === found.games && { perfect: { name: name(found.key), games: found.games } });
  };
  const civs = tally(rows, r => (r.civ ? [r.civ] : [])), places = tally(rows, r => [r.map]);
  const sameNight = i => rows[i]?.night;

  share('bounce', 'Bounces back', rows.filter((r, i) => i && !rows[i - 1].won && sameNight(i - 1) === r.night), 5, 0.6, (w, n) => `Won ${w} of ${n} games right after a loss`);
  share('closer', 'Last laugh', rows.filter((r, i) => sameNight(i + 1) !== r.night && sameNight(i - 1) === r.night), 4, 0.6, (w, n) => `Ended ${w} of ${n} nights on a win`);
  share('opener', 'Fast start', rows.filter((r, i) => sameNight(i - 1) !== r.night), 5, 0.65, (w, n) => `Won the first game of the night ${w} of ${n} times`);
  share('blitz', 'Quick work', rows.filter(r => r.minutes < 20), 4, 0.65, (w, n) => `Won ${w} of ${n} games under 20 minutes`);
  share('late', 'Long haul', rows.filter(r => r.minutes >= 40), 5, 0.6, (w, n) => `Won ${w} of ${n} games over 40 minutes`);

  let run = 0, streak = 0;
  for (const r of rows) streak = Math.max(streak, run = r.won ? run + 1 : 0);
  if (streak >= 4) chance('streak', -Math.log10(rows.length * (1 - form) * form ** streak), 'On a roll', `Won ${streak} games in a row`);
  const nights = tally(rows, r => [r.night]);
  const sweep = nights.find(n => n.games >= 3 && n.wins === n.games);
  if (sweep) chance('sweep', -Math.log10(nights.filter(n => n.games >= sweep.games).length * form ** sweep.games), 'Perfect night', `Won all ${sweep.games} games in one night`);
  const sittings = Object.values(Object.groupBy(rows, r => r.night)).filter(some => some.length >= 6).map(some => ({ games: some.length, from: some[0].at, hours: (some.at(-1).at - some[0].at) / HOUR + some.at(-1).minutes / 60 }));
  const sitting = sittings.sort((a, b) => b.hours - a.hours)[0];
  if (sitting?.hours >= 7) add('marathon', sitting.hours, 'Lost track of time', `Started at <t:${Math.floor(sitting.from / 1000)}:t> and stopped ${Math.round(sitting.hours)} hours later, ${sitting.games} games deep`);

  const perfect = t => `${t.wins} wins in ${t.games} games`;
  record('secret', 'Secret weapon', best(civs, 3, 1), key => `as ${civ(key)}`, t => `${civ(t.key)}: ${perfect(t)}`);
  record('turf', 'Home turf', best(places, 3, 1), map => `on ${map}`, t => `Won all ${t.games} games on ${t.key}`);
  const place = key => key.split('\n').map((part, i) => (i ? part : civ(part))).join(' on ');
  record('match', 'Perfect match', best(tally(rows, r => (r.civ ? [`${r.civ}\n${r.map}`] : [])), 3, 1), key => `as ${place(key)}`, t => `${place(t.key)}: ${perfect(t)}`);
  const team = key => `with ${key.split('\n').map(who).join(' and ')}`;
  record('duo', 'Best duo', best(tally(rows, r => r.mates), 5, 0.6), team, t => `Won ${t.wins} of ${t.games} games ${team(t.key)}`);
  const pairs = r => r.mates.flatMap((a, i) => r.mates.slice(i + 1).map(b => [a, b].sort().join('\n')));
  record('trio', 'Dream team', best(tally(rows, pairs), 4, 0.75), team, t => `Won ${t.wins} of ${t.games} games ${team(t.key)}`);

  const rival = tally(rows, r => r.foes).find(t => t.games >= 8 && Math.abs(2 * t.wins - t.games) <= 1);
  if (rival) {
    const lead = 2 * rival.wins - rival.games;
    add('rival', rival.games, 'Neck and neck', `${rival.games} games against ${who(rival.key)}, and it's ${rival.wins}-${rival.games - rival.wins}`, {
      next: `the next game against ${who(rival.key)} ${lead ? (lead < 0 ? 'can level the score' : 'could make it two ahead') : 'breaks the tie'}`,
    });
  }
  // Two people who both love the English pick the same civ all the time, so this is about picking it more often than their taste explains.
  const taste = who => { const known = group.people[who].filter(r => r.civ); return Object.fromEntries(tally(known, r => [r.civ]).map(c => [c.key, c.games / known.length])); };
  const mine = taste(person), met = tally(rows.filter(r => r.civ), r => [...r.mates, ...r.foes]).filter(t => t.games >= 5);
  const twins = Object.fromEntries(tally(rows, r => r.twins).map(t => [t.key, t.games]));
  const [twin] = met.filter(t => twins[t.key] >= 5).map(t => {
    const theirs = taste(t.key), same = Object.keys(mine).reduce((sum, c) => sum + mine[c] * (theirs[c] ?? 0), 0);
    return { key: t.key, games: twins[t.key], of: t.games, usual: Math.round(same * t.games), odds: luck(t.games, twins[t.key], same) - Math.log10(met.length) };
  }).sort((a, b) => b.odds - a.odds);
  if (twin?.odds >= LUCKY) chance('twin', twin.odds, 'Great minds', `Same civ as ${who(twin.key)} in ${twin.games} of the ${twin.of} games they shared. Going by taste, Scout expected ${twin.usual}`);

  const top = signatureCiv(rows, group);
  if (top) {
    const some = `${civ(top.key)} in ${top.games} of ${top.of < rows.length ? 'the last ' : ''}${top.of} games`;
    const more = top.others && top.times >= 2 ? `, ${Math.round(top.times)} times the group average` : top.others ? '' : ', and nobody else does lately';
    if (top.own) add('signature', top.says, 'Signature civ', some + more, { civ: top.key });
    else add('favourite', 0.35, 'Favourite civ', some, { civ: top.key });
  }
  const rare = civs.filter(t => played[t.key].by.size === 1).map(t => civ(t.key));
  if (rare.length) {
    const some = rare.length > 2 ? `${rare.length} civs, such as ${rare[0]},` : rare.join(' and ');
    add('only', rare.length, 'Endangered species', `Keeps ${some} from going extinct here. None of the other ${group.known - 1} players ever picked ${rare.length > 1 ? 'them' : 'it'}`);
  }
  const firsts = civs.filter(t => played[t.key].first === person).map(t => civ(t.key));
  if (firsts.length) add('pioneer', firsts.length, 'Trendsetter', `The first person Scout saw play ${firsts.length > 2 ? `${firsts.length} civs, such as ${firsts[0]}` : firsts.join(' and ')}`);
  if (civs.length >= 10) add('shape', civs.length / 10 + civs.length / rows.length, 'Shapeshifter', `Played ${civs.length} civs in ${rows.length} games`, { dull: civs.length < 0.3 * rows.length });

  // A civ the others love and this person never touches. Only counts from its first game, because new civs come out all the time.
  const [avoided] = Object.keys(played).filter(c => !mine[c]).map(c => {
    const n = rows.filter(r => r.civ && r.at >= played[c].since).length, share = played[c].picks / (group.picks - played[c].before - n);
    return { c, n, share, expected: n * share };
  }).filter(a => a.n >= 20).sort((a, b) => b.expected - a.expected);
  if (avoided?.expected >= 3) add('never', avoided.expected, 'Not even once', `${avoided.n} games and never once ${civ(avoided.c)}. The rest of the group plays it 1 game in ${Math.max(2, Math.round(1 / avoided.share))}`);
  const picked = rows.filter(r => r.civ), love = [];
  picked.forEach((r, i) => love.push(r.civ === picked[i - 1]?.civ ? love[i - 1] + 1 : 1)); // how many games in a row with that civ so far
  const loyal = Math.max(0, ...love), until = love.lastIndexOf(loyal);
  if (loyal >= 7) {
    const together = `${loyal} games in a row as ${civ(picked[until].civ)}`;
    if (picked[until + 1]) add('locked', loyal, "It's not you, it's me", `${together}, then left them for ${civ(picked[until + 1].civ)}`);
    else add('locked', loyal, 'Happily married', `${together}, and still together`);
  }
  const [date] = civs.filter(t => t.games === 1).map(t => { const i = picked.findIndex(r => r.civ === t.key); return { ...picked[i], ago: picked.length - 1 - i }; }).sort((a, b) => b.ago - a.ago);
  if (date?.ago >= 10) {
    if (date.won) add('once', date.ago, 'Quit while ahead', `Played ${civ(date.civ)} once, won, and never touched it again. That was ${date.ago} games ago`);
    else add('once', date.ago, 'One date was enough', `Tried ${civ(date.civ)} once, on ${date.map}. ${date.ago} games later, still no second date`);
  }
  const [hunter] = Object.keys(group.facing).map(c => {
    const games = rows.filter(r => r.foeCivs.includes(c)).length, usual = (group.facing[c] - games) / Math.max(group.rows - rows.length, 1);
    return { c, games, times: games / rows.length / usual, odds: luck(rows.length, games, usual) - Math.log10(Object.keys(group.facing).length) };
  }).filter(h => h.games >= rows.length / 4 && h.times >= 2 && Number.isFinite(h.times)).sort((a, b) => b.odds - a.odds);
  if (hunter?.odds >= LUCKY) chance('follows', hunter.odds, 'Being followed', `${civ(hunter.c)} on the other side in ${hunter.games} of ${rows.length} games, ${Math.round(hunter.times)} times as often as usual`);

  const average = rows.reduce((sum, r) => sum + r.minutes, 0) / rows.length, off = average - minutes;
  const lasts = `Games last ${Math.round(average)} minutes on average, and the group's last ${Math.round(minutes)}`;
  const steady = Math.abs(off) >= 5 && Math.abs(off) >= 2 * Math.sqrt(rows.reduce((sum, r) => sum + (r.minutes - average) ** 2, 0) / rows.length / rows.length); // more than one odd game
  if (steady) add(off > 0 ? 'epic' : 'sprint', Math.abs(off), off > 0 ? 'Epic games only' : 'In and out', lasts);

  record('hunter', 'Knows their weakness', best(tally(rows, r => r.foeCivs), 6, 0.65), key => `against ${civ(key)}`, t => `Won ${t.wins} of ${t.games} games against ${civ(t.key)}`);
  record('charm', 'Lucky charm', best(tally(rows, r => [...new Set(r.mateCivs.map(m => m.civ))]), 6, 0.65), key => `with ${civ(key)} on the team`, t => `Won ${t.wins} of ${t.games} games with ${civ(t.key)} on the team`);
  const couple = key => { const [mine, mate, theirs] = key.split('\n'); return `${civ(mine)} next to ${who(mate)}'s ${civ(theirs)}`; };
  record('couple', 'Power couple', best(tally(rows, r => (r.civ ? r.mateCivs.map(m => `${r.civ}\n${m.who}\n${m.civ}`) : [])), 3, 1), key => `as ${couple(key)}`, t => `${couple(t.key)}: ${perfect(t)}`);
  share('mirror', 'Mirror match', rows.filter(r => r.foeCivs.includes(r.civ)), 4, 0.6, (w, n) => `Won ${w} of ${n} games with the same civ on the other side`);
  record('size', 'Perfect size', best(tally(rows, r => (r.size ? [r.size] : [])), 6, 0.6), size => `in ${size}`, t => `Won ${t.wins} of ${t.games} games in ${t.key}`);
  const firstOf = key => rows.filter((r, i) => r[key] && rows.findIndex(o => o[key] === r[key]) === i);
  share('natural', 'Love at first sight', firstOf('map'), 6, 0.6, (w, n) => `Won the first game on ${w} of ${n} maps`);
  share('learner', "Beginner's luck", firstOf('civ'), 5, 0.6, (w, n) => `Won the first game with ${w} of ${n} civs`);
  const wonWith = civs.filter(t => t.wins).length, wonOn = places.filter(t => t.wins).length;
  if (wonWith >= 5) add('wardrobe', wonWith / 7, 'Wins with anything', `Won with ${wonWith} different civs`);
  if (wonOn >= 8) add('conqueror', wonOn / 16, 'Wins anywhere', `Won on ${wonOn} different maps`);
  const mix = Math.max(...nights.map(n => new Set(rows.filter(r => r.night === Number(n.key) && r.civ).map(r => r.civ)).size));
  if (mix >= 4) add('mix', mix / 4, 'Fresh every game', `Played ${mix} different civs in one night`);
  const fastest = rows.filter(r => r.won).sort((a, b) => a.minutes - b.minutes)[0];
  if (fastest?.minutes < 15) {
    const quickest = fastest.minutes === group.shortest, how = `${Math.floor(fastest.minutes)} minutes on ${fastest.map}${fastest.civ ? ` as ${civ(fastest.civ)}` : ''}`;
    add('fastest', 9 / fastest.minutes, 'Fastest win', `${how}. ${quickest ? 'Nobody here has ever won faster' : `A normal game here takes ${Math.round(minutes)}`}`, { dull: !quickest, best: quickest });
  }

  // Discord shows these times in the time zone of whoever reads them.
  const time = game => `<t:${Math.floor(game.at / 1000)}:t>`;
  const lateGames = rows.filter(r => r.hour > evening.hour).length, earlyGames = rows.filter(r => r.hour < morning.hour).length;
  if (lateGames >= 5 && lateGames / rows.length >= 0.35) chance('owl', luck(rows.length, lateGames, 0.25), 'Night owl', `Started ${lateGames} of ${rows.length} games after ${time(evening)}. Only a quarter of the group's games start that late`);
  if (earlyGames >= 5 && earlyGames / rows.length >= 0.35) chance('early', luck(rows.length, earlyGames, 0.25), 'Early bird', `Started ${earlyGames} of ${rows.length} games before ${time(morning)}. Only a quarter of the group's games start that early`);
  const days = [...new Set(rows.map(r => r.day))];
  let inRow = 0, daily = 0;
  days.forEach((day, i) => { daily = Math.max(daily, inRow = days[i - 1] === day - 1 ? inRow + 1 : 1); });
  if (daily >= 3) add('daily', daily, 'Never misses a day', `Played ${daily} days in a row`, { dull: daily < 5 });

  // People who keep ending up on the same side, or never do.
  const sided = Object.fromEntries(tally(rows, r => r.mates).map(t => [t.key, t.games])), faced = Object.fromEntries(tally(rows, r => r.foes).map(t => [t.key, t.games]));
  const only = (some, others) => Object.keys(some).filter(p => some[p] >= 6 && !others[p]).sort((a, b) => some[b] - some[a])[0];
  const stranger = only(faced, sided), shadow = only(sided, faced);
  if (stranger && stranger !== rival?.key) add('strangers', faced[stranger] / 6, 'Written in the stars', `Faced ${who(stranger)} in ${faced[stranger]} games, and never once shared a team`);
  if (shadow) add('glued', sided[shadow] / 6, 'Joined at the hip', `Shared a team with ${who(shadow)} in ${sided[shadow]} games, and never once faced them`);
  const party = rows.reduce((a, b) => ((b.ended?.run ?? 0) >= (a.ended?.run ?? 0) ? b : a));
  if (party.ended?.run >= 5) add('breaker', party.ended.run, 'Party pooper', `Stopped ${who(party.ended.who)} after ${party.ended.run} wins in a row, on ${party.map}`);
  const knows = tally(rows, r => [...r.mates, ...r.foes]), wasIn = (r, { key }) => r.mates.includes(key) || r.foes.includes(key);
  const [gone] = knows.filter(t => t.games >= 10).map(t => {
    const last = rows.findLastIndex(r => wasIn(r, t));
    return { ...t, at: rows[last].at, ago: rows.length - 1 - last };
  }).filter(t => t.ago >= 20 && rows.at(-1).at - t.at >= 30 * 24 * HOUR).sort((a, b) => b.ago - a.ago);
  if (gone) add('touch', gone.ago, 'Long lost friend', `${gone.games} games with ${who(gone.key)}, and then never again. The last one was <t:${Math.floor(gone.at / 1000)}:R>`);
  const back = rows.reduce((a, b) => (b.missed > a.missed ? b : a));
  if (back.missed >= 25) add('back', back.missed * (back.won ? 1.5 : 1), 'The big return', `Sat out ${back.missed} of the group's games in a row, then came back${back.won ? ' and won the first one' : ''}`);
  battleFacts({ person, rows, inside: group.inside[person], battles, always, add, chance, form, who, civ });

  // These need no wins, so nobody runs out of facts.
  const hours = rows.reduce((sum, r) => sum + r.minutes, 0) / 60;
  const regular = side => most(rows, r => r[side].filter(p => !always.includes(p))) ?? most(rows, r => r[side]); // whoever is in nearly every game is everyone's regular
  const ally = regular('mates'), foe = regular('foes');
  if (ally) add('ally', 0.3, 'Regular teammate', `Most often on a team with ${who(ally.key)}`);
  const epic = rows.reduce((a, b) => (b.minutes > a.minutes ? b : a)), endless = epic.minutes === group.longest && epic.minutes >= 60, times = (epic.minutes / minutes).toFixed(1);
  add('longest', epic.minutes, 'Longest game', `${Math.floor(epic.minutes)} minutes on ${epic.map}${endless ? '. Scout has never seen a longer one' : times >= 1.5 ? `, as long as ${times} normal games` : ''}`, { dull: !endless, best: endless });
  add('local', 0.1, 'Favourite map', `Plays most on ${places[0].key}`);
  const mates = new Set(rows.flatMap(r => r.mates)), others = regulars.filter(p => p !== person), missing = others.filter(p => !mates.has(p));
  if (foe) add('foe', 0.25, 'Familiar foe', `Up against ${who(foe.key)} in ${foe.games} ${foe.games === 1 ? 'game' : 'games'}`);
  if (others.length >= 8 && !missing.length) add('crew', others.length, 'The full set', `Has been on a team with every other regular here, all ${others.length} of them`);
  else if (others.length >= 8 && missing.length <= 3) {
    add('crew', others.length - missing.length, 'Nearly the full set', `Has been on a team with every other regular here except ${missing.map(who).join(missing.length > 2 ? ', ' : ' and ')}`, missing.length === 1 ? { next: `one game on a team with ${who(missing[0])} completes the set` } : {});
  } else if (others.length >= 8) {
    const stranger = missing.reduce((a, b) => (group.people[b].length > group.people[a].length ? b : a));
    add('unmet', group.people[stranger].length, 'Unfinished business', `${rows.length} games in, and still never on a team with ${who(stranger)}`, { next: `a first game on a team with ${who(stranger)}` });
  } else if (mates.size) add('crew', others.length - missing.length, 'Knows everyone', `Teamed up with ${mates.size} different ${mates.size === 1 ? 'player' : 'players'}`, { dull: true });
  const first = knows.filter(t => wasIn(rows[0], t)), old = first.find(t => !always.includes(t.key)) ?? first[0];
  add('since', old.games, 'Where it all began', `Met ${who(old.key)} in their very first game here, on ${rows[0].map}.${old.games > 1 ? ` They have shared ${old.games - 1} more since` : ''}`);
  add('busiest', 0.11, 'Busiest night', `${nights[0].games} ${nights[0].games === 1 ? 'game' : 'games'} on <t:${Math.floor(rows.find(r => r.night === Number(nights[0].key)).at / 1000)}:D>`);
  add('nights', 0.12, 'Game nights', `Showed up on ${nights.length} ${nights.length === 1 ? 'night' : 'different nights'}`);

  const fought = rows.filter(r => r.fight), all = what => fought.reduce((sum, r) => sum + r.fight[what], 0);
  return {
    facts, deep: Boolean(group.inside[person]?.length), civ: top?.key, run, numbers: { games: rows.length, hours: Math.round(hours), civs: civs.length, maps: places.length },
    battles: fought.length ? { games: fought.length, units: all('made'), buildings: all('built'), orders: all('orders') } : undefined,
  };
}

// Turns the scores into how surprising a fact is: what kind it is, plus how few people here can match it.
function rankFacts(people) {
  const all = people.flatMap(p => p.facts), scores = Object.groupBy(all, f => f.kind);
  for (const kind of Object.keys(scores)) scores[kind] = scores[kind].map(f => f.score);
  const deep = people.filter(p => p.deep).length;
  for (const f of all) {
    const matched = scores[f.kind].filter(s => s >= f.score).length, next = Math.max(0, ...scores[f.kind].filter(s => s < f.score));
    const kind = plain(f) ? -1 : SURPRISING.includes(f.kind) ? 1 : EXPECTED.includes(f.kind) ? 0.2 : 0.6;
    const far = f.odds === undefined ? matched <= 2 && next > 0 && f.score >= 1.5 * next : f.odds >= AMAZING;
    const ahead = far && !NEVER_AHEAD.includes(f.kind) ? 0.8 : f.best ? 0.4 : 0; // far ahead of everyone else makes any kind a surprise. 2, because a rival is on two profiles
    // Rare is what few others can match. For records it's the odds. Few people have summaries, and that alone doesn't make a fact rare.
    const rare = f.odds === undefined ? 1 - matched / (f.deep ? deep : people.length) : Math.min(Math.max(f.odds, 0) / AMAZING, 1);
    f.score = kind + ahead + rare;
  }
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

// One kind of fact goes to a fifth of the people at most, so profiles don't all say the same and only the best examples are told.
function handOutFacts(people) {
  const limit = Math.ceil(people.length / 5), given = {};
  for (const p of people) p.shown = [];
  const all = people.flatMap(p => p.facts.map(fact => ({ p, fact }))).sort((a, b) => byScore(a.fact, b.fact));
  const under = most => f => !(given[f.kind] >= most), special = f => !plain(f) && !(given[f.say] >= 2); // two people at most get the very same sentence
  const allowed = [...[limit, 2 * limit].map(most => f => special(f) && under(most)(f)), under(people.length / 2), () => true];
  for (const fits of allowed) {
    for (const { p, fact } of all) {
      if (p.shown.length === FACTS || [p.reason, ...p.shown].some(f => alike(f, fact))) continue;
      if (!fits(fact)) continue;
      p.shown.push(fact);
      for (const key of [fact.kind, fact.say]) given[key] = (given[key] ?? 0) + 1;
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
// who and civ turn ids into names, civTitle gives a civ's title. A game can have counts, and inside has what Scout knows from match summaries.
export function makeProfiles(history, accounts, { who, civ, civTitle }, inside) {
  const group = rowsPerPerson(history, accounts, inside);
  const people = group.regulars.map(person => ({ person, ...factsFor(person, group.people[person], group, who, civ) }));
  rankFacts(people);
  handOutTitles(people, civTitle);
  handOutFacts(people);
  return Object.fromEntries(people.map(p => [p.person, {
    title: p.title, reason: p.reason.say, civ: p.civ, battles: p.battles, next: nextUp(p),
    numbers: { ...p.numbers, often: p.civ && ![p.reason, ...p.shown].some(f => f.civ) ? civ(p.civ) : undefined }, // so nobody wonders where the banner comes from
    facts: p.shown.sort(byScore).map(({ kind, label, say }) => ({ kind, label, say })),
  }]));
}
