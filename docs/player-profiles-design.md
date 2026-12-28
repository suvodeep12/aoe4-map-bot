# Player profiles: design

2026-12-29. Status: profiles, banners and `/share` are built. The avatar comes later. Checked by a separate reviewer, whose findings are worked in.

"Decided" marks what you chose. "Proposed" marks a call I made that you can change. All names and numbers in the examples are made up.

## Why

You want people to see their AoE4 stats and cool facts about themselves. It has to be as fun and interesting as possible, and never give anyone an excuse to be rude to someone.

## Goals

- Every profile feels different and says something surprising.
- Someone who loses a lot gets a profile as good as everyone else's.
- It keeps working when new players join.

## What would make it a failure

- Someone gets mocked because of their profile.
- You can tell from a profile that a player is weak.
- The profiles are bland, or all look the same.
- A fact is wrong, or claims more than Scout can know.

## What you see

`/profile` posts this in the channel. `/profile player:@Ben` shows Ben's. `/profile name:Cam` finds someone by their name in AoE4, so people whose account isn't linked have a profile too.

```
[ banner: SENGOKU DAIMYO, a samurai in giant waves ]
@Ana · The Comeback                          [Ana's Discord photo]
Won 20 of 28 games right after a loss

172 games · 94 hours · 14 civs · 38 maps

Signature civ      Sengoku Daimyo in 24 of the last 50 games, 20 times the group average
Neck and neck      30 games against @Ben, and it's 15-15
Dream team         Won 5 of 5 games with @Ben and @Cam
Never misses a day Played 11 days in a row
Night owl          Started 70 of 172 games after 23:28
Fastest win        11 minutes on Cliffside as French
Next up: the next game against @Ben breaks the tie
```

## What was decided

| Topic | Decision | |
|---|---|---|
| Who sees it | Everyone in the channel. Anyone can look up anyone | Decided |
| What's in it | A title with its reason, a row of totals, six facts and a "Next up" line | Changed on 2026-12-29: the group wanted more stats |
| How facts are picked | The most surprising ones for that person | Decided |
| Titles | No two people have the same one, and titles can change hands | Decided |
| Rivals | Only when the score is within one game, also for the player who is one behind | Decided |
| Never shown | Losing records (except a rival one game ahead), overall win rates, rankings, "worst" anything, levels and ratings | Decided |
| The look | One banner per civ: a scene that screams that civ | Decided |
| How banners are made | A scene per civ, in that people's own art form | Rule decided, 5 of 25 made |
| Scout's avatar | The steel helmet in moonlight, no blue or red | Decided |
| Launch | When the 11 civs your group shows have a banner and you have seen them: 8 more to draw. Was: all 25 | Proposed |
| Friends' games | Friends can add theirs with a private link | Proposed |
| Same size for everyone | Always exactly six facts. A shorter profile would give away who loses a lot | Decided |
| Who gets one | People with 10 or more team games | Decided |
| "Don't rate" players | No profile under their Discord name, because Scout doesn't keep which account is theirs. Someone who knows their name in AoE4 can still look that up | Changed: nobody is on "Don't rate" today |

## Growing with the group

You asked for this to keep working when new players come. I tested the rules on your real games, then on made-up groups with 1,000 games.

| Group | People with a profile | Same title twice | Highest number after a title | Fewer than 3 facts | Most common fact is on | Time |
|---|---|---|---|---|---|---|
| Yours today | 20 | None | None needed | Nobody | 35% of profiles | not measured |
| 50 players | 50 | None | II | Nobody | 40% | 0.1 s |
| 100 players | 100 | None | IV | Nobody | 41% | 0.1 s |
| 200 players | 188 | None | VII | Nobody | 43% | 0.1 s |

"Yours today" counts accounts with 10 or more team games. Reading all old games raises it to about 26.

- **Titles never run out (proposed).** When all of someone's titles are taken, they get one with a number, like a king: "The Khan II". The strongest claim keeps the plain title.
- **A new player needs two things:** 10 team games and a linked account. They can link it themselves with `/share`, or you or a mod do it with `/skill`. Scout sometimes works it out itself, but misses about half.
- **New civs work straight away.** They get a plain banner until theirs is drawn.
- **Games without you** only count if someone in them used `/share`.

## Approaches considered

| Approach | Good | Bad |
|---|---|---|
| **A banner per civ, drawn in advance (picked)** | Feels personal, matches Scout's map pictures, nothing extra runs on Railway | People with the same top civ share a banner. New civs need a drawing |
| A text card without a banner | Quickest, no art to keep up to date | Looks plain |
| One full picture per person, drawn on request | Most impressive, easy to share outside Discord | Needs a second library and extra fonts for names with symbols. Screen readers can't read it |

For the banner itself you picked **the helmet**, over only a pattern, or the helmet next to the person's favourite map. Then you asked to go all out, which led to a different art form per civ. The samurai in the waves worked best, so a scene like that replaced the helmet as the rule.

## The facts

Wins count only in team games, as in ratings: custom games with two teams, 5 minutes or longer, a clear winner and more than 2 players. A "night" is a run of games with no break longer than 4 hours, so no time zone is needed.

"Luck" is how unlikely the record would be with coin flips: minus log10 of the chance of winning at least that often. The highest score wins.

| Fact | Example | Needs | Score | Title |
|---|---|---|---|---|
| Bounces back | Won 20 of 28 games right after a loss, same night | 5 games, 60% | luck + 0.3 | The Comeback |
| Last laugh | Ended 11 of 13 nights on a win | 4 nights of 2 or more games, 60% | luck + 0.4 | The Closer |
| Fast start | Won the first game of the night 12 of 17 times | 5 nights, 65% | luck + 0.3 | The Fast Starter |
| On a roll | 7 wins in a row | 4 wins | wins / 4 | The Unstoppable |
| Perfect night | Won all 5 games in one night | 3 games | games / 2.6 | The Flawless |
| Quick work | Won 7 of 7 games under 20 minutes | 4 games, 65% | luck + 0.2 | The Lightning |
| Long haul | Won 5 of 6 games over 40 minutes | 5 games, 60% | luck + 0.2 | The Last One Standing |
| Secret weapon | French: 5 wins in 5 games | 3 games, all won | luck + 0.6 | The Perfectionist |
| Home turf | Won all 3 games on Altai | 3 games, all won | luck + 0.5 | The Landlord |
| Perfect match | Rus on Lipany: 3 wins in 3 games | 3 games, all won | luck + 0.7 | The Specialist |
| Best duo | With @Ben: won 14 of 17 | 5 games, 60% | luck | The Wingman |
| Dream team | With @Ben and @Cam: won 5 of 5 | 4 games, 75% | luck + 0.2 | The Musketeer |
| Neck and neck | 30 games against @Ben, and it's 15-15 | 8 games, within one | 0.4 + games / 12 | none |
| Great minds | Same civ as @Ben in 12 games | 3 games | games / 5 | none |
| Signature civ | Rus in 16 of the last 50 games, 21 times the group average | see below, always shown | 1 + how much it stands out, up to 2.3 | the civ's title |
| Favourite civ | Japanese in 8 of the last 50 games | no signature civ, always shown | 0.35 | the civ's title |
| One of a kind | The only one Scout has seen play Jin Dynasty | nobody else has | 1.6 | The Explorer |
| Shapeshifter | 22 civs in 52 games | 10 civs | civs / 10 + civs / games | The Shapeshifter |
| Night shift | 10 games in one night | 6 games | games / 7 | The Night Shift |
| Epic games only | Their games last 40 minutes, the average is 33 | 3 minutes over | minutes over / 4 | The Epic |
| In and out | Their games last 27 minutes, the average is 33 | 3 minutes under | minutes under / 4 | The Sprinter |
| Regular teammate | Most often on a team with @Ben | always there | 0.3 | The Team Player |
| Longest game | 55 minutes on Gorge | always there | 0.2, or 0.5 from 60 minutes | The Marathoner |
| Favourite map | Plays most on Lipany | always there | 0.1 | The Local |
| Knows their weakness | Won 6 of 6 games against Holy Roman Empire | 6 games, 65% | luck - 0.2 | The Hunter |
| Lucky charm | Won 8 of 9 games with English on the team | 6 games, 65% | luck - 0.2 | The Strategist |
| Power couple | French next to @Ben's Rus: 4 wins in 4 games | 3 games, all won | luck + 0.5 | The Better Half |
| Mirror match | Won 14 of 20 games with the same civ on the other side | 4 games, 60% | luck + 0.4 | The Original |
| Perfect size | Won 6 of 8 games in 3v3 | 6 games, 60%, equal teams only | luck + 0.1 | The Squad Leader |
| Love at first sight | Won the first game on 9 of 11 maps | 6 maps, 60% | luck + 0.5 | The Natural |
| Beginner's luck | Won the first game with 6 of 8 civs | 5 civs, 60% | luck + 0.5 | The Quick Learner |
| Wins with anything | Won with 21 different civs | 5 civs | civs / 7 | The Polymath |
| Wins anywhere | Won on 30 different maps | 8 maps | maps / 16 | The Conqueror |
| Fresh every game | Played 5 different civs in one night | 4 civs | civs / 4 | The Chameleon |
| Fastest win | 11 minutes on Cliffside as French | a win | 9 / minutes | The Rusher |
| Night owl | Started 29 of 63 games after 23:28 | 5 games, 35% later than three quarters of the group's | 3 x share | The Night Owl |
| Early bird | Started 15 of 32 games before 17:26 | the same, earlier | 3 x share | The Early Bird |
| Never misses a day | Played 11 days in a row | 3 days | days / 4 | The Regular |
| Trendsetter | The first person Scout saw play Vikings | not in the group's first 20 games | 0.5 + civs / 5 | The Pioneer |
| Knows everyone | Teamed up with 26 different players | always there | 0.15 + players / 40 | The Diplomat |
| Familiar foe | Up against @Ben in 7 games | always there | 0.25 | The Challenger |
| Old friend | First game on 1 October 2025 | always there | 0.2 | The Founder |
| Game nights | Showed up on 17 different nights | always there | 0.12 | The Pillar |

The ones that are always there need no wins, so everybody has enough facts. Above the facts is a row with games, hours, civs and maps.

**Signature civ.** Share of the group's games, the first version, favoured rare civs: 9 games of one could beat 34 of another. Now Scout takes someone's last 50 team games and picks the civ with the highest **share x log(share / how much of the others' last 50 games it takes)**. So it has to be both a big part of what they play and unusual in the group. It needs 5 games and a fifth of theirs. Someone who plays everything has none, and gets their most played civ as "Favourite civ".

**Times.** Scout doesn't know anyone's time zone. A day starts in the middle of the 6 hours when the group plays least, and Discord shows each time in the reader's own time zone.

**Whoever is in more than three quarters of all games,** such as the owner, would be everyone's regular. So they don't count as someone's Regular teammate or Familiar foe.

**Left out: wins with fewer players ("The Giant Slayer").** Scout only makes uneven teams when one side is stronger, and the smaller side is usually the stronger one. So the title would point at your strongest players, which breaks your rule about ratings.

**Picking six facts.** Titles go first, then the fact about their civ, because it explains the banner. Then the facts of everyone with a profile are handed out, highest score first, until each person has six:

- Only one of facts that say nearly the same, counting the one behind the title, such as Best duo, Dream team, Power couple and Regular teammate. The groups are in `ALIKE` in `profiles.js`.
- One kind of fact goes to at most a third of the people. Whoever still has fewer than six then gets their best ones without that limit. Without this rule, "Neck and neck" ended up on 9 of 10 profiles in the reviewer's test.

**Handing out titles.** Everyone with a profile takes part, and the highest scores choose first. Each person gets one title and each title goes out once. Whoever is left takes the title of theirs with the lowest number so far (highest score if equal), and gets the next number. Titles are worked out fresh each time, so nothing is saved.

**Next up.** The first of these that fits:

1. Neck and neck is on the profile: the next game "breaks the tie", "levels the score" or "could make it two ahead".
2. They won their last 2 games or more: "Win the next one and that's 4 in a row".
3. A perfect record is on the profile: "One more win makes it 6 of 6".
4. Otherwise: "3 more team games makes 50", counting to the next multiple of 25.

**Civ titles (proposed).** Mostly names from the game or its history.

| Civ | Title | Civ | Title |
|---|---|---|---|
| Abbasid Dynasty | The Caliph | Knights Templar | The Grand Master |
| Ayyubids | The Desert Raider | Macedonian Dynasty | The Varangian |
| Byzantines | The Cataphract | Malians | The Mansa |
| Chinese | The Emperor | Mongols | The Khagan |
| Delhi Sultanate | The Sultan | Order of the Dragon | The Dragon Knight |
| English | The Longbowman | Ottomans | The Vizier |
| French | The Chevalier | Rus | The Boyar |
| Golden Horde | The Khan | Scots | The Highlander |
| Holy Roman Empire | The Prelate | Sengoku Daimyo | The Daimyo |
| House of Lancaster | The Earl | Tughlaq Dynasty | The Governor |
| Japanese | The Samurai | Vikings | The Jarl |
| Jeanne d'Arc | The Champion | Zhu Xi's Legacy | The Philosopher |
| Jin Dynasty | The Iron Pagoda | | |

A new civ without a title uses its own name: "The Lombard Loyalist" for a civ called Lombard.

## The banners

16 are drawn. They are in `art/banners/`.

**The rule:** every banner is one bold scene that could belong to no other civ. The samurai in the giant waves is the example to match.

Three tests before a banner is done:

1. **Cover the name.** You still know which civ it is.
2. **Swap test.** If the scene would also fit another civ, it is too generic. Civs that are close, such as Delhi and Tughlaq, must look nothing alike.
3. **One scene, edge to edge.** Something of it runs under the name too, like the small waves. Never a text panel next to a picture.

How they are made:

- **Drawing:** flat shapes, ink outlines, few colours, then the texture of the civ's own art form on top. Shiny 3D figures and patterns on their own did not work.
- **Start from what the civ is known for in the game.** Delhi is scholars and Ghazi Raiders, Tughlaq is elephants. Check this for each scene below before drawing it.
- **Study real pictures first** for every animal, building and piece of armour.
- **Size:** 1200 x 480, name on the left in white Marcellus capitals, readable at Discord's size of about 550 pixels wide.
- **Colours:** start from the civ's flag in the game. Blue and red are fine here. No gold.
- **Not allowed:** symbols tied to hate or holy war. No swastika-like frets, Rising Sun rays, iron crosses or crusader crosses.
- **Which civ:** their Signature civ if they have one, otherwise the civ they play most.
- **A civ without a banner,** such as a new one, gets a plain one: Scout's own helmet on near-black, without a name.

**Which ones first.** Everyone who has a profile today shows one of the 16 drawn civs. The other 9 civs show the plain banner until theirs is drawn.

**The scenes.** Still to draw: Vikings, Byzantines, Abbasid Dynasty, Ayyubids, Jeanne d'Arc, Jin Dynasty, Macedonian Dynasty, Mongols and Zhu Xi's Legacy.

| Civ | The scene | Made like |
|---|---|---|
| Sengoku Daimyo | A samurai rises from giant waves in front of a red sun | Woodblock print |
| Golden Horde | A warrior's face stares out of a red and white tiled wall | Glazed tile |
| Delhi Sultanate | A scholar opens a giant book and Ghazi Raiders gallop out of it, with the Qutb Minar behind him | Carved stone screen |
| Tughlaq Dynasty | The sultan who moved a whole capital: by night, an elephant carries the fortress on its back, and the herd lights the way with lanterns | Block-printed cotton |
| French | A knight in front of his castles, the whole world made of coloured glass | Stained glass |
| Ottomans | The giant cannon fires, and its smoke blooms into tulips and carnations | Iznik pottery |
| Chinese | The Great Wall wakes up: it is a dragon, and it breathes rocket arrows | Ink on silk |
| Vikings | A longship races down a wave that is really the world serpent, under northern lights | Painted rune stone |
| Byzantines | A bronze lion on a warship spits Greek fire, and the sea itself burns below the great dome | Stone mosaic |
| Abbasid Dynasty | The round city of Baghdad is the dial of a giant star clock, with a caravan walking its rim | Silver-inlaid metal |
| Ayyubids | A sandstorm rises as an enormous eagle, and camel riders charge out of its wings | Enamelled lamp glass |
| English | So many arrows that they form a leaping lion and black out the sun | Embroidery |
| House of Lancaster | A red rose made of armour plates opens over a foggy field, with swords for thorns | Illuminated manuscript |
| Holy Roman Empire | A mercenary with an absurdly large feathered hat, the feathers sweeping over the Rhine and its castles | Woodcut |
| Order of the Dragon | A helmet that is a dragon's head, glowing inside, its tail wrapped around its own neck | Etched plate armour |
| Japanese | A giant nine-tailed fox curls around a pagoda in the snow, with a ninja on the roof | Black lacquer with shell |
| Jeanne d'Arc | Her white banner is so large it becomes the dawn sky, as she leads the way over the bridge at Orléans | Woven tapestry |
| Jin Dynasty | A wall of iron riders, only their eyes showing, breaks out of a snowstorm under exploding bombs | Black and white stoneware |
| Knights Templar | Two knights on one horse, as on their real seal, in a world split into black and white like their banner | Crypt carving by torchlight |
| Macedonian Dynasty | A Viking guard's axe fills the picture, and Constantinople is mirrored in the blade | Cloisonné enamel |
| Malians | A king as tall as the mud towers of Djenné holds the setting sun like a coin | Mud-dyed cloth |
| Mongols | The storm over the steppe is a galloping horse, with a thousand riders and tents on wheels below | Felt appliqué |
| Rus | A bear as big as a mountain towers over snowy onion domes, and horse archers ride at it through the birches | Carved and painted wood |
| Scots | A piper on hills of tartan blows the fog in, spears bristle like a thistle, and something looks up from the loch | Woven tartan |
| Zhu Xi's Legacy | A calm scholar plays a board game against the mountains, and the stones on the board are his army | Cracked-glaze porcelain |

**Scout's avatar** becomes the steel helmet in moonlight ([picture](player-profiles/avatar.webp)), without blue and red. The seat pictures in the lobby use the old helmet shape, so they are redrawn with it. The bot uploads those by name, so the new ones need new names.

## Confessions

Whoever opens their own profile also gets a bad stat, as a private message below it: a nickname, the facts and a joke. **Confess to everyone** posts the same words in the channel. Someone who looks up another person never gets it, and sees no hint that it exists.

```
Just between you and Scout
Haunted by the Samurai
Lost 22 of 26 games against Japanese.
The samurai bowed first, which somehow made it worse.
[ Confess to everyone ]
```

- **What it looks for:** 25 kinds of bad records, in `confessions.js`. For example the civ that keeps winning against them, "just one more" games that end the night on a loss, or hours of losing counted in Lord of the Rings trilogies.
- **Which one:** one of their three worst, scored by luck like the facts. It moves on after every game, so it doesn't get old.
- **Jokes** are about the game and the person's own record. Never about a teammate, a people or a country. That's why it says "Haunted by the Samurai" and not "by the Japanese".
- **Every civ has two jokes:** one for losing with it and one for losing to it. A new civ gets a general one until it has its own.
- **Never lost?** "Suspiciously Perfect".
- **Only with a linked account,** because otherwise Scout can't know that it's you.

## Friends' games: `/share`

Your friends are willing to share their AoE4 World link. It adds custom games they played without you, and shows which account is theirs.

- **Where they get it:** log in with Steam on aoe4world.com, open overlay.aoe4world.com, pick their account, leave "Include custom games" ticked, and copy the link. It only works for people who play through Steam.
- **What they do:** type `/share`. A private box opens and they paste the link. Nobody else sees it.
- **What Scout does:** checks that the link works, links the account to them, and reads their custom games every hour, like yours.
- **If the account is already linked to someone else,** Scout changes nothing and tells them to ask a mod.
- **Stopping:** `/share` again offers **Stop sharing**, which deletes the link. Games already read stay.
- **Which games count:** each game once, however many people share it. Games where fewer than half the players have ever been in one of your customs are ignored.
- **Only for profiles.** Team balancing keeps using only your games. In a test on 2026-12-27, friends' games barely made teams fairer.
- **The link holds a private key.** Scout never shows or logs it. It is in its own file, `data/shares.json`, so copying Scout's other data never copies a key.
- **If a link stops working,** Scout keeps trying every hour, and `/share` tells its owner to paste a new one.
- **Blocking someone or setting "Don't rate"** deletes their link, because they can't or shouldn't be sharing anymore.
- **Accounts:** a key only works for its own account, so a working link proves whose it is. AoE4 World answers 403 to a wrong key and 404 to an unknown account.

## When there is no profile

Only the person who asked sees these.

- **Not linked, or "Don't rate":** "I don't know which AoE4 account is @Ben's yet. @Ben can link it with /share, or a Scout mod can do it with /skill." The text is the same for both, so it doesn't reveal who chose "Don't rate".
- **Fewer than 10 team games:** "Profiles start at 10 team games. @Ben has 6, so 4 more to go."
- **No custom games saved at all:** "I haven't seen any custom games yet, so there are no profiles."

## Other calls I made

- **People in facts** appear as a Discord mention if Scout knows their account, and by in-game name otherwise. Nobody gets a ping. Someone on "Don't rate" can appear by in-game name, because Scout can't tell it's them.
- **Everyone with 10 team games competes for titles,** linked or not, because everyone can be looked up by name.
- **No buttons** on a profile.
- **Blocked people** can't use `/profile`, as with everything else.
- **Someone with two accounts** gets one profile with both added up.

## For the builder

- Build it in this order: profiles, banners, `/share`. All three are done.
- `readGames` in `ratings.js` drops civ and length. Save both with each game: `seconds`, and `civs` in the same order as `teams`. Ratings and map history must not change.
- Games saved before this have neither. Read all the owner's games again once, not only the last 600, and don't repeat it every hour. There were 690 on 2026-12-29. The rest add 42 team games, and 6 more people reach 10 games. Fill in the ones Scout already has. Skip any game without civ or length for facts about those.
- Added older games and friends' games are for profiles only. `currentRatings`, `whoIsWho`, `withoutLevel`, the map history and the resting maps must keep using exactly the games they use today.
- Today Scout keeps the last 1,000 games. Keep that limit for ratings, but keep every game for profiles, or totals would start to fall.
- `accountsNow()` always includes the owner's account, even on "Don't rate". Check for "Don't rate" itself before showing a profile or handing out a title.
- Put facts and titles in a new file, `profiles.js`, as functions without Discord or files, like `ratings.js`. The message goes in `messages.js` and the banner's path in `pictures.js`.
- `accountsNow()` gives the accounts per player. Use it for one profile and for everyone who competes for a title.
- Civ names, titles and banner descriptions go in one new file, `civs.json`, like `maps.json`. AoE4 World sends ids such as `sengoku_daimyo`. Turn an unknown id into a readable name.
- `node art/banners.js` draws every banner again from `art/drawings/`, which has one file per civ. Files that start with `_` are shared tools. The bot needs neither Chrome nor ffmpeg.
- In-game names can contain Discord formatting, so escape them.
- Register `/profile` for everyone, unlike `/skill`.
- Update `README.md`, `PRODUCT.md` and `DESIGN.md`. The rule that Scout never shows or hints at ratings stays.
- Checks to add: each fact at and just below its limit; no profile shows a losing record, except a rival one game ahead; always six facts; no title twice, also with 100 players; old games without civ and length; the message limits in `messages.test.js`; every civ in `civs.json` has a title, and either its own banner or the plain one.
- Left to you: function names, exact wording of facts within the examples above, and how each banner is composed.

## Not in this version

- Ranked and Quick Match stats. They are public, so they can be added later.
- Kills, resources or build orders. I found no way for Scout to read them.
- A private page with your own wins and losses.
- Friends' games for balancing teams.
- Facts that Scout posts by itself.
