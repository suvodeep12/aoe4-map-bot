# AoE4 map bot: short design

2026-12-27. Status: approved and built. Changed later by [one lobby for up to 8](open-lobby-design.md): there is no size to choose, and the host starts games with fewer than 8 players.

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group plays the same 4-5 maps every day because people refuse maps they don't know. Starting a game is also slow: choosing the map, waiting for players and splitting teams all take time.

## Goals

- Different maps every day (decided, top priority)
- Games start faster (decided)

## What would make it a failure

- The group drifts back to the same 5 maps.
- Using the bot takes longer than arguing about the map.

## How it works

1. Someone types `/aoe4` and chooses 2v2, 3v3 or 4v4.
2. The bot posts one message with Join and Leave buttons and 3 maps to vote on. Each map shows its picture and usual game length.
3. Players join and vote while the lobby fills. A vote also joins the game, and players can change their vote.
4. The vote closes 30 seconds after the last player joins, or as soon as everyone has voted. It also closes as soon as more than half of a full lobby has picked the same map, for example 5 of 8 (you asked for this later, to save time).
5. The bot pings all players with the map and two random teams.

```
AoE4 4v4                 [Host controls]
6 of 8 in

Altai        2 votes              [Vote]
Hideout      3 votes              [Vote]
French Pass  1 vote               [Vote]

[Join] [Leave]
```

## Rules

| Situation | What happens | |
|---|---|---|
| Which maps | The 36 land maps | Decided |
| How the map is chosen | Vote from 3 | Decided |
| Team split | Random for now | Proposed; you put balance lower |
| Repeats | A played map can't be offered for the next 10 games | Proposed |
| Tie, or nobody votes | Random pick among the tied maps | Proposed |
| Not enough players | The person who started the post can press Start now under Host controls; teams are split as evenly as possible | Proposed |
| Plans change | The person who started the post can press Cancel game under Host controls | Proposed |
| Someone leaves | Their vote is removed, and the 30-second countdown stops | Proposed |

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Vote from 3 (picked)** | People accept a map they chose; voting overlaps with waiting | The least strange of the 3 usually wins |
| Bot picks, one skip | Most variety | Someone gets stuck with a map they dislike |
| Each player bans maps | No arguing on the night | 8 players with 3 bans each could remove 24 of 36 maps |

## How it gets made (proposed)

- Node.js with one library, discord.js. Node is already on your PC.
- It runs on your PC. When the PC is off or asleep, the bot is offline.
- One small file stores open posts and the last 10 maps, so a restart loses nothing.
- The map list is a plain file, so you can add or remove a map without touching code.
- Map pictures are saved with the bot, so it doesn't load them from AoE4 World each time.
- Automatic checks cover the map draw, vote counting and team split.

## Not in the first version

- Skill-balanced teams
- Hybrid and water maps
- A ready check for people who joined and then went away
- A "play again" button
- Tracking who won

## Needed from you

- Permission to add a bot to the server ("Manage Server").
- A Discord bot created in your account, with its secret token pasted into a file on your PC. The build will come with steps for this. Never paste the token into chat.

## Not checked

- Whether all 36 land maps can be picked in a custom lobby. If one can't, delete it from the map list.
