import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readMatchFile, unitName } from './matchfiles.js';

// A small match file, written the way the game writes them.
const pad = n => Buffer.alloc(n), int = n => { const b = pad(4); b.writeInt32LE(n); return b; }, float = n => { const b = pad(4); b.writeFloatLE(n); return b; };
const text = s => Buffer.concat([int(s.length), Buffer.from(s, 'latin1')]), list = (items, one) => Buffer.concat([int(items.length), ...items.map(one)]);
const amounts = (all = {}) => list(Object.entries(all), ([what, n]) => Buffer.concat([text(what), float(n)]));
const none = n => Array.from({ length: n }, () => amounts());
const chunk = (type, name, version, data) => Buffer.concat([Buffer.from(type + name), int(version), int(data.length), int(3), Buffer.from('abc'), data]);
const event = ([at, player, what]) => Buffer.concat([float(at), int(player), pad(5), text(what), pad(4)]);
const events = (made, lost, version = 2003) => chunk('DATA', 'STLS', version, Buffer.concat([
  pad(17), list(made, e => Buffer.concat([event(e), ...none(2), pad(8)])),
  list(lost, ([at, player, what, by, byId, byWhat, weapon]) => Buffer.concat([event([at, player, what]), int(by), int(byId), Buffer.from([weapon ? 1 : 0]), text(byWhat), ...(weapon ? [pad(4), text(weapon)] : []), pad(16)])),
]));
const player = (nr, account, got, bank = []) => chunk('DATA', 'STPD', 2034, Buffer.concat([
  int(nr), int(3), Buffer.from('Añá', 'utf16le'), pad(112), amounts(), pad(48), ...none(4), pad(44), amounts(got), ...none(5), pad(72), amounts(), pad(17), text('french'), pad(8), int(account), pad(4),
  list(bank, b => Buffer.concat([pad(4), amounts(b), ...none(3), pad(4)])),
]));
const did = (what, n) => chunk('DATA', 'STLP', 2002, Buffer.concat([pad(1), text(what), pad(4), int(n)]));
const matchFile = (...chunks) => gzipSync(Buffer.concat([Buffer.from('Relic Chunky'), pad(12), chunk('FOLD', 'STAT', 1, Buffer.concat(chunks))]));

const got = { stone: 800.4, gold: 2000, wood: 3000, food: 4000 };
const made = [[5, 1, 'unit_villager_1_fre'], [9, 1, 'unit_trade_cart_fre'], [60, 1, 'unit_knight_3_fre'], [70, 1, 'unit_knight_4_fre'], [80, 1, 'building_defense_palisade_fre'], [250, 1, 'feudal_age'], [90, 2, 'unit_spearman_1_eng']];
const lost = [
  [300, 2, 'unit_villager_1_eng', 1, 501, 'unit_knight_3_fre', 'weapon_lance'], [310, 2, 'unit_spearman_1_eng', 1, 501, 'unit_knight_4_fre', 'weapon_lance'], [320, 2, 'unit_archer_2_eng', 1, 502, 'unit_knight_3_fre'],
  [330, 2, 'unit_archer_2_eng', 1, 600, 'building_defense_keep_fre', 'weapon_arrow'], [340, 2, 'building_house_eng', 1, 501, 'unit_knight_3_fre'], // houses aren't kills
  [350, 1, 'unit_villager_1_fre', 1, 0, ''], [360, 1, 'unit_scout_fre', -1, 0, 'unit_wolf'], // deleted by its owner, and eaten by a wolf
];

test('a match file says what everyone gathered, made and killed', () => {
  const file = matchFile(events(made, lost), player(1, 11, got, [{ food: 100, wood: 50, gold: 25, stone: 25 }, { food: 10, wood: 10, gold: 10, stone: 10 }]), did('villager_repair', 7), did('core_market_buy_food', 2), did('core_market_sell_wood', 1), player(2, 22, got));
  const { 11: one, 22: two } = readMatchFile(file);
  assert.deepEqual([one.stone, one.gold, one.wood, one.food, one.oil, one.bank], [800, 2000, 3000, 4000, 0, 200]);
  assert.deepEqual([one.ages, one.villagers, one.carts, one.army, one.walls], [[250, null, null], 1, 1, { knight: 2 }, 1]);
  assert.deepEqual([one.kills, one.forts, one.best, one.hunted, one.first, one.deleted], [{ knight: 3 }, { keep: 1 }, { what: 'knight', kills: 2 }, 1, true, 1]);
  assert.deepEqual([one.repaired, one.traded, two.repaired], [7, 3, 0]);
  assert.deepEqual([two.kills, two.best, two.first, two.army], [{}, undefined, false, { spearman: 1 }]);
});

test('a replay is skipped, and a format from a later patch is refused instead of misread', () => {
  assert.equal(readMatchFile(gzipSync('AOE4_RE and then a replay')), undefined);
  assert.throws(() => readMatchFile(matchFile(events(made, lost, 2004), player(1, 11, got))), /STLS has version 2004/);
  assert.throws(() => readMatchFile(Buffer.from('not zipped')));
});

test('one soldier has one name, whatever its level, civ and rider', () => {
  assert.deepEqual(['unit_knight_3_fre', 'unit_archer_2_eng', 'unit_camel', 'unit_war_elephant_tower_archer', 'unit_trade_cart_fre'].map(unitName), ['knight', 'archer', 'camel_rider', 'tower_war_elephant', 'trade_cart']);
});
