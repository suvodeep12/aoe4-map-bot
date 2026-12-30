// Reads the match files that Age of Empires IV saves on a PC when someone opens a match in its match history.
// They have what the game's server doesn't give: resources, every unit that was made, and who killed whom.
// The format isn't documented and can change with a patch. Then this throws, and read-summaries.js says for which file.
import { gunzipSync } from 'node:zlib';

const VERSIONS = { STLS: 2003, STPD: 2034, STLP: 2002 };
const AGES = ['feudal_age', 'castle_age', 'imperial_age'];

// The same soldier can have one name when it's trained and another when it fights, such as the archer on a war elephant.
const ALIASES = [
  [/^war_elephant_tower/, 'tower_war_elephant'], [/^war_elephant/, 'war_elephant'], [/^szla.+_knight$/, 'szlachta_cavalry'],
  [/(^|_)ram(_|$)/, 'battering_ram'], [/^camel$/, 'camel_rider'],
];
const FORTS = [[/keep|fortress/, 'keep'], [/town_center/, 'town_center'], [/outpost|tower_house/, 'outpost'], [/landmark/, 'landmark']];

// "unit_knight_3_fre" is a French knight of level 3. Only "knight" matters here.
export function unitName(blueprint) {
  const name = blueprint.replace(/^unit_/, '').replace(/_\d.*$/, '').replace(/_(abb|byz|chi|eng|fre|hre|jpn|mal|mon|ott|rus|sco|sul|tem|vik)(_ha.*)?$/, '');
  return ALIASES.find(([words]) => words.test(name))?.[1] ?? name;
}
const fortName = blueprint => FORTS.find(([words]) => words.test(blueprint))?.[1] ?? 'building';
const isBuilding = blueprint => blueprint.startsWith('building_');
const isVillager = blueprint => blueprint.startsWith('unit_villager');

// Reads one value after the other.
function reader(data) {
  let at = 0;
  const next = size => (at += size) - size;
  const read = {
    skip: next,
    flag: () => data[next(1)] !== 0,
    int: () => data.readInt32LE(next(4)),
    float: () => data.readFloatLE(next(4)),
    text: (encoding = 'latin1', width = 1) => { const size = read.int() * width; return data.toString(encoding, next(size), at); },
    list: one => Array.from({ length: read.int() }, one),
    amounts: () => Object.fromEntries(read.list(() => [read.text(), read.float()])), // food, gold and so on
  };
  return read;
}
const times = (n, f) => { for (let i = 0; i < n; i++) f(); };

// Everything that was made and everything that was lost, in order.
function readEvents(r) {
  r.skip(17);
  const event = () => { const e = { at: r.float(), player: r.int() }; r.skip(5); e.what = r.text(); r.skip(4); return e; };
  const made = r.list(() => { const e = event(); times(2, r.amounts); r.skip(8); return e; });
  const lost = r.list(() => {
    const e = { ...event(), by: r.int(), byId: r.int() }, armed = r.flag();
    e.byWhat = r.text();
    if (armed) { r.skip(4); r.text(); } // the weapon
    r.skip(16);
    return e;
  });
  return { made, lost };
}

function readPlayer(r) {
  const nr = r.int();
  r.text('utf16le', 2); // the name, which Scout already knows
  r.skip(4 * 28);
  r.amounts();
  r.skip(4 * 12);
  times(4, r.amounts);
  r.skip(4 * 11);
  const got = r.amounts();
  times(5, r.amounts);
  r.skip(4 * 18);
  r.amounts();
  r.skip(4 * 4 + 1);
  r.text(); // the civ, which Scout already knows
  r.skip(8);
  const account = r.int();
  r.skip(4);
  const bank = r.list(() => {
    r.skip(4);
    const { food, wood, gold, stone } = r.amounts();
    times(3, r.amounts);
    r.skip(4);
    return food + wood + gold + stone;
  });
  return { nr, account, got, bank: Math.max(0, ...bank), did: {} };
}

// { account: what they did } from one file, or nothing if it's a replay instead of a summary.
export function readMatchFile(file) {
  const data = gunzipSync(file);
  if (data.toString('latin1', 0, 12) !== 'Relic Chunky') return undefined;
  let events;
  const players = [];
  (function walk(at, end) {
    while (at < end) {
      const type = data.toString('latin1', at, at + 4), name = data.toString('latin1', at + 4, at + 8);
      const [version, size, label] = [8, 12, 16].map(n => data.readUInt32LE(at + n)), start = at + 20 + label;
      at = start + size;
      if (type === 'FOLD') { walk(start, at); continue; }
      if (!VERSIONS[name]) continue;
      if (version !== VERSIONS[name]) throw new Error(`${name} has version ${version}, and Scout only knows ${VERSIONS[name]}`);
      const r = reader(data.subarray(start, at));
      if (name === 'STLS') events = readEvents(r);
      if (name === 'STPD') players.push(readPlayer(r));
      if (name === 'STLP') { r.skip(1); const what = r.text(); r.skip(4); players.at(-1).did[what] = r.int(); }
    }
  })(24, data.length);
  return Object.fromEntries(players.map(p => [p.account, tellPlayer(p, players, events)]));
}

function tellPlayer({ nr, got, bank, did }, players, { made, lost }) {
  const count = (list, keyOf) => list.reduce((all, x) => { const key = keyOf(x); return { ...all, [key]: (all[key] ?? 0) + 1 }; }, {});
  const orders = words => Object.keys(did).filter(what => words.test(what)).reduce((sum, what) => sum + did[what], 0);
  const mine = made.filter(e => e.player === nr), units = mine.filter(e => e.what.startsWith('unit_'));
  const others = new Set(players.map(p => p.nr));
  const kills = lost.filter(e => !isBuilding(e.what) && e.by !== e.player && others.has(e.by)), own = kills.filter(e => e.by === nr);
  const soldiers = own.filter(e => !isBuilding(e.byWhat)), forts = own.filter(e => isBuilding(e.byWhat));
  const [best] = Object.entries(count(soldiers, e => `${unitName(e.byWhat)} ${e.byId}`)).sort((a, b) => b[1] - a[1]);
  return {
    ...Object.fromEntries(['stone', 'gold', 'wood', 'food'].map(what => [what, Math.round(got[what])])), oil: Math.round(got.merc_byz ?? 0), bank: Math.round(bank),
    ages: AGES.map(age => mine.find(e => e.what === age)?.at ?? null), relics: orders(/^monk_statetree_deposit_relic$/),
    villagers: units.filter(e => isVillager(e.what)).length, carts: units.filter(e => /trade_cart/.test(e.what)).length,
    army: count(units.filter(e => !/villager|trade_cart/.test(e.what)), e => unitName(e.what)), walls: mine.filter(e => /^building_defense_(palisade|wall|stone_wall)/.test(e.what)).length,
    kills: count(soldiers, e => unitName(e.byWhat)), forts: count(forts, e => fortName(e.byWhat)), best: best && { what: best[0].split(' ')[0], kills: best[1] },
    hunted: own.filter(e => isVillager(e.what)).length, first: kills[0]?.by === nr, deleted: lost.filter(e => e.player === nr && e.by === nr && isVillager(e.what)).length,
    hid: orders(/^villager_town_bell$/), blessed: orders(/^monk_inspire_target/), healed: orders(/^monk_heal_target$/), repaired: orders(/^villager_repair$/),
    lines: orders(/^core_formation_line$/), traded: orders(/^core_market_(buy|sell)/),
  };
}
