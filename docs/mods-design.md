# Scout mods: short design

2026-12-27. Status: approved and built. Builds on [substitutes](substitutes-design.md) and [call for players](call-for-players-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

You want a few people to be able to stop abuse. Almost everyone in the server has a Discord admin or mod role, and that won't change, so Discord's roles can't decide who those people are.

## What would make it a failure

- Everyone ends up with the powers, so nobody is held back.
- Mods use the powers without anyone noticing.

## Rules

| Situation | What happens | |
|---|---|---|
| Who chooses mods | Only the person who created the Discord bot, with `/mods` | Decided |
| Lobbies | The owner and mods can use Host controls on every lobby, and can remove a player | Decided |
| Swaps | A Confirm from the owner or a mod is enough, but not on their own request | Decided; the exception is proposed |
| Blocking | `/block` stops someone from using Scout at all, and takes them out of open lobbies. Using it again unblocks them | Decided |
| Who can't be blocked | The owner and mods | Decided |
| Adding players | After the teams are posted, the owner and mods can add people without a vote, up to 8 players. Scout balances the teams again (added 2026-12-31) | Decided |
| Adding themselves | Not possible. They ask for a place, and someone else confirms, as with swaps | Proposed |
| No hidden use | Scout names whoever cancels a lobby, adds or removes a player, or confirms a swap | Decided |
| `/skill` | Only the owner and mods. Before, anyone with "Manage Server" could change ratings | Decided |
| Someone is blocked after the teams are posted | They stay in those teams until someone takes their place. "Next game, same players" leaves them out | Proposed |
| `/mods` or `/block` without a player | Shows the list, and changes nothing | Proposed |

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Scout's own list (picked)** | Discord roles don't matter | You have to choose the mods |
| Discord's permissions or a role | Nothing to set up | Almost everyone would be a mod, and admins can give themselves any role |
| Group vote to remove or block | Nobody has special powers | Slower, and needs enough people online |

## Not possible

A Discord admin can still delete Scout's messages or remove it from the server.
