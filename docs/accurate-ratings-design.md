# More accurate ratings: short design

2026-12-27. Status: approved and built. Builds on [balanced teams](balanced-teams-design.md). Changed later by [kills in ratings](kills-in-ratings-design.md): how strength is worked out, and what a level counts for.

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

You want Scout's ratings to be as accurate as possible. I take that to mean teams close enough that nobody argues.

## Goals

- Every regular has a level, because that helps accuracy the most.
- Scout can make uneven teams, as your group already does by hand.

## What would make it a failure

- Uneven teams appear when equal ones were fine.
- Ratings show up in the channel, or someone stops playing because of them.

## What changes

| Situation | What happens | |
|---|---|---|
| Even number of players | Equal teams, unless the favourite would have more than a 60% chance. Then Scout uses uneven teams, if every one it might pick is closer than the closest equal ones | Decided; 60% is proposed |
| How uneven | One player moves over: 1v3, 2v4 or 3v5. Never 2v6 | Proposed |
| Odd number of players | As today: 2v3 or 3v4 | Proposed |
| New teams by vote, and swaps | Follow the same rule | Proposed |
| 1v1 games | No longer change ratings. They still count for map history and for matching accounts | Decided |
| A new top level in `/skill` | "Far stronger, like 3 average players", which counts as 15 | Proposed |
| Today's top level | Still counts as 10. Its name becomes "Much stronger, like 2 average players", so the two are easy to tell apart | Proposed |
| Regulars without a level | Listed under the ratings in `/skill`, which only you see | Decided |

**Why a new level?** "Much stronger" counts as two average players. If the others are average, 3v3 and 2v4 are then equally lopsided, so uneven teams never help. They only help when someone is worth about three.

## What you see

The heading shows the real team sizes, also in the small line that is left when teams change. The note stays "Balanced teams":

```
3v5 on Altai
Won with 5 of 8 votes · about 31 min
Team 1: Ana, Ben, Cam
Team 2: Dev, Eli, Fay, Gus, Hal
Balanced teams
```

Below the ratings in `/skill`, only for you:

```
No level yet
@Ivy · Jon_the_Bold · Kestrel · and 12 more
To add one, use /skill with the player and a level. For an in-game name, pick their account too.
```

- It lists people with 10 or more team games who played in the last 90 days, most games first, 10 at a time. That is about 20 accounts today, minus those you already gave a level.
- Scout shows the Discord name if it knows whose account it is, and the in-game name otherwise.
- Someone set to "Don't rate" can appear under their in-game name, because Scout doesn't keep which account is theirs. Skip them.

## What the tests showed

**Real games.** 180 team games, predicting each of the last 150 from the games before it. Without your levels and linked second accounts, which are saved on Railway.

| Method | Winner predicted |
|---|---|
| Coin flip | 50% |
| Today | 57% |
| Today, ignoring 1v1s | 59%, which could be chance |

The first design reported 65% without levels and 68% with them. I couldn't reproduce that.

**Simulated players on your real line-ups.** The number is the favourite's real chance of winning, so 50% is perfectly even.

| Change | Before | After |
|---|---|---|
| A roughly right level for everyone | 63–67% | 61–63% |
| Uneven teams, strongest player worth 2 average ones | 62–63% | 62–63% |
| Uneven teams, strongest player worth 3 average ones | 72–73% | 68–71% |
| The same, with the new level | 72–73% | 64–67% |

The last three rows only count games with that player in them. The second and fourth were measured again with the finished code. With a player worth 3 average ones, about half of those games got uneven teams.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Improve what's there (picked)** | Most of the gain for the least change | Relies on your judgement of each player |
| The same, plus new rating maths | New players' ratings settle faster | Replaces the core for 1 to 2 points, and under half a point once everyone has a level |
| The same, but the group sets the levels | No single opinion decides | More work for everyone, and makes ratings more visible |

## For the builder

- Put the 60% rule in `closeSplits` in `game.js`, which both `splitTeams` and `swapTeams` use. 60% is a gap of 1.85 points. Reuse the win chance formula from `currentRatings` instead of copying it.
- Never return an empty team. With 2 players, always 1v1.
- Skip 1v1s in `currentRatings`, not in `readGames`. The current tests for it use 1v1 games, so they need team games instead.
- Saved levels are numbers, so renaming a level changes no data.
- `ratingList` already uses up to 3,000 of Discord's 4,000 characters. Make room for the new part, and keep the length test.
- Checks to add: equal teams when they're close; 2v4 when one player is worth three; never more than 2 apart; no empty team; a 1v1 changes nothing; the heading says 3v5; who is and isn't in "No level yet".

## Not in this version

- New rating maths, or levels set by the group. Both can be added later.
- AoE4 World's own custom-game rating. It made predictions slightly worse.
- Civilizations and maps. Not tested.
