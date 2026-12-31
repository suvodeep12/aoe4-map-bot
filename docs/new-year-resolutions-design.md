# New Year's resolutions: short design

2026-12-31. Status: approved, built and live since 2026-12-31. Builds on [Guess who](guess-who-design.md) and on the private confession that comes with your own [profile](player-profiles-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change. Names and numbers in the example are made up.

## Why

It's New Year. A command tells each person what they could do differently in 2027: a civ they might like because of the civs they play, and a fix for a mistake they really make (decided). Be as creative as possible (decided).

The idea in one line: **Scout has written your New Year's resolutions for you.**

## What would make it a failure

- A tip would fit anyone. "Make more villagers" is worthless without your own numbers.
- Somebody feels exposed in front of the group.
- Scout names a mistake that was just one bad evening, or suggests a civ the person can't play.

## What someone sees

Ana types `/resolutions`. Only Ana sees this:

```
Just between you and Scout
## Your Town Center goes to lunch at minute ten

Try the House of Lancaster. Your last 40 games were all Knights
Templar. Scout admires the loyalty and is a bit worried. With
Lancaster, every Manor brings in food and wood by itself, even
while you're busy fighting. @Ben has played them 21 times and
can show you where to put the Manors.

When you go home to order soldiers, order two villagers first.
In 6 of 9 games, your Town Center went more than 100 seconds
without making one. At minute 15 you have 30 villagers, and the
other players have 44. Aim for 40. You've done it once.

Also worth building: a second Town Center. In 7 of those 9
games, the first one did all the work alone.

-# Counted from the 9 games Scout could look inside, up to
   30 December 2026

[ Show everyone ]
```

The first sentence or label of each paragraph is bold. "Show everyone" posts the same words in the channel, under "Ana's New Year's resolutions".

## The three parts

1. **A civ to try.** Since you play this, you might like that. Then a true reason from the game, and a friend here who knows that civ and can show you. If possible, the civ also helps with part 2.
2. **One habit to change,** written as "when this happens, do that", with your number, the others' number and something to aim for. If the games show no clear mistake, Scout says so and makes a strength stronger. It never invents one.
3. **One goal for the year.** Personal and a bit silly: the one civ you've never won with, the map that always beats you, the relic you've never brought home. If someone hasn't played here for months, it's "come back".

About 120 words in total. Drawn at phone width, the longest cards still fit on one screen. The three parts are fixed, the sentences aren't: if five friends press "Show everyone", it shouldn't look like one form filled in five times.

## What was decided

| Topic | Decision | |
|---|---|---|
| Aim | What to do differently in 2027: which civ to try, what to improve | Decided |
| Shape of a tip | "Since you play these civs, you might like that one." "Since you make this mistake, do that" | Decided |
| Teammates | No tips about who to play with. Scout makes the teams | Decided |
| Command | `/resolutions`, without options. You only get your own | Proposed |
| Who sees it | Only you, because it names a weakness. "Show everyone" makes it public | Proposed |
| Who writes them | Claude, once, in a session on your PC. No AI in the bot | Proposed, as you chose for `/guess` |
| Who reads them first | You, all 23, before anything goes online | Proposed |
| Who has them | The 23 people with 10 or more team games | Proposed |
| People whose account isn't linked | 4 of the 23 can't open theirs until they use `/share` or a mod links them with `/skill`. Nobody else can open it for them | Proposed |
| None yet | "Scout hasn't written your resolutions yet. They come with the next round." | Proposed |
| How long they stay | All year, until you upload a new round or remove the file | Proposed |
| Telling the group | You post one line yourself. Scout doesn't announce anything | Proposed |

## Rules for the words

- Every number is counted from that person's games, and a script recounts it before the text goes online.
- Before calling something a mistake, check that it isn't the civ, one very long game or the way Scout counts. The first draft had five of those, for example an upgrade that this person's civ doesn't have.
- Count each account on its own first. Friends lend each other accounts, so one that's linked to a person may hold someone else's games. Two accounts in the same game are two people.
- "You might like", never "you'll love". The civ is a guess.
- Only suggest a civ from the base game or from an expansion that person has already played something from. Scout can't see who owns what, so this is the best sign there is.
- Game facts come from the game's own texts, not from memory.
- Say what to do, not what to stop.
- Another person may be named for something they're good at or for a game you both played. Never tell someone about another person's weakness.
- As everywhere in Scout: English only, no "he" or "she", no jokes about a people or a country.
- Wins and losses may appear, because the card is private and only its owner can show it. No ratings.

## What the games can and can't prove

I tested this before writing, because a wrong tip is worse than none.

| Question | Answer |
|---|---|
| Can a formula pick a civ someone will like? | No. Six ways, tested on 61 times that someone tried a civ and kept playing it, were as good as guessing. So the civ is written by hand with a reason, and called a guess |
| Do mistakes repeat, or are they bad luck? | Some repeat: few villagers, long breaks in the Town Center, late economy upgrades, few units, few upgrades. These are used |
| What doesn't repeat? | Villagers lost to raids, unspent resources, early army size, and bad maps. These aren't called a habit, with one exception: one person had a smaller army than the others in 7 of 8 games |
| Will the tips win games? | Not proven. Teams with more upgrades won 65 of 84 games and teams with more units won 67 of 85, but winning also gives you more of both. More villagers at minute 15 won only 9 of 19 |
| Is "more villagers" still good advice? | Yes. Guides agree that a Town Center should never stand still, and 19 games are too few to argue with that |

Two findings from research shaped the wording. Plans in the form "when X, do Y" are kept clearly more often than plain intentions ([94 studies](https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f)). And New Year's resolutions to do something succeeded more often than resolutions to avoid something, 59% against 47% ([Oscarsson and others, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7725288)). I read summaries of both, not the full papers.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Claude writes them once, only you see yours (picked)** | The most personal, no running cost, and it reuses what `/guess` and the confession already do | Gets old, and new players wait for the next round |
| Scout builds tips from rules | Always up to date, for everyone | The same sentences for everyone, which you turned down for the recaps. And no rule could pick a civ better than chance |
| AI writes on demand | Always new and personal | Costs money for each use, which you turned down for `/guess`. Nobody reads a tip before it's sent |

## What this makes harder later

- Texts don't notice when someone improves. By summer some will be wrong, and a new round needs you, Claude and an upload.
- Counting whether someone kept a resolution would need each goal as a number next to the text. Scout saves games from now on, so that can still be added and count from 1 January. Goals from match files, such as villagers at minute 15, need the match file of each game, from the PC of someone who played in it.

## For the builder

- **The job:** the command, the private card, its button, the checks and the docs, on a tested branch. Writing and recounting the texts isn't part of it.
- **Going live needs the owner's yes, in this order:** the owner approves the texts, the file is uploaded, the branch is merged and pushed. Railway runs `main`, so a push puts it live.
- The texts are in `data/resolutions.json`, by AoE4 account: `{ title, body, sure }`, the same shape as `data/guesses.json`. Someone with several accounts is in there once per account.
- `readUpload` and `guessOf` in `guesses.js` already read the file and fill in `{12345}` with a player's name. Use them as they are.
- The private card with a button that makes it public already exists: `confessionCard`, `readConfession`, `confessed` and `confess`. Do the same with its own button id (`resolutions`), the label "Show everyone" and the line "@Ana's New Year's resolutions". Both cards share the same code. The words are `## title`, the body and the small last line in one text, so the button can copy them exactly.
- Two quick presses must not post it twice. `confess` shows how.
- The command has no options. If someone's account isn't linked, say: "I don't know your AoE4 account yet. Link it with /share, or ask a Scout mod to do it with /skill." The text in `whoIsMeant` doesn't fit, because it mentions the name option.
- Nobody gets a ping, also not in the public version. `card` already takes care of that.
- The repository is public. Never commit the texts, and use made-up ones in tests.
- Uploading: `railway volume files upload data/resolutions.json /resolutions.json --overwrite`. Safe while the bot runs, because it never writes this file.
- Add the command to `README.md`, `PRODUCT.md` and `DESIGN.md`.
- Checks to add: the longest text fits, the card is private, the public one says exactly the same and pings nobody, an account that isn't linked, no text yet, and a missing file.
- Only show a text to accounts that were linked on purpose, with `/share` or `/skill` (`knownAccounts`). Scout also matches accounts by itself, and a wrong match would show someone another person's private text.

## Not in this version

- Counting progress, reminders, and a "how did it go" post in December 2027.
- Scout announcing the command.
- Reading somebody else's resolutions.
- New texts for people who join in 2027.
