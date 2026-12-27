# One lobby for up to 8: short design

2026-12-27. Status: approved and built. Changed later by [swap and discard](change-teams-design.md): an extra player can join for 20 minutes instead of 10. Builds on [the first design](aoe4-map-bot-design.md), [substitutes](substitutes-design.md) and [call for players](call-for-players-design.md).

"Decided" marks what you chose. "Proposed" marks a call I made that you can change.

## Why

Many times, 4 players in voice become 5 and then 6 before the first game starts. Scout can't handle that. A 2v2 lobby is full at 4, says "This game is full" to the next friend, and closes the vote within 30 seconds. After that, nobody can be added.

## Goal

A friend who shows up before the game starts gets in, and the teams are still fair.

## What would make it a failure

- The game starts while a friend is on the way.
- Teams keep changing as people arrive.
- Scout adds people who are only there to chat.
- Everyone waits because the host doesn't know they have to start.

## What the group sees

`/aoe4` no longer asks for a size:

```
AoE4                                    [Host controls]
5 players · room for 3 more
(5 full helmets, 3 empty ones)
@Ana @Ben @Cam @Dev @Eli
@Ana starts the game when everyone is here · still to vote: @Dev @Eli

(the three maps)
Altai         2 votes · about 29 min             [Vote]
Hideout       1 vote · about 27 min              [Vote]
French Pass   About 28 min                       [Vote]

Voting for a map also adds you to the game.
[Join] [Leave]
```

Only the host sees this, right below the lobby, without pressing anything:

```
You're the host. Press Start now when everyone is here. With 8 players, the game starts by itself.
[Start now] [Add my voice channel] [Call for players] [Cancel game]
```

For a late friend, the third button under the teams says **Join this game** while there is room. Only they see the next question:

```
Joining this game? Take the place of someone who can't play, or join as an extra player.
[Ana] [Ben]
[Cam] [Dev] [Eli]
[Join as an extra player]
```

## Rules

| Situation | What happens | |
|---|---|---|
| Size | None to choose. Every lobby takes up to 8 | Proposed |
| People in voice | Scout never adds them by itself, because some just chat. **Add my voice channel** stays, for when everyone is playing | Decided |
| Fewer than 8 players | The host or a Scout mod presses Start now. There is no timer. Once more than half picked the same map, the lobby says that it has won and that it's waiting for the host. A 30-second countdown was offered instead, and you kept the host | Decided |
| 8 players | As today: the vote closes after 30 seconds, or sooner once it's decided | Proposed |
| Host's buttons | They open by themselves for whoever starts a lobby. Host controls opens them again | Proposed |
| The host leaves the lobby | The next player on the list becomes host | Proposed |
| Next game | Keeps last game's players who are still in the voice channel of whoever presses it, and pings the others in a small line, so they can join by voting. If that person isn't in voice, everyone is kept, as today | Proposed |
| Button name | "Next game, same players" becomes "Next game" | Proposed |
| An extra player after the teams are posted | Up to 8 players, for 10 minutes. One player from the game or a mod confirms. The map stays, and as few people as possible change sides | Proposed |
| Taking someone's place | As today | |
| Usual game length | Goes by how many have joined: up to 4, 5 or 6, 7 or 8 | Proposed |
| Call for players | The heading becomes "Room for 3 more players" | Proposed |

**Why isn't Start now in the lobby itself?** I suggested that earlier. But everyone would see a button that only works for one person, and you already found Scout had too many buttons. Opening the host's buttons by themselves also takes one press to start, without the extra button.

**Why does a late extra player need one confirmation?** Nobody loses their place, but the teams change for everyone.

## What the numbers showed

Your own custom games in December 2026. Scout only sees the ones you played in.

- 5 of 34 sessions began with 8 players. In 20 of the 27 sessions with more than one game, the group got bigger later.
- Someone from the last game was missing in 24 of 48 quick rematches. That's why Next game checks who is still in voice.
- 36 of 98 team games had 4 or 6 players. Those can start by themselves today and would now need Start now. The 29 games with an odd number already do.

Simulated groups growing from 4 to 8, with ratings learned from your games and with made-up ones:

| When a friend joins after the teams are posted | Result |
|---|---|
| Scout balances the teams again | Someone else changes sides about 9 times in 10. The favourite has a 53–60% chance |
| They just join the side that is fairest | Nobody moves, but the favourite has a 58–71% chance |

So it's better to make the teams once, when everyone is there. The extra player is for one late friend, not for filling the game.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **The host starts it (my pick)** | Never starts too early; no size to choose | One more press in some games |
| A timer that restarts when someone joins | Nobody has to press | It guesses, and starting too early means changing teams |
| Scout adds everyone in the voice channel | Fewest presses | Adds people who only chat, so you ruled it out |
| Keep the sizes, and let a full 2v2 become a 3v3 | A small group can still start by itself | Needs the same guess as the timer |

## For the builder

- Keep the size in the buttons' ids, worked out from the number of players. Result messages already in the channel must still work, and so must open lobbies saved with a size.
- 4 players or fewer have no "Vote for new teams" button. If an extra player makes it 5, the button has to appear, although the old message didn't have it.
- An extra player uses the same request message and checks as a swap, with 1 confirmation instead of 2.
- After the 10 minutes, the question only offers someone's place.
- Send the host's buttons after the lobby, as a second private reply. If that fails, the lobby still works.
- Update `README.md`, `PRODUCT.md`, `DESIGN.md` and the message brief in `.impeccable/surfaces/`, which describe the sizes and buttons.
- Checks to add: 4 players who all voted don't start the game; the fifth to eighth can join; 8 still start by themselves; the host role moves on; an extra player can't make 9 or join after 10 minutes; one confirmation is enough, but not their own; Next game drops who left voice.

## Not in this version

- Taking turns when more than 8 want to play
- Someone dropping out after the teams are posted, without a replacement
- Knowing when the real game has started
