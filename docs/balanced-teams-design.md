# Balanced teams: short design

2026-12-27. Status: waiting for approval. Builds on [the first design](aoe4-map-bot-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group spends a long time in the pre-game lobby deciding teams, because some players are much better than others. Scout's random teams don't settle that.

## Goals

- Teams close enough in strength that nobody reopens the discussion (decided)
- No ratings shown in the channel (decided)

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

No numbers, team totals or list of who is rated.

## What you do

| You type | What happens |
|---|---|
| `/skill @Ana 7` | Rates Ana 7, from 1 to 10. 10 is the best in your group, and the rating is for how they play today |
| `/skill @Ana 0` | Deletes Ana's rating |
| `/skill` | Lists all the ratings |

Only you see the replies.

## Rules

| Situation | What happens | |
|---|---|---|
| Where ratings come from | You set them by hand | Proposed |
| Who can use `/skill` | People with "Manage Server". Discord hides the command from everyone else | Proposed |
| Which teams are picked | One at random from the splits within 2 points of the closest one | Proposed |
| Someone has no rating | They count as a 5 | Proposed |
| Nobody in the game is rated | Random teams, and the message doesn't say "balanced" | Proposed |
| Uneven numbers after Start now | Team totals are still matched, so the smaller team gets stronger players | Proposed |
| Honesty | Scout says the teams are balanced. It never calls them random when ratings were used | Proposed |

Deleting every rating turns the feature off.

## How even it gets

Tested on five made-up groups of 8. The gap is the difference between the two team totals.

| | Random (today) | Balanced |
|---|---|---|
| Four of the groups | 5 to 7 points on average, 20 at worst | 0 to 3 points |
| The group with one player far above the rest | 8 points on average, 11 at worst | 5 to 7 points: no split is truly even |
| Different splits to pick from | 35 | 7 to 22 |

In 2v2 there are only 3 possible splits, so the same four players will often get the same teams.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Your own ratings, not shown (picked)** | Works for everyone; nothing to link | You have to notice when a rating is off |
| Public AoE4 ratings | Neutral | Many players haven't played for many seasons, so an old Conqueror rating is too high |
| Ratings that learn from results | Results settle arguments | Someone reports every winner, and it takes many games |
| Keep the strongest apart, no ratings | Stores nothing | Only roughly fair |
| Two captains pick | People decide | Adds a step, and someone is picked last |

## For the builder

- The saved file on Railway has no ratings in it yet, so a missing list must count as empty.
- Every slash command currently starts a game, so `/skill` needs its own path.
- Ratings live in the same saved file as the map history. Never write them to the log.
- Checks to add: strong players end up split, unrated games stay random, no player is lost, odd numbers still work.
- The README says "two random teams" and needs updating.

## Not in this version

- Learning from results. It can be added later using the same ratings.
- Separate ratings for 2v2, 3v3 and 4v4
