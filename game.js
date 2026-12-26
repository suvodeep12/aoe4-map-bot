export const RESTING_GAMES = 10;
const VOTE_MS = 30_000;
const AVERAGE = 5;
const CLOSE_ENOUGH = 2; // points above the closest split, so the same players don't always get the same teams

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function drawMaps(maps, recent) {
  // A trimmed map list must still leave 3 maps to offer.
  const rest = Math.max(0, Math.min(RESTING_GAMES, maps.length - 3));
  const resting = rest ? recent.slice(-rest) : [];
  return shuffle(maps.filter(m => !resting.includes(m.name))).slice(0, 3);
}

export function newPost(starter, size, maps, channel) {
  return { starter, size, maps, channel, players: [starter], votes: {} };
}

export const isFull = post => post.players.length === post.size * 2;

export const countVotes = post =>
  post.maps.map((_, i) => Object.values(post.votes).filter(v => v === i).length);

export function pickWinner(post) {
  const counts = countVotes(post);
  const top = Math.max(...counts);
  return shuffle(post.maps.filter((_, i) => counts[i] === top))[0];
}

// A missing rating is a player nobody rated, null is one set to "Don't rate". Both play as average.
const strength = (player, ratings) => ratings[player] ?? AVERAGE;

export const isRated = (players, ratings) => players.some(p => strength(p, ratings) !== AVERAGE);

export function splitTeams(players, ratings = {}) {
  const mixed = shuffle(players);
  const half = Math.ceil(mixed.length / 2);
  const total = team => team.reduce((sum, p) => sum + strength(p, ratings), 0);
  const splits = [];
  // Each number's bits say who is on team 1. 8 players make only 256, so try them all.
  for (let bits = 0; bits < 2 ** mixed.length; bits++) {
    const one = mixed.filter((_, i) => bits >> i & 1);
    if (one.length !== half) continue;
    const two = mixed.filter(p => !one.includes(p));
    splits.push({ teams: [one, two], gap: Math.abs(total(one) - total(two)) });
  }
  const closest = Math.min(...splits.map(s => s.gap));
  return shuffle(splits.filter(s => s.gap <= closest + CLOSE_ENOUGH))[0].teams;
}

// Applies one button press. Returns { say } to refuse it, { close } or { cancel } to end the post, or {}.
export function act(post, user, action, now) {
  const joined = post.players.includes(user);

  if (action === 'join') {
    if (joined) return { say: "You're already in." };
    if (isFull(post)) return { say: 'This game is full.' };
    post.players.push(user);
    if (isFull(post)) post.closesAt = now + VOTE_MS;
  } else if (action === 'leave') {
    if (!joined) return { say: "You're not in this game." };
    post.players = post.players.filter(p => p !== user);
    delete post.votes[user];
    delete post.closesAt;
  } else if (action === 'start' || action === 'cancel') {
    if (user !== post.starter) return { say: `Only <@${post.starter}> can do that.` };
    if (action === 'cancel') return { cancel: true };
    if (post.players.length < 2) return { say: 'You need at least 2 players.' };
    return { close: true };
  } else {
    if (!joined) return { say: 'Join first, then vote.' };
    post.votes[user] = Number(action.slice('vote:'.length));
  }

  return isFull(post) && post.players.every(p => p in post.votes) ? { close: true } : {};
}
