# Call for players: short design

2026-12-27. Status: approved and built.

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

`/aoe4` pings nobody, so people who aren't looking at the channel miss that a game needs them.

## What would make it a failure

- People get pinged who never asked for it.
- Someone uses it to spam the server.

## What the group sees

Everyone who wants pings types `/pingme` once. Typing it again turns them off. The host gets one new button under Host controls, **Call for players**. Scout then posts:

```
2 more players needed for 4v4
Gus Hal Ivy
[Join]
Type /pingme to turn these pings on or off.
```

## Rules

| Situation | What happens | |
|---|---|---|
| Who can call | The host, or a Scout mod | Decided |
| Who gets pinged | People who turned pings on and aren't in the lobby or blocked | Proposed |
| Join | Works on the call itself, and tells the person privately where to vote | Proposed |
| People join or leave | The number changes, without a new ping | Proposed |
| The game is full, started or cancelled | The call shrinks to one line, without Join | Proposed |
| How often | One call every 15 minutes, for the whole server | Proposed |
| Calling again for the same lobby | The new call replaces the old one | Proposed |
| Nobody to ping | Only the host is told. Nothing is posted, and it doesn't use up the 15 minutes | Proposed |

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Scout's own list (picked)** | No new permission; skips people who already joined | The ping is a list of names, and the list starts empty |
| A Discord role | One tidy ping | Scout needs "Manage Roles", and people already in get pinged too |
| Everyone who has played through Scout | Nobody has to sign up | Pings people who never asked |
