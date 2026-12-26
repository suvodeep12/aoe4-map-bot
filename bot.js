import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, EmbedBuilder, Events,
  GatewayIntentBits, MessageFlags, OAuth2Scopes, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import { act, countVotes, drawMaps, isRated, newPost, pickWinner, splitTeams, RESTING_GAMES } from './game.js';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const maps = JSON.parse(readFileSync(file('maps.json'), 'utf8'));

// shortcut: one shared map history, split it per server if the bot ever joins a second one
const state = existsSync(file('data/state.json'))
  ? JSON.parse(readFileSync(file('data/state.json'), 'utf8'))
  : { recent: [], posts: {} };
state.ratings ??= {}; // files saved before ratings existed don't have it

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

const skillCommand = new SlashCommandBuilder()
  .setName('skill')
  .setDescription('Set how strong a player is today, for balanced teams. Only you see the reply')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addUserOption(o => o.setName('player').setDescription('Who to rate').setRequired(true))
  .addIntegerOption(o => o.setName('level').setDescription('Compared with your group').setRequired(true)
    .addChoices(
      { name: 'Much stronger', value: 10 }, { name: 'Stronger', value: 7 }, { name: 'Average', value: 5 },
      { name: 'Weaker', value: 3 }, { name: "Don't rate", value: 0 },
    ));

const mention = players => players.map(p => `<@${p}>`).join(' ');
const title = post => `**AoE4 ${post.size}v${post.size}**`;

// Pictures and lengths are optional, so a map can be added to maps.json by name alone.
function mapCards(list, size) {
  return {
    embeds: list.map(m => {
      const card = new EmbedBuilder().setTitle(m.name);
      if (m.minutes) card.setDescription(`Usually about ${m.minutes[size]} minutes`);
      if (m.image) card.setThumbnail(`attachment://${m.image}`);
      return card;
    }),
    files: list.filter(m => m.image).map(m => ({ attachment: file(`maps/${m.image}`), name: m.image })),
  };
}

function render(post) {
  const button = (id, label, style) =>
    new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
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

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

async function startPost(interaction) {
  if (!interaction.appPermissions.has(NEEDS)) {
    return interaction.reply(quiet('I need View Channel, Send Messages, Embed Links and Attach Files in this channel.'));
  }
  await interaction.deferReply(); // uploading 3 pictures can take longer than Discord's 3-second limit
  const size = interaction.options.getInteger('size', true);
  const post = newPost(interaction.user.id, size, drawMaps(maps, state.recent), interaction.channelId);
  const message = await interaction.editReply({ ...render(post), ...mapCards(post.maps, size) });
  state.posts[message.id] = post;
  save();
}

// shortcut: the list fits about 50 players in one Discord message, split it if the group gets that big
async function setSkill(interaction) {
  state.ratings[interaction.options.getUser('player', true).id] = interaction.options.getInteger('level', true) || null;
  save();
  const list = Object.entries(state.ratings).sort((a, b) => b[1] - a[1])
    .map(([id, rating]) => `<@${id}> · ${rating ?? 'not rated'}`);
  return interaction.reply(quiet(`Saved. Everyone else is average (5).\n${list.join('\n')}`));
}

async function press(interaction) {
  const id = interaction.message.id;
  const post = state.posts[id];
  if (!post) return interaction.reply(quiet('This game has already closed.'));

  const result = act(post, interaction.user.id, interaction.customId, Date.now());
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
  const [one, two] = splitTeams(post.players, state.ratings);
  const balanced = isRated(post.players, state.ratings) ? ' · balanced teams' : '';
  // Removed before the first await, so a click and the countdown can't both close it.
  delete state.posts[id];
  state.recent = [...state.recent, map.name].slice(-RESTING_GAMES);
  save();
  console.log(`${post.size}v${post.size} on ${map.name}`);

  const channel = await client.channels.fetch(post.channel);
  await channel.messages
    .edit(id, { content: `${title(post)} · vote closed, playing **${map.name}**`, components: [] })
    .catch(console.error);
  // A new message, because Discord doesn't ping people when a message is edited.
  await channel.send({
    content: `**Map: ${map.name}**${balanced}\nTeam 1: ${mention(one)}\nTeam 2: ${mention(two)}`,
    ...mapCards([map], post.size),
    allowedMentions: { users: post.players },
  });
}

const register = guild => guild.commands.set([command, skillCommand]).catch(console.error);

client.on(Events.GuildCreate, register);
client.on(Events.Error, console.error);
client.on(Events.InteractionCreate, interaction => {
  const commands = { aoe4: startPost, skill: setSkill };
  const handler = interaction.isChatInputCommand() ? commands[interaction.commandName] : interaction.isButton() ? press : null;
  handler?.(interaction).catch(console.error);
});

client.once(Events.ClientReady, () => {
  client.guilds.cache.forEach(register);
  console.log(`${client.user.tag} is online. Keep this window open.`);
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
