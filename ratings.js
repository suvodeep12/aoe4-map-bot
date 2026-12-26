// Everything Scout learns from past custom games. Players are Discord ids, accounts are AoE4 World player numbers.
const HOUR = 3_600_000;
const SHORTEST_GAME = 5 * 60; // seconds, anything shorter was a restart
const AVERAGE = 5;
const STEP = 0.3; // tested on 150 real games: bigger steps predicted the winner worse

// A missing rating is a player nobody rated, null is one set to "Don't rate". Both play as average.
export const strength = (player, ratings) => ratings[player] ?? AVERAGE;
export const total = (team, ratings) => team.reduce((sum, p) => sum + strength(p, ratings), 0);
export const isRated = (players, ratings) => players.some(p => strength(p, ratings) !== AVERAGE);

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

// Works out which account belongs to which player: over enough games, an account is always on its owner's team.
// made: the teams Scout posted. known: accounts we're sure of, including mine, which tells us which side is which.
export function whoIsWho(made, played, known) {
  const games = made.flatMap((game, i) => {
    const until = Math.min(game.at + HOUR, made[i + 1]?.at ?? Infinity);
    const real = played.findLast(g => g.map === game.map && g.at >= game.at && g.at < until);
    return real ? [{ posted: game.teams, real: real.teams }] : [];
  });
  const accounts = { ...known };
  for (let found = true; found;) {
    found = false;
    const seen = {}, together = {};
    for (const { posted, real } of games) {
      const agree = side => real.reduce((n, team, i) => n + team.filter(a => posted[i ^ side].includes(accounts[a])).length, 0);
      if (agree(0) === agree(1)) continue; // nobody we know, so no telling which side is which
      const flip = agree(1) > agree(0) ? 1 : 0;
      const taken = real.flat().map(a => accounts[a]);
      real.forEach((team, i) => {
        for (const a of team.filter(a => !accounts[a])) {
          seen[a] = (seen[a] ?? 0) + 1;
          together[a] ??= {};
          for (const p of posted[i ^ flip]) if (!taken.includes(p)) together[a][p] = (together[a][p] ?? 0) + 1;
        }
      });
    }
    const guess = {};
    for (const a in together) {
      const [[player, most] = [], [, next] = [, 0]] = Object.entries(together[a]).sort((x, y) => y[1] - x[1]);
      if (most >= 4 && most >= 0.8 * seen[a] && most - next >= 2) guess[a] = player;
    }
    for (const a in guess) {
      // Two accounts in one game can't be the same person, so trust neither.
      const clash = games.some(({ real }) => real.flat().includes(Number(a)) && real.flat().some(b => b !== Number(a) && guess[b] === guess[a]));
      if (!clash) { accounts[a] = guess[a]; found = true; }
    }
  }
  return accounts;
}

// Replays every game from the levels set with /skill. Winners go up and losers go down, more after a surprise.
export function currentRatings(levels, accounts, played) {
  const now = { ...levels };
  for (const game of played) {
    const [one, two] = game.teams.map(team => team.map(a => accounts[a] ?? `account ${a}`));
    // A team 5 points ahead is expected to win 75% of the time.
    const expected = 1 / (1 + 10 ** ((total(two, now) - total(one, now)) / 10.5));
    const step = STEP * (Number(game.won === 0) - expected);
    for (const [team, by] of [[one, step], [two, -step]]) {
      for (const p of team) if (levels[p] !== null) now[p] = strength(p, now) + by;
    }
  }
  return now;
}
