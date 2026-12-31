# Kills in ratings: short design

2026-12-31. Status: built. You asked for balancing that is as good as it can be. Builds on [more accurate ratings](accurate-ratings-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

A win counts the same for everyone on the team, so it hardly shows who earned it. Kills do.

## What changes

| Situation | What happens | |
|---|---|---|
| Strength | Starts from someone's kills next to their teammates', allowing for how strong those teammates are. All wins and losses together then correct it | Proposed |
| Being on the winning side | Gives nothing extra, because kills are only compared inside a team | Proposed |
| A level from `/skill` | Counts as much as the kills in 3 games. So it matters for someone new, and kills take over for regulars | Proposed |
| New level "Much weaker, or new to the game" | For beginners. Before, "Weaker" was the lowest | Proposed |
| Games without kill counts | Still count as a win or a loss | Proposed |
| Unlinked accounts | `/skill` shows you "Not linked yet": accounts with 3 or more team games in the last 90 days. Their owners count as average until you link them. It replaces "No level yet", which regulars no longer need | Proposed |
| Which teams are picked | One of the splits within 0.5 points of the closest one (was 1), with the fewest teammates from the last game | Decided |

Nothing changes in the channel, and you have nothing extra to do.

## What the tests showed

**Your own judgement.** You described 19 regulars. This compares the order you gave with Scout's (1 is the same order).

| | Before | Now |
|---|---|---|
| With your levels | 0.87 | 0.91 |
| Without any levels | 0.45 | 0.90 |

You had seen an earlier version of the ranking when you answered, so these are a little generous.

**Real games.** Each of 155 team games predicted from the others, and the last 125 from only the games before them. Lower error is better, and a coin flip scores 0.693.

| | Before | Now | Difference |
|---|---|---|---|
| All other games | 0.642 | 0.616 | 0.026 ± 0.015 |
| Past games only | 0.649 | 0.635 | 0.014 ± 0.019 |

So real results point the same way, but 155 games are too few to prove it alone.

**Simulated players on your real line-ups.** A clear favourite has more than a 65% chance.

| Teams made with | Favourite wins | Games with a clear favourite |
|---|---|---|
| Random | 73% | 67% |
| Before | 62.6% | 36% |
| Now | 61.5% | 31% |
| Before, 300 games later | 60.9% | 28% |
| Now, 300 games later | 58.6% | 17% |
| Knowing everyone's exact strength | 53% | 1% |

## Why it can't be perfect

The last row is the limit for any method. What separates Scout from it is knowing people's strength exactly, and that only gets better with more games. Everything else I could measure turned out to be chance, see below.

## Tested and left out

| Idea | Why not |
|---|---|
| Public ranked ratings | Nothing on top of kills (0.001 ± 0.004) |
| Friends' shared games | Nothing on the last 60 games, and `/share` promises they don't count |
| Orders, units made, upgrades, kills per loss | All did worse than kills |
| Recent games count more | Predicted worse |
| Form and tilt | A good or bad game says nothing about the next one, also on the same evening (232 pairs, link -0.04). After a loss people make as many kills as usual |
| Better or worse on a civ or map | No difference beyond chance |
| Kills from match files on your PC | 11 more games, no gain. Even all 155 games would gain 0.2 points |
| One star or a weak link counts extra | No sign of it |
| Always the single closest teams | 0.1 to 0.4 points fairer, but the same people keep playing together |

## For the builder

- The code is `currentRatings` in `ratings.js`. Kill counts come from `battles.counts`, which the bot reads every hour and when a lobby opens, so the last game already counts for the next teams.
- Points mean the same as before, so `game.js` only needed the new 0.5.
