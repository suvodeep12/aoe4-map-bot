import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, EmbedBuilder, Events,
  GatewayIntentBits, MessageFlags, OAuth2Scopes, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import {
  act, countVotes, drawMaps, isFull, joinAll, newPost, pickWinner, restMap, splitTeams, voteNewTeams, votesNeeded,
} from './game.js';
import { currentRatings, isRated, readGames, whoIsWho } from './ratings.js';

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
  .setDescription('Start an AoE4 game: join, vote for a map, get teams')
  .addIntegerOption(o => o.setName('size').setDescription('Game size').setRequired(true)
    .addChoices({ name: '2v2', value: 2 }, { name: '3v3', value: 3 }, { name: '4v4', value: 4 }));

const LEVELS = { 'Much stronger': 10, Stronger: 7, Average: 5, Weaker: 3, "Don't rate": 0 };

const skillCommand = new SlashCommandBuilder()
  .setName('skill')
  .setDescription('Help Scout balance teams. Only you see the reply')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption(o => o.setName('player').setDescription('Who this is about').setRequired(true))
  .addIntegerOption(o => o.setName('level').setDescription('How strong they are today, compared with your group')
    .addChoices(Object.entries(LEVELS).map(([name, value]) => ({ name, value }))))
  .addStringOption(o => o.setName('account').setDescription('Their name in AoE4. Repeat for a second account')
    .setAutocomplete(true));

const mention = players => players.map(p => `<@${p}>`).join(' ');
const mentioned = text => Array.from(text.matchAll(/<@(\d+)>/g), m => m[1]);
const title = post => `**AoE4 ${post.size}v${post.size}**`;

// Pictures and lengths are optional, so a map can be added to maps.json by name alone.
function mapCards(list, size) {
  return {
    embeds: list.map(m => {
      const card = new EmbedBuilder().setTitle(m.name);
      const last = state.played.findLast(g => g.map === m.name);
      const details = [
        m.minutes && `Usually about ${m.minutes[size]} minutes`,
        last && `Last played <t:${Math.round(last.at / 1000)}:R>`,
        !last && state.played.length > 0 && `Not played in your last ${state.played.length} games`,
      ].filter(Boolean);
      if (details.length) card.setDescription(details.join('\n'));
      if (m.image) card.setThumbnail(`attachment://${m.image}`);
      return card;
    }),
    files: list.filter(m => m.image).map(m => ({ attachment: file(`maps/${m.image}`), name: m.image })),
  };
}

const button = (id, label, style) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);

function render(post) {
  const votes = countVotes(post);
  return {
    content: [
      `${title(post)} · ${post.players.length} of ${post.size * 2} in`,
      mention(post.players),
      post.closesAt
        ? `Lobby full. Vote closes <t:${Math.ceil(post.closesAt / 1000)}:R>`
        : 'Join, then vote for the map:',
    ].filter(Boolean).join('\n'),
    components: [
      new ActionRowBuilder().addComponents(
        button('join', 'Join', ButtonStyle.Success),
        button('leave', 'Leave', ButtonStyle.Secondary),
        button('voice', 'Add voice channel', ButtonStyle.Secondary),
        button('start', 'Start now', ButtonStyle.Primary),
        button('cancel', 'Cancel', ButtonStyle.Danger),
      ),
      new ActionRowBuilder().addComponents(
        post.maps.map((m, i) => button(`vote:${i}`, `${m.name} · ${votes[i]}`, ButtonStyle.Secondary)),
      ),
    ],
    allowedMentions: { parse: [] },
  };
}

const quiet = content => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });

let owner; // the Discord account the link belongs to, which is whoever created the bot
const findOwner = async () => owner ??= await client.application.fetch().then(app => app.owner.ownerId ?? app.owner.id);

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

async function startPost(interaction) {
  if (!interaction.appPermissions.has(NEEDS)) {
    return interaction.reply(quiet('I need View Channel, Send Messages, Embed Links and Attach Files in this channel.'));
  }
  await interaction.deferReply(); // uploading 3 pictures can take longer than Discord's 3-second limit
  const size = interaction.options.getInteger('size', true);
  const post = newPost(interaction.user.id, size, await offerMaps(), interaction.channelId);
  const message = await interaction.editReply({ ...render(post), ...mapCards(post.maps, size) });
  state.posts[message.id] = post;
  save();
}

const continued = new Set(); // result messages whose next game was already started

async function playAgain(interaction) {
  const { message, user, channelId } = interaction;
  const players = mentioned(message.content);
  if (!players.includes(user.id)) return interaction.reply(quiet('Only players from this game can start the next one.'));
  if (continued.has(message.id)) return interaction.reply(quiet('The next game has already been started.'));
  continued.add(message.id);
  await interaction.update({ components: [] });
  const size = Number(interaction.customId.slice('again:'.length));
  const post = newPost(user.id, size, await offerMaps(), channelId, players);
  if (isFull(post)) post.closesAt = Date.now() + 60_000; // longer than usual, people may still be in the last game's lobby
  const channel = await client.channels.fetch(channelId);
  const next = await channel.send({ ...render(post), ...mapCards(post.maps, size), allowedMentions: { users: players } });
  state.posts[next.id] = post;
  save();
}

const ratingsNow = () => currentRatings(state.ratings, accountsNow(), state.played);
const withoutUnrated = teams => teams.map(team => team.filter(p => state.ratings[p] !== null));

function teamButtons(size, players, votes) {
  const buttons = [button(`again:${size}`, 'Next game, same players', ButtonStyle.Primary)];
  // With 4 players there are only 3 splits, and the other two are clearly less fair.
  if (votes !== undefined && players.length > 4) {
    buttons.push(button(`teams:${size}`, `New teams · ${votes} of ${votesNeeded(players)}`, ButtonStyle.Secondary));
  }
  return [new ActionRowBuilder().addComponents(buttons)];
}

// votes: leave it out when the teams are final.
async function postTeams(channelId, map, size, teams, note, votes) {
  const players = teams.flat();
  const channel = await client.channels.fetch(channelId);
  await channel.send({
    content: `**Map: ${map.name}**${note}\nTeam 1: ${mention(teams[0])}\nTeam 2: ${mention(teams[1])}`,
    ...mapCards([map], size),
    components: teamButtons(size, players, votes),
    allowedMentions: { users: players },
  });
}

// shortcut: votes are only in memory, so a restart during a vote means pressing again
const newTeamVotes = new Map(); // who voted, by result message

async function newTeams(interaction) {
  const { message, user, channelId } = interaction;
  const size = Number(interaction.customId.slice('teams:'.length));
  const [heading, ...lines] = message.content.split('\n');
  const rejected = lines.map(mentioned);
  const players = rejected.flat();
  if (!newTeamVotes.has(message.id)) newTeamVotes.set(message.id, new Set());
  const voters = newTeamVotes.get(message.id);
  const result = voteNewTeams(players, voters, user.id, message.createdTimestamp, Date.now());
  if (result.say) return interaction.reply(quiet(result.say));
  if (!result.change) return interaction.update({ components: teamButtons(size, players, voters.size) });

  const name = heading.match(/\*\*Map: (.+?)\*\*/)[1];
  const map = maps.find(m => m.name === name) ?? { name };
  const ratings = ratingsNow();
  const teams = splitTeams(players, ratings, rejected, true);
  // Accounts are matched to players using the teams that were played, so replace the rejected ones.
  const made = state.made.findLast(g => g.map === name);
  if (made) made.teams = withoutUnrated(teams);
  save();
  await interaction.update({ content: `**Map: ${name}** · teams changed by group vote, see below`, components: [] });
  return postTeams(channelId, map, size, teams, `${isRated(players, ratings) ? ' · balanced teams,' : ' ·'} changed by group vote`);
}

// shortcut: one embed fits about 45 players, split the list if the group gets that big
async function setSkill(interaction) {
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

  // Only the bot's owner sees ratings. Anyone else with Manage Server just hears whether it worked.
  if (interaction.user.id !== await findOwner()) {
    return interaction.reply(quiet(account && state.ratings[id] === null
      ? `<@${id}> is set to "Don't rate", so I didn't link the account.`
      : `Saved for <@${id}>.`));
  }

  const accounts = accountsNow();
  const ratings = ratingsNow();
  const list = [...new Set([...Object.keys(state.ratings), ...Object.values(accounts)])]
    .sort((a, b) => (ratings[b] ?? 0) - (ratings[a] ?? 0))
    .map(p => {
      if (state.ratings[p] === null) return `<@${p}> · not rated`;
      const names = Object.keys(accounts).filter(a => accounts[a] === p).map(a => state.names[a]);
      const set = Object.keys(LEVELS).find(name => LEVELS[name] === state.ratings[p]);
      return [`<@${p}> · ${(ratings[p] ?? 5).toFixed(1)}`, set && `you said ${set}`, names.length && `plays as ${names.join(', ')}`]
        .filter(Boolean).join(' · ');
    });
  return interaction.reply({
    ...quiet('Saved. Anyone not listed counts as 5.0.'),
    embeds: [new EmbedBuilder().setDescription(list.join('\n').slice(0, 4096) || 'Nobody yet')],
  });
}

async function suggestAccounts(interaction) {
  const typed = interaction.options.getFocused().toLowerCase();
  const games = {};
  for (const a of state.played.flatMap(g => g.teams.flat())) games[a] = (games[a] ?? 0) + 1;
  return interaction.respond(Object.keys(games)
    .filter(a => state.names[a].toLowerCase().includes(typed))
    .sort((a, b) => games[b] - games[a])
    .slice(0, 25)
    .map(a => ({ name: `${state.names[a]} (${games[a]} games)`.slice(0, 100), value: a })));
}

function sameVoiceChannel({ guild, user }) {
  const voice = guild.voiceStates.cache;
  const channel = voice.get(user.id)?.channelId;
  return channel ? [...voice.filter(v => v.channelId === channel && !v.member?.user.bot).keys()] : [];
}

async function press(interaction) {
  if (interaction.customId.startsWith('again:')) return playAgain(interaction);
  if (interaction.customId.startsWith('teams:')) return newTeams(interaction);
  const id = interaction.message.id;
  const post = state.posts[id];
  if (!post) return interaction.reply(quiet('This game has already closed.'));

  const result = interaction.customId === 'voice'
    ? joinAll(post, interaction.user.id, sameVoiceChannel(interaction), Date.now())
    : act(post, interaction.user.id, interaction.customId, Date.now());
  if (result.say) return interaction.reply(quiet(result.say));
  if (result.close) return Promise.all([interaction.deferUpdate(), closePost(id)]);
  if (result.cancel) {
    delete state.posts[id];
    save();
    return interaction.update({ content: `${title(post)} · cancelled`, components: [] });
  }
  save();
  return interaction.update(render(post));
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
  console.log(`${post.size}v${post.size} on ${map.name}`);

  const channel = await client.channels.fetch(post.channel);
  await channel.messages
    .edit(id, { content: `${title(post)} · vote closed, playing **${map.name}**`, components: [] })
    .catch(console.error);
  // A new message, because Discord doesn't ping people when a message is edited.
  await postTeams(post.channel, map, post.size, teams, isRated(post.players, ratings) ? ' · balanced teams' : '', 0);
}

const register = guild => guild.commands.set([command, skillCommand]).catch(console.error);

client.on(Events.GuildCreate, register);
client.on(Events.Error, console.error);
client.on(Events.InteractionCreate, interaction => {
  const commands = { aoe4: startPost, skill: setSkill };
  const handler = interaction.isAutocomplete() ? suggestAccounts
    : interaction.isChatInputCommand() ? commands[interaction.commandName]
    : interaction.isButton() ? press : null;
  handler?.(interaction).catch(console.error);
});

client.once(Events.ClientReady, () => {
  client.guilds.cache.forEach(register);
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
