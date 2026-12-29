# AoE4 data for the teams and maps bot

Pulled 2026-12-27 from AoE4 World, patches 12388 and 12465.

## Maps

- 70 maps seen in Quick Match team games: 36 Land, 32 Hybrid, 2 Water.
- 9 maps in the current ranked team pool (marked below).
- Not checked: whether every one of these can be picked in a custom lobby.

| Map | Type | Ranked team pool | Typical 2v2 (min) | Typical 3v3 (min) | Typical 4v4 (min) |
|---|---|---|---|---|---|
| Altai | Land |  | 25 | 29 | 31 |
| Atacama | Land | yes | 25 | 26 | 26 |
| Carmel | Land |  | 24 | 26 | 26 |
| Cliffsanity | Land |  | 27 | 31 | 33 |
| Cliffside | Land |  | 25 | 27 | 28 |
| Dry Arabia | Land | yes | 26 | 28 | 25 |
| Dungeon | Land |  | 38 | 37 | 34 |
| Enlightened Horizon | Land |  | 25 | 29 | 29 |
| Fangs | Land |  | 25 | 27 | 26 |
| Flankwoods | Land |  | 24 | 26 | 28 |
| Forts | Land |  | 28 | 33 | 31 |
| French Pass | Land |  | 28 | 28 | 29 |
| Glade | Land |  | 25 | 27 | 28 |
| Golden Pit | Land |  | 24 | 24 | 26 |
| Gorge | Land |  | 24 | 25 | 23 |
| Haywire | Land |  | 21 | 21 | 22 |
| Hedgemaze | Land |  | 26 | 27 | 29 |
| Hidden Valley | Land |  | 27 | 31 | 30 |
| Hideout | Land |  | 25 | 27 | 26 |
| High View | Land |  | 25 | 26 | 26 |
| Highwoods | Land |  | 25 | 26 | 25 |
| Hill and Dale | Land |  | 27 | 31 | 33 |
| Himeyama | Land |  | 25 | 26 | 27 |
| King of the Hill | Land |  | 25 | 25 | 25 |
| Land MegaRandom | Land |  | 28 | 29 | 30 |
| Lipany | Land | yes | 24 | 28 | 26 |
| Marshland | Land | yes | 25 | 27 | 26 |
| Michi | Land |  | 40 | 41 | 40 |
| Mountain Clearing | Land | yes | 22 | 21 | 22 |
| Mountain Pass | Land |  | 31 | 32 | 33 |
| Prairie | Land |  | 26 | 26 | 27 |
| Rugged | Land |  | 26 | 27 | 27 |
| Sunkenlands | Land |  | 26 | 25 | 31 |
| The Pit | Land | yes | 26 | 29 | 27 |
| Turtle Ridge | Land |  | 28 | 30 | 32 |
| Wasteland | Land |  | 25 | 28 | 27 |
| African Waters | Hybrid |  | 20 | 20 | 20 |
| Ancient Spires | Hybrid |  | 29 | 27 | 30 |
| Ascension | Hybrid |  | 29 | 29 | 32 |
| Baltic | Hybrid |  | 30 | 31 | 33 |
| Black Forest | Hybrid |  | 33 | 36 | 36 |
| Boulder Bay | Hybrid |  | 31 | 33 | 34 |
| Canal | Hybrid |  | 32 | 34 | 37 |
| Canyon | Hybrid |  | 29 | 29 | 27 |
| Confluence | Hybrid |  | 27 | 32 | 30 |
| Continental | Hybrid |  | 24 | 25 | 26 |
| Craters | Hybrid |  | 26 | 27 | 27 |
| Danube River | Hybrid |  | 29 | 33 | 31 |
| Forest Ponds | Hybrid |  | 25 | 26 | 26 |
| Four Lakes | Hybrid |  | 26 | 29 | 31 |
| Golden Heights | Hybrid |  | 25 | 28 | 27 |
| Lakeside | Hybrid |  | 28 | 33 | 34 |
| MegaRandom | Hybrid |  | 27 | 30 | 30 |
| Mongolian Heights | Hybrid |  | 28 | 30 | 30 |
| Mountain Lakes | Hybrid |  | 26 | 27 | 27 |
| Nagari | Hybrid | yes | 29 | 30 | 32 |
| Ocean Gateway | Hybrid |  | 23 | 24 | 26 |
| Relic River | Hybrid |  | 26 | 29 | 29 |
| Rocky River | Hybrid |  | 27 | 29 | 30 |
| Shadow Lake | Hybrid |  | 28 | 30 | 28 |
| Snake River | Hybrid |  | 25 | 27 | 26 |
| Socotra | Hybrid |  | 24 | 21 | 23 |
| Thickets | Hybrid | yes | 27 | 27 | 25 |
| Volcanic Island | Hybrid |  | 24 | 24 | 24 |
| Waterholes | Hybrid |  | 26 | 27 | 28 |
| Waterlanes | Hybrid |  | 30 | 32 | 34 |
| West Lake | Hybrid | yes | 26 | 27 | 27 |
| Wetlands | Hybrid |  | 24 | 26 | 26 |
| Archipelago | Water |  | 34 | 33 | 38 |
| Migration | Water |  | 27 | 27 | 27 |

Times are median Quick Match game lengths.

## Player ratings

- Look up a player: https://aoe4world.com/api/v0/players/search?query=NAME (3 or more characters)
- One player: https://aoe4world.com/api/v0/players/PROFILE_ID
- Up to 50 players in one call: https://aoe4world.com/api/v0/leaderboards/rm_solo?profile_id=ID1,ID2
- Ratings are separate per mode, and a player who has not played a mode has no rating for it.

## Limits

- The documented game filters cover ranked and Quick Match only, not custom games. The FAQ says your own custom games are visible after signing in with Steam. So assume the bot cannot read custom game results. (Outdated: see "Inside the games" in [the profiles design](../player-profiles-design.md).)
- API rules: cache locally, no bulk crawling, use a User-Agent that names the app.

## Sources

- https://aoe4world.com/api
- https://aoe4world.com/faq
- https://aoe4world.com/stats/qm_1v1/maps (map types)
