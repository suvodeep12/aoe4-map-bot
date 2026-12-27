# Swap two players, and discard a game: short design

2026-12-27. Status: approved and built. Builds on [new teams by group vote](new-teams-vote-design.md), [substitutes](substitutes-design.md) and [one lobby for up to 8](open-lobby-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

In Scout's first real game, the group rejected the first teams and then the new ones. They only wanted to swap one player, but Scout had nothing left to offer. They made their own teams in the AoE4 lobby, and couldn't tell Scout to forget the ones it had posted.

## Goals

- The group can fix Scout's teams without starting over.
- Teams or games that aren't used leave nothing behind.

## What would make it a failure

- One person picks their own teammates.
- Changing teams takes longer than arguing about them.
- There are more buttons under the teams than today.

## What the group sees

"Vote for new teams" is replaced, so there are still at most three buttons:

```
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
[Next game] [Change or discard] [Take someone's place]
```

Only the person who presses it sees the next question:

```
What do you want to do? More than half the players have to agree.
[Swap two players] [New teams from Scout] [Remove a player] [Discard game]
```

For a swap, they press one name from Team 1 and then one from Team 2. Scout posts the request and pings the players:

```
Ana wants to swap Ben and Eli
5 of the 8 players have to agree. Still to answer: Ben Cam Dev Eli Fay Gus Hal
[Agree · 1 of 5]
```

At the fifth press, the old teams and the request each shrink to one line, and Scout posts the new teams.

A discarded game shrinks to one line: "4v4 on Mountain Pass · discarded by Ana".

## Rules

| Situation | What happens | |
|---|---|---|
| Swapping | One player from each team trades places. The map stays | Decided |
| Who can ask | Any player in that game. Asking counts as their vote | Proposed |
| Who decides a swap or new teams | More than half the players: 5 of 8, 4 of 7, 4 of 6. The host and mods have no extra say | Proposed |
| How often | Swaps: as often as more than half agree. New teams: once per game, and only with 5 players or more, as today | Proposed |
| Discarding | The host or a Scout mod can do it alone. Anyone else needs more than half the players | Proposed |
| What discarding undoes | Scout forgets the teams it posted, and the map can be offered again. All open requests for that game close | Decided; freeing the map is proposed |
| You play that map anyway | The game counts as normal, with the teams you really played, and the map rests | Proposed |
| How long | 20 minutes after the newest teams, for every change. New teams and extra players had 10, but today you were still in the AoE4 lobby about 10 minutes after the second teams | Proposed |
| Is the swap fair? | Scout doesn't say, because a warning would show who it thinks is stronger. The new teams no longer say "Balanced teams" | Proposed |
| Several requests at once | The first one that passes wins, and the others close | Proposed |
| Scout restarts during a request | The request is lost, and people can ask again, as today | Proposed |

**A swap can make teams less fair.** In simulations, Scout's 4v4 teams gave the favourite a 53% chance on average, and 61–69% after a random swap. That is why more than half have to agree.

## Added later: remove a player

2026-12-27. Status: approved and built. A friend joined a 3v3 as an extra player to test Scout, and nobody could take them out again.

"Remove a player" is one more choice in the private question. Scout posts new teams without them, on the same map.

| Situation | What happens | |
|---|---|---|
| Who decides | A Scout mod or the player themselves, alone. Anyone else, including the host, needs more than half the players, because hosts can't remove people from a lobby either | Decided |
| Agreeing to a request | If someone who can decide alone presses Agree, that is enough. This also goes for discarding | Proposed |
| The teams | Scout evens them out again and moves as few of the others as it can | Decided |
| How long | 20 minutes, like the other changes. At least 2 players have to be left | Decided |
| A host who was removed or replaced | Can't discard the game alone anymore | Proposed |

**Why Scout doesn't only take the name out:** in 3,000 made-up games where a seventh player joined a 3v3 and left again, the favourite's chance was 74% on average that way, and 54% when Scout evened the teams out. The teams from before the seventh player joined came back in about half the games.

## Dropped: levels that count from the day you set them

I suggested this and called today's way a flaw. I tested it before writing this. It made the teams worse in 10 of 12 cases, about the same in one and slightly better in one. Simulated on your 144 real team line-ups, with made-up strengths. The numbers are for right after you set the levels. Each one is the favourite's real chance of winning, so 50% is perfectly even.

| How far off your levels are | No levels | Today's way | The change I suggested |
|---|---|---|---|
| About half a point | 61–67% | 58–60% | 59–61% |
| About 1.5 points | 61–67% | 59–63% | 64–65% |
| About 2.5 points | 61–68% | 61–66% | 66–68% |

Today's way combines your judgement with every past result. That was about as good as the other two or better in nearly every case. So a player you call Average can still show 7.0 if they won a lot. If you're sure that's wrong, choose a lower level.

Setting a level for everyone who plays often is still what helps the most.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **One button that opens a private choice (my pick)** | No extra buttons under the teams | One more press for whoever asks |
| A separate button for each action | Fewest presses | Five buttons under every result |
| The host moves players freely | Fastest | One person decides the teams, and gets blamed |
| Vote between 3 sets of teams, like the maps | People accept what they chose | An extra vote every game. Today's agreed teams wouldn't have been among them: by past results, Scout ranks them 26th of 35 |

## For the builder

- Requests for a swap, new teams and a discard work like the ones for taking someone's place. Reuse that message, its checks and its closing, with more than half the players instead of 2.
- Remember the result message and the host with the teams Scout saves, so the right game is changed or forgotten. Today it is found by map name.
- Whether new teams were already used has to survive a restart, so keep it in the message, as today.
- Result messages already in the channel have the old "Vote for new teams" button. It should open the new choice.
- Discarding must not free a map if a real game on it was read since the teams were posted.
- With 2 players, leave out the swap. With 4 or fewer, leave out new teams.
- The three time limits become one.
- Update `README.md`, `PRODUCT.md`, `DESIGN.md` and the older designs.
- Checks to add: a swap trades exactly two players; it needs more than half; nobody votes twice; outsiders can't ask or vote; swaps can happen twice but new teams once; only the host and mods discard alone; discarding frees the map and forgets the teams; a discarded game's requests are closed; old buttons still work.

## Not in this version

- Moving a player without a trade
- Starting again with the same players after discarding. Type `/aoe4`, and people join by voting
- Learning from which teams the group rejects
