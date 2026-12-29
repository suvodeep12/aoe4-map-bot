// Everything Scout learns from past custom games. Players are Discord ids, accounts are AoE4 World player numbers.
const HOUR = 3_600_000;
const SHORTEST_GAME = 5 * 60; // seconds, anything shorter was a restart
const AVERAGE = 5;
const REGULAR_GAMES = 10;
const REGULAR_DAYS = 90;
const STEP = 0.3; // tested on 150 real games: bigger steps predicted the winner worse

// A missing rating is a player nobody rated, null is one set to "Don't rate". Both play as average.
export const strength = (player, ratings) => ratings[player] ?? AVERAGE;
export const total = (team, ratings) => team.reduce((sum, p) => sum + strength(p, ratings), 0);
export const isRated = (players, ratings) => players.some(p => strength(p, ratings) !== AVERAGE);

// A team 5 points ahead is expected to win 75% of the time.
export const winChance = lead => 1 / (1 + 10 ** (-lead / 10.5));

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

// Replays every game from the levels set with /skill. Winners go up and losers go down, more after a surprise.
export function currentRatings(levels, accounts, played) {
  const now = { ...levels };
  for (const game of played) {
    if (is1v1(game)) continue; // being good alone isn't the same as being good in a team
    const [one, two] = game.teams.map(team => team.map(whoPlayed(game.teams.flat(), accounts)));
    const step = STEP * (Number(game.won === 0) - winChance(total(one, now) - total(two, now)));
    for (const [team, by] of [[one, step], [two, -step]]) {
      for (const p of team) if (levels[p] !== null) now[p] = strength(p, now) + by;
    }
  }
  return now;
}

// Everyone who plays team games often but has no level yet, most games first. account is their most used one, player is missing if nobody knows whose it is.
export function withoutLevel(levels, accounts, played, now) {
  const people = {};
  for (const game of played.filter(g => !is1v1(g))) {
    for (const a of game.teams.flat()) {
      const person = people[accounts[a] ?? `account ${a}`] ??= { player: accounts[a], games: {}, total: 0 };
      person.games[a] = (person.games[a] ?? 0) + 1;
      person.total++;
      person.last = game.at;
    }
  }
  return Object.values(people)
    .filter(p => levels[p.player] === undefined && p.total >= REGULAR_GAMES && now - p.last < REGULAR_DAYS * 24 * HOUR)
    .sort((x, y) => y.total - x.total)
    .map(({ player, games }) => ({ player, account: Object.keys(games).sort((x, y) => games[y] - games[x])[0] }));
}
