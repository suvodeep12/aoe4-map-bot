# AoE4 map bot

A Discord bot that gets Age of Empires IV custom games started quickly, on a different map each time.

Type `/aoe4` and pick 2v2, 3v3 or 4v4. Players join and vote on 3 land maps while the lobby fills. The bot then pings everyone with the map and two teams. Teams are random until you rate players (see below). A map that was played can't be offered again for 10 games.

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

## Keep it online without your PC

These steps use [Railway](https://railway.com). Its Free plan needs no card.

1. Stop the copy on your PC first. Two copies with the same token get in each other's way.
2. Sign up with GitHub, press **New Project**, choose **GitHub repo** and pick this repository.
3. Choose **Add variables** (not Deploy Now) and add `DISCORD_TOKEN` with your token.
4. Right-click the project canvas, create a volume for the service and set its mount path to `/app/data`. This keeps the map history when the bot is redeployed.
5. Press **Deploy** at the top of the canvas. The log should say the bot is online.

New accounts start on a 30-day trial. When it ends, choose the Free plan and redeploy, or the bot stays off.

## Make the teams fair

Type `/skill`, pick a player and choose Much stronger, Stronger, Average or Weaker. Compare them with your group, and go by how they play today. Everyone starts as Average, so you only need to rate players who stand out. The bot then picks teams of nearly equal strength and labels them "balanced teams".

- Only people with "Manage Server" can use `/skill`, and only you see the reply, which lists every rating.
- **Don't rate** is for anyone who doesn't want a rating. They always count as average.
- Set everyone back to Average to get random teams again.

## Change the maps

Edit `maps.json`, then restart the bot. Delete a line to remove a map. To add one, only the name is needed: `{"name": "West Lake"}`. A picture (saved in `maps/`) and game lengths are optional. Keep at least 13 maps, or the 10-game rest gets shorter.

## Check the rules still work

`npm test`

Map types, pictures and game lengths come from [AoE4 World](https://aoe4world.com). Not affiliated with Microsoft.
