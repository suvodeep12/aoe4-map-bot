# AoE4 map bot

A Discord bot that gets Age of Empires IV custom games started quickly, on a different map each time.

Type `/aoe4` and pick 2v2, 3v3 or 4v4. Players join and vote on 3 land maps while the lobby fills. The bot then pings everyone with the map and two random teams. A map that was played can't be offered again for 10 games.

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

After that, run `npm start` whenever you want the bot online. It goes offline when you close the window or the PC sleeps.

## Change the maps

Edit `maps.json`, then restart the bot. Delete a line to remove a map. To add one, only the name is needed: `{"name": "West Lake"}`. A picture (saved in `maps/`) and game lengths are optional. Keep at least 13 maps, or the 10-game rest gets shorter.

## Check the rules still work

`npm test`

Map types, pictures and game lengths come from [AoE4 World](https://aoe4world.com). Not affiliated with Microsoft.
