// Everything Scout says in Discord. These functions only describe messages, bot.js sends them.
import { ButtonStyle, ComponentType, escapeMarkdown, MessageFlags, TextInputStyle } from 'discord.js';
import { confirmsNeeded, countVotes, EXTRA, isFull, SEATS, sizeFor, votesNeeded, wonMap } from './game.js';
import { resultPicture, voteCards } from './pictures.js';

// Discord's id for each icon in art/icons, filled in by bot.js. Until then every message works without icons.
export const icons = { host: '', next_game: '', free_seat: '', taken_seat: '', team_1: '', team_2: '', vote: '' };
const icon = name => (icons[name] ? `<:${name}:${icons[name]}>` : '');

const text = content => ({ type: ComponentType.TextDisplay, content });
const small = content => text(`-# ${content}`);
const line = { type: ComponentType.Separator };
const row = buttons => ({ type: ComponentType.ActionRow, components: buttons.filter(Boolean) });
const beside = (content, accessory) => ({ type: ComponentType.Section, components: [text(content)], accessory });
const picture = (name, description) => ({ type: ComponentType.MediaGallery, items: [{ media: { url: `attachment://${name}` }, description }] });
const button = (id, label, style = ButtonStyle.Secondary, emoji) => ({
  type: ComponentType.Button, custom_id: id, label, style, ...(icons[emoji] && { emoji: { id: icons[emoji], name: emoji } }),
});

const layout = components => ({ flags: MessageFlags.IsComponentsV2, components, allowedMentions: { parse: [] } });
const card = parts => layout([{ type: ComponentType.Container, components: parts.filter(Boolean) }]);
// What is left of a message that did its job: one quiet line, without the picture.
const done = content => ({ ...layout([small(content)]), attachments: [] });

export const quiet = content => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const mention = players => players.map(p => `<@${p}>`).join(' ');
const sizesAndMap = ({ teams, map }) => `${teams.map(team => team.length).join('v')} on ${map.name}`; // the real team sizes, which can be 3v5
export const facts = list => {
  const all = list.filter(Boolean).join(' · ');
  return all.charAt(0).toUpperCase() + all.slice(1);
};
const length = (map, players) => map.minutes && `about ${map.minutes[sizeFor(players.length)]} min`;

function lastPlayed(map, played) {
  const last = played.findLast(g => g.map === map.name);
  if (last) return `last played <t:${Math.round(last.at / 1000)}:R>`;
  return played.length > 0 && `not played in your last ${plural(played.length, 'game')}`;
}

export const lobbyFiles = post => [{ attachment: voteCards(post.maps), name: 'maps.png' }];

export function lobby(post, played) {
  const votes = countVotes(post);
  const taken = post.players.length, full = isFull(post);
  const helmets = icon('taken_seat').repeat(taken) + icon('free_seat').repeat(SEATS - taken);
  const waiting = post.players.filter(p => !(p in post.votes));
  const toVote = !waiting.length ? 'all votes are in' : waiting.length < taken ? `still to vote: ${mention(waiting)}` : 'nobody has voted yet';
  const won = !full && taken > 1 && wonMap(post);
  const away = (post.away ?? []).filter(p => !post.players.includes(p));
  const [last, ...others] = post.maps.map(m => m.name).reverse();
  return card([
    beside(`## AoE4\n**${plural(taken, 'player')}${full ? '' : ` · room for ${SEATS - taken} more`}**`, button('host', 'Host controls', ButtonStyle.Secondary, 'host')),
    text(`${helmets}\n${post.players.map(p => (p === post.starter ? icon('host') : '') + `<@${p}>`).join(' ') || 'Nobody has joined yet.'}`.trim()),
    post.removed && !post.players.includes(post.removed.who) && small(`<@${post.removed.by}> removed <@${post.removed.who}> from this lobby`),
    !full && away.length > 0 && small(`Also played last game: ${mention(away)} · vote for a map to join`),
    won && text(`## ${won.name} has won\n-# Waiting for <@${post.starter}> to start the game`),
    !full && !won && taken > 0 && small(facts([`<@${post.starter}> starts the game when everyone is here`, toVote])),
    full && text(`## Vote closes <t:${Math.ceil(post.closesAt / 1000)}:R>\n-# ${facts([toVote])}`),
    picture('maps.png', `From left to right: ${others.reverse().join(', ')} and ${last}`),
    ...post.maps.map((m, i) => beside(
      `**${m.name}** ${icon('vote').repeat(votes[i])}\n-# ${facts([votes[i] > 0 && plural(votes[i], 'vote'), length(m, post.players), lastPlayed(m, played)]) || 'No details yet'}`,
      button(`vote:${i}`, 'Vote'),
    )),
    line,
    !full && small('Voting for a map also adds you to the game.'),
    row([!full && button('join', 'Join', ButtonStyle.Success, 'taken_seat'), button('leave', 'Leave')]),
  ]);
}

export const lobbyClosed = () => done('AoE4 · vote closed, the teams are below');
export const lobbyCancelled = by => done(`AoE4 · cancelled by <@${by}>`);

// id is the lobby's message.
export function callMessage(id, post) {
  if (isFull(post)) return callDone();
  return card([
    text(`## Room for ${plural(SEATS - post.players.length, 'more player')}`),
    text(`<@&${post.call.role}>`),
    row([button(`join:${id}`, 'Join', ButtonStyle.Success, 'taken_seat')]),
  ]);
}
export const callDone = () => done("This game doesn't need more players.");

export const MOD_HELP = "**You're a Scout mod,** so you can use the host's controls. Scout shows who cancels a game or removes a player.";
const HOST_HELP = "**You're the host.** Press Start now when everyone is here. With 8 players, the game starts by itself.";

// Only the host or a mod sees this. id is the lobby's message.
export const hostControls = (post, id, say = HOST_HELP, mod = false) => ({
  ...quiet(say),
  components: [row([
    button(`host:start:${id}`, 'Start now', ButtonStyle.Primary),
    !isFull(post) && button(`host:voice:${id}`, 'Add my voice channel'),
    !isFull(post) && button(`host:call:${id}`, 'Call for players'),
    mod && post.players.length > 0 && button(`host:remove:${id}`, 'Remove a player'),
    button(`host:cancel:${id}`, 'Cancel game', ButtonStyle.Danger),
  ])],
});

// One button per person. rows hold each person's id and name.
const choose = (content, action, rows) => ({
  content, components: rows.filter(r => r.length).map(r => row(r.map(p => button(`${action}:${p.id}`, p.name)))),
});

export const whoGoes = (id, players) =>
  choose('**Who should leave this lobby?** They can join again. To stop that, use /block.', `remove:${id}`, [players.slice(0, 4), players.slice(4)]);

// For /mods and /block: what changed, then everyone on the list.
export const listReply = (change, label, people) =>
  quiet(`${change ? `${change}\n` : ''}${label}: ${mention(people.slice(0, 50)) || 'nobody'}`);

// Says how the vote went, so nobody has to ask why it's this map.
export function howPicked(post, map) {
  const votes = countVotes(post);
  const most = Math.max(...votes);
  const cast = votes.reduce((sum, n) => sum + n, 0);
  if (!cast) return 'Nobody voted, so Scout picked the map';
  if (votes.filter(n => n === most).length > 1) return 'The vote was a tie, so Scout picked one of the tied maps';
  return `Won with ${most} of ${plural(cast, 'vote')}`;
}

export const resultFiles = map => [{ attachment: resultPicture(map), name: 'map.webp' }];

const BUTTONS = {
  again: (size, map) => button(`again:${size}:${map.name}`, 'Next game', ButtonStyle.Primary, 'next_game'),
  change: (size, map, stage) => button(`${stage}:${size}:${map.name}`, 'Change or discard'),
  swap: (size, map, room) => button(`swap:${size}:${map.name}`, room ? 'Join this game' : "Take someone's place"),
};

// stage: 'change', or 'changed' once the group used up Scout's new teams. 'over' is when nothing can change anymore, 'gone' when the next game has started.
export function result({ map, why, teams, note }, stage = 'change') {
  const players = teams.flat();
  const size = sizeFor(players.length);
  const open = stage === 'change' || stage === 'changed';
  return card([
    picture('map.webp', `${map.name}, with Team 1's blue shield on the left and Team 2's red shield on the right`),
    text(`## ${sizesAndMap({ teams, map })}\n-# ${why}`),
    line,
    ...teams.map((team, i) => text(`${icon(`team_${i + 1}`)} **Team ${i + 1}**\n${mention(team)}`)),
    note && small(note),
    stage !== 'gone' && row([
      BUTTONS.again(size, map),
      open && BUTTONS.change(size, map, stage),
      open && BUTTONS.swap(size, map, players.length < SEATS),
    ]),
  ]);
}

export const why = (post, map) => facts([howPicked(post, map), length(map, post.players)]);

const EITHER = new Intl.ListFormat('en-GB', { type: 'disjunction' }); // "a, b or c"

// Only the person who pressed the button sees this. id is the result message, alone is whether they can discard the game without a vote. Mods can add and remove players without one too.
export function changeChoice(id, { swap, newTeams, add, remove, alone, mod }) {
  const vote = 'More than half the players have to agree.';
  const powers = [add && 'add players', mod && remove && 'remove a player', 'discard the game'].filter(Boolean);
  const say = add || remove ? ['**What do you want to do?**', swap && vote, alone && `You can ${EITHER.format(powers)} alone.`].filter(Boolean).join(' ')
    : `**Discard this game?** ${alone ? 'Scout forgets these teams.' : vote}`;
  return {
    ...quiet(say),
    components: [row([
      swap && button(`pick:${id}`, 'Swap two players'),
      newTeams && button(`ask:${id}:new`, 'New teams from Scout'),
      add && button(`pick:${id}:in`, 'Add players'),
      remove && button(`pick:${id}:out`, 'Remove a player'),
      button(`ask:${id}:discard`, 'Discard game', ButtonStyle.Danger),
    ])],
  };
}

export const whoLeavesOne = (id, one) => choose('**Who leaves Team 1?**', `pick:${id}`, [one]);
export const whoLeavesTwo = (id, first, two) => choose(`**Who from Team 2 trades places with <@${first}>?**`, `ask:${id}:${first}`, [two]);

export const whoIsOut = (id, teams, mod) =>
  choose(`**Who isn't playing?** Scout makes new teams without them.${mod ? '' : ' You can remove yourself without a vote.'}`, `ask:${id}:out`, teams);

// Only a mod sees this. room is how many people still fit.
export const whoIsIn = (id, room, say = `**Who else is playing?** There is room for ${room} more. Scout adds them right away and makes new teams.`) => ({
  content: say,
  components: [row([{ type: ComponentType.UserSelect, custom_id: `add:${id}`, placeholder: 'Pick players', max_values: room }])],
});

// what: 'new' for new teams, 'discard', 'out:id' for a player who has to go, or the two players who trade places, as 'id:id'.
export const whoGoesOut = what => what.match(/^out:(.+)/)?.[1];
const pair = what => what.split(':').map(p => `<@${p}>`).join(' and ');
const wish = what => ({ new: 'wants new teams from Scout', discard: 'wants to discard this game' })[what]
  ?? (whoGoesOut(what) ? `wants to remove <@${whoGoesOut(what)}>` : `wants to swap ${pair(what)}`);
const happened = what => ({ new: 'teams changed', discard: 'discarded' })[what] ?? (whoGoesOut(what) ? `<@${whoGoesOut(what)}> removed` : `${pair(what)} swapped`);
// by: who decided it alone. Leave it out after a vote.
const decided = (what, by) => (by && by === whoGoesOut(what) ? `<@${by}> left` : `${happened(what)} by ${by ? `<@${by}>` : 'group vote'}`);

export function changeRequest(id, { by, what, yes }, players) {
  const needed = votesNeeded(players);
  const alone = what === 'discard' ? 'the host' : whoGoesOut(what) && `<@${whoGoesOut(what)}>`;
  return card([
    text(`**<@${by}> ${wish(what)}**`),
    small(`${needed} of the ${players.length} players have to agree${alone ? `, or just ${alone} or a Scout mod` : ''}. Still to answer: ${mention(players.filter(p => !yes.includes(p)))}`),
    row([button(`agree:${id}:${by}:${what}`, `Agree · ${yes.length} of ${needed}`)]),
  ]);
}

export const changeNote = (what, balanced, by) =>
  facts(what === 'new' && balanced ? ['balanced teams, changed by group vote'] : [balanced && whoGoesOut(what) && 'balanced teams', decided(what, by)]);
export const changeAgreed = ({ what, yes }) => done(facts([happened(what), `agreed by ${mention(yes)}`]));
export const changeDone = (game, what, by) => done(`${sizesAndMap(game)} · ${decided(what, by)}${what === 'discard' ? '' : ', see below'}`);

// Only the person who wants to play sees this. While there is room, they can also join without replacing anyone.
export function whoLeft(id, teams) {
  const room = teams.flat().length < SEATS;
  const ask = room ? "**Joining this game?** Take the place of someone who can't play, or join as an extra player."
    : "**Who can't play?** If the swap is confirmed, you take their place.";
  return choose(ask, `left:${id}`, [...teams, room ? [{ id: EXTRA, name: 'Join as an extra player' }] : []]);
}

export function swapRequest(id, { sub, out, yes }, players) {
  const needed = confirmsNeeded(players, out);
  return card([
    text(`**<@${sub}> wants to ${out === EXTRA ? 'join as an extra player' : `take <@${out}>'s place`}**`),
    small(out === EXTRA ? `One of these players or a Scout mod can confirm: ${mention(players)}`
      : `<@${out}> or a Scout mod can confirm alone. Otherwise, ${needed} of these players can: ${mention(players.filter(p => p !== out))}`),
    row([button(`confirm:${id}:${sub}:${out}`, `Confirm · ${yes.length} of ${needed}`)]),
  ]);
}

const swapped = (sub, out) => (out === EXTRA ? `<@${sub}> joined` : `<@${sub}> plays instead of <@${out}>`);
export const swapNote = (sub, out, balanced) => facts([balanced && 'Balanced teams', swapped(sub, out)]);
export const swapDone = (game, sub, out) => done(`${sizesAndMap(game)} · ${swapped(sub, out)}, new teams below`);
export const swapConfirmed = ({ sub, out, yes }) => done(`${swapped(sub, out)} · confirmed by ${mention(yes)}`);
const added = (people, by) => `${mention(people)} added by <@${by}>`;
export const addNote = (people, by, balanced) => facts([balanced && 'Balanced teams', added(people, by)]);
export const addDone = (game, people, by) => done(`${sizesAndMap(game)} · ${added(people, by)}, new teams below`);
export const SWAP_CLOSED = 'This request has closed. To ask again, use the buttons under the newest teams.';
export const swapClosed = () => done(SWAP_CLOSED);

// The other way around: what a result message says, so Scout doesn't have to remember every one it posted.
export function readResult({ customId, message }, maps) {
  const [, size, name] = customId.match(/^\w+:(\d):(.+)$/);
  const [heading, one, two, note] = message.components[0].components.filter(c => c.type === ComponentType.TextDisplay).map(c => c.content);
  return {
    size: Number(size),
    map: maps.find(m => m.name === name) ?? { name },
    why: heading.split('\n-# ')[1],
    teams: [one, two].map(team => Array.from(team.matchAll(/<@(\d+)>/g), m => m[1])),
    note: note?.replace('-# ', ''),
  };
}

// The top of a card about one person. avatar is missing when Scout doesn't know who it is in Discord.
const about = (words, avatar) => (avatar ? beside(words, { type: ComponentType.Thumbnail, media: { url: avatar }, description: 'Their Discord picture' }) : text(words));

// Someone's profile. name is a mention or an in-game name.
// battles is missing for someone whose games Scout has never looked into.
export function profileCard({ name, avatar, banner, title, reason, numbers, battles, shown, next }) {
  const bold = (n, word) => `**${n.toLocaleString('en-US')}** ${word}${n === 1 ? '' : 's'}`;
  return card([
    picture('banner.webp', banner),
    about(`${name}\n## ${title}\n${reason}`, avatar),
    line,
    text([
      [['games', 'game'], ['hours', 'hour'], ['civs', 'civ'], ['maps', 'map']].map(([key, word]) => bold(numbers[key], word) + (key === 'civs' && numbers.often ? `, often ${numbers.often}` : '')).join(' · '),
      battles && `In ${battles.games} of them: ${[['units', 'unit'], ['buildings', 'building'], ['orders', 'order']].map(([key, word]) => bold(battles[key], word)).join(' · ')}`,
    ].filter(Boolean).join('\n')),
    ...shown.map(({ label, say }) => text(`**${label}**\n${say}`)),
    small(`Next up: ${next}`),
  ]);
}

// One chapter about the whole group. others are the chapters the buttons open. Pressing one keeps the picture that is already there.
export const lobbyStatsCard = ({ title, from, stats }, others, banner) => card([
  picture('banner.webp', banner),
  text(`## Lobby stats · ${title}`),
  line,
  ...stats.map(({ label, what, say }) => text(`**${label}**${what ? ` · ${what}` : ''}\n${say}`)),
  small(from),
  others.length > 0 && row(others.map(c => button(`stats:${c.id}`, c.title))),
]);

// A guess at who someone is in real life. sure says which part comes from their games and which part is a joke.
export const guessCard = ({ name, avatar, title, body, sure }) => card([about(`${name}\n## ${title}`, avatar), line, text(body), small(sure)]);

// A confession and the New Year's resolutions start out private. The public card copies the words, so everyone sees exactly what that person agreed to.
export const confessionWords = ({ title, fact, joke }) => `## ${title}\n${fact}\n${joke}`;
export const resolutionWords = ({ title, body, sure }) => `## ${title}\n${body}\n-# ${sure}`;
// By the id of the button that shows the card to everyone.
const privateKinds = {
  confess: { label: 'Confess to everyone', whose: who => `${who} confessed` },
  resolutions: { label: 'Show everyone', whose: who => `${who}'s New Year's resolutions` },
};
export const readPrivate = message => message.components[0].components.find(c => c.content?.startsWith('## ')).content;
export const privateCard = (kind, words, shown) => ({
  ...card([
    small(shown ? 'Everyone can see this now.' : 'Just between you and Scout'),
    text(words),
    !shown && row([button(kind, privateKinds[kind].label)]),
  ]),
  flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
});
export const shownCard = (kind, id, words) => card([small(privateKinds[kind].whose(`<@${id}>`)), text(words)]);

// The private box that /share opens.
export const shareForm = () => ({
  customId: 'share',
  title: 'Share your AoE4 games',
  components: [
    text(`This adds the custom games you played with this group to everyone's profiles, and links your AoE4 account to you. It only works if you play through Steam.
1. Sign in with Steam on [aoe4world.com](https://aoe4world.com)
2. Open [overlay.aoe4world.com](https://overlay.aoe4world.com) and pick your account
3. Leave **Include custom games** on and copy the link
-# The link holds a private key. Only Scout sees it, and only uses it to read your games. You can stop at any time.`),
    { type: ComponentType.Label, label: 'Your link', component: { type: ComponentType.TextInput, customId: 'link', style: TextInputStyle.Short, placeholder: 'https://overlay.aoe4world.com/profile/…', maxLength: 500, required: true } },
  ],
});

// The private box that /details opens.
export const detailsForm = () => ({
  customId: 'details',
  title: 'Show Scout your custom games',
  components: [
    text(`Scout already counts kills, units and orders in every game. With a game's link it also sees everyone's soldiers, landmarks, villagers and resources.
1. Sign in with Steam on [aoe4world.com](https://aoe4world.com)
2. Open one of your custom games there and copy the address of the page
3. Paste it here. You can paste many at once
-# The code after "sig=" only opens that one game.`),
    { type: ComponentType.Label, label: 'Links to your games', component: { type: ComponentType.TextInput, customId: 'links', style: TextInputStyle.Paragraph, placeholder: 'https://aoe4world.com/players/…/games/…?sig=…', maxLength: 4000, required: true } },
  ],
});

export const shareStatus = (name, refused) => ({
  ...quiet(refused ? `AoE4 World doesn't accept your link anymore, so Scout can't read new games of **${escapeMarkdown(name)}**. Stop sharing, then use /share again with a new link.`
    : `You're sharing the games of **${escapeMarkdown(name)}**. Scout adds new ones every hour. If you stop, it deletes your link and keeps the games it has.`),
  components: [row([{ type: ComponentType.Button, customId: 'share:stop', label: 'Stop sharing', style: ButtonStyle.Secondary }])],
});

const SHOWN = 10;

// unlinked: the in-game names of accounts that belong to nobody Scout knows.
function missingLinks(unlinked) {
  if (!unlinked.length) return '';
  const names = unlinked.slice(0, SHOWN).map(name => escapeMarkdown(name));
  if (unlinked.length > SHOWN) names.push(`and ${unlinked.length - SHOWN} more`);
  return `**Not linked yet**\n${names.join(' · ')}\n-# Scout counts them as average, because it doesn't know who they are in Discord. To link one, use /skill with the player and their account.`;
}

// shortcut: shows the strongest 50 or so players, add pages if the group gets that big
export function ratingList(heading, players, unlinked = []) {
  const missing = missingLinks(unlinked);
  const rated = players.filter(p => p.rating !== null).map(({ id, rating, level, names }) => {
    const known = [names.length && `plays as ${names.join(', ')}`, level && `you said ${level.toLowerCase()}`].filter(Boolean);
    return [`\`${rating.toFixed(1).padStart(4)}\` <@${id}>`, ...known].join(' · ');
  });
  const unrated = players.filter(p => p.rating === null).map(p => p.id);
  let list = '';
  for (const entry of rated) if (list.length + entry.length < 3000 - missing.length) list += `${entry}\n`;
  return {
    ...card([
      text(heading),
      line,
      text(list || 'Nobody has a rating yet. Pick a player and a level to start.'),
      missing && text(missing),
      unrated.length > 0 && text(`**Not rated**\n${mention(unrated.slice(0, 20))}`),
      small('Anyone not listed counts as 5.0. Ratings update automatically after each custom game.'),
    ]),
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
