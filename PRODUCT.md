# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Not a website: every screen is a Discord message, so Discord draws the text, buttons and layout. Scout controls the order, the words, the pictures and the icons.

## Users

One group of friends who play Age of Empires IV custom games together, up to 8 at a time. They mostly use Scout on a PC, in the Discord app next to the game (confirmed 2026-12-27).

- **Players** want to be in the next game and know their team. Most need two things: join, and vote for a map.
- **The host** is whoever typed `/aoe4` or pressed "Next game". They start the game when everyone is there, and can add their voice channel, call for players or cancel, in a private panel that opens by itself. If they leave the lobby, the next player becomes host.
- **The owner** created the bot, uses `/skill` to say who is who and how strong they are, and chooses mods with `/mods`.
- **Scout mods** are a few people the owner trusts to stop abuse. Discord roles don't count, because almost everyone in the server is an admin or mod there (owner, 2026-12-27).

## Product Purpose

Scout gets a custom game started quickly, on a different map each time, with teams nobody wants to argue about. It works when the group stops falling back to the same 5 maps, and when using it takes less time than arguing.

## Positioning

Scout learns how strong everyone is from the group's own past custom games, by their kills next to teammates and by who wins, so there is no "who won" button and nothing to fill in after a game.

## Operating Context

`/aoe4` posts a lobby for up to 8. People join and vote while it fills, and voting also joins. With fewer than 8 players, the host starts the game, because only the group knows if someone is still coming. With 8, the vote closes after 30 seconds, or sooner: once everyone has voted, or once more than half have picked the same map. A second message then pings all players with the map and two teams. "Next game" starts the next round with whoever is still in voice. If someone drops out after the teams are posted, a new player can take their place once the group confirms, and the map stays. While there is room, a late friend can also join as an extra player. If the group doesn't like the teams, more than half the players can swap two players, ask for new teams once, remove someone who won't play, or discard the game. The host and mods can discard it alone. Mods can also add players or remove one alone, and a player can remove themselves. All of this works for 20 minutes after the teams are posted. Scout never adds people from voice by itself, because some only chat there (owner, 2026-12-27).

`/profile` posts someone's profile in the channel: a title nobody else has, the reason for it, how much they have played, eight surprising facts, something to play for next, and a banner of their signature civ. Everyone always gets exactly eight facts, so a profile never gives away who loses a lot. The rarest and most surprising facts go first: something few people here can match, or that nobody can know by heart. Win records that are probably luck, ordinary numbers and obvious facts such as a favourite map only fill gaps (owner, 2026-12-29).

`/guess` posts who Scout thinks someone is in real life: age, one bold claim about their life, looks and job. It really tries to be right, and every guess rests on numbers from that person's games. There is no AI in the bot: the guesses are written in rounds, and the owner reads them before they go online (owner, 2026-12-30). They never mention losing, ratings, money, health, faith, love life, being out of work, weight or attractiveness.

`/resolutions` tells someone what they could do differently in the new year: a civ they might like because of the civs they play, one habit to change as "when this happens, do that" with their own number, and one goal. Only they see it, because it names a weakness, and only they can show it to everyone. A habit has to repeat over their games, and if there is none, Scout says so. The civ is called a guess, because no formula could predict what someone likes. The texts are written in rounds, and the owner reads them before they go online (owner, 2026-12-31).

`/lobbystats` posts the whole group in numbers, with buttons for five chapters: civs, treasury, battles, habits, and maps and nights. The owner asked for "every interesting stat possible" and for lists of who does something most, but not for players' wins, losses or win rates (owner, 2026-12-30). So it names people only for what they do most, never for coming last. Resources and soldiers come from match files on the owner's PC, which the owner uploads by hand.

`/share` adds the custom games someone played with the group while the owner wasn't there. They paste their AoE4 World link in a private box, which also links their account. Only profiles use those games, never team balancing.

Scout gets kills, units and APM of every custom game by itself. `/details` is hidden for now: it takes links to custom games on AoE4 World, so Scout can see the soldiers, villagers and resources in them, but the site doesn't let bots read those pages until its developers allow it.

## Capabilities and Constraints

- Discord message rules: at most 40 parts and 4,000 characters per message, 5 buttons in a row, 80 characters per button.
- Everyone sees the same message, so a button can't look different for each player.
- 36 land maps. People can add their own maps by name, with or without a picture.
- One library, discord.js. It runs on Railway, so the result can't depend on fonts or programs on the host.
- 25 civs in `civs.json`. A civ Scout doesn't know yet still gets a profile, with a plain banner.
- Terms: lobby, host, Scout mod, vote, call for players, Team 1, Team 2, balanced teams.

## Brand Commitments

- Name: Scout.
- The owner wants it to look as cool, clean, elegant and impressive as possible, and doesn't like gold (2026-12-27).
- Map pictures are the original drawings from the game, 720 × 720, exactly as they are. Never recolour, cover or redraw them. They are the only place gold may appear (owner, 2026-12-27).
- The avatar isn't fixed. Change it only for something better (owner, 2026-12-27).
- Not affiliated with Microsoft.

## Evidence on Hand

- Usual game length per map and size, from AoE4 World (`maps.json`).
- When each map was last played, from the owner's saved custom games.

## Product Principles

1. Playing next takes one press.
2. A button is only visible when it works, and only to the people it is for when Discord allows it.
3. The three maps get equal space, so the picture doesn't decide the vote.
4. Never show or hint at ratings in the channel. Say "balanced teams", nothing more.
5. If a picture or icon can't load, the words still say everything.
6. A profile must never give anyone an excuse to be rude. No losing records (except a rival one game ahead), win rates or rankings. A bad stat is only ever shown to the person it is about, and only they can make it public (owner, 2026-12-29). Lobby stats may list the three people who do something most, because the owner asked for that. They never show anyone's win rate or who does something least (owner, 2026-12-30).
7. Stats and jokes are as creative as possible. A line that would fit any player or any game is not good enough (owner, 2026-12-29).

## Accessibility & Inclusion

- Team 1 and Team 2 are always named, never only coloured.
- Every picture has a text description.
- Messages must read well in Discord's dark and light themes.
