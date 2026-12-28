// The bad stat that comes with someone's own profile. Only they see it, unless they press "Confess to everyone".
// It never blames a teammate, and the jokes are about the game and the person's own record, never about a people or a country.
import { luck, rowsPerPerson, tally } from './profiles.js';

// For a civ someone keeps losing with.
export const LOST_WITH = {
  abbasid_dynasty: 'The House of Wisdom wants its books back.',
  ayyubids: 'The desert raiders raided, and then kept riding home.',
  byzantines: 'The cisterns are full. Nobody asked with what.',
  chinese: 'Several dynasties to choose from, and none of them helped.',
  delhi_sultanate: 'The research was free, and so were the points.',
  english: 'Lovely longbows. Next time, aim them.',
  french: 'The knights charged. Nobody told them which way.',
  golden_horde: 'The Khan has left the voice channel.',
  holy_roman_empire: 'The Prelates inspired every villager and not one victory.',
  house_of_lancaster: 'The manors kept earning. The army kept leaving.',
  japanese: "A samurai's armour blocks the first hit. There were more.",
  jeanne_darc: 'Jeanne levelled up. The score did not.',
  jin_dynasty: 'Iron riders, paper defence.',
  knights_templar: 'The pilgrims were escorted safely. The base was not.',
  macedonian_dynasty: 'The Varangians would like to talk about their contract.',
  malians: 'The cattle survived, at least.',
  mongols: 'The whole town can pack up and run. It should have.',
  order_of_the_dragon: 'A gilded army, and the usual ending.',
  ottomans: 'The Great Bombard works best when it points at the enemy.',
  rus: 'The deer were hunted. The enemy was not.',
  scots: 'The bagpipes were the best part.',
  sengoku_daimyo: 'The daimyo has asked for a different commander.',
  tughlaq_dynasty: 'The elephants remember every one of them.',
  vikings: 'The longships sailed home light.',
  zhu_xis_legacy: 'Zhu Xi would call each one a lesson.',
};

// For a civ someone keeps losing against.
export const LOST_TO = {
  abbasid_dynasty: 'The House of Wisdom has published a paper about it.',
  ayyubids: 'The desert is enormous. They still found the Town Center.',
  byzantines: 'The olive oil was slippery. So was the lead.',
  chinese: 'Those were not fireworks.',
  delhi_sultanate: 'The elephants knocked. On the Town Center.',
  english: "The sky keeps going dark, and it isn't the weather.",
  french: "That sound is hooves. It's always hooves.",
  golden_horde: 'The base is now an official stop on their trade route.',
  holy_roman_empire: 'Men with enormous swords keep asking the way to the Town Center.',
  house_of_lancaster: 'Over there, even the flowers wear armour.',
  japanese: 'The samurai bowed first, which somehow made it worse.',
  jeanne_darc: 'She was a peasant ten minutes ago.',
  jin_dynasty: 'The iron wall was moving. That was the first clue.',
  knights_templar: "Two knights on one horse, and it still wasn't a fair fight.",
  macedonian_dynasty: 'The axe was bigger than the gate.',
  malians: 'The bushes were armed.',
  mongols: 'Their whole city came to watch.',
  order_of_the_dragon: 'They bring fewer soldiers. They need fewer.',
  ottomans: 'Their free army arrived before the paid one was ready.',
  rus: 'The horse archers waved on the way past.',
  scots: 'First the bagpipes, then the silence.',
  sengoku_daimyo: 'The daimyo keeps a framed map of the base.',
  tughlaq_dynasty: 'An elephant never forgets an address.',
  vikings: 'They parked the boat in the base.',
  zhu_xis_legacy: 'Beaten by a man who would rather be reading.',
};

// These mostly say that someone plays a lot, so nobody gets more than one of them.
const COUNTS = ['host', 'geography', 'album'];

// All the bad records worth confessing, the most unlikely first. Each has a nickname, the facts and a few jokes.
function sinsOf(rows, { evening }, { who, civ, civTitle }) {
  const sins = [];
  const leader = key => civTitle(key).replace(/^The /, 'the '); // "the Khan", so a nickname is about a character and never about a people
  const whose = person => `${who(person)}'${/s$/i.test(who(person)) ? '' : 's'}`;
  const add = (kind, score, title, fact, ...jokes) => sins.push({ kind, score, title, fact, jokes });
  const losses = some => some.filter(r => !r.won).length;
  const lostOf = (lost, games) => (lost === games ? `Lost all ${games} games` : `Lost ${lost} of ${games} games`);
  const badly = (some, games, rate, use) => {
    const lost = losses(some);
    if (some.length >= games && lost / some.length >= rate) use(luck(some.length, lost), lost, some.length);
  };
  // The one that stands out most of many, such as maps. The more there are to pick from, the less it says.
  const worst = (keysOf, games, rate, use) => {
    const [found] = tally(rows, keysOf).map(t => ({ ...t, lost: t.games - t.wins }))
      .filter(t => t.games >= games && t.lost / t.games >= rate).sort((a, b) => luck(b.games, b.lost) - luck(a.games, a.lost));
    if (found) use(luck(found.games, found.lost), found.lost, found.games, found.key);
  };
  const sameNight = (i, r) => rows[i]?.night === r.night;

  worst(r => [r.map], 3, 0.8, (score, l, n, map) => add('map', score + 0.6, `The Ghost of ${map}`, `${lostOf(l, n)} on ${map}.`,
    'The sheep there have started waving goodbye at the loading screen.', 'There is a small memorial next to the berries.', 'The map has asked for some space.', 'Travel advice: go around.'));
  worst(r => (r.civ ? [r.civ] : []), 3, 0.7, (score, l, n, key) => add('civ', score + 0.6, `Fired by ${leader(key)}`, `${lostOf(l, n)} as ${civ(key)}.`,
    LOST_WITH[key] ?? 'They have started asking who is in charge.'));
  worst(r => r.foeCivs, 5, 0.7, (score, l, n, key) => add('haunted', score, `Haunted by ${leader(key)}`, `${lostOf(l, n)} against ${civ(key)}.`,
    LOST_TO[key] ?? 'Symptoms include walls, panic and a second Town Center.'));
  worst(r => r.foes, 6, 0.65, (score, l, n, key) => add('customer', score + 0.3, `${whose(key)} Favourite Customer`, `${lostOf(l, n)} against ${who(key)}.`,
    `The loyalty card has ${l} stamps. The next loss is free.`, 'At this point it counts as sponsorship.', 'Scout has stopped calling it a rivalry.'));
  worst(r => (r.size ? [r.size] : []), 6, 0.65, (score, l, n, size) => (size === '4v4'
    ? add('size', score, 'Lost in the Crowd', `${lostOf(l, n)} in 4v4.`, 'Eight players on the map, and the arrows always find the same one.')
    : add('size', score, 'Nowhere to Hide', `${lostOf(l, n)} in ${size}.`, 'Fewer players, fewer places to hide.')));

  badly(rows.filter((r, i) => sameNight(i - 1, r) && !sameNight(i + 1, r)), 4, 0.6, (score, l, n) => add('closer', score + 0.5, 'Just One More', `Ended ${l} of ${n} nights on a loss.`,
    `"One more game" has a failure rate of ${Math.round(100 * l / n)}%.`, 'The best build order was going to bed one game earlier.'));
  badly(rows.filter((r, i) => !sameNight(i - 1, r)), 5, 0.6, (score, l, n) => add('opener', score + 0.4, 'The Human Warm-Up', `Lost the first game of the night ${l} of ${n} times.`,
    'The other team calls it stretching.', 'Scout recommends starting with game two.'));
  badly(rows.filter((r, i) => sameNight(i - 1, r) && rows[i - 1].won), 5, 0.6, (score, l, n) => add('icarus', score + 0.5, 'Icarus', `${lostOf(l, n)} right after a win.`,
    'The victory speech usually lasts longer than the next army.', 'Winning once is a plan. Winning twice is greed.'));
  badly(rows.filter(r => r.minutes < 20), 4, 0.65, (score, l, n) => add('blitz', score + 0.3, 'Speedrunner, Wrong Category', `${lostOf(l, n)} that ended within 20 minutes.`,
    'Some build orders are fast. Some are just over early.', "The villagers hadn't even learned each other's names."));
  badly(rows.filter(r => r.minutes >= 40), 4, 0.65, (score, l, n) => add('late', score + 0.3, 'Imperial Age Tourist', `${lostOf(l, n)} over 40 minutes.`,
    'Here for the wonders, not for the ending.', 'Forty minutes of hope, and then the trebuchets.'));
  badly(rows.filter(r => r.foeCivs.includes(r.civ)), 4, 0.65, (score, l, n) => add('mirror', score + 0.6, 'The Store-Brand Version', `${lostOf(l, n)} with the same civ on the other side.`,
    "So it wasn't the civ.", 'Same units, same buildings, different ending.'));
  badly(rows.filter(r => r.hour > evening.hour), 5, 0.65, (score, l, n) => add('owl', score + 0.4, 'The Sleepwalker', `${lostOf(l, n)} started after <t:${Math.floor(evening.at / 1000)}:t>.`,
    'Sleep is an upgrade too, and it costs no food.', 'The idle villager is the one holding the mouse.'));
  badly(rows.filter((r, i) => rows.findIndex(o => o.map === r.map) === i), 6, 0.65, (score, l, n) => add('tourist', score + 0.5, 'Reads the Map Afterwards', `Lost the first game on ${l} of ${n} maps.`,
    'Scouting is that thing the horse is for.', 'Every new map gets a free sample.'));

  let run = 0, streak = 0;
  for (const r of rows) streak = Math.max(streak, run = r.won ? 0 : run + 1);
  if (streak >= 4) add('streak', streak / 4, `The ${streak} Stages of Grief`, `Lost ${streak} games in a row.`, `Acceptance arrived around game ${streak - 1}.`, 'Scout briefly considered a wellness check.', 'It had to stop at some point. It took its time.');
  const night = tally(rows, r => [r.night]).find(t => t.games >= 3 && !t.wins);
  if (night) add('night', night.games / 2.4, 'Glutton for Punishment', `Lost all ${night.games} games in one night.`, `And still said yes to the next one ${night.games - 1} times.`, "Somewhere in there was a very good night's sleep.");
  const civs = tally(rows, r => (r.civ ? [r.civ] : [])), never = civs.filter(t => !t.wins).length;
  if (civs.length >= 8 && never >= 3 && never / civs.length >= 0.3) add('wardrobe', never / 3, 'The Fitting Room', `Tried ${civs.length} civs and never won with ${never} of them.`, 'Nothing fits. Try the hat.', 'The receipt is still in the bag.');

  worst(r => (r.civ ? [`${r.civ}\n${r.map}`] : []), 3, 1, (score, l, n, key) => {
    const [mine, map] = key.split('\n');
    add('cocktail', score + 0.5, 'The Forbidden Recipe', `Lost all ${n} games as ${civ(mine)} on ${map}.`, 'Some things go well together. Scout will keep looking.', 'Chefs hate this one combination.');
  });
  const beaten = new Set(rows.filter(r => !r.won).flatMap(r => r.foes)).size;
  if (beaten >= 12) add('host', beaten / 25, 'The Generous Host', `Lost to ${beaten} different players.`, 'Almost everyone in the group has a story, and it starts the same way.', 'No guest leaves empty-handed.');
  const lostOn = tally(rows, r => [r.map]).filter(t => t.wins < t.games).length, lostAs = civs.filter(t => t.wins < t.games).length;
  if (lostOn >= 7) add('geography', lostOn / 14, 'The Geography Student', `Lost on ${lostOn} different maps.`, "Very thorough. Nobody can say it was the terrain.", 'Hills, forests, rivers: beaten in front of all of them.');
  if (lostAs >= 5) add('album', lostAs / 9, 'The Sticker Album', `Lost with ${lostAs} different civs.`, `Only ${Math.max(Object.keys(LOST_WITH).length - lostAs, 0)} more to complete the collection.`, 'It was never the civ. There is now proof.');
  const average = some => Math.round(some.reduce((sum, r) => sum + r.minutes, 0) / some.length), [won, not] = [1, 0].map(x => average(rows.filter(r => r.won === x)));
  if (not - won >= 5) add('slowcook', (not - won) / 8, 'The Slow Cooker', `Wins take ${won} minutes on average, and losses take ${not}.`, 'Defeat, gently simmered until it falls off the bone.', 'Bad news travels slowly here.');
  if (won - not >= 5) add('polite', (won - not) / 8, 'The Considerate Guest', `Wins take ${won} minutes on average, and losses only ${not}.`, "At least it never wastes anyone's evening.", 'In, out, and still time for dinner.');
  const hours = rows.filter(r => !r.won).reduce((sum, r) => sum + r.minutes, 0) / 60, trilogies = Math.floor(hours / 11.4); // the extended versions
  if (hours >= 3) {
    add('hours', 0.5 + hours / 60, trilogies ? 'One Does Not Simply Win' : 'The Egg Timer', `Spent ${Math.round(hours)} hours in games that ended in a loss.`, trilogies
      ? `Enough to watch The Lord of the Rings ${trilogies === 1 ? 'from start to finish' : `${trilogies} times`}. Frodo got there in the end, too.` : `That is ${Math.floor(hours * 60 / 7)} boiled eggs, one after another.`);
  }

  // Everyone who ever lost has a longest loss, so nobody goes without.
  const lost = rows.filter(r => !r.won).sort((a, b) => a.minutes - b.minutes), [fast] = lost, slow = lost.at(-1);
  if (!fast) return [{ title: 'Suspiciously Perfect', fact: `Not one loss in ${rows.length} games.`, jokes: ['Scout has counted twice. Somebody, please do something.'] }];
  const [quick, long] = [fast, slow].map(r => Math.floor(r.minutes));
  if (quick < 15) add('fast', 6 / quick, `Gone in ${quick * 60} Seconds`, `Lost in ${quick} minutes on ${fast.map}${fast.civ ? ` as ${civ(fast.civ)}` : ''}.`, 'The sheep were still warm.', 'Some economies boom. This one went boom.');
  add('slow', long / 90, 'The Extended Edition', `Held on for ${long} minutes on ${slow.map}, and lost anyway.`,
    long >= 75 ? 'As long as a film, with the wrong ending.' : 'So close. Well, no. But long.', `Long enough to boil ${Math.floor(long / 7)} eggs, one after another. Breakfast, at least, was a win.`, 'The popcorn ran out before the hope did.');
  sins.sort((a, b) => b.score - a.score);
  const count = sins.find(s => COUNTS.includes(s.kind));
  return sins.filter(s => !COUNTS.includes(s.kind) || s === count);
}

// One of someone's three worst, and the next one after every game, so it doesn't get old. names has who, civ and civTitle, as in makeProfiles.
export function confessionOf(person, history, accounts, names) {
  const group = rowsPerPerson(history, accounts), rows = group.people[person];
  const all = sinsOf(rows, group, names);
  const some = all.filter(s => s.score >= all[0].score / 2 || s === all[0]).slice(0, 3);
  const { title, fact, jokes } = some[rows.length % some.length];
  return { title, fact, joke: jokes[Math.floor(rows.length / some.length) % jokes.length] };
}
