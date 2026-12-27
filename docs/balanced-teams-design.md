# Balanced teams: short design

2026-12-27. Status: built. You approved the first version, then asked for the smartest one I could make, so the learning and shortcuts below are my calls. Builds on [the first design](aoe4-map-bot-design.md). Changed later by [more accurate ratings](accurate-ratings-design.md): uneven teams, one more level, and 1v1s no longer count.

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

The group spends a long time in the pre-game lobby deciding teams, because some players are much better than others. Scout's random teams don't settle that.

## Goals

- Teams close enough in strength that nobody reopens the discussion (decided)
- No ratings shown in the channel (decided)
- As little friction as possible (decided)
- Ratings adjust by themselves after each in-house game (decided)

## What would make it a failure

- Someone stops playing because of it. This is a rating (MMR), and not everyone wants one.
- Starting a game takes longer than it does now, or stops working because AoE4 World is down.

## What the group sees

Joining and voting work as before, with two new buttons (below). The result gains two words:

```
Map: Altai · balanced teams
Team 1: Ana, Ben, Cam, Dev
Team 2: Eli, Fay, Gus, Hal
```

No ratings, team totals or list of who has been rated.

## What you do

Once: save your AoE4 World overlay link as a private setting, then use `/skill` to say which account is whose and how strong the standout players are. Both parts of `/skill` are optional. Per game, there is nothing to do.

## How Scout learns

| Situation | What happens |
|---|---|
| A game is about to start | Scout reads your new custom games first. If AoE4 World takes over 5 seconds, the game starts without them |
| Ratings | Every saved game is replayed from the levels you set. Winners go up and losers go down: 0.15 points for an even game, more after a surprise |
| Which games count | Two-team custom games you played in, of 5 minutes or more, with a clear winner. They don't have to be made by Scout |
| Players swapped teams in the lobby | No problem, because Scout uses the teams that were really played |
| Nobody said whose account is whose | Scout matches them from who is in each game, whichever team they play on. It needs 3 games or more, and a clear lead over the next best match |
| One person has two accounts | Both count towards the same rating |
| Which teams are picked | One of the splits within 1 point of the closest one, with the fewest teammates from the last game |
| Don't rate | The player always counts as 5. Scout never matches them to an account |
| Who can use `/skill` | You and [Scout mods](mods-design.md). At first it was anyone with "Manage Server" |
| Who can see ratings | Only you, as the bot's creator. Others who use `/skill` just get a confirmation |
| Honesty | Scout says when teams are balanced. It never calls them random when ratings were used |

## Fewer clicks, better maps

- **Add my voice channel** adds everyone in the starter's voice channel, if they fit. It's in the starter's private Host controls.
- **Next game, same players** opens a new post with everyone already in, and gives them 60 seconds to vote.
- The 10 most recently played maps rest, including maps played without Scout.
- Each map says when you last played it, or that it isn't in your saved games.

## What the tests showed

Tested on 2026-12-27 on 180 real custom games. Scout predicted each of the last 150 using only the games before it.

| Method | Winner predicted |
|---|---|
| Coin flip | 50% |
| Your levels for three players, no learning | 58% |
| Learning from results, no levels | 65% |
| **Both (picked)** | 68% |

- A later test on 180 team games couldn't reproduce these numbers. It got 57% without levels, so don't rely on this table.
- The levels were set after those games were played, so 68% is probably a little generous.
- A more complex method that refits all games at once did no better, so it was left out.
- By Scout's own ratings, the favourite had a 65% chance on average with the teams you really played, and 58% with Scout's teams.
- Matching accounts first went by who was on the same team as in Scout's post. In the first two real games, the group made its own teams, and then that finds only 2 to 3% of accounts, with up to 1.9% wrong. Going by who is in the game finds 17 to 30% after 10 games and 40 to 49% after 25, with under 0.1% wrong (simulated on your real line-ups, 2026-12-27).
- Linking three missing accounts by hand, one of them a second account, raised the winners predicted from 75 to 82 of 116. Your levels were set after most of those games, so both numbers are probably a little generous.
- In 2v2 there are only 3 possible splits, so the same four players will often get the same teams.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Your levels, adjusted from every custom game Scout can read (picked)** | No work after a game; results settle arguments; past games count too | Depends on AoE4 World; counts only games you play in |
| Same, with a "who won" button | Doesn't depend on another site | Someone presses it after every game |
| Same, adjusted by hand | Smallest | You have to notice when a rating is off |
| Public AoE4 ratings | Neutral | Many players haven't played ranked for many seasons, so an old Conqueror rating is too high |
| Keep the strongest apart, no ratings | Stores nothing | Someone picks players every game; only roughly fair |
| Two captains pick | People decide | Adds a step, and someone is picked last |

## Not in this version

- Counting games you weren't in
- Separate ratings for 2v2, 3v3 and 4v4
