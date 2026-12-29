# Player profiles: design

2026-12-29. Status: profiles, banners, `/share` and the avatar are built. Checked by a separate reviewer, whose findings are worked in.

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
| What's in it | A title with its reason, totals, eight facts and a "Next up" line | Changed on 2026-12-29: the group wanted more stats, then deeper ones |
| How facts are picked | The rarest and most surprising ones. Expected ones and probable luck go last | Decided, made stricter on 2026-12-29 |
| Titles | No two people have the same one, and titles can change hands | Decided |
| Rivals | Only when the score is within one game, also for the player who is one behind | Decided |
| Never shown | Losing records (except a rival one game ahead), overall win rates, rankings, "worst" anything, levels and ratings | Decided |
| The look | One banner per civ: a scene that screams that civ | Decided |
| How banners are made | A scene per civ, in that people's own art form | Done, all 25 made. The Japanese have two, and each profile shows either one |
| Scout's avatar | The steel helmet in moonlight, no blue or red | Decided |
| Launch | Profiles went live on 2026-12-29 with 16 banners. The other 9 were drawn the same day | Done |
| Friends' games | Friends can add theirs with a private link | Proposed |
| Same size for everyone | Always exactly eight facts. A shorter profile would give away who loses a lot | Decided |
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

Which of these someone gets is under "How facts are ranked" below.

| Fact | Example | Needs | Title |
|---|---|---|---|
| Bounces back | Won 20 of 28 games right after a loss, same night | 5 games, 60% | The Comeback |
| Last laugh | Ended 11 of 13 nights on a win | 4 nights of 2 or more games, 60% | The Closer |
| Fast start | Won the first game of the night 12 of 17 times | 5 nights, 65% | The Fast Starter |
| On a roll | 7 wins in a row | 4 wins | The Unstoppable |
| Perfect night | Won all 5 games in one night | 3 games | The Flawless |
| Quick work | Won 7 of 7 games under 20 minutes | 4 games, 65% | The Lightning |
| Long haul | Won 5 of 6 games over 40 minutes | 5 games, 60% | The Last One Standing |
| Secret weapon | French: 5 wins in 5 games | 3 games, all won | The Perfectionist |
| Home turf | Won all 3 games on Altai | 3 games, all won | The Landlord |
| Perfect match | Rus on Lipany: 3 wins in 3 games | 3 games, all won | The Specialist |
| Best duo | With @Ben: won 14 of 17 | 5 games, 60% | The Wingman |
| Dream team | With @Ben and @Cam: won 5 of 5 | 4 games, 75% | The Musketeer |
| Neck and neck | 30 games against @Ben, and it's 15-15 | 8 games, within one | none |
| Great minds | Same civ as @Ben in 16 of the 17 games they shared. Going by taste, Scout expected 10 | 5 games, and more than their taste explains | none |
| Signature civ | Rus in 16 of the last 50 games, 21 times the group average | see below | the civ's title |
| Favourite civ | Japanese in 8 of the last 50 games | no signature civ | the civ's title |
| Endangered species | Keeps Jin Dynasty and Tughlaq Dynasty from going extinct here. None of the other 76 players ever picked them | nobody else has | The Endangered Species |
| Shapeshifter | 22 civs in 52 games | 10 civs | The Shapeshifter |
| Lost track of time | Started at 11:54 and stopped 14 hours later, 11 games deep | 6 games and 7 hours | The Night Shift |
| Epic games only | Their games last 40 minutes, the average is 33 | 5 minutes over | The Epic |
| In and out | Their games last 27 minutes, the average is 33 | 5 minutes under | The Sprinter |
| Regular teammate | Most often on a team with @Ben | always there | The Team Player |
| Longest game | 106 minutes on Cliffside. Scout has never seen a longer one | always there, last resort unless it's the record | The Marathoner |
| Favourite map | Plays most on Lipany | always there | The Local |
| Knows their weakness | Won 6 of 6 games against Holy Roman Empire | 6 games, 65% | The Hunter |
| Lucky charm | Won 8 of 9 games with English on the team | 6 games, 65% | The Strategist |
| Power couple | French next to @Ben's Rus: 4 wins in 4 games | 3 games, all won | The Better Half |
| Mirror match | Won 14 of 20 games with the same civ on the other side | 4 games, 60% | The Original |
| Perfect size | Won 6 of 8 games in 3v3 | 6 games, 60%, equal teams only | The Squad Leader |
| Love at first sight | Won the first game on 9 of 11 maps | 6 maps, 60% | The Natural |
| Beginner's luck | Won the first game with 6 of 8 civs | 5 civs, 60% | The Quick Learner |
| Wins with anything | Won with 21 different civs | 5 civs | The Polymath |
| Wins anywhere | Won on 30 different maps | 8 maps | The Conqueror |
| Fresh every game | Played 5 different civs in one night | 4 civs | The Chameleon |
| Fastest win | 8 minutes on Gorge as English. Nobody here has ever won faster | under 15 minutes, last resort unless it's the record | The Rusher |
| Night owl | Started 29 of 63 games after 23:28. Only a quarter of the group's games start that late | 5 games, 35% later than three quarters of the group's | The Night Owl |
| Early bird | Started 15 of 32 games before 17:26 | the same, earlier | The Early Bird |
| Never misses a day | Played 11 days in a row | 3 days | The Regular |
| Trendsetter | The first person Scout saw play Vikings | not in the group's first 20 games | The Pioneer |
| The full set | Has been on a team with every other regular here, all 25 of them | 8 other people with a profile, 3 missing at most | The Diplomat |
| Unfinished business | 12 games in, and still never on a team with @Ben | more than 3 missing. Names the one who plays most | The Mysterious Stranger |
| Party pooper | Stopped @Ben after 8 wins in a row, on Dry Arabia | 5 wins in a row | The Party Pooper |
| Not even once | 118 games and never once Japanese. The rest of the group plays it 1 game in 10 | 20 games since the civ came out, and 3 expected | The Abstainer |
| It's not you, it's me | 23 games in a row as English, then left them for Mongols | 7 in a row. "Happily married" while it lasts | The Faithful |
| Quit while ahead | Played Rus once, won, and never touched it again. That was 83 games ago | 10 games ago. "One date was enough" after a loss, without saying so | The Heartbreaker |
| Long lost friend | 12 games with @Ben, and then never again. The last one was a year ago | 10 games together, then 20 games and a month without | The One Who Stayed |
| Being followed | Sengoku Daimyo on the other side in 13 of 40 games, 4 times as often as usual | a quarter of their games, twice as often as usual, and not luck | The Hunted |
| Familiar foe | Up against @Ben in 7 games | always there | The Challenger |
| Where it all began | Met @Ben in their very first game here, on Lipany. They have shared 28 more since | always there | The Founder |
| Busiest night | 5 games on 12 December 2026 | always there | none |
| Game nights | Showed up on 17 different nights | always there | The Pillar |

The ones that are always there need no wins, so everybody has enough facts. Above the facts is a row with games, hours, civs and maps.

**Signature civ.** Share of the group's games, the first version, favoured rare civs: 9 games of one could beat 34 of another. Now Scout takes someone's last 50 team games and picks the civ with the highest **share x log(share / how much of the others' last 50 games it takes)**. So it has to be both a big part of what they play and unusual in the group. It needs 5 games and a fifth of theirs. Someone who plays everything has none, and gets their most played civ as "Favourite civ".

**Two accounts.** Someone can have more than one account, and their games add up. When both are in the same game, someone else was on one of them and Scout can't tell which. So that game counts for neither, in profiles and in ratings, and the others see the account's name. Before 2026-12-29 such a person could be their own rival.

**Times.** Scout doesn't know anyone's time zone. A day starts in the middle of the 6 hours when the group plays least, and Discord shows each time in the reader's own time zone.

**Whoever is in more than three quarters of all games,** such as the owner, would be everyone's regular. So they don't count as someone's Regular teammate or Familiar foe.

**Left out: wins with fewer players ("The Giant Slayer").** Scout only makes uneven teams when one side is stronger, and the smaller side is usually the stronger one. So the title would point at your strongest players, which breaks your rule about ratings.

## Inside the games

Added on 2026-12-29, after you called "First game on 1 October 2025" bland. The code is in `battles.js`.

**Three sources**

| Source | Gives | Limits |
|---|---|---|
| The game's own server, `aoe-api.worldsedgelink.com` | Kills, losses, units, buildings, orders, upgrades and sacred sites per player, for every custom game | No key needed. Only everyone's last 10 custom games, so Scout reads it every hour. Not officially documented, so it can stop working |
| AoE4 World's match summary of a ranked game | Everything: soldiers, age-ups, landmarks, villagers, relics, walls, resources | Public |
| The same for a custom game | Everything | Needs the `sig` code in the game's address. Only people who were in the game get it, after signing in. Scout can't make one, so people paste links with `/details` |

AoE4 World asks not to bulk read summaries, because each one is heavy work. **Off since 2026-12-29:** it refuses Scout with "not suitable for bots, contact devs if you believe this was erroneous". Hiding that Scout is a bot would break the site's rules, so `SUMMARIES` in `bot.js` is 0 and `/details` is hidden until its developers allow it. After that Scout reads at most 5 an hour, 30 seconds apart, never the same one twice, and stops for the hour when the site gives an error.

**Checked against real games.** Orders per minute equal AoE4 World's APM. One side's kills match the other side's losses (64,264 and 65,761 in 62 games). Buildings destroyed, buildings lost and villager kills did not match, so Scout doesn't use them.

**The facts.** A number nobody has beaten yet ends with "Scout has never seen more".

| Facts | From |
|---|---|
| One-person army, Main character, Body count, Bloodbath, Clean hands, Was there, Wars are not won by killing | Kills and losses |
| One against all (more kills than all 3 or 4 enemies together), Pyrrhic victory (won with 1.4 to 2.5 times more losses than kills), Perfectly balanced, Synchronised swords (exactly as many kills as someone else in that game) | Kills and losses |
| Fast hands, Busy mouse, Work smarter, Every click counts (orders for each kill, next to the group) | Orders |
| City planner, War machine, Bookworm, Holy ground | Buildings, units, upgrades, sacred sites |
| Fights harder together, Deadliest civ | Kills a minute with and without a teammate or civ, 5 games each |
| Separated at birth, Never sits still, Born architect, Always recruiting, Straight-A student | How someone plays, compared with the group, from 5 games |
| Favourite soldier, Horse person, Keeps a safe distance, Boots on the ground, Knocks with a ram | Soldiers in match summaries |
| Ahead of their time (Castle Age within 12 minutes), Treasury, It takes a village, Relic hunter, Good fences | The rest of the match summaries |
| Written in the stars, Joined at the hip, The big return | Old data: who never shared a team, games missed |

**Boring ones replaced (2026-12-29).** You called Great minds, The long march, Knows everyone, Night shift and Fastest win boring. They only showed up because Scout ran out of surprising facts after three or four. So The long march is gone, the other four say something new, and there are twelve new kinds, mostly naming a friend. Tried on your real games and left out because they were probably luck: favourite weekdays, copying someone's last civ, changing civ after a loss, maps that follow someone, and bloodier games when someone is there.

**Last resort.** Busiest night, Favourite map, Game nights, Regular teammate and Familiar foe only fill a profile that would otherwise be too short.

**Bad numbers go into confessions:** Free Experience, Emotional Support, Won the Fight, Lost the War, The Dragon on the Gold, Worst Boss of the Middle Ages, and False Advertising for a name that promises an APM nobody has seen yet.

**How facts are ranked.** Changed on 2026-12-29, after you asked for the rare and surprising ones first. Every fact of everyone with a profile gets points, and the most points win:

1. **What kind it is.** 1 for the ones nobody can know by heart, such as Work smarter, Clean hands or Joined at the hip. 0.6 for most. 0.2 for the expected ones, such as On a roll or Best duo. The lists are in `profiles.js`.
2. **How rare it is.** Almost 1 more for the best one here, and less for everyone who matches it. For records it's how unlikely they are, up to 1 in 1,000. Facts from match summaries are only compared among people who have some.
3. **Far ahead of everyone.** 0.8 more when the number is 1.5 times the next best, or a record is a 1 in 1,000 event. So 25 days in a row gets in, and 6 days doesn't. Things that only grow with playing a lot never get this. A number that Scout has never seen beaten gets 0.4.
4. **Dull or lucky goes last.** Ordinary numbers, such as a fastest win of 29 minutes, and win records that are probably luck only fill a profile that would be too short.

**Probably luck.** With 6 civs, 20 maps and 25 teammates, everyone has a "3 wins in 3 games" somewhere. So Scout works out how unlikely a record is for someone who wins as often as they do, and takes off for how many records there were to pick from. It has to be a 1 in 30 event. Tested by giving 240 real games coin-flip winners, 20 times: profiles had 1.25 win facts each before and 0.10 now, and 16% of titles were about winning before and none now.

- Great minds has to happen more often than their taste explains. Two people who always play the English don't count.
- Fights harder together and Deadliest civ compare kills with the other players in the same game, and need a difference of 3 standard errors.
- Separated at birth needs two people who are closer to each other than to the average player.

**Picking eight facts.** Titles go first. Then the facts are handed out, most points first, until each person has eight:

- Only one of facts that say nearly the same, counting the one behind the title, such as Best duo, Dream team, Power couple and Regular teammate. The groups are in `ALIKE` in `profiles.js`.
- One kind of fact goes to a fifth of the people, then to two fifths for whoever has fewer than eight, and only then to more, together with the dull ones. Two people at most get the very same sentence, unless nothing else is left.
- The signature civ has to earn its place like any other fact. When it isn't one of the eight, the numbers say "15 civs, often French", so nobody wonders about the banner.

**Handing out titles.** Everyone with a profile takes part, and the highest scores choose first. Each person gets one title and each title goes out once. Whoever is left takes the title of theirs with the lowest number so far (highest score if equal), and gets the next number. Titles are worked out fresh each time, so nothing is saved.

**Next up.** The first of these that fits:

1. Neck and neck is on the profile: the next game "breaks the tie", "levels the score" or "could make it two ahead". Or Unfinished business is: "a first game on a team with @Ben".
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

All 25 are drawn. They are in `art/banners/`.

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

**A new civ** in the game shows the plain banner until its own is drawn.

**The scenes.**

| Civ | The scene | Made like |
|---|---|---|
| Sengoku Daimyo | A samurai rises from giant waves in front of a red sun | Woodblock print |
| Golden Horde | A warrior's face stares out of a red and white tiled wall | Glazed tile |
| Delhi Sultanate | A scholar opens a giant book and Ghazi Raiders gallop out of it, with the Qutb Minar behind him | Carved stone screen |
| Tughlaq Dynasty | The sultan who moved a whole capital: by night, an elephant carries the fortress on its back, and the herd lights the way with lanterns | Block-printed cotton |
| French | A knight in front of his castles, the whole world made of coloured glass | Stained glass |
| Ottomans | The giant cannon fires, and its smoke blooms into tulips and carnations | Iznik pottery |
| Chinese | The Great Wall wakes up: it is a dragon, and it breathes rocket arrows | Ink on silk |
| Vikings | A longship full of shouting berserkers surfs down a wave that is really a sea serpent, with a raven on the sail | Painted rune stone |
| Byzantines | An empress calmly sets the sea on fire with a hand-held bronze lion that breathes Greek fire | Stone mosaic |
| Abbasid Dynasty | Round Baghdad is a tiny planet inside a giant star clock, twelve camels are the hours, and one of the scholars has fallen asleep | Silver-inlaid metal |
| Ayyubids | A sandstorm rises as an enormous eagle, and Desert Raiders ride out of its feathers | Enamelled lamp glass |
| English | So many arrows that they form a leaping lion and black out the sun | Embroidery |
| House of Lancaster | A red rose made of armour plates opens over a foggy field, with swords for thorns | Illuminated manuscript |
| Holy Roman Empire | A mercenary with an absurdly large feathered hat, the feathers sweeping over the Rhine and its castles | Woodcut |
| Order of the Dragon | A helmet that is a dragon's head, glowing inside, its tail wrapped around its own neck | Etched plate armour |
| Japanese | Mount Fuji is the straw hat of a giant, who tips it and winks at travellers in the same hat | Black lacquer with shell |
| Japanese, second banner | A swordswoman puts her sword away, and only now the whole picture slides apart along her cut | Cut paper |
| Jeanne d'Arc | The same Jeanne again and again on the bridge at Orléans, from shepherd girl to knight, under a banner as wide as the sky | Woven tapestry |
| Jin Dynasty | The Iron Pagoda taken literally: riders as tall as temples, with roofs for armour, in a snowstorm full of bombs | Black and white stoneware |
| Knights Templar | Two knights on one horse, as on their real seal, in a world split into black and white like their banner | Crypt carving by torchlight |
| Macedonian Dynasty | A giant Varangian carries the tiny, cheerful emperor on one shoulder, and Constantinople is mirrored in the axe | Cloisonné enamel |
| Malians | A king as tall as the mud towers of Djenné holds the setting sun like a coin | Mud-dyed cloth |
| Mongols | A whole town rolls along on wheels, pulled by oxen, under a storm that is a galloping horse | Felt appliqué |
| Rus | A bear as big as a mountain towers over snowy onion domes, and horse archers ride at it through the birches | Carved and painted wood |
| Scots | A piper on hills of tartan blows the fog in, spears bristle like a thistle, and something looks up from the loch | Woven tartan |
| Zhu Xi's Legacy | A calm scholar plays a board game against a mountain, and the mountain is losing. The stones are his army | Cracked-glaze porcelain |

**Scout's avatar** is the steel helmet in moonlight ([picture](avatar.png)), without blue and red. The seat pictures in the lobby have the same helmet shape. The bot uploads those by name, so they got new names: `taken_seat` and `free_seat`.

## Confessions

Whoever opens their own profile also gets a bad stat, as a private message below it: a nickname, the facts and a joke. **Confess to everyone** posts the same words in the channel. Someone who looks up another person never gets it, and sees no hint that it exists.

```
Just between you and Scout
Haunted by the Samurai
Lost 22 of 26 games against Japanese.
The samurai bowed first, which somehow made it worse.
[ Confess to everyone ]
```

- **What it looks for:** 31 kinds of bad records, in `confessions.js`. For example the civ that keeps winning against them, "just one more" games that end the night on a loss, or hours of losing counted in Lord of the Rings trilogies.
- **Which one:** one of their five worst, by how unlikely it is for someone who loses as often as they do. The ones everyone has sooner or later, such as hours of losing, only come up when there are fewer than three others. It moves on after every game, so it doesn't get old.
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
- Checks to add: each fact at and just below its limit; no profile shows a losing record, except a rival one game ahead; always eight facts; no title twice, also with 100 players; old games without civ and length; the message limits in `messages.test.js`; every civ in `civs.json` has a title, and either its own banner or the plain one.
- Left to you: function names, exact wording of facts within the examples above, and how each banner is composed.

## Not in this version

- Results of ranked and Quick Match games. Scout only looks at what happened inside them.
- A private page with your own wins and losses.
- Friends' games for balancing teams.
- Facts that Scout posts by itself.
