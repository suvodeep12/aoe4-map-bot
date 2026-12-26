# Balanced teams: short design

2026-12-27. Status: approved. Part 1 is built, part 2 is not. Builds on [the first design](aoe4-map-bot-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group spends a long time in the pre-game lobby deciding teams, because some players are much better than others. Scout's random teams don't settle that.

## Goals

- Teams close enough in strength that nobody reopens the discussion (decided)
- No ratings shown in the channel (decided)
- As little friction as possible (decided)
- Ratings adjust by themselves after each in-house game (decided)

## What would make it a failure

- Someone stops playing because of it. At least one player has said they won't play with a bot rating (MMR), and this is one.
- Starting a game takes longer than it does now, or stops working because AoE4 World is down.

## What the group sees

Joining and voting don't change. The result gains two words:

```
Map: Altai · balanced teams
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
```

No ratings, team totals or list of who has been rated.

## What you do

Once, for each player who stands out, type `/skill @Ana` and pick from a menu:

- Much stronger
- Stronger
- Average
- Weaker
- Don't rate

Everyone starts as Average, so skip those players. Go by how they play today, compared with your group. Scout's reply, which only you see, lists everyone's current rating.

Also once: sign in with Steam on AoE4 World, copy the link its overlay page makes, and save it as a private setting on Railway. The link holds your player number and private key, so never post it.

Per game, there is nothing to do except play the teams as Scout posted them.

## Part 1: balanced teams

| Situation | What happens | |
|---|---|---|
| Who can use `/skill` | People with "Manage Server". Discord hides the command from everyone else | Proposed |
| Starting ratings | Much stronger 10, Stronger 7, Average 5, Weaker 3 | Proposed |
| Which teams are picked | One at random from the splits within 2 points of the closest one | Proposed |
| Don't rate | The player always counts as 5 and never changes. Scout saves only that they aren't rated | Proposed |
| Everyone in the game counts as 5 | Random teams, and the message doesn't say "balanced" | Proposed |
| Uneven numbers after Start now | Team totals are still matched, so the smaller team gets stronger players | Proposed |
| Honesty | Scout says the teams are balanced. It never calls them random when ratings were used | Proposed |

## Part 2: ratings that adjust

When someone starts the next game, Scout asks AoE4 World for your custom games since the last one. If it finds the game, winners go up and losers go down by the same amount.

| Result | Each player moves |
|---|---|
| Even teams | 0.3 points |
| Clear favourites win (5 points ahead) | 0.15 |
| Clear underdogs win (5 points behind) | 0.45 |

| Situation | What happens | |
|---|---|---|
| Whose account is used | Yours only. Nobody else links anything | Proposed |
| You weren't in the game | Ratings don't change | Proposed |
| No result, a different map or a different team size | Ratings don't change | Proposed |
| The game was restarted on the same map | Only the last one counts | Proposed |
| AoE4 World is down | The new game starts as normal. Scout tries again next time | Proposed |
| Players swapped teams in the lobby | Scout can't tell, so the wrong players move. Set their level again if it matters | Proposed |

**Not tested yet:** whether the private key returns your custom games with a winner. AoE4 World's own overlay reads them this way, but its guide doesn't explain the key. Part 2 starts with that test. If it fails, the fallback is "Team 1 won" and "Team 2 won" buttons.

## How even it gets

Tested on five made-up groups of 8, each player having a true strength from 1 to 10. The gap is the difference between the two teams' true strength.

| Way of rating | Average gap over all five groups |
|---|---|
| Random teams (today) | 6.5 |
| **Four levels, before any adjusting (picked)** | 3.1 |
| Exact ratings from 1 to 10 | 2.5 |

- In one group, one player was far above seven others of similar strength. Four levels did no better than random there, and even exact ratings left a gap of at least 5.
- In 2v2 there are only 3 possible splits, so the same four players will often get the same teams.

Adjusting is slow. In a simulated group with two players badly misjudged, the average gap fell from 6.5 to 3.9 after 20 games and 3.2 after 40. This assumes a team 5 points ahead wins 75% of its games.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Your own starting ratings, adjusted from results Scout looks up (picked)** | No work after a game; results settle arguments | Depends on AoE4 World; counts only games you play in |
| Same, with a "who won" button | Doesn't depend on another site | Someone presses it after every game |
| Same, adjusted by hand | Smallest | You have to notice when a rating is off |
| Public AoE4 ratings | Neutral | Many players haven't played ranked for many seasons, so an old Conqueror rating is too high |
| Keep the strongest apart, no ratings | Stores nothing | Someone picks players every game; only roughly fair |
| Two captains pick | People decide | Adds a step, and someone is picked last |

## For the builder

- The saved file on Railway has no ratings in it yet, so a missing list must count as empty.
- Every slash command currently starts a game, so `/skill` needs its own path.
- Ratings live in the same saved file as the map history. Never write ratings or the key to the log.
- The overlay link looks like `https://overlay.aoe4world.com/profile/<player number>/bar?...&apiKey=<key>`, so one setting is enough. Without it, Part 2 is off.
- "You" is the owner of the Discord application, which Discord can tell the bot. No extra setting is needed.
- The lookup must not delay or block the new post. Ask once per new game and don't poll. The site wants a User-Agent that names the app.
- Rating change: `0.6 × (result − expected)`, where result is 1 or 0 and expected is `1 / (1 + 10^(−gap / 10.5))`.
- Checks to add: strong players end up split, all-Average games stay random, no player is lost, odd numbers still work, winners and losers move by the right amount, "Don't rate" never moves, a game that doesn't match changes nothing.
- The README says "two random teams" and needs updating, along with the new setup step.

## Not in this version

- A "play again" button that keeps the same players for the next game
- Counting games you weren't in
- Separate ratings for 2v2, 3v3 and 4v4
