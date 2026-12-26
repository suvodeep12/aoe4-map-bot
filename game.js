export const RESTING_GAMES = 10;
const VOTE_MS = 30_000;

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

export function splitTeams(players) {
  const mixed = shuffle(players);
  const half = Math.ceil(mixed.length / 2);
  return [mixed.slice(0, half), mixed.slice(half)];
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
