import { total, winChance } from './ratings.js';

export const RESTING_MAPS = 10;
export const SEATS = 8;
export const EXTRA = 'extra'; // in a request to join, instead of the player who can't play
const VOTE_MS = 30_000;
const CHANGE_MS = 20 * 60_000; // the shortest map usually takes 21 minutes, so after this it could be the next game
const CALL_MS = 2 * 60_000;
const CLOSE_ENOUGH = 0.5; // points above the closest split, so the same players don't always get the same teams. Costs the favourite's chance 0.1%
const CLEAR_FAVOURITE = 0.6; // with a better chance than this, equal teams aren't fair enough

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
  const rest = Math.max(0, Math.min(RESTING_MAPS, maps.length - 3));
  const resting = rest ? recent.slice(-rest) : [];
  return shuffle(maps.filter(m => !resting.includes(m.name))).slice(0, 3);
}

export function newPost(starter, maps, channel, players = [starter]) {
  return { starter, maps, channel, players, votes: {} };
}

export const restMap = (recent, map) => [...recent.filter(name => name !== map), map].slice(-RESTING_MAPS);

export const isFull = post => post.players.length === SEATS;

// 2, 3 or 4 for 2v2, 3v3 or 4v4: the closest game size there are usual lengths for.
export const sizeFor = count => Math.min(4, Math.max(2, Math.ceil(count / 2)));

// Who from the last game is still around. inVoice is empty if whoever starts the next game isn't in a voice channel.
export const stillHere = (players, inVoice) => (inVoice.length ? players.filter(p => inVoice.includes(p)) : players);

export const countVotes = post =>
  post.maps.map((_, i) => Object.values(post.votes).filter(v => v === i).length);

// The map more than half the players picked, if there is one. The other votes can't change the outcome anymore.
export const wonMap = post => post.maps[countVotes(post).findIndex(n => n >= votesNeeded(post.players))];

export function pickWinner(post) {
  const counts = countVotes(post);
  const top = Math.max(...counts);
  return shuffle(post.maps.filter((_, i) => counts[i] === top))[0];
}

const sharedPairs = (team, before) => before.reduce((sum, old) => {
  const same = team.filter(p => old.includes(p)).length;
  return sum + same * (same - 1) / 2;
}, 0);

const closest = splits => Math.min(...splits.map(s => s.gap));

// Every split that is about as close as the closest one, in random order. allowed: leaves out splits that must not come back.
// Teams are equal, or one apart with an odd number of players. 1v3, 2v4 and 3v5 are only for when that leaves a clear favourite.
function closeSplits(players, ratings, allowed = () => true) {
  const mixed = shuffle(players);
  const half = Math.ceil(mixed.length / 2);
  const maxOff = mixed.length % 2 || mixed.length === 2 ? 0 : 1;
  const equal = [], uneven = [];
  // Each number's bits say who is on team 1. 8 players make only 256, so try them all.
  for (let bits = 0; bits < 2 ** mixed.length; bits++) {
    const one = mixed.filter((_, i) => bits >> i & 1);
    const off = Math.abs(one.length - half);
    if (off > maxOff) continue;
    const two = mixed.filter(p => !one.includes(p));
    if (!allowed([one, two])) continue;
    (off ? uneven : equal).push({ teams: [one, two], gap: Math.abs(total(one, ratings) - total(two, ratings)) });
  }
  // Uneven teams have to beat equal ones by more than the room for variety, so none of them is a worse deal.
  const better = winChance(closest(equal)) > CLEAR_FAVOURITE && closest(uneven) + CLOSE_ENOUGH < closest(equal);
  const splits = better ? uneven : equal;
  return shuffle(splits.filter(s => s.gap <= closest(splits) + CLOSE_ENOUGH)).map(s => s.teams);
}

const fewest = (list, count) => list.reduce((best, item) => (count(item) < count(best) ? item : best));

// before: the last game's teams, so the same people don't keep playing together. rejected: never return those teams.
export function splitTeams(players, ratings = {}, before = [], rejected = false) {
  const isBefore = teams => teams.every(team => before.some(old => team.every(p => old.includes(p))));
  const close = closeSplits(players, ratings, teams => !(rejected && isBefore(teams)));
  return fewest(close, ([one, two]) => sharedPairs(one, before) + sharedPairs(two, before));
}

// Puts sub in the place of out, or adds every sub if out is EXTRA. Without a sub, out just leaves. It moves as few of the others as close teams allow. They may already be sitting in the game's lobby.
export function swapTeams(teams, ratings, out, ...subs) {
  const close = closeSplits([...teams.flat().filter(p => p !== out), ...subs], ratings);
  return fewest(close, split => split.flatMap((team, i) => team.filter(p => teams[1 - i].includes(p))).length);
}

// Only the host can start a small game, so a lobby can't be left without one.
function passHostOn(post) {
  if (!post.players.includes(post.starter)) post.starter = post.players[0] ?? post.starter;
}

export const onlyHost = post => `Only the host, <@${post.starter}>, or a Scout mod can do that.`;

// Applies one button press. Returns { say } to refuse it, { close } or { cancel } to end the post, or {}.
export function act(post, user, action, now) {
  const joined = post.players.includes(user);

  if (action === 'join') {
    if (joined) return { say: "You're already in." };
    if (isFull(post)) return { say: 'This game is full.' };
    post.players.push(user);
    passHostOn(post);
    if (isFull(post)) post.closesAt = now + VOTE_MS;
  } else if (action === 'leave') {
    if (!joined) return { say: "You're not in this game." };
    post.players = post.players.filter(p => p !== user);
    delete post.votes[user];
    delete post.closesAt;
    passHostOn(post);
  } else if (action === 'start' || action === 'cancel') {
    if (user !== post.starter) return { say: onlyHost(post) };
    if (action === 'cancel') return { cancel: true };
    if (post.players.length < 2) return { say: 'You need at least 2 players to start.' };
    return { close: true };
  } else {
    if (!joined) { // voting for a map joins too, so most players need only one button
      const { say } = act(post, user, 'join', now);
      if (say) return { say };
    }
    post.votes[user] = Number(action.slice('vote:'.length));
  }

  return isFull(post) && (wonMap(post) || post.players.every(p => p in post.votes)) ? { close: true } : {};
}

export const votesNeeded = players => Math.floor(players.length / 2) + 1;

export const changesOver = (posted, now) => now - posted > CHANGE_MS;

// Counts one player's vote for a request the whole group decides. alone: this person doesn't need the others. Returns { say } to refuse it, or whether it passes.
export function agree(request, players, user, alone = false) {
  if (!alone && !players.includes(user)) return { say: 'Only players from this game can agree.' };
  if (request.yes.includes(user)) return { say: 'You already agreed.' };
  request.yes.push(user);
  return { pass: alone || request.yes.length >= votesNeeded(players) };
}

export const trade = (teams, a, b) => teams.map(team => team.map(p => (p === a ? b : p === b ? a : p)));

// What Scout still remembers after a game it posted is discarded. The map keeps resting if the group played it anyway.
export function forget({ made, recent, played }, game) {
  const wasPlayed = played.some(g => g.map === game.map && g.at >= game.at);
  return { made: made.filter(g => g !== game), recent: wasPlayed ? recent : recent.filter(name => name !== game.map) };
}

// Nobody loses their place to an extra player, so one is enough.
export const confirmsNeeded = (players, out) => (out === EXTRA ? 1 : Math.min(2, players.length - 1));

// Counts one confirmation for a swap and adds it to the request. Returns { say } to refuse it, or whether the swap goes ahead.
export function confirmSwap(request, players, user, isMod = false) {
  const mod = isMod && user !== request.sub; // mods can't let themselves in
  if (!mod && !players.includes(user)) return { say: 'Only players from this game can confirm.' };
  if (request.yes.includes(user)) return { say: 'You already confirmed. One more player has to.' };
  request.yes.push(user);
  return { swap: mod || user === request.out || request.yes.length >= confirmsNeeded(players, request.out) };
}

// Returns { say } to refuse the people a mod wants to add to a game, or {}.
export function checkAdd(players, picked, mod, blocked) {
  const playing = picked.find(p => players.includes(p));
  if (playing) return { say: `<@${playing}> is already in this game. Pick someone else.` };
  if (picked.includes(mod)) return { say: 'You can\'t add yourself. Press "Join this game" under the teams instead, and someone else confirms.' };
  const out = picked.find(p => blocked.includes(p));
  if (out) return { say: `<@${out}> is blocked from Scout. To let them play, use /block on them first.` };
  return {};
}

// Returns { say } to refuse a call for players, or {}.
export function checkCall(post, calledAt, now) {
  if (isFull(post)) return { say: 'This game is full.' };
  if (now - calledAt < CALL_MS) return { say: `Scout can call for players once every 2 minutes. You can call again <t:${Math.ceil((calledAt + CALL_MS) / 1000)}:R>.` };
  return {};
}

// Remembers who did it, so the lobby can say so.
export function removePlayer(post, who, by) {
  act(post, who, 'leave');
  post.removed = { who, by };
}

// Adds everyone from the starter's voice channel in one press.
export function joinAll(post, user, people, now) {
  if (user !== post.starter) return { say: onlyHost(post) };
  if (!people.length) return { say: 'Join a voice channel first, then press Add my voice channel again.' };
  const fresh = people.filter(p => !post.players.includes(p));
  const seats = SEATS - post.players.length;
  if (!fresh.length) return { say: 'Everyone in your voice channel is already in.' };
  if (!seats) return { say: 'This game is full.' };
  if (fresh.length > seats) return { say: `Not everyone in your voice channel fits. Seats left: ${seats}. Ask the players to vote or press Join.` };
  return fresh.map(p => act(post, p, 'join', now)).at(-1);
}
