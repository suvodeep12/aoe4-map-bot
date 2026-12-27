# New teams by group vote: short design

2026-12-27. Status: approved and built. Changed later by [swap and discard](change-teams-design.md): the vote is now one of the choices under "Change or discard", and works for 20 minutes. Builds on [balanced teams](balanced-teams-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group spends about 14 minutes between in-house games, much of it deciding teams and maps. Scout posts fair teams, but if someone objects there is no way to change them, so the discussion moves back to the lobby.

## Goal

The discussion ends in Scout, with one quick vote (decided).

## What would make it a failure

- One unhappy player can hold up everyone else.
- The vote becomes a second round of arguing.

## What the group sees

```
Map: Altai · balanced teams
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
[Next game, same players]  [Vote for new teams · 2 of 5]
```

At the fifth vote, that message changes to "teams changed by group vote, see below". Scout posts the final teams and pings everyone:

```
Map: Altai · balanced teams, changed by group vote
Team 1: Ana, Eli, Cam, Gus
Team 2: Ben, Fay, Dev, Hal
[Next game, same players]
```

## Rules

| Situation | What happens | |
|---|---|---|
| Who can vote | Players in that game, one vote each | Decided |
| How many votes | More than half: 5 of 8, 4 of 7, 4 of 6 | Decided |
| How often | Once per game. The second teams are final | Decided |
| Which new teams | The closest teams that aren't the rejected ones, with as many new teammates as possible | Proposed |
| The map | Stays the same | Proposed |
| How long | 10 minutes after the teams are posted. After that the game has probably started | Proposed |
| 2v2 | No button, because the other possible teams are clearly less fair | Proposed |
| Scout restarts during a vote | The votes so far are lost, and people can press again | Proposed |

## Is the second choice still fair?

Tested on your real line-ups. The number is the favourite's chance of winning by Scout's own ratings, so 50% is perfectly even.

| Players | Teams you really played | Scout's first teams | Best other teams |
|---|---|---|---|
| 8 | 65% | 55% | 53% |
| 7 | 63% | 53% | 52% |
| 6 | 71% | 54% | 54% |
| 4 | 62% | 56% | 64% |

Scout doesn't always pick the very closest teams, because it also mixes up teammates. That's why the second choice can be slightly closer.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Group vote (picked)** | One player can't hold everyone up; nobody gets blamed | Needs several people to press a button |
| Whoever started the game decides | Fastest | People argue with that person instead |
| Nobody can change teams | Nothing to build | Works only if everyone accepts Scout's word |

## For the builder

- The same teams must be ruled out explicitly. Otherwise they come back 83% of the time in 2v2 and 16% in 3v3.
- Scout matches accounts to players using the teams it posted, so the saved teams must be replaced with the new ones.
- Checks to add: a majority is needed, nobody votes twice, outsiders can't vote, the new teams differ, it works only once, it stops after 10 minutes.

## Not in this version

- Replacing someone who leaves after the teams are posted. Built later: see [substitutes](substitutes-design.md).
