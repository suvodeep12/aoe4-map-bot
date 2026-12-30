# Guess who: short design

2026-12-30. Status: approved, built and put live on 2026-12-30. Builds on [player profiles](player-profiles-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change. The name and numbers in the example are made up.

## Why

A fun command that works out who someone is in real life from how they play: age, personality, looks and job (decided). It has to really try to be right, be as interesting as possible, and get a "wow" from everyone (decided).

## What would make it a failure

- The guess would fit anyone.
- Someone feels watched or insulted instead of amused.
- A number in it is wrong. Then nobody believes the rest.

## What the group sees

Someone types `/guess player:@Ana`. Scout posts this in the channel:

```
@Ana                                                  [ Ana's picture ]
## About 24, with a new job this year
_______________________________________________________________________
Last autumn, half of your weekday games started before 18:00. Then you
vanished for seven months. Now it's 7 of 80. Somebody put meetings in
your day.

You need 13 minutes to enjoy a win and 8 to get over a loss. That's
asking for a second opinion.

**Looks:** big headphones, and a hoodie from the place before this one.
**Job:** you're the one who ends up running the meeting.

-# Surest about the new job, least sure about the hoodie · Games up to 30 December 2026
```

The heading is the guess itself, so people read the surprise first and the proof after it. The last line shows which part is backed by games and which part is a joke, and up to which day the games were counted.

## What was decided

| Topic | Decision | |
|---|---|---|
| Aim | Really try to guess right | Decided |
| Who writes the guesses | Claude, once, in a session on your PC. No AI in the bot, because writing on demand costs too much | Decided |
| Who reads them first | You. For the first round you asked Claude to check them and put them live | Decided |
| Command | `/guess`, with the same two options as `/profile`: a player, or a name in AoE4. Without either, you get your own | Proposed |
| Who can use it | Everyone, on everyone who has a guess | Proposed |
| Where | In the channel, like `/profile`. Nobody gets a ping | Proposed |
| Picture | Only the person's Discord picture. The banner stays special to `/profile` | Proposed |
| Buttons | None | Proposed |
| Who has a guess | The 23 people with 10 or more team games on 30 December 2026 | Proposed |
| No guess yet | Only the person who asked sees: "Scout is still watching Ana. A guess comes with the next round." | Proposed |
| New round | You ask Claude for one. There's no fixed date | Proposed |
| Taking one out | If someone doesn't like theirs, you delete it and the command says "still watching" | Proposed |

## Rules for the words

- Every guess rests on at least one number about that person, counted from their games.
- Ages, looks and jobs are guesses, and the last line says so with a wink.
- **Never:** that someone loses a lot, ratings, win rates, money, health, faith, love life, being out of work, weight, attractiveness, skin or where someone is from.
- Moving house, a new job, studies and a month off are allowed. You decide per person if that's too personal.
- English only. No "he" or "she".

## Where the clues come from

Everyone's public ranked and Quick Match games on AoE4 World, plus the group's custom games. The public games are new for Scout: until now it only read yours. The bot itself still doesn't read them. Only a writing round does.

What works, tested on the first round:

- **Weekdays against weekends.** Someone who plays by day on weekends but not on weekdays has a job or lectures. Compare days, not games, and check that it isn't luck.
- **The server of each game.** A body clock that jumps looks like a move abroad, but may just be someone living at night. Compare their servers with everyone else's at the same hours. Three guesses about moving were wrong and were rewritten.
- **Two linked accounts in the same game.** Then somebody else plays on one of them, so don't treat their games as one person's.

What doesn't work: favourite weekdays, which turned out to be luck. Hours assume India time, and all 26 public profiles say India.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **Claude writes them once (picked)** | No cost for the bot, the most care per person, and you see everything first | Gets old, and new players wait for the next round |
| AI writes on demand | Always new | You found it too expensive. Needs a paid account, and nobody reads a guess before it's posted |
| Fixed lines in Scout | Free and always up to date | The same shape every time, which you turned down for the recaps |

## What this makes harder later

- A new round needs you, Claude and an upload. It never happens by itself.
- If you later want AI in the bot, the clues have to move into the bot too. Today they're worked out in a script outside the project.

## For the builder

- The guesses are in `data/guesses.json`, by AoE4 account: `{ title, body, sure }`. Someone with two accounts is in there twice. By account and not by Discord user, so a guess still works when someone gets linked later.
- The repository is public. Never commit the guesses, and use made-up ones in tests.
- Read the file each time someone uses the command, so a new round works without a restart. The bot never writes to it. A missing or broken file means nobody has a guess.
- `{12345}` in a body stands for another player's account. Replace it with `profileNames.who` when posting, so names stay current.
- `showProfile` works out who is meant. Move that part into a function both commands use, with the same private answers for an unknown name and an account that isn't linked. The rule of 10 games stays with `/profile`.
- The name option uses `suggestPlayers`. Autocomplete now checks for `profile` only.
- The card goes in `messages.js`, from `card`, `beside`, `text`, `line` and `small`, like `profileCard` without a banner.
- Blocked people can't use it, as with every command.
- Uploading a round: `railway volume files upload data/guesses.json /guesses.json --overwrite`. This is safe while the bot runs, because it never writes this file. Add it to `README.md`, and the command to `README.md`, `PRODUCT.md` and `DESIGN.md`.
- Checks to add: the card with the longest text, long names and no picture; a guess found through either of two accounts; another player's name filled in; no guess, a missing file and a broken file all give the private answer.

## Not in this version

- "That's me" and "Way off" buttons with a score for Scout. They'd suit it, but see first if the group likes the guesses.
- Guesses for new players between rounds.
- An announcement when a new round is live.
