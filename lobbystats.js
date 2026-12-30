// The whole group in numbers, for /lobbystats. Five chapters, worked out fresh each time, and nothing here is saved.
// It names people only for what they do most. It never says who wins, who loses or who comes last.
import { big, KNIGHT } from './battles.js';
import { luck, NIGHT, rowsPerPerson, tally } from './profiles.js';
import { whoPlayed } from './ratings.js';

const HOUR = 3_600_000;
const KEEP = 800; // stone for one keep
const KNOWN_CIV = 20, SOME = 8; // games before a win rate says something, and before a pair or a map does
const FOUGHT = 5, LOOKED = 3; // games before someone is compared with others, by their counts and by their match files

// Names that aren't just the game's own word with a capital.
const UNITS = {
  manatarms: 'Man-at-Arms', handcannon: 'Handcannoneer', horsearcher: 'Horse Archer', genoese_crossbow: 'Genoese Crossbowman', chevalier_confrere: 'Chevalier Confrere',
  footman_wynguard: 'Wynguard Footman', javelin: 'Javelin Thrower', banner_samurai_cavalry: 'Mounted Bannerman', banner_samurai_melee: 'Bannerman', banner_samurai_range: 'Bow Bannerman',
};
const FORTS = { keep: 'Keeps', town_center: 'Town Centers', outpost: 'Outposts', landmark: 'Landmarks', building: 'Buildings' };
const unit = name => UNITS[name] ?? name.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
export const units = name => { // Handcannoneers, Horsemen, Men-at-Arms, Samurai
  const many = unit(name).replace(/^Man-/, 'Men-').replace(/man$/, 'men');
  return /men$|^Men-|^(Samurai|Daimyo|Kanabo)$/.test(many) ? many : `${many}s`;
};

const sum = (list, f) => list.reduce((all, x) => all + f(x), 0);
const top = (list, f) => list.reduce((best, x) => (best === undefined || f(x) > f(best) ? x : best), undefined);
const add = (all, more) => { for (const key in more) all[key] = (all[key] ?? 0) + more[key]; return all; };
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const an = word => `${/^[aeiou]/i.test(word) ? 'An' : 'A'} ${word}`;
const pairs = list => list.flatMap((a, i) => list.slice(i + 1).map(b => `${a}\n${b}`));

// who and civ turn ids into names, maps are the names of all maps Scout can offer. seen has the match files, by game and account.
// Returns the chapters that have something to tell: { id, title, from, stats: [{ label, what, say }] }.
export function lobbyStats(history, accounts, seen, { who, civ, maps }) {
  const games = history.filter(g => g.teams.flat().length > 2).sort((a, b) => a.at - b.at);
  if (!games.length) return { chapters: [] };
  const { people, always, evening } = rowsPerPerson(history, accounts);
  const rows = Object.entries(people).flatMap(([person, own]) => own.map(r => ({ who: person, ...r }))), fought = rows.filter(r => r.fight);
  const inside = games.filter(g => g.map && seen[g.id]).flatMap(g => {
    const person = whoPlayed(g.teams.flat(), accounts);
    return g.teams.flatMap((team, t) => team.map((a, n) => ({ ...seen[g.id][a], account: seen[g.id][a] && a, who: person(a), civ: g.civs[t][n], map: g.map, minutes: g.seconds / 60, game: g.id })));
  }).filter(r => r.account);
  const looked = new Set(inside.map(r => r.game)).size, battles = new Set(fought.map(r => r.at)).size;

  // The three people who do something most. of says how much from someone's games, and least makes the smallest number win.
  const podium = (list, enough, of, show = big, least = false) => {
    const all = Object.entries(Object.groupBy(list, r => r.who)).filter(([, own]) => own.length >= enough).map(([person, own]) => ({ person, n: of(own) }))
      .filter(p => p.n > 0 && Number.isFinite(p.n)).sort((a, b) => (least ? a.n - b.n : b.n - a.n)).slice(0, 3);
    return all.map(({ person, n }, i) => `${who(person)} ${i ? show(n) : `**${show(n)}**`}`).join(' · ');
  };
  const per10 = what => own => 10 * sum(own, r => r[what]) / sum(own, r => r.minutes);
  const each = what => own => sum(own, r => r[what]) / own.length;
  const fight = (what, minutes) => own => minutes * sum(own, r => r.fight[what]) / sum(own, r => r.minutes);
  const most = what => own => Math.max(...own.map(r => r[what]));
  // The one person who did something most often in all their games together.
  const champion = what => top(Object.entries(Object.groupBy(inside, r => r.who)).map(([person, own]) => ({ who: person, n: sum(own, r => r[what]) })), p => p.n) ?? { n: 0 };
  const one = n => n.toFixed(1);
  const chapter = (id, title, from, stats) => ({ id, title, from, stats: stats.filter(s => s?.say) });
  const stat = (label, say, what) => ({ label, what, say });

  // One row per team, so two people with the same civ count once.
  const teams = games.flatMap(g => g.civs.map((team, t) => {
    const [mine, theirs] = [team, g.civs[1 - t]].map(civs => [...new Set(civs.filter(Boolean))].sort());
    return { map: g.map, won: Number(t === g.won), mine, theirs };
  }));
  const rate = t => t.wins / t.games, won = t => `won ${t.wins} of ${t.games}`, percent = t => `${Math.round(100 * rate(t))}%`;
  // How often the team with more of something won. It doesn't say that this is why they won.
  const goesWith = (from, what) => {
    const sides = games.filter(g => g.map && g.teams.flat().every(a => from(g)?.[a])).map(g => ({ won: g.won, n: g.teams.map(team => sum(team, a => from(g)[a][what])) })).filter(({ n }) => n[0] !== n[1]);
    return { games: sides.length, wins: sides.filter(({ won, n }) => n[won] > n[1 - won]).length };
  };
  const winners = (from, words) => Object.entries(words).map(([what, word]) => ({ word, ...goesWith(from, what) })).filter(t => t.games >= SOME).sort((a, b) => rate(b) - rate(a)).map((t, i) => `${t.word} ${i ? percent(t) : `**${percent(t)}**`}`).join(' · ');
  const names = key => key.split('\n').map(civ);
  // What is hardest to explain by chance, so 32 of 44 beats 6 of 8. sign -1 looks for the worst.
  const surest = (list, sign = 1) => top(list.filter(t => t.games >= SOME && sign * (rate(t) - 0.5) > 0), t => luck(t.games, sign > 0 ? t.wins : t.games - t.wins));

  function civChapter() {
    const civs = tally(rows, r => (r.civ ? [r.civ] : [])), known = civs.filter(c => c.games >= KNOWN_CIV).sort((a, b) => rate(b) - rate(a)), last = known.at(-1);
    const star = known[0] ?? civs[0], hot = top(civs.filter(c => c.games >= 5 && c.games < KNOWN_CIV && known[0] && rate(c) > rate(known[0])), rate);
    const together = tally(teams, t => pairs(t.mine)), against = tally(teams, t => t.mine.flatMap(a => t.theirs.filter(b => b !== a).map(b => `${a}\n${b}`)));
    const onMaps = tally(teams.filter(t => t.map), t => t.mine.map(c => `${c}\n${t.map}`)), trip = (t, end) => { const [c, map] = t.key.split('\n'); return `${civ(c)} on ${map}: ${won(t)}${end}`; };
    const [dream, bad, counter, home, cursed] = [surest(together), surest(together, -1), surest(against), surest(onMaps), surest(onMaps, -1)];
    const love = civs[0], fans = new Set(rows.filter(r => r.civ === love?.key).map(r => r.who)).size, rare = civs.at(-1);
    const deadly = Object.entries(Object.groupBy(fought.filter(r => r.civ), r => r.civ)).filter(([, own]) => own.length >= 15).map(([key, own]) => ({ key, n: fight('kills', 10)(own) })).sort((a, b) => b.n - a.n);
    const wide = podium(rows.filter(r => r.civ), 10, own => new Set(own.map(r => r.civ)).size), stuck = top(Object.entries(people).filter(([, own]) => own.length >= 20).map(([person, own]) => {
      const [c] = tally(own.filter(r => r.civ), r => [r.civ]);
      return { person, key: c?.key, share: (c?.games ?? 0) / own.length };
    }), p => p.share);
    return {
      star: star?.key,
      ...chapter('civs', 'Civs', `From all ${games.length} team games Scout knows. Win rates need ${KNOWN_CIV} games`, [
        known.length > 1 && stat('Wins the most', known.slice(0, 3).map((c, i) => `${civ(c.key)} ${i ? percent(c) : `**${percent(c)}**`} of ${c.games}`).join(' · '), 'highest win rate'),
        hot && stat('Suspiciously good', `${civ(hot.key)} ${won(hot)}. Too few games to crown them, enough to be scared`),
        last && known.length > 3 && stat('Needs a hug', `${civ(last.key)} ${won(last)}, the lowest win rate of any civ this group really plays`),
        dream && stat('Best friends', `${names(dream.key).join(' and ')} on one team ${won(dream)}`),
        bad && stat('Never seat them together', `${names(bad.key).join(' and ')} on one team ${won(bad)}`),
        counter && stat('Bully', `${names(counter.key).join(' against ')}: ${won(counter)}`),
        home && stat('Home advantage', trip(home, '')),
        cursed && stat('Cursed holiday', trip(cursed, '. Pick another map or another civ')),
        love && stat('Everybody\'s darling', `${civ(love.key)}, picked ${love.games} times by ${fans} people. ${rare.games < love.games ? `${civ(rare.key)}: ${rare.games === 1 ? 'once' : `${rare.games} times`}` : ''}`),
        deadly.length > 3 && stat('Bloodiest hands', `${civ(deadly[0].key)} makes ${Math.round(deadly[0].n)} kills every 10 minutes. ${civ(deadly.at(-1).key)} makes ${Math.round(deadly.at(-1).n)}`),
        stat('Tried the whole menu', wide, 'different civs'),
        stuck?.share >= 0.4 && stat('True love', `${who(stuck.person)} picks ${civ(stuck.key)} in ${Math.round(100 * stuck.share)}% of their games`),
      ]),
    };
  }

  function treasury() {
    const dug = sum(inside, r => r.stone), rich = top(inside, r => r.bank);
    const stony = top(Object.entries(Object.groupBy(inside.filter(r => r.civ), r => r.civ)).filter(([, own]) => own.length >= 4).map(([key, own]) => ({ key, n: per10('stone')(own) })), c => c.n);
    const age = n => own => Math.min(...own.map(r => r.ages[n] ?? Infinity));
    return chapter('treasury', 'Treasury', `Resources for every 10 minutes someone plays, from the ${looked} games whose match files Scout has`, inside.length ? [
      stat('Stone', podium(inside, LOOKED, per10('stone')), 'who digs the most'),
      stat('Gold', podium(inside, LOOKED, per10('gold')), 'who gets the most'),
      stat('Wood', podium(inside, LOOKED, per10('wood')), 'who chops the most'),
      stat('Food', podium(inside, LOOKED, per10('food')), 'who gathers the most'),
      stat("Dragon's cave", rich && `${podium(inside, 1, most('bank'))}\nThe biggest pile would buy ${big(rich.bank / KNIGHT)} knights`, 'most resources in the bank at once'),
      stat('What money buys', winners(g => seen[g.id], { gold: 'Gold', food: 'Food', wood: 'Wood', stone: 'Stone' }), 'how often the team that got more of it won'),
      dug >= KEEP && stat('Quarry', `This group dug up ${big(dug)} stone, enough for ${big(dug / KEEP)} keeps.${stony ? ` ${civ(stony.key)} players dig the most` : ''}`),
      stat('Relic hunters', podium(inside, LOOKED, each('relics'), one), 'relics brought home per game'),
      stat('Full cradle', podium(inside, 1, most('villagers')), 'villagers trained in one game'),
      stat('Castle Age before breakfast', podium(inside, 1, age(1), clock, true), 'fastest'),
      stat('Imperial in a hurry', podium(inside, 1, age(2), clock, true), 'fastest'),
      stat('Wolf of the market', podium(inside, LOOKED, each('traded'), one), 'market deals per game'),
      stat('Caravan', podium(inside, 1, most('carts')), 'trade carts in one game'),
      stat('Olive oil', podium(inside, 1, most('oil')), 'pressed in one game'),
    ] : []);
  }

  function battleChapter() {
    const kills = inside.reduce((all, r) => add(all, r.kills), {}), trained = inside.reduce((all, r) => add(all, r.army), {}), every = sum(Object.values(kills), n => n);
    const killers = Object.keys(kills).sort((a, b) => kills[b] - kills[a]), worth = Object.keys(trained).filter(u => trained[u] >= 40 && kills[u] >= 40).sort((a, b) => kills[b] / trained[b] - kills[a] / trained[a]);
    const legend = top(inside.filter(r => r.best), r => r.best.kills);
    const fort = top(inside.flatMap(r => Object.entries(r.forts).map(([name, n]) => ({ ...r, name, n }))), r => r.n);
    const raid = goesWith(g => seen[g.id], 'hunted'), blood = goesWith(g => seen[g.id], 'first');
    const angry = top(inside.filter(r => r.kills.villager), r => r.kills.villager), bloody = top(fought, r => r.fight.fallen);
    const dead = sum(Object.values(Object.groupBy(fought, r => r.at)), ([r]) => r.fight.fallen);
    return chapter('battles', 'Battles', [battles && `Kills and orders from ${battles} games`, looked && `soldiers from the ${looked} games whose match files Scout has`].filter(Boolean).join(', '), [
      killers.length > 2 && stat('Deadliest soldier', `${killers.slice(0, 3).map((u, i) => `${units(u)} ${i ? big(kills[u]) : `**${big(kills[u])}**`}`).join(' · ')}`, `of ${big(every)} kills by soldiers`),
      worth.length > 3 && stat('Worth every coin', `${an(unit(worth[0]))} makes ${one(kills[worth[0]] / trained[worth[0]])} kills on average. ${an(unit(worth.at(-1)))} makes ${one(kills[worth.at(-1)] / trained[worth.at(-1)])}`),
      legend && stat('Give that soldier a statue', `One single ${unit(legend.best.what)} of ${who(legend.who)} killed ${legend.best.kills} on ${legend.map}`),
      fort && stat('Bad place for a picnic', `${FORTS[fort.name]} of ${who(fort.who)} shot ${fort.n} units in one game on ${fort.map}`),
      stat('Reapers', podium(fought, FOUGHT, fight('kills', 10), n => big(n)), 'kills every 10 minutes'),
      stat('Clean hands', podium(fought, FOUGHT, own => sum(own, r => r.fight.kills) / Math.max(sum(own, r => r.fight.lost), 1), one), 'kills for every unit lost'),
      stat('First blood', podium(inside.filter(r => r.first), 1, own => own.length), 'made the first kill of the game'),
      stat('What winners do', winners(g => g.counts, { kills: 'Kills', techs: 'Upgrades', made: 'Units', built: 'Buildings', orders: 'Orders' }), 'how often the team with more of it won'),
      raid.games >= SOME && stat('Leave the soldiers alone', `The team that killed more villagers won ${raid.wins} of ${raid.games} games. The team with the first kill won ${blood.wins} of ${blood.games}`),
      stat('Terror of the farms', podium(inside, LOOKED, each('hunted'), one), 'villagers killed per game'),
      angry?.kills.villager > 2 && stat('Do not anger the farmers', `Villagers of ${who(angry.who)} fought back on ${angry.map} and killed ${angry.kills.villager} units`),
      stat('Fastest fingers', podium(fought, FOUGHT, fight('orders', 1)), 'APM'),
      bloody && stat('Red river', `${big(bloody.fight.fallen)} units died in ${Math.round(bloody.minutes)} minutes on ${bloody.map}. All ${battles} games together: ${big(dead)}`),
    ]);
  }

  function habits() {
    const line = champion('lines'), bless = champion('blessed'), gone = top(inside, r => r.deleted);
    return chapter('habits', 'Habits', [battles && `Buildings, units, upgrades and sites from ${battles} games`, looked && `the rest from ${looked}`].filter(Boolean).join(', '), [
      stat('Everybody inside!', podium(inside, LOOKED, each('hid')), 'villagers sent into hiding per game'),
      bless.n >= 100 && stat('Bless you', `Prelates of ${who(bless.who)} gave their blessing ${big(bless.n)} times`),
      stat('Good fences', podium(inside, LOOKED, each('walls')), 'pieces of wall per game'),
      stat('Handyman', podium(inside, LOOKED, each('repaired')), 'repairs per game'),
      stat('Field hospital', podium(inside, LOOKED, each('healed')), 'heals by monks per game'),
      gone?.deleted >= 5 && stat('Early retirement', `${who(gone.who)} deleted ${gone.deleted} of their own villagers in one game on ${gone.map}. Nobody asked the villagers`),
      line.n >= 100 && stat('Stand up straight', `${who(line.who)} told the army ${big(line.n)} times to stand in a line`),
      stat('City planners', podium(fought, FOUGHT, fight('built', 10)), 'buildings every 10 minutes'),
      stat('Recruiters', podium(fought, FOUGHT, fight('made', 10)), 'units every 10 minutes'),
      stat('Straight-A students', podium(fought, FOUGHT, fight('techs', 10), one), 'upgrades every 10 minutes'),
      stat('Holy ground', podium(fought, FOUGHT, l => sum(l, r => r.fight.sites) / l.length, one), 'sacred sites captured per game'),
    ]);
  }

  function nightChapter() {
    const nights = [];
    for (const g of games) {
      if (!nights.length || g.at - nights.at(-1).at(-1).at > NIGHT) nights.push([]);
      nights.at(-1).push(g);
    }
    const day = at => `<t:${Math.floor(at / 1000)}:D>`, minutes = g => Math.round(g.seconds / 60), long = top(games, g => g.seconds), short = top(games, g => -g.seconds);
    const busy = top(nights, n => n.length), hours = n => (n.at(-1).at - n[0].at) / HOUR + n.at(-1).seconds / 3600;
    const onMap = Object.entries(Object.groupBy(games.filter(g => g.map), g => g.map)).map(([map, list]) => ({ map, games: list.length, minutes: sum(list, minutes) / list.length })).sort((a, b) => b.games - a.games);
    const slow = onMap.filter(m => m.games >= 5).sort((a, b) => b.minutes - a.minutes), unknown = maps.filter(m => !onMap.some(o => o.map === m));
    const red = Object.entries(Object.groupBy(fought, r => r.map)).map(([map, list]) => ({ map, games: new Set(list.map(r => r.at)).size, n: sum(list, r => r.fight.lost) / sum(list, r => r.minutes / (r.fight.mates.length + r.fight.foes.length + 1)) })).filter(m => m.games >= 4).sort((a, b) => b.n - a.n);
    // Two people who end up on one team, or on opposite sides, more often than the teams explain.
    const met = Object.keys(people).filter(p => !always.includes(p)).flatMap(p => {
      const shared = {};
      for (const r of people[p]) for (const [list, same] of [[r.mates, 1], [r.foes, 0]]) for (const o of list) if (o > p && !always.includes(o)) { const s = shared[o] ??= { p, o, n: 0, same: 0, usual: 0 }; s.n++; s.same += same; s.usual += r.mates.length / (r.mates.length + r.foes.length); }
      return Object.values(shared);
    }).filter(s => s.n >= 15);
    const glued = top(met, s => luck(s.n, s.same, s.usual / s.n)), split = top(met, s => luck(s.n, s.n - s.same, 1 - s.usual / s.n));
    const total = sum(games, g => g.seconds) / 3600;
    return chapter('nights', 'Maps and nights', `From all ${games.length} team games Scout knows, since ${day(games[0].at)}`, [
      stat('Time well spent', `${Math.round(total)} hours of war in ${nights.length} nights. That's ${one(total / 24)} days without sleep`),
      stat('Always there', podium(rows, 1, l => l.length), 'team games'),
      busy.length > 2 && stat('Who needs sleep', `${busy.length} games in one go on ${day(busy[0].at)}, ${one(hours(busy))} hours from the first to the last`),
      evening && stat('Past bedtime', `A quarter of all games start after <t:${Math.floor(evening.at / 1000)}:t>`),
      stat('The long war', `${minutes(long)} minutes on ${long.map || 'a modded map'}. The shortest game took ${minutes(short)}, on ${short.map || 'a modded map'}`),
      onMap.length && stat('Old faithful', onMap.slice(0, 3).map((m, i) => `${m.map} ${i ? m.games : `**${m.games}**`}`).join(' · '), 'most played maps'),
      slow.length > 1 && stat('Bring snacks', `Games on ${slow[0].map} last ${Math.round(slow[0].minutes)} minutes on average. On ${slow.at(-1).map}, ${Math.round(slow.at(-1).minutes)}`),
      red.length > 1 && stat('Red soil', `${Math.round(red[0].n)} units die every minute on ${red[0].map}. On ${red.at(-1).map}, ${Math.round(red.at(-1).n)}`),
      unknown.length > 0 && stat('Still on the shelf', `${unknown.length === 1 ? `${unknown[0]} was` : `${unknown.length} maps were`} never played${unknown.length > 1 ? `, such as ${unknown.slice(0, 3).join(', ')}` : ''}`),
      glued && stat('Joined at the hip', `${who(glued.p)} and ${who(glued.o)}: ${glued.same} of ${glued.n} games on the same team`),
      split && stat('Natural enemies', `${who(split.p)} and ${who(split.o)}: ${split.n - split.same} of ${split.n} games on opposite sides`),
    ]);
  }

  const { star, ...civs } = civChapter();
  return { star, chapters: [civs, treasury(), battleChapter(), habits(), nightChapter()].filter(c => c.stats.length) };
}
