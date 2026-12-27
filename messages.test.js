import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ComponentType } from 'discord.js';
import {
  callMessage, hostControls, howPicked, icons, lobby, ratingList, readResult, result, swapDone, swapNote, swapRequest, teamsChanged, whoGoes, whoLeft,
} from './messages.js';
import { EXTRA } from './game.js';
import { iconFile, resultPicture, voteCards } from './pictures.js';

const maps = JSON.parse(readFileSync(new URL('./maps.json', import.meta.url), 'utf8'));
const id = n => `1234567890123456${String(n).padStart(3, '0')}`;
const eight = Array.from({ length: 8 }, (_, i) => id(i));

function fullLobby() {
  const votes = Object.fromEntries(eight.map(p => [p, 0]));
  return { starter: eight[0], players: eight, votes, closesAt: 0, maps: [1, 2, 3].map(i => ({ name: `${i}`.repeat(80) })) };
}

// Discord refuses the whole message when it breaks one of these limits.
function checkLimits(message) {
  const ids = [];
  let parts = 0, letters = 0;
  (function count(list) {
    for (const c of list) {
      parts++;
      letters += c.content?.length ?? 0;
      if (c.type === ComponentType.TextDisplay) assert.ok(c.content.trim());
      if (c.custom_id) ids.push(c.custom_id);
      if (c.label) assert.ok(c.label.length <= 80);
      if (c.type === ComponentType.ActionRow) assert.ok(c.components.length >= 1 && c.components.length <= 5);
      count([...c.components ?? [], ...(c.accessory ? [c.accessory] : [])]);
    }
  })(message.components);
  assert.ok(parts <= 40, `${parts} parts`);
  assert.ok(letters <= 4000, `${letters} letters`);
  assert.ok(ids.every(i => i.length <= 100));
  assert.equal(new Set(ids).size, ids.length);
}

test('the longest messages stay within the limits of Discord', () => {
  for (const name in icons) icons[name] = id(0);
  checkLimits(lobby({ ...fullLobby(), removed: { who: id(9), by: id(8) } }, [{ map: '1'.repeat(80), at: 0 }]));
  const open = { ...fullLobby(), players: eight.slice(0, 7), call: { role: id(10) } };
  checkLimits(lobby({ ...open, votes: { [id(0)]: 0 }, removed: { who: id(9), by: id(8) }, away: [id(10), id(11)] }, [{ map: '1'.repeat(80), at: 0 }]));
  checkLimits(callMessage(id(9), open));
  checkLimits(hostControls(open, id(9), undefined, true));
  checkLimits(whoGoes(id(9), eight.map(p => ({ id: p, name: 'x'.repeat(32) }))));
  checkLimits(result({ size: 4, map: { name: 'x'.repeat(80) }, why: 'Why', teams: [eight.slice(0, 4), eight.slice(4)], note: 'Note' }, 4));
  checkLimits(swapRequest(id(9), { sub: id(8), out: id(0), yes: [id(1)] }, eight));
  checkLimits(whoLeft(id(9), [eight.slice(0, 4), eight.slice(4)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  checkLimits(result({ size: 4, map: { name: 'x'.repeat(80) }, why: 'Why', teams: [eight.slice(0, 3), eight.slice(3)], note: 'Note' }, 4));
  checkLimits(whoLeft(id(9), [eight.slice(0, 3), eight.slice(3, 7)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) }))), true));
  checkLimits(swapRequest(id(9), { sub: id(8), out: EXTRA, yes: [] }, eight.slice(0, 7)));
  checkLimits(whoLeft(id(9), [eight.slice(0, 3), eight.slice(3)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  const player = (_, i) => ({ id: id(i), rating: i % 2 ? 5 : null, level: 'Far stronger, like 3 average players', names: ['A long name in the game', 'Another'] });
  const noLevel = Array.from({ length: 50 }, () => ({ name: '*'.repeat(32) }));
  checkLimits(ratingList('S'.repeat(300), Array.from({ length: 200 }, player), noLevel));
});

const buttons = message => message.components[0].components.flatMap(c => c.components ?? []).map(b => b.label);

test('a result message can be read back', () => {
  const game = { size: 3, map: maps[0], why: 'Won with 4 of 6 votes', teams: [eight.slice(0, 3), eight.slice(3, 6)], note: 'Balanced teams' };
  assert.deepEqual(readResult({ customId: `again:3:${maps[0].name}`, message: result(game, 0) }, maps), game);
});

test('every message about a game shows the real team sizes, and it can still be read back', () => {
  const game = { size: 4, map: maps[0], why: 'Won with 5 of 8 votes', teams: [eight.slice(0, 3), eight.slice(3)], note: 'Balanced teams' };
  for (const message of [result(game, 0), teamsChanged(game), swapDone(game, id(8), id(0))]) {
    assert.match(JSON.stringify(message), new RegExp(`3v5 on ${maps[0].name}`));
    assert.doesNotMatch(JSON.stringify(message), /4v4/);
  }
  assert.deepEqual(readResult({ customId: `again:4:${maps[0].name}`, message: result(game, 0) }, maps), game);
});

test('the rating list says who has no level yet, 10 at a time', () => {
  const list = noLevel => JSON.stringify(ratingList('Saved.', [], noLevel));
  assert.doesNotMatch(list([]), /No level yet/);
  assert.match(list([{ player: id(1), name: 'Ivy' }, { name: 'Kestrel' }]), new RegExp(`<@${id(1)}> · Kestrel\\\\n`));
  const many = list(Array.from({ length: 12 }, (_, i) => ({ name: `Name${i}` })));
  assert.match(many, /Name9 · and 2 more/);
  assert.doesNotMatch(many, /Name10/);
});

test('a result can be read back after a swap, without the player who left', () => {
  const game = { size: 2, map: maps[0], why: 'Won with 4 of 4 votes', teams: [eight.slice(0, 2), eight.slice(2, 4)], note: swapNote(eight[3], eight[7], true) };
  assert.deepEqual(readResult({ customId: `again:2:${maps[0].name}`, message: result(game) }, maps), game);
});

test('only mods can remove players, and only an open lobby can call for players', () => {
  const labels = (post, mod) => hostControls(post, id(9), undefined, mod).components[0].components.map(b => b.label);
  const open = { ...fullLobby(), players: eight.slice(0, 5) };
  assert.deepEqual(labels(open, false), ['Start now', 'Add my voice channel', 'Call for players', 'Cancel game']);
  assert.deepEqual(labels(open, true), ['Start now', 'Add my voice channel', 'Call for players', 'Remove a player', 'Cancel game']);
  assert.deepEqual(labels(fullLobby(), false), ['Start now', 'Cancel game']);
});

test('a call counts down and loses its button when the game is full', () => {
  const call = { role: id(10) };
  const open = JSON.stringify(callMessage(id(9), { ...fullLobby(), players: eight.slice(0, 7), call }));
  assert.match(open, /Room for 1 more player"/);
  assert.ok(open.includes(`<@&${id(10)}>`));
  assert.doesNotMatch(JSON.stringify(callMessage(id(9), { ...fullLobby(), call })), /custom_id/);
});

test('a lobby says who removed a player, until that player is back', () => {
  const post = { ...fullLobby(), players: eight.slice(0, 7), removed: { who: eight[7], by: id(9) } };
  assert.match(JSON.stringify(lobby(post, [])), /removed/);
  assert.doesNotMatch(JSON.stringify(lobby({ ...post, players: eight }, [])), /removed/);
});

test('the swap button goes when it no longer works', () => {
  const labels = (...args) => buttons(result({ map: maps[0], why: 'Why', teams: [eight.slice(0, 4), eight.slice(4)] }, ...args));
  assert.deepEqual(labels(0), ['Next game', 'Vote for new teams · 0 of 5', "Take someone's place"]);
  assert.deepEqual(labels(), ['Next game', "Take someone's place"]);
  assert.deepEqual(labels(undefined, false), ['Next game']);
  assert.deepEqual(labels(null), []);
});

test('a friend can join a game as an extra player while there is room', () => {
  const five = { map: maps[0], why: 'Why', teams: [eight.slice(0, 2), eight.slice(2, 5)] };
  assert.deepEqual(buttons(result(five, 0)), ['Next game', 'Vote for new teams · 0 of 3', 'Join this game']);
  const names = five.teams.map(team => team.map(p => ({ id: p, name: p })));
  assert.deepEqual(whoLeft(id(9), names, true).components.at(-1).components.map(b => [b.custom_id, b.label]), [[`left:${id(9)}:${EXTRA}`, 'Join as an extra player']]);
  assert.equal(whoLeft(id(9), names, false).components.length, 2);
  assert.match(whoLeft(id(9), names, false).content, /first 10 minutes/);
  const request = JSON.stringify(swapRequest(id(9), { sub: id(8), out: EXTRA, yes: [] }, eight.slice(0, 5)));
  assert.match(request, /Confirm · 0 of 1/);
  assert.doesNotMatch(request, /<@extra>/);
  for (const message of [swapNote(id(8), EXTRA, true), JSON.stringify(swapDone(five, id(8), EXTRA))]) assert.match(message, new RegExp(`<@${id(8)}> joined`));
});

test('a lobby says who starts it, how much room is left and who else played last time', () => {
  const words = post => JSON.stringify(lobby(post, []));
  const five = { ...fullLobby(), players: eight.slice(0, 5), votes: { [eight[0]]: 0 }, away: [eight[4], eight[6]] };
  assert.match(words(five), /5 players · room for 3 more/);
  assert.match(words(five), new RegExp(`<@${eight[0]}> starts the game when everyone is here · still to vote: <@${eight[1]}>`));
  assert.match(words(five), new RegExp(`Also played last game: <@${eight[6]}> ·`), 'without the one who is back');
  assert.doesNotMatch(words({ ...fullLobby(), away: [id(9)] }), /starts the game|room for|last game/);
  assert.doesNotMatch(words({ ...five, players: [], votes: {} }), /starts the game/);
});

test('the result says how the vote went', () => {
  const post = { ...fullLobby(), votes: { a: 0, b: 0, c: 1 } };
  assert.equal(howPicked(post, post.maps[0]), 'Won with 2 of 3 votes');
  assert.match(howPicked({ ...post, votes: { a: 0, b: 1 } }, post.maps[0]), /tie/);
  assert.match(howPicked({ ...post, votes: {} }, post.maps[0]), /Nobody voted/);
});

test('every map has its pictures, and a map without one still works', () => {
  for (const map of maps.filter(m => m.image)) assert.doesNotMatch(resultPicture(map), /blank/, `${map.name}: run node art/bake.js`);
  assert.match(resultPicture({ name: 'West Lake' }), /blank/);
  for (const name in icons) assert.ok(existsSync(iconFile(name)));
  for (let i = 0; i < maps.length; i += 2) {
    const png = voteCards([maps[i], maps[i + 1] ?? maps[0], { name: 'West Lake' }]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 472]);
  }
});
