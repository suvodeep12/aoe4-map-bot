# Substitutes: short design

2026-12-27. Status: approved and built. Changed later by [one lobby for up to 8](open-lobby-design.md): a late friend can also join as an extra player. Builds on [new teams by group vote](new-teams-vote-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

When someone drops out after the teams are posted, the group has to start a new game, get one player to leave and another to join, and vote for a map again.

## Goal

One person leaving no longer costs a new map vote.

## What would make it a failure

- Someone who still wants to play is pushed out.
- People swap in and out until they get teams they like.

## What the group sees

A new player presses the third button:

```
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
[Next game, same players] [Vote for new teams · 0 of 5] [Take someone's place]
```

Only they see the next question:

```
Who can't play? If the swap is confirmed, you take their place.
[Ana] [Ben] [Cam] [Dev]
[Eli] [Fay] [Gus] [Hal]
```

They press Hal. Nothing changes yet. Scout posts a request and pings the players:

```
Ivy wants to take Hal's place
Hal or a Scout mod can confirm alone. Otherwise, 2 of these players can: Ana Ben Cam Dev Eli Fay Gus
[Confirm · 0 of 2]
```

Once it's confirmed, the old teams and the request each shrink to one line. Scout posts the new teams on the same map, and pings all 8 players and Hal.

## Rules

| Situation | What happens | |
|---|---|---|
| Who can ask | Anyone in the channel who isn't in the game | Proposed |
| Who confirms | The player being replaced or a [Scout mod](mods-design.md), alone, or any 2 others in the game | Decided |
| Asking twice | One request per person per game. Picking someone else changes the first request, without a new ping | Decided |
| Which new teams | One of the closest splits, moving as few people as possible | Proposed |
| How long | 20 minutes after the teams are posted. The shortest map usually takes 21 | Proposed |
| Vote for new teams | Starts again at 0 if it was still open. If the teams were already changed by vote, they can't be again | Proposed |
| Two requests at once | The first one confirmed wins. The other person has to ask again under the new teams | Proposed |
| Scout restarts during a request | The request is lost, and people can ask again | Proposed |

## Are the new teams still fair?

Simulated on 2026-12-27 with made-up players, not your real games. The number is the favourite's chance of winning, so 50% is perfectly even.

| Players | New player just takes the empty seat | Scout's new teams | Others who change sides |
|---|---|---|---|
| 8 | 62% | 53% | about 1 |
| 6 | 63% | 55% | about 1 |
| 4 | 63% | 58% | fewer than 1 |

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **The new player asks, the group confirms (picked)** | Works when the leaver is offline; nobody can push someone out alone | One more message, and one or two more presses |
| The new player asks, no confirmation | Fastest | Anyone who can see the channel can push a player out |
| The leaver gives up their seat | Nobody is replaced by mistake | Fails if they are already offline |
| A current player picks the substitute | Works too | More presses |

## Not in this version

- Stopping 2 players from working together to push someone out. Everyone sees the request and who confirmed it.
- Adding a player to a game that started with empty seats.
