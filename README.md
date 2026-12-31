# AoE4 map bot

A Discord bot that gets Age of Empires IV custom games started quickly, on a different map each time.

Type `/aoe4` to open a lobby for up to 8 players. Players join and vote on 3 land maps while it fills, and voting also joins the game. The host presses **Start now** when everyone is there. With 8 players it starts by itself: the vote closes after 30 seconds, or as soon as more than half the players have picked the same map. The bot then pings everyone with the map and two teams.

- **Host controls** are private. They open by themselves for the person who typed `/aoe4`, and also work for Scout mods (see below). **Add my voice channel** adds everyone in their voice channel in one press. **Call for players** pings your server's `aoe4` role, at most once every 2 minutes. They can also cancel. If the host leaves the lobby, the next player becomes host.
- **Next game** starts another round. Players from the last game who are still in the voice channel of the person who presses it are already in. The others get a ping and can join by voting. If that person isn't in a voice channel, everyone is in.
- **Change or discard** works for 20 minutes after the teams are posted. Any player can ask, and more than half the players have to agree.
  - **Swap two players** trades one player from each team, as often as the group wants.
  - **New teams from Scout** works once per game. It isn't there with 4 players or fewer, because the other possible teams are clearly less fair.
  - **Add players** is only for Scout mods, while there are fewer than 8 players. They pick one or more people, and Scout adds them without a vote. It posts new teams on the same map, balanced again, and moves as few of the others as it can. Mods can't add themselves.
  - **Remove a player** is for someone who joined but won't play. Scout posts new teams without them, on the same map, and moves as few of the others as it can. You can always remove yourself, and Scout mods can remove anyone without a vote.
  - **Discard game** is for when you don't use the teams. Scout forgets them, and the map can be offered again. The host and Scout mods can do this alone. If you play that map anyway, the game counts as normal, with the teams you really played.
- **Take someone's place** is for when a player drops out after the teams are posted. The new player presses it and picks who they replace. The swap happens once that player or a Scout mod confirms, or 2 others in the game do. The map stays, the teams are balanced again, and as few people as possible change sides. It works for 20 minutes after the teams are posted.
- **Join this game** is that same button while there are fewer than 8 players. A late friend can also join as an extra player. One player or a Scout mod confirms, and the teams are balanced again.
- The 10 maps you played most recently are never offered.
- Teams are random until the bot knows how strong people are (see below). After that they're close in strength, and people get new teammates each game.
- Teams have equal numbers when they can. If one player is so strong that equal teams would leave a clear favourite, the bot can make 1v3, 2v4 or 3v5 instead.

Type `/profile` to see someone's title, their numbers, eight fun facts about their games and a banner for their signature civ. Without a name you get your own.

- Everyone with 10 or more team games has one. No two people have the same title, and titles can change hands after a game.
- **player** is for someone in your Discord server. This works once their AoE4 account is linked (see `/skill` below). **name** works for everyone else: start typing and pick their name in AoE4.
- The signature civ is the one they played a lot in their last 50 team games while others rarely did. Someone who plays a bit of everything gets their most played civ instead.
- Facts are the most surprising things about that person. A profile never shows losing records, win rates or ratings. The one exception is a rival who is a single game ahead.
- Your own profile also gets you a **confession**: a bad stat with a joke, which only you see. **Confess to everyone** posts it in the channel. Nobody gets one by looking you up. It changes after every game.
- It needs your AoE4 World link (see "Make the teams fair"). The first start reads all your old custom games, which takes a few seconds.

Type `/guess` to see who Scout thinks someone is in real life: age, looks and job, worked out from when and how they play. It takes the same **player** and **name** as `/profile`, and everyone can see the answer.

- Scout doesn't make guesses up by itself. Someone writes them in rounds and checks them, and they live in `data/guesses.json`: `{ "their AoE4 account": { "title", "body", "sure" } }`. In `body`, `{123}` becomes the name of the player with account 123. Someone with two accounts is in there twice.
- Never commit that file, because this repository is public.
- To put a round online, run `railway volume files upload data/guesses.json /guesses.json --overwrite`. It works right away, without a restart.
- To take someone's guess out, delete all of their accounts from the file and upload it again. Scout then says it's still watching them.

Type `/resolutions` to see what Scout thinks you could do differently in 2027: a civ to try, one habit to change and one goal. Only you see it, and only you can post it, with **Show everyone**.

- Like the guesses, they are written and checked in rounds. They live in `data/resolutions.json`, in the same shape as `data/guesses.json`, and that file must never be committed either.
- To put a round online, run `railway volume files upload data/resolutions.json /resolutions.json --overwrite`. To take someone's out, delete all of their accounts from the file and upload it again.
- It only works for accounts linked with `/share` or `/skill`. Scout also matches accounts by itself, but a mistake there would show someone another person's card.

Type `/lobbystats` to see the whole group in numbers. The card has up to five chapters, and the buttons switch between them: **Civs** (highest win rate, best pairs, civs that beat others), **Treasury** (stone, gold, wood, food, relics, age-ups), **Battles**, **Habits**, and **Maps and nights**.

- It names people only for what they do most. It never says who wins or who comes last.
- Civ win rates also depend on who plays the civ, so they don't prove that a civ is strong.
- Treasury, and anything about soldiers and villagers, needs match files from your PC. Without them those stats are left out:
  1. In Age of Empires IV, open your match history and open each custom game you want to add. The game then saves a file about it.
  2. In this folder, run `node read-summaries.js`. It reads those files into `data/summaries.json` and keeps the games it already had. For a friend's files, add the folder: `node read-summaries.js "C:\path\to\files"`.
  3. To put them online, run `railway volume files upload data/summaries.json /summaries.json --overwrite`. It works right away, without a restart.
- A game patch can change these files. The script then says which ones it couldn't read, and the stats keep the older games.

Facts on profiles also come from inside the games. Where Scout gets them:

| Games | What it sees | How |
|---|---|---|
| Custom games | Kills, losses, units, buildings, APM, upgrades, sacred sites | By itself, every hour. The game's server only keeps everyone's last 10 custom games, so older ones are missing |
| Ranked and Quick Match team games of the bot's owner with someone from the group | All of that, plus soldiers, age-ups, villagers, relics, walls and resources | Off for now, see below |
| Custom games you link | The same full details | Off for now, see below |

AoE4 World doesn't let bots read a game's full details. Its developers have to allow Scout first. Then set `SUMMARIES` in `bot.js` to 5: Scout reads that many games an hour, and `/details` appears, where people paste links to their custom games.

Type `/share` to add the custom games you played with the group while the bot's owner wasn't there. A private box opens with the steps, and nobody else sees what you paste.

- It needs a link from [overlay.aoe4world.com](https://overlay.aoe4world.com), which only works for people who play through Steam. It also links your AoE4 account to you.
- Only profiles use these games. Team balancing doesn't.
- A game only counts if at least half its players have been in a custom game with the owner.
- The bot reads new games every hour. Type `/share` again to stop. That deletes your link and keeps the games the bot already has.
- The link holds a private key. The bot never logs or shows it, and keeps it in `data/shares.json`, apart from its other data. Never paste it in a channel.

## Set it up (about 10 minutes, once)

You need [Node.js](https://nodejs.org) 22 or newer, and the "Manage Server" permission on your Discord server.

1. In this folder, run `npm install`.
2. Open the [Discord developer page](https://discord.com/developers/applications), press **New Application** and name it.
3. Open the **Bot** tab, press **Reset Token** and copy the token.
4. Open the file named `.env` in this folder (create it if it isn't there) and paste the token after the equals sign:
   ```
   DISCORD_TOKEN=paste-it-here
   ```
   Anyone with this token controls the bot, so don't share it or post it in chat.
5. Run `npm start`. The window shows a link. Open it, pick your server and press **Authorize**.
6. Type `/aoe4` in your server.
7. For **Call for players**, your server needs a role named `aoe4`. In Discord, open **Server Settings**, **Roles**, **aoe4** and turn on **Allow anyone to @mention this role**. To use another role, change `CALL_ROLE` in `bot.js`.

After that, run `npm start` whenever you want the bot online. It goes offline when you close the window or the PC sleeps.

## Stop abuse

Scout has its own mods. Discord's admin and mod roles don't count.

- **`/mods`** adds or removes a mod. Only the person who created the Discord bot can use it.
- **Mods** can use Host controls on every lobby, remove a player from it, and confirm a swap alone, except their own. After the teams are posted, they can add players, remove a player or discard the game alone. Scout names whoever cancels a lobby, discards a game, adds or removes a player, or confirms a swap.
- **`/block`** stops someone from using Scout and takes them out of open lobbies. Use it again to let them back in. Only the bot's creator and mods can use it, and they can't be blocked.
- Use `/mods` or `/block` without a player to see the list.

Discord only shows `/mods`, `/block` and `/skill` to people with "Manage Server", so a mod needs that too. A Discord admin can still delete Scout's messages or remove it from the server.

## Keep it online without your PC

These steps use [Railway](https://railway.com). Its Free plan needs no card.

1. Stop the copy on your PC first. Two copies with the same token get in each other's way.
2. Sign up with GitHub, press **New Project**, choose **GitHub repo** and pick this repository.
3. Choose **Add variables** (not Deploy Now) and add `DISCORD_TOKEN` with your token.
4. Right-click the project canvas, create a volume for the service and set its mount path to `/app/data`. This keeps the map history when the bot is redeployed.
5. Press **Deploy** at the top of the canvas. The log should say the bot is online.

New accounts start on a 30-day trial. When it ends, choose the Free plan and redeploy, or the bot stays off. Railway deletes a trial account's volume 30 days after the trial ends, so don't wait.

### Back up what the bot knows

Levels, linked accounts and most kill counts are only on the volume, and nothing can bring them back. You need [Railway's command-line tool](https://docs.railway.com/cli), signed in and linked to the project (`railway link`).

- **Copy:** make a new folder for each copy, such as `data/backup-2027-01-25`, so a bad copy never replaces a good one. Git ignores everything in `data`. Run `railway volume files download /state.json data/backup-2027-01-25/state.json`, and the same for `battles.json`. Leave out `shares.json`, because it holds your friends' private keys. If it's lost, they use `/share` again.
- **Put back:** run `railway volume files upload data/backup-2027-01-25/state.json /state.json --overwrite`, and the same for `battles.json`. Then restart the bot right away, because it only reads these files when it starts and saves over them while it runs.

## Make the teams fair

The bot learns from your past custom games: who makes more kills than their teammates, and who wins, with whom and against whom. This needs a Steam account, and only the person who created the Discord bot sets it up.

1. Sign in with Steam on [AoE4 World](https://aoe4world.com), then open [its overlay page](https://overlay.aoe4world.com) and copy the link it makes.
2. Add the link as `AOE4WORLD_LINK`, next to `DISCORD_TOKEN`: in `.env` on your PC, or under **Variables** on Railway. It contains your private key, so don't share it.
3. Restart the bot. The log should say how many custom games it read.

Then tell it who is who with `/skill`. Only the person who created the Discord bot and Scout mods can use it, and only they see the reply. Ratings are shown only to the person who created the Discord bot. Everyone else just gets a confirmation.

- **account**: the player's name in AoE4. The bot can then use all their past games. If someone has two accounts, use the command twice. If you skip this, the bot tries to work it out from who is in each game. That takes at least 3 games, and after 25 it still misses about half the accounts, so linking them yourself is better. Until then the person counts as average. Below the ratings, it lists the accounts that aren't linked yet.
- **level**: how strong they are today, compared with your group. Set it for people who are new to the group, because the bot can't know them yet. Your answer counts as much as the kills in 3 games, so after that the bot mostly goes by how they play. It doesn't need a level for regulars.
- **Don't rate**: for anyone who doesn't want a rating. They always count as average, and the bot doesn't keep which account is theirs.

Good to know:

- It only sees games you played in. Games under 5 minutes count as restarts and are ignored. 1v1s don't change anyone's rating.
- It saves your custom games, with everyone's in-game names, next to the map history. For profiles it also keeps the civs and game lengths, and what happened inside the games in `data/battles.json`.
- If someone changes their Steam name, they keep their rating and past games. The new name shows up in `/skill` within about an hour of AoE4 World having it.
- Without the link, teams are balanced using only the levels you set.

## Change the maps

Edit `maps.json`, then restart the bot. Delete a line to remove a map. To add one, only the name is needed: `{"name": "West Lake"}`. Game lengths and a picture are optional. Keep at least 13 maps, or the 10-game rest gets shorter.

To add a picture, save it in `maps/`, add its file name as `image`, and run `node art/bake.js`. That needs Chrome and [ffmpeg](https://ffmpeg.org) on your PC, takes about 10 seconds, and draws the pictures the bot posts into `art/`. The computer that runs the bot needs neither.

The banners on profiles are drawn by `node art/banners.js`, from one file per civ in `art/drawings/`. A second banner for a civ ends in `_2`, and each profile shows either one. Add the civ's name as well to draw just that one. Civ names, titles and banner descriptions are in `civs.json`. A civ without a drawing gets a plain banner.

Soldier names are in `units.json`. When the game gets new units, run `node update-units.js`. Until then profiles don't count those.

The small icons in the messages are in `art/icons/`. The bot uploads them to its own Discord app the first time it starts.

## Check the rules still work

`npm test`

Map types, game lengths, soldier names and match summaries come from [AoE4 World](https://aoe4world.com). The map pictures are the ones from Age of Empires IV itself. The font in the pictures is Marcellus (`art/font/OFL.txt`). Not affiliated with Microsoft.
