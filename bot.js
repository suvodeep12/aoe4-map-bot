import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  ActivityType, Client, escapeMarkdown, Events, GatewayIntentBits, MessageFlags, OAuth2Scopes, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import {
  act, agree, changesOver, checkAdd, checkCall, confirmSwap, drawMaps, EXTRA, forget, isFull, joinAll, newPost, onlyHost, pickWinner, removePlayer, restMap, SEATS, splitTeams,
  stillHere, swapTeams, trade,
} from './game.js';
import { readCounts, readGameLinks, readSummary } from './battles.js';
import { confessionOf } from './confessions.js';
import { guessOf, readUpload } from './guesses.js';
import { lobbyStats } from './lobbystats.js';
import {
  addDone, addNote, callDone, callMessage, changeAgreed, changeChoice, changeDone, changeNote, changeRequest, confessionWords, detailsForm, facts, guessCard, hostControls, icons, listReply, lobby,
  lobbyCancelled, lobbyClosed, lobbyFiles, lobbyStatsCard, MOD_HELP, plural, profileCard, privateCard, quiet, ratingList, readPrivate, readResult, resolutionWords, result, resultFiles, shareForm, shareStatus, shownCard, SWAP_CLOSED, swapClosed, swapConfirmed, swapDone,
  swapNote, swapRequest, whoGoes, whoGoesOut, whoIsIn, whoIsOut, whoLeavesOne, whoLeavesTwo, whoLeft, why,
} from './messages.js';
import { bannerPicture, iconFile } from './pictures.js';
import { countGames, groupGames, makeProfiles, PROFILE_GAMES, readHistory, readLink } from './profiles.js';
import { currentRatings, isRated, notLinked, readGames, whoIsWho } from './ratings.js';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const maps = JSON.parse(readFileSync(file('maps.json'), 'utf8'));
const civs = JSON.parse(readFileSync(file('civs.json'), 'utf8'));

// shortcut: one shared history, split it per server if the bot ever joins a second one
const state = {
  recent: [], // names of the maps that are resting
  posts: {}, // open posts, by message
  ratings: {}, // levels set with /skill, by player
  accounts: {}, // AoE4 accounts linked with /skill, and the player each belongs to
  names: {}, // in-game name of every account seen in a custom game
  made: [], // teams Scout posted, to work out who owns which account
  played: [], // my custom games, oldest first
  // history: all of those games ever, with civs and lengths. Only for profiles, and missing until Scout has read them.
  calledAt: 0, // when Scout last called for players
  mods: [], // people the owner chose with /mods
  blocked: [], // people who can't use Scout
  ...(existsSync(file('data/state.json')) && JSON.parse(readFileSync(file('data/state.json'), 'utf8'))),
};

// The links friends gave with /share, by player: { account, key, since, refused }.
// They hold private keys, so they are never logged, and they are not in state.json, which I sometimes copy to look at.
const shares = existsSync(file('data/shares.json')) ? JSON.parse(readFileSync(file('data/shares.json'), 'utf8')) : {};

// What happened inside the games: { counts, inside, waiting }. The first two are by game and account, and waiting has the games to look into next.
// ranked and everyone say that the first, bigger read of each source is done.
const battles = existsSync(file('data/battles.json')) ? JSON.parse(readFileSync(file('data/battles.json'), 'utf8')) : { waiting: [] };

const { player, key } = readLink(process.env.AOE4WORLD_LINK ?? ''); // mine

// Its own folder, so a host can attach storage there that survives redeploys.
mkdirSync(file('data'), { recursive: true });

function write(name, value) {
  writeFileSync(file(`data/${name}.json.tmp`), JSON.stringify(value));
  renameSync(file(`data/${name}.json.tmp`), file(`data/${name}.json`));
}
const save = () => write('state', state);
const saveShares = () => write('shares', shares);
const saveBattles = () => write('battles', battles);

const NEEDS = [
  PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles,
];

const command = new SlashCommandBuilder()
  .setName('aoe4')
  .setDescription('Start an AoE4 game for up to 8 players: join, vote for a map, get teams');

const profileCommand = new SlashCommandBuilder()
  .setName('profile')
  .setDescription('The title, stats and civ banner of someone in your group')
  .addUserOption(o => o.setName('player').setDescription('Whose profile. Leave it out for your own'))
  .addStringOption(o => o.setName('name').setDescription('Or pick their name in AoE4').setAutocomplete(true));

const guessCommand = new SlashCommandBuilder()
  .setName('guess')
  .setDescription('Scout guesses who someone is in real life, from how they play')
  .addUserOption(o => o.setName('player').setDescription('Who to guess. Leave it out for yourself'))
  .addStringOption(o => o.setName('name').setDescription('Or pick their name in AoE4').setAutocomplete(true));

const resolutionsCommand = new SlashCommandBuilder()
  .setName('resolutions')
  .setDescription('What to try in 2027: a civ, a habit and a goal. Only you see it');

const statsCommand = new SlashCommandBuilder()
  .setName('lobbystats')
  .setDescription('Your whole group in numbers: best civs, who digs the most stone, deadliest soldiers and more');

const shareCommand = new SlashCommandBuilder()
  .setName('share')
  .setDescription('Add your own custom games to the profiles, or stop. Only you see the reply');

const detailsCommand = new SlashCommandBuilder()
  .setName('details')
  .setDescription('Show Scout what happened inside your custom games, for better profiles. Only you see the reply');

const LEVELS = {
  'Far stronger, like 3 average players': 15, 'Much stronger, like 2 average players': 10, Stronger: 7, Average: 5, Weaker: 3, 'Much weaker, or new to the game': 1, "Don't rate": 0,
};

const skillCommand = new SlashCommandBuilder()
  .setName('skill')
  .setDescription('Help Scout balance teams. Only you see the reply')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption(o => o.setName('player').setDescription('Who this is about').setRequired(true))
  .addIntegerOption(o => o.setName('level').setDescription('How strong they are today, compared with your group')
    .addChoices(Object.entries(LEVELS).map(([name, value]) => ({ name, value }))))
  .addStringOption(o => o.setName('account').setDescription('Their name in AoE4. Repeat for a second account')
    .setAutocomplete(true));

const modsCommand = new SlashCommandBuilder()
  .setName('mods')
  .setDescription("Choose who can stop abuse in Scout. Only for Scout's owner")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption(o => o.setName('player').setDescription('Who to add or remove. Leave empty to see the list'));

const blockCommand = new SlashCommandBuilder()
  .setName('block')
  .setDescription('Stop someone from using Scout, or let them back in. Only for Scout mods')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption(o => o.setName('player').setDescription('Who to block or unblock. Leave empty to see the list'));

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
  presence: { activities: [{ type: ActivityType.Custom, name: 'status', state: 'Type /aoe4 to start a game' }] },
});

let owner; // the Discord account the link belongs to, which is whoever created the bot
const findOwner = async () => owner ??= await client.application.fetch().then(app => app.owner.ownerId ?? app.owner.id);

// Discord's own roles don't count, because almost everyone in the server is an admin there.
const isMod = async id => state.mods.includes(id) || id === await findOwner();
const toggle = (list, id) => (list.includes(id) ? list.filter(p => p !== id) : [...list, id]);

// Errors never have the address in them, because it can hold a private key.
async function read(url, signal, site = 'AoE4 World') {
  const response = await fetch(url, { headers: { 'User-Agent': 'aoe4-map-bot' }, signal });
  if (!response.ok) throw Object.assign(new Error(`${site} answered ${response.status}`), { status: response.status });
  return response.json();
}
const ask = (path, signal) => read(`https://aoe4world.com/api/v0/${path}`, signal);

// Someone's games, newest first, 50 a page. since is when the newest game Scout knows started.
async function gamesOf({ account, key, since }, pages, signal) {
  const games = [];
  // Look back 3 hours further than the last game, because results can arrive late.
  const from = since && { since: new Date(since - 3 * 3_600_000).toISOString() };
  for (let page = 1; page <= pages; page++) {
    const query = new URLSearchParams({ api_key: key, limit: 50, page, ...from });
    const found = (await ask(`players/${account}/games?${query}`, signal)).games;
    games.push(...found);
    if (found.length < 50) break;
  }
  return games;
}
const newest = (since, games) => Math.max(since ?? 0, ...games.filter(g => g.duration).map(g => Date.parse(g.started_at)));

// Reads my new custom games. If AoE4 World is slow or down, Scout carries on with what it knows.
async function readNewGames() {
  if (!player || !key) return;
  try {
    await findOwner();
    const signal = AbortSignal.timeout(180_000); // the first run reads every game there is
    const games = await gamesOf({ account: player, key, since: state.since }, 12, signal); // so the first run reads the last 600
    const known = new Set(state.played.map(g => g.id));
    const fresh = readGames(games).filter(g => !known.has(g.id)).sort((a, b) => a.at - b.at);
    const regulars = new Set(fresh.flatMap(g => g.teams.flat()));
    for (const { player: p } of games.flatMap(g => g.teams.flat())) if (regulars.has(p.profile_id)) state.names[p.profile_id] = p.name;
    for (const g of fresh) if (maps.some(m => m.name === g.map)) state.recent = restMap(state.recent, g.map);
    state.played = [...state.played, ...fresh].slice(-1000);
    state.since = newest(state.since, games);
    save();
    console.log(`Read ${fresh.length} new custom games, ${state.played.length} in total`);
    readForProfiles(state.history ? games : await gamesOf({ account: player, key }, 100, signal));
    queueRanked(battles.ranked ? games : await gamesOf({ account: player, key }, 4, signal)); // the first time, also some older ones
    // People rename themselves between games too, so look up everyone's name, 50 at a time.
    // shortcut: finds only people who have played ranked team games, the rest update after their next custom game
    const accounts = Object.keys(state.names);
    for (let i = 0; i < accounts.length; i += 50) {
      const { players } = await ask(`leaderboards/rm_team?profile_id=${accounts.slice(i, i + 50)}`, signal);
      for (const p of players) state.names[p.profile_id] = p.name;
    }
    save();
  } catch (error) {
    console.error(`Couldn't read new games: ${error.message}`);
  }
}

function readForProfiles(games) {
  const history = new Map((state.history ?? []).map(g => [g.id, g]));
  for (const g of readHistory(games)) history.set(g.id, g);
  state.history = [...history.values()];
  const seen = new Set(state.history.flatMap(g => g.teams.flat()));
  for (const { player: p } of games.flatMap(g => g.teams.flat())) if (seen.has(p.profile_id)) state.names[p.profile_id] ??= p.name;
  save();
}

// Adds the games of someone who shares theirs, and returns how many were new. Only profiles use them.
function addShared(share, games) {
  const before = state.history.length;
  readForProfiles(groupGames(games, state.history, player));
  Object.assign(share, { since: newest(share.since, games), refused: false });
  saveShares();
  return state.history.length - before;
}

// Ranked and Quick Match games I played with someone from the group. Their summaries are public.
function queueRanked(games) {
  const group = new Set(state.history.flatMap(g => g.teams.flat()));
  const seen = new Set([...Object.keys(battles.inside ?? {}).map(Number), ...battles.waiting.map(g => g.id)]);
  const fresh = games.filter(g => /^[rq]m_/.test(g.kind) && g.duration >= 600 && !seen.has(g.game_id) && g.teams.flat().filter(p => group.has(p.player.profile_id)).length >= 2);
  battles.waiting.push(...fresh.slice(0, 60).map(g => ({ id: g.game_id, account: player })));
  battles.ranked = true;
  saveBattles();
}

// Kills, units and orders in the custom games. The game's own server only keeps everyone's last 10, so this can't wait for someone to ask.
async function readBattles() {
  if (!state.history?.length) return;
  const from = battles.everyone ? Date.now() - 48 * 3_600_000 : 0;
  if (state.history.every(g => g.at < from || battles.counts?.[g.id])) return;
  // Everyone the first time, to get the most games. After that, the people whose games Scout reads.
  const accounts = battles.everyone ? [player, ...Object.values(shares).map(s => s.account)] : [...new Set(state.history.flatMap(g => g.teams.flat()))];
  const ids = new Set(state.history.map(g => String(g.id)));
  for (let i = 0; i < accounts.length; i += 10) {
    const url = `https://aoe-api.worldsedgelink.com/community/leaderboard/getRecentMatchHistory?title=age4&profile_ids=[${accounts.slice(i, i + 10)}]`;
    const found = Object.entries(readCounts(await read(url, AbortSignal.timeout(180_000), "The game's server"))).filter(([id]) => ids.has(id));
    battles.counts = { ...battles.counts, ...Object.fromEntries(found) };
    saveBattles(); // each time, so a failure later on loses nothing
  }
  battles.everyone = true;
  saveBattles();
  console.log(`Counted what happened in ${Object.keys(battles.counts).length} custom games`);
}

// A summary is heavy work for AoE4 World, so Scout reads a few an hour, one at a time, and never the same one twice.
// Off for now: AoE4 World answers that this page "is not suitable for bots, contact devs". Set it to 5 when its developers allow it. That also brings back /details.
const SUMMARIES = 0;
let looking;
const lookInside = () => looking ??= readSummaries().finally(() => { looking = undefined; });
async function readSummaries() {
  while (battles.waiting.length) {
    battles.lately = (battles.lately ?? []).filter(at => at > Date.now() - 3_600_000); // saved, so a restart or a new link doesn't start a new hour
    if (battles.lately.length >= SUMMARIES) return;
    battles.lately.push(Date.now());
    const game = battles.waiting[0], { id, account, sig } = game;
    let done = true;
    try {
      const { counts, inside } = readSummary(await read(`https://aoe4world.com/players/${account}/games/${id}/summary?${new URLSearchParams({ camelize: true, ...(sig && { sig }) })}`, AbortSignal.timeout(60_000)));
      const group = new Set(state.history.flatMap(g => g.teams.flat()).map(String));
      battles.inside = { ...battles.inside, [id]: Object.fromEntries(Object.entries(inside).filter(([a]) => group.has(a))) };
      if (state.history.some(g => g.id === id)) battles.counts = { ...battles.counts, [id]: counts };
    } catch (error) {
      console.error(`Couldn't look into a game: ${error.message}`);
      if (error.status !== 429) game.tries = (game.tries ?? 0) + 1; // 429 means "slow down" and says nothing about this game
      done = error.status === 404 || game.tries >= 5;
    }
    if (done) battles.waiting = battles.waiting.filter(g => g !== game);
    saveBattles();
    if (!done) return; // the site is busy or down, so leave it alone until the next hour
    await wait(30_000);
  }
}

async function readSharedGames() {
  if (!state.history) return;
  for (const [id, share] of Object.entries(shares)) {
    try {
      const games = await gamesOf(share, 100, AbortSignal.timeout(180_000));
      if (shares[id] === share) addShared(share, games); // unless they stopped sharing just now
    } catch (error) {
      if (isRefused(error)) share.refused = true;
      console.error(`Couldn't read someone's shared games: ${error.message}`);
    }
  }
  saveShares();
}
const isRefused = error => [403, 404].includes(error.status); // a wrong or withdrawn key, or an account that is gone

const knownAccounts = () => ({ ...(owner && player && { [player]: owner }), ...state.accounts });
const accountsNow = () => whoIsWho(state.made, state.played, knownAccounts());

async function offerMaps() {
  const reading = readNewGames();
  reading.then(readBattles).catch(console.error); // nobody waits for the kills, they only have to be there when the teams are made
  await Promise.race([reading, wait(5_000)]); // a slow site delays a game by 5 seconds at most
  return drawMaps(maps, state.recent);
}

// Opens the host's private buttons, so starting the game later takes one press. The lobby works without them too.
const showHostControls = (interaction, post, id) =>
  isMod(interaction.user.id).then(mod => interaction.followUp(hostControls(post, id, undefined, mod))).catch(console.error);

async function startPost(interaction) {
  if (!interaction.appPermissions.has(NEEDS)) {
    return interaction.reply(quiet("I can't post here yet. Ask a server admin to give me View Channel, Send Messages, Embed Links and Attach Files in this channel."));
  }
  await interaction.deferReply(); // reading new games and uploading the picture can take longer than Discord's 3-second limit
  const post = newPost(interaction.user.id, await offerMaps(), interaction.channelId);
  const message = await interaction.editReply({ ...lobby(post, state.played), files: lobbyFiles(post) });
  state.posts[message.id] = post;
  save();
  await showHostControls(interaction, post, message.id);
}

const continued = new Set(); // result messages that were discarded, or followed by a next game or by new teams
const MOVED_ON = 'This game has already moved on. Use the newest message in this channel.';

async function playAgain(interaction) {
  const { message, user, channelId } = interaction;
  const last = readResult(interaction, maps);
  const players = last.teams.flat().filter(p => !state.blocked.includes(p));
  if (!players.includes(user.id)) return interaction.reply(quiet('Only players from this game can start the next one.'));
  if (continued.has(message.id)) return interaction.reply(quiet(MOVED_ON));
  continued.add(message.id);
  let post, next;
  try {
    await interaction.deferUpdate();
    const staying = stillHere(players, sameVoiceChannel(interaction));
    post = newPost(user.id, await offerMaps(), channelId, staying);
    post.away = players.filter(p => !staying.includes(p));
    if (isFull(post)) post.closesAt = Date.now() + 60_000; // longer than usual, people may still be in the last game's lobby
    const channel = await client.channels.fetch(channelId);
    next = await channel.send({ ...lobby(post, state.played), files: lobbyFiles(post), allowedMentions: { users: players } });
    state.posts[next.id] = post;
    save();
  } catch (error) {
    continued.delete(message.id); // the button is still there, so let people press it again
    throw error;
  }
  await interaction.editReply(result(last, 'gone'));
  await showHostControls(interaction, post, next.id);
}

const ratingsNow = () => currentRatings(state.ratings, accountsNow(), state.played, battles.counts);
const withoutUnrated = teams => teams.map(team => team.filter(p => state.ratings[p] !== null));

// Returns the message's id. stage: which buttons it gets, see result.
async function postTeams(channelId, game, stage) {
  const channel = await client.channels.fetch(channelId);
  // Pings everyone it names: the players, and after a swap the one who left.
  const sent = await channel.send({ ...result(game, stage), files: resultFiles(game.map), allowedMentions: { parse: ['users'] } });
  return sent.id;
}

// What Scout saved about the game in a result message. Games posted before Scout saved ids have none.
const madeFor = (id, map) => state.made.find(g => g.id === id) ?? state.made.findLast(g => !g.id && g.map === map.name);

// shortcut: requests are only in memory, so after a restart people have to ask again
const changes = new Map(); // the game, and what each person asked for, by result message

// Returns the game someone wants to change, or answers them if it can't change anymore.
async function openGame(interaction) {
  const { message } = interaction;
  if (continued.has(message.id)) {
    await interaction.reply(quiet(MOVED_ON));
    return null;
  }
  const game = readResult(interaction, maps);
  if (changesOver(message.createdTimestamp, Date.now())) {
    await interaction.update(result(game, 'over')); // takes the buttons away
    await interaction.followUp(quiet('Teams can be changed until 20 minutes after they are posted. Use "Next game" to play again.'));
    return null;
  }
  if (!changes.has(message.id)) {
    const newTeams = !message.resolveComponent(`changed:${game.size}:${game.map.name}`);
    changes.set(message.id, { game, newTeams, posted: message.createdTimestamp, requests: {} });
  }
  return changes.get(message.id);
}

// The same, for buttons on other messages about that game.
const stillOpen = id => {
  const open = changes.get(id);
  return open && !continued.has(id) && !changesOver(open.posted, Date.now()) ? open : null;
};

// Who doesn't need a vote: mods and the host to discard a game, mods and the player who goes to remove one.
async function decidesAlone(user, id, what) {
  const { game } = changes.get(id);
  if (what === `out:${user}`) return true;
  if (what === 'discard' && user === madeFor(id, game.map)?.host && game.teams.flat().includes(user)) return true;
  return (what === 'discard' || Boolean(whoGoesOut(what))) && isMod(user);
}

async function changeGame(interaction) {
  const { message, user } = interaction;
  const open = await openGame(interaction);
  if (!open) return;
  const players = open.game.teams.flat(), playing = players.includes(user.id);
  const mod = await isMod(user.id);
  if (!playing && !mod) return interaction.reply(quiet('Only players from this game can change it.'));
  return interaction.reply(changeChoice(message.id, {
    swap: playing && players.length > 2,
    newTeams: playing && players.length > 4 && open.newTeams, // with 4 players there are only 3 splits, and the other two are clearly less fair
    add: mod && players.length < SEATS,
    remove: players.length > 2,
    alone: await decidesAlone(user.id, message.id, 'discard'),
    mod,
  }));
}

// Buttons can't show mentions, so they need real names.
const named = (guild, ids) => Promise.all(ids.map(async id =>
  ({ id, name: await guild.members.fetch(id).then(m => m.displayName, () => 'Unknown player') })));

async function pickPlayer(interaction) {
  const { customId, user, guild } = interaction;
  const [, id, first] = customId.split(':'); // first: the player from Team 1, 'out' to remove someone from either team, or 'in' to add people
  const open = stillOpen(id);
  if (!open) return interaction.update({ content: SWAP_CLOSED, components: [] });
  if (first === 'in') return interaction.update(whoIsIn(id, SEATS - open.game.teams.flat().length));
  await interaction.deferUpdate(); // looking up names can take longer than Discord's 3-second limit
  const { teams } = open.game;
  if (first === 'out') return interaction.editReply(whoIsOut(id, await Promise.all(teams.map(team => named(guild, team))), await isMod(user.id)));
  const names = await named(guild, teams[first ? 1 : 0]);
  return interaction.editReply(first ? whoLeavesTwo(id, first, names) : whoLeavesOne(id, names));
}

async function takePlace(interaction) {
  const { message, user, guild } = interaction;
  const open = await openGame(interaction);
  if (!open) return;
  const { teams } = open.game;
  if (teams.flat().includes(user.id)) return interaction.reply(quiet("You're already in this game. The person who wants to join has to press this."));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // looking up 8 names can take longer than Discord's 3-second limit
  return interaction.editReply(whoLeft(message.id, await Promise.all(teams.map(team => named(guild, team)))));
}

const describe = (id, request, players) => (request.what ? changeRequest : swapRequest)(id, request, players);

// Posts what someone asks for. asked says what it needs, for the person who asked.
async function postRequest(interaction, id, wanted, asked) {
  const { user, channelId } = interaction;
  const open = stillOpen(id);
  if (!open) return interaction.update({ content: SWAP_CLOSED, components: [] });
  const before = open.requests[user.id];
  if (before && !before.message) return interaction.reply(quiet('Your last request is still being posted. Try again in a few seconds.'));
  const same = before?.out === wanted.out && before?.what === wanted.what;
  const request = { ...wanted, yes: same ? before.yes : wanted.yes };
  open.requests[user.id] = request;
  try {
    await interaction.deferUpdate();
    const players = open.game.teams.flat();
    const channel = await client.channels.fetch(channelId);
    const content = describe(id, request, players);
    // One message per person, because editing it doesn't ping everyone again.
    if (before) await channel.messages.edit(before.message, content);
    request.message = before?.message ?? (await channel.send({ ...content, allowedMentions: { users: players } })).id;
  } catch (error) {
    if (before) open.requests[user.id] = before;
    else delete open.requests[user.id];
    throw error;
  }
  return interaction.editReply({ content: `Your request is in the channel. ${asked}`, components: [] });
}

function askForPlace(interaction) {
  const [, id, out] = interaction.customId.split(':');
  const who = out === EXTRA ? 'one of the players or a Scout mod confirms' : `<@${out}>, a Scout mod or 2 other players confirm`;
  return postRequest(interaction, id, { sub: interaction.user.id, out, yes: [] }, `You're in once ${who}.`);
}

async function askForChange(interaction) {
  const { customId, user } = interaction;
  const [, id, ...rest] = customId.split(':');
  const what = rest.join(':');
  const alone = changes.has(id) && await decidesAlone(user.id, id, what);
  if (!alone || !stillOpen(id)) return postRequest(interaction, id, { by: user.id, what, yes: [user.id] }, 'It happens once more than half the players agree.');
  const say = what === 'discard' ? 'Game discarded. Type /aoe4 to start a new one.' : `<@${whoGoesOut(what)}> is out. The new teams are in the channel.`;
  return changeNow(interaction, id, what, { content: say, components: [] }, { by: user.id });
}

// Leaves one line of the teams and of every other request about them.
const closeGame = (channelId, id, line, request) => Promise.all([
  editPost({ channel: channelId }, id, line),
  ...Object.values(changes.get(id).requests).filter(r => r !== request && r.message)
    .map(r => editPost({ channel: channelId }, r.message, swapClosed()).catch(console.error)),
]);

function discardGame(channelId, id, line, request) {
  const made = madeFor(id, changes.get(id).game.map);
  if (made) Object.assign(state, forget(state, made));
  save();
  return closeGame(channelId, id, line, request);
}

// Posts the new teams. request is what people agreed to, or nothing if someone decided alone. asked and old are what is left of the message with the button and of the old teams.
async function postChange(interaction, id, request, { teams, note, newTeams, asked, old }) {
  const { channelId } = interaction;
  const { game } = changes.get(id);
  continued.add(id); // before the first await, so two requests can't both change the teams
  let next;
  try {
    await interaction.deferUpdate();
    next = await postTeams(channelId, { ...game, teams, note }, newTeams ? 'change' : 'changed');
  } catch (error) {
    continued.delete(id); // the old teams are still there, so let people press it again
    request?.yes.pop();
    throw error;
  }
  // Accounts are matched to players using the teams that were played, so replaced teams have to go.
  const made = madeFor(id, game.map);
  if (made) Object.assign(made, { id: next, teams: withoutUnrated(teams) });
  save();
  await interaction.editReply(asked);
  return closeGame(channelId, id, old, request);
}

// by: who decided it alone.
function changeNow(interaction, id, what, asked, { request, by }) {
  const { game, newTeams } = changes.get(id);
  const old = changeDone(game, what, by);
  if (what === 'discard') {
    continued.add(id);
    return Promise.all([interaction.update(asked), discardGame(interaction.channelId, id, old, request)]);
  }
  const ratings = ratingsNow();
  const teams = what === 'new' ? splitTeams(game.teams.flat(), ratings, game.teams, true)
    : whoGoesOut(what) ? swapTeams(game.teams, ratings, whoGoesOut(what))
    : trade(game.teams, ...what.split(':'));
  return postChange(interaction, id, request, {
    teams, asked, old, note: changeNote(what, isRated(teams.flat(), ratings), by), newTeams: newTeams && what !== 'new',
  });
}

async function agreeToChange(interaction) {
  const { customId, user } = interaction;
  const [, id, by, ...rest] = customId.split(':');
  const what = rest.join(':');
  const alone = changes.has(id) && await decidesAlone(user.id, id, what);
  const open = stillOpen(id);
  if (!open || state.blocked.includes(by)) return interaction.update(swapClosed());
  const request = open.requests[by], players = open.game.teams.flat();
  if (request?.what !== what) return interaction.reply(quiet('This request has just changed. Check what it says, then agree again.'));
  const { say, pass } = agree(request, players, user.id, alone);
  if (say) return interaction.reply(quiet(say));
  if (!pass) return interaction.update(changeRequest(id, request, players));
  return changeNow(interaction, id, what, changeAgreed(request), { request, by: alone ? user.id : undefined });
}

async function confirmPlace(interaction) {
  const { customId, user } = interaction;
  const [, id, sub, out] = customId.split(':');
  const mod = await isMod(user.id);
  const open = stillOpen(id);
  if (!open || state.blocked.includes(sub)) return interaction.update(swapClosed());
  const { game, newTeams, requests } = open;
  const request = requests[sub];
  if (request?.out !== out) return interaction.reply(quiet('This request has just changed. Check who is being replaced, then confirm again.'));
  const players = game.teams.flat();
  const answer = confirmSwap(request, players, user.id, mod);
  if (answer.say) return interaction.reply(quiet(answer.say));
  if (!answer.swap) return interaction.update(swapRequest(id, request, players));

  const ratings = ratingsNow();
  const teams = swapTeams(game.teams, ratings, out, sub);
  return postChange(interaction, id, request, {
    teams, newTeams, note: swapNote(sub, out, isRated(teams.flat(), ratings)), asked: swapConfirmed(request), old: swapDone(game, sub, out),
  });
}

// A mod picked who else is playing.
async function addPlayers(interaction) {
  const { customId, user, users, values } = interaction;
  const id = customId.slice('add:'.length);
  const mod = await isMod(user.id);
  const open = stillOpen(id);
  if (!open) return interaction.update({ content: SWAP_CLOSED, components: [] });
  if (!mod) return interaction.update({ content: "Only Scout's owner and mods can add players.", components: [] });
  const { game, newTeams } = open;
  const players = game.teams.flat();
  const bot = users.find(u => u.bot);
  const say = bot ? `<@${bot.id}> is a bot. Pick someone else.` : checkAdd(players, values, user.id, state.blocked).say;
  if (say) return interaction.update(whoIsIn(id, SEATS - players.length, say));

  const ratings = ratingsNow();
  const teams = swapTeams(game.teams, ratings, EXTRA, ...values);
  return postChange(interaction, id, undefined, {
    teams, newTeams, note: addNote(values, user.id, isRated(teams.flat(), ratings)), old: addDone(game, values, user.id),
    asked: { content: `Added ${values.map(p => `<@${p}>`).join(' ')}. The new teams are in the channel.`, components: [] },
  });
}

// Someone on "Don't rate" isn't linked to their account, so Scout only knows them by their in-game name.
const accountsForProfiles = () => Object.fromEntries(Object.entries(accountsNow()).filter(([, p]) => state.ratings[p] !== null));
const civName = id => civs[id]?.name ?? id.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
const profileNames = {
  who: person => (person.startsWith('account ') ? escapeMarkdown(state.names[person.slice('account '.length)] ?? 'someone') : `<@${person}>`),
  civ: civName,
  civTitle: id => civs[id]?.title ?? `The ${civName(id)} Loyalist`,
};
const historyNow = () => state.history.map(g => ({ ...g, counts: battles.counts?.[g.id] }));
const profilesNow = accounts => makeProfiles(historyNow(), accounts, profileNames, battles.inside);

// Who /profile and /guess are about, or the problem to tell the user.
function whoIsMeant({ options, user, commandName }) {
  const accounts = accountsForProfiles();
  const account = options.getString('name');
  if (account && !Object.hasOwn(state.names, account)) return { problem: 'Pick the in-game name from the list that appears while you type.' };
  const person = account ? accounts[account] ?? `account ${account}` : (options.getUser('player') ?? user).id;
  const who = profileNames.who(person);
  if (!account && !Object.values(accounts).includes(person)) {
    return { problem: `I don't know which AoE4 account is ${who}'s yet. ${who} can link it with /share, or a Scout mod can do it with /skill. Until then, use /${commandName} with the name option and pick their name in AoE4.` };
  }
  return { accounts, person, who };
}

async function avatarOf(person) {
  const user = person.startsWith('account ') ? null : await client.users.fetch(person).catch(() => null);
  return user?.displayAvatarURL({ size: 256 });
}

async function showGuess(interaction) {
  const { accounts, person, who, problem } = whoIsMeant(interaction);
  if (problem) return interaction.reply(quiet(problem));
  const guess = guessOf(person, accounts, readUpload(file('data/guesses.json')), profileNames.who);
  if (!guess) return interaction.reply(quiet(`Scout is still watching ${who}. A guess comes with the next round.`));
  await interaction.deferReply();
  return interaction.editReply(guessCard({ name: who, avatar: await avatarOf(person), ...guess }));
}

async function showProfile(interaction) {
  if (!state.history?.length) return interaction.reply(quiet("I haven't read any custom games yet, so there are no profiles. If Scout just started, try again in a minute."));
  const { accounts, person, who, problem } = whoIsMeant(interaction);
  if (problem) return interaction.reply(quiet(problem));
  const found = profilesNow(accounts)[person];
  if (!found) {
    const games = countGames(state.history, accounts)[person] ?? 0;
    return interaction.reply(quiet(`Profiles start at ${PROFILE_GAMES} team games. ${who} has ${games}, so ${PROFILE_GAMES - games} more to go.`));
  }
  await interaction.deferReply();
  const second = civs[found.civ]?.banner_2 && Math.random() < 0.5 ? '_2' : ''; // a civ with two banners shows either one
  await interaction.editReply({
    ...profileCard({
      name: who, avatar: await avatarOf(person), banner: civs[found.civ]?.[`banner${second}`] ?? "Scout's helmet",
      title: found.title, reason: found.reason, numbers: found.numbers, battles: found.battles, shown: found.facts, next: found.next,
    }),
    files: [{ attachment: bannerPicture(found.civ + second), name: 'banner.webp' }],
  });
  // Your own profile also gets you a bad stat. It never comes with someone else's, not even as a hint.
  if (person === interaction.user.id) {
    const alias = me => Object.keys(accounts).filter(a => accounts[a] === me && state.names[a]).map(a => escapeMarkdown(state.names[a]));
    await interaction.followUp(privateCard('confess', confessionWords(confessionOf(person, historyNow(), accounts, { ...profileNames, alias }, battles.inside)))).catch(console.error);
  }
}

// id is the chapter to show. Without one, or if it has nothing to tell anymore, it's the first.
function lobbyStatsNow(id) {
  const { star, chapters } = lobbyStats(historyNow(), accountsForProfiles(), readUpload(file('data/summaries.json')), { ...profileNames, maps: maps.map(m => m.name) });
  const chapter = chapters.find(c => c.id === id) ?? chapters[0];
  return { star, card: lobbyStatsCard(chapter, chapters.filter(c => c !== chapter), civs[star]?.banner ?? "Scout's helmet") };
}

async function showLobbyStats(interaction) {
  if (!state.history?.some(g => g.teams.flat().length > 2)) return interaction.reply(quiet("I haven't read any team games yet, so there are no stats. If Scout just started, try again in a minute."));
  await interaction.deferReply();
  const { star, card } = lobbyStatsNow();
  return interaction.editReply({ ...card, files: [{ attachment: bannerPicture(star), name: 'banner.webp' }] });
}

// Only knows accounts that were linked on purpose: one that Scout matched by itself could be someone else's, and this card is private.
async function showResolutions(interaction) {
  const { user } = interaction, accounts = knownAccounts();
  if (!Object.values(accounts).includes(user.id)) return interaction.reply(quiet("I don't know your AoE4 account yet. Link it with /share, or ask a Scout mod to do it with /skill."));
  const found = guessOf(user.id, accounts, readUpload(file('data/resolutions.json')), profileNames.who);
  return interaction.reply(found ? privateCard('resolutions', resolutionWords(found)) : quiet("Scout hasn't written your resolutions yet. They come with the next round."));
}

async function showEveryone(interaction) {
  const { customId: kind, message, user } = interaction, words = readPrivate(message);
  await interaction.update(privateCard(kind, words, true)); // first, so two quick presses can't post it twice
  return interaction.followUp(shownCard(kind, user.id, words)).catch(async error => {
    await interaction.editReply(privateCard(kind, words));
    throw error;
  });
}

async function suggestPlayers(interaction) {
  if (!state.history?.length || state.blocked.includes(interaction.user.id)) return interaction.respond([]);
  const typed = interaction.options.getFocused().toLowerCase();
  const accounts = accountsForProfiles();
  const games = countGames(state.history, accounts);
  const person = a => accounts[a] ?? `account ${a}`;
  return interaction.respond([...new Set(state.history.flatMap(g => g.teams.flat()))]
    .filter(a => games[person(a)] >= PROFILE_GAMES && state.names[a]?.toLowerCase().includes(typed))
    .sort((a, b) => games[person(b)] - games[person(a)])
    .slice(0, 25)
    .map(a => ({ name: state.names[a].slice(0, 100), value: String(a) })));
}

async function shareGames(interaction) {
  const { id } = interaction.user;
  if (!player || !key || !state.history) return interaction.reply(quiet("Scout hasn't read any games from AoE4 World yet, so it can't add yours. If it just started, try again in a minute."));
  const share = shares[id];
  if (share) return interaction.reply(shareStatus(state.names[share.account], share.refused));
  if (state.ratings[id] === null) return interaction.reply(quiet(UNRATED));
  return interaction.showModal(shareForm());
}
const UNRATED = 'You\'re set to "Don\'t rate", so Scout doesn\'t keep which account is yours. To share your games, ask a Scout mod to give you a level with /skill first.';

async function saveShare(interaction) {
  const { user: { id }, fields } = interaction;
  const { player: account, key } = readLink(fields.getTextInputValue('link'));
  if (!account || !key) {
    return interaction.reply(quiet("That isn't the whole link, so nothing was saved. Copy it from <https://overlay.aoe4world.com> while you're signed in and **Include custom games** is on, then use /share again."));
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const share = { account, key };
  let games;
  try {
    games = await gamesOf(share, 100, AbortSignal.timeout(180_000));
  } catch (error) {
    return interaction.editReply(isRefused(error) ? "AoE4 World doesn't accept that link, so nothing was saved. Copy a new one from <https://overlay.aoe4world.com> and use /share again."
      : "AoE4 World isn't answering right now, so nothing was saved. Try again in a few minutes.");
  }
  // Checked after reading, because only a working key proves that someone may ask about this account.
  const taken = knownAccounts()[account];
  if (taken && taken !== id) return interaction.editReply("That AoE4 account is linked to someone else, so nothing was saved. If it's yours, ask a Scout mod to link it to you with /skill, then use /share again.");
  if (account === player) return interaction.editReply('Scout already reads the games of that account.');
  if (state.ratings[id] === null) return interaction.editReply(UNRATED);
  const me = games.flatMap(g => g.teams.flat()).find(p => p.player.profile_id === Number(account));
  state.names[account] = me?.player.name ?? state.names[account] ?? `Account ${account}`;
  state.accounts[account] = id;
  shares[id] = share;
  const added = addShared(share, games);
  return interaction.editReply(`Thanks! ${added ? `Scout added ${plural(added, 'game')} it didn't have` : 'Scout already had all your games with this group'}, and your account **${escapeMarkdown(state.names[account])}** is linked. New games are added every hour. To stop, use /share again.`);
}

const showDetails = interaction => (state.history?.length ? interaction.showModal(detailsForm())
  : interaction.reply(quiet("I haven't read any custom games yet. If Scout just started, try again in a minute.")));

async function saveDetails(interaction) {
  const links = readGameLinks(interaction.fields.getTextInputValue('links'));
  if (!links.length) return interaction.reply(quiet('There is no link to a custom game in that, so nothing was saved. Open the game on <https://aoe4world.com> while you\'re signed in. The address of its page has "sig=" in it.'));
  const seen = new Set([...Object.keys(battles.inside ?? {}).map(Number), ...battles.waiting.filter(g => g.sig).map(g => g.id)]);
  const fresh = [...new Map(links.filter(g => !seen.has(g.id)).map(g => [g.id, g])).values()];
  battles.waiting.unshift(...fresh); // someone is curious, so these go first
  saveBattles();
  lookInside().catch(console.error);
  return interaction.reply(quiet(fresh.length ? `Thanks! Scout is looking into ${plural(fresh.length, 'game')} now, at most ${SUMMARIES} an hour. Every player in them can get new stats on /profile.`
    : 'Thanks, but Scout already knows those games. Pick others.'));
}

async function stopSharing(interaction) {
  forgetShare(interaction.user.id);
  return interaction.update({ content: 'Stopped, and your link is deleted. The games Scout already has stay in the profiles, and your account stays linked.', components: [] });
}

function forgetShare(id) {
  delete shares[id];
  saveShares();
}

async function setSkill(interaction) {
  if (!await isMod(interaction.user.id)) return interaction.reply(quiet("Only Scout's owner and mods can use /skill."));
  const id = interaction.options.getUser('player', true).id;
  const level = interaction.options.getInteger('level');
  const account = interaction.options.getString('account');
  if (account && !Object.hasOwn(state.names, account)) {
    return interaction.reply(quiet('Pick the in-game name from the list that appears while you type.'));
  }
  if (level !== null) state.ratings[id] = level || null;
  if (account) state.accounts[account] = id;
  if (state.ratings[id] === null) { // "Don't rate" also means not keeping anything else about them
    for (const a in state.accounts) if (state.accounts[a] === id) delete state.accounts[a];
    forgetShare(id);
    state.made = state.made.map(g => ({ ...g, teams: g.teams.map(team => team.filter(p => p !== id)) }));
  }
  save();

  const dropped = account && state.ratings[id] === null;
  const change = facts([level !== null && Object.keys(LEVELS).find(name => LEVELS[name] === level), account && !dropped && `plays as ${state.names[account]}`]);
  const saved = [
    change ? `Saved for <@${id}>: ${change}.` : !dropped && `Nothing changed. Add a level or an account to save something for <@${id}>.`,
    dropped && `<@${id}> is set to "Don't rate", so I didn't link the account.`,
  ].filter(Boolean).join(' ');

  // Only the bot's owner sees ratings. Mods just hear whether it worked.
  if (interaction.user.id !== await findOwner()) return interaction.reply(quiet(saved));

  const accounts = accountsNow();
  const ratings = ratingsNow();
  const players = [...new Set([...Object.keys(state.ratings), ...Object.values(accounts)])]
    .sort((a, b) => (ratings[b] ?? 0) - (ratings[a] ?? 0))
    .map(p => ({
      id: p,
      rating: state.ratings[p] === null ? null : ratings[p] ?? 5,
      level: Object.keys(LEVELS).find(name => LEVELS[name] === state.ratings[p]),
      names: Object.keys(accounts).filter(a => accounts[a] === p).map(a => state.names[a]),
    }));
  return interaction.reply(ratingList(saved, players, notLinked(accounts, state.played, Date.now()).map(a => state.names[a])));
}

async function setMods(interaction) {
  const me = await findOwner();
  if (interaction.user.id !== me) return interaction.reply(quiet("Only Scout's owner can choose mods."));
  const id = interaction.options.getUser('player')?.id;
  if (id === me) return interaction.reply(quiet("You're Scout's owner, so you can already do everything a mod can."));
  if (id) {
    state.mods = toggle(state.mods, id);
    if (state.mods.includes(id)) state.blocked = state.blocked.filter(p => p !== id);
    save();
  }
  const change = id && (state.mods.includes(id) ? `<@${id}> is now a Scout mod.` : `<@${id}> is no longer a Scout mod.`);
  return interaction.reply(listReply(change, 'Scout mods', state.mods));
}

async function setBlocked(interaction) {
  const { user, options } = interaction;
  if (!await isMod(user.id)) return interaction.reply(quiet("Only Scout's owner and mods can use /block."));
  const id = options.getUser('player')?.id;
  if (id && await isMod(id)) return interaction.reply(quiet(`<@${id}> can't be blocked, because they're Scout's owner or a mod.`));
  if (id) state.blocked = toggle(state.blocked, id);
  const blocked = state.blocked.includes(id);
  if (blocked) forgetShare(id); // they can't stop sharing themselves anymore
  const lobbies = blocked ? Object.entries(state.posts).filter(([, post]) => post.players.includes(id)) : [];
  for (const [, post] of lobbies) removePlayer(post, id, user.id);
  save();
  const change = id && (blocked ? `<@${id}> can't use Scout anymore.` : `<@${id}> can use Scout again.`);
  return Promise.all([
    interaction.reply(listReply(change, 'Blocked', state.blocked)),
    ...lobbies.map(([lobbyId, post]) => showLobby(post, lobbyId)),
  ]);
}

async function suggestAccounts(interaction) {
  if (!await isMod(interaction.user.id)) return interaction.respond([]);
  const typed = interaction.options.getFocused().toLowerCase();
  const games = {};
  for (const a of state.played.flatMap(g => g.teams.flat())) games[a] = (games[a] ?? 0) + 1;
  return interaction.respond(Object.keys(games)
    .filter(a => state.names[a].toLowerCase().includes(typed))
    .sort((a, b) => games[b] - games[a])
    .slice(0, 25)
    .map(a => ({ name: `${state.names[a]} (${plural(games[a], 'game')})`.slice(0, 100), value: a })));
}

function sameVoiceChannel({ guild, user }) {
  const voice = guild.voiceStates.cache;
  const channel = voice.get(user.id)?.channelId;
  return channel ? [...voice.filter(v => v.channelId === channel && !v.member?.user.bot && !state.blocked.includes(v.id)).keys()] : [];
}

const GONE = 'This game has already closed. Start a new one with /aoe4.';

async function press(interaction) {
  const { customId, message, user } = interaction;
  if (customId.startsWith('host:')) return hostPress(interaction);
  if (customId.startsWith('remove:')) return removePress(interaction);
  if (customId.startsWith('left:')) return askForPlace(interaction);
  if (customId.startsWith('pick:')) return pickPlayer(interaction);
  if (customId.startsWith('ask:')) return askForChange(interaction);
  if (customId === 'share:stop') return stopSharing(interaction);
  if (['confess', 'resolutions'].includes(customId)) return showEveryone(interaction);
  if (customId.startsWith('stats:')) return interaction.update(lobbyStatsNow(customId.slice('stats:'.length)).card);
  // Messages from before this layout can't be updated anymore.
  if (!message.flags.has(MessageFlags.IsComponentsV2)) return interaction.reply(quiet(GONE));
  if (customId.startsWith('again:')) return playAgain(interaction);
  if (/^(change|changed|teams):/.test(customId)) return changeGame(interaction); // teams: is the vote button on older messages
  if (customId.startsWith('agree:')) return agreeToChange(interaction);
  if (customId.startsWith('swap:')) return takePlace(interaction);
  if (customId.startsWith('confirm:')) return confirmPlace(interaction);
  if (customId.startsWith('join:')) return joinFromCall(interaction);
  const mod = customId === 'host' && await isMod(user.id);
  const post = state.posts[message.id];
  if (!post) return interaction.reply(quiet(GONE));
  if (customId === 'host') {
    const host = user.id === post.starter;
    return interaction.reply(host || mod ? hostControls(post, message.id, host ? undefined : MOD_HELP, mod) : quiet(onlyHost(post)));
  }

  const before = post.players.length;
  const { say, close } = act(post, user.id, customId, Date.now());
  if (say) return interaction.reply(quiet(say));
  if (close) return Promise.all([interaction.deferUpdate(), closePost(message.id)]);
  save();
  return Promise.all([interaction.update(lobby(post, state.played)), post.players.length !== before && updateCall(post, message.id)]);
}

const editPost = async (post, id, content) => (await client.channels.fetch(post.channel)).messages.edit(id, content);

// Keeps the call for players correct. An admin may have deleted it, and that must not stop the game.
const updateCall = (post, id) =>
  post.call && editPost(post, post.call.message, state.posts[id] ? callMessage(id, post) : callDone()).catch(console.error);

const showLobby = (post, id) => Promise.all([editPost(post, id, lobby(post, state.played)), updateCall(post, id)]);

const CALL_ROLE = 'aoe4'; // the role in the server that a call for players pings, in any mix of capitals

// Returns the role's id, or { say } if a call would ping nobody.
function findCallRole({ guild, appPermissions }) {
  const role = guild.roles.cache.find(r => r.name.toLowerCase() === CALL_ROLE);
  if (!role) return { say: `I can't call anyone, because this server has no role named "${CALL_ROLE}". An admin can add it in Server Settings, under Roles.` };
  if (!role.mentionable && !appPermissions.has(PermissionFlagsBits.MentionEveryone)) {
    return { say: `I'm not allowed to ping <@&${role.id}> yet. An admin has to open Server Settings, Roles, ${role.name}, and turn on "Allow anyone to @mention this role".` };
  }
  return { role: role.id };
}

async function callPlayers(post, id, role) {
  const old = post.call;
  const channel = await client.channels.fetch(post.channel);
  const sent = await channel.send({ ...callMessage(id, { ...post, call: { role } }), allowedMentions: { roles: [role] } });
  post.call = { message: sent.id, role };
  save();
  if (old) await channel.messages.delete(old.message).catch(console.error);
}

async function joinFromCall(interaction) {
  const { customId, user, guildId } = interaction;
  const id = customId.slice('join:'.length);
  const post = state.posts[id];
  if (!post) return interaction.update(callDone());
  const { say, close } = act(post, user.id, 'join', Date.now());
  if (say) return interaction.reply(quiet(say));
  if (close) return Promise.all([interaction.deferUpdate(), closePost(id)]);
  save();
  await Promise.all([interaction.update(callMessage(id, post)), editPost(post, id, lobby(post, state.played))]);
  return interaction.followUp(quiet(`You're in. Vote for a map here: https://discord.com/channels/${guildId}/${post.channel}/${id}`));
}

const NOT_MOD = "Only Scout's owner and mods can remove players.";

async function removePress(interaction) {
  const { customId, user } = interaction;
  const [, id, who] = customId.split(':');
  const mod = await isMod(user.id);
  const post = state.posts[id];
  if (!post) return interaction.update({ content: GONE, components: [] });
  if (!mod) return interaction.update({ content: NOT_MOD, components: [] });
  if (!post.players.includes(who)) return interaction.update(hostControls(post, id, `<@${who}> has already left.`, mod));
  removePlayer(post, who, user.id);
  save();
  return Promise.all([interaction.update(hostControls(post, id, `Removed <@${who}>.`, mod)), showLobby(post, id)]);
}

// The host's buttons are in a private message, so the lobby has to be edited separately.
async function hostPress(interaction) {
  const [, action, id] = interaction.customId.split(':');
  const { user, guild } = interaction;
  const mod = await isMod(user.id);
  const post = state.posts[id];
  if (!post) return interaction.update({ content: GONE, components: [] });
  const host = mod ? post.starter : user.id; // mods can do everything the host can

  if (action === 'remove') {
    if (!mod) return interaction.update(hostControls(post, id, NOT_MOD));
    await interaction.deferUpdate(); // looking up names can take longer than Discord's 3-second limit
    return interaction.editReply(whoGoes(id, await named(guild, post.players)));
  }
  if (action === 'call') {
    const lastCall = state.calledAt;
    const { role, say: noRole } = findCallRole(interaction);
    const say = host === post.starter ? checkCall(post, lastCall, Date.now()).say ?? noRole : onlyHost(post);
    if (say) return interaction.update(hostControls(post, id, say, mod));
    state.calledAt = Date.now(); // before the first await, so two presses can't both call
    return Promise.all([
      interaction.update(hostControls(post, id, `Called <@&${role}>.`, mod)),
      callPlayers(post, id, role).catch(error => {
        state.calledAt = lastCall;
        throw error;
      }),
    ]);
  }

  const before = post.players.length;
  const { say, close, cancel } = action === 'voice'
    ? joinAll(post, host, sameVoiceChannel(interaction), Date.now())
    : act(post, host, action, Date.now());
  if (say) return interaction.update(hostControls(post, id, say, mod));
  if (close) return Promise.all([interaction.update({ content: 'The vote is closed. Your teams are in the channel.', components: [] }), closePost(id)]);
  if (cancel) delete state.posts[id];
  save();
  return Promise.all([
    interaction.update(cancel ? { content: 'Game cancelled.', components: [] }
      : hostControls(post, id, `Added ${plural(post.players.length - before, 'player')} from your voice channel.`, mod)),
    editPost(post, id, cancel ? lobbyCancelled(user.id) : lobby(post, state.played)),
    updateCall(post, id),
  ]);
}

// shortcut: if Discord is unreachable right now the result is only logged, add a retry if that happens in practice
async function closePost(id) {
  const post = state.posts[id];
  const map = pickWinner(post);
  const ratings = ratingsNow();
  const teams = splitTeams(post.players, ratings, state.made.at(-1)?.teams);
  // Removed before the first await, so a click and the countdown can't both close it.
  delete state.posts[id];
  state.recent = restMap(state.recent, map.name);
  const made = { at: Date.now(), map: map.name, teams: withoutUnrated(teams), host: post.starter };
  state.made = [...state.made, made].slice(-200);
  save();
  console.log(`${teams.map(team => team.length).join('v')} on ${map.name}`);

  await Promise.all([editPost(post, id, lobbyClosed()).catch(console.error), updateCall(post, id)]);
  // A new message, because Discord doesn't ping people when a message is edited.
  const note = isRated(post.players, ratings) && 'Balanced teams';
  made.id = await postTeams(post.channel, { map, why: why(post, map), teams, note });
  save();
}

// Discord only shows icons that belong to the bot, so the first start uploads them. Messages work without icons too.
// shortcut: goes by name only, so a redrawn icon needs a new name
async function loadIcons() {
  const uploaded = await client.application.emojis.fetch();
  for (const name in icons) {
    const icon = uploaded.find(e => e.name === name) ?? await client.application.emojis.create({ name, attachment: iconFile(name) });
    icons[name] = icon.id;
  }
}

async function sayItFailed(interaction) {
  if (!interaction.isRepliable()) return;
  const message = quiet('Something went wrong and that may not have worked. Try again in a few seconds.');
  await (interaction.deferred || interaction.replied ? interaction.followUp(message) : interaction.reply(message));
}

const sayBlocked = interaction => interaction.reply(quiet("A Scout mod blocked you from using Scout. Ask them if you think that's a mistake."));

const register = guild => guild.commands.set([command, profileCommand, guessCommand, resolutionsCommand, statsCommand, shareCommand, ...(SUMMARIES ? [detailsCommand] : []), skillCommand, modsCommand, blockCommand]).catch(console.error);

client.on(Events.GuildCreate, register);
client.on(Events.Error, console.error);
client.on(Events.InteractionCreate, interaction => {
  const commands = { aoe4: startPost, profile: showProfile, guess: showGuess, resolutions: showResolutions, lobbystats: showLobbyStats, share: shareGames, details: showDetails, skill: setSkill, mods: setMods, block: setBlocked };
  const handler = interaction.isAutocomplete() ? (interaction.commandName === 'skill' ? suggestAccounts : suggestPlayers)
    : state.blocked.includes(interaction.user.id) ? sayBlocked
    : interaction.isChatInputCommand() ? commands[interaction.commandName]
    : interaction.isModalSubmit() ? (interaction.customId === 'details' ? saveDetails : saveShare)
    : interaction.isButton() ? press
    : interaction.isUserSelectMenu() ? addPlayers : null;
  handler?.(interaction).catch(error => {
    console.error(error);
    return sayItFailed(interaction);
  }).catch(console.error);
});

client.once(Events.ClientReady, () => {
  client.guilds.cache.forEach(register);
  loadIcons().catch(error => console.error(`Couldn't load the icons: ${error.message}`));
  console.log(`${client.user.tag} is online. Keep this window open.`);
  if (!player || !key) console.log('AOE4WORLD_LINK is missing or incomplete, so Scout only learns from /skill.');
  const readAll = () => readNewGames().then(readSharedGames).then(readBattles).catch(console.error).then(lookInside).catch(console.error);
  readAll();
  setInterval(readAll, 3_600_000); // so /skill knows new names before the first game of the evening
  if (!client.guilds.cache.size) {
    console.log('Add it to your server with this link:');
    console.log(client.generateInvite({ scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands], permissions: NEEDS }));
  }
  // One timer for every countdown, so they also survive a restart.
  setInterval(() => {
    for (const [id, post] of Object.entries(state.posts)) {
      if (post.closesAt <= Date.now()) closePost(id).catch(console.error);
    }
  }, 1000);
});

client.login(process.env.DISCORD_TOKEN);
