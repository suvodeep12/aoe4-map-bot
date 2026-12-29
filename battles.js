// What happened inside a game: orders, kills, soldiers, landmarks. Two sources, both read by bot.js:
// - the game's own server gives a few counts per player for everyone's last 10 custom games
// - AoE4 World's match summaries give everything, but only for ranked games and for custom games someone pasted a link to
// Left out because the counts don't match what really happened: destroyed and lost buildings, and kills of villagers.
import { readFileSync } from 'node:fs';
import { luck } from './profiles.js';

const units = JSON.parse(readFileSync(new URL('units.json', import.meta.url), 'utf8')); // made by update-units.js
const nameOf = new Map(Object.entries(units).flatMap(([name, [, ...ids]]) => ids.map(id => [id, name])));

const COUNTS = { kills: 'sqkill', lost: 'sqlost', made: 'sqprod', built: 'bprod', orders: 'totalcmds', techs: 'upg', sites: 'pcap' };
const countsOf = stats => Object.fromEntries(Object.entries(COUNTS).map(([name, theirs]) => [name, stats[theirs] ?? 0]));
const CUSTOM = 0;

// { game: { account: counts } } from the game's own server.
export function readCounts({ matchHistoryStats = [] }) {
  return Object.fromEntries(matchHistoryStats.filter(g => g.matchtype_id === CUSTOM).map(g => [
    g.id, Object.fromEntries(g.matchhistoryreportresults.filter(r => r.counters).map(r => [r.profile_id, countsOf(JSON.parse(r.counters))])),
  ]));
}

// The games in a text with links to AoE4 World. Custom games need the sig in the link, which AoE4 World only gives to people who were in them.
export const readGameLinks = text => [...text.matchAll(/aoe4world\.com\/players\/(\d{1,12})[^/\s]*\/games\/(\d{1,12})\?[^\s>)]*?sig=([0-9a-f]{40})/g)]
  .map(([, account, id, sig]) => ({ id: Number(id), account, sig }));

// { counts, inside }, both by account, from one of AoE4 World's match summaries.
export function readSummary({ duration, players }) {
  const all = f => Object.fromEntries(players.map(p => [p.profileId, f(p)]));
  const many = (list, field) => list.reduce((sum, b) => sum + b[field].length, 0);
  return {
    counts: all(p => countsOf(p._stats ?? {})),
    inside: all(({ civilization, buildOrder = [], actions = {}, analysis, resources: r, totalResourcesGathered }) => {
      const army = {}, villagers = buildOrder.filter(b => b.type === 'Unit' && /villager/.test(b.icon));
      for (const b of buildOrder) {
        const name = b.type === 'Unit' && (nameOf.get(b.pbgid) ?? (/\/ram(_\d)?$/.test(b.icon) && 'Battering Ram')); // rams have many numbers that AoE4 World doesn't list
        if (name && b.finished.length) army[name] = (army[name] ?? 0) + b.finished.length;
      }
      return {
        civ: civilization, minutes: duration / 60, army, villagers: many(villagers, 'finished'), villagersLost: many(villagers, 'destroyed'),
        ages: ['feudalAge', 'castleAge', 'imperialAge'].map(age => actions[age]?.[0] ?? null),
        landmarks: [...new Set((analysis?.landmarks ?? []).filter(l => l.gameTime > 0).map(l => l.name))],
        gathered: Math.round(totalResourcesGathered?.total ?? 0),
        bank: Math.round(Math.max(0, ...(r?.food ?? []).map((food, i) => food + r.gold[i] + r.wood[i] + r.stone[i]))),
        relics: actions.monkStatetreeDepositRelic?.length ?? 0,
        walls: many(buildOrder.filter(b => b.type === 'Building' && /palisade_wall|stone_wall|danevirke$/.test(b.icon)), 'constructed'),
      };
    }),
  };
}

// Rough sizes, to give big numbers a face.
const CROWDS = [[300, 'the 300 Spartans at Thermopylae'], [480, 'a whole Roman cohort'], [670, 'the whole Light Brigade'], [820, 'the whole crew of HMS Victory'], [1000, 'a Mongol mingghan of 1,000 riders'], [5000, 'a whole Roman legion'], [6000, 'all the Riders of Rohan'], [8000, 'the whole Terracotta Army'],
  [10000, "Saruman's army at Helm's Deep"], [50000, 'a full Colosseum'], [90000, 'a full Wembley Stadium']];
const BOOKS = [[30000, 'Animal Farm'], [47000, 'The Great Gatsby'], [77000, 'the first Harry Potter book'], [95000, 'The Hobbit'], [122000, 'Pride and Prejudice'], [209000, 'Moby-Dick'], [481000, 'The Lord of the Rings'], [1084000, 'all seven Harry Potter books']];
function compare(total, sizes) {
  const [size, name] = sizes.findLast(([s]) => s <= total), times = Math.floor(total / size);
  return times === 1 ? name : `${name}, ${times === 2 ? 'twice' : `${times} times`} over`;
}
export const KNIGHT = 240; // what a knight costs: 140 food and 100 gold
export const big = n => Math.round(n).toLocaleString('en-US');
const sum = (list, f) => list.reduce((all, x) => all + f(x), 0);
const top = (list, f) => list.reduce((best, x) => (best === undefined || f(x) > f(best) ? x : best), undefined);
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const pace = (minutes, n) => { const s = Math.round(minutes * 60 / n); return s > 1 ? `one every ${s} seconds` : 'about one a second'; };
const rate = (rows, what) => sum(rows, r => r.fight[what]) / sum(rows, r => r.minutes);
const spread = list => { const mean = sum(list, x => x) / list.length; return { mean, error: sum(list, x => (x - mean) ** 2) / (list.length - 1) / list.length }; };
// Kills next to the others in the same game, because some games are just bloodier than others.
const level = r => Math.log((r.fight.kills + 1) / (sum([r.fight, ...r.fight.mates, ...r.fight.foes], f => f.kills) / (r.fight.mates.length + r.fight.foes.length + 1) + 1));
const ENOUGH = 5; // games before Scout says how someone usually plays
const SURE = 3; // standard errors

const STYLES = {
  orders: ['Never sits still', more => `Gives ${more} more orders a minute than the group does on average`],
  built: ['Born architect', more => `Puts up ${more} more buildings a minute than the group does on average`],
  made: ['Always recruiting', more => `Trains ${more} more units a minute than the group does on average`],
  techs: ['Straight-A student', more => `Researches ${more} more upgrades a minute than the group does on average`],
};
const KIND_FACTS = {
  rider: ['cavalry', 'Horse person', 'ride into battle'], ranged: ['archers', 'Keeps a safe distance', 'shoot from a distance'],
  foot: ['infantry', 'Boots on the ground', 'march in on foot and fight up close'],
};

const speed = r => r.fight.orders / r.minutes;
const upset = r => r.won && r.fight.kills + sum(r.fight.mates, m => m.kills) < sum(r.fight.foes, f => f.kills);

// What the whole group's battles look like, so one person can be compared with it. Takes everyone's rows, by person.
export function groupBattles(people) {
  const fought = Object.entries(people).map(([who, rows]) => [who, rows.filter(r => r.fight)]).filter(([, rows]) => rows.length);
  const all = fought.flatMap(([, rows]) => rows), middle = f => all.map(f).sort((a, b) => a - b)[all.length >> 1];
  const usual = Object.fromEntries(Object.keys(STYLES).map(what => [what, all.length ? rate(all, what) : 0]));
  return {
    upsets: all.filter(upset).length / all.length, sites: sum(all, r => r.fight.sites) / all.length,
    best: Object.fromEntries(['kills', 'built', 'made', 'techs'].map(what => [what, Math.max(...all.map(r => r.fight[what]))])), quickest: Math.max(...all.map(speed)),
    usual, click: sum(all, r => r.fight.orders) / Math.max(sum(all, r => r.fight.kills), 1), pace: middle(r => r.fight.orders / r.minutes), techs: middle(r => r.fight.techs), bloodiest: top(all, r => r.fight.fallen),
    styles: fought.filter(([, rows]) => rows.length >= ENOUGH).map(([who, rows]) => ({ who, how: Object.keys(STYLES).map(what => Math.log((rate(rows, what) || 1e-3) / (usual[what] || 1e-3))) })),
  };
}

// Adds what someone's battles say about them. All of it is praise or neutral, the rest is in confessions.js.
export function battleFacts({ person, rows, inside = [], battles, always, add: tell, chance, form, who, civ }) {
  let add = tell;
  const fought = rows.filter(r => r.fight), n = fought.length, games = `${n} games`;
  const where = r => `on ${r.map}${r.civ ? ` as ${civ(r.civ)}` : ''}`;
  if (n) {
    const total = what => sum(fought, r => r.fight[what]), best = what => top(fought, r => r.fight[what]);
    const share = r => r.fight.kills / (r.fight.kills + sum(r.fight.mates, m => m.kills));
    const record = (kind, value, most, score, label, say) => add(kind, score, label, value === most ? `${say}. Scout has never seen more` : say, { best: value === most });
    const players = sum(fought, r => 1 / (r.fight.mates.length + r.fight.foes.length + 1)) / n; // someone's chance to be first at anything
    const hero = top(fought.filter(r => r.fight.mates.length > 1 && r.fight.kills >= 150 && share(r) > 0.5), r => r.fight.kills);
    const bloody = best('kills'), told = hero === bloody; // one game is one fact
    if (hero) record('hero', hero.fight.kills, battles.best.kills, share(hero) + hero.fight.kills / 1500, 'One-person army', `Made ${big(hero.fight.kills)} kills in one game, ${told ? `${pace(hero.minutes, hero.fight.kills)} and ` : ''}${Math.round(100 * share(hero))}% of the whole team's`);
    const leads = fought.filter(r => [...r.fight.mates, ...r.fight.foes].every(o => o.kills < r.fight.kills)).length;
    if (leads >= 3 && leads / n >= 0.25) chance('star', luck(n, leads, players), 'Main character', `Made the most kills of everyone in ${leads} of ${games}`);
    if (n >= 3 && total('kills') >= 300) add('slaughter', total('kills'), 'Body count', `${big(total('kills'))} kills in ${games}. That's ${compare(total('kills'), CROWDS)}`);
    if (bloody.fight.kills >= 400 && !told) record('carnage', bloody.fight.kills, battles.best.kills, bloody.fight.kills, 'Bloodbath', `Made ${big(bloody.fight.kills)} kills in one game on ${bloody.map}, ${pace(bloody.minutes, bloody.fight.kills)}`);
    const trade = r => r.fight.kills / Math.max(r.fight.lost, 1), clean = top(fought.filter(r => r.won && r.fight.kills >= 60 && trade(r) >= 3.5), trade);
    if (clean) add('clean', trade(clean), 'Clean hands', `Killed ${big(clean.fight.kills)} and lost only ${clean.fight.lost} in one game ${where(clean)}`);
    const theirs = r => sum(r.fight.foes, f => f.kills);
    const alone = top(fought.filter(r => r !== clean && r.fight.foes.length >= 3 && r.fight.kills >= 100 && r.fight.kills > theirs(r)), r => r.fight.kills);
    if (alone) add('alone', alone.fight.kills, 'One against all', `Made ${big(alone.fight.kills)} kills in one game on ${alone.map}. All ${alone.fight.foes.length} enemies together made ${big(theirs(alone))}`);
    const costly = top(fought.filter(r => r.won && r.fight.lost >= 300 && r.fight.lost >= 1.4 * r.fight.kills && r.fight.lost < 2.5 * r.fight.kills), r => r.fight.lost); // any worse is a confession
    if (costly) add('pyrrhic', costly.fight.lost, 'Pyrrhic victory', `Lost ${big(costly.fight.lost)} units and killed ${big(costly.fight.kills)} on ${costly.map}, and won the game anyway`);
    const click = total('orders') / Math.max(total('kills'), 1);
    if (n >= ENOUGH && click <= 0.7 * battles.click) add('thrift', battles.click / click, 'Every click counts', `Needs ${Math.round(click)} orders to make one kill. The group needs ${Math.round(battles.click)}`);
    const even = top(fought.filter(r => r.fight.kills >= 20 && r.fight.kills === r.fight.lost), r => r.fight.kills);
    if (even) add('equal', even.fight.kills, 'Perfectly balanced', `Killed exactly ${even.fight.kills} units and lost exactly ${even.fight.kills} in one game on ${even.map}`);
    const echo = top(fought.flatMap(r => ['mates', 'foes'].flatMap(side => r.fight[side].map((f, i) => ({ r, side, them: r[side][i], same: f.kills === r.fight.kills })))).filter(e => e.same && e.r.fight.kills >= 50), e => e.r.fight.kills);
    if (echo) add('sync', echo.r.fight.kills, 'Synchronised swords', `Made exactly ${echo.r.fight.kills} kills in one game on ${echo.r.map}. So did ${who(echo.them)}, on ${echo.side === 'mates' ? 'the same' : 'the other'} team`);
    const quick = top(fought, speed);
    if (speed(quick) >= 150 && speed(quick) >= 1.25 * battles.pace) record('hands', speed(quick), battles.quickest, speed(quick), 'Fast hands', `Hit ${Math.round(speed(quick))} APM in one game, ${speed(quick) >= 240 ? `over ${Math.floor(speed(quick) / 60)} orders every second` : `and ${Math.round(battles.pace)} is normal here`}`);
    const calm = fought.filter(r => r.won && [...r.fight.mates, ...r.fight.foes].every(o => o.orders > r.fight.orders)).length;
    if (calm >= 2) chance('calm', luck(n, calm, players * form), 'Work smarter', `Won ${calm} games with fewer orders than anyone else in them`);
    if (total('orders') >= BOOKS[0][0]) add('words', total('orders'), 'Busy mouse', `Gave ${big(total('orders'))} orders in ${games}. In words, that's ${compare(total('orders'), BOOKS)}`);
    const city = best('built'), army = best('made'), wise = best('techs');
    if (city.fight.built >= 110) record('city', city.fight.built, battles.best.built, city.fight.built, 'City planner', `Put up ${city.fight.built} buildings in one game, ${pace(city.minutes, city.fight.built)}`);
    if (army.fight.made >= 600) record('factory', army.fight.made, battles.best.made, army.fight.made, 'War machine', `Trained ${big(army.fight.made)} units in one game, ${pace(army.minutes, army.fight.made)}`);
    if (wise.fight.techs >= 45 && wise.fight.techs >= 1.5 * battles.techs) record('scholar', wise.fight.techs, battles.best.techs, wise.fight.techs, 'Bookworm', `Finished ${wise.fight.techs} upgrades and age-ups in one game. A normal game here has ${battles.techs}`);
    if (total('sites') >= 5 && total('sites') / n >= 1.5 * battles.sites) add('sites', total('sites') / n, 'Holy ground', `Captured ${total('sites')} sacred sites in ${games}`);
    const upsets = fought.filter(upset).length;
    if (upsets >= 2) chance('upset', luck(n, upsets, battles.upsets), 'Wars are not won by killing', `Won ${upsets} games in which the other team made more kills`);
    if (battles.bloodiest.fight.fallen >= 1000 && rows.some(r => r.at === battles.bloodiest.at)) {
      add('veteran', 1.1, 'Was there', `Fought in the bloodiest game Scout knows: ${big(battles.bloodiest.fight.fallen)} units died in ${Math.floor(battles.bloodiest.minutes)} minutes on ${battles.bloodiest.map}`);
    }
    // Games with one thing against games without it. The difference has to be too big for a coincidence.
    const contrast = (kind, label, keys, has, say) => {
      const found = [...new Set(fought.flatMap(keys))].map(key => {
        const [yes, no] = [true, false].map(x => fought.filter(r => has(r, key) === x));
        if (yes.length < ENOUGH || no.length < ENOUGH) return { sure: 0 };
        const [a, b] = [yes, no].map(some => spread(some.map(level)));
        return { key, yes, no, times: rate(yes, 'kills') / rate(no, 'kills'), sure: (a.mean - b.mean) / Math.sqrt(a.error + b.error || 1e-9) };
      }).filter(c => c.sure >= SURE && c.times >= 1.4 && Number.isFinite(c.times));
      const c = top(found, f => f.sure);
      if (c) add(kind, c.times, label, say(c.key, rate(c.yes, 'kills').toFixed(1), rate(c.no, 'kills').toFixed(1)));
    };
    contrast('buddy', 'Fights harder together', r => r.mates.filter(m => !always.includes(m)), (r, m) => r.mates.includes(m), (m, a, b) => `Makes ${a} kills a minute with ${who(m)} on the team, and ${b} without`);
    contrast('reaper', 'Deadliest civ', r => (r.civ ? [r.civ] : []), (r, c) => r.civ === c, (c, a, b) => `Makes ${a} kills a minute as ${civ(c)}, and ${b} as anything else`);

    const me = battles.styles.find(s => s.who === person);
    if (me) {
      const far = s => Math.hypot(...s.how.map((x, i) => x - me.how[i])), twin = top(battles.styles.filter(s => s !== me), s => -far(s));
      if (twin && far(twin) <= 0.3 && Math.hypot(...me.how) >= 1.5 * far(twin)) add('double', Math.hypot(...me.how) / (far(twin) + 0.05), 'Separated at birth', `Plays most like ${who(twin.who)}: nearly the same orders, buildings, units and upgrades a minute`);
      const [what, more] = Object.keys(STYLES).map((key, i) => [key, Math.exp(me.how[i]) - 1]).sort((a, b) => b[1] - a[1])[0];
      if (more >= 0.2) add('style', more, STYLES[what][0], STYLES[what][1](`${Math.round(100 * more)}%`));
    }
  }

  if (!inside.length) return;
  add = (...fact) => tell(...fact, { deep: true });
  const m = inside.length, looked = `${m} ${m === 1 ? 'game' : 'games'}`;
  const army = {};
  for (const g of inside) for (const [name, count] of Object.entries(g.army)) army[name] = (army[name] ?? 0) + count;
  const soldiers = sum(Object.values(army), x => x), favourite = top(Object.keys(army), name => army[name]);
  if (m >= 3 && army[favourite] >= 40) add('soldier', army[favourite] / m, 'Favourite soldier', `${favourite}: trained ${big(army[favourite])} in ${looked}`);
  if (m >= 3 && soldiers >= 100) {
    const kinds = {};
    for (const [name, count] of Object.entries(army)) kinds[units[name]?.[0]] = (kinds[units[name]?.[0]] ?? 0) + count;
    for (const [key, [kind, label, say]] of Object.entries(KIND_FACTS)) {
      const part = (kinds[key] ?? 0) / soldiers;
      if (part >= 0.55) add(kind, part * 1.4, label, `${Math.round(part * 100)}% of the soldiers trained in ${looked} ${say}`);
    }
    if (kinds.siege >= 10) add('siege', kinds.siege / m, 'Knocks with a ram', `Built ${big(kinds.siege)} siege weapons in ${looked}`);
  }
  const early = top(inside.filter(g => g.ages[1] && g.ages[1] <= 720), g => -g.ages[1]);
  if (early) add('age', 1000 / early.ages[1], 'Ahead of their time', `Reached the Castle Age in ${clock(early.ages[1])} as ${civ(early.civ)}`);
  const rich = top(inside, g => g.gathered), busy = top(inside, g => g.villagers), wall = top(inside, g => g.walls), relics = Math.max(...inside.map(g => g.relics));
  if (rich.gathered >= 30000) add('rich', rich.gathered / 60000, 'Treasury', `Gathered ${big(rich.gathered)} resources in one game, enough for ${big(rich.gathered / KNIGHT)} knights`);
  if (busy.villagers >= 110) add('village', busy.villagers / 130, 'It takes a village', `Trained ${busy.villagers} villagers in one game`);
  if (relics >= 3) add('relics', relics, 'Relic hunter', `Brought home ${relics} relics in one game`);
  if (wall.walls >= 40) add('walls', wall.walls, 'Good fences', `Built ${wall.walls} pieces of wall in one game as ${civ(wall.civ)}`);
}
