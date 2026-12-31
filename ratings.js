// Everything Scout learns from past custom games. Players are Discord ids, accounts are AoE4 World player numbers.
const HOUR = 3_600_000;
const SHORTEST_GAME = 5 * 60; // seconds, anything shorter was a restart
const AVERAGE = 5;
const REGULAR_GAMES = 3; // from here on kills say more than a level
const REGULAR_DAYS = 90;
// Tested on 155 real games, see docs/kills-in-ratings-design.md. Values near these do equally well.
const KILLS = 4; // points for making 2.7 times as many kills as an average player would
const LEVEL_GAMES = 3; // a level from /skill counts as much as the kills in this many games
const LEVEL_KILLS = 0.6; // how much of what a level promises shows up in kills
const SPREAD = 1.2; // how many points wins and losses usually move someone away from what their kills say

// A missing rating is a player nobody rated, null is one set to "Don't rate". Both play as average.
export const strength = (player, ratings) => ratings[player] ?? AVERAGE;
export const total = (team, ratings) => team.reduce((sum, p) => sum + strength(p, ratings), 0);
export const isRated = (players, ratings) => players.some(p => strength(p, ratings) !== AVERAGE);

// A team 5 points ahead is expected to win 75% of the time.
const SCALE = Math.LN10 / 10.5;
export const winChance = lead => 1 / (1 + Math.exp(-SCALE * lead));

const is1v1 = game => game.teams.flat().length === 2;

// Keeps the two-team custom games with a clear winner, in the short form Scout saves.
export function readGames(games) {
  const all = (team, result) => team?.every(p => p.player.result === result);
  return games
    .filter(g => g.kind === 'custom' && g.teams.length === 2 && g.duration >= SHORTEST_GAME)
    .map(g => ({
      id: g.game_id, at: Date.parse(g.started_at), map: g.map,
      teams: g.teams.map(team => team.map(p => p.player.profile_id)),
      won: g.teams.findIndex((team, i) => all(team, 'win') && all(g.teams[1 - i], 'loss')),
    }))
    .filter(g => g.won >= 0);
}

// Works out which account belongs to which player: over enough games, an account only plays when its owner is there.
// Goes by who plays and not by team, because the group often makes its own teams.
// made: the teams Scout posted. known: accounts we're sure of, including mine.
export function whoIsWho(made, played, known) {
  const games = made.flatMap((game, i) => {
    const until = Math.min(game.at + HOUR, made[i + 1]?.at ?? Infinity);
    const real = played.findLast(g => g.map === game.map && g.at >= game.at && g.at < until);
    return real ? [{ posted: game.teams.flat(), real: real.teams.flat() }] : [];
  });
  const accounts = { ...known };
  for (let found = true; found;) {
    found = false;
    const seen = {}, together = {};
    for (const { posted, real } of games) {
      const taken = real.map(a => accounts[a]);
      for (const a of real.filter(a => !accounts[a])) {
        seen[a] = (seen[a] ?? 0) + 1;
        together[a] ??= {};
        for (const p of posted) if (!taken.includes(p)) together[a][p] = (together[a][p] ?? 0) + 1;
      }
    }
    const guess = {};
    for (const a in together) {
      const [[player, most] = [], [, next] = [, 0]] = Object.entries(together[a]).sort((x, y) => y[1] - x[1]);
      if (most >= 3 && most >= 0.8 * seen[a] && most - next >= 2) guess[a] = player;
    }
    for (const a in guess) {
      // Two accounts in one game can't be the same person, so trust neither.
      const clash = games.some(({ real }) => real.includes(Number(a)) && real.some(b => b !== Number(a) && guess[b] === guess[a]));
      if (!clash) { accounts[a] = guess[a]; found = true; }
    }
  }
  return accounts;
}

// Who sat on each account in one game. When both accounts of one person are in it, someone else was on one of them.
// Nobody can tell which, so that game counts for neither and both keep their account's name.
export function whoPlayed(seats, accounts) {
  const people = seats.map(a => accounts[a]);
  return a => (accounts[a] && people.indexOf(accounts[a]) === people.lastIndexOf(accounts[a]) ? accounts[a] : `account ${a}`);
}

// Everyone's number depends on the others', so go round until nothing changes anymore.
function settle(players, update) {
  for (let round = 0; round < 30; round++) for (const p of players) update(p);
}

// How strong everyone is, in points. Kills say the most, because a win doesn't show who earned it.
// They are compared with teammates only, so being on the winning side gives nothing extra. All results together then correct what kills get wrong.
// counts: what happened inside the games, by game and account. A game without it still counts as a win or a loss.
export function currentRatings(levels, accounts, played, counts = {}) {
  const fights = {}, results = {}; // by player
  for (const game of played) {
    if (is1v1(game)) continue; // being good alone isn't the same as being good in a team
    const who = whoPlayed(game.teams.flat(), accounts);
    const teams = game.teams.map(team => team.map(a => who(a)));
    teams.forEach((team, i) => {
      const kills = game.teams[i].map(a => Math.log(counts[game.id]?.[a]?.kills + 5)); // + 5, so one quiet game doesn't weigh too much
      const usual = kills.reduce((sum, k) => sum + k) / team.length;
      team.forEach((p, n) => {
        (results[p] ??= []).push({ mine: team, theirs: teams[1 - i], won: Number(game.won === i) });
        if (team.length > 1 && Number.isFinite(usual)) (fights[p] ??= []).push({ more: kills[n] - usual, team });
      });
    });
  }
  const people = [...new Set([...Object.keys(levels), ...Object.keys(results)])];

  // Average kills next to strong teammates still mean a strong player.
  const hint = p => LEVEL_KILLS * Math.log((levels[p] ?? AVERAGE) / AVERAGE);
  const fighter = Object.fromEntries(people.map(p => [p, hint(p)]));
  settle(Object.keys(fights), p => {
    let sum = LEVEL_GAMES * hint(p), weight = LEVEL_GAMES;
    for (const { more, team } of fights[p]) {
      sum += more + team.reduce((all, mate) => all + (mate === p ? 0 : fighter[mate]), 0) / team.length;
      weight += 1 - 1 / team.length;
    }
    fighter[p] = sum / weight;
  });

  const start = p => AVERAGE + KILLS * fighter[p];
  const now = Object.fromEntries(people.map(p => [p, levels[p] === null ? null : start(p)]));
  settle(Object.keys(results).filter(p => now[p] !== null), p => {
    let push = (start(p) - now[p]) / SPREAD ** 2, hold = 1 / SPREAD ** 2;
    for (const { mine, theirs, won } of results[p]) {
      const chance = winChance(total(mine, now) - total(theirs, now));
      push += SCALE * (won - chance);
      hold += SCALE ** 2 * chance * (1 - chance);
    }
    now[p] = Math.max(0, now[p] + push / hold); // an extra player never makes a team weaker
  });
  return now;
}

// Accounts that play team games here while Scout doesn't know whose they are, most games first. Until someone links them, their owners count as average.
export function notLinked(accounts, played, now) {
  const games = {}, last = {};
  for (const game of played.filter(g => !is1v1(g))) {
    for (const a of game.teams.flat().filter(a => !accounts[a])) {
      games[a] = (games[a] ?? 0) + 1;
      last[a] = game.at;
    }
  }
  return Object.keys(games)
    .filter(a => games[a] >= REGULAR_GAMES && now - last[a] < REGULAR_DAYS * 24 * HOUR)
    .sort((a, b) => games[b] - games[a]);
}
