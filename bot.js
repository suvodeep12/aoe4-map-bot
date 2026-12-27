import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  ActivityType, Client, Events, GatewayIntentBits, MessageFlags, OAuth2Scopes, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import {
  act, checkCall, confirmSwap, drawMaps, EXTRA, extraOver, isFull, joinAll, newPost, onlyHost, pickWinner, removePlayer, restMap, splitTeams, stillHere,
  swapOver, swapTeams, voteNewTeams,
} from './game.js';
import {
  callDone, callMessage, facts, hostControls, icons, listReply, lobby, lobbyCancelled, lobbyClosed, lobbyFiles, MOD_HELP, plural, quiet,
  ratingList, readResult, result, resultFiles, SWAP_CLOSED, swapClosed, swapConfirmed, swapDone, swapNote, swapRequest, teamsChanged, whoGoes,
  whoLeft, why,
} from './messages.js';
import { iconFile } from './pictures.js';
import { currentRatings, isRated, readGames, whoIsWho, withoutLevel } from './ratings.js';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const maps = JSON.parse(readFileSync(file('maps.json'), 'utf8'));

// shortcut: one shared history, split it per server if the bot ever joins a second one
const state = {
  recent: [], // names of the maps that are resting
  posts: {}, // open posts, by message
  ratings: {}, // levels set with /skill, by player
  accounts: {}, // AoE4 accounts linked with /skill, and the player each belongs to
  names: {}, // in-game name of every account seen in a custom game
  made: [], // teams Scout posted, to work out who owns which account
  played: [], // my custom games, oldest first
  calledAt: 0, // when Scout last called for players
  mods: [], // people the owner chose with /mods
  blocked: [], // people who can't use Scout
  ...(existsSync(file('data/state.json')) && JSON.parse(readFileSync(file('data/state.json'), 'utf8'))),
};

// The link from overlay.aoe4world.com holds my player number and private key, so never log it.
const link = URL.parse(process.env.AOE4WORLD_LINK ?? '');
const player = link?.pathname.match(/\/profile\/(\d+)/)?.[1];
const key = link?.searchParams.get('apiKey');

// Its own folder, so a host can attach storage there that survives redeploys.
mkdirSync(file('data'), { recursive: true });

function save() {
  writeFileSync(file('data/state.json.tmp'), JSON.stringify(state));
  renameSync(file('data/state.json.tmp'), file('data/state.json'));
}

const NEEDS = [
  PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles,
];

const command = new SlashCommandBuilder()
  .setName('aoe4')
  .setDescription('Start an AoE4 game for up to 8 players: join, vote for a map, get teams');

const LEVELS = {
  'Far stronger, like 3 average players': 15, 'Much stronger, like 2 average players': 10, Stronger: 7, Average: 5, Weaker: 3, "Don't rate": 0,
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

// Reads my new custom games. If AoE4 World is slow or down, Scout carries on with what it knows.
async function readNewGames() {
  if (!player || !key) return;
  try {
    await findOwner();
    const signal = AbortSignal.timeout(60_000);
    const ask = async path => {
      const response = await fetch(`https://aoe4world.com/api/v0/${path}`, { headers: { 'User-Agent': 'aoe4-map-bot' }, signal });
      if (!response.ok) throw new Error(`AoE4 World answered ${response.status}`);
      return response.json();
    };
    // Look back 3 hours further than the last game, because results can arrive late.
    const since = state.since && new Date(state.since - 3 * 3_600_000).toISOString();
    const games = [];
    for (let page = 1; page <= 12; page++) { // 50 games a page, so the first run reads the last 600
      const query = new URLSearchParams({ api_key: key, limit: 50, page, ...(since && { since }) });
      const found = (await ask(`players/${player}/games?${query}`)).games;
      games.push(...found);
      if (found.length < 50) break;
    }
    const known = new Set(state.played.map(g => g.id));
    const fresh = readGames(games).filter(g => !known.has(g.id)).sort((a, b) => a.at - b.at);
    const regulars = new Set(fresh.flatMap(g => g.teams.flat()));
    for (const { player: p } of games.flatMap(g => g.teams.flat())) if (regulars.has(p.profile_id)) state.names[p.profile_id] = p.name;
    for (const g of fresh) if (maps.some(m => m.name === g.map)) state.recent = restMap(state.recent, g.map);
    state.played = [...state.played, ...fresh].slice(-1000);
    state.since = Math.max(state.since ?? 0, ...games.filter(g => g.duration).map(g => Date.parse(g.started_at)));
    save();
    console.log(`Read ${fresh.length} new custom games, ${state.played.length} in total`);
    // People rename themselves between games too, so look up everyone's name, 50 at a time.
    // shortcut: finds only people who have played ranked team games, the rest update after their next custom game
    const accounts = Object.keys(state.names);
    for (let i = 0; i < accounts.length; i += 50) {
      const { players } = await ask(`leaderboards/rm_team?profile_id=${accounts.slice(i, i + 50)}`);
      for (const p of players) state.names[p.profile_id] = p.name;
    }
    save();
  } catch (error) {
    console.error(`Couldn't read new games: ${error.message}`);
  }
}

const accountsNow = () => whoIsWho(state.made, state.played, { ...(owner && player && { [player]: owner }), ...state.accounts });

async function offerMaps() {
  await Promise.race([readNewGames(), wait(5_000)]); // a slow site delays a game by 5 seconds at most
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

const continued = new Set(); // result messages that were followed by a next game or by new teams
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
  await interaction.editReply(result(last, null));
  await showHostControls(interaction, post, next.id);
}

const ratingsNow = () => currentRatings(state.ratings, accountsNow(), state.played);
const withoutUnrated = teams => teams.map(team => team.filter(p => state.ratings[p] !== null));

// votes: leave it out when the vote for new teams is over.
async function postTeams(channelId, game, votes) {
  const channel = await client.channels.fetch(channelId);
  // Pings everyone it names: the players, and after a swap the one who left.
  await channel.send({ ...result(game, votes), files: resultFiles(game.map), allowedMentions: { parse: ['users'] } });
}

// Accounts are matched to players using the teams that were played, so replaced teams have to go.
function saveNewTeams(map, teams) {
  const made = state.made.findLast(g => g.map === map.name);
  if (made) made.teams = withoutUnrated(teams);
  save();
}

// shortcut: votes are only in memory, so a restart during a vote means pressing again
const newTeamVotes = new Map(); // who voted, by result message

async function newTeams(interaction) {
  const { message, user, channelId } = interaction;
  if (continued.has(message.id)) return interaction.reply(quiet(MOVED_ON));
  const game = readResult(interaction, maps);
  const { map, teams: rejected } = game;
  const players = rejected.flat();
  if (!newTeamVotes.has(message.id)) newTeamVotes.set(message.id, new Set());
  const voters = newTeamVotes.get(message.id);
  const vote = voteNewTeams(players, voters, user.id, message.createdTimestamp, Date.now());
  if (vote.final) {
    await interaction.update(result(game)); // takes the button away
    return interaction.followUp(quiet(vote.say));
  }
  if (vote.say) return interaction.reply(quiet(vote.say));
  if (!vote.change) return interaction.update(result(game, voters.size));

  continued.add(message.id); // so a swap can't change the old teams at the same time
  const ratings = ratingsNow();
  const teams = splitTeams(players, ratings, rejected, true);
  saveNewTeams(map, teams);
  await interaction.update(teamsChanged(game)).catch(error => {
    continued.delete(message.id); // "Next game" is still there, so let people press it
    throw error;
  });
  return postTeams(channelId, { ...game, teams, note: isRated(players, ratings) ? 'Balanced teams, changed by group vote' : 'Teams changed by group vote' });
}

// shortcut: requests are only in memory, so after a restart people have to ask again
const swaps = new Map(); // the game, and who asked to take whose place, by result message

// Buttons can't show mentions, so they need real names.
const named = (guild, ids) => Promise.all(ids.map(async id =>
  ({ id, name: await guild.members.fetch(id).then(m => m.displayName, () => 'Unknown player') })));

async function takePlace(interaction) {
  const { message, user, guild } = interaction;
  if (continued.has(message.id)) return interaction.reply(quiet(MOVED_ON));
  const game = readResult(interaction, maps);
  if (game.teams.flat().includes(user.id)) return interaction.reply(quiet("You're already in this game. The person who wants to join has to press this."));
  if (swapOver(message.createdTimestamp, Date.now())) {
    await interaction.update(result(game, undefined, false)); // takes the button away
    return interaction.followUp(quiet('Players can be swapped until 20 minutes after the teams are posted. Use "Next game" to play again.'));
  }
  if (!swaps.has(message.id)) {
    // 4 players never had that button, but a fifth can make it useful.
    const votable = game.teams.flat().length <= 4 || Boolean(message.resolveComponent(`teams:${game.size}:${game.map.name}`));
    swaps.set(message.id, { game, votable, posted: message.createdTimestamp, requests: {} });
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // looking up 8 names can take longer than Discord's 3-second limit
  const extra = !extraOver(game.teams.flat(), message.createdTimestamp, Date.now());
  return interaction.editReply(whoLeft(message.id, await Promise.all(game.teams.map(team => named(guild, team))), extra));
}

const openSwap = (id, out) => {
  const swap = swaps.get(id);
  if (!swap || continued.has(id)) return null;
  const over = out === EXTRA ? extraOver(swap.game.teams.flat(), swap.posted, Date.now()) : swapOver(swap.posted, Date.now());
  return over ? null : swap;
};

async function askForPlace(interaction) {
  const { customId, user, channelId } = interaction;
  const [, id, out] = customId.split(':');
  const swap = openSwap(id, out);
  if (!swap) return interaction.update({ content: SWAP_CLOSED, components: [] });
  const before = swap.requests[user.id];
  if (before && !before.message) return interaction.reply(quiet('Your last request is still being posted. Try again in a few seconds.'));
  const request = { sub: user.id, out, yes: before?.out === out ? before.yes : [] };
  swap.requests[user.id] = request;
  try {
    await interaction.deferUpdate();
    const players = swap.game.teams.flat();
    const channel = await client.channels.fetch(channelId);
    const content = swapRequest(id, request, players);
    // One message per person, because editing it doesn't ping everyone again.
    if (before) await channel.messages.edit(before.message, content);
    request.message = before?.message ?? (await channel.send({ ...content, allowedMentions: { users: players } })).id;
  } catch (error) {
    if (before) swap.requests[user.id] = before;
    else delete swap.requests[user.id];
    throw error;
  }
  const who = out === EXTRA ? 'one of the players or a Scout mod confirms' : `<@${out}>, a Scout mod or 2 other players confirm`;
  return interaction.editReply({ content: `Your request is in the channel. You're in once ${who}.`, components: [] });
}

async function confirmPlace(interaction) {
  const { customId, user, channelId } = interaction;
  const [, id, sub, out] = customId.split(':');
  const mod = await isMod(user.id);
  const swap = openSwap(id, out);
  if (!swap || state.blocked.includes(sub)) return interaction.update(swapClosed());
  const { game, votable, requests } = swap;
  const request = requests[sub];
  if (request?.out !== out) return interaction.reply(quiet('This request has just changed. Check who is being replaced, then confirm again.'));
  const players = game.teams.flat();
  const answer = confirmSwap(request, players, user.id, mod);
  if (answer.say) return interaction.reply(quiet(answer.say));
  if (!answer.swap) return interaction.update(swapRequest(id, request, players));

  continued.add(id);
  const ratings = ratingsNow();
  const teams = swapTeams(game.teams, ratings, out, sub);
  try {
    await interaction.deferUpdate();
    await postTeams(channelId, { ...game, teams, note: swapNote(sub, out, isRated(teams.flat(), ratings)) }, votable ? 0 : undefined);
  } catch (error) {
    continued.delete(id); // the old teams are still there, so let people press it again
    request.yes.pop();
    throw error;
  }
  saveNewTeams(game.map, teams);
  await interaction.editReply(swapConfirmed(request));
  return editPost({ channel: channelId }, id, swapDone(game, sub, out));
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
  const noLevel = withoutLevel(state.ratings, accounts, state.played, Date.now()).map(({ player, account }) => ({ player, name: state.names[account] }));
  return interaction.reply(ratingList(saved, players, noLevel));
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
  // Messages from before this layout can't be updated anymore.
  if (!message.flags.has(MessageFlags.IsComponentsV2)) return interaction.reply(quiet(GONE));
  if (customId.startsWith('again:')) return playAgain(interaction);
  if (customId.startsWith('teams:')) return newTeams(interaction);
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
  state.made = [...state.made, { at: Date.now(), map: map.name, teams: withoutUnrated(teams) }].slice(-200);
  save();
  console.log(`${teams.map(team => team.length).join('v')} on ${map.name}`);

  await Promise.all([editPost(post, id, lobbyClosed()).catch(console.error), updateCall(post, id)]);
  // A new message, because Discord doesn't ping people when a message is edited.
  const note = isRated(post.players, ratings) && 'Balanced teams';
  await postTeams(post.channel, { map, why: why(post, map), teams, note }, 0);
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

const register = guild => guild.commands.set([command, skillCommand, modsCommand, blockCommand]).catch(console.error);

client.on(Events.GuildCreate, register);
client.on(Events.Error, console.error);
client.on(Events.InteractionCreate, interaction => {
  const commands = { aoe4: startPost, skill: setSkill, mods: setMods, block: setBlocked };
  const handler = interaction.isAutocomplete() ? suggestAccounts
    : state.blocked.includes(interaction.user.id) ? sayBlocked
    : interaction.isChatInputCommand() ? commands[interaction.commandName]
    : interaction.isButton() ? press : null;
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
  readNewGames();
  setInterval(readNewGames, 3_600_000); // so /skill knows new names before the first game of the evening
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
