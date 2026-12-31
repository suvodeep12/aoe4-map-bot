---
name: Scout
description: A Discord bot that shows three real maps on black, then two teams in blue and red.
colors:
  ink: "#0B0B0E"
  picture-white: "#FFFFFF"
  icon-white: "#F5F6FA"
  empty-seat-line: "#7E8494"
  empty-seat-fill: "#8A93A8"
  team-1-light: "#1A4BE8"
  team-1-shield: "#2F66F5"
  team-2-light: "#D0131F"
  team-2-shield: "#DE2530"
  icon-shade: "#B9BFCE"
  avatar-night: "#12141F"
  avatar-steel: "#B9C0D2"
  avatar-moon: "#EEF2FB"
typography:
  map-name-card:
    fontFamily: "Marcellus"
    fontSize: "40px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.03em"
  map-name-result:
    fontFamily: "Marcellus"
    fontSize: "84px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.045em"
components:
  vote-card:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.picture-white}"
    typography: "{typography.map-name-card}"
    width: "400px"
    height: "472px"
  result-picture:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.picture-white}"
    typography: "{typography.map-name-result}"
    width: "1200px"
    height: "640px"
  icon:
    size: "128px"
---

# Design System: Scout

## Overview

**Creative North Star: "Three maps on a black wall"**

Scout has no website. Every screen is a Discord message. Most are one card built from Discord's own components (Components V2). Short private replies and the host's buttons are plain Discord messages.

Discord controls the text font, text sizes, button shapes, spacing, width and theme. Scout controls the order, the words, which components it uses, the pictures and the icons.

It should look cool, clean, elegant and impressive. The look comes from the pictures. Three real maps hang side by side on near-black. When the teams are made, blue comes in from the left and red from the right, with the chosen map between them. Everything else stays standard Discord.

**Key Characteristics:**
- The original map drawings are the main thing you see.
- Near-black frames, white names, white icons.
- Blue and red arrive only with the teams.
- Few buttons.
- Mostly used on a PC, but it also has to work on a phone.

## Colors

Near-black and white, plus one blue and one red that mean something. These colours exist only in Scout's pictures and icons. Text, card and button colours are Discord's.

### Primary
- **Team 1 blue** (`team-1-light`): the light from the left in the result picture. The small shield beside "Team 1" uses the brighter `team-1-shield`.
- **Team 2 red** (`team-2-light`): the light from the right in the result picture. The small shield beside "Team 2" uses the brighter `team-2-shield`.

### Secondary
- **Moonlit steel** (`avatar-night`, `avatar-steel`, `avatar-moon`): the avatar, a steel helmet at night. The moon shows only as a reflection in the steel, with a rider bringing home five sheep. The lines in the steel are the contour lines of a map.

### Neutral
- **Ink** (`ink`): the frame around every map and the outline of the white icons.
- **Picture white** (`picture-white`): map names, the large shields and the lines on the small shields.
- **Icon white** (`icon-white`): the filled icons. The helmet of a taken seat has its right half in `icon-shade`.
- **Empty seat grey** (`empty-seat-line`, `empty-seat-fill`): the helmet outline for a free seat, with a very light fill (14%).

### Named Rules
**The Team Colour Rule.** Blue means Team 1 and red means Team 2. Apart from the profile banners, Scout's own art uses them for nothing else.

**The No Gold Rule.** Gold may appear only inside the original map pictures.

**The Side Bar Rule.** Do not use Discord's coloured bar on the side of a message.

## Typography

**Display Font:** Marcellus, only inside pictures
**Body Font:** Discord's own

**Character:** Map names look carved and calm. Everything else looks like normal Discord.

### Hierarchy
- **Map name on the result picture** (400, 84px, capitals): the largest text. It shrinks until it fits in 1100px.
- **Map name on a vote card** (400, 40px, capitals): one centred line under the map. It shrinks until it fits in 380px.
- **Heading** (Discord `##`): the game, countdown, and team sizes with map.
- **Bold** (Discord `**`): player count, map names and team names.
- **Small text** (Discord `-#`): facts and hints. Facts share one line, split by " · ".

Marcellus comes with the project under the SIL Open Font License (`art/font/OFL.txt`).

## Layout

A lobby reads from top to bottom:

1. The game, how many players and how much room is left, with Host controls on the right.
2. One helmet per seat, then the players. A crown marks the host.
3. In small text: who else played last game, if they are not in yet, then who starts the game and who still has to vote. Once more than half picked the same map, a heading says that it has won, and the small text says who has to start. When the game is full, the countdown replaces all of this.
4. The three maps in one wide picture.
5. One row per map: name, one flag per vote, facts, and Vote on the right.
6. A line, then Join and Leave.

A result shows the picture first. Then come the real team sizes (which can be 3v5) and the map, how the vote went, a line, Team 1, Team 2, a short note if there is one, and the buttons.

On a phone the order stays the same. Discord wraps the text and buttons. The three maps stay side by side.

Discord allows 40 parts and 4,000 characters per message, and 5 buttons in a row. `messages.test.js` checks all three, with very long content.

## Elevation & Depth

Scout draws no shadows. Depth comes only from light fading into the dark: blue and red in the result picture, moonlight in the avatar.

## Shapes

- Maps are square with straight edges. Discord rounds the corners of the whole picture.
- Icons are simple solid shapes on a 128 x 128 canvas: helmet, crown, flag, crossed swords and shield.
- The helmet, crown, flag and swords have an ink outline, so they show on a light theme too.
- The helmet has the avatar's shape.
- Shields carry one line for Team 1 and two lines for Team 2. You can tell them apart without colour.

## Components

### Buttons
They are Discord's buttons. Scout only picks the style, words and icon.

- **Green:** Join, with a helmet, in the lobby and on a call for players.
- **Discord's main colour:** "Next game" with crossed swords, and Start now.
- **Grey:** Vote, Leave, Add my voice channel, Call for players, Remove a player, "Change or discard" and its choices, Agree with its count, "Take someone's place" or "Join this game", "Join as an extra player", Confirm with its count, one button per player when choosing who left or who to remove, and Host controls with a crown.
- **Discord's red:** only Cancel game and Discard game, both in private replies. This is Discord's warning colour, not Team 2.

A button that no longer works is taken away when the message updates. Join goes when the game is full. "Take someone's place" is called "Join this game" while there are fewer than 8 players. It goes together with "Change or discard" when someone presses either one more than 20 minutes after the teams were posted.

### Vote picture
Three cards joined into one picture (1200 x 472). Each map is shown at 394 x 394 with its name below. All three get the same space. The file is saved with 256 shared colours, so some map shades can differ slightly from the original. The result picture keeps full colour.

### Result picture
The signature picture (1200 x 640). The chosen map is in the middle at 520 x 520. A large white outlined shield stands on each side. The map name runs along the bottom.

### Maps without a picture
The picture shows white crossed swords and no name. The message still says the name.

### Profile
A banner on top, then the player's name, their title as the heading and the reason for it, with their Discord picture beside it. Below a line come their games, hours, civs and maps in one row, and under it the units, buildings and orders from the games Scout has seen up close. That second row is missing for someone without such games. Then come eight facts with bold labels and a small gap between them, and "Next up" in small text. The most surprising fact comes first. When none of them is about the civ on the banner, the row with numbers names it: "15 civs, often French". No buttons and no ratings.

### Guess
One card in the channel: the player's name, the guess itself as the heading and their Discord picture beside it. Below a line come two short paragraphs with the proof, then **Looks** and **Job** or **Studies**, each on its own line with a bold label. A small last line says what Scout is surest and least sure about, and up to which day the games were counted. No banner, no buttons and no ping.

### Lobby stats
One card in the channel for the whole group. On top is the banner of the civ with the highest win rate, then "Lobby stats" and the chapter's name as the heading, and a line. Each stat has a bold, playful name, in plain words what is counted, and the answer on the line below. In a top three only the first number is bold. A small last line says how many games the numbers come from. The buttons open the other chapters in the same message, for everyone, and the banner stays. The chapter you're reading has no button. No ping.

### Confession
A private card below your own profile: a small line that it's just between you and Scout, a nickname as the heading, the bad stat, a joke, and one button, Confess to everyone. The public card says who confessed and repeats the same words. Afterwards the private card says that everyone can see it, and loses its button.

### Resolutions
The same private card as the confession, with the button Show everyone. The heading is a playful line about that person's habit. Below it come three short paragraphs: a civ to try, one habit to change, and one goal, each starting with its tip or label in bold. About 120 words, so that it fits on one phone screen. A small last line says how many games were counted and that the civ is a guess. The public card says whose New Year's resolutions they are and repeats the same words.

### Profile banner
One bold scene per civ (1200 x 480) that could belong to no other civ, with the civ's name on the left. The samurai in the giant waves is the example to match. Flat shapes, ink outlines and few colours, finished with the texture of an art form that civ's people are known for. Start from what the civ is known for in the game and from its flag's colours. The scene runs under the name too. Banners may use blue and red, but no gold, crosses or symbols tied to hate or holy war. A civ can have a second banner, as the Japanese do. Then each profile shows either one. A civ without a banner gets Scout's helmet on near-black.

### Icons
`host`, `next_game`, `free_seat`, `taken_seat`, `team_1`, `team_2` and `vote`. Every message still works if they do not load.

### Finished messages
A closed or cancelled lobby shrinks to one small line, without its picture. So does a result whose teams were changed or that was discarded, a request that has passed or closed, and a call for players when the game is full or closed.

### Swap request
A card of its own, because it has to ping the players. It says who wants whose place, or who wants to join as an extra player, and who can confirm, with one Confirm button.

### Change or discard
One button under the teams, so there are never more than three. It opens a private reply that only offers what that person can ask for. Mods also get Add players there while there is room. It opens Discord's own people picker, because the new players aren't in the game yet and can't be buttons. With all five choices the row is full. The request is a card that pings the players, says what changes, who can decide it alone and who still has to answer, and has one Agree button. After a swap the note says who traded places and no longer says "Balanced teams". After adding or removing someone it still does, because Scout made those teams. Scout never warns that a swap is unfair, because that would hint at ratings.

### Call for players
A card of its own, because it has to ping people. The heading says how much room is left and counts down as people join. Then come the role it pings and Join.

### Mod actions
Scout names the mod in small text: in the lobby when they remove a player, under the new teams when they add or remove one, and on the finished line when they cancel or discard a game or confirm a swap.

### Host's buttons
A private reply that opens by itself below a new lobby, so starting the game takes one press. Start now is not in the lobby, because everyone would see a button that works for one person. Host controls opens the reply again.

### Sharing games
`/share` opens Discord's own private box with three numbered steps, one field for the link and a small note about the private key. While someone shares, `/share` shows a private status with one button, Stop sharing.

### Private replies
Errors and hints are short plain text that only one person sees. `/skill` shows ratings on a card that only the owner sees. Below them, "Not linked yet" names up to 10 AoE4 accounts that belong to nobody Scout knows, says that they count as average, and how to link one.

### Where the pictures come from
- **`maps/*.png`:** the original map drawings from Age of Empires IV (Microsoft), 720 x 720. Scout is not affiliated with Microsoft.
- **`art/cards/*.png`, `art/results/*.webp`, `art/icons/*.png`:** drawn by `art/bake.js` from those maps, `maps.json` and the icon SVGs.
- **`art/banners/*.webp`:** drawn by `art/banners.js` from the code in `art/drawings/`. No image generation was used.
- **`art/icons/*.svg`:** drawn for this project as SVG code. No image generation was used.
- **`docs/avatar.png`:** drawn by `node art/banners.js avatar` from `art/drawings/avatar.js`. No image generation was used. Discord does not pick it up by itself: upload it in the Discord Developer Portal.

To redraw the cards, results and icons, run `node art/bake.js`. It needs Chrome and ffmpeg. An icon that Discord already has is not replaced. Give a redrawn icon a new name.

## Do's and Don'ts

### Do:
- **Do** keep the original map pictures as they are. Scout makes them smaller and draws a frame around them.
- **Do** write "Team 1" and "Team 2" next to their colours.
- **Do** give every picture a text description.
- **Do** give the three maps equal space.
- **Do** check new icons on Discord's dark and light themes.
- **Do** run the tests after changing a message.

### Don't:
- **Don't** use gold outside the original map pictures.
- **Don't** recolour, cover or redraw a map.
- **Don't** use team blue or team red for anything else in Scout's art, except the profile banners.
- **Don't** add Discord's coloured side bar.
- **Don't** add a button when fewer will do.
- **Don't** show or hint at ratings in the channel. Say "Balanced teams".
