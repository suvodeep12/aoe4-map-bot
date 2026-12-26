# Balanced teams: short design

2026-12-27. Status: waiting for approval. Builds on [the first design](aoe4-map-bot-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group spends a long time in the pre-game lobby deciding teams, because some players are much better than others. Scout's random teams don't settle that.

## Goals

- Teams close enough in strength that nobody reopens the discussion (decided)
- No ratings shown in the channel (decided)
- As little friction as possible (decided)

## What would make it a failure

- Someone stops playing because of it. At least one player has said they won't play with a bot rating (MMR).
- Starting a game takes longer than it does now.

## What the group sees

Joining and voting don't change. The result gains two words:

```
Map: Altai · balanced teams
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
```

No levels, team totals or list of who has been rated.

## What you do

Once, for each player who stands out, type `/skill @Ana` and pick from a menu:

- Much stronger
- Stronger
- Average
- Weaker

Everyone starts as Average, so skip those players. Go by how they play today, compared with your group. Scout's reply, which only you see, lists every level you've set.

There is nothing to do before or after a game. Use `/skill` again only when someone's level looks wrong.

## Rules

| Situation | What happens | |
|---|---|---|
| Where levels come from | You set them by hand | Proposed |
| Who can use `/skill` | People with "Manage Server". Discord hides the command from everyone else | Proposed |
| What a level is worth | Much stronger 10, Stronger 7, Average 5, Weaker 3 | Proposed |
| Which teams are picked | One at random from the splits within 2 points of the closest one | Proposed |
| Someone is set back to Average | Their saved level is deleted | Proposed |
| Everyone in the game is Average | Random teams, and the message doesn't say "balanced" | Proposed |
| Uneven numbers after Start now | Team totals are still matched, so the smaller team gets stronger players | Proposed |
| Honesty | Scout says the teams are balanced. It never calls them random when levels were used | Proposed |

Setting everyone back to Average turns the feature off.

## How even it gets

Tested on five made-up groups of 8, each player having a true strength from 1 to 10. The gap is the difference between the two teams' true strength.

| Way of rating | Average gap over all five groups |
|---|---|
| Random teams (today) | 6.5 |
| **Four levels (picked)** | 3.1 |
| Exact ratings from 1 to 10 | 2.5 |

- Four levels give most of the benefit of exact ratings, with less to decide.
- In one group, one player was far above seven others of similar strength. Four levels did no better than random there, and even exact ratings left a gap of at least 5.
- In 2v2 there are only 3 possible splits, so the same four players will often get the same teams.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Your own ratings, not shown (picked)** | Works for everyone; nothing to link | You have to notice when a level is off |
| Public AoE4 ratings | Neutral | Many players haven't played for many seasons, so an old Conqueror rating is too high |
| Ratings that learn from results | Results settle arguments | Someone reports every winner, and it takes many games |
| Keep the strongest apart, no ratings | Stores nothing | Someone picks players every game; only roughly fair |
| Two captains pick | People decide | Adds a step, and someone is picked last |

## For the builder

- The saved file on Railway has no levels in it yet, so a missing list must count as empty.
- Every slash command currently starts a game, so `/skill` needs its own path.
- Levels live in the same saved file as the map history. Never write them to the log.
- Checks to add: strong players end up split, all-Average games stay random, no player is lost, odd numbers still work.
- The README says "two random teams" and needs updating.

## Not in this version

- A "play again" button that keeps the same players for the next game
- Learning from results. It can be added later using the same levels.
- Separate levels for 2v2, 3v3 and 4v4
